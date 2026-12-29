import { Component, computed, input } from '@angular/core';

let nextStarClipId = 1;

@Component({
  selector: 'app-star-rating',
  standalone: true,
  template: `
    <div class="stars-inline" role="img" [attr.aria-label]="ariaLabel()">
      @for (_ of fullStars(); track $index) {
        <svg
          class="star-filled"
          [attr.width]="size()"
          [attr.height]="size()"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path [attr.d]="starPath" />
        </svg>
      }
      @if (hasHalf()) {
        <svg
          class="star-half"
          [attr.width]="size()"
          [attr.height]="size()"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <defs>
            <clipPath [attr.id]="clipId">
              <rect x="0" y="0" width="12" height="24" />
            </clipPath>
          </defs>
          <path class="star-empty" fill="currentColor" [attr.d]="starPath" />
          <path
            class="star-filled"
            fill="currentColor"
            [attr.clip-path]="'url(#' + clipId + ')'"
            [attr.d]="starPath"
          />
        </svg>
      }
      @for (_ of emptyStars(); track $index) {
        <svg
          class="star-empty"
          [attr.width]="size()"
          [attr.height]="size()"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path [attr.d]="starPath" />
        </svg>
      }
    </div>
  `,
})
export class StarRatingComponent {
  readonly value = input<number>(0);
  readonly size = input<number>(16);

  readonly starPath =
    'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z';
  readonly clipId = `starHalfClip${nextStarClipId++}`;

  readonly fullCount = computed(() => Math.min(Math.max(Math.floor(this.value()), 0), 5));
  readonly hasHalf = computed(() => {
    const full = this.fullCount();
    return this.value() - full >= 0.5 && full < 5;
  });
  readonly emptyCount = computed(() => Math.max(0, 5 - this.fullCount() - (this.hasHalf() ? 1 : 0)));

  readonly fullStars = computed(() => Array.from({ length: this.fullCount() }));
  readonly emptyStars = computed(() => Array.from({ length: this.emptyCount() }));

  readonly ariaLabel = computed(() => `${Number(this.value().toFixed(1))} من 5`);
}
