import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserVerificationService } from '../../../core/services/user-verification.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import type { UserVerificationDto } from '../../../core/models';
import {
  ImageFallbackDirective,
  ModalService,
  PaginationComponent,
  SkeletonComponent,
  ToastService,
} from '../../../shared';

@Component({
  selector: 'app-admin-verification-center',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, PaginationComponent, SkeletonComponent, ImageFallbackDirective],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-patch-check" aria-hidden="true"></i></span>
            مركز التحقق
          </h1>
          <p class="page-header-subtitle">مراجعة مستندات وطلبات توثيق الأطباء والعيادات</p>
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

      <div class="card p-3">
        @if (loading()) {
          <app-skeleton variant="card" [count]="4" ariaLabel="جاري تحميل طلبات التحقق..." />
        } @else if (requests().length === 0) {
          <div class="text-center text-muted py-4">
            <i class="bi bi-patch-check fs-2 d-block mb-2" aria-hidden="true"></i>
            لا توجد طلبات تحقق معلقة حالياً
          </div>
        } @else {
          <div class="row g-3">
            @for (req of requests(); track req.id || req.userId || $index) {
              <div class="col-lg-6">
                <div class="card p-3 h-100">
                  <div class="d-flex justify-content-between align-items-start mb-3">
                    <div class="d-flex align-items-center gap-2">
                      <img
                        [src]="resolveImage(req.doctorImage) || '/img/avatar-placeholder.svg'"
                        [alt]="req.userFullName"
                        appFallback="avatar"
                        class="rounded-circle"
                        width="44"
                        height="44"
                      />
                      <div>
                        <div class="fw-semibold">{{ req.userFullName }}</div>
                        <div class="small text-muted">{{ req.userEmail }}</div>
                      </div>
                    </div>
                    <span class="badge badge-warning">قيد المراجعة</span>
                  </div>

                  <div class="small text-muted mb-3">
                    <div>الهاتف: {{ req.userPhoneNumber || '—' }}</div>
                    @if (req.requestedAt) {
                      <div>تاريخ الطلب: {{ req.requestedAt | date: 'shortDate' }}</div>
                    }
                  </div>

                  <div class="d-flex flex-wrap gap-2 mb-3">
                    @if (req.professionalPracticeCardImage) {
                      <a [href]="req.professionalPracticeCardImage" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">
                        <i class="bi bi-file-earmark-medical" aria-hidden="true"></i>
                        مزاولة المهنة
                      </a>
                    }
                    @if (req.taxCardImage) {
                      <a [href]="req.taxCardImage" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">
                        <i class="bi bi-file-earmark-text" aria-hidden="true"></i>
                        البطاقة الضريبية
                      </a>
                    }
                    @if (req.unionIdCardImage) {
                      <a [href]="req.unionIdCardImage" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">
                        <i class="bi bi-card-heading" aria-hidden="true"></i>
                        كارنيه النقابة
                      </a>
                    }
                  </div>

                  <div class="mt-auto d-flex flex-wrap gap-2">
                    <button type="button" class="btn btn-secondary btn-sm" (click)="openDetails(req)">
                      <i class="bi bi-eye" aria-hidden="true"></i>
                      عرض التفاصيل
                    </button>
                    <button type="button" class="btn btn-primary btn-sm" [disabled]="busyUserId() === req.userId" (click)="approve(req)">
                      <i class="bi bi-check-lg" aria-hidden="true"></i>
                      اعتماد
                    </button>
                    <button type="button" class="btn btn-danger btn-sm" [disabled]="busyUserId() === req.userId" (click)="openReject(req)">
                      <i class="bi bi-x-lg" aria-hidden="true"></i>
                      رفض
                    </button>
                  </div>
                </div>
              </div>
            }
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

      @if (selectedRequest(); as req) {
        <div class="modal d-block" role="dialog" aria-modal="true" aria-labelledby="vcDetailTitle">
          <div class="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <div class="d-flex align-items-center gap-3 min-w-0">
                  <img
                    [src]="resolveImage(req.doctorImage) || '/img/avatar-placeholder.svg'"
                    [alt]="req.userFullName"
                    appFallback="avatar"
                    class="rounded-circle flex-shrink-0"
                    width="52"
                    height="52"
                  />
                  <div class="min-w-0">
                    <h2 id="vcDetailTitle" class="modal-title h5 mb-1 text-truncate">{{ req.userFullName || 'تفاصيل الطلب' }}</h2>
                    <div class="d-flex flex-wrap align-items-center gap-2 small text-muted">
                      <span dir="ltr">{{ req.userEmail || '—' }}</span>
                      <span class="badge badge-warning">قيد المراجعة</span>
                    </div>
                  </div>
                </div>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="selectedRequest.set(null)"></button>
              </div>
              <div class="modal-body">
                <div class="row g-3 mb-4">
                  <div class="col-sm-6">
                    <div class="small text-muted">رقم الهاتف</div>
                    <div class="fw-semibold tabular" dir="ltr">{{ req.userPhoneNumber || '—' }}</div>
                  </div>
                  <div class="col-sm-6">
                    <div class="small text-muted">تاريخ الطلب</div>
                    <div class="fw-semibold tabular">{{ req.requestedAt ? (req.requestedAt | date: 'yyyy-MM-dd HH:mm') : '—' }}</div>
                  </div>
                  @for (field of getDetailFields(req); track field.label) {
                    <div class="col-sm-6">
                      <div class="small text-muted">{{ field.label }}</div>
                      <div class="fw-semibold">{{ field.value }}</div>
                    </div>
                  }
                </div>

                <h3 class="h6 mb-3">المستندات المرفقة</h3>
                <div class="row g-2">
                  @if (req.professionalPracticeCardImage) {
                    <div class="col-sm-6">
                      <a [href]="resolveImage(req.professionalPracticeCardImage)" target="_blank" rel="noopener" class="btn btn-outline btn-sm w-100 justify-content-start">
                        <i class="bi bi-file-earmark-medical" aria-hidden="true"></i>
                        صورة ترخيص مزاولة المهنة
                      </a>
                    </div>
                  }
                  @if (req.taxCardImage) {
                    <div class="col-sm-6">
                      <a [href]="resolveImage(req.taxCardImage)" target="_blank" rel="noopener" class="btn btn-outline btn-sm w-100 justify-content-start">
                        <i class="bi bi-file-earmark-text" aria-hidden="true"></i>
                        البطاقة الضريبية
                      </a>
                    </div>
                  }
                  @if (req.unionIdCardImage) {
                    <div class="col-sm-6">
                      <a [href]="resolveImage(req.unionIdCardImage)" target="_blank" rel="noopener" class="btn btn-outline btn-sm w-100 justify-content-start">
                        <i class="bi bi-card-heading" aria-hidden="true"></i>
                        كارنيه النقابة
                      </a>
                    </div>
                  }
                  @if (req.doctorImage) {
                    <div class="col-sm-6">
                      <a [href]="resolveImage(req.doctorImage)" target="_blank" rel="noopener" class="btn btn-outline btn-sm w-100 justify-content-start">
                        <i class="bi bi-person-bounding-box" aria-hidden="true"></i>
                        صورة المالك / الشعار
                      </a>
                    </div>
                  }
                  @if (!req.professionalPracticeCardImage && !req.taxCardImage && !req.unionIdCardImage && !req.doctorImage) {
                    <div class="col-12 text-muted small">لا توجد مستندات مرفقة.</div>
                  }
                </div>
              </div>
              <div class="modal-footer flex-wrap gap-2">
                <button type="button" class="btn btn-ghost" (click)="selectedRequest.set(null)">إغلاق</button>
                <button type="button" class="btn btn-danger" [disabled]="busyUserId() === req.userId" (click)="selectedRequest.set(null); openReject(req)">
                  <i class="bi bi-x-lg" aria-hidden="true"></i>
                  رفض
                </button>
                <button type="button" class="btn btn-primary" [disabled]="busyUserId() === req.userId" (click)="approve(req)">
                  <i class="bi bi-check-lg" aria-hidden="true"></i>
                  اعتماد
                </button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show" (click)="selectedRequest.set(null)"></div>
      }

      @if (rejectTarget()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">رفض طلب: {{ rejectTarget()!.userFullName }}</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="rejectTarget.set(null)"></button>
              </div>
              <div class="modal-body">
                <label class="form-label">سبب الرفض / ملاحظات</label>
                <textarea class="form-input" rows="3" [(ngModel)]="rejectNotes" placeholder="اكتب سبب الرفض ليظهر للمستخدم..."></textarea>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-ghost" (click)="rejectTarget.set(null)">إلغاء</button>
                <button type="button" class="btn btn-danger" (click)="confirmReject()">تأكيد الرفض</button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminVerificationCenterComponent implements OnInit {
  private readonly verificationService = inject(UserVerificationService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);

  resolveImage(url?: string | null): string {
    return url ? this.urlResolver.resolve(url) : '';
  }
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);

  readonly requests = signal<UserVerificationDto[]>([]);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly busyUserId = signal<string | null>(null);

  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly selectedRequest = signal<UserVerificationDto | null>(null);
  readonly rejectTarget = signal<UserVerificationDto | null>(null);
  rejectNotes = '';

  openDetails(req: UserVerificationDto): void {
    this.selectedRequest.set(req);
  }

  getDetailFields(req: UserVerificationDto): Array<{ label: string; value: string }> {
    const record = req as unknown as Record<string, unknown>;
    const candidates: Array<{ keys: string[]; label: string }> = [
      { keys: ['clinicNameAr', 'clinicName'], label: 'اسم العيادة' },
      { keys: ['specializationNameAr', 'specializationName', 'specialty'], label: 'التخصص' },
      { keys: ['clinicAddress', 'address'], label: 'العنوان' },
      { keys: ['licenseNumber', 'professionalLicenseNumber'], label: 'رقم الترخيص' },
      { keys: ['taxNumber', 'taxCardNumber'], label: 'الرقم الضريبي' },
      { keys: ['unionIdNumber', 'syndicateNumber'], label: 'رقم قيد النقابة' },
      { keys: ['bio', 'description'], label: 'نبذة' },
      { keys: ['notes', 'reviewNotes'], label: 'ملاحظات' },
    ];
    const result: Array<{ label: string; value: string }> = [];
    for (const c of candidates) {
      for (const k of c.keys) {
        const v = record[k];
        if (typeof v === 'string' && v.trim()) {
          result.push({ label: c.label, value: v.trim() });
          break;
        }
      }
    }
    return result;
  }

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
      .getPendingVerifications({ pageNumber: this.pageNumber(), pageSize: this.pageSize() })
      .subscribe({
        next: (res) => {
          this.requests.set(Array.isArray(res?.items) ? res.items : []);
          this.totalCount.set(res?.totalCount ?? 0);
          this.totalPages.set(res?.totalPages ?? 0);
          this.loading.set(false);
        },
        error: (err) => {
          const msg = err?.message || 'تعذر تحميل طلبات التحقق';
          this.errorMessage.set(msg);
          this.toast.error(msg);
          this.loading.set(false);
        },
      });
  }

  async approve(req: UserVerificationDto): Promise<void> {
    const ok = await this.modal.confirm(`هل أنت متأكد من اعتماد طلب «${req.userFullName}»؟`);
    if (!ok) return;
    // IMPORTANT: backend path uses userId, NOT verification record id
    this.busyUserId.set(req.userId);
    this.verificationService.approveUserVerification({ userId: req.userId }).subscribe({
      next: () => {
        this.toast.success('تم اعتماد الطلب بنجاح');
        this.busyUserId.set(null);
        this.load();
      },
      error: (err) => {
        this.toast.error(err?.message || 'تعذر اعتماد الطلب');
        this.busyUserId.set(null);
      },
    });
  }

  openReject(req: UserVerificationDto): void {
    this.rejectNotes = '';
    this.rejectTarget.set(req);
  }

  confirmReject(): void {
    const req = this.rejectTarget();
    if (!req) return;
    this.busyUserId.set(req.userId);
    this.verificationService
      .rejectUserVerification({ userId: req.userId, notes: this.rejectNotes.trim() || null })
      .subscribe({
        next: () => {
          this.toast.success('تم رفض الطلب بنجاح');
          this.rejectTarget.set(null);
          this.busyUserId.set(null);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر رفض الطلب');
          this.busyUserId.set(null);
        },
      });
  }
}
