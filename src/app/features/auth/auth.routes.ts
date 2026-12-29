import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login.component').then((m) => m.LoginComponent),
    title: 'تسجيل الدخول - Doctory',
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
    title: 'نسيت كلمة المرور - Doctory',
  },
  {
    path: 'verify-code',
    loadComponent: () =>
      import('./verify-code/verify-code.component').then((m) => m.VerifyCodeComponent),
    title: 'رمز التحقق - Doctory',
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./reset-password/reset-password.component').then((m) => m.ResetPasswordComponent),
    title: 'إعادة تعيين كلمة المرور - Doctory',
  },
  {
    path: 'verification-approved',
    loadComponent: () =>
      import('./verification-approved/verification-approved.component').then(
        (m) => m.VerificationApprovedComponent,
      ),
    title: 'التحقق من الحساب - Doctory',
  },
];
