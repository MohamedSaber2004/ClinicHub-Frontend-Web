export enum ClinicStatus {
  Active = 0,
  Inactive = 1,
}

export enum DevicePlatform {
  Web = 0,
  Android = 1,
  iOS = 2,
}

export enum Gender {
  Male = 1,
  Female = 2,
  Other = 3,
}

export enum MediaType {
  Image = 0,
  Video = 1,
  Audio = 2,
  File = 3,
}

export enum NotificationType {
  SubscriptionExpiring = 7,
  AdExpiring = 9,
  AppointmentOutsideAvailability = 10,
  AppointmentOutsideWorkingHours = 11,
  NewBookingRequest = 12,
  ClinicRegistered = 13,
  ClinicApproved = 14,
  ClinicRejected = 15,
  PaymentReceived = 17,
  RevenueIncreased = 18,
  AppointmentAccepted = 19,
  SubscriptionCancelled = 22,
}

export enum SubscriptionStatus {
  Active = 0,
  Expired = 1,
  Cancelled = 2,
  Revoked = 3,
}

/** Backend UserType bitmask flags. */
export enum UserType {
  None = 0,
  User = 1,
  SuperAdmin = 2,
  Doctor = 4,
  Staff = 8,
  ClinicOwner = 16,
}

export enum VerificationStatus {
  Pending = 0,
  Approved = 1,
  Rejected = 2,
}

/** Backend PaymentRefundStatus numeric enum: 0=None 1=Pending 2=Processing 3=Completed 4=Failed 5=NeedsReview. */
export enum PaymentRefundStatus {
  None = 0,
  Pending = 1,
  Processing = 2,
  Completed = 3,
  Failed = 4,
  NeedsReview = 5,
}

/** Cancellation source: 0=ClinicOwner 1=Admin 2=System. */
export enum CancellationSource {
  ClinicOwner = 0,
  Admin = 1,
  System = 2,
}

export enum UserRole {
  SystemAdmin = 'SystemAdmin',
  ClinicOwner = 'ClinicOwner',
  ClinicManager = 'ClinicManager',
  Doctor = 'Doctor',
  ClinicStaff = 'ClinicStaff',
  Patient = 'Patient',
}

export enum ClinicStaffRole {
  Reception = 'Reception',
  Nurse = 'Nurse',
  Cleaner = 'Cleaner',
  Helper = 'Helper',
}

export enum DoctorEmploymentType {
  Freelance = 'Freelance',
  OwnClinic = 'OwnClinic',
  InCenter = 'InCenter',
}

/** Bitmask flags mirroring ClinicHub.Data.Permission. */
export const Permission = {
  None: 0,
  ViewAdminDashboard: 1 << 0,
  ManageClinics: 1 << 1,
  ManageDoctors: 1 << 2,
  ManageUsers: 1 << 3,
  ManageSubscriptions: 1 << 4,
  ManagePayments: 1 << 5,
  ManageSpecializations: 1 << 6,
  ReviewPendingClinics: 1 << 8,

  ViewClinicDashboard: 1 << 10,
  ManageClinicSettings: 1 << 11,
  ManageClinicLocation: 1 << 12,
  ManageAppointments: 1 << 13,
  ManageMedicalRecords: 1 << 14,
  ManageClinicStaff: 1 << 17,
  ManageClinicDoctors: 1 << 18,

  BookAppointment: 1 << 19,
  ViewOwnMedicalRecords: 1 << 20,
  RateClinic: 1 << 21,
} as const;

export type PermissionValue = number;

/** Bitmask flags mirroring ClinicHub.Data.PlanFeature. */
export const PlanFeature = {
  None: 0,
  ManageAppointments: 1 << 0,
  ManagePatientRecords: 1 << 1,
  BasicReports: 1 << 2,
  AdvancedReports: 1 << 3,
  /** @deprecated Ads is now independent from subscription plans. Kept for legacy data compatibility. */
  MarketingTools: 1 << 4,
  PrioritySupport: 1 << 5,
  OnlineBooking: 1 << 6,
  ManageStaff: 1 << 7,
  ManageDoctors: 1 << 8,
} as const;

export type PlanFeatureValue = number;

const FEATURE_KEY_MAP: Readonly<Record<string, number>> = {
  appointments: PlanFeature.ManageAppointments,
  patient_records: PlanFeature.ManagePatientRecords,
  basic_reports: PlanFeature.BasicReports,
  advanced_reports: PlanFeature.AdvancedReports,
  marketing_tools: PlanFeature.MarketingTools,
  priority_support: PlanFeature.PrioritySupport,
  online_booking: PlanFeature.OnlineBooking,
  staff_management: PlanFeature.ManageStaff,
  doctor_management: PlanFeature.ManageDoctors,
};

export const PlanFeatureMap = {
  fromFeatureStrings(features: readonly string[] | null | undefined): number {
    let result = PlanFeature.None;
    if (!features) return result;
    for (const key of features) {
      const flag = FEATURE_KEY_MAP[key];
      if (flag !== undefined) {
        result |= flag;
      }
    }
    return result;
  },

  /**
   * Parses backend `features` which may arrive as a JSON string, a string array, or null.
   */
  parseFeaturesJson(raw: string | readonly string[] | null | undefined): string[] {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.filter((x): x is string => typeof x === 'string');
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed) return [];
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === 'string');
        }
      } catch {
        return trimmed
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }
    return [];
  },
};

export const RolePermissions = {
  for(role: UserRole, doctorType?: DoctorEmploymentType | null): number {
    if (role === UserRole.Doctor && doctorType === DoctorEmploymentType.Freelance) {
      return (
        Permission.BookAppointment |
        Permission.ViewOwnMedicalRecords |
        Permission.RateClinic
      );
    }

    switch (role) {
      case UserRole.SystemAdmin:
        return (
          Permission.ViewAdminDashboard |
          Permission.ManageClinics |
          Permission.ManageDoctors |
          Permission.ManageUsers |
          Permission.ManageSubscriptions |
          Permission.ManagePayments |
          Permission.ManageSpecializations |
          Permission.ReviewPendingClinics
        );
      case UserRole.ClinicOwner:
        return (
          Permission.ViewClinicDashboard |
          Permission.ManageClinicSettings |
          Permission.ManageClinicLocation |
          Permission.ManageAppointments |
          Permission.ManageMedicalRecords |
          Permission.ManageClinicStaff |
          Permission.ManageClinicDoctors
        );
      case UserRole.ClinicManager:
        return (
          Permission.ViewClinicDashboard |
          Permission.ManageAppointments |
          Permission.ManageMedicalRecords |
          Permission.ManageClinicStaff
        );
      case UserRole.Doctor:
        return (
          Permission.ViewClinicDashboard |
          Permission.ManageAppointments |
          Permission.ManageMedicalRecords
        );
      case UserRole.ClinicStaff:
        return Permission.ManageAppointments;
      case UserRole.Patient:
        return (
          Permission.BookAppointment |
          Permission.ViewOwnMedicalRecords |
          Permission.RateClinic
        );
      default:
        return Permission.None;
    }
  },
};

export function hasFlag(bitmask: number, flag: number): boolean {
  return (bitmask & flag) === flag;
}
