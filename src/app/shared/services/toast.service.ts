import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  message: string;
  duration: number;
  hiding: boolean;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<ToastItem[]>([]);

  private nextId = 1;
  private timers = new Map<number, ReturnType<typeof setTimeout>>();

  show(message: string, type: ToastType = 'info', duration?: number): number {
    const id = this.nextId++;
    const resolvedDuration = duration ?? (type === 'error' ? 6000 : 4000);
    const title = this.defaultTitle(type);

    this.toasts.update((list) => [
      ...list,
      { id, type, title, message, duration: resolvedDuration, hiding: false },
    ]);

    const timer = setTimeout(() => this.dismiss(id), resolvedDuration);
    this.timers.set(id, timer);
    return id;
  }

  success(message: string, duration?: number): number {
    return this.show(message, 'success', duration);
  }

  error(message: string, duration?: number): number {
    return this.show(message, 'error', duration);
  }

  info(message: string, duration?: number): number {
    return this.show(message, 'info', duration);
  }

  warning(message: string, duration?: number): number {
    return this.show(message, 'warning', duration);
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }

    this.toasts.update((list) =>
      list.map((t) => (t.id === id ? { ...t, hiding: true } : t)),
    );

    setTimeout(() => {
      this.toasts.update((list) => list.filter((t) => t.id !== id));
    }, 350);
  }

  clear(): void {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
    this.toasts.set([]);
  }

  private defaultTitle(type: ToastType): string {
    switch (type) {
      case 'success':
        return 'تم بنجاح';
      case 'error':
        return 'خطأ';
      case 'warning':
        return 'تحذير';
      default:
        return 'تنبيه';
    }
  }
}
