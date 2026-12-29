import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  ApiResponse,
  ClinicDetailsDto,
  ClinicLookupDto,
  ClinicManagementDto,
  ClinicSettingsDto,
  CreateClinicRequest,
  GetAllClinicsPaginatedRequest,
  PagginatedResult,
  UpdateClinicRequest,
  UpdateClinicSettingsRequest,
} from '../models';
import { buildParams, mapApiResponse, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class ClinicService {
  private readonly http = inject(HttpClient);

  createClinic(request: CreateClinicRequest): Observable<ApiResponse<ClinicManagementDto>> {
    return this.http
      .post<unknown>(ApiRoutes.clinics.create, request)
      .pipe(mapApiResponse<ClinicManagementDto>('حدث خطأ في إنشاء العيادة'));
  }

  getAllClinicsForViewingOnly(): Observable<ApiResponse<ClinicLookupDto[]>> {
    return this.http
      .get<unknown>(ApiRoutes.doctors.getAllClinicsForViewingOnly)
      .pipe(mapApiResponse<ClinicLookupDto[]>('حدث خطأ في جلب قائمة العيادات'));
  }

  getAllClinicsPaginated(
    request: GetAllClinicsPaginatedRequest = {}
  ): Observable<PagginatedResult<ClinicManagementDto>> {
    const url =
      ApiRoutes.clinics.getAll +
      buildParams({
        PageNumber: request.pageNumber ?? 1,
        PageSize: request.pageSize ?? 10,
        SearchTerm: request.searchTerm?.trim(),
        Status: request.status ?? undefined,
        Name: request.name?.trim(),
        Email: request.email?.trim(),
        Phone: request.phone?.trim(),
        CreatedFrom: request.createdFrom,
        CreatedTo: request.createdTo,
        SortBy: request.sortBy,
        SortAscending: request.sortAscending,
      });

    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<ClinicManagementDto>('حدث خطأ في جلب العيادات'));
  }

  getClinicById(id: string): Observable<ApiResponse<ClinicManagementDto>> {
    return this.http
      .get<unknown>(ApiRoutes.clinics.getById(id))
      .pipe(mapApiResponse<ClinicManagementDto>('حدث خطأ في جلب بيانات العيادة'));
  }

  getClinicDetails(id: string): Observable<ApiResponse<ClinicDetailsDto>> {
    return this.http
      .get<unknown>(ApiRoutes.clinics.details(id))
      .pipe(mapApiResponse<ClinicDetailsDto>('حدث خطأ في جلب تفاصيل العيادة'));
  }

  /**
   * Sends `latitude`/`longitude` (matching backend PUT /admin/clinics/{id} contract).
   */
  updateClinic(request: UpdateClinicRequest): Observable<ApiResponse<ClinicManagementDto>> {
    return this.http
      .put<unknown>(ApiRoutes.clinics.update(request.id), request)
      .pipe(mapApiResponse<ClinicManagementDto>('حدث خطأ في تحديث العيادة'));
  }

  activateClinic(id: string): Observable<ApiResponse<ClinicManagementDto>> {
    return this.http
      .patch<unknown>(ApiRoutes.clinics.activate(id), null)
      .pipe(mapApiResponse<ClinicManagementDto>('حدث خطأ في تفعيل العيادة'));
  }

  deactivateClinic(id: string): Observable<ApiResponse<ClinicManagementDto>> {
    return this.http
      .patch<unknown>(ApiRoutes.clinics.deactivate(id), null)
      .pipe(mapApiResponse<ClinicManagementDto>('حدث خطأ في تعطيل العيادة'));
  }

  getClinicSettings(): Observable<ApiResponse<ClinicSettingsDto>> {
    return this.http
      .get<unknown>(ApiRoutes.clinics.settings)
      .pipe(mapApiResponse<ClinicSettingsDto>('حدث خطأ في جلب إعدادات العيادة'));
  }

  updateClinicSettings(
    request: UpdateClinicSettingsRequest
  ): Observable<ApiResponse<ClinicSettingsDto>> {
    return this.http
      .put<unknown>(ApiRoutes.clinics.settings, request)
      .pipe(mapApiResponse<ClinicSettingsDto>('حدث خطأ في تحديث إعدادات العيادة'));
  }
}
