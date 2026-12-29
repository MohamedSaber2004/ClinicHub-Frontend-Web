import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-clinic-payment-frame',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="payment-frame-section cm-frame">
      <div class="container">
        <div class="cm-frame-card">
          <div class="cm-frame-bar">
            <h2 class="cm-frame-title">
              <span class="page-title-icon">
                <i class="bi bi-credit-card"></i>
              </span>
              صفحة الدفع الإلكتروني
            </h2>
            <a routerLink="/clinic" class="btn btn-secondary btn-sm">العودة للوحة التحكم</a>
          </div>
          <div class="cm-frame-body">
            @if (safeUrl(); as url) {
              <iframe
                id="paymentFrame"
                [src]="url"
                class="payment-frame-iframe"
                title="بوابة الدفع الإلكتروني Paymob"
              ></iframe>
            } @else {
              <div class="empty-state">
                <div class="icon-wrapper icon-wrapper--amber">
                  <i class="bi bi-exclamation-triangle"></i>
                </div>
                <p class="empty-desc">رابط بوابة الدفع غير متوفر أو غير صالح.</p>
                <a routerLink="/clinic/my-subscription" class="btn btn-primary btn-sm">العودة إلى اشتراكي</a>
              </div>
            }
          </div>
        </div>
      </div>
    </section>
  `,
})
export class ClinicPaymentFrameComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);

  readonly safeUrl = signal<SafeResourceUrl | null>(null);

  ngOnInit(): void {
    const raw = (this.route.snapshot.queryParamMap.get('url') ?? '').trim();
    if (raw && (raw.startsWith('https://') || raw.startsWith('http://'))) {
      this.safeUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(raw));
    }
  }
}
