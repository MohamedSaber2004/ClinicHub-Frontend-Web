import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, shareReplay, tap, throwError } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type { PlatformSettingDto } from '../models';
import { mapData } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class PlatformSettingService {
  private readonly http = inject(HttpClient);
  private settingCache$?: Observable<PlatformSettingDto>;

  clearCache(): void {
    this.settingCache$ = undefined;
  }

  getSetting(): Observable<PlatformSettingDto> {
    if (!this.settingCache$) {
      this.settingCache$ = this.http
        .get<unknown>(ApiRoutes.platformSettings.get)
        .pipe(
          mapData<PlatformSettingDto>('حدث خطأ في جلب إعدادات المنصة'),
          catchError((err) => {
            this.settingCache$ = undefined;
            return throwError(() => err);
          }),
          shareReplay({ bufferSize: 1, refCount: false })
        );
    }
    return this.settingCache$;
  }

  updateSetting(appointmentFeePercent: number): Observable<PlatformSettingDto> {
    return this.http
      .put<unknown>(ApiRoutes.platformSettings.update, { appointmentFeePercent })
      .pipe(
        mapData<PlatformSettingDto>('حدث خطأ في تحديث نسبة المنصة'),
        tap(() => this.clearCache())
      );
  }

  updatePayoutMinimum(minimumPayoutAmount: number): Observable<PlatformSettingDto> {
    return this.http
      .put<unknown>(ApiRoutes.platformSettings.update, { minimumPayoutAmount })
      .pipe(
        mapData<PlatformSettingDto>('حدث خطأ في تحديث الحد الأدنى للتحويل'),
        tap(() => this.clearCache())
      );
  }
}
