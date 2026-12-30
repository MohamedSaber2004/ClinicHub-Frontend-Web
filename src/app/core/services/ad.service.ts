import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, shareReplay, tap, throwError } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  AdDto,
  AdPackageDto,
  AdsOrderResponseDto,
  ClinicAdSettingsDto,
  CreateAdsOrderRequest,
  PagginatedResult,
  UpdateClinicAdSettingsRequest,
  UpsertAdPackageRequest,
} from '../models';
import { buildParams, handleApiError, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class AdService {
  private readonly http = inject(HttpClient);
  private packagesCache$?: Observable<AdPackageDto[]>;
  private allPackagesCache$?: Observable<AdPackageDto[]>;

  clearPackagesCache(): void {
    this.packagesCache$ = undefined;
    this.allPackagesCache$ = undefined;
  }

  getMyAds(clinicId: string, status?: number | null): Observable<AdDto[]> {
    const url =
      ApiRoutes.ads.myAds(clinicId) +
      buildParams({ Status: status ?? undefined });
    return this.http
      .get<unknown>(url)
      .pipe(mapData<AdDto[]>('حدث خطأ في جلب الإعلانات'));
  }

  getPackages(): Observable<AdPackageDto[]> {
    if (!this.packagesCache$) {
      this.packagesCache$ = this.http
        .get<unknown>(ApiRoutes.ads.packages)
        .pipe(
          mapData<AdPackageDto[]>('حدث خطأ في جلب باقات الإعلانات'),
          catchError((err) => {
            this.packagesCache$ = undefined;
            return throwError(() => err);
          }),
          shareReplay({ bufferSize: 1, refCount: false })
        );
    }
    return this.packagesCache$;
  }

  createOrder(
    clinicId: string,
    request: CreateAdsOrderRequest
  ): Observable<AdsOrderResponseDto> {
    return this.http
      .post<unknown>(ApiRoutes.ads.createOrder(clinicId), request)
      .pipe(mapData<AdsOrderResponseDto>('حدث خطأ في إنشاء طلب الإعلان'));
  }

  getAds(
    pageNumber = 1,
    pageSize = 20,
    status?: number | null
  ): Observable<PagginatedResult<AdDto>> {
    const url =
      ApiRoutes.adminAds.list +
      buildParams({
        PageNumber: pageNumber,
        PageSize: pageSize,
        Status: status ?? undefined,
      });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<AdDto>('حدث خطأ في جلب الإعلانات'));
  }

  deactivateAd(id: string, reason?: string | null): Observable<boolean> {
    return this.http
      .post<unknown>(ApiRoutes.adminAds.deactivate(id), { reason })
      .pipe(
        map(() => true),
        catchError(handleApiError('حدث خطأ في إيقاف الإعلان'))
      );
  }

  getAllPackages(): Observable<AdPackageDto[]> {
    if (!this.allPackagesCache$) {
      this.allPackagesCache$ = this.http
        .get<unknown>(ApiRoutes.adminAds.packages)
        .pipe(
          mapData<AdPackageDto[]>('حدث خطأ في جلب باقات الإعلانات'),
          catchError((err) => {
            this.allPackagesCache$ = undefined;
            return throwError(() => err);
          }),
          shareReplay({ bufferSize: 1, refCount: false })
        );
    }
    return this.allPackagesCache$;
  }

  createPackage(request: UpsertAdPackageRequest): Observable<AdPackageDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminAds.packages, request)
      .pipe(
        mapData<AdPackageDto>('حدث خطأ في إنشاء باقة الإعلان'),
        tap(() => this.clearPackagesCache())
      );
  }

  updatePackage(id: string, request: UpsertAdPackageRequest): Observable<AdPackageDto> {
    return this.http
      .put<unknown>(ApiRoutes.adminAds.package(id), request)
      .pipe(
        mapData<AdPackageDto>('حدث خطأ في تحديث باقة الإعلان'),
        tap(() => this.clearPackagesCache())
      );
  }

  deletePackage(id: string): Observable<boolean> {
    return this.http.delete<unknown>(ApiRoutes.adminAds.package(id)).pipe(
      map(() => true),
      tap(() => this.clearPackagesCache()),
      catchError(handleApiError('حدث خطأ في حذف باقة الإعلان'))
    );
  }

  getClinicAdSettings(): Observable<ClinicAdSettingsDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.adminAds.clinicAdSettings)
      .pipe(mapData<ClinicAdSettingsDto[]>('حدث خطأ في جلب إعدادات إعلانات العيادات'));
  }

  updateClinicAdSettings(
    clinicId: string,
    request: UpdateClinicAdSettingsRequest
  ): Observable<ClinicAdSettingsDto> {
    return this.http
      .put<unknown>(ApiRoutes.adminAds.clinicAdSettingsById(clinicId), request)
      .pipe(mapData<ClinicAdSettingsDto>('حدث خطأ في تحديث إعدادات إعلانات العيادة'));
  }
}
