import type { UserType } from './enums';

export interface DoctorAvailabilityItem {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
}

export interface DoctorAvailabilityWeekItem extends DoctorAvailabilityItem {
  id?: string | null;
}

export interface ReplaceWeeklyAvailabilityRequest {
  days: DoctorAvailabilityWeekItem[];
}

export interface DoctorAvailabilityDto {
  id: string;
  doctorId?: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
}

export interface DoctorDto {
  id: string;
  userId?: string | null;
  clinicId?: string | null;
  fullName: string;
  email?: string | null;
  phoneNumber?: string | null;
  gender?: number | null;
  birthDate?: string | null;
  bio?: string | null;
  yearsOfExperience?: number;
  specializationId?: string | null;
  specializationName?: string | null;
  specializationNameAr?: string | null;
  doctorImage?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
  rating?: number | null;
  availabilities?: DoctorAvailabilityDto[] | null;
}

export interface CreateDoctorRequest {
  clinicId: string;
  specializationId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  gender: number;
  birthDate?: string | null;
  bio?: string | null;
  yearsOfExperience: number;
  doctorImage?: string | null;
  availabilities?: DoctorAvailabilityItem[] | null;
}

export interface UpdateDoctorRequest {
  fullName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  birthDate?: string | null;
  gender?: number | null;
  doctorImage?: string | null;
  bio?: string | null;
  yearsOfExperience?: number | null;
  isActive?: boolean | null;
  availabilities?: DoctorAvailabilityItem[] | null;
}

export interface GetAllDoctorsRequest {
  searchTerm?: string | null;
  isUnassigned?: boolean | null;
  clinicId?: string | null;
  userTypes?: UserType[] | null;
  pageNumber?: number;
  pageSize?: number;
}

export interface BookAppointmentRequest {
  clinicId: string;
  doctorId: string;
  date: string;
  startTime: string;
  endTime: string;
  patientName?: string | null;
  patientPhone?: string | null;
}

export interface SlotDto {
  id: string;
  startTime?: string | null;
  endTime?: string | null;
  isAvailable: boolean;
}

export interface WorkingHoursDto {
  from?: string | null;
  to?: string | null;
}

export interface SlotDayDto {
  dayOfWeek: string;
  workingHours?: WorkingHoursDto | null;
  slotDurationMinutes: number;
  slots: SlotDto[];
}

export interface AvailableSlotsDto {
  doctorId: string;
  clinicId: string;
  requestedDate?: string | null;
  days: SlotDayDto[];
}

export interface AppointmentAcceptResponseDto {
  appointmentId?: string | null;
  status?: number | null;
  paymentId?: string | null;
  amount?: number | null;
  currency?: string | null;
  paymobRedirectUrl?: string | null;
  paymobPaymentKey?: string | null;
}

export interface DoctorDashboardStatsDto {
  todayAppointments?: number;
  pendingRequests?: number;
  completedVisits?: number;
  totalPatients?: number;
  [key: string]: unknown;
}

export interface DoctorAppointmentDto {
  id: string;
  doctorId?: string | null;
  doctorName?: string | null;
  bookedByUserId: string;
  bookedByUserName?: string | null;
  bookedByUserPhone?: string | null;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentType: number;
  status: number;
  patientFullName: string;
  patientPhoneNumber: string;
  patientAge: number;
  patientGender: number;
  complaint: string;
  chronicDiseases?: string | null;
  cancellationReason?: string | null;
  createdAt: string;
}

export interface DoctorPatientDto {
  id: string;
  patientId?: string;
  fullName: string;
  phoneNumber?: string | null;
  email?: string | null;
  age?: number | null;
  gender?: number | null;
  totalVisits?: number;
  lastVisitDate?: string | null;
  chronicDiseases?: string | null;
  [key: string]: unknown;
}

export interface PatientAssessmentDto {
  id?: string | null;
  patientId: string;
  doctorId?: string | null;
  clinicId?: string | null;
  appointmentId?: string | null;
  assessmentDate: string;
  patientName: string;
  age?: number | null;
  gender?: number | null;
  occupation?: string | null;
  handedness?: string | null;
  specialHabits?: string | null;
  contactNumber?: string | null;
  address?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  bmi?: number | null;
  diagnosis?: string | null;
  chiefComplaint?: string | null;
  onsetOfSymptoms?: string | null;
  durationOfSymptoms?: string | null;
  courseOfSymptoms?: string | null;
  mechanismOfInjury?: string | null;
  diagnosticImagingAndLab?: string | null;
  previousTreatment?: string | null;
  dateOfAdmission?: string | null;
  dateAndTypeOfSurgery?: string | null;
  specialPrecautions?: string | null;
  medicalHistory?: string | null;
  familyHistory?: string | null;
  treatmentPlan?: string | null;
  medications?: string | null;
  physicalTherapy?: string | null;
  treatmentDuration?: string | null;
  followUpNotes?: string | null;
}

export interface PatientHistoryDto {
  appointmentId: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentType: number;
  status: number;
  complaint: string;
  chronicDiseases?: string | null;
  cancellationReason?: string | null;
  assessment?: PatientAssessmentDto | null;
}
