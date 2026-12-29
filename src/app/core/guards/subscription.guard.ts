import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';

/**
 * Routes that remain accessible even when a clinic's subscription is expired/inactive.
 */
const SUBSCRIPTION_EXEMPT_SEGMENTS = [
  'my-subscription',
  'marketing',
  'ad-payment-result',
  'payment-frame',
  'subscription-required',
  'payment-result',
] as const;

export const subscriptionGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const url = (state.url || '').toLowerCase();
  if (SUBSCRIPTION_EXEMPT_SEGMENTS.some((seg) => url.includes(seg))) {
    return true;
  }

  if (authService.hasActivePlan()) {
    return true;
  }

  return router.createUrlTree(['/subscription-required']);
};
