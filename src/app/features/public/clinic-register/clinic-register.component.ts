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
  Gender,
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
        <div class="register-form-card cr-card">
          <ol class="cr-stepper" aria-label="خطوات تسجيل العيادة">
            <li class="cr-step" [class.is-current]="step() === 1" [class.is-done]="step() > 1">
              <span class="cr-step-circle" aria-hidden="true">
                @if (step() > 1) {
                  <i class="bi bi-check-lg"></i>
                } @else {
                  1
                }
              </span>
              <span class="cr-step-label">بيانات العيادة</span>
            </li>
            <li class="cr-step-line" [class.is-done]="step() > 1" aria-hidden="true"></li>
            <li class="cr-step" [class.is-current]="step() === 2" [class.is-done]="step() > 2">
              <span class="cr-step-circle" aria-hidden="true">
                @if (step() > 2) {
                  <i class="bi bi-check-lg"></i>
                } @else {
                  2
                }
              </span>
              <span class="cr-step-label">المستندات</span>
            </li>
            <li class="cr-step-line" [class.is-done]="step() > 2" aria-hidden="true"></li>
            <li class="cr-step" [class.is-current]="step() === 3">
              <span class="cr-step-circle" aria-hidden="true">3</span>
              <span class="cr-step-label">المراجعة</span>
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
                  @if (isInvalid('fullName')) {
                    <div class="cr-field-error">يرجى إدخال الاسم الكامل للمالك.</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="email">البريد الإلكتروني <span class="req">*</span></label>
                  <input id="email" type="email" class="form-input" formControlName="email" placeholder="clinic@example.com" />
                  @if (isInvalid('email')) {
                    <div class="cr-field-error">يرجى إدخال بريد إلكتروني صحيح.</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="phoneNumber">رقم الهاتف <span class="req">*</span></label>
                  <input id="phoneNumber" class="form-input" formControlName="phoneNumber" placeholder="01000000000" />
                  @if (isInvalid('phoneNumber')) {
                    <div class="cr-field-error">يرجى إدخال رقم الهاتف.</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="password">كلمة المرور <span class="req">*</span></label>
                  <input id="password" type="password" class="form-input" formControlName="password" placeholder="6 أحرف على الأقل" />
                  @if (isInvalid('password')) {
                    <div class="cr-field-error">كلمة المرور مطلوبة (6 أحرف على الأقل).</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="gender">النوع <span class="req">*</span></label>
                  <select id="gender" class="form-select" formControlName="gender">
                    <option value="">-- اختر النوع --</option>
                    <option [value]="Gender.Male">ذكر</option>
                    <option [value]="Gender.Female">أنثى</option>
                  </select>
                  @if (isInvalid('gender')) {
                    <div class="cr-field-error">يرجى اختيار النوع.</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="clinicName">اسم العيادة <span class="req">*</span></label>
                  <input id="clinicName" class="form-input" formControlName="clinicName" placeholder="عيادة النور التخصصية" />
                  @if (isInvalid('clinicName')) {
                    <div class="cr-field-error">يرجى إدخال اسم العيادة.</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="specializationId">التخصص <span class="req">*</span></label>
                  <select id="specializationId" class="form-select" formControlName="specializationId">
                    <option value="">-- اختر التخصص --</option>
                    @for (spec of specializations(); track spec.id) {
                      <option [value]="spec.id">{{ spec.arName || spec.name }}</option>
                    }
                  </select>
                  @if (isInvalid('specializationId')) {
                    <div class="cr-field-error">يرجى اختيار التخصص.</div>
                  }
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
                  @if (isInvalid('address')) {
                    <div class="cr-field-error">يرجى إدخال عنوان العيادة.</div>
                  }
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
                          [disabled]="locating()"
                          (click)="useMyLocation()"
                        >
                          <i class="bi bi-crosshair" aria-hidden="true"></i>
                          {{ locating() ? 'جاري تحديد الموقع...' : 'موقعي الحالي' }}
                        </button>
                        <span class="text-muted text-sm settings-coords-display" dir="ltr">
                          {{ form.controls.latitude.value | number: '1.4-4' }},
                          {{ form.controls.longitude.value | number: '1.4-4' }}
                        </span>
                      </div>
                    } @else {
                      <div class="row g-2 align-items-end">
                        <div class="col-sm-4">
                          <input
                            type="number"
                            step="any"
                            class="form-input"
                            formControlName="latitude"
                            placeholder="خط العرض (مثال: 30.0444)"
                          />
                        </div>
                        <div class="col-sm-4">
                          <input
                            type="number"
                            step="any"
                            class="form-input"
                            formControlName="longitude"
                            placeholder="خط الطول (مثال: 31.2357)"
                          />
                        </div>
                        <div class="col-sm-4">
                          <button
                            type="button"
                            class="btn btn-sm btn-outline w-100"
                            [disabled]="locating()"
                            (click)="useMyLocation()"
                          >
                            <i class="bi bi-crosshair" aria-hidden="true"></i>
                            {{ locating() ? 'جاري التحديد...' : 'موقعي الحالي' }}
                          </button>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              </div>
            }

            @if (step() === 2) {
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label" for="practiceCard">صورة ترخيص مزاولة المهنة <span class="req">*</span></label>
                  <label class="cr-upload-card" [class.is-uploaded]="!!uploadedFiles().practiceCard" [class.is-error]="isFileMissing('practiceCard')" for="practiceCard">
                    <input
                      id="practiceCard"
                      type="file"
                      accept="image/*,.pdf"
                      class="cr-file-input"
                      (change)="onFileSelected($event, 'practiceCard')"
                    />
                    <span class="cr-upload-icon" aria-hidden="true">
                      <i class="bi" [class.bi-check-circle-fill]="!!uploadedFiles().practiceCard" [class.bi-cloud-arrow-up]="!uploadedFiles().practiceCard"></i>
                    </span>
                    <span class="cr-upload-text">
                      <span class="cr-upload-title">{{ uploadedFiles().practiceCard ? 'تم رفع الملف بنجاح' : 'اضغط لاختيار ملف' }}</span>
                      <span class="cr-upload-hint">{{ selectedFileNames().practiceCard || 'PNG, JPG أو PDF' }}</span>
                    </span>
                    @if (uploadedFiles().practiceCard) {
                      <button type="button" class="cr-upload-remove" (click)="clearFile($event, 'practiceCard')" aria-label="إزالة الملف">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                      </button>
                    }
                  </label>
                  @if (isFileMissing('practiceCard')) {
                    <div class="cr-field-error">صورة ترخيص مزاولة المهنة مطلوبة.</div>
                  }
                </div>

                <div class="col-md-6">
                  <label class="form-label" for="taxCard">البطاقة الضريبية <span class="req">*</span></label>
                  <label class="cr-upload-card" [class.is-uploaded]="!!uploadedFiles().taxCard" [class.is-error]="isFileMissing('taxCard')" for="taxCard">
                    <input
                      id="taxCard"
                      type="file"
                      accept="image/*,.pdf"
                      class="cr-file-input"
                      (change)="onFileSelected($event, 'taxCard')"
                    />
                    <span class="cr-upload-icon" aria-hidden="true">
                      <i class="bi" [class.bi-check-circle-fill]="!!uploadedFiles().taxCard" [class.bi-cloud-arrow-up]="!uploadedFiles().taxCard"></i>
                    </span>
                    <span class="cr-upload-text">
                      <span class="cr-upload-title">{{ uploadedFiles().taxCard ? 'تم رفع الملف بنجاح' : 'اضغط لاختيار ملف' }}</span>
                      <span class="cr-upload-hint">{{ selectedFileNames().taxCard || 'PNG, JPG أو PDF' }}</span>
                    </span>
                    @if (uploadedFiles().taxCard) {
                      <button type="button" class="cr-upload-remove" (click)="clearFile($event, 'taxCard')" aria-label="إزالة الملف">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                      </button>
                    }
                  </label>
                  @if (isFileMissing('taxCard')) {
                    <div class="cr-field-error">البطاقة الضريبية مطلوبة.</div>
                  }
                </div>

                <div class="col-md-6">
                  <label class="form-label" for="unionCard">كارنيه النقابة <span class="req">*</span></label>
                  <label class="cr-upload-card" [class.is-uploaded]="!!uploadedFiles().unionCard" [class.is-error]="isFileMissing('unionCard')" for="unionCard">
                    <input
                      id="unionCard"
                      type="file"
                      accept="image/*,.pdf"
                      class="cr-file-input"
                      (change)="onFileSelected($event, 'unionCard')"
                    />
                    <span class="cr-upload-icon" aria-hidden="true">
                      <i class="bi" [class.bi-check-circle-fill]="!!uploadedFiles().unionCard" [class.bi-cloud-arrow-up]="!uploadedFiles().unionCard"></i>
                    </span>
                    <span class="cr-upload-text">
                      <span class="cr-upload-title">{{ uploadedFiles().unionCard ? 'تم رفع الملف بنجاح' : 'اضغط لاختيار ملف' }}</span>
                      <span class="cr-upload-hint">{{ selectedFileNames().unionCard || 'PNG, JPG أو PDF' }}</span>
                    </span>
                    @if (uploadedFiles().unionCard) {
                      <button type="button" class="cr-upload-remove" (click)="clearFile($event, 'unionCard')" aria-label="إزالة الملف">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                      </button>
                    }
                  </label>
                  @if (isFileMissing('unionCard')) {
                    <div class="cr-field-error">كارنيه النقابة مطلوب.</div>
                  }
                </div>

                <div class="col-md-6">
                  <label class="form-label" for="doctorImage">صورة المالك / الشعار <span class="text-muted small">(اختياري)</span></label>
                  <label class="cr-upload-card" [class.is-uploaded]="!!uploadedFiles().doctorImage" for="doctorImage">
                    <input
                      id="doctorImage"
                      type="file"
                      accept="image/*"
                      class="cr-file-input"
                      (change)="onFileSelected($event, 'doctorImage')"
                    />
                    <span class="cr-upload-icon" aria-hidden="true">
                      <i class="bi" [class.bi-check-circle-fill]="!!uploadedFiles().doctorImage" [class.bi-cloud-arrow-up]="!uploadedFiles().doctorImage"></i>
                    </span>
                    <span class="cr-upload-text">
                      <span class="cr-upload-title">{{ uploadedFiles().doctorImage ? 'تم رفع الصورة بنجاح' : 'اضغط لاختيار صورة' }}</span>
                      <span class="cr-upload-hint">{{ selectedFileNames().doctorImage || 'PNG أو JPG' }}</span>
                    </span>
                    @if (uploadedFiles().doctorImage) {
                      <button type="button" class="cr-upload-remove" (click)="clearFile($event, 'doctorImage')" aria-label="إزالة الصورة">
                        <i class="bi bi-x-lg" aria-hidden="true"></i>
                      </button>
                    }
                  </label>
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

            <div class="cr-actions">
              @if (step() > 1) {
                <button type="button" class="btn btn-secondary cr-btn-nav" (click)="prevStep()">
                  <i class="bi bi-arrow-right" aria-hidden="true"></i>
                  السابق
                </button>
              } @else {
                <a routerLink="/" class="btn btn-ghost cr-btn-nav">إلغاء</a>
              }

              @if (step() < 3) {
                <button type="button" class="btn btn-primary cr-btn-nav" (click)="nextStep()">
                  التالي
                  <i class="bi bi-arrow-left" aria-hidden="true"></i>
                </button>
              } @else {
                <button
                  type="submit"
                  class="btn btn-primary btn-lg cr-btn-nav"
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
  styles: `
    .cr-card {
      box-sizing: border-box;
      overflow-x: clip;
    }

    .cr-stepper {
      list-style: none;
      margin: 0 0 2rem;
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      width: 100%;
      box-sizing: border-box;
    }

    .cr-step {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.4rem;
      text-align: center;
      flex-shrink: 0;
      min-width: 0;
    }

    .cr-step-circle {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 0.9rem;
      border: 2px solid var(--clr-border-strong, #c6d2cc);
      background: var(--clr-surface, #fff);
      color: var(--clr-text-secondary, #5a6b64);
      transition: all 0.2s ease;
    }

    .cr-step.is-current .cr-step-circle {
      border-color: var(--clr-primary, #0d5f4e);
      background: var(--clr-primary, #0d5f4e);
      color: #fff;
      box-shadow: 0 0 0 4px var(--clr-ring-primary, rgba(13, 95, 78, 0.16));
    }

    .cr-step.is-done .cr-step-circle {
      border-color: var(--clr-success, #1e8a5a);
      background: var(--clr-success, #1e8a5a);
      color: #fff;
    }

    .cr-step-label {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--clr-text-secondary, #5a6b64);
      white-space: nowrap;
    }

    .cr-step.is-current .cr-step-label {
      color: var(--clr-primary, #0d5f4e);
    }

    .cr-step.is-done .cr-step-label {
      color: var(--clr-success-text, #116b44);
    }

    .cr-step-line {
      flex: 1;
      height: 2px;
      min-width: 16px;
      background: var(--clr-border, #dce4e0);
      margin-bottom: 1.45rem;
      transition: background-color 0.2s ease;
    }

    .cr-step-line.is-done {
      background: var(--clr-success, #1e8a5a);
    }

    .cr-field-error {
      margin-top: 0.3rem;
      font-size: 0.8rem;
      color: var(--clr-danger-text, #922b24);
    }

    .cr-upload-card {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 0.95rem 1rem;
      border: 1.5px dashed var(--clr-border-strong, #c6d2cc);
      border-radius: var(--radius-md, 10px);
      background: var(--clr-surface-subtle, #fafbfa);
      cursor: pointer;
      transition: border-color 0.15s ease, background-color 0.15s ease;
      width: 100%;
      box-sizing: border-box;
      margin: 0;
    }

    .cr-upload-card:hover {
      border-color: var(--clr-primary, #0d5f4e);
      background: var(--clr-emerald-25, #f2f8f5);
    }

    .cr-upload-card.is-uploaded {
      border-style: solid;
      border-color: var(--clr-success, #1e8a5a);
      background: var(--clr-success-bg, #e4f4eb);
    }

    .cr-upload-card.is-error {
      border-color: var(--clr-danger, #b13b32);
      background: var(--clr-danger-bg, #f9e9e7);
    }

    .cr-file-input {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      border: 0;
    }

    .cr-upload-icon {
      flex-shrink: 0;
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
      background: var(--clr-emerald-50, #e4f1ec);
      color: var(--clr-primary, #0d5f4e);
    }

    .cr-upload-card.is-uploaded .cr-upload-icon {
      background: rgba(30, 138, 90, 0.15);
      color: var(--clr-success-text, #116b44);
    }

    .cr-upload-text {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .cr-upload-title {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--clr-text, #16241f);
    }

    .cr-upload-hint {
      font-size: 0.78rem;
      color: var(--clr-text-secondary, #5a6b64);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cr-upload-remove {
      flex-shrink: 0;
      border: none;
      background: transparent;
      color: var(--clr-danger-text, #922b24);
      width: 30px;
      height: 30px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .cr-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 1.75rem;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    @media (max-width: 576px) {
      .cr-card {
        padding: 1.25rem 1rem !important;
      }

      .cr-step-label {
        font-size: 0.72rem;
      }

      .cr-step-circle {
        width: 30px;
        height: 30px;
        font-size: 0.82rem;
      }

      .cr-step-line {
        margin-bottom: 1.25rem;
        min-width: 10px;
      }

      .cr-actions {
        flex-direction: column-reverse;
        align-items: stretch;
      }

      .cr-btn-nav {
        width: 100%;
        justify-content: center;
      }
    }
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

  readonly Gender = Gender;
  readonly locating = signal(false);
  readonly step2Attempted = signal(false);

  isFileMissing(field: 'practiceCard' | 'taxCard' | 'unionCard'): boolean {
    return this.step2Attempted() && !this.uploadedFiles()[field];
  }

  readonly uploadedFiles = signal<{
    practiceCard?: string;
    taxCard?: string;
    unionCard?: string;
    doctorImage?: string;
  }>({});

  readonly selectedFileNames = signal<{
    practiceCard?: string;
    taxCard?: string;
    unionCard?: string;
    doctorImage?: string;
  }>({});

  isInvalid(
    controlName:
      | 'fullName'
      | 'email'
      | 'phoneNumber'
      | 'password'
      | 'gender'
      | 'clinicName'
      | 'specializationId'
      | 'address',
  ): boolean {
    const c = this.form.controls[controlName];
    return c.invalid && c.touched;
  }

  clearFile(
    event: Event,
    field: 'practiceCard' | 'taxCard' | 'unionCard' | 'doctorImage',
  ): void {
    event.preventDefault();
    event.stopPropagation();
    this.uploadedFiles.update((prev) => ({ ...prev, [field]: undefined }));
    this.selectedFileNames.update((prev) => ({ ...prev, [field]: undefined }));
  }

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    gender: ['', [Validators.required]],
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
      this.modalService.error('تحديد الموقع غير مدعوم في هذا المتصفح.');
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.locating.set(false);
        const ll = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        this.form.patchValue({
          latitude: Number(ll.lat.toFixed(6)),
          longitude: Number(ll.lng.toFixed(6)),
        });
        this.markerInstance?.setPosition(ll);
        this.mapInstance?.setCenter(ll);
        this.mapInstance?.setZoom(15);
      },
      (err) => {
        this.locating.set(false);
        if (err.code === err.PERMISSION_DENIED) {
          this.modalService.error('تم رفض صلاحية الموقع من المتصفح. يرجى السماح بالوصول إلى الموقع من إعدادات المتصفح.');
        } else if (err.code === err.TIMEOUT) {
          this.modalService.error('انتهت مهلة تحديد الموقع. يرجى المحاولة مرة أخرى أو إدخال الإحداثيات يدوياً.');
        } else {
          this.modalService.error('لم نتمكن من تحديد موقعك حالياً. يمكنك تحريك الدبوس على الخريطة أو إدخال الإحداثيات يدوياً.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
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
        this.form.controls.gender,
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
      this.step2Attempted.set(true);
      const files = this.uploadedFiles();
      if (!files.practiceCard || !files.taxCard || !files.unionCard) {
        this.errorMessage.set('يرجى رفع المستندات المطلوبة: ترخيص مزاولة المهنة، البطاقة الضريبية، وكارنيه النقابة.');
        return;
      }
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
    this.selectedFileNames.update((prev) => ({ ...prev, [field]: file.name }));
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
        gender: Number(raw.gender) as Gender,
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
