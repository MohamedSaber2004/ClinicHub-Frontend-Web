import { Component, OnInit, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { StaffDoctorScheduleDto, StaffScheduleAppointmentDto } from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { SkeletonComponent } from '../../../shared/components';
import {
  formatDate,
  formatTime,
  normalizeStatusKey,
  staffStatusClass,
  staffStatusLabel,
} from '../staff-helpers';

@Component({
  selector: 'app-staff-doctor-schedule',
  standalone: true,
  imports: [RouterLink, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-calendar-week"></i>
          </span>
          جدول مواعيد الطبيب
        </h2>
      </div>
      <div class="page-header-actions">
        <a class="btn btn-secondary btn-sm" routerLink="/staff/appointments">
          <i class="bi bi-list-ul"></i>
          كل المواعيد
        </a>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">
        <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
      </div>
    }

    <div class="table-card ds-table-card ds-schedule-card">
      <div class="table-card-header">
        <h3 class="table-card-title">
          <span class="subtitle-icon"><i class="bi bi-calendar3"></i></span>
          <span>{{ title() }}</span>
        </h3>
      </div>
      <div class="table-responsive">
        <table class="custom-table ds-table ds-schedule-table">
          <thead>
            <tr>
              <th>المريض</th>
              <th>التاريخ</th>
              <th>الوقت</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="4" class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="4" ariaLabel="جاري تحميل البيانات..." /></td>
              </tr>
            } @else if (appointments().length === 0) {
              <tr>
                <td colspan="4" class="table-empty">لا توجد مواعيد لهذا الطبيب اليوم</td>
              </tr>
            } @else {
              @for (app of appointments(); track app.id) {
                <tr>
                  <td>{{ app.patientName || 'مريض' }}</td>
                  <td class="tabular">{{ fmtDate(scheduleDate()) }}</td>
                  <td class="tabular">{{ fmtTime(app.startTime) }}</td>
                  <td class="ds-status-cell">
                    <span class="badge badge--dot" [class]="statusClass(app.status)">
                      {{ statusLabel(app.status) }}
                    </span>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class StaffDoctorScheduleComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly title = signal('مواعيد اليوم');
  readonly scheduleDate = signal('');
  readonly appointments = signal<StaffScheduleAppointmentDto[]>([]);

  readonly fmtDate = formatDate;
  readonly fmtTime = formatTime;

  ngOnInit(): void {
    const doctorId = this.route.snapshot.paramMap.get('doctorId') ?? '';
    if (!doctorId) {
      this.errorMessage.set('معرّف الطبيب غير صالح');
      this.loading.set(false);
      return;
    }

    this.http.get<unknown>(ApiRoutes.staffDashboard.doctorSchedule(doctorId)).subscribe({
      next: (res) => {
        const data = this.unwrap<StaffDoctorScheduleDto>(res);
        const rec = (data ?? {}) as Record<string, unknown>;
        const doctorObj = rec['doctor'] as Record<string, unknown> | undefined;
        const name = (data?.doctorName || (doctorObj?.['name'] as string) || '').trim();
        if (name) this.title.set(`مواعيد ${name}`);
        this.scheduleDate.set(data?.date ?? '');
        this.appointments.set(data?.appointments ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل جدول الطبيب'));
        this.loading.set(false);
      },
    });
  }

  statusLabel(raw: number | string | null | undefined): string {
    return staffStatusLabel(normalizeStatusKey(raw));
  }

  statusClass(raw: number | string | null | undefined): string {
    return staffStatusClass(normalizeStatusKey(raw));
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
