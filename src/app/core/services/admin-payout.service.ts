import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import type {
  AdminUpsertPayoutAccountRequest,
  ClinicLedgerCreditDto,
  CreatePayoutBatchRequest,
  CreditClinicLedgerRequest,
  PagginatedResult,
  PayoutAccountAdminDto,
  PayoutBatchDto,
  PayoutBudgetDto,
  PayoutPreviewDto,
} from '../models';
import { buildParams, mapData, mapPaginated } from './api-http.util';

@Injectable({ providedIn: 'root' })
export class AdminPayoutService {
  private readonly http = inject(HttpClient);

  getPreview(minimumAmount?: number | null): Observable<PayoutPreviewDto> {
    const url =
      ApiRoutes.adminPayouts.preview +
      buildParams({ minimumAmount: minimumAmount ?? undefined });
    return this.http
      .get<unknown>(url)
      .pipe(mapData<PayoutPreviewDto>('حدث خطأ في جلب معاينة التحويلات'));
  }

  getAccounts(
    status?: number | null,
    search?: string | null
  ): Observable<PayoutAccountAdminDto[]> {
    const url =
      ApiRoutes.adminPayouts.accounts +
      buildParams({ status: status ?? undefined, search: search?.trim() });
    return this.http
      .get<unknown>(url)
      .pipe(mapData<PayoutAccountAdminDto[]>('حدث خطأ في جلب حسابات التحويل'));
  }

  verifyAccount(id: string): Observable<PayoutAccountAdminDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.verify(id), null)
      .pipe(mapData<PayoutAccountAdminDto>('تعذر توثيق حساب التحويل'));
  }

  rejectAccount(id: string, reason: string): Observable<PayoutAccountAdminDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.reject(id), { reason })
      .pipe(mapData<PayoutAccountAdminDto>('تعذر رفض حساب التحويل'));
  }

  upsertClinicAccount(
    request: AdminUpsertPayoutAccountRequest
  ): Observable<PayoutAccountAdminDto> {
    return this.http
      .put<unknown>(ApiRoutes.adminPayouts.upsertClinicAccount(request.clinicId), {
        holderName: request.holderName,
        nationalId: request.nationalId,
        bankCode: request.bankCode,
        accountNumber: request.accountNumber,
        bankTransactionType: request.bankTransactionType,
      })
      .pipe(mapData<PayoutAccountAdminDto>('تعذر حفظ حساب التحويل'));
  }

  creditClinic(request: CreditClinicLedgerRequest): Observable<ClinicLedgerCreditDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.creditClinic, request)
      .pipe(mapData<ClinicLedgerCreditDto>('تعذر إضافة رصيد للعيادة'));
  }

  getBudget(): Observable<PayoutBudgetDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminPayouts.budget)
      .pipe(mapData<PayoutBudgetDto>('تعذر جلب ميزانية التحويلات'));
  }

  getBatches(
    pageNumber = 1,
    pageSize = 20,
    status?: number | null
  ): Observable<PagginatedResult<PayoutBatchDto>> {
    const url =
      ApiRoutes.adminPayouts.batches +
      buildParams({ pageNumber, pageSize, status: status ?? undefined });
    return this.http
      .get<unknown>(url)
      .pipe(mapPaginated<PayoutBatchDto>('تعذر جلب دفعات التحويل'));
  }

  getBatch(id: string): Observable<PayoutBatchDto> {
    return this.http
      .get<unknown>(ApiRoutes.adminPayouts.batch(id))
      .pipe(mapData<PayoutBatchDto>('تعذر جلب تفاصيل الدفعة'));
  }

  createBatch(request: CreatePayoutBatchRequest): Observable<PayoutBatchDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.batches, request)
      .pipe(mapData<PayoutBatchDto>('تعذر إنشاء دفعة التحويل'));
  }

  approveBatch(id: string): Observable<PayoutBatchDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.approve(id), null)
      .pipe(mapData<PayoutBatchDto>('تعذر اعتماد الدفعة.'));
  }

  executeBatch(id: string): Observable<PayoutBatchDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.execute(id), null)
      .pipe(mapData<PayoutBatchDto>('تعذر تنفيذ الدفعة.'));
  }

  cancelBatch(id: string): Observable<PayoutBatchDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.cancel(id), null)
      .pipe(mapData<PayoutBatchDto>('تعذر إلغاء الدفعة.'));
  }

  reconcileBatch(id: string): Observable<PayoutBatchDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.reconcile(id), null)
      .pipe(mapData<PayoutBatchDto>('تعذر تحديث حالة الدفعة من بايموب.'));
  }

  retryItem(itemId: string): Observable<PayoutBatchDto> {
    return this.http
      .post<unknown>(ApiRoutes.adminPayouts.retryItem(itemId), null)
      .pipe(mapData<PayoutBatchDto>('تعذر إعادة محاولة التحويل.'));
  }
}
