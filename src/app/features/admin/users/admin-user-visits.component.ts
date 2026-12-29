import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import type { AdminUserOverviewDto } from '../../../core/models';
import { UserSubSidebarComponent } from '../../../shared';

@Component({
  selector: 'app-admin-user-visits',
  standalone: true,
  imports: [CommonModule, DatePipe, UserSubSidebarComponent],
  template: `
    <div class="row g-3">
      <div class="col-lg-3">
        <app-user-sub-sidebar
          [userId]="userId()"
          activeSection="visits"
          [roles]="user()?.roles ?? []"
          [isFreelanceDoctor]="user()?.isFreelanceDoctor ?? false"
        />
      </div>

      <div class="col-lg-9">
        <div class="card p-3">
          <h1 class="h5 mb-3">الزيارات والتقييمات {{ user()?.fullName ? '— ' + user()!.fullName : '' }}</h1>
          @if (loading()) {
            <div class="text-center text-muted py-4">جاري التحميل...</div>
          } @else if ((user()?.recentVisits?.length ?? 0) === 0) {
            <div class="text-center text-muted py-4">لا توجد زيارات مسجلة</div>
          } @else {
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>التاريخ</th>
                    <th>الوقت</th>
                    <th>الطبيب</th>
                    <th>التخصص</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  @for (v of user()!.recentVisits; track v.appointmentId) {
                    <tr>
                      <td>{{ v.appointmentDate | date: 'shortDate' }}</td>
                      <td>{{ v.startTime }}</td>
                      <td class="fw-semibold">{{ v.doctorName }}</td>
                      <td>{{ v.specialty }}</td>
                      <td><span class="badge badge-info">{{ v.status }}</span></td>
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
export class AdminUserVisitsComponent implements OnInit {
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
