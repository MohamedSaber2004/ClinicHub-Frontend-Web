import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { ApiRoutes } from '../../../core/constants/api-routes';
import {
  buildParams,
  handleApiError,
  mapData,
  mapPaginated,
  unwrapData,
} from '../../../core/services/api-http.util';
import type {
  AdDto,
  AdPackageDto,
  AdsOrderResponseDto,
  AppointmentAcceptResponseDto,
  AppointmentPaymentDto,
  AppointmentRevenueStatsDto,
  AppointmentsSummaryPointDto,
  ClinicDashboardStatsDto,
  ClinicDetailsDto,
  ClinicOperationalReportDto,
  ClinicPayoutAccountDto,
  ClinicPayoutSummaryDto,
  ClinicSettingsDto,
  CreateAdsOrderRequest,
  CreateDoctorRequest,
  CreateStaffRequest,
  DoctorAppointmentDto,
  DoctorAvailabilityDto,
  DoctorDto,
  DoctorPatientDto,
  NotificationDto,
  PagginatedResult,
  PatientAssessmentDto,
  PatientHistoryDto,
  PayoutItemDto,
  RatingDto,
  ReplaceWeeklyAvailabilityRequest,
  RevenueTrendPointDto,
  StaffDto,
  UpdateClinicRequest,
  UpdateClinicSettingsRequest,
  UpdateDoctorRequest,
  UpdateStaffRequest,
  UpsertPayoutAccountRequest,
} from '../../../core/models';

export interface RegisterPatientRequest {
  doctorId: string;
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  age?: number | null;
  gender: number;
  appointmentType: number;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  complaint: string;
  chronicDiseases?: string | null;
}

export interface RatingsListResponse {
  items: RatingDto[];
  averageRating: number;
  totalCount: number;
}

@Injectable({ providedIn: 'root' })
export class ClinicApiService {
  private readonly http = inject(HttpClient);

  // Dashboard
  getDashboardStats(): Observable<ClinicDashboardStatsDto> {
    return this.http
      .get<unknown>(ApiRoutes.clinicDashboard.stats)
      .pipe(mapData<ClinicDashboardStatsDto>('حدث خطأ في جلب إحصائيات لوحة التحكم'));
  }

  private extractArray<T>(res: unknown): T[] {
    const raw = unwrapData<unknown>(res);
    if (Array.isArray(raw)) return raw as T[];
    if (raw && typeof raw === 'object') {
      const obj = raw as Record<string, unknown>;
      const items = obj['items'] ?? obj['Items'] ?? obj['data'] ?? obj['Data'];
      if (Array.isArray(items)) return items as T[];
    }
    return [];
  }

