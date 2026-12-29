import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import type { NotificationDto } from '../../../core/models';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-notifications',
  standalone: true,
  imports: [CommonModule, DatePipe, PaginationComponent],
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
          <div class="empty-state">
            <p class="empty-desc">جاري تحميل الإشعارات...</p>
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
                <div class="icon-wrapper icon-wrapper--primary">
                  <i class="bi bi-bell-fill"></i>
                </div>
                <div class="notification-row-body">
                  <div class="d-flex justify-content-between align-items-center gap-2">
                    <strong>{{ item.title || 'إشعار' }}</strong>
                    @if (item.createdAt) {
                      <span class="co-muted tabular">{{ item.createdAt | date: 'yyyy-MM-dd HH:mm' }}</span>
                    }
                  </div>
                  @if (item.body) {
                    <p class="mb-0 text-muted">{{ item.body }}</p>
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
