import { Component, OnInit, computed, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { DoctorAppointmentDto, PagginatedResult } from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { PaginationComponent, SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services';
import {
  DOCTOR_STATUS_CHIPS,
  appointmentStatusClass,
  appointmentStatusLabel,
  appointmentTypeLabel,
  dateOnly,
  nameInitial,
  slotStarted,
  timeOnly,
} from '../doctor-helpers';

@Component({
  selector: 'app-doctor-appointments',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, PaginationComponent, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-calendar3"></i>
          </span>
          جميع المواعيد
        </h2>
      </div>
      <div class="page-header-actions">
        <a class="btn btn-secondary btn-sm" routerLink="/doctor/availability">
          <i class="bi bi-clock-history"></i>
          أوقات العمل المتاحة
        </a>
      </div>
    </div>

    @if (doctorName()) {
      <div class="ds-scope-note table-hint appointment-scope-hint">
        <i class="bi bi-person-check"></i>
        تُعرض مواعيد حسابك فقط: د. {{ doctorName() }}
      </div>
    }

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">
        <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
      </div>
    }

    <div class="table-card ds-table-card">
      <div class="table-card-header">
        <h3 class="table-card-title">قائمة المواعيد</h3>
      </div>

      <form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="filter-bar table-filter-bar ds-filter">
        <div class="form-field ds-filter-search">
          <span class="form-field-icon">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2" />
              <path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </span>
          <input
            type="text"
            formControlName="searchTerm"
            aria-label="بحث في المواعيد"
            class="form-input"
            placeholder="اسم المريض أو الهاتف..."
          />
        </div>
        <div class="segmented ds-date-scope">
          <input type="date" formControlName="startDate" aria-label="من تاريخ" class="form-input" title="من تاريخ" />
          <span class="ds-date-sep" aria-hidden="true">—</span>
          <input type="date" formControlName="endDate" aria-label="إلى تاريخ" class="form-input" title="إلى تاريخ" />
        </div>
        <button type="submit" class="btn btn-primary btn-sm">بحث</button>
        <button type="button" class="btn btn-ghost btn-sm" (click)="clearFilters()">مسح</button>
      </form>

      <div class="ds-chips">
        <span class="ds-chips-label">الحالة</span>
        @for (chip of statusChips; track chip.value) {
          <button
            type="button"
            class="chip"
            [class.active]="activeStatus() === chip.value"
            (click)="selectStatus(chip.value)"
          >
            {{ chip.label }}
          </button>
        }
      </div>

      <div class="table-responsive">
        <table class="custom-table ds-table">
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
                <td [attr.colspan]="hasDoctorInfo() ? 7 : 6" class="table-empty">لا توجد مواعيد مطابقة للبحث</td>
              </tr>
            } @else {
              @for (app of appointments(); track app.id) {
                <tr>
                  <td>
                    <div class="ds-patient">
                      <span class="avatar">{{ initial(patientName(app)) }}</span>
                      <span class="ds-patient-meta">
                        <span class="ds-patient-name">{{ patientName(app) }}</span>
                        @if (patientPhone(app)) {
                          <span class="ds-patient-phone">{{ patientPhone(app) }}</span>
                        }
                      </span>
                    </div>
                  </td>
                  @if (hasDoctorInfo()) {
                    <td>{{ app.doctorName }}</td>
                  }
                  <td class="tabular">{{ fmtDate(app.appointmentDate) }}</td>
                  <td class="tabular">{{ fmtTime(app.startTime) }}</td>
                  <td>{{ typeLabel(app.appointmentType) }}</td>
                  <td class="ds-status-cell">
                    <span class="badge badge--dot" [class]="statusClass(app.status)">
                      {{ statusLabel(app.status) }}
                    </span>
                  </td>
                  <td>
                    @if (app.status === 0) {
                      <div class="table-actions">
                        <button
                          type="button"
                          class="btn btn-sm ds-action ds-action--success"
                          [disabled]="busyId() === app.id"
                          (click)="acceptAppointment(app.id)"
                        >
                          <i class="bi bi-check-lg"></i> قبول
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm ds-action ds-action--danger"
                          [disabled]="busyId() === app.id"
                          (click)="openNotesModal(app.id, 2, false)"
                        >
                          <i class="bi bi-x-lg"></i> رفض
                        </button>
                      </div>
                    } @else if (app.status === 6) {
                      <span class="table-hint"><i class="bi bi-hourglass-split"></i> بانتظار دفع المريض</span>
                    } @else if (app.status === 1) {
                      <div class="table-actions">
                        @if (hasStarted(app)) {
                          <button
                            type="button"
                            class="btn btn-sm ds-action ds-action--neutral"
                            [disabled]="busyId() === app.id"
                            (click)="completeAppointment(app.id)"
                          >
                            <i class="bi bi-check2-circle"></i> إكمال
                          </button>
                        } @else {
                          <span class="table-hint"><i class="bi bi-calendar-clock"></i> لم يحن موعد الزيارة بعد</span>
                        }
                        <button
                          type="button"
                          class="btn btn-sm ds-action ds-action--danger"
                          [disabled]="busyId() === app.id"
                          (click)="cancelWithRefund(app.id)"
                        >
                          <i class="bi bi-x-circle"></i> إلغاء وإرجاع الفلوس
                        </button>
                      </div>
                    } @else {
                      <span>—</span>
                    }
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

    @if (notesModal(); as m) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" (click)="closeNotesModal()">
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content modal-content-custom">
            <div class="modal-header modal-header-custom">
              <h5 class="modal-title">{{ m.isPaidCancellation ? 'إلغاء الموعد وإرجاع المبلغ' : 'رفض الموعد' }}</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeNotesModal()"></button>
            </div>
            <div class="modal-body modal-body-custom">
              <form [formGroup]="notesForm">
                <div class="form-group">
                  <label for="statusNotes" class="form-label">يرجى إدخال سبب الرفض / الإلغاء (اختياري)</label>
                  <textarea
                    id="statusNotes"
                    class="form-textarea"
                    rows="3"
                    formControlName="notes"
                    placeholder="ملاحظات أو سبب الإلغاء..."
                  ></textarea>
                </div>
              </form>
            </div>
            <div class="modal-footer modal-footer-custom">
              <button type="button" class="btn btn-secondary" (click)="closeNotesModal()">إلغاء</button>
              <button
                type="button"
                class="btn btn-danger"
                [disabled]="busyId() === m.appointmentId"
                (click)="submitNotesModal()"
              >
                {{ m.isPaidCancellation ? 'تأكيد الإلغاء' : 'تأكيد الرفض' }}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show"></div>
    }
  `,
})
export class DoctorAppointmentsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly modal = inject(ModalService);

  readonly statusChips = DOCTOR_STATUS_CHIPS;
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly appointments = signal<DoctorAppointmentDto[]>([]);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly activeStatus = signal('');
  readonly busyId = signal<string | null>(null);
  readonly notesModal = signal<{ appointmentId: string; statusCode: number; isPaidCancellation: boolean } | null>(null);

  readonly doctorName = computed(() => this.auth.currentUser()?.fullName ?? '');
  readonly hasDoctorInfo = computed(() => this.appointments().some((a) => Boolean(a.doctorName?.trim())));

  readonly filterForm = this.fb.nonNullable.group({
    searchTerm: [''],
    startDate: [''],
    endDate: [''],
  });

  readonly notesForm = this.fb.nonNullable.group({
    notes: [''],
  });

  readonly statusLabel = appointmentStatusLabel;
  readonly statusClass = appointmentStatusClass;
  readonly typeLabel = appointmentTypeLabel;
  readonly fmtTime = timeOnly;
  readonly fmtDate = dateOnly;
  readonly initial = nameInitial;
  readonly hasStarted = slotStarted;

  ngOnInit(): void {
    this.loadAppointments();
  }

  patientName(app: DoctorAppointmentDto): string {
    return app.patientFullName?.trim() || app.bookedByUserName?.trim() || 'مريض';
  }

  patientPhone(app: DoctorAppointmentDto): string {
    return app.patientPhoneNumber?.trim() || app.bookedByUserPhone?.trim() || '';
  }

  applyFilters(): void {
    this.pageNumber.set(1);
    this.loadAppointments();
  }

  selectStatus(value: string): void {
    this.activeStatus.set(value);
    this.pageNumber.set(1);
    this.loadAppointments();
  }

  clearFilters(): void {
    this.filterForm.reset({ searchTerm: '', startDate: '', endDate: '' });
    this.activeStatus.set('');
    this.pageNumber.set(1);
    this.loadAppointments();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadAppointments();
  }

  loadAppointments(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    const { searchTerm, startDate, endDate } = this.filterForm.getRawValue();
    let params = new HttpParams()
      .set('pageNumber', String(this.pageNumber()))
      .set('pageSize', String(this.pageSize()));
    if (this.activeStatus() !== '') params = params.set('status', this.activeStatus());
    if (searchTerm.trim()) params = params.set('searchTerm', searchTerm.trim());
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);

    this.http.get<unknown>(ApiRoutes.doctorDashboard.appointments, { params }).subscribe({
      next: (res) => {
        const raw = this.unwrap<PagginatedResult<DoctorAppointmentDto> | DoctorAppointmentDto[]>(res);
        if (Array.isArray(raw)) {
          this.appointments.set(raw);
          this.totalCount.set(raw.length);
          this.totalPages.set(1);
        } else {
          const items = raw?.items ?? [];
          this.appointments.set(items);
          this.totalCount.set(raw?.totalCount ?? items.length);
          this.totalPages.set(raw?.totalPages ?? Math.ceil((raw?.totalCount ?? items.length) / this.pageSize()));
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل المواعيد'));
        this.loading.set(false);
      },
    });
  }

  async acceptAppointment(appointmentId: string): Promise<void> {
    const ok = await this.modal.confirm(
      'بعد القبول سيتم إرسال رابط الدفع للمريض لإتمام الدفع. هل تريد المتابعة؟'
    );
    if (!ok) return;
    this.executeStatusUpdate(appointmentId, 6, null, false);
  }

  async completeAppointment(appointmentId: string): Promise<void> {
    const ok = await this.modal.confirm('هل تريد تأكيد إكمال هذا الموعد؟');
    if (!ok) return;
    this.executeStatusUpdate(appointmentId, 3, null, false);
  }

  async cancelWithRefund(appointmentId: string): Promise<void> {
    const ok = await this.modal.confirm(
      'المريض دفع مبلغ الحجز بالفعل. إلغاء الموعد يرد له المبلغ كاملًا ويخرج من قائمة مواعيده. هل تريد المتابعة؟'
    );
    if (!ok) return;
    this.openNotesModal(appointmentId, 2, true);
  }

  openNotesModal(appointmentId: string, statusCode: number, isPaidCancellation: boolean): void {
    this.notesForm.reset({ notes: '' });
    this.notesModal.set({ appointmentId, statusCode, isPaidCancellation });
  }

  closeNotesModal(): void {
    this.notesModal.set(null);
  }

  submitNotesModal(): void {
    const modalData = this.notesModal();
    if (!modalData) return;
    const notes = this.notesForm.getRawValue().notes.trim() || null;
    this.closeNotesModal();
    this.executeStatusUpdate(modalData.appointmentId, modalData.statusCode, notes, modalData.isPaidCancellation);
  }

  private executeStatusUpdate(
    appointmentId: string,
    statusCode: number,
    notes: string | null,
    isPaidCancellation: boolean
  ): void {
    this.busyId.set(appointmentId);
    const req$ =
      statusCode === 6
        ? this.http.post<unknown>(ApiRoutes.doctorDashboard.acceptAppointment(appointmentId), {})
        : statusCode === 3
          ? this.http.post<unknown>(ApiRoutes.doctorDashboard.completeAppointment(appointmentId), {})
          : this.http.put<unknown>(ApiRoutes.doctorDashboard.status(appointmentId), { status: statusCode, notes });

    req$.subscribe({
      next: (res) => {
        this.busyId.set(null);
        const msg = isPaidCancellation
          ? 'تم إلغاء الموعد وسيتم رد مبلغ الحجز للمريض'
          : this.extractMessage(res) || 'تم تحديث حالة الموعد بنجاح';
        this.modal.success(msg);

        const nextStatus = statusCode === 2 && !isPaidCancellation ? 7 : statusCode;
        if (this.activeStatus() !== '' && this.activeStatus() !== String(nextStatus)) {
          this.appointments.update((list) => list.filter((a) => a.id !== appointmentId));
          this.totalCount.update((c) => Math.max(0, c - 1));
        } else {
          this.appointments.update((list) =>
            list.map((a) => (a.id === appointmentId ? { ...a, status: nextStatus } : a))
          );
        }
      },
      error: (err) => {
        this.busyId.set(null);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء تحديث حالة الموعد'));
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

  private extractMessage(res: unknown): string | null {
    if (res && typeof res === 'object') {
      const m = (res as Record<string, unknown>)['message'];
      return typeof m === 'string' && m.trim() ? m : null;
    }
    return null;
  }
}
