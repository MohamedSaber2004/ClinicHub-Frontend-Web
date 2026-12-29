import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-clinic-ad-payment-result',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="payment-result-card cm-result-card" [class.cm-result-card--fail]="!success()">
      @if (success()) {
        <div class="result-icon-circle result-success">
          <i class="bi bi-check-lg"></i>
        </div>
        <h2 class="cm-result-title">تم دفع الإعلان بنجاح</h2>
        <p class="result-desc">
          شكراً لك! تم تأكيد عملية دفع الإعلان، وسيظهر إعلانك في التطبيق خلال لحظات قليلة.
        </p>
      } @else {
        <div class="result-icon-circle result-fail">
          <i class="bi bi-x-lg"></i>
        </div>
        <h2 class="cm-result-title">فشلت عملية دفع الإعلان</h2>
        <p class="result-desc">
          حدث خطأ أثناء معالجة عملية دفع الإعلان. يمكنك المحاولة مرة أخرى من صفحة الخدمات الإعلانية.
        </p>
      }

      <div class="result-redirect-notice">
        <span>
          سيتم تحويلك إلى صفحة الخدمات الإعلانية تلقائياً خلال
          <span class="countdown-badge cm-countdown-badge cm-money">{{ countdown() }}</span>
          ثوانٍ...
        </span>
      </div>

      <div class="cm-redirect-skeleton" aria-hidden="true">
        <span class="skeleton-bar-shimmer cm-skeleton-line cm-skeleton-line--title"></span>
        <span class="skeleton-bar-shimmer cm-skeleton-line cm-skeleton-line--sub"></span>
        <span class="skeleton-bar-shimmer cm-skeleton-line cm-skeleton-line--cta"></span>
      </div>

      <div class="result-actions">
        <a routerLink="/clinic/marketing" class="btn btn-primary">
          {{ success() ? 'الخدمات الإعلانية' : 'العودة للخدمات الإعلانية' }}
        </a>
        <a routerLink="/clinic" class="btn btn-secondary">لوحة التحكم</a>
      </div>
    </div>
  `,
})
export class ClinicAdPaymentResultComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly success = signal(false);
  readonly countdown = signal(5);
  private timer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    const raw = (this.route.snapshot.queryParamMap.get('success') ?? '').toLowerCase();
    this.success.set(raw === 'true' || raw === '1');

    this.timer = setInterval(() => {
      const next = this.countdown() - 1;
      if (next >= 0) this.countdown.set(next);
      if (next <= 0) {
        this.clearTimer();
        void this.router.navigate(['/clinic/marketing']);
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
