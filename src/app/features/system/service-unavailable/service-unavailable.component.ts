import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-service-unavailable',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card text-center">
        <div class="icon-wrapper icon-wrapper--amber icon-wrapper-lg">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor" />
          </svg>
        </div>

        <h1 class="text-h1 mb-3">الخدمة غير متاحة الآن</h1>

        <p class="auth-description">
          عذراً، هذه الخدمة غير متاحة حالياً. يرجى المحاولة لاحقاً أو الاتصال بفريق الدعم الفني.
        </p>

        <div class="d-flex justify-content-center gap-3 flex-wrap">
          <a routerLink="/" class="btn btn-primary btn-lg">
            العودة للرئيسية
          </a>
          <button type="button" class="btn btn-outline-primary btn-lg" (click)="reload()">
            إعادة المحاولة
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ServiceUnavailableComponent {
  reload(): void {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }
}
