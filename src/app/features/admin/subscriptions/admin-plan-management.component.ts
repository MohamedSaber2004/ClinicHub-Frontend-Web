import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApiService } from '../services/admin-api.service';
import type { PlanDto } from '../../../core/models';
import { ModalService, SkeletonComponent, ToastService } from '../../../shared';

@Component({
  selector: 'app-admin-plan-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DecimalPipe, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-sliders" aria-hidden="true"></i></span>
            إدارة الخطط والاشتراكات
          </h1>
          <p class="page-header-subtitle">إنشاء وتعديل وحذف خطط الاشتراك المتاحة للعيادات</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="openCreate()">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
            باقة جديدة
          </button>
        </div>
      </div>

      <div class="card p-3">
        @if (loading()) {
          <app-skeleton variant="table" [rows]="4" [columns]="7" />
        } @else if (plans().length === 0) {
          <div class="text-center text-muted py-4">لا توجد خطط</div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>الباقة</th>
                  <th>شهري</th>
                  <th>سنوي</th>
                  <th>الأطباء</th>
                  <th>الموظفون</th>
                  <th>الترتيب</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                @for (p of plans(); track p.id) {
                  <tr>
                    <td class="fw-semibold">{{ p.nameAr || p.name }}</td>
                    <td>{{ p.priceMonthly | number }} ج.م</td>
                    <td>{{ p.priceYearly | number }} ج.م</td>
                    <td>{{ p.maxDoctors ?? 'âˆž' }}</td>
                    <td>{{ p.maxStaff ?? 'âˆž' }}</td>
                    <td>{{ p.sortOrder }}</td>
                    <td>
                      <span class="badge" [class.badge-success]="p.isActive" [class.badge-danger]="!p.isActive">
                        {{ p.isActive ? 'نشطة' : 'موقوفة' }}
                      </span>
                    </td>
                    <td>
                      <div class="d-flex gap-1">
                        <button type="button" class="btn btn-ghost btn-sm" (click)="openEdit(p)">
                          <i class="bi bi-pencil" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="btn btn-ghost btn-sm text-danger" (click)="confirmDelete(p)">
                          <i class="bi bi-trash" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      @if (showModal()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">{{ editing() ? 'تعديل خطة' : 'إنشاء خطة جديدة' }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="showModal.set(false)"></button>
              </div>
              <form [formGroup]="form" (ngSubmit)="save()">
                <div class="modal-body">
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label">الاسم (عربي)</label>
                      <input type="text" class="form-input" formControlName="nameAr" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">الاسم (إنجليزي)</label>
                      <input type="text" class="form-input" formControlName="name" />
                    </div>
                    <div class="col-12">
                      <label class="form-label">الوصف (عربي)</label>
                      <textarea class="form-input" rows="2" formControlName="descriptionAr"></textarea>
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">السعر الشهري</label>
                      <input type="number" class="form-input" formControlName="priceMonthly" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">السعر السنوي</label>
                      <input type="number" class="form-input" formControlName="priceYearly" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label">حد الأطباء</label>
                      <input type="number" class="form-input" formControlName="maxDoctors" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label">حد الموظفين</label>
                      <input type="number" class="form-input" formControlName="maxStaff" />
                    </div>
                    <div class="col-md-4">
                      <label class="form-label">الترتيب</label>
                      <input type="number" class="form-input" formControlName="sortOrder" />
                    </div>
                    <div class="col-12">
                      <label class="form-label">المميزات (JSON array أو مفصولة بفاصلة)</label>
                      <input type="text" class="form-input" formControlName="features" placeholder='["appointments","staff_management"]' />
                    </div>
                    <div class="col-12">
                      <label class="form-check">
                        <input type="checkbox" class="form-check-input" formControlName="isActive" />
                        <span class="form-check-label">خطة نشطة</span>
                      </label>
                    </div>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-ghost" (click)="showModal.set(false)">إلغاء</button>
                  <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving()">حفظ</button>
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
export class AdminPlanManagementComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly plans = signal<PlanDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly showModal = signal<boolean>(false);
  readonly editing = signal<PlanDto | null>(null);

  readonly form = this.fb.group({
    nameAr: ['', Validators.required],
    name: ['', Validators.required],
    descriptionAr: [''],
    priceMonthly: [0, Validators.required],
    priceYearly: [0, Validators.required],
    maxDoctors: [null as number | null],
    maxStaff: [null as number | null],
    sortOrder: [0],
    features: ['[]'],
    isActive: [true],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.adminApi.getAdminPlans().subscribe({
      next: (list) => {
        this.plans.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر تحميل الخطط');
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({
      nameAr: '',
      name: '',
      descriptionAr: '',
      priceMonthly: 0,
      priceYearly: 0,
      maxDoctors: null,
      maxStaff: null,
      sortOrder: 0,
      features: '[]',
      isActive: true,
    });
    this.showModal.set(true);
  }

  openEdit(p: PlanDto): void {
    this.editing.set(p);
    this.form.patchValue({
      nameAr: p.nameAr,
      name: p.name,
      descriptionAr: p.descriptionAr ?? '',
      priceMonthly: p.priceMonthly,
      priceYearly: p.priceYearly,
      maxDoctors: p.maxDoctors ?? null,
      maxStaff: p.maxStaff ?? null,
      sortOrder: p.sortOrder,
      features: p.features || '[]',
      isActive: p.isActive,
    });
    this.showModal.set(true);
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    const payload: Partial<PlanDto> = {
      nameAr: v.nameAr!,
      name: v.name!,
      descriptionAr: v.descriptionAr || null,
      priceMonthly: Number(v.priceMonthly),
      priceYearly: Number(v.priceYearly),
      maxDoctors: v.maxDoctors,
      maxStaff: v.maxStaff,
      sortOrder: Number(v.sortOrder ?? 0),
      features: v.features || '[]',
      isActive: Boolean(v.isActive),
    };

    const editing = this.editing();
    const obs = editing
      ? this.adminApi.updatePlan(editing.id, { ...editing, ...payload })
      : this.adminApi.createPlan(payload);

    obs.subscribe({
      next: () => {
        this.toast.success(editing ? 'تم تحديث الخطة بنجاح' : 'تم إنشاء الخطة بنجاح');
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر حفظ الخطة');
        this.saving.set(false);
      },
    });
  }

  async confirmDelete(p: PlanDto): Promise<void> {
    const ok = await this.modal.confirm(`هل أنت متأكد من حذف باقة «${p.nameAr || p.name || 'هذه الباقة'}»؟`);
    if (!ok) return;
    this.adminApi.deletePlan(p.id).subscribe({
      next: () => {
        this.toast.success('تم حذف الباقة بنجاح');
        this.load();
      },
      error: (err) => this.toast.error(err?.message || 'تعذر حذف الباقة'),
    });
  }
}
