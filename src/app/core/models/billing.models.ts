// Plans & Subscriptions
export interface PlanDto {
  id: string;
  name: string;
  nameAr: string;
  description?: string | null;
  descriptionAr?: string | null;
  priceMonthly: number;
  priceYearly: number;
  maxDoctors?: number | null;
  maxStaff?: number | null;
  /** Backend returns a JSON array string (e.g. '["appointments","staff_management"]'). */
  features: string;
  isActive: boolean;
  sortOrder: number;
}

export interface SubscriptionDto {
  id: string;
  clinicId: string;
  clinicName: string;
  planId: string;
  planName: string;
  period: number;
  startDate: string;
  endDate: string;
  status: number;
  amount: number;
  paidAt?: string | null;
  isActive: boolean;
  cancelledAt?: string | null;
  cancellationSource?: number | null;
  refundAmount?: number | null;
  refundStatus?: number | null;
}

export interface GetPaginatedSubscriptionsRequest {
  status?: number | null;
  planId?: string | null;
  clinicId?: string | null;
  pageNumber?: number;
  pageSize?: number;
}

export interface CreateSubscriptionRequest {
  clinicId: string;
  planId: string;
  period: number;
  startDate?: string | null;
  amount?: number | null;
}

export interface RevokeSubscriptionRequest {
  subscriptionId: string;
  refundAmount?: number | null;
  reason?: string | null;
}

export interface InitiatePaymentRequest {
  planId: string;
  period: number;
  returnUrl?: string | null;
  clinicId?: string | null;
  paymentMethod?: string | null;
  walletPhoneNumber?: string | null;
}

export interface InitiatePaymentResponseDto {
  paymentId?: string;
  paymobRedirectUrl?: string | null;
  paymobPaymentKey?: string | null;
  refNumber?: string | null;
  amount?: number;
  currency?: string;
  status?: number;
  [key: string]: unknown;
}

export interface SubscriptionCancellationQuoteDto {
  subscriptionId: string;
  eligible: boolean;
  reason?: string | null;
  planName?: string | null;
  startDate: string;
  endDate: string;
  totalDays: number;
  usedDays: number;
  amountPaid: number;
  chargeAmount: number;
  refundAmount: number;
  currency: string;
  refundStatus: number;
}

export interface CancelSubscriptionResponseDto {
  subscriptionId: string;
  cancelledAt: string;
  totalDays: number;
  usedDays: number;
  chargedAmount: number;
  refundAmount: number;
  currency: string;
  refundStatus: number;
  refundId?: string | null;
}

export interface SubscriptionPaymentVerificationDto {
  status: string;
  subscriptionActive: boolean;
  endDate?: string | null;
  planName?: string | null;
}

// Payments
export interface GetAdminPaymentsRequest {
  pageNumber?: number;
  pageSize?: number;
  type?: number | null;
  status?: number | null;
  method?: number | null;
  fromDate?: string | null;
  toDate?: string | null;
  searchTerm?: string | null;
  clinicId?: string | null;
}

export interface CreateManualPaymentRequest {
  payerId: string;
  type: number;
  amount: number;
  method: number;
  refNumber?: string | null;
  notes?: string | null;
}

export interface AdminPaymentDto {
  id: string;
  code: string;
  type: number;
  payer: string;
  amount: number;
  currency: string;
  method: number;
  status: number;
  date: string;
  refNumber: string;
  platformFee: number;
  clinicNetAmount: number;
  refundedAmount: number;
  refundStatus: number;
}

export interface ClinicPaymentsSummaryDto {
  clinicId: string;
  clinicName: string;
  paymentsCount: number;
  totalRevenue: number;
  platformFees: number;
  netRevenue: number;
}

export interface PaymentTimelineEntryDto {
  date: string;
  text: string;
  marker: string;
}

export interface PaymentDetailDto {
  id: string;
  code: string;
  type: number;
  payer: string;
  payerType: string;
  payerEmail?: string | null;
  payerPhone?: string | null;
  itemName: string;
  amount: number;
  method: number;
  transactionId?: string | null;
  refNumber: string;
  status: number;
  date: string;
  notes: string;
  timeline: PaymentTimelineEntryDto[];
  refundedAmount: number;
  refundStatus: number;
}

export interface PaymentStatsDto {
  todayRevenue: number;
  subscriptionsRevenue: number;
  appointmentsRevenue: number;
  adsRevenue: number;
  pendingCount: number;
  successCount: number;
  failedCount: number;
  refundedCount: number;
  appointmentsPlatformFees: number;
  appointmentsNetRevenue: number;
}

export interface AppointmentPaymentDto {
  id: string;
  patientName: string;
  doctorName: string;
  appointmentDate: string;
  startTime: string;
  amount: number;
  currency: string;
  method: number;
  status: number;
  platformFee?: number | null;
  clinicNetAmount?: number | null;
}

export interface AppointmentRevenueStatsDto {
  todayRevenue: number;
  monthRevenue: number;
  paidTotal: number;
  pendingTotal: number;
  todayPlatformFees?: number | null;
  todayNetRevenue?: number | null;
  monthPlatformFees?: number | null;
  monthNetRevenue?: number | null;
  paidPlatformFees?: number | null;
  paidNetTotal?: number | null;
  pendingPlatformFees?: number | null;
  pendingNetTotal?: number | null;
}

// Ads
export interface AdDto {
  id: string;
  clinicId: string;
  clinicName: string;
  packageId: string;
  packageNameAr: string;
  durationDays: number;
  amount: number;
  currency: string;
  status: number;
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  imageUrl?: string | null;
}

