import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import { PlanFeatureMap, type ApiResponse, type PlanDto } from '../models';
import { handleApiError, mapApiResponse, unwrapData } from './api-http.util';

export interface ParsedPlanDto extends Omit<PlanDto, 'features'> {
  features: string;
  featureKeys: string[];
  featureFlags: number;
}

@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<PlanDto[]> {
    return this.http.get<unknown>(ApiRoutes.plans.list).pipe(
      map((res) => {
        const list = unwrapData<PlanDto[]>(res);
        return Array.isArray(list) ? list : [];
      }),
      catchError(handleApiError('حدث خطأ في جلب الباقات'))
    );
  }

  /** Convenience helper that parses backend `features` JSON string into keys & bitmask flags. */
  getAllParsed(): Observable<ParsedPlanDto[]> {
    return this.getAll().pipe(
      map((plans) =>
        plans.map((p) => {
          const featureKeys = PlanFeatureMap.parseFeaturesJson(p.features);
          return {
            ...p,
            featureKeys,
            featureFlags: PlanFeatureMap.fromFeatureStrings(featureKeys),
          };
        })
      )
    );
  }

  getById(id: string): Observable<ApiResponse<PlanDto>> {
    return this.http
      .get<unknown>(ApiRoutes.plans.getById(id))
      .pipe(mapApiResponse<PlanDto>('حدث خطأ في جلب تفاصيل الباقة'));
  }
}
