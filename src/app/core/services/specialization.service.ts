import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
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

  getActive(isFamous?: boolean | null): Observable<SpecializationDto[]> {
    const url =
      ApiRoutes.specializations.getActive +
      buildParams({ isFamous: isFamous ?? undefined });
    return this.http
      .get<unknown>(url)
      .pipe(mapData<SpecializationDto[]>('حدث خطأ في جلب التخصصات النشطة'));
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
      .pipe(mapData<string>('حدث خطأ في إنشاء التخصص'));
  }

  update(request: UpdateSpecializationRequest): Observable<SpecializationDto | null> {
    return this.http
      .put<unknown>(ApiRoutes.specializations.update, request)
      .pipe(mapData<SpecializationDto | null>('حدث خطأ في تحديث التخصص'));
  }

  delete(id: string): Observable<string> {
    return this.http
      .delete<unknown>(ApiRoutes.specializations.delete, { body: { id } })
      .pipe(mapData<string>('حدث خطأ في حذف التخصص'));
  }
}
