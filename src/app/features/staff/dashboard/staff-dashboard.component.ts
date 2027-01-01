import { Component, OnInit, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type {
  PagginatedResult,
  StaffAppointmentDto,
  StaffDashboardStatsDto,
  StaffQueueItemDto,
} from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services';
import {
  NormalizedStaffAppointment,
  NormalizedStaffQueueItem,
  normalizeAppointment,
  normalizeQueueItem,
  readStat,
} from '../staff-helpers';

@Component({
  selector: 'app-staff-dashboard',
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
          لوحة تحكم الموظف
        </h2>
      </div>
      <div class="page-header-actions">
        <a class="btn btn-secondary btn-sm" routerLink="/staff/queue">
          <i class="bi bi-people"></i>
          طابور المرضى
        </a>
        <a class="btn btn-primary btn-sm" routerLink="/staff/register-patient">
          <i class="bi bi-person-plus"></i>
          تسجيل مريض وافد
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
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-value tabular">{{ totalAppointments(s) }}</span>
            <span class="stat-label">مواعيد اليوم</span>
          </div>
          <div class="icon-wrapper icon-wrapper--primary">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z" />
            </svg>
          </div>
        </div>
        <div class="stat-card stat-card--success">
          <div class="stat-info">
            <span class="stat-value tabular">{{ checkedInCount(s) }}</span>
            <span class="stat-label">تم تسجيل الوصول</span>
          </div>
          <div class="icon-wrapper icon-wrapper--green">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
            </svg>
          </div>
        </div>
        <div class="stat-card stat-card--warning">
          <div class="stat-info">
            <span class="stat-value tabular">{{ waitingCount(s) }}</span>
            <span class="stat-label">قيد الانتظار</span>
          </div>
          <div class="icon-wrapper icon-wrapper--amber">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M13 3h-2v10l8.29 5.29 1-1.72L13 12.36V3zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
            </svg>
          </div>
        </div>
        <div class="stat-card stat-card--info">
          <div class="stat-info">
            <span class="stat-value tabular">{{ completedCount(s) }}</span>
            <span class="stat-label">تم الانتهاء</span>
          </div>
          <div class="icon-wrapper icon-wrapper--blue">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
          </div>
        </div>
        <div class="stat-card stat-card--info">
          <div class="stat-info">
            <span class="stat-value tabular">{{ confirmedCount() }}</span>
            <span class="stat-label">مدفوع - بانتظار القدوم</span>
          </div>
          <div class="icon-wrapper icon-wrapper--blue">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
          </div>
        </div>
        @if (pendingCount(s) > 0) {
          <div class="stat-card stat-card--highlight">
            <div class="stat-info">
              <span class="stat-value tabular">{{ pendingCount(s) }}</span>
              <span class="stat-label">طلبات تنتظر القبول</span>
            </div>
            <div class="icon-wrapper icon-wrapper--amber">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
            </div>
          </div>
        }
      </div>
    }

    <div class="table-card ds-table-card">
      <div class="table-card-header">
        <h3 class="table-card-title">
          <span class="subtitle-icon"><i class="bi bi-bell-fill"></i></span>
          طلبات الحجز المعلقة
          @if (pendingRequests().length > 0) {
            <span class="badge badge-warning ms-2 badge-count">{{ pendingRequests().length }}</span>
          }
        </h3>
        <a routerLink="/staff/appointments" [queryParams]="{ status: 'pending' }" class="btn btn-sm btn-secondary">عرض الكل</a>
      </div>
      @if (loadingPending()) {
        <div class="p-3"><app-skeleton variant="table" [rows]="4" [columns]="5" ariaLabel="جاري تحميل الطلبات المعلقة..." /></div>
      } @else if (pendingRequests().length === 0) {
        <p class="table-empty">لا توجد طلبات حجز تنتظر الموافقة</p>
      } @else {
        <div class="table-responsive">
          <table class="custom-table ds-table">
            <thead>
              <tr>
                <th>المريض</th>
                <th>الطبيب</th>
                <th>التخصص</th>
                <th>التاريخ</th>
                <th>الوقت</th>
                <th>الإجراء</th>
              </tr>
            </thead>
            <tbody>
              @for (req of pendingRequests(); track req.id) {
                <tr>
                  <td>
                    <div class="ds-patient">
                      <span class="avatar">{{ req.patientInitial }}</span>
                      <span class="ds-patient-meta">
                        <span class="ds-patient-name">{{ req.patientName }}</span>
                        @if (req.phone) {
                          <span class="ds-patient-phone">{{ req.phone }}</span>
                        }
                      </span>
                    </div>
                  </td>
                  <td>{{ req.doctorName }}</td>
                  <td>{{ req.specialty }}</td>
                  <td class="tabular">{{ req.date }}</td>
                  <td class="tabular">{{ req.time }}</td>
                  <td>
                    <div class="table-actions">
                      <button
                        type="button"
                        class="btn btn-sm btn-outline-success ds-action ds-action--success"
                        title="قبول — سيتم إرسال رابط الدفع للمريض"
                        [disabled]="busyId() === req.id"
                        (click)="approveRequest(req.id)"
                      >
                        <i class="bi bi-check-lg"></i> قبول
                      </button>
                      <button
                        type="button"
                        class="btn btn-sm btn-outline-danger ds-action ds-action--danger"
                        title="رفض"
                        [disabled]="busyId() === req.id"
                        (click)="openRejectModal(req.id)"
                      >
                        <i class="bi bi-x-lg"></i> رفض
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    <div class="table-card ds-table-card">
      <div class="table-card-header">
        <h3 class="table-card-title">
          <span class="subtitle-icon"><i class="bi bi-people"></i></span>
          طابور المرضى الحالي
        </h3>
        <a routerLink="/staff/queue" class="btn btn-sm btn-ghost">عرض الكل</a>
      </div>
      <div class="table-responsive">
        <table class="custom-table ds-table">
          <thead>
            <tr>
              <th>#</th>
              <th>المريض</th>
              <th>الطبيب</th>
              <th>الموعد</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            @if (loadingQueue()) {
              <tr>
                <td colspan="5" class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="5" ariaLabel="جاري تحميل طابور المرضى..." /></td>
              </tr>
            } @else if (queueItems().length === 0) {
              <tr>
                <td colspan="5" class="table-empty">لا يوجد مرضى في الطابور</td>
              </tr>
            } @else {
              @for (item of queueItems(); track item.id) {
                <tr>
                  <td><span class="queue-number tabular">{{ item.queueNumber }}</span></td>
                  <td>
                    <div class="ds-patient">
                      <span class="avatar">{{ item.patientInitial }}</span>
                      <span class="ds-patient-meta">
                        <span class="ds-patient-name">{{ item.patientName }}</span>
                      </span>
                    </div>
                  </td>
                  <td>{{ item.doctorName || '—' }}</td>
                  <td class="tabular">{{ item.time }}</td>
                  <td class="ds-status-cell">
                    <span class="badge badge--dot" [class]="item.statusClass">{{ item.statusLabel }}</span>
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
              <h5 class="modal-title">رفض طلب الحجز</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeRejectModal()"></button>
            </div>
            <div class="modal-body modal-body-custom">
              <div class="form-group">
                <label for="staffDashRejectReason" class="form-label">يرجى إدخال سبب الرفض (اختياري)</label>
                <textarea
                  id="staffDashRejectReason"
                  class="form-textarea"
                  rows="3"
                  [(ngModel)]="rejectReason"
                  placeholder="سبب الرفض..."
                ></textarea>
              </div>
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
export class StaffDashboardComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly modal = inject(ModalService);

  readonly errorMessage = signal('');
  readonly loadingPending = signal(true);
  readonly loadingQueue = signal(true);
  readonly stats = signal<StaffDashboardStatsDto | null>(null);
  readonly pendingRequests = signal<NormalizedStaffAppointment[]>([]);
  readonly queueItems = signal<NormalizedStaffQueueItem[]>([]);
  readonly confirmedCount = signal(0);
  readonly busyId = signal<string | null>(null);
  readonly rejectTargetId = signal<string | null>(null);
  rejectReason = '';

  ngOnInit(): void {
    this.loadStats();
    this.loadPending();
    this.loadQueue();
  }

  totalAppointments(s: StaffDashboardStatsDto): number {
    return readStat(s, 'totalAppointments', 'TotalAppointments', 'todayAppointments', 'TodayAppointments');
  }

  checkedInCount(s: StaffDashboardStatsDto): number {
    return readStat(s, 'checkedIn', 'CheckedIn', 'checkedInCount', 'CheckedInCount');
  }

  waitingCount(s: StaffDashboardStatsDto): number {
    return readStat(s, 'waiting', 'Waiting', 'waitingCount', 'WaitingCount');
  }

  completedCount(s: StaffDashboardStatsDto): number {
    return readStat(s, 'completed', 'Completed', 'completedCount', 'CompletedCount');
  }

  pendingCount(s: StaffDashboardStatsDto): number {
    return readStat(s, 'pendingRequests', 'PendingRequests', 'pendingCount', 'PendingCount');
  }

  private loadStats(): void {
    this.http.get<unknown>(ApiRoutes.staffDashboard.stats).subscribe({
      next: (res) => this.stats.set(this.unwrap<StaffDashboardStatsDto>(res) ?? null),
      error: (err) => this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل إحصائيات الموظف')),
    });
  }

  private loadPending(): void {
    this.loadingPending.set(true);
    const params = new HttpParams().set('status', 'pending').set('pageNumber', '1').set('pageSize', '10');
    this.http.get<unknown>(ApiRoutes.staffDashboard.appointments, { params }).subscribe({
      next: (res) => {
        const raw = this.unwrap<Record<string, unknown> | StaffAppointmentDto[]>(res);
        const list = Array.isArray(raw)
          ? raw
          : (((raw?.['items'] ?? raw?.['Items']) as StaffAppointmentDto[] | undefined) ?? []);
        this.pendingRequests.set(list.map(normalizeAppointment));
        this.loadingPending.set(false);
      },
      error: (err) => {
        this.loadingPending.set(false);
        if (!this.errorMessage()) {
          this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل طلبات الحجز المعلقة'));
        }
      },
    });
  }

  private loadQueue(): void {
    this.loadingQueue.set(true);
    const params = new HttpParams().set('pageNumber', '1').set('pageSize', '8');
    this.http.get<unknown>(ApiRoutes.staffDashboard.queue, { params }).subscribe({
      next: (res) => {
        const raw = this.unwrap<Record<string, unknown> | StaffQueueItemDto[]>(res);
        const list = Array.isArray(raw)
          ? raw
          : (((raw?.['items'] ?? raw?.['Items']) as StaffQueueItemDto[] | undefined) ?? []);
        const normalized = list.map((item, i) => normalizeQueueItem(item, i));
        this.queueItems.set(normalized);
        this.confirmedCount.set(normalized.filter((q) => q.statusKey === 'confirmed').length);
        this.loadingQueue.set(false);
      },
      error: (err) => {
        this.loadingQueue.set(false);
        if (!this.errorMessage()) {
          this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل طابور المرضى'));
        }
      },
    });
  }

  async approveRequest(id: string): Promise<void> {
    const ok = await this.modal.confirm(
      'بعد القبول سيتم إرسال رابط الدفع للمريض لإتمام الدفع. هل تريد المتابعة؟'
    );
    if (!ok) return;

    this.busyId.set(id);
    this.http.put<unknown>(ApiRoutes.staffDashboard.approve(id), null).subscribe({
      next: () => {
        this.busyId.set(null);
        this.modal.success('تم قبول الحجز وتم إرسال رابط الدفع للمريض');
        this.pendingRequests.update((list) => list.filter((r) => r.id !== id));
        this.loadStats();
      },
      error: (err) => {
        this.busyId.set(null);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء القبول'));
      },
    });
  }

  openRejectModal(id: string): void {
    this.rejectReason = '';
    this.rejectTargetId.set(id);
  }

  closeRejectModal(): void {
    this.rejectTargetId.set(null);
    this.rejectReason = '';
  }

  confirmReject(): void {
    const id = this.rejectTargetId();
    if (!id) return;
    const reason = this.rejectReason.trim();
    this.closeRejectModal();

    this.busyId.set(id);
    this.http.put<unknown>(ApiRoutes.staffDashboard.reject(id), { reason }).subscribe({
      next: () => {
        this.busyId.set(null);
        this.modal.success('تم رفض الحجز');
        this.pendingRequests.update((list) => list.filter((r) => r.id !== id));
        this.loadStats();
      },
      error: (err) => {
        this.busyId.set(null);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء الرفض'));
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
