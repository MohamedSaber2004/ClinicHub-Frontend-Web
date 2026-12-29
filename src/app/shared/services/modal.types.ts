export interface ConfirmModalState {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
}

export interface StatusModalState {
  visible: boolean;
  title: string;
  message: string;
  messages: string[];
}
