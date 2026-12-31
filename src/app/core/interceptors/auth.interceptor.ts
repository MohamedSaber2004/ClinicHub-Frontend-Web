import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import type { AuthResponseDto } from '../models';
import { ToastService } from '../../shared/services/toast.service';

/**
 * Paths that must NEVER send a Bearer token (matches BearerTokenHandler._neverSendTokenPaths).
 */
const NEVER_SEND_TOKEN_PATHS = [
  '/auth/login',
  '/auth/refresh-token',
  '/auth/forget-password',
  '/auth/verify-reset-token',
  '/auth/reset-password',
  '/specializations/active',
  '/clinics/register',
] as const;

const NEVER_REFRESH_PATHS = [
  ...NEVER_SEND_TOKEN_PATHS,
  '/auth/logout',
] as const;

/**
 * Shared in-flight refresh observable so concurrent 401/403 responses trigger
 * only ONE POST /auth/refresh-token call (single-flight rotation).
 */
let refreshInFlight$: Observable<AuthResponseDto> | null = null;
let subscriptionRedirectInFlight = false;
let accountDeletedRedirectInFlight = false;

const ACCOUNT_DELETED_ERROR_PHRASES = [
  'user not found',
  'account not found',
  'account deleted',
  'user deleted',
  'has been deleted',
  'is deleted',
  'account disabled',
  'user is inactive',
  'المستخدم غير موجود',
  'الحساب غير موجود',
  'تم حذف الحساب',
  'تم حذف المستخدم',
  'الحساب محذوف',
  'الحساب معطل',
] as const;

const ACCOUNT_CHECK_PATHS = [
  '/auth/profile',
  '/auth/refresh-token',
] as const;

const SUBSCRIPTION_ERROR_PHRASES = [
  'active subscription required',
  'subscription required',
  'subscription expired',
  'subscription cancelled',
  'subscription canceled',
  'الاشتراك ملغي',
  'انتهى الاشتراك',
  'يتطلب اشتراك',
  'اشتراك نشط',
] as const;

const SUBSCRIPTION_EXEMPT_ROUTES = [
  '/clinic/my-subscription',
  '/subscription-required',
  '/subscriptions',
  '/auth/',
] as const;

function extractHttpErrorMessage(error: HttpErrorResponse): string {
  const body = error.error as unknown;
  if (typeof body === 'string') {
    return body;
  }
  if (body && typeof body === 'object') {
    const obj = body as Record<string, unknown>;
    const candidate = obj['message'] ?? obj['Message'] ?? obj['detail'] ?? obj['title'] ?? obj['error'];
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return error.message || '';
}

function isSubscriptionRequiredError(error: HttpErrorResponse): boolean {
  if (![400, 401, 402, 403].includes(error.status)) {
    return false;
  }
  const msg = extractHttpErrorMessage(error).toLowerCase();
  if (!msg) {
    return false;
  }
  return SUBSCRIPTION_ERROR_PHRASES.some((phrase) => msg.includes(phrase.toLowerCase()));
}

function isSubscriptionExemptUrl(url: string): boolean {
  const lower = (url || '').toLowerCase();
  return SUBSCRIPTION_EXEMPT_ROUTES.some((seg) => lower.includes(seg));
}

function isAccountDeletedOrMissingError(error: HttpErrorResponse, url: string): boolean {
  const lowerUrl = (url || '').toLowerCase();
  if (error.status === 404 && ACCOUNT_CHECK_PATHS.some((p) => lowerUrl.includes(p))) {
    return true;
  }
  if (![401, 403, 404].includes(error.status)) {
    return false;
  }
  const msg = extractHttpErrorMessage(error).toLowerCase();
  if (!msg) {
    return false;
  }
  return ACCOUNT_DELETED_ERROR_PHRASES.some((phrase) => msg.includes(phrase.toLowerCase()));
}

function isNeverAuthPath(url: string): boolean {
  const lower = url.toLowerCase();
  return NEVER_SEND_TOKEN_PATHS.some((p) => lower.includes(p));
}

function isNeverRefreshPath(url: string): boolean {
  const lower = url.toLowerCase();
  return NEVER_REFRESH_PATHS.some((p) => lower.includes(p));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  const neverAuth = isNeverAuthPath(req.url);
  const neverRefresh = isNeverRefreshPath(req.url);
  const token = authService.accessToken();

  let headers = req.headers;
  if (!headers.has('Accept-Language')) {
    headers = headers.set('Accept-Language', 'ar');
  }

  if (!neverAuth && token && !headers.has('Authorization')) {
    headers = headers.set('Authorization', `Bearer ${token}`);
  }

  const authReq = req.clone({ headers });

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      if (
        !neverAuth &&
        Boolean(token) &&
        isAccountDeletedOrMissingError(error, req.url) &&
        !accountDeletedRedirectInFlight
      ) {
        accountDeletedRedirectInFlight = true;
        toastService.error('تم حذف أو تعطيل هذا الحساب. تم تسجيل خروجك تلقائياً.');

        authService.clearSession();
        void router.navigate(['/auth/login'], { replaceUrl: true }).finally(() => {
          setTimeout(() => {
            accountDeletedRedirectInFlight = false;
          }, 1000);
        });

        return throwError(() => error);
      }

      if (
        isSubscriptionRequiredError(error) &&
        !isSubscriptionExemptUrl(router.url) &&
        !subscriptionRedirectInFlight
      ) {
        subscriptionRedirectInFlight = true;
        toastService.error('لا يوجد اشتراك نشط أو تم إلغاء الاشتراك. تم تسجيل خروجك تلقائياً.');

        // Clear local session and redirect immediately so a slow/failing logout API never leaves the user stuck.
        authService.clearSession();
        void router.navigate(['/auth/login'], { replaceUrl: true }).finally(() => {
          setTimeout(() => {
            subscriptionRedirectInFlight = false;
          }, 1000);
        });

        return throwError(() => error);
      }

      const is401 = error.status === 401;
      const isAuthError = is401 || error.status === 403;
      const canRefresh = !neverRefresh && Boolean(token) && Boolean(authService.refreshTokenValue());

      if (!isAuthError) {
        return throwError(() => error);
      }

      if (!canRefresh) {
        if (is401 && !neverRefresh) {
          authService.clearSession();
          void router.navigate(['/auth/login'], { replaceUrl: true });
        }
        return throwError(() => error);
      }

      if (!refreshInFlight$) {
        refreshInFlight$ = authService.refreshToken().pipe(
          shareReplay({ bufferSize: 1, refCount: false }),
          finalize(() => {
            refreshInFlight$ = null;
          })
        );
      }

      return refreshInFlight$.pipe(
        switchMap((refreshed) => {
          const newAccess = refreshed.accessToken;
          if (!newAccess) {
            if (is401) {
              authService.clearSession();
              void router.navigate(['/auth/login']);
            }
            return throwError(() => error);
          }

          const retryReq = req.clone({
            headers: headers.set('Authorization', `Bearer ${newAccess}`),
          });
          return next(retryReq);
        }),
        catchError(() => {
          if (is401) {
            authService.clearSession();
            void router.navigate(['/auth/login']);
          }
          return throwError(() => error);
        })
      );
    })
  );
};
