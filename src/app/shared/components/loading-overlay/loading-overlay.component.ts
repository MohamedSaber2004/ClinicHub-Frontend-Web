import { Component, inject } from '@angular/core';
import { LoadingService } from '../../services/loading.service';

@Component({
  selector: 'app-loading-overlay',
  standalone: true,
  template: `
    <div
      id="globalLoadingOverlay"
      class="skeleton-loading-overlay loading-overlay"
      [class.loading-active]="loadingService.isLoading()"
      [attr.aria-hidden]="!loadingService.isLoading()"
      role="status"
    >
      <div class="skeleton-loading-card">
        <div class="skeleton-spinner-orbit">
          <div class="skeleton-spinner-ring">
            <svg class="skeleton-spinner-svg" viewBox="0 0 80 80" aria-hidden="true">
              <defs>
                <linearGradient id="skeletonSpinnerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#0D5F4E" />
                  <stop offset="65%" stop-color="#B78A3C" />
                  <stop offset="100%" stop-color="#0D5F4E" />
                </linearGradient>
              </defs>
              <circle class="skeleton-spinner-track" cx="40" cy="40" r="32" />
              <circle class="skeleton-spinner-arc" cx="40" cy="40" r="32" stroke="url(#skeletonSpinnerGrad)" />
              <circle class="skeleton-spinner-dot" cx="40" cy="8" r="4.5" />
            </svg>
          </div>
          <div class="skeleton-spinner-core">
            <div class="skeleton-pulse-ring"></div>
            <span class="skeleton-brand-mark">Doctory</span>
          </div>
        </div>

        <div class="skeleton-loading-preview" aria-hidden="true">
          <div class="skeleton-bar-shimmer skeleton-bar-shimmer--title"></div>
          <div class="skeleton-bar-shimmer skeleton-bar-shimmer--sub"></div>
        </div>

        <div class="skeleton-loading-status">
          <span class="skeleton-status-pulse"></span>
          <span class="skeleton-status-text" id="globalLoadingText">{{ loadingService.message() }}</span>
        </div>
      </div>

      <div
        id="globalApiSkeletonBar"
        class="api-skeleton-bar"
        [class.is-loading]="loadingService.isLoading() || loadingService.isFinishing()"
        [class.is-indeterminate]="loadingService.isLoading()"
        [class.is-finishing]="loadingService.isFinishing()"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-valuenow]="loadingService.progress()"
        aria-label="جاري تحميل البيانات..."
        [attr.aria-hidden]="!loadingService.isLoading()"
      >
        <div class="api-skeleton-bar__track">
          <div
            class="api-skeleton-bar__progress"
            id="globalApiSkeletonProgress"
            [style.width.%]="loadingService.progress()"
          >
            <div class="api-skeleton-bar__shimmer"></div>
          </div>
          <div class="api-skeleton-bar__glow" id="globalApiSkeletonGlow"></div>
        </div>
      </div>
    </div>
  `,
})
export class LoadingOverlayComponent {
  readonly loadingService = inject(LoadingService);
}
