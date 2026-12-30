import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import type { ClinicOperationalReportDto, DoctorDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services/modal.service';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe, SkeletonComponent],
  template: `
    <div class="co-page co-reports">
      <div class="page-header co-page-head">
        <div class="co-page-head-main">
          <h2 class="page-title">
            <span class="page-title-icon">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z" />
              </svg>
            </span>
            التقارير التشغيلية ومؤشرات الأداء
          </h2>
          <p class="page-header-subtitle reports-subtitle">
            <span><i class="bi bi-calendar3 me-1"></i>{{ periodLabel() }}</span>
            <span class="reports-subtitle-dot" aria-hidden="true"></span>
            <span><i class="bi bi-person me-1"></i>{{ selectedDoctorName() || 'جميع الأطباء' }}</span>
          </p>
        </div>
        <div class="page-header-actions reports-header-actions print-hide">
          <button type="button" class="btn btn-outline" (click)="printReport()">
            <i class="bi bi-printer me-1"></i> طباعة التقرير
          </button>
        </div>
      </div>

      <!-- Quick Period & Filter Toolbar -->
      <div class="period-pills-bar co-toolbar print-hide">
        <div class="reports-toolbar-group">
          <span class="reports-toolbar-label"><i class="bi bi-calendar-range"></i> الفترة</span>
          <div class="period-pills co-segmented">
            @for (p of periods; track p.key) {
              <button
                type="button"
                class="period-pill"
                [class.active]="selectedPeriod() === p.key"
                (click)="setPeriod(p.key)"
              >
                <i class="bi" [class]="p.icon"></i> {{ p.label }}
              </button>
            }
          </div>
        </div>

        @if (doctors().length > 0) {
          <div class="reports-toolbar-group reports-filters-group">
            <label class="reports-toolbar-label" for="reportsDoctorFilter">
              <i class="bi bi-person-badge"></i> الطبيب
            </label>
            <select
              id="reportsDoctorFilter"
              class="form-select"
              [ngModel]="selectedDoctorId()"
              (ngModelChange)="setDoctor($event)"
            >
              <option value="">جميع الأطباء</option>
              @for (d of doctors(); track d.id) {
                <option [value]="d.id">{{ d.fullName }} ({{ d.specializationNameAr || d.specializationName || 'عام' }})</option>
              }
            </select>
          </div>
        }
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger">{{ errorMessage() }}</div>
      }

      @if (loading()) {
        <div class="p-3"><app-skeleton variant="dashboard" ariaLabel="جاري تحميل التقرير التشغيلي..." /></div>
      } @else if (report(); as r) {
        <!-- Operational KPI Statistics Grid -->
        <div class="stats-grid co-stats stagger">
          <div class="stat-card co-stat stat-card--info lift">
            <div class="stat-info co-stat-info">
              <span class="stat-value">{{ r.totalAppointments }}</span>
              <span class="stat-label">إجمالي المواعيد المحجوزة</span>
              <div class="stat-subtext">
                <span class="badge badge-info"><i class="bi bi-calendar-check me-1"></i>فترة التقرير</span>
              </div>
            </div>
            <div class="icon-wrapper icon-wrapper--blue">
              <i class="bi bi-calendar2-check"></i>
            </div>
          </div>

          <div class="stat-card co-stat lift">
            <div class="stat-info co-stat-info">
              <span class="stat-value">{{ r.completedVisits }}</span>
              <span class="stat-label">الزيارات المكتملة</span>
              <div class="stat-subtext">
                <span class="badge badge-success">نسبة الإنجاز: {{ r.completionRate | number: '1.0-1' }}%</span>
              </div>
            </div>
            <div class="icon-wrapper icon-wrapper--green">
              <i class="bi bi-check2-circle"></i>
            </div>
          </div>

          <div class="stat-card co-stat stat-card--warning lift">
            <div class="stat-info co-stat-info">
              <span class="stat-value">{{ r.cancelledVisits + r.noShowVisits }}</span>
              <span class="stat-label">إلغاءات / عدم حضور</span>
              <div class="stat-subtext">
                <span class="badge badge-warning">ملغى: {{ r.cancelledVisits }} | لم يحضر: {{ r.noShowVisits }}</span>
              </div>
            </div>
            <div class="icon-wrapper icon-wrapper--amber">
              <i class="bi bi-x-circle"></i>
            </div>
          </div>

          <div class="stat-card co-stat stat-card--brass lift">
            <div class="stat-info co-stat-info">
              <span class="stat-value">{{ r.periodRevenue | number: '1.0-0' }} ج.م</span>
              <span class="stat-label">إيرادات الفترة</span>
              <div class="stat-subtext">
                <span class="badge badge-primary">الذروة: {{ r.peakTimeSlot || '—' }}</span>
              </div>
            </div>
            <div class="icon-wrapper icon-wrapper--brass">
              <i class="bi bi-cash-stack"></i>
            </div>
          </div>
        </div>

        <!-- Doctor Performance Table -->
        <div class="table-card co-roster">
          <div class="table-card-header co-roster-head">
            <h3 class="table-card-title mb-0">أداء الأطباء خلال الفترة</h3>
            <span class="co-count">{{ r.doctors.length }} طبيب</span>
          </div>
          @if (r.doctors.length === 0) {
            <div class="empty-state">
              <p class="empty-desc">لا توجد بيانات أداء للأطباء خلال هذه الفترة.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>الطبيب</th>
                    <th>التخصص</th>
                    <th>إجمالي المواعيد</th>
                    <th>مكتملة</th>
                    <th>ملغاة</th>
                    <th>لم يحضر</th>
                    <th>نسبة الإنجاز</th>
                    <th>التقييم</th>
                  </tr>
                </thead>
                <tbody>
                  @for (doc of r.doctors; track doc.doctorId) {
                    <tr>
                      <td class="text-md-medium">{{ doc.name }}</td>
                      <td>{{ doc.specialty || '—' }}</td>
                      <td class="tabular">{{ doc.totalAppointments }}</td>
                      <td class="tabular">{{ doc.completedVisits }}</td>
                      <td class="tabular">{{ doc.cancelledCount }}</td>
                      <td class="tabular">{{ doc.noShowCount }}</td>
                      <td><span class="badge badge-success">{{ doc.completionPercentage | number: '1.0-1' }}%</span></td>
                      <td class="tabular">
                        <i class="bi bi-star-fill text-warning"></i>
                        {{ doc.rating | number: '1.1-1' }} ({{ doc.reviewCount }})
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Recent Visits Log -->
        <div class="table-card co-roster">
          <div class="table-card-header co-roster-head">
            <h3 class="table-card-title mb-0">سجل الزيارات الأخيرة</h3>
            <span class="co-count">{{ r.recentVisits.length }} زيارة</span>
          </div>
          @if (r.recentVisits.length === 0) {
            <div class="empty-state">
              <p class="empty-desc">لا توجد زيارات مسجلة خلال هذه الفترة.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="custom-table">
                <thead>
                  <tr>
                    <th>المريض</th>
                    <th>الطبيب</th>
                    <th>التخصص</th>
                    <th>التاريخ</th>
                    <th>الوقت</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  @for (visit of r.recentVisits; track visit.appointmentId) {
                    <tr>
                      <td class="text-md-medium">{{ visit.patientName }}</td>
                      <td>{{ visit.doctorName }}</td>
                      <td>{{ visit.specialty || '—' }}</td>
                      <td class="tabular">{{ visit.appointmentDate.slice(0, 10) || '—' }}</td>
                      <td class="tabular">{{ visit.startTime.slice(0, 5) || '—' }}</td>
                      <td>
                        <span class="badge" [class]="statusClass(visit.status)">
                          {{ statusLabel(visit.status) }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class ClinicReportsComponent implements OnInit {
  private readonly clinicApi = inject(ClinicApiService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);

  readonly periods = [
    { key: 'today', label: 'اليوم', icon: 'bi-calendar-event' },
    { key: 'week', label: 'هذا الأسبوع', icon: 'bi-calendar-week' },
    { key: 'month', label: 'هذا الشهر', icon: 'bi-calendar-month' },
    { key: 'last30', label: 'آخر 30 يوم', icon: 'bi-clock-history' },
  ];

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly selectedPeriod = signal('week');
  readonly selectedDoctorId = signal('');
  readonly report = signal<ClinicOperationalReportDto | null>(null);
  readonly doctors = signal<DoctorDto[]>([]);

  readonly periodLabel = computed(() => {
    return this.periods.find((p) => p.key === this.selectedPeriod())?.label ?? 'الفترة المحددة';
  });

  readonly selectedDoctorName = computed(() => {
    const id = this.selectedDoctorId();
    if (!id) return null;
    return this.doctors().find((d) => d.id === id)?.fullName ?? null;
  });

  ngOnInit(): void {
    const clinicId = this.authService.clinicId();
    if (clinicId) {
      this.clinicApi.getDoctors(clinicId, 1, 100).subscribe({
        next: (res) => this.doctors.set(res.items),
        error: () => this.doctors.set([]),
      });
    }
    this.loadReport();
  }

  setPeriod(period: string): void {
    this.selectedPeriod.set(period);
    this.loadReport();
  }

  setDoctor(doctorId: string): void {
    this.selectedDoctorId.set(doctorId);
    this.loadReport();
  }

  loadReport(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.clinicApi
      .getOperationalReport(this.selectedPeriod(), this.selectedDoctorId() || null)
      .subscribe({
        next: (data) => {
          this.report.set(data);
          this.loading.set(false);
        },
        error: (err: Error) => {
          const msg = err.message || 'تعذر تحميل التقرير التشغيلي';
          this.errorMessage.set(msg);
          this.modalService.error(msg);
          this.loading.set(false);
        },
      });
  }

  printReport(): void {
    if (typeof window !== 'undefined') window.print();
  }

  statusLabel(s: number): string {
    switch (s) {
      case 0: return 'معلق';
      case 1: return 'مؤكد';
      case 2: return 'ملغي';
      case 3: return 'مكتمل';
      case 4: return 'محجوز';
      case 5: return 'لم يحضر';
      case 6: return 'مقبول';
      case 7: return 'مرفوض';
      default: return '-';
    }
  }

  statusClass(s: number): string {
    if (s === 3) return 'badge-success';
    if (s === 2 || s === 5 || s === 7) return 'badge-danger';
    if (s === 0 || s === 1 || s === 4 || s === 6) return 'badge-info';
    return 'badge-subtle';
  }
}
