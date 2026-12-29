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
  ToastService,
} from '../../../shared';

@Component({
  selector: 'app-admin-verification-center',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, PaginationComponent, ImageFallbackDirective],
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
          <div class="text-center text-muted py-4">
            <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
            جاري تحميل طلبات التحقق...
          </div>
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

                  <div class="mt-auto d-flex gap-2">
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
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly busyUserId = signal<string | null>(null);

  readonly pageNumber = signal<number>(1);
  readonly pageSize = signal<number>(20);
  readonly totalCount = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly rejectTarget = signal<UserVerificationDto | null>(null);
  rejectNotes = '';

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
