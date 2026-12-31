import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import type {
  ClinicPayoutAccountDto,
  ClinicPayoutSummaryDto,
  PayoutItemDto,
  PayoutType,
} from '../../../core/models';
import { ClinicPayoutService } from '../../../core/services/clinic-payout.service';
import { SkeletonComponent } from '../../../shared/components';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ModalService } from '../../../shared/services/modal.service';
import { ClinicApiService } from '../services/clinic-api.service';

const BANK_OPTIONS: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'CIB', name: 'البنك التجاري الدولي' },
  { code: 'NBE', name: 'البنك الأهلي المصري' },
  { code: 'MISR', name: 'بنك مصر' },
  { code: 'QNB', name: 'QNB الأهلي' },
  { code: 'HSBC', name: 'HSBC' },
  { code: 'CAE', name: 'بنك القاهرة' },
  { code: 'AAIB', name: 'البنك العربي الأفريقي الدولي' },
  { code: 'ADIB', name: 'بنك أبوظبي الإسلامي' },
  { code: 'ADCB', name: 'بنك أبوظبي التجاري' },
  { code: 'ENBD', name: 'بنك الإمارات دبي الوطني' },
  { code: 'FAB', name: 'بنك أبوظبي الأول' },
  { code: 'SAIB', name: 'بنك الاستثمار العربي' },
  { code: 'NBK', name: 'بنك الكويت الوطني' },
  { code: 'ABC', name: 'البنك العربي' },
  { code: 'AUB', name: 'البنك الأهلي المتحد' },
  { code: 'EGB', name: 'البنك المصري الخليجي' },
  { code: 'HDB', name: 'بنك التنمية الصناعية' },
  { code: 'ABRK', name: 'بنك البركة' },
  { code: 'POST', name: 'البريد المصري' },
  { code: 'MASH', name: 'بنك المشرق' },
];

