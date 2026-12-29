import { Routes } from '@angular/router';

/**
 * Clinic feature routes.
 * Note: Removed OnlineBooking and Clinic/Appointments routes are intentionally excluded.
 * Subscription-exempt routes (`my-subscription`, `marketing`, `ad-payment-result`, `payment-frame`)
 * remain accessible even when a clinic's subscription is expired (enforced by subscriptionGuard).
 */
export const CLINIC_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./dashboard/clinic-dashboard.component').then((m) => m.ClinicDashboardComponent),
    title: 'إدارة العيادات - Doctory',
  },
  {
    path: 'doctors',
    loadComponent: () =>
      import('./doctors/clinic-doctors.component').then((m) => m.ClinicDoctorsComponent),
    title: 'إدارة الأطباء - Doctory',
  },
  {
    path: 'staff',
    loadComponent: () =>
      import('./staff/clinic-staff.component').then((m) => m.ClinicStaffComponent),
    title: 'إدارة الموظفين - Doctory',
  },
  {
    path: 'medical-records',
    loadComponent: () =>
      import('./medical-records/clinic-medical-records.component').then(
        (m) => m.ClinicMedicalRecordsComponent,
      ),
    title: 'السجل الطبي الإلكتروني (EMR) - Doctory',
  },
  {
    path: 'reports',
    loadComponent: () =>
      import('./reports/clinic-reports.component').then((m) => m.ClinicReportsComponent),
    title: 'التقارير التشغيلية - Doctory',
  },
  {
    path: 'ratings',
    loadComponent: () =>
      import('./ratings/clinic-ratings.component').then((m) => m.ClinicRatingsComponent),
    title: 'التقييمات - Doctory',
  },
  {
    path: 'clinic-availability',
    loadComponent: () =>
      import('./clinic-availability/clinic-availability.component').then(
        (m) => m.ClinicAvailabilityComponent,
      ),
    title: 'أوقات عمل العيادة - Doctory',
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./settings/clinic-settings.component').then((m) => m.ClinicSettingsComponent),
    title: 'إعدادات العيادة - Doctory',
  },
  {
    path: 'appointment-revenue',
    loadComponent: () =>
      import('./appointment-revenue/clinic-appointment-revenue.component').then(
        (m) => m.ClinicAppointmentRevenueComponent,
      ),
    title: 'إيرادات المواعيد - Doctory',
  },
  {
    path: 'payouts',
    loadComponent: () =>
      import('./payouts/clinic-payouts.component').then((m) => m.ClinicPayoutsComponent),
    title: 'مستحقاتي والتحويلات - Doctory',
  },
  {
    path: 'my-subscription',
    loadComponent: () =>
      import('./my-subscription/clinic-my-subscription.component').then(
        (m) => m.ClinicMySubscriptionComponent,
      ),
    title: 'اشتراكي - Doctory',
  },
  {
    path: 'marketing',
    loadComponent: () =>
      import('./marketing/clinic-marketing.component').then((m) => m.ClinicMarketingComponent),
    title: 'الخدمات الإعلانية - Doctory',
  },
  {
    path: 'ad-payment-result',
    loadComponent: () =>
      import('./ad-payment-result/clinic-ad-payment-result.component').then(
        (m) => m.ClinicAdPaymentResultComponent,
      ),
    title: 'نتيجة دفع الإعلان - Doctory',
  },
  {
    path: 'payment-frame',
    loadComponent: () =>
      import('./payment-frame/clinic-payment-frame.component').then(
        (m) => m.ClinicPaymentFrameComponent,
      ),
    title: 'بوابة الدفع - Doctory',
  },
  {
    path: 'patient-portal',
    loadComponent: () =>
      import('./patient-portal/clinic-patient-portal.component').then(
        (m) => m.ClinicPatientPortalComponent,
      ),
    title: 'بوابة المرضى - Doctory',
  },
  {
    path: 'doctor-appointments',
    loadComponent: () =>
      import('./doctor-appointments/clinic-doctor-appointments.component').then(
        (m) => m.ClinicDoctorAppointmentsComponent,
      ),
    title: 'مواعيد الأطباء - Doctory',
  },
  {
    path: 'doctor-patients',
    loadComponent: () =>
      import('./doctor-patients/clinic-doctor-patients.component').then(
        (m) => m.ClinicDoctorPatientsComponent,
      ),
    title: 'مرضى العيادة - Doctory',
  },
  {
    path: 'doctor-patient-history/:patientId',
    loadComponent: () =>
      import('./doctor-patient-history/clinic-doctor-patient-history.component').then(
        (m) => m.ClinicDoctorPatientHistoryComponent,
      ),
    title: 'تقييم وتاريخ المريض - Doctory',
  },
  {
    path: 'doctor-availability',
    loadComponent: () =>
      import('./doctor-availability/clinic-doctor-availability.component').then(
        (m) => m.ClinicDoctorAvailabilityComponent,
      ),
    title: 'أوقات عمل الأطباء - Doctory',
  },
  {
    path: 'notifications',
    loadComponent: () =>
      import('./notifications/clinic-notifications.component').then(
        (m) => m.ClinicNotificationsComponent,
      ),
    title: 'الإشعارات - Doctory',
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./profile/clinic-profile.component').then((m) => m.ClinicProfileComponent),
    title: 'الملف الشخصي - Doctory',
  },
];
