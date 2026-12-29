import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type { NotificationDto, PagginatedResult } from '../models';
import { buildParams, handleApiError, mapPaginated, unwrapData } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);

  getUnreadCount(): Observable<number> {
    return this.http.get<unknown>(ApiRoutes.notifications.count).pipe(
      map((res) => {
        const data = unwrapData<unknown>(res);
        if (typeof data === 'number') return data;
        if (typeof data === 'string') return Number(data) || 0;
        if (data && typeof data === 'object') {
          const obj = data as Record<string, unknown>;
          return Number(obj['count'] ?? obj['unreadCount'] ?? 0) || 0;
        }
        return 0;
      }),
      catchError(handleApiError('حدث خطأ في جلب عدد الإشعارات'))
    );
  }

  /**
   * Note: hits `/api/v1/notifications/pagginated` (preserves backend double-g spelling).
   * Calling this endpoint marks the returned notifications as read on the backend.
   */
  getNotifications(
    pageNumber = 1,
    pageSize = 20
  ): Observable<PagginatedResult<NotificationDto>> {
    const url = ApiRoutes.notifications.list + buildParams({ pageNumber, pageSize });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<NotificationDto>('حدث خطأ في جلب الإشعارات'));
  }
}
