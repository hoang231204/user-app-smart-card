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
