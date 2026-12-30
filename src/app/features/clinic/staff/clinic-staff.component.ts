import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import type { StaffDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ImageFallbackDirective } from '../../../shared/directives/image-fallback.directive';
import { ModalService } from '../../../shared/services/modal.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-staff',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, DatePipe, PaginationComponent, ImageFallbackDirective, SkeletonComponent],
  template: `
    <div class="co-page">
      <div class="page-header co-page-head">
        <div>
          <h2 class="page-title">
            <span class="page-title-icon">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
                <path d="M17 11v6h2v2h-6v-2h2v-6h-2l-3 3-3-3H5.01L3 11l3 3h2l3-3 3 3h2l3-3zM13 5h6a2 2 0 0 1 2 2v2.93l-2-.67V7H5v2.26l-2 .67V7c0-1.1.9-2 2-2h6V3h4z" />
              </svg>
            </span>
            إدارة الموظفين
          </h2>
          <p class="page-header-subtitle">حسابات موظفي العيادة وصلاحياتهم وبيانات الدخول الخاصة بهم</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary" (click)="openCreateModal()">
            <i class="bi bi-person-plus"></i> تسجيل موظف جديد
          </button>
        </div>
      </div>

      @if (maxStaff() !== null) {
        <div class="plan-info-bar co-plan">
          <div class="plan-info-item">
            <span class="plan-info-label">الحد الأقصى للموظفين في باقتك</span>
            <span class="plan-info-value">{{ maxStaff() }} موظف</span>
          </div>
          <span class="co-muted">لزيادة الحد الأقصى، قم بترقية باقتك.</span>
          <a routerLink="/clinic/my-subscription" class="plan-info-link">
            ترقية الباقة <i class="bi bi-arrow-left"></i>
          </a>
        </div>
      }

      <div class="table-card co-filter-card">
        <form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="co-filter-form">
          <div class="form-group mb-0">
            <label class="form-label" for="staffSearchTerm">بحث</label>
            <input
              id="staffSearchTerm"
              type="text"
              formControlName="searchTerm"
              class="form-input w-100"
              placeholder="ابحث باسم الموظف أو البريد الإلكتروني..."
            />
          </div>
          <div class="form-group mb-0">
            <label class="form-label" for="staffStatusFilter">الحالة</label>
            <select id="staffStatusFilter" formControlName="isActive" class="form-select w-100">
              <option value="">الجميع</option>
              <option value="true">نشط</option>
              <option value="false">غير نشط</option>
            </select>
          </div>
          <div class="form-group mb-0">
            <button type="submit" class="btn btn-primary">
              <i class="bi bi-search"></i> بحث
            </button>
          </div>
        </form>

        <div class="co-chips">
          <span class="co-label">تصفية سريعة</span>
          <button
            type="button"
            class="chip"
            [class.active]="selectedStatus() === ''"
            (click)="quickFilterStatus('')"
          >
            الجميع
          </button>
          <button
            type="button"
            class="chip"
            [class.active]="selectedStatus() === 'true'"
            (click)="quickFilterStatus('true')"
          >
            نشط
          </button>
          <button
            type="button"
            class="chip"
            [class.active]="selectedStatus() === 'false'"
            (click)="quickFilterStatus('false')"
          >
            غير نشط
          </button>
          <span class="co-chip-spacer"></span>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      }

      <div class="table-card co-roster">
        <div class="table-card-header co-roster-head">
          <h3 class="table-card-title mb-0">قائمة الموظفين</h3>
          <span class="co-count"><i class="bi bi-person-badge"></i> إجمالي: {{ totalCount() }} موظف</span>
        </div>

        @if (loading()) {
          <div class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="6" ariaLabel="جاري تحميل قائمة الموظفين..." /></div>
        } @else if (staffList().length === 0) {
          <div class="empty-state">
            <div class="icon-wrapper icon-wrapper--primary">
              <i class="bi bi-person-badge"></i>
            </div>
            <p class="empty-desc">لا يوجد موظفون مسجلون في العيادة</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>الموظف</th>
                  <th>البريد الإلكتروني</th>
                  <th>رقم الهاتف</th>
                  <th>الحالة</th>
                  <th>تاريخ التسجيل</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                @for (staff of staffList(); track staff.id) {
                  <tr>
                    <td>
                      <div class="co-user">
                        @if (staff.image) {
                          <img
                            [src]="staff.image"
                            [alt]="staff.fullName"
                            class="avatar avatar--sm avatar--circle co-avatar"
                            appFallback="avatar"
                          />
                        } @else {
                          <span class="avatar avatar--sm avatar--circle co-avatar">
                            {{ (staff.fullName || 'م').charAt(0) }}
                          </span>
                        }
                        <span class="co-user-body">
                          <span class="co-user-name">{{ staff.fullName }}</span>
                        </span>
                      </div>
                    </td>
                    <td>{{ staff.email || '—' }}</td>
                    <td class="tabular">{{ staff.phoneNumber || '—' }}</td>
                    <td>
                      <span
                        class="badge badge--dot"
                        [class.badge-success]="staff.isActive"
                        [class.badge-danger]="!staff.isActive"
                      >
                        {{ staff.isActive ? 'نشط' : 'غير نشط' }}
                      </span>
                    </td>
                    <td class="tabular">{{ staff.createdAt | date: 'yyyy-MM-dd' }}</td>
                    <td>
                      <div class="table-actions">
                        <button
                          type="button"
                          class="btn btn-sm btn-outline"
                          title="تعديل"
                          (click)="openEditModal(staff)"
                        >
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm btn-outline"
                          title="تغيير كلمة المرور"
                          (click)="openPasswordModal(staff)"
                        >
                          <i class="bi bi-key"></i>
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-danger"
                          title="حذف"
                          (click)="confirmDelete(staff)"
                        >
                          <i class="bi bi-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <app-pagination
          [totalCount]="totalCount()"
          [pageNumber]="pageNumber()"
          [pageSize]="pageSize()"
          [totalPages]="totalPages()"
          (pageChange)="onPageChange($event)"
        />
      </div>
    </div>

    <!-- Create / Edit Staff Modal -->
    @if (showFormModal()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">{{ editingStaff() ? 'تعديل بيانات الموظف' : 'تسجيل موظف جديد' }}</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeFormModal()"></button>
            </div>
            <form [formGroup]="staffForm" (ngSubmit)="submitStaff()">
              <div class="modal-body-custom">
                <div class="form-group">
                  <label class="form-label" for="staffFullName">الاسم الكامل</label>
                  <input id="staffFullName" type="text" class="form-input" formControlName="fullName" />
                </div>
                @if (!editingStaff()) {
                  <div class="form-group">
                    <label class="form-label" for="staffEmail">البريد الإلكتروني</label>
                    <input id="staffEmail" type="email" class="form-input" formControlName="email" />
                  </div>
                }
                <div class="form-group">
                  <label class="form-label" for="staffPhone">رقم الهاتف</label>
                  <input id="staffPhone" type="tel" class="form-input" formControlName="phoneNumber" />
                </div>
                @if (!editingStaff()) {
                  <div class="form-group">
                    <label class="form-label" for="staffPassword">كلمة المرور</label>
                    <input id="staffPassword" type="password" class="form-input" formControlName="password" />
                  </div>
                }
                @if (editingStaff()) {
                  <div class="form-group">
                    <label class="form-toggle">
                      <input type="checkbox" formControlName="isActive" />
                      <span class="toggle-track"></span>
                      <span class="toggle-label">الموظف نشط</span>
                    </label>
                  </div>
                }
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="closeFormModal()">إلغاء</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'جاري الحفظ...' : (editingStaff() ? 'حفظ التعديلات' : 'تسجيل الموظف') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="closeFormModal()"></div>
    }

    <!-- Password Modal -->
    @if (passwordTarget()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">تغيير كلمة مرور الموظف: {{ passwordTarget()!.fullName }}</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closePasswordModal()"></button>
            </div>
            <form [formGroup]="passwordForm" (ngSubmit)="submitPasswordChange()">
              <div class="modal-body-custom">
                <div class="form-group">
                  <label class="form-label" for="staffNewPass">كلمة المرور الجديدة</label>
                  <input id="staffNewPass" type="password" class="form-input" formControlName="newPassword" />
                </div>
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="closePasswordModal()">إلغاء</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'جاري التحديث...' : 'تحديث كلمة المرور' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="closePasswordModal()"></div>
    }
  `,
})
export class ClinicStaffComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clinicApi = inject(ClinicApiService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly toastService = inject(ToastService);

  readonly maxStaff = computed(() => this.authService.currentUser()?.maxStaff ?? null);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly staffList = signal<StaffDto[]>([]);

  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly selectedStatus = signal('');

  readonly showFormModal = signal(false);
  readonly editingStaff = signal<StaffDto | null>(null);
  readonly passwordTarget = signal<StaffDto | null>(null);

  readonly filterForm = this.fb.nonNullable.group({
    searchTerm: [''],
    isActive: [''],
  });

  readonly staffForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    email: [''],
    phoneNumber: ['', Validators.required],
    password: [''],
    isActive: [true],
  });

  readonly passwordForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
  });

  ngOnInit(): void {
    this.loadStaff();
  }

  loadStaff(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const { searchTerm, isActive } = this.filterForm.getRawValue();
    this.selectedStatus.set(isActive);
    const activeBool = isActive === 'true' ? true : isActive === 'false' ? false : null;

    this.clinicApi.getStaff(this.pageNumber(), this.pageSize(), searchTerm, activeBool).subscribe({
      next: (res) => {
        this.staffList.set(res.items);
        this.totalCount.set(res.totalCount);
        this.totalPages.set(res.totalPages);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message || 'حدث خطأ في جلب قائمة الموظفين');
        this.loading.set(false);
      },
    });
  }

  applyFilters(): void {
    this.pageNumber.set(1);
    this.loadStaff();
  }

  quickFilterStatus(status: string): void {
    this.filterForm.patchValue({ isActive: status });
    this.pageNumber.set(1);
    this.loadStaff();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadStaff();
  }

  openCreateModal(): void {
    this.editingStaff.set(null);
    this.staffForm.reset({ fullName: '', email: '', phoneNumber: '', password: '', isActive: true });
    this.staffForm.controls.email.setValidators([Validators.required, Validators.email]);
    this.staffForm.controls.password.setValidators([Validators.required, Validators.minLength(6)]);
    this.staffForm.controls.email.updateValueAndValidity();
    this.staffForm.controls.password.updateValueAndValidity();
    this.showFormModal.set(true);
  }

  openEditModal(staff: StaffDto): void {
    this.editingStaff.set(staff);
    this.patchStaffForm(staff);
    this.staffForm.controls.email.clearValidators();
    this.staffForm.controls.password.clearValidators();
    this.staffForm.controls.email.updateValueAndValidity();
    this.staffForm.controls.password.updateValueAndValidity();
    this.showFormModal.set(true);

    this.clinicApi.getStaffById(staff.id).subscribe({
      next: (fresh) => {
        if (this.editingStaff()?.id === staff.id && fresh) {
          this.editingStaff.set({ ...staff, ...fresh });
          this.patchStaffForm({ ...staff, ...fresh });
        }
      },
      error: () => {
        // Keep the form populated with list row data if detail fetch fails
      },
    });
  }

  private patchStaffForm(staff: StaffDto): void {
    const rec = staff as unknown as Record<string, unknown>;
    const fullName =
      staff.fullName ||
      (typeof rec['name'] === 'string' ? rec['name'] : '') ||
      (typeof rec['userFullName'] === 'string' ? rec['userFullName'] : '') ||
      '';
    const email =
      staff.email ||
      (typeof rec['userEmail'] === 'string' ? rec['userEmail'] : '') ||
      '';
    const phoneNumber =
      staff.phoneNumber ||
      (typeof rec['phone'] === 'string' ? rec['phone'] : '') ||
      (typeof rec['mobile'] === 'string' ? rec['mobile'] : '') ||
      '';

    this.staffForm.reset({
      fullName,
      email,
      phoneNumber,
      password: '',
      isActive: staff.isActive !== false,
    });
  }

  closeFormModal(): void {
    this.showFormModal.set(false);
    this.editingStaff.set(null);
  }

  submitStaff(): void {
    if (this.staffForm.invalid) {
      this.staffForm.markAllAsTouched();
      this.modalService.error('يرجى التحقق من جميع الحقول المطلوبة.');
      return;
    }

    const clinicId = this.authService.clinicId();
    const raw = this.staffForm.getRawValue();
    this.saving.set(true);

    const editing = this.editingStaff();
    const request$ = editing
      ? this.clinicApi.updateStaff(editing.id, {
          fullName: raw.fullName,
          phoneNumber: raw.phoneNumber,
          isActive: raw.isActive,
        })
      : this.clinicApi.createStaff({
          fullName: raw.fullName,
          email: raw.email,
          phoneNumber: raw.phoneNumber,
          password: raw.password,
          clinicId: clinicId || '',
        });

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeFormModal();
        this.toastService.success(editing ? 'تم تحديث بيانات الموظف بنجاح' : 'تم تسجيل الموظف بنجاح');
        this.loadStaff();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.modalService.error(err.message || 'تعذر حفظ بيانات الموظف');
      },
    });
  }

  openPasswordModal(staff: StaffDto): void {
    this.passwordTarget.set(staff);
    this.passwordForm.reset({ newPassword: '' });
  }

  closePasswordModal(): void {
    this.passwordTarget.set(null);
  }

  submitPasswordChange(): void {
    const target = this.passwordTarget();
    if (!target || this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.clinicApi.changeStaffPassword(target.id, this.passwordForm.getRawValue().newPassword).subscribe({
      next: () => {
        this.saving.set(false);
        this.closePasswordModal();
        this.modalService.success('تم تغيير كلمة مرور الموظف بنجاح.');
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.modalService.error(err.message || 'تعذر تغيير كلمة المرور');
      },
    });
  }

  async confirmDelete(staff: StaffDto): Promise<void> {
    const displayName = staff.fullName?.trim() || 'هذا الموظف';
    const confirmed = await this.modalService.confirm(
      `هل أنت متأكد من حذف الموظف "${displayName}"؟`,
      { title: 'تأكيد حذف الموظف', confirmLabel: 'حذف', cancelLabel: 'إلغاء' },
    );
    if (!confirmed) return;

    this.clinicApi.deleteStaff(staff.id).subscribe({
      next: () => {
        this.toastService.success('تم حذف الموظف بنجاح');
        this.loadStaff();
      },
      error: (err: Error) => this.modalService.error(err.message || 'تعذر حذف الموظف'),
    });
  }
}
