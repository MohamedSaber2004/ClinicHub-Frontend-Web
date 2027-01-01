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
  selector: 'app-doctor-layout',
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
              routerLink="/doctor"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-speedometer2" aria-hidden="true"></i>
              <span>نظرة عامة</span>
            </a>

            <div class="sidebar-section">إدارة المواعيد</div>
            <a
              class="sidebar-item sidebar-item--sub"
              routerLink="/doctor/appointments"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-calendar3" aria-hidden="true"></i>
              <span>مواعيدي</span>
            </a>
            <a
              class="sidebar-item sidebar-item--sub"
              routerLink="/doctor/patients"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-people" aria-hidden="true"></i>
              <span>مرضاي</span>
            </a>
            <a
              class="sidebar-item sidebar-item--sub"
              routerLink="/doctor/availability"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-clock-history" aria-hidden="true"></i>
              <span>أوقات العمل المتاحة</span>
            </a>
            <a
              class="sidebar-item sidebar-item--sub"
              routerLink="/doctor/ratings"
              routerLinkActive="active"
              (click)="closeMobileSidebar()"
            >
              <i class="bi bi-star" aria-hidden="true"></i>
              <span>التقييمات</span>
            </a>
          </div>
        </nav>

        <div class="sidebar-bottom">
          <a class="sidebar-profile" routerLink="/doctor/profile" (click)="closeMobileSidebar()">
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
            notificationsRoute="/doctor/notifications"
            (opened)="onBellOpened()"
            (itemSelected)="onNotificationSelected($event)"
          />

          <a class="header-user" routerLink="/doctor/profile" [attr.aria-label]="'الملف الشخصي: ' + profileName()">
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
export class DoctorLayoutComponent implements OnInit, OnDestroy {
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

  readonly profileName = computed(() => this.effectiveProfile().fullName?.trim() || 'طبيب');
  readonly roleLabel = computed(() => resolveRoleLabel(this.effectiveProfile().role, 'طبيب'));
  readonly profileInitial = computed(() => this.profileName().charAt(0) || 'ط');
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
    const target = resolveNotificationTargetRoute('doctor', item.type);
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
