import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import type { AdminUserOverviewDto } from '../../../core/models';
import { SkeletonComponent, UserSubSidebarComponent } from '../../../shared';

@Component({
  selector: 'app-admin-user-visits',
  standalone: true,
  imports: [CommonModule, DatePipe, UserSubSidebarComponent, SkeletonComponent],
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
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <h1 class="h5 mb-0">الزيارات والتقييمات {{ user()?.fullName ? '— ' + user()!.fullName : '' }}</h1>
            <select
              class="form-select form-select-sm"
              style="width: auto; min-width: 150px;"
              aria-label="تصفية الزيارات حسب الحالة"
              [value]="statusFilter()"
              (change)="statusFilter.set($any($event.target).value)"
            >
              <option value="all">كل الحالات</option>
              <option value="0">معلق</option>
              <option value="1">مؤكد</option>
              <option value="2">ملغي</option>
              <option value="3">مكتمل</option>
              <option value="4">محجوز</option>
              <option value="5">لم يحضر</option>
            </select>
          </div>
          @if (loading()) {
            <app-skeleton variant="table" [rows]="4" [columns]="5" />
          } @else if (errorMessage()) {
            <div class="alert alert-danger">{{ errorMessage() }}</div>
          } @else if (filteredVisits().length === 0) {
            <div class="text-center text-muted py-4">لا توجد زيارات مطابقة</div>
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
                  @for (v of filteredVisits(); track v.appointmentId) {
                    <tr>
                      <td>{{ v.appointmentDate | date: 'yyyy-MM-dd' }}</td>
                      <td>{{ v.startTime }}</td>
                      <td class="fw-semibold">{{ v.doctorName }}</td>
                      <td>{{ v.specialty }}</td>
                      <td><span class="badge" [class]="getStatusClass(v.status)">{{ getStatusLabel(v.status) }}</span></td>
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
  readonly errorMessage = signal<string | null>(null);
  readonly statusFilter = signal<string>('all');

  filteredVisits() {
    const visits = this.user()?.recentVisits ?? [];
    const f = this.statusFilter();
    return f === 'all' ? visits : visits.filter((v) => String(v.status) === f);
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
          this.errorMessage.set(err?.message || 'تعذر تحميل الزيارات والتقييمات');
          this.loading.set(false);
        },
      });
    });
  }

  getStatusLabel(status: number): string {
    switch (status) {
      case 0:
        return 'معلق';
      case 1:
        return 'مؤكد';
      case 2:
        return 'ملغي';
      case 3:
        return 'مكتمل';
      case 4:
        return 'محجوز';
      case 5:
        return 'لم يحضر';
      case 6:
        return 'مقبول';
      case 7:
        return 'مرفوض';
      default:
        return '—';
    }
  }

  getStatusClass(status: number): string {
    switch (status) {
      case 3:
        return 'badge-success';
      case 2:
      case 5:
      case 7:
        return 'badge-danger';
      case 0:
      case 1:
      case 4:
      case 6:
        return 'badge-info';
      default:
        return 'badge-subtle';
    }
  }
}
