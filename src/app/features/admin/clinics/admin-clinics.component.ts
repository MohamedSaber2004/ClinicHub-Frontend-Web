import { Component, ElementRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  disposeGoogleMap,
  loadGoogleMapsLibrary,
  refreshGoogleMapLayout,
} from '../../../core/utils/google-maps-loader';
import { environment } from '../../../../environments/environment';
import { AdminApiService } from '../services/admin-api.service';
import { SpecializationService } from '../../../core/services/specialization.service';
import { AttachmentService } from '../../../core/services/attachment.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import {
  ClinicStatus,
  MediaType,
  type ClinicManagementDto,
  type SpecializationDto,
} from '../../../core/models';
import {
  ImageFallbackDirective,
  ModalService,
  PaginationComponent,
  SkeletonComponent,
  ToastService,
} from '../../../shared';

@Component({
  selector: 'app-admin-clinics',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PaginationComponent, SkeletonComponent, ImageFallbackDirective],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-hospital" aria-hidden="true"></i></span>
            العيادات
          </h1>
          <p class="page-header-subtitle">إدارة العيادات المسجلة وحالات التفعيل والمواقع</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="openCreate()">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
            إضافة عيادة
          </button>
        </div>
      </div>

      <div class="card p-3 mb-3">
        <div class="row g-2 align-items-center">
          <div class="col-md-5">
            <input
              type="text"
              class="form-input"
              placeholder="بحث باسم العيادة أو البريد أو الهاتف..."
              [value]="searchTerm()"
              (input)="searchTerm.set($any($event.target).value)"
              (keyup.enter)="applyFilter()"
            />
          </div>
          <div class="col-md-3">
            <select class="form-select" [value]="statusFilter()" (change)="onStatusFilter($any($event.target).value)">
              <option value="">كل الحالات</option>
              <option value="0">نشطة</option>
              <option value="1">غير نشطة</option>
            </select>
          </div>
          <div class="col-md-2">
            <button type="button" class="btn btn-primary btn-sm w-100" (click)="applyFilter()">بحث</button>
          </div>
        </div>
      </div>

      <div class="card p-3">
        @if (loading()) {
          <app-skeleton variant="table" [rows]="6" [columns]="6" ariaLabel="جاري تحميل العيادات..." />
        } @else if (clinics().length === 0) {
          <div class="text-center text-muted py-4">لا توجد عيادات مطابقة</div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>العيادة</th>
                  <th>التخصص</th>
                  <th>المالك</th>
                  <th>الهاتف</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                @for (c of clinics(); track c.id) {
                  <tr>
                    <td>
                      <div class="d-flex align-items-center gap-2">
                        <img
                          [src]="resolveImage(c.imageUrl || c.logo) || '/img/clinic-placeholder.svg'"
                          [alt]="c.nameAr || c.name"
                          appFallback="clinic"
                          class="rounded"
                          width="36"
                          height="36"
                        />
                        <div>
                          <div class="fw-semibold">{{ c.nameAr || c.name }}</div>
                          <div class="small text-muted">{{ c.email }}</div>
                        </div>
                      </div>
                    </td>
                    <td>{{ c.specializationNameAr || c.specializationName || '—' }}</td>
                    <td>{{ c.ownerName || '—' }}</td>
                    <td>{{ c.phone || '—' }}</td>
                    <td>
                      <span class="badge" [class.badge-success]="c.isActive" [class.badge-danger]="!c.isActive">
                        {{ c.isActive ? 'نشطة' : 'معطلة' }}
                      </span>
                    </td>
                    <td>
                      <div class="d-flex gap-1">
                        <a [routerLink]="['/admin/clinics', c.id]" class="btn btn-ghost btn-sm" title="التفاصيل">
                          <i class="bi bi-eye" aria-hidden="true"></i>
                        </a>
                        <button
                          type="button"
                          class="btn btn-ghost btn-sm"
                          [class.text-danger]="c.isActive"
                          [class.text-success]="!c.isActive"
                          (click)="toggleStatus(c)"
                          [title]="c.isActive ? 'تعطيل' : 'تفعيل'"
                        >
                          <i class="bi" [class.bi-pause-circle]="c.isActive" [class.bi-play-circle]="!c.isActive" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [totalCount]="totalCount()"
            [pageNumber]="pageNumber()"
            [pageSize]="pageSize()"
            [totalPages]="totalPages()"
            (pageChange)="onPageChange($event)"
          />
        }
      </div>

      @if (showCreateModal()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">إضافة عيادة جديدة</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="showCreateModal.set(false)"></button>
              </div>
              <form [formGroup]="createForm" (ngSubmit)="createClinic()">
                <div class="modal-body">
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label">اسم العيادة (عربي)</label>
                      <input type="text" class="form-input" formControlName="nameAr" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">البريد الإلكتروني للعيادة</label>
                      <input type="email" class="form-input" formControlName="email" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">هاتف العيادة</label>
                      <input type="text" class="form-input" formControlName="phone" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">التخصص</label>
                      <select class="form-select" formControlName="specializationId">
                        <option value="">اختر التخصص</option>
                        @for (s of specializations(); track s.id) {
                          <option [value]="s.id">{{ s.arName }}</option>
                        }
                      </select>
                    </div>
                    <div class="col-12">
                      <label class="form-label">العنوان</label>
                      <input type="text" class="form-input" formControlName="addressAr" />
                    </div>
                    <div class="col-12">
                      <label class="form-label">الموقع على الخريطة</label>
                      @if (showMap()) {
                        <div class="form-hint mb-2">اسحب الدبوس أو انقر على الخريطة لتحديد موقع العيادة</div>
                        <div #createMapContainer class="settings-map mb-2" role="application" aria-label="خريطة تحديد موقع العيادة"></div>
                      } @else {
                        <div class="alert alert-warning mb-2" role="alert">
                          خرائط Google غير متاحة حالياً. يمكنك إدخال الإحداثيات يدوياً.
                        </div>
                      }
                      <div class="row g-2">
                        <div class="col-md-6">
                          <label class="form-label">خط العرض (Latitude)</label>
                          <input type="number" step="any" class="form-input" formControlName="lat" (change)="syncMarkerFromInputs()" />
                        </div>
                        <div class="col-md-6">
                          <label class="form-label">خط الطول (Longitude)</label>
                          <input type="number" step="any" class="form-input" formControlName="lng" (change)="syncMarkerFromInputs()" />
                        </div>
                      </div>
                    </div>
                    <div class="col-md-4">
                      <label class="form-label">اسم المالك</label>
                      <input type="text" class="form-input" formControlName="ownerName" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label">بريد المالك</label>
                      <input type="email" class="form-input" formControlName="ownerEmail" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label">هاتف المالك</label>
                      <input type="text" class="form-input" formControlName="ownerPhone" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">سنوات خبرة الطبيب المالك</label>
                      <input type="number" class="form-input" formControlName="yearsOfExperience" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">شعار العيادة</label>
                      <input type="file" class="form-control" accept="image/*" (change)="onLogoSelected($event)" />
                    </div>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-ghost" (click)="showCreateModal.set(false)">إلغاء</button>
                  <button type="submit" class="btn btn-primary" [disabled]="createForm.invalid || saving()">
                    {{ saving() ? 'جاري الحفظ...' : 'إنشاء العيادة' }}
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
export class AdminClinicsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly specService = inject(SpecializationService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);

  resolveImage(url?: string | null): string {
    return url ? this.urlResolver.resolve(url) : '';
  }
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  @ViewChild('createMapContainer') private createMapContainer?: ElementRef<HTMLDivElement>;
  private mapInstance: google.maps.Map | null = null;
  private markerInstance: google.maps.Marker | null = null;

  readonly hasMapKey = Boolean((environment.googleMapsApiKey ?? '').trim());
  readonly mapFailed = signal<boolean>(false);

  showMap(): boolean {
    return this.hasMapKey && !this.mapFailed();
  }

  readonly clinics = signal<ClinicManagementDto[]>([]);
  readonly specializations = signal<SpecializationDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly showCreateModal = signal<boolean>(false);

  readonly searchTerm = signal<string>('');
  readonly statusFilter = signal<string>('');
  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  private uploadedLogo: string | null = null;

  readonly createForm = this.fb.group({
    nameAr: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    addressAr: [''],
    specializationId: ['', Validators.required],
    lat: [30.0444],
    lng: [31.2357],
    ownerName: ['', Validators.required],
    ownerEmail: ['', [Validators.required, Validators.email]],
    ownerPhone: [''],
    yearsOfExperience: [1, [Validators.required, Validators.min(0)]],
  });

  ngOnInit(): void {
    this.loadSpecializations();
    this.load();
  }

  loadSpecializations(): void {
    this.specService.getActive().subscribe({
      next: (list) => this.specializations.set(list),
      error: () => {},
    });
  }

  applyFilter(): void {
    this.pageNumber.set(1);
    this.load();
  }

  onStatusFilter(val: string): void {
    this.statusFilter.set(val);
    this.applyFilter();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const status =
      this.statusFilter() === '' ? null : (Number(this.statusFilter()) as ClinicStatus);

    this.adminApi
      .getClinicsPaginated({
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
        searchTerm: this.searchTerm().trim() || null,
        status,
      })
      .subscribe({
        next: (res) => {
          this.clinics.set(res.items);
          this.totalCount.set(res.totalCount);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تحميل العيادات');
          this.loading.set(false);
        },
      });
  }

  openCreate(): void {
    this.uploadedLogo = null;
    this.mapFailed.set(false);
    this.createForm.reset({
      nameAr: '',
      email: '',
      phone: '',
      addressAr: '',
      specializationId: '',
      lat: 30.0444,
      lng: 31.2357,
      ownerName: '',
      ownerEmail: '',
      ownerPhone: '',
      yearsOfExperience: 1,
    });
    this.showCreateModal.set(true);
    if (this.hasMapKey) {
      setTimeout(() => void this.initCreateMap(), 0);
    }
  }

  private async initCreateMap(): Promise<void> {
    const container = this.createMapContainer?.nativeElement;
    if (!container || !container.isConnected || !this.hasMapKey) return;
    try {
      const { Map } = await loadGoogleMapsLibrary();
      if (!container.isConnected) return;
      disposeGoogleMap(this.mapInstance, this.markerInstance);
      const center = {
        lat: Number(this.createForm.controls.lat.value) || 30.0444,
        lng: Number(this.createForm.controls.lng.value) || 31.2357,
      };

      const map = new Map(container, {
        center,
        zoom: 13,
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
        this.createForm.patchValue({
          lat: Number(e.latLng.lat().toFixed(6)),
          lng: Number(e.latLng.lng().toFixed(6)),
        });
      });

      marker.addListener('dragend', () => {
        const pos = marker.getPosition();
        if (!pos) return;
        this.createForm.patchValue({
          lat: Number(pos.lat().toFixed(6)),
          lng: Number(pos.lng().toFixed(6)),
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
    const lat = Number(this.createForm.controls.lat.value);
    const lng = Number(this.createForm.controls.lng.value);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const pos = { lat, lng };
    this.markerInstance?.setPosition(pos);
    this.mapInstance?.setCenter(pos);
  }

  onLogoSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.attachmentService.uploadAttachment({ file, place: 5, fileType: MediaType.Image }).subscribe({
      next: (name) => {
        this.uploadedLogo = name;
        this.toast.success('تم رفع الشعار بنجاح');
      },
      error: (err) => this.toast.error(err?.message || 'فشل رفع الشعار'),
    });
  }

  createClinic(): void {
    if (this.createForm.invalid) return;
    this.saving.set(true);
    const v = this.createForm.getRawValue();
    this.adminApi
      .createClinic({
        nameAr: v.nameAr || null,
        email: v.email!,
        phone: v.phone || null,
        addressAr: v.addressAr || null,
        specializationId: v.specializationId!,
        doctorSpecializationId: v.specializationId!,
        lat: v.lat ?? null,
        lng: v.lng ?? null,
        logo: this.uploadedLogo,
        ownerName: v.ownerName!,
        ownerEmail: v.ownerEmail!,
        ownerPhone: v.ownerPhone || null,
        yearsOfExperience: v.yearsOfExperience ?? 0,
      })
      .subscribe({
        next: () => {
          this.toast.success('تم إنشاء العيادة بنجاح');
          this.saving.set(false);
          this.showCreateModal.set(false);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر إنشاء العيادة');
          this.saving.set(false);
        },
      });
  }

  async toggleStatus(clinic: ClinicManagementDto): Promise<void> {
    const label = clinic.isActive ? 'تعطيل' : 'تفعيل';
    const ok = await this.modal.confirm(`هل أنت متأكد من ${label} عيادة «${clinic.nameAr || clinic.name || 'هذه العيادة'}»؟`);
    if (!ok) return;

    const obs = clinic.isActive
      ? this.adminApi.deactivateClinic(clinic.id)
      : this.adminApi.activateClinic(clinic.id);

    obs.subscribe({
      next: () => {
        this.toast.success(`تم ${label} العيادة بنجاح`);
        this.load();
      },
      error: (err) => this.toast.error(err?.message || `تعذر ${label} العيادة`),
    });
  }
}
