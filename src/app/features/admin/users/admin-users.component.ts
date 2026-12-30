import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { switchMap, of } from 'rxjs';
import { UserService } from '../../../core/services/user.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import { AdminApiService } from '../services/admin-api.service';
import {
  Gender,
  UserType,
  type ClinicLookupDto,
  type TestPushResultDto,
  type UserResponseDto,
} from '../../../core/models';
import {
  ImageFallbackDirective,
  ModalService,
  PaginationComponent,
  SkeletonComponent,
  ToastService,
} from '../../../shared';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    PaginationComponent,
    SkeletonComponent,
    ImageFallbackDirective,
  ],
  template: `
    <div class="af-page">
      <div class="page-header">
        <div class="af-head-main">
          <h1 class="page-title">
            <span class="page-title-icon">
              <i class="bi bi-people" aria-hidden="true"></i>
            </span>
            إدارة المستخدمين والمرضى
          </h1>
          <p class="page-header-subtitle">إدارة جميع حسابات المستخدمين والأدوار والإشعارات الاختبارية</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary" (click)="openCreate()">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
            إضافة مستخدم
          </button>
        </div>
      </div>

      <form class="filter-bar" (ngSubmit)="applyFilter()">
        <input
          type="text"
          class="form-input"
          aria-label="بحث في المستخدمين"
          placeholder="بحث بالاسم أو البريد أو الهاتف..."
          [(ngModel)]="searchTerm"
          name="searchTerm"
        />
        <div class="af-filter-group">
          <span class="af-filter-label" id="usersRoleLabel">الدور</span>
          <select
            class="form-select"
            aria-labelledby="usersRoleLabel"
            [(ngModel)]="userTypeFilter"
            name="userTypes"
            (change)="applyFilter()"
          >
            <option value="">جميع الأدوار</option>
            <option value="2">مدير النظام</option>
            <option value="16">مدير عيادة</option>
            <option value="4">طبيب</option>
            <option value="8">موظف</option>
            <option value="1">مريض</option>
          </select>
        </div>
        <div class="af-filter-group">
          <span class="af-filter-label" id="usersStatusLabel">الحالة</span>
          <select
            class="form-select"
            aria-labelledby="usersStatusLabel"
            [(ngModel)]="statusFilter"
            name="status"
          >
            <option value="">جميع الحالات</option>
            <option value="active">نشط</option>
            <option value="inactive">غير نشط</option>
          </select>
        </div>
        <div class="filter-bar-spacer"></div>
        <button type="submit" class="btn btn-secondary btn-sm">بحث</button>
        @if (hasFilters()) {
          <button type="button" class="btn btn-ghost btn-sm" (click)="clearFilters()">مسح الفلاتر</button>
        }
      </form>

      @if (errorMessage()) {
        <div class="alert alert-danger d-flex justify-content-between align-items-center mb-3" role="alert">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="btn btn-ghost btn-sm" (click)="load()">إعادة المحاولة</button>
        </div>
      }

      <div class="table-card">
        <div class="table-card-header af-card-header">
          <h2 class="table-card-title mb-0">المستخدمين</h2>
          <div class="table-card-actions af-card-actions">
            <span class="badge badge-secondary tabular">{{ filteredUsers().length }}</span>
          </div>
        </div>

        @if (loading()) {
          <div class="p-3">
            <app-skeleton variant="table" [rows]="6" [columns]="5" ariaLabel="جاري تحميل المستخدمين..." />
          </div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table users-table">
              <thead>
                <tr>
                  <th>المستخدم</th>
                  <th>البريد الإلكتروني</th>
                  <th>الهاتف</th>
                  <th>الدور</th>
                  <th>تاريخ التسجيل</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                @for (u of filteredUsers(); track u.id) {
                  <tr>
                    <td>
                      <div class="table-user">
                        <div class="table-avatar table-avatar--md">
                          @if (resolveAvatar(u)) {
                            <img
                              [src]="resolveAvatar(u)!"
                              [alt]="u.fullName"
                              loading="lazy"
                              decoding="async"
                              appFallback="avatar"
                            />
                          } @else {
                            <span>{{ getInitials(u.fullName) }}</span>
                          }
                        </div>
                        <span class="table-user-name">{{ u.fullName }}</span>
                      </div>
                    </td>
                    <td class="text-md" dir="ltr">{{ u.email }}</td>
                    <td class="text-md tabular" dir="ltr">{{ u.phoneNumber || '—' }}</td>
                    <td>
                      <div class="role-list">
                        @for (r of getRoleBadges(u.roles); track r.label) {
                          <span class="badge badge--dot" [class]="r.cssClass">{{ r.label }}</span>
                        }
                      </div>
                    </td>
                    <td class="text-md af-money tabular">
                      {{ u.createdAt ? (u.createdAt | date: 'yyyy-MM-dd') : '—' }}
                    </td>
                    <td>
                      <span
                        class="badge badge--dot"
                        [class.badge-success]="u.isActive"
                        [class.badge-danger]="!u.isActive"
                      >
                        {{ u.isActive ? 'نشط' : 'غير نشط' }}
                      </span>
                    </td>
                    <td>
                      <div class="table-actions">
                        <a
                          class="btn-icon"
                          title="عرض التفاصيل"
                          [attr.aria-label]="'عرض تفاصيل المستخدم ' + u.fullName"
                          [routerLink]="['/admin/users', u.id, 'overview']"
                        >
                          <i class="bi bi-eye" aria-hidden="true"></i>
                        </a>
                        <button
                          type="button"
                          class="btn-icon"
                          title="تعديل"
                          [attr.aria-label]="'تعديل المستخدم ' + u.fullName"
                          (click)="openEdit(u)"
                        >
                          <i class="bi bi-pencil" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          class="btn-icon"
                          title="تغيير كلمة المرور"
                          [attr.aria-label]="'تغيير كلمة مرور المستخدم ' + u.fullName"
                          (click)="openPassword(u)"
                        >
                          <i class="bi bi-key" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          class="btn-icon"
                          title="إرسال إشعار اختباري"
                          [attr.aria-label]="'إرسال إشعار اختباري إلى ' + u.fullName"
                          (click)="openTestPush(u)"
                        >
                          <i class="bi bi-bell" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          class="btn-icon text-danger"
                          title="حذف"
                          [attr.aria-label]="'حذف المستخدم ' + u.fullName"
                          (click)="confirmDelete(u)"
                        >
                          <i class="bi bi-trash" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7">
                      <div class="af-empty-cell">
                        <p class="mb-0">لا يوجد مستخدمون مطابقون لمعايير البحث.</p>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="af-table-foot">
            <app-pagination
              [totalCount]="totalCount()"
              [pageNumber]="pageNumber()"
              [pageSize]="pageSize()"
              [totalPages]="totalPages()"
              (pageChange)="onPageChange($event)"
            />
          </div>
        }
      </div>

      <!-- Create User Modal -->
      @if (showCreateModal()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content modal-content-custom">
              <div class="modal-header-custom">
                <h2 class="modal-title h5 mb-0">إضافة مستخدم جديد</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="showCreateModal.set(false)"></button>
              </div>
              <form [formGroup]="createForm" (ngSubmit)="submitCreate()">
                <div class="modal-body-custom">
                  <div class="create-user-grid">
                    <div class="form-group">
                      <label class="form-label" for="createFullName">الاسم الكامل</label>
                      <input id="createFullName" type="text" class="form-input" formControlName="fullName" placeholder="مثال: محمد عمر" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="createEmail">البريد الإلكتروني</label>
                      <input id="createEmail" type="email" class="form-input" formControlName="email" placeholder="example@gmail.com" dir="ltr" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="createPhone">رقم الهاتف</label>
                      <input id="createPhone" type="text" class="form-input" formControlName="phoneNumber" placeholder="01012345678" dir="ltr" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="createPassword">كلمة المرور</label>
                      <input id="createPassword" type="password" class="form-input" formControlName="password" placeholder="********" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="createBirthDate">تاريخ الميلاد</label>
                      <input id="createBirthDate" type="date" class="form-input" formControlName="birthDate" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="createGender">الجنس</label>
                      <select id="createGender" class="form-select" formControlName="gender">
                        <option [ngValue]="1">ذكر</option>
                        <option [ngValue]="2">أنثى</option>
                      </select>
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="createRole">الدور</label>
                      <select id="createRole" class="form-select" formControlName="role">
                        <option [ngValue]="1">مريض</option>
                        <option [ngValue]="4">طبيب</option>
                        <option [ngValue]="8">موظف</option>
                        <option [ngValue]="16">مدير عيادة</option>
                        <option [ngValue]="2">مدير النظام</option>
                      </select>
                    </div>
                  </div>

                  @if (showClinicField()) {
                    <div class="form-group mt-3">
                      <label class="form-label" for="createClinic">العيادة</label>
                      <select id="createClinic" class="form-select" formControlName="clinicId">
                        <option value="">اختر عيادة</option>
                        @for (c of clinics(); track c.id) {
                          <option [value]="c.id">{{ c.name }}</option>
                        }
                      </select>
                    </div>
                  }
                </div>
                <div class="modal-footer-custom">
                  <button type="button" class="btn btn-secondary" (click)="showCreateModal.set(false)">إلغاء</button>
                  <button type="submit" class="btn btn-primary" [disabled]="createForm.invalid || saving()">حفظ</button>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }

      <!-- Edit User Modal -->
      @if (editTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <form [formGroup]="editForm" (ngSubmit)="submitEdit()">
                <div class="modal-body-custom text-center">
                  <div class="icon-wrapper icon-wrapper--blue modal-icon-circle">
                    <i class="bi bi-pencil-square" aria-hidden="true"></i>
                  </div>
                  <h2 class="modal-heading text-center">تعديل بيانات المستخدم</h2>
                  <div class="form-group text-start">
                    <label class="form-label" for="editUserName">الاسم الكامل</label>
                    <input id="editUserName" type="text" class="form-input" formControlName="fullName" />
                  </div>
                  <div class="form-group text-start">
                    <label class="form-label" for="editUserPhone">رقم الهاتف</label>
                    <input id="editUserPhone" type="text" class="form-input" formControlName="phoneNumber" dir="ltr" />
                  </div>
                  <div class="form-group text-start">
                    <label class="form-label" for="editUserStatus">الحالة</label>
                    <select id="editUserStatus" class="form-select" formControlName="isActive">
                      <option [ngValue]="true">نشط</option>
                      <option [ngValue]="false">غير نشط</option>
                    </select>
                  </div>
                  <div class="form-group text-start">
                    <label class="form-label" for="editUserRole">الدور</label>
                    <select id="editUserRole" class="form-select" formControlName="role">
                      <option [ngValue]="1">مريض</option>
                      <option [ngValue]="4">طبيب</option>
                      <option [ngValue]="8">موظف</option>
                      <option [ngValue]="16">مدير عيادة</option>
                      <option [ngValue]="2">مدير النظام</option>
                    </select>
                    <small class="form-hint">تغيير الدور يستبدل أدوار المستخدم الحالية.</small>
                  </div>
                  <div class="d-flex gap-2 justify-content-center mt-3">
                    <button type="button" class="btn btn-secondary" (click)="editTarget.set(null)">إلغاء</button>
                    <button type="submit" class="btn btn-primary" [disabled]="editForm.invalid || saving()">حفظ التعديلات</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }

      <!-- Change Password Modal -->
      @if (passwordTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <form [formGroup]="passwordForm" (ngSubmit)="submitPassword()">
                <div class="modal-body-custom text-center">
                  <div class="icon-wrapper icon-wrapper--blue modal-icon-circle">
                    <i class="bi bi-key" aria-hidden="true"></i>
                  </div>
                  <h2 class="modal-heading text-center">تغيير كلمة المرور</h2>
                  <p class="modal-copy text-center">
                    تغيير كلمة مرور المستخدم: <strong class="text-body">{{ passwordTarget()!.fullName }}</strong>
                  </p>
                  <div class="form-group text-start">
                    <label class="form-label" for="newPassword">كلمة المرور الجديدة</label>
                    <input id="newPassword" type="password" class="form-input" formControlName="newPassword" placeholder="********" />
                  </div>
                  <div class="form-group text-start">
                    <label class="form-label" for="confirmPassword">تأكيد كلمة المرور</label>
                    <input id="confirmPassword" type="password" class="form-input" formControlName="confirmPassword" placeholder="********" />
                  </div>
                  <div class="d-flex gap-2 justify-content-center mt-3">
                    <button type="button" class="btn btn-secondary" (click)="passwordTarget.set(null)">إلغاء</button>
                    <button type="submit" class="btn btn-primary" [disabled]="passwordForm.invalid || saving()">حفظ</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }

      <!-- Test Push Notification Modal -->
      @if (testPushTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content modal-content-custom">
              <div class="modal-body-custom text-center">
                <div class="icon-wrapper icon-wrapper--blue modal-icon-circle">
                  <i class="bi bi-bell" aria-hidden="true"></i>
                </div>
                <h2 class="modal-heading text-center">إرسال إشعار اختباري</h2>
                <p class="modal-copy text-center">
                  يُرسل Push مباشرة إلى أجهزة المستخدم:
                  <strong class="text-body">{{ testPushTarget()!.fullName }}</strong>
                </p>

                <div class="form-group text-start">
                  <label class="form-label" for="testPushType">نوع الإشعار</label>
                  <select id="testPushType" class="form-select" [(ngModel)]="testPushType">
                    <option [ngValue]="0">تذكير بالموعد (AppointmentReminder)</option>
                    <option [ngValue]="3">تأكيد الحجز (AppointmentConfirmation)</option>
                    <option [ngValue]="12">طلب حجز جديد (NewBookingRequest)</option>
                    <option [ngValue]="19">قبول الموعد (AppointmentAccepted)</option>
                    <option [ngValue]="4">إلغاء الموعد (AppointmentCancellation)</option>
                    <option [ngValue]="2">تأكيد الدفع (PaymentConfirmation)</option>
                    <option [ngValue]="1">رسالة جديدة (NewMessage)</option>
                    <option [ngValue]="5">إعلان من النظام (SystemAnnouncement)</option>
                  </select>
                  <small class="text-muted d-block mt-1">
                    العنوان والنص والرابط يُبنى من نفس كود الإشعارات الحقيقي باستخدام آخر حجز للمستخدم.
                  </small>
                </div>

                <p class="text-start mb-2 small" [class.text-muted]="testPushTarget()!.deviceCount > 0" [class.text-warning]="testPushTarget()!.deviceCount === 0">
                  @if (testPushTarget()!.deviceCount > 0) {
                    عدد الأجهزة المسجّلة: {{ testPushTarget()!.deviceCount }}
                  } @else {
                    لا يوجد جهاز مسجّل لهذا المستخدم — لن يصل أي إشعار.
                  }
                </p>

                @if (testPushResult(); as res) {
                  <div class="text-start mt-3">
                    @if (!res.totalDevices) {
                      <div class="alert alert-warning mb-0">
                        لا يوجد جهاز مسجّل لهذا المستخدم، لم يصل رمز FCM من التطبيق بعد.
                      </div>
                    } @else {
                      <div class="mb-2">
                        قبلت FCM الرسالة على {{ res.deliveredCount }} من {{ res.totalDevices }} جهاز.
                      </div>
                      <div class="table-responsive">
                        <table class="custom-table">
                          <thead>
                            <tr>
                              <th>النظام</th>
                              <th>رمز الجهاز</th>
                              <th>تاريخ التسجيل</th>
                              <th>الحالة</th>
                              <th>التفاصيل</th>
                            </tr>
                          </thead>
                          <tbody>
                            @for (d of res.devices; track d.tokenPreview) {
                              <tr>
                                <td>{{ d.platform }}</td>
                                <td class="text-md" dir="ltr">{{ d.tokenPreview }}</td>
                                <td class="text-md">{{ d.registeredAt || '—' }}</td>
                                <td>
                                  <span class="badge badge--dot" [class.badge-success]="d.success" [class.badge-warning]="!d.success">
                                    {{ d.success ? 'مقبول' : 'مرفوض' }}
                                  </span>
                                </td>
                                <td class="text-md">{{ d.success ? ('FCM: ' + d.messageId) : (d.errorCode || d.error || 'خطأ') }}</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                  </div>
                }

                <div class="d-flex gap-2 justify-content-center mt-3">
                  <button type="button" class="btn btn-secondary" (click)="closeTestPush()">إغلاق</button>
                  <button type="button" class="btn btn-primary" [disabled]="sendingPush()" (click)="submitTestPush()">
                    {{ sendingPush() ? 'جارٍ الإرسال...' : 'إرسال' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminUsersComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly adminApi = inject(AdminApiService);
  private readonly attachmentUrl = inject(AttachmentUrlResolverService);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly users = signal<UserResponseDto[]>([]);
  readonly clinics = signal<ClinicLookupDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly sendingPush = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  searchTerm = '';
  userTypeFilter = '';
  statusFilter = '';

  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly showCreateModal = signal<boolean>(false);
  readonly editTarget = signal<UserResponseDto | null>(null);
  readonly passwordTarget = signal<UserResponseDto | null>(null);
  readonly testPushTarget = signal<UserResponseDto | null>(null);
  readonly testPushResult = signal<TestPushResultDto | null>(null);
  testPushType = 0;

  readonly filteredUsers = computed(() => {
    const list = this.users();
    if (this.statusFilter === 'active') return list.filter((u) => u.isActive);
    if (this.statusFilter === 'inactive') return list.filter((u) => !u.isActive);
    return list;
  });

  readonly hasFilters = () =>
    Boolean(this.searchTerm.trim() || this.userTypeFilter || this.statusFilter);

  readonly createForm = this.fb.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]],
    birthDate: [''],
    gender: [Gender.Male, Validators.required],
    role: [UserType.User, Validators.required],
    clinicId: [''],
  });

  readonly editForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    phoneNumber: [''],
    isActive: [true],
    role: [UserType.User],
  });

  readonly passwordForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required, Validators.minLength(6)]],
  });

  showClinicField(): boolean {
    const r = Number(this.createForm.controls.role.value);
    return r === UserType.Doctor || r === UserType.Staff || r === UserType.ClinicOwner;
  }

  ngOnInit(): void {
    this.load();
    this.loadClinics();
  }

  applyFilter(): void {
    this.pageNumber.set(1);
    this.load();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.userTypeFilter = '';
    this.statusFilter = '';
    this.applyFilter();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const userTypes = this.userTypeFilter ? [Number(this.userTypeFilter) as UserType] : undefined;
    this.userService
      .getAllUsersPaginated({
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
        searchTerm: this.searchTerm.trim() || null,
        userTypes,
      })
      .subscribe({
        next: (res) => {
          this.users.set(Array.isArray(res?.items) ? res.items : []);
          this.totalCount.set(res?.totalCount ?? 0);
          this.totalPages.set(res?.totalPages ?? 0);
          this.loading.set(false);
        },
        error: (err) => {
          const msg = err?.message || 'تعذر تحميل المستخدمين';
          this.errorMessage.set(msg);
          this.toast.error(msg);
          this.loading.set(false);
        },
      });
  }

  private loadClinics(): void {
    this.adminApi.getClinicsLookup().subscribe({
      next: (list) => this.clinics.set(Array.isArray(list) ? list : []),
      error: () => {},
    });
  }

  resolveAvatar(u: UserResponseDto): string | null {
    const raw = u.imageUrl || u.image;
    return raw ? this.attachmentUrl.resolve(raw) : null;
  }

  getInitials(name: string): string {
    const parts = (name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '؟';
    if (parts.length === 1) return parts[0].charAt(0);
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`;
  }

  getRoleBadges(roles: (UserType | string)[] | undefined): { label: string; cssClass: string }[] {
    if (!roles || roles.length === 0) {
      return [{ label: 'مريض', cssClass: 'badge-info' }];
    }
    return roles.map((r) => {
      const val = String(r);
      if (val === '2' || val === 'SuperAdmin' || val === 'SystemAdmin') {
        return { label: 'مدير النظام', cssClass: 'badge-primary' };
      }
      if (val === '16' || val === 'ClinicOwner' || val === 'ClinicManager') {
        return { label: 'مدير عيادة', cssClass: 'badge-warning' };
      }
      if (val === '4' || val === 'Doctor') {
        return { label: 'طبيب', cssClass: 'badge-success' };
      }
      if (val === '8' || val === 'Staff' || val === 'ClinicStaff') {
        return { label: 'موظف', cssClass: 'badge-secondary' };
      }
      return { label: 'مريض', cssClass: 'badge-info' };
    });
  }

  private getPrimaryRoleValue(u: UserResponseDto): UserType {
    const first = u.roles?.[0];
    if (typeof first === 'number' && first > 0) return first as UserType;
    const s = String(first || '');
    if (s === 'SuperAdmin' || s === 'SystemAdmin') return UserType.SuperAdmin;
    if (s === 'ClinicOwner' || s === 'ClinicManager') return UserType.ClinicOwner;
    if (s === 'Doctor') return UserType.Doctor;
    if (s === 'Staff' || s === 'ClinicStaff') return UserType.Staff;
    return UserType.User;
  }

  openCreate(): void {
    this.createForm.reset({
      fullName: '',
      email: '',
      phoneNumber: '',
      password: '',
      birthDate: '',
      gender: Gender.Male,
      role: UserType.User,
      clinicId: '',
    });
    this.showCreateModal.set(true);
  }

  submitCreate(): void {
    if (this.createForm.invalid) return;
    this.saving.set(true);
    const v = this.createForm.getRawValue();
    this.userService
      .createUser({
        fullName: v.fullName!,
        email: v.email!,
        phoneNumber: v.phoneNumber!,
        password: v.password!,
        birthDate: v.birthDate || null,
        gender: Number(v.gender) as Gender,
        role: Number(v.role) as UserType,
        clinicId: this.showClinicField() && v.clinicId ? v.clinicId : null,
      })
      .subscribe({
        next: () => {
          this.toast.success('تم إنشاء المستخدم بنجاح');
          this.saving.set(false);
          this.showCreateModal.set(false);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر إنشاء المستخدم');
          this.saving.set(false);
        },
      });
  }

  openEdit(u: UserResponseDto): void {
    this.editForm.reset({
      fullName: u.fullName,
      phoneNumber: u.phoneNumber || '',
      isActive: u.isActive,
      role: this.getPrimaryRoleValue(u),
    });
    this.editTarget.set(u);
  }

  submitEdit(): void {
    const u = this.editTarget();
    if (!u || this.editForm.invalid) return;
    const v = this.editForm.getRawValue();
    const originalRole = this.getPrimaryRoleValue(u);
    const newRole = Number(v.role) as UserType;

    this.saving.set(true);
    this.userService
      .editUser({
        id: u.id,
        fullName: v.fullName.trim(),
        phoneNumber: v.phoneNumber.trim() || null,
        isActive: v.isActive,
      })
      .pipe(
        switchMap(() =>
          newRole !== originalRole
            ? this.userService.editUserRole({ id: u.id, role: newRole })
            : of(null),
        ),
      )
      .subscribe({
        next: () => {
          this.toast.success('تم تعديل بيانات المستخدم بنجاح');
          this.saving.set(false);
          this.editTarget.set(null);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تعديل بيانات المستخدم');
          this.saving.set(false);
        },
      });
  }

  openPassword(u: UserResponseDto): void {
    this.passwordForm.reset({ newPassword: '', confirmPassword: '' });
    this.passwordTarget.set(u);
  }

  submitPassword(): void {
    const u = this.passwordTarget();
    if (!u || this.passwordForm.invalid) return;
    const { newPassword, confirmPassword } = this.passwordForm.getRawValue();
    if (newPassword !== confirmPassword) {
      this.toast.warning('كلمتا المرور غير متطابقتين');
      return;
    }
    this.saving.set(true);
    this.userService
      .changePassword({ id: u.id, newPassword, confirmPassword })
      .subscribe({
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

  openTestPush(u: UserResponseDto): void {
    this.testPushType = 0;
    this.testPushResult.set(null);
    this.testPushTarget.set(u);
  }

  closeTestPush(): void {
    this.testPushTarget.set(null);
    this.testPushResult.set(null);
  }

  submitTestPush(): void {
    const u = this.testPushTarget();
    if (!u) return;
    this.sendingPush.set(true);
    this.adminApi.sendTestPush(u.id, { type: this.testPushType }).subscribe({
      next: (res) => {
        this.testPushResult.set(res);
        this.sendingPush.set(false);
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر إرسال الإشعار التجريبي');
        this.sendingPush.set(false);
      },
    });
  }

  async confirmDelete(u: UserResponseDto): Promise<void> {
    const ok = await this.modal.confirm(`هل أنت متأكد من حذف المستخدم «${u.fullName || u.email || 'هذا المستخدم'}»؟`);
    if (!ok) return;
    this.userService.deleteUser(u.id).subscribe({
      next: () => {
        this.toast.success('تم حذف المستخدم بنجاح');
        this.load();
      },
      error: (err) => this.toast.error(err?.message || 'تعذر حذف المستخدم'),
    });
  }
}
