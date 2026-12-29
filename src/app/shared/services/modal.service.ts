import { Injectable, signal } from '@angular/core';
import { ConfirmModalState, StatusModalState } from './modal.types';

export interface ConfirmOptions {
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

@Injectable({ providedIn: 'root' })
export class ModalService {
  readonly confirmState = signal<ConfirmModalState>({
    visible: false,
    title: 'تأكيد',
    message: '',
    confirmLabel: 'تأكيد',
    cancelLabel: 'إلغاء',
  });

  readonly successState = signal<StatusModalState>({
    visible: false,
    title: 'تم بنجاح',
    message: '',
    messages: [],
  });

  readonly errorState = signal<StatusModalState>({
    visible: false,
    title: 'خطأ',
    message: '',
    messages: [],
  });

  private confirmResolver: ((confirmed: boolean) => void) | null = null;
  private confirmCallback: ((confirmed: true) => void) | null = null;

  /**
   * Opens the global confirmation modal.
   *
   * CRITICAL invariant (matches _ConfirmModal.cshtml fix):
   * - Resolves `true` / invokes `onConfirm(true)` ONLY on explicit Confirm click.
   * - Cancel button, ESC key, or backdrop click closes the modal and clears the
   *   callback without ever firing `onConfirm`.
   */
  confirm(
    message: string,
    optionsOrCallback?: ConfirmOptions | ((confirmed: true) => void),
  ): Promise<boolean> {
    this.clearPendingConfirm(false);

    const options: ConfirmOptions =
      typeof optionsOrCallback === 'function' ? {} : (optionsOrCallback ?? {});
    this.confirmCallback =
      typeof optionsOrCallback === 'function' ? optionsOrCallback : null;

    this.confirmState.set({
      visible: true,
      title: options.title ?? 'تأكيد',
      message,
      confirmLabel: options.confirmLabel ?? 'تأكيد',
      cancelLabel: options.cancelLabel ?? 'إلغاء',
    });

    return new Promise<boolean>((resolve) => {
      this.confirmResolver = resolve;
    });
  }

  /** Called ONLY when the user explicitly clicks the Confirm button. */
  acceptConfirm(): void {
    const callback = this.confirmCallback;
    const resolver = this.confirmResolver;
    this.confirmCallback = null;
    this.confirmResolver = null;
    this.confirmState.update((s) => ({ ...s, visible: false }));
    if (resolver) {
      resolver(true);
    }
    if (callback) {
      callback(true);
    }
  }

  /** Called on Cancel button, ESC key, or backdrop click. Never invokes callback. */
  dismissConfirm(): void {
    this.clearPendingConfirm(false);
    this.confirmState.update((s) => ({ ...s, visible: false }));
  }

  success(message: string, title = 'تم بنجاح'): void {
    if (this.errorState().visible) return;
    this.successState.set({
      visible: true,
      title,
      message,
      messages: [],
    });
  }

  dismissSuccess(): void {
    this.successState.update((s) => ({ ...s, visible: false }));
  }

  error(message: string, title = 'خطأ'): void {
    if (this.errorState().visible) return;
    this.dismissSuccess();
    this.errorState.set({
      visible: true,
      title,
      message,
      messages: [],
    });
  }

  errorList(messages: string[], title = 'خطأ'): void {
    if (this.errorState().visible) return;
    this.dismissSuccess();
    const cleaned = messages.filter((m) => Boolean(m && m.trim()));
    if (cleaned.length <= 1) {
      this.error(cleaned[0] ?? 'حدث خطأ غير متوقع', title);
      return;
    }
    this.errorState.set({
      visible: true,
      title,
      message: '',
      messages: cleaned,
    });
  }

  dismissError(): void {
    this.errorState.update((s) => ({ ...s, visible: false }));
  }

  closeAll(): void {
    this.dismissConfirm();
    this.dismissSuccess();
    this.dismissError();
  }

  private clearPendingConfirm(result: boolean): void {
    const resolver = this.confirmResolver;
    this.confirmCallback = null;
    this.confirmResolver = null;
    if (resolver) {
      resolver(result);
    }
  }
}
