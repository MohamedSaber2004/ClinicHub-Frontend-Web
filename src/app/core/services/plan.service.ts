import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, shareReplay, throwError } from 'rxjs';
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
  private allPlansCache$?: Observable<PlanDto[]>;
  private readonly planByIdCache = new Map<string, Observable<ApiResponse<PlanDto>>>();

  clearCache(): void {
    this.allPlansCache$ = undefined;
    this.planByIdCache.clear();
  }

  getAll(): Observable<PlanDto[]> {
    if (!this.allPlansCache$) {
      this.allPlansCache$ = this.http.get<unknown>(ApiRoutes.plans.list).pipe(
        map((res) => {
          const list = unwrapData<PlanDto[]>(res);
          return Array.isArray(list) ? list : [];
        }),
        catchError(handleApiError('حدث خطأ في جلب الباقات')),
        catchError((err) => {
          this.allPlansCache$ = undefined;
          return throwError(() => err);
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }
    return this.allPlansCache$;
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
    const cached = this.planByIdCache.get(id);
    if (cached) {
      return cached;
    }
    const req$ = this.http
      .get<unknown>(ApiRoutes.plans.getById(id))
      .pipe(
        mapApiResponse<PlanDto>('حدث خطأ في جلب تفاصيل الباقة'),
        catchError((err) => {
          this.planByIdCache.delete(id);
          return throwError(() => err);
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    this.planByIdCache.set(id, req$);
    return req$;
  }
}
