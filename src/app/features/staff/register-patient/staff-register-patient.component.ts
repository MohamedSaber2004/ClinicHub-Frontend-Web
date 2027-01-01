import { Component, OnInit, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { RegisterPatientFromStaffRequest, StaffDoctorDto } from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { ModalService } from '../../../shared/services';

@Component({
  selector: 'app-staff-register-patient',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-person-plus"></i>
          </span>
          تسجيل مريض وافد
        </h2>
      </div>
      <div class="page-header-actions">
        <a class="btn btn-secondary btn-sm" routerLink="/staff/queue">
          <i class="bi bi-list-ol"></i>
          طابور المرضى
        </a>
      </div>
    </div>

    <div class="table-card ds-panel ds-register-card">
      @if (doctorsError()) {
        <div class="alert alert-danger" role="alert">
          <i class="bi bi-exclamation-triangle-fill"></i>
          {{ doctorsError() }}
          <button type="button" class="btn btn-ghost btn-sm" (click)="loadDoctors()">إعادة المحاولة</button>
        </div>
      }
      <form [formGroup]="registerForm" (ngSubmit)="submit()" class="ds-register-form">
        <div class="ds-field-group">
          <h3 class="ds-field-group-title">
            <i class="bi bi-person-vcard"></i>
            بيانات المريض
          </h3>
          <div class="ds-form-grid ds-form-grid--2">
            <div class="form-group">
              <label for="patientName" class="form-label">اسم المريض</label>
              <input
                type="text"
                id="patientName"
                class="form-input"
                formControlName="fullName"
                placeholder="أدخل اسم المريض"
              />
            </div>
            <div class="form-group">
              <label for="patientPhone" class="form-label">رقم الهاتف</label>
              <input
                type="tel"
                id="patientPhone"
                class="form-input"
                dir="ltr"
                formControlName="phoneNumber"
                placeholder="010 xxxxxxxx"
              />
            </div>
            <div class="form-group ds-form-full">
              <label for="complaint" class="form-label">ملاحظات / الشكوى</label>
              <textarea
                id="complaint"
                class="form-textarea"
                rows="3"
                formControlName="complaint"
                placeholder="الشكوى أو ملاحظات إضافية"
              ></textarea>
            </div>
          </div>
        </div>

        <div class="ds-field-group">
          <h3 class="ds-field-group-title">
            <i class="bi bi-calendar2-check"></i>
            الحجز
          </h3>
          <div class="ds-form-grid">
            <div class="form-group">
              <label for="doctorSelect" class="form-label">اختيار الطبيب</label>
              <select id="doctorSelect" class="form-select" formControlName="doctorId">
                @if (loadingDoctors()) {
                  <option value="">-- جاري تحميل الأطباء --</option>
                } @else {
                  <option value="">-- اختر الطبيب --</option>
                  @for (doc of doctors(); track doc.id) {
                    <option [value]="doc.id">
                      {{ doc.fullName }}{{ doc.specializationNameAr ? ' - ' + doc.specializationNameAr : '' }}
                    </option>
                  }
                }
              </select>
            </div>
          </div>
        </div>

        <div class="ds-form-actions">
          <a routerLink="/staff/appointments" class="btn btn-ghost btn-sm">إلغاء</a>
          <button type="submit" class="btn btn-primary" [disabled]="submitting()">
            @if (submitting()) {
              جاري التسجيل...
            } @else {
              <i class="bi bi-save"></i> تسجيل المريض
            }
          </button>
        </div>
      </form>
    </div>
  `,
})
export class StaffRegisterPatientComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly modal = inject(ModalService);

  readonly loadingDoctors = signal(true);
  readonly doctorsError = signal('');
  readonly submitting = signal(false);
  readonly doctors = signal<StaffDoctorDto[]>([]);

  readonly registerForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    doctorId: ['', Validators.required],
    complaint: [''],
  });

  ngOnInit(): void {
    this.loadDoctors();
  }

  loadDoctors(): void {
    this.loadingDoctors.set(true);
    this.doctorsError.set('');
    this.http.get<unknown>(ApiRoutes.staffDashboard.doctors).subscribe({
      next: (res) => {
        const raw = this.unwrap<StaffDoctorDto[] | { items?: StaffDoctorDto[] }>(res);
        this.doctors.set(Array.isArray(raw) ? raw : (raw?.items ?? []));
        this.loadingDoctors.set(false);
      },
      error: (err) => {
        this.loadingDoctors.set(false);
        this.doctorsError.set(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء تحميل قائمة الأطباء'));
      },
    });
  }

  submit(): void {
    const f = this.registerForm.getRawValue();
    if (!f.fullName.trim() || !f.phoneNumber.trim() || !f.doctorId) {
      this.modal.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    const clinicId = this.auth.clinicId();
    if (!clinicId) {
      this.modal.error('تعذر تحديد العيادة الحالية، يرجى إعادة تسجيل الدخول');
      return;
    }

    const now = new Date();
    const end = new Date(now.getTime() + 30 * 60 * 1000);
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const localDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const isSameDay =
      end.getFullYear() === now.getFullYear() &&
      end.getMonth() === now.getMonth() &&
      end.getDate() === now.getDate();

    const payload: RegisterPatientFromStaffRequest = {
      fullName: f.fullName.trim(),
      phoneNumber: f.phoneNumber.trim(),
      doctorId: f.doctorId,
      complaint: f.complaint.trim() || null,
      appointmentDate: `${localDate}T00:00:00`,
      startTime: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
      endTime: isSameDay ? `${pad(end.getHours())}:${pad(end.getMinutes())}` : '23:59',
      appointmentType: 0,
      clinicId,
    };

    this.submitting.set(true);
    this.http.post<unknown>(ApiRoutes.staffDashboard.registerPatient, payload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.modal.success('تم تسجيل المريض بنجاح');
        this.registerForm.reset({ fullName: '', phoneNumber: '', doctorId: '', complaint: '' });
      },
      error: (err) => {
        this.submitting.set(false);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء تسجيل المريض'));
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
