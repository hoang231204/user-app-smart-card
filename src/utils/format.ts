import { StudentCard, StudentDashboardData } from '../types';

export function formatMoney(value: string | number): string {
  const digits = BigInt(String(value)).toString();
  const isNegative = digits.startsWith('-');
  const absDigits = isNegative ? digits.slice(1) : digits;
  const formatted = absDigits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}${formatted} ₫`;
}

export function formatDate(iso: string): string {
  const value = new Date(iso);
  if (Number.isNaN(value.getTime())) {
    return iso;
  }
  const day = String(value.getUTCDate()).padStart(2, '0');
  const month = String(value.getUTCMonth() + 1).padStart(2, '0');
  const year = value.getUTCFullYear();
  return `${day}/${month}/${year}`;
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
  SUSPENDED: 'Tạm dừng',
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
