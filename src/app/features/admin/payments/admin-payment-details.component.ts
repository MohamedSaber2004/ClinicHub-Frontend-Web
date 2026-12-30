import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminApiService } from '../services/admin-api.service';
import type { PaymentDetailDto } from '../../../core/models';
import { SkeletonComponent, ToastService } from '../../../shared';

@Component({
  selector: 'app-admin-payment-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DatePipe, DecimalPipe, SkeletonComponent],
  template: `
    <div>
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-receipt" aria-hidden="true"></i></span>
            تفاصيل المعاملة {{ detail()?.code || '' }}
          </h1>
        </div>
        <div class="page-header-actions">
          @if (canRefund()) {
            <button type="button" class="btn btn-danger btn-sm" (click)="openRefund()">
              <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
              استرداد المبلغ
            </button>
          }
          <a routerLink="/admin/payments" class="btn btn-ghost btn-sm">
            <i class="bi bi-arrow-right" aria-hidden="true"></i>
            العودة للمدفوعات
          </a>
        </div>
      </div>

      @if (loading()) {
        <app-skeleton variant="detail" ariaLabel="جاري تحميل التفاصيل..." />
      } @else if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      } @else if (detail()) {
        <div class="row g-3">
          <div class="col-lg-8">
            <div class="card p-4">
              <div class="row g-3">
                <div class="col-md-6"><strong>الكود:</strong> <span class="font-monospace">{{ detail()!.code }}</span></div>
                <div class="col-md-6"><strong>الحالة:</strong> <span class="badge" [ngClass]="statusClass(detail()!.status)">{{ statusLabel(detail()!.status) }}</span></div>
                <div class="col-md-6"><strong>النوع:</strong> <span class="badge" [ngClass]="typeClass(detail()!.type)">{{ typeLabel(detail()!.type) }}</span></div>
                <div class="col-md-6"><strong>طريقة الدفع:</strong> {{ methodLabel(detail()!.method) }}</div>
                <div class="col-md-6"><strong>الرقم المرجعي:</strong> {{ detail()!.refNumber || '—' }}</div>
                <div class="col-md-6"><strong>ID المعاملة:</strong> <span class="font-monospace">{{ detail()!.transactionId || '—' }}</span></div>
                <div class="col-md-6"><strong>الدافع:</strong> {{ detail()!.payer }} ({{ detail()!.payerType === 'Clinic' ? 'عيادة' : 'مريض' }})</div>
                <div class="col-md-6"><strong>البريد:</strong> {{ detail()!.payerEmail || '—' }}</div>
                <div class="col-md-6"><strong>الهاتف:</strong> {{ detail()!.payerPhone || '—' }}</div>
                <div class="col-md-6"><strong>البند:</strong> {{ detail()!.itemName }}</div>
                <div class="col-md-6"><strong>المبلغ:</strong> <span class="fw-semibold">{{ detail()!.amount | number: '1.2-2' }} ج.م</span></div>
                <div class="col-md-6"><strong>المسترد:</strong> {{ detail()!.refundedAmount | number: '1.2-2' }} ج.م</div>
                <div class="col-md-6"><strong>التاريخ:</strong> {{ detail()!.date | date: 'medium' }}</div>
                <div class="col-md-6"><strong>ملاحظات:</strong> {{ detail()!.notes || '—' }}</div>
              </div>
            </div>
          </div>

          <div class="col-lg-4">
            <div class="card p-4 h-100">
              <h2 class="h6 mb-3">السجل الزمني للمعاملة</h2>
              @if (detail()!.timeline.length === 0) {
                <div class="text-muted small">لا توجد أحداث مسجلة</div>
              } @else {
                <div class="d-flex flex-column gap-3">
                  @for (t of detail()!.timeline; track t.date) {
                    <div class="border-start border-2 ps-3">
                      <div class="fw-semibold small">{{ t.text }}</div>
                      <div class="text-muted small">{{ t.date | date: 'short' }}</div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }

      @if (showRefundModal()) {
        <div class="modal d-block" role="dialog" aria-modal="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content modal-content-custom">
              <div class="modal-header">
                <h2 class="modal-title h5 mb-0">استرداد المبلغ</h2>
                <button type="button" class="btn-close" aria-label="إغلاق" (click)="showRefundModal.set(false)"></button>
              </div>
              <div class="modal-body">
                <div class="mb-3">
                  <label class="form-label">المبلغ المطلوب استرداده</label>
                  <input type="number" class="form-input" [(ngModel)]="refundAmount" />
                </div>
                <div class="mb-3">
                  <label class="form-label">سبب الاسترداد</label>
                  <textarea class="form-input" rows="3" [(ngModel)]="refundReason"></textarea>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-ghost" (click)="showRefundModal.set(false)">إلغاء</button>
                <button type="button" class="btn btn-danger" [disabled]="saving()" (click)="submitRefund()">تأكيد الاسترداد</button>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-backdrop fade show"></div>
      }
    </div>
  `,
})
export class AdminPaymentDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminApi = inject(AdminApiService);
  private readonly toast = inject(ToastService);

  readonly detail = signal<PaymentDetailDto | null>(null);
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showRefundModal = signal<boolean>(false);

  refundAmount: number | null = null;
  refundReason = '';

  ngOnInit(): void {
    this.load();
  }

  canRefund(): boolean {
    const d = this.detail();
    if (!d) return false;
    return (d.status === 1 || d.status === 5) && (d.amount - d.refundedAmount) > 0;
  }

  typeLabel(type: number): string {
    switch (type) {
      case 0: return 'موعد مريض';
      case 1: return 'اشتراك عيادة';
      case 2: return 'خدمة إعلانية';
      default: return 'غير معروف';
    }
  }

  typeClass(type: number): string {
    switch (type) {
      case 0: return 'badge-info';
      case 1: return 'badge-primary';
      case 2: return 'badge-warning';
      default: return 'badge-info';
    }
  }

  methodLabel(method: number): string {
    switch (method) {
      case 0: return 'نقدي';
      case 1: return 'Paymob - محفظة إلكترونية';
      case 2: return 'Paymob - بطاقة ائتمانية';
      default: return 'غير معروف';
    }
  }

  statusLabel(status: number): string {
    switch (status) {
      case 0: return 'معلق';
      case 1: return 'ناجح';
      case 2: return 'فاشل';
      case 3: return 'مسترد';
      case 4: return 'قيد المعالجة';
      case 5: return 'مسترد جزئياً';
      case 6: return 'استرداد معلق';
      case 7: return 'فشل الاسترداد';
      default: return 'غير معروف';
    }
  }

  statusClass(status: number): string {
    switch (status) {
      case 0: return 'badge-warning';
      case 1: return 'badge-success';
      case 2: return 'badge-danger';
      case 3: return 'badge-info';
      case 4: return 'badge-info';
      case 5: return 'badge-warning';
      case 6: return 'badge-warning';
      case 7: return 'badge-danger';
      default: return 'badge-info';
    }
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set('معرف المعاملة غير صالح');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.adminApi.getPaymentDetail(id).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err?.message || 'تعذر تحميل تفاصيل المعاملة');
        this.loading.set(false);
      },
    });
  }

  openRefund(): void {
    const d = this.detail();
    if (!d) return;
    this.refundAmount = d.amount - d.refundedAmount;
    this.refundReason = '';
    this.showRefundModal.set(true);
  }

  submitRefund(): void {
    const d = this.detail();
    if (!d) return;
    this.saving.set(true);
    this.adminApi
      .refundPayment(d.id, {
        amount: this.refundAmount,
        reason: this.refundReason.trim() || null,
      })
      .subscribe({
        next: () => {
          this.toast.success('تم تنفيذ الاسترداد بنجاح');
          this.saving.set(false);
          this.showRefundModal.set(false);
          this.load();
        },
        error: (err) => {
          this.toast.error(err?.message || 'تعذر تنفيذ الاسترداد');
          this.saving.set(false);
        },
      });
  }
}
