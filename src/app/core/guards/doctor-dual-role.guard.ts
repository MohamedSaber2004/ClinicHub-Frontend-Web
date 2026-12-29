import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../models';

/**
 * Dual-role parity with MVC `Views/Doctor/_ViewStart.cshtml`:
 * When a ClinicOwner or ClinicManager navigates to `/doctor/*`, redirect them
 * to the matching `/clinic/doctor-*` route so it renders inside `ClinicLayoutComponent`.
 */
export const doctorDualRoleGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.hasRole(UserRole.ClinicOwner, UserRole.ClinicManager)) {
    return true;
  }

  const rawUrl = state.url || '/doctor';
  const qIndex = rawUrl.indexOf('?');
  const pathname = (qIndex >= 0 ? rawUrl.slice(0, qIndex) : rawUrl).replace(/\/+$/, '') || '/doctor';
  const queryParams = router.parseUrl(rawUrl).queryParams;

  const historyMatch = pathname.match(/^\/doctor\/patients\/([^/]+)\/history$/i)
    ?? pathname.match(/^\/doctor\/patient-history\/([^/]+)$/i);
  if (historyMatch) {
    return router.createUrlTree(['/clinic/doctor-patient-history', historyMatch[1]], { queryParams });
  }

  const lower = pathname.toLowerCase();
  let target = '/clinic/doctor-appointments';
  if (lower === '/doctor' || lower === '/doctor/appointments') {
    target = '/clinic/doctor-appointments';
  } else if (lower === '/doctor/patients') {
    target = '/clinic/doctor-patients';
  } else if (lower === '/doctor/availability') {
    target = '/clinic/doctor-availability';
  } else if (lower === '/doctor/ratings') {
    target = '/clinic/ratings';
  } else if (lower === '/doctor/notifications') {
    target = '/clinic/notifications';
  } else if (lower === '/doctor/profile') {
    target = '/clinic/profile';
  }

  return router.createUrlTree([target], { queryParams });
};
