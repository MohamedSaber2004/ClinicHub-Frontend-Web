import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApiService } from '../services/admin-api.service';
import { PlanFeatureMap, type PlanDto } from '../../../core/models';
import { SkeletonComponent, ToastService } from '../../../shared';

@Component({
  selector: 'app-admin-subscriptions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DecimalPipe, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-layers" aria-hidden="true"></i></span>
            الباقات
          </h1>
          <p class="page-header-subtitle">عرض وتعديل باقات الاشتراك وأسعارها وحدودها</p>
        </div>
      </div>

      @if (loading()) {
        <app-skeleton variant="card" [count]="3" ariaLabel="جاري تحميل الباقات..." />
      } @else if (plans().length === 0) {
        <div class="card p-4 text-center text-muted">لا توجد باقات متاحة</div>
      } @else {
        <div class="row g-3">
          @for (p of plans(); track p.id) {
            <div class="col-md-6 col-xl-3">
              <div class="card p-4 h-100 d-flex flex-column">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <h2 class="h5 mb-0">{{ p.nameAr || p.name }}</h2>
                  <span class="badge" [class.badge-success]="p.isActive" [class.badge-danger]="!p.isActive">
                    {{ p.isActive ? 'نشطة' : 'موقوفة' }}
                  </span>
                </div>
                <p class="small text-muted mb-3">{{ p.descriptionAr || p.description || '' }}</p>
                <div class="mb-3">
                  <div class="h4 mb-0">{{ p.priceMonthly | number }} <span class="small text-muted">ج.م / شهر</span></div>
                  <div class="small text-muted">{{ p.priceYearly | number }} ج.م / سنة</div>
                </div>
                <div class="small mb-3">
                  <div>الأطباء: {{ p.maxDoctors ?? 'غير محدود' }}</div>
                  <div>الموظفون: {{ p.maxStaff ?? 'غير محدود' }}</div>
                </div>
                <div class="d-flex flex-wrap gap-1 mb-3">
                  @for (f of parseFeatures(p.features); track f) {
                    <span class="badge badge-info">{{ featureLabel(f) }}</span>
                  }
                </div>
                <button type="button" class="btn btn-primary btn-sm mt-auto" (click)="openEdit(p)">
                  <i class="bi bi-pencil" aria-hidden="true"></i>
                  تعديل الباقة
                </button>
              </div>
            </div>
          }
        </div>
      }

      @if (editing()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">تعديل الباقة: {{ editing()!.nameAr || editing()!.name }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="editing.set(null)"></button>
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
                    <div class="col-md-6">
                      <label class="form-label">السعر الشهري</label>
                      <input type="number" class="form-input" formControlName="priceMonthly" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">السعر السنوي</label>
                      <input type="number" class="form-input" formControlName="priceYearly" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">حد الأطباء</label>
                      <input type="number" class="form-input" formControlName="maxDoctors" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">حد الموظفين</label>
                      <input type="number" class="form-input" formControlName="maxStaff" />
                    </div>
                    <div class="col-12">
                      <label class="form-toggle">
                        <input type="checkbox" formControlName="isActive" />
                        <span class="toggle-track"></span>
                        <span class="toggle-label">الباقة نشطة</span>
                      </label>
                    </div>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-ghost" (click)="editing.set(null)">إلغاء</button>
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
export class AdminSubscriptionsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly plans = signal<PlanDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly editing = signal<PlanDto | null>(null);

  readonly form = this.fb.group({
    nameAr: ['', Validators.required],
    name: ['', Validators.required],
    priceMonthly: [0, Validators.required],
    priceYearly: [0, Validators.required],
    maxDoctors: [null as number | null],
    maxStaff: [null as number | null],
    isActive: [true],
  });

  private readonly featureLabels: Record<string, string> = {
    ManageAppointments: 'إدارة المواعيد والجدولة',
    ManagePatientRecords: 'السجل الطبي الإلكتروني للمرضى',
    BasicReports: 'تقارير تشغيلية أساسية',
    AdvancedReports: 'تقارير وإحصائيات متقدمة',
    OnlineBooking: 'الحجز الإلكتروني عبر التطبيق',
    ManageStaff: 'إدارة الموظفين والاستقبال',
    ManageDoctors: 'إدارة الأطباء والجداول',
    MarketingTools: 'أدوات التسويق والإعلانات',
    PrioritySupport: 'دعم فني ذو أولوية',
    appointments: 'إدارة المواعيد والجدولة',
    patient_records: 'السجل الطبي الإلكتروني للمرضى',
    basic_reports: 'تقارير تشغيلية أساسية',
    advanced_reports: 'تقارير وإحصائيات متقدمة',
    online_booking: 'الحجز الإلكتروني عبر التطبيق',
    staff_management: 'إدارة الموظفين والاستقبال',
    doctor_management: 'إدارة الأطباء والجداول',
    marketing_tools: 'أدوات التسويق والإعلانات',
    priority_support: 'دعم فني ذو أولوية',
  };

  featureLabel(key: string): string {
    const trimmed = key.trim();
    return this.featureLabels[trimmed] ?? this.featureLabels[trimmed.toLowerCase()] ?? trimmed;
  }

  parseFeatures(raw: string): string[] {
    return PlanFeatureMap.parseFeaturesJson(raw);
  }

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
        this.toast.error(err?.message || 'تعذر تحميل الباقات');
        this.loading.set(false);
      },
    });
  }

  openEdit(p: PlanDto): void {
    this.editing.set(p);
    this.form.patchValue({
      nameAr: p.nameAr,
      name: p.name,
      priceMonthly: p.priceMonthly,
      priceYearly: p.priceYearly,
      maxDoctors: p.maxDoctors ?? null,
      maxStaff: p.maxStaff ?? null,
      isActive: Boolean(p.isActive),
    });
  }

  save(): void {
    const target = this.editing();
    if (!target || this.form.invalid) return;
    this.saving.set(true);
    const v = this.form.getRawValue();
    this.adminApi
      .updatePlan(target.id, {
        ...target,
        nameAr: v.nameAr!,
        name: v.name!,
        priceMonthly: Number(v.priceMonthly),
        priceYearly: Number(v.priceYearly),
        maxDoctors: v.maxDoctors,
        maxStaff: v.maxStaff,
        isActive: Boolean(v.isActive),
      })
      .subscribe({
        next: () => {
          this.toast.success('تم تحديث الباقة بنجاح');
          this.saving.set(false);
          this.editing.set(null);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تحديث الباقة');
          this.saving.set(false);
        },
      });
  }
}