export interface AdPackageDto {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  price: number;
  durationDays: number;
  isActive: boolean;
  maxAds: number;
  maxImpressions: number;
}

export interface UpsertAdPackageRequest {
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  price: number;
  durationDays: number;
  isActive: boolean;
  maxAds: number;
  maxImpressions: number;
}

export interface CreateAdsOrderRequest {
  clinicId: string;
  adPackageId: string;
  durationDays: number;
  returnUrl?: string | null;
  logoImageUrl?: string | null;
  paymentMethod?: string | null;
  walletPhoneNumber?: string | null;
}

export interface AdsOrderResponseDto {
  paymentId: string;
  refNumber: string;
  amount: number;
  currency: string;
  status: number;
  paymobRedirectUrl?: string | null;
  paymobPaymentKey?: string | null;
  imageUrl?: string | null;
}

export interface ClinicAdSettingsDto {
  clinicId: string;
  clinicName: string;
  maxAds: number;
  maxImpressions: number;
  activeAdsCount: number;
}

export interface UpdateClinicAdSettingsRequest {
  maxAds: number;
  maxImpressions: number;
}

export interface EligibleClinicDto {
  id: string;
  name: string;
  nameAr?: string | null;
  [key: string]: unknown;
}

// Platform Settings
export interface PlatformSettingDto {
  appointmentFeePercent: number;
  minimumPayoutAmount: number;
}

// Payouts
export interface ClinicPayoutAccountDto {
  id: string;
  holderName: string;
  bankCode: string;
  maskedAccountNumber: string;
  maskedNationalId: string;
  bankTransactionType: string;
  status: number;
  verifiedAt?: string | null;
  rejectionReason?: string | null;
}

export interface UpsertPayoutAccountRequest {
  holderName: string;
  nationalId: string;
  bankCode: string;
  accountNumber: string;
  bankTransactionType?: string | null;
}

export interface AdminUpsertPayoutAccountRequest extends UpsertPayoutAccountRequest {
  clinicId: string;
}

export interface ClinicPayoutSummaryDto {
  availableBalance: number;
  pendingBalance: number;
  reservedBalance: number;
  paidTotal: number;
  currency: string;
  minimumPayoutAmount: number;
  accountStatus?: number | null;
  isPayoutEnabled: boolean;
}

export interface PayoutAccountAdminDto {
  id: string;
  clinicId: string;
  clinicName: string;
  holderName: string;
  bankCode: string;
  maskedAccountNumber: string;
  maskedNationalId: string;
  bankTransactionType: string;
  hasAccount: boolean;
  status?: number | null;
  submittedAt: string;
  verifiedAt?: string | null;
  rejectionReason?: string | null;
  totalEarned: number;
  availableBalance: number;
  pendingBalance: number;
  reservedBalance: number;
}

export interface CreditClinicLedgerRequest {
  clinicId: string;
  amount: number;
  notes?: string | null;
}

export interface ClinicLedgerCreditDto {
  entryId: string;
  clinicId: string;
  clinicName: string;
  amount: number;
  currency: string;
  availableBalance: number;
}

export type PayoutType = 0 | 1; // 0 = Standard, 1 = Instant

export interface RequestClinicPayoutRequest {
  amount: number;
  payoutType: PayoutType;
}

export interface ClinicPayoutRequestResultDto {
  itemId: string;
  batchId: string;
  batchCode: string;
  amount: number;
  feeAmount: number;
  netAmount: number;
  currency: string;
  payoutType: PayoutType;
  status: number;
}

export interface PayoutItemDto {
  id: string;
  batchId: string;
  batchCode: string;
  clinicId: string;
  clinicName: string;
  amount: number;
  payoutType?: PayoutType;
  feeAmount?: number;
  netAmount?: number;
  currency: string;
  status: number;
  bankCode: string;
  maskedAccountNumber: string;
  holderName: string;
  paymobTransactionId?: string | null;
  paymobStatusCode?: string | null;
  disbursementStatus?: string | null;
  lastError?: string | null;
  attempts: number;
  canRetry: boolean;
  sentAt?: string | null;
  settledAt?: string | null;
}

export interface PayoutBatchDto {
  id: string;
  code: string;
  status: number;
  periodFrom: string;
  periodTo: string;
  totalAmount: number;
  itemsCount: number;
  successAmount: number;
  failedAmount: number;
  successCount: number;
  failedCount: number;
  pendingCount: number;
  budgetBefore?: number | null;
  budgetAfter?: number | null;
  approvedAt?: string | null;
  executedAt?: string | null;
  completedAt?: string | null;
  failureNotes?: string | null;
  currency: string;
  items: PayoutItemDto[];
}

export interface PayoutBudgetDto {
  success: boolean;
  balance: number;
  currency: string;
  statusCode?: string | null;
  statusDescription?: string | null;
}

export interface PayoutPreviewItemDto {
  clinicId: string;
  clinicName: string;
  availableBalance: number;
  currency: string;
  eligible: boolean;
  ineligibilityReason?: string | null;
  accountStatus?: number | null;
  accountLast4?: string | null;
}

export interface PayoutPreviewDto {
  minimumAmount: number;
  totalEligible: number;
  items: PayoutPreviewItemDto[];
}

export interface CreatePayoutBatchRequest {
  minimumAmount?: number | null;
  clinicIds?: string[] | null;
}
