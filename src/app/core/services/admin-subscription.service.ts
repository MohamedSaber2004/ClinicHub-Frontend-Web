import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  CancelSubscriptionResponseDto,
  CreateSubscriptionRequest,
  GetPaginatedSubscriptionsRequest,
  PagginatedResult,
  PlanDto,
  RevokeSubscriptionRequest,
  SubscriptionDto,
} from '../models';
import { buildParams, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class AdminSubscriptionService {
  private readonly http = inject(HttpClient);

  getSubscriptions(
    request: GetPaginatedSubscriptionsRequest = {}
  ): Observable<PagginatedResult<SubscriptionDto>> {
    const url =
      ApiRoutes.adminSubscriptions.listSubscriptions +
      buildParams({
        status: request.status ?? undefined,
        planId: request.planId,
        clinicId: request.clinicId,
        pageNumber: request.pageNumber ?? 1,
        pageSize: request.pageSize ?? 20,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<SubscriptionDto>('حدث خطأ في جلب الاشتراكات'));
  }

  createSubscription(request: CreateSubscriptionRequest): Observable<SubscriptionDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminSubscriptions.createSubscription, request)
      .pipe(mapData<SubscriptionDto>('حدث خطأ في إنشاء الاشتراك'));
  }

  revokeSubscription(
    request: RevokeSubscriptionRequest
  ): Observable<CancelSubscriptionResponseDto> {
    return this.http
      .post<unknown>(
        ApiRoutes.adminSubscriptions.revokeSubscription(request.subscriptionId),
        {
          refundAmount: request.refundAmount ?? undefined,
          reason: request.reason ?? undefined,
        }
      )
      .pipe(mapData<CancelSubscriptionResponseDto>('حدث خطأ في إلغاء الاشتراك'));
  }

  getAllPlans(): Observable<PlanDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminSubscriptions.listPlans)
      .pipe(mapData<PlanDto[]>('حدث خطأ في جلب الباقات'));
  }

  createPlan(plan: Partial<PlanDto>): Observable<PlanDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminSubscriptions.createPlan, plan)
      .pipe(mapData<PlanDto>('حدث خطأ في إنشاء الباقة'));
  }

  updatePlan(id: string, plan: Partial<PlanDto>): Observable<PlanDto> {
    return this.http
      .put<unknown>(ApiRoutes.adminSubscriptions.updatePlan(id), plan)
      .pipe(mapData<PlanDto>('حدث خطأ في تحديث الباقة'));
  }

  deletePlan(id: string): Observable<string> {
    return this.http
      .delete<unknown>(ApiRoutes.adminSubscriptions.deletePlan(id))
      .pipe(mapData<string>('حدث خطأ في حذف الباقة'));
  }
}
