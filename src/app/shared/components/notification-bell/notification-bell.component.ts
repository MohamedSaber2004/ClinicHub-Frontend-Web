import {
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { SkeletonComponent } from '../skeleton/skeleton.component';

export interface BellNotificationItem {
  id?: string;
  titleAr?: string;
  title?: string;
  bodyAr?: string;
  body?: string;
  message?: string;
  type?: number | string | null;
  createdAt?: string;
  isRead?: boolean;
}

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [RouterLink, SkeletonComponent],
  template: `
    <div class="ch-bell" id="chBell">
      <button
        class="ch-bell-btn"
        type="button"
        title="الإشعارات"
        aria-label="الإشعارات"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="true"
        (click)="toggle($event)"
      >
        <i class="bi bi-bell" aria-hidden="true"></i>
        @if (unreadCount() > 0) {
          <span class="ch-bell-badge" id="chBellBadge" aria-live="polite">
            {{ badgeText() }}
          </span>
        } @else {
          <span class="ch-bell-badge" id="chBellBadge" hidden aria-live="polite">0</span>
        }
      </button>

      <div
        class="ch-bell-dropdown"
        id="chBellDropdown"
        [class.open]="isOpen()"
        role="region"
        aria-label="قائمة الإشعارات"
      >
        <div class="ch-bell-header">الإشعارات</div>
        <div class="ch-bell-list" id="chBellList">
          @if (loading()) {
            <div class="p-2"><app-skeleton variant="list" [count]="3" ariaLabel="جارٍ التحميل..." /></div>
          } @else if (items().length === 0) {
            <div class="ch-bell-empty">لا توجد إشعارات</div>
          } @else {
            @for (item of items().slice(0, 10); track $index) {
              <div
                class="ch-bell-item"
                [class.unread]="item.isRead === false"
                role="button"
                tabindex="0"
                (click)="onItemClick(item)"
                (keydown.enter)="onItemClick(item)"
                (keydown.space)="$event.preventDefault(); onItemClick(item)"
              >
                <div class="ch-bell-item-title">{{ item.titleAr || item.title || '' }}</div>
                @if (item.bodyAr || item.body || item.message) {
                  <div class="ch-bell-item-body">
                    {{ item.bodyAr || item.body || item.message }}
                  </div>
                }
                @if (isPaymentReceived(item.type)) {
                  <div class="ch-bell-item-body">
                    <span class="badge badge-success">المبلغ صافي العيادة — بدون رسوم المنصة</span>
                  </div>
                }
                @if (formatDate(item.createdAt); as formatted) {
                  <div class="ch-bell-item-time">{{ formatted }}</div>
                }
              </div>
            }
          }
        </div>
        <a
          class="ch-bell-footer"
          [routerLink]="notificationsRoute()"
          (click)="isOpen.set(false)"
        >
          عرض كل الإشعارات
        </a>
      </div>
    </div>
  `,
})
export class NotificationBellComponent {
  readonly unreadCount = input<number>(0);
  readonly items = input<BellNotificationItem[]>([]);
  readonly loading = input<boolean>(false);
  readonly notificationsRoute = input<string>('/admin/notifications');

  readonly opened = output<void>();
  readonly itemSelected = output<BellNotificationItem>();

  readonly isOpen = signal(false);
  readonly badgeText = computed(() =>
    this.unreadCount() > 99 ? '99+' : String(this.unreadCount()),
  );

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  toggle(event: MouseEvent): void {
    event.stopPropagation();
    const next = !this.isOpen();
    this.isOpen.set(next);
    if (next) {
      this.opened.emit();
    }
  }

  onItemClick(item: BellNotificationItem): void {
    this.isOpen.set(false);
    this.itemSelected.emit(item);
  }

  isPaymentReceived(type: number | string | null | undefined): boolean {
    return String(type ?? '') === '17' || type === 'PaymentReceived';
  }

  formatDate(value?: string): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString('ar', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) return;
    if (!this.el.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
    }
  }
}
