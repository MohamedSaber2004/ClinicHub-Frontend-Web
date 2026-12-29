export interface RegisterPatientFromStaffRequest {
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  age?: number | null;
  gender?: number | null;
  doctorId: string;
  clinicId: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentType: number;
  complaint?: string | null;
  chronicDiseases?: string | null;
}

export interface RegisterPatientResultDto {
  appointmentId?: string | null;
  patientId?: string | null;
  userId?: string | null;
  isNewPatient?: boolean;
  message?: string | null;
  [key: string]: unknown;
}

export interface StaffDashboardStatsDto {
  todayAppointments?: number;
  pendingCount?: number;
  checkedInCount?: number;
  completedCount?: number;
  waitingCount?: number;
  [key: string]: unknown;
}

export interface StaffAppointmentDto {
  id: string;
  patientId?: string | null;
  patientName?: string | null;
  patientPhone?: string | null;
  doctorId?: string | null;
  doctorName?: string | null;
  appointmentDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  appointmentType?: number | string | null;
  status?: number | string | null;
  complaint?: string | null;
  [key: string]: unknown;
}

export interface StaffQueueItemDto {
  id: string;
  appointmentId?: string | null;
  queueNumber?: number | null;
  patientName?: string | null;
  patientPhone?: string | null;
  doctorName?: string | null;
  startTime?: string | null;
  status?: number | string | null;
  [key: string]: unknown;
}

export interface StaffDoctorDto {
  id: string;
  fullName: string;
  specializationName?: string | null;
  specializationNameAr?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
  [key: string]: unknown;
}

export interface StaffScheduleAppointmentDto {
  id: string;
  patientName?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  status?: number | string | null;
  [key: string]: unknown;
}

export interface StaffDoctorScheduleDto {
  doctorId?: string;
  doctorName?: string;
  date?: string;
  appointments?: StaffScheduleAppointmentDto[];
  [key: string]: unknown;
}
