import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiRoutes } from '../constants/api-routes';
import {
  UserType,
  type DoctorAvailabilityDto,
  type DoctorDto,
  type GetAllDoctorsRequest,
  type PagginatedResult,
  type ReplaceWeeklyAvailabilityRequest,
  type UserResponseDto,
} from '../models';
import { mapData } from './api-http.util';
import { UserService } from './user.service';

@Injectable({ providedIn: 'root' })
export class DoctorService {
  private readonly http = inject(HttpClient);
  private readonly userService = inject(UserService);

  getMyProfile(): Observable<DoctorDto> {
    return this.http
      .get<unknown>(ApiRoutes.doctors.getMyProfile)
      .pipe(mapData<DoctorDto>('حدث خطأ في جلب ملف الطبيب'));
  }

  getAllDoctorsPaginated(
    request: GetAllDoctorsRequest = {}
  ): Observable<PagginatedResult<UserResponseDto>> {
    const defaultTypes: UserType[] = [UserType.Doctor];
    if (!request.clinicId) {
      defaultTypes.push(UserType.ClinicOwner);
    }

    return this.userService.getAllUsersPaginated({
      pageNumber: request.pageNumber ?? 1,
      pageSize: request.pageSize ?? 20,
      searchTerm: request.searchTerm,
      userTypes: request.userTypes?.length ? request.userTypes : defaultTypes,
      isUnassigned: request.isUnassigned,
      clinicId: request.clinicId,
    });
  }

  getMyAvailability(): Observable<DoctorAvailabilityDto[]> {
    return this.http
      .get<unknown>(ApiRoutes.doctors.availability)
      .pipe(mapData<DoctorAvailabilityDto[]>('حدث خطأ في جلب أوقات العمل'));
  }

  replaceWeeklyAvailability(
    request: ReplaceWeeklyAvailabilityRequest
  ): Observable<DoctorAvailabilityDto[]> {
    return this.http
      .put<unknown>(ApiRoutes.doctors.availabilityWeek, request)
      .pipe(mapData<DoctorAvailabilityDto[]>('حدث خطأ في حفظ أوقات العمل'));
  }
}
