import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import { AttachmentService } from '../../../core/services/attachment.service';
import { MediaType } from '../../../core/models';
import { ImageFallbackDirective, SkeletonComponent, ToastService } from '../../../shared';

@Component({
  selector: 'app-admin-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ImageFallbackDirective, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-person-circle" aria-hidden="true"></i></span>
            الملف الشخصي
          </h1>
          <p class="page-header-subtitle">تحديث بيانات حساب المشرف العام</p>
        </div>
      </div>

      <div class="card p-4">
        @if (loading()) {
          <app-skeleton variant="profile" ariaLabel="جاري تحميل البيانات..." />
        } @else {
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="d-flex align-items-center gap-3 mb-4">
              <img
                [src]="avatarUrl() || '/img/avatar-placeholder.svg'"
                alt="الصورة الشخصية"
                appFallback="avatar"
                class="rounded-circle"
                width="72"
                height="72"
              />
              <div>
                <label class="btn btn-ghost btn-sm mb-0">
                  <i class="bi bi-camera" aria-hidden="true"></i>
                  تغيير الصورة
                  <input type="file" class="d-none" accept="image/*" (change)="onAvatarChange($event)" />
                </label>
                @if (uploading()) {
                  <div class="small text-muted mt-1">جاري الرفع...</div>
                }
              </div>
            </div>

            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">الاسم الكامل</label>
                <input type="text" class="form-input" formControlName="fullName" />
              </div>
              <div class="col-md-6">
                <label class="form-label">البريد الإلكتروني</label>
                <input type="email" class="form-input" formControlName="email" [readonly]="true" />
              </div>
              <div class="col-md-6">
                <label class="form-label">رقم الهاتف</label>
                <input type="text" class="form-input" formControlName="phoneNumber" />
              </div>
              <div class="col-md-6">
                <label class="form-label">تاريخ الميلاد</label>
                <input type="date" class="form-input" formControlName="birthDate" />
              </div>
              <div class="col-md-6">
                <label class="form-label">النوع</label>
                <select class="form-select" formControlName="gender">
                  <option [ngValue]="1">ذكر</option>
                  <option [ngValue]="2">أنثى</option>
                </select>
              </div>
            </div>

            <div class="mt-4 d-flex justify-content-end">
              <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving() || uploading()">
                {{ saving() ? 'جاري الحفظ...' : 'حفظ التغييرات' }}
              </button>
            </div>
          </form>
        }
      </div>
    </div>
  `,
})
export class AdminProfileComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly uploading = signal<boolean>(false);
  readonly avatarUrl = signal<string | null>(null);
  private uploadedImagePath: string | null = null;

  readonly form = this.fb.group({
    fullName: ['', Validators.required],
    email: [''],
    phoneNumber: [''],
    birthDate: [''],
    gender: [1],
  });

  ngOnInit(): void {
    this.authService.getProfile().subscribe({
      next: (p) => {
        this.form.patchValue({
          fullName: p.fullName ?? '',
          email: p.email ?? '',
          phoneNumber: p.phoneNumber ?? '',
          birthDate: p.birthDate ? p.birthDate.slice(0, 10) : '',
          gender: p.gender ?? 1,
        });
        this.avatarUrl.set(p.profilePictureUrl ?? null);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر تحميل الملف الشخصي');
        this.loading.set(false);
      },
    });
  }

  onAvatarChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.uploading.set(true);
    this.attachmentService.uploadAttachment({ file, place: 1, fileType: MediaType.Image }).subscribe({
      next: (fileName) => {
        this.uploadedImagePath = fileName;
        this.uploading.set(false);
        this.toast.success('تم رفع الصورة بنجاح');
      },
      error: (err) => {
        this.toast.error(err?.message || 'فشل رفع الصورة');
        this.uploading.set(false);
      },
    });
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.authService
      .updateProfile({
        fullName: v.fullName || null,
        phoneNumber: v.phoneNumber || null,
        birthDate: v.birthDate || null,
        gender: v.gender ?? null,
        profileImageUrl: this.uploadedImagePath,
      })
      .subscribe({
        next: () => {
          this.toast.success('تم تحديث الملف الشخصي بنجاح');
          this.saving.set(false);
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تحديث الملف الشخصي');
          this.saving.set(false);
        },
      });
  }
}
