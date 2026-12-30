import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminApiService } from '../services/admin-api.service';
import type { ClinicLookupDto, PlanDto, SubscriptionDto } from '../../../core/models';
import { PaginationComponent, SkeletonComponent, ToastService } from '../../../shared';

@Component({
  selector: 'app-admin-subscription-management',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DatePipe, DecimalPipe, PaginationComponent, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-credit-card-2-front" aria-hidden="true"></i></span>
            إدارة الاشتراكات
          </h1>
          <p class="page-header-subtitle">متابعة ومنح وإلغاء اشتراكات العيادات</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" (click)="openGrantModal()">
            <i class="bi bi-plus-lg" aria-hidden="true"></i>
            منح اشتراك
          </button>
        </div>
      </div>

      <div class="card p-3 mb-3">
        <div class="row g-2 align-items-center">
          <div class="col-md-3">
            <select class="form-select" [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value); applyFilter()">
              <option value="">كل الحالات</option>
              <option value="0">نشط</option>
              <option value="1">منتهي</option>
              <option value="2">ملغي</option>
              <option value="3">مسحوب</option>
            </select>
          </div>
          <div class="col-md-4">
            <select class="form-select" [value]="planFilter()" (change)="planFilter.set($any($event.target).value); applyFilter()">
              <option value="">كل الباقات</option>
              @for (p of plans(); track p.id) {
                <option [value]="p.id">{{ p.nameAr || p.name }}</option>
              }
            </select>
          </div>
          <div class="col-md-4">
            <select class="form-select" [value]="clinicFilter()" (change)="clinicFilter.set($any($event.target).value); applyFilter()">
              <option value="">كل العيادات</option>
              @for (c of clinics(); track c.id) {
                <option [value]="c.id">{{ c.name }}</option>
              }
            </select>
          </div>
        </div>
      </div>

      <div class="card p-3">
        @if (loading()) {
          <app-skeleton variant="table" [rows]="5" [columns]="7" />
        } @else if (subscriptions().length === 0) {
          <div class="text-center text-muted py-4">لا توجد اشتراكات مطابقة</div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>العيادة</th>
                  <th>الباقة</th>
                  <th>المدة</th>
                  <th>المبلغ</th>
                  <th>من</th>
                  <th>إلى</th>
                  <th>الحالة</th>
                  <th>إجراء</th>
                </tr>
              </thead>
              <tbody>
                @for (sub of subscriptions(); track sub.id) {
                  <tr>
                    <td class="fw-semibold">{{ sub.clinicName }}</td>
                    <td>{{ sub.planName }}</td>
                    <td>{{ sub.period === 1 ? 'سنوي' : 'شهري' }}</td>
                    <td>{{ sub.amount | number }} ج.م</td>
                    <td>{{ sub.startDate | date: 'shortDate' }}</td>
                    <td>{{ sub.endDate | date: 'shortDate' }}</td>
                    <td>
                      <span class="badge" [ngClass]="statusBadgeClass(sub.status)">{{ statusLabel(sub.status) }}</span>
                    </td>
                    <td>
                      @if (sub.status === 0 || sub.isActive) {
                        <button type="button" class="btn btn-ghost btn-sm text-danger" (click)="openRevoke(sub)">
                          إلغاء
                        </button>
                      } @else {
                        <span class="text-muted small">—</span>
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
            [pageSize]="pageSize()"
            [totalPages]="totalPages()"
            (pageChange)="onPageChange($event)"
          />
        }
      </div>

      @if (showGrantModal()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">منح اشتراك لعيادة</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="showGrantModal.set(false)"></button>
              </div>
              <form [formGroup]="grantForm" (ngSubmit)="submitGrant()">
                <div class="modal-body">
                  <div class="mb-3">
                    <label class="form-label">العيادة</label>
                    <select class="form-select" formControlName="clinicId">
                      <option value="">اختر العيادة</option>
                      @for (c of clinics(); track c.id) {
                        <option [value]="c.id">{{ c.name }}</option>
                      }
                    </select>
                  </div>
                  <div class="mb-3">
                    <label class="form-label">الباقة</label>
                    <select class="form-select" formControlName="planId">
                      <option value="">اختر الباقة</option>
                      @for (p of plans(); track p.id) {
                        <option [value]="p.id">{{ p.nameAr || p.name }}</option>
                      }
                    </select>
                  </div>
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label class="form-label">الفترة</label>
                      <select class="form-select" formControlName="period">
                        <option [ngValue]="0">شهري</option>
                        <option [ngValue]="1">سنوي</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">مبلغ مخصص (اختياري)</label>
                      <input type="number" class="form-input" formControlName="amount" />
                    </div>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-ghost" (click)="showGrantModal.set(false)">إلغاء</button>
                  <button type="submit" class="btn btn-primary" [disabled]="grantForm.invalid || saving()">منح الاشتراك</button>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }

      @if (revokeTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">إلغاء اشتراك: {{ revokeTarget()!.clinicName }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="revokeTarget.set(null)"></button>
              </div>
              <div class="modal-body">
                <div class="mb-3">
                  <label class="form-label">مبلغ الاسترداد (اختياري)</label>
                  <input type="number" class="form-input" [(ngModel)]="revokeRefundAmount" />
                </div>
                <div class="mb-3">
                  <label class="form-label">سبب الإلغاء</label>
                  <textarea class="form-input" rows="3" [(ngModel)]="revokeReason"></textarea>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-ghost" (click)="revokeTarget.set(null)">تراجع</button>
                <button type="button" class="btn btn-danger" [disabled]="saving()" (click)="confirmRevoke()">تأكيد الإلغاء</button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminSubscriptionManagementComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly subscriptions = signal<SubscriptionDto[]>([]);
  readonly plans = signal<PlanDto[]>([]);
  readonly clinics = signal<ClinicLookupDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);

  readonly statusFilter = signal<string>('');
  readonly planFilter = signal<string>('');
  readonly clinicFilter = signal<string>('');
  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly showGrantModal = signal<boolean>(false);
  readonly revokeTarget = signal<SubscriptionDto | null>(null);
  revokeRefundAmount: number | null = null;
  revokeReason = '';

  readonly grantForm = this.fb.group({
    clinicId: ['', Validators.required],
    planId: ['', Validators.required],
    period: [0, Validators.required],
    amount: [null as number | null],
  });

  ngOnInit(): void {
    forkJoin({
      plans: this.adminApi.getAdminPlans().pipe(catchError(() => of([]))),
      clinics: this.adminApi.getClinicsLookup().pipe(catchError(() => of([]))),
    }).subscribe(({ plans, clinics }) => {
      this.plans.set(plans);
      this.clinics.set(clinics);
    });
    this.load();
  }

  statusLabel(status: number): string {
    switch (status) {
      case 0: return 'نشط';
      case 1: return 'منتهي';
      case 2: return 'ملغي';
      case 3: return 'مسحوب';
      default: return 'غير معروف';
    }
  }

  statusBadgeClass(status: number): string {
    switch (status) {
      case 0: return 'badge-success';
      case 1: return 'badge-warning';
      case 2:
      case 3: return 'badge-danger';
      default: return 'badge-info';
    }
  }

  applyFilter(): void {
    this.pageNumber.set(1);
    this.load();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.adminApi
      .getSubscriptions({
        status: this.statusFilter() === '' ? null : Number(this.statusFilter()),
        planId: this.planFilter() || null,
        clinicId: this.clinicFilter() || null,
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
      })
      .subscribe({
        next: (res) => {
          this.subscriptions.set(res.items);
          this.totalCount.set(res.totalCount);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تحميل الاشتراكات');
          this.loading.set(false);
        },
      });
  }

  openGrantModal(): void {
    this.grantForm.reset({ clinicId: '', planId: '', period: 0, amount: null });
    this.showGrantModal.set(true);
  }

  submitGrant(): void {
    if (this.grantForm.invalid) return;
    this.saving.set(true);
    const v = this.grantForm.getRawValue();
    this.adminApi
      .createSubscription({
        clinicId: v.clinicId!,
        planId: v.planId!,
        period: Number(v.period),
        amount: v.amount ?? null,
      })
      .subscribe({
        next: () => {
          this.toast.success('تم منح الاشتراك بنجاح');
          this.saving.set(false);
          this.showGrantModal.set(false);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر منح الاشتراك');
          this.saving.set(false);
        },
      });
  }

  openRevoke(sub: SubscriptionDto): void {
    this.revokeRefundAmount = null;
    this.revokeReason = '';
    this.revokeTarget.set(sub);
  }

  confirmRevoke(): void {
    const sub = this.revokeTarget();
    if (!sub) return;
    this.saving.set(true);
    this.adminApi
      .revokeSubscription({
        subscriptionId: sub.id,
        refundAmount: this.revokeRefundAmount,
        reason: this.revokeReason.trim() || null,
      })
      .subscribe({
        next: () => {
          this.toast.success('تم إلغاء الاشتراك بنجاح');
          this.saving.set(false);
          this.revokeTarget.set(null);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر إلغاء الاشتراك');
          this.saving.set(false);
        },
      });
  }
}
