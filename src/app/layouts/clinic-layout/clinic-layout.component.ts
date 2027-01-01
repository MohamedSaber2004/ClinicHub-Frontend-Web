import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Permission, PlanFeature, UserRole } from '../../core/models';
import { AttachmentUrlResolverService } from '../../core/services/attachment-url-resolver.service';
import { NotificationService } from '../../core/services/notification.service';
import { PusherRealtimeService } from '../../core/services/pusher-realtime.service';
import { SubscriptionService } from '../../core/services/subscription.service';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { ErrorModalComponent } from '../../shared/components/error-modal/error-modal.component';
import { LoadingOverlayComponent } from '../../shared/components/loading-overlay/loading-overlay.component';
import {
  BellNotificationItem,
  NotificationBellComponent,
} from '../../shared/components/notification-bell/notification-bell.component';
import { SubscriptionBannerComponent } from '../../shared/components/subscription-banner/subscription-banner.component';
import { SuccessModalComponent } from '../../shared/components/success-modal/success-modal.component';
import { ToastContainerComponent } from '../../shared/components/toast-container/toast-container.component';
import { ImageFallbackDirective } from '../../shared/directives/image-fallback.directive';
import {
  LayoutUserProfile,
  readSidebarCollapsed,
  resolveNotificationTargetRoute,
  resolveRoleLabel,
  saveSidebarCollapsed,
} from '../layout-shell.types';

