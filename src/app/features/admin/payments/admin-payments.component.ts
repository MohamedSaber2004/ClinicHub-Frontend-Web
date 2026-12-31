import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminApiService } from '../services/admin-api.service';
import type {
  AdminPaymentDto,
  ClinicLookupDto,
  ClinicPaymentsSummaryDto,
  PaymentStatsDto,
} from '../../../core/models';
import { PaginationComponent, SkeletonComponent, ToastService } from '../../../shared';

@Component({
  selector: 'app-admin-payments',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink, DatePipe, DecimalPipe, PaginationComponent, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-cash-coin" aria-hidden="true"></i></span>
            المدفوعات
          </h1>
          <p class="page-header-subtitle">متابعة جميع المدفوعات والرسوم والاستردادات</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="openManualModal()">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
            تسجيل دفعة يدوية
          </button>
        </div>
      </div>

      <!-- Platform Fee Setting -->
      <div class="card p-3 mb-3">
        <div class="d-flex flex-wrap align-items-center gap-3">
          <span class="fw-semibold">نسبة رسوم المنصة على المواعيد (%):</span>
          <input type="number" step="0.1" class="form-input w-auto" [(ngModel)]="feePercent" />
          <button type="button" class="btn btn-ghost btn-sm" (click)="saveFee()" [disabled]="savingFee()">
            حفظ النسبة
          </button>
        </div>
      </div>

      <!-- Monthly Stats -->
      @if (stats()) {
        <div class="stats-grid mb-3">
          <div class="stat-card">
            <div class="icon-wrapper icon-wrapper--green"><i class="bi bi-graph-up" aria-hidden="true"></i></div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()!.todayRevenue | number: '1.2-2' }} ج.م</div>
              <div class="stat-label">إيرادات الشهر</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="icon-wrapper icon-wrapper--blue"><i class="bi bi-layers" aria-hidden="true"></i></div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()!.subscriptionsRevenue | number }}</div>
              <div class="stat-label">إيرادات الاشتراكات</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="icon-wrapper icon-wrapper--primary"><i class="bi bi-calendar-check" aria-hidden="true"></i></div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()!.appointmentsRevenue | number }}</div>
              <div class="stat-label">إيرادات المواعيد</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="icon-wrapper icon-wrapper--amber"><i class="bi bi-megaphone" aria-hidden="true"></i></div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()!.adsRevenue | number }}</div>
              <div class="stat-label">إيرادات الإعلانات</div>
            </div>
          </div>
        </div>
      }

      <!-- Filters -->
      <div class="card p-3 mb-3">
        <div class="row g-2 align-items-end">
          <div class="col-md-3">
            <label class="form-label">بحث</label>
            <input type="text" class="form-input" placeholder="كود أو اسم دافع..." [(ngModel)]="searchTerm" (keyup.enter)="applyFilter()" />
          </div>
          <div class="col-md-2">
            <label class="form-label">النوع</label>
            <select class="form-select" [(ngModel)]="typeFilter" (change)="applyFilter()">
              <option value="">الكل</option>
              <option value="0">موعد مريض</option>
              <option value="1">اشتراك عيادة</option>
              <option value="2">خدمة إعلانية</option>
            </select>
          </div>
          <div class="col-md-2">
            <label class="form-label">الحالة</label>
            <select class="form-select" [(ngModel)]="statusFilter" (change)="applyFilter()">
              <option value="">الكل</option>
              <option value="0">معلق</option>
              <option value="1">ناجح</option>
              <option value="2">فاشل</option>
              <option value="3">مسترد</option>
              <option value="4">قيد المعالجة</option>
              <option value="5">مسترد جزئياً</option>
              <option value="6">استرداد معلق</option>
              <option value="7">فشل الاسترداد</option>
            </select>
          </div>
          <div class="col-md-2">
            <label class="form-label">طريقة الدفع</label>
            <select class="form-select" [(ngModel)]="methodFilter" (change)="applyFilter()">
              <option value="">الكل</option>
              <option value="0">نقدي</option>
              <option value="1">Paymob - محفظة إلكترونية</option>
              <option value="2">Paymob - بطاقة ائتمانية</option>
            </select>
          </div>
          <div class="col-md-2">
            <label class="form-label">الشهر</label>
            <input type="month" class="form-input" [(ngModel)]="monthFilter" (change)="onMonthChange()" />
          </div>
          <div class="col-md-1">
            <button type="button" class="btn btn-primary btn-sm w-100" (click)="applyFilter()">تصفية</button>
          </div>
        </div>
      </div>

      <!-- Tabs to avoid stacking both tables vertically -->
      <ul class="nav nav-tabs mb-3" role="tablist">
        <li class="nav-item">
          <button
            type="button"
            class="nav-link"
            [class.active]="activeTab() === 'payments'"
            (click)="activeTab.set('payments')"
          >
            <i class="bi bi-receipt me-1" aria-hidden="true"></i>
            سجل المعاملات ({{ totalCount() }})
          </button>
        </li>
        <li class="nav-item">
          <button
            type="button"
            class="nav-link"
            [class.active]="activeTab() === 'clinics'"
            (click)="activeTab.set('clinics')"
          >
            <i class="bi bi-building me-1" aria-hidden="true"></i>
            ملخص مدفوعات العيادات ({{ clinicsSummary().length }})
          </button>
        </li>
      </ul>

      <!-- Payments Table -->
      @if (activeTab() === 'payments') {
      <div class="card p-3 mb-3">
        @if (loading()) {
          <app-skeleton variant="table" [rows]="6" [columns]="8" ariaLabel="جاري تحميل المعاملات..." />
        } @else if (payments().length === 0) {
          <div class="text-center text-muted py-4">لا توجد معاملات مطابقة</div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>الكود</th>
                  <th>النوع</th>
                  <th>الدافع</th>
                  <th>المبلغ</th>
                  <th>رسوم المنصة</th>
                  <th>صافي العيادة</th>
                  <th>طريقة الدفع</th>
                  <th>الحالة</th>
                  <th>التاريخ</th>
                  <th>رقم مرجعي</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (p of payments(); track p.id) {
                  <tr>
                    <td class="font-monospace small">{{ p.code }}</td>
                    <td>
                      <span class="badge badge--dot" [ngClass]="typeClass(p.type)">{{ typeLabel(p.type) }}</span>
                    </td>
                    <td>{{ p.payer }}</td>
                    <td class="fw-semibold">{{ p.amount | number: '1.2-2' }} {{ p.currency || 'ج.م' }}</td>
                    <td>{{ p.platformFee | number: '1.2-2' }} ج.م</td>
                    <td>{{ p.clinicNetAmount | number: '1.2-2' }} ج.م</td>
                    <td>{{ methodLabel(p.method) }}</td>
                    <td>
                      <span class="badge badge--dot" [ngClass]="statusClass(p.status)">{{ statusLabel(p.status) }}</span>
                      @if (p.refundedAmount > 0) {
                        <div class="small text-muted">مسترد: {{ p.refundedAmount | number: '1.2-2' }} ج.م</div>
                      }
                    </td>
                    <td>{{ p.date | date: 'shortDate' }}</td>
                    <td class="font-monospace small">{{ p.refNumber || '—' }}</td>
                    <td>
                      <a [routerLink]="['/admin/payments', p.id]" class="btn btn-ghost btn-sm">تفاصيل</a>
                    </td>
                  </tr>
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
        }
      </div>
      }

      <!-- Clinics Summary -->
      @if (activeTab() === 'clinics') {
        <div class="card p-3">
          @if (clinicsSummary().length === 0) {
            <div class="text-center text-muted py-4">لا توجد بيانات ملخص للعيادات</div>
          } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>العيادة</th>
                  <th>عدد المعاملات</th>
                  <th>إجمالي الإيرادات</th>
                  <th>رسوم المنصة</th>
                  <th>الصافي للعيادة</th>
                </tr>
              </thead>
              <tbody>
                @for (row of clinicsSummary(); track row.clinicId) {
                  <tr>
                    <td class="fw-semibold">{{ row.clinicName }}</td>
                    <td>{{ row.paymentsCount | number }}</td>
                    <td>{{ row.totalRevenue | number }} ج.م</td>
                    <td>{{ row.platformFees | number }} ج.م</td>
                    <td>{{ row.netRevenue | number }} ج.م</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          }
        </div>
      }

      @if (showManualModal()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">تسجيل دفعة يدوية</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="showManualModal.set(false)"></button>
              </div>
              <form [formGroup]="manualForm" (ngSubmit)="submitManual()">
                <div class="modal-body">
                  <div class="mb-3">
                    <label class="form-label">معرف الدافع / العيادة</label>
                    <input type="text" class="form-input" formControlName="payerId" list="clinicsDatalist" />
                    <datalist id="clinicsDatalist">
                      @for (c of clinics(); track c.id) {
                        <option [value]="c.id">{{ c.name }}</option>
                      }
                    </datalist>
                  </div>
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label">النوع</label>
                      <select class="form-select" formControlName="type">
                        <option [ngValue]="1">اشتراك</option>
                        <option [ngValue]="2">إعلان</option>
                        <option [ngValue]="0">موعد</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">طريقة الدفع</label>
                      <select class="form-select" formControlName="method">
                        <option [ngValue]="0">نقدي</option>
                        <option [ngValue]="1">Paymob - محفظة إلكترونية</option>
                        <option [ngValue]="2">Paymob - بطاقة ائتمانية</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">المبلغ</label>
                      <input type="number" class="form-input" formControlName="amount" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">الرقم المرجعي</label>
                      <input type="text" class="form-input" formControlName="refNumber" />
                    </div>
                    <div class="col-12">
                      <label class="form-label">ملاحظات</label>
                      <textarea class="form-input" rows="2" formControlName="notes"></textarea>
                    </div>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-ghost" (click)="showManualModal.set(false)">إلغاء</button>
                  <button type="submit" class="btn btn-primary" [disabled]="manualForm.invalid || saving()">تسجيل</button>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminPaymentsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly activeTab = signal<'payments' | 'clinics'>('payments');
  readonly payments = signal<AdminPaymentDto[]>([]);
  readonly stats = signal<PaymentStatsDto | null>(null);
  readonly clinicsSummary = signal<ClinicPaymentsSummaryDto[]>([]);
  readonly clinics = signal<ClinicLookupDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly savingFee = signal<boolean>(false);
  readonly showManualModal = signal<boolean>(false);

  feePercent = 0;
  searchTerm = '';
  typeFilter = '';
  statusFilter = '';
  methodFilter = '';
  monthFilter = '';

  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly manualForm = this.fb.group({
    payerId: ['', Validators.required],
    type: [1, Validators.required],
    method: [0, Validators.required],
    amount: [0, [Validators.required, Validators.min(1)]],
    refNumber: [''],
    notes: [''],
  });

  ngOnInit(): void {
    forkJoin({
      settings: this.adminApi.getPlatformSettings().pipe(catchError(() => of(null))),
      clinics: this.adminApi.getClinicsLookup().pipe(catchError(() => of([]))),
      summary: this.adminApi.getClinicsPaymentsSummary(1, 10).pipe(catchError(() => of(null))),
    }).subscribe(({ settings, clinics, summary }) => {
      if (settings) this.feePercent = settings.appointmentFeePercent;
      this.clinics.set(clinics);
      if (summary) this.clinicsSummary.set(summary.items);
    });
    this.loadStats();
    this.loadPayments();
  }

  typeLabel(type: number): string {
    switch (type) {
      case 0: return 'موعد مريض';
      case 1: return 'اشتراك عيادة';
      case 2: return 'خدمة إعلانية';
      default: return 'غير معروف';
    }
  }

  typeClass(type: number): string {
    switch (type) {
      case 0: return 'badge-info';
      case 1: return 'badge-primary';
      case 2: return 'badge-warning';
      default: return 'badge-info';
    }
  }

  methodLabel(method: number): string {
    switch (method) {
      case 0: return 'نقدي';
      case 1: return 'Paymob - محفظة';
      case 2: return 'Paymob - بطاقة';
      default: return 'غير معروف';
    }
  }

  statusLabel(status: number): string {
    switch (status) {
      case 0: return 'معلق';
      case 1: return 'ناجح';
      case 2: return 'فاشل';
      case 3: return 'مسترد';
      case 4: return 'قيد المعالجة';
      case 5: return 'مسترد جزئياً';
      case 6: return 'استرداد معلق';
      case 7: return 'فشل الاسترداد';
      default: return 'غير معروف';
    }
  }

  statusClass(status: number): string {
    switch (status) {
      case 0: return 'badge-warning';
      case 1: return 'badge-success';
      case 2: return 'badge-danger';
      case 3: return 'badge-info';
      case 4: return 'badge-info';
      case 5: return 'badge-warning';
      case 6: return 'badge-warning';
      case 7: return 'badge-danger';
      default: return 'badge-info';
    }
  }

  onMonthChange(): void {
    this.loadStats();
    this.applyFilter();
  }

  applyFilter(): void {
    this.pageNumber.set(1);
    this.loadPayments();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadPayments();
  }

  loadStats(): void {
    this.adminApi.getPaymentStats(this.monthFilter || null).subscribe({
      next: (s) => this.stats.set(s),
      error: () => {},
    });
  }

  loadPayments(): void {
    this.loading.set(true);
    this.adminApi
      .getPayments({
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
        searchTerm: this.searchTerm.trim() || null,
        type: this.typeFilter === '' ? null : Number(this.typeFilter),
        status: this.statusFilter === '' ? null : Number(this.statusFilter),
        method: this.methodFilter === '' ? null : Number(this.methodFilter),
      })
      .subscribe({
        next: (res) => {
          this.payments.set(res.items);
          this.totalCount.set(res.totalCount);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تحميل المدفوعات');
          this.loading.set(false);
        },
      });
  }

  saveFee(): void {
    this.savingFee.set(true);
    this.adminApi.updatePlatformSettings({ appointmentFeePercent: this.feePercent }).subscribe({
      next: (res) => {
        this.feePercent = res.appointmentFeePercent;
        this.toast.success('تم تحديث نسبة رسوم المنصة');
        this.savingFee.set(false);
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر تحديث النسبة');
        this.savingFee.set(false);
      },
    });
  }

  openManualModal(): void {
    this.manualForm.reset({ payerId: '', type: 1, method: 0, amount: 0, refNumber: '', notes: '' });
    this.showManualModal.set(true);
  }

  submitManual(): void {
    if (this.manualForm.invalid) return;
    this.saving.set(true);
    const v = this.manualForm.getRawValue();
    this.adminApi
      .createManualPayment({
        payerId: v.payerId!,
        type: Number(v.type),
        method: Number(v.method),
        amount: Number(v.amount),
        refNumber: v.refNumber || null,
        notes: v.notes || null,
      })
      .subscribe({
        next: () => {
          this.toast.success('تم تسجيل الدفعة بنجاح');
          this.saving.set(false);
          this.showManualModal.set(false);
          this.loadStats();
          this.loadPayments();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تسجيل الدفعة');
          this.saving.set(false);
        },
      });
  }
}
