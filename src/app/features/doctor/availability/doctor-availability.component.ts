import { Component, OnInit, computed, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { DoctorAvailabilityDto, DoctorAvailabilityWeekItem } from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services';

interface AvailabilityRowModel {
  uid: number;
  id?: string | null;
  dayOfWeek: string;
  fromHour: string;
  fromMinute: string;
  fromPeriod: 'AM' | 'PM';
  toHour: string;
  toMinute: string;
  toPeriod: 'AM' | 'PM';
}

@Component({
  selector: 'app-doctor-availability',
  standalone: true,
  imports: [FormsModule, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2" />
              <path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </span>
          أوقات العمل المتاحة
        </h2>
      </div>
      <div class="page-header-actions">
        <span class="badge badge-info">مدة الحجز: 30 دقيقة (ثابتة)</span>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">
        <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
      </div>
    }

    <div class="stats-grid stagger">
      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-value tabular">{{ activeDaysCount() }}</span>
          <span class="stat-label">أيام العمل</span>
        </div>
        <div class="icon-wrapper icon-wrapper--green">
          <i class="bi bi-calendar-check"></i>
        </div>
      </div>
      <div class="stat-card stat-card--info">
        <div class="stat-info">
          <span class="stat-value tabular">{{ weeklyHoursLabel() }}</span>
          <span class="stat-label">ساعات العمل أسبوعياً</span>
        </div>
        <div class="icon-wrapper icon-wrapper--primary">
          <i class="bi bi-clock"></i>
        </div>
      </div>
      <div class="stat-card stat-card--neutral">
        <div class="stat-info">
          <span class="stat-value tabular">30</span>
          <span class="stat-label">مدة الحجز (ثابتة)</span>
        </div>
        <div class="icon-wrapper icon-wrapper--blue">
          <i class="bi bi-hourglass-split"></i>
        </div>
      </div>
    </div>

    <div class="surface ds-panel ds-availability-panel">
      <div class="section-head ds-assess-panel-head">
        <h5 class="section-head-title ds-panel-title">
          <i class="bi bi-calendar-week"></i>
          جدول العمل الأسبوعي
        </h5>
      </div>
      <p class="form-hint mb-3">
        حدد أيام ومواعيد تواجدك في العيادة. اترك الوقت فارغاً ليكون اليوم عطلة. مدة الموعد مثبتة على 30 دقيقة لجميع الأيام ولا يمكن تغييرها.
      </p>

      @if (loading()) {
        <div class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="4" ariaLabel="جاري تحميل أوقات العمل..." /></div>
      } @else {
        <div class="ds-availability">
          @for (row of rows(); track row.uid) {
            <div class="availability-row">
              <select class="availability-day form-select auth-form-control" [(ngModel)]="row.dayOfWeek" aria-label="اليوم">
                <option value="">اليوم</option>
                @for (day of dayNames; track $index) {
                  <option [value]="$index.toString()">{{ day }}</option>
                }
              </select>

              <select class="availability-from-hour form-select auth-form-control" [(ngModel)]="row.fromHour" aria-label="ساعة البداية">
                <option value="">—</option>
                @for (h of hours; track h) {
                  <option [value]="h.toString()">{{ h }}</option>
                }
              </select>
              <select class="availability-from-minute form-select auth-form-control" [(ngModel)]="row.fromMinute" aria-label="دقيقة البداية">
                @for (m of minutes; track m) {
                  <option [value]="m">{{ m }}</option>
                }
              </select>
              <select class="availability-from-period form-select auth-form-control" [(ngModel)]="row.fromPeriod" aria-label="فترة البداية">
                <option value="AM">صباحاً</option>
                <option value="PM">مساءً</option>
              </select>

              <span class="availability-sep">إلى</span>

              <select class="availability-to-hour form-select auth-form-control" [(ngModel)]="row.toHour" aria-label="ساعة النهاية">
                <option value="">—</option>
                @for (h of hours; track h) {
                  <option [value]="h.toString()">{{ h }}</option>
                }
              </select>
              <select class="availability-to-minute form-select auth-form-control" [(ngModel)]="row.toMinute" aria-label="دقيقة النهاية">
                @for (m of minutes; track m) {
                  <option [value]="m">{{ m }}</option>
                }
              </select>
              <select class="availability-to-period form-select auth-form-control" [(ngModel)]="row.toPeriod" aria-label="فترة النهاية">
                <option value="AM">صباحاً</option>
                <option value="PM">مساءً</option>
              </select>

              <button
                type="button"
                class="availability-remove-btn"
                title="حذف"
                aria-label="حذف اليوم"
                (click)="removeRow(row.uid)"
              >
                <i class="bi bi-x-circle"></i>
              </button>
            </div>
          }
        </div>

        <button type="button" class="btn btn-sm btn-secondary add-availability-btn mt-2" (click)="addRow()">
          <i class="bi bi-plus-circle"></i> إضافة يوم
        </button>

        <div class="ds-form-actions ds-form-actions--sticky">
          <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="saveAvailability()">
            @if (saving()) {
              جاري الحفظ...
            } @else {
              <i class="bi bi-check2"></i> حفظ أوقات العمل
            }
          </button>
        </div>
      }
    </div>
  `,
})
export class DoctorAvailabilityComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly modal = inject(ModalService);

  private nextUid = 1;
  readonly dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  readonly hours = Array.from({ length: 12 }, (_, i) => i + 1);
  readonly minutes = Array.from({ length: 60 }, (_, i) => (i < 10 ? `0${i}` : `${i}`));

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly rows = signal<AvailabilityRowModel[]>([]);

  readonly activeDaysCount = computed(() => {
    const days = new Set(
      this.rows()
        .filter((r) => r.dayOfWeek !== '' && this.to24h(r.fromHour, r.fromMinute, r.fromPeriod) && this.to24h(r.toHour, r.toMinute, r.toPeriod))
        .map((r) => r.dayOfWeek)
    );
    return days.size;
  });

  readonly weeklyHoursLabel = computed(() => {
    let totalMinutes = 0;
    for (const r of this.rows()) {
      const from = this.toMinutes(r.fromHour, r.fromMinute, r.fromPeriod);
      const to = this.toMinutes(r.toHour, r.toMinute, r.toPeriod);
      if (from != null && to != null && to > from) {
        totalMinutes += to - from;
      }
    }
    const hrs = Math.round((totalMinutes / 60) * 10) / 10;
    return String(hrs);
  });

  ngOnInit(): void {
    this.loadAvailability();
  }

  private loadAvailability(): void {
    this.loading.set(true);
    this.http.get<unknown>(ApiRoutes.doctors.availability).subscribe({
      next: (res) => {
        const list = this.unwrap<DoctorAvailabilityDto[]>(res);
        if (Array.isArray(list) && list.length > 0) {
          this.rows.set(list.map((item) => this.dtoToRow(item)));
        } else {
          this.rows.set([this.createEmptyRow()]);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل أوقات العمل المتاحة'));
        this.rows.set([this.createEmptyRow()]);
        this.loading.set(false);
      },
    });
  }

  addRow(): void {
    this.rows.update((list) => [...list, this.createEmptyRow()]);
  }

  removeRow(uid: number): void {
    this.rows.update((list) => list.filter((r) => r.uid !== uid));
  }

  saveAvailability(): void {
    const days: DoctorAvailabilityWeekItem[] = [];
    for (const r of this.rows()) {
      const from = this.to24h(r.fromHour, r.fromMinute, r.fromPeriod);
      const to = this.to24h(r.toHour, r.toMinute, r.toPeriod);
      if (r.dayOfWeek === '') {
        this.modal.error('يرجى التأكد من البيانات: اختيار اليوم، وقت نهاية بعد وقت البداية لكل صف.');
        return;
      }
      if ((from && !to) || (!from && to)) {
        this.modal.error('يرجى التأكد من البيانات: اختيار اليوم، وقت نهاية بعد وقت البداية لكل صف.');
        return;
      }
      if (!from || !to) continue;
      if (to <= from) {
        this.modal.error('يرجى التأكد من البيانات: اختيار اليوم، وقت نهاية بعد وقت البداية لكل صف.');
        return;
      }
      const item: DoctorAvailabilityWeekItem = {
        dayOfWeek: Number(r.dayOfWeek),
        startTime: `${from}:00`,
        endTime: `${to}:00`,
        slotDurationMinutes: 30,
      };
      if (r.id) item.id = r.id;
      days.push(item);
    }

    if (days.length === 0) {
      this.modal.error('يرجى تحديد يوم عمل واحد على الأقل بوقت بداية ونهاية.');
      return;
    }

    this.saving.set(true);
    this.http.put<unknown>(ApiRoutes.doctors.availabilityWeek, { days }).subscribe({
      next: (res) => {
        this.saving.set(false);
        const list = this.unwrap<DoctorAvailabilityDto[] | null>(res);
        if (Array.isArray(list) && list.length > 0) {
          this.rows.set(list.map((item) => this.dtoToRow(item)));
        }
        this.modal.success('تم حفظ أوقات العمل المتاحة بنجاح.');
      },
      error: (err) => {
        this.saving.set(false);
        this.modal.error(extractApiErrorMessage(err?.error, 'حدث خطأ أثناء حفظ أوقات العمل.'));
      },
    });
  }

  private createEmptyRow(): AvailabilityRowModel {
    return {
      uid: this.nextUid++,
      id: null,
      dayOfWeek: '',
      fromHour: '9',
      fromMinute: '00',
      fromPeriod: 'AM',
      toHour: '5',
      toMinute: '00',
      toPeriod: 'PM',
    };
  }

  private dtoToRow(item: DoctorAvailabilityDto): AvailabilityRowModel {
    const f = this.parse12(item.startTime || '09:00');
    const t = this.parse12(item.endTime || '17:00');
    return {
      uid: this.nextUid++,
      id: item.id && item.id !== '00000000-0000-0000-0000-000000000000' ? item.id : null,
      dayOfWeek: String(item.dayOfWeek),
      fromHour: f.hour,
      fromMinute: f.minute,
      fromPeriod: f.period,
      toHour: t.hour,
      toMinute: t.minute,
      toPeriod: t.period,
    };
  }

  private parse12(timeStr: string): { hour: string; minute: string; period: 'AM' | 'PM' } {
    const parts = timeStr.split(':');
    const h = Number(parts[0]);
    const m = parts[1] ? `00${parts[1]}`.slice(-2) : '00';
    if (Number.isNaN(h) || h < 0 || h > 23) return { hour: '', minute: '00', period: 'AM' };
    const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
    let h12 = h % 12;
    if (h12 === 0) h12 = 12;
    return { hour: String(h12), minute: m, period };
  }

  private to24h(hourStr: string, minute: string, period: 'AM' | 'PM'): string | null {
    const h = Number(hourStr);
    if (!hourStr || Number.isNaN(h)) return null;
    let h24 = h % 12;
    if (period === 'PM') h24 += 12;
    if (period === 'AM' && h === 12) h24 = 0;
    return `${h24 < 10 ? '0' : ''}${h24}:${minute || '00'}`;
  }

  private toMinutes(hourStr: string, minute: string, period: 'AM' | 'PM'): number | null {
    const t = this.to24h(hourStr, minute, period);
    if (!t) return null;
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  }

  private unwrap<T>(res: unknown): T {
    if (res && typeof res === 'object') {
      const rec = res as Record<string, unknown>;
      if ('data' in rec && rec['data'] !== undefined) return rec['data'] as T;
      if ('Data' in rec && rec['Data'] !== undefined) return rec['Data'] as T;
    }
    return res as T;
  }
}
