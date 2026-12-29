import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import {
  ApiResponse,
  AuthResponseDto,
  CurrentUserContext,
  DevicePlatform,
  FcmTokenRequest,
  ForgetPasswordRequest,
  LoginRequest,
  LogoutRequest,
  PlanFeature,
  Permission,
  RefreshTokenRequest,
  ResetPasswordRequest,
  RolePermissions,
  UpdateProfileRequest,
  UserProfileDto,
  UserRole,
  UserType,
  VerifyResetTokenRequest,
  hasFlag,
} from '../models';
import { extractApiErrorMessage } from '../utils';

const STORAGE_KEYS = {
  accessToken: 'ch_access_token',
  refreshToken: 'ch_refresh_token',
  user: 'ch_current_user',
  clinicId: 'ch_clinic_id',
  doctorId: 'ch_doctor_id',
} as const;

export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly raw?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class AuthenticatedApiError extends ApiError {
  constructor(
    statusCode: number,
    message: string,
    public readonly authData: AuthResponseDto,
    raw?: unknown
  ) {
    super(statusCode, message, raw);
    this.name = 'AuthenticatedApiError';
  }
}

function safeStorageGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // ignore storage errors
  }
}

function safeStorageRemove(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

/** Decode JWT payload safely without external libraries. */
function decodeJwtPayload(token: string | null | undefined): Record<string, unknown> | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function parseUserTypeBitmask(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const asNum = Number(trimmed);
    if (!Number.isNaN(asNum) && trimmed !== '') return asNum;

    let mask = 0;
    for (const part of trimmed.split(',').map((p) => p.trim().toLowerCase())) {
      if (part === 'superadmin' || part === 'systemadmin' || part === 'admin') mask |= UserType.SuperAdmin;
      else if (part === 'clinicowner') mask |= UserType.ClinicOwner;
      else if (part === 'doctor') mask |= UserType.Doctor;
      else if (part === 'staff' || part === 'clinicstaff') mask |= UserType.Staff;
      else if (part === 'user' || part === 'patient') mask |= UserType.User;
    }
    return mask;
  }
  if (Array.isArray(raw)) {
    return raw.reduce<number>((acc, item) => acc | parseUserTypeBitmask(item), 0);
  }
  return 0;
}

function mapRoleFromSources(roles: string[], userTypeFlags: number): UserRole {
  const joined = roles.join(',').toLowerCase();
  if (hasFlag(userTypeFlags, UserType.SuperAdmin) || joined.includes('superadmin') || joined.includes('systemadmin')) {
    return UserRole.SystemAdmin;
  }
  if (hasFlag(userTypeFlags, UserType.ClinicOwner) || joined.includes('clinicowner')) {
    return UserRole.ClinicOwner;
  }
  if (joined.includes('clinicmanager')) {
    return UserRole.ClinicManager;
  }
  if (hasFlag(userTypeFlags, UserType.Staff) || joined.includes('staff')) {
    return UserRole.ClinicStaff;
  }
  if (hasFlag(userTypeFlags, UserType.Doctor) || joined.includes('doctor')) {
    return UserRole.Doctor;
  }
  return UserRole.Patient;
}

