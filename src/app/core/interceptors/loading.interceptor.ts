import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../../shared/services/loading.service';

const SILENT_URL_PATTERNS = [
  '/notifications/unread-count',
  '/notifications?',
  '/auth/fcm-token',
  '/auth/refresh-token',
  '/auth/profile',
  '/subscriptions/my',
];

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const isSilent =
    req.headers.has('X-Silent-Request') ||
    SILENT_URL_PATTERNS.some((p) => req.url.toLowerCase().includes(p));

  if (isSilent) {
    const cleanReq = req.headers.has('X-Silent-Request')
      ? req.clone({ headers: req.headers.delete('X-Silent-Request') })
      : req;
    return next(cleanReq);
  }

  const loading = inject(LoadingService);
  loading.show();

  return next(req).pipe(finalize(() => loading.hide()));
};
