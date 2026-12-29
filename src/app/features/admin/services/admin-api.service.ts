import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { ApiError } from '../../../core/auth/auth.service';
import { ApiRoutes } from '../../../core/constants/api-routes';
import type {
  AdDto,
  AdPackageDto,
  AdminDashboardStatsDto,
  AdminPaymentDto,
  AdminUpsertPayoutAccountRequest,
  AdminUserOverviewDto,
  AdsOrderResponseDto,
  AppointmentsSummaryPointDto,
  ClinicAdSettingsDto,
  ClinicDetailsDto,
  ClinicLedgerCreditDto,
  ClinicLookupDto,
  ClinicManagementDto,
  ClinicPaymentsSummaryDto,
  ClinicsGrowthPointDto,
  CreateAdsOrderRequest,
  CreateClinicRequest,
  CreateManualPaymentRequest,
  CreatePayoutBatchRequest,
  CreateSubscriptionRequest,
  CreditClinicLedgerRequest,
  DoctorDto,
  EligibleClinicDto,
  GetAdminPaymentsRequest,
  GetAllClinicsPaginatedRequest,
  GetAllDoctorsRequest,
  GetPaginatedSubscriptionsRequest,
  NotificationDto,
  PagginatedResult,
  PaymentDetailDto,
  PaymentStatsDto,
  PayoutAccountAdminDto,
  PayoutBatchDto,
  PayoutBudgetDto,
  PayoutPreviewDto,
  PlanDto,
  PlatformSettingDto,
  RevenueTrendPointDto,
  RevokeSubscriptionRequest,
  SubscriptionDto,
  SubscriptionsByPlanDto,
  TestPushResultDto,
  UpdateClinicAdSettingsRequest,
  UpdateClinicRequest,
  UpdateDoctorRequest,
  UpsertAdPackageRequest,
  UsersGrowthPointDto,
} from '../../../core/models';
import {
  buildParams,
  handleApiError,
  mapData,
  mapPaginated,
  unwrapData,
} from '../../../core/services/api-http.util';

export interface PendingClinicItemDto {
  id: string;
  clinicId?: string;
  name?: string;
  nameAr?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  specializationName?: string;
  specializationNameAr?: string;
  phone?: string;
  email?: string;
  address?: string;
  createdAt?: string;
  status?: number;
  logo?: string | null;
  professionalPracticeCardImage?: string | null;
  taxCardImage?: string | null;
  unionIdCardImage?: string | null;
  [key: string]: unknown;
}

export interface RefundPaymentPayload {
  amount?: number | null;
  reason?: string | null;
}

