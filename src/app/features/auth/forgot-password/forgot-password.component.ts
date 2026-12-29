import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card">
        <div class="auth-logo-section">
          <img src="/logo.png" alt="Doctory" class="brand-logo-img brand-logo-img--auth" />
          <span class="auth-logo-text">Doctory</span>
        </div>

        <h3 class="auth-title">نسيت كلمة المرور</h3>
        <ol class="auth-steps" aria-label="خطوات استعادة كلمة المرور">
          <li class="auth-step is-current">البريد الإلكتروني</li>
          <li class="auth-step">رمز التحقق</li>
          <li class="auth-step">كلمة المرور الجديدة</li>
        </ol>
        <p class="auth-description">
          أدخل بريدك الإلكتروني المسجل وسنقوم بإرسال رمز تحقق لتتمكن من إعادة تعيين كلمة المرور الخاصة بك.
        </p>

        @if (errorMessage()) {
          <div class="alert alert-danger text-center auth-alert" role="alert">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="auth-input-group">
            <label class="auth-form-label" for="email">البريد الإلكتروني (Gmail)</label>
            <span class="auth-input-icon"><i class="bi bi-envelope" aria-hidden="true"></i></span>
            <input
              class="auth-form-control"
              [class.input-invalid]="form.controls.email.invalid && form.controls.email.touched"
              type="email"
              id="email"
              formControlName="email"
              placeholder="example@gmail.com"
              autocomplete="email"
            />
            @if (form.controls.email.invalid && form.controls.email.touched) {
              <span class="field-error">يرجى إدخال بريد إلكتروني صحيح</span>
            }
          </div>

          <button type="submit" class="auth-btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'جاري الإرسال...' : 'إرسال رمز التحقق' }}
          </button>
        </form>

        <div class="auth-footer-links">
          <a routerLink="/auth/login" class="auth-link">العودة لتسجيل الدخول</a>
        </div>
      </div>
    </div>
  `,
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  submit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const email = this.form.controls.email.value.trim();
    this.submitting.set(true);

    this.authService.forgetPassword({ email }).subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/auth/verify-code'], { queryParams: { email } });
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.errorMessage.set(
          err instanceof Error ? err.message : 'حدث خطأ في إرسال رمز التحقق',
        );
      },
    });
  }
}
