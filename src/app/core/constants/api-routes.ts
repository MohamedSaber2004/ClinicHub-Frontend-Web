import { environment } from '../../../environments/environment';

function buildBaseRoute(): string {
  const root = (environment.apiBaseUrl ?? '').trim().replace(/\/+$/, '');
  const version = (environment.apiVersion ?? 'v1').trim();
  return root ? `${root}/api/${version}` : `/api/${version}`;
}

function buildGraphQuery(
  granularity = 'day',
  fromDate?: string | null,
  toDate?: string | null
): string {
  const params = new URLSearchParams();
  params.set('granularity', granularity);
  if (fromDate) params.set('fromDate', fromDate);
  if (toDate) params.set('toDate', toDate);
  return `?${params.toString()}`;
}

function buildDateQuery(fromDate?: string | null, toDate?: string | null): string {
  const params = new URLSearchParams();
  if (fromDate) params.set('fromDate', fromDate);
  if (toDate) params.set('toDate', toDate);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/**
 * All 24 backend route groups mirrored from ClinicHub.Services.Routes.Api.DoctoryRoutes.
 * Note: `/notifications/pagginated` intentionally preserves the backend double-g spelling.
 */
export const ApiRoutes = {
  get version(): string {
    return environment.apiVersion || 'v1';
  },
  get base(): string {
    return buildBaseRoute();
  },

  auth: {
    get base() { return `${buildBaseRoute()}/auth`; },
    get login() { return `${buildBaseRoute()}/auth/login-web`; },
    get forgetPassword() { return `${buildBaseRoute()}/auth/forget-password`; },
    get verifyResetToken() { return `${buildBaseRoute()}/auth/verify-reset-token`; },
    get resetPassword() { return `${buildBaseRoute()}/auth/reset-password`; },
    get refreshToken() { return `${buildBaseRoute()}/auth/refresh-token`; },
    get logout() { return `${buildBaseRoute()}/auth/logout`; },
    get profile() { return `${buildBaseRoute()}/auth/profile`; },
    get updateProfile() { return `${buildBaseRoute()}/auth/profile/update`; },
    get fcmToken() { return `${buildBaseRoute()}/auth/fcm-token`; },
  },

  specializations: {
    get base() { return `${buildBaseRoute()}/specializations`; },
    get getActive() { return `${buildBaseRoute()}/specializations/active`; },
    get getAll() { return `${buildBaseRoute()}/specializations`; },
    getById: (id: string) => `${buildBaseRoute()}/specializations/${id}`,
    get create() { return `${buildBaseRoute()}/specializations/create`; },
    get update() { return `${buildBaseRoute()}/specializations/update`; },
    get delete() { return `${buildBaseRoute()}/specializations/delete`; },
  },

  attachments: {
    get base() { return `${buildBaseRoute()}/attachments`; },
    get upload() { return `${buildBaseRoute()}/attachments/upload`; },
    update: (name: string) => `${buildBaseRoute()}/attachments/update/${encodeURIComponent(name)}`,
    get uploadMultiple() { return `${buildBaseRoute()}/attachments/upload-multiple-attachments`; },
    get download() { return `${buildBaseRoute()}/attachments/download`; },
  },

  verification: {
    get base() { return `${buildBaseRoute()}/admin/users`; },
    get getPendingVerifications() { return `${buildBaseRoute()}/admin/users/pending`; },
    approveUserVerification: (id: string) => `${buildBaseRoute()}/admin/users/${id}/approve`,
    rejectUserVerification: (id: string) => `${buildBaseRoute()}/admin/users/${id}/reject`,
  },

  users: {
    get base() { return `${buildBaseRoute()}/users`; },
    get getAll() { return `${buildBaseRoute()}/users`; },
    get changePassword() { return `${buildBaseRoute()}/users/change-password`; },
    get create() { return `${buildBaseRoute()}/users`; },
    delete: (id: string) => `${buildBaseRoute()}/users/${id}`,
    editUser: (id: string) => `${buildBaseRoute()}/users/${id}`,
    editRole: (id: string) => `${buildBaseRoute()}/users/${id}/roles`,
  },

  doctors: {
    get base() { return `${buildBaseRoute()}/admin/dashboard`; },
    get adminClinicRoute() { return `${buildBaseRoute()}/admin/clinics`; },
    get getAllClinicsForViewingOnly() { return `${buildBaseRoute()}/admin/dashboard/clinics`; },
    listByClinic: (clinicId: string) => `${buildBaseRoute()}/admin/clinics/${clinicId}/doctors`,
    getById: (id: string) => `${buildBaseRoute()}/doctors/${id}`,
    get getMyProfile() { return `${buildBaseRoute()}/doctors/me`; },
    get create() { return `${buildBaseRoute()}/admin/clinics/doctors`; },
    update: (id: string) => `${buildBaseRoute()}/doctors/${id}`,
    delete: (id: string) => `${buildBaseRoute()}/doctors/${id}`,
    changePassword: (id: string) => `${buildBaseRoute()}/admin/clinics/doctors/${id}/change-password`,
    get availability() { return `${buildBaseRoute()}/doctors/availability`; },
    get availabilityWeek() { return `${buildBaseRoute()}/doctors/availability/week`; },
    availabilityById: (id: string) => `${buildBaseRoute()}/doctors/availability/${id}`,
    slots: (clinicId: string, doctorId: string) =>
      `${buildBaseRoute()}/clinics/${clinicId}/doctors/${doctorId}/slots`,
    get bookAppointment() { return `${buildBaseRoute()}/appointments`; },
  },

  staffDashboard: {
    get base() { return `${buildBaseRoute()}/staff`; },
    get stats() { return `${buildBaseRoute()}/staff/dashboard/stats`; },
    get queue() { return `${buildBaseRoute()}/staff/queue`; },
    get appointments() { return `${buildBaseRoute()}/staff/appointments`; },
    approve: (id: string) => `${buildBaseRoute()}/staff/appointments/${id}/approve`,
    reject: (id: string) => `${buildBaseRoute()}/staff/appointments/${id}/reject`,
    checkIn: (id: string) => `${buildBaseRoute()}/staff/appointments/${id}/check-in`,
    complete: (id: string) => `${buildBaseRoute()}/staff/appointments/${id}/complete`,
    get registerPatient() { return `${buildBaseRoute()}/staff/patients/register`; },
    get doctors() { return `${buildBaseRoute()}/staff/doctors`; },
    doctorSchedule: (doctorId: string) => `${buildBaseRoute()}/staff/doctors/${doctorId}/schedule`,
  },

  staff: {
    get base() { return `${buildBaseRoute()}/admin/clinics/staff`; },
    get list() { return `${buildBaseRoute()}/admin/clinics/staff`; },
    getById: (id: string) => `${buildBaseRoute()}/admin/clinics/staff/${id}`,
    get create() { return `${buildBaseRoute()}/admin/clinics/staff`; },
    update: (id: string) => `${buildBaseRoute()}/admin/clinics/staff/${id}`,
    delete: (id: string) => `${buildBaseRoute()}/admin/clinics/staff/${id}`,
    changePassword: (id: string) => `${buildBaseRoute()}/admin/clinics/staff/${id}/change-password`,
  },

  clinics: {
    get base() { return `${buildBaseRoute()}/clinics`; },
    get adminBase() { return `${buildBaseRoute()}/admin/clinics`; },
    get register() { return `${buildBaseRoute()}/clinics/register`; },
    get getAll() { return `${buildBaseRoute()}/admin/clinics/paginated`; },
    getById: (id: string) => `${buildBaseRoute()}/admin/clinics/${id}`,
    get settings() { return `${buildBaseRoute()}/admin/clinics/settings`; },
    details: (id: string) => `${buildBaseRoute()}/admin/clinics/${id}/details`,
    get create() { return `${buildBaseRoute()}/admin/clinics`; },
    update: (id: string) => `${buildBaseRoute()}/admin/clinics/${id}`,
    activate: (id: string) => `${buildBaseRoute()}/admin/clinics/${id}/activate`,
    deactivate: (id: string) => `${buildBaseRoute()}/admin/clinics/${id}/deactivate`,
  },

  plans: {
    get base() { return `${buildBaseRoute()}/plans`; },
    get list() { return `${buildBaseRoute()}/plans`; },
    getById: (id: string) => `${buildBaseRoute()}/plans/${id}`,
  },

  subscriptions: {
    get base() { return `${buildBaseRoute()}/subscriptions`; },
    get my() { return `${buildBaseRoute()}/subscriptions/my`; },
    get initiatePayment() { return `${buildBaseRoute()}/subscriptions/initiate-payment`; },
    get cancel() { return `${buildBaseRoute()}/subscriptions/my/cancel`; },
    get cancellationQuote() { return `${buildBaseRoute()}/subscriptions/my/cancellation-quote`; },
    get verifyLatestSubscriptionPayment() {
      return `${buildBaseRoute()}/payments/verify-latest-subscription`;
    },
  },

  adminSubscriptions: {
    get pendingClinics() { return `${buildBaseRoute()}/admin/dashboard/clinics/pending`; },
    approveClinic: (id: string) => `${buildBaseRoute()}/admin/dashboard/clinics/${id}/approve`,
    rejectClinic: (id: string) => `${buildBaseRoute()}/admin/dashboard/clinics/${id}/reject`,
    get listPlans() { return `${buildBaseRoute()}/admin/plans`; },
    get createPlan() { return `${buildBaseRoute()}/admin/plans`; },
    updatePlan: (id: string) => `${buildBaseRoute()}/admin/plans/${id}`,
    deletePlan: (id: string) => `${buildBaseRoute()}/admin/plans/${id}`,
    get listSubscriptions() { return `${buildBaseRoute()}/admin/dashboard/subscriptions`; },
    get createSubscription() { return `${buildBaseRoute()}/admin/dashboard/subscriptions`; },
    revokeSubscription: (id: string) =>
      `${buildBaseRoute()}/admin/dashboard/subscriptions/${id}/revoke`,
  },

  adminDashboard: {
    get stats() { return `${buildBaseRoute()}/admin/dashboard/stats`; },
    userOverview: (id: string) => `${buildBaseRoute()}/admin/dashboard/users/${id}/overview`,
    testPush: (id: string) => `${buildBaseRoute()}/admin/dashboard/users/${id}/test-push`,
    revenueTrend: (granularity = 'day', fromDate?: string | null, toDate?: string | null) =>
      `${buildBaseRoute()}/admin/dashboard/revenue-trend${buildGraphQuery(granularity, fromDate, toDate)}`,
    clinicsGrowth: (granularity = 'day', fromDate?: string | null, toDate?: string | null) =>
      `${buildBaseRoute()}/admin/dashboard/clinics-growth${buildGraphQuery(granularity, fromDate, toDate)}`,
    subscriptionsByPlan: (fromDate?: string | null, toDate?: string | null) =>
      `${buildBaseRoute()}/admin/dashboard/subscriptions-by-plan${buildDateQuery(fromDate, toDate)}`,
    usersGrowth: (granularity = 'day', fromDate?: string | null, toDate?: string | null) =>
      `${buildBaseRoute()}/admin/dashboard/users-growth${buildGraphQuery(granularity, fromDate, toDate)}`,
    appointmentsSummary: (granularity = 'day', fromDate?: string | null, toDate?: string | null) =>
      `${buildBaseRoute()}/admin/dashboard/appointments-summary${buildGraphQuery(granularity, fromDate, toDate)}`,
  },

  doctorDashboard: {
    get stats() { return `${buildBaseRoute()}/doctors/dashboard/stats`; },
    recentAppointments: (limit = 5) =>
      `${buildBaseRoute()}/doctors/dashboard/recent-appointments?limit=${limit}`,
    get appointments() { return `${buildBaseRoute()}/doctors/appointments`; },
    status: (id: string) => `${buildBaseRoute()}/doctors/appointments/${id}/status`,
    acceptAppointment: (id: string) => `${buildBaseRoute()}/doctors/appointments/${id}/accept`,
    rejectAppointment: (id: string) => `${buildBaseRoute()}/doctors/appointments/${id}/reject`,
    completeAppointment: (id: string) => `${buildBaseRoute()}/doctors/appointments/${id}/complete`,
    get patients() { return `${buildBaseRoute()}/doctors/patients`; },
    get registerPatient() { return `${buildBaseRoute()}/doctors/patients/register`; },
    patientHistory: (patientId: string) => `${buildBaseRoute()}/doctors/patients/${patientId}/history`,
    patientAssessment: (patientId: string) =>
      `${buildBaseRoute()}/doctors/patients/${patientId}/assessment`,
  },

  clinicDashboard: {
    get stats() { return `${buildBaseRoute()}/admin/clinics/dashboard/stats`; },
    operationalReport: (period = 'week', doctorId?: string | null) => {
      const params = new URLSearchParams();
      params.set('period', period || 'week');
      if (doctorId) params.set('doctorId', doctorId);
      return `${buildBaseRoute()}/admin/clinics/operational-report?${params.toString()}`;
    },
    revenueTrend: (granularity = 'day', fromDate?: string | null, toDate?: string | null) =>
      `${buildBaseRoute()}/admin/clinics/dashboard/revenue-trend${buildGraphQuery(granularity, fromDate, toDate)}`,
    appointmentsSummary: (granularity = 'day', fromDate?: string | null, toDate?: string | null) =>
      `${buildBaseRoute()}/admin/clinics/dashboard/appointments-summary${buildGraphQuery(granularity, fromDate, toDate)}`,
    get bookings() { return `${buildBaseRoute()}/admin/clinics/bookings`; },
    get acceptBooking() { return `${buildBaseRoute()}/admin/clinics/bookings/accept`; },
    get rejectBooking() { return `${buildBaseRoute()}/admin/clinics/bookings/reject`; },
  },

  adminPayments: {
    get list() { return `${buildBaseRoute()}/admin/payments`; },
    get stats() { return `${buildBaseRoute()}/admin/payments/stats`; },
    get clinicsSummary() { return `${buildBaseRoute()}/admin/payments/clinics-summary`; },
    detail: (id: string) => `${buildBaseRoute()}/admin/payments/${id}`,
    get manual() { return `${buildBaseRoute()}/admin/payments/manual`; },
    refund: (id: string) => `${buildBaseRoute()}/admin/payments/${id}/refund`,
  },

  adminAds: {
    get list() { return `${buildBaseRoute()}/admin/ads`; },
    get eligibleClinics() { return `${buildBaseRoute()}/admin/ads/eligible-clinics`; },
    get packages() { return `${buildBaseRoute()}/admin/ads/packages`; },
    package: (id: string) => `${buildBaseRoute()}/admin/ads/packages/${id}`,
    get orders() { return `${buildBaseRoute()}/admin/ads/orders`; },
    deactivate: (id: string) => `${buildBaseRoute()}/admin/ads/${id}/deactivate`,
    get clinicAdSettings() { return `${buildBaseRoute()}/admin/ads/clinic-settings`; },
    clinicAdSettingsById: (clinicId: string) =>
      `${buildBaseRoute()}/admin/ads/clinic-settings/${clinicId}`,
  },

  ads: {
    myAds: (clinicId: string) => `${buildBaseRoute()}/clinics/${clinicId}/ads`,
    createOrder: (clinicId: string) => `${buildBaseRoute()}/clinics/${clinicId}/ads/orders`,
    get packages() { return `${buildBaseRoute()}/ads/packages`; },
    get publicActive() { return `${buildBaseRoute()}/public/ads/active`; },
  },

  notifications: {
    get count() { return `${buildBaseRoute()}/notifications/count`; },
    /** Note: preserves backend spelling `pagginated`. */
    get list() { return `${buildBaseRoute()}/notifications/pagginated`; },
  },

  ratings: {
    get create() { return `${buildBaseRoute()}/ratings`; },
    doctorRatings: (doctorId: string) => `${buildBaseRoute()}/doctors/${doctorId}/ratings`,
    clinicRatings: (clinicId: string) => `${buildBaseRoute()}/clinics/${clinicId}/ratings`,
    placeCleanlinessRatings: (clinicId: string) =>
      `${buildBaseRoute()}/clinics/${clinicId}/place-cleanliness-ratings`,
    receptionRatings: (clinicId: string) => `${buildBaseRoute()}/clinics/${clinicId}/reception-ratings`,
  },

  appointmentPayments: {
    get appointments() { return `${buildBaseRoute()}/payments/appointments`; },
    get stats() { return `${buildBaseRoute()}/payments/appointments/stats`; },
  },

  platformSettings: {
    get get() { return `${buildBaseRoute()}/admin/platform-settings`; },
    get update() { return `${buildBaseRoute()}/admin/platform-settings`; },
  },

  clinicPayouts: {
    get account() { return `${buildBaseRoute()}/clinic/payout-account`; },
    get summary() { return `${buildBaseRoute()}/clinic/payouts/summary`; },
    get history() { return `${buildBaseRoute()}/clinic/payouts/history`; },
    get request() { return `${buildBaseRoute()}/clinic/payouts/request`; },
  },

  adminPayouts: {
    get preview() { return `${buildBaseRoute()}/admin/payouts/preview`; },
    get budget() { return `${buildBaseRoute()}/admin/payouts/budget`; },
    get accounts() { return `${buildBaseRoute()}/admin/payout-accounts`; },
    verify: (id: string) => `${buildBaseRoute()}/admin/payout-accounts/${id}/verify`,
    reject: (id: string) => `${buildBaseRoute()}/admin/payout-accounts/${id}/reject`,
    upsertClinicAccount: (clinicId: string) =>
      `${buildBaseRoute()}/admin/payout-accounts/clinics/${clinicId}`,
    get creditClinic() { return `${buildBaseRoute()}/admin/payout-ledger/credit`; },
    get batches() { return `${buildBaseRoute()}/admin/payout-batches`; },
    batch: (id: string) => `${buildBaseRoute()}/admin/payout-batches/${id}`,
    approve: (id: string) => `${buildBaseRoute()}/admin/payout-batches/${id}/approve`,
    execute: (id: string) => `${buildBaseRoute()}/admin/payout-batches/${id}/execute`,
    cancel: (id: string) => `${buildBaseRoute()}/admin/payout-batches/${id}/cancel`,
    reconcile: (id: string) => `${buildBaseRoute()}/admin/payout-batches/${id}/reconcile`,
    retryItem: (id: string) => `${buildBaseRoute()}/admin/payout-items/${id}/retry`,
  },
} as const;
