/**
 * Port of ClinicHub.Services.Utilities.RefundDisplay.
 * Backend `PaymentRefundStatus` is sent as a number:
 * 0=None 1=Pending 2=Processing 3=Completed 4=Failed 5=NeedsReview.
 */
export const RefundDisplay = {
  statusText(status: number): string {
    switch (status) {
      case 1:
        return 'قيد الانتظار';
      case 2:
        return 'قيد التنفيذ';
      case 3:
        return 'مكتمل';
      case 4:
        return 'فشل';
      case 5:
        return 'يحتاج مراجعة يدوية';
      default:
        return 'لا يوجد';
    }
  },

  statusClass(status: number): string {
    switch (status) {
      case 3:
        return 'badge-success';
      case 1:
      case 2:
        return 'badge-warning';
      case 4:
      case 5:
        return 'badge-danger';
      default:
        return 'badge-info';
    }
  },

  /** Cancellation source: 0=ClinicOwner 1=Admin 2=System. */
  sourceText(source: number | null | undefined): string {
    switch (source) {
      case 1:
        return 'إلغاء من الإدارة';
      case 2:
        return 'إلغاء تلقائي من النظام';
      case 0:
        return 'إلغاء من صاحب العيادة';
      default:
        return 'غير محدد';
    }
  },
} as const;
