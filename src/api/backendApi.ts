import { ENV } from '../config';
import {
  ApiEnvelope,
  AuthUser,
  CardScanResponse,
  PaymentConfirmationResult,
  PendingOrder,
  Student,
  StudentAttendanceRecord,
  StudentCard,
  StudentDashboardData,
  Transaction,
  UnlockedStudentProfile,
  Wallet,
} from '../types';
import { BackendApiException, sendJsonWithMeta } from './client';

export class BackendApiClient {
  readonly baseUrl: string;
  private accessToken: string | null = null;
  private currentUser: AuthUser | null = null;

  constructor(baseUrl?: string) {
    this.baseUrl = (baseUrl ?? ENV.backendBaseUrl).replace(/\/+$/, '');
  }

  get token(): string | null {
    return this.accessToken;
  }

  get user(): AuthUser | null {
    return this.currentUser;
  }

  get isSignedIn(): boolean {
    return this.accessToken !== null && this.currentUser !== null;
  }

  async login(username: string, password: string): Promise<AuthUser> {
    const data = await this.requestMap<{
      accessToken?: string;
      user?: {
        id: number;
        username: string;
        role: string;
        studentId?: string | null;
      };
    }>('POST', '/api/v1/auth/login', {
      auth: false,
      body: { username: username.trim(), password },
    });

    if (!data.accessToken || !data.user) {
      throw new BackendApiException(
        'INVALID_LOGIN_RESPONSE',
        'Phản hồi đăng nhập không hợp lệ từ Backend.',
      );
    }

    const user: AuthUser = {
      id: Number(data.user.id),
      username: data.user.username,
      role: data.user.role,
      studentId: data.user.studentId ?? null,
    };

    if (user.role !== 'STUDENT' || !user.studentId) {
      throw new BackendApiException(
        'STUDENT_ROLE_REQUIRED',
        'Ứng dụng di động dành cho tài khoản sinh viên (STUDENT).',
      );
    }

    this.accessToken = data.accessToken;
    this.currentUser = user;
    return user;
  }

  logout(): void {
    this.accessToken = null;
    this.currentUser = null;
  }

