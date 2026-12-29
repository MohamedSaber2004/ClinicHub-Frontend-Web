import { Component, HostListener, inject } from '@angular/core';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-success-modal',
  standalone: true,
  template: `
    @if (state().visible) {
      <div class="modal-backdrop fade show" (click)="close()"></div>
      <div
        class="modal fade show d-block"
        id="globalSuccessModal"
        tabindex="-1"
        aria-modal="true"
        role="dialog"
        aria-labelledby="globalSuccessTitle"
        (click)="onBackdropClick($event)"
      >
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content error-modal-content">
            <div class="modal-body error-modal-body">
              <div class="error-modal-icon-wrapper error-modal-icon-wrapper--success">
                <i class="bi bi-check2" aria-hidden="true"></i>
              </div>
              <h3 class="error-modal-title" id="globalSuccessTitle">{{ state().title }}</h3>
              <div id="globalSuccessMsg" class="error-modal-msg">{{ state().message }}</div>
              <div class="modal-actions">
                <button type="button" class="btn error-modal-btn" (click)="close()">حسناً</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class SuccessModalComponent {
  private readonly modalService = inject(ModalService);
  readonly state = this.modalService.successState;

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.state().visible) {
      this.close();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  close(): void {
    this.modalService.dismissSuccess();
  }
}
