import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import type { DoctorDto } from '../../../core/models';
import { ImageFallbackDirective, StarRatingComponent } from '../../../shared';

@Component({
  selector: 'app-admin-doctor-details',
  standalone: true,
  imports: [CommonModule, RouterLink, ImageFallbackDirective, StarRatingComponent],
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
        <div class="card p-4 text-center text-muted">جاري تحميل ملف الطبيب...</div>
      } @else if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      } @else if (doctor()) {
        <div class="card p-4">
          <div class="d-flex align-items-center gap-3 mb-4">
            <img
              [src]="doctor()!.imageUrl || doctor()!.doctorImage || '/img/avatar-placeholder.svg'"
              [alt]="doctor()!.fullName"
              appFallback="avatar"
              class="rounded-circle"
              width="72"
              height="72"
            />
            <div>
              <h2 class="h4 mb-1">{{ doctor()!.fullName }}</h2>
              <div class="text-muted">{{ doctor()!.specializationNameAr || doctor()!.specializationName || '—' }}</div>
              @if (doctor()!.rating !== null && doctor()!.rating !== undefined) {
                <app-star-rating [value]="doctor()!.rating!" />
              }
            </div>
          </div>

          <div class="row g-3">
            <div class="col-md-6"><strong>البريد الإلكتروني:</strong> {{ doctor()!.email || '—' }}</div>
            <div class="col-md-6"><strong>الهاتف:</strong> {{ doctor()!.phoneNumber || '—' }}</div>
            <div class="col-md-6"><strong>سنوات الخبرة:</strong> {{ doctor()!.yearsOfExperience ?? 0 }}</div>
            <div class="col-md-6">
              <strong>الحالة:</strong>
              <span class="badge ms-2" [class.badge-success]="doctor()!.isActive !== false" [class.badge-danger]="doctor()!.isActive === false">
                {{ doctor()!.isActive !== false ? 'نشط' : 'موقوف' }}
              </span>
            </div>
            <div class="col-12"><strong>النبذة:</strong> {{ doctor()!.bio || 'لا توجد نبذة مسجلة.' }}</div>
          </div>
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
}
