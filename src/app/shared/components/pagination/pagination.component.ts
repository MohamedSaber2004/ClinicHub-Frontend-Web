import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    @if (totalCount() > 0) {
      <nav class="pagination-nav" aria-label="التنقل بين الصفحات">
        <p class="pagination-summary">
          عرض <strong>{{ rangeStart() }}–{{ rangeEnd() }}</strong> من <strong>{{ totalCount() }}</strong>
          @if (computedTotalPages() > 1) {
            <span class="pagination-summary-dot" aria-hidden="true">·</span>
            <span class="pagination-summary-pages">الصفحة {{ safePage() }} من {{ computedTotalPages() }}</span>
          }
        </p>

        @if (computedTotalPages() > 1) {
          <ul class="pagination-list">
            @if (hasPrev()) {
              <li class="pagination-item">
                <button
                  type="button"
                  class="pagination-link pagination-link--nav"
                  aria-label="الصفحة السابقة"
                  (click)="goTo(safePage() - 1)"
                >
                  <i class="bi bi-chevron-right" aria-hidden="true"></i>
                  <span class="pagination-text">السابق</span>
                </button>
              </li>
            }

            @if (windowFrom() > 1) {
              <li class="pagination-item">
                <button
                  type="button"
                  class="pagination-link"
                  [class.pagination-link--active]="safePage() === 1"
                  [attr.aria-label]="'الصفحة 1 من ' + computedTotalPages()"
                  (click)="goTo(1)"
                >
                  1
                </button>
              </li>
            }

            @if (windowFrom() > 2) {
              <li class="pagination-item pagination-item--gap" aria-hidden="true">…</li>
            }

            @for (page of windowPages(); track page) {
              <li class="pagination-item">
                <button
                  type="button"
                  class="pagination-link"
                  [class.pagination-link--active]="page === safePage()"
                  [attr.aria-label]="'الصفحة ' + page + ' من ' + computedTotalPages()"
                  [attr.aria-current]="page === safePage() ? 'page' : null"
                  (click)="goTo(page)"
                >
                  {{ page }}
                </button>
              </li>
            }

            @if (windowTo() < computedTotalPages() - 1) {
              <li class="pagination-item pagination-item--gap" aria-hidden="true">…</li>
            }

            @if (windowTo() < computedTotalPages()) {
              <li class="pagination-item">
                <button
                  type="button"
                  class="pagination-link"
                  [class.pagination-link--active]="safePage() === computedTotalPages()"
                  [attr.aria-label]="'الصفحة ' + computedTotalPages() + ' من ' + computedTotalPages()"
                  (click)="goTo(computedTotalPages())"
                >
                  {{ computedTotalPages() }}
                </button>
              </li>
            }

            @if (hasNext()) {
              <li class="pagination-item">
                <button
                  type="button"
                  class="pagination-link pagination-link--nav"
                  aria-label="الصفحة التالية"
                  (click)="goTo(safePage() + 1)"
                >
                  <span class="pagination-text">التالي</span>
                  <i class="bi bi-chevron-left" aria-hidden="true"></i>
                </button>
              </li>
            }
          </ul>
        }
      </nav>
    }
  `,
})
export class PaginationComponent {
  readonly totalCount = input.required<number>();
  readonly pageNumber = input<number>(1);
  readonly pageSize = input<number>(20);
  readonly totalPages = input<number | null>(null);

  readonly pageChange = output<number>();

  readonly safePageSize = computed(() => Math.max(1, this.pageSize() || 20));
  readonly safePage = computed(() => Math.max(1, this.pageNumber() || 1));

  readonly computedTotalPages = computed(() => {
    const provided = this.totalPages();
    if (provided && provided > 0) return provided;
    return Math.ceil(this.totalCount() / this.safePageSize());
  });

  readonly hasPrev = computed(() => this.safePage() > 1);
  readonly hasNext = computed(() => this.safePage() < this.computedTotalPages());

  readonly rangeStart = computed(() => (this.safePage() - 1) * this.safePageSize() + 1);
  readonly rangeEnd = computed(() =>
    Math.min(this.safePage() * this.safePageSize(), this.totalCount()),
  );

  readonly windowFrom = computed(() => Math.max(1, this.safePage() - 2));
  readonly windowTo = computed(() => Math.min(this.computedTotalPages(), this.safePage() + 2));

  readonly windowPages = computed(() => {
    const pages: number[] = [];
    for (let i = this.windowFrom(); i <= this.windowTo(); i++) {
      pages.push(i);
    }
    return pages;
  });

  goTo(page: number): void {
    const max = this.computedTotalPages();
    if (page < 1 || page > max || page === this.safePage()) return;
    this.pageChange.emit(page);
  }
}
