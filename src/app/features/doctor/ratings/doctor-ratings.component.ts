import { Component, OnInit, inject, signal, ViewEncapsulation } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiRoutes } from '../../../core/constants/api-routes';
import { extractApiErrorMessage } from '../../../core/utils';
import { SkeletonComponent, StarRatingComponent } from '../../../shared/components';
import { dateOnly, nameInitial } from '../doctor-helpers';

interface RatingItem {
  id?: string;
  userName?: string | null;
  value: number;
  review?: string | null;
  createdAt?: string | null;
}

@Component({
  selector: 'app-doctor-ratings',
  standalone: true,
  imports: [StarRatingComponent, SkeletonComponent],
  styleUrls: ['../../../../styles/pages/doctor-staff.css'],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="page-header">
      <div>
        <h2 class="page-title">
          <span class="page-title-icon">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none">
              <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" stroke="currentColor" stroke-width="2" />
            </svg>
          </span>
          التقييمات
        </h2>
      </div>
      <div class="page-header-actions">
        <span class="badge badge-primary">{{ totalRatings() }} تقييم</span>
      </div>
    </div>

    @if (errorMessage()) {
      <div class="alert alert-danger" role="alert">
        <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
      </div>
    }

    <div class="surface ds-panel ds-ratings">
      <div class="section-head ds-assess-panel-head">
        <h5 class="section-head-title ds-panel-title">
          <i class="bi bi-star-fill"></i>
          تقييم الطبيب
        </h5>
      </div>

      @if (loading()) {
        <div class="p-3"><app-skeleton variant="list" [count]="4" ariaLabel="جاري تحميل التقييمات..." /></div>
      } @else if (ratings().length === 0 && !errorMessage()) {
        <div class="empty-state">
          <div class="icon-wrapper icon-wrapper--amber">
            <i class="bi bi-star"></i>
          </div>
          <p>لا توجد تقييمات بعد.</p>
        </div>
      } @else if (ratings().length > 0) {
        <div class="ds-ratings-summary">
          <div class="ds-ratings-score rhc-score">
            <span class="ds-ratings-number rhc-number">{{ averageRating().toFixed(1) }}</span>
            <app-star-rating [value]="averageRating()" [size]="18" />
          </div>
        </div>
        <div class="ds-rating-list ratings-list">
          @for (r of ratings(); track r.id ?? $index) {
            <div class="rating-full-card ds-rating-card lift">
              <div class="rfc-avatar ds-rating-avatar">{{ initial(r.userName) }}</div>
              <div class="rfc-content ds-rating-body">
                <div class="rfc-header ds-rating-head">
                  <span class="rfc-name ds-rating-name">{{ r.userName || 'مريض' }}</span>
                  <span class="rfc-date ds-rating-date tabular">{{ fmtDate(r.createdAt) }}</span>
                </div>
                <app-star-rating [value]="r.value" [size]="14" />
                @if (r.review) {
                  <p class="rfc-comment ds-rating-comment">{{ r.review }}</p>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class DoctorRatingsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly ratings = signal<RatingItem[]>([]);
  readonly averageRating = signal(0);
  readonly totalRatings = signal(0);

  readonly initial = nameInitial;
  readonly fmtDate = dateOnly;

  ngOnInit(): void {
    const doctorId = this.auth.doctorId();
    if (doctorId) {
      this.fetchRatings(doctorId);
    } else {
      this.http.get<unknown>(ApiRoutes.doctors.getMyProfile).subscribe({
        next: (res) => {
          const data = this.unwrap<{ id?: string }>(res);
          if (data?.id) {
            this.fetchRatings(data.id);
          } else {
            this.loading.set(false);
          }
        },
        error: () => {
          this.errorMessage.set('تعذر تحديد بيانات الطبيب لجلب التقييمات');
          this.loading.set(false);
        },
      });
    }
  }

  private fetchRatings(doctorId: string): void {
    this.loading.set(true);
    this.http.get<unknown>(ApiRoutes.ratings.doctorRatings(doctorId)).subscribe({
      next: (res) => {
        const data = this.unwrap<{
          ratings?: RatingItem[];
          items?: RatingItem[];
          averageRating?: number;
          totalRatings?: number;
          totalCount?: number;
        } | RatingItem[]>(res);

        const list = Array.isArray(data) ? data : (data?.ratings ?? data?.items ?? []);
        this.ratings.set(list);
        const total = Array.isArray(data) ? list.length : (data?.totalRatings ?? data?.totalCount ?? list.length);
        this.totalRatings.set(total);

        if (!Array.isArray(data) && typeof data?.averageRating === 'number') {
          this.averageRating.set(data.averageRating);
        } else if (list.length > 0) {
          const avg = list.reduce((sum, r) => sum + (Number(r.value) || 0), 0) / list.length;
          this.averageRating.set(avg);
        } else {
          this.averageRating.set(0);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err?.error, 'تعذر تحميل التقييمات'));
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
