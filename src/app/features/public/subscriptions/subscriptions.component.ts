import { Component, OnInit, ViewEncapsulation, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ParsedPlanDto, PlanService } from '../../../core/services/plan.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services/modal.service';

@Component({
  selector: 'app-subscriptions',
  standalone: true,
  imports: [RouterLink, DecimalPipe, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/public-plans.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <section class="subscription-hero">
      <div class="container text-center">
        <span class="hero-eyebrow">باقات تشغيل العيادات</span>
        <h1 class="text-h1">اختر الباقة المناسبة لعيادتك</h1>
        <p class="subscription-hero-desc">
          خطط مرنة مصممة لتناسب العيادات الفردية والمراكز الطبية المتعددة مع تفعيل فوري ودعم متواصل.
        </p>
      </div>
    </section>

    <section class="subscription-section">
      <div class="container">
        @if (errorMessage()) {
          <div class="alert alert-danger mb-4" role="alert">{{ errorMessage() }}</div>
        }

        @if (loading()) {
          <app-skeleton variant="card" [count]="3" ariaLabel="جارٍ تحميل الباقات..." />
        } @else if (plans().length === 0) {
          <div class="plans-empty text-center py-5">
            <h3 class="text-h3 mb-2">لا توجد باقات متاحة حالياً</h3>
            <p class="text-muted mb-4">يرجى المحاولة لاحقاً أو التواصل مع إدارة منصة Doctory.</p>
          </div>
        } @else {
          <div class="subscription-plans">
            @for (plan of plans(); track plan.id) {
              <div class="plan-card" [class.plan-premium]="plan.sortOrder === 2">
                @if (plan.sortOrder === 2) {
                  <span class="plan-badge">الأكثر شيوعاً</span>
                }
                <div class="plan-header">
                  <h3 class="plan-name">{{ plan.nameAr || plan.name }}</h3>
                  <p class="plan-desc">{{ plan.descriptionAr || plan.description }}</p>
                  <p class="plan-price">
                    <span>{{ plan.priceMonthly | number: '1.0-0' }}</span>
                    <span class="plan-currency">ج.م</span>
                  </p>
                  <p class="plan-period-label">
                    <span>شهرياً</span>
                  </p>
                </div>

                <div class="plan-body">
                  <div class="plan-limits">
                    <span>{{ plan.maxDoctors ? 'حتى ' + plan.maxDoctors + ' أطباء' : 'أطباء غير محدودين' }}</span>
                    <span>{{ plan.maxStaff ? 'حتى ' + plan.maxStaff + ' موظفين' : 'موظفون غير محدودين' }}</span>
                  </div>

                  @if (plan.featureKeys.length > 0) {
                    <ul class="plan-features">
                      @for (feature of plan.featureKeys; track feature) {
                        <li>
                          <i class="bi bi-check2 text-success" aria-hidden="true"></i>
                          <span>{{ featureLabel(feature) }}</span>
                        </li>
                      }
                    </ul>
                  }
                </div>

                <div class="plan-footer">
                  <button
                    type="button"
                    class="btn btn-primary btn-lg plan-cta-full"
                    [disabled]="subscribingId() === plan.id"
                    (click)="subscribe(plan)"
                  >
                    {{ subscribingId() === plan.id ? 'جاري التحويل...' : 'اشترك في الباقة' }}
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </section>

    @if (pendingPlan(); as plan) {
      <div class="modal-backdrop fade show" (click)="pendingPlan.set(null)"></div>
      <div class="modal fade show d-block" tabindex="-1" aria-modal="true" role="dialog">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-custom modal-subscribe-card">
            <div class="modal-card-accent-bar"></div>
            <button
              type="button"
              class="modal-close-corner"
              aria-label="إغلاق"
              (click)="pendingPlan.set(null)"
            >
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
            <div class="modal-subscribe-body text-center">
              <div class="modal-premium-icon-box">
                <i class="bi bi-hospital" aria-hidden="true"></i>
              </div>
              <h3 class="modal-premium-title">ابدأ الاشتراك في الباقة</h3>
              <p class="modal-premium-subtitle">
                للاشتراك في باقة <strong>{{ plan.nameAr || plan.name }}</strong>، يرجى تسجيل عيادتك أو تسجيل الدخول بحسابك الحالي.
              </p>
              <div class="modal-plan-summary">
                <div class="plan-summary-info">
                  <span class="plan-summary-tag">الباقة المحددة</span>
                  <h4 class="plan-summary-name">{{ plan.nameAr || plan.name }}</h4>
                </div>
                <div class="plan-summary-pricing">
                  <span class="plan-summary-price-num">{{ plan.priceMonthly | number: '1.0-0' }}</span>
                  <span class="plan-summary-price-curr">ج.م</span>
                </div>
              </div>
              <div class="modal-action-stack">
                <a
                  routerLink="/clinic-register"
                  [queryParams]="{ planId: plan.id }"
                  class="btn btn-primary"
                  (click)="pendingPlan.set(null)"
                >
                  <i class="bi bi-building-add" aria-hidden="true"></i>
                  إنشاء حساب عيادة جديد
                </a>
                <a
                  routerLink="/auth/login"
                  [queryParams]="{ returnUrl: '/clinic/my-subscription' }"
                  class="btn btn-outline-primary"
                  (click)="pendingPlan.set(null)"
                >
                  <i class="bi bi-box-arrow-in-left" aria-hidden="true"></i>
                  تسجيل الدخول للمتابعة
                </a>
                <button
                  type="button"
                  class="btn-modal-dismiss-link"
                  (click)="pendingPlan.set(null)"
                >
                  إلغاء والمتابعة كتصفح
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class SubscriptionsComponent implements OnInit {
  private readonly planService = inject(PlanService);
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly plans = signal<ParsedPlanDto[]>([]);
  readonly pendingPlan = signal<ParsedPlanDto | null>(null);
  readonly subscribingId = signal<string | null>(null);

  private readonly featureLabels: Record<string, string> = {
    // PascalCase keys
    ManageAppointments: 'إدارة المواعيد والجدولة',
    ManagePatientRecords: 'السجل الطبي الإلكتروني للمرضى',
    BasicReports: 'تقارير تشغيلية أساسية',
    AdvancedReports: 'تقارير وإحصائيات متقدمة',
    OnlineBooking: 'الحجز الإلكتروني عبر التطبيق',
    ManageStaff: 'إدارة الموظفين والاستقبال',
    ManageDoctors: 'إدارة الأطباء والجداول',
    MarketingTools: 'أدوات التسويق والإعلانات',
    PrioritySupport: 'دعم فني ذو أولوية',
    // snake_case keys from backend
    appointments: 'إدارة المواعيد والجدولة',
    patient_records: 'السجل الطبي الإلكتروني للمرضى',
    basic_reports: 'تقارير تشغيلية أساسية',
    advanced_reports: 'تقارير وإحصائيات متقدمة',
    online_booking: 'الحجز الإلكتروني عبر التطبيق',
    staff_management: 'إدارة الموظفين والاستقبال',
    doctor_management: 'إدارة الأطباء والجداول',
    marketing_tools: 'أدوات التسويق والإعلانات',
    priority_support: 'دعم فني ذو أولوية',
  };

  ngOnInit(): void {
    this.planService.getAllParsed().subscribe({
      next: (list) => {
        this.plans.set(list);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(
          err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل الباقات.',
        );
      },
    });
  }

  featureLabel(key: string): string {
    const trimmed = key.trim();
    return this.featureLabels[trimmed] ?? this.featureLabels[trimmed.toLowerCase()] ?? trimmed;
  }

  subscribe(plan: ParsedPlanDto): void {
    if (!this.authService.isAuthenticated()) {
      this.pendingPlan.set(plan);
      return;
    }

    const returnUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/payment-result` : undefined;
    this.subscribingId.set(plan.id);
    this.subscriptionService
      .initiatePayment({ planId: plan.id, period: 0, returnUrl })
      .subscribe({
      next: (res) => {
        this.subscribingId.set(null);
        const url =
          res.paymobRedirectUrl ||
          (typeof res['paymentUrl'] === 'string' ? res['paymentUrl'] : null);
        if (url) {
          void this.router.navigate(['/clinic/payment-frame'], {
            queryParams: { url, type: 'subscription' },
          });
          return;
        }
        this.modalService.success('تم بدء عملية الاشتراك بنجاح.');
      },
      error: (err: unknown) => {
        this.subscribingId.set(null);
        this.modalService.error(
          err instanceof Error ? err.message : 'تعذر بدء عملية الدفع لهذه الباقة.',
        );
      },
    });
  }
}
