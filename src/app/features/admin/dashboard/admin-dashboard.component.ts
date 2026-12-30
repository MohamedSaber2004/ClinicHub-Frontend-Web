import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminApiService } from '../services/admin-api.service';
import { SkeletonComponent } from '../../../shared';
import type {
  AdminDashboardStatsDto,
  AppointmentsSummaryPointDto,
  ClinicsGrowthPointDto,
  RevenueTrendPointDto,
  SubscriptionsByPlanDto,
  UsersGrowthPointDto,
} from '../../../core/models';

Chart.register(...registerables);

type RangeDays = 7 | 30 | 90;

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, DecimalPipe, SkeletonComponent],
  template: `
    <div class="admin-dashboard-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">
            <span class="page-title-icon"><i class="bi bi-speedometer2" aria-hidden="true"></i></span>
            لوحة تحكم المدير
          </h1>
          <p class="page-header-subtitle">ملخص أداء المنصة والمؤشرات المالية والتشغيلية</p>
        </div>

        <div class="page-header-actions">
          <div class="btn-group" role="group" aria-label="الفترة الزمنية">
            @for (d of rangeOptions; track d) {
              <button
                type="button"
                class="btn btn-sm"
                [class.btn-primary]="days() === d"
                [class.btn-ghost]="days() !== d"
                (click)="setRange(d)"
              >
                آخر {{ d }} يوم
              </button>
            }
          </div>
          <button type="button" class="btn btn-ghost btn-sm" (click)="loadAll()" [disabled]="loading()">
            <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
            تحديث
          </button>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">
          <i class="bi bi-exclamation-triangle-fill me-2" aria-hidden="true"></i>
          {{ errorMessage() }}
        </div>
      }

      @if (loading() && !stats()) {
        <app-skeleton variant="dashboard" ariaLabel="جاري تحميل مؤشرات لوحة التحكم..." />
      } @else {
        <!-- KPI Cards -->
        <div class="stats-grid">
          <a routerLink="/admin/verification" class="stat-card">
            <div class="icon-wrapper icon-wrapper--amber">
              <i class="bi bi-patch-check" aria-hidden="true"></i>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()?.verificationRequestsCount ?? 0 | number }}</div>
              <div class="stat-label">طلبات التحقق المعلقة</div>
            </div>
          </a>

          <a routerLink="/admin/clinics" class="stat-card">
            <div class="icon-wrapper icon-wrapper--green">
              <i class="bi bi-hospital" aria-hidden="true"></i>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()?.activeClinicsCount ?? 0 | number }}</div>
              <div class="stat-label">العيادات النشطة</div>
            </div>
          </a>

          <a routerLink="/admin/users" class="stat-card">
            <div class="icon-wrapper icon-wrapper--blue">
              <i class="bi bi-people" aria-hidden="true"></i>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()?.totalUsersCount ?? 0 | number }}</div>
              <div class="stat-label">إجمالي المستخدمين</div>
            </div>
          </a>

          <a routerLink="/admin/specializations" class="stat-card">
            <div class="icon-wrapper icon-wrapper--primary">
              <i class="bi bi-heart-pulse" aria-hidden="true"></i>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()?.specializationsCount ?? 0 | number }}</div>
              <div class="stat-label">التخصصات الطبية</div>
            </div>
          </a>

          <a routerLink="/admin/ads" class="stat-card">
            <div class="icon-wrapper icon-wrapper--blue">
              <i class="bi bi-megaphone" aria-hidden="true"></i>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()?.activeAdsCount ?? 0 | number }}</div>
              <div class="stat-label">الإعلانات النشطة</div>
            </div>
          </a>

          <a routerLink="/admin/subscription-management" class="stat-card">
            <div class="icon-wrapper icon-wrapper--amber">
              <i class="bi bi-credit-card-2-back" aria-hidden="true"></i>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats()?.revokedSubscriptionsCount ?? 0 | number }}</div>
              <div class="stat-label">الاشتراكات الملغاة</div>
            </div>
          </a>
        </div>

        <!-- Charts Grid -->
        <div class="row g-3 mt-1">
          <div class="col-lg-8">
            <div class="card p-3 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="h6 mb-0">منحنى الإيرادات وصافي المنصة</h2>
                <span class="badge badge-info">{{ granularityLabel() }}</span>
              </div>
              @if (revenueTrend().length === 0) {
                <div class="text-center text-muted py-5">لا توجد بيانات إيرادات خلال الفترة المحددة</div>
              } @else {
                <canvas #revenueCanvas></canvas>
              }
            </div>
          </div>

          <div class="col-lg-4">
            <div class="card p-3 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="h6 mb-0">توزيع الاشتراكات حسب الباقة</h2>
              </div>
              @if (subscriptionsByPlan().length === 0) {
                <div class="text-center text-muted py-5">لا توجد اشتراكات مسجلة خلال الفترة</div>
              } @else {
                <canvas #planCanvas></canvas>
              }
            </div>
          </div>

          <div class="col-lg-6">
            <div class="card p-3 h-100">
              <h2 class="h6 mb-3">نمو العيادات</h2>
              @if (clinicsGrowth().length === 0) {
                <div class="text-center text-muted py-5">لا توجد بيانات نمو للعيادات</div>
              } @else {
                <canvas #clinicsCanvas></canvas>
              }
            </div>
          </div>

          <div class="col-lg-6">
            <div class="card p-3 h-100">
              <h2 class="h6 mb-3">نمو المستخدمين</h2>
              @if (usersGrowth().length === 0) {
                <div class="text-center text-muted py-5">لا توجد بيانات نمو للمستخدمين</div>
              } @else {
                <canvas #usersCanvas></canvas>
              }
            </div>
          </div>

          <div class="col-12">
            <div class="card p-3">
              <h2 class="h6 mb-3">ملخص المواعيد</h2>
              @if (appointmentsSummary().length === 0) {
                <div class="text-center text-muted py-5">لا توجد بيانات مواعيد خلال الفترة</div>
              } @else {
                <canvas #appointmentsCanvas></canvas>
              }
            </div>
          </div>
        </div>

        <!-- Quick Links -->
        <div class="row g-3 mt-1">
          <div class="col-md-4">
            <a routerLink="/admin/pending-clinics" class="card p-3 text-decoration-none d-flex flex-row align-items-center gap-3">
              <div class="icon-wrapper icon-wrapper--amber"><i class="bi bi-building-add" aria-hidden="true"></i></div>
              <div>
                <div class="fw-semibold">طلبات تسجيل العيادات</div>
                <div class="small text-muted">مراجعة واعتماد العيادات الجديدة</div>
              </div>
            </a>
          </div>
          <div class="col-md-4">
            <a routerLink="/admin/payments" class="card p-3 text-decoration-none d-flex flex-row align-items-center gap-3">
              <div class="icon-wrapper icon-wrapper--green"><i class="bi bi-cash-coin" aria-hidden="true"></i></div>
              <div>
                <div class="fw-semibold">المدفوعات والفواتير</div>
                <div class="small text-muted">متابعة التحصيل والاسترداد والرسوم</div>
              </div>
            </a>
          </div>
          <div class="col-md-4">
            <a routerLink="/admin/payouts" class="card p-3 text-decoration-none d-flex flex-row align-items-center gap-3">
              <div class="icon-wrapper icon-wrapper--primary"><i class="bi bi-bank" aria-hidden="true"></i></div>
              <div>
                <div class="fw-semibold">تحويلات العيادات</div>
                <div class="small text-muted">مراجعة الحسابات وإدارة دفعات التحويل</div>
              </div>
            </a>
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  private readonly adminApi = inject(AdminApiService);

  @ViewChild('revenueCanvas') private revenueCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('planCanvas') private planCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('clinicsCanvas') private clinicsCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('usersCanvas') private usersCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('appointmentsCanvas') private appointmentsCanvas?: ElementRef<HTMLCanvasElement>;

  private charts: Chart[] = [];

  readonly rangeOptions: RangeDays[] = [7, 30, 90];
  readonly days = signal<RangeDays>(30);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);

  readonly stats = signal<AdminDashboardStatsDto | null>(null);
  readonly revenueTrend = signal<RevenueTrendPointDto[]>([]);
  readonly clinicsGrowth = signal<ClinicsGrowthPointDto[]>([]);
  readonly subscriptionsByPlan = signal<SubscriptionsByPlanDto[]>([]);
  readonly usersGrowth = signal<UsersGrowthPointDto[]>([]);
  readonly appointmentsSummary = signal<AppointmentsSummaryPointDto[]>([]);

  granularity(): string {
    return this.days() === 90 ? 'week' : 'day';
  }

  granularityLabel(): string {
    return this.days() === 90 ? 'أسبوعي' : 'يومي';
  }

  ngOnInit(): void {
    this.loadAll();
  }

  ngOnDestroy(): void {
    this.destroyCharts();
  }

  setRange(days: RangeDays): void {
    if (this.days() === days) return;
    this.days.set(days);
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const to = new Date();
    to.setDate(to.getDate() + 1);
    const from = new Date();
    from.setDate(from.getDate() - this.days());

    const fromDate = from.toISOString().slice(0, 10);
    const toDate = to.toISOString().slice(0, 10);
    const gran = this.granularity();

    forkJoin({
      stats: this.adminApi.getDashboardStats().pipe(
        catchError((err) => {
          this.errorMessage.set(err?.message || 'تعذر تحميل إحصائيات لوحة التحكم');
          return of(null);
        })
      ),
      revenue: this.adminApi.getRevenueTrend(gran, fromDate, toDate).pipe(catchError(() => of([]))),
      clinics: this.adminApi.getClinicsGrowth(gran, fromDate, toDate).pipe(catchError(() => of([]))),
      plans: this.adminApi.getSubscriptionsByPlan(fromDate, toDate).pipe(catchError(() => of([]))),
      users: this.adminApi.getUsersGrowth(gran, fromDate, toDate).pipe(catchError(() => of([]))),
      appointments: this.adminApi
        .getAppointmentsSummary(gran, fromDate, toDate)
        .pipe(catchError(() => of([]))),
    }).subscribe({
      next: (res) => {
        this.stats.set(res.stats);
        this.revenueTrend.set(res.revenue);
        this.clinicsGrowth.set(res.clinics);
        this.subscriptionsByPlan.set(res.plans);
        this.usersGrowth.set(res.users);
        this.appointmentsSummary.set(res.appointments);
        this.loading.set(false);
        setTimeout(() => this.renderCharts(), 0);
      },
      error: (err) => {
        this.errorMessage.set(err?.message || 'تعذر تحميل بيانات لوحة التحكم');
        this.loading.set(false);
      },
    });
  }

  private destroyCharts(): void {
    for (const c of this.charts) {
      c.destroy();
    }
    this.charts = [];
  }

  private renderCharts(): void {
    this.destroyCharts();

    const rev = this.revenueTrend();
    if (this.revenueCanvas?.nativeElement && rev.length > 0) {
      this.charts.push(
        new Chart(this.revenueCanvas.nativeElement, {
          type: 'line',
          data: {
            labels: rev.map((p) => p.period),
            datasets: [
              {
                label: 'الإيرادات',
                data: rev.map((p) => p.revenue),
                borderColor: '#0d6efd',
                backgroundColor: 'rgba(13,110,253,0.12)',
                fill: true,
                tension: 0.35,
              },
              {
                label: 'صافي المنصة',
                data: rev.map((p) => p.platformFees),
                borderColor: '#198754',
                backgroundColor: 'rgba(25,135,84,0.08)',
                fill: false,
                tension: 0.35,
              },
            ],
          },
          options: { responsive: true, maintainAspectRatio: true },
        })
      );
    }

    const plans = this.subscriptionsByPlan();
    if (this.planCanvas?.nativeElement && plans.length > 0) {
      this.charts.push(
        new Chart(this.planCanvas.nativeElement, {
          type: 'doughnut',
          data: {
            labels: plans.map((p) => p.planName),
            datasets: [
              {
                data: plans.map((p) => p.subscriptionsCount),
                backgroundColor: ['#0d6efd', '#198754', '#ffc107', '#dc3545', '#6f42c1'],
              },
            ],
          },
          options: { responsive: true, maintainAspectRatio: true },
        })
      );
    }

    const clinics = this.clinicsGrowth();
    if (this.clinicsCanvas?.nativeElement && clinics.length > 0) {
      this.charts.push(
        new Chart(this.clinicsCanvas.nativeElement, {
          type: 'bar',
          data: {
            labels: clinics.map((p) => p.period),
            datasets: [
              {
                label: 'عيادات جديدة',
                data: clinics.map((p) => p.newClinics),
                backgroundColor: '#198754',
              },
            ],
          },
          options: { responsive: true, maintainAspectRatio: true },
        })
      );
    }

    const users = this.usersGrowth();
    if (this.usersCanvas?.nativeElement && users.length > 0) {
      this.charts.push(
        new Chart(this.usersCanvas.nativeElement, {
          type: 'line',
          data: {
            labels: users.map((p) => p.period),
            datasets: [
              {
                label: 'مستخدمون جدد',
                data: users.map((p) => p.newUsers),
                borderColor: '#0dcaf0',
                backgroundColor: 'rgba(13,202,240,0.12)',
                fill: true,
                tension: 0.35,
              },
            ],
          },
          options: { responsive: true, maintainAspectRatio: true },
        })
      );
    }

    const appts = this.appointmentsSummary();
    if (this.appointmentsCanvas?.nativeElement && appts.length > 0) {
      this.charts.push(
        new Chart(this.appointmentsCanvas.nativeElement, {
          type: 'bar',
          data: {
            labels: appts.map((p) => p.period),
            datasets: [
              { label: 'مكتمل', data: appts.map((p) => p.completedCount), backgroundColor: '#198754' },
              { label: 'قيد الانتظار', data: appts.map((p) => p.pendingCount), backgroundColor: '#ffc107' },
              { label: 'ملغي', data: appts.map((p) => p.cancelledCount), backgroundColor: '#dc3545' },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: { x: { stacked: true }, y: { stacked: true } },
          },
        })
      );
    }
  }
}
