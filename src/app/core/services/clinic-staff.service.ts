import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  ChangePasswordRequest,
  CreateStaffRequest,
  PagginatedResult,
  StaffDto,
  UpdateStaffRequest,
} from '../models';
import { buildParams, handleApiError, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class ClinicStaffService {
  private readonly http = inject(HttpClient);

  getStaff(
    pageNumber = 1,
    pageSize = 20,
    searchTerm?: string | null,
    isActive?: boolean | null
  ): Observable<PagginatedResult<StaffDto>> {
    const url =
      ApiRoutes.staff.list +
      buildParams({
        pageNumber,
        pageSize,
        searchTerm: searchTerm?.trim(),
        isActive: isActive ?? undefined,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<StaffDto>('حدث خطأ في جلب الموظفين'));
  }

  getStaffById(id: string): Observable<StaffDto | null> {
    return this.http
      .get<unknown>(ApiRoutes.staff.getById(id))
      .pipe(mapData<StaffDto | null>('حدث خطأ في جلب بيانات الموظف'));
  }

  createStaff(request: CreateStaffRequest): Observable<string> {
    return this.http
      .post<unknown>(ApiRoutes.staff.create, request)
      .pipe(mapData<string>('حدث خطأ في إضافة الموظف'));
  }

  updateStaff(id: string, request: UpdateStaffRequest): Observable<boolean> {
    return this.http.put<unknown>(ApiRoutes.staff.update(id), request).pipe(
      map(() => true),
      catchError(handleApiError('حدث خطأ في تحديث بيانات الموظف'))
    );
  }

  deleteStaff(id: string): Observable<boolean> {
    return this.http.delete<unknown>(ApiRoutes.staff.delete(id)).pipe(
      map(() => true),
      catchError(handleApiError('حدث خطأ في حذف الموظف'))
    );
  }

  changeStaffPassword(id: string, request: ChangePasswordRequest): Observable<boolean> {
    return this.http.put<unknown>(ApiRoutes.staff.changePassword(id), request).pipe(
      map(() => true),
      catchError(handleApiError('حدث خطأ في تغيير كلمة مرور الموظف'))
    );
  }
}