  async loadStudentDashboard(
    unlockedProfile?: UnlockedStudentProfile | null,
  ): Promise<StudentDashboardData> {
    const user = this.currentUser;
    if (!user || !user.studentId) {
      throw new BackendApiException(
        'UNAUTHORIZED',
        'Vui lòng đăng nhập trước.',
      );
    }
    const studentId = user.studentId;

    const [walletRes, cardsList, txRes, meProfile] = await Promise.all([
      this.requestMap<{ id?: string | number; balance?: string | number }>(
        'GET',
        '/api/v1/wallets/me',
      ).catch(() => null),
      this.requestList<Record<string, unknown>>('GET', '/api/v1/cards'),
      this.requestMap<{ items?: Record<string, unknown>[] }>(
        'GET',
        '/api/v1/transactions?limit=50',
      ).catch(() => null),
      this.requestMap<UnlockedStudentProfile>('GET', '/api/v1/students/me').catch(
        () => null,
      ),
    ]);

    const detailsUnlocked = Boolean(unlockedProfile);
    const txItems = txRes?.items ?? [];
    let foundCurrent = false;

    const cards: StudentCard[] = cardsList.map((raw) => {
      const rawStatus = String(raw.cardStatus ?? 'PENDING');
      const status = rawStatus === 'INIT' ? 'PENDING' : rawStatus;
      const isCurrent = !foundCurrent && status !== 'REVOKED';
      if (isCurrent) foundCurrent = true;
      const cardId = String(raw.cardId ?? '');
      const backendCardNumber =
        typeof raw.cardNumber === 'string' ? raw.cardNumber.trim() : '';
      return {
        id: cardId,
        number:
          backendCardNumber ||
          (cardId.length >= 8
            ? `SSC-${cardId.slice(0, 8).toUpperCase()}`
            : cardId),
        status,
        issuedAt: String(raw.createdAt ?? new Date().toISOString()),
        isCurrent,
        pinBlocked: Boolean(raw.pinBlocked),
        pinAttemptsRemaining:
          raw.pinAttemptsRemaining != null
            ? Number(raw.pinAttemptsRemaining)
            : undefined,
        mustChangePin:
          raw.mustChangePin !== undefined ? Boolean(raw.mustChangePin) : false,
        profileSyncStatus:
          typeof raw.profileSyncStatus === 'string'
            ? raw.profileSyncStatus
            : 'SYNCED',
        lastCounter:
          raw.lastCounter != null ? Number(raw.lastCounter) : undefined,
      };
    });

    const transactions: Transaction[] = txItems.map((tx) => {
      const type = String(tx.txType ?? 'PAYMENT');
      const orderId = tx.orderId;
      const verifyStatus = String(tx.verifyStatus ?? '');
      return {
        id: String(tx.txCode ?? tx.id ?? ''),
        type,
        amount: String(tx.amount ?? 0),
        description:
          type === 'TOP_UP'
            ? 'Nạp tiền vào ví'
            : orderId != null
              ? `Thanh toán đơn #${orderId} (${verifyStatus})`
              : `Thanh toán thẻ (${verifyStatus})`,
        status:
          verifyStatus === 'VERIFIED' || verifyStatus === 'NOT_APPLICABLE'
            ? 'COMPLETED'
            : verifyStatus,
        createdAt: String(tx.createdAt ?? new Date().toISOString()),
      };
    });

    const mergedProfile: UnlockedStudentProfile = unlockedProfile ?? {};

    const student: Student = {
      id: studentId,
      code: studentId,
      name:
        (typeof mergedProfile.fullName === 'string' &&
          mergedProfile.fullName.trim()) ||
        '',
      dateOfBirth:
        (typeof mergedProfile.dateOfBirth === 'string' &&
          mergedProfile.dateOfBirth.trim()) ||
        '',
      email:
        (typeof mergedProfile.email === 'string' &&
          mergedProfile.email.trim()) ||
        '',
      phone:
        (typeof mergedProfile.phone === 'string' && mergedProfile.phone) ||
        '',
      hometown:
        (typeof mergedProfile.hometown === 'string' &&
          mergedProfile.hometown) ||
        '',
      permanentAddress:
        (typeof mergedProfile.permanentAddress === 'string' &&
          mergedProfile.permanentAddress) ||
        '',
      fatherName:
        (typeof mergedProfile.fatherName === 'string' &&
          mergedProfile.fatherName) ||
        '',
      fatherPhone:
        (typeof mergedProfile.fatherPhone === 'string' &&
          mergedProfile.fatherPhone) ||
        '',
      motherName:
        (typeof mergedProfile.motherName === 'string' &&
          mergedProfile.motherName) ||
        '',
      motherPhone:
        (typeof mergedProfile.motherPhone === 'string' &&
          mergedProfile.motherPhone) ||
        '',
      faculty:
        (typeof mergedProfile.faculty === 'string' &&
          mergedProfile.faculty.trim()) ||
        '',
      major:
        (typeof mergedProfile.major === 'string' &&
          mergedProfile.major.trim()) ||
        '',
      className:
        (typeof mergedProfile.className === 'string' &&
          mergedProfile.className.trim()) ||
        '',
      photoBase64:
        typeof mergedProfile.photoBase64 === 'string' &&
          mergedProfile.photoBase64.trim()
          ? mergedProfile.photoBase64.trim()
          : null,
      status:
        (typeof meProfile?.status === 'string' && meProfile.status) ||
        (typeof mergedProfile.status === 'string' && mergedProfile.status) ||
        'ACTIVE',
    };

    const wallet: Wallet = {
      id: String(walletRes?.id ?? studentId),
      balance: String(walletRes?.balance ?? 0),
      status: 'ACTIVE',
    };

    return {
      student,
      wallet,
      cards,
      transactions,
      detailsUnlocked,
    };
  }

