import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { DoctorPatientDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ClinicApiService } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-doctor-patients',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PaginationComponent, SkeletonComponent],
  template: `
    <div class="page-header cm-page-head">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-people"></i>
          </span>
          مرضى العيادة
        </h2>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger">{{ errorMessage() }}</div>
    }

    <div class="table-card cm-list-card">
      <div class="table-card-header cm-ledger-head">
        <h3 class="table-card-title">قائمة المرضى</h3>
      </div>

      <form [formGroup]="filterForm" (ngSubmit)="applySearch()" class="filter-bar table-filter-bar cm-list-toolbar">
        <input
          type="text"
          formControlName="searchTerm"
          aria-label="بحث عن مريض"
          class="form-input"
          placeholder="بحث بالاسم أو الهاتف..."
        />
        <button type="submit" class="btn btn-primary btn-sm">بحث</button>
        <button type="button" class="btn btn-outline-secondary btn-sm" (click)="clearSearch()">مسح</button>
      </form>

      <div class="table-responsive">
        <table class="custom-table cm-ledger">
          <thead>
            <tr>
              <th>المريض</th>
              <th>العمر / الجنس</th>
              <th>عدد الزيارات</th>
              <th>آخر زيارة</th>
              <th>الإجراء</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr>
                <td colspan="5" class="p-3"><app-skeleton variant="table" [rows]="5" [columns]="5" ariaLabel="جاري تحميل قائمة المرضى..." /></td>
              </tr>
            } @else if (patients().length === 0) {
              <tr>
                <td colspan="5" class="table-empty cm-empty-row">لا يوجد مرضى مطابقون للبحث</td>
              </tr>
            } @else {
              @for (p of patients(); track patientKey(p)) {
                <tr>
                  <td>
                    <div class="table-user cm-user-cell">
                      <span class="table-avatar">{{ initial(p.fullName) }}</span>
                      <span class="table-user-name">{{ p.fullName }}</span>
                    </div>
                  </td>
                  <td class="cm-money">{{ ageLabel(p.age) }} / {{ genderLabel(p.gender) }}</td>
                  <td><span class="badge badge-info cm-money">{{ p.totalVisits ?? 0 }}</span></td>
                  <td class="cm-money">{{ lastVisitLabel(p.lastVisitDate) }}</td>
                  <td>
                    <a
                      class="btn btn-sm btn-outline-primary"
                      [routerLink]="['/clinic/doctor-patient-history', patientKey(p)]"
                      [queryParams]="{ name: p.fullName }"
                    >
                      <i class="bi bi-clock-history"></i> عرض التاريخ
                    </a>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <app-pagination
        [totalCount]="totalCount()"
        [pageNumber]="pageNumber()"
        [pageSize]="pageSize()"
        [totalPages]="totalPages()"
        (pageChange)="onPageChange($event)"
      />
    </div>
  `,
})
export class ClinicDoctorPatientsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clinicApi = inject(ClinicApiService);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly patients = signal<DoctorPatientDto[]>([]);

  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);

  readonly filterForm = this.fb.nonNullable.group({ searchTerm: [''] });

  ngOnInit(): void {
    this.loadPatients();
  }

  loadPatients(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const searchTerm = this.filterForm.getRawValue().searchTerm.trim();
    this.clinicApi.getDoctorPatients(this.pageNumber(), this.pageSize(), searchTerm).subscribe({
      next: (res) => {
        this.patients.set(res.items);
        this.totalCount.set(res.totalCount);
        this.totalPages.set(res.totalPages);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message || 'تعذر تحميل قائمة المرضى');
        this.loading.set(false);
      },
    });
  }

  applySearch(): void {
    this.pageNumber.set(1);
    this.loadPatients();
  }

  clearSearch(): void {
    this.filterForm.reset({ searchTerm: '' });
    this.pageNumber.set(1);
    this.loadPatients();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadPatients();
  }

  patientKey(p: DoctorPatientDto): string {
    const rec = p as Record<string, unknown>;
    return String(p.patientId || rec['userId'] || p.id || '');
  }

  genderLabel(g: number | null | undefined): string {
    return g === 1 ? 'ذكر' : g === 2 ? 'أنثى' : g === 3 ? 'آخر' : 'غير محدد';
  }

  ageLabel(age: number | null | undefined): string {
    return age !== null && age !== undefined ? `${age} سنة` : 'غير محدد';
  }

  lastVisitLabel(date: string | null | undefined): string {
    if (!date) return '—';
    const year = Number(date.slice(0, 4));
    return year > 2000 ? date.slice(0, 10) : '—';
  }

  initial(name: string | null | undefined): string {
    const t = (name ?? '').trim();
    return t ? t.charAt(0) : 'م';
  }
}
