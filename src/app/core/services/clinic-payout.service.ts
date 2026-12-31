import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  ClinicPayoutAccountDto,
  ClinicPayoutRequestResultDto,
  ClinicPayoutSummaryDto,
  PagginatedResult,
  PayoutItemDto,
  RequestClinicPayoutRequest,
  UpsertPayoutAccountRequest,
} from '../models';
import { buildParams, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class ClinicPayoutService {
  private readonly http = inject(HttpClient);

  getSummary(): Observable<ClinicPayoutSummaryDto> {
    return this.http
      .get<unknown>(ApiRoutes.clinicPayouts.summary)
      .pipe(mapData<ClinicPayoutSummaryDto>('حدث خطأ في جلب ملخص التحويلات'));
  }

  getAccount(): Observable<ClinicPayoutAccountDto | null> {
    return this.http
      .get<unknown>(ApiRoutes.clinicPayouts.account)
      .pipe(mapData<ClinicPayoutAccountDto | null>('حدث خطأ في جلب بيانات حساب التحويل'));
  }

  upsertAccount(request: UpsertPayoutAccountRequest): Observable<ClinicPayoutAccountDto> {
    return this.http
      .put<unknown>(ApiRoutes.clinicPayouts.account, request)
      .pipe(mapData<ClinicPayoutAccountDto>('حدث خطأ في حفظ بيانات حساب التحويل'));
  }

  getHistory(pageNumber = 1, pageSize = 20): Observable<PagginatedResult<PayoutItemDto>> {
    const url =
      ApiRoutes.clinicPayouts.history + buildParams({ pageNumber, pageSize });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<PayoutItemDto>('حدث خطأ في جلب سجل التحويلات'));
  }

  requestPayout(request: RequestClinicPayoutRequest): Observable<ClinicPayoutRequestResultDto> {
    return this.http
      .post<unknown>(ApiRoutes.clinicPayouts.request, request)
      .pipe(mapData<ClinicPayoutRequestResultDto>('حدث خطأ في إرسال طلب صرف الأرباح'));
  }
}
