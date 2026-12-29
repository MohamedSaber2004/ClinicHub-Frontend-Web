import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import type { AdminUserOverviewDto } from '../../../core/models';
import { UserSubSidebarComponent } from '../../../shared';

@Component({
  selector: 'app-admin-user-requests',
  standalone: true,
  imports: [CommonModule, DatePipe, UserSubSidebarComponent],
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
            <div class="text-center text-muted py-4">جاري التحميل...</div>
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
                      <td>{{ r.requestedRole }}</td>
                      <td>
                        <span class="badge" [class.badge-success]="r.status === 1" [class.badge-warning]="r.status === 0" [class.badge-danger]="r.status === 2">
                          {{ r.status === 1 ? 'مقبول' : r.status === 2 ? 'مرفوض' : 'معلق' }}
                        </span>
                      </td>
                      <td>{{ r.requestedAt | date: 'shortDate' }}</td>
                      <td>{{ r.reviewedAt ? (r.reviewedAt | date: 'shortDate') : '—' }}</td>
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
}
