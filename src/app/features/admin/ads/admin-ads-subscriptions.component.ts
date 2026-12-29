import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminApiService } from '../services/admin-api.service';
import type {
  AdPackageDto,
  ClinicAdSettingsDto,
  PlanDto,
  SubscriptionDto,
} from '../../../core/models';
import { ToastService } from '../../../shared';

type AdsSubsTab = 'settings' | 'packages' | 'plans' | 'subs';

@Component({
  selector: 'app-admin-ads-subscriptions',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe, RouterLink],
  template: `
    <div class="admin-ads-subs-page af-page">
      <div class="page-header">
        <div class="af-head-main">
          <h1 class="page-title">
            <span class="page-title-icon">
              <i class="bi bi-megaphone" aria-hidden="true"></i>
            </span>
            نظرة عامة على الاشتراكات والإعلانات
          </h1>
          <p class="page-header-subtitle">إدارة حدود إعلانات العيادات والباقات وأحدث الاشتراكات من مكان واحد</p>
        </div>
        <div class="page-header-actions">
          <a routerLink="/admin/ads" class="btn btn-primary btn-sm">
            <i class="bi bi-gear" aria-hidden="true"></i>
            إدارة الإعلانات والباقات
          </a>
        </div>
      </div>

      <!-- Global quick search -->
      <div class="ads-subs-toolbar">
        <div class="ads-search-wrap">
          <i class="bi bi-search ads-search-icon" aria-hidden="true"></i>
          <input
            type="text"
            class="form-input ads-global-input"
            aria-label="بحث سريع في الاشتراكات والإعلانات"
            placeholder="بحث سريع — اسم الباقة، العيادة، السعر..."
            [ngModel]="globalSearch()"
            (ngModelChange)="globalSearch.set($event)"
          />
          @if (globalSearch().trim()) {
            <button
              type="button"
              class="ads-search-clear"
              aria-label="مسح البحث"
              (click)="globalSearch.set('')"
            >
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          }
        </div>
        <div class="ads-toolbar-meta">
          <span class="badge badge-info tabular">
            {{
              filteredSettings().length +
                filteredPackages().length +
                filteredPlans().length +
                filteredSubscriptions().length
            }}
            عنصر
          </span>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger d-flex justify-content-between align-items-center mb-3" role="alert">
          <span>
            <i class="bi bi-exclamation-triangle-fill me-2" aria-hidden="true"></i>
            {{ errorMessage() }}
          </span>
          <button type="button" class="btn btn-sm btn-ghost" (click)="loadAll()">إعادة المحاولة</button>
        </div>
      }

      @if (loading()) {
        <div class="table-card p-5 text-center text-muted mb-3">
          <span class="spinner-border spinner-border-sm text-primary me-2" role="status" aria-hidden="true"></span>
          جاري تحميل الإعلانات والاشتراكات...
        </div>
      } @else {
        <div class="nav nav-tabs mb-3" role="tablist">
          <button
            type="button"
            class="nav-link"
            [class.active]="tab() === 'settings'"
            (click)="tab.set('settings')"
          >
            حدود إعلانات العيادات
            <span class="badge badge-secondary ms-1 tabular">{{ filteredSettings().length }}</span>
          </button>
          <button
            type="button"
            class="nav-link"
            [class.active]="tab() === 'packages'"
            (click)="tab.set('packages')"
          >
            باقات الإعلانات والترويج
            <span class="badge badge-secondary ms-1 tabular">{{ filteredPackages().length }}</span>
          </button>
          <button
            type="button"
            class="nav-link"
            [class.active]="tab() === 'plans'"
            (click)="tab.set('plans')"
          >
            باقات تشغيل العيادات
            <span class="badge badge-secondary ms-1 tabular">{{ filteredPlans().length }}</span>
          </button>
          <button
            type="button"
            class="nav-link"
            [class.active]="tab() === 'subs'"
            (click)="tab.set('subs')"
          >
            أحدث الاشتراكات
            <span class="badge badge-secondary ms-1 tabular">{{ filteredSubscriptions().length }}</span>
          </button>
        </div>

        <!-- Tab 1: Clinic Ad Settings -->
        @if (tab() === 'settings') {
          <div class="table-card">
            <div class="table-card-header af-card-header">
              <h2 class="table-card-title mb-0">
                حدود وإعدادات الإعلانات لكل عيادة
                <span class="badge badge-secondary tabular">{{ filteredSettings().length }}</span>
              </h2>
              <div class="table-card-actions af-card-actions">
                <a routerLink="/admin/ads" class="btn btn-sm btn-secondary">تعديل في صفحة الإعلانات</a>
              </div>
            </div>
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>العيادة</th>
                    <th>النشطة حالياً</th>
                    <th>الحد الأقصى للإعلانات</th>
                    <th>عدد المشاهدات المسموح بها</th>
                    <th>الإجراء</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of filteredSettings(); track row.clinicId) {
                    <tr>
                      <td class="text-md-medium fw-semibold">{{ row.clinicName }}</td>
                      <td>
                        <span class="badge badge-info tabular">{{ row.activeAdsCount }} إعلان</span>
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          class="form-input form-input-sm"
                          [(ngModel)]="row.maxAds"
                          placeholder="0 = غير محدود"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          class="form-input form-input-sm"
                          [(ngModel)]="row.maxImpressions"
                          placeholder="0 = غير محدود"
                        />
                      </td>
                      <td>
                        <button type="button" class="btn btn-primary btn-sm" (click)="saveClinicSettings(row)">
                          حفظ
                        </button>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="5">
                        <div class="af-empty-cell text-center py-5">
                          <i class="bi bi-building fs-1 d-block mb-2 opacity-50" aria-hidden="true"></i>
                          <p class="mb-0">لا توجد إعدادات مخصصة — كل العيادات تستخدم الافتراضي.</p>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        <!-- Tab 2: Ad Packages -->
        @if (tab() === 'packages') {
          <div class="table-card">
            <div class="table-card-header af-card-header">
              <h2 class="table-card-title mb-0">
                باقات الإعلانات والترويج
                <span class="badge badge-secondary tabular">{{ filteredPackages().length }}</span>
              </h2>
              <div class="table-card-actions af-card-actions">
                <a routerLink="/admin/ads" class="btn btn-sm btn-primary">إدارة الإعلانات الكاملة</a>
              </div>
            </div>
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>الباقة</th>
                    <th>المدة</th>
                    <th>السعر</th>
                    <th>الحد الأقصى للإعلانات</th>
                    <th>عدد المشاهدات</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  @for (pkg of filteredPackages(); track pkg.id) {
                    <tr>
                      <td class="text-md-medium fw-semibold">{{ pkg.nameAr || pkg.name }}</td>
                      <td class="text-md tabular">{{ pkg.durationDays }} يوم</td>
                      <td class="text-md amount-cell tabular">{{ pkg.price | number: '1.2-2' }} ج.م</td>
                      <td class="text-md tabular">{{ pkg.maxAds > 0 ? pkg.maxAds : 'غير محدود' }}</td>
                      <td class="text-md tabular">
                        {{ pkg.maxImpressions > 0 ? (pkg.maxImpressions | number) : 'غير محدود' }}
                      </td>
                      <td>
                        <span
                          class="badge badge--dot"
                          [class.badge-success]="pkg.isActive"
                          [class.badge-secondary]="!pkg.isActive"
                        >
                          {{ pkg.isActive ? 'نشطة' : 'معطلة' }}
                        </span>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="6">
                        <div class="af-empty-cell text-center py-5">
                          <i class="bi bi-megaphone fs-1 d-block mb-2 opacity-50" aria-hidden="true"></i>
                          <p class="mb-0">لا توجد باقات إعلانية حالياً.</p>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        <!-- Tab 3: Subscription Plans (matches MVC AdsSubscriptions.cshtml) -->
        @if (tab() === 'plans') {
          <div class="table-card">
            <div class="table-card-header af-card-header">
              <h2 class="table-card-title mb-0">
                باقات تشغيل العيادات
                <span class="badge badge-secondary tabular">{{ filteredPlans().length }}</span>
              </h2>
              <div class="table-card-actions af-card-actions">
                <a routerLink="/admin/subscriptions" class="btn btn-sm btn-secondary">إدارة وتعديل الباقات</a>
              </div>
            </div>
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>الباقة</th>
                    <th>السعر شهري</th>
                    <th>سنوي</th>
                    <th>الأطباء</th>
                    <th>الموظفين</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of filteredPlans(); track p.id) {
                    <tr>
                      <td class="text-md-medium fw-semibold">{{ p.nameAr || p.name }}</td>
                      <td class="text-md amount-cell tabular">{{ p.priceMonthly | number: '1.0-0' }} ج.م</td>
                      <td class="text-md amount-cell tabular">{{ p.priceYearly | number: '1.0-0' }} ج.م</td>
                      <td class="text-md tabular">{{ p.maxDoctors ?? 'غير محدود' }}</td>
                      <td class="text-md tabular">{{ p.maxStaff ?? 'غير محدود' }}</td>
                      <td>
                        <span
                          class="badge badge--dot"
                          [class.badge-success]="p.isActive"
                          [class.badge-secondary]="!p.isActive"
                        >
                          {{ p.isActive ? 'نشطة (في الموقع)' : 'معطلة' }}
                        </span>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="6">
                        <div class="af-empty-cell text-center py-5">
                          <i class="bi bi-layers fs-1 d-block mb-2 opacity-50" aria-hidden="true"></i>
                          <p class="mb-0">لا توجد باقات حالياً.</p>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

        <!-- Tab 4: Recent Subscriptions -->
        @if (tab() === 'subs') {
          <div class="table-card">
            <div class="table-card-header af-card-header">
              <h2 class="table-card-title mb-0">
                أحدث الاشتراكات
                <span class="badge badge-secondary tabular">{{ filteredSubscriptions().length }}</span>
              </h2>
              <div class="table-card-actions af-card-actions">
                <a routerLink="/admin/subscription-management" class="btn btn-sm btn-secondary">إدارة الاشتراكات</a>
              </div>
            </div>
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>العيادة</th>
                    <th>الباقة</th>
                    <th>الفترة</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of filteredSubscriptions(); track s.id) {
                    <tr>
                      <td class="text-md-medium fw-semibold">{{ s.clinicName || '—' }}</td>
                      <td class="text-md">{{ s.planName || '—' }}</td>
                      <td class="text-md">{{ s.period === 1 ? 'سنوي' : 'شهري' }}</td>
                      <td>
                        <span
                          class="badge badge--dot"
                          [class.badge-success]="s.isActive"
                          [class.badge-secondary]="!s.isActive"
                        >
                          {{ s.isActive ? 'نشط' : 'منتهي' }}
                        </span>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="4">
                        <div class="af-empty-cell text-center py-5">
                          <i class="bi bi-receipt fs-1 d-block mb-2 opacity-50" aria-hidden="true"></i>
                          <p class="mb-0">لا توجد اشتراكات حديثة.</p>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class AdminAdsSubscriptionsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly toast = inject(ToastService);

  readonly tab = signal<AdsSubsTab>('settings');
  readonly clinicSettings = signal<ClinicAdSettingsDto[]>([]);
  readonly packages = signal<AdPackageDto[]>([]);
  readonly plans = signal<PlanDto[]>([]);
  readonly subscriptions = signal<SubscriptionDto[]>([]);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly globalSearch = signal<string>('');

  readonly filteredSettings = computed(() => {
    const q = this.globalSearch().trim().toLowerCase();
    const list = this.clinicSettings();
    if (!q) return list;
    return list.filter((r) => (r.clinicName || '').toLowerCase().includes(q));
  });

  readonly filteredPackages = computed(() => {
    const q = this.globalSearch().trim().toLowerCase();
    const list = this.packages();
    if (!q) return list;
    return list.filter(
      (p) =>
        (p.nameAr || '').toLowerCase().includes(q) ||
        (p.name || '').toLowerCase().includes(q) ||
        String(p.price).includes(q),
    );
  });

  readonly filteredPlans = computed(() => {
    const q = this.globalSearch().trim().toLowerCase();
    const list = [...this.plans()].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    if (!q) return list;
    return list.filter(
      (p) =>
        (p.nameAr || '').toLowerCase().includes(q) ||
        (p.name || '').toLowerCase().includes(q) ||
        String(p.priceMonthly).includes(q),
    );
  });

  readonly filteredSubscriptions = computed(() => {
    const q = this.globalSearch().trim().toLowerCase();
    const list = this.subscriptions();
    if (!q) return list;
    return list.filter(
      (s) =>
        (s.clinicName || '').toLowerCase().includes(q) ||
        (s.planName || '').toLowerCase().includes(q),
    );
  });

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    let failedCount = 0;
    const onErr =
      <T>(fallback: T) =>
      () => {
        failedCount++;
        return of(fallback);
      };

    forkJoin({
      settings: this.adminApi.getClinicAdSettings().pipe(catchError(onErr([] as ClinicAdSettingsDto[]))),
      packages: this.adminApi.getAdPackages().pipe(catchError(onErr([] as AdPackageDto[]))),
      plans: this.adminApi.getAdminPlans().pipe(catchError(onErr([] as PlanDto[]))),
      subs: this.adminApi
        .getSubscriptions({ pageNumber: 1, pageSize: 20 })
        .pipe(catchError(onErr({ items: [] as SubscriptionDto[], totalCount: 0, pageNumber: 1, pageSize: 20, totalPages: 0, hasPreviousPage: false, hasNextPage: false }))),
    }).subscribe(({ settings, packages, plans, subs }) => {
      this.clinicSettings.set(settings);
      this.packages.set(packages);
      this.plans.set(plans);
      this.subscriptions.set(Array.isArray(subs?.items) ? subs.items : []);
      if (failedCount === 4) {
        this.errorMessage.set('تعذر تحميل بيانات الإعلانات والاشتراكات');
      }
      this.loading.set(false);
    });
  }

  saveClinicSettings(row: ClinicAdSettingsDto): void {
    this.adminApi
      .updateClinicAdSettings(row.clinicId, {
        maxAds: row.maxAds,
        maxImpressions: row.maxImpressions,
      })
      .subscribe({
        next: () => this.toast.success(`تم تحديث حدود الإعلانات لعيادة ${row.clinicName}`),
        error: (err) => this.toast.error(err?.message || 'تعذر حفظ الإعدادات'),
      });
  }
}
