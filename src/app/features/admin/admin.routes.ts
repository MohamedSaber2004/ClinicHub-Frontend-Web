import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
    title: 'لوحة تحكم المدير',
  },
  {
    path: 'kpi',
    redirectTo: '',
    pathMatch: 'full',
  },
  {
    path: 'specializations',
    loadComponent: () =>
      import('./specializations/admin-specializations.component').then(
        (m) => m.AdminSpecializationsComponent
      ),
    title: 'التخصصات الطبية',
  },
  {
    path: 'specializations/:id',
    loadComponent: () =>
      import('./specializations/admin-specialization-detail.component').then(
        (m) => m.AdminSpecializationDetailComponent
      ),
    title: 'تفاصيل التخصص',
  },
  {
    path: 'clinics',
    loadComponent: () =>
      import('./clinics/admin-clinics.component').then((m) => m.AdminClinicsComponent),
    title: 'العيادات',
  },
  {
    path: 'clinics/:id',
    loadComponent: () =>
      import('./clinics/admin-clinic-details.component').then((m) => m.AdminClinicDetailsComponent),
    title: 'تفاصيل العيادة',
  },
  {
    path: 'doctors',
    loadComponent: () =>
      import('./doctors/admin-doctors.component').then((m) => m.AdminDoctorsComponent),
    title: 'الأطباء',
  },
  {
    path: 'doctors/:id',
    loadComponent: () =>
      import('./doctors/admin-doctor-details.component').then((m) => m.AdminDoctorDetailsComponent),
    title: 'ملف الطبيب',
  },
  {
    path: 'verification',
    loadComponent: () =>
      import('./verification/admin-verification-center.component').then(
        (m) => m.AdminVerificationCenterComponent
      ),
    title: 'مركز التحقق',
  },
  {
    path: 'pending-clinics',
    loadComponent: () =>
      import('./verification/admin-pending-clinics.component').then(
        (m) => m.AdminPendingClinicsComponent
      ),
    title: 'طلبات تسجيل العيادات',
  },
  {
    path: 'subscriptions',
    loadComponent: () =>
      import('./subscriptions/admin-subscriptions.component').then(
        (m) => m.AdminSubscriptionsComponent
      ),
    title: 'الباقات',
  },
  {
    path: 'subscription-management',
    loadComponent: () =>
      import('./subscriptions/admin-subscription-management.component').then(
        (m) => m.AdminSubscriptionManagementComponent
      ),
    title: 'إدارة الاشتراكات',
  },
  {
    path: 'plan-management',
    loadComponent: () =>
      import('./subscriptions/admin-plan-management.component').then(
        (m) => m.AdminPlanManagementComponent
      ),
    title: 'إدارة الخطط والاشتراكات',
  },
  {
    path: 'payments',
    loadComponent: () =>
      import('./payments/admin-payments.component').then((m) => m.AdminPaymentsComponent),
    title: 'المدفوعات',
  },
  {
    path: 'payments/:id',
    loadComponent: () =>
      import('./payments/admin-payment-details.component').then(
        (m) => m.AdminPaymentDetailsComponent
      ),
    title: 'تفاصيل المعاملة',
  },
  {
    path: 'payouts',
    loadComponent: () =>
      import('./payouts/admin-payouts.component').then((m) => m.AdminPayoutsComponent),
    title: 'تحويلات العيادات',
  },
  {
    path: 'ads',
    loadComponent: () => import('./ads/admin-ads.component').then((m) => m.AdminAdsComponent),
    title: 'إدارة الإعلانات',
  },
  {
    path: 'ads-subscriptions',
    loadComponent: () =>
      import('./ads/admin-ads-subscriptions.component').then(
        (m) => m.AdminAdsSubscriptionsComponent
      ),
    title: 'الإعلانات والاشتراكات',
  },
  {
    path: 'users',
    loadComponent: () => import('./users/admin-users.component').then((m) => m.AdminUsersComponent),
    title: 'المستخدمون',
  },
  {
    path: 'users/:id/overview',
    loadComponent: () =>
      import('./users/admin-user-overview.component').then((m) => m.AdminUserOverviewComponent),
    title: 'نظرة عامة على المستخدم',
  },
  {
    path: 'users/:id/visits',
    loadComponent: () =>
      import('./users/admin-user-visits.component').then((m) => m.AdminUserVisitsComponent),
    title: 'الزيارات والتقييمات',
  },
  {
    path: 'users/:id/requests',
    loadComponent: () =>
      import('./users/admin-user-requests.component').then((m) => m.AdminUserRequestsComponent),
    title: 'الطلبات',
  },
  {
    path: 'users/:id/payments',
    loadComponent: () =>
      import('./users/admin-user-payments.component').then((m) => m.AdminUserPaymentsComponent),
    title: 'مدفوعات المستخدم',
  },
  {
    path: 'notifications',
    loadComponent: () =>
      import('./notifications/admin-notifications.component').then(
        (m) => m.AdminNotificationsComponent
      ),
    title: 'الإشعارات',
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('./profile/admin-profile.component').then((m) => m.AdminProfileComponent),
    title: 'الملف الشخصي',
  },
];