  async listPendingOrders(): Promise<PendingOrder[]> {
    const raw = await this.requestData(
      'GET',
      '/api/v1/orders?status=PENDING&per_page=50',
    );
    let list: Record<string, unknown>[] = [];
    if (Array.isArray(raw)) {
      list = raw as Record<string, unknown>[];
    } else if (raw && typeof raw === 'object') {
      const obj = raw as Record<string, unknown>;
      const candidate = obj.orders ?? obj.items ?? obj.data;
      if (Array.isArray(candidate)) {
        list = candidate as Record<string, unknown>[];
      }
    }
    return list
      .map((item) => ({
        id: Number(item.id),
        orderCode: String(item.orderCode ?? ''),
        studentId: item.studentId != null ? String(item.studentId) : null,
        totalAmount: Number(item.totalAmount ?? 0),
        description: String(item.description ?? ''),
        status: String(item.status ?? 'PENDING'),
        createdAt: String(item.createdAt ?? new Date().toISOString()),
      }))
      .filter((order) => order.status === 'PENDING');
  }

  async getOrderById(orderId: number): Promise<PendingOrder> {
    const item = await this.requestMap<Record<string, unknown>>(
      'GET',
      `/api/v1/orders/${encodeURIComponent(String(orderId))}`,
    );
    return {
      id: Number(item.id),
      orderCode: String(item.orderCode ?? ''),
      studentId: item.studentId != null ? String(item.studentId) : null,
      totalAmount: Number(item.totalAmount ?? 0),
      description: String(item.description ?? ''),
      status: String(item.status ?? 'PENDING'),
      createdAt: String(item.createdAt ?? new Date().toISOString()),
    };
  }

  async verifyCardPin(
    cardId: string,
    pin: string,
  ): Promise<Record<string, unknown>> {
    return this.requestMap(
      'POST',
      `/api/v1/cards/${encodeURIComponent(cardId)}/verify-pin`,
      { body: { pin } },
    );
  }

  async changeCardPin(
    cardId: string,
    oldPin: string,
    newPin: string,
  ): Promise<Record<string, unknown>> {
    return this.requestMap(
      'POST',
      `/api/v1/cards/${encodeURIComponent(cardId)}/change-pin`,
      { body: { oldPin, newPin } },
    );
  }

  async scanCard(cardId: string): Promise<CardScanResponse> {
    return this.requestMap<CardScanResponse>(
      'POST',
      `/api/v1/cards/${encodeURIComponent(cardId)}/scan`,
    );
  }

  /** UC05: Read card profile & photo directly from Applet (NO PIN required) */
  async readCardOnChip(cardId: string): Promise<Record<string, unknown>> {
    return this.requestMap<Record<string, unknown>>(
      'GET',
      `/api/v1/cards/${encodeURIComponent(cardId)}/on-card`,
    );
  }

  /** UC06: Verify PIN and return full wallet + transactions + decrypted profile */
  async unlockCardDetails(
    cardId: string,
    pin: string,
  ): Promise<{
    wallet: { id?: string | number; balance?: string | number } | null;
    profile: UnlockedStudentProfile | null;
    transactions: Record<string, unknown>[];
  }> {
    const res = await this.requestMap<{
      wallet?: { id?: string | number; balance?: string | number } | null;
      profile?: UnlockedStudentProfile | null;
      photoBase64?: string | null;
      transactions?: Record<string, unknown>[];
    }>('POST', `/api/v1/cards/${encodeURIComponent(cardId)}/unlock-details`, {
      body: { pin },
    });
    const profile: UnlockedStudentProfile | null = res.profile
      ? {
          ...res.profile,
          ...(typeof res.photoBase64 === 'string' && res.photoBase64.trim()
            ? { photoBase64: res.photoBase64.trim() }
            : {}),
        }
      : null;
    return {
      wallet: res.wallet ?? null,
      profile,
      transactions: Array.isArray(res.transactions) ? res.transactions : [],
    };
  }

