import { Component, OnInit, computed, inject, signal, ViewEncapsulation } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import type { UserProfileDto } from '../../../core/models';
import { AttachmentService } from '../../../core/services/attachment.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import { ImageFallbackDirective } from '../../../shared/directives';
import { ModalService } from '../../../shared/services';
import { genderLabel, nameInitial } from '../doctor-helpers';

@Component({
  selector: 'app-doctor-profile',
  standalone: true,
  imports: [ReactiveFormsModule, ImageFallbackDirective],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="profile-page">
      <div class="profile-card">
        <div class="profile-card-header">
          <div class="profile-avatar-large">
            @if (avatarUrl()) {
              <img [src]="avatarUrl()" [alt]="fullName()" class="profile-avatar-img" appFallback="avatar" />
            } @else {
              <span>{{ initial(fullName()) }}</span>
            }
          </div>
          <div class="profile-name-row">
            <h2 class="profile-full-name">{{ fullName() }}</h2>
            @if (profile()?.isFreelanceDoctor) {
              <span class="badge badge-info profile-freelance-badge">طبيب مستقل</span>
            }
          </div>
          <p class="profile-role-label">طبيب</p>
          <button type="button" class="btn profile-edit-btn" (click)="openEditModal()">
            <i class="bi bi-pencil-square"></i> تعديل الملف الشخصي
          </button>
        </div>

        <div class="profile-card-body">
          <div class="profile-field">
            <span class="profile-field-icon"><i class="bi bi-envelope" aria-hidden="true"></i></span>
            <span class="profile-field-label">البريد الإلكتروني</span>
            <span class="profile-field-value" dir="ltr">{{ profile()?.email || '—' }}</span>
          </div>
          <div class="profile-field">
            <span class="profile-field-icon"><i class="bi bi-telephone" aria-hidden="true"></i></span>
            <span class="profile-field-label">رقم الهاتف</span>
            <span class="profile-field-value" dir="ltr">{{ profile()?.phoneNumber || '—' }}</span>
          </div>
          <div class="profile-field">
            <span class="profile-field-icon"><i class="bi bi-person" aria-hidden="true"></i></span>
            <span class="profile-field-label">النوع</span>
            <span class="profile-field-value">{{ gender(profile()?.gender) }}</span>
          </div>
          <div class="profile-field">
            <span class="profile-field-icon"><i class="bi bi-calendar3" aria-hidden="true"></i></span>
            <span class="profile-field-label">تاريخ الميلاد</span>
            <span class="profile-field-value">{{ birthDateText() || '—' }}</span>
          </div>
          <div class="profile-field">
            <span class="profile-field-icon"><i class="bi bi-shield-check" aria-hidden="true"></i></span>
            <span class="profile-field-label">الصلاحية</span>
            <span class="profile-field-value">طبيب</span>
          </div>
        </div>
      </div>
    </div>

    @if (editOpen()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" (click)="closeEditModal()">
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content modal-content-custom">
            <div class="modal-header modal-header-custom">
              <h5 class="modal-title">تعديل الملف الشخصي</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeEditModal()"></button>
            </div>
            <div class="modal-body modal-body-custom">
              <form [formGroup]="profileForm" (ngSubmit)="saveProfile()">
                <div class="form-group mb-3">
                  <label class="form-label" for="doctorProfileImageInput">الصورة الشخصية</label>
                  <input
                    type="file"
                    class="form-input"
                    id="doctorProfileImageInput"
                    accept="image/*"
                    (change)="onFileSelected($event)"
                  />
                  @if (previewUrl()) {
                    <div class="profile-image-status">
                      <img [src]="previewUrl()" alt="الصورة الشخصية" appFallback="avatar" />
                      <button
                        type="button"
                        class="btn-icon"
                        title="إزالة الصورة"
                        aria-label="إزالة الصورة الشخصية"
                        (click)="clearSelectedFile()"
                      >
                        <i class="bi bi-x-circle"></i>
                      </button>
                    </div>
                  }
                </div>
                <div class="form-group mb-3">
                  <label class="form-label" for="doctorProfileFullName">الاسم الكامل</label>
                  <input type="text" class="form-input" id="doctorProfileFullName" formControlName="fullName" maxlength="100" />
                </div>
                <div class="form-group mb-3">
                  <label class="form-label" for="doctorProfilePhone">رقم الهاتف</label>
                  <input type="tel" class="form-input" id="doctorProfilePhone" dir="ltr" formControlName="phoneNumber" />
                </div>
                <div class="form-group mb-3">
                  <label class="form-label" for="doctorProfileBirthDate">تاريخ الميلاد</label>
                  <input type="date" class="form-input" id="doctorProfileBirthDate" formControlName="birthDate" />
                </div>
                <div class="form-group mb-3">
                  <label class="form-label" for="doctorProfileGender">النوع</label>
                  <select class="form-select" id="doctorProfileGender" formControlName="gender">
                    <option value="">غير محدد</option>
                    <option value="1">ذكر</option>
                    <option value="2">أنثى</option>
                    <option value="3">آخر</option>
                  </select>
                </div>
              </form>
            </div>
            <div class="modal-footer modal-footer-custom">
              <button type="button" class="btn btn-secondary" (click)="closeEditModal()">إلغاء</button>
              <button type="button" class="btn btn-primary" [disabled]="saving() || profileForm.invalid" (click)="saveProfile()">
                @if (saving()) {
                  جاري الحفظ...
                } @else {
                  حفظ التغييرات
                }
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show"></div>
    }
  `,
})
export class DoctorProfileComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly attachments = inject(AttachmentService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);
  private readonly modal = inject(ModalService);
  private readonly fb = inject(FormBuilder);

  readonly profile = signal<UserProfileDto | null>(null);
  readonly editOpen = signal(false);
  readonly saving = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly previewUrl = signal('');

  readonly fullName = computed(() => this.profile()?.fullName || this.auth.currentUser()?.fullName || 'طبيب');
  readonly avatarUrl = computed(() => this.urlResolver.resolve(this.profile()?.profilePictureUrl ?? this.auth.currentUser()?.profilePictureUrl));
  readonly birthDateText = computed(() => {
    const bd = this.profile()?.birthDate;
    if (!bd) return '';
    const date = bd.slice(0, 10);
    return date.startsWith('0001-') ? '' : date;
  });

  readonly profileForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phoneNumber: [''],
    birthDate: [''],
    gender: [''],
  });

  readonly initial = nameInitial;
  readonly gender = genderLabel;

  ngOnInit(): void {
    this.loadProfile();
  }

  private loadProfile(): void {
    this.auth.getProfile().subscribe({
      next: (data) => this.profile.set(data),
      error: () => {
        const ctx = this.auth.currentUser();
        if (ctx) {
          this.profile.set({
            id: ctx.id,
            fullName: ctx.fullName,
            email: ctx.email,
            phoneNumber: '',
            profilePictureUrl: ctx.profilePictureUrl,
            isFreelanceDoctor: ctx.isFreelanceDoctor,
          });
        }
      },
    });
  }

  openEditModal(): void {
    const p = this.profile();
    this.selectedFile.set(null);
    this.previewUrl.set(this.avatarUrl());
    this.profileForm.patchValue({
      fullName: p?.fullName || this.auth.currentUser()?.fullName || '',
      phoneNumber: p?.phoneNumber ?? '',
      birthDate: this.birthDateText(),
      gender: p?.gender != null ? String(p.gender) : '',
    });
    this.editOpen.set(true);
  }

  closeEditModal(): void {
    this.editOpen.set(false);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.selectedFile.set(file);
    const reader = new FileReader();
    reader.onload = () => this.previewUrl.set(String(reader.result ?? ''));
    reader.readAsDataURL(file);
  }

  clearSelectedFile(): void {
    this.selectedFile.set(null);
    this.previewUrl.set(this.avatarUrl());
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.modal.error('يرجى إدخال الاسم الكامل');
      return;
    }
    this.saving.set(true);
    const file = this.selectedFile();
    if (file) {
      this.attachments.uploadAttachment({ file, place: 1, fileType: 0 }).subscribe({
        next: (uploadedUrl) => {
          this.submitUpdate(uploadedUrl);
        },
        error: () => {
          this.saving.set(false);
          this.modal.error('تعذر رفع الصورة الشخصية');
        },
      });
    } else {
      this.submitUpdate(undefined);
    }
  }

  private submitUpdate(profilePictureUrl?: string): void {
    const f = this.profileForm.getRawValue();
    this.auth
      .updateProfile({
        fullName: f.fullName.trim(),
        phoneNumber: f.phoneNumber.trim() || null,
        birthDate: f.birthDate || null,
        gender: f.gender ? Number(f.gender) : null,
        ...(profilePictureUrl ? { profilePictureUrl } : {}),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.editOpen.set(false);
          this.modal.success('تم تحديث الملف الشخصي بنجاح');
          this.loadProfile();
        },
        error: (err) => {
          this.saving.set(false);
          this.modal.error(err?.message || 'حدث خطأ أثناء تحديث الملف الشخصي');
        },
      });
  }
}
