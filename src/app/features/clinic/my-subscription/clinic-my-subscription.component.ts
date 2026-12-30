import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import type {
  PlanDto,
  SubscriptionCancellationQuoteDto,
  SubscriptionDto,
} from '../../../core/models';
import { PlanService } from '../../../core/services/plan.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { RefundDisplay, getCancellationMessage } from '../../../core/utils';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services/modal.service';

@Component({
  selector: 'app-clinic-my-subscription',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, DatePipe, DecimalPipe, SkeletonComponent],
  template: `
    <div class="page-header cm-page-head">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-credit-card"></i>
          </span>
          اشتراكي
        </h2>
        @if (subscription(); as sub) {
          <p class="page-header-subtitle">
            باقتك الحالية {{ currentPlanName() }} — {{ sub.startDate | date: 'yyyy-MM-dd' }} إلى {{ sub.endDate | date: 'yyyy-MM-dd' }}
          </p>
        }
      </div>
      @if (subscription()?.isActive) {
        <div class="page-header-actions">
          <a routerLink="/subscriptions" class="btn btn-outline btn-sm">عرض كل الباقات</a>
        </div>
      }
    </div>

    @if (errorMessage()) {
      <div class="alert alert-warning">
        <p>{{ errorMessage() }}</p>
        <a routerLink="/subscriptions" class="btn btn-primary">عرض الباقات والاشتراك</a>
      </div>
    } @else if (loading()) {
      <div class="empty-state">
        <app-skeleton variant="detail" ariaLabel="جاري تحميل بيانات الاشتراك..." />
      </div>
    } @else if (!subscription()) {
      <div class="subscription-empty-state cm-subs-empty">
        <div class="empty-state-icon cm-subs-empty-icon">
          <i class="bi bi-check-circle-fill text-success"></i>
        </div>
        <h3 class="cm-subs-empty-title">ليس لديك اشتراك نشط</h3>
        <p class="cm-subs-empty-copy">اشترك الآن للاستفادة من جميع ميزات المنصة لإدارة عيادتك بكفاءة.</p>
        <a routerLink="/subscriptions" class="btn btn-primary btn-lg">عرض الباقات والاشتراك</a>
      </div>
    } @else {
      @let sub = subscription()!;
      <div class="subscription-status-card cm-subs-grid">
        <div class="subs-detail-card cm-detail-card">
          <div class="subs-detail-header cm-detail-head">
            <span class="cm-plan-name">{{ currentPlanName() }}</span>
            <span class="badge badge--dot badge-lg" [class]="statusClass(sub.status)">
              {{ statusText(sub.status) }}
            </span>
          </div>

          <div class="subs-detail-body cm-detail-body">
            <div class="subs-detail-row cm-detail-row">
              <span class="subs-detail-label cm-detail-label">الباقة</span>
              <span class="subs-detail-value cm-detail-value">{{ currentPlanName() }}</span>
            </div>
            <div class="subs-detail-row cm-detail-row">
              <span class="subs-detail-label cm-detail-label">المدة</span>
              <span class="subs-detail-value cm-detail-value">{{ sub.period === 0 ? 'شهري' : 'سنوي' }}</span>
            </div>
            <div class="subs-detail-row cm-detail-row">
              <span class="subs-detail-label cm-detail-label">المبلغ</span>
              <span class="subs-detail-value cm-detail-value cm-money">{{ sub.amount | number: '1.0-0' }} ج.م</span>
            </div>
            <div class="subs-detail-row cm-detail-row">
              <span class="subs-detail-label cm-detail-label">تاريخ البداية</span>
              <span class="subs-detail-value cm-detail-value cm-money">{{ sub.startDate | date: 'yyyy-MM-dd' }}</span>
            </div>
            <div class="subs-detail-row cm-detail-row">
              <span class="subs-detail-label cm-detail-label">تاريخ النهاية</span>
              <span class="subs-detail-value cm-detail-value cm-money">{{ sub.endDate | date: 'yyyy-MM-dd' }}</span>
            </div>
            @if (sub.paidAt) {
              <div class="subs-detail-row cm-detail-row">
                <span class="subs-detail-label cm-detail-label">تاريخ الدفع</span>
                <span class="subs-detail-value cm-detail-value cm-money">{{ sub.paidAt | date: 'yyyy-MM-dd' }}</span>
              </div>
            }
            @if (sub.cancelledAt || (sub.refundAmount ?? 0) > 0) {
              <div class="subs-detail-row cm-detail-row">
                <span class="subs-detail-label cm-detail-label">تاريخ الإلغاء</span>
                <span class="subs-detail-value cm-detail-value cm-money">{{ sub.cancelledAt ? (sub.cancelledAt | date: 'yyyy-MM-dd') : '—' }}</span>
              </div>
              <div class="subs-detail-row cm-detail-row">
                <span class="subs-detail-label cm-detail-label">طريقة الإلغاء</span>
                <span class="subs-detail-value cm-detail-value">{{ refundDisplay.sourceText(sub.cancellationSource) }}</span>
              </div>
              <div class="subs-detail-row cm-detail-row">
                <span class="subs-detail-label cm-detail-label">المبلغ المسترد</span>
                <span class="subs-detail-value cm-detail-value cm-money">{{ (sub.refundAmount ?? 0) | number: '1.2-2' }} ج.م</span>
              </div>
              <div class="subs-detail-row cm-detail-row">
                <span class="subs-detail-label cm-detail-label">حالة الاسترداد</span>
                <span class="subs-detail-value cm-detail-value">
                  <span class="badge badge--dot" [class]="refundDisplay.statusClass(sub.refundStatus ?? 0)">
                    {{ refundDisplay.statusText(sub.refundStatus ?? 0) }}
                  </span>
                </span>
              </div>
            }
          </div>

          <div class="subs-detail-footer cm-detail-foot">
            <div class="cm-period-row">
              <span class="cm-period-label">دورة الاشتراك</span>
              <div class="segmented cm-period-segmented" role="radiogroup">
                <button
                  type="button"
                  class="segmented-item"
                  [attr.aria-selected]="selectedPeriod() === 0"
                  (click)="selectedPeriod.set(0)"
                >
                  <span>شهري</span>
                  <span class="cm-period-price cm-money">{{ (currentPlan()?.priceMonthly ?? sub.amount) | number: '1.0-0' }} ج.م</span>
                </button>
                <button
                  type="button"
                  class="segmented-item"
                  [attr.aria-selected]="selectedPeriod() === 1"
                  (click)="selectedPeriod.set(1)"
                >
                  <span>سنوي</span>
                  <span class="cm-period-price cm-money">{{ (currentPlan()?.priceYearly ?? sub.amount) | number: '1.0-0' }} ج.م</span>
                </button>
              </div>
            </div>

            @if (sub.isActive) {
              <button type="button" class="btn btn-danger cm-cancel-btn" (click)="openCancelModal()">
                إلغاء الاشتراك
              </button>
            } @else {
              <div class="renew-alert cm-renew-alert">
                <i class="bi bi-exclamation-circle-fill"></i>
                <span>اشتراكك منتهٍ أو غير نشط. يرجى التجديد للاستمرار في استخدام لوحة التحكم.</span>
              </div>
              <button
                type="button"
                class="btn btn-primary btn-renew cm-renew-btn"
                (click)="openPaymentModal(sub.planId, selectedPeriod(), currentPlanName())"
              >
                <i class="bi bi-arrow-repeat"></i> تجديد الاشتراك — {{ currentPlanName() }}
              </button>
            }
          </div>
        </div>

        <div class="subs-plans-preview cm-plans-col">
          <h4 class="subs-plans-title cm-plans-title">{{ sub.isActive ? 'الباقات المتاحة' : 'اختر باقة للتجديد' }}</h4>
          <div class="subscription-plans cm-plans-list">
            @for (plan of activePlans(); track plan.id) {
              <div
                class="plan-card cm-plan-card"
                [class.cm-plan-card--current]="plan.id === sub.planId"
                [class.cm-plan-card--premium]="plan.sortOrder >= maxSort()"
              >
                <div class="plan-header cm-plan-main">
                  <h3 class="plan-name cm-plan-name">{{ plan.nameAr || plan.name }}</h3>
                  <p class="plan-price cm-plan-price-row">
                    <span class="cm-money">{{ plan.priceMonthly | number: '1.0-0' }} ج.م</span>
                    <span class="cm-plan-tag">شهري</span>
                  </p>
                  <p class="plan-price cm-plan-price-row">
                    <span class="cm-money">{{ plan.priceYearly | number: '1.0-0' }} ج.م</span>
                    <span class="cm-plan-tag">سنوي</span>
                  </p>
                </div>
                <div class="plan-footer cm-plan-cta">
                  @if (sub.isActive) {
                    <span class="plan-current cm-plan-tag">{{ plan.id === sub.planId ? 'الباقة الحالية' : '' }}</span>
                  } @else {
                    <button
                      type="button"
                      class="btn btn-sm cm-plan-cta"
                      [class.btn-primary]="plan.id === sub.planId"
                      [class.btn-secondary]="plan.id !== sub.planId"
                      (click)="openPaymentModal(plan.id, selectedPeriod(), plan.nameAr || plan.name)"
                    >
                      {{ plan.id === sub.planId ? 'تجديد هذه الباقة' : 'اشترك بهذه الباقة' }}
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    }

    <!-- Payment Method Modal -->
    @if (showPaymentModal()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">اختر طريقة الدفع</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closePaymentModal()"></button>
            </div>
            <form [formGroup]="paymentForm" (ngSubmit)="confirmPayment()">
              <div class="modal-body-custom">
                <p class="modal-premium-subtitle">باقة {{ pendingPlanName() }}</p>
                <div class="payment-methods-grid cm-methods">
                  <label class="payment-method-card cm-pay-method" [class.selected]="paymentForm.controls.paymentMethod.value === 'PaymobWallet'">
                    <input type="radio" formControlName="paymentMethod" value="PaymobWallet" />
                    <div class="payment-method-icon payment-method-icon--wallet">
                      <i class="bi bi-wallet2"></i>
                    </div>
                    <div class="payment-method-info">
                      <p class="payment-method-title">محفظة Paymob</p>
                      <p class="payment-method-desc">الدفع عبر المحفظة الإلكترونية</p>
                    </div>
                  </label>
                  <label class="payment-method-card cm-pay-method" [class.selected]="paymentForm.controls.paymentMethod.value === 'PaymobCreditCard'">
                    <input type="radio" formControlName="paymentMethod" value="PaymobCreditCard" />
                    <div class="payment-method-icon payment-method-icon--card">
                      <i class="bi bi-credit-card-2-front"></i>
                    </div>
                    <div class="payment-method-info">
                      <p class="payment-method-title">بطاقة ائتمانية</p>
                      <p class="payment-method-desc">الدفع ببطاقة بنكية عبر Paymob</p>
                    </div>
                  </label>
                </div>

                @if (paymentForm.controls.paymentMethod.value === 'PaymobWallet') {
                  <div class="cm-wallet-box">
                    <label for="subWalletPhoneInput" class="form-label cm-wallet-label">
                      <i class="bi bi-phone"></i> رقم المحفظة (فودافون كاش / اتصالات / أورنج / وي):
                    </label>
                    <input
                      id="subWalletPhoneInput"
                      type="tel"
                      formControlName="walletPhoneNumber"
                      class="form-control cm-money-input"
                      placeholder="01xxxxxxxxx"
                      dir="ltr"
                      maxlength="11"
                    />
                  </div>
                }
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="closePaymentModal()">إلغاء</button>
                <button type="submit" class="btn btn-primary" [disabled]="processing()">
                  {{ processing() ? 'جارٍ التحويل للدفع...' : 'متابعة للدفع' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="closePaymentModal()"></div>
    }

    <!-- Cancel Subscription Modal -->
    @if (showCancelModal() && subscription(); as sub) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">تأكيد إلغاء الاشتراك</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeCancelModal()"></button>
            </div>
            <form [formGroup]="cancelForm" (ngSubmit)="confirmCancel()">
              <div class="modal-body-custom">
                @if (!quote()) {
                  <p class="text-md text-muted mb-4">
                    سيتم إلغاء الاشتراك فوراً. تُحتسب قيمة الأيام المستخدمة ويُرد المبلغ المتبقي عبر قناة الدفع الأصلية.
                  </p>
                } @else if (!quote()!.eligible) {
                  <div class="alert alert-warning mb-4">
                    <p class="mb-0">{{ quote()!.reason || 'هذا الاشتراك غير مؤهل للإلغاء حالياً.' }}</p>
                  </div>
                } @else {
                  @let q = quote()!;
                  <div class="subs-detail-card cm-detail-card cm-quote-card">
                    <div class="subs-detail-body cm-detail-body">
                      <div class="subs-detail-row cm-detail-row">
                        <span class="subs-detail-label cm-detail-label">الباقة</span>
                        <span class="subs-detail-value cm-detail-value">{{ q.planName || sub.planName }}</span>
                      </div>
                      <div class="subs-detail-row cm-detail-row">
                        <span class="subs-detail-label cm-detail-label">الأيام المستخدمة</span>
                        <span class="subs-detail-value cm-detail-value cm-money">{{ q.usedDays }} من {{ q.totalDays }} يوم</span>
                      </div>
                      <div class="subs-detail-row cm-detail-row">
                        <span class="subs-detail-label cm-detail-label">المبلغ المدفوع</span>
                        <span class="subs-detail-value cm-detail-value cm-money">{{ q.amountPaid | number: '1.2-2' }} {{ q.currency }}</span>
                      </div>
                      <div class="subs-detail-row cm-detail-row">
                        <span class="subs-detail-label cm-detail-label">قيمة الأيام المستخدمة</span>
                        <span class="subs-detail-value cm-detail-value cm-money">{{ q.chargeAmount | number: '1.2-2' }} {{ q.currency }}</span>
                      </div>
                      <div class="subs-detail-row cm-detail-row">
                        <span class="subs-detail-label cm-detail-label">المبلغ المسترد</span>
                        <span class="subs-detail-value cm-detail-value cm-money cm-money--lg">{{ q.refundAmount | number: '1.2-2' }} {{ q.currency }}</span>
                      </div>
                    </div>
                  </div>
                  <p class="text-md text-muted">سيتم الاسترداد إلى بطاقتك أو محفظتك عبر Paymob بعد تأكيد الإلغاء.</p>
                }
                <div class="form-group mb-0">
                  <label class="form-label" for="cancelSubReason">سبب الإلغاء (اختياري)</label>
                  <textarea id="cancelSubReason" class="form-textarea" rows="3" maxlength="500" formControlName="reason" placeholder="لماذا تلغي الاشتراك؟"></textarea>
                </div>
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="closeCancelModal()">تراجع</button>
                <button
                  type="submit"
                  class="btn btn-danger"
                  [disabled]="processing() || (quote() !== null && !quote()!.eligible)"
                >
                  {{ processing() ? 'جاري الإلغاء...' : 'تأكيد الإلغاء' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="closeCancelModal()"></div>
    }
  `,
})
export class ClinicMySubscriptionComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly planService = inject(PlanService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);

  readonly refundDisplay = RefundDisplay;

  readonly loading = signal(true);
  readonly processing = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly subscription = signal<SubscriptionDto | null>(null);
  readonly plans = signal<PlanDto[]>([]);
  readonly quote = signal<SubscriptionCancellationQuoteDto | null>(null);
  readonly selectedPeriod = signal(0);

  readonly showPaymentModal = signal(false);
  readonly showCancelModal = signal(false);
  readonly pendingPlanId = signal('');
  readonly pendingPlanName = signal('');

  readonly activePlans = computed(() =>
    this.plans()
      .filter((p) => p.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  );
  readonly maxSort = computed(() => {
    const list = this.activePlans();
    return list.length > 0 ? Math.max(...list.map((p) => p.sortOrder)) : 0;
  });
  readonly currentPlan = computed(() => {
    const sub = this.subscription();
    if (!sub) return null;
    return this.plans().find((p) => p.id === sub.planId) ?? null;
  });
  readonly currentPlanName = computed(
    () => this.currentPlan()?.nameAr || this.subscription()?.planName || '—',
  );

  readonly paymentForm = this.fb.nonNullable.group({
    paymentMethod: ['PaymobWallet', Validators.required],
    walletPhoneNumber: [''],
  });

  readonly cancelForm = this.fb.nonNullable.group({
    reason: [''],
  });

  ngOnInit(): void {
    forkJoin({
      sub: this.subscriptionService.getMySubscription().pipe(catchError(() => of(null))),
      plans: this.planService.getAll().pipe(catchError(() => of([]))),
      quote: this.subscriptionService.getMyCancellationQuote().pipe(catchError(() => of(null))),
    }).subscribe(({ sub, plans, quote }) => {
      this.subscription.set(sub);
      this.plans.set(plans);
      this.quote.set(quote);
      if (sub) {
        this.selectedPeriod.set(sub.period);
      }
      this.loading.set(false);
    });
  }

  openPaymentModal(planId: string, period: number, planName: string): void {
    this.pendingPlanId.set(planId);
    this.selectedPeriod.set(period);
    this.pendingPlanName.set(planName);
    this.showPaymentModal.set(true);
  }

  closePaymentModal(): void {
    this.showPaymentModal.set(false);
  }

  confirmPayment(): void {
    const { paymentMethod, walletPhoneNumber } = this.paymentForm.getRawValue();
    if (paymentMethod === 'PaymobWallet' && !walletPhoneNumber.trim()) {
      this.modalService.error('يرجى إدخال رقم المحفظة الإلكترونية للمتابعة.');
      return;
    }

    this.processing.set(true);
    this.subscriptionService
      .initiatePayment({
        planId: this.pendingPlanId(),
        period: this.selectedPeriod(),
        clinicId: this.authService.clinicId(),
        paymentMethod,
        walletPhoneNumber: walletPhoneNumber.trim() || null,
        returnUrl: typeof window !== 'undefined' ? `${window.location.origin}/payment-result` : undefined,
      })
      .subscribe({
        next: (res) => {
          this.processing.set(false);
          this.showPaymentModal.set(false);
          if (res.paymobRedirectUrl && typeof window !== 'undefined') {
            window.location.href = res.paymobRedirectUrl;
          } else {
            this.modalService.success('تم بدء عملية الدفع بنجاح.');
          }
        },
        error: (err: Error) => {
          this.processing.set(false);
          this.modalService.error(err.message || 'تعذر بدء عملية الدفع');
        },
      });
  }

  openCancelModal(): void {
    this.cancelForm.reset({ reason: '' });
    this.showCancelModal.set(true);
  }

  closeCancelModal(): void {
    this.showCancelModal.set(false);
  }

  confirmCancel(): void {
    const reason = this.cancelForm.getRawValue().reason.trim() || null;
    this.processing.set(true);
    this.subscriptionService.cancelMySubscription(reason).subscribe({
      next: (result) => {
        this.processing.set(false);
        this.showCancelModal.set(false);
        const msg = getCancellationMessage(result);
        this.modalService.success(msg);
        this.authService.setPlanState({ hasActivePlan: false });
        this.authService.logout().subscribe({
          error: () => {
            this.authService.clearSession();
            void this.router.navigate(['/auth/login']);
          },
        });
      },
      error: (err: Error) => {
        this.processing.set(false);
        this.modalService.error(err.message || 'تعذر إلغاء الاشتراك');
      },
    });
  }

  statusText(s: number): string {
    return s === 0 ? 'نشط' : s === 1 ? 'منتهي' : s === 2 ? 'ملغي' : s === 3 ? 'ملغي من الإدارة' : 'غير معروف';
  }

  statusClass(s: number): string {
    return s === 0 ? 'badge-success' : s === 2 ? 'badge-warning' : 'badge-danger';
  }
}
