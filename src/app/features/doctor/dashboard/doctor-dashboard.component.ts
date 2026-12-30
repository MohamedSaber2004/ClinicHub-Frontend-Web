import { Component, OnInit, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { DoctorAppointmentDto, DoctorDashboardStatsDto } from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services';
import {
  appointmentRowState,
  appointmentStatusClass,
  appointmentStatusLabel,
  dateOnly,
  nameInitial,
  readNumberProp,
  slotStarted,
  timeOnly,
} from '../doctor-helpers';

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [RouterLink, FormsModule, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="2" fill="none" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="2" fill="none" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="2" fill="none" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="2" fill="none" />
            </svg>
          </span>
          لوحة تحكم الطبيب
        </h2>
      </div>
      <div class="page-header-actions">
        <a class="btn btn-secondary btn-sm" routerLink="/doctor/appointments">
          <i class="bi bi-calendar3"></i>
          مواعيدي
        </a>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">
        <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
      </div>
    }

    @if (stats(); as s) {
      <div class="stats-grid stagger">
        <div class="stat-card stat-card--info">
          <div class="stat-info">
            <span class="stat-value tabular">{{ todayCount(s) }}</span>
            <span class="stat-label">مواعيد اليوم</span>
          </div>
          <div class="icon-wrapper icon-wrapper--primary">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm-8 4H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z" />
            </svg>
          </div>
        </div>
        <div class="stat-card stat-card--neutral">
          <div class="stat-info">
            <span class="stat-value tabular">{{ totalPatientsCount(s) }}</span>
            <span class="stat-label">إجمالي المرضى</span>
          </div>
          <div class="icon-wrapper icon-wrapper--blue">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
          </div>
        </div>
        <div class="stat-card stat-card--warning">
          <div class="stat-info">
            <span class="stat-value tabular">{{ pendingCount(s) }}</span>
            <span class="stat-label">في الانتظار</span>
          </div>
          <div class="icon-wrapper icon-wrapper--amber">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M13 3h-2v10l8.29 5.29 1-1.72L13 12.36V3zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
            </svg>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-value tabular">{{ completedCount(s) }}</span>
            <span class="stat-label">مكتملة</span>
          </div>
          <div class="icon-wrapper icon-wrapper--green">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
            </svg>
          </div>
        </div>
      </div>
    }

    <div class="table-card ds-table-card">
      <div class="table-card-header">
        <h3 class="table-card-title">
          <span class="subtitle-icon">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z" />
            </svg>
          </span>
          أحدث المواعيد
        </h3>
      </div>
      <div class="table-responsive">
        <table class="custom-table ds-table ds-agenda">
          <thead>
            <tr>
              <th>الوقت</th>
              <th>المريض</th>
              <th>التاريخ</th>
              <th>الحالة</th>
              <th>الإجراء</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="5" class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="5" ariaLabel="جاري تحميل المواعيد..." /></td>
              </tr>
            } @else if (recentAppointments().length === 0) {
              <tr>
                <td colspan="5" class="table-empty">لا توجد مواعيد حديثة</td>
              </tr>
            } @else {
              @for (app of recentAppointments(); track app.id) {
                <tr [class]="rowState(app)">
                  <td class="ds-agenda-cell">
                    <span class="ds-agenda-time">{{ fmtTime(app.startTime) }}</span>
                  </td>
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
                  <td class="tabular">{{ fmtDate(app.appointmentDate) }}</td>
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
                          (click)="openRejectModal(app.id)"
                        >
                          <i class="bi bi-x-lg"></i> رفض
                        </button>
                      </div>
                    } @else if (app.status === 6) {
                      <span class="table-hint"><i class="bi bi-hourglass-split"></i> بانتظار دفع المريض</span>
                    } @else if (app.status === 1 && hasStarted(app)) {
                      <div class="table-actions">
                        <button
                          type="button"
                          class="btn btn-sm ds-action ds-action--neutral"
                          [disabled]="busyId() === app.id"
                          (click)="completeAppointment(app.id)"
                        >
                          <i class="bi bi-check2-circle"></i> إكمال
                        </button>
                      </div>
                    } @else if (app.status === 1) {
                      <span class="table-hint"><i class="bi bi-calendar-clock"></i> لم يحن موعد الزيارة بعد</span>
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
              <div class="form-group">
                <label for="dashRejectNotes" class="form-label">سبب الرفض / الإلغاء (اختياري)</label>
                <textarea
                  id="dashRejectNotes"
                  class="form-textarea"
                  rows="3"
                  placeholder="أدخل السبب إن وجد..."
                  [(ngModel)]="rejectNotes"
                ></textarea>
              </div>
            </div>
            <div class="modal-footer modal-footer-custom">
              <button type="button" class="btn btn-secondary" (click)="closeRejectModal()">إلغاء</button>
              <button
                type="button"
                class="btn btn-danger"
                [disabled]="busyId() === rejectTargetId()"
                (click)="confirmReject()"
              >
                تأكيد الرفض
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show"></div>
    }
  `,
})
export class DoctorDashboardComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly modal = inject(ModalService);

  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly stats = signal<DoctorDashboardStatsDto | null>(null);
  readonly recentAppointments = signal<DoctorAppointmentDto[]>([]);
  readonly busyId = signal<string | null>(null);
  readonly rejectTargetId = signal<string | null>(null);
  rejectNotes = '';

  readonly statusLabel = appointmentStatusLabel;
  readonly statusClass = appointmentStatusClass;
  readonly fmtTime = timeOnly;
  readonly fmtDate = dateOnly;
  readonly initial = nameInitial;
  readonly hasStarted = slotStarted;
  readonly rowState = appointmentRowState;

  ngOnInit(): void {
    this.loadStats();
    this.loadRecent();
  }

  patientName(app: DoctorAppointmentDto): string {
    return app.patientFullName?.trim() || app.bookedByUserName?.trim() || 'مريض';
  }

  patientPhone(app: DoctorAppointmentDto): string {
    return app.patientPhoneNumber?.trim() || app.bookedByUserPhone?.trim() || '';
  }

  todayCount(s: DoctorDashboardStatsDto): number {
    return readNumberProp(s, 'todayAppointmentsCount', 'TodayAppointmentsCount', 'todayAppointments', 'TodayAppointments');
  }

  totalPatientsCount(s: DoctorDashboardStatsDto): number {
    return readNumberProp(s, 'totalPatientsCount', 'TotalPatientsCount', 'totalPatients', 'TotalPatients');
  }

  pendingCount(s: DoctorDashboardStatsDto): number {
    return readNumberProp(s, 'pendingAppointmentsCount', 'PendingAppointmentsCount', 'pendingRequests', 'PendingRequests');
  }

  completedCount(s: DoctorDashboardStatsDto): number {
    return readNumberProp(s, 'completedAppointmentsCount', 'CompletedAppointmentsCount', 'completedVisits', 'CompletedVisits');
  }

  private loadStats(): void {
    this.http.get<unknown>(ApiRoutes.doctorDashboard.stats).subscribe({
      next: (res) => {
        const data = this.unwrap<DoctorDashboardStatsDto>(res);
        this.stats.set(data ?? null);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل إحصائيات الطبيب'));
      },
    });
  }

  private loadRecent(): void {
    this.loading.set(true);
    this.http.get<unknown>(ApiRoutes.doctorDashboard.recentAppointments(5)).subscribe({
      next: (res) => {
        const data = this.unwrap<DoctorAppointmentDto[] | { items?: DoctorAppointmentDto[] }>(res);
        const list = Array.isArray(data) ? data : (data?.items ?? []);
        this.recentAppointments.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل أحدث المواعيد'));
        this.loading.set(false);
      },
    });
  }

  async acceptAppointment(appointmentId: string): Promise<void> {
    const ok = await this.modal.confirm(
      'بعد القبول سيتم إرسال رابط الدفع للمريض لإتمام الدفع. هل تريد المتابعة؟'
    );
    if (!ok) return;
    this.updateStatus(appointmentId, 6, null);
  }

  async completeAppointment(appointmentId: string): Promise<void> {
    const ok = await this.modal.confirm('هل تريد تأكيد إكمال هذا الموعد؟');
    if (!ok) return;
    this.updateStatus(appointmentId, 3, null);
  }

  openRejectModal(appointmentId: string): void {
    this.rejectNotes = '';
    this.rejectTargetId.set(appointmentId);
  }

  closeRejectModal(): void {
    this.rejectTargetId.set(null);
    this.rejectNotes = '';
  }

  confirmReject(): void {
    const id = this.rejectTargetId();
    if (!id) return;
    const notes = this.rejectNotes.trim() || null;
    this.closeRejectModal();
    this.updateStatus(id, 2, notes);
  }

  private updateStatus(appointmentId: string, statusCode: number, notes: string | null): void {
    this.busyId.set(appointmentId);
    const url =
      statusCode === 6
        ? ApiRoutes.doctorDashboard.acceptAppointment(appointmentId)
        : statusCode === 3
          ? ApiRoutes.doctorDashboard.completeAppointment(appointmentId)
          : ApiRoutes.doctorDashboard.status(appointmentId);

    const request$ =
      statusCode === 6
        ? this.http.post<unknown>(url, {})
        : statusCode === 3
          ? this.http.post<unknown>(url, {})
          : this.http.put<unknown>(url, { status: statusCode, notes });

    request$.subscribe({
      next: (res) => {
        this.busyId.set(null);
        const msg = this.extractMessage(res) || 'تم تحديث حالة الموعد بنجاح';
        this.modal.success(msg);
        this.recentAppointments.update((list) =>
          list.map((a) => (a.id === appointmentId ? { ...a, status: statusCode === 2 ? 7 : statusCode } : a))
        );
        this.loadStats();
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
      const rec = res as Record<string, unknown>;
      const m = rec['message'] ?? rec['Message'];
      return typeof m === 'string' && m.trim() ? m : null;
    }
    return null;
  }
}
