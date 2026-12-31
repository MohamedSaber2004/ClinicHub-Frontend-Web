import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { UserRole } from '../../core/models';
import { SubscriptionService } from '../../core/services/subscription.service';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { ErrorModalComponent } from '../../shared/components/error-modal/error-modal.component';
import { LoadingOverlayComponent } from '../../shared/components/loading-overlay/loading-overlay.component';
import { SuccessModalComponent } from '../../shared/components/success-modal/success-modal.component';
import { ToastContainerComponent } from '../../shared/components/toast-container/toast-container.component';

interface PublicNavItem {
  href: string;
  label: string;
  exact?: boolean;
}

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ErrorModalComponent,
    SuccessModalComponent,
    ConfirmModalComponent,
    LoadingOverlayComponent,
    ToastContainerComponent,
  ],
  template: `
    <div class="public-body">
      <a class="skip-link" href="#main-content">تخطَّ إلى المحتوى الرئيسي</a>

      <header class="public-header">
        <div class="container public-header-inner">
          <div class="public-logo">
            <a routerLink="/" class="public-logo" aria-label="Doctory — الصفحة الرئيسية">
              <img src="/logo.png" alt="Doctory" class="brand-logo-img brand-logo-img--header" />
              <span class="logo-text">Doctory</span>
            </a>
          </div>

          <nav class="public-nav d-none d-md-flex" aria-label="القائمة الرئيسية">
            @for (item of navItems; track item.href) {
              <a
                [routerLink]="item.href"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: !!item.exact }"
                class="nav-link"
              >
                {{ item.label }}
              </a>
            }
          </nav>

          <div class="public-header-actions">
            @if (isAuthenticated()) {
              @if (canShowDashboard()) {
                <a [routerLink]="dashboardRoute()" class="btn btn-primary btn-sm">
                  <i class="bi bi-speedometer2" aria-hidden="true"></i>
                  لوحة التحكم
                </a>
              }
            } @else {
              <a routerLink="/auth/login" class="btn btn-ghost btn-sm">
                <i class="bi bi-box-arrow-in-left" aria-hidden="true"></i>
                تسجيل الدخول
              </a>
              <a routerLink="/clinic-register" class="btn btn-primary btn-sm d-none d-sm-inline-flex">
                ابدأ التسجيل
              </a>
            }
            <button
              class="public-nav-toggle d-md-none"
              type="button"
              [attr.aria-expanded]="mobileMenuOpen()"
              aria-controls="publicNav"
              aria-label="فتح القائمة"
              (click)="toggleMobileMenu()"
            >
              <i class="bi bi-list" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        <div class="collapse d-md-none public-nav-collapse" [class.show]="mobileMenuOpen()" id="publicNav">
          <div class="container public-nav-links">
            @for (item of navItems; track item.href) {
              <a
                [routerLink]="item.href"
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: !!item.exact }"
                class="nav-link"
                (click)="closeMobileMenu()"
              >
                {{ item.label }}
              </a>
            }
            @if (isAuthenticated()) {
              @if (canShowDashboard()) {
                <a
                  [routerLink]="dashboardRoute()"
                  class="nav-link"
                  (click)="closeMobileMenu()"
                >
                  لوحة التحكم
                </a>
              }
            } @else {
              <a
                routerLink="/clinic-register"
                routerLinkActive="active"
                class="nav-link"
                (click)="closeMobileMenu()"
              >
                تسجيل عيادة
              </a>
            }
          </div>
        </div>
      </header>

      <main role="main" class="public-main" id="main-content" tabindex="-1">
        <router-outlet />
      </main>

      <footer class="public-footer">
        <div class="container public-footer-inner">
          <div class="public-footer-brand">
            <img src="/logo.png" alt="" class="brand-logo-img" />
            <p class="public-footer-title">منصة Doctory لإدارة وتشغيل العيادات</p>
          </div>
          <nav class="public-footer-links" aria-label="روابط التذييل">
            <a routerLink="/about">من نحن</a>
            <a routerLink="/subscriptions">الباقات</a>
            <a routerLink="/privacy">سياسة الخصوصية</a>
            <a routerLink="/clinic-register">تسجيل عيادة</a>
          </nav>
          <p class="public-footer-copy">&copy; 2026 - Doctory. جميع الحقوق محفوظة.</p>
        </div>
      </footer>

      <app-error-modal />
      <app-success-modal />
      <app-confirm-modal />
      <app-loading-overlay />
      <app-toast-container />
    </div>
  `,
})
export class PublicLayoutComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly subscriptionService = inject(SubscriptionService);

  readonly mobileMenuOpen = signal(false);
  readonly subscriptionChecked = signal(false);
  readonly isAuthenticated = this.authService.isAuthenticated;
  readonly dashboardRoute = computed(() => this.authService.getDefaultRouteForRole());
  readonly canShowDashboard = computed(() => {
    if (!this.isAuthenticated()) return false;
    if (this.authService.role() === UserRole.Patient) return false;
    const isClinicRole = this.authService.hasRole(UserRole.ClinicOwner, UserRole.ClinicManager);
    if (!isClinicRole) return true;
    return this.subscriptionChecked() && this.authService.hasActivePlan();
  });

  readonly navItems: PublicNavItem[] = [
    { href: '/', label: 'الرئيسية', exact: true },
    { href: '/about', label: 'من نحن' },
    { href: '/subscriptions', label: 'الباقات' },
    { href: '/ads-plans', label: 'باقات الإعلانات' },
    { href: '/privacy', label: 'سياسة الخصوصية' },
  ];

  ngOnInit(): void {
    if (typeof document !== 'undefined') {
      document.body.classList.add('public-body');
    }
    if (
      this.authService.isAuthenticated() &&
      this.authService.hasRole(UserRole.ClinicOwner, UserRole.ClinicManager)
    ) {
      this.subscriptionService.getMySubscription().subscribe({
        next: (sub) => {
          const isExpired =
            !sub ||
            !sub.isActive ||
            (sub.endDate ? new Date(sub.endDate).getTime() < Date.now() : false);
          this.authService.setPlanState({
            hasActivePlan: !isExpired,
            planId: sub?.planId ?? null,
            planName: sub?.planName ?? null,
            maxDoctors: (sub as { maxDoctors?: number | null } | null)?.maxDoctors ?? null,
            maxStaff: (sub as { maxStaff?: number | null } | null)?.maxStaff ?? null,
          });
          this.subscriptionChecked.set(true);
        },
        error: () => {
          this.authService.setPlanState({ hasActivePlan: false });
          this.subscriptionChecked.set(true);
        },
      });
    }
  }

  ngOnDestroy(): void {
    if (typeof document !== 'undefined') {
      document.body.classList.remove('public-body');
    }
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
