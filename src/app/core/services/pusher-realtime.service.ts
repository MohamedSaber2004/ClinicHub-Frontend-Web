import { Injectable, OnDestroy, inject } from '@angular/core';
import Pusher, { type Channel } from 'pusher-js';
import { Observable, Subject, filter } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { ApiRoutes } from '../constants/api-routes';

export interface RealtimeEvent<T = unknown> {
  channel: string;
  event: string;
  data: T;
  timestamp: number;
}

/**
 * Global Pusher real-time service shared across all dashboards
 * (Admin, Clinic, Doctor, Staff).
 */
@Injectable({ providedIn: 'root' })
export class PusherRealtimeService implements OnDestroy {
  private readonly auth = inject(AuthService);

  private pusher: Pusher | null = null;
  private readonly channels = new Map<string, Channel>();
  private readonly eventsSubject = new Subject<RealtimeEvent>();

  readonly events$: Observable<RealtimeEvent> = this.eventsSubject.asObservable();

  connect(): void {
    const key = environment.pusher?.key?.trim();
    const cluster = environment.pusher?.cluster?.trim() || 'eu';
    if (!key) return;

    if (!this.pusher) {
      this.pusher = new Pusher(key, {
        cluster,
        forceTLS: true,
        authEndpoint: `${ApiRoutes.base}/realtime/auth`,
        auth: {
          headers: this.buildAuthHeaders(),
        },
      });
    }

    this.syncSubscriptions();
  }

  disconnect(): void {
    for (const [name, channel] of this.channels.entries()) {
      channel.unbind_all();
      this.pusher?.unsubscribe(name);
    }
    this.channels.clear();
    if (this.pusher) {
      this.pusher.disconnect();
      this.pusher = null;
    }
  }

  /**
   * Listen to one or more event names across all subscribed channels.
   */
  on<T = unknown>(...eventNames: string[]): Observable<RealtimeEvent<T>> {
    const allowed = new Set(eventNames);
    return this.events$.pipe(
      filter((ev) => allowed.has(ev.event))
    ) as Observable<RealtimeEvent<T>>;
  }

  syncSubscriptions(): void {
    if (!this.pusher) return;

    const user = this.auth.currentUser();
    const clinicId = this.auth.clinicId();
    const doctorId = this.auth.doctorId();
    const role = (this.auth.role() ?? '').toLowerCase();

    const desired = new Set<string>();

    if (role.includes('admin')) {
      desired.add('admin-global');
    }
    if (clinicId) {
      desired.add(`clinic-${clinicId}`);
    }
    if (doctorId) {
      desired.add(`doctor-${doctorId}`);
    }
    if (user?.id) {
      desired.add(`user-${user.id}`);
    }

    // Unsubscribe from stale channels
    for (const [name, channel] of this.channels.entries()) {
      if (!desired.has(name)) {
        channel.unbind_all();
        this.pusher.unsubscribe(name);
        this.channels.delete(name);
      }
    }

    // Subscribe to new channels
    for (const name of desired) {
      if (this.channels.has(name)) continue;
      const channel = this.pusher.subscribe(name);
      channel.bind_global((eventName: string, data: unknown) => {
        if (eventName.startsWith('pusher:')) return;
        this.eventsSubject.next({
          channel: name,
          event: eventName,
          data,
          timestamp: Date.now(),
        });
      });
      this.channels.set(name, channel);
    }
  }

  ngOnDestroy(): void {
    this.disconnect();
    this.eventsSubject.complete();
  }

  private buildAuthHeaders(): Record<string, string> {
    const token = this.auth.accessToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}
