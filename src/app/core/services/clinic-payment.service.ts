import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  AppointmentPaymentDto,
  AppointmentRevenueStatsDto,
  PagginatedResult,
} from '../models';
import { buildParams, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class ClinicPaymentService {
  private readonly http = inject(HttpClient);

  getAppointmentPayments(
    status?: number | null,
    method?: number | null,
    pageNumber = 1,
    pageSize = 10
  ): Observable<PagginatedResult<AppointmentPaymentDto>> {
    const url =
      ApiRoutes.appointmentPayments.appointments +
      buildParams({
        pageNumber,
        pageSize,
        status: status ?? undefined,
        method: method ?? undefined,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<AppointmentPaymentDto>('حدث خطأ في جلب مدفوعات الحجوزات'));
  }

  getAppointmentRevenueStats(): Observable<AppointmentRevenueStatsDto> {
    return this.http
      .get<unknown>(ApiRoutes.appointmentPayments.stats)
      .pipe(mapData<AppointmentRevenueStatsDto>('حدث خطأ في جلب إحصائيات إيرادات الحجوزات'));
  }
}
