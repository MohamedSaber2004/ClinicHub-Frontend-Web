import { Component, HostListener, inject } from '@angular/core';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-error-modal',
  standalone: true,
  template: `
    @if (state().visible) {
      <div class="modal-backdrop fade show" (click)="close()"></div>
      <div
        class="modal fade show d-block"
        id="globalErrorModal"
        tabindex="-1"
        aria-modal="true"
        role="alertdialog"
        aria-labelledby="globalErrorTitle"
        (click)="onBackdropClick($event)"
      >
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content error-modal-content">
            <div class="modal-body error-modal-body">
              <div class="error-modal-icon-wrapper">
                <i class="bi bi-x-lg" aria-hidden="true"></i>
              </div>
              <h3 class="error-modal-title" id="globalErrorTitle">{{ state().title }}</h3>
              <div id="globalErrorMsg" class="error-modal-msg">
                @if (state().messages.length > 1) {
                  <ul class="text-end mb-0 pe-3">
                    @for (msg of state().messages; track msg) {
                      <li>{{ msg }}</li>
                    }
                  </ul>
                } @else {
                  {{ state().message }}
                }
              </div>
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
export class ErrorModalComponent {
  private readonly modalService = inject(ModalService);
  readonly state = this.modalService.errorState;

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
    this.modalService.dismissError();
  }
}