  /** Decrypt student profile strictly via PIN-derived KEK (PBKDF2-HMAC-SHA256 -> unwrap MK) */
  async decryptStudentProfileWithPin(
    studentId: string,
    pin: string,
    cardId?: string,
  ): Promise<UnlockedStudentProfile> {
    const res = await this.requestMap<{
      profile?: UnlockedStudentProfile | null;
      photoBase64?: string | null;
    }>(
      'POST',
      `/api/v1/students/${encodeURIComponent(studentId)}/profile/decrypt`,
      { body: { pin, ...(cardId ? { cardId } : {}) } },
    );
    return {
      ...(res.profile ?? {}),
      ...(typeof res.photoBase64 === 'string' && res.photoBase64.trim()
        ? { photoBase64: res.photoBase64.trim() }
        : {}),
    };
  }

  /** UC08: Update student profile on card (SET_PROFILE) + MySQL (requires PIN) */
  async updateCardProfile(
    cardId: string,
    pin: string,
    profilePatch: Record<string, string | undefined>,
  ): Promise<UnlockedStudentProfile> {
    const res = await this.requestMap<{ profile?: UnlockedStudentProfile }>(
      'PUT',
      `/api/v1/cards/${encodeURIComponent(cardId)}/profile`,
      { body: { pin, ...profilePatch } },
    );
    return res.profile ?? {};
  }

  /** VNPay Flow A: Create PENDING deposit order and get VNPay checkout URL */
  async createVnpayDeposit(amount: number): Promise<{
    txnRef: string;
    amount: number;
    status: string;
    paymentUrl: string;
    expiresAt: string;
  }> {
    const res = await this.requestMap<Record<string, unknown>>(
      'POST',
      '/api/v1/payments/vnpay/create-deposit',
      { body: { amount } },
    );
    return {
      txnRef: String(res.txnRef ?? ''),
      amount: Number(res.amount ?? amount),
      status: String(res.status ?? 'PENDING'),
      paymentUrl: String(res.paymentUrl ?? ''),
      expiresAt: String(res.expiresAt ?? ''),
    };
  }

  /** VNPay Polling: Check real DB status of a VNPay deposit order */
  async getVnpayDepositStatus(txnRef: string): Promise<{
    txnRef: string;
    amount: number;
    status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' | string;
    vnpResponseCode?: string | null;
    vnpBankCode?: string | null;
  }> {
    const res = await this.requestMap<Record<string, unknown>>(
      'GET',
      `/api/v1/payments/vnpay/status/${encodeURIComponent(txnRef)}`,
    );
    return {
      txnRef: String(res.txnRef ?? txnRef),
      amount: Number(res.amount ?? 0),
      status: String(res.status ?? 'PENDING'),
      vnpResponseCode:
        typeof res.vnpResponseCode === 'string' ? res.vnpResponseCode : null,
      vnpBankCode: typeof res.vnpBankCode === 'string' ? res.vnpBankCode : null,
    };
  }

  /** VietQR + SePay: Create PENDING VietQR deposit order and get dynamic QR image URL */
  async createVietqrDeposit(amount: number): Promise<{
    txnRef: string;
    amount: number;
    status: string;
    transferContent: string;
    bankId: string;
    accountNo: string;
    accountName: string;
    qrUrl: string;
    expiresAt: string;
  }> {
    const res = await this.requestMap<Record<string, unknown>>(
      'POST',
      '/api/v1/payments/vietqr/create-deposit',
      { body: { amount } },
    );
    return {
      txnRef: String(res.txnRef ?? ''),
      amount: Number(res.amount ?? amount),
      status: String(res.status ?? 'PENDING'),
      transferContent: String(res.transferContent ?? ''),
      bankId: String(res.bankId ?? ''),
      accountNo: String(res.accountNo ?? ''),
      accountName: String(res.accountName ?? ''),
      qrUrl: String(res.qrUrl ?? ''),
      expiresAt: String(res.expiresAt ?? ''),
    };
  }

