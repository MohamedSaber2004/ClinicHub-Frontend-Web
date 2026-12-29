import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  AppointmentAcceptResponseDto,
  DoctorAppointmentDto,
  DoctorDashboardStatsDto,
  DoctorPatientDto,
  PagginatedResult,
  PatientAssessmentDto,
  PatientHistoryDto,
  RegisterPatientFromStaffRequest,
  RegisterPatientResultDto,
} from '../models';
import { parseAcceptResponse } from '../utils';
import { buildParams, handleApiError, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class DoctorDashboardService {
  private readonly http = inject(HttpClient);

  getStats(): Observable<DoctorDashboardStatsDto> {
    return this.http
      .get<unknown>(ApiRoutes.doctorDashboard.stats)
      .pipe(mapData<DoctorDashboardStatsDto>('حدث خطأ في جلب إحصائيات الطبيب'));
  }

  getRecentAppointments(limit = 5): Observable<DoctorAppointmentDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.doctorDashboard.recentAppointments(limit))
      .pipe(mapData<DoctorAppointmentDto[]>('حدث خطأ في جلب آخر المواعيد'));
  }

  getAppointments(
    status?: number | null,
    searchTerm?: string | null,
    startDate?: string | null,
    endDate?: string | null,
    pageNumber = 1,
    pageSize = 10
  ): Observable<PagginatedResult<DoctorAppointmentDto>> {
    const url =
      ApiRoutes.doctorDashboard.appointments +
      buildParams({
        pageNumber,
        pageSize,
        status: status ?? undefined,
        searchTerm: searchTerm?.trim(),
        startDate,
        endDate,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<DoctorAppointmentDto>('حدث خطأ في جلب المواعيد'));
  }

  updateStatus(
    id: string,
    status: number,
    notes?: string | null
  ): Observable<AppointmentAcceptResponseDto> {
    return this.http
      .put<unknown>(ApiRoutes.doctorDashboard.status(id), { status, notes })
      .pipe(
        map((res) => parseAcceptResponse(res)),
        catchError(handleApiError('حدث خطأ في تحديث حالة الموعد'))
      );
  }

  acceptAppointment(id: string): Observable<AppointmentAcceptResponseDto> {
    return this.http
      .put<unknown>(ApiRoutes.doctorDashboard.acceptAppointment(id), null)
      .pipe(
        map((res) => parseAcceptResponse(res)),
        catchError(handleApiError('حدث خطأ في قبول الموعد'))
      );
  }

  rejectAppointment(id: string, reason?: string | null): Observable<boolean> {
    return this.http
      .put<unknown>(ApiRoutes.doctorDashboard.rejectAppointment(id), { reason })
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في رفض الموعد'))
      );
  }

  completeAppointment(id: string): Observable<boolean> {
    return this.http
      .put<unknown>(ApiRoutes.doctorDashboard.completeAppointment(id), null)
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في إنهاء الموعد'))
      );
  }

  registerPatient(
    request: RegisterPatientFromStaffRequest
  ): Observable<RegisterPatientResultDto> {
    return this.http
      .post<unknown>(ApiRoutes.doctorDashboard.registerPatient, request)
      .pipe(mapData<RegisterPatientResultDto>('حدث خطأ في تسجيل المريض'));
  }

  getPatients(
    searchTerm?: string | null,
    pageNumber = 1,
    pageSize = 10
  ): Observable<PagginatedResult<DoctorPatientDto>> {
    const url =
      ApiRoutes.doctorDashboard.patients +
      buildParams({ pageNumber, pageSize, searchTerm: searchTerm?.trim() });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<DoctorPatientDto>('حدث خطأ في جلب قائمة المرضى'));
  }

  getPatientHistory(
    patientId: string,
    pageNumber = 1,
    pageSize = 10
  ): Observable<PagginatedResult<PatientHistoryDto>> {
    const url =
      ApiRoutes.doctorDashboard.patientHistory(patientId) +
      buildParams({ pageNumber, pageSize });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<PatientHistoryDto>('حدث خطأ في جلب سجل المريض'));
  }

  getPatientAssessment(patientId: string): Observable<PatientAssessmentDto | null> {
    return this.http
      .get<unknown>(ApiRoutes.doctorDashboard.patientAssessment(patientId))
      .pipe(mapData<PatientAssessmentDto | null>('حدث خطأ في جلب تقييم المريض'));
  }

  savePatientAssessment(
    patientId: string,
    assessment: PatientAssessmentDto
  ): Observable<boolean> {
    return this.http
      .post<unknown>(ApiRoutes.doctorDashboard.patientAssessment(patientId), assessment)
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في حفظ تقييم المريض'))
      );
  }
}
