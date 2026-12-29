import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  AppointmentsSummaryPointDto,
  ClinicBookingDto,
  ClinicDashboardStatsDto,
  ClinicOperationalReportDto,
  PagginatedResult,
  RevenueTrendPointDto,
} from '../models';
import { buildParams, handleApiError, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class ClinicDashboardService {
  private readonly http = inject(HttpClient);

  getStats(): Observable<ClinicDashboardStatsDto> {
    return this.http
      .get<unknown>(ApiRoutes.clinicDashboard.stats)
      .pipe(mapData<ClinicDashboardStatsDto>('حدث خطأ في جلب إحصائيات العيادة'));
  }

  getOperationalReport(
    period = 'week',
    doctorId?: string | null
  ): Observable<ClinicOperationalReportDto> {
    return this.http
      .get<unknown>(ApiRoutes.clinicDashboard.operationalReport(period, doctorId))
      .pipe(mapData<ClinicOperationalReportDto>('حدث خطأ في جلب التقرير التشغيلي'));
  }

  getRevenueTrend(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<RevenueTrendPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.clinicDashboard.revenueTrend(granularity, fromDate, toDate))
      .pipe(mapData<RevenueTrendPointDto[]>('حدث خطأ في جلب اتجاه الإيرادات'));
  }

  getAppointmentsSummary(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<AppointmentsSummaryPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.clinicDashboard.appointmentsSummary(granularity, fromDate, toDate))
      .pipe(mapData<AppointmentsSummaryPointDto[]>('حدث خطأ في جلب ملخص المواعيد'));
  }

  getBookings(
    status?: string | null,
    pageNumber = 1,
    pageSize = 20
  ): Observable<PagginatedResult<ClinicBookingDto>> {
    const url =
      ApiRoutes.clinicDashboard.bookings +
      buildParams({ pageNumber, pageSize, status });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<ClinicBookingDto>('حدث خطأ في جلب الحجوزات'));
  }

  acceptBooking(id: string): Observable<boolean> {
    return this.http
      .post<unknown>(ApiRoutes.clinicDashboard.acceptBooking, { id })
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في قبول الحجز'))
      );
  }

  rejectBooking(id: string, reason?: string | null): Observable<boolean> {
    return this.http
      .post<unknown>(ApiRoutes.clinicDashboard.rejectBooking, { id, reason })
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في رفض الحجز'))
      );
  }
}
