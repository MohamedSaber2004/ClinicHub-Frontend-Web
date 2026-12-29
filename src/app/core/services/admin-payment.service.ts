import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  AdPackageDto,
  AdminPaymentDto,
  AdsOrderResponseDto,
  ClinicPaymentsSummaryDto,
  CreateAdsOrderRequest,
  CreateManualPaymentRequest,
  EligibleClinicDto,
  GetAdminPaymentsRequest,
  PagginatedResult,
  PaymentDetailDto,
  PaymentStatsDto,
} from '../models';
import { buildParams, handleApiError, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class AdminPaymentService {
  private readonly http = inject(HttpClient);

  getPayments(
    request: GetAdminPaymentsRequest = {}
  ): Observable<PagginatedResult<AdminPaymentDto>> {
    const url =
      ApiRoutes.adminPayments.list +
      buildParams({
        PageNumber: request.pageNumber ?? 1,
        PageSize: request.pageSize ?? 20,
        Type: request.type ?? undefined,
        Status: request.status ?? undefined,
        Method: request.method ?? undefined,
        FromDate: request.fromDate,
        ToDate: request.toDate,
        SearchTerm: request.searchTerm?.trim(),
        ClinicId: request.clinicId,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<AdminPaymentDto>('حدث خطأ في جلب المدفوعات'));
  }

  getClinicsSummary(
    fromDate?: string | null,
    toDate?: string | null,
    searchTerm?: string | null,
    pageNumber = 1,
    pageSize = 20
  ): Observable<PagginatedResult<ClinicPaymentsSummaryDto>> {
    const url =
      ApiRoutes.adminPayments.clinicsSummary +
      buildParams({
        PageNumber: pageNumber,
        PageSize: pageSize,
        FromDate: fromDate,
        ToDate: toDate,
        SearchTerm: searchTerm?.trim(),
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<ClinicPaymentsSummaryDto>('حدث خطأ في جلب ملخص مدفوعات العيادات'));
  }

  getPaymentDetail(id: string): Observable<PaymentDetailDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminPayments.detail(id))
      .pipe(mapData<PaymentDetailDto>('حدث خطأ في جلب تفاصيل الدفعة'));
  }

  getPaymentStats(
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<PaymentStatsDto> {
    const url =
      ApiRoutes.adminPayments.stats +
      buildParams({ FromDate: fromDate, ToDate: toDate });
    return this.http
      .get<unknown>(url)
      .pipe(mapData<PaymentStatsDto>('حدث خطأ في جلب إحصائيات المدفوعات'));
  }

  createManualPayment(request: CreateManualPaymentRequest): Observable<AdminPaymentDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayments.manual, request)
      .pipe(mapData<AdminPaymentDto>('حدث خطأ في تسجيل الدفع اليدوي'));
  }

  refundPayment(id: string, reason?: string | null): Observable<boolean> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayments.refund(id), { reason })
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في استرداد الدفعة'))
      );
  }

  getEligibleClinics(): Observable<EligibleClinicDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminAds.eligibleClinics)
      .pipe(mapData<EligibleClinicDto[]>('حدث خطأ في جلب العيادات المؤهلة'));
  }

  getAdPackages(): Observable<AdPackageDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminAds.packages)
      .pipe(mapData<AdPackageDto[]>('حدث خطأ في جلب باقات الإعلانات'));
  }

  createAdsOrder(request: CreateAdsOrderRequest): Observable<AdsOrderResponseDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminAds.orders, request)
      .pipe(mapData<AdsOrderResponseDto>('حدث خطأ في إنشاء طلب الإعلان'));
  }
}
