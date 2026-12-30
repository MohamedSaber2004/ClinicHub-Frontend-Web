import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import type { AppointmentPaymentDto, AppointmentRevenueStatsDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-appointment-revenue',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DecimalPipe, SkeletonComponent],
  template: `
    <div class="page-header cm-page-head">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" fill="currentColor" />
            </svg>
          </span>
          إيرادات المواعيد
        </h2>
        <p class="page-header-subtitle">جميع المبالغ المعروضة هي صافي العيادة فقط من الحجوزات (بدون رسوم المنصة).</p>
      </div>
      <div class="page-header-actions">
        <a routerLink="/clinic/payouts" class="btn btn-secondary btn-sm">
          <i class="bi bi-bank"></i> مستحقاتي والتحويلات
        </a>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger">{{ errorMessage() }}</div>
    }

    <div class="stats-grid">
      <div class="stat-card stat-card--info">
        <div class="stat-info">
          <span class="stat-value cm-money">{{ (stats().todayNetRevenue ?? stats().todayRevenue) | number: '1.0-0' }} ج.م</span>
          <span class="stat-label">صافي إيرادات اليوم</span>
          @if ((stats().todayPlatformFees ?? 0) > 0) {
            <span class="stat-subtext cm-money cm-stat-sub">رسوم المنصة: {{ stats().todayPlatformFees | number: '1.0-0' }} ج.م</span>
          }
        </div>
        <div class="icon-wrapper icon-wrapper--green">
          <i class="bi bi-check-circle"></i>
        </div>
      </div>

      <div class="stat-card stat-card--info">
        <div class="stat-info">
          <span class="stat-value cm-money">{{ (stats().monthNetRevenue ?? stats().monthRevenue) | number: '1.0-0' }} ج.م</span>
          <span class="stat-label">صافي إيرادات الشهر</span>
          @if ((stats().monthPlatformFees ?? 0) > 0) {
            <span class="stat-subtext cm-money cm-stat-sub">رسوم المنصة: {{ stats().monthPlatformFees | number: '1.0-0' }} ج.م</span>
          }
        </div>
        <div class="icon-wrapper icon-wrapper--primary">
          <i class="bi bi-cash-coin"></i>
        </div>
      </div>

      <div class="stat-card stat-card--brass">
        <div class="stat-info">
          <span class="stat-value cm-money">{{ (stats().paidNetTotal ?? stats().paidTotal) | number: '1.0-0' }} ج.م</span>
          <span class="stat-label">صافي مدفوعات محصلة</span>
          @if ((stats().paidPlatformFees ?? 0) > 0) {
            <span class="stat-subtext cm-money cm-stat-sub">رسوم المنصة: {{ stats().paidPlatformFees | number: '1.0-0' }} ج.م</span>
          }
        </div>
        <div class="icon-wrapper icon-wrapper--brass">
          <i class="bi bi-shield-check"></i>
        </div>
      </div>

      <div class="stat-card stat-card--warning">
        <div class="stat-info">
          <span class="stat-value cm-money">{{ (stats().pendingNetTotal ?? stats().pendingTotal) | number: '1.0-0' }} ج.م</span>
          <span class="stat-label">صافي مدفوعات معلقة</span>
          @if ((stats().pendingPlatformFees ?? 0) > 0) {
            <span class="stat-subtext cm-money cm-stat-sub">رسوم المنصة: {{ stats().pendingPlatformFees | number: '1.0-0' }} ج.م</span>
          }
        </div>
        <div class="icon-wrapper icon-wrapper--amber">
          <i class="bi bi-hourglass-split"></i>
        </div>
      </div>
    </div>

    <div class="filter-bar table-filter-bar">
      <select class="form-select" aria-label="تصفية حسب الحالة" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event); loadData()">
        <option value="">جميع الحالات</option>
        <option value="0">معلقة</option>
        <option value="1">مدفوعة</option>
        <option value="3">مستردة</option>
      </select>
      <select class="form-select" aria-label="تصفية حسب طريقة الدفع" [ngModel]="methodFilter()" (ngModelChange)="methodFilter.set($event); loadData()">
        <option value="">جميع طرق الدفع</option>
        <option value="0">نقداً</option>
        <option value="1">محفظة إلكترونية</option>
        <option value="2">بطاقة ائتمانية</option>
      </select>
      <button type="button" class="btn btn-outline-secondary btn-sm" (click)="clearFilters()">مسح</button>
    </div>

    <div class="table-card cm-list-card">
      <div class="table-card-header cm-ledger-head">
        <h3 class="table-card-title">كشف إيرادات الحجوزات</h3>
        <div class="table-card-actions">
          <span class="badge" [class.badge-info]="revenues().length > 0" [class.badge-secondary]="revenues().length === 0">
            {{ revenues().length > 0 ? revenues().length + ' سجل' : '—' }}
          </span>
        </div>
      </div>
      <div class="table-responsive">
        <table class="custom-table cm-ledger">
          <thead>
            <tr>
              <th>المريض</th>
              <th>الطبيب</th>
              <th>التاريخ</th>
              <th>الوقت</th>
              <th>صافي العيادة</th>
              <th>طريقة الدفع</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="7" class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="7" ariaLabel="جاري تحميل الإيرادات..." /></td>
              </tr>
            } @else if (revenues().length === 0) {
              <tr>
                <td colspan="7">
                  <div class="empty-state cm-empty-row">
                    <p>لا توجد إيرادات مطابقة للفلاتر المحددة</p>
                  </div>
                </td>
              </tr>
            } @else {
              @for (rev of revenues(); track rev.id) {
                <tr>
                  <td class="text-md-medium">{{ rev.patientName }}</td>
                  <td>{{ rev.doctorName }}</td>
                  <td class="cm-money">{{ rev.appointmentDate.slice(0, 10) || '—' }}</td>
                  <td class="cm-money">{{ rev.startTime.slice(0, 5) || '—' }}</td>
                  <td class="cm-money">
                    {{ (rev.clinicNetAmount ?? rev.amount) | number: '1.2-2' }} {{ rev.currency || 'EGP' }}
                    @if ((rev.platformFee ?? 0) > 0) {
                      <div class="text-muted text-sm">رسوم: {{ rev.platformFee | number: '1.2-2' }}</div>
                    }
                  </td>
                  <td><span class="badge" [class]="methodClass(rev.method)">{{ methodLabel(rev.method) }}</span></td>
                  <td><span class="badge badge--dot" [class]="statusClass(rev.status)">{{ statusLabel(rev.status) }}</span></td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class ClinicAppointmentRevenueComponent implements OnInit {
  private readonly clinicApi = inject(ClinicApiService);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly statusFilter = signal('');
  readonly methodFilter = signal('');
  readonly revenues = signal<AppointmentPaymentDto[]>([]);
  readonly stats = signal<AppointmentRevenueStatsDto>({
    todayRevenue: 0,
    monthRevenue: 0,
    paidTotal: 0,
    pendingTotal: 0,
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      revenues: this.clinicApi.getAppointmentPayments({
        status: this.statusFilter() || null,
        method: this.methodFilter() || null,
      }).pipe(
        catchError((err: Error) => {
          this.errorMessage.set(err.message || 'تعذر تحميل إيرادات المواعيد');
          return of([]);
        }),
      ),
      stats: this.clinicApi.getAppointmentRevenueStats().pipe(
        catchError(() =>
          of({ todayRevenue: 0, monthRevenue: 0, paidTotal: 0, pendingTotal: 0 }),
        ),
      ),
    }).subscribe(({ revenues, stats }) => {
      this.revenues.set(revenues);
      this.stats.set(stats);
      this.loading.set(false);
    });
  }

  clearFilters(): void {
    this.statusFilter.set('');
    this.methodFilter.set('');
    this.loadData();
  }

  statusLabel(s: number): string {
    return s === 0 ? 'معلقة' : s === 1 ? 'مدفوعة' : s === 2 ? 'فاشلة' : s === 3 ? 'مستردة' : 'غير معروفة';
  }

  statusClass(s: number): string {
    return s === 0 ? 'badge-warning' : s === 1 ? 'badge-success' : s === 2 ? 'badge-danger' : 'badge-secondary';
  }

  methodLabel(m: number): string {
    return m === 0 ? 'نقداً' : m === 1 ? 'محفظة إلكترونية' : m === 2 ? 'بطاقة ائتمانية' : 'غير معروفة';
  }

  methodClass(m: number): string {
    return m === 0 ? 'badge-primary' : m === 1 ? 'badge-warning' : m === 2 ? 'badge-info' : 'badge-secondary';
  }
}
