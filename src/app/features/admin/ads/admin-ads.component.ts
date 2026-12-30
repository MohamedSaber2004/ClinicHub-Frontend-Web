import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminApiService } from '../services/admin-api.service';
import type { AdDto, AdPackageDto } from '../../../core/models';
import { ModalService, PaginationComponent, SkeletonComponent, ToastService } from '../../../shared';

@Component({
  selector: 'app-admin-ads',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DatePipe, DecimalPipe, PaginationComponent, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-megaphone" aria-hidden="true"></i></span>
            إدارة الإعلانات
          </h1>
          <p class="page-header-subtitle">متابعة إعلانات العيادات وإدارة باقات الإعلانات</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="openPackageCreate()">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
            باقة إعلان جديدة
          </button>
        </div>
      </div>

      <!-- Packages -->
      <div class="card p-3 mb-3">
        <h2 class="h6 mb-3">باقات الإعلانات</h2>
        @if (packages().length === 0) {
          <div class="text-muted small">لا توجد باقات إعلانات مسجلة</div>
        } @else {
          <div class="row g-3">
            @for (pkg of packages(); track pkg.id) {
              <div class="col-md-4">
                <div class="card p-3 h-100">
                  <div class="d-flex justify-content-between align-items-start mb-1">
                    <strong>{{ pkg.nameAr || pkg.name }}</strong>
                    <span class="badge" [class.badge-success]="pkg.isActive" [class.badge-danger]="!pkg.isActive">
                      {{ pkg.isActive ? 'نشطة' : 'موقوفة' }}
                    </span>
                  </div>
                  <div class="small text-muted mb-2">{{ pkg.descriptionAr || pkg.description }}</div>
                  <div class="fw-semibold mb-1">{{ pkg.price | number: '1.2-2' }} ج.م · {{ pkg.durationDays }} يوم</div>
                  <div class="small text-muted mb-2">
                    الإعلانات: {{ pkg.maxAds > 0 ? pkg.maxAds : 'غير محدود' }} ·
                    المشاهدات: {{ pkg.maxImpressions > 0 ? (pkg.maxImpressions | number) : 'غير محدود' }}
                  </div>
                  <div class="d-flex gap-1 mt-auto">
                    <button type="button" class="btn btn-ghost btn-sm" (click)="openPackageEdit(pkg)">تعديل</button>
                    <button type="button" class="btn btn-ghost btn-sm text-danger" (click)="deletePackage(pkg)">حذف</button>
                  </div>
                </div>
              </div>
            }
          </div>
        }
      </div>

      <!-- Ads List -->
      <div class="card p-3">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h2 class="h6 mb-0">الإعلانات</h2>
          <select class="form-select w-auto" [value]="statusFilter()" (change)="onStatusFilter($any($event.target).value)">
            <option value="">كل الحالات</option>
            <option value="0">معلق الدفع</option>
            <option value="1">نشط</option>
            <option value="2">منتهي</option>
            <option value="3">معطل</option>
          </select>
        </div>

        @if (loading()) {
          <app-skeleton variant="table" [rows]="5" [columns]="6" />
        } @else if (ads().length === 0) {
          <div class="text-center text-muted py-4">لا توجد إعلانات مطابقة</div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>العيادة</th>
                  <th>الباقة</th>
                  <th>المبلغ</th>
                  <th>المدة</th>
                  <th>الفترة</th>
                  <th>الحالة</th>
                  <th>تاريخ الإنشاء</th>
                  <th>إجراء</th>
                </tr>
              </thead>
              <tbody>
                @for (ad of ads(); track ad.id) {
                  <tr>
                    <td class="fw-semibold">{{ ad.clinicName }}</td>
                    <td>{{ ad.packageNameAr }}</td>
                    <td>{{ ad.amount | number: '1.2-2' }} {{ ad.currency || 'ج.م' }}</td>
                    <td>{{ ad.durationDays }} يوم</td>
                    <td class="small">{{ ad.startDate ? (ad.startDate | date: 'shortDate') : '—' }} → {{ ad.endDate ? (ad.endDate | date: 'shortDate') : '—' }}</td>
                    <td><span class="badge badge--dot" [ngClass]="adStatusClass(ad.status)">{{ adStatusLabel(ad.status) }}</span></td>
                    <td>{{ ad.createdAt | date: 'shortDate' }}</td>
                    <td>
                      @if (ad.status === 0 || ad.status === 1) {
                        <button type="button" class="btn btn-ghost btn-sm text-danger" (click)="openDeactivate(ad)">إلغاء</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pagination
            [totalCount]="totalCount()"
            [pageNumber]="pageNumber()"
            [pageSize]="20"
            [totalPages]="totalPages()"
            (pageChange)="onPageChange($event)"
          />
        }
      </div>

      @if (showPkgModal()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">{{ editingPkg() ? 'تعديل باقة إعلان' : 'إنشاء باقة إعلان' }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="showPkgModal.set(false)"></button>
              </div>
              <form [formGroup]="pkgForm" (ngSubmit)="savePackage()">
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
                      <label class="form-label">السعر</label>
                      <input type="number" class="form-input" formControlName="price" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">المدة (يوم)</label>
                      <input type="number" class="form-input" formControlName="durationDays" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">أقصى عدد إعلانات</label>
                      <input type="number" class="form-input" formControlName="maxAds" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">أقصى عدد مشاهدات</label>
                      <input type="number" class="form-input" formControlName="maxImpressions" />
                    </div>
                    <div class="col-12">
                      <label class="form-check">
                        <input type="checkbox" class="form-check-input" formControlName="isActive" />
                        <span class="form-check-label">باقة نشطة</span>
                      </label>
                    </div>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-ghost" (click)="showPkgModal.set(false)">إلغاء</button>
                  <button type="submit" class="btn btn-primary" [disabled]="pkgForm.invalid || saving()">حفظ</button>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }

      @if (deactivateTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">إيقاف إعلان: {{ deactivateTarget()!.clinicName }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="deactivateTarget.set(null)"></button>
              </div>
              <div class="modal-body">
                <label class="form-label">سبب الإيقاف</label>
                <textarea class="form-input" rows="3" [(ngModel)]="deactivateReason"></textarea>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-ghost" (click)="deactivateTarget.set(null)">إلغاء</button>
                <button type="button" class="btn btn-danger" (click)="confirmDeactivate()">تأكيد الإيقاف</button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminAdsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly ads = signal<AdDto[]>([]);
  readonly packages = signal<AdPackageDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly statusFilter = signal<string>('');
  readonly pageNumber = signal<number>(1);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly showPkgModal = signal<boolean>(false);
  readonly editingPkg = signal<AdPackageDto | null>(null);
  readonly deactivateTarget = signal<AdDto | null>(null);
  deactivateReason = '';

  readonly pkgForm = this.fb.group({
    nameAr: ['', Validators.required],
    name: ['', Validators.required],
    descriptionAr: [''],
    description: [''],
    price: [0, [Validators.required, Validators.min(0)]],
    durationDays: [30, [Validators.required, Validators.min(1)]],
    maxAds: [1],
    maxImpressions: [1000],
    isActive: [true],
  });

  ngOnInit(): void {
    this.loadAll();
  }

  adStatusLabel(status: number): string {
    switch (status) {
      case 0: return 'معلق الدفع';
      case 1: return 'نشط';
      case 2: return 'منتهي';
      case 3: return 'معطل';
      default: return 'غير معروف';
    }
  }

  adStatusClass(status: number): string {
    switch (status) {
      case 0: return 'badge-warning';
      case 1: return 'badge-success';
      case 2: return 'badge-info';
      case 3: return 'badge-danger';
      default: return 'badge-info';
    }
  }

  loadAll(): void {
    this.loading.set(true);
    const status = this.statusFilter() === '' ? null : Number(this.statusFilter());
    forkJoin({
      packages: this.adminApi.getAdPackages().pipe(catchError(() => of([]))),
      ads: this.adminApi.getAds(this.pageNumber(), 20, status),
    }).subscribe({
      next: ({ packages, ads }) => {
        this.packages.set(packages);
        this.ads.set(ads.items);
        this.totalCount.set(ads.totalCount);
        this.totalPages.set(ads.totalPages);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر تحميل بيانات الإعلانات');
        this.loading.set(false);
      },
    });
  }

  onStatusFilter(val: string): void {
    this.statusFilter.set(val);
    this.pageNumber.set(1);
    this.loadAll();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadAll();
  }

  openPackageCreate(): void {
    this.editingPkg.set(null);
    this.pkgForm.reset({
      nameAr: '',
      name: '',
      descriptionAr: '',
      description: '',
      price: 0,
      durationDays: 30,
      maxAds: 1,
      maxImpressions: 1000,
      isActive: true,
    });
    this.showPkgModal.set(true);
  }

  openPackageEdit(pkg: AdPackageDto): void {
    this.editingPkg.set(pkg);
    this.pkgForm.patchValue({
      nameAr: pkg.nameAr,
      name: pkg.name,
      descriptionAr: pkg.descriptionAr,
      description: pkg.description,
      price: pkg.price,
      durationDays: pkg.durationDays,
      maxAds: pkg.maxAds,
      maxImpressions: pkg.maxImpressions,
      isActive: pkg.isActive,
    });
    this.showPkgModal.set(true);
  }

  savePackage(): void {
    if (this.pkgForm.invalid) return;
    this.saving.set(true);
    const v = this.pkgForm.getRawValue();
    const payload = {
      name: v.name!,
      nameAr: v.nameAr!,
      description: v.description || '',
      descriptionAr: v.descriptionAr || '',
      price: Number(v.price),
      durationDays: Number(v.durationDays),
      maxAds: Number(v.maxAds ?? 1),
      maxImpressions: Number(v.maxImpressions ?? 1000),
      isActive: Boolean(v.isActive),
    };
    const editing = this.editingPkg();
    const obs = editing
      ? this.adminApi.updateAdPackage(editing.id, payload)
      : this.adminApi.createAdPackage(payload);

    obs.subscribe({
      next: () => {
        this.toast.success(editing ? 'تم تحديث الباقة بنجاح' : 'تم إنشاء الباقة بنجاح');
        this.saving.set(false);
        this.showPkgModal.set(false);
        this.loadAll();
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر حفظ الباقة');
        this.saving.set(false);
      },
    });
  }

  async deletePackage(pkg: AdPackageDto): Promise<void> {
    const ok = await this.modal.confirm(`هل أنت متأكد من حذف باقة «${pkg.nameAr || pkg.name || 'هذه الباقة'}»؟`);
    if (!ok) return;
    this.adminApi.deleteAdPackage(pkg.id).subscribe({
      next: () => {
        this.toast.success('تم حذف الباقة بنجاح');
        this.loadAll();
      },
      error: (err) => this.toast.error(err?.message || 'تعذر حذف الباقة'),
    });
  }

  openDeactivate(ad: AdDto): void {
    this.deactivateReason = '';
    this.deactivateTarget.set(ad);
  }

  confirmDeactivate(): void {
    const ad = this.deactivateTarget();
    if (!ad) return;
    this.adminApi.deactivateAd(ad.id, this.deactivateReason.trim()).subscribe({
      next: () => {
        this.toast.success('تم إيقاف الإعلان بنجاح');
        this.deactivateTarget.set(null);
        this.loadAll();
      },
      error: (err) => this.toast.error(err?.message || 'تعذر إيقاف الإعلان'),
    });
  }
}
