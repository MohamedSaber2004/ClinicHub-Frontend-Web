import type { ClinicStatus, Gender, SubscriptionStatus } from './enums';
import type { AuthResponseDto } from './auth.models';
import type { RatingDto } from './admin.models';

export interface WorkingDayDto {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

export interface ClinicLookupDto {
  id: string;
  name: string;
}

export interface ClinicManagementDto {
  id: string;
  name: string;
  nameAr?: string | null;
  description?: string | null;
  arDescription?: string | null;
  address?: string | null;
  addressAr?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  logo?: string | null;
  workingHours?: string | null;
  workingDays?: WorkingDayDto[] | null;
  lat?: number | null;
  lng?: number | null;
  isRegistered: boolean;
  status: ClinicStatus;
  isActive: boolean;
  specializationId: string;
  specializationName?: string | null;
  specializationNameAr?: string | null;
  rating?: number | null;
  imageUrl?: string | null;
  clinicAdminId?: string | null;
  ownerName?: string | null;
  ownerEmail?: string | null;
  ownerPhone?: string | null;
  subscriptionStatus?: SubscriptionStatus | null;
  createdAt: string;
  updatedAt?: string | null;
  createdBy: string;
  updatedBy?: string | null;
}

export interface DoctorBriefDto {
  id: string;
  fullName: string;
  email?: string | null;
  phoneNumber?: string | null;
  specializationName?: string | null;
  isActive?: boolean;
  image?: string | null;
}

export interface StaffBriefDto {
  id: string;
  fullName: string;
  email?: string | null;
  phoneNumber?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ClinicDetailsDto extends ClinicManagementDto {
  doctors?: DoctorBriefDto[] | null;
  staff?: StaffBriefDto[] | null;
  averageRating?: number | null;
  totalRatings: number;
  recentRatings?: RatingDto[] | null;
}

export interface GetAllClinicsPaginatedRequest {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string | null;
  sortAscending?: boolean;
  searchTerm?: string | null;
  status?: ClinicStatus | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  createdFrom?: string | null;
  createdTo?: string | null;
}

export interface CreateClinicRequest {
  nameAr?: string | null;
  arDescription?: string | null;
  addressAr?: string | null;
  phone?: string | null;
  email: string;
  website?: string | null;
  logo?: string | null;
  workingHours?: string | null;
  specializationId: string;
  lat?: number | null;
  lng?: number | null;
  ownerName: string;
  ownerEmail: string;
  ownerPhone?: string | null;
  workingHoursStart?: string | null;
  workingHoursEnd?: string | null;
  workingDays?: number[] | null;
  bio?: string | null;
  yearsOfExperience: number;
  doctorSpecializationId: string;
}

export interface UpdateClinicRequest {
  id: string;
  name?: string | null;
  nameAr?: string | null;
  description?: string | null;
  arDescription?: string | null;
  address?: string | null;
  addressAr?: string | null;
  phone?: string | null;
  email: string;
  website?: string | null;
  logo?: string | null;
  workingHours?: string | null;
  specializationId: string;
  workingHoursStart?: string | null;
  workingHoursEnd?: string | null;
  workingDays?: number[] | null;
  /** PUT /admin/clinics/{id} expects `latitude`/`longitude` (whereas GET returns `lat`/`lng`). */
  latitude?: number | null;
  longitude?: number | null;
}

export interface RegisterClinicRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  birthDate?: string | null;
  gender?: Gender | null;
  fcmToken?: string | null;
  devicePlatform?: number | null;
  clinicName: string;
  clinicNameAr?: string | null;
  clinicDescription?: string | null;
  clinicAddress?: string | null;
  clinicPhone?: string | null;
  clinicEmail?: string | null;
  specializationId: string;
  workingHours?: string | null;
  workingHoursStart?: string | null;
  workingHoursEnd?: string | null;
  workingDays?: string[] | null;
  lat?: number | null;
  lng?: number | null;
  logo?: string | null;
  professionalPracticeCardImage?: string | null;
  taxCardImage?: string | null;
  unionIdCardImage?: string | null;
  doctorImage?: string | null;
  bio?: string | null;
  yearsOfExperience?: number | null;
}

export interface RegisterClinicResponseDto {
  userId?: string | null;
  message?: string | null;
  isPendingApproval: boolean;
  authData?: AuthResponseDto | null;
  pendingData?: Record<string, unknown> | null;
}

export interface ClinicSettingsDto {
  name: string;
  responsibleDoctor?: string | null;
  description?: string | null;
  phone?: string | null;
  managerName?: string | null;
  location?: string | null;
  specializationId: string;
  specializationName?: string | null;
  specializationNameAr?: string | null;
  latitude: number;
  longitude: number;
  isActive: boolean;
  consultationFee: number;
  currency: string;
  maxAdvanceBookingDays: number;
  reservationTtlMinutes: number;
  cancellationWindowMinutes: number;
  slotDurationMinutes: number;
}

export interface UpdateClinicSettingsRequest {
  name: string;
  responsibleDoctor?: string | null;
  description?: string | null;
  phone?: string | null;
  managerName?: string | null;
  location?: string | null;
  specializationId: string;
  consultationFee: number;
  currency?: string | null;
  maxAdvanceBookingDays: number;
  reservationTtlMinutes: number;
  cancellationWindowMinutes: number;
  latitude?: number | null;
  longitude?: number | null;
  isActive: boolean;
}

export interface ClinicDashboardStatsDto {
  todayVisits: number;
  todayIncome: number;
  weeklyVisits: number;
  weeklyIncome: number;
  monthlyVisits: number;
  monthlyIncome: number;
  yearlyVisits: number;
  yearlyIncome: number;
  todayPlatformFees: number;
  todayNetIncome: number;
  weeklyPlatformFees: number;
  weeklyNetIncome: number;
  monthlyPlatformFees: number;
  monthlyNetIncome: number;
  yearlyPlatformFees: number;
  yearlyNetIncome: number;
  pendingActions: number;
}

export interface ClinicBookingDto {
  id: string;
  patientName: string;
  patientPhone: string;
  patientAge: number;
  clinicName: string;
  doctorName: string;
  requestedDate: string;
  requestedTime: string;
  reason: string;
  appointmentType: string;
  status: string;
  createdAt: string;
}

export interface OperationalHourSlotDto {
  slotLabel: string;
  appointmentCount: number;
  heightPercentage: number;
  isPeak: boolean;
}

export interface OperationalDayLoadDto {
  dayName: string;
  totalAppointments: number;
  completedVisits: number;
  capacityPercentage: number;
}

export interface OperationalDoctorStatDto {
  doctorId: string;
  name: string;
  specialty: string;
  totalAppointments: number;
  completedVisits: number;
  cancelledCount: number;
  noShowCount: number;
  completionPercentage: number;
  rating: number;
  reviewCount: number;
}

export interface OperationalVisitLogDto {
  appointmentId: string;
  patientName: string;
  doctorName: string;
  specialty: string;
  appointmentDate: string;
  startTime: string;
  status: number;
}

export interface ClinicOperationalReportDto {
  from: string;
  to: string;
  totalAppointments: number;
  completedVisits: number;
  completionRate: number;
  cancelledVisits: number;
  cancellationRate: number;
  noShowVisits: number;
  noShowRate: number;
  periodRevenue: number;
  peakTimeSlot: string;
  busiestDayName: string;
  hourlyTraffic: OperationalHourSlotDto[];
  weeklyWorkload: OperationalDayLoadDto[];
  doctors: OperationalDoctorStatDto[];
  recentVisits: OperationalVisitLogDto[];
}

export interface StaffDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  isActive: boolean;
  createdAt: string;
  image?: string | null;
}

export interface CreateStaffRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  clinicId: string;
  image?: string | null;
}

export interface UpdateStaffRequest {
  fullName?: string | null;
  phoneNumber?: string | null;
  isActive?: boolean | null;
  image?: string | null;
}
