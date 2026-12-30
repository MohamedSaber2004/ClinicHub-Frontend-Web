import { Component, computed, input } from '@angular/core';

export type SkeletonVariant =
  | 'text'
  | 'card'
  | 'table'
  | 'list'
  | 'avatar'
  | 'stats'
  | 'dashboard'
  | 'profile'
  | 'detail';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  template: `
    <div
      class="sk-wrap"
      [class]="'sk-wrap sk-variant-' + variant()"
      role="status"
      aria-live="polite"
      aria-busy="true"
      [attr.aria-label]="ariaLabel()"
    >
      <span class="sk-sr-only">{{ ariaLabel() }}</span>

      @switch (variant()) {
        @case ('text') {
          <div class="sk-text-stack" aria-hidden="true">
            @for (i of lineItems(); track i; let last = $last) {
              <div class="sk-bone sk-line" [class.sk-line--short]="last && lineItems().length > 1"></div>
            }
          </div>
        }

        @case ('avatar') {
          <div
            class="sk-bone sk-avatar"
            [style.width.px]="avatarSizePx()"
            [style.height.px]="avatarSizePx()"
            aria-hidden="true"
          ></div>
        }

        @case ('table') {
          <div class="sk-table" aria-hidden="true">
            <div class="sk-table-head">
              @for (c of colItems(); track c) {
                <div class="sk-bone sk-line sk-line--head"></div>
              }
            </div>
            @for (r of rowItems(); track r) {
              <div class="sk-table-row">
                @for (c of colItems(); track c; let first = $first) {
                  <div class="sk-bone sk-line" [class.sk-line--primary]="first"></div>
                }
              </div>
            }
          </div>
        }

        @case ('card') {
          <div class="sk-card-grid" aria-hidden="true">
            @for (i of countItems(); track i) {
              <div class="sk-card">
                <div class="sk-card-header">
                  <div class="sk-bone sk-avatar sk-avatar--sm"></div>
                  <div class="sk-card-title-group">
                    <div class="sk-bone sk-line sk-line--md"></div>
                    <div class="sk-bone sk-line sk-line--xs"></div>
                  </div>
                </div>
                <div class="sk-bone sk-line"></div>
                <div class="sk-bone sk-line sk-line--short"></div>
              </div>
            }
          </div>
        }

        @case ('list') {
          <div class="sk-list" aria-hidden="true">
            @for (i of countItems(); track i) {
              <div class="sk-list-item">
                <div class="sk-bone sk-avatar sk-avatar--sm"></div>
                <div class="sk-list-body">
                  <div class="sk-bone sk-line sk-line--md"></div>
                  <div class="sk-bone sk-line sk-line--xs"></div>
                </div>
                <div class="sk-bone sk-pill"></div>
              </div>
            }
          </div>
        }

        @case ('stats') {
          <div class="sk-stats-grid" aria-hidden="true">
            @for (i of countItems(); track i) {
              <div class="sk-stat-card">
                <div class="sk-stat-top">
                  <div class="sk-bone sk-line sk-line--xs"></div>
                  <div class="sk-bone sk-icon-box"></div>
                </div>
                <div class="sk-bone sk-stat-value"></div>
                <div class="sk-bone sk-line sk-line--xs"></div>
              </div>
            }
          </div>
        }

        @case ('dashboard') {
          <div class="sk-dashboard" aria-hidden="true">
            <div class="sk-stats-grid">
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="sk-stat-card">
                  <div class="sk-stat-top">
                    <div class="sk-bone sk-line sk-line--xs"></div>
                    <div class="sk-bone sk-icon-box"></div>
                  </div>
                  <div class="sk-bone sk-stat-value"></div>
                  <div class="sk-bone sk-line sk-line--xs"></div>
                </div>
              }
            </div>
            <div class="sk-dash-panels">
              <div class="sk-card sk-dash-main">
                <div class="sk-bone sk-line sk-line--md"></div>
                <div class="sk-bone sk-chart-area"></div>
              </div>
              <div class="sk-card sk-dash-side">
                <div class="sk-bone sk-line sk-line--md"></div>
                @for (i of [1, 2, 3, 4]; track i) {
                  <div class="sk-list-item sk-list-item--compact">
                    <div class="sk-bone sk-avatar sk-avatar--xs"></div>
                    <div class="sk-list-body">
                      <div class="sk-bone sk-line"></div>
                      <div class="sk-bone sk-line sk-line--xs"></div>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>
        }

        @case ('profile') {
          <div class="sk-card sk-profile" aria-hidden="true">
            <div class="sk-profile-head">
              <div class="sk-bone sk-avatar sk-avatar--lg"></div>
              <div class="sk-card-title-group">
                <div class="sk-bone sk-line sk-line--lg"></div>
                <div class="sk-bone sk-line sk-line--sm"></div>
              </div>
            </div>
            <div class="sk-profile-fields">
              @for (i of [1, 2, 3, 4]; track i) {
                <div class="sk-field">
                  <div class="sk-bone sk-line sk-line--xs"></div>
                  <div class="sk-bone sk-input"></div>
                </div>
              }
            </div>
          </div>
        }

        @case ('detail') {
          <div class="sk-detail" aria-hidden="true">
            <div class="sk-card sk-detail-head">
              <div class="sk-bone sk-line sk-line--lg"></div>
              <div class="sk-bone sk-line sk-line--sm"></div>
            </div>
            <div class="sk-card">
              <div class="sk-text-stack">
                <div class="sk-bone sk-line"></div>
                <div class="sk-bone sk-line"></div>
                <div class="sk-bone sk-line sk-line--short"></div>
              </div>
            </div>
          </div>
        }
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    .sk-wrap {
      width: 100%;
    }

    .sk-sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    .sk-bone {
      background: var(
        --grad-skeleton,
        linear-gradient(
          90deg,
          rgba(22, 36, 31, 0.05) 25%,
          rgba(22, 36, 31, 0.11) 37%,
          rgba(22, 36, 31, 0.05) 63%
        )
      );
      background-size: 400% 100%;
      animation: sk-shimmer 1.4s ease-in-out infinite;
      border-radius: var(--radius-sm, 6px);
    }

    @keyframes sk-shimmer {
      0% {
        background-position: 100% 50%;
      }
      100% {
        background-position: 0% 50%;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .sk-bone {
        animation: none;
        background: rgba(22, 36, 31, 0.07);
      }
    }

    .sk-line {
      height: 12px;
      width: 100%;
      border-radius: 6px;
    }

    .sk-line--head {
      height: 10px;
      width: 72%;
      opacity: 0.85;
    }

    .sk-line--primary {
      width: 85%;
    }

    .sk-line--short {
      width: 62%;
    }

    .sk-line--xs {
      width: 44%;
      height: 10px;
    }

    .sk-line--sm {
      width: 55%;
    }

    .sk-line--md {
      width: 70%;
      height: 14px;
    }

    .sk-line--lg {
      width: 48%;
      height: 18px;
    }

    .sk-text-stack {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .sk-avatar {
      border-radius: 50%;
      flex-shrink: 0;
    }

    .sk-avatar--xs {
      width: 32px;
      height: 32px;
    }

    .sk-avatar--sm {
      width: 40px;
      height: 40px;
    }

    .sk-avatar--lg {
      width: 72px;
      height: 72px;
    }

    .sk-pill {
      width: 64px;
      height: 24px;
      border-radius: 999px;
      flex-shrink: 0;
    }

    .sk-icon-box {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-md, 10px);
      flex-shrink: 0;
    }

    .sk-card {
      background: var(--clr-surface, #fff);
      border: 1px solid var(--clr-border-subtle, #e9efec);
      border-radius: var(--radius-lg, 14px);
      padding: 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .sk-card-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 1rem;
    }

    .sk-card-header {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .sk-card-title-group {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }

    .sk-table {
      width: 100%;
      display: flex;
      flex-direction: column;
    }

    .sk-table-head,
    .sk-table-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
      gap: 1rem;
      align-items: center;
      padding: 0.9rem 1rem;
    }

    .sk-table-head {
      background: var(--clr-table-header, #f2f5f3);
      border-radius: var(--radius-sm, 6px) var(--radius-sm, 6px) 0 0;
    }

    .sk-table-row {
      border-bottom: 1px solid var(--clr-border-subtle, #e9efec);
    }

    .sk-table-row:last-child {
      border-bottom: none;
    }

    .sk-list {
      display: flex;
      flex-direction: column;
    }

    .sk-list-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 0.85rem 0.25rem;
      border-bottom: 1px solid var(--clr-border-subtle, #e9efec);
    }

    .sk-list-item:last-child {
      border-bottom: none;
    }

    .sk-list-item--compact {
      padding: 0.6rem 0;
    }

    .sk-list-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 7px;
      min-width: 0;
    }

    .sk-stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 1rem;
    }

    .sk-stat-card {
      background: var(--clr-surface, #fff);
      border: 1px solid var(--clr-border-subtle, #e9efec);
      border-radius: var(--radius-lg, 14px);
      padding: 1.1rem;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .sk-stat-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .sk-stat-value {
      height: 28px;
      width: 48%;
      border-radius: 6px;
    }

    .sk-dashboard {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }

    .sk-dash-panels {
      display: grid;
      grid-template-columns: 1.65fr 1fr;
      gap: 1rem;
    }

    .sk-chart-area {
      height: 220px;
      width: 100%;
      border-radius: var(--radius-md, 10px);
    }

    .sk-profile-head {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .sk-profile-fields {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
      margin-top: 0.5rem;
    }

    .sk-field {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .sk-input {
      height: 40px;
      width: 100%;
      border-radius: var(--radius-md, 8px);
    }

    .sk-detail {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    @media (max-width: 900px) {
      .sk-dash-panels {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class SkeletonComponent {
  readonly variant = input<SkeletonVariant>('text');
  readonly lines = input<number>(3);
  readonly rows = input<number>(5);
  readonly columns = input<number>(4);
  readonly count = input<number>(3);
  readonly size = input<'sm' | 'md' | 'lg' | number>('md');
  readonly ariaLabel = input<string>('جاري التحميل...');

  readonly lineItems = computed(() =>
    Array.from({ length: Math.max(1, this.lines()) }, (_, i) => i)
  );
  readonly rowItems = computed(() =>
    Array.from({ length: Math.max(1, this.rows()) }, (_, i) => i)
  );
  readonly colItems = computed(() =>
    Array.from({ length: Math.max(1, this.columns()) }, (_, i) => i)
  );
  readonly countItems = computed(() =>
    Array.from({ length: Math.max(1, this.count()) }, (_, i) => i)
  );

  readonly avatarSizePx = computed(() => {
    const s = this.size();
    if (typeof s === 'number') return s;
    if (s === 'sm') return 36;
    if (s === 'lg') return 72;
    return 48;
  });
}
