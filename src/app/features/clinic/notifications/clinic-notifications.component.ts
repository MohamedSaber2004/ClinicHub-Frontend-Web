import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import type { NotificationDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-notifications',
  standalone: true,
  imports: [CommonModule, DatePipe, PaginationComponent, SkeletonComponent],
  template: `
    <div class="co-page">
      <div class="page-header co-page-head">
        <div>
          <h2 class="page-title">
            <span class="page-title-icon">
              <i class="bi bi-bell"></i>
            </span>
            الإشعارات
          </h2>
          <p class="page-header-subtitle">مركز الإشعارات والتنبيهات الخاصة بالعيادة</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-outline btn-sm" (click)="loadNotifications()">
            <i class="bi bi-arrow-clockwise"></i> تحديث
          </button>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      }

      <div class="table-card co-roster">
        @if (loading()) {
          <div class="p-3">
            <app-skeleton variant="list" [count]="5" ariaLabel="جاري تحميل الإشعارات..." />
          </div>
        } @else if (notifications().length === 0) {
          <div class="empty-state">
            <div class="icon-wrapper icon-wrapper--primary">
              <i class="bi bi-bell-slash"></i>
            </div>
            <p class="empty-desc">لا توجد إشعارات حالياً.</p>
          </div>
        } @else {
          <div class="notifications-list">
            @for (item of notifications(); track item.id) {
              <div class="notification-row" [class.unread]="!item.isRead">
                <div class="icon-wrapper icon-wrapper--primary notification-row-icon">
                  <i class="bi bi-bell-fill"></i>
                </div>
                <div class="notification-row-body">
                  <div class="notification-row-head">
                    <strong class="notification-title">{{ getTitle(item) }}</strong>
                    @if (item.createdAt) {
                      <span class="notification-time tabular" dir="ltr">{{ item.createdAt | date: 'yyyy-MM-dd HH:mm' }}</span>
                    }
                  </div>
                  @if (getBody(item); as body) {
                    <p class="notification-body">{{ body }}</p>
                  }
                </div>
              </div>
            }
          </div>
        }

        <app-pagination
          [totalCount]="totalCount()"
          [pageNumber]="pageNumber()"
          [pageSize]="pageSize()"
          [totalPages]="totalPages()"
          (pageChange)="onPageChange($event)"
        />
      </div>
    </div>
  `,
  styles: `
    .notifications-list {
      display: flex;
      flex-direction: column;
    }

    .notification-row {
      display: flex;
      align-items: flex-start;
      gap: 0.9rem;
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--clr-border-subtle, #e9efec);
      transition: background-color 0.15s ease;
    }

    .notification-row:last-child {
      border-bottom: none;
    }

    .notification-row.unread {
      background: var(--clr-emerald-25, #f2f8f5);
      border-inline-start: 3px solid var(--clr-primary, #0d5f4e);
    }

    .notification-row-icon {
      flex-shrink: 0;
      width: 40px;
      height: 40px;
    }

    .notification-row-body {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }

    .notification-row-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .notification-title {
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--clr-text, #16241f);
      line-height: 1.45;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .notification-time {
      flex-shrink: 0;
      font-size: 0.78rem;
      color: var(--clr-text-secondary, #5a6b64);
      white-space: nowrap;
    }

    .notification-body {
      margin: 0;
      font-size: 0.875rem;
      color: var(--clr-ink-500, #3b4a44);
      line-height: 1.55;
      overflow-wrap: anywhere;
    }

    @media (max-width: 576px) {
      .notification-row {
        padding: 0.9rem 1rem;
        gap: 0.75rem;
      }

      .notification-row-head {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.2rem;
      }
    }
  `,
})
export class ClinicNotificationsComponent implements OnInit {
  private readonly clinicApi = inject(ClinicApiService);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly notifications = signal<NotificationDto[]>([]);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);

  ngOnInit(): void {
    this.loadNotifications();
  }

  getTitle(item: NotificationDto): string {
    const val = item['titleAr'] ?? item.title ?? item['titleEn'];
    return typeof val === 'string' && val.trim() ? val.trim() : 'إشعار';
  }

  getBody(item: NotificationDto): string {
    const val = item['bodyAr'] ?? item.body ?? item['message'] ?? item['content'];
    return typeof val === 'string' ? val.trim() : '';
  }

  loadNotifications(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.clinicApi.getNotifications(this.pageNumber(), this.pageSize()).subscribe({
      next: (res) => {
        this.notifications.set(res.items);
        this.totalCount.set(res.totalCount);
        this.totalPages.set(res.totalPages);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message || 'تعذر تحميل الإشعارات');
        this.loading.set(false);
      },
    });
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadNotifications();
  }
}
