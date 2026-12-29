import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import {
  type AppointmentsSummaryPointDto,
  type ClinicDashboardStatsDto,
  PlanFeature,
  type RevenueTrendPointDto,
} from '../../../core/models';
import { ClinicApiService } from '../services/clinic-api.service';

Chart.register(...registerables);

@Component({
  selector: 'app-clinic-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, DecimalPipe],
  template: `
    <div class="co-page">
      <div class="page-header co-page-head">
        <div>
          <h2 class="page-title">
            <span class="page-title-icon">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
                <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
              </svg>
            </span>
            لوحة إدارة وتشغيل العيادات اليومي
          </h2>
          <p class="page-header-subtitle">نظرة تشغيلية على زيارات العيادة وإيراداتها خلال الفترة الحالية</p>
        </div>
        <div class="page-header-actions">
          <span class="co-live"><i class="bi bi-clock-history"></i> آخر تحديث: {{ lastUpdated() }}</span>
          @if (canViewReports()) {
            <a routerLink="/clinic/reports" class="btn btn-primary">
              <i class="bi bi-bar-chart-line"></i> التقارير التشغيلية
            </a>
          }
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">
          <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
        </div>
      }

      @if (user(); as u) {
        <div class="plan-info-bar co-plan">
          <div class="plan-info-item">
            <span class="plan-info-label">الباقة</span>
            <span class="plan-info-value">{{ u.planName || 'غير محددة' }}</span>
          </div>
          <div class="plan-info-item">
            <span class="plan-info-label">الأطباء</span>
            <span class="plan-info-value">
              {{ u.maxDoctors !== null && u.maxDoctors !== undefined ? 'الحد الأقصى: ' + u.maxDoctors : 'غير محدود' }}
            </span>
          </div>
          <div class="plan-info-item">
            <span class="plan-info-label">الموظفين</span>
            <span class="plan-info-value">
              {{ u.maxStaff !== null && u.maxStaff !== undefined ? 'الحد الأقصى: ' + u.maxStaff : 'غير محدود' }}
            </span>
          </div>
          @if (hasPrioritySupport()) {
            <div class="plan-info-item">
              <span class="badge badge-info">دعم ذو أولوية</span>
            </div>
          }
          <a routerLink="/clinic/my-subscription" class="plan-info-link">
            تفاصيل الاشتراك <i class="bi bi-arrow-left"></i>
          </a>
        </div>
      }

      @if (loading()) {
        <div class="stats-grid co-stats">
          @for (_ of [1, 2, 3, 4]; track $index) {
            <div class="stat-card co-stat">
              <div class="stat-info co-stat-info">
                <span class="skeleton-bar-shimmer cm-skeleton-line cm-skeleton-line--title"></span>
                <span class="skeleton-bar-shimmer cm-skeleton-line cm-skeleton-line--sub"></span>
              </div>
            </div>
          }
        </div>
      } @else {
        <!-- Statistics Grid -->
        <div class="stats-grid co-stats stagger">
          <div class="stat-card co-stat lift">
            <div class="stat-info co-stat-info">
              <span class="stat-value">{{ stats()?.todayVisits ?? 0 }}</span>
              <span class="stat-label">زيارات اليوم</span>
            </div>
            <div class="stat-icon-wrapper icon-wrapper icon-wrapper--primary">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" stroke-width="2" fill="none" />
                <line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" stroke-width="2" />
                <line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" stroke-width="2" />
                <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" stroke-width="2" />
              </svg>
            </div>
          </div>

          <div class="stat-card co-stat stat-card--info lift">
            <div class="stat-info co-stat-info">
              <span class="stat-value">{{ stats()?.weeklyVisits ?? 0 }}</span>
              <span class="stat-label">زيارات الأسبوع</span>
            </div>
            <div class="stat-icon-wrapper icon-wrapper icon-wrapper--blue">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM17 13H13V17H11V13H7V11H11V7H13V11H17V13Z" fill="currentColor" />
              </svg>
            </div>
          </div>

          <div class="stat-card co-stat stat-card--neutral lift">
            <div class="stat-info co-stat-info">
              <span class="stat-value">{{ stats()?.monthlyVisits ?? 0 }}</span>
              <span class="stat-label">زيارات الشهر</span>
            </div>
            <div class="stat-icon-wrapper icon-wrapper icon-wrapper--amber">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none" />
                <path d="M12 6v6l4 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              </svg>
            </div>
          </div>

          <div class="stat-card co-stat stat-card--brass lift">
            <div class="stat-info co-stat-info">
              <span class="stat-value">{{ (stats()?.monthlyNetIncome ?? 0) | number: '1.0-0' }} ج.م</span>
              <span class="stat-label">صافي إيرادات الشهر</span>
            </div>
            <div class="stat-icon-wrapper icon-wrapper icon-wrapper--brass">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" />
                <path d="M22 4L12 14.01l-3-3" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none" />
              </svg>
            </div>
          </div>
        </div>
      }

      <div class="co-note">
        <i class="bi bi-info-circle"></i>
        <span>جميع المبالغ المعروضة هي صافي العيادة فقط من الحجوزات (بدون رسوم المنصة).</span>
      </div>

      <div class="charts-grid co-charts">
        <div class="chart-card chart-card--wide co-chart lift">
          <h4 class="chart-title">تطور صافي الإيرادات - آخر 30 يوماً</h4>
          <div class="chart-canvas-wrap">
            <canvas #revenueCanvas></canvas>
          </div>
        </div>

        <div class="chart-card co-chart lift">
          <h4 class="chart-title">ملخص الزيارات</h4>
          <div class="chart-canvas-wrap">
            <canvas #appointmentsCanvas></canvas>
          </div>
        </div>
      </div>

      <div class="dashboard-tables-grid co-tables">
        <div class="table-card co-roster">
          <div class="table-card-header co-roster-head">
            <h3 class="table-card-title mb-0">ملخص صافي الإيرادات</h3>
          </div>
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>الفترة</th>
                  <th>الزيارات</th>
                  <th>صافي العيادة</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>اليوم</strong></td>
                  <td class="co-data tabular">{{ stats()?.todayVisits ?? 0 }}</td>
                  <td class="co-data tabular">{{ (stats()?.todayNetIncome ?? 0) | number: '1.0-0' }} ج.م</td>
                </tr>
                <tr>
                  <td><strong>الأسبوع</strong></td>
                  <td class="co-data tabular">{{ stats()?.weeklyVisits ?? 0 }}</td>
                  <td class="co-data tabular">{{ (stats()?.weeklyNetIncome ?? 0) | number: '1.0-0' }} ج.م</td>
                </tr>
                <tr>
                  <td><strong>الشهر</strong></td>
                  <td class="co-data tabular">{{ stats()?.monthlyVisits ?? 0 }}</td>
                  <td class="co-data tabular">{{ (stats()?.monthlyNetIncome ?? 0) | number: '1.0-0' }} ج.م</td>
                </tr>
                <tr>
                  <td><strong>السنة</strong></td>
                  <td class="co-data tabular">{{ stats()?.yearlyVisits ?? 0 }}</td>
                  <td class="co-data tabular">{{ (stats()?.yearlyNetIncome ?? 0) | number: '1.0-0' }} ج.م</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="table-card co-roster">
          <div class="table-card-header co-roster-head">
            <h3 class="table-card-title mb-0">روابط سريعة</h3>
          </div>
          <div class="co-link-list">
            <a routerLink="/clinic/doctors" class="co-link">
              <i class="bi bi-person-badge"></i> إدارة الأطباء
              <i class="bi bi-arrow-left co-link-arrow"></i>
            </a>
            <a routerLink="/clinic/staff" class="co-link">
              <i class="bi bi-people"></i> إدارة الموظفين
              <i class="bi bi-arrow-left co-link-arrow"></i>
            </a>
            <a routerLink="/clinic/settings" class="co-link">
              <i class="bi bi-gear"></i> إعدادات العيادة
              <i class="bi bi-arrow-left co-link-arrow"></i>
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ClinicDashboardComponent implements OnInit, OnDestroy {
  private readonly clinicApi = inject(ClinicApiService);
  private readonly authService = inject(AuthService);

  @ViewChild('revenueCanvas') revenueCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('appointmentsCanvas') appointmentsCanvas?: ElementRef<HTMLCanvasElement>;

  readonly user = this.authService.currentUser;
  readonly hasPrioritySupport = computed(() =>
    this.authService.hasFeature(PlanFeature.PrioritySupport),
  );
  readonly canViewReports = computed(
    () =>
      this.authService.hasActivePlan() &&
      this.authService.hasFeature(PlanFeature.AdvancedReports),
  );

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly stats = signal<ClinicDashboardStatsDto | null>(null);
  readonly lastUpdated = signal(
    new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
  );

  private revenueChart: Chart | null = null;
  private appointmentsChart: Chart | null = null;

  ngOnInit(): void {
    const today = new Date();
    const from = new Date(today);
    from.setDate(today.getDate() - 30);
    const fromIso = from.toISOString().slice(0, 10);
    const toIso = today.toISOString().slice(0, 10);

    forkJoin({
      stats: this.clinicApi.getDashboardStats().pipe(
        catchError((err: Error) => {
          this.errorMessage.set(err.message || 'تعذر تحميل إحصائيات لوحة التحكم');
          return of(null);
        }),
      ),
      revenue: this.clinicApi.getRevenueTrend('day', fromIso, toIso),
      appointments: this.clinicApi.getAppointmentsSummary('day', fromIso, toIso),
    }).subscribe(({ stats, revenue, appointments }) => {
      this.stats.set(stats);
      this.loading.set(false);
      this.lastUpdated.set(
        new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      );
      setTimeout(() => this.renderCharts(revenue, appointments));
    });
  }

  ngOnDestroy(): void {
    this.revenueChart?.destroy();
    this.appointmentsChart?.destroy();
  }

  private readToken(name: string, fallback: string): string {
    if (typeof document === 'undefined') return fallback;
    const value = getComputedStyle(document.documentElement).getPropertyValue(name);
    return value && value.trim() ? value.trim() : fallback;
  }

  private renderCharts(
    revenue: RevenueTrendPointDto[],
    appointments: AppointmentsSummaryPointDto[],
  ): void {
    const primarySoft = this.readToken('--clr-primary-light', 'rgba(13, 95, 78, 0.14)');
    const green = this.readToken('--chart-2', '#1E8A5A');
    const blue = this.readToken('--chart-3', '#2F6FB2');
    const danger = this.readToken('--chart-6', '#B13B32');
    const grid = this.readToken('--chart-grid', 'rgba(90,107,102,0.10)');
    const axis = this.readToken('--chart-axis', '#5A6B64');

    Chart.defaults.font.family = "'Cairo', sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = axis;
    Chart.defaults.plugins.legend.rtl = true;
    Chart.defaults.plugins.legend.textDirection = 'rtl';
    Chart.defaults.plugins.tooltip.rtl = true;
    Chart.defaults.plugins.tooltip.textDirection = 'rtl';

    this.revenueChart?.destroy();
    if (this.revenueCanvas?.nativeElement) {
      this.revenueChart = new Chart(this.revenueCanvas.nativeElement, {
        type: 'line',
        data: {
          labels: revenue.map((r) => r.period),
          datasets: [
            {
              label: 'صافي العيادة (ج.م)',
              data: revenue.map((r) => r.netRevenue ?? r.revenue),
              borderColor: green,
              backgroundColor: primarySoft,
              fill: true,
              tension: 0.35,
              pointRadius: 2,
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { intersect: false, mode: 'index' },
          scales: {
            x: { grid: { display: false } },
            y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: grid } },
          },
          plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } },
        },
      });
    }

    this.appointmentsChart?.destroy();
    if (this.appointmentsCanvas?.nativeElement) {
      this.appointmentsChart = new Chart(this.appointmentsCanvas.nativeElement, {
        type: 'bar',
        data: {
          labels: appointments.map((r) => r.period),
          datasets: [
            {
              label: 'مكتملة',
              data: appointments.map((r) => r.completedCount),
              backgroundColor: green,
              borderRadius: 4,
            },
            {
              label: 'قيد الانتظار',
              data: appointments.map((r) => r.pendingCount),
              backgroundColor: blue,
              borderRadius: 4,
            },
            {
              label: 'ملغاة',
              data: appointments.map((r) => r.cancelledCount),
              backgroundColor: danger,
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { intersect: false, mode: 'index' },
          scales: {
            x: { stacked: true, grid: { display: false } },
            y: { stacked: true, beginAtZero: true, ticks: { precision: 0 }, grid: { color: grid } },
          },
          plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } },
        },
      });
    }
  }
}
