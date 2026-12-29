import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  AdminDashboardStatsDto,
  AdminUserOverviewDto,
  AppointmentsSummaryPointDto,
  ClinicsGrowthPointDto,
  RevenueTrendPointDto,
  SubscriptionsByPlanDto,
  TestPushResultDto,
  UsersGrowthPointDto,
} from '../models';
import { mapData } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class AdminDashboardService {
  private readonly http = inject(HttpClient);

  getStats(): Observable<AdminDashboardStatsDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.stats)
      .pipe(mapData<AdminDashboardStatsDto>('حدث خطأ في جلب إحصائيات لوحة الإدارة'));
  }

  getUserOverview(userId: string): Observable<AdminUserOverviewDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.userOverview(userId))
      .pipe(mapData<AdminUserOverviewDto>('حدث خطأ في جلب نظرة عامة على المستخدم'));
  }

  sendTestPush(userId: string, type: number): Observable<TestPushResultDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminDashboard.testPush(userId), { type })
      .pipe(mapData<TestPushResultDto>('حدث خطأ في إرسال إشعار الاختبار'));
  }

  getRevenueTrend(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<RevenueTrendPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.revenueTrend(granularity, fromDate, toDate))
      .pipe(mapData<RevenueTrendPointDto[]>('حدث خطأ في جلب اتجاه الإيرادات'));
  }

  getClinicsGrowth(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<ClinicsGrowthPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.clinicsGrowth(granularity, fromDate, toDate))
      .pipe(mapData<ClinicsGrowthPointDto[]>('حدث خطأ في جلب نمو العيادات'));
  }

  getSubscriptionsByPlan(
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<SubscriptionsByPlanDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.subscriptionsByPlan(fromDate, toDate))
      .pipe(mapData<SubscriptionsByPlanDto[]>('حدث خطأ في جلب الاشتراكات حسب الباقة'));
  }

  getUsersGrowth(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<UsersGrowthPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.usersGrowth(granularity, fromDate, toDate))
      .pipe(mapData<UsersGrowthPointDto[]>('حدث خطأ في جلب نمو المستخدمين'));
  }

  getAppointmentsSummary(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<AppointmentsSummaryPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.appointmentsSummary(granularity, fromDate, toDate))
      .pipe(mapData<AppointmentsSummaryPointDto[]>('حدث خطأ في جلب ملخص المواعيد'));
  }
}
