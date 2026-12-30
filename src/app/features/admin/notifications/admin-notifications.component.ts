import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { AdminApiService } from '../services/admin-api.service';
import type { NotificationDto } from '../../../core/models';
import { PaginationComponent, SkeletonComponent } from '../../../shared';

@Component({
  selector: 'app-admin-notifications',
  standalone: true,
  imports: [CommonModule, DatePipe, PaginationComponent, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-bell" aria-hidden="true"></i></span>
            الإشعارات
          </h1>
          <p class="page-header-subtitle">مركز إشعارات المشرف العام</p>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-warning">{{ errorMessage() }}</div>
      }

      <div class="card p-3">
        @if (loading()) {
          <app-skeleton variant="list" [count]="5" ariaLabel="جاري تحميل الإشعارات..." />
        } @else if (notifications().length === 0) {
          <div class="text-center text-muted py-4">لا توجد إشعارات</div>
        } @else {
          <div class="list-group list-group-flush">
            @for (n of notifications(); track n.id) {
              <div class="list-group-item d-flex gap-3 align-items-start" [class.bg-light]="!n.isRead">
                <div class="icon-wrapper icon-wrapper--primary">
                  <i class="bi bi-bell" aria-hidden="true"></i>
                </div>
                <div class="flex-grow-1">
                  <div class="d-flex justify-content-between align-items-center">
                    <strong>{{ n['titleAr'] || n.title || 'إشعار' }}</strong>
                    @if (!n.isRead) {
                      <span class="badge badge-primary">جديد</span>
                    }
                  </div>
                  @if (n['bodyAr'] || n.body) {
                    <p class="mb-1 text-muted small">{{ n['bodyAr'] || n.body }}</p>
                  }
                  @if (n.createdAt) {
                    <div class="small text-muted">{{ n.createdAt | date: 'medium' }}</div>
                  }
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
export class AdminNotificationsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  readonly notifications = signal<NotificationDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  ngOnInit(): void {
    this.load();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.adminApi.getNotifications(this.pageNumber(), this.pageSize()).subscribe({
      next: (res) => {
        this.notifications.set(res.items);
        this.totalCount.set(res.totalCount);
        this.totalPages.set(res.totalPages);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err?.message || 'تعذر تحميل الإشعارات');
        this.loading.set(false);
      },
    });
  }
}