  /** VietQR + SePay Polling: Check real DB status of a VietQR deposit order */
  async getVietqrDepositStatus(txnRef: string): Promise<{
    txnRef: string;
    amount: number;
    status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' | string;
    bankGateway?: string | null;
    bankReferenceCode?: string | null;
    paidAmount?: number | null;
    paidAt?: string | null;
  }> {
    const res = await this.requestMap<Record<string, unknown>>(
      'GET',
      `/api/v1/payments/vietqr/status/${encodeURIComponent(txnRef)}`,
    );
    return {
      txnRef: String(res.txnRef ?? txnRef),
      amount: Number(res.amount ?? 0),
      status: String(res.status ?? 'PENDING'),
      bankGateway: typeof res.bankGateway === 'string' ? res.bankGateway : null,
      bankReferenceCode:
        typeof res.bankReferenceCode === 'string' ? res.bankReferenceCode : null,
      paidAmount: res.paidAmount != null ? Number(res.paidAmount) : null,
      paidAt: typeof res.paidAt === 'string' ? res.paidAt : null,
    };
  }

  /** UC11: Paginated wallet transactions */
  async listMyWalletTransactions(params: {
    page?: number;
    limit?: number;
    txType?: 'TOP_UP' | 'PAYMENT';
  }): Promise<{
    items: Transaction[];
    page: number;
    totalPages: number;
    total: number;
  }> {
    const qs: string[] = [];
    if (params.page) qs.push(`page=${params.page}`);
    if (params.limit) qs.push(`limit=${params.limit}`);
    if (params.txType) qs.push(`txType=${params.txType}`);
    const query = qs.length > 0 ? `?${qs.join('&')}` : '';

    const res = await this.requestMap<{
      items?: Record<string, unknown>[];
      pagination?: { page?: number; totalPages?: number; total?: number };
    }>('GET', `/api/v1/wallets/me/transactions${query}`);

    const items: Transaction[] = (res.items ?? []).map((tx) => {
      const type = String(tx.txType ?? 'PAYMENT');
      const orderId = tx.orderId;
      const verifyStatus = String(tx.verifyStatus ?? '');
      return {
        id: String(tx.txCode ?? tx.id ?? ''),
        type,
        amount: String(tx.amount ?? 0),
        description:
          type === 'TOP_UP'
            ? 'Nạp tiền vào ví'
            : orderId != null
              ? `Thanh toán đơn #${orderId} (${verifyStatus})`
              : `Thanh toán thẻ (${verifyStatus})`,
        status:
          verifyStatus === 'VERIFIED' || verifyStatus === 'NOT_APPLICABLE'
            ? 'COMPLETED'
            : verifyStatus,
        createdAt: String(tx.createdAt ?? new Date().toISOString()),
      };
    });

    return {
      items,
      page: Number(res.pagination?.page ?? params.page ?? 1),
      totalPages: Number(res.pagination?.totalPages ?? 1),
      total: Number(res.pagination?.total ?? items.length),
    };
  }

  async getStudentProfile(
    studentId: string,
    cardId?: string,
  ): Promise<UnlockedStudentProfile> {
    const query = cardId ? `?cardId=${encodeURIComponent(cardId)}` : '';
    const data = await this.requestMap<{
      profile?: UnlockedStudentProfile;
      photoBase64?: string | null;
    }>('GET', `/api/v1/students/${encodeURIComponent(studentId)}/profile${query}`);
    const profile: UnlockedStudentProfile = { ...(data.profile ?? {}) };
    if (typeof data.photoBase64 === 'string' && data.photoBase64.trim()) {
      profile.photoBase64 = data.photoBase64.trim();
    }
    return profile;
  }

