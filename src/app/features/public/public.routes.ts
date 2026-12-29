import { Routes } from '@angular/router';

export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./landing/landing.component').then((m) => m.LandingComponent),
    title: 'الرئيسية - Doctory',
  },
  {
    path: 'about',
    loadComponent: () => import('./about/about.component').then((m) => m.AboutComponent),
    title: 'من نحن - Doctory',
  },
  {
    path: 'privacy',
    loadComponent: () => import('./privacy/privacy.component').then((m) => m.PrivacyComponent),
    title: 'سياسة الخصوصية وأمن البيانات - Doctory',
  },
  {
    path: 'subscriptions',
    loadComponent: () =>
      import('./subscriptions/subscriptions.component').then((m) => m.SubscriptionsComponent),
    title: 'باقات تشغيل العيادات - Doctory',
  },
  {
    path: 'ads-plans',
    loadComponent: () => import('./ads-plans/ads-plans.component').then((m) => m.AdsPlansComponent),
    title: 'باقات الإعلانات - Doctory',
  },
  {
    path: 'clinic-register',
    loadComponent: () =>
      import('./clinic-register/clinic-register.component').then((m) => m.ClinicRegisterComponent),
    title: 'تسجيل عيادة جديدة - Doctory',
  },
  {
    path: 'registration-submitted',
    loadComponent: () =>
      import('./registration-submitted/registration-submitted.component').then(
        (m) => m.RegistrationSubmittedComponent,
      ),
    title: 'تم تقديم الطلب - Doctory',
  },
  {
    path: 'pending-approval',
    loadComponent: () =>
      import('./pending-approval/pending-approval.component').then(
        (m) => m.PendingApprovalComponent,
      ),
    title: 'بانتظار الموافقة - Doctory',
  },
  {
    path: 'subscription-required',
    loadComponent: () =>
      import('./subscription-required/subscription-required.component').then(
        (m) => m.SubscriptionRequiredComponent,
      ),
    title: 'اشتراك مطلوب - Doctory',
  },
  {
    path: 'payment-result',
    loadComponent: () =>
      import('./payment-result/payment-result.component').then((m) => m.PaymentResultComponent),
    title: 'نتيجة الدفع - Doctory',
  },
];
