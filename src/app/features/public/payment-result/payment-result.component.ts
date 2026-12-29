import { Component, OnDestroy, OnInit, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { SubscriptionService } from '../../../core/services/subscription.service';

@Component({
  selector: 'app-payment-result',
  standalone: true,
  imports: [RouterLink],
  styleUrls: ['../../../../styles/pages/public-plans.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <section class="payment-result-section">
      <div class="container">
        <div class="payment-result-card">
          <div class="ticket-perf ticket-perf--card-top"></div>

          @if (success() || subscriptionActive()) {
            <div class="result-icon-circle result-success">
              <i class="bi bi-check2" aria-hidden="true"></i>
            </div>

            @if (isAds()) {
              <h1 class="text-h1">تم دفع الإعلان بنجاح</h1>
              <p class="result-desc">
                شكراً لك! تم تأكيد عملية دفع الإعلان، وسيظهر إعلانك في التطبيق خلال لحظات قليلة.
              </p>
            } @else if (isBooking()) {
              <h1 class="text-h1">تم دفع الحجز بنجاح</h1>
              <p class="result-desc">شكراً لك! تم تأكيد عملية دفع الحجز بنجاح.</p>
            } @else {
              <h1 class="text-h1">تم تفعيل الاشتراك بنجاح</h1>
              <p class="result-desc">
                @if (subscriptionActive()) {
                  شكراً لك! تم تأكيد عملية الدفع وتفعيل اشتراك عيادتك بنجاح
                  @if (subscriptionEndDate()) {
                    حتى {{ subscriptionEndDate() }}
                  }
                  . يمكنك الآن الاستمتاع بجميع ميزات المنصة.
                } @else if (verificationStatus() === 'pending') {
                  تم استلام عملية الدفع بنجاح، وجارٍ حالياً تأكيد تفعيل الاشتراك. عادةً تستغرق العملية لحظات قليلة.
                } @else {
                  شكراً لك! تم تأكيد عملية الدفع. إذا لم يظهر الاشتراك مفعّلاً، سيتم تفعيله تلقائياً فور وصول تأكيد بوابة الدفع.
                }
              </p>
            }

            <div class="result-redirect-notice">
              @if (keepRetrying()) {
                <span>
                  سيتم التحقق تلقائياً من حالة الاشتراك خلال
                  <span class="countdown-badge">{{ countdown() }}</span>
                  ثوانٍ...
                </span>
              } @else if (verificationStatus() === 'pending' && !subscriptionActive()) {
                <span>لم يتم تأكيد العملية بعد — تحقق لاحقاً من صفحة اشتراكك أو تواصل مع الدعم.</span>
              } @else {
                <span>
                  سيتم تحويلك تلقائياً خلال
                  <span class="countdown-badge">{{ countdown() }}</span>
                  ثوانٍ...
                </span>
              }
            </div>

            <div class="result-actions">
              @if (isAds()) {
                <a routerLink="/clinic/marketing" class="btn btn-primary btn-lg">العودة للخدمات الإعلانية</a>
                <a routerLink="/" class="btn btn-secondary btn-lg">العودة للرئيسية</a>
              } @else if (verificationStatus() === 'pending' && !subscriptionActive()) {
                <a routerLink="/clinic/my-subscription" class="btn btn-primary btn-lg">صفحة اشتراكي</a>
                <button type="button" class="btn btn-secondary btn-lg" (click)="verifySubscription()">
                  تحديث الحالة
                </button>
              } @else {
                <a routerLink="/clinic/my-subscription" class="btn btn-primary btn-lg">صفحة اشتراكي</a>
                <a routerLink="/clinic" class="btn btn-secondary btn-lg">الدخول إلى لوحة التحكم</a>
              }
            </div>
          } @else {
            <div class="result-icon-circle result-fail">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </div>

            @if (isAds()) {
              <h1 class="text-h1">فشلت عملية دفع الإعلان</h1>
              <p class="result-desc">
                حدث خطأ أثناء معالجة عملية دفع الإعلان. يمكنك المحاولة مرة أخرى من صفحة الخدمات الإعلانية.
              </p>
            } @else if (isBooking()) {
              <h1 class="text-h1">فشلت عملية دفع الحجز</h1>
              <p class="result-desc">حدث خطأ أثناء معالجة عملية دفع الحجز. يرجى المحاولة مرة أخرى.</p>
            } @else {
              <h1 class="text-h1">فشلت عملية الدفع</h1>
              <p class="result-desc">
                حدث خطأ أثناء معالجة عملية الدفع. يرجى المحاولة مرة أخرى أو اختيار باقة مختلفة.
              </p>
            }

            <div class="result-redirect-notice">
              <span>
                سيتم العودة تلقائياً خلال
                <span class="countdown-badge">{{ countdown() }}</span>
                ثوانٍ...
              </span>
            </div>

            <div class="result-actions result-actions--row">
              @if (isAds()) {
                <a routerLink="/clinic/marketing" class="btn btn-primary btn-lg">العودة للخدمات الإعلانية</a>
              } @else {
                <a routerLink="/subscriptions" class="btn btn-primary btn-lg">العودة للباقات</a>
              }
              <a routerLink="/" class="btn btn-secondary btn-lg">العودة للرئيسية</a>
            </div>
          }

          <div class="ticket-perf ticket-perf--card-bottom"></div>
        </div>
      </div>
    </section>
  `,
})
export class PaymentResultComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly subscriptionService = inject(SubscriptionService);

  private readonly maxAutoRetries = 6;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  readonly success = signal(false);
  readonly paymentType = signal<string>('subscription');
  readonly verificationStatus = signal<string | null>(null);
  readonly subscriptionActive = signal(false);
  readonly subscriptionEndDate = signal<string | null>(null);
  readonly retryCount = signal(0);
  readonly countdown = signal(5);

  readonly isAds = computed(() => this.paymentType() === 'ads');
  readonly isBooking = computed(
    () => this.paymentType() === 'booking' || this.paymentType() === 'appointment',
  );
  readonly keepRetrying = computed(
    () =>
      !this.isAds() &&
      !this.isBooking() &&
      this.verificationStatus() === 'pending' &&
      !this.subscriptionActive() &&
      this.retryCount() < this.maxAutoRetries,
  );

  ngOnInit(): void {
    // Break out of the Paymob payment iframe so the result and dashboard never render nested inside it.
    if (typeof window !== 'undefined' && window.top && window.top !== window.self) {
      window.top.location.href = window.location.href;
      return;
    }

    const qp = this.route.snapshot.queryParamMap;
    this.success.set(qp.get('success') === 'true');
    this.paymentType.set((qp.get('type') ?? 'subscription').toLowerCase());
    this.retryCount.set(Number(qp.get('retry') ?? '0') || 0);

    if (!this.isAds() && !this.isBooking() && this.authService.isAuthenticated()) {
      this.verifySubscription();
    } else {
      this.startCountdown();
    }
  }

  ngOnDestroy(): void {
    this.stopCountdown();
  }

  verifySubscription(): void {
    this.subscriptionService.verifyLatestSubscriptionPayment().subscribe({
      next: (res) => {
        const isActive = Boolean(res.subscriptionActive);
        this.subscriptionActive.set(isActive);
        this.verificationStatus.set(isActive ? 'active' : 'pending');
        if (res.endDate) {
          this.subscriptionEndDate.set(res.endDate.slice(0, 10));
        }
        this.startCountdown();
      },
      error: () => {
        this.verificationStatus.set('pending');
        this.startCountdown();
      },
    });
  }

  private startCountdown(): void {
    this.stopCountdown();
    this.countdown.set(5);
    this.intervalId = setInterval(() => {
      const next = this.countdown() - 1;
      this.countdown.set(Math.max(0, next));
      if (next <= 0) {
        this.stopCountdown();
        this.handleRedirect();
      }
    }, 1000);
  }

  private stopCountdown(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private handleRedirect(): void {
    if (this.keepRetrying()) {
      this.retryCount.update((c) => c + 1);
      this.verifySubscription();
      return;
    }
    if (this.isAds()) {
      void this.router.navigate(['/clinic/marketing']);
      return;
    }
    if (this.subscriptionActive() || this.success()) {
      void this.router.navigate(['/clinic/my-subscription']);
      return;
    }
    void this.router.navigate(['/']);
  }
}
