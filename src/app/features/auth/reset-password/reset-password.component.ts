import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { ModalService } from '../../../shared/services/modal.service';

function passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
  const newPassword = group.get('newPassword')?.value;
  const confirmPassword = group.get('confirmPassword')?.value;
  if (newPassword && confirmPassword && newPassword !== confirmPassword) {
    return { passwordsMismatch: true };
  }
  return null;
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card">
        <div class="auth-logo-section">
          <img src="/logo.png" alt="Doctory" class="brand-logo-img brand-logo-img--auth" />
          <span class="auth-logo-text">Doctory</span>
        </div>

        <h3 class="auth-title">تعيين كلمة مرور جديدة</h3>

        <ol class="auth-steps" aria-label="خطوات استعادة كلمة المرور">
          <li class="auth-step is-done">البريد الإلكتروني</li>
          <li class="auth-step is-done">رمز التحقق</li>
          <li class="auth-step is-current">كلمة المرور الجديدة</li>
        </ol>

        <p class="auth-description">
          يرجى إدخال كلمة المرور الجديدة وتأكيدها لحسابك:<br />
          <strong class="auth-email">{{ email() }}</strong>
        </p>

        @if (errorMessage()) {
          <div class="alert alert-danger text-center auth-alert" role="alert">
            {{ errorMessage() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="auth-input-group">
            <label class="auth-form-label" for="newPassword">كلمة المرور الجديدة</label>
            <span class="auth-input-icon"><i class="bi bi-lock" aria-hidden="true"></i></span>
            <input
              class="auth-form-control"
              [class.input-invalid]="form.controls.newPassword.invalid && form.controls.newPassword.touched"
              type="password"
              id="newPassword"
              formControlName="newPassword"
              placeholder="أدخل كلمة المرور الجديدة"
              autocomplete="new-password"
            />
            @if (form.controls.newPassword.invalid && form.controls.newPassword.touched) {
              <span class="field-error">كلمة المرور الجديدة مطلوبة (6 أحرف على الأقل)</span>
            }
          </div>

          <div class="auth-input-group">
            <label class="auth-form-label" for="confirmPassword">تأكيد كلمة المرور الجديدة</label>
            <span class="auth-input-icon"><i class="bi bi-lock" aria-hidden="true"></i></span>
            <input
              class="auth-form-control"
              [class.input-invalid]="(form.controls.confirmPassword.invalid || form.hasError('passwordsMismatch')) && form.controls.confirmPassword.touched"
              type="password"
              id="confirmPassword"
              formControlName="confirmPassword"
              placeholder="أعد إدخال كلمة المرور للتأكيد"
              autocomplete="new-password"
            />
            @if (form.hasError('passwordsMismatch') && form.controls.confirmPassword.touched) {
              <span class="field-error">كلمتا المرور غير متطابقتين</span>
            }
          </div>

          <button type="submit" class="auth-btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'جاري الحفظ...' : 'حفظ وتحديث كلمة المرور' }}
          </button>
        </form>

        <div class="auth-footer-links">
          <a routerLink="/auth/login" class="auth-link">العودة لتسجيل الدخول</a>
        </div>
      </div>
    </div>
  `,
})
export class ResetPasswordComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly email = signal('');
  private token = '';
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatchValidator },
  );

  ngOnInit(): void {
    this.email.set(this.route.snapshot.queryParamMap.get('email') ?? '');
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
  }

  submit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { newPassword, confirmPassword } = this.form.getRawValue();
    this.submitting.set(true);

    this.authService
      .resetPassword({
        email: this.email(),
        token: this.token,
        newPassword,
        confirmPassword,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.modalService.success('تم تحديث كلمة المرور بنجاح، يمكنك الآن تسجيل الدخول.');
          void this.router.navigate(['/auth/login']);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.errorMessage.set(
            err instanceof Error ? err.message : 'حدث خطأ في إعادة تعيين كلمة المرور',
          );
        },
      });
  }
}
