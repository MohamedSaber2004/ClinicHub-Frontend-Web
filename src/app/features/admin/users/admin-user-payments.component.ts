import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import type { AdminUserOverviewDto } from '../../../core/models';
import { SkeletonComponent, UserSubSidebarComponent } from '../../../shared';

@Component({
  selector: 'app-admin-user-payments',
  standalone: true,
  imports: [CommonModule, DatePipe, DecimalPipe, UserSubSidebarComponent, SkeletonComponent],
  template: `
    <div class="row g-3">
      <div class="col-lg-3">
        <app-user-sub-sidebar
          [userId]="userId()"
          activeSection="payments"
          [roles]="user()?.roles ?? []"
          [isFreelanceDoctor]="user()?.isFreelanceDoctor ?? false"
        />
      </div>

      <div class="col-lg-9">
        <div class="card p-3">
          <h1 class="h5 mb-3">مدفوعات المستخدم {{ user()?.fullName ? '— ' + user()!.fullName : '' }}</h1>
          @if (loading()) {
            <app-skeleton variant="table" [rows]="4" [columns]="5" />
          } @else if ((user()?.payments?.length ?? 0) === 0) {
            <div class="text-center text-muted py-4">لا توجد مدفوعات مسجلة</div>
          } @else {
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>المبلغ</th>
                    <th>النوع</th>
                    <th>الوسيلة</th>
                    <th>الحالة</th>
                    <th>التاريخ</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of user()!.payments; track p.paymentId) {
                    <tr>
                      <td class="fw-semibold">{{ p.amount | number: '1.2-2' }} {{ p.currency || 'ج.م' }}</td>
                      <td><span class="badge badge-subtle">{{ getTypeLabel(p.type) }}</span></td>
                      <td>{{ getMethodLabel(p.method) }}</td>
                      <td>
                        <span class="badge" [class]="getStatusClass(p.status)">
                          {{ getStatusLabel(p.status) }}
                        </span>
                      </td>
                      <td>{{ p.createdAt | date: 'yyyy-MM-dd' }}</td>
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
export class AdminUserPaymentsComponent implements OnInit {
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

  getTypeLabel(type: number): string {
    switch (type) {
      case 0:
        return 'اشتراك';
      case 1:
        return 'موعد';
      case 2:
        return 'إعلان';
      default:
        return '—';
    }
  }

  getMethodLabel(method: number): string {
    switch (method) {
      case 0:
        return 'نقدي';
      case 1:
        return 'محفظة إلكترونية';
      case 2:
        return 'بطاقة ائتمانية';
      default:
        return '—';
    }
  }

  getStatusLabel(status: number): string {
    switch (status) {
      case 0:
        return 'معلق';
      case 1:
        return 'مدفوع';
      case 2:
        return 'فاشل';
      case 3:
        return 'مسترجع';
      default:
        return '—';
    }
  }

  getStatusClass(status: number): string {
    switch (status) {
      case 1:
        return 'badge-success';
      case 2:
        return 'badge-danger';
      case 0:
        return 'badge-warning';
      default:
        return 'badge-info';
    }
  }
}
