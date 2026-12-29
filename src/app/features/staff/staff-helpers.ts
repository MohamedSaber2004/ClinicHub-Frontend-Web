import type { StaffAppointmentDto, StaffQueueItemDto } from '../../core/models';

export const STAFF_APPOINTMENT_STATUS_CHIPS: ReadonlyArray<{ value: string; label: string }> = [
  { value: '', label: 'كل الحالات' },
  { value: 'pending', label: 'قيد الانتظار' },
  { value: 'accepted', label: 'مقبول - بانتظار الدفع' },
  { value: 'reserved', label: 'محجوز - بانتظار الدفع' },
  { value: 'confirmed', label: 'مؤكد - مدفوع' },
  { value: 'cancelled', label: 'ملغي' },
  { value: 'completed', label: 'منتهي' },
  { value: 'rejected', label: 'مرفوض' },
  { value: 'noshow', label: 'لم يحضر' },
];

export const STAFF_QUEUE_STATUS_CHIPS: ReadonlyArray<{ value: string; label: string }> = [
  { value: '', label: 'كل الحالات' },
  { value: 'confirmed', label: 'مدفوع - بانتظار القدوم' },
  { value: 'registered', label: 'تم التسجيل' },
  { value: 'waiting', label: 'في الانتظار' },
  { value: 'in-progress', label: 'قيد الكشف' },
  { value: 'completed', label: 'مكتمل' },
];

export interface NormalizedStaffAppointment {
  id: string;
  patientName: string;
  patientInitial: string;
  phone: string;
  doctorName: string;
  specialty: string;
  date: string;
  time: string;
  statusKey: string;
  statusLabel: string;
  statusClass: string;
}

export interface NormalizedStaffQueueItem {
  id: string;
  targetId: string;
  queueNumber: number | string;
  patientName: string;
  patientInitial: string;
  doctorName: string;
  time: string;
  statusKey: string;
  statusLabel: string;
  statusClass: string;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : null;
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v.trim() : v != null ? String(v) : '';
}

export function initialChar(name: string | null | undefined, fallback = 'م'): string {
  if (!name || !name.trim()) return fallback;
  return name.trim().slice(0, 1);
}

export function formatTime(t: string | null | undefined): string {
  if (!t || t.length < 5) return '—';
  return t.slice(0, 5);
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return '—';
  return d.length >= 10 ? d.slice(0, 10) : d;
}

export function normalizeStatusKey(raw: number | string | null | undefined): string {
  if (raw === null || raw === undefined) return 'pending';
  if (typeof raw === 'number') {
    switch (raw) {
      case 0: return 'pending';
      case 1: return 'confirmed';
      case 2: return 'cancelled';
      case 3: return 'completed';
      case 4: return 'reserved';
      case 5: return 'noshow';
      case 6: return 'awaiting-payment';
      case 7: return 'rejected';
      default: return 'pending';
    }
  }
  const s = raw.trim().toLowerCase();
  if (s === '0') return 'pending';
  if (s === '1') return 'confirmed';
  if (s === '2') return 'cancelled';
  if (s === '3') return 'completed';
  if (s === '4') return 'reserved';
  if (s === '5') return 'noshow';
  if (s === '6') return 'awaiting-payment';
  if (s === '7') return 'rejected';
  return s || 'pending';
}

export function staffStatusLabel(statusKey: string): string {
  switch (statusKey) {
    case 'pending': return 'قيد الانتظار';
    case 'accepted': return 'مقبول - بانتظار الدفع';
    case 'awaiting-payment': return 'بانتظار الدفع';
    case 'reserved': return 'محجوز - بانتظار الدفع';
    case 'confirmed': return 'مؤكد - مدفوع';
    case 'registered': return 'تم التسجيل';
    case 'waiting': return 'في الانتظار';
    case 'in-progress': return 'قيد الكشف';
    case 'completed': return 'مكتمل';
    case 'cancelled': return 'ملغي';
    case 'rejected': return 'مرفوض';
    case 'noshow': return 'لم يحضر';
    default: return statusKey || 'غير معروف';
  }
}