export interface SendTestPushPayload {
  title?: string | null;
  body?: string | null;
  type?: number;
  link?: string | null;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);

  private emptyOn404<T>(fallback: T, errorMessage: string) {
    return (err: HttpErrorResponse): Observable<T> => {
      if (err.status === 404) return of(fallback);
      return handleApiError(errorMessage)(err);
    };
  }

  // ── Dashboard & Graphs ──────────────────────────────────────────────
  getDashboardStats(): Observable<AdminDashboardStatsDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.stats)
      .pipe(mapData<AdminDashboardStatsDto>('تعذر تحميل إحصائيات لوحة التحكم'));
  }

  getRevenueTrend(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<RevenueTrendPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.revenueTrend(granularity, fromDate, toDate))
      .pipe(
        map((res) => {
          const data = unwrapData<RevenueTrendPointDto[]>(res);
          return Array.isArray(data) ? data : [];
        }),
        catchError(this.emptyOn404<RevenueTrendPointDto[]>([], 'تعذر تحميل منحنى الإيرادات'))
      );
  }

  getClinicsGrowth(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<ClinicsGrowthPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.clinicsGrowth(granularity, fromDate, toDate))
      .pipe(
        map((res) => {
          const data = unwrapData<ClinicsGrowthPointDto[]>(res);
          return Array.isArray(data) ? data : [];
        }),
        catchError(this.emptyOn404<ClinicsGrowthPointDto[]>([], 'تعذر تحميل نمو العيادات'))
      );
  }

  getSubscriptionsByPlan(
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<SubscriptionsByPlanDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.subscriptionsByPlan(fromDate, toDate))
      .pipe(
        map((res) => {
          const data = unwrapData<SubscriptionsByPlanDto[]>(res);
          return Array.isArray(data) ? data : [];
        }),
        catchError(this.emptyOn404<SubscriptionsByPlanDto[]>([], 'تعذر تحميل توزيع الباقات'))
      );
  }

  getUsersGrowth(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<UsersGrowthPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.usersGrowth(granularity, fromDate, toDate))
      .pipe(
        map((res) => {
          const data = unwrapData<UsersGrowthPointDto[]>(res);
          return Array.isArray(data) ? data : [];
        }),
        catchError(this.emptyOn404<UsersGrowthPointDto[]>([], 'تعذر تحميل نمو المستخدمين'))
      );
  }

  getAppointmentsSummary(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null
  ): Observable<AppointmentsSummaryPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.appointmentsSummary(granularity, fromDate, toDate))
      .pipe(
        map((res) => {
          const data = unwrapData<AppointmentsSummaryPointDto[]>(res);
          return Array.isArray(data) ? data : [];
        }),
        catchError(this.emptyOn404<AppointmentsSummaryPointDto[]>([], 'تعذر تحميل ملخص المواعيد'))
      );
  }

  // ── Clinics ─────────────────────────────────────────────────────────
  getClinicsLookup(): Observable<ClinicLookupDto[]> {
    return this.http.get<unknown>(ApiRoutes.doctors.getAllClinicsForViewingOnly).pipe(
      map((res) => {
        const data = unwrapData<ClinicLookupDto[]>(res);
        return Array.isArray(data) ? data : [];
      }),
      catchError(handleApiError('تعذر تحميل قائمة العيادات'))
    );
  }

  getClinicsPaginated(
    request: GetAllClinicsPaginatedRequest = {}
  ): Observable<PagginatedResult<ClinicManagementDto>> {
    const url =
      ApiRoutes.clinics.getAll +
      buildParams({
        PageNumber: request.pageNumber ?? 1,
        PageSize: request.pageSize ?? 20,
        SearchTerm: request.searchTerm ?? undefined,
        Status: request.status ?? undefined,
        SortBy: request.sortBy ?? undefined,
        SortAscending: request.sortAscending ?? undefined,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<ClinicManagementDto>('تعذر تحميل العيادات'));
  }

  getClinicDetails(id: string): Observable<ClinicDetailsDto> {
    return this.http
      .get<unknown>(ApiRoutes.clinics.details(id))
      .pipe(mapData<ClinicDetailsDto>('تعذر تحميل تفاصيل العيادة'));
  }

  createClinic(request: CreateClinicRequest): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.clinics.create, request)
      .pipe(mapData<unknown>('تعذر إنشاء العيادة'));
  }

  updateClinic(id: string, request: UpdateClinicRequest): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.clinics.update(id), request)
      .pipe(mapData<unknown>('تعذر تحديث بيانات العيادة'));
  }

  activateClinic(id: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.clinics.activate(id), {})
      .pipe(mapData<unknown>('تعذر تفعيل العيادة'));
  }

  deactivateClinic(id: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.clinics.deactivate(id), {})
      .pipe(mapData<unknown>('تعذر تعطيل العيادة'));
  }

  // ── Doctors ─────────────────────────────────────────────────────────
  getDoctors(request: GetAllDoctorsRequest = {}): Observable<PagginatedResult<DoctorDto>> {
    const params = new URLSearchParams();
    params.set('PageNumber', String(request.pageNumber ?? 1));
    params.set('PageSize', String(request.pageSize ?? 20));
    if (request.searchTerm?.trim()) params.set('SearchTerm', request.searchTerm.trim());
    if (request.clinicId) params.set('ClinicId', request.clinicId);
    if (request.isUnassigned !== undefined && request.isUnassigned !== null) {
      params.set('IsUnassigned', String(request.isUnassigned));
    }
    if (request.userTypes?.length) {
      for (const t of request.userTypes) params.append('UserTypes', String(t));
    }
    const url = `${ApiRoutes.users.getAll}?${params.toString()}`;
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<DoctorDto>('تعذر تحميل قائمة الأطباء'));
  }

  getDoctorById(id: string): Observable<DoctorDto> {
    return this.http
      .get<unknown>(ApiRoutes.doctors.getById(id))
      .pipe(mapData<DoctorDto>('تعذر تحميل ملف الطبيب'));
  }

  updateDoctor(id: string, request: UpdateDoctorRequest): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.doctors.update(id), request)
      .pipe(mapData<unknown>('تعذر تحديث بيانات الطبيب'));
  }

  deleteDoctor(id: string): Observable<unknown> {
    return this.http
      .delete<unknown>(ApiRoutes.doctors.delete(id))
      .pipe(mapData<unknown>('تعذر حذف الطبيب'));
  }

  changeDoctorPassword(id: string, newPassword: string, confirmPassword: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.doctors.changePassword(id), { newPassword, confirmPassword })
      .pipe(mapData<unknown>('تعذر تغيير كلمة مرور الطبيب'));
  }

  // ── Pending Clinics ─────────────────────────────────────────────────
  getPendingClinics(): Observable<PendingClinicItemDto[]> {
    return this.http.get<unknown>(ApiRoutes.adminSubscriptions.pendingClinics).pipe(
      map((res) => {
        const data = unwrapData<PendingClinicItemDto[]>(res);
        return Array.isArray(data) ? data : [];
      }),
      catchError(handleApiError('تعذر تحميل طلبات العيادات المعلقة'))
    );
  }

  approveClinicRegistration(clinicId: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminSubscriptions.approveClinic(clinicId), { clinicId })
      .pipe(mapData<unknown>('تعذر اعتماد العيادة'));
  }

  rejectClinicRegistration(clinicId: string, reason?: string | null): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminSubscriptions.rejectClinic(clinicId), { clinicId, reason })
      .pipe(mapData<unknown>('تعذر رفض طلب العيادة'));
  }

  // ── Plans & Subscriptions ───────────────────────────────────────────
  getAdminPlans(): Observable<PlanDto[]> {
    return this.http.get<unknown>(ApiRoutes.adminSubscriptions.listPlans).pipe(
      map((res) => {
        const data = unwrapData<PlanDto[]>(res);
        return Array.isArray(data) ? data : [];
      }),
      catchError(handleApiError('تعذر تحميل الباقات'))
    );
  }

  createPlan(plan: Partial<PlanDto>): Observable<PlanDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminSubscriptions.createPlan, plan)
      .pipe(mapData<PlanDto>('تعذر إنشاء الباقة'));
  }

  updatePlan(id: string, plan: Partial<PlanDto>): Observable<PlanDto> {
    return this.http
      .put<unknown>(ApiRoutes.adminSubscriptions.updatePlan(id), plan)
      .pipe(mapData<PlanDto>('تعذر تحديث الباقة'));
  }

  deletePlan(id: string): Observable<unknown> {
    return this.http
      .delete<unknown>(ApiRoutes.adminSubscriptions.deletePlan(id))
      .pipe(mapData<unknown>('تعذر حذف الباقة'));
  }

  getSubscriptions(
    request: GetPaginatedSubscriptionsRequest = {}
  ): Observable<PagginatedResult<SubscriptionDto>> {
    const url =
      ApiRoutes.adminSubscriptions.listSubscriptions +
      buildParams({
        Status: request.status ?? undefined,
        PlanId: request.planId ?? undefined,
        ClinicId: request.clinicId ?? undefined,
        PageNumber: request.pageNumber ?? 1,
        PageSize: request.pageSize ?? 20,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<SubscriptionDto>('تعذر تحميل الاشتراكات'));
  }

  createSubscription(request: CreateSubscriptionRequest): Observable<SubscriptionDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminSubscriptions.createSubscription, request)
      .pipe(mapData<SubscriptionDto>('تعذر إنشاء الاشتراك'));
  }

  revokeSubscription(request: RevokeSubscriptionRequest): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminSubscriptions.revokeSubscription(request.subscriptionId), request)
      .pipe(mapData<unknown>('تعذر إلغاء الاشتراك'));
  }

  // ── Payments & Platform Settings ────────────────────────────────────
  getPayments(request: GetAdminPaymentsRequest = {}): Observable<PagginatedResult<AdminPaymentDto>> {
    const url =
      ApiRoutes.adminPayments.list +
      buildParams({
        PageNumber: request.pageNumber ?? 1,
        PageSize: request.pageSize ?? 20,
        Type: request.type ?? undefined,
        Status: request.status ?? undefined,
        Method: request.method ?? undefined,
        FromDate: request.fromDate ?? undefined,
        ToDate: request.toDate ?? undefined,
        SearchTerm: request.searchTerm ?? undefined,
        ClinicId: request.clinicId ?? undefined,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<AdminPaymentDto>('تعذر تحميل المدفوعات'));
  }

  getPaymentStats(month?: string | null): Observable<PaymentStatsDto> {
    const url = ApiRoutes.adminPayments.stats + buildParams({ month: month ?? undefined });
    return this.http
      .get<unknown>(url)
      .pipe(mapData<PaymentStatsDto>('تعذر تحميل إحصائيات المدفوعات'));
  }

  getClinicsPaymentsSummary(
    pageNumber = 1,
    pageSize = 10,
    search?: string | null
  ): Observable<PagginatedResult<ClinicPaymentsSummaryDto>> {
    const url =
      ApiRoutes.adminPayments.clinicsSummary +
      buildParams({ PageNumber: pageNumber, PageSize: pageSize, SearchTerm: search ?? undefined });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<ClinicPaymentsSummaryDto>('تعذر تحميل ملخص مدفوعات العيادات'));
  }

  getPaymentDetail(id: string): Observable<PaymentDetailDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminPayments.detail(id))
      .pipe(mapData<PaymentDetailDto>('تعذر تحميل تفاصيل المعاملة'));
  }

  createManualPayment(request: CreateManualPaymentRequest): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayments.manual, request)
      .pipe(mapData<unknown>('تعذر تسجيل الدفعة اليدوية'));
  }

  refundPayment(id: string, payload: RefundPaymentPayload): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayments.refund(id), payload)
      .pipe(mapData<unknown>('تعذر تنفيذ استرداد المبلغ'));
  }

  getPlatformSettings(): Observable<PlatformSettingDto> {
    return this.http
      .get<unknown>(ApiRoutes.platformSettings.get)
      .pipe(mapData<PlatformSettingDto>('تعذر تحميل إعدادات المنصة'));
  }

  updatePlatformSettings(payload: Partial<PlatformSettingDto>): Observable<PlatformSettingDto> {
    return this.http
      .put<unknown>(ApiRoutes.platformSettings.update, payload)
      .pipe(mapData<PlatformSettingDto>('تعذر تحديث إعدادات المنصة'));
  }

  // ── Payouts ─────────────────────────────────────────────────────────
  getPayoutPreview(): Observable<PayoutPreviewDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminPayouts.preview)
      .pipe(mapData<PayoutPreviewDto>('تعذر تحميل معاينة المستحقات'));
  }

  getPayoutBudget(): Observable<PayoutBudgetDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminPayouts.budget)
      .pipe(mapData<PayoutBudgetDto>('تعذر تحميل رصيد بوابة التحويل'));
  }

  getPayoutAccounts(
    status?: number | null,
    search?: string | null
  ): Observable<PayoutAccountAdminDto[]> {
    const url =
      ApiRoutes.adminPayouts.accounts +
      buildParams({ status: status ?? undefined, search: search ?? undefined });
    return this.http.get<unknown>(url).pipe(
      map((res) => {
        const data = unwrapData<PayoutAccountAdminDto[]>(res);
        return Array.isArray(data) ? data : [];
      }),
      catchError(handleApiError('تعذر تحميل حسابات التحويل'))
    );
  }

  verifyPayoutAccount(id: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.verify(id), {})
      .pipe(mapData<unknown>('تعذر توثيق حساب التحويل'));
  }

  rejectPayoutAccount(id: string, reason: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.reject(id), { reason })
      .pipe(mapData<unknown>('تعذر رفض حساب التحويل'));
  }

  upsertClinicPayoutAccount(request: AdminUpsertPayoutAccountRequest): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.adminPayouts.upsertClinicAccount(request.clinicId), request)
      .pipe(mapData<unknown>('تعذر حفظ حساب التحويل للعيادة'));
  }

  creditClinicLedger(request: CreditClinicLedgerRequest): Observable<ClinicLedgerCreditDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.creditClinic, request)
      .pipe(mapData<ClinicLedgerCreditDto>('تعذر إضافة رصيد للعيادة'));
  }

  getPayoutBatches(
    pageNumber = 1,
    pageSize = 20,
    status?: number | null
  ): Observable<PagginatedResult<PayoutBatchDto>> {
    const url =
      ApiRoutes.adminPayouts.batches +
      buildParams({
        PageNumber: pageNumber,
        PageSize: pageSize,
        Status: status ?? undefined,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<PayoutBatchDto>('تعذر تحميل دفعات التحويل'));
  }

  createPayoutBatch(request: CreatePayoutBatchRequest): Observable<PayoutBatchDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.batches, request)
      .pipe(mapData<PayoutBatchDto>('تعذر إنشاء دفعة التحويل'));
  }

  approvePayoutBatch(id: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.approve(id), {})
      .pipe(mapData<unknown>('تعذر اعتماد دفعة التحويل'));
  }

  executePayoutBatch(id: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.execute(id), {})
      .pipe(mapData<unknown>('تعذر تنفيذ دفعة التحويل'));
  }

  cancelPayoutBatch(id: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.cancel(id), {})
      .pipe(mapData<unknown>('تعذر إلغاء دفعة التحويل'));
  }

  reconcilePayoutBatch(id: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.reconcile(id), {})
      .pipe(mapData<unknown>('تعذر مطابقة دفعة التحويل'));
  }

  retryPayoutItem(itemId: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.retryItem(itemId), {})
      .pipe(mapData<unknown>('تعذر إعادة محاولة التحويل'));
  }

  // ── Ads & Ad Packages ───────────────────────────────────────────────
  getAds(
    pageNumber = 1,
    pageSize = 20,
    status?: number | null
  ): Observable<PagginatedResult<AdDto>> {
    const url =
      ApiRoutes.adminAds.list +
      buildParams({ PageNumber: pageNumber, PageSize: pageSize, Status: status ?? undefined });
    return this.http.get<unknown>(url).pipe(mapPaginated<AdDto>('تعذر تحميل الإعلانات'));
  }

  getAdPackages(): Observable<AdPackageDto[]> {
    return this.http.get<unknown>(ApiRoutes.adminAds.packages).pipe(
      map((res) => {
        const data = unwrapData<AdPackageDto[]>(res);
        return Array.isArray(data) ? data : [];
      }),
      catchError(handleApiError('تعذر تحميل باقات الإعلانات'))
    );
  }

  getEligibleClinicsForAds(): Observable<EligibleClinicDto[]> {
    return this.http.get<unknown>(ApiRoutes.adminAds.eligibleClinics).pipe(
      map((res) => {
        const data = unwrapData<EligibleClinicDto[]>(res);
        return Array.isArray(data) ? data : [];
      }),
      catchError(handleApiError('تعذر تحميل العيادات المؤهلة للإعلانات'))
    );
  }

  createAdPackage(request: UpsertAdPackageRequest): Observable<AdPackageDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminAds.packages, request)
      .pipe(mapData<AdPackageDto>('تعذر إنشاء باقة الإعلان'));
  }

  updateAdPackage(id: string, request: UpsertAdPackageRequest): Observable<AdPackageDto> {
    return this.http
      .put<unknown>(ApiRoutes.adminAds.package(id), request)
      .pipe(mapData<AdPackageDto>('تعذر تحديث باقة الإعلان'));
  }

  deleteAdPackage(id: string): Observable<unknown> {
    return this.http
      .delete<unknown>(ApiRoutes.adminAds.package(id))
      .pipe(mapData<unknown>('تعذر حذف باقة الإعلان'));
  }

  deactivateAd(id: string, reason: string): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.adminAds.deactivate(id), { reason })
      .pipe(mapData<unknown>('تعذر إيقاف الإعلان'));
  }

  createAdsOrder(request: CreateAdsOrderRequest): Observable<AdsOrderResponseDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminAds.orders, request)
      .pipe(mapData<AdsOrderResponseDto>('تعذر إنشاء طلب الإعلان'));
  }

  getClinicAdSettings(): Observable<ClinicAdSettingsDto[]> {
    return this.http.get<unknown>(ApiRoutes.adminAds.clinicAdSettings).pipe(
      map((res) => {
        const data = unwrapData<ClinicAdSettingsDto[]>(res);
        return Array.isArray(data) ? data : [];
      }),
      catchError(handleApiError('تعذر تحميل إعدادات إعلانات العيادات'))
    );
  }

  updateClinicAdSettings(
    clinicId: string,
    request: UpdateClinicAdSettingsRequest
  ): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.adminAds.clinicAdSettingsById(clinicId), request)
      .pipe(mapData<unknown>('تعذر تحديث إعدادات إعلانات العيادة'));
  }

  // ── Users Overview & Test Push ──────────────────────────────────────
  getUserOverview(id: string): Observable<AdminUserOverviewDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminDashboard.userOverview(id))
      .pipe(mapData<AdminUserOverviewDto>('تعذر تحميل ملف المستخدم'));
  }

  sendTestPush(userId: string, payload: SendTestPushPayload): Observable<TestPushResultDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminDashboard.testPush(userId), payload)
      .pipe(
        map((res) => unwrapData<TestPushResultDto>(res)),
        catchError((err: unknown) => {
          if (err instanceof ApiError) return throwError(() => err);
          return handleApiError('تعذر إرسال إشعار الاختبار')(err as HttpErrorResponse);
        })
      );
  }

  // ── Notifications ───────────────────────────────────────────────────
  getNotifications(pageNumber = 1, pageSize = 20): Observable<PagginatedResult<NotificationDto>> {
    const url =
      ApiRoutes.notifications.list +
      buildParams({ PageNumber: pageNumber, PageSize: pageSize });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<NotificationDto>('تعذر تحميل الإشعارات'));
  }
}
