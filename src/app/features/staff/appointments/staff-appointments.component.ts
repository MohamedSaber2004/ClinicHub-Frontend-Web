import { Component, DestroyRef, OnInit, inject, signal, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { PagginatedResult, StaffAppointmentDto } from '../../../core/models';
import { PusherRealtimeService } from '../../../core/services/pusher-realtime.service';
import { extractApiErrorMessage } from '../../../core/utils';
import { PaginationComponent, SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services';
import {
  NormalizedStaffAppointment,
  STAFF_APPOINTMENT_STATUS_CHIPS,
  normalizeAppointment,
  staffStatusClass,
  staffStatusLabel,
} from '../staff-helpers';

@Component({
  selector: 'app-staff-appointments',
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
          إدارة المواعيد
        </h2>
      </div>
      <div class="page-header-actions">
        <a class="btn btn-secondary btn-sm" routerLink="/staff/queue">
          <i class="bi bi-list-ol"></i>
          طابور المرضى
        </a>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">
        <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
      </div>
    }

    <div class="table-card ds-table-card">
      <div class="table-card-header">
        <h3 class="table-card-title">
          <span class="subtitle-icon"><i class="bi bi-calendar3"></i></span>
          جميع المواعيد
        </h3>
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
            placeholder="بحث باسم المريض..."
          />
        </div>
        <div class="segmented ds-date-scope ds-filter-dates">
          <input type="date" formControlName="date" aria-label="تاريخ الموعد" class="form-input" title="تاريخ الموعد" />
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
              <th>الطبيب</th>
              <th>التخصص</th>
              <th>التاريخ</th>
              <th>الوقت</th>
              <th>الحالة</th>
              <th>الإجراء</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="7" class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="7" ariaLabel="جاري تحميل المواعيد..." /></td>
              </tr>
            } @else if (appointments().length === 0) {
              <tr>
                <td colspan="7" class="table-empty">لا توجد مواعيد</td>
              </tr>
            } @else {
              @for (app of appointments(); track app.id) {
                <tr>
                  <td>
                    <div class="ds-patient">
                      <span class="avatar">{{ app.patientInitial }}</span>
                      <span class="ds-patient-meta">
                        <span class="ds-patient-name">{{ app.patientName }}</span>
                        @if (app.phone) {
                          <span class="ds-patient-phone">{{ app.phone }}</span>
                        }
                      </span>
                    </div>
                  </td>
                  <td>{{ app.doctorName }}</td>
                  <td>{{ app.specialty }}</td>
                  <td class="tabular">{{ app.date }}</td>
                  <td class="tabular">{{ app.time }}</td>
                  <td class="ds-status-cell">
                    <span class="badge badge--dot" [class]="app.statusClass">{{ app.statusLabel }}</span>
                  </td>
                  <td class="appointment-actions">
                    @if (app.statusKey === 'pending' || app.statusKey === 'reserved') {
                      <div class="table-actions">
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-success ds-action ds-action--success"
                          title="قبول — سيتم إرسال رابط الدفع للمريض"
                          [disabled]="busyId() === app.id"
                          (click)="approve(app.id)"
                        >
                          <i class="bi bi-check-lg"></i>
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-danger ds-action ds-action--danger"
                          title="رفض"
                          [disabled]="busyId() === app.id"
                          (click)="openRejectModal(app.id)"
                        >
                          <i class="bi bi-x-lg"></i>
                        </button>
                      </div>
                    } @else if (app.statusKey === 'confirmed') {
                      <div class="table-actions">
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-primary ds-action"
                          title="تسجيل وصول المريض للعيادة وإضافته لطابور الانتظار"
                          [disabled]="busyId() === app.id"
                          (click)="checkIn(app.id)"
                        >
                          <i class="bi bi-box-arrow-in-right"></i> تسجيل وصول للعيادة
                        </button>
                      </div>
                    } @else if (app.statusKey === 'accepted') {
                      <div class="table-actions">
                        <span class="table-hint"><i class="bi bi-hourglass-split"></i> بانتظار الدفع</span>
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-danger ds-action ds-action--danger"
                          title="رفض"
                          [disabled]="busyId() === app.id"
                          (click)="openRejectModal(app.id)"
                        >
                          <i class="bi bi-x-lg"></i>
                        </button>
                      </div>
                    } @else if (app.statusKey === 'awaiting-payment') {
                      <span class="table-hint"><i class="bi bi-hourglass-split"></i> بانتظار دفع المريض</span>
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

    @if (rejectTargetId()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" (click)="closeRejectModal()">
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content modal-content-custom">
            <div class="modal-header modal-header-custom">
              <h5 class="modal-title">رفض الموعد</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeRejectModal()"></button>
            </div>
            <div class="modal-body modal-body-custom">
              <form [formGroup]="rejectForm">
                <div class="form-group">
                  <label for="staffRejectReason" class="form-label">يرجى إدخال سبب الرفض (اختياري)</label>
                  <textarea
                    id="staffRejectReason"
                    class="form-textarea"
                    rows="3"
                    formControlName="reason"
                    placeholder="سبب الرفض..."
                  ></textarea>
                </div>
              </form>
            </div>
            <div class="modal-footer modal-footer-custom">
              <button type="button" class="btn btn-secondary" (click)="closeRejectModal()">إلغاء</button>
              <button type="button" class="btn btn-danger" (click)="confirmReject()">تأكيد الرفض</button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show"></div>
    }
  `,
})
export class StaffAppointmentsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly modal = inject(ModalService);
  private readonly realtime = inject(PusherRealtimeService);
  private readonly destroyRef = inject(DestroyRef);

  readonly statusChips = STAFF_APPOINTMENT_STATUS_CHIPS;
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly appointments = signal<NormalizedStaffAppointment[]>([]);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly activeStatus = signal('');
  readonly busyId = signal<string | null>(null);
  readonly rejectTargetId = signal<string | null>(null);

  readonly filterForm = this.fb.nonNullable.group({
    searchTerm: [''],
    date: [''],
  });

  readonly rejectForm = this.fb.nonNullable.group({
    reason: [''],
  });

  ngOnInit(): void {
    const initialStatus = this.route.snapshot.queryParamMap.get('status') ?? '';
    this.activeStatus.set(initialStatus);
    this.loadAppointments();

    this.realtime
      .on('data-changed')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadAppointments());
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
    this.filterForm.reset({ searchTerm: '', date: '' });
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
    const { searchTerm, date } = this.filterForm.getRawValue();
    let params = new HttpParams()
      .set('pageNumber', String(this.pageNumber()))
      .set('pageSize', String(this.pageSize()));
    if (this.activeStatus()) params = params.set('status', this.activeStatus());
    if (searchTerm.trim()) params = params.set('searchTerm', searchTerm.trim());
    if (date) params = params.set('date', date);

    this.http.get<unknown>(ApiRoutes.staffDashboard.appointments, { params }).subscribe({
      next: (res) => {
        const raw = this.unwrap<PagginatedResult<StaffAppointmentDto> | StaffAppointmentDto[]>(res);
        if (Array.isArray(raw)) {
          this.appointments.set(raw.map(normalizeAppointment));
          this.totalCount.set(raw.length);
          this.totalPages.set(1);
        } else {
          const items = raw?.items ?? [];
          this.appointments.set(items.map(normalizeAppointment));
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

  async approve(id: string): Promise<void> {
    const ok = await this.modal.confirm(
      'بعد القبول سيتم إرسال رابط الدفع للمريض لإتمام الدفع. هل تريد المتابعة؟'
    );
    if (!ok) return;

    this.busyId.set(id);
    this.http.put<unknown>(ApiRoutes.staffDashboard.approve(id), null).subscribe({
      next: () => {
        this.busyId.set(null);
        this.modal.success('تم قبول الحجز وتم إرسال رابط الدفع للمريض');
        this.patchRowStatus(id, 'accepted');
      },
      error: (err) => {
        this.busyId.set(null);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء القبول'));
      },
    });
  }

  openRejectModal(id: string): void {
    this.rejectForm.reset({ reason: '' });
    this.rejectTargetId.set(id);
  }

  closeRejectModal(): void {
    this.rejectTargetId.set(null);
  }

  confirmReject(): void {
    const id = this.rejectTargetId();
    if (!id) return;
    const reason = this.rejectForm.getRawValue().reason.trim();
    this.closeRejectModal();

    this.busyId.set(id);
    this.http.put<unknown>(ApiRoutes.staffDashboard.reject(id), { reason }).subscribe({
      next: () => {
        this.busyId.set(null);
        this.modal.success('تم رفض الحجز');
        this.patchRowStatus(id, 'rejected');
      },
      error: (err) => {
        this.busyId.set(null);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء الرفض'));
      },
    });
  }

  async checkIn(id: string): Promise<void> {
    const ok = await this.modal.confirm(
      'هل وصل المريض إلى العيادة بالفعل؟ سيتم تسجيل حضوره وإضافته إلى طابور الانتظار.'
    );
    if (!ok) return;

    this.busyId.set(id);
    this.http.put<unknown>(ApiRoutes.staffDashboard.checkIn(id), null).subscribe({
      next: () => {
        this.busyId.set(null);
        this.modal.success('تم تسجيل وصول المريض للعيادة وإضافته لطابور الانتظار');
        this.loadAppointments();
      },
      error: (err) => {
        this.busyId.set(null);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء تسجيل الوصول'));
      },
    });
  }

  private patchRowStatus(id: string, statusKey: string): void {
    if (this.activeStatus() && this.activeStatus() !== statusKey) {
      this.appointments.update((list) => list.filter((a) => a.id !== id));
      this.totalCount.update((c) => Math.max(0, c - 1));
      return;
    }
    this.appointments.update((list) =>
      list.map((a) =>
        a.id === id
          ? {
              ...a,
              statusKey,
              statusLabel: staffStatusLabel(statusKey),
              statusClass: staffStatusClass(statusKey),
            }
          : a
      )
    );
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
