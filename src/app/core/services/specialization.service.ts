import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, shareReplay, tap, throwError } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  ApiResponse,
  CreateSpecializationRequest,
  PagginatedResult,
  SpecializationDto,
  UpdateSpecializationRequest,
} from '../models';
import { buildParams, mapApiResponse, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class SpecializationService {
  private readonly http = inject(HttpClient);
  private readonly activeCache = new Map<string, Observable<SpecializationDto[]>>();

  clearCache(): void {
    this.activeCache.clear();
  }

  getActive(isFamous?: boolean | null): Observable<SpecializationDto[]> {
    const key = String(isFamous ?? 'all');
    const cached = this.activeCache.get(key);
    if (cached) {
      return cached;
    }

    const url =
      ApiRoutes.specializations.getActive +
      buildParams({ isFamous: isFamous ?? undefined });
    const req$ = this.http.get<unknown>(url).pipe(
      mapData<SpecializationDto[]>('حدث خطأ في جلب التخصصات النشطة'),
      catchError((err) => {
        this.activeCache.delete(key);
        return throwError(() => err);
      }),
      shareReplay({ bufferSize: 1, refCount: false })
    );
    this.activeCache.set(key, req$);
    return req$;
  }

  getAll(
    pageNumber = 1,
    pageSize = 20,
    isFamous?: boolean | null,
    isActive?: boolean | null
  ): Observable<PagginatedResult<SpecializationDto>> {
    const url =
      ApiRoutes.specializations.getAll +
      buildParams({
        PageNumber: pageNumber,
        PageSize: pageSize,
        IsFamous: isFamous ?? undefined,
        IsActive: isActive ?? undefined,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<SpecializationDto>('حدث خطأ في جلب التخصصات'));
  }

  getById(id: string): Observable<ApiResponse<SpecializationDto | null>> {
    return this.http
      .get<unknown>(ApiRoutes.specializations.getById(id))
      .pipe(mapApiResponse<SpecializationDto | null>('حدث خطأ في جلب التخصص'));
  }

  create(request: CreateSpecializationRequest): Observable<string> {
    return this.http
      .post<unknown>(ApiRoutes.specializations.create, request)
      .pipe(
        mapData<string>('حدث خطأ في إنشاء التخصص'),
        tap(() => this.clearCache())
      );
  }

  update(request: UpdateSpecializationRequest): Observable<SpecializationDto | null> {
    return this.http
      .put<unknown>(ApiRoutes.specializations.update, request)
      .pipe(
        mapData<SpecializationDto | null>('حدث خطأ في تحديث التخصص'),
        tap(() => this.clearCache())
      );
  }

  delete(id: string): Observable<string> {
    return this.http
      .delete<unknown>(ApiRoutes.specializations.delete, { body: { id } })
      .pipe(
        mapData<string>('حدث خطأ في حذف التخصص'),
        tap(() => this.clearCache())
      );
  }
}
