import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import type { DoctorDto } from '../../../core/models';
import { ImageFallbackDirective, SkeletonComponent, StarRatingComponent } from '../../../shared';

@Component({
  selector: 'app-admin-doctor-details',
  standalone: true,
  imports: [CommonModule, RouterLink, ImageFallbackDirective, StarRatingComponent, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-person-badge" aria-hidden="true"></i></span>
            ملف الطبيب
          </h1>
        </div>
        <div class="page-header-actions">
          <a routerLink="/admin/doctors" class="btn btn-ghost btn-sm">
            <i class="bi bi-arrow-right" aria-hidden="true"></i>
            العودة للأطباء
          </a>
        </div>
      </div>

      @if (loading()) {
        <app-skeleton variant="detail" ariaLabel="جاري تحميل ملف الطبيب..." />
      } @else if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      } @else if (doctor()) {
        <div class="card p-4 mb-3">
          <div class="d-flex align-items-center gap-3 mb-4">
            <img
              [src]="getImageUrl(doctor()!)"
              [alt]="getName(doctor()!)"
              appFallback="avatar"
              class="rounded-circle"
              width="72"
              height="72"
            />
            <div>
              <h2 class="h4 mb-1">{{ getName(doctor()!) }}</h2>
              <div class="text-muted mb-2">
                {{ getEmail(doctor()!) }} &middot; {{ getPhone(doctor()!) }}
              </div>
              <div class="d-flex flex-wrap align-items-center gap-2">
                <span class="badge badge-info">طبيب</span>
                <span class="badge badge-primary">{{ getSpecialization(doctor()!) }}</span>
                <span class="badge" [class.badge-success]="doctor()!.isActive !== false" [class.badge-danger]="doctor()!.isActive === false">
                  {{ doctor()!.isActive !== false ? 'نشط' : 'موقوف' }}
                </span>
                @if (doctor()!.rating !== null && doctor()!.rating !== undefined) {
                  <app-star-rating [value]="doctor()!.rating!" />
                }
              </div>
            </div>
          </div>

          <div class="row g-3">
            <div class="col-md-6"><strong>الاسم الكامل:</strong> {{ getName(doctor()!) }}</div>
            <div class="col-md-6"><strong>التخصص:</strong> {{ getSpecialization(doctor()!) }}</div>
            <div class="col-md-6"><strong>العيادة:</strong> {{ getClinicName(doctor()!) }}</div>
            <div class="col-md-6"><strong>تاريخ الإضافة:</strong> {{ getCreatedAt(doctor()!) ? (getCreatedAt(doctor()!) | date: 'yyyy-MM-dd') : '—' }}</div>
            <div class="col-md-6"><strong>البريد الإلكتروني:</strong> {{ getEmail(doctor()!) }}</div>
            <div class="col-md-6"><strong>الهاتف:</strong> {{ getPhone(doctor()!) }}</div>
            <div class="col-md-6"><strong>سنوات الخبرة:</strong> {{ doctor()!.yearsOfExperience ?? 0 }} سنة</div>
            <div class="col-md-6">
              <strong>الحالة:</strong>
              <span class="badge ms-2" [class.badge-success]="doctor()!.isActive !== false" [class.badge-danger]="doctor()!.isActive === false">
                {{ doctor()!.isActive !== false ? 'نشط' : 'موقوف' }}
              </span>
            </div>
          </div>
        </div>

        <div class="card p-4 mb-3">
          <h3 class="h5 mb-3">نبذة تعريفية</h3>
          <p class="mb-0" [class.text-muted]="!doctor()!.bio">
            {{ doctor()!.bio || 'لا توجد نبذة تعريفية مضافة.' }}
          </p>
        </div>

        <div class="card p-4">
          <h3 class="h5 mb-3">جدول العمل الأسبوعي</h3>
          @if (sortedAvailabilities(doctor()!).length > 0) {
            <div class="d-flex flex-column gap-2">
              @for (av of sortedAvailabilities(doctor()!); track av.id || av.dayOfWeek) {
                <div class="d-flex justify-content-between align-items-center border-bottom pb-2">
                  <span class="fw-semibold">{{ dayName(av.dayOfWeek) }}</span>
                  <span class="text-muted">{{ formatTime(av.startTime) }} — {{ formatTime(av.endTime) }}</span>
                </div>
              }
            </div>
          } @else {
            <p class="text-muted mb-0">لم يتم تحديد مواعيد عمل بعد.</p>
          }
        </div>
      }
    </div>
  `,
})
export class AdminDoctorDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminApi = inject(AdminApiService);

  readonly doctor = signal<DoctorDto | null>(null);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set('معرف الطبيب غير صالح');
      this.loading.set(false);
      return;
    }
    this.adminApi.getDoctorById(id).subscribe({
      next: (d) => {
        this.doctor.set(d);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err?.message || 'تعذر تحميل ملف الطبيب');
        this.loading.set(false);
      },
    });
  }

  getName(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['fullName'] as string) || (raw['userName'] as string) || '—';
  }

  getEmail(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['email'] as string) || (raw['userEmail'] as string) || '—';
  }

  getPhone(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['phoneNumber'] as string) || (raw['userPhoneNumber'] as string) || '—';
  }

  getImageUrl(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (
      (raw['profilePictureUrl'] as string) ||
      (raw['imageUrl'] as string) ||
      (raw['doctorImage'] as string) ||
      '/img/avatar-placeholder.svg'
    );
  }

  getSpecialization(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['specializationNameAr'] as string) || (raw['specializationName'] as string) || '—';
  }

  getClinicName(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['clinicName'] as string) || '—';
  }

  getCreatedAt(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['createdAt'] as string) || '';
  }

  sortedAvailabilities(d: DoctorDto) {
    const list = d.availabilities ?? [];
    return [...list].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  }

  dayName(day: number): string {
    switch (day) {
      case 0:
        return 'الأحد';
      case 1:
        return 'الإثنين';
      case 2:
        return 'الثلاثاء';
      case 3:
        return 'الأربعاء';
      case 4:
        return 'الخميس';
      case 5:
        return 'الجمعة';
      case 6:
        return 'السبت';
      default:
        return '—';
    }
  }

  formatTime(timeStr?: string | null): string {
    if (!timeStr) return '—';
    const parts = timeStr.split(':');
    const h = Number(parts[0]);
    if (parts.length < 2 || Number.isNaN(h)) return timeStr;
    const period = h >= 12 ? 'م' : 'ص';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${parts[1]} ${period}`;
  }
}
