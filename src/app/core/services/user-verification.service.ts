import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiError } from '../auth/auth.service';
import { ApiRoutes } from '../constants/api-routes';
import type {
  ApiResponse,
  ApproveUserVerificationRequest,
  GetPendingVerificationsRequest,
  PagginatedResult,
  RejectUserVerificationRequest,
  UserVerificationDto,
} from '../models';
import { buildParams, handleApiError, unwrapApiResponse, unwrapPaginated } from './api-http.util';
import { AttachmentUrlResolverService } from './attachment-url-resolver.service';

@Injectable({ providedIn: 'root' })
export class UserVerificationService {
  private readonly http = inject(HttpClient);
  private readonly urlResolver = inject(AttachmentUrlResolverService);

  getPendingVerifications(
    request: GetPendingVerificationsRequest = {}
  ): Observable<PagginatedResult<UserVerificationDto>> {
    const url =
      ApiRoutes.verification.getPendingVerifications +
      buildParams({
        PageNumber: request.pageNumber ?? 1,
        PageSize: request.pageSize ?? 20,
      });

    return this.http.get<unknown>(url).pipe(
      map((res) => {
        const page = unwrapPaginated<UserVerificationDto>(res);
        page.items = page.items.map((item) => ({
          ...item,
          doctorImage: this.urlResolver.resolve(item.doctorImage),
          professionalPracticeCardImage: this.urlResolver.resolve(item.professionalPracticeCardImage),
          taxCardImage: this.urlResolver.resolve(item.taxCardImage),
          unionIdCardImage: this.urlResolver.resolve(item.unionIdCardImage),
        }));
        return page;
      }),
      catchError(handleApiError('حدث خطأ في جلب طلبات التحقق'))
    );
  }

  /**
   * Note: Path uses `userId` (NOT verification record `id`).
   * Defensively rejects ambiguous 200 `{ success: false }` / `{ data: null }` responses.
   */
  approveUserVerification(
    request: ApproveUserVerificationRequest
  ): Observable<ApiResponse<boolean>> {
    return this.http
      .post<unknown>(ApiRoutes.verification.approveUserVerification(request.userId), {
        userId: request.userId,
      })
      .pipe(
        map((res) => {
          const parsed = unwrapApiResponse<boolean>(res);
          if (!parsed.success || parsed.data === null || parsed.data === undefined) {
            throw new ApiError(
              parsed.statusCode || 422,
              parsed.message || 'تعذر تأكيد قبول الطلب من الخادم'
            );
          }
          return parsed;
        }),
        catchError((err: unknown) => {
          if (err instanceof ApiError) return throwError(() => err);
          return handleApiError('حدث خطأ في الموافقة على الطلب')(err as never);
        })
      );
  }

  /**
   * Note: Path uses `userId` (NOT verification record `id`).
   * Defensively rejects ambiguous 200 `{ success: false }` / `{ data: null }` responses.
   */
  rejectUserVerification(
    request: RejectUserVerificationRequest
  ): Observable<ApiResponse<boolean>> {
    return this.http
      .post<unknown>(ApiRoutes.verification.rejectUserVerification(request.userId), {
        userId: request.userId,
        notes: request.notes ?? undefined,
      })
      .pipe(
        map((res) => {
          const parsed = unwrapApiResponse<boolean>(res);
          if (!parsed.success || parsed.data === null || parsed.data === undefined) {
            throw new ApiError(
              parsed.statusCode || 422,
              parsed.message || 'تعذر تأكيد رفض الطلب من الخادم'
            );
          }
          return parsed;
        }),
        catchError((err: unknown) => {
          if (err instanceof ApiError) return throwError(() => err);
          return handleApiError('حدث خطأ في رفض الطلب')(err as never);
        })
      );
  }
}