function extractRolesArray(rolesRaw: string | null | undefined, jwtPayload: Record<string, unknown> | null): string[] {
  const list = new Set<string>();
  const addFrom = (val: unknown) => {
    if (typeof val === 'string') {
      val.split(',').map((s) => s.trim()).filter(Boolean).forEach((s) => list.add(s));
    } else if (Array.isArray(val)) {
      val.forEach((item) => addFrom(item));
    }
  };
  addFrom(rolesRaw);
  if (jwtPayload) {
    addFrom(jwtPayload['role']);
    addFrom(jwtPayload['roles']);
    addFrom(jwtPayload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role']);
  }
  return Array.from(list);
}

function extractData<T>(body: unknown): T {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    if ('data' in record && record['data'] !== undefined) {
      return record['data'] as T;
    }
    if ('Data' in record && record['Data'] !== undefined) {
      return record['Data'] as T;
    }
  }
  return body as T;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _accessToken = signal<string | null>(safeStorageGet(STORAGE_KEYS.accessToken));
  private readonly _refreshToken = signal<string | null>(safeStorageGet(STORAGE_KEYS.refreshToken));
  private readonly _currentUser = signal<CurrentUserContext | null>(
    this.loadStoredUser() ?? this.rehydrateUserFromToken(safeStorageGet(STORAGE_KEYS.accessToken))
  );

  readonly accessToken = this._accessToken.asReadonly();
  readonly refreshTokenValue = this._refreshToken.asReadonly();
  readonly currentUser = this._currentUser.asReadonly();

  readonly isAuthenticated = computed(() => Boolean(this._accessToken() && this._currentUser()));
  readonly clinicId = computed(() => this._currentUser()?.clinicId ?? safeStorageGet(STORAGE_KEYS.clinicId));
  readonly doctorId = computed(() => this._currentUser()?.doctorId ?? safeStorageGet(STORAGE_KEYS.doctorId));
  readonly role = computed(() => this._currentUser()?.role ?? null);
  readonly permissions = computed(() => this._currentUser()?.permissions ?? Permission.None);
  readonly planFeatures = computed(() => this._currentUser()?.planFeatures ?? PlanFeature.None);
  readonly hasActivePlan = computed(() => this._currentUser()?.hasActivePlan ?? true);
  readonly isFreelanceDoctor = computed(() => this._currentUser()?.isFreelanceDoctor ?? false);

  hasPermission(permission: number): boolean {
    return hasFlag(this.permissions(), permission);
  }

  hasFeature(feature: number): boolean {
    return hasFlag(this.planFeatures(), feature);
  }

  hasRole(...roles: UserRole[]): boolean {
    const current = this.role();
    if (!current) return false;
    return roles.includes(current);
  }

  /** Updates plan state on the current user context (e.g. after checking /subscriptions/my). */
  setPlanState(state: {
    hasActivePlan: boolean;
    planFeatures?: number;
    planId?: string | null;
    planName?: string | null;
    maxDoctors?: number | null;
    maxStaff?: number | null;
  }): void {
    const user = this._currentUser();
    if (!user) return;
    const updated: CurrentUserContext = {
      ...user,
      hasActivePlan: state.hasActivePlan,
      planFeatures: state.planFeatures ?? user.planFeatures,
      planId: state.planId !== undefined ? state.planId : user.planId,
      planName: state.planName !== undefined ? state.planName : user.planName,
      maxDoctors: state.maxDoctors !== undefined ? state.maxDoctors : user.maxDoctors,
      maxStaff: state.maxStaff !== undefined ? state.maxStaff : user.maxStaff,
    };
    this._currentUser.set(updated);
    safeStorageSet(STORAGE_KEYS.user, JSON.stringify(updated));
  }

  login(request: LoginRequest): Observable<AuthResponseDto> {
    const payload: LoginRequest = {
      ...request,
      devicePlatform:
        request.devicePlatform !== undefined && request.devicePlatform !== null
          ? Number(request.devicePlatform) as DevicePlatform
          : undefined,
    };

    return this.http.post<unknown>(ApiRoutes.auth.login, payload).pipe(
      map((res) => {
        const data = extractData<AuthResponseDto>(res);
        this.setSessionFromAuthResponse(data);
        return data;
      }),
      catchError((err: HttpErrorResponse) => {
        const body = err.error;
        const msg = extractApiErrorMessage(body, 'حدث خطأ في تسجيل الدخول');
        const maybeAuth = extractData<AuthResponseDto | null>(body);

        if (
          maybeAuth &&
          typeof maybeAuth === 'object' &&
          (maybeAuth.accessToken || maybeAuth.refreshToken)
        ) {
          this.setSessionFromAuthResponse(maybeAuth);
          return throwError(() => new AuthenticatedApiError(err.status, msg, maybeAuth, body));
        }

        return throwError(() => new ApiError(err.status, msg, body));
      })
    );
  }

  logout(): Observable<string> {
    const refreshToken = this._refreshToken() ?? '';
    const request: LogoutRequest = { refreshToken };

    const clearAndReturn = () => {
      this.clearSession();
    };

    if (!refreshToken) {
      clearAndReturn();
      return new Observable<string>((subscriber) => {
        subscriber.next('');
        subscriber.complete();
      });
    }

    return this.http.post<unknown>(ApiRoutes.auth.logout, request).pipe(
      map((res) => extractData<string>(res) ?? ''),
      tap(() => clearAndReturn()),
      catchError((err: HttpErrorResponse) => {
        clearAndReturn();
        const msg = extractApiErrorMessage(err.error, 'حدث خطأ في تسجيل الخروج');
        return throwError(() => new ApiError(err.status, msg, err.error));
      })
    );
  }

  refreshToken(): Observable<AuthResponseDto> {
    const currentRefresh = this._refreshToken();
    if (!currentRefresh) {
      return throwError(() => new ApiError(401, 'لا يوجد رمز تحديث للجلسة'));
    }

    const request: RefreshTokenRequest = { refreshToken: currentRefresh };
    return this.http.post<unknown>(ApiRoutes.auth.refreshToken, request).pipe(
      map((res) => {
        const raw = extractData<Record<string, unknown>>(res);
        const accessToken = (raw?.['accessToken'] ?? raw?.['AccessToken']) as string | undefined;
        const refreshToken = (raw?.['refreshToken'] ?? raw?.['RefreshToken']) as string | undefined;
        if (!accessToken) {
          throw new ApiError(401, 'حدث خطأ في تحديث الجلسة');
        }
        const data: AuthResponseDto = {
          ...(raw as unknown as AuthResponseDto),
          accessToken,
          refreshToken: refreshToken ?? currentRefresh,
        };
        this.persistTokens(accessToken, refreshToken ?? currentRefresh);
        if (data.roles || data.id) {
          this.setSessionFromAuthResponse(data, /* preserveContext */ true);
        }
        return data;
      }),
      catchError((err: unknown) => {
        if (err instanceof ApiError) return throwError(() => err);
        const httpErr = err as HttpErrorResponse;
        const msg = extractApiErrorMessage(httpErr?.error, 'حدث خطأ في تحديث الجلسة');
        return throwError(() => new ApiError(httpErr?.status ?? 401, msg, httpErr?.error));
      })
    );
  }

  forgetPassword(request: ForgetPasswordRequest): Observable<void> {
    return this.http.post<unknown>(ApiRoutes.auth.forgetPassword, request).pipe(
      map(() => undefined),
      catchError((err: HttpErrorResponse) => {
        const msg = extractApiErrorMessage(err.error, 'حدث خطأ في إرسال رمز التحقق');
        return throwError(() => new ApiError(err.status, msg, err.error));
      })
    );
  }

  verifyResetToken(request: VerifyResetTokenRequest): Observable<boolean> {
    return this.http.post<unknown>(ApiRoutes.auth.verifyResetToken, request).pipe(
      map((res) => {
        const data = extractData<unknown>(res);
        return typeof data === 'boolean' ? data : true;
      }),
      catchError((err: HttpErrorResponse) => {
        const msg = extractApiErrorMessage(err.error, 'رمز التحقق غير صحيح أو منتهي الصلاحية');
        return throwError(() => new ApiError(err.status, msg, err.error));
      })
    );
  }

  resetPassword(request: ResetPasswordRequest): Observable<boolean> {
    return this.http.post<unknown>(ApiRoutes.auth.resetPassword, request).pipe(
      map((res) => {
        const data = extractData<unknown>(res);
        return typeof data === 'boolean' ? data : true;
      }),
      catchError((err: HttpErrorResponse) => {
        const msg = extractApiErrorMessage(err.error, 'حدث خطأ في إعادة تعيين كلمة المرور');
        return throwError(() => new ApiError(err.status, msg, err.error));
      })
    );
  }

  getProfile(): Observable<UserProfileDto> {
    return this.http.get<ApiResponse<UserProfileDto>>(ApiRoutes.auth.profile).pipe(
      map((res) => {
        const data = extractData<UserProfileDto>(res);
        const existing = this._currentUser();
        if (existing && data) {
          const profileRole =
            data.role === 'SuperAdmin' || data.role === 'SystemAdmin'
              ? UserRole.SystemAdmin
              : data.role === 'ClinicOwner'
                ? UserRole.ClinicOwner
                : data.role === 'ClinicManager'
                  ? UserRole.ClinicManager
                  : data.role === 'Doctor'
                    ? UserRole.Doctor
                    : data.role === 'Staff' || data.role === 'ClinicStaff'
                      ? UserRole.ClinicStaff
                      : existing.role;
          const shouldRecomputePerms =
            profileRole !== existing.role || !existing.permissions;
          const updated: CurrentUserContext = {
            ...existing,
            fullName: data.fullName || existing.fullName,
            email: data.email || existing.email,
            profilePictureUrl: data.profilePictureUrl ?? existing.profilePictureUrl,
            isFreelanceDoctor: data.isFreelanceDoctor ?? existing.isFreelanceDoctor,
            role: profileRole,
            permissions: shouldRecomputePerms
              ? RolePermissions.for(profileRole)
              : existing.permissions,
          };
          this._currentUser.set(updated);
          safeStorageSet(STORAGE_KEYS.user, JSON.stringify(updated));
        }
        return data;
      }),
      catchError((err: HttpErrorResponse) => {
        const msg = extractApiErrorMessage(err.error, 'حدث خطأ في جلب الملف الشخصي');
        return throwError(() => new ApiError(err.status, msg, err.error));
      })
    );
  }

  updateProfile(request: UpdateProfileRequest): Observable<boolean> {
    return this.http.patch<unknown>(ApiRoutes.auth.updateProfile, request).pipe(
      map((res) => {
        const data = extractData<unknown>(res);
        return typeof data === 'boolean' ? data : true;
      }),
      catchError((err: HttpErrorResponse) => {
        const msg = extractApiErrorMessage(err.error, 'حدث خطأ في تحديث الملف الشخصي');
        return throwError(() => new ApiError(err.status, msg, err.error));
      })
    );
  }

  registerFcmToken(request: FcmTokenRequest): Observable<boolean> {
    // Backend strictly expects numeric devicePlatform (0=Web, 1=Android, 2=iOS).
    const payload: FcmTokenRequest = {
      fcmToken: request.fcmToken,
      devicePlatform: Number(request.devicePlatform) as DevicePlatform,
    };

    return this.http.post<unknown>(ApiRoutes.auth.fcmToken, payload).pipe(
      map((res) => {
        const data = extractData<unknown>(res);
        return typeof data === 'boolean' ? data : true;
      }),
      catchError((err: HttpErrorResponse) => {
        const msg = extractApiErrorMessage(err.error, 'حدث خطأ في تسجيل جهاز الإشعارات');
        return throwError(() => new ApiError(err.status, msg, err.error));
      })
    );
  }

  setSessionFromAuthResponse(auth: AuthResponseDto, preserveContext = false): void {
    if (auth.accessToken) {
      this.persistTokens(auth.accessToken, auth.refreshToken ?? this._refreshToken());
    }

    const jwtPayload = decodeJwtPayload(auth.accessToken ?? this._accessToken());
    const roles = extractRolesArray(auth.roles, jwtPayload);
    const userTypeFlags =
      parseUserTypeBitmask(jwtPayload?.['UserTypes'] ?? jwtPayload?.['userTypes'] ?? auth.roles);
    const role = mapRoleFromSources(roles, userTypeFlags);
    const existing = this._currentUser();

    const clinicId =
      auth.clinicId !== undefined
        ? auth.clinicId ?? null
        : preserveContext
          ? existing?.clinicId ?? safeStorageGet(STORAGE_KEYS.clinicId)
          : null;
    const doctorId =
      auth.doctorId !== undefined
        ? auth.doctorId ?? null
        : preserveContext
          ? existing?.doctorId ?? safeStorageGet(STORAGE_KEYS.doctorId)
          : null;

    if (clinicId) {
      safeStorageSet(STORAGE_KEYS.clinicId, clinicId);
    } else {
      safeStorageRemove(STORAGE_KEYS.clinicId);
    }

    if (doctorId) {
      safeStorageSet(STORAGE_KEYS.doctorId, doctorId);
    } else {
      safeStorageRemove(STORAGE_KEYS.doctorId);
    }

    const ctx: CurrentUserContext = {
      id: auth.id || existing?.id || '',
      email: auth.email || existing?.email || '',
      fullName: auth.fullName || existing?.fullName || '',
      profilePictureUrl: auth.profilePictureUrl ?? existing?.profilePictureUrl ?? null,
      clinicId,
      doctorId,
      role,
      roles,
      userTypeFlags,
      permissions: RolePermissions.for(role),
      planFeatures: existing?.planFeatures ?? PlanFeature.None,
      planId: existing?.planId ?? null,
      planName: existing?.planName ?? null,
      maxDoctors: existing?.maxDoctors ?? null,
      maxStaff: existing?.maxStaff ?? null,
      hasActivePlan: existing?.hasActivePlan ?? true,
      isFreelanceDoctor: auth.isFreelanceDoctor ?? existing?.isFreelanceDoctor ?? false,
    };

    this._currentUser.set(ctx);
    safeStorageSet(STORAGE_KEYS.user, JSON.stringify(ctx));
  }

  persistTokens(accessToken: string, refreshToken?: string | null): void {
    this._accessToken.set(accessToken);
    safeStorageSet(STORAGE_KEYS.accessToken, accessToken);

    if (refreshToken) {
      this._refreshToken.set(refreshToken);
      safeStorageSet(STORAGE_KEYS.refreshToken, refreshToken);
    }
  }

  clearSession(): void {
    this._accessToken.set(null);
    this._refreshToken.set(null);
    this._currentUser.set(null);
    safeStorageRemove(STORAGE_KEYS.accessToken);
    safeStorageRemove(STORAGE_KEYS.refreshToken);
    safeStorageRemove(STORAGE_KEYS.user);
    safeStorageRemove(STORAGE_KEYS.clinicId);
    safeStorageRemove(STORAGE_KEYS.doctorId);
  }

  redirectToLogin(returnUrl?: string): void {
    const queryParams = returnUrl ? { returnUrl } : undefined;
    void this.router.navigate(['/auth/login'], { queryParams });
  }

  getDefaultRouteForRole(role?: UserRole | null): string {
    switch (role ?? this.role()) {
      case UserRole.SystemAdmin:
        return '/admin';
      case UserRole.ClinicOwner:
      case UserRole.ClinicManager:
        return '/clinic';
      case UserRole.ClinicStaff:
        return '/staff';
      case UserRole.Doctor:
        return '/doctor';
      default:
        return '/';
    }
  }

  private loadStoredUser(): CurrentUserContext | null {
    const raw = safeStorageGet(STORAGE_KEYS.user);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as CurrentUserContext;
      if (parsed && parsed.role && !parsed.permissions) {
        parsed.permissions = RolePermissions.for(parsed.role);
        safeStorageSet(STORAGE_KEYS.user, JSON.stringify(parsed));
      }
      return parsed;
    } catch {
      return null;
    }
  }

  /** Rehydrates minimal CurrentUserContext from a persisted JWT if ch_current_user is missing/corrupted. */
  private rehydrateUserFromToken(token: string | null): CurrentUserContext | null {
    const payload = decodeJwtPayload(token);
    if (!payload) return null;

    const roles = extractRolesArray(undefined, payload);
    const userTypeFlags = parseUserTypeBitmask(payload['UserTypes'] ?? payload['userTypes'] ?? roles);
    const role = mapRoleFromSources(roles, userTypeFlags);
    const id = String(
      payload['sub'] ??
      payload['nameid'] ??
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ??
      ''
    );
    const email = String(
      payload['email'] ??
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ??
      ''
    );
    const fullName = String(
      payload['name'] ??
      payload['fullName'] ??
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ??
      email
    );
    const clinicIdRaw = payload['ClinicId'] ?? payload['clinicId'] ?? safeStorageGet(STORAGE_KEYS.clinicId);
    const doctorIdRaw = payload['DoctorId'] ?? payload['doctorId'] ?? safeStorageGet(STORAGE_KEYS.doctorId);

    const ctx: CurrentUserContext = {
      id,
      email,
      fullName,
      profilePictureUrl: null,
      clinicId: typeof clinicIdRaw === 'string' && clinicIdRaw ? clinicIdRaw : null,
      doctorId: typeof doctorIdRaw === 'string' && doctorIdRaw ? doctorIdRaw : null,
      role,
      roles,
      userTypeFlags,
      permissions: RolePermissions.for(role),
      planFeatures: PlanFeature.None,
      planId: null,
      planName: null,
      maxDoctors: null,
      maxStaff: null,
      hasActivePlan: true,
      isFreelanceDoctor: false,
    };

    safeStorageSet(STORAGE_KEYS.user, JSON.stringify(ctx));
    return ctx;
  }
}
