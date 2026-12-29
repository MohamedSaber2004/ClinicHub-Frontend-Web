// Admin Dashboard & Graphs
export interface AdminDashboardStatsDto {
  verificationRequestsCount: number;
  activeClinicsCount: number;
  totalUsersCount: number;
  specializationsCount: number;
  activeAdsCount: number;
  revokedSubscriptionsCount: number;
}

export interface RevenueTrendPointDto {
  period: string;
  revenue: number;
  paymentsCount: number;
  platformFees: number;
  netRevenue: number;
}

export interface ClinicsGrowthPointDto {
  period: string;
  newClinics: number;
  totalClinics: number;
}

export interface SubscriptionsByPlanDto {
  planId: string;
  planName: string;
  subscriptionsCount: number;
  totalRevenue: number;
}

export interface UsersGrowthPointDto {
  period: string;
  newUsers: number;
  totalUsers: number;
}

export interface AppointmentsSummaryPointDto {
  period: string;
  completedCount: number;
  cancelledCount: number;
  pendingCount: number;
}

export interface AdminUserVisitDto {
  appointmentId: string;
  appointmentDate: string;
  startTime: string;
  doctorName: string;
  specialty: string;
  status: number;
}

export interface AdminUserPaymentDto {
  paymentId: string;
  amount: number;
  currency: string;
  type: number;
  status: number;
  method: number;
  createdAt: string;
}

export interface AdminUserRequestDto {
  requestId: string;
  requestedRole: number;
  status: number;
  requestedAt: string;
  reviewedAt?: string | null;
}

export interface AdminUserOverviewDto {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  image?: string | null;
  imageUrl?: string | null;
  imageName?: string | null;
  isActive: boolean;
  createdAt: string;
  roles: string[];
  clinicId?: string | null;
  isFreelanceDoctor: boolean;
  totalAppointments: number;
  totalVisits: number;
  avgRating?: number | null;
  reviewCount: number;
  totalSpent: number;
  recentVisits: AdminUserVisitDto[];
  payments: AdminUserPaymentDto[];
  requests: AdminUserRequestDto[];
}

export interface TestPushDeviceDto {
  platform: number;
  tokenPreview: string;
  registeredAt: string;
  success: boolean;
  messageId?: string | null;
  errorCode?: string | null;
  error?: string | null;
}

export interface TestPushResultDto {
  userId: string;
  fullName: string;
  type: number;
  title?: string | null;
  body?: string | null;
  link?: string | null;
  badge?: number | null;
  totalDevices: number;
  deliveredCount: number;
  devices: TestPushDeviceDto[];
}

// Specializations
export interface SpecializationDto {
  id: string;
  name: string;
  arName: string;
  description?: string | null;
  iconUrl?: string | null;
  isFamous: boolean;
  isActive: boolean;
}

export interface CreateSpecializationRequest {
  name: string;
  arName: string;
  description?: string | null;
  icon?: string | null;
  isFamous: boolean;
  isActive?: boolean;
}

export interface UpdateSpecializationRequest {
  id: string;
  name: string;
  arName: string;
  description?: string | null;
  icon?: string | null;
  currentIcon?: string | null;
  isFamous: boolean;
  isActive: boolean;
}

// Notifications
export interface NotificationDto {
  id: string;
  title?: string | null;
  body?: string | null;
  type?: number;
  isRead?: boolean;
  link?: string | null;
  createdAt?: string;
  [key: string]: unknown;
}

// Ratings
export interface RatingDto {
  id: string;
  type: number;
  userId: string;
  userName?: string | null;
  doctorId?: string | null;
  clinicId?: string | null;
  value: number;
  review?: string | null;
  createdAt: string;
}
