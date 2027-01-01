import { Component, OnInit, computed, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { PagginatedResult, StaffQueueItemDto } from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { PaginationComponent, SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services';
import {
  NormalizedStaffQueueItem,
  STAFF_QUEUE_STATUS_CHIPS,
  normalizeQueueItem,
} from '../staff-helpers';

@Component({
  selector: 'app-staff-queue',
  standalone: true,
  imports: [RouterLink, PaginationComponent, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-people"></i>
          </span>
          طابور المرضى
        </h2>
      </div>
      <div class="page-header-actions">
        <span class="ds-live-pill">
          <span class="dot-live" aria-hidden="true"></span>
          <span class="tabular">{{ queueItems().length }}</span>
        </span>
        <a class="btn btn-secondary btn-sm" routerLink="/staff/register-patient">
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

    <section class="surface ds-queue-hero ds-queue-hero--single">
      <div class="section-head">
        <h3 class="section-head-title">
          <span class="subtitle-icon"><i class="bi bi-people"></i></span>
          طابور الانتظار الحالي
        </h3>
        <span class="badge badge-warning badge--dot">
          <span class="tabular">{{ waitingCount() }}</span>
        </span>
      </div>

      @if (heroTicket(); as ticket) {
        <div class="ds-queue-hero ds-queue-hero--split">
          <div class="ds-ticket-hero">
            <div class="ticket ticket-print">
              <div class="ticket-body">
                <span class="ticket-label">طابور الانتظار الحالي</span>
                <span class="ticket-number">{{ ticket.queueNumber }}</span>
                @if (ticket.patientName && ticket.patientName !== '—') {
                  <span class="ticket-imprint">{{ ticket.patientName }}</span>
                }
              </div>
              <div class="ticket-perf" aria-hidden="true"></div>
              <div class="ticket-body">
                @if (ticket.doctorName) {
                  <span class="ticket-label">{{ ticket.doctorName }}</span>
                }
                <span class="ticket-label tabular">{{ ticket.time }}</span>
              </div>
            </div>
          </div>

          <div class="ds-now-serving">
            <div class="ds-now-serving-head">
              <h4 class="ds-now-serving-title">
                <span class="dot-live" aria-hidden="true"></span>
                {{ nowServing() ? 'قيد الكشف' : 'في الانتظار' }}
              </h4>
              <span class="badge badge--dot" [class]="nowServing()?.statusClass ?? ticket.statusClass">
                {{ nowServing()?.statusLabel ?? ticket.statusLabel }}
              </span>
            </div>
            <div class="ds-now-serving-body">
              <span class="ds-now-serving-num">{{ ticket.queueNumber }}</span>
              <div class="ds-queue-row-body">
                <span class="ds-now-serving-name">{{ ticket.patientName }}</span>
                <div class="ds-now-serving-meta">
                  @if (ticket.doctorName) {
                    <span><i class="bi bi-person-badge"></i> {{ ticket.doctorName }}</span>
                  }
                  <span class="tabular"><i class="bi bi-clock"></i> {{ ticket.time }}</span>
                </div>
              </div>
            </div>
            <div class="ds-queue-row-actions">
              @if (ticket.statusKey === 'confirmed') {
                <button
                  type="button"
                  class="btn btn-sm ds-action ds-action--neutral"
                  [disabled]="busyId() === ticket.targetId"
                  (click)="checkIn(ticket.targetId)"
                >
                  <i class="bi bi-box-arrow-in-right"></i> تسجيل وصول
                </button>
              } @else if (ticket.statusKey === 'in-progress') {
                <button
                  type="button"
                  class="btn btn-sm ds-action ds-action--success"
                  [disabled]="busyId() === ticket.targetId"
                  (click)="complete(ticket.targetId)"
                >
                  <i class="bi bi-check-lg"></i> إنهاء
                </button>
              }
            </div>
          </div>
        </div>
      }

      <div class="filter-bar table-filter-bar ds-filter">
        <div class="ds-chips ds-chips--inline">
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
        @if (activeStatus()) {
          <button type="button" class="btn btn-ghost btn-sm" (click)="selectStatus('')">مسح</button>
        }
      </div>

      @if (loading()) {
        <div class="empty-state ds-queue-empty">
          <div class="p-3"><app-skeleton variant="list" [count]="5" ariaLabel="جاري تحميل الطابور..." /></div>
        </div>
      } @else if (queueItems().length === 0) {
        <div class="empty-state ds-queue-empty">
          <div class="icon-wrapper icon-wrapper--primary">
            <i class="bi bi-inbox"></i>
          </div>
          <p>لا يوجد مرضى في الطابور</p>
        </div>
      } @else {
        <div class="ds-queue-list">
          @for (item of queueItems(); track item.id) {
            <div class="ds-queue-row" [class]="rowState(item.statusKey)">
              <span class="ds-queue-row-num">{{ item.queueNumber }}</span>
              <div class="ds-queue-row-body">
                <span class="ds-queue-row-name">{{ item.patientName }}</span>
                <div class="ds-queue-row-sub">
                  @if (item.doctorName) {
                    <span><i class="bi bi-person-badge"></i> {{ item.doctorName }}</span>
                  }
                  <span class="tabular"><i class="bi bi-clock"></i> {{ item.time }}</span>
                </div>
              </div>
              <span class="ds-queue-row-status badge badge--dot" [class]="item.statusClass">{{ item.statusLabel }}</span>
              <div class="ds-queue-row-actions">
                @if (item.statusKey === 'confirmed') {
                  <button
                    type="button"
                    class="btn btn-sm ds-action ds-action--neutral"
                    title="تسجيل وصول المريض"
                    [disabled]="busyId() === item.targetId"
                    (click)="checkIn(item.targetId)"
                  >
                    <i class="bi bi-box-arrow-in-right"></i> تسجيل وصول
                  </button>
                } @else if (item.statusKey === 'in-progress') {
                  <button
                    type="button"
                    class="btn btn-sm ds-action ds-action--success"
                    title="إنهاء الكشف"
                    [disabled]="busyId() === item.targetId"
                    (click)="complete(item.targetId)"
                  >
                    <i class="bi bi-check-lg"></i> إنهاء
                  </button>
                } @else if (item.statusKey === 'completed') {
                  <span class="badge badge-success">مكتمل</span>
                } @else if (item.statusKey === 'registered' || item.statusKey === 'waiting') {
                  <span class="table-hint"><i class="bi bi-hourglass-split"></i> بانتظار التأكيد</span>
                }
              </div>
            </div>
          }
        </div>
      }

      <app-pagination
        [totalCount]="totalCount()"
        [pageNumber]="pageNumber()"
        [pageSize]="pageSize()"
        [totalPages]="totalPages()"
        (pageChange)="onPageChange($event)"
      />
    </section>
  `,
})
export class StaffQueueComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly modal = inject(ModalService);

  readonly statusChips = STAFF_QUEUE_STATUS_CHIPS;
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly queueItems = signal<NormalizedStaffQueueItem[]>([]);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly activeStatus = signal('');
  readonly busyId = signal<string | null>(null);

  readonly nowServing = computed(() =>
    this.queueItems().find((i) => i.statusKey === 'in-progress') ?? null
  );
  readonly nextUp = computed(() =>
    this.queueItems().find(
      (i) => i.statusKey === 'waiting' || i.statusKey === 'registered' || i.statusKey === 'confirmed'
    ) ?? null
  );
  readonly heroTicket = computed(() =>
    this.nowServing() ?? this.nextUp() ?? this.queueItems()[0] ?? null
  );
  readonly waitingCount = computed(() =>
    this.queueItems().filter(
      (i) => i.statusKey === 'waiting' || i.statusKey === 'registered' || i.statusKey === 'confirmed'
    ).length
  );

  ngOnInit(): void {
    this.loadQueue();
  }

  rowState(statusKey: string): string {
    if (statusKey === 'in-progress') return 'ds-queue-row--live';
    if (statusKey === 'completed') return 'ds-queue-row--done';
    return '';
  }

  selectStatus(value: string): void {
    this.activeStatus.set(value);
    this.pageNumber.set(1);
    this.loadQueue();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadQueue();
  }

  loadQueue(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    let params = new HttpParams()
      .set('pageNumber', String(this.pageNumber()))
      .set('pageSize', String(this.pageSize()));
    if (this.activeStatus()) params = params.set('status', this.activeStatus());

    this.http.get<unknown>(ApiRoutes.staffDashboard.queue, { params }).subscribe({
      next: (res) => {
        const raw = this.unwrap<PagginatedResult<StaffQueueItemDto> | StaffQueueItemDto[]>(res);
        if (Array.isArray(raw)) {
          this.queueItems.set(raw.map((item, i) => normalizeQueueItem(item, i)));
          this.totalCount.set(raw.length);
          this.totalPages.set(1);
        } else {
          const items = raw?.items ?? [];
          this.queueItems.set(items.map((item, i) => normalizeQueueItem(item, i)));
          this.totalCount.set(raw?.totalCount ?? items.length);
          this.totalPages.set(raw?.totalPages ?? Math.ceil((raw?.totalCount ?? items.length) / this.pageSize()));
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل طابور المرضى'));
        this.loading.set(false);
      },
    });
  }

  async checkIn(targetId: string): Promise<void> {
    if (!targetId) return;
    const ok = await this.modal.confirm('هل تريد تسجيل وصول هذا المريض؟');
    if (!ok) return;

    this.busyId.set(targetId);
    this.http.put<unknown>(ApiRoutes.staffDashboard.checkIn(targetId), null).subscribe({
      next: () => {
        this.busyId.set(null);
        this.modal.success('تم تسجيل وصول المريض بنجاح');
        this.loadQueue();
      },
      error: (err) => {
        this.busyId.set(null);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء تسجيل الوصول'));
      },
    });
  }

  async complete(targetId: string): Promise<void> {
    if (!targetId) return;
    const ok = await this.modal.confirm('هل تريد إنهاء كشف هذا المريض؟');
    if (!ok) return;

    this.busyId.set(targetId);
    this.http.put<unknown>(ApiRoutes.staffDashboard.complete(targetId), null).subscribe({
      next: () => {
        this.busyId.set(null);
        this.modal.success('تم إنهاء الكشف بنجاح');
        this.loadQueue();
      },
      error: (err) => {
        this.busyId.set(null);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء إنهاء الكشف'));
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
