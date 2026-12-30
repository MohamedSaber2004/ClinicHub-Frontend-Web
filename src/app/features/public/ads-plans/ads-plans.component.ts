import { Component, OnInit, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { AdPackageDto } from '../../../core/models';
import { AdService } from '../../../core/services/ad.service';
import { SkeletonComponent } from '../../../shared/components';

@Component({
  selector: 'app-ads-plans',
  standalone: true,
  imports: [RouterLink, DecimalPipe, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/public-plans.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <section class="subscription-hero">
      <div class="container text-center">
        <span class="hero-eyebrow">الترويج الرقمي للعيادات</span>
        <h1 class="text-h1">باقات وخدمات الإعلانات الذكية</h1>
        <p class="subscription-hero-desc">
          روّج لعيادتك واظهر كأول الخيارات لآلاف المرضى على تطبيق Doctory للجوال مع إحصائيات ظهور مؤكدة
        </p>
      </div>
    </section>

    <section class="subscription-section">
      <div class="container">
        @if (errorMessage()) {
          <div class="alert alert-danger mb-4" role="alert">{{ errorMessage() }}</div>
        }

        <div class="subscription-plans" id="adPlanCards">
          @if (loading()) {
            <app-skeleton variant="card" [count]="3" ariaLabel="جارٍ تحميل باقات الإعلانات..." />
          } @else if (activePackages().length === 0) {
            <div class="plans-empty text-center py-5">
              <div class="icon-wrapper icon-wrapper--primary icon-wrapper--lg mb-3 mx-auto">
                <i class="bi bi-megaphone" aria-hidden="true"></i>
              </div>
              <h3 class="text-h3 mb-2">لا توجد باقات إعلانية معروضة حالياً</h3>
              <p class="text-muted mb-4">
                تواصل مع إدارة منصة Doctory لمعرفة الحملات الترويجية المخصصة لعيادتك أو تفقد باقات تشغيل العيادات.
              </p>
              <a routerLink="/subscriptions" class="btn btn-primary">عرض باقات تشغيل العيادات</a>
            </div>
          } @else {
            @for (pkg of activePackages(); track pkg.id) {
              <div class="plan-card plan-premium">
                <span class="plan-badge">باقة إعلانية</span>
                <div class="plan-header">
                  <h3 class="plan-name">{{ pkg.nameAr || pkg.name }}</h3>
                  <p class="plan-desc">{{ pkg.descriptionAr || pkg.description }}</p>
                  <p class="plan-price">
                    <span>{{ pkg.price | number: '1.0-0' }}</span>
                    <span class="plan-currency">ج.م</span>
                  </p>
                  <p class="plan-period-label">
                    <span>لمدة {{ pkg.durationDays }} يوم</span>
                  </p>
                </div>
                <div class="plan-body">
                  <div class="plan-limits">
                    <span>{{ pkg.maxAds > 0 ? 'حتى ' + pkg.maxAds + ' إعلانات نشطة' : 'إعلانات غير محدودة' }}</span>
                    <span>{{ pkg.maxImpressions > 0 ? (pkg.maxImpressions | number: '1.0-0') + ' مشاهدة مؤكدة' : 'مشاهدات غير محدودة' }}</span>
                  </div>
                  <ul class="plan-features">
                    <li>
                      <i class="bi bi-check2 text-success" aria-hidden="true"></i>
                      <span>ظهور مميز وشارة عيادة معتمدة في تطبيق المرضى</span>
                    </li>
                    <li>
                      <i class="bi bi-check2 text-success" aria-hidden="true"></i>
                      <span>إمكانية رفع شعار وهوية العيادة في الإعلان</span>
                    </li>
                    <li>
                      <i class="bi bi-check2 text-success" aria-hidden="true"></i>
                      <span>استهداف المرضى حسب التخصص والموقع الجغرافي</span>
                    </li>
                    <li>
                      <i class="bi bi-check2 text-success" aria-hidden="true"></i>
                      <span>تفعيل فوري وتقارير مشاهدات تفاعلية</span>
                    </li>
                  </ul>
                </div>
                <div class="plan-footer">
                  @if (isAuthenticated()) {
                    <a routerLink="/clinic/marketing" class="btn btn-primary btn-lg plan-cta-full">
                      شراء وتفعيل الإعلان
                    </a>
                  } @else {
                    <button
                      type="button"
                      class="btn btn-primary btn-lg plan-cta-full"
                      (click)="selectedPackage.set(pkg)"
                    >
                      اشترك في الباقة الإعلانية
                    </button>
                  }
                </div>
              </div>
            }
          }
        </div>
      </div>
    </section>

    <section class="subscription-benefits">
      <div class="container">
        <h2 class="text-h2 text-center">لماذا تعلن عيادتك على Doctory؟</h2>
        <p class="benefits-subtitle">مزايا حصرية للترويج والوصول المباشر للمرضى الباحثين عن خدماتك الطبية</p>
        <div class="benefits-grid">
          <div class="benefit-card">
            <div class="icon-wrapper icon-wrapper--primary">
              <i class="bi bi-bullseye" aria-hidden="true"></i>
            </div>
            <h4 class="benefit-title">استهداف ذكي للمرضى</h4>
            <p class="benefit-desc">يظهر إعلانك للمرضى الذين يبحثون بنشاط عن تخصص عيادتك في منطقتك الجغرافية</p>
          </div>
          <div class="benefit-card">
            <div class="icon-wrapper icon-wrapper--primary icon-wrapper--green">
              <i class="bi bi-patch-check-fill" aria-hidden="true"></i>
            </div>
            <h4 class="benefit-title">شارة العيادة المعتمدة</h4>
            <p class="benefit-desc">شارة توثيق تعزز ثقة المرضى وتزيد من معدلات الحجز المؤكد في عيادتك</p>
          </div>
          <div class="benefit-card">
            <div class="icon-wrapper icon-wrapper--primary icon-wrapper--amber">
              <i class="bi bi-graph-up-arrow" aria-hidden="true"></i>
            </div>
            <h4 class="benefit-title">تقارير مشاهدات دقيقة</h4>
            <p class="benefit-desc">إحصائيات فورية لعدد مرات ظهور إعلانك والنقرات والحجوزات الناتجة عنه</p>
          </div>
          <div class="benefit-card">
            <div class="icon-wrapper icon-wrapper--primary icon-wrapper--blue">
              <i class="bi bi-shield-check" aria-hidden="true"></i>
            </div>
            <h4 class="benefit-title">تفعيل فوري ودعم متواصل</h4>
            <p class="benefit-desc">يتم تفعيل الحملة الإعلانية فور السداد مع إمكانية تحديث الشعار والبيانات في أي وقت</p>
          </div>
        </div>
      </div>
    </section>

    @if (selectedPackage(); as pkg) {
      <div class="modal-backdrop fade show" (click)="selectedPackage.set(null)"></div>
      <div class="modal fade show d-block" tabindex="-1" aria-modal="true" role="dialog">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-custom modal-subscribe-card">
            <div class="modal-card-accent-bar"></div>
            <button
              type="button"
              class="modal-close-corner"
              aria-label="إغلاق"
              (click)="selectedPackage.set(null)"
            >
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
            <div class="modal-subscribe-body text-center">
              <div class="modal-premium-icon-box">
                <i class="bi bi-megaphone" aria-hidden="true"></i>
              </div>
              <h3 class="modal-premium-title">إنشاء حساب عيادة لشراء الإعلان</h3>
              <p class="modal-premium-subtitle">
                لشراء وتفعيل الباقة الإعلانية لعيادتك، يرجى إنشاء حساب عيادة جديد أو تسجيل الدخول إذا كنت تمتلك حساباً بالفعل.
              </p>
              <div class="modal-plan-summary">
                <div class="plan-summary-info">
                  <span class="plan-summary-tag">الباقة المحددة</span>
                  <h4 class="plan-summary-name">{{ pkg.nameAr || pkg.name }}</h4>
                </div>
                <div class="plan-summary-pricing">
                  <span class="plan-summary-price-num">{{ pkg.price | number: '1.0-0' }}</span>
                  <span class="plan-summary-price-curr">ج.م</span>
                  <span class="plan-summary-price-period">/ {{ pkg.durationDays }} يوم</span>
                </div>
              </div>
              <div class="modal-action-stack">
                <a routerLink="/clinic-register" class="btn btn-primary" (click)="selectedPackage.set(null)">
                  <i class="bi bi-building-add" aria-hidden="true"></i>
                  إنشاء حساب عيادة جديد
                </a>
                <a
                  routerLink="/auth/login"
                  [queryParams]="{ returnUrl: '/clinic/marketing' }"
                  class="btn btn-outline-primary"
                  (click)="selectedPackage.set(null)"
                >
                  <i class="bi bi-box-arrow-in-left" aria-hidden="true"></i>
                  تسجيل الدخول للمتابعة
                </a>
                <button type="button" class="btn-modal-dismiss-link" (click)="selectedPackage.set(null)">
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
export class AdsPlansComponent implements OnInit {
  private readonly adService = inject(AdService);
  private readonly authService = inject(AuthService);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly packages = signal<AdPackageDto[]>([]);
  readonly selectedPackage = signal<AdPackageDto | null>(null);

  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly activePackages = computed(() => this.packages().filter((p) => p.isActive));

  ngOnInit(): void {
    this.adService.getPackages().subscribe({
      next: (list) => {
        this.packages.set(Array.isArray(list) ? list : []);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(
          err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل باقات الإعلانات.',
        );
      },
    });
  }
}
