import { Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div id="toast-container" aria-live="polite" aria-atomic="false">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="ch-toast"
          [class.ch-toast--success]="toast.type === 'success'"
          [class.ch-toast--error]="toast.type === 'error'"
          [class.ch-toast--info]="toast.type === 'info' || toast.type === 'warning'"
          [class.toast-hiding]="toast.hiding"
          [attr.role]="toast.type === 'error' ? 'alert' : 'status'"
        >
          <div class="ch-toast-icon" aria-hidden="true">
            @if (toast.type === 'success') {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
            }
          </div>
          <div class="ch-toast-body">
            <p class="ch-toast-title">{{ toast.title }}</p>
            <p class="ch-toast-msg">{{ toast.message }}</p>
          </div>
          <button
            type="button"
            class="ch-toast-close"
            aria-label="إغلاق"
            (click)="toastService.dismiss(toast.id)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <div
            class="ch-toast-progress"
            [style.animation-duration.ms]="toast.duration"
          ></div>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
