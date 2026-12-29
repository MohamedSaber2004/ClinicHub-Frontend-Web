import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  AppointmentAcceptResponseDto,
  PagginatedResult,
  RegisterPatientFromStaffRequest,
  RegisterPatientResultDto,
  StaffAppointmentDto,
  StaffDashboardStatsDto,
  StaffDoctorDto,
  StaffDoctorScheduleDto,
  StaffQueueItemDto,
} from '../models';
import { parseAcceptResponse } from '../utils';
import { buildParams, handleApiError, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class StaffDashboardService {
  private readonly http = inject(HttpClient);

  getStats(): Observable<StaffDashboardStatsDto> {
    return this.http
      .get<unknown>(ApiRoutes.staffDashboard.stats)
      .pipe(mapData<StaffDashboardStatsDto>('حدث خطأ في جلب إحصائيات الاستقبال'));
  }

  getAppointments(
    status?: string | null,
    date?: string | null,
    patientName?: string | null,
    pageNumber = 1,
    pageSize = 10
  ): Observable<PagginatedResult<StaffAppointmentDto>> {
    const url =
      ApiRoutes.staffDashboard.appointments +
      buildParams({ pageNumber, pageSize, status, date, patientName });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<StaffAppointmentDto>('حدث خطأ في جلب المواعيد'));
  }

  getQueue(): Observable<StaffQueueItemDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.staffDashboard.queue)
      .pipe(mapData<StaffQueueItemDto[]>('حدث خطأ في جلب قائمة الانتظار'));
  }

  approveAppointment(id: string): Observable<AppointmentAcceptResponseDto> {
    return this.http
      .put<unknown>(ApiRoutes.staffDashboard.approve(id), null)
      .pipe(
        map((res) => parseAcceptResponse(res)),
        catchError(handleApiError('حدث خطأ في قبول الموعد'))
      );
  }

  rejectAppointment(id: string, reason?: string | null): Observable<boolean> {
    return this.http
      .put<unknown>(ApiRoutes.staffDashboard.reject(id), { reason })
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في رفض الموعد'))
      );
  }

  checkInPatient(id: string): Observable<boolean> {
    return this.http
      .put<unknown>(ApiRoutes.staffDashboard.checkIn(id), null)
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في تسجيل حضور المريض'))
      );
  }

  completeAppointment(id: string): Observable<boolean> {
    return this.http
      .put<unknown>(ApiRoutes.staffDashboard.complete(id), null)
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في إنهاء الموعد'))
      );
  }

  registerPatient(
    request: RegisterPatientFromStaffRequest
  ): Observable<RegisterPatientResultDto> {
    return this.http
      .post<unknown>(ApiRoutes.staffDashboard.registerPatient, request)
      .pipe(mapData<RegisterPatientResultDto>('حدث خطأ في تسجيل المريض'));
  }

  getDoctors(): Observable<StaffDoctorDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.staffDashboard.doctors)
      .pipe(mapData<StaffDoctorDto[]>('حدث خطأ في جلب أطباء العيادة'));
  }

  getDoctorSchedule(doctorId: string, date?: string | null): Observable<StaffDoctorScheduleDto> {
    const url =
      ApiRoutes.staffDashboard.doctorSchedule(doctorId) + buildParams({ date });
    return this.http
      .get<unknown>(url)
      .pipe(mapData<StaffDoctorScheduleDto>('حدث خطأ في جلب جدول الطبيب'));
  }
}
