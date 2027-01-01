import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import type { AdDto, AdPackageDto } from '../../../core/models';
import { MediaType } from '../../../core/models';
import { AttachmentService } from '../../../core/services/attachment.service';
import { AttachmentUrlResolverService } from '../../../core/services/attachment-url-resolver.service';
import { SkeletonComponent } from '../../../shared/components';
import { ImageFallbackDirective } from '../../../shared/directives/image-fallback.directive';
import { ModalService } from '../../../shared/services/modal.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-marketing',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DatePipe, DecimalPipe, ImageFallbackDirective, SkeletonComponent],
  template: `
    <div class="page-header cm-page-head">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-megaphone"></i>
          </span>
          الخدمات الإعلانية والترويج
        </h2>
        <p class="page-header-subtitle">إدارة باقات وبرامج الترويج لظهور عيادتك داخل تطبيق المرضى.</p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="btn btn-primary" (click)="openBuyModal()">
          <i class="bi bi-plus-lg"></i> شراء وتفعيل إعلان
        </button>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger">{{ errorMessage() }}</div>
    }

    @if (ads().length > 0) {
      <div class="stats-grid cm-ad-metrics">
        <div class="stat-card stat-card--brass">
          <div class="stat-info">
            <span class="stat-value cm-money">{{ activeAdsCount() }}</span>
            <span class="stat-label">إعلانات نشطة</span>
            <span class="stat-subtext cm-stat-sub">تظهر الآن في تطبيق المرضى</span>
          </div>
          <div class="icon-wrapper icon-wrapper--green"><i class="bi bi-check-circle"></i></div>
        </div>
        <div class="stat-card stat-card--warning">
          <div class="stat-info">
            <span class="stat-value cm-money">{{ pendingAdsCount() }}</span>
            <span class="stat-label">بانتظار الدفع</span>
            <span class="stat-subtext cm-stat-sub">لم يبدأ عرضها بعد</span>
          </div>
          <div class="icon-wrapper icon-wrapper--amber"><i class="bi bi-hourglass-split"></i></div>
        </div>
        <div class="stat-card stat-card--neutral">
          <div class="stat-info">
            <span class="stat-value cm-money">{{ endedAdsCount() }}</span>
            <span class="stat-label">إعلانات منتهية</span>
            <span class="stat-subtext cm-stat-sub">انتهت مدتها</span>
          </div>
          <div class="icon-wrapper icon-wrapper--primary"><i class="bi bi-clock-history"></i></div>
        </div>
        <div class="stat-card stat-card--info">
          <div class="stat-info">
            <span class="stat-value cm-money cm-money--lg">{{ totalAdSpend() | number: '1.2-2' }}</span>
            <span class="stat-label">إجمالي الإنفاق الإعلاني (ج.م)</span>
            <span class="stat-subtext cm-stat-sub">من كل الطلبات</span>
          </div>
          <div class="icon-wrapper icon-wrapper--blue"><i class="bi bi-currency-dollar"></i></div>
        </div>
      </div>
    }

    @if (packages().length > 0) {
      <div class="row g-3 mb-4">
        @for (pkg of packages(); track pkg.id) {
          <div class="col-12 col-md-6 col-xl-4">
            <div class="card h-100 p-3 d-flex flex-column gap-2 package-mini-card cm-package-card">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div class="package-mini-name cm-package-name fw-semibold">{{ pkg.nameAr || pkg.name }}</div>
                <span class="badge badge-info flex-shrink-0">{{ pkg.durationDays }} يوم</span>
              </div>
              @if (pkg.descriptionAr || pkg.description) {
                <div class="package-mini-desc cm-package-desc text-muted small">{{ pkg.descriptionAr || pkg.description }}</div>
              }
              <div class="package-mini-price cm-package-price fw-bold fs-5 mt-1">
                {{ pkg.price | number: '1.0-0' }} ج.م
                <span class="text-muted fw-normal fs-6">/ {{ pkg.durationDays }} يوم</span>
              </div>
              <div class="package-mini-meta cm-package-meta small text-muted d-flex flex-column gap-1 mb-2">
                <div><i class="bi bi-megaphone me-1"></i> {{ pkg.maxAds > 0 ? 'حتى ' + pkg.maxAds + ' إعلانات نشطة' : 'إعلانات غير محدودة' }}</div>
                <div><i class="bi bi-eye me-1"></i> {{ pkg.maxImpressions > 0 ? (pkg.maxImpressions | number: '1.0-0') + ' مشاهدة مؤكدة' : 'مشاهدات غير محدودة' }}</div>
              </div>
              <button type="button" class="btn btn-outline-primary btn-sm w-100 mt-auto cm-package-cta" (click)="openBuyModal(pkg.id)">
                <i class="bi bi-cart-plus me-1"></i> شراء هذه الباقة
              </button>
            </div>
          </div>
        }
      </div>
    }

    <div class="table-card cm-list-card">
      <div class="table-card-header cm-ledger-head">
        <h3 class="table-card-title"><i class="bi bi-megaphone"></i> إعلاناتي</h3>
        <div class="table-card-actions cm-ad-toolbar">
          <div class="ads-search-wrap cm-ad-search">
            <input
              type="text"
              class="form-input form-input-sm cm-ad-search-input cm-money-input"
              placeholder="بحث في إعلاناتي..."
              aria-label="بحث في الإعلانات"
              [ngModel]="searchTerm()"
              (ngModelChange)="searchTerm.set($event)"
            />
          </div>
          <button type="button" class="btn btn-secondary btn-sm" (click)="loadAds()">
            <i class="bi bi-arrow-clockwise"></i> تحديث الحالة
          </button>
        </div>
      </div>
      <div class="table-responsive">
        <table class="custom-table cm-ledger">
          <thead>
            <tr>
              <th>الباقة</th>
              <th>الصور والشعارات</th>
              <th>المدة</th>
              <th>المبلغ</th>
              <th>بداية</th>
              <th>نهاية</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="7" class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="7" ariaLabel="جاري تحميل الإعلانات..." /></td>
              </tr>
            } @else if (filteredAds().length === 0) {
              <tr>
                <td colspan="7">
                  <div class="empty-state cm-empty-row">
                    <p>لا توجد إعلانات بعد. ابدأ بشراء إعلانك الأول لظهور عيادتك في التطبيق.</p>
                  </div>
                </td>
              </tr>
            } @else {
              @for (ad of filteredAds(); track ad.id) {
                <tr>
                  <td class="text-md-medium cm-package-name-cell">{{ ad.packageNameAr }}</td>
                  <td>
                    @let imgs = imagesList(ad.imageUrl);
                    @if (imgs.length > 0) {
                      <div class="ad-preview-visuals-row">
                        @for (img of imgs.slice(0, 2); track img) {
                          <img class="ad-preview-visual-thumb" [src]="resolveUrl(img)" [alt]="ad.clinicName" appFallback="clinic" loading="lazy" />
                        }
                        @if (imgs.length > 2) {
                          <span class="badge badge-info cm-badge-inline">+{{ imgs.length - 2 }}</span>
                        }
                      </div>
                    } @else {
                      <span class="text-muted">الاسم فقط</span>
                    }
                  </td>
                  <td class="text-md cm-money">{{ ad.durationDays }} يوم</td>
                  <td class="text-md cm-money">{{ ad.amount | number: '1.2-2' }} {{ ad.currency || 'ج.م' }}</td>
                  <td class="text-md cm-money">{{ ad.startDate ? (ad.startDate | date: 'yyyy-MM-dd') : '—' }}</td>
                  <td class="text-md cm-money">{{ ad.endDate ? (ad.endDate | date: 'yyyy-MM-dd') : '—' }}</td>
                  <td class="cm-status-cell">
                    <span class="badge badge--dot" [class]="statusClass(ad.status)">{{ statusText(ad.status) }}</span>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>

    <!-- Buy Ad Modal -->
    @if (showBuyModal()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered modal-lg">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">شراء وتفعيل إعلان جديد</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="closeBuyModal()"></button>
            </div>
            <form [formGroup]="buyForm" (ngSubmit)="proceedToPayment()">
              <div class="modal-body-custom">
                @if (packages().length === 0) {
                  <div class="empty-state"><p>لا توجد باقات متاحة حالياً. حاول لاحقاً.</p></div>
                } @else {
                  <div class="row cm-form-grid">
                    <div class="col-md-6">
                      <div class="form-group">
                        <label class="form-label" for="buyPackage">الباقة الإعلانية</label>
                        <select id="buyPackage" class="form-select" formControlName="packageId" (change)="onPackageChange()">
                          <option value="">اختر الباقة</option>
                          @for (pkg of packages(); track pkg.id) {
                            <option [value]="pkg.id">{{ pkg.nameAr || pkg.name }} ({{ pkg.durationDays }} يوم - {{ pkg.price }} ج.م)</option>
                          }
                        </select>
                      </div>
                    </div>
                    <div class="col-md-6">
                      <div class="form-group">
                        <label class="form-label" for="buyDuration">المدة (أيام)</label>
                        <select
                          id="buyDuration"
                          class="form-select"
                          formControlName="durationDays"
                          [attr.disabled]="durationOptions().length === 0 ? '' : null"
                          (change)="onDurationChange()"
                        >
                          @if (durationOptions().length === 0) {
                            <option [ngValue]="0">اختر الباقة أولاً</option>
                          } @else {
                            @for (d of durationOptions(); track d) {
                              <option [ngValue]="d">{{ d }} يوم</option>
                            }
                          }
                        </select>
                        <p class="form-hint">المدة تكون مضاعفاً صحيحاً لمدة الباقة.</p>
                      </div>
                    </div>
                  </div>

                  <div class="form-group">
                    <label class="form-label" for="buyPrice">السعر الإجمالي</label>
                    <input id="buyPrice" type="text" class="form-input cm-money cm-money-input" readonly [value]="previewPrice() + ' ج.م'" />
                  </div>

                  <div class="form-group">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <label class="form-label mb-0">شعارات وصور الإعلان</label>
                      <span class="badge badge-info">{{ uploadedLogos().length }} / {{ currentMaxLogos() }} صور</span>
                    </div>
                    <div class="ad-logo-grid">
                      @for (logo of uploadedLogos(); track logo; let i = $index) {
                        <div class="ad-logo-card">
                          <img [src]="resolveUrl(logo)" class="ad-logo-card-img" alt="شعار الإعلان" appFallback="clinic" />
                          <button type="button" class="ad-logo-card-del" (click)="removeLogo(i)" aria-label="حذف الشعار">
                            <i class="bi bi-x"></i>
                          </button>
                        </div>
                      }
                    </div>
                    @if (uploadedLogos().length < currentMaxLogos()) {
                      <input type="file" class="form-control mt-2" accept="image/*" multiple (change)="onFilesSelected($event)" />
                    }
                  </div>
                }
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="closeBuyModal()">إلغاء</button>
                <button type="submit" class="btn btn-primary" [disabled]="packages().length === 0">إتمام الطلب والدفع</button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="closeBuyModal()"></div>
    }

    <!-- Payment Method Modal -->
    @if (showPaymentModal()) {
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content modal-content-custom">
            <div class="modal-header-custom">
              <h5 class="modal-title">اختر طريقة الدفع</h5>
              <button type="button" class="btn-close" aria-label="إغلاق" (click)="showPaymentModal.set(false)"></button>
            </div>
            <form [formGroup]="paymentForm" (ngSubmit)="submitOrder()">
              <div class="modal-body-custom">
                <div class="payment-methods-grid cm-methods">
                  <label class="payment-method-card cm-pay-method" [class.selected]="paymentForm.controls.paymentMethod.value === 'PaymobWallet'">
                    <input type="radio" formControlName="paymentMethod" value="PaymobWallet" />
                    <div class="payment-method-icon payment-method-icon--wallet"><i class="bi bi-wallet2"></i></div>
                    <div class="payment-method-info">
                      <p class="payment-method-title">محفظة Paymob</p>
                      <p class="payment-method-desc">الدفع عبر المحفظة الإلكترونية</p>
                    </div>
                  </label>
                  <label class="payment-method-card cm-pay-method" [class.selected]="paymentForm.controls.paymentMethod.value === 'PaymobCreditCard'">
                    <input type="radio" formControlName="paymentMethod" value="PaymobCreditCard" />
                    <div class="payment-method-icon payment-method-icon--card"><i class="bi bi-credit-card-2-front"></i></div>
                    <div class="payment-method-info">
                      <p class="payment-method-title">بطاقة ائتمانية</p>
                      <p class="payment-method-desc">الدفع ببطاقة بنكية عبر Paymob</p>
                    </div>
                  </label>
                </div>

                @if (paymentForm.controls.paymentMethod.value === 'PaymobWallet') {
                  <div class="cm-wallet-box">
                    <label for="adWalletPhoneInput" class="form-label cm-wallet-label">
                      <i class="bi bi-phone"></i> رقم المحفظة:
                    </label>
                    <input id="adWalletPhoneInput" type="tel" class="form-control cm-money-input" formControlName="walletPhoneNumber" placeholder="01xxxxxxxxx" dir="ltr" maxlength="11" />
                  </div>
                }
              </div>
              <div class="modal-footer-custom">
                <button type="button" class="btn btn-secondary" (click)="showPaymentModal.set(false)">إلغاء</button>
                <button type="submit" class="btn btn-primary" [disabled]="submitting()">
                  {{ submitting() ? 'جارٍ التحويل للدفع...' : 'متابعة للدفع' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div class="modal-backdrop fade show" (click)="showPaymentModal.set(false)"></div>
    }
  `,
})
export class ClinicMarketingComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clinicApi = inject(ClinicApiService);
  private readonly authService = inject(AuthService);
  private readonly attachmentService = inject(AttachmentService);
  private readonly urlResolver = inject(AttachmentUrlResolverService);
  private readonly modalService = inject(ModalService);
  private readonly toastService = inject(ToastService);

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly ads = signal<AdDto[]>([]);
  readonly packages = signal<AdPackageDto[]>([]);
  readonly searchTerm = signal('');
  readonly uploadedLogos = signal<string[]>([]);

  readonly selectedPackageId = signal('');
  readonly selectedDurationDays = signal(0);

  readonly showBuyModal = signal(false);
  readonly showPaymentModal = signal(false);

  readonly buyForm = this.fb.nonNullable.group({
    packageId: ['', Validators.required],
    durationDays: [0, [Validators.required, Validators.min(1)]],
  });

  readonly paymentForm = this.fb.nonNullable.group({
    paymentMethod: ['PaymobWallet', Validators.required],
    walletPhoneNumber: [''],
  });

  readonly activeAdsCount = computed(() => this.ads().filter((a) => a.status === 1).length);
  readonly pendingAdsCount = computed(() => this.ads().filter((a) => a.status === 0).length);
  readonly endedAdsCount = computed(() => this.ads().filter((a) => a.status === 2).length);
  readonly totalAdSpend = computed(() => this.ads().reduce((s, a) => s + (a.amount || 0), 0));

  readonly filteredAds = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    if (!q) return this.ads();
    return this.ads().filter(
      (a) =>
        (a.packageNameAr || '').toLowerCase().includes(q) ||
        (a.clinicName || '').toLowerCase().includes(q),
    );
  });

  readonly selectedPackage = computed(() => {
    const id = this.selectedPackageId();
    return this.packages().find((p) => p.id === id) ?? null;
  });

  readonly currentMaxLogos = computed(() => {
    const max = this.selectedPackage()?.maxAds ?? 0;
    return max > 0 ? max : 5;
  });

  readonly durationOptions = computed(() => {
    const base = this.selectedPackage()?.durationDays ?? 0;
    if (base <= 0) return [];
    return Array.from({ length: 12 }, (_, i) => base * (i + 1));
  });

  readonly previewPrice = computed(() => {
    const pkg = this.selectedPackage();
    const duration = this.selectedDurationDays();
    if (!pkg || pkg.durationDays <= 0 || duration <= 0) return '0.00';
    return (pkg.price * (duration / pkg.durationDays)).toFixed(2);
  });

  ngOnInit(): void {
    this.loadAds();
  }

  loadAds(): void {
    const clinicId = this.authService.clinicId();
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      ads: clinicId
        ? this.clinicApi.getMyAds(clinicId).pipe(
            catchError((err: Error) => {
              this.errorMessage.set(err.message || 'تعذر تحميل الإعلانات');
              return of([]);
            }),
          )
        : of([]),
      packages: this.clinicApi.getAdPackages().pipe(catchError(() => of([]))),
    }).subscribe(({ ads, packages }) => {
      this.ads.set(ads);
      this.packages.set(packages);
      this.loading.set(false);
    });
  }

  openBuyModal(packageId?: string): void {
    if (packageId) {
      this.buyForm.patchValue({ packageId });
      this.onPackageChange();
    }
    this.showBuyModal.set(true);
  }

  closeBuyModal(): void {
    this.showBuyModal.set(false);
  }

  onPackageChange(): void {
    const id = this.buyForm.controls.packageId.value;
    this.selectedPackageId.set(id);
    const pkg = this.packages().find((p) => p.id === id) ?? null;
    const baseDays = pkg?.durationDays ?? 0;
    this.selectedDurationDays.set(baseDays);
    this.buyForm.patchValue({ durationDays: baseDays });
  }

  onDurationChange(): void {
    const duration = Number(this.buyForm.controls.durationDays.value) || 0;
    this.selectedDurationDays.set(duration);
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const files = Array.from(input.files);
    const remaining = this.currentMaxLogos() - this.uploadedLogos().length;
    if (remaining <= 0) {
      this.modalService.error(`لقد بلغت الحد الأقصى للصور (${this.currentMaxLogos()}) في هذه الباقة.`);
      input.value = '';
      return;
    }

    for (const file of files.slice(0, remaining)) {
      this.attachmentService
        .uploadAttachment({ file, place: 0, fileType: MediaType.Image })
        .subscribe({
          next: (name) => {
            if (name) {
              this.uploadedLogos.update((list) => [...list, name]);
              this.toastService.success('تم رفع الصورة بنجاح');
            }
          },
          error: (err: Error) => this.modalService.error(err.message || 'تعذر رفع الصورة'),
        });
    }
    input.value = '';
  }

  removeLogo(index: number): void {
    this.uploadedLogos.update((list) => list.filter((_, i) => i !== index));
  }

  proceedToPayment(): void {
    if (this.buyForm.invalid) {
      this.modalService.error('يرجى اختيار الباقة والمدة.');
      return;
    }
    this.showBuyModal.set(false);
    this.showPaymentModal.set(true);
  }

  submitOrder(): void {
    const clinicId = this.authService.clinicId();
    if (!clinicId) return;

    const { packageId, durationDays } = this.buyForm.getRawValue();
    const { paymentMethod, walletPhoneNumber } = this.paymentForm.getRawValue();
    if (paymentMethod === 'PaymobWallet' && !walletPhoneNumber.trim()) {
      this.modalService.error('يرجى إدخال رقم المحفظة الإلكترونية.');
      return;
    }

    this.submitting.set(true);
    this.clinicApi
      .createAdOrder(clinicId, {
        clinicId,
        adPackageId: packageId,
        durationDays: Number(durationDays),
        logoImageUrl: this.uploadedLogos().length > 0 ? this.uploadedLogos().join(',') : null,
        paymentMethod,
        walletPhoneNumber: walletPhoneNumber.trim() || null,
        returnUrl: typeof window !== 'undefined' ? `${window.location.origin}/clinic/ad-payment-result` : undefined,
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.showPaymentModal.set(false);
          if (res.paymobRedirectUrl && typeof window !== 'undefined') {
            window.location.href = res.paymobRedirectUrl;
          } else {
            this.modalService.success('تم إنشاء طلب الإعلان بنجاح.');
            this.loadAds();
          }
        },
        error: (err: Error) => {
          this.submitting.set(false);
          this.modalService.error(err.message || 'حدث خطأ أثناء إنشاء طلب الإعلان');
        },
      });
  }

  imagesList(imageUrl: string | null | undefined): string[] {
    if (!imageUrl) return [];
    return imageUrl.split(',').map((s) => s.trim()).filter(Boolean);
  }

  resolveUrl(fileName: string): string {
    return this.urlResolver.resolve(fileName);
  }

  statusText(s: number): string {
    return s === 0 ? 'معلق الدفع' : s === 1 ? 'نشط' : s === 2 ? 'منتهي' : s === 3 ? 'معطل' : 'غير معروف';
  }

  statusClass(s: number): string {
    return s === 0 ? 'badge-warning' : s === 1 ? 'badge-success' : s === 2 ? 'badge-info' : 'badge-danger';
  }
}
