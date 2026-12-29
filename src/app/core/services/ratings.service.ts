import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type { RatingDto } from '../models';
import { mapData } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class RatingsService {
  private readonly http = inject(HttpClient);

  getDoctorRatings(doctorId: string): Observable<RatingDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.ratings.doctorRatings(doctorId))
      .pipe(mapData<RatingDto[]>('حدث خطأ في جلب تقييمات الطبيب'));
  }

  getClinicRatings(clinicId: string): Observable<RatingDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.ratings.clinicRatings(clinicId))
      .pipe(mapData<RatingDto[]>('حدث خطأ في جلب تقييمات العيادة'));
  }

  getPlaceCleanlinessRatings(clinicId: string): Observable<RatingDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.ratings.placeCleanlinessRatings(clinicId))
      .pipe(mapData<RatingDto[]>('حدث خطأ في جلب تقييمات النظافة'));
  }

  getReceptionRatings(clinicId: string): Observable<RatingDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.ratings.receptionRatings(clinicId))
      .pipe(mapData<RatingDto[]>('حدث خطأ في جلب تقييمات الاستقبال'));
  }
}
