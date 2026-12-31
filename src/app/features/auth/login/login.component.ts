import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, AuthenticatedApiError } from '../../../core/auth/auth.service';
import { DevicePlatform, UserRole } from '../../../core/models';
import { FcmService } from '../../../core/services/fcm.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card">
        <div class="auth-logo-section">
          <img src="/logo.png" alt="Doctory" class="brand-logo-img brand-logo-img--auth" />
          <span class="auth-logo-text">Doctory</span>
        </div>

        <h3 class="auth-title">تسجيل الدخول</h3>

        @if (successMessage()) {
          <div class="alert alert-success text-center auth-alert" role="status">
            {{ successMessage() }}
          </div>
        }

        @if (hasActiveSession()) {
          <div class="alert alert-warning text-center auth-alert" role="status">
            أنت مسجّل حالياً بحساب آخر في هذا المتصفح — تسجيل الدخول الآن سيستبدل الجلسة الحالية.
          </div>
        }

        @if (errorMessage()) {
          <div class="alert alert-danger text-center auth-alert" role="alert">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" id="loginForm" novalidate>
          <div class="auth-input-group">
            <label class="auth-form-label" for="email">البريد الإلكتروني (Gmail)</label>
            <span class="auth-input-icon"><i class="bi bi-envelope" aria-hidden="true"></i></span>
            <input
              class="auth-form-control"
              [class.input-invalid]="isInvalid('email')"
              type="email"
              id="email"
              formControlName="email"
              placeholder="example@gmail.com"
              autocomplete="username"
            />
            @if (isInvalid('email')) {
              <span class="field-error">يرجى إدخال بريد إلكتروني صحيح</span>
            }
          </div>

          <div class="auth-input-group">
            <label class="auth-form-label" for="password">كلمة المرور</label>
            <span class="auth-input-icon"><i class="bi bi-lock" aria-hidden="true"></i></span>
            <input
              class="auth-form-control"
              [class.input-invalid]="isInvalid('password')"
              type="password"
              id="password"
              formControlName="password"
              placeholder="أدخل كلمة المرور"
              autocomplete="current-password"
            />
            @if (isInvalid('password')) {
              <span class="field-error">كلمة المرور مطلوبة</span>
            }
          </div>

          <button type="submit" class="auth-btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول' }}
          </button>
        </form>

        <div class="auth-footer-links">
          <a routerLink="/auth/forgot-password" class="auth-link">نسيت كلمة المرور؟</a>
          <a routerLink="/" class="auth-link">العودة للرئيسية</a>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly fcmService = inject(FcmService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly hasActiveSession = signal(false);
  private returnUrl: string | null = null;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.hasActiveSession.set(this.authService.isAuthenticated());
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const msg = this.route.snapshot.queryParamMap.get('message');
    if (msg) {
      this.successMessage.set(msg);
    }
  }

  isInvalid(controlName: 'email' | 'password'): boolean {
    const c = this.form.controls[controlName];
    return c.invalid && (c.dirty || c.touched);
  }

  submit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    const { email, password } = this.form.getRawValue();
    const cachedToken = this.fcmService.fcmToken();

    this.authService
      .login({
        email: email.trim(),
        password,
        fcmToken: cachedToken ?? undefined,
        devicePlatform: cachedToken ? DevicePlatform.Web : undefined,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          if (this.authService.role() === UserRole.Patient) {
            this.authService.logout(false);
            this.errorMessage.set('عذراً، هذا الحساب حساب مريض وليس لديه صلاحية الدخول إلى لوحة التحكم.');
            return;
          }
          const target =
            this.returnUrl && this.returnUrl.startsWith('/')
              ? this.returnUrl
              : this.authService.getDefaultRouteForRole();
          void this.router.navigateByUrl(target);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          if (err instanceof AuthenticatedApiError) {
            if (err.statusCode === 403 || err.message.includes('اشتراك')) {
              void this.router.navigate(['/subscription-required']);
              return;
            }
          }
          const msg =
            err instanceof Error ? err.message : 'فشل تسجيل الدخول، يرجى التحقق من البيانات';
          this.errorMessage.set(msg);
        },
      });
  }
}
