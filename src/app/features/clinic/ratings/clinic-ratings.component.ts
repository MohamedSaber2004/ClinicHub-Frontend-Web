import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import type { RatingDto } from '../../../core/models';
import { SkeletonComponent } from '../../../shared/components';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';
import { ClinicApiService, type RatingsListResponse } from '../services/clinic-api.service';

@Component({
  selector: 'app-clinic-ratings',
  standalone: true,
  imports: [CommonModule, DatePipe, DecimalPipe, StarRatingComponent, SkeletonComponent],
  template: `
    <div class="co-page co-ratings">
      <div class="page-header co-page-head">
        <h2 class="page-title">
          <span class="page-title-icon">
            <i class="bi bi-star"></i>
          </span>
          التقييمات
        </h2>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">
          <i class="bi bi-exclamation-triangle-fill"></i> {{ errorMessage() }}
        </div>
      }

      @if (loading()) {
        <div class="co-doc">
          <div class="empty-state">
            <app-skeleton variant="list" [count]="4" ariaLabel="جاري تحميل التقييمات..." />
          </div>
        </div>
      } @else {
        <!-- Clinic Ratings -->
        <div class="co-doc lift">
          <div class="co-doc-head">
            <h3 class="co-doc-title">
              <i class="bi bi-building"></i>
              تقييم العيادة
            </h3>
            <span class="co-count">{{ clinicRatings().totalCount }} تقييم</span>
          </div>

          @if (clinicRatings().items.length === 0) {
            <div class="empty-state">
              <div class="icon-wrapper icon-wrapper--primary">
                <i class="bi bi-building"></i>
              </div>
              <p>لا توجد تقييمات للعيادة بعد.</p>
            </div>
          } @else {
            <div class="ratings-header-card ratings-header-card--inline co-score">
              <div class="rhc-score">
                <span class="rhc-number">{{ clinicRatings().averageRating | number: '1.1-1' }}</span>
                <app-star-rating [value]="clinicRatings().averageRating" [size]="18" />
              </div>
            </div>
            <div class="ratings-list">
              @for (r of clinicRatings().items; track r.id) {
                <div class="rating-full-card co-review">
                  <div class="rfc-avatar">{{ initial(r.userName) }}</div>
                  <div class="rfc-content">
                    <div class="rfc-header">
                      <span class="rfc-name">{{ r.userName || 'مريض' }}</span>
                      <span class="rfc-date tabular">{{ r.createdAt | date: 'yyyy-MM-dd' }}</span>
                    </div>
                    <app-star-rating [value]="r.value" [size]="14" />
                    @if (r.review) {
                      <p class="rfc-comment">{{ r.review }}</p>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Reception Ratings -->
        <div class="co-doc lift">
          <div class="co-doc-head">
            <h3 class="co-doc-title">
              <i class="bi bi-person-badge"></i>
              تقييم الاستقبال
            </h3>
            <span class="co-count">{{ receptionRatings().totalCount }} تقييم</span>
          </div>

          @if (receptionRatings().items.length === 0) {
            <div class="empty-state">
              <div class="icon-wrapper icon-wrapper--amber">
                <i class="bi bi-person-badge"></i>
              </div>
              <p>لا توجد تقييمات للاستقبال بعد.</p>
            </div>
          } @else {
            <div class="ratings-header-card ratings-header-card--inline co-score">
              <div class="rhc-score">
                <span class="rhc-number">{{ receptionRatings().averageRating | number: '1.1-1' }}</span>
                <app-star-rating [value]="receptionRatings().averageRating" [size]="18" />
              </div>
            </div>
            <div class="ratings-list">
              @for (r of receptionRatings().items; track r.id) {
                <div class="rating-full-card co-review">
                  <div class="rfc-avatar">{{ initial(r.userName) }}</div>
                  <div class="rfc-content">
                    <div class="rfc-header">
                      <span class="rfc-name">{{ r.userName || 'مريض' }}</span>
                      <span class="rfc-date tabular">{{ r.createdAt | date: 'yyyy-MM-dd' }}</span>
                    </div>
                    <app-star-rating [value]="r.value" [size]="14" />
                    @if (r.review) {
                      <p class="rfc-comment">{{ r.review }}</p>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Cleanliness Ratings -->
        <div class="co-doc lift">
          <div class="co-doc-head">
            <h3 class="co-doc-title">
              <i class="bi bi-brush"></i>
              نظافة المكان
            </h3>
            <span class="co-count">{{ cleanlinessRatings().totalCount }} تقييم</span>
          </div>

          @if (cleanlinessRatings().items.length === 0) {
            <div class="empty-state">
              <div class="icon-wrapper icon-wrapper--green">
                <i class="bi bi-brush"></i>
              </div>
              <p>لا توجد تقييمات لنظافة المكان بعد.</p>
            </div>
          } @else {
            <div class="ratings-header-card ratings-header-card--inline co-score">
              <div class="rhc-score">
                <span class="rhc-number">{{ cleanlinessRatings().averageRating | number: '1.1-1' }}</span>
                <app-star-rating [value]="cleanlinessRatings().averageRating" [size]="18" />
              </div>
            </div>
            <div class="ratings-list">
              @for (r of cleanlinessRatings().items; track r.id) {
                <div class="rating-full-card co-review">
                  <div class="rfc-avatar">{{ initial(r.userName) }}</div>
                  <div class="rfc-content">
                    <div class="rfc-header">
                      <span class="rfc-name">{{ r.userName || 'مريض' }}</span>
                      <span class="rfc-date tabular">{{ r.createdAt | date: 'yyyy-MM-dd' }}</span>
                    </div>
                    <app-star-rating [value]="r.value" [size]="14" />
                    @if (r.review) {
                      <p class="rfc-comment">{{ r.review }}</p>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class ClinicRatingsComponent implements OnInit {
  private readonly clinicApi = inject(ClinicApiService);
  private readonly authService = inject(AuthService);

  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly clinicRatings = signal<RatingsListResponse>({ items: [], averageRating: 0, totalCount: 0 });
  readonly receptionRatings = signal<RatingsListResponse>({ items: [], averageRating: 0, totalCount: 0 });
  readonly cleanlinessRatings = signal<RatingsListResponse>({ items: [], averageRating: 0, totalCount: 0 });

  ngOnInit(): void {
    const clinicId = this.authService.clinicId();
    if (!clinicId) {
      this.errorMessage.set('لم يتم العثور على معرف العيادة.');
      this.loading.set(false);
      return;
    }

    const empty: RatingsListResponse = { items: [] as RatingDto[], averageRating: 0, totalCount: 0 };

    forkJoin({
      clinic: this.clinicApi.getClinicRatings(clinicId).pipe(
        catchError((err: Error) => {
          this.errorMessage.set(err.message || 'تعذر تحميل التقييمات');
          return of(empty);
        }),
      ),
      reception: this.clinicApi.getReceptionRatings(clinicId).pipe(catchError(() => of(empty))),
      cleanliness: this.clinicApi.getCleanlinessRatings(clinicId).pipe(catchError(() => of(empty))),
    }).subscribe(({ clinic, reception, cleanliness }) => {
      this.clinicRatings.set(clinic);
      this.receptionRatings.set(reception);
      this.cleanlinessRatings.set(cleanliness);
      this.loading.set(false);
    });
  }

  initial(name: string | null | undefined): string {
    const trimmed = (name ?? '').trim();
    return trimmed ? trimmed.charAt(0) : 'م';
  }
}
