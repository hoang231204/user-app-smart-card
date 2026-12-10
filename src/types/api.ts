export interface AuthUser {
  id: number;
  username: string;
  role: string;
  studentId: string | null;
}

export interface PendingOrder {
  id: number;
  orderCode: string;
  studentId: string | null;
  totalAmount: number;
  description: string;
  status: string;
  createdAt: string;
}

export interface PaymentConfirmationResult {
  txCode: string;
  orderCode: string;
  amount: number;
  balanceAfter: number;
  cardCounter: number;
  verifyStatus: string;
}

export interface CardScanResponse {
  cardStatus?: {
    pinValidated?: boolean;
    attemptsRemaining?: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface SimulatorSessionInfo {
  sessionId: string;
  cardId: string;
  status: string;
}

export interface ApduResult {
  sessionId: string;
  command: string;
  response: string;
  data: string;
  statusWord: string;
  executionTimeMs: number;
  isSuccess: boolean;
}

export interface ApiEnvelope<T = unknown> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: {
    code?: string;
    message?: string;
  };
}