  async initiateOrderPayment(params: {
    orderId: number;
    cardId: string;
  }): Promise<{ paymentId: string; expiresAtUnix: number }> {
    const challenge = await this.requestMap<{
      paymentId: string;
      expiresAtUnix?: number;
    }>('POST', '/api/v1/payments/initiate', {
      body: {
        orderId: params.orderId,
        cardId: params.cardId,
      },
    });
    return {
      paymentId: String(challenge.paymentId),
      expiresAtUnix: Number(challenge.expiresAtUnix ?? 0),
    };
  }

  async confirmOrderPayment(params: {
    paymentId: string;
    pin: string;
    idempotencyKey: string;
  }): Promise<PaymentConfirmationResult> {
    const confirmed = await this.requestMap<Record<string, unknown>>(
      'POST',
      '/api/v1/payments/confirm',
      {
        body: {
          paymentId: params.paymentId,
          pin: params.pin,
          idempotencyKey: params.idempotencyKey,
        },
      },
    );

    return {
      txCode: String(confirmed.txCode ?? ''),
      orderCode: String(confirmed.orderCode ?? ''),
      amount: Number(confirmed.amount ?? 0),
      balanceAfter: Number(confirmed.balanceAfter ?? 0),
      cardCounter: Number(confirmed.cardCounter ?? 0),
      verifyStatus: String(confirmed.verifyStatus ?? 'VERIFIED'),
    };
  }

  async getPaymentStatus(paymentId: string): Promise<{
    paymentId: string;
    orderCode: string;
    amount: number;
    status: string;
    transaction: {
      txCode: string;
      balanceAfter: number;
      cardCounter: number | null;
      verifyStatus: string;
    } | null;
  }> {
    const res = await this.requestMap<Record<string, unknown>>(
      'GET',
      `/api/v1/payments/${encodeURIComponent(paymentId)}`,
    );
    const tx =
      res.transaction && typeof res.transaction === 'object'
        ? (res.transaction as Record<string, unknown>)
        : null;
    return {
      paymentId: String(res.paymentId ?? paymentId),
      orderCode: String(res.orderCode ?? ''),
      amount: Number(res.amount ?? 0),
      status: String(res.status ?? 'PENDING'),
      transaction: tx
        ? {
            txCode: String(tx.txCode ?? ''),
            balanceAfter: Number(tx.balanceAfter ?? 0),
            cardCounter:
              tx.cardCounter != null ? Number(tx.cardCounter) : null,
            verifyStatus: String(tx.verifyStatus ?? ''),
          }
        : null,
    };
  }

  async createOrder(params: {
    amount: number;
    description: string;
  }): Promise<{ id: number; orderCode: string }> {
    const body: Record<string, unknown> = { amount: params.amount };
    const trimmedDesc = params.description.trim();
    if (trimmedDesc) {
      body.description = trimmedDesc;
    }
    const order = await this.requestMap<{ id: number; orderCode?: string }>(
      'POST',
      '/api/v1/orders',
      { body },
    );
    return {
      id: Number(order.id),
      orderCode: String(order.orderCode ?? ''),
    };
  }

  async payExistingOrder(params: {
    orderId: number;
    cardId: string;
    pin: string;
    idempotencyKey?: string;
  }): Promise<PaymentConfirmationResult> {
    const ch = await this.initiateOrderPayment({
      orderId: params.orderId,
      cardId: params.cardId,
    });
    return this.confirmOrderPayment({
      paymentId: ch.paymentId,
      pin: params.pin,
      idempotencyKey:
        params.idempotencyKey ?? `pay-${params.orderId}-${Date.now()}`,
    });
  }

  async createAndPayOrder(params: {
    amount: number;
    description: string;
    cardId: string;
    pin: string;
    idempotencyKey?: string;
  }): Promise<PaymentConfirmationResult> {
    const order = await this.createOrder({
      amount: params.amount,
      description: params.description,
    });
    return this.payExistingOrder({
      orderId: order.id,
      cardId: params.cardId,
      pin: params.pin,
      idempotencyKey: params.idempotencyKey,
    });
  }

