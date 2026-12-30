import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { DoctorAvailabilityWeekItem } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { ModalService } from '../../../shared/services/modal.service';
import { ClinicApiService } from '../services/clinic-api.service';

const DAY_NAMES = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

interface EditableSlot {
  id?: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'app-clinic-doctor-availability',
  standalone: true,
  imports: [CommonModule, FormsModule, SkeletonComponent],
  template: `
    <div class="page-header cm-page-head cm-doc-head">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-clock-history"></i>
          </span>
          أوقات عمل الأطباء
        </h2>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">
        <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
      </div>
    }

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-value cm-money">{{ activeDaysCount() }}</span>
          <span class="stat-label">أيام العمل</span>
        </div>
        <div class="icon-wrapper icon-wrapper--primary"><i class="bi bi-calendar-week"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-value cm-money">30 دقيقة</span>
          <span class="stat-label">مدة الحجز (ثابتة)</span>
        </div>
        <div class="icon-wrapper icon-wrapper--blue"><i class="bi bi-stopwatch"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-value cm-money">{{ rows().length }}</span>
          <span class="stat-label">إجمالي الفترات</span>
        </div>
        <div class="icon-wrapper icon-wrapper--green"><i class="bi bi-clock"></i></div>
      </div>
    </div>

    <div class="detail-card cm-card cm-sched-card">
      <div class="detail-section-header cm-card-head">
        <h5 class="cm-card-title"><i class="bi bi-calendar3-week"></i> جدول العمل الأسبوعي</h5>
        <span class="badge badge-info cm-badge-inline">مدة الحجز: 30 دقيقة (ثابتة)</span>
      </div>
      <p class="form-hint cm-form-hint">
        حدد أيام ومواعيد تواجد الأطباء في العيادة. مدة الموعد مثبتة على 30 دقيقة لجميع الأيام ولا يمكن تغييرها.
      </p>

      @if (loading()) {
        <div class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="4" ariaLabel="جاري تحميل جدول الأطباء..." /></div>
      } @else if (rows().length === 0) {
        <div class="empty-state"><p class="empty-desc">لا توجد فترات عمل مضافة حالياً. اضغط "إضافة يوم" للبدء.</p></div>
      } @else {
        <div class="table-responsive">
          <table class="custom-table">
            <thead>
              <tr>
                <th>اليوم</th>
                <th>من الساعة</th>
                <th>إلى الساعة</th>
                <th>مدة الموعد</th>
                <th>حذف</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track $index; let i = $index) {
                <tr>
                  <td>
                    <select class="form-select" [(ngModel)]="row.dayOfWeek" (ngModelChange)="rows.set([...rows()])">
                      @for (dayName of dayNames; track dayName; let d = $index) {
                        <option [ngValue]="d">{{ dayName }}</option>
                      }
                    </select>
                  </td>
                  <td>
                    <input type="time" class="form-input" [(ngModel)]="row.startTime" />
                  </td>
                  <td>
                    <input type="time" class="form-input" [(ngModel)]="row.endTime" />
                  </td>
                  <td><span class="badge badge-subtle">30 دقيقة</span></td>
                  <td>
                    <button type="button" class="btn btn-sm btn-outline-danger" (click)="removeRow(i)" aria-label="حذف اليوم">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <button type="button" class="btn btn-sm add-availability-btn mt-3" (click)="addRow()">
        <i class="bi bi-plus-circle"></i> إضافة يوم
      </button>

      <div class="cm-sched-actions">
        <button type="button" class="btn btn-primary" [disabled]="saving() || loading()" (click)="saveWeek()">
          <i class="bi bi-check2"></i> {{ saving() ? 'جاري الحفظ...' : 'حفظ أوقات العمل' }}
        </button>
      </div>
    </div>
  `,
})
export class ClinicDoctorAvailabilityComponent implements OnInit {
  private readonly clinicApi = inject(ClinicApiService);
  private readonly modalService = inject(ModalService);

  readonly dayNames = DAY_NAMES;
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly rows = signal<EditableSlot[]>([]);

  readonly activeDaysCount = computed(() => new Set(this.rows().map((r) => r.dayOfWeek)).size);

  ngOnInit(): void {
    this.clinicApi.getDoctorAvailability().subscribe({
      next: (items) => {
        this.rows.set(
          items.map((item) => ({
            id: item.id,
            dayOfWeek: item.dayOfWeek,
            startTime: item.startTime?.slice(0, 5) || '09:00',
            endTime: item.endTime?.slice(0, 5) || '17:00',
          })),
        );
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message || 'تعذر تحميل أوقات العمل');
        this.loading.set(false);
      },
    });
  }

  addRow(): void {
    this.rows.update((list) => [
      ...list,
      { dayOfWeek: 0, startTime: '09:00', endTime: '17:00' },
    ]);
  }

  removeRow(index: number): void {
    this.rows.update((list) => list.filter((_, i) => i !== index));
  }

  saveWeek(): void {
    const days: DoctorAvailabilityWeekItem[] = this.rows()
      .filter((r) => r.startTime && r.endTime)
      .map((r) => ({
        id: r.id ?? null,
        dayOfWeek: Number(r.dayOfWeek),
        startTime: r.startTime.length === 5 ? `${r.startTime}:00` : r.startTime,
        endTime: r.endTime.length === 5 ? `${r.endTime}:00` : r.endTime,
        slotDurationMinutes: 30,
      }));

    this.saving.set(true);
    this.clinicApi.saveDoctorAvailabilityWeek({ days }).subscribe({
      next: () => {
        this.saving.set(false);
        this.modalService.success('تم حفظ أوقات عمل الأطباء بنجاح.');
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.modalService.error(err.message || 'تعذر حفظ أوقات العمل.');
      },
    });
  }
}
