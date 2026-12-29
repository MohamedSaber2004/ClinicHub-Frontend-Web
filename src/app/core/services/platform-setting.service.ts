import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type { PlatformSettingDto } from '../models';
import { mapData } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class PlatformSettingService {
  private readonly http = inject(HttpClient);

  getSetting(): Observable<PlatformSettingDto> {
    return this.http
      .get<unknown>(ApiRoutes.platformSettings.get)
      .pipe(mapData<PlatformSettingDto>('حدث خطأ في جلب إعدادات المنصة'));
  }

  updateSetting(appointmentFeePercent: number): Observable<PlatformSettingDto> {
    return this.http
      .put<unknown>(ApiRoutes.platformSettings.update, { appointmentFeePercent })
      .pipe(mapData<PlatformSettingDto>('حدث خطأ في تحديث نسبة المنصة'));
  }

  updatePayoutMinimum(minimumPayoutAmount: number): Observable<PlatformSettingDto> {
    return this.http
      .put<unknown>(ApiRoutes.platformSettings.update, { minimumPayoutAmount })
      .pipe(mapData<PlatformSettingDto>('حدث خطأ في تحديث الحد الأدنى للتحويل'));
  }
}