  async changePassword(params: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ changed: boolean; message: string }> {
    const res = await this.requestMap('POST', '/api/v1/auth/change-password', {
      body: {
        currentPassword: params.currentPassword,
        newPassword: params.newPassword,
        confirmPassword: params.confirmPassword,
      },
    });
    return {
      changed: Boolean(res.changed ?? true),
      message: String(res.message ?? 'Đổi mật khẩu thành công.'),
    };
  }

  async listMyAttendances(): Promise<StudentAttendanceRecord[]> {
    const raw = await this.requestData('GET', '/api/v1/attendance/me');
    const items = Array.isArray(raw) ? raw : [];
    return items.map((item) => {
      const r = item as Record<string, unknown>;
      const cls =
        r.classroom && typeof r.classroom === 'object'
          ? (r.classroom as Record<string, unknown>)
          : null;
      return {
        id: Number(r.id ?? 0),
        classroomId: Number(r.classroomId ?? 0),
        sessionId:
          r.sessionId !== null && r.sessionId !== undefined
            ? Number(r.sessionId)
            : null,
        studentCode: String(r.studentCode ?? ''),
        fullName: String(r.fullName ?? ''),
        className: typeof r.className === 'string' ? r.className : null,
        cardNumber: typeof r.cardNumber === 'string' ? r.cardNumber : null,
        checkInTime: typeof r.checkInTime === 'string' ? r.checkInTime : null,
        checkInStatus: (String(r.checkInStatus ?? 'ABSENT') as StudentAttendanceRecord['checkInStatus']),
        lateMinutes: Number(r.lateMinutes ?? 0),
        checkInCounter:
          r.checkInCounter !== null && r.checkInCounter !== undefined
            ? Number(r.checkInCounter)
            : null,
        checkOutTime: typeof r.checkOutTime === 'string' ? r.checkOutTime : null,
        checkOutStatus: (String(
          r.checkOutStatus ?? 'NOT_CHECKED_OUT',
        ) as StudentAttendanceRecord['checkOutStatus']),
        checkOutCounter:
          r.checkOutCounter !== null && r.checkOutCounter !== undefined
            ? Number(r.checkOutCounter)
            : null,
        completed: Boolean(r.completed),
        classroom: cls
          ? {
              id: Number(cls.id ?? 0),
              name: String(cls.name ?? ''),
              classroomStatus:
                cls.classroomStatus === 'LOCKED' ? 'LOCKED' : 'ACTIVE',
              sessionStatus:
                cls.sessionStatus === 'LOCKED' ? 'LOCKED' : 'ACTIVE',
              totalSessions:
                cls.totalSessions != null ? Number(cls.totalSessions) : 10,
              maxExcusedAbsences:
                cls.maxExcusedAbsences != null
                  ? Number(cls.maxExcusedAbsences)
                  : 2,
              usedExcusedAbsences:
                cls.usedExcusedAbsences != null
                  ? Number(cls.usedExcusedAbsences)
                  : 0,
              checkInEarlyMinutes: Number(cls.checkInEarlyMinutes ?? 15),
              lateGraceMinutes: Number(cls.lateGraceMinutes ?? 15),
              checkOutEarlyMinutes: Number(cls.checkOutEarlyMinutes ?? 45),
              checkOutLateMinutes: Number(cls.checkOutLateMinutes ?? 15),
              enforceTimeWindow: cls.enforceTimeWindow !== false,
              room: String(cls.room ?? ''),
              date: String(cls.date ?? ''),
              startTime: String(cls.startTime ?? ''),
              endTime: String(cls.endTime ?? ''),
              sessionTitle:
                typeof cls.sessionTitle === 'string' ? cls.sessionTitle : '',
            }
          : null,
      };
    });
  }