  getRevenueTrend(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null,
  ): Observable<RevenueTrendPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.clinicDashboard.revenueTrend(granularity, fromDate, toDate))
      .pipe(
        map((res) => this.extractArray<RevenueTrendPointDto>(res)),
        catchError(() => of([])),
      );
  }

  getAppointmentsSummary(
    granularity = 'day',
    fromDate?: string | null,
    toDate?: string | null,
  ): Observable<AppointmentsSummaryPointDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.clinicDashboard.appointmentsSummary(granularity, fromDate, toDate))
      .pipe(
        map((res) => this.extractArray<AppointmentsSummaryPointDto>(res)),
        catchError(() => of([])),
      );
  }

  getOperationalReport(
    period = 'week',
    doctorId?: string | null,
  ): Observable<ClinicOperationalReportDto> {
    return this.http
      .get<unknown>(ApiRoutes.clinicDashboard.operationalReport(period, doctorId))
      .pipe(mapData<ClinicOperationalReportDto>('حدث خطأ في جلب التقرير التشغيلي'));
  }

  // Settings & Clinic Details
  getSettings(): Observable<ClinicSettingsDto> {
    return this.http
      .get<unknown>(ApiRoutes.clinics.settings)
      .pipe(mapData<ClinicSettingsDto>('حدث خطأ في جلب إعدادات العيادة'));
  }

  saveSettings(request: UpdateClinicSettingsRequest): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.clinics.settings, request)
      .pipe(mapData<unknown>('حدث خطأ في حفظ إعدادات العيادة'));
  }

  getClinicDetails(clinicId: string): Observable<ClinicDetailsDto> {
    return this.http
      .get<unknown>(ApiRoutes.clinics.details(clinicId))
      .pipe(mapData<ClinicDetailsDto>('حدث خطأ في جلب بيانات العيادة'));
  }

  updateClinic(clinicId: string, request: UpdateClinicRequest): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.clinics.update(clinicId), request)
      .pipe(mapData<unknown>('حدث خطأ في تحديث بيانات العيادة'));
  }

  // Doctors CRUD
  getDoctors(
    clinicId: string,
    pageNumber = 1,
    pageSize = 20,
    searchTerm?: string | null,
    specializationId?: string | null,
  ): Observable<PagginatedResult<DoctorDto>> {
    const url =
      ApiRoutes.doctors.listByClinic(clinicId) +
      buildParams({
        pageNumber,
        pageSize,
        searchTerm,
        specializationId,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<DoctorDto>('حدث خطأ في جلب قائمة الأطباء'));
  }

  getDoctorById(id: string): Observable<DoctorDto> {
    return this.http
      .get<unknown>(ApiRoutes.doctors.getById(id))
      .pipe(mapData<DoctorDto>('حدث خطأ في جلب بيانات الطبيب'));
  }

  createDoctor(request: CreateDoctorRequest): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.doctors.create, request)
      .pipe(mapData<unknown>('حدث خطأ في إضافة الطبيب'));
  }

  updateDoctor(id: string, request: UpdateDoctorRequest): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.doctors.update(id), request)
      .pipe(mapData<unknown>('حدث خطأ في تحديث بيانات الطبيب'));
  }

  deleteDoctor(id: string): Observable<unknown> {
    return this.http
      .delete<unknown>(ApiRoutes.doctors.delete(id))
      .pipe(mapData<unknown>('حدث خطأ في حذف الطبيب'));
  }

  changeDoctorPassword(
    id: string,
    newPassword: string,
    confirmPassword?: string,
  ): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.doctors.changePassword(id), {
        newPassword,
        confirmPassword: confirmPassword ?? newPassword,
      })
      .pipe(mapData<unknown>('حدث خطأ في تغيير كلمة مرور الطبيب'));
  }

  // Staff CRUD
  getStaff(
    pageNumber = 1,
    pageSize = 20,
    searchTerm?: string | null,
    isActive?: boolean | null,
  ): Observable<PagginatedResult<StaffDto>> {
    const url =
      ApiRoutes.staff.list +
      buildParams({
        pageNumber,
        pageSize,
        searchTerm,
        isActive: isActive === null || isActive === undefined ? undefined : isActive,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<StaffDto>('حدث خطأ في جلب قائمة الموظفين'));
  }

  getStaffById(id: string): Observable<StaffDto> {
    return this.http
      .get<unknown>(ApiRoutes.staff.getById(id))
      .pipe(mapData<StaffDto>('حدث خطأ في جلب بيانات الموظف'));
  }

  createStaff(request: CreateStaffRequest): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.staff.create, request)
      .pipe(mapData<unknown>('حدث خطأ في تسجيل الموظف'));
  }

  updateStaff(id: string, request: UpdateStaffRequest): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.staff.update(id), request)
      .pipe(mapData<unknown>('حدث خطأ في تحديث بيانات الموظف'));
  }

  deleteStaff(id: string): Observable<unknown> {
    return this.http
      .delete<unknown>(ApiRoutes.staff.delete(id))
      .pipe(mapData<unknown>('حدث خطأ في حذف الموظف'));
  }

  changeStaffPassword(id: string, newPassword: string): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.staff.changePassword(id), { newPassword })
      .pipe(mapData<unknown>('حدث خطأ في تغيير كلمة مرور الموظف'));
  }

  // Ratings
  getClinicRatings(clinicId: string): Observable<RatingsListResponse> {
    return this.http
      .get<unknown>(ApiRoutes.ratings.clinicRatings(clinicId))
      .pipe(map((res) => this.normalizeRatingsResponse(res)), catchError(handleApiError('حدث خطأ في جلب تقييمات العيادة')));
  }

  getReceptionRatings(clinicId: string): Observable<RatingsListResponse> {
    return this.http
      .get<unknown>(ApiRoutes.ratings.receptionRatings(clinicId))
      .pipe(map((res) => this.normalizeRatingsResponse(res)), catchError(handleApiError('حدث خطأ في جلب تقييمات الاستقبال')));
  }

  getCleanlinessRatings(clinicId: string): Observable<RatingsListResponse> {
    return this.http
      .get<unknown>(ApiRoutes.ratings.placeCleanlinessRatings(clinicId))
      .pipe(map((res) => this.normalizeRatingsResponse(res)), catchError(handleApiError('حدث خطأ في جلب تقييمات نظافة المكان')));
  }

  // Doctor view endpoints (used inside clinic portal)
  getDoctorAppointments(params: {
    pageNumber?: number;
    pageSize?: number;
    status?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    searchTerm?: string | null;
  }): Observable<PagginatedResult<DoctorAppointmentDto>> {
    const url =
      ApiRoutes.doctorDashboard.appointments +
      buildParams({
        pageNumber: params.pageNumber ?? 1,
        pageSize: params.pageSize ?? 20,
        status: params.status || undefined,
        startDate: params.startDate || undefined,
        endDate: params.endDate || undefined,
        searchTerm: params.searchTerm || undefined,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<DoctorAppointmentDto>('حدث خطأ في جلب قائمة المواعيد'));
  }

  acceptAppointment(id: string): Observable<AppointmentAcceptResponseDto> {
    return this.http
      .post<unknown>(ApiRoutes.doctorDashboard.acceptAppointment(id), {})
      .pipe(mapData<AppointmentAcceptResponseDto>('حدث خطأ في قبول الموعد'));
  }

  rejectAppointment(id: string, reason?: string | null): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.doctorDashboard.rejectAppointment(id), {
        reason: reason || null,
      })
      .pipe(mapData<unknown>('حدث خطأ في رفض الموعد'));
  }

  completeAppointment(id: string, notes?: string | null): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.doctorDashboard.completeAppointment(id), {
        notes: notes || null,
      })
      .pipe(mapData<unknown>('حدث خطأ في إكمال الموعد'));
  }

  updateAppointmentStatus(id: string, status: number, notes?: string | null): Observable<unknown> {
    return this.http
      .patch<unknown>(ApiRoutes.doctorDashboard.status(id), {
        status,
        notes: notes || null,
      })
      .pipe(mapData<unknown>('حدث خطأ في تحديث حالة الموعد'));
  }

  getDoctorPatients(
    pageNumber = 1,
    pageSize = 20,
    searchTerm?: string | null,
  ): Observable<PagginatedResult<DoctorPatientDto>> {
    const url =
      ApiRoutes.doctorDashboard.patients +
      buildParams({ pageNumber, pageSize, searchTerm: searchTerm || undefined });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<DoctorPatientDto>('حدث خطأ في جلب قائمة المرضى'));
  }

  registerPatient(request: RegisterPatientRequest): Observable<unknown> {
    return this.http
      .post<unknown>(ApiRoutes.doctorDashboard.registerPatient, request)
      .pipe(mapData<unknown>('حدث خطأ في تسجيل المريض'));
  }

  getPatientHistory(patientId: string): Observable<PatientHistoryDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.doctorDashboard.patientHistory(patientId))
      .pipe(
        map((res) => this.extractArray<PatientHistoryDto>(res)),
        catchError(handleApiError('حدث خطأ في جلب التاريخ الطبي للمريض')),
      );
  }

  getPatientAssessment(patientId: string): Observable<PatientAssessmentDto | null> {
    return this.http
      .get<unknown>(ApiRoutes.doctorDashboard.patientAssessment(patientId))
      .pipe(
        map((res) => unwrapData<PatientAssessmentDto | null>(res)),
        catchError(() => of(null)),
      );
  }

  savePatientAssessment(
    patientId: string,
    payload: Partial<PatientAssessmentDto>,
  ): Observable<PatientAssessmentDto> {
    return this.http
      .put<unknown>(ApiRoutes.doctorDashboard.patientAssessment(patientId), payload)
      .pipe(mapData<PatientAssessmentDto>('حدث خطأ في حفظ التقييم الطبي'));
  }

  getDoctorAvailability(): Observable<DoctorAvailabilityDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.doctors.availability)
      .pipe(
        map((res) => this.extractArray<DoctorAvailabilityDto>(res)),
        catchError(handleApiError('حدث خطأ في جلب أوقات عمل الأطباء')),
      );
  }

  saveDoctorAvailabilityWeek(request: ReplaceWeeklyAvailabilityRequest): Observable<unknown> {
    return this.http
      .put<unknown>(ApiRoutes.doctors.availabilityWeek, request)
      .pipe(mapData<unknown>('حدث خطأ في حفظ أوقات العمل الأسبوعية'));
  }

  // Revenue & Payouts
  getAppointmentPayments(params: {
    status?: string | null;
    method?: string | null;
    pageNumber?: number;
    pageSize?: number;
  }): Observable<AppointmentPaymentDto[]> {
    const url =
      ApiRoutes.appointmentPayments.appointments +
      buildParams({
        status: params.status || undefined,
        method: params.method || undefined,
        pageNumber: params.pageNumber ?? 1,
        pageSize: params.pageSize ?? 100,
      });
    return this.http
      .get<unknown>(url)
      .pipe(
        map((res) => {
          const raw = unwrapData<unknown>(res);
          if (Array.isArray(raw)) return raw as AppointmentPaymentDto[];
          if (raw && typeof raw === 'object') {
            const obj = raw as Record<string, unknown>;
            const items = obj['items'] ?? obj['Items'];
            if (Array.isArray(items)) return items as AppointmentPaymentDto[];
          }
          return [];
        }),
        catchError(handleApiError('حدث خطأ في جلب إيرادات المواعيد')),
      );
  }

  getAppointmentRevenueStats(): Observable<AppointmentRevenueStatsDto> {
    return this.http
      .get<unknown>(ApiRoutes.appointmentPayments.stats)
      .pipe(mapData<AppointmentRevenueStatsDto>('حدث خطأ في جلب إحصائيات الإيرادات'));
  }

  getPayoutAccount(): Observable<ClinicPayoutAccountDto | null> {
    return this.http
      .get<unknown>(ApiRoutes.clinicPayouts.account)
      .pipe(
        map((res) => unwrapData<ClinicPayoutAccountDto | null>(res)),
        catchError(() => of(null)),
      );
  }

  savePayoutAccount(request: UpsertPayoutAccountRequest): Observable<ClinicPayoutAccountDto> {
    return this.http
      .put<unknown>(ApiRoutes.clinicPayouts.account, request)
      .pipe(mapData<ClinicPayoutAccountDto>('حدث خطأ في حفظ بيانات الحساب البنكي'));
  }

  getPayoutSummary(): Observable<ClinicPayoutSummaryDto> {
    return this.http
      .get<unknown>(ApiRoutes.clinicPayouts.summary)
      .pipe(mapData<ClinicPayoutSummaryDto>('حدث خطأ في جلب ملخص المستحقات'));
  }

  getPayoutHistory(pageNumber = 1, pageSize = 20): Observable<PagginatedResult<PayoutItemDto>> {
    const url =
      ApiRoutes.clinicPayouts.history + buildParams({ pageNumber, pageSize });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<PayoutItemDto>('حدث خطأ في جلب سجل التحويلات'));
  }

  // Ads / Marketing
  getMyAds(clinicId: string): Observable<AdDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.ads.myAds(clinicId))
      .pipe(
        map((res) => this.extractArray<AdDto>(res)),
        catchError(handleApiError('حدث خطأ في جلب الإعلانات')),
      );
  }

  getAdPackages(): Observable<AdPackageDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.ads.packages)
      .pipe(
        map((res) => this.extractArray<AdPackageDto>(res)),
        catchError(handleApiError('حدث خطأ في جلب باقات الإعلانات')),
      );
  }

  createAdOrder(clinicId: string, request: CreateAdsOrderRequest): Observable<AdsOrderResponseDto> {
    return this.http
      .post<unknown>(ApiRoutes.ads.createOrder(clinicId), request)
      .pipe(mapData<AdsOrderResponseDto>('حدث خطأ في إنشاء طلب الإعلان'));
  }

  // Notifications
  getNotifications(pageNumber = 1, pageSize = 20): Observable<PagginatedResult<NotificationDto>> {
    const url = ApiRoutes.notifications.list + buildParams({ pageNumber, pageSize });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<NotificationDto>('حدث خطأ في جلب الإشعارات'));
  }

  private normalizeRatingsResponse(res: unknown): RatingsListResponse {
    const data = unwrapData<unknown>(res);
    if (Array.isArray(data)) {
      const items = data as RatingDto[];
      const avg = items.length > 0 ? items.reduce((sum, x) => sum + (x.value || 0), 0) / items.length : 0;
      return { items, averageRating: avg, totalCount: items.length };
    }
    if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      const rawItems = obj['items'] ?? obj['Items'] ?? obj['ratings'] ?? obj['Ratings'] ?? [];
      const items = Array.isArray(rawItems) ? (rawItems as RatingDto[]) : [];
      const totalCount = Number(obj['totalCount'] ?? obj['TotalCount'] ?? items.length);
      const averageRating = Number(
        obj['averageRating'] ??
          obj['AverageRating'] ??
          (items.length > 0 ? items.reduce((sum, x) => sum + (x.value || 0), 0) / items.length : 0),
      );
      return { items, averageRating, totalCount };
    }
    return { items: [], averageRating: 0, totalCount: 0 };
  }
}
