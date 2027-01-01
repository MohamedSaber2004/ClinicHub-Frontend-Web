import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import type { DoctorAppointmentDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ModalService } from '../../../shared/services/modal.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-doctor-appointments',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, PaginationComponent, SkeletonComponent],
  template: `
    <div class="page-header cm-page-head">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-calendar3"></i>
          </span>
          مواعيد الأطباء
        </h2>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger">{{ errorMessage() }}</div>
    }

    <div class="table-card cm-list-card">
      <div class="table-card-header cm-ledger-head">
        <h3 class="table-card-title">قائمة المواعيد</h3>
      </div>

      <form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="filter-bar table-filter-bar cm-list-toolbar">
        <select formControlName="status" class="form-select" aria-label="الحالة">
          <option value="">جميع الحالات</option>
          <option value="0">قيد الانتظار</option>
          <option value="6">بانتظار الدفع</option>
          <option value="1">مؤكد</option>
          <option value="3">مكتمل</option>
          <option value="2">ملغى</option>
          <option value="7">مرفوض</option>
        </select>
        <input type="date" formControlName="startDate" aria-label="من تاريخ" class="form-input" />
        <input type="date" formControlName="endDate" aria-label="إلى تاريخ" class="form-input" />
        <input type="text" formControlName="searchTerm" aria-label="بحث في المواعيد" class="form-input" placeholder="اسم المريض أو الهاتف..." />
        <button type="submit" class="btn btn-primary btn-sm">بحث</button>
        <button type="button" class="btn btn-outline-secondary btn-sm" (click)="clearFilters()">مسح</button>
      </form>

      <div class="table-responsive">
        <table class="custom-table cm-ledger">
          <thead>
            <tr>
              <th>المريض</th>
              @if (hasDoctorInfo()) {
                <th>الطبيب</th>
              }
              <th>التاريخ</th>
              <th>الوقت</th>
              <th>النوع</th>
              <th>الحالة</th>
              <th>الإجراء</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td [attr.colspan]="hasDoctorInfo() ? 7 : 6" class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="hasDoctorInfo() ? 7 : 6" ariaLabel="جاري تحميل المواعيد..." /></td>
              </tr>
            } @else if (appointments().length === 0) {
              <tr>
                <td [attr.colspan]="hasDoctorInfo() ? 7 : 6" class="table-empty cm-empty-row">لا توجد مواعيد مطابقة للبحث</td>
              </tr>
            } @else {
              @for (app of appointments(); track app.id) {
                <tr>
                  <td>
                    <div class="table-user cm-user-cell">
                      <span class="table-avatar">{{ initial(patientName(app)) }}</span>
                      <span class="table-user-name">{{ patientName(app) }}</span>
                    </div>
                  </td>
                  @if (hasDoctorInfo()) {
                    <td>{{ app.doctorName || '—' }}</td>
                  }
                  <td class="cm-money">{{ app.appointmentDate.slice(0, 10) || '—' }}</td>
                  <td class="cm-money">{{ timeOnly(app.startTime) }}</td>
                  <td>{{ app.appointmentType === 1 ? 'منزلي' : 'في العيادة' }}</td>
                  <td>
                    <span class="badge badge--dot" [class]="statusClass(app.status)">
                      {{ statusLabel(app.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="table-actions">
                      @if (app.status === 0) {
                        <button type="button" class="btn btn-sm btn-primary" (click)="accept(app)">قبول</button>
                        <button type="button" class="btn btn-sm btn-outline-danger" (click)="reject(app)">رفض</button>
                      }
                      @if (app.status === 1) {
                        <button type="button" class="btn btn-sm btn-outline-danger" (click)="cancelWithRefund(app)">
                          <i class="bi bi-x-circle"></i> إلغاء وإرجاع الفلوس
                        </button>
                      }
                      <button type="button" class="btn btn-sm btn-outline" (click)="openStatusModal(app)">
                        تحديث الحالة
                      </button>
                    </div>
                  </td>
                </tr>
              }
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
    </div>

    @if (selectedAppointment(); as app) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">تحديث حالة الموعد: {{ patientName(app) }}</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="selectedAppointment.set(null)"></button>
            </div>
            <form [formGroup]="statusForm" (ngSubmit)="submitStatusUpdate()">
              <div class="modal-body-custom">
                <div class="form-group">
                  <label class="form-label" for="apptNewStatus">الحالة الجديدة</label>
                  <select id="apptNewStatus" class="form-select" formControlName="status">
                    <option [ngValue]="1">مؤكد</option>
                    <option [ngValue]="3">مكتمل</option>
                    <option [ngValue]="5">لم يحضر</option>
                    <option [ngValue]="2">ملغى</option>
                    <option [ngValue]="7">مرفوض</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="apptNotes">ملاحظات (اختياري)</label>
                  <textarea id="apptNotes" rows="3" class="form-input form-textarea" formControlName="notes" placeholder="أضف ملاحظات الطبيب أو سبب التغيير..."></textarea>
                </div>
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="selectedAppointment.set(null)">إلغاء</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'جاري التحديث...' : 'حفظ الحالة' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="selectedAppointment.set(null)"></div>
    }
  `,
})
export class ClinicDoctorAppointmentsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clinicApi = inject(ClinicApiService);
  private readonly modalService = inject(ModalService);
  private readonly toastService = inject(ToastService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly appointments = signal<DoctorAppointmentDto[]>([]);
  readonly selectedAppointment = signal<DoctorAppointmentDto | null>(null);

  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);

  readonly hasDoctorInfo = computed(() =>
    this.appointments().some((a) => Boolean(a.doctorName && a.doctorName.trim())),
  );

  readonly filterForm = this.fb.nonNullable.group({
    status: [''],
    startDate: [''],
    endDate: [''],
    searchTerm: [''],
  });

  readonly statusForm = this.fb.nonNullable.group({
    status: [3],
    notes: [''],
  });

  ngOnInit(): void {
    this.loadAppointments();
  }

  loadAppointments(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const raw = this.filterForm.getRawValue();
    this.clinicApi
      .getDoctorAppointments({
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
        status: raw.status || null,
        startDate: raw.startDate || null,
        endDate: raw.endDate || null,
        searchTerm: raw.searchTerm || null,
      })
      .subscribe({
        next: (res) => {
          this.appointments.set(res.items);
          this.totalCount.set(res.totalCount);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message || 'تعذر تحميل المواعيد');
          this.loading.set(false);
        },
      });
  }

  applyFilters(): void {
    this.pageNumber.set(1);
    this.loadAppointments();
  }

  clearFilters(): void {
    this.filterForm.reset({ status: '', startDate: '', endDate: '', searchTerm: '' });
    this.pageNumber.set(1);
    this.loadAppointments();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadAppointments();
  }

  async accept(app: DoctorAppointmentDto): Promise<void> {
    const ok = await this.modalService.confirm(`هل تريد قبول موعد "${this.patientName(app)}"؟`, {
      title: 'قبول الموعد',
      confirmLabel: 'قبول',
    });
    if (!ok) return;

    this.clinicApi.acceptAppointment(app.id).subscribe({
      next: () => {
        this.toastService.success('تم قبول الموعد بنجاح');
        this.loadAppointments();
      },
      error: (err: Error) => this.modalService.error(err.message || 'تعذر قبول الموعد'),
    });
  }

  async reject(app: DoctorAppointmentDto): Promise<void> {
    const ok = await this.modalService.confirm(`هل تريد رفض موعد "${this.patientName(app)}"؟`, {
      title: 'رفض الموعد',
      confirmLabel: 'رفض',
    });
    if (!ok) return;

    this.clinicApi.rejectAppointment(app.id).subscribe({
      next: () => {
        this.toastService.success('تم رفض الموعد');
        this.loadAppointments();
      },
      error: (err: Error) => this.modalService.error(err.message || 'تعذر رفض الموعد'),
    });
  }

  async cancelWithRefund(app: DoctorAppointmentDto): Promise<void> {
    const ok = await this.modalService.confirm(
      'المريض دفع مبلغ الحجز بالفعل. إلغاء الموعد يرد له المبلغ كاملًا ويخرج من قائمة مواعيده. هل تريد المتابعة؟',
      {
        title: 'إلغاء الموعد وإرجاع المبلغ',
        confirmLabel: 'تأكيد الإلغاء',
      }
    );
    if (!ok) return;

    this.clinicApi.updateAppointmentStatus(app.id, 2, null).subscribe({
      next: () => {
        this.toastService.success('تم إلغاء الموعد وسيتم رد مبلغ الحجز للمريض');
        this.loadAppointments();
      },
      error: (err: Error) => this.modalService.error(err.message || 'تعذر إلغاء الموعد'),
    });
  }

  openStatusModal(app: DoctorAppointmentDto): void {
    this.selectedAppointment.set(app);
    this.statusForm.reset({ status: app.status === 1 ? 3 : app.status, notes: '' });
  }

  submitStatusUpdate(): void {
    const app = this.selectedAppointment();
    if (!app) return;

    const { status, notes } = this.statusForm.getRawValue();
    this.saving.set(true);
    this.clinicApi.updateAppointmentStatus(app.id, Number(status), notes.trim() || null).subscribe({
      next: () => {
        this.saving.set(false);
        this.selectedAppointment.set(null);
        this.toastService.success('تم تحديث حالة الموعد بنجاح');
        this.loadAppointments();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.modalService.error(err.message || 'تعذر تحديث حالة الموعد');
      },
    });
  }

  patientName(app: DoctorAppointmentDto): string {
    return app.patientFullName?.trim() || app.bookedByUserName?.trim() || 'مريض';
  }

  timeOnly(t: string | null | undefined): string {
    return t && t.length >= 5 ? t.slice(0, 5) : '—';
  }

  initial(name: string): string {
    return name.trim().charAt(0) || 'م';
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