  async tapMyAttendance(
    sessionId: number,
    phase: 'CHECK_IN' | 'CHECK_OUT',
  ): Promise<{ cardVerifiedByChip: boolean }> {
    const res = await this.requestMap(
      'POST',
      `/api/v1/attendance/sessions/${sessionId}/tap`,
      { body: { phase } },
    );
    return {
      cardVerifiedByChip: Boolean(res.cardVerifiedByChip),
    };
  }

  async requestMySessionExcuse(sessionId: number): Promise<{
    usedExcusedAbsences: number;
    maxExcusedAbsences: number;
  }> {
    const res = await this.requestMap(
      'POST',
      `/api/v1/attendance/sessions/${sessionId}/request-excuse`,
    );
    return {
      usedExcusedAbsences: Number(res.usedExcusedAbsences ?? 0),
      maxExcusedAbsences: Number(res.maxExcusedAbsences ?? 0),
    };
  }

  async createPinResetRequest(params: {
    password: string;
    reason: string;
  }): Promise<{ id: number; status: string; cardNumber: string }> {
    const res = await this.requestMap('POST', '/api/v1/cards/pin-reset-requests', {
      body: {
        password: params.password,
        reason: params.reason.trim(),
      },
    });
    return {
      id: Number(res.id ?? 0),
      status: String(res.status ?? 'PENDING'),
      cardNumber: String(res.cardNumber ?? ''),
    };
  }

  private async requestMap<T extends Record<string, unknown>>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    options?: { body?: Record<string, unknown>; auth?: boolean },
  ): Promise<T> {
    const data = await this.requestData(method, path, options);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new BackendApiException(
        'INVALID_RESPONSE',
        'Phản hồi Backend không đúng định dạng đối tượng.',
      );
    }
    return data as T;
  }

  private async requestList<T = unknown>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    options?: { body?: Record<string, unknown>; auth?: boolean },
  ): Promise<T[]> {
    const data = await this.requestData(method, path, options);
    if (!Array.isArray(data)) {
      throw new BackendApiException(
        'INVALID_RESPONSE',
        'Phản hồi Backend không đúng định dạng danh sách.',
      );
    }
    return data as T[];
  }

  private async requestData(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    options?: { body?: Record<string, unknown>; auth?: boolean },
  ): Promise<unknown> {
    const auth = options?.auth ?? true;
    const { ok, status, body: payload } = await sendJsonWithMeta<
      ApiEnvelope & Record<string, unknown>
    >({
      method,
      url: `${this.baseUrl}${path}`,
      bearerToken: auth ? this.accessToken : null,
      body: options?.body,
    });

    const rawErrorObj =
      payload?.error && typeof payload.error === 'object'
        ? (payload.error as { code?: string; message?: string })
        : null;
    const errorCode = (rawErrorObj?.code ?? '').toUpperCase();
    const isCardPinError =
      errorCode === 'WRONG_PIN' ||
      errorCode === 'PIN_BLOCKED' ||
      errorCode === 'WRONG_CURRENT_PASSWORD' ||
      errorCode === 'INVALID_PASSWORD';

    if (status === 401 && auth && !isCardPinError) {
      this.accessToken = null;
    }

    if (ok && (Array.isArray(payload) || payload?.success === undefined)) {
      return payload;
    }

    if (payload?.success !== true) {
      const rawError = payload?.error as
        | { code?: string; message?: string }
        | string
        | undefined;
      const code =
        (typeof rawError === 'object' ? rawError?.code : undefined) ??
        `HTTP_${status}`;
      const message =
        (typeof rawError === 'object' ? rawError?.message : rawError) ??
        (typeof payload?.message === 'string' ? payload.message : undefined) ??
        `Yêu cầu tới Backend thất bại (HTTP ${status}).`;
      throw new BackendApiException(code, message);
    }

    return payload.data;
  }
}
