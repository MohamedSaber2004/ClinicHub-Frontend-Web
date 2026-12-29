import { Injectable, effect, inject, signal } from '@angular/core';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type MessagePayload,
  type Messaging,
} from 'firebase/messaging';
import { AuthService } from '../auth/auth.service';
import { DevicePlatform, UserRole } from '../models';
import { environment } from '../../../environments/environment';

const NAV_CACHE = 'ch-nav';
const NAV_KEY_APPOINTMENTS = '/__ch_nav_appointments__';
const NAV_KEY_NOTIFICATIONS = '/__ch_nav_notifications__';
const NAV_KEY_CLINICS = '/__ch_nav_clinics__';

export type ForegroundMessageHandler = (payload: MessagePayload) => void;

/**
 * Firebase Cloud Messaging (Web Push) service.
 * - Initializes Firebase once from `environment.firebase` (no-op if incomplete).
 * - Registers `/firebase-messaging-sw.js` and syncs role-based nav cache keys.
 * - Requests permission, fetches FCM token, and registers via POST /api/v1/auth/fcm-token (devicePlatform: 0).
 * - Exposes a `foregroundMessage` signal + callback subscription hook for layouts/toasts/bell.
 */
@Injectable({ providedIn: 'root' })
export class FcmService {
  private readonly authService = inject(AuthService);

  private firebaseApp: FirebaseApp | null = null;
  private messaging: Messaging | null = null;
  private messageUnsubscribe: (() => void) | null = null;
  private swRegistration: ServiceWorkerRegistration | null = null;
  private readonly listeners = new Set<ForegroundMessageHandler>();

  readonly fcmToken = signal<string | null>(null);
  readonly foregroundMessage = signal<MessagePayload | null>(null);
  readonly permissionStatus = signal<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  readonly initialized = signal(false);

  constructor() {
    effect(() => {
      const role = this.authService.role();
      if (role) {
        void this.syncNavigationCache(role);
      }
    });
  }

  isConfigured(): boolean {
    const fb = environment.firebase;
    return Boolean(
      fb?.apiKey &&
        fb?.projectId &&
        fb?.messagingSenderId &&
        fb?.appId &&
        fb?.vapidKey
    );
  }

  onForegroundMessage(handler: ForegroundMessageHandler): () => void {
    this.listeners.add(handler);
    return () => {
      this.listeners.delete(handler);
    };
  }

  async initialize(): Promise<boolean> {
    if (this.initialized()) {
      return Boolean(this.messaging);
    }
    if (typeof window === 'undefined' || !this.isConfigured()) {
      return false;
    }

    try {
      const supported = await isSupported();
      if (!supported) {
        return false;
      }

      const fb = environment.firebase;
      this.firebaseApp =
        getApps().length > 0
          ? getApps()[0]
          : initializeApp({
              apiKey: fb.apiKey,
              authDomain: fb.authDomain,
              projectId: fb.projectId,
              storageBucket: fb.storageBucket,
              messagingSenderId: fb.messagingSenderId,
              appId: fb.appId,
              measurementId: fb.measurementId,
            });

      this.messaging = getMessaging(this.firebaseApp);

      if ('serviceWorker' in navigator) {
        try {
          this.swRegistration = await navigator.serviceWorker.register(
            '/firebase-messaging-sw.js',
            { scope: '/' }
          );
        } catch {
          this.swRegistration = null;
        }
      }

      this.messageUnsubscribe?.();
      this.messageUnsubscribe = onMessage(this.messaging, (payload) => {
        this.foregroundMessage.set(payload);
        for (const handler of this.listeners) {
          try {
            handler(payload);
          } catch {
            // Isolate listener errors
          }
        }
      });

      const currentRole = this.authService.role();
      if (currentRole) {
        await this.syncNavigationCache(currentRole);
      }

      this.initialized.set(true);
      return true;
    } catch {
      return false;
    }
  }

  async requestPermissionAndRegister(): Promise<string | null> {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      return null;
    }

    const permission = await Notification.requestPermission();
    this.permissionStatus.set(permission);
    if (permission !== 'granted') {
      return null;
    }

    if (!this.isConfigured()) {
      return null;
    }

    const ready = await this.initialize();
    if (!ready || !this.messaging) {
      return null;
    }

    try {
      const token = await getToken(this.messaging, {
        vapidKey: environment.firebase.vapidKey,
        serviceWorkerRegistration: this.swRegistration ?? undefined,
      });

      if (!token) {
        return null;
      }

      this.fcmToken.set(token);
      if (this.authService.isAuthenticated()) {
        await this.sendTokenToBackend(token);
      }
      return token;
    } catch {
      return null;
    }
  }

  setToken(token: string | null): void {
    this.fcmToken.set(token);
  }

  registerCurrentToken(): Promise<boolean> {
    const token = this.fcmToken();
    if (!token || !this.authService.isAuthenticated()) {
      return Promise.resolve(false);
    }
    return this.sendTokenToBackend(token);
  }

  /**
   * Populates the Cache Storage keys consumed by `public/firebase-messaging-sw.js`
   * so background notification clicks navigate to the right Angular route for the user's role.
   */
  async syncNavigationCache(role: UserRole): Promise<void> {
    if (typeof caches === 'undefined') {
      return;
    }

    let appointmentsPath = '/';
    let notificationsPath = '/';
    let clinicsPath = '/';

    switch (role) {
      case UserRole.SystemAdmin:
        appointmentsPath = '/admin';
        notificationsPath = '/admin/notifications';
        clinicsPath = '/admin/clinics';
        break;
      case UserRole.ClinicOwner:
      case UserRole.ClinicManager:
        appointmentsPath = '/clinic/doctor-appointments';
        notificationsPath = '/clinic/notifications';
        clinicsPath = '/clinic';
        break;
      case UserRole.Doctor:
        appointmentsPath = '/doctor/appointments';
        notificationsPath = '/doctor/notifications';
        clinicsPath = '/doctor';
        break;
      case UserRole.ClinicStaff:
        appointmentsPath = '/staff/appointments';
        notificationsPath = '/staff/notifications';
        clinicsPath = '/staff';
        break;
      default:
        break;
    }

    try {
      const cache = await caches.open(NAV_CACHE);
      await Promise.all([
        cache.put(NAV_KEY_APPOINTMENTS, new Response(appointmentsPath)),
        cache.put(NAV_KEY_NOTIFICATIONS, new Response(notificationsPath)),
        cache.put(NAV_KEY_CLINICS, new Response(clinicsPath)),
      ]);
    } catch {
      // Cache Storage may be unavailable in restricted contexts
    }
  }

  private sendTokenToBackend(token: string): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.authService
        .registerFcmToken({
          fcmToken: token,
          // Strictly numeric: DevicePlatform.Web === 0
          devicePlatform: DevicePlatform.Web,
        })
        .subscribe({
          next: (ok) => resolve(ok),
          error: () => resolve(false),
        });
    });
  }
}
