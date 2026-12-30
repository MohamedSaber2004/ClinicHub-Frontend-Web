import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import type { AdminUserOverviewDto } from '../../../core/models';
import { SkeletonComponent, UserSubSidebarComponent } from '../../../shared';

@Component({
  selector: 'app-admin-user-requests',
  standalone: true,
  imports: [CommonModule, DatePipe, UserSubSidebarComponent, SkeletonComponent],
  template: `
    <div class="row g-3">
      <div class="col-lg-3">
        <app-user-sub-sidebar
          [userId]="userId()"
          activeSection="requests"
          [roles]="user()?.roles ?? []"
          [isFreelanceDoctor]="user()?.isFreelanceDoctor ?? false"
        />
      </div>

      <div class="col-lg-9">
        <div class="card p-3">
          <h1 class="h5 mb-3">الطلبات {{ user()?.fullName ? '— ' + user()!.fullName : '' }}</h1>
          @if (loading()) {
            <app-skeleton variant="table" [rows]="4" [columns]="4" />
          } @else if ((user()?.requests?.length ?? 0) === 0) {
            <div class="text-center text-muted py-4">لا توجد طلبات مسجلة</div>
          } @else {
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>الدور المطلوب</th>
                    <th>الحالة</th>
                    <th>تاريخ الطلب</th>
                    <th>تاريخ المراجعة</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of user()!.requests; track r.requestId) {
                    <tr>
                      <td><span class="badge badge-info">{{ getRoleLabel(r.requestedRole) }}</span></td>
                      <td>
                        <span class="badge" [class]="getStatusClass(r.status)">
                          {{ getStatusLabel(r.status) }}
                        </span>
                      </td>
                      <td>{{ r.requestedAt | date: 'yyyy-MM-dd' }}</td>
                      <td>{{ r.reviewedAt ? (r.reviewedAt | date: 'yyyy-MM-dd') : '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class AdminUserRequestsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminApi = inject(AdminApiService);

  readonly userId = signal<string>('');
  readonly user = signal<AdminUserOverviewDto | null>(null);
  readonly loading = signal<boolean>(true);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.userId.set(id);
    if (!id) {
      this.loading.set(false);
      return;
    }
    this.adminApi.getUserOverview(id).subscribe({
      next: (u) => {
        this.user.set(u);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  getRoleLabel(role: number): string {
    switch (role) {
      case 16:
        return 'مدير عيادة';
      case 4:
        return 'طبيب';
      case 8:
        return 'موظف عيادة';
      default:
        return 'غير معروف';
    }
  }

  getStatusLabel(status: number): string {
    switch (status) {
      case 0:
        return 'قيد الانتظار';
      case 1:
        return 'مقبول';
      case 2:
        return 'مرفوض';
      default:
        return '—';
    }
  }

  getStatusClass(status: number): string {
    switch (status) {
      case 0:
        return 'badge-warning';
      case 1:
        return 'badge-success';
      case 2:
        return 'badge-danger';
      default:
        return 'badge-subtle';
    }
  }
}
