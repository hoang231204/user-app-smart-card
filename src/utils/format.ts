import { StudentCard, StudentDashboardData } from '../types';

export function safeBigInt(value: string | number | bigint | null | undefined): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? BigInt(Math.trunc(value)) : 0n;
  }
  const raw = String(value ?? '').trim();
  if (!raw) return 0n;
  const intPart = raw.split('.')[0];
  try {
    return /^-?\d+$/.test(intPart) ? BigInt(intPart) : 0n;
  } catch {
    return 0n;
  }
}

export function formatMoney(value: string | number): string {
  const digits = safeBigInt(value).toString();
  const isNegative = digits.startsWith('-');
  const absDigits = isNegative ? digits.slice(1) : digits;
  const formatted = absDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}${formatted} ₫`;
}

export function formatDate(iso: string): string {
  const trimmed = String(iso ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [year, month, day] = trimmed.split('-');
    return `${day}/${month}/${year}`;
  }
  const value = new Date(trimmed);
  if (Number.isNaN(value.getTime())) {
    return iso;
  }
  const vnTime = new Date(value.getTime() + 7 * 60 * 60 * 1000);
  const day = String(vnTime.getUTCDate()).padStart(2, '0');
  const month = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const year = vnTime.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateTime(iso: string): string {
  const value = new Date(iso);
  if (Number.isNaN(value.getTime())) {
    return iso;
  }
  const vnTime = new Date(value.getTime() + 7 * 60 * 60 * 1000);
  const hh = String(vnTime.getUTCHours()).padStart(2, '0');
  const mm = String(vnTime.getUTCMinutes()).padStart(2, '0');
  const day = String(vnTime.getUTCDate()).padStart(2, '0');
  const month = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const year = vnTime.getUTCFullYear();
  return `${hh}:${mm} ${day}/${month}/${year}`;
}

export function getCurrentCard(
  data?: StudentDashboardData | null,
): StudentCard | null {
  if (!data) return null;
  return data.cards.find((card) => card.isCurrent) ?? null;
}

const CARD_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Chờ cấp',
  ACTIVE: 'Hoạt động',
  SUSPENDED: 'Đã khóa',
  BLOCKED: 'Đã khóa',
  REVOKED: 'Đã thu hồi',
};

export function getCardStatusLabel(status?: string | null): string {
  if (!status) return 'Chưa cấp thẻ';
  return CARD_STATUS_LABELS[status] ?? status;
}

export function toPhotoDataUri(photoBase64?: string | null): string | null {
  if (!photoBase64) return null;
  const trimmed = photoBase64.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:image/')) return trimmed;
  return `data:image/jpeg;base64,${trimmed}`;
}
