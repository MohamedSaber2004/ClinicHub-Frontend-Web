import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import type { UserProfileDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services/modal.service';

@Component({
  selector: 'app-clinic-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, SkeletonComponent],
  template: `
    <div class="co-page">
      <div class="page-header co-page-head">
        <div>
          <h2 class="page-title">
            <span class="page-title-icon">
              <i class="bi bi-person-circle"></i>
            </span>
            الملف الشخصي
          </h2>
          <p class="page-header-subtitle">عرض وتحديث بيانات حسابك الشخصي</p>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      }

      @if (loading()) {
        <div class="empty-state">
          <app-skeleton variant="profile" ariaLabel="جاري تحميل الملف الشخصي..." />
        </div>
      } @else {
        <div class="detail-card settings-card co-section">
          <div class="detail-section-header">
            <h5><i class="bi bi-person-lines-fill"></i> البيانات الأساسية</h5>
          </div>
          <form [formGroup]="form" (ngSubmit)="saveProfile()">
            <div class="co-fields">
              <div class="form-group co-field--6">
                <label class="form-label" for="profFullName">الاسم الكامل</label>
                <input id="profFullName" type="text" class="form-input" formControlName="fullName" />
              </div>
              <div class="form-group co-field--6">
                <label class="form-label" for="profEmail">البريد الإلكتروني</label>
                <input id="profEmail" type="email" class="form-input" [value]="profile()?.email || ''" disabled />
              </div>
              <div class="form-group co-field--6">
                <label class="form-label" for="profPhone">رقم الهاتف</label>
                <input id="profPhone" type="tel" class="form-input" formControlName="phoneNumber" />
              </div>
              <div class="form-group co-field--6">
                <label class="form-label" for="profBirthDate">تاريخ الميلاد</label>
                <input id="profBirthDate" type="date" class="form-input" formControlName="birthDate" />
              </div>
            </div>
            <div class="co-save-bar">
              <span class="co-save-info">
                <i class="bi bi-shield-check"></i>
                <span class="co-save-summary">تُحفظ التغييرات على حسابك مباشرة.</span>
              </span>
              <span class="co-save-btns">
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'جاري الحفظ...' : 'حفظ التغييرات' }}
                </button>
              </span>
            </div>
          </form>
        </div>
      }
    </div>
  `,
})
export class ClinicProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly profile = signal<UserProfileDto | null>(null);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phoneNumber: [''],
    birthDate: [''],
  });

  ngOnInit(): void {
    this.authService.getProfile().subscribe({
      next: (p) => {
        this.profile.set(p);
        this.form.patchValue({
          fullName: p.fullName || '',
          phoneNumber: p.phoneNumber || '',
          birthDate: p.birthDate ? p.birthDate.slice(0, 10) : '',
        });
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message || 'تعذر تحميل الملف الشخصي');
        this.loading.set(false);
      },
    });
  }

  saveProfile(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.authService
      .updateProfile({
        fullName: raw.fullName.trim(),
        phoneNumber: raw.phoneNumber.trim() || null,
        birthDate: raw.birthDate || null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.modalService.success('تم تحديث الملف الشخصي بنجاح.');
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.modalService.error(err.message || 'تعذر تحديث الملف الشخصي.');
        },
      });
  }
}
