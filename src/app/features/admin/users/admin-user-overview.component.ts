import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import type { AdminUserOverviewDto } from '../../../core/models';
import { ImageFallbackDirective, SkeletonComponent, UserSubSidebarComponent } from '../../../shared';

@Component({
  selector: 'app-admin-user-overview',
  standalone: true,
  imports: [CommonModule, DatePipe, DecimalPipe, ImageFallbackDirective, UserSubSidebarComponent, SkeletonComponent],
  template: `
    <div class="row g-3">
      <div class="col-lg-3">
        <app-user-sub-sidebar
          [userId]="userId()"
          activeSection="overview"
          [roles]="user()?.roles ?? []"
          [isFreelanceDoctor]="user()?.isFreelanceDoctor ?? false"
        />
      </div>

      <div class="col-lg-9">
        @if (loading()) {
          <app-skeleton variant="profile" ariaLabel="جاري تحميل بيانات المستخدم..." />
        } @else if (errorMessage()) {
          <div class="alert alert-danger">{{ errorMessage() }}</div>
        } @else if (user()) {
          <div class="card p-4 mb-3">
            <div class="d-flex align-items-center gap-3 mb-4">
              <img
                [src]="resolveImage(user()!.imageUrl || user()!.image) || '/img/avatar-placeholder.svg'"
                [alt]="user()!.fullName"
                appFallback="avatar"
                class="rounded-circle"
                width="64"
                height="64"
              />
              <div>
                <h1 class="h4 mb-1">{{ user()!.fullName }}</h1>
                <div class="text-muted">{{ user()!.email }} · {{ user()!.phone || '—' }}</div>
                <div class="d-flex flex-wrap gap-1 mt-1">
                  <span class="badge" [class.badge-success]="user()!.isActive" [class.badge-danger]="!user()!.isActive">
                    {{ user()!.isActive ? 'نشط' : 'غير نشط' }}
                  </span>
                  @for (badge of getRoleBadges(user()!.roles, user()!.isFreelanceDoctor); track badge.label) {
                    <span class="badge" [class]="badge.cssClass">{{ badge.label }}</span>
                  }
                </div>
              </div>
            </div>

            <div class="stats-grid">
              <div class="stat-card">
                <div class="icon-wrapper icon-wrapper--blue"><i class="bi bi-calendar-check" aria-hidden="true"></i></div>
                <div class="stat-info">
                  <div class="stat-value">{{ user()!.totalAppointments | number }}</div>
                  <div class="stat-label">إجمالي المواعيد</div>
                </div>
              </div>
              <div class="stat-card">
                <div class="icon-wrapper icon-wrapper--green"><i class="bi bi-clipboard2-check" aria-hidden="true"></i></div>
                <div class="stat-info">
                  <div class="stat-value">{{ user()!.totalVisits | number }}</div>
                  <div class="stat-label">إجمالي الزيارات</div>
                </div>
              </div>
              <div class="stat-card">
                <div class="icon-wrapper icon-wrapper--amber"><i class="bi bi-cash" aria-hidden="true"></i></div>
                <div class="stat-info">
                  <div class="stat-value">{{ user()!.totalSpent | number }}</div>
                  <div class="stat-label">إجمالي المدفوعات</div>
                </div>
              </div>
              <div class="stat-card">
                <div class="icon-wrapper icon-wrapper--primary"><i class="bi bi-star" aria-hidden="true"></i></div>
                <div class="stat-info">
                  <div class="stat-value">{{ user()!.reviewCount > 0 && user()!.avgRating != null ? (user()!.avgRating | number: '1.1-1') : '—' }}</div>
                  <div class="stat-label">متوسط التقييم {{ user()!.reviewCount > 0 ? '(' + user()!.reviewCount + ' تقييم)' : '' }}</div>
                </div>
              </div>
            </div>

            <div class="small text-muted mt-3">
              تاريخ إنشاء الحساب: {{ user()!.createdAt | date: 'medium' }}
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class AdminUserOverviewComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminApi = inject(AdminApiService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);

  resolveImage(url?: string | null): string {
    return url ? this.urlResolver.resolve(url) : '';
  }

  readonly userId = signal<string>('');
  readonly user = signal<AdminUserOverviewDto | null>(null);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.userId.set(id);
    if (!id) {
      this.errorMessage.set('معرف المستخدم غير صالح');
      this.loading.set(false);
      return;
    }
    this.adminApi.getUserOverview(id).subscribe({
      next: (u) => {
        this.user.set(u);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err?.message || 'تعذر تحميل بيانات المستخدم');
        this.loading.set(false);
      },
    });
  }

  getRoleBadges(roles: string[] | undefined, isFreelance: boolean | undefined): { label: string; cssClass: string }[] {
    if (!roles || roles.length === 0) {
      return [{ label: 'مريض', cssClass: 'badge-subtle' }];
    }
    return roles.map((r) => {
      if (r === 'Doctor' && isFreelance) {
        return { label: 'طبيب حر', cssClass: 'badge-warning' };
      }
      if (r === 'SuperAdmin' || r === 'SystemAdmin') {
        return { label: 'مدير النظام', cssClass: 'badge-info' };
      }
      if (r === 'ClinicOwner' || r === 'ClinicManager') {
        return { label: 'مدير عيادة', cssClass: 'badge-info' };
      }
      if (r === 'Doctor') {
        return { label: 'طبيب', cssClass: 'badge-info' };
      }
      if (r === 'ClinicStaff' || r === 'Staff') {
        return { label: 'موظف', cssClass: 'badge-info' };
      }
      return { label: 'مريض', cssClass: 'badge-info' };
    });
  }
}
