import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import type { DoctorDto, DoctorPatientDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ModalService } from '../../../shared/services/modal.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-medical-records',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PaginationComponent, SkeletonComponent],
  template: `
    <div class="co-page">
      <div class="page-header co-page-head">
        <div>
          <h2 class="page-title">
            <span class="page-title-icon">
              <i class="bi bi-file-earmark-medical"></i>
            </span>
            السجل الطبي الإلكتروني (EMR)
          </h2>
          <p class="page-header-subtitle">ملفات المرضى والزيارات السابقة لكل مريض داخل العيادة — يظهر المريض هنا بعد إكمال زيارته</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="openRegisterModal()">
            <i class="bi bi-person-plus"></i> تسجيل مريض
          </button>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">{{ errorMessage() }}</div>
      }

      <div class="table-card co-roster">
        <div class="table-card-header co-roster-head">
          <h3 class="table-card-title mb-0">سجلات المرضى النشطة</h3>
          @if (totalCount() > 0) {
            <span class="co-count"><i class="bi bi-people"></i> إجمالي: {{ totalCount() }} سجل</span>
          }
        </div>

        <form [formGroup]="filterForm" (ngSubmit)="applySearch()" class="filter-bar table-filter-bar co-searchbar">
          <input
            type="text"
            formControlName="searchTerm"
            aria-label="بحث في السجلات الطبية"
            class="form-input"
            placeholder="بحث بالاسم أو الهاتف..."
          />
          <button type="submit" class="btn btn-primary btn-sm"><i class="bi bi-search"></i> بحث</button>
          <button type="button" class="btn btn-sm btn-ghost" (click)="clearSearch()">
            <i class="bi bi-x-lg"></i> مسح
          </button>
        </form>

        @if (loading()) {
          <div class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="5" ariaLabel="جاري تحميل سجلات المرضى..." /></div>
        } @else if (patients().length === 0) {
          <div class="empty-state">
            <div class="icon-wrapper icon-wrapper--primary">
              <i class="bi bi-file-earmark-medical"></i>
            </div>
            <p class="empty-desc">لا توجد سجلات مرضى مطابقة للبحث</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>المريض</th>
                  <th>العمر / الجنس</th>
                  <th>عدد الزيارات</th>
                  <th>آخر زيارة</th>
                  <th>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                @for (p of patients(); track patientKey(p)) {
                  <tr>
                    <td>
                      <div class="co-user">
                        <span class="avatar avatar--sm avatar--circle co-avatar">{{ initial(p.fullName) }}</span>
                        <span class="co-user-body">
                          <span class="co-user-name">{{ p.fullName }}</span>
                          @if (p.phoneNumber) {
                            <span class="co-muted tabular">{{ p.phoneNumber }}</span>
                          }
                        </span>
                      </div>
                    </td>
                    <td class="co-muted">{{ ageLabel(p.age) }} / {{ genderLabel(p.gender) }}</td>
                    <td><span class="badge badge-info">{{ p.totalVisits ?? 0 }}</span></td>
                    <td class="co-data tabular">{{ lastVisitLabel(p.lastVisitDate) }}</td>
                    <td>
                      <div class="table-actions">
                        <a
                          class="btn btn-sm btn-outline"
                          [routerLink]="['/clinic/doctor-patient-history', patientKey(p)]"
                          [queryParams]="{ name: p.fullName }"
                        >
                          <i class="bi bi-clock-history"></i> عرض التاريخ الطبي
                        </a>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <app-pagination
          [totalCount]="totalCount()"
          [pageNumber]="pageNumber()"
          [pageSize]="pageSize()"
          [totalPages]="totalPages()"
          (pageChange)="onPageChange($event)"
        />
      </div>
    </div>

    @if (showRegisterModal()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">تسجيل مريض جديد</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeRegisterModal()"></button>
            </div>
            <form [formGroup]="registerForm" (ngSubmit)="submitRegister()">
              <div class="modal-body-custom">
                <div class="row g-3">
                  <div class="col-md-6">
                    <label class="form-label" for="mrFullName">الاسم الكامل</label>
                    <input id="mrFullName" type="text" class="form-control" formControlName="fullName" maxlength="200" />
                  </div>
                  <div class="col-md-6">
                    <label class="form-label" for="mrPhone">رقم الهاتف</label>
                    <input id="mrPhone" type="tel" class="form-control" formControlName="phoneNumber" />
                  </div>
                  <div class="col-md-6">
                    <label class="form-label" for="mrEmail">البريد الإلكتروني (اختياري)</label>
                    <input id="mrEmail" type="email" class="form-control" formControlName="email" />
                  </div>
                  <div class="col-md-3">
                    <label class="form-label" for="mrAge">السن</label>
                    <input id="mrAge" type="number" class="form-control" formControlName="age" min="0" max="120" />
                  </div>
                  <div class="col-md-3">
                    <label class="form-label" for="mrGender">النوع</label>
                    <select id="mrGender" class="form-select" formControlName="gender">
                      <option [ngValue]="1">ذكر</option>
                      <option [ngValue]="2">أنثى</option>
                    </select>
                  </div>
                  <div class="col-md-6">
                    <label class="form-label" for="mrDoctor">الطبيب</label>
                    <select id="mrDoctor" class="form-select" formControlName="doctorId">
                      @if (doctors().length === 0) {
                        <option value="">لا يوجد أطباء في العيادة</option>
                      } @else {
                        @for (doc of doctors(); track doc.id) {
                          <option [value]="doc.id">{{ doc.fullName }}</option>
                        }
                      }
                    </select>
                  </div>
                  <div class="col-md-3">
                    <label class="form-label" for="mrType">نوع الزيارة</label>
                    <select id="mrType" class="form-select" formControlName="appointmentType">
                      <option [ngValue]="0">كشف</option>
                      <option [ngValue]="1">إعادة</option>
                    </select>
                  </div>
                  <div class="col-md-3">
                    <label class="form-label" for="mrDate">التاريخ</label>
                    <input id="mrDate" type="date" class="form-control" formControlName="appointmentDate" />
                  </div>
                  <div class="col-md-3">
                    <label class="form-label" for="mrStart">من الساعة</label>
                    <input id="mrStart" type="time" class="form-control" formControlName="startTime" />
                  </div>
                  <div class="col-md-3">
                    <label class="form-label" for="mrEnd">إلى الساعة</label>
                    <input id="mrEnd" type="time" class="form-control" formControlName="endTime" />
                  </div>
                  <div class="col-12">
                    <label class="form-label" for="mrComplaint">الشكوى</label>
                    <textarea id="mrComplaint" rows="2" class="form-control" formControlName="complaint" maxlength="1000"></textarea>
                  </div>
                  <div class="col-12">
                    <label class="form-label" for="mrChronic">الأمراض المزمنة (اختياري)</label>
                    <textarea id="mrChronic" rows="2" class="form-control" formControlName="chronicDiseases"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-ghost" (click)="closeRegisterModal()">إلغاء</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'جاري التسجيل...' : 'تسجيل المريض' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="closeRegisterModal()"></div>
    }
  `,
})
export class ClinicMedicalRecordsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clinicApi = inject(ClinicApiService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly toastService = inject(ToastService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly patients = signal<DoctorPatientDto[]>([]);
  readonly doctors = signal<DoctorDto[]>([]);

  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly showRegisterModal = signal(false);

  readonly filterForm = this.fb.nonNullable.group({ searchTerm: [''] });

  readonly registerForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    email: [''],
    age: [null as number | null],
    gender: [1],
    doctorId: ['', Validators.required],
    appointmentType: [0],
    appointmentDate: [new Date().toISOString().slice(0, 10), Validators.required],
    startTime: ['10:00', Validators.required],
    endTime: ['10:30', Validators.required],
    complaint: ['', Validators.required],
    chronicDiseases: [''],
  });

  ngOnInit(): void {
    this.loadPatients();
    const clinicId = this.authService.clinicId();
    if (clinicId) {
      this.clinicApi.getDoctors(clinicId, 1, 100).subscribe({
        next: (res) => {
          this.doctors.set(res.items);
          if (res.items.length > 0 && !this.registerForm.controls.doctorId.value) {
            this.registerForm.patchValue({ doctorId: res.items[0].id });
          }
        },
        error: () => this.doctors.set([]),
      });
    }
  }

  loadPatients(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const searchTerm = this.filterForm.getRawValue().searchTerm.trim();

    this.clinicApi.getDoctorPatients(this.pageNumber(), this.pageSize(), searchTerm).subscribe({
      next: (res) => {
        this.patients.set(res.items);
        this.totalCount.set(res.totalCount);
        this.totalPages.set(res.totalPages);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message || 'تعذر تحميل سجلات المرضى');
        this.loading.set(false);
      },
    });
  }

  applySearch(): void {
    this.pageNumber.set(1);
    this.loadPatients();
  }

  clearSearch(): void {
    this.filterForm.reset({ searchTerm: '' });
    this.pageNumber.set(1);
    this.loadPatients();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadPatients();
  }

  openRegisterModal(): void {
    this.showRegisterModal.set(true);
  }

  closeRegisterModal(): void {
    this.showRegisterModal.set(false);
  }

  submitRegister(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.modalService.error('يرجى استكمال جميع الحقول المطلوبة لتسجيل المريض.');
      return;
    }

    const raw = this.registerForm.getRawValue();
    this.saving.set(true);
    this.clinicApi
      .registerPatient({
        doctorId: raw.doctorId,
        fullName: raw.fullName,
        phoneNumber: raw.phoneNumber,
        email: raw.email || null,
        age: raw.age,
        gender: Number(raw.gender),
        appointmentType: Number(raw.appointmentType),
        appointmentDate: raw.appointmentDate,
        startTime: raw.startTime,
        endTime: raw.endTime,
        complaint: raw.complaint,
        chronicDiseases: raw.chronicDiseases || null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.closeRegisterModal();
          this.toastService.success('تم تسجيل المريض بنجاح');
          this.loadPatients();
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.modalService.error(err.message || 'تعذر تسجيل المريض');
        },
      });
  }

  patientKey(p: DoctorPatientDto): string {
    const rec = p as Record<string, unknown>;
    return String(p.patientId || rec['userId'] || p.id || '');
  }

  genderLabel(g: number | null | undefined): string {
    return g === 1 ? 'ذكر' : g === 2 ? 'أنثى' : g === 3 ? 'آخر' : 'غير محدد';
  }

  ageLabel(age: number | null | undefined): string {
    return age !== null && age !== undefined ? `${age} سنة` : 'غير محدد';
  }

  lastVisitLabel(date: string | null | undefined): string {
    if (!date) return '—';
    const year = Number(date.slice(0, 4));
    return year > 2000 ? date.slice(0, 10) : '—';
  }

  initial(name: string | null | undefined): string {
    const t = (name ?? '').trim();
    return t ? t.charAt(0) : 'م';
  }
}
