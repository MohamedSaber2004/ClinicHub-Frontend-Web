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
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <h1 class="h5 mb-0">مدفوعات المستخدم {{ user()?.fullName ? '— ' + user()!.fullName : '' }}</h1>
            <select
              class="form-select form-select-sm"
              style="width: auto; min-width: 150px;"
              aria-label="تصفية المدفوعات حسب الحالة"
              [value]="statusFilter()"
              (change)="statusFilter.set($any($event.target).value)"
            >
              <option value="all">كل الحالات</option>
              <option value="0">معلق</option>
              <option value="1">مدفوع</option>
              <option value="2">فاشل</option>
              <option value="3">مسترجع</option>
            </select>
          </div>
          @if (loading()) {
            <app-skeleton variant="table" [rows]="4" [columns]="5" />
          } @else if (errorMessage()) {
            <div class="alert alert-danger">{{ errorMessage() }}</div>
          } @else if (filteredPayments().length === 0) {
            <div class="text-center text-muted py-4">لا توجد مدفوعات مطابقة</div>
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
                  @for (p of filteredPayments(); track p.paymentId) {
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
  readonly errorMessage = signal<string | null>(null);
  readonly statusFilter = signal<string>('all');

  filteredPayments() {
    const list = this.user()?.payments ?? [];
    const f = this.statusFilter();
    return f === 'all' ? list : list.filter((p) => String(p.status) === f);
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id') ?? '';
      this.userId.set(id);
      if (!id) {
        this.errorMessage.set('معرف المستخدم غير صالح');
        this.loading.set(false);
        return;
      }
      this.loading.set(true);
      this.errorMessage.set(null);
      this.adminApi.getUserOverview(id).subscribe({
        next: (u) => {
          this.user.set(u);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(err?.message || 'تعذر تحميل المدفوعات');
          this.loading.set(false);
        },
      });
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
