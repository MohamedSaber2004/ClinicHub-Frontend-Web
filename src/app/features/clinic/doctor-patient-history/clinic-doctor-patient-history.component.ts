import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import type { PatientAssessmentDto, PatientHistoryDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services/modal.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-doctor-patient-history',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, SkeletonComponent],
  template: `
    <div class="assessment-wrapper">
      <div class="assessment-toolbar page-header cm-page-head">
        <div>
          <h2 class="page-title mb-0">
            <span class="page-title-icon">
              <i class="bi bi-file-earmark-medical"></i>
            </span>
            تقييم وفحص المريض: {{ patientName() }}
          </h2>
        </div>
        <div class="assessment-toolbar-actions page-header-actions">
          <button type="button" class="btn btn-outline-secondary" (click)="printPage()">
            <i class="bi bi-printer"></i> طباعة النموذج
          </button>
          <button type="button" class="btn btn-primary" (click)="openEditModal()">
            <i class="bi bi-pencil-square"></i> تعديل التقييم وخطة العلاج
          </button>
          <a class="btn btn-outline-secondary" routerLink="/clinic/doctor-patients">
            <i class="bi bi-arrow-right"></i> قائمة المرضى
          </a>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      }

      @if (loading()) {
        <div class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="4" ariaLabel="جاري تحميل بيانات المريض والتاريخ الطبي..." /></div>
      } @else {
        <!-- Assessment Summary -->
        <div class="assessment-sheet">
          <div class="assessment-content-layer">
            <div class="assessment-header">
              <h1 class="assessment-main-title">التقييم السريري والتاريخ الطبي</h1>
              <p class="assessment-sub-title">ملف المريض — معرّف: {{ patientId() }}</p>
            </div>

            <div class="assessment-section cm-sheet-section">
              <div class="assessment-section-title">
                <i class="bi bi-person-vcard"></i>
                <span>البيانات الشخصية</span>
              </div>
              <div class="assessment-grid-3">
                <div class="assessment-field-row">
                  <span class="assessment-field-label">الاسم:</span>
                  <span class="assessment-field-value">{{ assessment()?.patientName || patientName() }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">العمر:</span>
                  <span class="assessment-field-value">{{ assessment()?.age ?? '—' }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">الجنس:</span>
                  <span class="assessment-field-value">{{ genderLabel(assessment()?.gender) }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">الهاتف:</span>
                  <span class="assessment-field-value">{{ assessment()?.contactNumber || '—' }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">الطول / الوزن:</span>
                  <span class="assessment-field-value">
                    {{ assessment()?.heightCm ?? '—' }} سم / {{ assessment()?.weightKg ?? '—' }} كجم
                  </span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">BMI:</span>
                  <span class="assessment-field-value">{{ bmiValue() ?? '—' }}</span>
                </div>
              </div>
            </div>

            <div class="assessment-section cm-sheet-section">
              <div class="assessment-section-title">
                <i class="bi bi-clipboard2-pulse"></i>
                <span>التشخيص وخطة العلاج</span>
              </div>
              <div class="assessment-grid-3">
                <div class="assessment-field-row">
                  <span class="assessment-field-label">الشكوى الرئيسية:</span>
                  <span class="assessment-field-value">{{ assessment()?.chiefComplaint || '—' }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">التشخيص:</span>
                  <span class="assessment-field-value">{{ assessment()?.diagnosis || '—' }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">الأدوية:</span>
                  <span class="assessment-field-value">{{ assessment()?.medications || '—' }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">خطة العلاج:</span>
                  <span class="assessment-field-value">{{ assessment()?.treatmentPlan || '—' }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">التاريخ الطبي:</span>
                  <span class="assessment-field-value">{{ assessment()?.medicalHistory || '—' }}</span>
                </div>
                <div class="assessment-field-row">
                  <span class="assessment-field-label">ملاحظات المتابعة:</span>
                  <span class="assessment-field-value">{{ assessment()?.followUpNotes || '—' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Visits History -->
        <div class="table-card cm-list-card mt-4">
          <div class="table-card-header cm-ledger-head">
            <h3 class="table-card-title">سجل الزيارات السابقة</h3>
            <span class="badge badge-info">{{ history().length }} زيارة</span>
          </div>
          @if (history().length === 0) {
            <div class="empty-state">
              <p class="empty-desc">لا توجد زيارات سابقة مسجلة لهذا المريض.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="custom-table cm-ledger">
                <thead>
                  <tr>
                    <th>التاريخ</th>
                    <th>الوقت</th>
                    <th>النوع</th>
                    <th>الشكوى</th>
                    <th>الأمراض المزمنة</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  @for (h of history(); track h.appointmentId) {
                    <tr>
                      <td class="cm-money">{{ h.appointmentDate.slice(0, 10) || '—' }}</td>
                      <td class="cm-money">{{ timeRange(h.startTime, h.endTime) }}</td>
                      <td>{{ h.appointmentType === 1 ? 'منزلي' : 'في العيادة' }}</td>
                      <td>{{ h.complaint || '—' }}</td>
                      <td>{{ h.chronicDiseases || '—' }}</td>
                      <td>
                        <span class="badge badge--dot" [class]="statusClass(h.status)">
                          {{ statusLabel(h.status) }}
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
    </div>

    <!-- Edit Assessment Modal -->
    @if (showEditModal()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">تعديل التقييم وخطة العلاج</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="showEditModal.set(false)"></button>
            </div>
            <form [formGroup]="assessmentForm" (ngSubmit)="saveAssessment()">
              <div class="modal-body-custom">
                <div class="co-fields">
                  <div class="form-group co-field--4">
                    <label class="form-label" for="paName">اسم المريض</label>
                    <input id="paName" type="text" class="form-input" formControlName="patientName" />
                  </div>
                  <div class="form-group co-field--4">
                    <label class="form-label" for="paHeight">الطول (سم)</label>
                    <input id="paHeight" type="number" class="form-input" formControlName="heightCm" />
                  </div>
                  <div class="form-group co-field--4">
                    <label class="form-label" for="paWeight">الوزن (كجم)</label>
                    <input id="paWeight" type="number" class="form-input" formControlName="weightKg" />
                  </div>
                  <div class="form-group co-field--12">
                    <label class="form-label" for="paComplaint">الشكوى الرئيسية</label>
                    <textarea id="paComplaint" rows="2" class="form-input form-textarea" formControlName="chiefComplaint"></textarea>
                  </div>
                  <div class="form-group co-field--12">
                    <label class="form-label" for="paDiagnosis">التشخيص</label>
                    <textarea id="paDiagnosis" rows="2" class="form-input form-textarea" formControlName="diagnosis"></textarea>
                  </div>
                  <div class="form-group co-field--6">
                    <label class="form-label" for="paMedications">الأدوية</label>
                    <textarea id="paMedications" rows="2" class="form-input form-textarea" formControlName="medications"></textarea>
                  </div>
                  <div class="form-group co-field--6">
                    <label class="form-label" for="paPlan">خطة العلاج</label>
                    <textarea id="paPlan" rows="2" class="form-input form-textarea" formControlName="treatmentPlan"></textarea>
                  </div>
                  <div class="form-group co-field--12">
                    <label class="form-label" for="paHistory">التاريخ الطبي</label>
                    <textarea id="paHistory" rows="2" class="form-input form-textarea" formControlName="medicalHistory"></textarea>
                  </div>
                  <div class="form-group co-field--12">
                    <label class="form-label" for="paFollowUp">ملاحظات المتابعة</label>
                    <textarea id="paFollowUp" rows="2" class="form-input form-textarea" formControlName="followUpNotes"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="showEditModal.set(false)">إلغاء</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'جاري الحفظ...' : 'حفظ التقييم' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="showEditModal.set(false)"></div>
    }
  `,
})
export class ClinicDoctorPatientHistoryComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly clinicApi = inject(ClinicApiService);
  private readonly modalService = inject(ModalService);
  private readonly toastService = inject(ToastService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly patientId = signal('');
  readonly queryName = signal('');
  readonly assessment = signal<PatientAssessmentDto | null>(null);
  readonly history = signal<PatientHistoryDto[]>([]);
  readonly showEditModal = signal(false);

  readonly patientName = computed(
    () => this.queryName() || this.assessment()?.patientName || 'مريض',
  );

  readonly bmiValue = computed(() => {
    const a = this.assessment();
    if (!a) return null;
    if (a.bmi) return a.bmi.toFixed(1);
    if (a.heightCm && a.weightKg && a.heightCm > 0) {
      const hm = a.heightCm / 100;
      return (a.weightKg / (hm * hm)).toFixed(1);
    }
    return null;
  });

  readonly assessmentForm = this.fb.nonNullable.group({
    patientName: [''],
    heightCm: [null as number | null],
    weightKg: [null as number | null],
    chiefComplaint: [''],
    diagnosis: [''],
    medications: [''],
    treatmentPlan: [''],
    medicalHistory: [''],
    followUpNotes: [''],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('patientId') ?? '';
    const name = this.route.snapshot.queryParamMap.get('name') ?? '';
    this.patientId.set(id);
    this.queryName.set(name);

    if (!id) {
      this.errorMessage.set('معرف المريض غير متوفر.');
      this.loading.set(false);
      return;
    }

    forkJoin({
      assessment: this.clinicApi.getPatientAssessment(id),
      history: this.clinicApi.getPatientHistory(id).pipe(
        catchError((err: Error) => {
          this.errorMessage.set(err.message || 'تعذر تحميل التاريخ الطبي للمريض');
          return of([]);
        }),
      ),
    }).subscribe(({ assessment, history }) => {
      this.assessment.set(assessment);
      this.history.set(history);
      this.loading.set(false);
    });
  }

  openEditModal(): void {
    const a = this.assessment();
    this.assessmentForm.reset({
      patientName: a?.patientName || this.patientName(),
      heightCm: a?.heightCm ?? null,
      weightKg: a?.weightKg ?? null,
      chiefComplaint: a?.chiefComplaint || '',
      diagnosis: a?.diagnosis || '',
      medications: a?.medications || '',
      treatmentPlan: a?.treatmentPlan || '',
      medicalHistory: a?.medicalHistory || '',
      followUpNotes: a?.followUpNotes || '',
    });
    this.showEditModal.set(true);
  }

  saveAssessment(): void {
    const id = this.patientId();
    if (!id) return;
    const raw = this.assessmentForm.getRawValue();
    this.saving.set(true);
    this.clinicApi
      .savePatientAssessment(id, {
        ...this.assessment(),
        patientId: id,
        assessmentDate: new Date().toISOString().slice(0, 10),
        patientName: raw.patientName || this.patientName(),
        heightCm: raw.heightCm,
        weightKg: raw.weightKg,
        chiefComplaint: raw.chiefComplaint || null,
        diagnosis: raw.diagnosis || null,
        medications: raw.medications || null,
        treatmentPlan: raw.treatmentPlan || null,
        medicalHistory: raw.medicalHistory || null,
        followUpNotes: raw.followUpNotes || null,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.assessment.set(updated);
          this.showEditModal.set(false);
          this.toastService.success('تم حفظ التقييم الطبي بنجاح');
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.modalService.error(err.message || 'تعذر حفظ التقييم الطبي');
        },
      });
  }

  printPage(): void {
    if (typeof window !== 'undefined') window.print();
  }

  genderLabel(g: number | null | undefined): string {
    return g === 1 ? 'ذكر' : g === 2 ? 'أنثى' : g === 3 ? 'آخر' : '—';
  }

  timeRange(from: string | null | undefined, to: string | null | undefined): string {
    const f = from && from.length >= 5 ? from.slice(0, 5) : '—';
    const t = to && to.length >= 5 ? to.slice(0, 5) : '—';
    return `${f} - ${t}`;
  }

  statusLabel(s: number): string {
    switch (s) {
      case 0: return 'قيد الانتظار';
      case 1: return 'مؤكد';
      case 2: return 'ملغى';
      case 3: return 'مكتمل';
      case 4: return 'محجوز مؤقتاً';
      case 5: return 'لم يحضر';
      case 6: return 'بانتظار الدفع';
      case 7: return 'مرفوض';
      default: return 'غير معروف';
    }
  }

  statusClass(s: number): string {
    if (s === 1 || s === 3) return 'badge-success';
    if (s === 0 || s === 6) return 'badge-warning';
    if (s === 4) return 'badge-primary';
    return 'badge-danger';
  }
}
