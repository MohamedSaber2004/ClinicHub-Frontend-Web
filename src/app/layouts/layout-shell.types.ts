export interface LayoutUserProfile {
  fullName?: string | null;
  role?: string | null;
  profilePictureUrl?: string | null;
  planName?: string | null;
}

export function resolveRoleLabel(role?: string | null, fallback = 'مستخدم'): string {
  switch (role) {
    case 'SuperAdmin':
    case 'SystemAdmin':
      return 'المشرف العام';
    case 'ClinicOwner':
    case 'ClinicManager':
      return 'مدير عيادة';
    case 'Doctor':
      return 'طبيب';
    case 'Staff':
    case 'ClinicStaff':
      return 'موظف عيادة';
    default:
      return fallback;
  }
}

export function readSidebarCollapsed(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('sidebarCollapsed') === 'true';
  } catch {
    return false;
  }
}

export function saveSidebarCollapsed(collapsed: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('sidebarCollapsed', collapsed ? 'true' : '');
    }
  } catch {
    // Ignore storage errors (private mode, quota, etc.)
  }
}

const APPOINTMENT_TYPE_IDS = new Set(['10', '11', '12', '17', '18', '19']);
const APPOINTMENT_TYPE_NAMES = new Set([
  'AppointmentOutsideAvailability',
  'AppointmentOutsideWorkingHours',
  'NewBookingRequest',
  'PaymentReceived',
  'RevenueIncreased',
  'AppointmentAccepted',
]);
const CLINIC_TYPE_IDS = new Set(['13', '14', '15']);
const CLINIC_TYPE_NAMES = new Set(['ClinicRegistered', 'ClinicApproved', 'ClinicRejected']);
const NOTIFICATION_TYPE_IDS = new Set(['7', '9', '22']);
const NOTIFICATION_TYPE_NAMES = new Set([
  'SubscriptionExpiring',
  'AdExpiring',
  'SubscriptionCancelled',
]);

export function resolveNotificationTargetRoute(
  rolePrefix: 'admin' | 'clinic' | 'doctor' | 'staff',
  type: number | string | null | undefined,
): string {
  const key = String(type ?? '').trim();
  if (APPOINTMENT_TYPE_IDS.has(key) || APPOINTMENT_TYPE_NAMES.has(key)) {
    if (rolePrefix === 'clinic') return '/clinic/doctor-appointments';
    if (rolePrefix === 'doctor') return '/doctor/appointments';
    if (rolePrefix === 'staff') return '/staff/appointments';
    return '/admin';
  }
  if (CLINIC_TYPE_IDS.has(key) || CLINIC_TYPE_NAMES.has(key)) {
    if (rolePrefix === 'clinic') return '/clinic';
    if (rolePrefix === 'admin') return '/admin/clinics';
    return `/${rolePrefix}/notifications`;
  }
  if (NOTIFICATION_TYPE_IDS.has(key) || NOTIFICATION_TYPE_NAMES.has(key)) {
    return `/${rolePrefix}/notifications`;
  }
  return `/${rolePrefix}/notifications`;
}
