import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-subscription-banner',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (!hasActiveSubscription()) {
      <div class="subscription-banner" role="status">
        <span class="subscription-banner-icon" aria-hidden="true"><i class="bi bi-stars"></i></span>
        <p class="subscription-banner-text">
          <strong class="subscription-banner-title">لوحة تحكم محدودة</strong>
          <span>اشترك الآن لفتح جميع الميزات والأدوات التشغيلية.</span>
        </p>
        <a routerLink="/subscriptions" class="subscription-banner-btn">
          اشترك الآن
          <i class="bi bi-arrow-left" aria-hidden="true"></i>
        </a>
      </div>
    } @else if (!hasActivePlan()) {
      <div class="subscription-banner subscription-banner--warning" role="status">
        <span class="subscription-banner-icon" aria-hidden="true">
          <i class="bi bi-exclamation-triangle-fill"></i>
        </span>
        <p class="subscription-banner-text">
          <strong class="subscription-banner-title">الاشتراك غير نشط</strong>
          <span>يرجى تجديد الاشتراك للاستمرار في استخدام جميع الخدمات.</span>
        </p>
        <a routerLink="/clinic/my-subscription" class="subscription-banner-btn">
          تجديد الاشتراك
          <i class="bi bi-arrow-left" aria-hidden="true"></i>
        </a>
      </div>
    } @else if (maxDoctors() !== null && maxDoctors() !== undefined) {
      <div class="subscription-banner subscription-banner--info" role="status">
        <span class="subscription-banner-icon" aria-hidden="true">
          <i class="bi bi-credit-card-2-front-fill"></i>
        </span>
        <p class="subscription-banner-text">
          <strong class="subscription-banner-title">باقتك الحالية: {{ planName() }}</strong>
          <span>
            الحد الأقصى {{ maxDoctors() }} أطباء،
            @if (maxStaff() !== null && maxStaff() !== undefined) {
              {{ maxStaff() }} موظفين
            } @else {
              موظفون غير محدودين
            }
          </span>
        </p>
        <a routerLink="/clinic/my-subscription" class="subscription-banner-btn">
          تفاصيل الاشتراك
          <i class="bi bi-arrow-left" aria-hidden="true"></i>
        </a>
      </div>
    }
  `,
})
export class SubscriptionBannerComponent {
  readonly hasActiveSubscription = input<boolean>(true);
  readonly hasActivePlan = input<boolean>(true);
  readonly planName = input<string | null>(null);
  readonly maxDoctors = input<number | null>(null);
  readonly maxStaff = input<number | null>(null);
}
