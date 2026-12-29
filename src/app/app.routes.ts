import { Routes } from '@angular/router';
import { authGuard, doctorDualRoleGuard, roleGuard, subscriptionGuard } from './core/guards';
import { UserRole } from './core/models';
import {
  AdminLayoutComponent,
  ClinicLayoutComponent,
  DoctorLayoutComponent,
  PublicLayoutComponent,
  StaffLayoutComponent,
} from './layouts';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        loadChildren: () =>
          import('./features/public/public.routes').then((m) => m.PUBLIC_ROUTES),
      },
      {
        path: 'auth',
        loadChildren: () =>
          import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
      },
      {
        path: '',
        loadChildren: () =>
          import('./features/system/system.routes').then((m) => m.SYSTEM_ROUTES),
      },
    ],
  },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.SystemAdmin] },
    loadChildren: () =>
      import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: 'clinic/payment-frame',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/clinic/payment-frame/clinic-payment-frame.component').then(
        (m) => m.ClinicPaymentFrameComponent,
      ),
    title: 'بوابة الدفع - Doctory',
  },
  {
    path: 'clinic',
    component: ClinicLayoutComponent,
    canActivate: [authGuard, roleGuard, subscriptionGuard],
    data: { roles: [UserRole.ClinicOwner, UserRole.ClinicManager] },
    loadChildren: () =>
      import('./features/clinic/clinic.routes').then((m) => m.CLINIC_ROUTES),
  },
  {
    path: 'doctor',
    component: DoctorLayoutComponent,
    canActivate: [authGuard, roleGuard, doctorDualRoleGuard],
    data: { roles: [UserRole.Doctor, UserRole.ClinicOwner, UserRole.ClinicManager] },
    loadChildren: () =>
      import('./features/doctor/doctor.routes').then((m) => m.DOCTOR_ROUTES),
  },
  {
    path: 'staff',
    component: StaffLayoutComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: [UserRole.ClinicStaff] },
    loadChildren: () =>
      import('./features/staff/staff.routes').then((m) => m.STAFF_ROUTES),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