@Component({
  selector: 'app-clinic-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NotificationBellComponent,
    SubscriptionBannerComponent,
    ErrorModalComponent,
    SuccessModalComponent,
    ConfirmModalComponent,
    LoadingOverlayComponent,
    ToastContainerComponent,
    ImageFallbackDirective,
  ],
  template: `
    <a class="skip-link" href="#main-content">تخطَّ إلى المحتوى الرئيسي</a>
    <div class="app-container" [class.sidebar-collapsed]="sidebarCollapsed()">
      <aside
        class="sidebar"
        id="sidebar"
        [class.mobile-open]="mobileOpen()"
        aria-label="القائمة الجانبية"
      >
        <div class="sidebar-header">
          <div class="sidebar-logo">
            <img src="/logo.png" alt="Doctory" class="brand-logo-img" />
            <span class="logo-text">
              <span class="logo-brand-ar">Doctory</span>
            </span>
          </div>
        </div>

        <nav class="sidebar-menu">
          <div class="sidebar-nav-items">
            <a
              class="sidebar-item"
              routerLink="/clinic"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-hospital" aria-hidden="true"></i>
              <span>لوحة تشغيل العيادات</span>
            </a>

            <div class="sidebar-section">الاشتراك</div>
            <a
              class="sidebar-item sidebar-item--sub"
              routerLink="/clinic/my-subscription"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-credit-card" aria-hidden="true"></i>
              <span>اشتراكي</span>
            </a>

            @if (effectiveCanShowMedicalRecords() || effectiveCanShowStaff() || effectiveCanShowDoctors() || effectiveCanShowReports() || effectiveCanShowMarketing()) {
              <div class="sidebar-section">الخدمات التشغيلية</div>
            }

            @if (effectiveCanShowMedicalRecords()) {
              <a
                class="sidebar-item sidebar-item--sub"
                routerLink="/clinic/medical-records"
                routerLinkActive="active"
                (click)="closeMobileSidebar()"
              >
                <i class="bi bi-folder2-open" aria-hidden="true"></i>
                <span>السجل الطبي الإلكتروني</span>
              </a>
            }
            @if (effectiveCanShowStaff()) {
              <a
                class="sidebar-item sidebar-item--sub"
                routerLink="/clinic/staff"
                routerLinkActive="active"
                (click)="closeMobileSidebar()"
              >
                <i class="bi bi-person-badge" aria-hidden="true"></i>
                <span>إدارة الموظفين</span>
              </a>
            }
            @if (effectiveCanShowDoctors()) {
              <a
                class="sidebar-item sidebar-item--sub"
                routerLink="/clinic/doctors"
                routerLinkActive="active"
                (click)="closeMobileSidebar()"
              >
                <i class="bi bi-person-workspace" aria-hidden="true"></i>
                <span>إدارة الأطباء</span>
              </a>
            }
            @if (effectiveCanShowReports()) {
              <a
                class="sidebar-item sidebar-item--sub"
                routerLink="/clinic/reports"
                routerLinkActive="active"
                (click)="closeMobileSidebar()"
              >
                <i class="bi bi-file-bar-graph" aria-hidden="true"></i>
                <span>التقارير</span>
              </a>
            }
            @if (effectiveCanShowMarketing()) {
              <a
                class="sidebar-item sidebar-item--sub"
                routerLink="/clinic/marketing"
                routerLinkActive="active"
                (click)="closeMobileSidebar()"
              >
                <i class="bi bi-megaphone" aria-hidden="true"></i>
                <span>الخدمات الإعلانية</span>
              </a>
            }
            <a
              class="sidebar-item sidebar-item--sub"
              routerLink="/clinic/ratings"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-star" aria-hidden="true"></i>
              <span>التقييمات</span>
            </a>

            <div class="sidebar-section">لوحة الطبيب</div>
            <a
              class="sidebar-item sidebar-item--sub"
              routerLink="/clinic/doctor-appointments"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-calendar3" aria-hidden="true"></i>
              <span>مواعيد الأطباء</span>
            </a>
            <a
              class="sidebar-item sidebar-item--sub"
              routerLink="/clinic/doctor-patients"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-people" aria-hidden="true"></i>
              <span>مرضى العيادة</span>
            </a>
            <a
              class="sidebar-item sidebar-item--sub"
              routerLink="/clinic/doctor-availability"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-clock-history" aria-hidden="true"></i>
              <span>أوقات عمل الأطباء</span>
            </a>

            @if (effectiveCanShowSettings()) {
              <div class="sidebar-section">المالية</div>
              <a
                class="sidebar-item sidebar-item--sub"
                routerLink="/clinic/appointment-revenue"
                routerLinkActive="active"
                (click)="closeMobileSidebar()"
              >
                <i class="bi bi-wallet2" aria-hidden="true"></i>
                <span>إيرادات المواعيد</span>
              </a>
              <a
                class="sidebar-item sidebar-item--sub"
                routerLink="/clinic/payouts"
                routerLinkActive="active"
                (click)="closeMobileSidebar()"
              >
                <i class="bi bi-bank" aria-hidden="true"></i>
                <span>مستحقاتي والتحويلات</span>
              </a>

              <div class="sidebar-section">الإعدادات</div>
              <a
                class="sidebar-item sidebar-item--sub"
                routerLink="/clinic/clinic-availability"
                routerLinkActive="active"
                (click)="closeMobileSidebar()"
              >
                <i class="bi bi-calendar-week" aria-hidden="true"></i>
                <span>أوقات عمل العيادة</span>
              </a>
              <a
                class="sidebar-item sidebar-item--sub"
                routerLink="/clinic/settings"
                routerLinkActive="active"
                (click)="closeMobileSidebar()"
              >
                <i class="bi bi-gear" aria-hidden="true"></i>
                <span>إعدادات العيادة</span>
              </a>
            }
          </div>
        </nav>

        <div class="sidebar-bottom">
          <a class="sidebar-profile" routerLink="/clinic/profile" (click)="closeMobileSidebar()">
            <div class="sidebar-profile-avatar">
              @if (avatarUrl()) {
                <img
                  [src]="avatarUrl()"
                  [alt]="profileName()"
                  class="header-avatar-img"
                  appFallback="avatar"
                />
              } @else {
                <span>{{ profileInitial() }}</span>
              }
            </div>
            <div class="sidebar-profile-info">
              <span class="sidebar-profile-name">{{ profileName() }}</span>
              <span class="sidebar-profile-role">{{ roleLabel() }}</span>
            </div>
            @if (effectivePlanName()) {
              <span class="sidebar-plan-badge">{{ effectivePlanName() }}</span>
            }
          </a>
          <button type="button" class="sidebar-item w-100 border-0 bg-transparent text-start" id="logoutBtn" (click)="onLogout()">
            <i class="bi bi-box-arrow-left" aria-hidden="true"></i>
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      <div class="main-content">
        <header class="top-header">
          <button
            class="sidebar-toggle-mobile"
            id="sidebarToggleMobile"
            title="فتح القائمة"
            type="button"
            aria-label="فتح القائمة الجانبية"
            aria-controls="sidebar"
            [attr.aria-expanded]="mobileOpen()"
            (click)="toggleMobileSidebar($event)"
          >
            <i class="bi bi-list" aria-hidden="true"></i>
          </button>
          <button
            class="sidebar-toggle"
            id="sidebarToggle"
            type="button"
            title="تصغير/توسيع القائمة"
            aria-label="تصغير أو توسيع القائمة الجانبية"
            (click)="toggleSidebar()"
          >
            <i class="bi bi-chevron-double-right" aria-hidden="true"></i>
          </button>
          <div class="flex-fill"></div>

          <app-notification-bell
            [unreadCount]="effectiveUnreadCount()"
            [items]="effectiveNotifications()"
            [loading]="effectiveNotificationsLoading()"
            notificationsRoute="/clinic/notifications"
            (opened)="onBellOpened()"
            (itemSelected)="onNotificationSelected($event)"
          />

          <a class="header-user" routerLink="/clinic/profile" [attr.aria-label]="'الملف الشخصي: ' + profileName()">
            <div class="user-info">
              <span class="user-name">{{ profileName() }}</span>
              <span class="user-role">{{ roleLabel() }}</span>
            </div>
            <div class="sidebar-profile-avatar header-avatar">
              @if (avatarUrl()) {
                <img
                  [src]="avatarUrl()"
                  [alt]="profileName()"
                  class="header-avatar-img"
                  appFallback="avatar"
                />
              } @else {
                <span>{{ profileInitial() }}</span>
              }
            </div>
          </a>
        </header>

        <main role="main" class="content-body" id="main-content" tabindex="-1">
          <app-subscription-banner
            [hasActiveSubscription]="effectiveHasActiveSubscription()"
            [hasActivePlan]="effectiveHasActivePlan()"
            [planName]="effectivePlanName()"
            [maxDoctors]="effectiveMaxDoctors()"
            [maxStaff]="effectiveMaxStaff()"
          />
          <router-outlet />
        </main>
      </div>
    </div>

    <app-error-modal />
    <app-success-modal />
    <app-confirm-modal />
    <app-loading-overlay />
    <app-toast-container />
  `,
})
export class ClinicLayoutComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificationService = inject(NotificationService);
  private readonly realtime = inject(PusherRealtimeService);
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);

  readonly profile = input<LayoutUserProfile | null>(null);
  readonly unreadNotificationsCount = input<number | null>(null);
  readonly notifications = input<BellNotificationItem[] | null>(null);
  readonly notificationsLoading = input<boolean | null>(null);

  readonly hasActiveSubscription = input<boolean | null>(null);
  readonly hasActivePlan = input<boolean | null>(null);
  readonly planName = input<string | null>(null);
  readonly maxDoctors = input<number | null>(null);
  readonly maxStaff = input<number | null>(null);

  readonly canShowMedicalRecords = input<boolean | null>(null);
  readonly canShowStaff = input<boolean | null>(null);
  readonly canShowDoctors = input<boolean | null>(null);
  readonly canShowReports = input<boolean | null>(null);
  readonly canShowMarketing = input<boolean | null>(null);
  readonly canShowSettings = input<boolean | null>(null);

  readonly logout = output<void>();
  readonly bellOpened = output<void>();
  readonly notificationSelected = output<BellNotificationItem>();

  readonly sidebarCollapsed = signal(readSidebarCollapsed());
  readonly mobileOpen = signal(false);

  private readonly _unreadCount = signal(0);
  private readonly _bellItems = signal<BellNotificationItem[]>([]);
  private readonly _bellLoading = signal(false);
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  readonly effectiveProfile = computed<LayoutUserProfile>(() => {
    const override = this.profile();
    if (override && (override.fullName || override.role || override.profilePictureUrl)) {
      return override;
    }
    const user = this.authService.currentUser();
    return {
      fullName: user?.fullName ?? null,
      role: user?.role ?? null,
      profilePictureUrl: user?.profilePictureUrl ?? null,
      planName: user?.planName ?? null,
    };
  });

  readonly profileName = computed(() => this.effectiveProfile().fullName?.trim() || 'إدارة العيادة');
  readonly roleLabel = computed(() => resolveRoleLabel(this.effectiveProfile().role, 'مدير عيادة'));
  readonly profileInitial = computed(() => this.profileName().charAt(0) || 'ع');
  readonly avatarUrl = computed(() =>
    this.urlResolver.resolve(this.effectiveProfile().profilePictureUrl),
  );

  readonly effectiveUnreadCount = computed(
    () => this.unreadNotificationsCount() ?? this._unreadCount(),
  );
  readonly effectiveNotifications = computed(() => this.notifications() ?? this._bellItems());
  readonly effectiveNotificationsLoading = computed(
    () => this.notificationsLoading() ?? this._bellLoading(),
  );

  readonly effectiveHasActiveSubscription = computed(
    () => this.hasActiveSubscription() ?? this.authService.hasActivePlan(),
  );
  readonly effectiveHasActivePlan = computed(
    () => this.hasActivePlan() ?? this.authService.hasActivePlan(),
  );
  readonly effectivePlanName = computed(
    () => this.planName() ?? this.authService.currentUser()?.planName ?? null,
  );
  readonly effectiveMaxDoctors = computed(
    () => this.maxDoctors() ?? this.authService.currentUser()?.maxDoctors ?? null,
  );
  readonly effectiveMaxStaff = computed(
    () => this.maxStaff() ?? this.authService.currentUser()?.maxStaff ?? null,
  );

  readonly effectiveCanShowMedicalRecords = computed(() => {
    const override = this.canShowMedicalRecords();
    if (override != null) return override;
    return (
      this.authService.hasPermission(Permission.ManageMedicalRecords) ||
      this.authService.hasRole(UserRole.ClinicOwner, UserRole.ClinicManager)
    );
  });
  readonly effectiveCanShowStaff = computed(() => {
    const override = this.canShowStaff();
    if (override != null) return override;
    return (
      this.authService.hasPermission(Permission.ManageClinicStaff) ||
      this.authService.hasRole(UserRole.ClinicOwner, UserRole.ClinicManager)
    );
  });
  readonly effectiveCanShowDoctors = computed(() => {
    const override = this.canShowDoctors();
    if (override != null) return override;
    return (
      this.authService.hasPermission(Permission.ManageClinicDoctors) ||
      this.authService.hasRole(UserRole.ClinicOwner)
    );
  });
  readonly effectiveCanShowReports = computed(() => {
    const override = this.canShowReports();
    if (override != null) return override;
    return (
      this.authService.hasActivePlan() &&
      this.authService.hasFeature(PlanFeature.AdvancedReports)
    );
  });
  readonly effectiveCanShowMarketing = computed(() => {
    const override = this.canShowMarketing();
    if (override != null) return override;
    return this.authService.hasRole(UserRole.ClinicOwner, UserRole.ClinicManager);
  });
  readonly effectiveCanShowSettings = computed(() => {
    const override = this.canShowSettings();
    if (override != null) return override;
    return (
      this.authService.hasPermission(Permission.ManageClinicSettings) ||
      this.authService.hasRole(UserRole.ClinicOwner)
    );
  });

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) return;
    this.authService.getProfile().subscribe({ error: () => undefined });
    this.realtime.connect();
    this.subscriptionService.getMySubscription().subscribe({
      next: (sub) => {
        if (!sub) return;
        const isExpired =
          !sub.isActive || (sub.endDate ? new Date(sub.endDate).getTime() < Date.now() : false);
        this.authService.setPlanState({
          hasActivePlan: !isExpired,
          planId: sub.planId,
          planName: sub.planName,
          maxDoctors: (sub as { maxDoctors?: number | null }).maxDoctors ?? null,
          maxStaff: (sub as { maxStaff?: number | null }).maxStaff ?? null,
        });
      },
      error: () => undefined,
    });
    this.refreshUnreadCount();
    this.pollTimer = setInterval(() => this.refreshUnreadCount(), 60000);
  }

  ngOnDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  onBellOpened(): void {
    this.bellOpened.emit();
    if (!this.authService.isAuthenticated() || this.notifications() != null) return;
    this._bellLoading.set(true);
    this.notificationService.getNotifications(1, 10).subscribe({
      next: (page) => {
        const mapped: BellNotificationItem[] = (page.items ?? []).map((n) => {
          const rec = n as unknown as Record<string, unknown>;
          return {
            id: n.id,
            titleAr: String(rec['titleAr'] ?? rec['TitleAr'] ?? ''),
            title: String(n.title ?? rec['Title'] ?? ''),
            bodyAr: String(rec['bodyAr'] ?? rec['BodyAr'] ?? ''),
            body: String(n.body ?? rec['Body'] ?? ''),
            message: String(rec['message'] ?? rec['Message'] ?? ''),
            type: n.type ?? null,
            createdAt: n.createdAt ?? undefined,
            isRead: n.isRead,
          };
        });
        this._bellItems.set(mapped);
        this._bellLoading.set(false);
        this.refreshUnreadCount();
      },
      error: () => {
        this._bellLoading.set(false);
      },
    });
  }

  onNotificationSelected(item: BellNotificationItem): void {
    this.notificationSelected.emit(item);
    const target = resolveNotificationTargetRoute('clinic', item.type);
    void this.router.navigateByUrl(target);
  }

  onLogout(): void {
    this.logout.emit();
    this.authService.logout().subscribe({
      next: () => void this.router.navigate(['/auth/login']),
      error: () => void this.router.navigate(['/auth/login']),
    });
  }

  toggleSidebar(): void {
    const next = !this.sidebarCollapsed();
    this.sidebarCollapsed.set(next);
    saveSidebarCollapsed(next);
  }

  toggleMobileSidebar(event: MouseEvent): void {
    event.stopPropagation();
    this.mobileOpen.update((open) => !open);
  }

  closeMobileSidebar(): void {
    this.mobileOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.mobileOpen()) return;
    if (typeof window !== 'undefined' && window.innerWidth >= 992) return;
    const target = event.target as HTMLElement | null;
    if (!target?.closest('#sidebar, #sidebarToggleMobile')) {
      this.mobileOpen.set(false);
    }
  }

  private refreshUnreadCount(): void {
    if (!this.authService.isAuthenticated()) return;
    this.notificationService.getUnreadCount().subscribe({
      next: (count) => this._unreadCount.set(count),
      error: () => undefined,
    });
  }
}
