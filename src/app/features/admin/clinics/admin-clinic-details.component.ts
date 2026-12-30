import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  disposeGoogleMap,
  loadGoogleMapsLibrary,
  refreshGoogleMapLayout,
} from '../../../core/utils/google-maps-loader';
import { environment } from '../../../../environments/environment';
import { AdminApiService } from '../services/admin-api.service';
import { AttachmentService } from '../../../core/services/attachment.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import { SpecializationService } from '../../../core/services/specialization.service';
import { MediaType, type ClinicDetailsDto, type SpecializationDto } from '../../../core/models';
import {
  ImageFallbackDirective,
  ModalService,
  SkeletonComponent,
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
    SkeletonComponent,
    StarRatingComponent,
  ],
  template: `
    <div class="ad-page">
      @if (loading()) {
        <app-skeleton variant="detail" ariaLabel="جاري تحميل تفاصيل العيادة..." />
      } @else if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      } @else if (clinic()) {
        <!-- Hero Card -->
        <div class="clinic-detail-header ad-hero">
          <div class="cdh-image">
            <img
              [src]="resolveLogo(clinic()!.imageUrl || clinic()!.logo) || '/img/clinic-placeholder.svg'"
              [alt]="clinic()!.nameAr || clinic()!.name"
              appFallback="clinic"
            />
          </div>
          <div class="cdh-info">
            <h2 class="cdh-name">{{ clinic()!.nameAr || clinic()!.name || 'تفاصيل العيادة' }}</h2>
            @if (clinic()!.specializationNameAr || clinic()!.specializationName) {
              <div class="cdh-specs">
                <span class="spec-pill">{{ clinic()!.specializationNameAr || clinic()!.specializationName }}</span>
              </div>
            }
            <div class="cdh-meta">
              <div class="cdh-rating">
                <app-star-rating [value]="clinic()!.averageRating ?? 0" />
                <span dir="ltr">{{ (clinic()!.averageRating ?? 0).toFixed(1) }}</span>
              </div>
              <span class="cdh-status">
                <span class="badge badge--dot" [class.badge-success]="clinic()!.isActive" [class.badge-danger]="!clinic()!.isActive">
                  {{ clinic()!.isActive ? 'نشط' : 'غير نشط' }}
                </span>
              </span>
            </div>
            @if (clinic()!.arDescription || clinic()!.description) {
              <p class="cdh-desc">{{ clinic()!.arDescription || clinic()!.description }}</p>
            }
            <div class="cdh-contact">
              @if (clinic()!.addressAr || clinic()!.address) {
                <span>{{ clinic()!.addressAr || clinic()!.address }}</span>
              }
              @if (clinic()!.phone) {
                <span dir="ltr">{{ clinic()!.phone }}</span>
              }
              @if (clinic()!.email) {
                <span dir="ltr">{{ clinic()!.email }}</span>
              }
              @if (clinic()!.ownerName) {
                <span>المدير: {{ clinic()!.ownerName }}</span>
              }
              @if (clinic()!.ownerEmail) {
                <span>البريد: <span dir="ltr">{{ clinic()!.ownerEmail }}</span></span>
              }
            </div>
          </div>
          <div class="cdh-actions">
            <a routerLink="/admin/clinics" class="btn btn-ghost btn-sm">
              <i class="bi bi-arrow-right" aria-hidden="true"></i>
              العودة للعيادات
            </a>
            <button type="button" class="btn btn-secondary btn-sm" (click)="openEditModal()">
              <i class="bi bi-pencil" aria-hidden="true"></i>
              تعديل البيانات
            </button>
            <button
              type="button"
              class="btn btn-sm"
              [class.btn-danger]="clinic()!.isActive"
              [class.btn-primary]="!clinic()!.isActive"
              (click)="toggleStatus()"
            >
              {{ clinic()!.isActive ? 'تعطيل العيادة' : 'تفعيل العيادة' }}
            </button>
          </div>
        </div>

        <!-- Tabs -->
        <div class="detail-tabs">
          <ul class="nav nav-tabs ad-tabs mb-3" role="tablist">
            <li class="nav-item">
              <button type="button" class="nav-link" [class.active]="activeTab() === 'overview'" (click)="setTab('overview')">
                نظرة عامة
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link" [class.active]="activeTab() === 'doctors'" (click)="setTab('doctors')">
                الأطباء ({{ clinic()!.doctors?.length ?? 0 }})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link" [class.active]="activeTab() === 'staff'" (click)="setTab('staff')">
                الموظفين ({{ clinic()!.staff?.length ?? 0 }})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link" [class.active]="activeTab() === 'ratings'" (click)="setTab('ratings')">
                التقييمات ({{ clinic()!.totalRatings }})
              </button>
            </li>
          </ul>

          <div class="ad-tabs-panel">
            @if (activeTab() === 'overview') {
              <div class="stats-grid stagger mb-3">
                <div class="stat-card stat-card--brass">
                  <div class="stat-info">
                    <span class="stat-value" dir="ltr">{{ (clinic()!.averageRating ?? 0).toFixed(1) }}</span>
                    <span class="stat-label">متوسط التقييم</span>
                  </div>
                  <div class="icon-wrapper icon-wrapper--brass">
                    <i class="bi bi-star-fill" aria-hidden="true"></i>
                  </div>
                </div>
                <div class="stat-card stat-card--info">
                  <div class="stat-info">
                    <span class="stat-value" dir="ltr">{{ clinic()!.totalRatings }}</span>
                    <span class="stat-label">إجمالي التقييمات</span>
                  </div>
                  <div class="icon-wrapper icon-wrapper--blue">
                    <i class="bi bi-chat-square-text-fill" aria-hidden="true"></i>
                  </div>
                </div>
                <div class="stat-card">
                  <div class="stat-info">
                    <span class="stat-value" dir="ltr">{{ clinic()!.doctors?.length ?? 0 }}</span>
                    <span class="stat-label">الأطباء</span>
                  </div>
                  <div class="icon-wrapper icon-wrapper--primary">
                    <i class="bi bi-people-fill" aria-hidden="true"></i>
                  </div>
                </div>
                <div class="stat-card stat-card--neutral">
                  <div class="stat-info">
                    <span class="stat-value" dir="ltr">{{ clinic()!.staff?.length ?? 0 }}</span>
                    <span class="stat-label">الموظفين</span>
                  </div>
                  <div class="icon-wrapper icon-wrapper--green">
                    <i class="bi bi-person-badge-fill" aria-hidden="true"></i>
                  </div>
                </div>
              </div>

              <div class="row g-3">
                <div class="col-lg-8">
                  @if (clinic()!.arDescription || clinic()!.description) {
                    <div class="ad-panel mb-3">
                      <div class="section-head">
                        <h3 class="section-head-title">الوصف</h3>
                      </div>
                      <p class="ad-panel-body mb-0">{{ clinic()!.arDescription || clinic()!.description }}</p>
                    </div>
                  }
                  <div class="ad-panel">
                    <div class="section-head">
                      <h3 class="section-head-title">معلومات العيادة</h3>
                    </div>
                    <div class="row g-3">
                      <div class="col-md-6"><strong>التخصص:</strong> {{ clinic()!.specializationNameAr || clinic()!.specializationName || '—' }}</div>
                      <div class="col-md-6"><strong>الهاتف:</strong> <span dir="ltr">{{ clinic()!.phone || '—' }}</span></div>
                      <div class="col-md-6"><strong>البريد الإلكتروني:</strong> <span dir="ltr">{{ clinic()!.email || '—' }}</span></div>
                      <div class="col-md-6"><strong>المالك:</strong> {{ clinic()!.ownerName || '—' }}</div>
                      <div class="col-md-6"><strong>بريد المالك:</strong> <span dir="ltr">{{ clinic()!.ownerEmail || '—' }}</span></div>
                      <div class="col-12"><strong>العنوان:</strong> {{ clinic()!.addressAr || clinic()!.address || '—' }}</div>
                    </div>
                  </div>
                </div>

                <div class="col-lg-4">
                  <div class="ad-panel h-100">
                    <div class="section-head">
                      <h3 class="section-head-title">الموقع على الخريطة</h3>
                    </div>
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
                          <th>البريد الإلكتروني</th>
                          <th>الهاتف</th>
                          <th>الحالة</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (d of clinic()!.doctors ?? []; track d.id) {
                          <tr>
                            <td class="fw-semibold">{{ getDoctorName(d) }}</td>
                            <td>{{ getDoctorSpecialization(d) }}</td>
                            <td dir="ltr">{{ getDoctorEmail(d) }}</td>
                            <td dir="ltr">{{ getDoctorPhone(d) }}</td>
                            <td>
                              <span class="badge" [class.badge-success]="isDoctorActive(d)" [class.badge-danger]="!isDoctorActive(d)">
                                {{ isDoctorActive(d) ? 'نشط' : 'موقوف' }}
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
                          <th>الدور</th>
                          <th>البريد الإلكتروني</th>
                          <th>الهاتف</th>
                          <th>الحالة</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (s of clinic()!.staff ?? []; track s.id) {
                          <tr>
                            <td class="fw-semibold">{{ getStaffName(s) }}</td>
                            <td>{{ getStaffRole(s) }}</td>
                            <td dir="ltr">{{ getStaffEmail(s) }}</td>
                            <td dir="ltr">{{ getStaffPhone(s) }}</td>
                            <td>
                              <span class="badge" [class.badge-success]="isStaffActive(s)" [class.badge-danger]="!isStaffActive(s)">
                                {{ isStaffActive(s) ? 'نشط' : 'موقوف' }}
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
          </div>
        </div>
      }

      @if (showEditModal() && clinic()) {
        <div class="modal d-block" role="dialog" aria-modal="true" aria-labelledby="editClinicTitle">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 id="editClinicTitle" class="modal-title h5 mb-0">تعديل بيانات العيادة</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeEditModal()"></button>
              </div>
              <form [formGroup]="editForm" (ngSubmit)="saveClinicDetails()">
                <div class="modal-body">
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label" for="editNameAr">الاسم بالعربية</label>
                      <input id="editNameAr" type="text" class="form-input" formControlName="nameAr" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label" for="editName">الاسم بالإنجليزية</label>
                      <input id="editName" type="text" class="form-input" formControlName="name" dir="ltr" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label" for="editSpec">التخصص</label>
                      <select id="editSpec" class="form-select" formControlName="specializationId">
                        <option value="">— اختر التخصص —</option>
                        @for (s of specializations(); track s.id) {
                          <option [value]="s.id">{{ s.arName || s.name }}</option>
                        }
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label class="form-label" for="editPhone">رقم الهاتف</label>
                      <input id="editPhone" type="tel" class="form-input" formControlName="phone" dir="ltr" />
                    </div>
                    <div class="col-12">
                      <label class="form-label" for="editLogo">صورة العيادة</label>
                      <input id="editLogo" type="file" class="form-control" accept="image/*" (change)="onLogoSelected($event)" />
                      @if (uploadingLogo()) {
                        <div class="small text-muted mt-1">جاري رفع الصورة...</div>
                      }
                      @if (resolveLogo(uploadedLogoName())) {
                        <div class="d-flex align-items-center gap-2 mt-2">
                          <img [src]="resolveLogo(uploadedLogoName())" alt="معاينة صورة العيادة" class="rounded" width="56" height="56" appFallback="clinic" />
                          <button type="button" class="btn btn-ghost btn-sm text-danger" (click)="clearLogo()">
                            <i class="bi bi-x-lg" aria-hidden="true"></i>
                            إزالة
                          </button>
                        </div>
                      }
                    </div>
                    <div class="col-12">
                      <label class="form-label" for="editEmail">البريد الإلكتروني</label>
                      <input id="editEmail" type="email" class="form-input" formControlName="email" dir="ltr" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label" for="editAddressAr">العنوان بالعربية</label>
                      <input id="editAddressAr" type="text" class="form-input" formControlName="addressAr" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label" for="editAddress">العنوان بالإنجليزية</label>
                      <input id="editAddress" type="text" class="form-input" formControlName="address" dir="ltr" />
                    </div>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-ghost" (click)="closeEditModal()">إلغاء</button>
                  <button type="submit" class="btn btn-primary" [disabled]="editForm.invalid || savingDetails() || uploadingLogo()">
                    {{ savingDetails() ? 'جاري الحفظ...' : 'حفظ التعديلات' }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminClinicDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminApi = inject(AdminApiService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);
  private readonly specService = inject(SpecializationService);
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
  readonly specializations = signal<SpecializationDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly savingLocation = signal<boolean>(false);
  readonly savingDetails = signal<boolean>(false);
  readonly uploadingLogo = signal<boolean>(false);
  readonly uploadedLogoName = signal<string | null>(null);
  readonly showEditModal = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly activeTab = signal<ClinicTab>('overview');

  readonly locationForm = this.fb.group({
    latitude: [0, Validators.required],
    longitude: [0, Validators.required],
  });

  readonly editForm = this.fb.nonNullable.group({
    nameAr: [''],
    name: ['', Validators.required],
    specializationId: [''],
    phone: [''],
    email: ['', [Validators.email]],
    addressAr: [''],
    address: [''],
  });

  mapsUrl(): string {
    const c = this.clinic();
    if (!c?.lat || !c?.lng) return '';
    return `https://www.google.com/maps?q=${c.lat},${c.lng}`;
  }

  getDoctorName(d: any): string {
    return d?.fullName || d?.name || d?.doctorName || d?.userFullName || '—';
  }

  getDoctorSpecialization(d: any): string {
    return (
      d?.specializationNameAr ||
      d?.specializationArName ||
      d?.specializationName ||
      d?.specializationEnName ||
      '—'
    );
  }

  getDoctorPhone(d: any): string {
    return d?.phoneNumber || d?.phone || '—';
  }

  getDoctorEmail(d: any): string {
    return d?.email || d?.userEmail || '—';
  }

  isDoctorActive(d: any): boolean {
    return d?.isActive !== false;
  }

  getStaffName(s: any): string {
    return s?.fullName || s?.name || '—';
  }

  getStaffRole(s: any): string {
    return s?.role || s?.staffRole || '—';
  }

  getStaffPhone(s: any): string {
    return s?.phoneNumber || s?.phone || '—';
  }

  getStaffEmail(s: any): string {
    return s?.email || '—';
  }

  isStaffActive(s: any): boolean {
    return s?.isActive !== false;
  }

  ngOnInit(): void {
    this.load();
    this.specService.getActive().subscribe({
      next: (list) => this.specializations.set(list ?? []),
      error: () => {},
    });
  }

  resolveLogo(url?: string | null): string {
    return url ? this.urlResolver.resolve(url) : '';
  }

  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadingLogo.set(true);
    this.attachmentService
      .uploadAttachment({ file, place: 5, fileType: MediaType.Image })
      .subscribe({
        next: (fileName) => {
          this.uploadedLogoName.set(fileName);
          this.uploadingLogo.set(false);
        },
        error: (err) => {
          this.toast.error(err?.message || 'فشل رفع صورة العيادة');
          this.uploadingLogo.set(false);
        },
      });
  }

  clearLogo(): void {
    this.uploadedLogoName.set(null);
  }

  openEditModal(): void {
    const c = this.clinic();
    if (!c) return;
    this.uploadedLogoName.set(c.logo || c.imageUrl || null);
    this.editForm.reset({
      nameAr: c.nameAr ?? '',
      name: c.name ?? '',
      specializationId: c.specializationId ?? '',
      phone: c.phone ?? '',
      email: c.email ?? '',
      addressAr: c.addressAr ?? '',
      address: c.address ?? '',
    });
    this.showEditModal.set(true);
  }

  closeEditModal(): void {
    this.showEditModal.set(false);
  }

  saveClinicDetails(): void {
    const c = this.clinic();
    if (!c || this.editForm.invalid) return;
    this.savingDetails.set(true);
    const v = this.editForm.getRawValue();
    const loc = this.locationForm.getRawValue();

    this.adminApi
      .updateClinic(c.id, {
        id: c.id,
        name: v.name.trim(),
        nameAr: v.nameAr.trim() || v.name.trim(),
        email: v.email.trim(),
        phone: v.phone.trim(),
        address: v.address.trim(),
        addressAr: v.addressAr.trim(),
        specializationId: v.specializationId || c.specializationId,
        logo: this.uploadedLogoName() ?? null,
        latitude: Number(loc.latitude ?? c.lat ?? 0),
        longitude: Number(loc.longitude ?? c.lng ?? 0),
      })
      .subscribe({
        next: () => {
          this.toast.success('تم تحديث بيانات العيادة بنجاح');
          this.savingDetails.set(false);
          this.showEditModal.set(false);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تحديث بيانات العيادة');
          this.savingDetails.set(false);
        },
      });
  }

  setTab(tab: ClinicTab): void {
    const previous = this.activeTab();
    if (previous === tab) return;
    if (previous === 'overview') {
      disposeGoogleMap(this.mapInstance, this.markerInstance);
      this.mapInstance = null;
      this.markerInstance = null;
    }
    this.activeTab.set(tab);
    if (tab === 'overview' && this.hasMapKey && this.clinic()) {
      setTimeout(() => void this.initDetailsMap(), 0);
    }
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
    const container = this.detailsMapContainer?.nativeElement;
    if (!container || !container.isConnected || !this.hasMapKey) return;
    try {
      const { Map } = await loadGoogleMapsLibrary();
      if (!container.isConnected) return;
      disposeGoogleMap(this.mapInstance, this.markerInstance);
      const lat = Number(this.locationForm.controls.latitude.value) || 30.0444;
      const lng = Number(this.locationForm.controls.longitude.value) || 31.2357;
      const center = { lat, lng };

      const map = new Map(container, {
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
      refreshGoogleMapLayout(map, center);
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
    const ok = await this.modal.confirm(`هل أنت متأكد من ${label} عيادة «${c.nameAr || c.name || 'هذه العيادة'}»؟`);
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
