import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  CancelSubscriptionResponseDto,
  InitiatePaymentRequest,
  InitiatePaymentResponseDto,
  RegisterClinicRequest,
  RegisterClinicResponseDto,
  SubscriptionCancellationQuoteDto,
  SubscriptionDto,
  SubscriptionPaymentVerificationDto,
} from '../models';
import { mapData } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private readonly http = inject(HttpClient);

  initiatePayment(request: InitiatePaymentRequest): Observable<InitiatePaymentResponseDto> {
    return this.http
      .post<unknown>(ApiRoutes.subscriptions.initiatePayment, request)
      .pipe(mapData<InitiatePaymentResponseDto>('حدث خطأ في بدء عملية الدفع'));
  }

  getMySubscription(): Observable<SubscriptionDto> {
    return this.http
      .get<unknown>(ApiRoutes.subscriptions.my)
      .pipe(mapData<SubscriptionDto>('حدث خطأ في جلب الاشتراك الحالي'));
  }

  verifyLatestSubscriptionPayment(): Observable<SubscriptionPaymentVerificationDto> {
    return this.http
      .get<unknown>(ApiRoutes.subscriptions.verifyLatestSubscriptionPayment)
      .pipe(mapData<SubscriptionPaymentVerificationDto>('حدث خطأ في التحقق من حالة الدفع'));
  }

  getMyCancellationQuote(): Observable<SubscriptionCancellationQuoteDto> {
    return this.http
      .get<unknown>(ApiRoutes.subscriptions.cancellationQuote)
      .pipe(mapData<SubscriptionCancellationQuoteDto>('حدث خطأ في حساب قيمة الاسترداد'));
  }

  cancelMySubscription(reason?: string | null): Observable<CancelSubscriptionResponseDto> {
    return this.http
      .post<unknown>(ApiRoutes.subscriptions.cancel, reason ? { reason } : {})
      .pipe(mapData<CancelSubscriptionResponseDto>('حدث خطأ في إلغاء الاشتراك'));
  }

  registerClinic(request: RegisterClinicRequest): Observable<RegisterClinicResponseDto> {
    return this.http
      .post<unknown>(ApiRoutes.clinics.register, request)
      .pipe(mapData<RegisterClinicResponseDto>('حدث خطأ في تسجيل العيادة'));
  }
}
