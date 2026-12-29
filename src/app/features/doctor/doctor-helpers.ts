import type { DoctorAppointmentDto } from '../../core/models';

export const DOCTOR_STATUS_CHIPS: ReadonlyArray<{ value: string; label: string }> = [
  { value: '', label: 'جميع الحالات' },
  { value: '0', label: 'قيد الانتظار' },
  { value: '6', label: 'بانتظار الدفع' },
  { value: '1', label: 'مؤكد' },
  { value: '3', label: 'مكتمل' },
  { value: '2', label: 'ملغى' },
  { value: '7', label: 'مرفوض' },
];

export function appointmentStatusLabel(s: number | null | undefined): string {
  switch (s) {
    case 0:
      return 'قيد الانتظار';
    case 1:
      return 'مؤكد';
    case 2:
      return 'ملغى';
    case 3:
      return 'مكتمل';
    case 4:
      return 'محجوز مؤقتاً';
    case 5:
      return 'لم يحضر';
    case 6:
      return 'بانتظار الدفع';
    case 7:
      return 'مرفوض';
    default:
      return 'غير معروف';
  }
}

export function appointmentStatusClass(s: number | null | undefined): string {
  switch (s) {
    case 0:
      return 'badge-warning';
    case 1:
      return 'badge-success';
    case 2:
      return 'badge-danger';
    case 3:
      return 'badge-success';
    case 4:
      return 'badge-primary';
    case 5:
      return 'badge-danger';
    case 6:
      return 'badge-warning';
    case 7:
      return 'badge-danger';
    default:
      return 'badge-secondary';
  }
}

export function appointmentTypeLabel(t: number | null | undefined): string {
  return t === 1 ? 'منزلي' : 'في العيادة';
}

export function genderLabel(g: number | null | undefined): string {
  switch (g) {
    case 1:
      return 'ذكر';
    case 2:
      return 'أنثى';
    case 3:
      return 'آخر';
    default:
      return 'غير محدد';
  }
}

export function timeOnly(t: string | null | undefined): string {
  if (!t || t.length < 5) return '—';
  return t.slice(0, 5);
}

export function dateOnly(d: string | null | undefined): string {
  if (!d) return '—';
  if (d.length >= 10) return d.slice(0, 10);
  return d;
}

export function nameInitial(name: string | null | undefined, fallback = 'م'): string {
  if (!name || !name.trim()) return fallback;
  return name.trim().slice(0, 1);
}

export function slotStarted(app: Pick<DoctorAppointmentDto, 'appointmentDate' | 'startTime'>): boolean {
  if (!app.appointmentDate || !app.startTime) return false;
  const dPart = app.appointmentDate.slice(0, 10);
  const tPart = app.startTime.slice(0, 5);
  const dt = new Date(`${dPart}T${tPart}:00`);
  if (Number.isNaN(dt.getTime())) return false;
  return dt.getTime() <= Date.now();
}

export function appointmentRowState(app: DoctorAppointmentDto): string {
  if (app.status === 1 && slotStarted(app)) return 'ds-row-live';
  if (app.status === 2 || app.status === 3 || app.status === 5 || app.status === 7) return 'ds-row-past';
  return '';
}

export function notificationIcon(type: number): string {
  switch (type) {
    case 7:
      return 'bi-hourglass-split';
    case 9:
      return 'bi-megaphone';
    case 10:
      return 'bi-exclamation-octagon';
    case 11:
      return 'bi-clock-history';
    case 12:
      return 'bi-calendar-plus';
    case 13:
      return 'bi-building-add';
    case 14:
      return 'bi-patch-check';
    case 15:
      return 'bi-x-circle';
    case 16:
      return 'bi-life-preserver';
    case 17:
      return 'bi-credit-card';
    case 18:
      return 'bi-graph-up-arrow';
    case 19:
      return 'bi-calendar-check';
    case 22:
      return 'bi-slash-circle';
    default:
      return 'bi-bell';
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

export function readNumberProp(obj: Record<string, unknown> | null | undefined, ...keys: string[]): number {
  if (!obj) return 0;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val))) return Number(val);
  }
  return 0;
}
