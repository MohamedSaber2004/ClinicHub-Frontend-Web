import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminApiService } from '../services/admin-api.service';
import { AdminPayoutService } from '../../../core/services/admin-payout.service';
import type {
  PayoutAccountAdminDto,
  PayoutBatchDto,
  PayoutBudgetDto,
  PayoutPreviewDto,
} from '../../../core/models';
import { ModalService, PaginationComponent, SkeletonComponent, ToastService } from '../../../shared';

type PayoutTab = 'batches' | 'accounts' | 'eligibility';

@Component({
  selector: 'app-admin-payouts',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, DecimalPipe, PaginationComponent, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-bank" aria-hidden="true"></i></span>
            تحويلات العيادات
          </h1>
          <p class="page-header-subtitle">مراجعة حسابات العيادات وإدارة دفعات التحويل والمطابقة</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="createBatch()">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
            إنشاء دفعة تحويل
          </button>
        </div>
      </div>

      <!-- Summary Row -->
      <div class="row g-3 mb-3">
        <div class="col-md-4">
          <div class="stat-card h-100">
            <div class="icon-wrapper icon-wrapper--green flex-shrink-0"><i class="bi bi-wallet2" aria-hidden="true"></i></div>
            <div class="stat-info">
              <div class="stat-value tabular fs-5 text-nowrap" dir="ltr">
                {{ (budget()?.balance ?? 0) | number: '1.0-2' }} {{ budget()?.currency || 'EGP' }}
              </div>
              <div class="stat-label">رصيد بوابة التحويل</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="stat-card h-100">
            <div class="icon-wrapper icon-wrapper--blue flex-shrink-0"><i class="bi bi-check2-circle" aria-hidden="true"></i></div>
            <div class="stat-info">
              <div class="stat-value tabular" dir="ltr">{{ (preview()?.totalEligible ?? 0) | number: '1.2-2' }} ج.م</div>
              <div class="stat-label">إجمالي الصافي القابل للتحويل</div>
            </div>
          </div>
        </div>
        <div class="col-md-4">
          <div class="stat-card h-100">
            <div class="icon-wrapper icon-wrapper--amber flex-shrink-0"><i class="bi bi-currency-exchange" aria-hidden="true"></i></div>
            <div class="stat-info flex-grow-1">
              <div class="stat-label mb-1">الحد الأدنى للتحويل (EGP)</div>
              <div class="d-flex align-items-center gap-2">
                <input
                  type="number"
                  min="0"
                  class="form-input form-input-sm flex-grow-1"
                  aria-label="الحد الأدنى للتحويل"
                  [(ngModel)]="minimumPayoutAmount"
                />
                <button type="button" class="btn btn-primary btn-sm flex-shrink-0" (click)="saveMinimum()">حفظ</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger d-flex justify-content-between align-items-center mb-3" role="alert">
          <span>
            <i class="bi bi-exclamation-triangle-fill me-2" aria-hidden="true"></i>
            {{ errorMessage() }}
          </span>
          <button type="button" class="btn btn-sm btn-ghost" (click)="loadAll()">إعادة المحاولة</button>
        </div>
      }

      @if (loading()) {
        <div class="card p-3 mb-3">
          <app-skeleton variant="table" [rows]="5" [columns]="5" ariaLabel="جاري تحميل بيانات التحويلات..." />
        </div>
      }

      <ul class="nav nav-tabs mb-3" role="tablist">
        <li class="nav-item">
          <button type="button" class="nav-link" [class.active]="tab() === 'batches'" (click)="tab.set('batches')">
            دفعات التحويل
          </button>
        </li>
        <li class="nav-item">
          <button type="button" class="nav-link" [class.active]="tab() === 'accounts'" (click)="tab.set('accounts')">
            حسابات العيادات ({{ accounts().length }})
          </button>
        </li>
        <li class="nav-item">
          <button type="button" class="nav-link" [class.active]="tab() === 'eligibility'" (click)="tab.set('eligibility')">
            معاينة الاستحقاق
          </button>
        </li>
      </ul>

      @if (tab() === 'batches') {
        <div class="table-card">
          @if (batches().length === 0) {
            <div class="af-empty-cell text-center text-muted py-5">
              <i class="bi bi-bank fs-1 d-block mb-2 opacity-50" aria-hidden="true"></i>
              <p class="mb-0">لا توجد دفعات تحويل مسجلة</p>
            </div>
          } @else {
            <div class="p-3 border-bottom" style="background: var(--clr-surface-subtle);">
              <div class="small fw-bold text-secondary mb-2">
                <i class="bi bi-info-circle text-primary me-1"></i>
                دليل الإجراءات (كيف تتم دورة التحويل)
              </div>
              <div class="row g-2">
                <div class="col-12 col-md-6 col-xl-3">
                  <div class="p-2 px-3 rounded border bg-white h-100">
                    <div class="fw-bold small mb-1"><span class="badge badge-primary me-1">1</span>اعتماد</div>
                    <div class="text-muted small">مراجعة الدفعة والموافقة عليها قبل إرسالها للبنك.</div>
                  </div>
                </div>
                <div class="col-12 col-md-6 col-xl-3">
                  <div class="p-2 px-3 rounded border bg-white h-100">
                    <div class="fw-bold small mb-1"><span class="badge badge-warning me-1">2</span>تنفيذ</div>
                    <div class="text-muted small">إرسال التحويل فعلياً عبر Paymob لحسابات العيادات.</div>
                  </div>
                </div>
                <div class="col-12 col-md-6 col-xl-3">
                  <div class="p-2 px-3 rounded border bg-white h-100">
                    <div class="fw-bold small mb-1"><span class="badge badge-info me-1">3</span>مطابقة</div>
                    <div class="text-muted small">تحديث الحالة من Paymob عند الفشل أو التعليق.</div>
                  </div>
                </div>
                <div class="col-12 col-md-6 col-xl-3">
                  <div class="p-2 px-3 rounded border bg-white h-100">
                    <div class="fw-bold small mb-1"><span class="badge badge-danger me-1">4</span>إلغاء</div>
                    <div class="text-muted small">إيقاف الدفعة وإرجاع الرصيد المحجوز للعيادة.</div>
                  </div>
                </div>
              </div>
            </div>
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 border-bottom">
              <div class="fw-semibold small">دفعات التحويل ({{ filteredBatches().length }})</div>
              <select
                class="form-select form-select-sm"
                style="width: auto; min-width: 170px;"
                aria-label="تصفية الدفعات حسب الحالة"
                [value]="batchStatusFilter()"
                (change)="batchStatusFilter.set($any($event.target).value)"
              >
                <option value="all">كل الحالات</option>
                <option value="0">مسودة</option>
                <option value="1">معتمدة بانتظار التنفيذ</option>
                <option value="2">قيد التنفيذ</option>
                <option value="3">مكتملة</option>
                <option value="4">نجحت جزئياً</option>
                <option value="5">فاشلة</option>
                <option value="6">ملغاة</option>
              </select>
            </div>
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>الكود</th>
                    <th>الفترة</th>
                    <th>العناصر</th>
                    <th>الإجمالي</th>
                    <th title="عدد التحويلات الناجحة مقابل الفاشلة">الناجح / الفاشل</th>
                    <th>الحالة</th>
                    <th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  @for (b of filteredBatches(); track b.id) {
                    <tr>
                      <td class="font-monospace small" dir="ltr">
                        {{ b.code }}
                        @if (b.code.startsWith('INST-')) {
                          <span class="badge badge-warning ms-1" title="طلب تحويل فوري (رسوم 170 ج + 5%)">فوري Instant</span>
                        } @else if (b.code.startsWith('REQ-')) {
                          <span class="badge badge-info ms-1" title="طلب تحويل عادي (خلال 24 ساعة)">عادي</span>
                        }
                      </td>
                      <td class="small tabular" dir="ltr">{{ b.periodFrom | date: 'shortDate' }} - {{ b.periodTo | date: 'shortDate' }}</td>
                      <td class="tabular">{{ b.itemsCount }}</td>
                      <td class="fw-semibold tabular text-nowrap" dir="ltr">{{ b.totalAmount | number: '1.0-2' }} {{ b.currency }}</td>
                      <td class="tabular">
                        <span class="text-success">{{ b.successCount }}</span> /
                        <span class="text-danger">{{ b.failedCount }}</span>
                      </td>
                      <td>
                        <span
                          class="badge badge--dot"
                          [class.badge-secondary]="b.status === 0 || b.status === 6"
                          [class.badge-warning]="b.status === 1 || b.status === 4"
                          [class.badge-primary]="b.status === 2"
                          [class.badge-success]="b.status === 3"
                          [class.badge-danger]="b.status === 5"
                        >
                          {{ batchStatusLabel(b.status) }}
                        </span>
                      </td>
                      <td>
                        <div class="d-flex flex-wrap gap-1 align-items-center">
                          @if (b.status === 0) {
                            <button type="button" class="btn btn-primary btn-sm" title="مراجعة الدفعة والموافقة عليها قبل الإرسال للبنك" (click)="batchAction('approve', b)">اعتماد الدفعة</button>
                            <button type="button" class="btn btn-ghost btn-sm text-danger" title="إيقاف الدفعة وإرجاع الرصيد للعيادة" (click)="batchAction('cancel', b)">إلغاء</button>
                          } @else if (b.status === 1) {
                            <button type="button" class="btn btn-primary btn-sm" title="إرسال التحويل فعلياً إلى حسابات العيادات عبر Paymob" (click)="batchAction('execute', b)">تنفيذ التحويل</button>
                            <button type="button" class="btn btn-ghost btn-sm text-danger" title="إيقاف الدفعة وإرجاع الرصيد للعيادة" (click)="batchAction('cancel', b)">إلغاء</button>
                          } @else if (b.status === 2 || b.status === 4 || b.status === 5) {
                            <button type="button" class="btn btn-secondary btn-sm" title="جلب أحدث حالة للتحويل من بوابة Paymob للتأكد هل نجح أم فشل" (click)="batchAction('reconcile', b)">
                              <i class="bi bi-arrow-repeat me-1"></i>
                              تحديث الحالة (مطابقة)
                            </button>
                          } @else if (b.status === 3) {
                            <span class="text-success small fw-semibold"><i class="bi bi-check-circle me-1"></i>تمت — لا يوجد إجراء</span>
                          } @else {
                            <span class="text-muted small">ملغاة</span>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="af-table-foot">
              <app-pagination
                [totalCount]="batchTotalCount()"
                [pageNumber]="batchPage()"
                [pageSize]="20"
                [totalPages]="batchTotalPages()"
                (pageChange)="onBatchPageChange($event)"
              />
            </div>
          }
        </div>
      }

      @if (tab() === 'accounts') {
        <div class="card p-3">
          @if (accounts().length === 0) {
            <div class="text-center text-muted py-4">لا توجد حسابات بنكية مسجلة</div>
          } @else {
            <div class="d-flex flex-wrap gap-2 mb-3">
              <input
                type="text"
                class="form-input form-input-sm"
                style="max-width: 260px;"
                placeholder="بحث باسم العيادة أو صاحب الحساب..."
                [value]="accountSearch()"
                (input)="accountSearch.set($any($event.target).value)"
              />
              <select
                class="form-select form-select-sm"
                style="width: auto; min-width: 160px;"
                aria-label="تصفية الحسابات حسب الحالة"
                [value]="accountStatusFilter()"
                (change)="accountStatusFilter.set($any($event.target).value)"
              >
                <option value="all">كل الحالات</option>
                <option value="0">بانتظار الاعتماد</option>
                <option value="1">معتمد</option>
                <option value="2">مرفوض</option>
                <option value="3">موقوف</option>
              </select>
            </div>
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>العيادة</th>
                    <th>صاحب الحساب</th>
                    <th>البنك</th>
                    <th>رقم الحساب</th>
                    <th>الرصيد المتاح</th>
                    <th>الحالة</th>
                    <th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of filteredAccounts(); track a.id) {
                    <tr>
                      <td class="fw-semibold">{{ a.clinicName }}</td>
                      <td>{{ a.holderName }}</td>
                      <td>{{ bankName(a.bankCode) }}</td>
                      <td class="font-monospace small">{{ a.maskedAccountNumber }}</td>
                      <td>{{ a.availableBalance | number: '1.2-2' }} ج.م</td>
                      <td>
                        <span class="badge" [ngClass]="accountStatusClass(a.status)">
                          {{ accountStatusLabel(a.status) }}
                        </span>
                        @if (a.status === 2 && a.rejectionReason) {
                          <div class="small text-muted">{{ a.rejectionReason }}</div>
                        }
                      </td>
                      <td>
                        <div class="d-flex flex-wrap gap-1">
                          <button type="button" class="btn btn-secondary btn-sm" title="إضافة رصيد تجريبي للعيادة لاختبار السحب والتحويل" (click)="openCredit(a)">
                            <i class="bi bi-plus-circle me-1"></i>إضافة رصيد
                          </button>
                          @if (a.status !== 1) {
                            <button type="button" class="btn btn-primary btn-sm" (click)="verifyAccount(a)">توثيق</button>
                          }
                          <button type="button" class="btn btn-danger btn-sm" (click)="openReject(a)">رفض</button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      @if (tab() === 'eligibility') {
        <div class="card p-3">
          @if ((preview()?.items?.length ?? 0) === 0) {
            <div class="text-center text-muted py-4">لا توجد عيادات في قائمة المعاينة</div>
          } @else {
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>العيادة</th>
                    <th>الرصيد المتاح</th>
                    <th>مؤهلة</th>
                    <th>السبب إن لم تكن مؤهلة</th>
                  </tr>
                </thead>
                <tbody>
                  @for (item of preview()?.items ?? []; track item.clinicId) {
                    <tr>
                      <td class="fw-semibold">{{ item.clinicName }}</td>
                      <td>{{ item.availableBalance | number }} {{ item.currency }}</td>
                      <td>
                        <span class="badge" [class.badge-success]="item.eligible" [class.badge-warning]="!item.eligible">
                          {{ item.eligible ? 'نعم' : 'لا' }}
                        </span>
                      </td>
                      <td class="small text-muted">{{ item.ineligibilityReason || '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      @if (creditTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">إضافة رصيد لعيادة: {{ creditTarget()!.clinicName }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="creditTarget.set(null)"></button>
              </div>
              <div class="modal-body d-flex flex-column gap-3">
                <div>
                  <label class="form-label">المبلغ (EGP)</label>
                  <input type="number" class="form-input" dir="ltr" min="1" step="1" [(ngModel)]="creditAmount" placeholder="مثال: 1000" />
                </div>
                <div>
                  <label class="form-label">ملاحظات (اختياري)</label>
                  <textarea class="form-input" rows="2" [(ngModel)]="creditNotes" placeholder="رصيد تجريبي لاختبار التحويل الفوري"></textarea>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-ghost" (click)="creditTarget.set(null)">إلغاء</button>
                <button type="button" class="btn btn-primary" [disabled]="crediting() || creditAmount <= 0" (click)="confirmCredit()">
                  {{ crediting() ? 'جاري الإضافة...' : 'تأكيد إضافة الرصيد' }}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }

      @if (rejectTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">رفض حساب: {{ rejectTarget()!.clinicName }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="rejectTarget.set(null)"></button>
              </div>
              <div class="modal-body">
                <label class="form-label">سبب الرفض</label>
                <textarea class="form-input" rows="3" [(ngModel)]="rejectReason"></textarea>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-ghost" (click)="rejectTarget.set(null)">إلغاء</button>
                <button type="button" class="btn btn-danger" (click)="confirmReject()">تأكيد الرفض</button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminPayoutsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly adminPayoutService = inject(AdminPayoutService);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);

  readonly tab = signal<PayoutTab>('batches');
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly budget = signal<PayoutBudgetDto | null>(null);
  readonly preview = signal<PayoutPreviewDto | null>(null);
  readonly accounts = signal<PayoutAccountAdminDto[]>([]);
  readonly batches = signal<PayoutBatchDto[]>([]);
  readonly batchPage = signal<number>(1);
  readonly batchTotalCount = signal<number>(0);
  readonly batchTotalPages = signal<number>(0);
  readonly batchStatusFilter = signal<string>('all');
  readonly accountSearch = signal<string>('');
  readonly accountStatusFilter = signal<string>('all');

  filteredBatches(): PayoutBatchDto[] {
    const f = this.batchStatusFilter();
    const list = this.batches();
    return f === 'all' ? list : list.filter((b) => String(b.status) === f);
  }

  filteredAccounts(): PayoutAccountAdminDto[] {
    const q = this.accountSearch().trim().toLowerCase();
    const st = this.accountStatusFilter();
    return this.accounts().filter((a) => {
      if (st !== 'all' && String(a.status) !== st) return false;
      if (!q) return true;
      return (
        (a.clinicName ?? '').toLowerCase().includes(q) ||
        (a.holderName ?? '').toLowerCase().includes(q) ||
        (a.bankCode ?? '').toLowerCase().includes(q)
      );
    });
  }

  readonly rejectTarget = signal<PayoutAccountAdminDto | null>(null);
  rejectReason = '';

  readonly creditTarget = signal<PayoutAccountAdminDto | null>(null);
  readonly crediting = signal(false);
  creditAmount = 1000;
  creditNotes = 'رصيد تجريبي لاختبار التحويل';
  minimumPayoutAmount = 0;

  ngOnInit(): void {
    this.loadAll();
  }

  batchStatusLabel(status: number): string {
    switch (status) {
      case 0: return 'مسودة';
      case 1: return 'معتمدة بانتظار التنفيذ';
      case 2: return 'قيد التنفيذ';
      case 3: return 'مكتملة';
      case 4: return 'نجحت جزئياً';
      case 5: return 'فاشلة';
      case 6: return 'ملغاة';
      default: return 'غير معروفة';
    }
  }

  accountStatusLabel(status: number | null | undefined): string {
    switch (status) {
      case 0: return 'بانتظار الاعتماد';
      case 1: return 'معتمد';
      case 2: return 'مرفوض';
      case 3: return 'موقوف';
      default: return 'لا يوجد حساب';
    }
  }

  accountStatusClass(status: number | null | undefined): string {
    switch (status) {
      case 0: return 'badge-warning';
      case 1: return 'badge-success';
      case 2: return 'badge-danger';
      case 3: return 'badge-secondary';
      default: return 'badge-secondary';
    }
  }

  bankName(code: string | null | undefined): string {
    if (!code) return '—';
    const names: Record<string, string> = {
      CIB: 'البنك التجاري الدولي',
      NBE: 'البنك الأهلي المصري',
      MISR: 'بنك مصر',
      QNB: 'QNB الأهلي',
      HSBC: 'HSBC',
      CAE: 'بنك القاهرة',
      AAIB: 'البنك العربي الأفريقي الدولي',
      ADIB: 'بنك أبوظبي الإسلامي',
      ADCB: 'بنك أبوظبي التجاري',
      ENBD: 'بنك الإمارات دبي الوطني',
      SAIB: 'بنك الاستثمار العربي',
      NBK: 'بنك الكويت الوطني',
      BLOM: 'بنك لبنان والمهجر',
      FAB: 'بنك أبوظبي الأول',
      ABC: 'البنك العربي',
      AUB: 'البنك الأهلي المتحد',
      EGB: 'البنك المصري الخليجي',
      HDB: 'بنك التنمية الصناعية',
      ARAB: 'البنك العربي',
      ABRK: 'بنك البركة',
      POST: 'البريد المصري',
      NSB: 'بنك ناصر الاجتماعي',
      SCB: 'ستاندرد تشارترد',
      MASH: 'بنك المشرق',
      NBG: 'البنك الأهلي اليوناني',
      CBE: 'البنك المركزي المصري',
    };
    return names[code] || code;
  }

  loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      budget: this.adminApi.getPayoutBudget().pipe(catchError(() => of(null))),
      preview: this.adminApi.getPayoutPreview().pipe(catchError(() => of(null))),
      accounts: this.adminApi.getPayoutAccounts().pipe(catchError(() => of([]))),
      settings: this.adminApi.getPlatformSettings().pipe(catchError(() => of(null))),
    }).subscribe({
      next: ({ budget, preview, accounts, settings }) => {
        this.budget.set(budget);
        this.preview.set(preview);
        this.accounts.set(accounts);
        if (settings) this.minimumPayoutAmount = settings.minimumPayoutAmount;
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err?.message || 'تعذر تحميل بيانات التحويلات');
        this.loading.set(false);
      },
    });
    this.loadBatches();
  }

  loadBatches(): void {
    this.adminApi.getPayoutBatches(this.batchPage(), 20).subscribe({
      next: (res) => {
        this.batches.set(res.items);
        this.batchTotalCount.set(res.totalCount);
        this.batchTotalPages.set(res.totalPages);
      },
      error: (err) => this.toast.error(err?.message || 'تعذر تحميل الدفعات'),
    });
  }

  onBatchPageChange(page: number): void {
    this.batchPage.set(page);
    this.loadBatches();
  }

  saveMinimum(): void {
    this.adminApi.updatePlatformSettings({ minimumPayoutAmount: this.minimumPayoutAmount }).subscribe({
      next: () => this.toast.success('تم تحديث الحد الأدنى للتحويل'),
      error: (err) => this.toast.error(err?.message || 'تعذر تحديث الحد الأدنى'),
    });
  }

  async createBatch(): Promise<void> {
    const ok = await this.modal.confirm('هل تريد إنشاء دفعة تحويل جديدة للعيادات المؤهلة؟');
    if (!ok) return;
    this.adminApi.createPayoutBatch({ minimumAmount: this.minimumPayoutAmount }).subscribe({
      next: () => {
        this.toast.success('تم إنشاء دفعة التحويل بنجاح');
        this.loadAll();
      },
      error: (err) => this.toast.error(err?.message || 'تعذر إنشاء الدفعة'),
    });
  }

  async batchAction(action: 'approve' | 'execute' | 'cancel' | 'reconcile', b: PayoutBatchDto): Promise<void> {
    const labels = { approve: 'اعتماد', execute: 'تنفيذ', cancel: 'إلغاء', reconcile: 'مطابقة' };
    const ok = await this.modal.confirm(`هل أنت متأكد من ${labels[action]} الدفعة ${b.code}؟`);
    if (!ok) return;

    const obs =
      action === 'approve'
        ? this.adminApi.approvePayoutBatch(b.id)
        : action === 'execute'
          ? this.adminApi.executePayoutBatch(b.id)
          : action === 'cancel'
            ? this.adminApi.cancelPayoutBatch(b.id)
            : this.adminApi.reconcilePayoutBatch(b.id);

    obs.subscribe({
      next: () => {
        this.toast.success(`تم ${labels[action]} الدفعة بنجاح`);
        this.loadAll();
      },
      error: (err) => this.toast.error(err?.message || `تعذر ${labels[action]} الدفعة`),
    });
  }

  async verifyAccount(a: PayoutAccountAdminDto): Promise<void> {
    const ok = await this.modal.confirm(`هل أنت متأكد من توثيق حساب «${a.clinicName}»؟`);
    if (!ok) return;
    this.adminApi.verifyPayoutAccount(a.id).subscribe({
      next: () => {
        this.toast.success('تم توثيق الحساب بنجاح');
        this.loadAll();
      },
      error: (err) => this.toast.error(err?.message || 'تعذر توثيق الحساب'),
    });
  }

  openCredit(a: PayoutAccountAdminDto): void {
    this.creditAmount = 1000;
    this.creditNotes = 'رصيد تجريبي لاختبار التحويل';
    this.creditTarget.set(a);
  }

  confirmCredit(): void {
    const a = this.creditTarget();
    if (!a || this.creditAmount <= 0) return;
    this.crediting.set(true);
    this.adminPayoutService
      .creditClinic({
        clinicId: a.clinicId,
        amount: Number(this.creditAmount),
        notes: this.creditNotes.trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.crediting.set(false);
          this.creditTarget.set(null);
          this.toast.success(`تم إضافة ${res.amount} ${res.currency} لرصيد العيادة بنجاح`);
          this.loadAll();
        },
        error: (err) => {
          this.crediting.set(false);
          this.toast.error(err?.message || 'تعذر إضافة الرصيد للعيادة');
        },
      });
  }

  openReject(a: PayoutAccountAdminDto): void {
    this.rejectReason = '';
    this.rejectTarget.set(a);
  }

  confirmReject(): void {
    const a = this.rejectTarget();
    if (!a) return;
    this.adminApi.rejectPayoutAccount(a.id, this.rejectReason.trim()).subscribe({
      next: () => {
        this.toast.success('تم رفض الحساب');
        this.rejectTarget.set(null);
        this.loadAll();
      },
      error: (err) => this.toast.error(err?.message || 'تعذر رفض الحساب'),
    });
  }
}
