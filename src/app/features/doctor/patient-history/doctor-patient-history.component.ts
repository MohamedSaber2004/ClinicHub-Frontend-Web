import { Component, OnInit, computed, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { PatientAssessmentDto, PatientHistoryDto } from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService, ToastService } from '../../../shared/services';
import {
  appointmentStatusClass,
  appointmentStatusLabel,
  appointmentTypeLabel,
  dateOnly,
  timeOnly,
} from '../doctor-helpers';

@Component({
  selector: 'app-doctor-patient-history',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="assessment-wrapper">
      <div class="assessment-toolbar">
        <div>
          <h2 class="page-title mb-0">
            <span class="page-title-icon">
              <i class="bi bi-file-earmark-medical"></i>
            </span>
            تقييم وفحص المريض: {{ displayName() }}
          </h2>
        </div>
        <div class="assessment-toolbar-actions">
          <button type="button" class="btn btn-outline-secondary" (click)="printSheet()">
            <i class="bi bi-printer"></i> طباعة النموذج
          </button>
          <button type="button" class="btn btn-primary" (click)="openEditModal()">
            <i class="bi bi-pencil-square"></i> تعديل التقييم وخطة العلاج
          </button>
          <a class="btn btn-outline-secondary" routerLink="/doctor/patients">
            <i class="bi bi-arrow-right"></i> قائمة المرضى
          </a>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">
          <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
        </div>
      }

      @if (loading()) {
        <div class="surface ds-panel">
          <div class="p-3"><app-skeleton variant="detail" ariaLabel="جاري تحميل بيانات وتاريخ المريض..." /></div>
        </div>
      } @else {
        <div class="assessment-sheet">
          <div class="assessment-watermark">ClinicHub Assessment</div>

          <div class="assessment-content-layer">
            <div class="assessment-header">
              <h1 class="assessment-main-title">Orthopedic Patient Assessment Form</h1>
              <p class="assessment-sub-title">نموذج التقييم السريري والتاريخ الطبي لجراحة العظام والمفاصل</p>
            </div>

            <div class="assessment-section">
              <div class="assessment-section-title">
                <i class="bi bi-person-vcard"></i>
                <span>PERSONAL HISTORY</span>
              </div>
              <div class="assessment-grid-3">
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Name:</span>
                  <span class="assessment-field-value" [class.is-empty]="!assessment().patientName">
                    {{ fmtVal(assessment().patientName) }}
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Age:</span>
                  <span class="assessment-field-value" [class.is-empty]="assessment().age == null">
                    {{ assessment().age != null ? assessment().age + ' سنة' : '—' }}
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Date:</span>
                  <span class="assessment-field-value">{{ fmtDate(assessment().assessmentDate) }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Sex:</span>
                  <span class="assessment-field-value">{{ genderText(assessment().gender) }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Occupation:</span>
                  <span class="assessment-field-value" [class.is-empty]="!assessment().occupation">
                    {{ fmtVal(assessment().occupation) }}
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Handedness:</span>
                  <span class="assessment-field-value" [class.is-empty]="!assessment().handedness">
                    {{ fmtVal(assessment().handedness) }}
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Special Habits:</span>
                  <span class="assessment-field-value" [class.is-empty]="!assessment().specialHabits">
                    {{ fmtVal(assessment().specialHabits) }}
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Contact No.:</span>
                  <span class="assessment-field-value" [class.is-empty]="!assessment().contactNumber">
                    {{ fmtVal(assessment().contactNumber) }}
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Address:</span>
                  <span class="assessment-field-value" [class.is-empty]="!assessment().address">
                    {{ fmtVal(assessment().address) }}
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Height (cm):</span>
                  <span class="assessment-field-value" [class.is-empty]="assessment().heightCm == null">
                    {{ assessment().heightCm != null ? assessment().heightCm + ' cm' : '—' }}
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">Weight (kg):</span>
                  <span class="assessment-field-value" [class.is-empty]="assessment().weightKg == null">
                    {{ assessment().weightKg != null ? assessment().weightKg + ' kg' : '—' }}
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">BMI (kg/m²):</span>
                  <span class="assessment-field-value" [class.is-empty]="computedBmi() == null">
                    @if (computedBmi(); as bmi) {
                      <span>{{ bmi }}</span>
                      <span class="assessment-bmi-badge">{{ bmiCategory(bmi) }}</span>
                    } @else {
                      <span>—</span>
                    }
                  </span>
                </div>
              </div>
            </div>

            <div class="assessment-section">
              <div class="assessment-section-title">
                <i class="bi bi-clipboard2-pulse"></i>
                <span>DIAGNOSIS</span>
              </div>
              <div class="assessment-note-block" [class.is-empty]="!assessment().diagnosis">
                {{ fmtVal(assessment().diagnosis) }}
              </div>
            </div>

            <div class="assessment-section">
              <div class="assessment-section-title">
                <i class="bi bi-chat-square-text"></i>
                <span>CHIEF COMPLAIN</span>
              </div>
              <div class="assessment-note-block" [class.is-empty]="!assessment().chiefComplaint">
                {{ fmtVal(assessment().chiefComplaint) }}
              </div>
            </div>

            <div class="assessment-section">
              <div class="assessment-section-title">
                <i class="bi bi-activity"></i>
                <span>PRESENT HISTORY</span>
              </div>
              <div class="assessment-present-list">
                <div class="assessment-present-item">
                  <span class="assessment-present-label">Onset of symptoms:</span>
                  <span class="assessment-present-val" [class.text-muted]="!assessment().onsetOfSymptoms">{{ fmtVal(assessment().onsetOfSymptoms) }}</span>
                </div>
                <div class="assessment-present-item">
                  <span class="assessment-present-label">Duration of symptoms:</span>
                  <span class="assessment-present-val" [class.text-muted]="!assessment().durationOfSymptoms">{{ fmtVal(assessment().durationOfSymptoms) }}</span>
                </div>
                <div class="assessment-present-item">
                  <span class="assessment-present-label">Course of symptoms:</span>
                  <span class="assessment-present-val" [class.text-muted]="!assessment().courseOfSymptoms">{{ fmtVal(assessment().courseOfSymptoms) }}</span>
                </div>
                <div class="assessment-present-item">
                  <span class="assessment-present-label">Mechanism of injury:</span>
                  <span class="assessment-present-val" [class.text-muted]="!assessment().mechanismOfInjury">{{ fmtVal(assessment().mechanismOfInjury) }}</span>
                </div>
                <div class="assessment-present-item">
                  <span class="assessment-present-label">Diagnostic imaging / Laboratory Test:</span>
                  <span class="assessment-present-val" [class.text-muted]="!assessment().diagnosticImagingAndLab">{{ fmtVal(assessment().diagnosticImagingAndLab) }}</span>
                </div>
                <div class="assessment-present-item">
                  <span class="assessment-present-label">Previous treatment (Medical/Physical Therapy):</span>
                  <span class="assessment-present-val" [class.text-muted]="!assessment().previousTreatment">{{ fmtVal(assessment().previousTreatment) }}</span>
                </div>
                <div class="assessment-present-item">
                  <span class="assessment-present-label">Date of admission (if admitted):</span>
                  <span class="assessment-present-val" [class.text-muted]="!assessment().dateOfAdmission">{{ fmtVal(assessment().dateOfAdmission) }}</span>
                </div>
                <div class="assessment-present-item">
                  <span class="assessment-present-label">Date and type of surgery:</span>
                  <span class="assessment-present-val" [class.text-muted]="!assessment().dateAndTypeOfSurgery">{{ fmtVal(assessment().dateAndTypeOfSurgery) }}</span>
                </div>
                <div class="assessment-present-item">
                  <span class="assessment-present-label">Special precautions:</span>
                  <span class="assessment-present-val" [class.text-muted]="!assessment().specialPrecautions">{{ fmtVal(assessment().specialPrecautions) }}</span>
                </div>
              </div>
            </div>

            <div class="assessment-section">
              <div class="assessment-section-title">
                <i class="bi bi-heart-pulse"></i>
                <span>MEDICAL HISTORY</span>
              </div>
              <div class="assessment-note-block" [class.is-empty]="!assessment().medicalHistory">
                {{ fmtVal(assessment().medicalHistory) }}
              </div>
            </div>

            <div class="assessment-section">
              <div class="assessment-section-title">
                <i class="bi bi-people"></i>
                <span>FAMILY HISTORY</span>
              </div>
              <div class="assessment-note-block" [class.is-empty]="!assessment().familyHistory">
                {{ fmtVal(assessment().familyHistory) }}
              </div>
            </div>

            <div class="assessment-section">
              <div class="assessment-treatment-plan-card">
                <div class="assessment-section-title">
                  <i class="bi bi-capsule"></i>
                  <span>TREATMENT PLAN</span>
                </div>

                <div class="assessment-treatment-grid">
                  <div class="assessment-treatment-item-full">
                    <div class="assessment-treatment-item-title">
                      <i class="bi bi-journal-medical"></i> الخطة العلاجية والبروتوكول (General Treatment Plan)
                    </div>
                    <p class="assessment-treatment-item-desc" [class.text-muted]="!assessment().treatmentPlan">
                      {{ fmtVal(assessment().treatmentPlan) }}
                    </p>
                  </div>
                  <div class="assessment-treatment-item">
                    <div class="assessment-treatment-item-title">
                      <i class="bi bi-prescription"></i> الأدوية والعقاقير (Medications)
                    </div>
                    <p class="assessment-treatment-item-desc" [class.text-muted]="!assessment().medications">
                      {{ fmtVal(assessment().medications) }}
                    </p>
                  </div>
                  <div class="assessment-treatment-item">
                    <div class="assessment-treatment-item-title">
                      <i class="bi bi-bandaid"></i> العلاج الطبيعي والتأهيل (Physical Therapy)
                    </div>
                    <p class="assessment-treatment-item-desc" [class.text-muted]="!assessment().physicalTherapy">
                      {{ fmtVal(assessment().physicalTherapy) }}
                    </p>
                  </div>
                  <div class="assessment-treatment-item">
                    <div class="assessment-treatment-item-title">
                      <i class="bi bi-clock-history"></i> مدة العلاج المقررة (Duration)
                    </div>
                    <p class="assessment-treatment-item-desc" [class.text-muted]="!assessment().treatmentDuration">
                      {{ fmtVal(assessment().treatmentDuration) }}
                    </p>
                  </div>
                  <div class="assessment-treatment-item">
                    <div class="assessment-treatment-item-title">
                      <i class="bi bi-bookmark-check"></i> المتابعة والتوصيات (Follow-up & Notes)
                    </div>
                    <p class="assessment-treatment-item-desc" [class.text-muted]="!assessment().followUpNotes">
                      {{ fmtVal(assessment().followUpNotes) }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="assessment-visits-card ds-history-card">
          <div class="assessment-visits-header" role="button" tabindex="0" (click)="visitsOpen.set(!visitsOpen())" (keydown.enter)="visitsOpen.set(!visitsOpen())">
            <h5>
              <i class="bi bi-calendar-week"></i>
              <span>سجل الزيارات والمواعيد السابقة</span>
            </h5>
            <span class="badge badge-info">{{ history().length }} زيارة</span>
          </div>
          @if (visitsOpen()) {
            <div class="detail-body">
              @if (history().length === 0) {
                <div class="empty-state">
                  <i class="bi bi-inbox fs-2 text-secondary"></i>
                  <p class="empty-title">لا توجد زيارات سابقة مسجلة لهذا المريض</p>
                  <p class="form-hint mb-0">عند حضور المريض لأي موعد عيادة أو كشف منزلي سيظهر هنا في السجل الزمني.</p>
                </div>
              } @else {
                <div class="timeline ds-timeline">
                  @for (item of history(); track item.appointmentId) {
                    <div class="timeline-item">
                      <div class="timeline-marker" [class]="statusMarker(item.status)"></div>
                      <div class="timeline-content">
                        <span class="timeline-date">{{ fmtDate(item.appointmentDate) }} · {{ timeRange(item.startTime, item.endTime) }}</span>
                        <span class="timeline-text">{{ typeLabel(item.appointmentType) }}</span>
                        <span class="timeline-text">{{ item.complaint || '—' }}</span>
                        @if (item.chronicDiseases) {
                          <span class="timeline-text">{{ item.chronicDiseases }}</span>
                        }
                        <span class="badge" [class]="statusClass(item.status)">{{ statusLabel(item.status) }}</span>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      }
    </div>

    @if (editOpen()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" (click)="closeEditModal()">
        <div class="modal-dialog modal-xl modal-dialog-scrollable" (click)="$event.stopPropagation()">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">
                <i class="bi bi-pencil-square me-1"></i> تسجيل وتعديل تقييم المريض وخطة العلاج
              </h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeEditModal()"></button>
            </div>
            <div class="modal-body">
              <form [formGroup]="assessmentForm" (ngSubmit)="saveAssessment()">
                <div class="settings-section mb-4">
                  <h6 class="settings-section-title">
                    <i class="bi bi-person-badge"></i> البيانات الشخصية (PERSONAL HISTORY)
                  </h6>
                  <div class="assessment-form-grid">
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-name">الاسم (Name)</label>
                      <input type="text" class="form-control" id="inp-name" formControlName="patientName" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-age">العمر (Age)</label>
                      <input type="number" class="form-control" id="inp-age" formControlName="age" min="0" max="150" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-date">التاريخ (Date)</label>
                      <input type="date" class="form-control" id="inp-date" formControlName="assessmentDate" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-gender">الجنس (Sex)</label>
                      <select class="form-select" id="inp-gender" formControlName="gender">
                        <option value="">— اختر الجنس —</option>
                        <option value="1">ذكر (Male)</option>
                        <option value="2">أنثى (Female)</option>
                        <option value="3">آخر</option>
                      </select>
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-occupation">المهنة (Occupation)</label>
                      <input type="text" class="form-control" id="inp-occupation" formControlName="occupation" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-handedness">اليد المستخدمة (Handedness)</label>
                      <select class="form-select" id="inp-handedness" formControlName="handedness">
                        <option value="">— اختر —</option>
                        <option value="Right">أيمن (Right)</option>
                        <option value="Left">أعسر (Left)</option>
                        <option value="Ambidextrous">كلتا اليدين (Ambidextrous)</option>
                      </select>
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-habits">العادات الخاصة (Special Habits)</label>
                      <input type="text" class="form-control" id="inp-habits" formControlName="specialHabits" placeholder="تدخين، رياضة، عادات أخرى..." />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-contact">رقم الاتصال (Contact No.)</label>
                      <input type="tel" class="form-control" id="inp-contact" formControlName="contactNumber" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-address">العنوان (Address)</label>
                      <input type="text" class="form-control" id="inp-address" formControlName="address" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-height">الطول (Height cm)</label>
                      <input type="number" step="0.1" class="form-control" id="inp-height" formControlName="heightCm" (input)="recalcBmi()" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-weight">الوزن (Weight kg)</label>
                      <input type="number" step="0.1" class="form-control" id="inp-weight" formControlName="weightKg" (input)="recalcBmi()" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-bmi">مؤشر كتلة الجسم (BMI kg/m²)</label>
                      <input type="number" step="0.1" class="form-control" id="inp-bmi" formControlName="bmi" readonly />
                    </div>
                  </div>
                </div>

                <div class="settings-section mb-4">
                  <h6 class="settings-section-title">
                    <i class="bi bi-clipboard2-pulse"></i> التشخيص والشكوى
                  </h6>
                  <div class="assessment-form-grid">
                    <div class="assessment-form-col-3">
                      <label class="form-label" for="inp-diagnosis">التشخيص الطبي (DIAGNOSIS)</label>
                      <textarea class="form-control" id="inp-diagnosis" rows="2" formControlName="diagnosis"></textarea>
                    </div>
                    <div class="assessment-form-col-3">
                      <label class="form-label" for="inp-complaint">الشكوى الرئيسية (CHIEF COMPLAIN)</label>
                      <textarea class="form-control" id="inp-complaint" rows="2" formControlName="chiefComplaint"></textarea>
                    </div>
                  </div>
                </div>

                <div class="settings-section mb-4">
                  <h6 class="settings-section-title">
                    <i class="bi bi-activity"></i> التاريخ المرضي الحالي (PRESENT HISTORY)
                  </h6>
                  <div class="assessment-form-grid">
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-onset">Onset of symptoms</label>
                      <input type="text" class="form-control" id="inp-onset" formControlName="onsetOfSymptoms" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-duration">Duration of symptoms</label>
                      <input type="text" class="form-control" id="inp-duration" formControlName="durationOfSymptoms" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-course">Course of symptoms</label>
                      <input type="text" class="form-control" id="inp-course" formControlName="courseOfSymptoms" />
                    </div>
                    <div class="assessment-form-col-2">
                      <label class="form-label" for="inp-mechanism">Mechanism of injury</label>
                      <input type="text" class="form-control" id="inp-mechanism" formControlName="mechanismOfInjury" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-admission">Date of admission (if admitted)</label>
                      <input type="date" class="form-control" id="inp-admission" formControlName="dateOfAdmission" />
                    </div>
                    <div class="assessment-form-col-3">
                      <label class="form-label" for="inp-imaging">Diagnostic imaging / Laboratory Test</label>
                      <textarea class="form-control" id="inp-imaging" rows="2" formControlName="diagnosticImagingAndLab"></textarea>
                    </div>
                    <div class="assessment-form-col-3">
                      <label class="form-label" for="inp-previous-treatment">Previous treatment</label>
                      <textarea class="form-control" id="inp-previous-treatment" rows="2" formControlName="previousTreatment"></textarea>
                    </div>
                    <div class="assessment-form-col-2">
                      <label class="form-label" for="inp-surgery">Date and type of surgery</label>
                      <input type="text" class="form-control" id="inp-surgery" formControlName="dateAndTypeOfSurgery" />
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-precautions">Special precautions</label>
                      <input type="text" class="form-control" id="inp-precautions" formControlName="specialPrecautions" />
                    </div>
                  </div>
                </div>

                <div class="settings-section mb-4">
                  <h6 class="settings-section-title">
                    <i class="bi bi-heart-pulse"></i> التاريخ الطبي والعائلي
                  </h6>
                  <div class="assessment-form-grid">
                    <div class="assessment-form-col-3">
                      <label class="form-label" for="inp-medical-history">التاريخ المرضي السابق</label>
                      <textarea class="form-control" id="inp-medical-history" rows="2" formControlName="medicalHistory"></textarea>
                    </div>
                    <div class="assessment-form-col-3">
                      <label class="form-label" for="inp-family-history">التاريخ المرضي العائلي</label>
                      <textarea class="form-control" id="inp-family-history" rows="2" formControlName="familyHistory"></textarea>
                    </div>
                  </div>
                </div>

                <div class="settings-section mb-2">
                  <h6 class="settings-section-title text-success">
                    <i class="bi bi-capsule"></i> خطة العلاج (TREATMENT PLAN)
                  </h6>
                  <div class="assessment-form-grid">
                    <div class="assessment-form-col-3">
                      <label class="form-label" for="inp-treatment-plan">الخطة العلاجية الشاملة</label>
                      <textarea class="form-control" id="inp-treatment-plan" rows="3" formControlName="treatmentPlan"></textarea>
                    </div>
                    <div class="assessment-form-col-3">
                      <label class="form-label" for="inp-medications">الأدوية والجرعات</label>
                      <textarea class="form-control" id="inp-medications" rows="2" formControlName="medications"></textarea>
                    </div>
                    <div class="assessment-form-col-2">
                      <label class="form-label" for="inp-pt">برنامج العلاج الطبيعي والتأهيل</label>
                      <textarea class="form-control" id="inp-pt" rows="2" formControlName="physicalTherapy"></textarea>
                    </div>
                    <div class="assessment-form-col-1">
                      <label class="form-label" for="inp-plan-duration">مدة العلاج</label>
                      <input type="text" class="form-control" id="inp-plan-duration" formControlName="treatmentDuration" />
                    </div>
                    <div class="assessment-form-col-3">
                      <label class="form-label" for="inp-notes">ملاحظات وتوصيات المتابعة</label>
                      <textarea class="form-control" id="inp-notes" rows="2" formControlName="followUpNotes"></textarea>
                    </div>
                  </div>
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="closeEditModal()">إلغاء</button>
              <button type="button" class="btn btn-primary" [disabled]="saving() || assessmentForm.invalid" (click)="saveAssessment()">
                @if (saving()) {
                  جاري الحفظ...
                } @else {
                  <i class="bi bi-check-circle"></i> حفظ التقييم وخطة العلاج
                }
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show"></div>
    }
  `,
})
export class DoctorPatientHistoryComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);

  readonly patientId = signal('');
  readonly queryName = signal('');
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly history = signal<PatientHistoryDto[]>([]);
  readonly assessment = signal<PatientAssessmentDto>({
    patientId: '',
    assessmentDate: new Date().toISOString().slice(0, 10),
    patientName: '',
  });
  readonly visitsOpen = signal(true);
  readonly editOpen = signal(false);

  readonly displayName = computed(() => this.queryName() || this.assessment().patientName || 'مريض');
  readonly computedBmi = computed(() => {
    const a = this.assessment();
    if (a.bmi != null && Number.isFinite(a.bmi)) return a.bmi;
    if (a.heightCm && a.weightKg && a.heightCm > 0) {
      const hm = a.heightCm / 100;
      return Math.round((a.weightKg / (hm * hm)) * 10) / 10;
    }
    return null;
  });

  readonly assessmentForm = this.fb.group({
    patientName: ['', Validators.required],
    age: [null as number | null],
    assessmentDate: [''],
    gender: [''],
    occupation: [''],
    handedness: [''],
    specialHabits: [''],
    contactNumber: [''],
    address: [''],
    heightCm: [null as number | null],
    weightKg: [null as number | null],
    bmi: [null as number | null],
    diagnosis: [''],
    chiefComplaint: [''],
    onsetOfSymptoms: [''],
    durationOfSymptoms: [''],
    courseOfSymptoms: [''],
    mechanismOfInjury: [''],
    dateOfAdmission: [''],
    diagnosticImagingAndLab: [''],
    previousTreatment: [''],
    dateAndTypeOfSurgery: [''],
    specialPrecautions: [''],
    medicalHistory: [''],
    familyHistory: [''],
    treatmentPlan: [''],
    medications: [''],
    physicalTherapy: [''],
    treatmentDuration: [''],
    followUpNotes: [''],
  });

  readonly statusLabel = appointmentStatusLabel;
  readonly statusClass = appointmentStatusClass;
  readonly typeLabel = appointmentTypeLabel;
  readonly fmtDate = dateOnly;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('patientId') ?? '';
    const qName = this.route.snapshot.queryParamMap.get('name') ?? '';
    this.patientId.set(id);
    this.queryName.set(qName);
    if (!id) {
      this.errorMessage.set('معرّف المريض غير صالح');
      this.loading.set(false);
      return;
    }
    this.loadData(id);
  }

  private loadData(patientId: string): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.http.get<unknown>(ApiRoutes.doctorDashboard.patientHistory(patientId)).subscribe({
      next: (res) => {
        const raw = this.unwrap<PatientHistoryDto[] | { items?: PatientHistoryDto[] }>(res);
        const items = Array.isArray(raw) ? raw : (raw?.items ?? []);
        this.history.set(items);
        const embedded = items.find((i) => i.assessment)?.assessment;
        if (embedded && !this.assessment().id) {
          this.assessment.set(embedded);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل سجل زيارات المريض'));
        this.loading.set(false);
      },
    });

    this.http.get<unknown>(ApiRoutes.doctorDashboard.patientAssessment(patientId)).subscribe({
      next: (res) => {
        const data = this.unwrap<PatientAssessmentDto | null>(res);
        if (data) {
          this.assessment.set({
            ...data,
            patientId: data.patientId || patientId,
            patientName: data.patientName || this.queryName(),
            assessmentDate: data.assessmentDate ? data.assessmentDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
          });
        } else {
          this.assessment.update((a) => ({
            ...a,
            patientId,
            patientName: a.patientName || this.queryName(),
          }));
        }
      },
      error: () => {
        this.assessment.update((a) => ({
          ...a,
          patientId,
          patientName: a.patientName || this.queryName(),
        }));
      },
    });
  }

  fmtVal(val: string | null | undefined): string {
    return val && val.trim() ? val : '—';
  }

  genderText(g: number | null | undefined): string {
    if (g === 1) return 'ذكر (Male)';
    if (g === 2) return 'أنثى (Female)';
    if (g === 3) return 'آخر';
    return '—';
  }

  bmiCategory(bmi: number): string {
    if (bmi < 18.5) return 'نقص وزن';
    if (bmi < 25) return 'طبيعي';
    if (bmi < 30) return 'وزن زائد';
    return 'سمنة';
  }

  statusMarker(s: number): string {
    if (s === 1 || s === 3) return 'timeline-marker--success';
    if (s === 4) return 'timeline-marker--info';
    if (s === 0 || s === 6) return 'timeline-marker--warning';
    return 'timeline-marker--danger';
  }

  timeRange(from: string | null | undefined, to: string | null | undefined): string {
    return `${timeOnly(from)} - ${timeOnly(to)}`;
  }

  printSheet(): void {
    window.print();
  }

  openEditModal(): void {
    const a = this.assessment();
    this.assessmentForm.patchValue({
      patientName: a.patientName || this.queryName(),
      age: a.age ?? null,
      assessmentDate: a.assessmentDate ? a.assessmentDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
      gender: a.gender != null ? String(a.gender) : '',
      occupation: a.occupation ?? '',
      handedness: a.handedness ?? '',
      specialHabits: a.specialHabits ?? '',
      contactNumber: a.contactNumber ?? '',
      address: a.address ?? '',
      heightCm: a.heightCm ?? null,
      weightKg: a.weightKg ?? null,
      bmi: this.computedBmi(),
      diagnosis: a.diagnosis ?? '',
      chiefComplaint: a.chiefComplaint ?? '',
      onsetOfSymptoms: a.onsetOfSymptoms ?? '',
      durationOfSymptoms: a.durationOfSymptoms ?? '',
      courseOfSymptoms: a.courseOfSymptoms ?? '',
      mechanismOfInjury: a.mechanismOfInjury ?? '',
      dateOfAdmission: a.dateOfAdmission ?? '',
      diagnosticImagingAndLab: a.diagnosticImagingAndLab ?? '',
      previousTreatment: a.previousTreatment ?? '',
      dateAndTypeOfSurgery: a.dateAndTypeOfSurgery ?? '',
      specialPrecautions: a.specialPrecautions ?? '',
      medicalHistory: a.medicalHistory ?? '',
      familyHistory: a.familyHistory ?? '',
      treatmentPlan: a.treatmentPlan ?? '',
      medications: a.medications ?? '',
      physicalTherapy: a.physicalTherapy ?? '',
      treatmentDuration: a.treatmentDuration ?? '',
      followUpNotes: a.followUpNotes ?? '',
    });
    this.editOpen.set(true);
  }

  closeEditModal(): void {
    this.editOpen.set(false);
  }

  recalcBmi(): void {
    const h = Number(this.assessmentForm.get('heightCm')?.value);
    const w = Number(this.assessmentForm.get('weightKg')?.value);
    if (h > 0 && w > 0) {
      const hm = h / 100;
      const bmi = Math.round((w / (hm * hm)) * 10) / 10;
      this.assessmentForm.patchValue({ bmi }, { emitEvent: false });
    }
  }

  saveAssessment(): void {
    if (this.assessmentForm.invalid) return;
    const f = this.assessmentForm.getRawValue();
    const existing = this.assessment();
    const pid = this.patientId();
    const dto: PatientAssessmentDto = {
      id: existing.id ?? null,
      patientId: pid,
      doctorId: existing.doctorId ?? null,
      clinicId: existing.clinicId ?? null,
      appointmentId: existing.appointmentId ?? null,
      assessmentDate: f.assessmentDate || new Date().toISOString().slice(0, 10),
      patientName: (f.patientName ?? '').trim(),
      age: f.age != null ? Number(f.age) : null,
      gender: f.gender ? Number(f.gender) : null,
      occupation: f.occupation?.trim() || null,
      handedness: f.handedness || null,
      specialHabits: f.specialHabits?.trim() || null,
      contactNumber: f.contactNumber?.trim() || null,
      address: f.address?.trim() || null,
      heightCm: f.heightCm != null ? Number(f.heightCm) : null,
      weightKg: f.weightKg != null ? Number(f.weightKg) : null,
      bmi: f.bmi != null ? Number(f.bmi) : null,
      diagnosis: f.diagnosis?.trim() || null,
      chiefComplaint: f.chiefComplaint?.trim() || null,
      onsetOfSymptoms: f.onsetOfSymptoms?.trim() || null,
      durationOfSymptoms: f.durationOfSymptoms?.trim() || null,
      courseOfSymptoms: f.courseOfSymptoms?.trim() || null,
      mechanismOfInjury: f.mechanismOfInjury?.trim() || null,
      diagnosticImagingAndLab: f.diagnosticImagingAndLab?.trim() || null,
      previousTreatment: f.previousTreatment?.trim() || null,
      dateOfAdmission: f.dateOfAdmission || null,
      dateAndTypeOfSurgery: f.dateAndTypeOfSurgery?.trim() || null,
      specialPrecautions: f.specialPrecautions?.trim() || null,
      medicalHistory: f.medicalHistory?.trim() || null,
      familyHistory: f.familyHistory?.trim() || null,
      treatmentPlan: f.treatmentPlan?.trim() || null,
      medications: f.medications?.trim() || null,
      physicalTherapy: f.physicalTherapy?.trim() || null,
      treatmentDuration: f.treatmentDuration?.trim() || null,
      followUpNotes: f.followUpNotes?.trim() || null,
    };

    this.saving.set(true);
    this.http.post<unknown>(ApiRoutes.doctorDashboard.patientAssessment(pid), dto).subscribe({
      next: (res) => {
        this.saving.set(false);
        const updated = this.unwrap<PatientAssessmentDto | null>(res);
        this.assessment.set(updated && typeof updated === 'object' ? { ...dto, ...updated } : dto);
        this.editOpen.set(false);
        this.toast.success('تم حفظ التقييم وخطة العلاج بنجاح');
      },
      error: (err) => {
        this.saving.set(false);
        this.modal.error(extractApiErrorMessage(err?.error, 'تعذر حفظ التقييم'));
      },
    });
  }

  private unwrap<T>(res: unknown): T {
    if (res && typeof res === 'object') {
      const rec = res as Record<string, unknown>;
      if ('data' in rec && rec['data'] !== undefined) return rec['data'] as T;
      if ('Data' in rec && rec['Data'] !== undefined) return rec['Data'] as T;
    }
    return res as T;
  }
}
