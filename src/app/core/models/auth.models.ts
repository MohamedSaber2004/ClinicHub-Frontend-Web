import type { DevicePlatform, Gender, UserRole, UserType, VerificationStatus } from './enums';

export interface LoginRequest {
  email: string;
  password: string;
  fcmToken?: string | null;
  devicePlatform?: DevicePlatform | null;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ForgetPasswordRequest {
  email: string;
}

export interface VerifyResetTokenRequest {
  token: string;
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  token: string;
  newPassword: string;
  confirmPassword?: string;
}

export interface FcmTokenRequest {
  fcmToken: string;
  /** Must be numeric: 0=Web, 1=Android, 2=iOS */
  devicePlatform: DevicePlatform;
}

export interface UpdateProfileRequest {
  fullName?: string | null;
  phoneNumber?: string | null;
  birthDate?: string | null;
  gender?: number | null;
  profileImageUrl?: string | null;
}

export interface AuthResponseDto {
  accessToken?: string | null;
  refreshToken?: string | null;
  fullName: string;
  email: string;
  roles: string;
  id: string;
  clinicId?: string | null;
  doctorId?: string | null;
  profilePictureUrl?: string | null;
  isFreelanceDoctor?: boolean;
}

export interface RefreshTokenResponseDto {
  accessToken: string;
  refreshToken: string;
}

export interface UserProfileDto {
  id: string;
  fullName: string;
  email: string;
  gender?: number | null;
  phoneNumber: string;
  birthDate?: string | null;
  profilePictureUrl?: string | null;
  language?: string | null;
  role?: string | null;
  isFreelanceDoctor?: boolean;
}

export interface CurrentUserContext {
  id: string;
  email: string;
  fullName: string;
  profilePictureUrl?: string | null;
  clinicId: string | null;
  doctorId: string | null;
  role: UserRole;
  roles: string[];
  userTypeFlags: number;
  permissions: number;
  planFeatures: number;
  planId: string | null;
  planName: string | null;
  maxDoctors: number | null;
  maxStaff: number | null;
  hasActivePlan: boolean;
  isFreelanceDoctor: boolean;
}

// Users CRUD
export interface GetAllUsersRequest {
  userId?: string | null;
  searchTerm?: string | null;
  userTypes?: UserType[];
  isUnassigned?: boolean | null;
  clinicId?: string | null;
  pageNumber?: number;
  pageSize?: number;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  birthDate?: string | null;
  gender: Gender;
  role: UserType;
  clinicId?: string | null;
}

export interface EditUserRequest {
  id: string;
  fullName?: string | null;
  phoneNumber?: string | null;
  birthDate?: string | null;
  gender?: Gender | null;
  isActive?: boolean | null;
}

export interface EditUserRoleRequest {
  id: string;
  role: UserType;
}

export interface ChangePasswordRequest {
  id: string;
  oldPassword?: string | null;
  confirmPassword: string;
  newPassword: string;
}

export interface UserResponseDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  birthDate?: string | null;
  gender?: Gender | null;
  isActive: boolean;
  roles: UserType[];
  createdAt: string;
  image?: string | null;
  imageUrl?: string | null;
  deviceCount: number;
}

export interface UserListItemDto {
  id: string;
  name: string;
  email: string;
  phone: string;
  initials: string;
  image?: string | null;
  registrationDate: string;
  status: string;
  statusClass: string;
  role: string;
  roles: string[];
  deviceCount: number;
}

// Verifications
export interface GetPendingVerificationsRequest {
  pageNumber?: number;
  pageSize?: number;
}

export interface ApproveUserVerificationRequest {
  userId: string;
}

export interface RejectUserVerificationRequest {
  userId: string;
  notes?: string | null;
}

export interface UserVerificationDto {
  id: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  userPhoneNumber: string;
  status: VerificationStatus;
  requestedRole: UserType;
  requestedAt: string;
  reviewedAt?: string | null;
  reviewedByFullName?: string | null;
  notes?: string | null;
  professionalPracticeCardImage?: string | null;
  taxCardImage?: string | null;
  unionIdCardImage?: string | null;
  doctorImage?: string | null;
}
