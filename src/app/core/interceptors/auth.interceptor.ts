import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import type { AuthResponseDto } from '../models';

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

      const is401 = error.status === 401;
      const isAuthError = is401 || error.status === 403;
      const canRefresh = !neverRefresh && Boolean(token) && Boolean(authService.refreshTokenValue());

      if (!isAuthError || !canRefresh) {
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
