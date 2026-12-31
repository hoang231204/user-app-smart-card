import { BackendApiException, SimulatorApiException } from '../api/client';

const VIETNAMESE_DIACRITIC_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

const TECHNICAL_JARGON_REGEX =
  /(\[[A-Z0-9_]{3,}\]|\bHTTP\s*\d{3}\b|\bfetch\b|\bsimulator\b|\bapdu\b|\bsequelize\b|\bsql\b|\bjson\b|\bexception\b|\bundefined\b|\bnull\b|\btimeout\b|\bcanceled\b|\bcancelled\b|\bsession_not_found\b|\bnetwork request failed\b|\brequest failed\b|\bstatus\s*\d{3}\b|\bSW=[0-9A-F]{4}\b)/i;

const ERROR_CODE_MESSAGES: Record<string, string> = {
  // Đăng nhập & Tài khoản
  INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu chưa chính xác!',
  INVALID_PASSWORD: 'Mật khẩu không đúng. Vui lòng kiểm tra lại.',
  WRONG_CURRENT_PASSWORD: 'Mật khẩu hiện tại không đúng.',
  PASSWORD_MISMATCH: 'Mật khẩu xác nhận không khớp.',
  PASSWORD_TOO_SHORT: 'Mật khẩu mới phải có ít nhất 6 ký tự.',
  ACCOUNT_DISABLED: 'Tài khoản của bạn đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
  ACCOUNT_SUSPENDED: 'Tài khoản của bạn đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
  USER_INACTIVE: 'Tài khoản của bạn đang bị tạm khóa. Vui lòng liên hệ quản trị viên.',
  STUDENT_ROLE_REQUIRED: 'Ứng dụng này chỉ dành cho tài khoản sinh viên.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  TOKEN_EXPIRED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  INVALID_TOKEN: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',

  // Thẻ & Mã PIN
  ACTIVE_CARD_REQUIRED: 'Bạn chưa có thẻ sinh viên đang hoạt động.',
  CARD_NOT_FOUND: 'Không tìm thấy thông tin thẻ sinh viên.',
  WRONG_PIN: 'Mã PIN không đúng. Vui lòng kiểm tra lại.',
  PIN_BLOCKED:
    'Thẻ đã bị khóa do nhập sai mã PIN quá số lần quy định. Vui lòng liên hệ quản trị viên để mở khóa.',
  CARD_BLOCKED:
    'Thẻ đang bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ mở khóa.',
  CARD_SUSPENDED:
    'Thẻ đang bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.',
  CARD_REVOKED:
    'Thẻ đã bị thu hồi và không thể tiếp tục sử dụng. Vui lòng liên hệ quản trị viên để cấp lại thẻ mới.',
  CARD_TERMINATED:
    'Thẻ đã bị thu hồi và không thể tiếp tục sử dụng. Vui lòng liên hệ quản trị viên để cấp lại thẻ mới.',
  CARD_PENDING: 'Thẻ chưa hoàn tất kích hoạt. Vui lòng thử lại sau.',
  PIN_NOT_VERIFIED: 'Vui lòng xác thực mã PIN trước khi tiếp tục.',
  PIN_SAME_AS_OLD: 'Mã PIN mới không được trùng với mã PIN cũ.',
  INVALID_PIN_FORMAT: 'Mã PIN phải gồm 4 đến 8 chữ số.',
  MUST_CHANGE_PIN: 'Vui lòng đổi mã PIN mặc định trước khi sử dụng chức năng này.',
  PIN_RESET_REQUEST_ALREADY_PENDING:
    'Bạn đã gửi yêu cầu cấp lại mã PIN trước đó và đang chờ quản trị viên duyệt.',

  // Kết nối thẻ / Simulator
  SESSION_NOT_FOUND: 'Kết nối với thẻ đang bị gián đoạn. Vui lòng thử lại sau ít phút.',
  SESSION_BUSY: 'Thẻ đang xử lý giao dịch khác. Vui lòng thử lại sau vài giây.',
  CARD_SESSION_EXPIRED: 'Phiên kết nối thẻ đã hết hạn. Vui lòng thử lại.',
  NO_SIMULATOR_SESSION: 'Chưa kết nối được với thẻ. Vui lòng thử lại sau.',
  SIMULATOR_UNAVAILABLE: 'Hệ thống thẻ đang tạm thời bảo trì. Vui lòng thử lại sau.',
  SIMULATOR_ERROR: 'Không thể kết nối tới thẻ lúc này. Vui lòng thử lại sau.',
  PROVISIONING_FAILED: 'Không thể khởi tạo thẻ lúc này. Vui lòng thử lại sau.',

  // Ví, Đơn hàng & Thanh toán (VNPay / VietQR)
  WALLET_NOT_FOUND: 'Không tìm thấy thông tin ví sinh viên.',
  WALLET_SUSPENDED: 'Ví của bạn đang bị tạm khóa, không thể thực hiện giao dịch.',
  INSUFFICIENT_BALANCE: 'Số dư ví không đủ để thanh toán.',
  ORDER_NOT_FOUND: 'Không tìm thấy thông tin đơn hàng.',
  ORDER_ALREADY_PAID: 'Đơn hàng này đã được thanh toán trước đó.',
  ORDER_EXPIRED: 'Đơn hàng đã hết hạn thanh toán.',
  ORDER_CANCELLED: 'Đơn hàng đã bị hủy.',
  CHALLENGE_EXPIRED: 'Phiên xác nhận thanh toán đã hết hạn. Vui lòng thực hiện lại.',
  CHALLENGE_ALREADY_USED: 'Giao dịch này đã được xử lý trước đó.',
  INVALID_AMOUNT: 'Số tiền không hợp lệ. Vui lòng kiểm tra lại.',
  VNPAY_NOT_CONFIGURED: 'Cổng nạp tiền VNPay tạm thời chưa sẵn sàng. Vui lòng thử lại sau.',
  VIETQR_NOT_CONFIGURED: 'Chức năng nạp tiền VietQR tạm thời chưa sẵn sàng. Vui lòng thử lại sau.',
  DEPOSIT_NOT_FOUND: 'Không tìm thấy giao dịch nạp tiền.',
  DEPOSIT_ALREADY_SETTLED: 'Giao dịch nạp tiền này đã được xử lý trước đó.',

  // Điểm danh & Nghỉ phép
  EXCUSE_LIMIT_EXCEEDED: 'Bạn đã nghỉ quá số ngày quy định.',
  EXCUSE_DEADLINE_PASSED: 'Chỉ có thể đăng ký nghỉ phép trước thời điểm buổi học bắt đầu.',
  ALREADY_EXCUSED: 'Bạn đã đăng ký nghỉ phép cho ca học này rồi.',
  ALREADY_CHECKED_IN: 'Bạn đã điểm danh ca học này nên không thể đăng ký nghỉ phép.',
  SESSION_LOCKED: 'Ca học đã bị khóa, không thể thực hiện thao tác này.',
  CLASSROOM_LOCKED: 'Lớp học đã bị khóa, không thể thực hiện thao tác này.',
  STUDENT_NOT_IN_SESSION: 'Bạn không thuộc danh sách ca học này.',

  // Lỗi chung
  STUDENT_NOT_FOUND: 'Không tìm thấy thông tin sinh viên.',
  INVALID_RESPONSE: 'Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại.',
  INVALID_LOGIN_RESPONSE: 'Đăng nhập thất bại. Vui lòng thử lại sau.',
  HTTP_400: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.',
  HTTP_401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  HTTP_403: 'Bạn không có quyền thực hiện thao tác này.',
  HTTP_404: 'Không tìm thấy dữ liệu yêu cầu.',
  HTTP_409: 'Thao tác không thể thực hiện lúc này. Vui lòng tải lại và thử lại.',
  HTTP_423: 'Tài khoản hoặc thẻ đang bị khóa. Vui lòng liên hệ quản trị viên.',
  HTTP_429: 'Bạn thao tác quá nhanh. Vui lòng chờ giây lát rồi thử lại.',
  HTTP_500: 'Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau.',
  HTTP_502: 'Hệ thống đang tạm gián đoạn. Vui lòng thử lại sau.',
  HTTP_503: 'Hệ thống đang bảo trì. Vui lòng thử lại sau ít phút.',
  HTTP_504: 'Kết nối máy chủ quá thời gian chờ. Vui lòng thử lại.',
  INTERNAL_SERVER_ERROR: 'Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau.',
};