@Component({
  selector: 'app-clinic-payouts',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe, DecimalPipe, PaginationComponent, SkeletonComponent],
  template: `
    <div class="page-header cm-page-head">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-bank"></i>
          </span>
          مستحقاتي والتحويلات
        </h2>
        <p class="page-header-subtitle">
          يتم تحويل <strong>صافي قيمة الحجوزات فقط</strong> إلى حسابك البنكي بعد خصم رسوم المنصة.
        </p>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger">{{ errorMessage() }}</div>
    }

    <!-- Hero Balance Card -->
    <div class="po-hero">
      <div class="po-hero-main">
        <div class="po-hero-label-row">
          <span class="po-hero-label">الرصيد المتاح للتحويل</span>
          <span class="badge badge--dot" [class]="accountStatusClass(account()?.status ?? summary().accountStatus)">
            {{ accountStatusLabel(account()?.status ?? summary().accountStatus) }}
          </span>
        </div>
        <div class="po-hero-amount" dir="ltr">
          <span>{{ summary().availableBalance | number: '1.2-2' }}</span>
          <small class="po-currency">{{ summary().currency }}</small>
        </div>
        <div class="po-hero-meta">
          <span class="po-min-pill">
            <i class="bi bi-info-circle"></i>
            الحد الأدنى للتحويل:
            <strong dir="ltr">{{ summary().minimumPayoutAmount | number: '1.2-2' }} {{ summary().currency }}</strong>
          </span>
          @if (summary().availableBalance >= summary().minimumPayoutAmount && summary().minimumPayoutAmount > 0) {
            <span class="po-status-ok"><i class="bi bi-check-circle-fill"></i> مؤهل للتحويل</span>
          } @else {
            <span class="po-status-muted">أقل من الحد الأدنى الحالي</span>
          }
        </div>
      </div>

      <div class="po-hero-actions">
        <button type="button" class="btn btn-outline btn-sm" (click)="openAccountEditor()">
          <i class="bi bi-credit-card"></i>
          {{ account() ? 'تحديث بيانات الحساب' : 'إضافة حساب بنكي' }}
        </button>
      </div>
    </div>

    <!-- KPI Summary Grid -->
    <div class="po-stats">
      <div class="po-stat po-stat--amber">
        <div class="po-stat-icon icon-wrapper icon-wrapper--amber"><i class="bi bi-clock-history"></i></div>
        <div class="po-stat-body">
          <span class="po-stat-label">قيد فترة السماح</span>
          <span class="po-stat-value" dir="ltr">
            {{ summary().pendingBalance | number: '1.2-2' }}
            <small>{{ summary().currency }}</small>
          </span>
        </div>
      </div>
      <div class="po-stat po-stat--primary">
        <div class="po-stat-icon icon-wrapper icon-wrapper--primary"><i class="bi bi-shield-lock"></i></div>
        <div class="po-stat-body">
          <span class="po-stat-label">محجوز قيد التنفيذ</span>
          <span class="po-stat-value" dir="ltr">
            {{ summary().reservedBalance | number: '1.2-2' }}
            <small>{{ summary().currency }}</small>
          </span>
        </div>
      </div>
      <div class="po-stat po-stat--brass">
        <div class="po-stat-icon icon-wrapper icon-wrapper--brass"><i class="bi bi-cash-stack"></i></div>
        <div class="po-stat-body">
          <span class="po-stat-label">إجمالي ما تم تحويله</span>
          <span class="po-stat-value" dir="ltr">
            {{ summary().paidTotal | number: '1.2-2' }}
            <small>{{ summary().currency }}</small>
          </span>
        </div>
      </div>
      <div class="po-stat po-stat--blue">
        <div class="po-stat-icon icon-wrapper icon-wrapper--blue"><i class="bi bi-journal-text"></i></div>
        <div class="po-stat-body">
          <span class="po-stat-label">دفعات التحويل</span>
          <span class="po-stat-value" dir="ltr">{{ totalHistoryCount() | number: '1.0-0' }}</span>
        </div>
      </div>
    </div>

    <!-- Navigation Tabs (Eliminates vertical scroll) -->
    <div class="d-flex flex-wrap gap-2 mb-4 border-bottom pb-2" role="tablist">
      <button
        type="button"
        class="btn btn-sm"
        [class.btn-primary]="activeTab() === 'request'"
        [class.btn-ghost]="activeTab() !== 'request'"
        (click)="activeTab.set('request')"
      >
        <i class="bi bi-lightning-charge me-1"></i>
        طلب صرف الأرباح
      </button>
      <button
        type="button"
        class="btn btn-sm"
        [class.btn-primary]="activeTab() === 'bank'"
        [class.btn-ghost]="activeTab() !== 'bank'"
        (click)="activeTab.set('bank')"
      >
        <i class="bi bi-bank2 me-1"></i>
        الحساب البنكي
      </button>
      <button
        type="button"
        class="btn btn-sm"
        [class.btn-primary]="activeTab() === 'history'"
        [class.btn-ghost]="activeTab() !== 'history'"
        (click)="activeTab.set('history')"
      >
        <i class="bi bi-journal-text me-1"></i>
        سجل التحويلات ({{ totalHistoryCount() }})
      </button>
    </div>

    <!-- Request Payout Card -->
    @if (activeTab() === 'request') {
    <div class="detail-card settings-card cm-card po-bank-card" style="margin-bottom: var(--space-5);">
      <div class="cm-card-head">
        <div>
          <h5 class="cm-card-title"><i class="bi bi-lightning-charge"></i> طلب صرف الأرباح</h5>
          <p class="po-card-sub">اختر التحويل العادي (خلال 24 ساعة مجاناً) أو التحويل الفوري مقابل 170 ج + 5% رسوم.</p>
        </div>
        <span class="badge badge--dot" [class]="summary().isPayoutEnabled ? 'badge-success' : 'badge-secondary'">
          {{ summary().isPayoutEnabled ? 'الحساب جاهز للسحب' : 'يتطلب حساب معتمد' }}
        </span>
      </div>

      <form [formGroup]="payoutRequestForm" (ngSubmit)="submitPayoutRequest()" class="po-form-shell" novalidate>
        <div class="po-form-grid">
          <div class="form-group po-field po-field--half">
            <label class="form-label" for="poRequestAmount">المبلغ المطلوب ({{ summary().currency }}) <span class="po-req">*</span></label>
            <input
              id="poRequestAmount"
              type="number"
              class="form-input cm-money-input"
              formControlName="amount"
              dir="ltr"
              min="1"
              step="1"
              placeholder="مثال: 1000"
            />
          </div>

          <div class="form-group po-field po-field--half">
            <label class="form-label" for="poPayoutType">نوع التحويل <span class="po-req">*</span></label>
            <select id="poPayoutType" class="form-select" formControlName="payoutType">
              <option [ngValue]="0">تحويل عادي (بعد 24 ساعة — مجاناً)</option>
              <option [ngValue]="1">تحويل فوري Instant (رسوم 170 ج + 5%)</option>
            </select>
          </div>
        </div>

        <div class="cm-bank-grid po-bank-grid" style="margin-top: var(--space-4);">
          <div class="cm-bank-item">
            <span class="cm-bank-label">المبلغ المطلوب</span>
            <span class="cm-bank-value cm-money" dir="ltr">{{ requestAmount() | number: '1.2-2' }} {{ summary().currency }}</span>
          </div>
          <div class="cm-bank-item">
            <span class="cm-bank-label">رسوم التحويل</span>
            <span class="cm-bank-value cm-money" dir="ltr">{{ requestFee() | number: '1.2-2' }} {{ summary().currency }}</span>
          </div>
          <div class="cm-bank-item">
            <span class="cm-bank-label">صافي المبلغ المستلم</span>
            <span class="cm-bank-value cm-money" dir="ltr" style="color: var(--clr-primary);">{{ requestNet() | number: '1.2-2' }} {{ summary().currency }}</span>
          </div>
        </div>

        <div class="po-form-actions">
          <button type="submit" class="btn btn-primary" [disabled]="requesting() || !summary().isPayoutEnabled || requestNet() <= 0">
            <i class="bi bi-send-check"></i>
            {{ requesting() ? 'جاري إرسال الطلب...' : 'تأكيد طلب الصرف' }}
          </button>
        </div>
      </form>
    </div>
    }

    <!-- Unified Bank Account Card -->
    @if (activeTab() === 'bank') {
    <div id="payoutAccountSection" class="detail-card settings-card cm-card po-bank-card">
      <div class="cm-card-head">
        <div>
          <h5 class="cm-card-title"><i class="bi bi-bank2"></i> الحساب البنكي للتحويل</h5>
          @if (account()?.verifiedAt) {
            <p class="po-card-sub">تم اعتماد الحساب بتاريخ {{ account()!.verifiedAt | date: 'yyyy-MM-dd' }}</p>
          }
        </div>
        <div class="po-head-actions">
          <span class="badge badge--dot" [class]="accountStatusClass(account()?.status ?? summary().accountStatus)">
            {{ accountStatusLabel(account()?.status ?? summary().accountStatus) }}
          </span>
          @if (account()) {
            <button type="button" class="btn btn-outline btn-sm" (click)="showAccountForm.set(!showAccountForm())">
              <i class="bi" [class.bi-pencil-square]="!showAccountForm()" [class.bi-x-lg]="showAccountForm()"></i>
              {{ showAccountForm() ? 'إلغاء' : 'تعديل البيانات' }}
            </button>
          }
        </div>
      </div>

      @if (!account()) {
        <p class="cm-note">لم يتم تسجيل حساب بنكي بعد. أدخل بيانات الحساب ليتم اعتماده من الإدارة قبل بدء التحويلات.</p>
      } @else {
        @let acc = account()!;
        <div class="cm-bank-grid po-bank-grid">
          <div class="cm-bank-item">
            <span class="cm-bank-label">اسم صاحب الحساب</span>
            <span class="cm-bank-value">{{ acc.holderName }}</span>
          </div>
          <div class="cm-bank-item">
            <span class="cm-bank-label">البنك</span>
            <span class="cm-bank-value">{{ bankName(acc.bankCode) }} <span class="cm-id">{{ acc.bankCode }}</span></span>
          </div>
          <div class="cm-bank-item">
            <span class="cm-bank-label">رقم الحساب</span>
            <span class="cm-bank-value cm-money" dir="ltr">{{ acc.maskedAccountNumber }}</span>
          </div>
          <div class="cm-bank-item">
            <span class="cm-bank-label">الرقم القومي</span>
            <span class="cm-bank-value cm-money" dir="ltr">{{ acc.maskedNationalId }}</span>
          </div>
          <div class="cm-bank-item">
            <span class="cm-bank-label">نوع التحويل</span>
            <span class="cm-bank-value">{{ transactionTypeLabel(acc.bankTransactionType) }}</span>
          </div>
        </div>

        @if (acc.status === 2 && acc.rejectionReason) {
          <p class="field-error po-reject-note">سبب الرفض: {{ acc.rejectionReason }}</p>
        }
      }

      @if (showAccountForm() || !account()) {
        <div class="po-form-divider">
          <h6 class="po-form-title">
            <i class="bi bi-pencil-square"></i>
            {{ account() ? 'تحديث بيانات الحساب البنكي' : 'إضافة حساب بنكي جديد' }}
          </h6>
          <form id="payoutAccountForm" [formGroup]="accountForm" (ngSubmit)="saveAccount()" class="po-form-shell" novalidate>
            <div class="po-form-grid">
              <div class="form-group po-field po-field--half">
                <label class="form-label" for="poHolderName">اسم صاحب الحساب <span class="po-req" aria-hidden="true">*</span></label>
                <input
                  id="poHolderName"
                  type="text"
                  class="form-input"
                  formControlName="holderName"
                  placeholder="الاسم كما هو مسجل في البنك"
                  [class.is-invalid]="accountForm.controls.holderName.touched && accountForm.controls.holderName.invalid"
                />
                @if (accountForm.controls.holderName.touched && accountForm.controls.holderName.hasError('required')) {
                  <span class="field-error">يرجى إدخال اسم صاحب الحساب</span>
                }
              </div>
              <div class="form-group po-field po-field--half">
                <label class="form-label" for="poNationalId">الرقم القومي (14 رقم) <span class="po-req" aria-hidden="true">*</span></label>
                <input
                  id="poNationalId"
                  type="text"
                  inputmode="numeric"
                  class="form-input cm-money-input"
                  formControlName="nationalId"
                  maxlength="14"
                  dir="ltr"
                  placeholder="29901011234567"
                  [class.is-invalid]="accountForm.controls.nationalId.touched && accountForm.controls.nationalId.invalid"
                />
                @if (accountForm.controls.nationalId.touched && accountForm.controls.nationalId.invalid) {
                  <span class="field-error">يجب إدخال الرقم القومي مكوناً من 14 رقماً</span>
                }
              </div>
              <div class="form-group po-field po-field--third">
                <label class="form-label" for="poBankCode">البنك <span class="po-req" aria-hidden="true">*</span></label>
                <select
                  id="poBankCode"
                  class="form-select"
                  formControlName="bankCode"
                  [class.is-invalid]="accountForm.controls.bankCode.touched && accountForm.controls.bankCode.invalid"
                >
                  <option value="">اختر البنك</option>
                  @for (b of banks; track b.code) {
                    <option [value]="b.code">{{ b.name }} ({{ b.code }})</option>
                  }
                </select>
                @if (accountForm.controls.bankCode.touched && accountForm.controls.bankCode.hasError('required')) {
                  <span class="field-error">يرجى اختيار البنك</span>
                }
              </div>
              <div class="form-group po-field po-field--third">
                <label class="form-label" for="poAccountNumber">رقم الحساب / IBAN <span class="po-req" aria-hidden="true">*</span></label>
                <input
                  id="poAccountNumber"
                  type="text"
                  class="form-input cm-money-input"
                  formControlName="accountNumber"
                  dir="ltr"
                  placeholder="EG00 0000 0000 0000 0000 0000 0000"
                  [class.is-invalid]="accountForm.controls.accountNumber.touched && accountForm.controls.accountNumber.invalid"
                />
                @if (accountForm.controls.accountNumber.touched && accountForm.controls.accountNumber.hasError('required')) {
                  <span class="field-error">يرجى إدخال رقم الحساب أو IBAN</span>
                }
              </div>
              <div class="form-group po-field po-field--third">
                <label class="form-label" for="poTxType">نوع التحويل</label>
                <select id="poTxType" class="form-select" formControlName="bankTransactionType">
                  <option value="cash_transfer">تحويل نقدي</option>
                  <option value="salary">تحويل راتب</option>
                  <option value="credit_card">بطاقة ائتمان</option>
                  <option value="prepaid_card">بطاقة مسبقة الدفع</option>
                </select>
              </div>
            </div>
            <div class="po-form-actions">
              <button type="submit" class="btn btn-primary" [disabled]="saving()">
                <i class="bi bi-check2"></i>
                {{ saving() ? 'جاري الحفظ...' : 'حفظ بيانات الحساب' }}
              </button>
              @if (account()) {
                <button type="button" class="btn btn-outline" (click)="showAccountForm.set(false)">
                  إلغاء
                </button>
              }
            </div>
          </form>
        </div>
      }
    </div>
    }

    <!-- History Table -->
    @if (activeTab() === 'history') {
    <div class="table-card cm-list-card">
      <div class="table-card-header cm-ledger-head flex-wrap gap-2">
        <h3 class="table-card-title">سجل التحويلات</h3>
        <div class="d-flex align-items-center gap-2">
          <select class="form-select form-select-sm" style="width: auto; min-width: 150px;" [value]="historyStatusFilter()" (change)="historyStatusFilter.set($any($event.target).value)">
            <option value="all">كل الحالات</option>
            <option value="0">بانتظار الإرسال</option>
            <option value="1">قيد التنفيذ</option>
            <option value="2">تم الصرف</option>
            <option value="3">فشل</option>
            <option value="4">ملغي</option>
          </select>
          <span class="badge badge-info">{{ filteredHistory().length }} دفعة</span>
        </div>
      </div>
      <div class="table-responsive">
        <table class="custom-table cm-ledger">
          <thead>
            <tr>
              <th>رقم الدفعة</th>
              <th>البنك / الحساب</th>
              <th>المبلغ</th>
              <th>الحالة</th>
              <th>تاريخ الصرف</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="5" class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="5" ariaLabel="جاري تحميل سجل التحويلات..." /></td>
              </tr>
            } @else if (filteredHistory().length === 0) {
              <tr>
                <td colspan="5" class="table-empty cm-empty-row">لا توجد تحويلات مطابقة للفلتر المحدد</td>
              </tr>
            } @else {
              @for (item of filteredHistory(); track item.id) {
                <tr>
                  <td class="cm-money">{{ item.batchCode || '—' }}</td>
                  <td>{{ bankName(item.bankCode) }} — <span class="cm-money" dir="ltr">{{ item.maskedAccountNumber }}</span></td>
                  <td class="cm-money" dir="ltr">{{ item.amount | number: '1.2-2' }} {{ item.currency }}</td>
                  <td><span class="badge badge--dot" [class]="itemStatusClass(item.status)">{{ itemStatusLabel(item.status) }}</span></td>
                  <td class="cm-money" dir="ltr">{{ item.settledAt ? (item.settledAt | date: 'yyyy-MM-dd') : (item.sentAt ? (item.sentAt | date: 'yyyy-MM-dd') : '—') }}</td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
      <app-pagination
        [totalCount]="totalHistoryCount()"
        [pageNumber]="pageNumber()"
        [pageSize]="pageSize()"
        [totalPages]="totalPages()"
        (pageChange)="onPageChange($event)"
      />
    </div>
    }
  `,
  styles: [`
    .po-hero {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-5);
      flex-wrap: wrap;
      padding: var(--space-5) var(--space-6);
      margin-bottom: var(--space-5);
      border-radius: var(--radius-lg);
      border: 1px solid var(--clr-border-subtle);
      background: linear-gradient(135deg, rgba(13, 95, 78, 0.06) 0%, var(--clr-surface) 55%, rgba(196, 154, 69, 0.08) 100%);
      box-shadow: var(--shadow-sm);
    }

    .po-hero-main {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .po-hero-label-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .po-hero-label {
      font-size: var(--fs-sm);
      font-weight: var(--fw-semibold);
      color: var(--clr-text-secondary);
    }

    .po-hero-amount {
      display: inline-flex;
      align-items: baseline;
      gap: var(--space-2);
      font-size: clamp(1.75rem, 3vw, 2.25rem);
      font-weight: 800;
      line-height: 1.15;
      color: var(--clr-primary-dark, #0a4a3d);
      font-variant-numeric: tabular-nums;
      width: fit-content;
    }

    .po-currency {
      font-size: var(--fs-sm);
      font-weight: var(--fw-semibold);
      color: var(--clr-text-muted);
      letter-spacing: 0.04em;
    }

    .po-hero-meta {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      font-size: var(--fs-xs, 0.8125rem);
    }

    .po-min-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: var(--radius-pill);
      background: var(--clr-surface);
      border: 1px solid var(--clr-border-subtle);
      color: var(--clr-text-secondary);
    }

    .po-status-ok {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: var(--clr-primary);
      font-weight: var(--fw-semibold);
    }

    .po-status-muted {
      color: var(--clr-text-muted);
    }

    .po-hero-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .po-stats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--space-4);
      margin-bottom: var(--space-5);
    }

    .po-stat {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-4);
      border-radius: var(--radius-md);
      background: var(--clr-surface);
      border: 1px solid var(--clr-border-subtle);
      box-shadow: var(--shadow-xs, var(--shadow-sm));
    }

    .po-stat-icon {
      flex-shrink: 0;
    }

    .po-stat-body {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .po-stat-label {
      font-size: var(--fs-xs, 0.8125rem);
      color: var(--clr-text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .po-stat-value {
      display: inline-flex;
      align-items: baseline;
      gap: 5px;
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--clr-text-primary);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .po-stat-value small {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--clr-text-muted);
    }

    .po-card-sub {
      margin: 4px 0 0;
      font-size: var(--fs-xs, 0.8125rem);
      color: var(--clr-text-muted);
    }

    .po-head-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .po-bank-grid {
      margin-top: var(--space-3);
    }

    .po-reject-note {
      margin-top: var(--space-3);
    }

    .po-form-divider {
      margin-top: var(--space-5);
      padding-top: var(--space-5);
      border-top: 1px solid var(--clr-border-subtle);
    }

    .po-form-title {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--fs-sm);
      font-weight: var(--fw-bold, 700);
      margin-bottom: var(--space-4);
      color: var(--clr-text-primary);
    }

    .po-form-shell {
      width: 100%;
    }

    .po-form-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: var(--space-4);
      align-items: start;
    }

    .po-field {
      margin-bottom: 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .po-field--half {
      grid-column: span 3;
    }

    .po-field--third {
      grid-column: span 2;
    }

    .po-field .form-label {
      margin-bottom: 0;
      font-weight: var(--fw-semibold);
      color: var(--clr-text-primary);
    }

    .po-req {
      color: var(--clr-danger, #dc2626);
      margin-inline-start: 2px;
    }

    .po-field .form-input,
    .po-field .form-select {
      width: 100%;
      min-width: 0;
    }

    .po-field .field-error {
      margin: 0;
      font-size: var(--fs-xs, 0.78rem);
      line-height: 1.4;
    }

    .po-form-actions {
      display: flex;
      align-items: center;
      justify-content: flex-start;
      gap: var(--space-3);
      flex-wrap: wrap;
      margin-top: var(--space-5);
      padding-top: var(--space-4);
      border-top: 1px solid var(--clr-border-subtle);
    }

    @media (max-width: 1100px) {
      .po-stats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .po-field--third {
        grid-column: span 3;
      }

      .po-field--third:last-child {
        grid-column: span 6;
      }
    }

    @media (max-width: 768px) {
      .po-form-grid {
        grid-template-columns: 1fr;
        gap: var(--space-3);
      }

      .po-field--half,
      .po-field--third,
      .po-field--third:last-child {
        grid-column: span 1;
      }

      .po-form-actions {
        flex-direction: column;
        align-items: stretch;
      }

      .po-form-actions .btn {
        width: 100%;
        justify-content: center;
      }
    }

    @media (max-width: 600px) {
      .po-stats {
        grid-template-columns: 1fr;
      }

      .po-hero {
        padding: var(--space-4);
      }

      .po-hero-actions,
      .po-hero-actions .btn {
        width: 100%;
        justify-content: center;
      }
    }
  `],
})
export class ClinicPayoutsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clinicApi = inject(ClinicApiService);
  private readonly clinicPayoutService = inject(ClinicPayoutService);
  private readonly modalService = inject(ModalService);

  readonly banks = BANK_OPTIONS;
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly requesting = signal(false);
  readonly activeTab = signal<'request' | 'bank' | 'history'>('request');
  readonly historyStatusFilter = signal<string>('all');
  readonly showAccountForm = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly account = signal<ClinicPayoutAccountDto | null>(null);
  readonly summary = signal<ClinicPayoutSummaryDto>({
    availableBalance: 0,
    pendingBalance: 0,
    reservedBalance: 0,
    paidTotal: 0,
    currency: 'EGP',
    minimumPayoutAmount: 0,
    accountStatus: null,
    isPayoutEnabled: false,
  });
  readonly history = signal<PayoutItemDto[]>([]);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly totalHistoryCount = signal(0);
  readonly totalPages = signal(0);

  readonly accountForm = this.fb.nonNullable.group({
    holderName: ['', Validators.required],
    nationalId: ['', [Validators.required, Validators.pattern(/^\d{14}$/)]],
    bankCode: ['', Validators.required],
    accountNumber: ['', Validators.required],
    bankTransactionType: ['cash_transfer'],
  });

  readonly payoutRequestForm = this.fb.nonNullable.group({
    amount: [0, [Validators.required, Validators.min(1)]],
    payoutType: [0 as PayoutType, Validators.required],
  });

  requestAmount(): number {
    return Number(this.payoutRequestForm.controls.amount.value) || 0;
  }

  requestFee(): number {
    const amount = this.requestAmount();
    const type = Number(this.payoutRequestForm.controls.payoutType.value);
    if (amount <= 0 || type !== 1) return 0;
    return Math.round((170 + amount * 0.05) * 100) / 100;
  }

  requestNet(): number {
    return Math.max(0, Math.round((this.requestAmount() - this.requestFee()) * 100) / 100);
  }

  submitPayoutRequest(): void {
    const amount = this.requestAmount();
    const payoutType = Number(this.payoutRequestForm.controls.payoutType.value) as PayoutType;

    if (!this.summary().isPayoutEnabled) {
      this.modalService.error('يجب اعتماد الحساب البنكي أولاً قبل طلب الصرف.');
      return;
    }
    if (amount <= 0 || this.requestNet() <= 0) {
      this.modalService.error('يرجى إدخال مبلغ صحيح بحيث يكون الصافي أكبر من صفر.');
      return;
    }

    this.requesting.set(true);
    this.clinicPayoutService.requestPayout({ amount, payoutType }).subscribe({
      next: (res) => {
        this.requesting.set(false);
        this.modalService.success(`تم إرسال طلب الصرف (${res.batchCode}) بنجاح. الصافي: ${res.netAmount.toFixed(2)} ${res.currency}`);
        this.loadAll();
      },
      error: (err: Error) => {
        this.requesting.set(false);
        this.modalService.error(err.message || 'تعذر إرسال طلب الصرف.');
      },
    });
  }

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      summary: this.clinicApi.getPayoutSummary().pipe(
        catchError((err: Error) => {
          this.errorMessage.set(err.message || 'تعذر تحميل ملخص المستحقات');
          return of(this.summary());
        }),
      ),
      account: this.clinicApi.getPayoutAccount(),
      history: this.clinicApi.getPayoutHistory(this.pageNumber(), this.pageSize()).pipe(
        catchError(() => of({ items: [], pageNumber: 1, pageSize: 20, totalPages: 0, totalCount: 0 })),
      ),
    }).subscribe(({ summary, account, history }) => {
      this.summary.set(summary);
      this.account.set(account);
      if (account) {
        this.accountForm.patchValue({
          holderName: account.holderName || '',
          bankCode: account.bankCode || '',
          bankTransactionType: account.bankTransactionType || 'cash_transfer',
        });
      }
      this.history.set(history.items);
      this.totalHistoryCount.set(history.totalCount);
      this.totalPages.set(history.totalPages);
      this.loading.set(false);
    });
  }

  openAccountEditor(): void {
    this.activeTab.set('bank');
    this.showAccountForm.set(true);
    setTimeout(() => {
      document.getElementById('payoutAccountSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  filteredHistory(): PayoutItemDto[] {
    const f = this.historyStatusFilter();
    const list = this.history();
    if (f === 'all') return list;
    return list.filter((item) => String(item.status) === f);
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.clinicApi.getPayoutHistory(page, this.pageSize()).subscribe({
      next: (res) => {
        this.history.set(res.items);
        this.totalHistoryCount.set(res.totalCount);
        this.totalPages.set(res.totalPages);
      },
    });
  }

  saveAccount(): void {
    if (this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      this.modalService.error('يرجى إدخال اسم صاحب الحساب، الرقم القومي (14 رقم)، البنك، ورقم الحساب.');
      return;
    }

    const raw = this.accountForm.getRawValue();
    this.saving.set(true);
    this.clinicApi
      .savePayoutAccount({
        holderName: raw.holderName.trim(),
        nationalId: raw.nationalId.trim(),
        bankCode: raw.bankCode,
        accountNumber: raw.accountNumber.trim(),
        bankTransactionType: raw.bankTransactionType,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.account.set(updated);
          this.showAccountForm.set(false);
          this.modalService.success('تم حفظ بيانات الحساب البنكي بنجاح وإرسالها للاعتماد.');
          this.loadAll();
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.modalService.error(err.message || 'تعذر حفظ بيانات الحساب البنكي');
        },
      });
  }

  itemStatusLabel(s: number): string {
    return s === 0 ? 'بانتظار الإرسال' : s === 1 ? 'أُرسل إلى بايمن' : s === 2 ? 'تم الصرف' : s === 3 ? 'فشل' : s === 4 ? 'ملغي' : 'غير معروفة';
  }

  itemStatusClass(s: number): string {
    return s === 1 ? 'badge-primary' : s === 2 ? 'badge-success' : s === 3 ? 'badge-danger' : 'badge-secondary';
  }

  accountStatusLabel(s: number | null | undefined): string {
    return s === 0 ? 'بانتظار اعتماد الإدارة' : s === 1 ? 'معتمد' : s === 2 ? 'مرفوض' : s === 3 ? 'موقوف' : 'لا يوجد حساب بنكي';
  }

  accountStatusClass(s: number | null | undefined): string {
    return s === 0 ? 'badge-warning' : s === 1 ? 'badge-success' : s === 2 ? 'badge-danger' : 'badge-secondary';
  }

  transactionTypeLabel(t: string | null | undefined): string {
    return t === 'salary' ? 'تحويل راتب' : t === 'credit_card' ? 'بطاقة ائتمان' : t === 'prepaid_card' ? 'بطاقة مسبقة الدفع' : 'تحويل نقدي';
  }

  bankName(code: string): string {
    return BANK_OPTIONS.find((b) => b.code === code)?.name ?? code;
  }
}
