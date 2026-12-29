import { AfterViewInit, Directive, ElementRef, HostListener, inject, input } from '@angular/core';

export type FallbackType = 'avatar' | 'clinic';

const FALLBACK_PATHS: Record<FallbackType, string> = {
  avatar: '/img/avatar-placeholder.svg',
  clinic: '/img/clinic-placeholder.svg',
};

@Directive({
  selector: 'img[appFallback]',
  standalone: true,
})
export class ImageFallbackDirective implements AfterViewInit {
  readonly appFallback = input<FallbackType>('avatar');

  private readonly el = inject<ElementRef<HTMLImageElement>>(ElementRef);
  private applied = false;

  ngAfterViewInit(): void {
    const img = this.el.nativeElement;
    if (img.complete && img.naturalWidth === 0) {
      this.applyFallback();
    }
  }

  @HostListener('error')
  onError(): void {
    this.applyFallback();
  }

  private applyFallback(): void {
    if (this.applied) return;
    const img = this.el.nativeElement;
    const fallback = FALLBACK_PATHS[this.appFallback()] ?? FALLBACK_PATHS.avatar;
    this.applied = true;
    img.dataset['fallbackApplied'] = '1';
    img.classList.add('is-img-placeholder');
    img.src = fallback;
  }
}
