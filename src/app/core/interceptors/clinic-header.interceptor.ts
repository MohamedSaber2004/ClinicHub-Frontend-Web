import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';

/**
 * Clinic-scoped path prefixes matching the 9 services wired with ClinicHeaderHandler
 * in ClinicHub.Services/DependencyInjection.cs.
 */
const CLINIC_SCOPED_PREFIXES = [
  '/api/v1/users',
  '/api/v1/admin/clinics',
  '/api/v1/clinics',
  '/api/v1/subscriptions',
  '/api/v1/admin/ads',
  '/api/v1/ads',
  '/api/v1/clinic/payout',
  '/api/v1/doctors',
] as const;

export const clinicHeaderInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.headers.has('X-ClinicId')) {
    return next(req);
  }

  const lowerUrl = req.url.toLowerCase();
  const isClinicScoped = CLINIC_SCOPED_PREFIXES.some((prefix) => lowerUrl.includes(prefix));
  if (!isClinicScoped) {
    return next(req);
  }

  const authService = inject(AuthService);
  const clinicId = authService.clinicId();

  if (!clinicId) {
    return next(req);
  }

  return next(
    req.clone({
      headers: req.headers.set('X-ClinicId', clinicId),
    })
  );
};