export function staffStatusClass(statusKey: string): string {
  switch (statusKey) {
    case 'confirmed':
    case 'accepted':
    case 'completed':
      return 'badge-success';
    case 'pending':
    case 'waiting':
    case 'awaiting-payment':
      return 'badge-warning';
    case 'reserved':
    case 'registered':
    case 'in-progress':
      return 'badge-info';
    case 'cancelled':
    case 'rejected':
    case 'noshow':
      return 'badge-danger';
    default:
      return 'badge-secondary';
  }
}

export function normalizeAppointment(raw: StaffAppointmentDto): NormalizedStaffAppointment {
  const rec = raw as Record<string, unknown>;
  const patientObj = asRecord(rec['patient']);
  const doctorObj = asRecord(rec['doctor']);
  const patientName =
    asString(patientObj?.['name']) ||
    asString(raw.patientName) ||
    asString(rec['patientFullName']) ||
    'مريض';
  const statusKey = normalizeStatusKey(raw.status);
  return {
    id: asString(raw.id),
    patientName,
    patientInitial: asString(patientObj?.['initial']) || initialChar(patientName),
    phone: asString(rec['phone']) || asString(raw.patientPhone) || asString(rec['patientPhoneNumber']),
    doctorName: asString(doctorObj?.['name']) || asString(raw.doctorName) || '—',
    specialty: asString(rec['specialty']) || asString(rec['specializationNameAr']) || '—',
    date: formatDate(asString(rec['date']) || asString(raw.appointmentDate)),
    time: formatTime(asString(rec['time']) || asString(raw.startTime)),
    statusKey,
    statusLabel: asString(rec['statusLabel']) || staffStatusLabel(statusKey),
    statusClass: asString(rec['statusClass']) || staffStatusClass(statusKey),
  };
}

export function normalizeQueueItem(raw: StaffQueueItemDto, index: number): NormalizedStaffQueueItem {
  const rec = raw as Record<string, unknown>;
  const patientObj = asRecord(rec['patient']);
  const doctorObj = asRecord(rec['doctor']);
  const id = asString(raw.id);
  const appointmentId = asString(raw.appointmentId);
  const patientName =
    asString(patientObj?.['name']) ||
    asString(raw.patientName) ||
    asString(rec['patientFullName']) ||
    '—';
  const statusKey = normalizeStatusKey(raw.status);
  return {
    id: id || appointmentId || String(index),
    targetId: appointmentId || id,
    queueNumber: raw.queueNumber ?? index + 1,
    patientName,
    patientInitial: asString(patientObj?.['initial']) || initialChar(patientName),
    doctorName: asString(doctorObj?.['name']) || asString(raw.doctorName),
    time: formatTime(asString(rec['time']) || asString(raw.startTime)),
    statusKey,
    statusLabel: asString(rec['statusLabel']) || staffStatusLabel(statusKey),
    statusClass: asString(rec['statusClass']) || staffStatusClass(statusKey),
  };
}

export function readStat(obj: Record<string, unknown> | null | undefined, ...keys: string[]): number {
  if (!obj) return 0;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val))) return Number(val);
  }
  return 0;
}

export function staffNotificationIcon(type: number): string {
  switch (type) {
    case 7: return 'bi-hourglass-split';
    case 9: return 'bi-megaphone';
    case 10: return 'bi-exclamation-octagon';
    case 11: return 'bi-clock-history';
    case 12: return 'bi-calendar-plus';
    case 13: return 'bi-building-add';
    case 14: return 'bi-patch-check';
    case 15: return 'bi-x-circle';
    case 16: return 'bi-life-preserver';
    case 17: return 'bi-credit-card';
    case 18: return 'bi-graph-up-arrow';
    case 19: return 'bi-calendar-check';
    case 22: return 'bi-slash-circle';
    default: return 'bi-bell';
  }
}

export function formatArabicDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}
