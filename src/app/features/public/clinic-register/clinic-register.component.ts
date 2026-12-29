import { Component, ElementRef, OnInit, ViewChild, ViewEncapsulation, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  disposeGoogleMap,
  loadGoogleMapsLibrary,
  refreshGoogleMapLayout,
} from '../../../core/utils/google-maps-loader';
import { environment } from '../../../../environments/environment';
import {
  MediaType,
  SpecializationDto,
} from '../../../core/models';
import { AttachmentService } from '../../../core/services/attachment.service';
import { FcmService } from '../../../core/services/fcm.service';
import { ParsedPlanDto, PlanService } from '../../../core/services/plan.service';
import { SpecializationService } from '../../../core/services/specialization.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { ModalService } from '../../../shared/services/modal.service';

@Component({
  selector: 'app-clinic-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe],
  styleUrls: ['../../../../styles/pages/public-plans.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <section class="subscription-hero">
      <div class="container text-center">
        <span class="hero-eyebrow">انضم إلى Doctory</span>
        <h1 class="text-h1">تسجيل عيادة جديدة</h1>
        <p class="subscription-hero-desc">
          أكمل الخطوات التالية لإرسال طلب تسجيل عيادتك ومراجعته من قِبل فريق المنصة.
        </p>
      </div>
    </section>

    <section class="register-form-section">
      <div class="container">
        <div class="register-form-card">
          <ol class="auth-steps mb-5" aria-label="خطوات تسجيل العيادة">
            <li class="auth-step" [class.is-current]="step() === 1" [class.is-done]="step() > 1">
              بيانات العيادة والمالك
            </li>
            <li class="auth-step" [class.is-current]="step() === 2" [class.is-done]="step() > 2">
              المستندات الرسمية
            </li>
            <li class="auth-step" [class.is-current]="step() === 3">
              المراجعة والتقديم
            </li>
          </ol>

          @if (errorMessage()) {
            <div class="alert alert-danger auth-alert" role="alert">{{ errorMessage() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" id="clinicRegisterForm" novalidate>
            @if (step() === 1) {
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label" for="ownerName">الاسم الكامل للمالك <span class="req">*</span></label>
                  <input id="ownerName" class="form-input" formControlName="fullName" placeholder="د. أحمد محمد" />
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="email">البريد الإلكتروني <span class="req">*</span></label>
                  <input id="email" type="email" class="form-input" formControlName="email" placeholder="clinic@example.com" />
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="phoneNumber">رقم الهاتف <span class="req">*</span></label>
                  <input id="phoneNumber" class="form-input" formControlName="phoneNumber" placeholder="01000000000" />
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="password">كلمة المرور <span class="req">*</span></label>
                  <input id="password" type="password" class="form-input" formControlName="password" placeholder="6 أحرف على الأقل" />
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="clinicName">اسم العيادة <span class="req">*</span></label>
                  <input id="clinicName" class="form-input" formControlName="clinicName" placeholder="عيادة النور التخصصية" />
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="specializationId">التخصص <span class="req">*</span></label>
                  <select id="specializationId" class="form-select" formControlName="specializationId">
                    <option value="">-- اختر التخصص --</option>
                    @for (spec of specializations(); track spec.id) {
                      <option [value]="spec.id">{{ spec.arName || spec.name }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="planId">الباقة المطلوبة</label>
                  <select id="planId" class="form-select" formControlName="planId">
                    <option value="">-- اختر الباقة (اختياري) --</option>
                    @for (plan of plans(); track plan.id) {
                      <option [value]="plan.id">{{ plan.nameAr || plan.name }} ({{ plan.priceMonthly }} ج.م)</option>
                    }
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="address">العنوان <span class="req">*</span></label>
                  <input id="address" class="form-input" formControlName="address" placeholder="الشارع، الحي، المدينة" />
                </div>

                <div class="col-12">
                  <div class="surface-sunken p-3">
                    <div class="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                      <span class="form-label mb-0">
                        <i class="bi bi-geo-alt-fill text-primary" aria-hidden="true"></i>
                        الموقع الجغرافي للعيادة (إحداثيات الخريطة)
                      </span>
                      @if (!mapsConfigured) {
                        <span class="badge badge-warning">مفتاح خرائط Google غير مُعد بعد</span>
                      } @else if (mapLoadFailed()) {
                        <span class="badge badge-warning">تعذر تحميل الخريطة — استخدم الإدخال اليدوي</span>
                      }
                    </div>

                    @if (mapsConfigured && !mapLoadFailed()) {
                      <div class="form-hint mb-2">اسحب الدبوس أو انقر على الخريطة لتحديد موقع العيادة بدقة</div>
                      <div
                        #mapContainer
                        class="settings-map"
                        role="application"
                        aria-label="خريطة تحديد موقع العيادة"
                      ></div>
                      <div class="settings-map-tools">
                        <button
                          type="button"
                          class="btn btn-sm btn-outline settings-location-btn"
                          (click)="useMyLocation()"
                        >
                          <i class="bi bi-crosshair" aria-hidden="true"></i>
                          موقعي الحالي
                        </button>
                        <span class="text-muted text-sm settings-coords-display" dir="ltr">
                          {{ form.controls.latitude.value | number: '1.4-4' }},
                          {{ form.controls.longitude.value | number: '1.4-4' }}
                        </span>
                      </div>
                    } @else {
                      <div class="row g-2">
                        <div class="col-sm-6">
                          <input
                            type="number"
                            step="any"
                            class="form-input"
                            formControlName="latitude"
                            placeholder="خط العرض (مثال: 30.0444)"
                          />
                        </div>
                        <div class="col-sm-6">
                          <input
                            type="number"
                            step="any"
                            class="form-input"
                            formControlName="longitude"
                            placeholder="خط الطول (مثال: 31.2357)"
                          />
                        </div>
                      </div>
                    }
                  </div>
                </div>
              </div>
            }

            @if (step() === 2) {
              <div class="row g-4">
                <div class="col-md-6">
                  <label class="form-label" for="practiceCard">صورة ترخيص مزاولة المهنة</label>
                  <input
                    id="practiceCard"
                    type="file"
                    accept="image/*,.pdf"
                    class="form-input"
                    (change)="onFileSelected($event, 'practiceCard')"
                  />
                  @if (uploadedFiles().practiceCard) {
                    <span class="badge badge-success mt-2">
                      <i class="bi bi-check2" aria-hidden="true"></i>
                      تم رفع الملف
                    </span>
                  }
                </div>

                <div class="col-md-6">
                  <label class="form-label" for="taxCard">البطاقة الضريبية</label>
                  <input
                    id="taxCard"
                    type="file"
                    accept="image/*,.pdf"
                    class="form-input"
                    (change)="onFileSelected($event, 'taxCard')"
                  />
                  @if (uploadedFiles().taxCard) {
                    <span class="badge badge-success mt-2">
                      <i class="bi bi-check2" aria-hidden="true"></i>
                      تم رفع الملف
                    </span>
                  }
                </div>

                <div class="col-md-6">
                  <label class="form-label" for="unionCard">كارنيه النقابة</label>
                  <input
                    id="unionCard"
                    type="file"
                    accept="image/*,.pdf"
                    class="form-input"
                    (change)="onFileSelected($event, 'unionCard')"
                  />
                  @if (uploadedFiles().unionCard) {
                    <span class="badge badge-success mt-2">
                      <i class="bi bi-check2" aria-hidden="true"></i>
                      تم رفع الملف
                    </span>
                  }
                </div>

                <div class="col-md-6">
                  <label class="form-label" for="doctorImage">صورة المالك / الشعار</label>
                  <input
                    id="doctorImage"
                    type="file"
                    accept="image/*"
                    class="form-input"
                    (change)="onFileSelected($event, 'doctorImage')"
                  />
                  @if (uploadedFiles().doctorImage) {
                    <span class="badge badge-success mt-2">
                      <i class="bi bi-check2" aria-hidden="true"></i>
                      تم رفع الصورة
                    </span>
                  }
                </div>
              </div>
            }

            @if (step() === 3) {
              <div class="detail-card">
                <h3 class="detail-card-title">مراجعة بيانات الطلب</h3>
                <div class="detail-info-list">
                  <div class="detail-info-row">
                    <span class="detail-info-label">اسم المالك</span>
                    <span class="detail-info-value">{{ form.controls.fullName.value }}</span>
                  </div>
                  <div class="detail-info-row">
                    <span class="detail-info-label">البريد الإلكتروني</span>
                    <span class="detail-info-value">{{ form.controls.email.value }}</span>
                  </div>
                  <div class="detail-info-row">
                    <span class="detail-info-label">رقم الهاتف</span>
                    <span class="detail-info-value tabular">{{ form.controls.phoneNumber.value }}</span>
                  </div>
                  <div class="detail-info-row">
                    <span class="detail-info-label">اسم العيادة</span>
                    <span class="detail-info-value">{{ form.controls.clinicName.value }}</span>
                  </div>
                  <div class="detail-info-row">
                    <span class="detail-info-label">العنوان</span>
                    <span class="detail-info-value">{{ form.controls.address.value }}</span>
                  </div>
                  <div class="detail-info-row">
                    <span class="detail-info-label">المستندات المرفقة</span>
                    <span class="detail-info-value">
                      {{ uploadedCount() }} ملف
                    </span>
                  </div>
                </div>
              </div>
            }

            <div class="d-flex justify-content-between align-items-center mt-4 gap-3 flex-wrap">
              @if (step() > 1) {
                <button type="button" class="btn btn-secondary" (click)="prevStep()">
                  <i class="bi bi-arrow-right" aria-hidden="true"></i>
                  السابق
                </button>
              } @else {
                <a routerLink="/" class="btn btn-ghost">إلغاء</a>
              }

              @if (step() < 3) {
                <button type="button" class="btn btn-primary" (click)="nextStep()">
                  التالي
                  <i class="bi bi-arrow-left" aria-hidden="true"></i>
                </button>
              } @else {
                <button
                  type="submit"
                  class="btn btn-primary btn-lg"
                  [disabled]="submitting() || uploading()"
                >
                  {{ submitting() ? 'جاري تقديم الطلب...' : 'إرسال طلب التسجيل' }}
                </button>
              }
            </div>
          </form>
        </div>
      </div>
    </section>
  `,
})
export class ClinicRegisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly specializationService = inject(SpecializationService);
  private readonly planService = inject(PlanService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly fcmService = inject(FcmService);
  private readonly modalService = inject(ModalService);

  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLDivElement>;

  readonly step = signal<1 | 2 | 3>(1);
  readonly uploading = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly specializations = signal<SpecializationDto[]>([]);
  readonly plans = signal<ParsedPlanDto[]>([]);
  readonly mapsConfigured = Boolean((environment.googleMapsApiKey ?? '').trim());
  readonly mapLoadFailed = signal(false);

  private mapInstance: google.maps.Map | null = null;
  private markerInstance: google.maps.Marker | null = null;

  readonly uploadedFiles = signal<{
    practiceCard?: string;
    taxCard?: string;
    unionCard?: string;
    doctorImage?: string;
  }>({});

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    clinicName: ['', [Validators.required]],
    specializationId: ['', [Validators.required]],
    planId: [''],
    address: ['', [Validators.required]],
    latitude: [30.0444],
    longitude: [31.2357],
  });

  ngOnInit(): void {
    const preselectedPlanId = this.route.snapshot.queryParamMap.get('planId');
    if (preselectedPlanId) {
      this.form.controls.planId.setValue(preselectedPlanId);
    }

    this.specializationService.getActive().subscribe({
      next: (list) => this.specializations.set(Array.isArray(list) ? list : []),
      error: () => this.specializations.set([]),
    });

    this.planService.getAllParsed().subscribe({
      next: (list) => this.plans.set(list),
      error: () => this.plans.set([]),
    });

    if (this.mapsConfigured) {
      setTimeout(() => void this.initMap());
    }
  }

  private async initMap(): Promise<void> {
    const container = this.mapContainer?.nativeElement;
    if (!container || !container.isConnected || !this.mapsConfigured) return;
    try {
      const { Map } = await loadGoogleMapsLibrary();
      if (!container.isConnected) return;
      disposeGoogleMap(this.mapInstance, this.markerInstance);
      const center = {
        lat: Number(this.form.controls.latitude.value) || 30.0444,
        lng: Number(this.form.controls.longitude.value) || 31.2357,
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
      this.mapLoadFailed.set(true);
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

  uploadedCount(): number {
    const f = this.uploadedFiles();
    return [f.practiceCard, f.taxCard, f.unionCard, f.doctorImage].filter(Boolean).length;
  }

  nextStep(): void {
    this.errorMessage.set(null);
    if (this.step() === 1) {
      const step1Controls = [
        this.form.controls.fullName,
        this.form.controls.email,
        this.form.controls.phoneNumber,
        this.form.controls.password,
        this.form.controls.clinicName,
        this.form.controls.specializationId,
        this.form.controls.address,
      ];
      step1Controls.forEach((c) => c.markAsTouched());
      if (step1Controls.some((c) => c.invalid)) {
        this.errorMessage.set('يرجى استكمال جميع الحقول المطلوبة بشكل صحيح.');
        return;
      }
      this.step.set(2);
      return;
    }

    if (this.step() === 2) {
      this.step.set(3);
    }
  }

  prevStep(): void {
    this.errorMessage.set(null);
    if (this.step() === 3) this.step.set(2);
    else if (this.step() === 2) {
      this.step.set(1);
      if (this.mapsConfigured && !this.mapLoadFailed()) {
        setTimeout(() => void this.initMap());
      }
    }
  }

  onFileSelected(
    event: Event,
    field: 'practiceCard' | 'taxCard' | 'unionCard' | 'doctorImage',
  ): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;

    const place = field === 'doctorImage' ? 1 : 5;
    const fileType =
      file.type === 'application/pdf' ? MediaType.File : MediaType.Image;

    this.uploading.set(true);
    this.attachmentService.uploadAttachment({ file, place, fileType }).subscribe({
      next: (fileName) => {
        this.uploading.set(false);
        this.uploadedFiles.update((prev) => ({ ...prev, [field]: fileName }));
      },
      error: (err: unknown) => {
        this.uploading.set(false);
        this.modalService.error(
          err instanceof Error ? err.message : 'تعذر رفع الملف، يرجى المحاولة مرة أخرى.',
        );
      },
    });
  }

  submit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('يرجى التأكد من صحة جميع البيانات المطلوبة.');
      return;
    }

    const raw = this.form.getRawValue();
    const files = this.uploadedFiles();
    const fcmToken = this.fcmService.fcmToken() ?? undefined;

    this.submitting.set(true);
    this.subscriptionService
      .registerClinic({
        fullName: raw.fullName.trim(),
        email: raw.email.trim(),
        phoneNumber: raw.phoneNumber.trim(),
        password: raw.password,
        clinicName: raw.clinicName.trim(),
        specializationId: raw.specializationId,
        clinicAddress: raw.address.trim(),
        lat: Number(raw.latitude),
        lng: Number(raw.longitude),
        professionalPracticeCardImage: files.practiceCard,
        taxCardImage: files.taxCard,
        unionIdCardImage: files.unionCard,
        doctorImage: files.doctorImage,
        fcmToken,
        devicePlatform: fcmToken ? 0 : undefined,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          void this.router.navigate(['/registration-submitted']);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.errorMessage.set(
            err instanceof Error ? err.message : 'تعذر إرسال طلب تسجيل العيادة.',
          );
        },
      });
  }
}
