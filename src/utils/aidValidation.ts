export const DEFAULT_APPLET_AID = 'A00000000101';

export function normalizeAid(aid: string): string {
  return aid.replace(/\s+/g, '').toUpperCase();
}

/**
 * Validate Java Card AID theo chuẩn ISO/IEC 7816-4 & 7816-5.
 * Trả về `null` nếu hợp lệ, ngược lại trả về thông báo lỗi.
 */
export function validateJavaCardAid(aid: string): string | null {
  const normalized = normalizeAid(aid);
  if (!normalized) {
    return 'Applet AID không được để trống.';
  }
  if (!/^[0-9A-F]+$/.test(normalized) || normalized.length % 2 !== 0) {
    return 'Applet AID phải là chuỗi HEX hợp lệ có độ dài chẵn.';
  }
  const byteLen = normalized.length / 2;
  if (byteLen < 5 || byteLen > 16) {
    return 'Applet AID chuẩn Java Card phải dài 5–16 bytes (10–32 ký tự HEX).';
  }
  const validRidStarts = new Set(['A', 'D', 'E', 'F']);
  if (!validRidStarts.has(normalized[0])) {
    return 'Byte đầu của RID phải bắt đầu bằng A, D, E hoặc F (ISO 7816-5).';
  }
  if (normalized.startsWith('0000000000')) {
    return 'RID không được toàn số 0.';
  }
  return null;
}
