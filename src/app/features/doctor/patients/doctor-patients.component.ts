import { Component, OnInit, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type { DoctorPatientDto, PagginatedResult } from '../../../core/models';
import { extractApiErrorMessage } from '../../../core/utils';
import { PaginationComponent, SkeletonComponent } from '../../../shared/components';
import { dateOnly, genderLabel, nameInitial } from '../doctor-helpers';

@Component({
  selector: 'app-doctor-patients',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, PaginationComponent, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-people"></i>
          </span>
          مرضاي
        </h2>
      </div>
      <div class="page-header-actions">
        <a class="btn btn-secondary btn-sm" routerLink="/doctor/appointments">
          <i class="bi bi-calendar3"></i>
          مواعيدي
        </a>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">
        <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
      </div>
    }

    <div class="table-card ds-table-card">
      <div class="table-card-header">
        <h3 class="table-card-title">قائمة المرضى</h3>
      </div>

      <form [formGroup]="searchForm" (ngSubmit)="applySearch()" class="filter-bar table-filter-bar ds-filter">
        <div class="form-field ds-filter-search">
          <span class="form-field-icon">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2" />
              <path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </span>
          <input
            type="text"
            formControlName="searchTerm"
            aria-label="بحث عن مريض"
            class="form-input"
            placeholder="بحث بالاسم أو الهاتف..."
          />
        </div>
        <button type="submit" class="btn btn-primary btn-sm">بحث</button>
        <button type="button" class="btn btn-ghost btn-sm" (click)="clearSearch()">مسح</button>
      </form>

      <div class="table-responsive">
        <table class="custom-table ds-table">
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
                <td colspan="5" class="table-empty">لا يوجد مرضى مطابقون للبحث</td>
              </tr>
            } @else {
              @for (p of patients(); track patientRouteId(p)) {
                <tr>
                  <td>
                    <div class="ds-patient">
                      <span class="avatar">{{ initial(p.fullName) }}</span>
                      <span class="ds-patient-meta">
                        <span class="ds-patient-name">{{ p.fullName }}</span>
                        @if (p.phoneNumber) {
                          <span class="ds-patient-phone">{{ p.phoneNumber }}</span>
                        }
                      </span>
                    </div>
                  </td>
                  <td>{{ ageLabel(p.age) }} / {{ gender(p.gender) }}</td>
                  <td><span class="badge badge-info tabular">{{ p.totalVisits ?? 0 }}</span></td>
                  <td class="tabular">{{ fmtLastVisit(p.lastVisitDate) }}</td>
                  <td>
                    <div class="table-actions">
                      <a
                        class="btn btn-sm ds-action ds-action--neutral"
                        [routerLink]="['/doctor/patients', patientRouteId(p), 'history']"
                        [queryParams]="{ name: p.fullName }"
                      >
                        <i class="bi bi-clock-history"></i> عرض التاريخ
                      </a>
                    </div>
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
export class DoctorPatientsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly patients = signal<DoctorPatientDto[]>([]);
  readonly totalCount = signal(0);
  readonly totalPages = signal(0);
  readonly pageNumber = signal(1);
  readonly pageSize = signal(20);

  readonly searchForm = this.fb.nonNullable.group({
    searchTerm: [''],
  });

  readonly initial = nameInitial;
  readonly gender = genderLabel;

  ngOnInit(): void {
    this.loadPatients();
  }

  patientRouteId(p: DoctorPatientDto): string {
    const userId = p['userId'];
    if (typeof userId === 'string' && userId.trim()) return userId;
    return p.patientId || p.id;
  }

  ageLabel(age: number | null | undefined): string {
    return age !== null && age !== undefined ? `${age} سنة` : 'غير محدد';
  }

  fmtLastVisit(d: string | null | undefined): string {
    if (!d) return '—';
    const year = Number(d.slice(0, 4));
    if (Number.isNaN(year) || year <= 2000) return '—';
    return dateOnly(d);
  }

  applySearch(): void {
    this.pageNumber.set(1);
    this.loadPatients();
  }

  clearSearch(): void {
    this.searchForm.reset({ searchTerm: '' });
    this.pageNumber.set(1);
    this.loadPatients();
  }

  onPageChange(page: number): void {
    this.pageNumber.set(page);
    this.loadPatients();
  }

  loadPatients(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    const searchTerm = this.searchForm.getRawValue().searchTerm.trim();
    let params = new HttpParams()
      .set('pageNumber', String(this.pageNumber()))
      .set('pageSize', String(this.pageSize()));
    if (searchTerm) params = params.set('searchTerm', searchTerm);

    this.http.get<unknown>(ApiRoutes.doctorDashboard.patients, { params }).subscribe({
      next: (res) => {
        const raw = this.unwrap<PagginatedResult<DoctorPatientDto> | DoctorPatientDto[]>(res);
        if (Array.isArray(raw)) {
          this.patients.set(raw);
          this.totalCount.set(raw.length);
          this.totalPages.set(1);
        } else {
          const items = raw?.items ?? [];
          this.patients.set(items);
          this.totalCount.set(raw?.totalCount ?? items.length);
          this.totalPages.set(raw?.totalPages ?? Math.ceil((raw?.totalCount ?? items.length) / this.pageSize()));
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل قائمة المرضى'));
        this.loading.set(false);
      },
    });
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