function stripCodePrefix(msg: string): string {
  return msg.replace(/^\[[^\]]+\]\s*/, '').trim();
}

function isCleanVietnameseMessage(msg: string): boolean {
  const cleaned = stripCodePrefix(msg);
  if (!cleaned || cleaned.length > 220) return false;
  if (TECHNICAL_JARGON_REGEX.test(cleaned)) return false;
  return VIETNAMESE_DIACRITIC_REGEX.test(cleaned);
}

/**
 * Converts any technical/backend/network error into a clean, friendly Vietnamese message
 * suitable for displaying directly to end users.
 */
export function getFriendlyErrorMessage(
  err: unknown,
  fallbackMessage = 'Đã xảy ra lỗi, vui lòng thử lại.',
  options?: { context?: 'login' | 'default' },
): string {
  const safeFallback = fallbackMessage.trim() || 'Đã xảy ra lỗi, vui lòng thử lại.';

  if (err instanceof BackendApiException) {
    const code = (err.code || '').toUpperCase();
    const rawMsg = stripCodePrefix(err.rawMessage || err.message || '');

    // Login screen: 401 / invalid credentials should always show clear login message
    if (
      options?.context === 'login' &&
      (code === 'UNAUTHORIZED' ||
        code === 'HTTP_401' ||
        code === 'INVALID_CREDENTIALS' ||
        code === 'INVALID_PASSWORD' ||
        /invalid.*(credential|password|username)/i.test(rawMsg))
    ) {
      return 'Tên đăng nhập hoặc mật khẩu chưa chính xác!';
    }

    // Wrong PIN: preserve remaining attempts count if present
    if (code === 'WRONG_PIN') {
      const remainingMatch = /(\d+)\s*(lần|attempt)/i.exec(rawMsg);
      if (remainingMatch) {
        return `Mã PIN không đúng (còn ${remainingMatch[1]} lần thử).`;
      }
      return ERROR_CODE_MESSAGES.WRONG_PIN;
    }

    if (code && ERROR_CODE_MESSAGES[code]) {
      return ERROR_CODE_MESSAGES[code];
    }

    // Allow clean Vietnamese business messages from Backend (e.g. attendance time window notices)
    if (isCleanVietnameseMessage(rawMsg)) {
      return rawMsg;
    }

    return safeFallback;
  }

  if (err instanceof SimulatorApiException) {
    return 'Kết nối với thẻ đang bị gián đoạn. Vui lòng thử lại sau ít phút.';
  }

  if (err instanceof Error) {
    const raw = err.message || '';
    const lower = raw.toLowerCase();

    if (
      err.name === 'AbortError' ||
      lower.includes('aborted') ||
      lower.includes('canceled') ||
      lower.includes('cancelled') ||
      lower.includes('timeout')
    ) {
      return 'Kết nối máy chủ quá thời gian chờ. Vui lòng kiểm tra mạng và thử lại.';
    }

    if (
      lower.includes('fetch failed') ||
      lower.includes('failed to fetch') ||
      lower.includes('network request failed') ||
      lower.includes('network error') ||
      lower.includes('econnrefused') ||
      lower.includes('enotfound')
    ) {
      return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';
    }

    if (isCleanVietnameseMessage(raw)) {
      return stripCodePrefix(raw);
    }
  }

  return safeFallback;
}
