import { Injectable, computed, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LoadingService {
  readonly activeCount = signal(0);
  readonly message = signal('جارٍ التحميل ومعالجة البيانات...');
  readonly progress = signal(0);
  readonly isFinishing = signal(false);

  readonly isLoading = computed(() => this.activeCount() > 0);

  private progressInterval: ReturnType<typeof setInterval> | null = null;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private safetyTimeout: ReturnType<typeof setTimeout> | null = null;
  private lastShowTime = 0;

  private readonly minDisplayMs = 450;
  private readonly maxDisplayMs = 14000;

  show(customMessage?: string): void {
    this.clearHideTimeout();
    this.lastShowTime = Date.now();
    this.activeCount.update((c) => c + 1);
    if (customMessage) {
      this.message.set(customMessage);
    }

    if (this.progress() === 0) {
      this.isFinishing.set(false);
      this.progress.set(25);
      this.startProgressTick();
    }

    this.restartSafetyTimeout();
  }

  hide(force = false): void {
    if (force) {
      this.activeCount.set(0);
      this.finishHide();
      return;
    }

    const next = Math.max(0, this.activeCount() - 1);
    this.activeCount.set(next);
    if (next > 0) return;

    const elapsed = Date.now() - this.lastShowTime;
    const remaining = Math.max(0, this.minDisplayMs - elapsed);
    this.clearHideTimeout();
    this.hideTimeout = setTimeout(() => {
      if (this.activeCount() === 0) {
        this.finishHide();
      }
    }, remaining);
  }

  reset(): void {
    this.hide(true);
    this.message.set('جارٍ التحميل ومعالجة البيانات...');
  }

  private finishHide(): void {
    this.clearProgressTick();
    this.clearSafetyTimeout();
    this.progress.set(100);
    this.isFinishing.set(true);
    setTimeout(() => {
      if (this.activeCount() === 0) {
        this.isFinishing.set(false);
        this.progress.set(0);
      }
    }, 200);
  }

  private startProgressTick(): void {
    this.clearProgressTick();
    this.progressInterval = setInterval(() => {
      const current = this.progress();
      if (current < 88) {
        this.progress.set(current + Math.max(0.5, (88 - current) * 0.12));
      }
    }, 160);
  }

  private restartSafetyTimeout(): void {
    this.clearSafetyTimeout();
    this.safetyTimeout = setTimeout(() => this.hide(true), this.maxDisplayMs);
  }

  private clearProgressTick(): void {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
  }

  private clearHideTimeout(): void {
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
  }

  private clearSafetyTimeout(): void {
    if (this.safetyTimeout) {
      clearTimeout(this.safetyTimeout);
      this.safetyTimeout = null;
    }
  }
}
