import { Component, inject } from '@angular/core';
import { LoadingService } from '../../services/loading.service';

@Component({
  selector: 'app-loading-overlay',
  standalone: true,
  template: `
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
  `,
})
export class LoadingOverlayComponent {
  readonly loadingService = inject(LoadingService);
}
