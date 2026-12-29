import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserVerificationService } from '../../../core/services/user-verification.service';
import {
  UserType,
  VerificationStatus,
  type UserVerificationDto,
} from '../../../core/models';
import { ModalService, PaginationComponent, ToastService } from '../../../shared';

@Component({
  selector: 'app-admin-pending-clinics',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, PaginationComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon">
              <i class="bi bi-check-circle" aria-hidden="true"></i>
            </span>
            طلبات التحقق من العيادات
          </h1>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger d-flex justify-content-between align-items-center mb-3" role="alert">
          <span>
            <i class="bi bi-exclamation-triangle-fill me-2" aria-hidden="true"></i>
            {{ errorMessage() }}
          </span>
          <button type="button" class="btn btn-sm btn-ghost" (click)="load()">إعادة المحاولة</button>
        </div>
      }

      <div class="table-card">
        <div class="table-responsive">
          <table class="custom-table">
            <thead>
              <tr>
                <th>اسم المالك</th>
                <th>البريد الإلكتروني</th>
                <th>رقم الهاتف</th>
                <th>الدور المطلوب</th>
                <th>تاريخ الطلب</th>
                <th>الحالة</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              @if (loading()) {
                <tr>
                  <td colspan="7" class="text-center text-muted py-5">
                    <span class="spinner-border spinner-border-sm text-primary me-2" role="status" aria-hidden="true"></span>
                    جاري تحميل الطلبات...
                  </td>
                </tr>
              } @else if (pendingRequests().length === 0) {
                <tr>
                  <td colspan="7" class="text-center text-muted py-5">
                    <i class="bi bi-info-circle fs-1 d-block mb-3 opacity-50" aria-hidden="true"></i>
                    <p class="text-lg mb-0">لا توجد طلبات في انتظار المراجعة</p>
                  </td>
                </tr>
              } @else {
                @for (req of pendingRequests(); track req.id || req.userId || $index) {
                  <tr>
                    <td class="text-md-medium fw-semibold">{{ req.userFullName || '—' }}</td>
                    <td class="text-md" dir="ltr">{{ req.userEmail || '—' }}</td>
                    <td class="text-md tabular" dir="ltr">{{ req.userPhoneNumber || '—' }}</td>
                    <td>
                      <span class="badge badge-info">{{ getRoleText(req.requestedRole) }}</span>
                    </td>
                    <td class="text-md tabular">
                      {{ req.requestedAt ? (req.requestedAt | date: 'yyyy-MM-dd') : '—' }}
                    </td>
                    <td>
                      <span class="badge badge--dot" [class]="getStatusClass(req.status)">
                        {{ getStatusText(req.status) }}
                      </span>
                    </td>
                    <td>
                      <div class="table-actions">
                        @if (req.status === VerificationStatus.Approved) {
                          <span class="badge badge-success">تم القبول</span>
                        } @else if (req.status === VerificationStatus.Rejected) {
                          <span class="badge badge-danger">مرفوض</span>
                        } @else {
                          <button
                            type="button"
                            class="btn btn-sm btn-success"
                            title="قبول"
                            [disabled]="busyUserId() === req.userId"
                            (click)="approve(req)"
                          >
                            <i class="bi bi-check-lg" aria-hidden="true"></i>
                            قبول
                          </button>
                          <button
                            type="button"
                            class="btn btn-sm btn-danger"
                            title="رفض"
                            [disabled]="busyUserId() === req.userId"
                            (click)="openReject(req)"
                          >
                            <i class="bi bi-x-lg" aria-hidden="true"></i>
                            رفض
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        @if (!loading() && totalPages() > 1) {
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

      @if (rejectTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header-custom">
                <h2 class="modal-title h5 mb-0">رفض طلب: {{ rejectTarget()!.userFullName }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="rejectTarget.set(null)"></button>
              </div>
              <div class="modal-body-custom">
                <label class="form-label" for="pendingRejectReason">يرجى إدخال سبب الرفض (اختياري)</label>
                <textarea
                  id="pendingRejectReason"
                  class="form-input"
                  rows="3"
                  [(ngModel)]="rejectReason"
                  placeholder="اكتب سبب الرفض..."
                ></textarea>
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="rejectTarget.set(null)">إلغاء</button>
                <button
                  type="button"
                  class="btn btn-danger"
                  [disabled]="busyUserId() === rejectTarget()!.userId"
                  (click)="confirmReject()"
                >
                  تأكيد الرفض
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminPendingClinicsComponent implements OnInit {
  private readonly verificationService = inject(UserVerificationService);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);

  readonly VerificationStatus = VerificationStatus;

  readonly pendingRequests = signal<UserVerificationDto[]>([]);
  readonly loading = signal<boolean>(false);
  readonly busyUserId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly rejectTarget = signal<UserVerificationDto | null>(null);
  rejectReason = '';

  ngOnInit(): void {
    this.load();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.verificationService
      .getPendingVerifications({
        pageNumber: this.pageNumber(),
        pageSize: this.pageSize(),
      })
      .subscribe({
        next: (res) => {
          this.pendingRequests.set(Array.isArray(res?.items) ? res.items : []);
          this.totalCount.set(res?.totalCount ?? 0);
          this.totalPages.set(res?.totalPages ?? 0);
          this.loading.set(false);
        },
        error: (err) => {
          const msg = err?.message || 'تعذر تحميل طلبات التحقق من العيادات';
          this.errorMessage.set(msg);
          this.toast.error(msg);
          this.loading.set(false);
        },
      });
  }

  getRoleText(role: UserType | number | string | undefined): string {
    const val = String(role ?? '');
    if (val === String(UserType.ClinicOwner) || val === 'ClinicOwner') return 'مدير عيادة';
    if (val === String(UserType.Doctor) || val === 'Doctor') return 'طبيب';
    if (val === String(UserType.Staff) || val === 'Staff' || val === 'ClinicStaff') return 'موظف';
    return val || '—';
  }

  getStatusText(status: VerificationStatus | number | undefined): string {
    switch (status) {
      case VerificationStatus.Pending:
        return 'قيد الانتظار';
      case VerificationStatus.Approved:
        return 'مقبول';
      case VerificationStatus.Rejected:
        return 'مرفوض';
      default:
        return 'غير معروف';
    }
  }

  getStatusClass(status: VerificationStatus | number | undefined): string {
    switch (status) {
      case VerificationStatus.Pending:
        return 'badge-warning';
      case VerificationStatus.Approved:
        return 'badge-success';
      case VerificationStatus.Rejected:
        return 'badge-danger';
      default:
        return 'badge-info';
    }
  }

  async approve(req: UserVerificationDto): Promise<void> {
    const ok = await this.modal.confirm('هل أنت متأكد من قبول طلب التحقق هذا؟');
    if (!ok) return;
    this.busyUserId.set(req.userId);
    this.verificationService.approveUserVerification({ userId: req.userId }).subscribe({
      next: () => {
        this.toast.success('تم قبول طلب التحقق بنجاح');
        this.busyUserId.set(null);
        this.pendingRequests.update((list) =>
          list.map((item) =>
            item.userId === req.userId
              ? { ...item, status: VerificationStatus.Approved }
              : item,
          ),
        );
      },
      error: (err) => {
        this.toast.error(err?.message || 'فشل قبول طلب التحقق');
        this.busyUserId.set(null);
      },
    });
  }

  openReject(req: UserVerificationDto): void {
    this.rejectReason = '';
    this.rejectTarget.set(req);
  }

  confirmReject(): void {
    const req = this.rejectTarget();
    if (!req) return;
    this.busyUserId.set(req.userId);
    this.verificationService
      .rejectUserVerification({
        userId: req.userId,
        notes: this.rejectReason.trim() || null,
      })
      .subscribe({
        next: () => {
          this.toast.success('تم رفض طلب التحقق');
          this.busyUserId.set(null);
          this.rejectTarget.set(null);
          this.pendingRequests.update((list) =>
            list.map((item) =>
              item.userId === req.userId
                ? { ...item, status: VerificationStatus.Rejected }
                : item,
            ),
          );
        },
        error: (err) => {
          this.toast.error(err?.message || 'فشل رفض طلب التحقق');
          this.busyUserId.set(null);
        },
      });
  }
}
