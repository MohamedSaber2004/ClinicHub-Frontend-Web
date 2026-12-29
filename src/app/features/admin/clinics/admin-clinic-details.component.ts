import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';
import { environment } from '../../../../environments/environment';
import { AdminApiService } from '../services/admin-api.service';
import type { ClinicDetailsDto } from '../../../core/models';
import {
  ImageFallbackDirective,
  ModalService,
  StarRatingComponent,
  ToastService,
} from '../../../shared';

type ClinicTab = 'overview' | 'doctors' | 'staff' | 'ratings';

@Component({
  selector: 'app-admin-clinic-details',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    ImageFallbackDirective,
    StarRatingComponent,
  ],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-hospital" aria-hidden="true"></i></span>
            {{ clinic()?.nameAr || clinic()?.name || 'تفاصيل العيادة' }}
          </h1>
          <p class="page-header-subtitle">{{ clinic()?.email || '' }}</p>
        </div>
        <div class="page-header-actions">
          @if (clinic()) {
            <button
              type="button"
              class="btn btn-sm"
              [class.btn-danger]="clinic()!.isActive"
              [class.btn-primary]="!clinic()!.isActive"
              (click)="toggleStatus()"
            >
              {{ clinic()!.isActive ? 'تعطيل العيادة' : 'تفعيل العيادة' }}
            </button>
          }
          <a routerLink="/admin/clinics" class="btn btn-ghost btn-sm">
            <i class="bi bi-arrow-right" aria-hidden="true"></i>
            العودة للعيادات
          </a>
        </div>
      </div>

      @if (loading()) {
        <div class="card p-4 text-center text-muted">جاري تحميل تفاصيل العيادة...</div>
      } @else if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      } @else if (clinic()) {
        <ul class="nav nav-tabs mb-3" role="tablist">
          <li class="nav-item">
            <button type="button" class="nav-link" [class.active]="activeTab() === 'overview'" (click)="activeTab.set('overview')">
              نظرة عامة
            </button>
          </li>
          <li class="nav-item">
            <button type="button" class="nav-link" [class.active]="activeTab() === 'doctors'" (click)="activeTab.set('doctors')">
              الأطباء ({{ clinic()!.doctors?.length ?? 0 }})
            </button>
          </li>
          <li class="nav-item">
            <button type="button" class="nav-link" [class.active]="activeTab() === 'staff'" (click)="activeTab.set('staff')">
              الموظفون ({{ clinic()!.staff?.length ?? 0 }})
            </button>
          </li>
          <li class="nav-item">
            <button type="button" class="nav-link" [class.active]="activeTab() === 'ratings'" (click)="activeTab.set('ratings')">
              التقييمات ({{ clinic()!.totalRatings }})
            </button>
          </li>
        </ul>

        @if (activeTab() === 'overview') {
          <div class="row g-3">
            <div class="col-lg-8">
              <div class="card p-4">
                <div class="d-flex align-items-center gap-3 mb-3">
                  <img
                    [src]="clinic()!.imageUrl || clinic()!.logo || '/img/clinic-placeholder.svg'"
                    [alt]="clinic()!.nameAr || clinic()!.name"
                    appFallback="clinic"
                    class="rounded"
                    width="64"
                    height="64"
                  />
                  <div>
                    <h2 class="h5 mb-1">{{ clinic()!.nameAr || clinic()!.name }}</h2>
                    <span class="badge" [class.badge-success]="clinic()!.isActive" [class.badge-danger]="!clinic()!.isActive">
                      {{ clinic()!.isActive ? 'نشطة' : 'معطلة' }}
                    </span>
                  </div>
                </div>

                <div class="row g-3">
                  <div class="col-md-6"><strong>التخصص:</strong> {{ clinic()!.specializationNameAr || clinic()!.specializationName || '—' }}</div>
                  <div class="col-md-6"><strong>الهاتف:</strong> {{ clinic()!.phone || '—' }}</div>
                  <div class="col-md-6"><strong>المالك:</strong> {{ clinic()!.ownerName || '—' }}</div>
                  <div class="col-md-6"><strong>بريد المالك:</strong> {{ clinic()!.ownerEmail || '—' }}</div>
                  <div class="col-12"><strong>العنوان:</strong> {{ clinic()!.addressAr || clinic()!.address || '—' }}</div>
                  <div class="col-12"><strong>الوصف:</strong> {{ clinic()!.arDescription || clinic()!.description || '—' }}</div>
                </div>
              </div>
            </div>

            <div class="col-lg-4">
              <div class="card p-4 h-100">
                <h3 class="h6 mb-3">الموقع على الخريطة</h3>
                @if (showMap()) {
                  <div class="form-hint mb-2">اسحب الدبوس أو انقر على الخريطة لتعديل الموقع</div>
                  <div #detailsMapContainer class="settings-map mb-3" role="application" aria-label="خريطة موقع العيادة"></div>
                } @else {
                  <div class="alert alert-warning mb-3" role="alert">
                    خرائط Google غير متاحة حالياً. يمكنك تعديل الإحداثيات يدوياً.
                  </div>
                }
                <form [formGroup]="locationForm" (ngSubmit)="saveLocation()">
                  <div class="mb-2">
                    <label class="form-label">خط العرض (Latitude)</label>
                    <input type="number" step="any" class="form-input" formControlName="latitude" (change)="syncMarkerFromInputs()" />
                  </div>
                  <div class="mb-3">
                    <label class="form-label">خط الطول (Longitude)</label>
                    <input type="number" step="any" class="form-input" formControlName="longitude" (change)="syncMarkerFromInputs()" />
                  </div>
                  <button type="submit" class="btn btn-primary btn-sm w-100" [disabled]="savingLocation()">
                    {{ savingLocation() ? 'جاري التحديث...' : 'تحديث الإحداثيات' }}
                  </button>
                </form>
                @if (mapsUrl()) {
                  <a [href]="mapsUrl()" target="_blank" rel="noopener" class="btn btn-ghost btn-sm w-100 mt-2">
                    <i class="bi bi-geo-alt" aria-hidden="true"></i>
                    فتح في خرائط جوجل
                  </a>
                }
              </div>
            </div>
          </div>
        }

        @if (activeTab() === 'doctors') {
          <div class="card p-3">
            @if ((clinic()!.doctors?.length ?? 0) === 0) {
              <div class="text-center text-muted py-4">لا يوجد أطباء مسجلون في هذه العيادة</div>
            } @else {
              <div class="table-responsive">
                <table class="custom-table">
                  <thead>
                    <tr>
                      <th>الطبيب</th>
                      <th>التخصص</th>
                      <th>الهاتف</th>
                      <th>الحالة</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (d of clinic()!.doctors ?? []; track d.id) {
                      <tr>
                        <td class="fw-semibold">{{ d.fullName }}</td>
                        <td>{{ d.specializationName || '—' }}</td>
                        <td>{{ d.phoneNumber || '—' }}</td>
                        <td>
                          <span class="badge" [class.badge-success]="d.isActive !== false" [class.badge-danger]="d.isActive === false">
                            {{ d.isActive !== false ? 'نشط' : 'موقوف' }}
                          </span>
                        </td>
                        <td>
                          <a [routerLink]="['/admin/doctors', d.id]" class="btn btn-ghost btn-sm">الملف</a>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }

        @if (activeTab() === 'staff') {
          <div class="card p-3">
            @if ((clinic()!.staff?.length ?? 0) === 0) {
              <div class="text-center text-muted py-4">لا يوجد موظفون مسجلون في هذه العيادة</div>
            } @else {
              <div class="table-responsive">
                <table class="custom-table">
                  <thead>
                    <tr>
                      <th>الاسم</th>
                      <th>البريد الإلكتروني</th>
                      <th>الهاتف</th>
                      <th>الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (s of clinic()!.staff ?? []; track s.id) {
                      <tr>
                        <td class="fw-semibold">{{ s.fullName }}</td>
                        <td>{{ s.email || '—' }}</td>
                        <td>{{ s.phoneNumber || '—' }}</td>
                        <td>
                          <span class="badge" [class.badge-success]="s.isActive" [class.badge-danger]="!s.isActive">
                            {{ s.isActive ? 'نشط' : 'موقوف' }}
                          </span>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }

        @if (activeTab() === 'ratings') {
          <div class="card p-3">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="h3 mb-0">{{ (clinic()!.averageRating ?? 0).toFixed(1) }}</div>
              <app-star-rating [value]="clinic()!.averageRating ?? 0" />
              <span class="text-muted small">({{ clinic()!.totalRatings }} تقييم)</span>
            </div>
            @if ((clinic()!.recentRatings?.length ?? 0) === 0) {
              <div class="text-center text-muted py-4">لا توجد تقييمات حديثة</div>
            } @else {
              <div class="list-group list-group-flush">
                @for (r of clinic()!.recentRatings ?? []; track r.id) {
                  <div class="list-group-item">
                    <div class="d-flex justify-content-between align-items-center mb-1">
                      <strong>{{ r.userName || 'مستخدم' }}</strong>
                      <span class="small text-muted">{{ r.createdAt | date: 'shortDate' }}</span>
                    </div>
                    <app-star-rating [value]="r.value" />
                    @if (r.review) {
                      <p class="mb-0 mt-1 text-muted">{{ r.review }}</p>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      }
    </div>
  `,
})
export class AdminClinicDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminApi = inject(AdminApiService);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  @ViewChild('detailsMapContainer') private detailsMapContainer?: ElementRef<HTMLDivElement>;
  private mapInstance: google.maps.Map | null = null;
  private markerInstance: google.maps.Marker | null = null;

  readonly hasMapKey = Boolean((environment.googleMapsApiKey ?? '').trim());
  readonly mapFailed = signal<boolean>(false);

  showMap(): boolean {
    return this.hasMapKey && !this.mapFailed();
  }

  readonly clinic = signal<ClinicDetailsDto | null>(null);
  readonly loading = signal<boolean>(true);
  readonly savingLocation = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly activeTab = signal<ClinicTab>('overview');

  readonly locationForm = this.fb.group({
    latitude: [0, Validators.required],
    longitude: [0, Validators.required],
  });

  mapsUrl(): string {
    const c = this.clinic();
    if (!c?.lat || !c?.lng) return '';
    return `https://www.google.com/maps?q=${c.lat},${c.lng}`;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set('معرف العيادة غير صالح');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.adminApi.getClinicDetails(id).subscribe({
      next: (data) => {
        this.clinic.set(data);
        this.locationForm.patchValue({
          latitude: data.lat ?? 0,
          longitude: data.lng ?? 0,
        });
        this.loading.set(false);
        if (this.hasMapKey) {
          setTimeout(() => void this.initDetailsMap(), 0);
        }
      },
      error: (err) => {
        this.errorMessage.set(err?.message || 'تعذر تحميل تفاصيل العيادة');
        this.loading.set(false);
      },
    });
  }

  private async initDetailsMap(): Promise<void> {
    if (!this.detailsMapContainer?.nativeElement || !this.hasMapKey) return;
    try {
      setOptions({
        key: environment.googleMapsApiKey,
        v: 'weekly',
        language: 'ar',
        region: 'EG',
        libraries: ['places'],
      });
      const { Map } = (await importLibrary('maps')) as google.maps.MapsLibrary;
      const lat = Number(this.locationForm.controls.latitude.value) || 30.0444;
      const lng = Number(this.locationForm.controls.longitude.value) || 31.2357;
      const center = { lat, lng };

      const map = new Map(this.detailsMapContainer.nativeElement, {
        center,
        zoom: 14,
        minZoom: 3,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      });

      const marker = new google.maps.Marker({
        position: center,
        map,
        draggable: true,
      });

      map.addListener('click', (e: google.maps.MapMouseEvent) => {
        if (!e.latLng) return;
        marker.setPosition(e.latLng);
        this.locationForm.patchValue({
          latitude: Number(e.latLng.lat().toFixed(6)),
          longitude: Number(e.latLng.lng().toFixed(6)),
        });
      });

      marker.addListener('dragend', () => {
        const pos = marker.getPosition();
        if (!pos) return;
        this.locationForm.patchValue({
          latitude: Number(pos.lat().toFixed(6)),
          longitude: Number(pos.lng().toFixed(6)),
        });
      });

      this.mapInstance = map;
      this.markerInstance = marker;
    } catch {
      this.mapFailed.set(true);
    }
  }

  syncMarkerFromInputs(): void {
    const lat = Number(this.locationForm.controls.latitude.value);
    const lng = Number(this.locationForm.controls.longitude.value);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const pos = { lat, lng };
    this.markerInstance?.setPosition(pos);
    this.mapInstance?.setCenter(pos);
  }

  async toggleStatus(): Promise<void> {
    const c = this.clinic();
    if (!c) return;
    const label = c.isActive ? 'تعطيل' : 'تفعيل';
    const ok = await this.modal.confirm(`هل أنت متأكد من ${label} عيادة «${c.nameAr || c.name}»؟`);
    if (!ok) return;

    const obs = c.isActive
      ? this.adminApi.deactivateClinic(c.id)
      : this.adminApi.activateClinic(c.id);

    obs.subscribe({
      next: () => {
        this.toast.success(`تم ${label} العيادة بنجاح`);
        this.load();
      },
      error: (err) => this.toast.error(err?.message || `تعذر ${label} العيادة`),
    });
  }

  saveLocation(): void {
    const c = this.clinic();
    if (!c || this.locationForm.invalid) return;
    this.savingLocation.set(true);
    const v = this.locationForm.getRawValue();
    // PUT /admin/clinics/{id} expects latitude/longitude (GET returns lat/lng)
    this.adminApi
      .updateClinic(c.id, {
        id: c.id,
        name: c.name,
        nameAr: c.nameAr,
        email: c.email || '',
        phone: c.phone,
        address: c.address,
        addressAr: c.addressAr,
        specializationId: c.specializationId,
        latitude: v.latitude,
        longitude: v.longitude,
      })
      .subscribe({
        next: () => {
          this.toast.success('تم تحديث موقع العيادة بنجاح');
          this.savingLocation.set(false);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تحديث الموقع');
          this.savingLocation.set(false);
        },
      });
  }
}
