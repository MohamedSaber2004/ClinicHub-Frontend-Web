import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/auth/auth.service';
import type { ClinicDetailsDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services/modal.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ClinicApiService } from '../services/clinic-api.service';

interface DaySchedule {
  id: number;
  name: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'app-clinic-availability',
  standalone: true,
  imports: [CommonModule, FormsModule, SkeletonComponent],
  template: `
    <div class="co-page">
      <div class="page-header co-page-head">
        <div>
          <h2 class="page-title">
            <span class="page-title-icon">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none">
                <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" />
                <path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              </svg>
            </span>
            أوقات عمل العيادة
          </h2>
          <p class="page-header-subtitle">إدارة مواعيد وأيام عمل {{ clinicName() }} وجدول الفتح والإغلاق الأسبوعي</p>
        </div>
        <div class="page-header-actions">
          <span class="badge badge-success">30 دقيقة / موعد</span>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">
          <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
        </div>
      }

      <div class="stats-grid co-stats stagger">
        <div class="stat-card co-stat lift">
          <div class="stat-info co-stat-info">
            <span class="stat-value">{{ activeDaysCount() }} أيام</span>
            <span class="stat-label">أيام العمل الأسبوعية</span>
          </div>
          <div class="icon-wrapper icon-wrapper--green">
            <i class="bi bi-calendar-week"></i>
          </div>
        </div>

        <div class="stat-card co-stat stat-card--info lift">
          <div class="stat-info co-stat-info">
            <span class="stat-value tabular">{{ defaultStart() }} - {{ defaultEnd() }}</span>
            <span class="stat-label">فترة الدوام القياسية</span>
          </div>
          <div class="icon-wrapper icon-wrapper--blue">
            <i class="bi bi-clock"></i>
          </div>
        </div>

        <div class="stat-card co-stat lift">
          <div class="stat-info co-stat-info">
            <span class="stat-value">{{ totalWeeklyHours() }} ساعة</span>
            <span class="stat-label">إجمالي الساعات الأسبوعية</span>
          </div>
          <div class="icon-wrapper icon-wrapper--primary">
            <i class="bi bi-hourglass-split"></i>
          </div>
        </div>

        <div class="stat-card co-stat stat-card--brass lift">
          <div class="stat-info co-stat-info">
            <span class="stat-value">30 دقيقة</span>
            <span class="stat-label">مدة الموعد (ثابتة)</span>
          </div>
          <div class="icon-wrapper icon-wrapper--brass">
            <i class="bi bi-stopwatch"></i>
          </div>
        </div>
      </div>

      <div class="surface co-panel co-panel--flush">
        <div class="section-head co-panel-head">
          <div>
            <h3 class="section-head-title">الجدول الأسبوعي لمواعيد العيادة</h3>
            <p class="co-hint">حدد أيام عمل العيادة وساعات الفتح والإغلاق لكل يوم من أيام الأسبوع.</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm" (click)="applyStandardHoursToAll()">
            <i class="bi bi-magic"></i> تطبيق الفترة القياسية على الأيام النشطة
          </button>
        </div>

        @if (loading()) {
          <div class="p-3"><app-skeleton variant="table" [rows]="7" [columns]="4" ariaLabel="جاري تحميل جدول مواعيد العيادة..." /></div>
        } @else {
          <div class="table-responsive">
            <table class="custom-table">
              <thead>
                <tr>
                  <th>اليوم</th>
                  <th>الحالة</th>
                  <th>وقت الفتح</th>
                  <th>وقت الإغلاق</th>
                  <th>الساعات</th>
                </tr>
              </thead>
              <tbody>
                @for (day of days(); track day.id) {
                  <tr>
                    <td class="text-md-medium">{{ day.name }}</td>
                    <td>
                      <label class="form-toggle mb-0">
                        <input type="checkbox" [(ngModel)]="day.enabled" (ngModelChange)="days.set([...days()])" />
                        <span class="toggle-track"></span>
                        <span class="toggle-label">{{ day.enabled ? 'مفتوح' : 'عطلة' }}</span>
                      </label>
                    </td>
                    <td>
                      <input
                        type="time"
                        class="form-input"
                        [(ngModel)]="day.startTime"
                        [disabled]="!day.enabled"
                        (ngModelChange)="days.set([...days()])"
                      />
                    </td>
                    <td>
                      <input
                        type="time"
                        class="form-input"
                        [(ngModel)]="day.endTime"
                        [disabled]="!day.enabled"
                        (ngModelChange)="days.set([...days()])"
                      />
                    </td>
                    <td class="tabular">{{ day.enabled ? dayHours(day) + ' س' : '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <div class="co-save-bar">
          <span class="co-save-info">
            <i class="bi bi-info-circle"></i>
            <span class="co-save-summary">سيتم تحديث ساعات العمل الرسمية للعيادة فوراً بعد الحفظ.</span>
          </span>
          <span class="co-save-btns">
            <button type="button" class="btn btn-primary" [disabled]="saving() || loading()" (click)="saveAvailability()">
              <i class="bi bi-check2"></i> {{ saving() ? 'جاري الحفظ...' : 'حفظ جدول العمل' }}
            </button>
          </span>
        </div>
      </div>
    </div>
  `,
})
export class ClinicAvailabilityComponent implements OnInit {
  private readonly clinicApi = inject(ClinicApiService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly toastService = inject(ToastService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly clinic = signal<ClinicDetailsDto | null>(null);

  readonly days = signal<DaySchedule[]>([
    { id: 6, name: 'السبت', enabled: true, startTime: '09:00', endTime: '21:00' },
    { id: 0, name: 'الأحد', enabled: true, startTime: '09:00', endTime: '21:00' },
    { id: 1, name: 'الإثنين', enabled: true, startTime: '09:00', endTime: '21:00' },
    { id: 2, name: 'الثلاثاء', enabled: true, startTime: '09:00', endTime: '21:00' },
    { id: 3, name: 'الأربعاء', enabled: true, startTime: '09:00', endTime: '21:00' },
    { id: 4, name: 'الخميس', enabled: true, startTime: '09:00', endTime: '21:00' },
    { id: 5, name: 'الجمعة', enabled: false, startTime: '09:00', endTime: '21:00' },
  ]);

  readonly clinicName = computed(() => this.clinic()?.nameAr || this.clinic()?.name || 'العيادة');
  readonly activeDaysCount = computed(() => this.days().filter((d) => d.enabled).length);
  readonly defaultStart = computed(() => this.days().find((d) => d.enabled)?.startTime ?? '09:00');
  readonly defaultEnd = computed(() => this.days().find((d) => d.enabled)?.endTime ?? '21:00');
  readonly totalWeeklyHours = computed(() => {
    const sum = this.days()
      .filter((d) => d.enabled)
      .reduce((acc, d) => acc + this.dayHours(d), 0);
    return Math.round(sum * 10) / 10;
  });

  ngOnInit(): void {
    const clinicId = this.authService.clinicId();
    if (!clinicId) {
      this.errorMessage.set('لم يتم العثور على معرف العيادة.');
      this.loading.set(false);
      return;
    }

    this.clinicApi.getClinicDetails(clinicId).subscribe({
      next: (details) => {
        this.clinic.set(details);
        if (details.workingDays && details.workingDays.length > 0) {
          const mapByName = new Map(
            details.workingDays.map((w) => [w.dayOfWeek.toLowerCase(), w]),
          );
          const enNames: Record<number, string> = {
            0: 'sunday',
            1: 'monday',
            2: 'tuesday',
            3: 'wednesday',
            4: 'thursday',
            5: 'friday',
            6: 'saturday',
          };
          this.days.update((current) =>
            current.map((day) => {
              const found = mapByName.get(enNames[day.id]);
              return found
                ? {
                    ...day,
                    enabled: true,
                    startTime: found.startTime?.slice(0, 5) || '09:00',
                    endTime: found.endTime?.slice(0, 5) || '21:00',
                  }
                : { ...day, enabled: false };
            }),
          );
        }
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message || 'تعذر تحميل بيانات مواعيد العيادة');
        this.loading.set(false);
      },
    });
  }

  dayHours(day: DaySchedule): number {
    const [sh, sm] = day.startTime.split(':').map(Number);
    const [eh, em] = day.endTime.split(':').map(Number);
    if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
    const diff = (eh * 60 + em - (sh * 60 + sm)) / 60;
    return diff > 0 ? Math.round(diff * 10) / 10 : 0;
  }

  applyStandardHoursToAll(): void {
    const start = this.defaultStart();
    const end = this.defaultEnd();
    this.days.update((list) =>
      list.map((d) => (d.enabled ? { ...d, startTime: start, endTime: end } : d)),
    );
    this.toastService.info('تم تطبيق الفترة القياسية على جميع أيام العمل النشطة.');
  }

  saveAvailability(): void {
    const clinic = this.clinic();
    const clinicId = this.authService.clinicId();
    if (!clinic || !clinicId) return;

    const active = this.days().filter((d) => d.enabled);
    if (active.length === 0) {
      this.modalService.error('يرجى تحديد يوم عمل واحد على الأقل للعيادة.');
      return;
    }

    const start = active[0].startTime;
    const end = active[0].endTime;
    const workingHours = `${active.map((d) => d.name).join('، ')}: ${start} - ${end}`;

    this.saving.set(true);
    this.clinicApi
      .updateClinic(clinicId, {
        id: clinicId,
        name: clinic.name,
        nameAr: clinic.nameAr,
        description: clinic.description,
        arDescription: clinic.arDescription,
        address: clinic.address,
        addressAr: clinic.addressAr,
        phone: clinic.phone,
        email: clinic.email || '',
        website: clinic.website,
        logo: clinic.logo,
        specializationId: clinic.specializationId,
        workingHours,
        workingHoursStart: start,
        workingHoursEnd: end,
        workingDays: active.map((d) => d.id),
        latitude: clinic.lat ?? null,
        longitude: clinic.lng ?? null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.modalService.success('تم حفظ أوقات عمل العيادة بنجاح.');
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.modalService.error(err.message || 'تعذر حفظ أوقات عمل العيادة.');
        },
      });
  }
}
