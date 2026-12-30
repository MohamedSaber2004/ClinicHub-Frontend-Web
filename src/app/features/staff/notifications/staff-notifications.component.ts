import { Component, OnInit, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { PagginatedResult } from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { PaginationComponent, SkeletonComponent } from '../../../shared/components';
import { formatArabicDateTime, staffNotificationIcon } from '../staff-helpers';

interface NotificationItem {
  id: string;
  type: number;
  titleAr: string;
  bodyAr?: string | null;
  isRead: boolean;
  createdAt: string;
}

@Component({
  selector: 'app-staff-notifications',
  standalone: true,
  imports: [PaginationComponent, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="notif-page">
      <h2 class="page-title">
        <span class="page-title-icon">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
          </svg>
        </span>
        الإشعارات
      </h2>

      @if (errorMessage()) {
        <div class="alert alert-warning">
          <p>{{ errorMessage() }}</p>
        </div>
      }

      <div class="notif-card">
        @if (loading()) {
          <div class="p-3"><app-skeleton variant="list" [count]="5" ariaLabel="جاري تحميل الإشعارات..." /></div>
        } @else if (notifications().length === 0) {
          <div class="notif-empty">لا توجد إشعارات</div>
        } @else {
          <div class="notif-list">
            @for (item of notifications(); track item.id) {
              <div
                class="notif-item"
                [class.unread]="!item.isRead"
                role="button"
                tabindex="0"
                title="الانتقال إلى الصفحة ذات الصلة"
                (click)="navigateByType(item.type)"
                (keydown.enter)="navigateByType(item.type)"
                (keydown.space)="$event.preventDefault(); navigateByType(item.type)"
              >
                <div class="notif-item-icon"><i class="bi" [class]="iconClass(item.type)"></i></div>
                <div class="notif-item-content">
                  <div class="notif-item-title">
                    {{ item.titleAr }}
                    @if (!item.isRead) {
                      <span class="notif-item-dot"></span>
                    }
                  </div>
                  @if (item.bodyAr) {
                    <div class="notif-item-body">{{ item.bodyAr }}</div>
                  }
                  @if (item.type === 17) {
                    <div class="notif-item-body">
                      <span class="badge badge-success">المبلغ صافي العيادة — بدون رسوم المنصة</span>
                    </div>
                  }
                  <div class="notif-item-time">{{ fmtDateTime(item.createdAt) }}</div>
                </div>
              </div>
            }
          </div>

          <app-pagination
            [totalCount]="totalCount()"
            [pageNumber]="pageNumber()"
            [pageSize]="pageSize()"
            [totalPages]="totalPages()"
            (pageChange)="onPageChange($event)"
          />
        }
      </div>
    </div>
  `,
})
export class StaffNotificationsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly notifications = signal<NotificationItem[]>([]);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);

  readonly iconClass = staffNotificationIcon;
  readonly fmtDateTime = formatArabicDateTime;

  ngOnInit(): void {
    this.loadNotifications();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadNotifications();
  }

  navigateByType(type: number): void {
    if (type === 12 || type === 19 || type === 22) {
      void this.router.navigate(['/staff/appointments']);
    } else if (type === 17) {
      void this.router.navigate(['/staff/appointments']);
    } else {
      void this.router.navigate(['/staff']);
    }
  }

  private loadNotifications(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    const params = new HttpParams()
      .set('pageNumber', String(this.pageNumber()))
      .set('pageSize', String(this.pageSize()));

    this.http.get<unknown>(ApiRoutes.notifications.list, { params }).subscribe({
      next: (res) => {
        const raw = this.unwrap<PagginatedResult<NotificationItem> | NotificationItem[]>(res);
        if (Array.isArray(raw)) {
          this.notifications.set(raw);
          this.totalCount.set(raw.length);
          this.totalPages.set(1);
        } else {
          const items = raw?.items ?? [];
          this.notifications.set(items);
          this.totalCount.set(raw?.totalCount ?? items.length);
          this.totalPages.set(raw?.totalPages ?? Math.ceil((raw?.totalCount ?? items.length) / this.pageSize()));
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل الإشعارات'));
        this.loading.set(false);
      },
    });
  }

  private unwrap<T>(res: unknown): T {
    if (res && typeof res === 'object') {
      const rec = res as Record<string, unknown>;
      if ('data' in rec && rec['data'] !== undefined) return rec['data'] as T;
      if ('Data' in rec && rec['Data'] !== undefined) return rec['Data'] as T;
    }
    return res as T;
  }
}
