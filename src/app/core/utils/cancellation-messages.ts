import type { CancelSubscriptionResponseDto } from '../models/billing.models';

/**
 * Port of ClinicHub.Services.Utilities.CancellationMessages.
 * Turns a cancellation result into Arabic copy for the confirmation modal.
 * RefundStatus: 0=None 1=Pending 2=Processing 3=Completed 4=Failed 5=NeedsReview.
 */
export function getCancellationMessage(
  result: CancelSubscriptionResponseDto | null | undefined
): string {
  if (!result) {
    return 'تم إلغاء الاشتراك.';
  }

  const currency =
    result.currency && result.currency.trim() ? result.currency.trim() : 'EGP';
  const amount = Number(result.refundAmount ?? 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if ((result.refundAmount ?? 0) <= 0) {
    return 'تم إلغاء الاشتراك دون استرداد أي مبلغ.';
  }

  switch (result.refundStatus) {
    case 3:
      return `تم إلغاء الاشتراك واسترداد ${amount} ${currency}.`;
    case 1:
    case 2:
      return `تم إلغاء الاشتراك، وجارٍ استرداد ${amount} ${currency}. سيتم تحديث الحالة بعد تأكيد بوابة الدفع.`;
    case 4:
      return `تم إلغاء الاشتراك، لكن تعذّر استرداد ${amount} ${currency} تلقائياً. برجاء المتابعة مع الدعم الفني.`;
    case 5:
      return `تم إلغاء الاشتراك، واسترداد ${amount} ${currency} قيد المراجعة اليدوية.`;
    default:
      return `تم إلغاء الاشتراك. المبلغ المستحق للاسترداد ${amount} ${currency}.`;
  }
}
