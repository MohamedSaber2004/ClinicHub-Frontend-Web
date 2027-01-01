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
import { AttachmentUrlResolverService } from '../../core/services/attachment-url-resolver.service';
import { NotificationService } from '../../core/services/notification.service';
import { PusherRealtimeService } from '../../core/services/pusher-realtime.service';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { ErrorModalComponent } from '../../shared/components/error-modal/error-modal.component';
import { LoadingOverlayComponent } from '../../shared/components/loading-overlay/loading-overlay.component';
import {
  BellNotificationItem,
  NotificationBellComponent,
} from '../../shared/components/notification-bell/notification-bell.component';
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
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NotificationBellComponent,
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
              routerLink="/admin"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-speedometer2" aria-hidden="true"></i>
              <span>لوحة التحكم</span>
            </a>
            <a
              class="sidebar-item"
              routerLink="/admin/specializations"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-tags" aria-hidden="true"></i>
              <span>التخصصات</span>
            </a>
            <a
              class="sidebar-item"
              routerLink="/admin/clinics"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-hospital" aria-hidden="true"></i>
              <span>العيادات</span>
            </a>
            <a
              class="sidebar-item"
              routerLink="/admin/users"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 2 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" fill="currentColor" />
              </svg>
              <span>المستخدمين</span>
            </a>
            <a
              class="sidebar-item"
              routerLink="/admin/verification"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" fill="currentColor" />
              </svg>
              <span>مركز التحقق</span>
            </a>

            <div class="sidebar-section">إدارة الاشتراكات</div>
            <a
              class="sidebar-item"
              routerLink="/admin/pending-clinics"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor" />
              </svg>
              <span>العيادات قيد الانتظار</span>
            </a>
            <a
              class="sidebar-item"
              routerLink="/admin/subscriptions"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm-2 14l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" fill="currentColor" />
              </svg>
              <span>الباقات</span>
            </a>
            <a
              class="sidebar-item"
              routerLink="/admin/subscription-management"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 2 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" fill="currentColor" />
              </svg>
              <span>جميع الاشتراكات</span>
            </a>

            <div class="sidebar-section">المالية</div>
            <a
              class="sidebar-item"
              routerLink="/admin/payments"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-credit-card" aria-hidden="true"></i>
              <span>المدفوعات</span>
            </a>
            <a
              class="sidebar-item"
              routerLink="/admin/payouts"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-bank" aria-hidden="true"></i>
              <span>تحويلات العيادات</span>
            </a>
            <a
              class="sidebar-item"
              routerLink="/admin/ads"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12zM7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z" fill="currentColor" />
              </svg>
              <span>إدارة الإعلانات</span>
            </a>
            <a
              class="sidebar-item"
              routerLink="/admin/ads-subscriptions"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-megaphone" aria-hidden="true"></i>
              <span>إعدادات إعلانات العيادات</span>
            </a>
          </div>
        </nav>

        <div class="sidebar-bottom">
          <a class="sidebar-profile" routerLink="/admin/profile" (click)="closeMobileSidebar()">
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
            notificationsRoute="/admin/notifications"
            (opened)="onBellOpened()"
            (itemSelected)="onNotificationSelected($event)"
          />

          <a class="header-user" routerLink="/admin/profile" [attr.aria-label]="'الملف الشخصي: ' + profileName()">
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
export class AdminLayoutComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificationService = inject(NotificationService);
  private readonly realtime = inject(PusherRealtimeService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);

  readonly profile = input<LayoutUserProfile | null>(null);
  readonly unreadNotificationsCount = input<number | null>(null);
  readonly notifications = input<BellNotificationItem[] | null>(null);
  readonly notificationsLoading = input<boolean | null>(null);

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

  readonly profileName = computed(() => this.effectiveProfile().fullName?.trim() || 'المشرف العام');
  readonly roleLabel = computed(() => resolveRoleLabel(this.effectiveProfile().role, 'المشرف العام'));
  readonly profileInitial = computed(() => this.profileName().charAt(0) || 'أ');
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

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) return;
    this.authService.getProfile().subscribe({ error: () => undefined });
    this.realtime.connect();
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
    const target = resolveNotificationTargetRoute('admin', item.type);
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
