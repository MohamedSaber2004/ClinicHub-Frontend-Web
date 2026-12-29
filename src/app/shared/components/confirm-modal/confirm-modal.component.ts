import { Component, HostListener, inject } from '@angular/core';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  template: `
    @if (state().visible) {
      <div class="modal-backdrop fade show" (click)="onCancel()"></div>
      <div
        class="modal fade show d-block"
        id="globalConfirmModal"
        tabindex="-1"
        aria-modal="true"
        role="alertdialog"
        aria-labelledby="globalConfirmTitle"
        aria-describedby="globalConfirmMsg"
        (click)="onBackdropClick($event)"
      >
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content modal-content-custom">
            <div class="modal-body text-center">
              <div class="icon-wrapper icon-wrapper--amber modal-icon-circle">
                <i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
              </div>
              <h3 class="modal-heading" id="globalConfirmTitle">{{ state().title }}</h3>
              <div id="globalConfirmMsg" class="modal-copy">{{ state().message }}</div>
              <div class="modal-actions">
                <button
                  type="button"
                  class="btn btn-ghost"
                  id="confirmModalCancelBtn"
                  (click)="onCancel()"
                >
                  {{ state().cancelLabel }}
                </button>
                <button
                  type="button"
                  class="btn btn-primary"
                  id="confirmModalConfirmBtn"
                  (click)="onConfirm()"
                >
                  <i class="bi bi-check2" aria-hidden="true"></i>
                  {{ state().confirmLabel }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmModalComponent {
  private readonly modalService = inject(ModalService);
  readonly state = this.modalService.confirmState;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.state().visible) {
      this.onCancel();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onCancel();
    }
  }

  onConfirm(): void {
    this.modalService.acceptConfirm();
  }

  onCancel(): void {
    this.modalService.dismissConfirm();
  }
}
