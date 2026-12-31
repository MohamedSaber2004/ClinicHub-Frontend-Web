import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import type { DoctorDto, SpecializationDto } from '../../../core/models';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import { SpecializationService } from '../../../core/services/specialization.service';
import { SkeletonComponent } from '../../../shared/components';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ImageFallbackDirective } from '../../../shared/directives/image-fallback.directive';
import { ModalService } from '../../../shared/services/modal.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-doctors',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PaginationComponent, ImageFallbackDirective, SkeletonComponent],
  template: `
    <div class="co-page">
      <div class="page-header co-page-head">
        <div>
          <h2 class="page-title">
            <span class="page-title-icon">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
              </svg>
            </span>
            إدارة الأطباء
          </h2>
          <p class="page-header-subtitle">أطباء العيادة وتخصصاتهم وبيانات الدخول وأوقات العمل الأسبوعية</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary" (click)="openCreateModal()">
            <i class="bi bi-person-plus"></i> إضافة طبيب
          </button>
        </div>
      </div>

      @if (maxDoctors() !== null) {
        <div class="plan-info-bar co-plan">
          <div class="plan-info-item">
            <span class="plan-info-label">الحد الأقصى للأطباء في باقتك</span>
            <span class="plan-info-value">{{ maxDoctors() }} طبيب</span>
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
            <label class="form-label" for="docSearchTerm">بحث</label>
            <input
              id="docSearchTerm"
              type="text"
              formControlName="searchTerm"
              class="form-input w-100"
              placeholder="ابحث باسم الطبيب أو البريد الإلكتروني..."
            />
          </div>
          <div class="form-group mb-0">
            <label class="form-label" for="docSpecFilter">التخصص</label>
            <select id="docSpecFilter" formControlName="specializationId" class="form-select w-100">
              <option value="">جميع التخصصات</option>
              @for (spec of specializations(); track spec.id) {
                <option [value]="spec.id">{{ spec.arName || spec.name }}</option>
              }
            </select>
          </div>
      <div class="form-group mb-0 doc-filter-actions">
            <button type="submit" class="btn btn-primary">
              <i class="bi bi-search"></i> بحث
            </button>
            @if (selectedSpecId() || filterForm.controls.searchTerm.value) {
              <button type="button" class="btn btn-outline" (click)="resetFilters()">
                <i class="bi bi-x-lg"></i> مسح
              </button>
            }
          </div>
        </form>

        <div class="doc-chips-wrap">
          <span class="co-label doc-chips-label">التخصصات ({{ specializations().length }})</span>
          <div class="doc-chips">
            <button
              type="button"
              class="chip"
              [class.active]="!selectedSpecId()"
              (click)="quickFilterSpec('')"
            >
              الجميع
            </button>
            @for (spec of visibleSpecializations(); track spec.id) {
              <button
                type="button"
                class="chip"
                [class.active]="selectedSpecId() === spec.id"
                (click)="quickFilterSpec(spec.id)"
              >
                {{ spec.arName || spec.name }}
              </button>
            }
            @if (hiddenSpecsCount() > 0 || showAllSpecs()) {
              <button
                type="button"
                class="chip doc-more-chip"
                (click)="showAllSpecs.set(!showAllSpecs())"
              >
                @if (showAllSpecs()) {
                  <i class="bi bi-chevron-up"></i> عرض أقل
                } @else {
                  <i class="bi bi-chevron-down"></i> عرض المزيد (+{{ hiddenSpecsCount() }})
                }
              </button>
            }
          </div>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      }

      <div class="table-card co-roster">
        <div class="table-card-header co-roster-head">
          <h3 class="table-card-title mb-0">قائمة الأطباء</h3>
          <span class="co-count"><i class="bi bi-people"></i> إجمالي: {{ totalCount() }} طبيب</span>
        </div>

        @if (loading()) {
          <div class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="6" ariaLabel="جاري تحميل قائمة الأطباء..." /></div>
        } @else if (doctors().length === 0) {
          <div class="empty-state">
            <div class="icon-wrapper icon-wrapper--primary">
              <i class="bi bi-people"></i>
            </div>
            <p class="empty-desc">لا يوجد أطباء مسجلون في العيادة</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>الطبيب</th>
                  <th>البريد الإلكتروني</th>
                  <th>التخصص</th>
                  <th>سنوات الخبرة</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                @for (doc of doctors(); track doc.id) {
                  <tr>
                    <td>
                      <div class="co-user">
                        @if (doctorAvatarUrl(doc)) {
                          <img
                            [src]="doctorAvatarUrl(doc)"
                            [alt]="doctorDisplayName(doc)"
                            class="avatar avatar--sm avatar--circle co-avatar"
                            appFallback="avatar"
                          />
                        } @else {
                          <span class="avatar avatar--sm avatar--circle co-avatar">
                            {{ doctorDisplayName(doc).charAt(0) }}
                          </span>
                        }
                        <span class="co-user-body">
                          <span class="co-user-name">{{ doctorDisplayName(doc) }}</span>
                          @if (doc.phoneNumber) {
                            <span class="co-muted tabular" dir="ltr">{{ doc.phoneNumber }}</span>
                          }
                        </span>
                      </div>
                    </td>
                    <td>{{ doctorDisplayEmail(doc) }}</td>
                    <td>{{ doc.specializationNameAr || doc.specializationName || '—' }}</td>
                    <td class="tabular">{{ doc.yearsOfExperience ?? 0 }} سنوات</td>
                    <td>
                      <span
                        class="badge badge--dot"
                        [class.badge-success]="doc.isActive !== false"
                        [class.badge-danger]="doc.isActive === false"
                      >
                        {{ doc.isActive !== false ? 'نشط' : 'غير نشط' }}
                      </span>
                    </td>
                    <td>
                      <div class="table-actions">
                        <button
                          type="button"
                          class="btn btn-sm btn-outline"
                          title="تعديل"
                          (click)="openEditModal(doc)"
                        >
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm btn-outline"
                          title="تغيير كلمة المرور"
                          (click)="openPasswordModal(doc)"
                        >
                          <i class="bi bi-key"></i>
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-danger"
                          title="حذف"
                          (click)="confirmDelete(doc)"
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

        <div class="doc-pagination-wrap">
          <app-pagination
            [totalCount]="totalCount()"
            [pageNumber]="pageNumber()"
            [pageSize]="pageSize()"
            [totalPages]="totalPages()"
            (pageChange)="onPageChange($event)"
          />
        </div>
      </div>
    </div>

    <!-- Create / Edit Doctor Modal -->
    @if (showFormModal()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">{{ editingDoctor() ? 'تعديل بيانات الطبيب' : 'إضافة طبيب جديد' }}</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeFormModal()"></button>
            </div>
            <form [formGroup]="doctorForm" (ngSubmit)="submitDoctor()">
              <div class="modal-body-custom">
                <div class="co-fields">
                  <div class="form-group co-field--6">
                    <label class="form-label" for="docFullName">الاسم الكامل</label>
                    <input id="docFullName" type="text" class="form-input" formControlName="fullName" />
                  </div>
                  <div class="form-group co-field--6">
                    <label class="form-label" for="docEmail">البريد الإلكتروني</label>
                    <input id="docEmail" type="email" class="form-input" formControlName="email" />
                  </div>
                  <div class="form-group co-field--6">
                    <label class="form-label" for="docPhone">رقم الهاتف</label>
                    <input id="docPhone" type="tel" class="form-input" formControlName="phoneNumber" />
                  </div>
                  <div class="form-group co-field--6">
                    <label class="form-label" for="docSpec">التخصص</label>
                    <select id="docSpec" class="form-select" formControlName="specializationId">
                      <option value="">اختر التخصص</option>
                      @for (spec of specializations(); track spec.id) {
                        <option [value]="spec.id">{{ spec.arName || spec.name }}</option>
                      }
                    </select>
                  </div>
                  @if (!editingDoctor()) {
                    <div class="form-group co-field--6">
                      <label class="form-label" for="docPassword">كلمة المرور</label>
                      <input id="docPassword" type="password" class="form-input" formControlName="password" />
                    </div>
                  }
                  <div class="form-group co-field--6">
                    <label class="form-label" for="docGender">النوع</label>
                    <select id="docGender" class="form-select" formControlName="gender">
                      <option [ngValue]="1">ذكر</option>
                      <option [ngValue]="2">أنثى</option>
                    </select>
                  </div>
                  <div class="form-group co-field--6">
                    <label class="form-label" for="docExp">سنوات الخبرة</label>
                    <input id="docExp" type="number" min="0" class="form-input" formControlName="yearsOfExperience" />
                  </div>
                  <div class="form-group co-field--6">
                    <label class="form-label" for="docBirthDate">تاريخ الميلاد</label>
                    <input id="docBirthDate" type="date" class="form-input" formControlName="birthDate" />
                  </div>
                  @if (editingDoctor()) {
                    <div class="form-group co-field--6">
                      <label class="form-toggle">
                        <input type="checkbox" formControlName="isActive" />
                        <span class="toggle-track"></span>
                        <span class="toggle-label">الطبيب نشط</span>
                      </label>
                    </div>
                  }
                  <div class="form-group co-field--12">
                    <label class="form-label" for="docBio">نبذة عن الطبيب</label>
                    <textarea id="docBio" rows="3" class="form-input form-textarea" formControlName="bio"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="closeFormModal()">إلغاء</button>
                <button type="submit" class="btn btn-primary" [disabled]="saving()">
                  {{ saving() ? 'جاري الحفظ...' : (editingDoctor() ? 'حفظ التعديلات' : 'إضافة الطبيب') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="closeFormModal()"></div>
    }

    <!-- Password Reset Modal -->
    @if (passwordTarget()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">تغيير كلمة مرور الطبيب: {{ doctorDisplayName(passwordTarget()!) }}</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closePasswordModal()"></button>
            </div>
            <form [formGroup]="passwordForm" (ngSubmit)="submitPasswordChange()">
              <div class="modal-body-custom">
                <div class="form-group">
                  <label class="form-label" for="docNewPass">كلمة المرور الجديدة</label>
                  <input id="docNewPass" type="password" class="form-input" formControlName="newPassword" />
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
  styles: [`
    .doc-filter-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .doc-chips-wrap {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      padding-top: var(--space-3);
      border-top: 1px solid var(--clr-border-subtle);
    }

    .doc-chips-label {
      font-size: var(--fs-xs, 0.8125rem);
      font-weight: var(--fw-semibold);
      color: var(--clr-text-secondary);
    }

    .doc-chips {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .doc-chips .chip {
      font-size: 0.82rem;
      padding: 5px 12px;
      border-radius: var(--radius-pill);
      transition: all 0.15s ease;
    }

    .doc-pagination-wrap {
      padding: var(--space-3) var(--space-4);
      border-top: 1px solid var(--clr-border-subtle);
    }

    .doc-more-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      border-style: dashed;
      color: var(--clr-primary);
      font-weight: var(--fw-semibold);
    }
  `],
})
export class ClinicDoctorsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clinicApi = inject(ClinicApiService);
  private readonly specService = inject(SpecializationService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly toastService = inject(ToastService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);

  readonly maxDoctors = computed(() => this.authService.currentUser()?.maxDoctors ?? null);
  readonly showAllSpecs = signal(false);
  private readonly initialSpecsLimit = 8;

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly doctors = signal<DoctorDto[]>([]);
  readonly specializations = signal<SpecializationDto[]>([]);

  readonly visibleSpecializations = computed(() => {
    const all = this.specializations();
    return this.showAllSpecs() ? all : all.slice(0, this.initialSpecsLimit);
  });

  readonly hiddenSpecsCount = computed(() =>
    Math.max(0, this.specializations().length - this.initialSpecsLimit),
  );

  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly selectedSpecId = signal('');

  readonly showFormModal = signal(false);
  readonly editingDoctor = signal<DoctorDto | null>(null);
  readonly passwordTarget = signal<DoctorDto | null>(null);

  readonly filterForm = this.fb.nonNullable.group({
    searchTerm: [''],
    specializationId: [''],
  });

  readonly doctorForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', Validators.required],
    password: [''],
    specializationId: ['', Validators.required],
    gender: [1],
    yearsOfExperience: [0],
    birthDate: [''],
    bio: [''],
    isActive: [true],
  });

  readonly passwordForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
  });

  ngOnInit(): void {
    this.specService.getActive().subscribe({
      next: (list) => this.specializations.set(list ?? []),
      error: () => this.specializations.set([]),
    });
    this.loadDoctors();
  }

  loadDoctors(): void {
    const clinicId = this.authService.clinicId();
    if (!clinicId) {
      this.errorMessage.set('لم يتم العثور على معرف العيادة.');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    const { searchTerm, specializationId } = this.filterForm.getRawValue();
    this.selectedSpecId.set(specializationId);

    this.clinicApi
      .getDoctors(clinicId, this.pageNumber(), this.pageSize(), searchTerm, specializationId)
      .subscribe({
        next: (res) => {
          this.doctors.set(res.items);
          this.totalCount.set(res.totalCount);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message || 'حدث خطأ في جلب قائمة الأطباء');
          this.loading.set(false);
        },
      });
  }

  applyFilters(): void {
    this.pageNumber.set(1);
    this.loadDoctors();
  }

  quickFilterSpec(specId: string): void {
    this.filterForm.patchValue({ specializationId: specId });
    this.pageNumber.set(1);
    this.loadDoctors();
  }

  resetFilters(): void {
    this.selectedSpecId.set('');
    this.filterForm.reset({ searchTerm: '', specializationId: '' });
    this.pageNumber.set(1);
    this.loadDoctors();
  }

  doctorAvatarUrl(doc: DoctorDto): string {
    const rec = doc as unknown as Record<string, unknown>;
    const raw =
      doc.imageUrl ||
      doc.doctorImage ||
      (typeof rec['profilePictureUrl'] === 'string' ? rec['profilePictureUrl'] : '');
    return raw ? this.urlResolver.resolve(raw) : '';
  }

  doctorDisplayEmail(doc: DoctorDto): string {
    const rec = doc as unknown as Record<string, unknown>;
    const candidate =
      doc.email ||
      (typeof rec['userEmail'] === 'string' ? rec['userEmail'] : '') ||
      (typeof rec['doctorEmail'] === 'string' ? rec['doctorEmail'] : '');
    if (candidate && candidate.trim()) return candidate.trim();
    const user = this.authService.currentUser();
    if (user && ((doc.userId && doc.userId === user.id) || (doc.id && doc.id === user.doctorId))) {
      return user.email || '—';
    }
    return '—';
  }

  doctorDisplayName(doc: DoctorDto): string {
    const rec = doc as unknown as Record<string, unknown>;
    const candidate =
      doc.fullName ||
      (typeof rec['userName'] === 'string' ? rec['userName'] : '') ||
      (typeof rec['name'] === 'string' ? rec['name'] : '') ||
      (typeof rec['doctorName'] === 'string' ? rec['doctorName'] : '') ||
      (typeof rec['userFullName'] === 'string' ? rec['userFullName'] : '');
    if (candidate && candidate.trim()) return candidate.trim();
    const user = this.authService.currentUser();
    if (user && ((doc.userId && doc.userId === user.id) || (doc.id && doc.id === user.doctorId))) {
      return user.fullName || 'صاحب العيادة';
    }
    return 'طبيب غير مسمى';
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadDoctors();
  }

  openCreateModal(): void {
    this.editingDoctor.set(null);
    this.doctorForm.reset({
      fullName: '',
      email: '',
      phoneNumber: '',
      password: '',
      specializationId: '',
      gender: 1,
      yearsOfExperience: 0,
      birthDate: '',
      bio: '',
      isActive: true,
    });
    this.doctorForm.controls.password.setValidators([Validators.required, Validators.minLength(6)]);
    this.doctorForm.controls.password.updateValueAndValidity();
    this.showFormModal.set(true);
  }

  openEditModal(doc: DoctorDto): void {
    this.editingDoctor.set(doc);
    this.patchDoctorForm(doc);
    this.doctorForm.controls.password.clearValidators();
    this.doctorForm.controls.password.updateValueAndValidity();
    this.showFormModal.set(true);

    this.clinicApi.getDoctorById(doc.id).subscribe({
      next: (fresh) => {
        if (this.editingDoctor()?.id === doc.id && fresh) {
          this.editingDoctor.set({ ...doc, ...fresh });
          this.patchDoctorForm({ ...doc, ...fresh });
        }
      },
      error: () => {
        // Keep the form populated with list row data if detail fetch fails
      },
    });
  }

  private patchDoctorForm(doc: DoctorDto): void {
    const rec = doc as unknown as Record<string, unknown>;
    const rawName = this.doctorDisplayName(doc);
    const fullName = rawName === 'طبيب غير مسمى' ? '' : rawName;
    const rawEmail = this.doctorDisplayEmail(doc);
    const email = rawEmail === '—' ? '' : rawEmail;
    const phone =
      doc.phoneNumber ||
      (typeof rec['userPhoneNumber'] === 'string' ? rec['userPhoneNumber'] : '') ||
      (typeof rec['phone'] === 'string' ? rec['phone'] : '') ||
      (typeof rec['mobile'] === 'string' ? rec['mobile'] : '') ||
      '';
    const rawBirthDate =
      doc.birthDate ||
      (typeof rec['dateOfBirth'] === 'string' ? rec['dateOfBirth'] : '') ||
      (typeof rec['dob'] === 'string' ? rec['dob'] : '') ||
      '';
    const birthDate = rawBirthDate ? rawBirthDate.slice(0, 10) : '';

    this.doctorForm.reset({
      fullName,
      email,
      phoneNumber: phone,
      password: '',
      specializationId: doc.specializationId || '',
      gender: doc.gender ?? 1,
      yearsOfExperience: doc.yearsOfExperience ?? 0,
      birthDate,
      bio: doc.bio || '',
      isActive: doc.isActive !== false,
    });
  }

  closeFormModal(): void {
    this.showFormModal.set(false);
    this.editingDoctor.set(null);
  }

  private buildDoctorUpdatePayload(
    editing: DoctorDto,
    raw: ReturnType<typeof this.doctorForm.getRawValue>,
  ) {
    const rec = editing as unknown as Record<string, unknown>;
    const originalName = this.doctorDisplayName(editing) === 'طبيب غير مسمى' ? '' : this.doctorDisplayName(editing);
    const originalEmail = this.doctorDisplayEmail(editing) === '—' ? '' : this.doctorDisplayEmail(editing);
    const originalPhone =
      editing.phoneNumber ||
      (typeof rec['userPhoneNumber'] === 'string' ? rec['userPhoneNumber'] : '') ||
      (typeof rec['phone'] === 'string' ? rec['phone'] : '') ||
      (typeof rec['mobile'] === 'string' ? rec['mobile'] : '') ||
      '';
    const originalBirthDate = (
      editing.birthDate ||
      (typeof rec['dateOfBirth'] === 'string' ? rec['dateOfBirth'] : '') ||
      (typeof rec['dob'] === 'string' ? rec['dob'] : '') ||
      ''
    ).slice(0, 10);

    const payload: Record<string, unknown> = {};
    if (raw.fullName.trim() !== originalName.trim()) payload['fullName'] = raw.fullName.trim();
    if (raw.email.trim().toLowerCase() !== originalEmail.trim().toLowerCase()) payload['email'] = raw.email.trim();
    if (raw.phoneNumber.trim() !== originalPhone.trim()) payload['phoneNumber'] = raw.phoneNumber.trim();
    if (raw.gender !== (editing.gender ?? 1)) payload['gender'] = raw.gender;
    if ((Number(raw.yearsOfExperience) || 0) !== (editing.yearsOfExperience ?? 0)) {
      payload['yearsOfExperience'] = Number(raw.yearsOfExperience) || 0;
    }
    if ((raw.birthDate || '') !== originalBirthDate) payload['birthDate'] = raw.birthDate || null;
    if ((raw.bio || '') !== (editing.bio || '')) payload['bio'] = raw.bio || null;
    if (raw.isActive !== (editing.isActive !== false)) payload['isActive'] = raw.isActive;

    return payload;
  }

  submitDoctor(): void {
    if (this.doctorForm.invalid) {
      this.doctorForm.markAllAsTouched();
      this.modalService.error('يرجى التحقق من جميع الحقول المطلوبة.');
      return;
    }

    const clinicId = this.authService.clinicId();
    if (!clinicId) return;

    const raw = this.doctorForm.getRawValue();
    this.saving.set(true);

    const editing = this.editingDoctor();
    const request$ = editing
      ? this.clinicApi.updateDoctor(editing.id, this.buildDoctorUpdatePayload(editing, raw))
      : this.clinicApi.createDoctor({
          clinicId,
          specializationId: raw.specializationId,
          fullName: raw.fullName,
          email: raw.email,
          phoneNumber: raw.phoneNumber,
          password: raw.password,
          gender: raw.gender,
          yearsOfExperience: Number(raw.yearsOfExperience) || 0,
          birthDate: raw.birthDate || null,
          bio: raw.bio || null,
        });

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeFormModal();
        this.toastService.success(editing ? 'تم تحديث بيانات الطبيب بنجاح' : 'تم إضافة الطبيب بنجاح');
        this.loadDoctors();
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.modalService.error(err.message || 'تعذر حفظ بيانات الطبيب');
      },
    });
  }

  openPasswordModal(doc: DoctorDto): void {
    this.passwordTarget.set(doc);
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
    const targetUserId = target.userId || target.id;
    this.clinicApi
      .changeDoctorPassword(targetUserId, this.passwordForm.getRawValue().newPassword)
      .subscribe({
      next: () => {
        this.saving.set(false);
        this.closePasswordModal();
        this.modalService.success('تم تغيير كلمة مرور الطبيب بنجاح.');
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.modalService.error(err.message || 'تعذر تغيير كلمة المرور');
      },
    });
  }

  async confirmDelete(doc: DoctorDto): Promise<void> {
    const displayName = this.doctorDisplayName(doc);
    const label = displayName === 'طبيب غير مسمى' ? 'هذا الطبيب' : displayName;
    const confirmed = await this.modalService.confirm(
      `هل أنت متأكد من حذف الطبيب "${label}"؟`,
      { title: 'تأكيد حذف الطبيب', confirmLabel: 'حذف', cancelLabel: 'إلغاء' },
    );
    if (!confirmed) return;

    this.clinicApi.deleteDoctor(doc.id).subscribe({
      next: () => {
        this.toastService.success('تم حذف الطبيب بنجاح');
        this.loadDoctors();
      },
      error: (err: Error) => this.modalService.error(err.message || 'تعذر حذف الطبيب'),
    });
  }
}
