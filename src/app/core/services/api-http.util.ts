import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiError } from '../auth/auth.service';
import type { ApiResponse, PagginatedResult } from '../models';
import { extractApiErrorMessage } from '../utils';

export function unwrapData<T>(body: unknown): T {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    if ('data' in record && record['data'] !== undefined) {
      return record['data'] as T;
    }
    if ('Data' in record && record['Data'] !== undefined) {
      return record['Data'] as T;
    }
  }
  return body as T;
}

export function unwrapApiResponse<T>(body: unknown): ApiResponse<T> {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    const success = Boolean(record['success'] ?? record['Success'] ?? true);
    const data = (record['data'] ?? record['Data'] ?? null) as T | null;
    const message = (record['message'] ?? record['Message'] ?? null) as string | null;
    const statusCode = Number(record['statusCode'] ?? record['StatusCode'] ?? 200);
    return { success, data, message, statusCode };
  }
  return { success: true, data: body as T, message: null, statusCode: 200 };
}

export function unwrapPaginated<T>(body: unknown): PagginatedResult<T> {
  const raw = unwrapData<unknown>(body);
  if (Array.isArray(raw)) {
    return {
      items: raw as T[],
      pageNumber: 1,
      pageSize: raw.length || 20,
      totalPages: raw.length > 0 ? 1 : 0,
      totalCount: raw.length,
    };
  }
  if (!raw || typeof raw !== 'object') {
    return { items: [], pageNumber: 1, pageSize: 20, totalPages: 0, totalCount: 0 };
  }
  const obj = raw as Record<string, unknown>;
  const items = (obj['items'] ?? obj['Items'] ?? []) as T[];
  return {
    items: Array.isArray(items) ? items : [],
    pageNumber: Number(obj['pageNumber'] ?? obj['PageNumber'] ?? 1),
    pageSize: Number(obj['pageSize'] ?? obj['PageSize'] ?? 20),
    totalPages: Number(obj['totalPages'] ?? obj['TotalPages'] ?? 0),
    totalCount: Number(obj['totalCount'] ?? obj['TotalCount'] ?? (Array.isArray(items) ? items.length : 0)),
  };
}

export function handleApiError(fallbackMessage: string) {
  return (err: HttpErrorResponse): Observable<never> => {
    const msg = extractApiErrorMessage(err.error, fallbackMessage);
    return throwError(() => new ApiError(err.status || 500, msg, err.error));
  };
}

export function mapData<T>(fallbackMessage: string) {
  return (source: Observable<unknown>): Observable<T> =>
    source.pipe(
      map((res) => unwrapData<T>(res)),
      catchError(handleApiError(fallbackMessage))
    );
}

export function mapPaginated<T>(fallbackMessage: string) {
  return (source: Observable<unknown>): Observable<PagginatedResult<T>> =>
    source.pipe(
      map((res) => unwrapPaginated<T>(res)),
      catchError(handleApiError(fallbackMessage))
    );
}

export function mapApiResponse<T>(fallbackMessage: string) {
  return (source: Observable<unknown>): Observable<ApiResponse<T>> =>
    source.pipe(
      map((res) => unwrapApiResponse<T>(res)),
      catchError(handleApiError(fallbackMessage))
    );
}

export function buildParams(entries: Record<string, string | number | boolean | null | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}
