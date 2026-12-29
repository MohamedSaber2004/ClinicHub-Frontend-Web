import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  AvailableSlotsDto,
  BookAppointmentRequest,
  ChangePasswordRequest,
  CreateDoctorRequest,
  DoctorDto,
  PagginatedResult,
  UpdateDoctorRequest,
} from '../models';
import { buildParams, handleApiError, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class ClinicDoctorService {
  private readonly http = inject(HttpClient);

  getDoctors(
    clinicId: string,
    pageNumber = 1,
    pageSize = 20,
    searchTerm?: string | null,
    specializationId?: string | null
  ): Observable<PagginatedResult<DoctorDto>> {
    const url =
      ApiRoutes.doctors.listByClinic(clinicId) +
      buildParams({
        pageNumber,
        pageSize,
        searchTerm: searchTerm?.trim(),
        specializationId,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<DoctorDto>('حدث خطأ في جلب أطباء العيادة'));
  }

  getDoctorById(id: string): Observable<DoctorDto | null> {
    return this.http
      .get<unknown>(ApiRoutes.doctors.getById(id))
      .pipe(mapData<DoctorDto | null>('حدث خطأ في جلب بيانات الطبيب'));
  }

  createDoctor(request: CreateDoctorRequest): Observable<DoctorDto> {
    return this.http
      .post<unknown>(ApiRoutes.doctors.create, request)
      .pipe(mapData<DoctorDto>('حدث خطأ في إضافة الطبيب'));
  }

  updateDoctor(id: string, request: UpdateDoctorRequest): Observable<DoctorDto> {
    return this.http
      .put<unknown>(ApiRoutes.doctors.update(id), request)
      .pipe(mapData<DoctorDto>('حدث خطأ في تحديث بيانات الطبيب'));
  }

  deleteDoctor(id: string): Observable<boolean> {
    return this.http.delete<unknown>(ApiRoutes.doctors.delete(id)).pipe(
      map(() => true),
      catchError(handleApiError('حدث خطأ في حذف الطبيب'))
    );
  }

  changeDoctorPassword(id: string, request: ChangePasswordRequest): Observable<boolean> {
    return this.http.put<unknown>(ApiRoutes.doctors.changePassword(id), request).pipe(
      map(() => true),
      catchError(handleApiError('حدث خطأ في تغيير كلمة مرور الطبيب'))
    );
  }

  getAvailableSlots(
    clinicId: string,
    doctorId: string,
    date: string
  ): Observable<AvailableSlotsDto | null> {
    const url =
      ApiRoutes.doctors.slots(clinicId, doctorId) + buildParams({ date });
    return this.http
      .get<unknown>(url)
      .pipe(mapData<AvailableSlotsDto | null>('حدث خطأ في جلب المواعيد المتاحة'));
  }

  bookAppointment(request: BookAppointmentRequest): Observable<string> {
    return this.http
      .post<unknown>(ApiRoutes.doctors.bookAppointment, request)
      .pipe(mapData<string>('حدث خطأ في حجز الموعد'));
  }
}
