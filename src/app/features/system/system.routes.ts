import { Routes } from '@angular/router';

export const SYSTEM_ROUTES: Routes = [
  {
    path: 'forbidden',
    loadComponent: () =>
      import('./forbidden/forbidden.component').then((m) => m.ForbiddenComponent),
    title: 'الوصول مرفوض - Doctory',
  },
  {
    path: 'service-unavailable',
    loadComponent: () =>
      import('./service-unavailable/service-unavailable.component').then(
        (m) => m.ServiceUnavailableComponent,
      ),
    title: 'الخدمة غير متاحة - Doctory',
  },
];
