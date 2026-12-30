import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  disposeGoogleMap,
  loadGoogleMapsLibrary,
  refreshGoogleMapLayout,
} from '../../../core/utils/google-maps-loader';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/auth/auth.service';
import { MediaType, type ClinicDetailsDto, type SpecializationDto } from '../../../core/models';
import { AttachmentService } from '../../../core/services/attachment.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import { SpecializationService } from '../../../core/services/specialization.service';
import { ImageFallbackDirective, SkeletonComponent } from '../../../shared';
import { ModalService } from '../../../shared/services/modal.service';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, DecimalPipe, ImageFallbackDirective, SkeletonComponent],
  template: `
    <div class="co-page">
      <div class="page-header co-page-head">
        <div>
          <h2 class="page-title">
            <span class="page-title-icon">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
                <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.48.48 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
              </svg>
            </span>
            إعدادات العيادة
          </h2>
          <p class="page-header-subtitle">بيانات العيادة وموقعها وسياسات الحجز وأوقات العمل</p>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">
          <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
        </div>
      }

      @if (loading()) {
        <div class="empty-state">
          <app-skeleton variant="profile" ariaLabel="جاري تحميل إعدادات العيادة..." />
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="saveSettings()" class="co-form">
          <div class="co-save-bar co-save-bar--top">
            <span class="co-save-info">
              <i class="bi bi-cloud-arrow-up"></i>
              <span class="co-save-summary">تُطبَّق الإعدادات على رسوم الكشف وسياسات الحجز مباشرة بعد الحفظ.</span>
            </span>
            <span class="co-save-btns settings-save-row">
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                <i class="bi bi-check2"></i> {{ saving() ? 'جاري الحفظ...' : 'حفظ الإعدادات' }}
              </button>
            </span>
          </div>

          <!-- Basic Information -->
          <div class="detail-card settings-card co-section">
            <div class="detail-section-header">
              <h5><i class="bi bi-info-circle"></i> المعلومات الأساسية</h5>
            </div>
            <div class="co-fields">
              <div class="form-group co-field--6">
                <label class="form-label" for="settingsName">اسم العيادة</label>
                <input id="settingsName" type="text" class="form-input" formControlName="name" />
              </div>
              <div class="form-group co-field--6">
                <label class="form-label" for="settingsDoctor">الطبيب المسؤول</label>
                <input id="settingsDoctor" type="text" class="form-input" [value]="responsibleDoctor()" disabled />
                <p class="form-hint">الطبيب المسؤول هو مدير العيادة ولا يمكن تعديله.</p>
              </div>
              <div class="form-group co-field--6">
                <label class="form-label" for="settingsPhone">رقم الهاتف</label>
                <input id="settingsPhone" type="text" class="form-input" formControlName="phone" placeholder="01XXXXXXXXX" />
              </div>
              <div class="form-group co-field--6">
                <label class="form-label" for="settingsLocation">الموقع (الغرفة)</label>
                <input id="settingsLocation" type="text" class="form-input" formControlName="location" placeholder="الطابق - الغرفة" />
              </div>
              <div class="form-group co-field--12">
                <label class="form-label" for="settingsDesc">الوصف</label>
                <textarea id="settingsDesc" class="form-input form-textarea" rows="3" formControlName="description"></textarea>
              </div>
              <div class="form-group co-field--12">
                <label class="form-label" for="settingsLogo">صورة العيادة</label>
                <input id="settingsLogo" type="file" class="form-control" accept="image/*" (change)="onLogoSelected($event)" />
                @if (uploadingLogo()) {
                  <div class="form-hint mt-1">جاري رفع الصورة...</div>
                }
                @if (resolveLogo(uploadedLogoName())) {
                  <div class="d-flex align-items-center gap-2 mt-2">
                    <img [src]="resolveLogo(uploadedLogoName())" alt="معاينة صورة العيادة" class="rounded" width="64" height="64" appFallback="clinic" />
                    <button type="button" class="btn btn-ghost btn-sm text-danger" (click)="clearLogo()">
                      <i class="bi bi-x-lg" aria-hidden="true"></i>
                      إزالة
                    </button>
                  </div>
                }
              </div>
            </div>
          </div>

          <!-- Location -->
          <div class="detail-card settings-card co-section">
            <div class="detail-section-header">
              <h5><i class="bi bi-geo-alt"></i> الموقع</h5>
            </div>
            <div class="co-fields">
              <div class="form-group co-field--6">
                <label class="form-label" for="settingsSpecialty">التخصص الرئيسي</label>
                <select id="settingsSpecialty" class="form-select" formControlName="specializationId">
                  <option value="">اختر التخصص</option>
                  @for (spec of specializations(); track spec.id) {
                    <option [value]="spec.id">{{ spec.arName || spec.name }}</option>
                  }
                </select>
              </div>
              <div class="form-group co-field--12">
                <label class="form-label">الموقع على الخريطة</label>
                @if (hasMapKey) {
                  <div class="form-hint">اسحب الدبوس أو انقر على الخريطة لتحديد موقع العيادة بدقة</div>
                  <div #mapContainer class="settings-map" role="application" aria-label="خريطة تحديد موقع العيادة"></div>
                  <div class="settings-map-tools">
                    <button type="button" class="btn btn-sm btn-outline settings-location-btn" (click)="useMyLocation()">
                      <i class="bi bi-crosshair"></i> موقعي الحالي
                    </button>
                    <span class="text-muted text-sm settings-coords-display" dir="ltr">
                      {{ form.controls.latitude.value | number: '1.4-4' }}, {{ form.controls.longitude.value | number: '1.4-4' }}
                    </span>
                  </div>
                } @else {
                  <div class="alert alert-warning" role="alert">
                    <i class="bi bi-exclamation-triangle-fill"></i>
                    خرائط Google غير متاحة حالياً. يمكنك إدخال الإحداثيات يدوياً أدناه.
                  </div>
                  <div class="co-fields">
                    <div class="form-group co-field--6">
                      <label class="form-label" for="settingsLat">خط العرض (Latitude)</label>
                      <input id="settingsLat" type="number" step="0.000001" class="form-input" formControlName="latitude" />
                    </div>
                    <div class="form-group co-field--6">
                      <label class="form-label" for="settingsLng">خط الطول (Longitude)</label>
                      <input id="settingsLng" type="number" step="0.000001" class="form-input" formControlName="longitude" />
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>

          <!-- Booking Configuration (5 Reservation Settings + Read-Only 30-min Slot) -->
          <div class="detail-card settings-card co-section">
            <div class="detail-section-header">
              <h5><i class="bi bi-calendar-check"></i> إعدادات الحجز</h5>
            </div>
            <div class="co-fields">
              <div class="form-group co-field--4">
                <label class="form-label" for="settingsFee">رسوم الكشف (جنيه)</label>
                <input id="settingsFee" type="number" min="0" step="0.01" class="form-input" formControlName="consultationFee" />
              </div>
              <div class="form-group co-field--4">
                <label class="form-label" for="settingsCurrency">العملة</label>
                <input id="settingsCurrency" type="text" maxlength="3" class="form-input" formControlName="currency" />
              </div>
              <div class="form-group co-field--4">
                <label class="form-label" for="settingsMaxDays">أقصى أيام للحجز المسبق</label>
                <input id="settingsMaxDays" type="number" min="1" class="form-input" formControlName="maxAdvanceBookingDays" />
              </div>
              <div class="form-group co-field--4">
                <label class="form-label" for="settingsTtl">مهلة تأكيد الحجز (دقائق)</label>
                <input id="settingsTtl" type="number" min="1" class="form-input" formControlName="reservationTtlMinutes" />
              </div>
              <div class="form-group co-field--4">
                <label class="form-label" for="settingsCancelWindow">مهلة الإلغاء (دقائق)</label>
                <input id="settingsCancelWindow" type="number" min="1" class="form-input" formControlName="cancellationWindowMinutes" />
                <p class="form-hint">الفترة المتاحة للمريض لإلغاء الحجز واسترداد رسومه بعد تأكيده (افتراضياً 120 دقيقة = ساعتان).</p>
              </div>
            </div>
            <div class="settings-slot-info">
              <i class="bi bi-clock"></i>
              <span>مدة الموعد ثابتة: <strong>30 دقيقة</strong> — تُطبق على جميع الأطباء والأيام ولا يمكن تغييرها. كل موعد محجوز لمدة 30 دقيقة بالتحديد.</span>
            </div>
          </div>

          <!-- Clinic Availability Preview -->
          <div class="detail-card settings-card co-section">
            <div class="detail-section-header">
              <h5><i class="bi bi-calendar-week"></i> أوقات وأيام عمل العيادة</h5>
              <a routerLink="/clinic/clinic-availability" class="btn btn-sm btn-outline">
                <i class="bi bi-calendar-week"></i> إدارة الجدول التفصيلي
              </a>
            </div>
            <p class="form-hint">مواعيد العمل الرسمية للعيادة المعتمدة لاستقبال المرضى وحجز المواعيد.</p>
            <div class="settings-availability-preview">
              <div class="settings-availability-info">
                <span class="settings-availability-title"><i class="bi bi-clock-history text-primary"></i> أوقات الدوام الحالية:</span>
                <span class="settings-availability-val">{{ workingHoursDisplay() }}</span>
              </div>
              <div class="settings-availability-actions">
                <a routerLink="/clinic/clinic-availability" class="btn btn-sm btn-primary">
                  <i class="bi bi-pencil-square"></i> تعديل مواعيد وأيام العمل
                </a>
              </div>
            </div>
          </div>

          <!-- Status -->
          <div class="detail-card settings-card co-section">
            <div class="detail-section-header">
              <h5><i class="bi bi-toggle-on"></i> الحالة</h5>
            </div>
            <div class="form-group">
              <label class="form-toggle">
                <input type="checkbox" formControlName="isActive" />
                <span class="toggle-track"></span>
                <span class="toggle-label">العيادة نشطة</span>
              </label>
            </div>
          </div>
        </form>
      }
    </div>
  `,
})
export class ClinicSettingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clinicApi = inject(ClinicApiService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);
  private readonly specService = inject(SpecializationService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);

  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLDivElement>;

  readonly hasMapKey = Boolean((environment.googleMapsApiKey ?? '').trim());
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly uploadingLogo = signal(false);
  readonly uploadedLogoName = signal<string | null>(null);
  private logoChanged = false;
  private clinicDetails: ClinicDetailsDto | null = null;
  readonly errorMessage = signal<string | null>(null);
  readonly specializations = signal<SpecializationDto[]>([]);
  readonly responsibleDoctor = signal('');
  readonly workingHoursDisplay = signal('جاري تحميل أوقات الدوام...');

  private mapInstance: google.maps.Map | null = null;
  private markerInstance: google.maps.Marker | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    phone: [''],
    managerName: [''],
    location: [''],
    specializationId: ['', Validators.required],
    consultationFee: [0, [Validators.required, Validators.min(0.01)]],
    currency: ['EGP', [Validators.required, Validators.maxLength(3)]],
    maxAdvanceBookingDays: [30, [Validators.required, Validators.min(1)]],
    reservationTtlMinutes: [10, [Validators.required, Validators.min(1)]],
    cancellationWindowMinutes: [120, [Validators.required, Validators.min(1)]],
    latitude: [31.0409],
    longitude: [31.3785],
    isActive: [true],
  });

  ngOnInit(): void {
    this.specService.getActive().subscribe({
      next: (list) => this.specializations.set(list ?? []),
      error: () => this.specializations.set([]),
    });

    const clinicId = this.authService.clinicId();
    if (clinicId) {
      this.clinicApi.getClinicDetails(clinicId).subscribe({
        next: (d: ClinicDetailsDto) => {
          this.clinicDetails = d;
          if (!this.logoChanged) {
            this.uploadedLogoName.set(d.logo || d.imageUrl || null);
          }
          const formatted = this.formatWorkingDays(d.workingDays);
          if (formatted) {
            this.workingHoursDisplay.set(formatted);
          } else if (d.workingHours) {
            this.workingHoursDisplay.set(d.workingHours);
          } else {
            this.workingHoursDisplay.set('لم يتم تحديد أوقات عمل بعد');
          }
        },
        error: () => {
          // Non-blocking preview text
        },
      });
    }

    this.clinicApi.getSettings().subscribe({
      next: (s) => {
        this.responsibleDoctor.set(s.responsibleDoctor || '');
        this.form.patchValue({
          name: s.name || '',
          description: s.description || '',
          phone: s.phone || '',
          managerName: s.managerName || '',
          location: s.location || '',
          specializationId: s.specializationId || '',
          consultationFee: s.consultationFee ?? 0,
          currency: s.currency || 'EGP',
          maxAdvanceBookingDays: s.maxAdvanceBookingDays ?? 30,
          reservationTtlMinutes: s.reservationTtlMinutes ?? 10,
          cancellationWindowMinutes: s.cancellationWindowMinutes ?? 120,
          latitude: s.latitude || 31.0409,
          longitude: s.longitude || 31.3785,
          isActive: s.isActive ?? true,
        });
        this.loading.set(false);
        if (this.hasMapKey) {
          setTimeout(() => void this.initMap());
        }
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message || 'تعذر تحميل إعدادات العيادة');
        this.loading.set(false);
      },
    });
  }

  private formatWorkingDays(
    workingDays?: ClinicDetailsDto['workingDays'],
  ): string | null {
    if (!workingDays || workingDays.length === 0) return null;

    const order = [
      { key: 'saturday', ar: 'السبت' },
      { key: 'sunday', ar: 'الأحد' },
      { key: 'monday', ar: 'الإثنين' },
      { key: 'tuesday', ar: 'الثلاثاء' },
      { key: 'wednesday', ar: 'الأربعاء' },
      { key: 'thursday', ar: 'الخميس' },
      { key: 'friday', ar: 'الجمعة' },
    ];

    const byDay = new Map(
      workingDays.map((w) => [String(w.dayOfWeek || '').toLowerCase(), w]),
    );

    const fmtTime = (raw?: string | null): string => {
      if (!raw) return '';
      const [hh, mm] = raw.slice(0, 5).split(':').map(Number);
      if (Number.isNaN(hh) || Number.isNaN(mm)) return raw.slice(0, 5);
      const period = hh >= 12 ? 'م' : 'ص';
      const h12 = hh % 12 === 0 ? 12 : hh % 12;
      return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${period}`;
    };

    const groups: { days: string[]; range: string }[] = [];
    const closed: string[] = [];

    for (const day of order) {
      const entry = byDay.get(day.key);
      if (!entry) {
        closed.push(day.ar);
        continue;
      }
      const range = `${fmtTime(entry.startTime)} - ${fmtTime(entry.endTime)}`;
      const prev = groups[groups.length - 1];
      if (prev && prev.range === range) {
        prev.days.push(day.ar);
      } else {
        groups.push({ days: [day.ar], range });
      }
    }

    const parts = groups.map((g) => {
      const label =
        g.days.length === 1
          ? g.days[0]
          : g.days.length === 2
            ? `${g.days[0]} و${g.days[1]}`
            : `${g.days[0]} - ${g.days[g.days.length - 1]}`;
      return `${label}: ${g.range}`;
    });

    if (closed.length > 0 && closed.length < order.length) {
      parts.push(`${closed.join('، ')}: عطلة`);
    }

    return parts.length > 0 ? parts.join(' | ') : null;
  }

  private async initMap(): Promise<void> {
    const container = this.mapContainer?.nativeElement;
    if (!container || !container.isConnected || !this.hasMapKey) return;
    try {
      const { Map } = await loadGoogleMapsLibrary();
      if (!container.isConnected) return;
      disposeGoogleMap(this.mapInstance, this.markerInstance);
      const center = {
        lat: Number(this.form.controls.latitude.value) || 31.0409,
        lng: Number(this.form.controls.longitude.value) || 31.3785,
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
        this.form.patchValue({
          latitude: Number(e.latLng.lat().toFixed(6)),
          longitude: Number(e.latLng.lng().toFixed(6)),
        });
      });

      marker.addListener('dragend', () => {
        const pos = marker.getPosition();
        if (!pos) return;
        this.form.patchValue({
          latitude: Number(pos.lat().toFixed(6)),
          longitude: Number(pos.lng().toFixed(6)),
        });
      });

      this.mapInstance = map;
      this.markerInstance = marker;
      refreshGoogleMapLayout(map, center);
    } catch {
      // Map library unavailable — fallback silently without blocking settings form
    }
  }

  useMyLocation(): void {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.modalService.error('الموقع غير مدعوم في متصفحك.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const ll = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        this.form.patchValue({
          latitude: Number(ll.lat.toFixed(6)),
          longitude: Number(ll.lng.toFixed(6)),
        });
        this.markerInstance?.setPosition(ll);
        this.mapInstance?.setCenter(ll);
        this.mapInstance?.setZoom(15);
      },
      () => this.modalService.error('لم نتمكن من الوصول إلى موقعك. يرجى التحقق من صلاحيات الموقع.'),
    );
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
          this.logoChanged = true;
          this.uploadingLogo.set(false);
        },
        error: (err) => {
          this.modalService.error(err?.message || 'فشل رفع صورة العيادة');
          this.uploadingLogo.set(false);
        },
      });
  }

  clearLogo(): void {
    this.uploadedLogoName.set(null);
    this.logoChanged = true;
  }

  saveSettings(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.modalService.error('يرجى التحقق من جميع الحقول المطلوبة (الاسم، التخصص، رسوم الكشف، ومهل الحجز والإلغاء).');
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.clinicApi
      .saveSettings({
        name: raw.name.trim(),
        description: raw.description.trim() || null,
        phone: raw.phone.trim() || null,
        managerName: raw.managerName.trim() || null,
        location: raw.location.trim() || null,
        specializationId: raw.specializationId,
        consultationFee: Number(raw.consultationFee),
        currency: raw.currency.trim() || 'EGP',
        maxAdvanceBookingDays: Number(raw.maxAdvanceBookingDays),
        reservationTtlMinutes: Number(raw.reservationTtlMinutes),
        cancellationWindowMinutes: Number(raw.cancellationWindowMinutes),
        latitude: Number(raw.latitude) || null,
        longitude: Number(raw.longitude) || null,
        isActive: raw.isActive,
      })
      .subscribe({
        next: () => {
          const clinicId = this.authService.clinicId();
          const details = this.clinicDetails;
          if (this.logoChanged && clinicId && details) {
            this.clinicApi
              .updateClinic(clinicId, {
                id: clinicId,
                name: raw.name.trim() || details.name,
                nameAr: details.nameAr,
                email: details.email || '',
                phone: raw.phone.trim() || details.phone,
                address: details.address,
                addressAr: details.addressAr,
                specializationId: raw.specializationId || details.specializationId,
                logo: this.uploadedLogoName() ?? null,
                latitude: Number(raw.latitude) || details.lat || 0,
                longitude: Number(raw.longitude) || details.lng || 0,
              })
              .subscribe({
                next: () => {
                  this.logoChanged = false;
                  this.saving.set(false);
                  this.modalService.success('تم حفظ إعدادات وصورة العيادة بنجاح.');
                },
                error: (err: Error) => {
                  this.saving.set(false);
                  this.modalService.error(err.message || 'تم حفظ الإعدادات لكن تعذر تحديث صورة العيادة.');
                },
              });
            return;
          }
          this.saving.set(false);
          this.modalService.success('تم حفظ إعدادات العيادة بنجاح.');
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.modalService.error(err.message || 'حدث خطأ أثناء حفظ الإعدادات.');
        },
      });
  }
}
