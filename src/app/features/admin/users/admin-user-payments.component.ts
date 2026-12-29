import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import type { AdminUserOverviewDto } from '../../../core/models';
import { UserSubSidebarComponent } from '../../../shared';

@Component({
  selector: 'app-admin-user-payments',
  standalone: true,
  imports: [CommonModule, DatePipe, DecimalPipe, UserSubSidebarComponent],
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
            <div class="text-center text-muted py-4">جاري التحميل...</div>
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
                      <td class="fw-semibold">{{ p.amount | number }} {{ p.currency }}</td>
                      <td>{{ p.type === 0 ? 'موعد' : p.type === 1 ? 'اشتراك' : 'إعلان' }}</td>
                      <td>{{ p.method === 0 ? 'نقدي' : 'Paymob' }}</td>
                      <td>
                        <span class="badge" [class.badge-success]="p.status === 1" [class.badge-warning]="p.status === 0" [class.badge-danger]="p.status === 2">
                          {{ p.status === 1 ? 'ناجح' : p.status === 2 ? 'فاشل' : p.status === 3 ? 'مسترد' : 'معلق' }}
                        </span>
                      </td>
                      <td>{{ p.createdAt | date: 'shortDate' }}</td>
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
}
