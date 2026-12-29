import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-verification-approved',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card text-center">
        <div class="auth-logo-section mb-4">
          <img src="/logo.png" alt="Doctory" class="brand-logo-img brand-logo-img--auth" />
          <span class="auth-logo-text">Doctory</span>
        </div>

        @if (errorMessage()) {
          <h3 class="auth-title text-danger">خطأ في التحقق</h3>
          <div class="alert alert-danger auth-alert" role="alert">
            {{ errorMessage() }}
          </div>
          <div class="mt-4">
            <a routerLink="/auth/login" class="auth-btn-primary d-inline-block text-decoration-none">
              الذهاب لتسجيل الدخول
            </a>
          </div>
        } @else {
          <h3 class="auth-title">تم التحقق بنجاح</h3>
          <p class="auth-description">جاري إعادة توجيهك إلى صفحة الاشتراكات...</p>
        }
      </div>
    </div>
  `,
})
export class VerificationApprovedComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const token = qp.get('token');
    const status = qp.get('status');
    const userId = qp.get('userId');
    const role = qp.get('role');

    if (status && status.toLowerCase() === 'rejected') {
      this.errorMessage.set('تم رفض طلب التحقق. يرجى مراجعة البيانات وإعادة المحاولة.');
      return;
    }

    if (token) {
      this.authService.persistTokens(token);
      if (userId || role) {
        this.authService.setSessionFromAuthResponse({
          id: userId ?? '',
          email: '',
          fullName: '',
          roles: role ?? '',
          accessToken: token,
        });
      }
      setTimeout(() => {
        void this.router.navigate(['/subscriptions']);
      }, 1500);
      return;
    }

    this.errorMessage.set('رابط التحقق غير صالح أو منتهي الصلاحية.');
  }
}
