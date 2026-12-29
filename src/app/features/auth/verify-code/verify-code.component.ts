import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-verify-code',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card">
        <div class="auth-logo-section">
          <img src="/logo.png" alt="Doctory" class="brand-logo-img brand-logo-img--auth" />
          <span class="auth-logo-text">Doctory</span>
        </div>

        <h3 class="auth-title">رمز التحقق</h3>

        <ol class="auth-steps" aria-label="خطوات استعادة كلمة المرور">
          <li class="auth-step is-done">البريد الإلكتروني</li>
          <li class="auth-step is-current">رمز التحقق</li>
          <li class="auth-step">كلمة المرور الجديدة</li>
        </ol>

        <p class="auth-description">
          تم إرسال رمز التحقق إلى:<br />
          <strong class="auth-email">{{ email() || 'البريد الإلكتروني' }}</strong>
        </p>

        @if (errorMessage()) {
          <div class="alert alert-danger text-center auth-alert" role="alert">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="auth-input-group">
            <label class="auth-form-label auth-code-label" for="verificationCode">
              أدخل رمز التحقق المكون من 6 أرقام
            </label>
            <input
              class="auth-form-control auth-code-input"
              [class.input-invalid]="form.controls.verificationCode.invalid && form.controls.verificationCode.touched"
              type="text"
              id="verificationCode"
              formControlName="verificationCode"
              placeholder="••••••"
              maxlength="6"
              inputmode="numeric"
              autocomplete="off"
            />
            @if (form.controls.verificationCode.invalid && form.controls.verificationCode.touched) {
              <span class="field-error">يجب إدخال رمز تحقق مكون من 6 أرقام</span>
            }
          </div>

          <button type="submit" class="auth-btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'جاري التحقق...' : 'تحقق من الرمز' }}
          </button>
        </form>

        <div class="auth-footer-links">
          <a routerLink="/auth/forgot-password" class="auth-link">تغيير البريد الإلكتروني</a>
          <a routerLink="/auth/login" class="auth-link">العودة لتسجيل الدخول</a>
        </div>
      </div>
    </div>
  `,
})
export class VerifyCodeComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly email = signal('');
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    verificationCode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  ngOnInit(): void {
    this.email.set(this.route.snapshot.queryParamMap.get('email') ?? '');
  }

  submit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const email = this.email();
    const token = this.form.controls.verificationCode.value.trim();
    this.submitting.set(true);

    this.authService.verifyResetToken({ email, token }).subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/auth/reset-password'], {
          queryParams: { email, token },
        });
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.errorMessage.set(
          err instanceof Error ? err.message : 'رمز التحقق غير صحيح أو منتهي الصلاحية',
        );
      },
    });
  }
}
