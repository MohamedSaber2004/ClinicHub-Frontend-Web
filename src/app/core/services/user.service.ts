import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  ApiResponse,
  ChangePasswordRequest,
  CreateUserRequest,
  EditUserRequest,
  EditUserRoleRequest,
  GetAllUsersRequest,
  PagginatedResult,
  UserResponseDto,
} from '../models';
import { handleApiError, mapApiResponse, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  getAllUsersPaginated(
    request: GetAllUsersRequest = {}
  ): Observable<PagginatedResult<UserResponseDto>> {
    const params = new URLSearchParams();
    params.set('PageNumber', String(request.pageNumber ?? 1));
    params.set('PageSize', String(request.pageSize ?? 20));
    if (request.userTypes?.length) {
      for (const t of request.userTypes) {
        params.append('UserTypes', String(t));
      }
    }
    if (request.searchTerm?.trim()) params.set('SearchTerm', request.searchTerm.trim());
    if (request.userId) params.set('UserId', request.userId);
    if (request.isUnassigned !== undefined && request.isUnassigned !== null) {
      params.set('IsUnassigned', String(request.isUnassigned));
    }
    if (request.clinicId) params.set('ClinicId', request.clinicId);

    const url = `${ApiRoutes.users.getAll}?${params.toString()}`;
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<UserResponseDto>('حدث خطأ في جلب المستخدمين'));
  }

  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.post<unknown>(ApiRoutes.users.changePassword, request).pipe(
      map(() => undefined),
      catchError(handleApiError('حدث خطأ في تغيير كلمة المرور'))
    );
  }

  createUser(request: CreateUserRequest): Observable<ApiResponse<string>> {
    return this.http
      .post<unknown>(ApiRoutes.users.create, request)
      .pipe(mapApiResponse<string>('حدث خطأ في إنشاء المستخدم'));
  }

  deleteUser(id: string): Observable<ApiResponse<boolean>> {
    return this.http
      .delete<unknown>(ApiRoutes.users.delete(id))
      .pipe(mapApiResponse<boolean>('حدث خطأ في حذف المستخدم'));
  }

  editUser(request: EditUserRequest): Observable<ApiResponse<boolean>> {
    return this.http
      .put<unknown>(ApiRoutes.users.editUser(request.id), request)
      .pipe(mapApiResponse<boolean>('حدث خطأ في تعديل المستخدم'));
  }

  editUserRole(request: EditUserRoleRequest): Observable<ApiResponse<boolean>> {
    return this.http
      .put<unknown>(ApiRoutes.users.editRole(request.id), request)
      .pipe(mapApiResponse<boolean>('حدث خطأ في تعديل صلاحية المستخدم'));
  }
}
