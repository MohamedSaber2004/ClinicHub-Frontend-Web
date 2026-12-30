import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import {
  UserType,
  type ClinicLookupDto,
  type DoctorDto,
} from '../../../core/models';
import {
  ModalService,
  PaginationComponent,
  SkeletonComponent,
  ToastService,
} from '../../../shared';

@Component({
  selector: 'app-admin-doctors',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PaginationComponent, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-person-badge" aria-hidden="true"></i></span>
            الأطباء
          </h1>
          <p class="page-header-subtitle">إدارة الأطباء وتعديل بياناتهم وكلمات المرور</p>
        </div>
      </div>

      <div class="card p-3 mb-3">
        <div class="row g-2 align-items-center">
          <div class="col-md-4">
            <input
              type="text"
              class="form-input"
              placeholder="بحث بالاسم أو البريد..."
              [value]="searchTerm()"
              (input)="searchTerm.set($any($event.target).value)"
              (keyup.enter)="applyFilter()"
            />
          </div>
          <div class="col-md-3">
            <select class="form-select" [value]="clinicId()" (change)="onClinicChange($any($event.target).value)">
              <option value="">كل العيادات</option>
              @for (c of clinics(); track c.id) {
                <option [value]="c.id">{{ c.name }}</option>
              }
            </select>
          </div>
          <div class="col-md-2">
            <select class="form-select" [value]="selectedUserType()" (change)="onUserTypeChange($any($event.target).value)">
              <option value="">جميع الأدوار</option>
              <option [value]="UserType.Doctor">طبيب</option>
              <option [value]="UserType.ClinicOwner">مدير عيادة</option>
            </select>
          </div>
          <div class="col-md-1 d-flex align-items-center">
            <button type="button" class="btn btn-primary btn-sm w-100" (click)="applyFilter()">بحث</button>
          </div>
          <div class="col-12">
            <label class="form-check form-check-inline mb-0">
              <input
                type="checkbox"
                class="form-check-input"
                [checked]="isUnassigned()"
                (change)="onUnassignedChange($any($event.target).checked)"
              />
              <span class="form-check-label">غير منتسبين لعيادة</span>
            </label>
          </div>
        </div>
      </div>

      <div class="card p-3">
        @if (loading()) {
          <app-skeleton variant="table" [rows]="6" [columns]="6" />
        } @else if (doctors().length === 0) {
          <div class="text-center text-muted py-4">لا يوجد أطباء مطابقون</div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>الطبيب</th>
                  <th>البريد الإلكتروني</th>
                  <th>الهاتف</th>
                  <th>الدور</th>
                  <th>تاريخ التسجيل</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                @for (d of doctors(); track d.id) {
                  <tr>
                    <td class="fw-semibold">{{ getName(d) }}</td>
                    <td>{{ getEmail(d) }}</td>
                    <td>{{ getPhone(d) }}</td>
                    <td>
                      <div class="d-flex flex-wrap gap-1">
                        @if (getRoles(d).length > 0) {
                          @for (r of getRoles(d); track r) {
                            <span class="badge badge-info">{{ roleLabel(r) }}</span>
                          }
                        } @else {
                          <span class="badge badge-info">طبيب</span>
                        }
                      </div>
                    </td>
                    <td>{{ getCreatedAt(d) ? (getCreatedAt(d) | date: 'yyyy-MM-dd') : '—' }}</td>
                    <td>
                      <span class="badge" [class.badge-success]="d.isActive !== false" [class.badge-danger]="d.isActive === false">
                        {{ d.isActive !== false ? 'نشط' : 'موقوف' }}
                      </span>
                    </td>
                    <td>
                      <div class="d-flex gap-1">
                        <a [routerLink]="['/admin/doctors', d.id || d.userId]" class="btn btn-ghost btn-sm" title="الملف">
                          <i class="bi bi-eye" aria-hidden="true"></i>
                        </a>
                        <button type="button" class="btn btn-ghost btn-sm" (click)="openPassword(d)" title="تغيير كلمة المرور">
                          <i class="bi bi-key" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="btn btn-ghost btn-sm text-danger" (click)="confirmDelete(d)" title="حذف">
                          <i class="bi bi-trash" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [totalCount]="totalCount()"
            [pageNumber]="pageNumber()"
            [pageSize]="pageSize()"
            [totalPages]="totalPages()"
            (pageChange)="onPageChange($event)"
          />
        }
      </div>

      @if (passwordTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">تغيير كلمة مرور: {{ getName(passwordTarget()!) }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="passwordTarget.set(null)"></button>
              </div>
              <form [formGroup]="passwordForm" (ngSubmit)="submitPassword()">
                <div class="modal-body">
                  <div class="mb-3">
                    <label class="form-label">كلمة المرور الجديدة</label>
                    <input type="password" class="form-input" formControlName="newPassword" />
                  </div>
                  <div class="mb-3">
                    <label class="form-label">تأكيد كلمة المرور</label>
                    <input type="password" class="form-input" formControlName="confirmPassword" />
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-ghost" (click)="passwordTarget.set(null)">إلغاء</button>
                  <button type="submit" class="btn btn-primary" [disabled]="passwordForm.invalid || saving()">
                    حفظ
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminDoctorsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly doctors = signal<DoctorDto[]>([]);
  readonly clinics = signal<ClinicLookupDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly passwordTarget = signal<DoctorDto | null>(null);

  readonly UserType = UserType;

  readonly searchTerm = signal<string>('');
  readonly clinicId = signal<string>('');
  readonly selectedUserType = signal<string>('');
  readonly isUnassigned = signal<boolean>(false);
  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly passwordForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required, Validators.minLength(6)]],
  });

  ngOnInit(): void {
    this.adminApi.getClinicsLookup().subscribe({
      next: (list) => this.clinics.set(list),
      error: () => {},
    });
    this.load();
  }

  onClinicChange(val: string): void {
    this.clinicId.set(val);
    this.applyFilter();
  }

  onUserTypeChange(val: string): void {
    this.selectedUserType.set(val);
    this.applyFilter();
  }

  onUnassignedChange(checked: boolean): void {
    this.isUnassigned.set(checked);
    this.applyFilter();
  }

  applyFilter(): void {
    this.pageNumber.set(1);
    this.load();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.load();
  }

  getName(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['fullName'] as string) || (raw['userName'] as string) || '—';
  }

  getEmail(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['email'] as string) || (raw['userEmail'] as string) || '—';
  }

  getPhone(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['phoneNumber'] as string) || (raw['userPhoneNumber'] as string) || '—';
  }

  getCreatedAt(d: DoctorDto): string {
    const raw = d as unknown as Record<string, unknown>;
    return (raw['createdAt'] as string) || '';
  }

  getRoles(d: DoctorDto): number[] {
    const raw = d as unknown as Record<string, unknown>;
    return Array.isArray(raw['roles']) ? (raw['roles'] as number[]) : [];
  }

  roleLabel(role: number): string {
    switch (role) {
      case UserType.Doctor:
        return 'طبيب';
      case UserType.ClinicOwner:
        return 'مدير عيادة';
      case UserType.Staff:
        return 'موظف';
      case UserType.SuperAdmin:
        return 'مدير النظام';
      default:
        return 'مريض';
    }
  }

  load(): void {
    this.loading.set(true);
    const userTypes = this.selectedUserType()
      ? [Number(this.selectedUserType())]
      : [UserType.Doctor];
    const query: Record<string, unknown> = {
      pageNumber: this.pageNumber(),
      pageSize: this.pageSize(),
      searchTerm: this.searchTerm().trim() || null,
      clinicId: this.clinicId() || null,
      userTypes,
    };
    if (this.isUnassigned()) {
      query['isUnassigned'] = true;
    }
    this.adminApi
      .getDoctors(query as Parameters<AdminApiService['getDoctors']>[0])
      .subscribe({
        next: (res) => {
          this.doctors.set(res.items);
          this.totalCount.set(res.totalCount);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تحميل الأطباء');
          this.loading.set(false);
        },
      });
  }

  openPassword(d: DoctorDto): void {
    this.passwordForm.reset({ newPassword: '', confirmPassword: '' });
    this.passwordTarget.set(d);
  }

  submitPassword(): void {
    const target = this.passwordTarget();
    if (!target || this.passwordForm.invalid) return;
    const { newPassword, confirmPassword } = this.passwordForm.getRawValue();
    if (newPassword !== confirmPassword) {
      this.toast.warning('كلمتا المرور غير متطابقتين');
      return;
    }
    this.saving.set(true);
    const targetUserId = target.userId || target.id;
    this.adminApi.changeDoctorPassword(targetUserId, newPassword, confirmPassword).subscribe({
      next: () => {
        this.toast.success('تم تغيير كلمة المرور بنجاح');
        this.saving.set(false);
        this.passwordTarget.set(null);
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر تغيير كلمة المرور');
        this.saving.set(false);
      },
    });
  }

  async confirmDelete(d: DoctorDto): Promise<void> {
    const ok = await this.modal.confirm(`هل أنت متأكد من حذف الطبيب «${this.getName(d) || 'هذا الطبيب'}»؟`);
    if (!ok) return;
    this.adminApi.deleteDoctor(d.id || d.userId || '').subscribe({
      next: () => {
        this.toast.success('تم حذف الطبيب بنجاح');
        this.load();
      },
      error: (err) => this.toast.error(err?.message || 'تعذر حذف الطبيب'),
    });
  }
}
