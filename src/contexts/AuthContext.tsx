import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { BackendApiException } from '../api';
import { backendService } from '../services';
import {
  AuthUser,
  CardScanResponse,
  StudentDashboardData,
  UnlockedStudentProfile,
} from '../types';
import { getCurrentCard, getFriendlyErrorMessage } from '../utils';

const PIN_UNLOCK_TTL_MS = 3 * 60 * 1000; // 3 minutes
const BACKGROUND_LOCK_MS = 30 * 1000; // 30 seconds in background

interface AuthContextValue {
  isSignedIn: boolean;
  user: AuthUser | null;
  baseUrl: string;
  data: StudentDashboardData | null;
  loading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  refreshDashboard: () => Promise<void>;
  unlockProfileWithPin: (pin: string) => Promise<void>;
  lockSensitiveDetails: () => void;
  scanCurrentCard: () => Promise<CardScanResponse>;
  changeCurrentCardPin: (oldPin: string, newPin: string) => Promise<void>;
  updateCurrentCardProfile: (
    pin: string,
    patch: Record<string, string | undefined>,
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [unlockedProfile, setUnlockedProfile] =
    useState<UnlockedStudentProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const unlockedAtRef = useRef<number | null>(null);
  const backgroundedAtRef = useRef<number | null>(null);
  const lockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLockTimer = useCallback(() => {
    if (lockTimerRef.current) {
      clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
  }, []);

  const lockSensitiveDetails = useCallback(() => {
    clearLockTimer();
    unlockedAtRef.current = null;
    backgroundedAtRef.current = null;
    setUnlockedProfile(null);
    setData((prev) => {
      if (!prev || !prev.detailsUnlocked) return prev;
      return {
        ...prev,
        detailsUnlocked: false,
        transactions: [],
        student: {
          ...prev.student,
          name: '',
          dateOfBirth: '',
          email: '',
          phone: '',
          hometown: '',
          permanentAddress: '',
          fatherName: '',
          fatherPhone: '',
          motherName: '',
          motherPhone: '',
          faculty: '',
          major: '',
          className: '',
          photoBase64: null,
        },
      };
    });
  }, [clearLockTimer]);

  const scheduleAutoLock = useCallback(() => {
    clearLockTimer();
    unlockedAtRef.current = Date.now();
    lockTimerRef.current = setTimeout(() => {
      lockSensitiveDetails();
    }, PIN_UNLOCK_TTL_MS);
  }, [clearLockTimer, lockSensitiveDetails]);

  // Auto-lock when app stays in background >= 30s or total unlock duration >= 3 minutes
  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        if (unlockedAtRef.current !== null && backgroundedAtRef.current === null) {
          backgroundedAtRef.current = Date.now();
        }
      } else if (nextState === 'active') {
        const now = Date.now();
        const unlockedAt = unlockedAtRef.current;
        const backgroundedAt = backgroundedAtRef.current;
        backgroundedAtRef.current = null;

        if (unlockedAt !== null) {
          const ttlExpired = now - unlockedAt >= PIN_UNLOCK_TTL_MS;
          const bgExpired =
            backgroundedAt !== null && now - backgroundedAt >= BACKGROUND_LOCK_MS;
          if (ttlExpired || bgExpired) {
            lockSensitiveDetails();
          } else {
            // Re-arm remaining timeout accurately after returning to foreground
            clearLockTimer();
            const remainingMs = Math.max(0, PIN_UNLOCK_TTL_MS - (now - unlockedAt));
            lockTimerRef.current = setTimeout(() => {
              lockSensitiveDetails();
            }, remainingMs);
          }
        }
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      sub.remove();
      clearLockTimer();
    };
  }, [clearLockTimer, lockSensitiveDetails]);

  const isSignedIn = backendService.isSignedIn;

  const fetchDashboard = useCallback(
    async (profileOverride?: UnlockedStudentProfile | null) => {
      if (!backendService.isSignedIn) return;
      setLoading(true);
      setError(null);
      try {
        const next = await backendService.loadStudentDashboard(
          profileOverride !== undefined ? profileOverride : unlockedProfile,
        );
        setData(next);
      } catch (err) {
        if (
          err instanceof BackendApiException &&
          err.code === 'ACTIVE_CARD_REQUIRED'
        ) {
          setError('Bạn chưa được cấp thẻ');
        } else {
          setError(
            getFriendlyErrorMessage(
              err,
              'Không thể tải dữ liệu. Vui lòng thử lại.',
            ),
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [unlockedProfile],
  );

  const login = useCallback(
    async (username: string, password: string) => {
      const loggedInUser = await backendService.login(username, password);
      setUser(loggedInUser);
      setUnlockedProfile(null);
      await fetchDashboard(null);
    },
    [fetchDashboard],
  );

  const logout = useCallback(() => {
    clearLockTimer();
    unlockedAtRef.current = null;
    backgroundedAtRef.current = null;
    backendService.logout();
    setUser(null);
    setUnlockedProfile(null);
    setData(null);
    setError(null);
  }, [clearLockTimer]);

  const refreshDashboard = useCallback(async () => {
    await fetchDashboard();
  }, [fetchDashboard]);

  const unlockProfileWithPin = useCallback(
    async (pin: string) => {
      const card = getCurrentCard(data);
      if (!card || !data) {
        throw new Error('Bạn chưa có thẻ thông minh đang hoạt động.');
      }
      const unlocked = await backendService.unlockCardDetails(card.id, pin);
      const nextProfile = unlocked.profile ?? unlockedProfile;
      if (nextProfile) {
        setUnlockedProfile(nextProfile);
      }
      scheduleAutoLock();
      setData((prev) => {
        if (!prev) return prev;
        const mappedTxs = unlocked.transactions.map((tx) => {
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
          ...prev,
          detailsUnlocked: true,
          wallet: unlocked.wallet
            ? {
                ...prev.wallet,
                id: String(unlocked.wallet.id ?? prev.wallet.id),
                balance: String(unlocked.wallet.balance ?? prev.wallet.balance),
              }
            : prev.wallet,
          transactions: mappedTxs,
          student: nextProfile
            ? {
                ...prev.student,
                name:
                  (typeof nextProfile.fullName === 'string' &&
                    nextProfile.fullName.trim()) ||
                  prev.student.name,
                dateOfBirth:
                  typeof nextProfile.dateOfBirth === 'string'
                    ? nextProfile.dateOfBirth
                    : prev.student.dateOfBirth,
                email:
                  (typeof nextProfile.email === 'string' &&
                    nextProfile.email.trim()) ||
                  prev.student.email,
                phone:
                  typeof nextProfile.phone === 'string'
                    ? nextProfile.phone
                    : prev.student.phone,
                hometown:
                  typeof nextProfile.hometown === 'string'
                    ? nextProfile.hometown
                    : prev.student.hometown,
                permanentAddress:
                  typeof nextProfile.permanentAddress === 'string'
                    ? nextProfile.permanentAddress
                    : prev.student.permanentAddress,
                fatherName:
                  typeof nextProfile.fatherName === 'string'
                    ? nextProfile.fatherName
                    : prev.student.fatherName,
                fatherPhone:
                  typeof nextProfile.fatherPhone === 'string'
                    ? nextProfile.fatherPhone
                    : prev.student.fatherPhone,
                motherName:
                  typeof nextProfile.motherName === 'string'
                    ? nextProfile.motherName
                    : prev.student.motherName,
                motherPhone:
                  typeof nextProfile.motherPhone === 'string'
                    ? nextProfile.motherPhone
                    : prev.student.motherPhone,
                faculty:
                  (typeof nextProfile.faculty === 'string' &&
                    nextProfile.faculty.trim()) ||
                  prev.student.faculty,
                major:
                  (typeof nextProfile.major === 'string' &&
                    nextProfile.major.trim()) ||
                  prev.student.major,
                className:
                  (typeof nextProfile.className === 'string' &&
                    nextProfile.className.trim()) ||
                  prev.student.className,
                photoBase64:
                  typeof nextProfile.photoBase64 === 'string' &&
                  nextProfile.photoBase64.trim()
                    ? nextProfile.photoBase64.trim()
                    : prev.student.photoBase64,
              }
            : prev.student,
        };
      });
    },
    [data, unlockedProfile],
  );

  const scanCurrentCard = useCallback(async (): Promise<CardScanResponse> => {
    const card = getCurrentCard(data);
    if (!card) {
      throw new Error('Bạn chưa có thẻ thông minh đang hoạt động.');
    }
    return backendService.scanCard(card.id);
  }, [data]);

  const changeCurrentCardPin = useCallback(
    async (oldPin: string, newPin: string) => {
      const card = getCurrentCard(data);
      if (!card) {
        throw new Error('Bạn chưa có thẻ thông minh đang hoạt động.');
      }
      await backendService.changeCardPin(card.id, oldPin, newPin);
      setData((prev) =>
        prev
          ? {
              ...prev,
              cards: prev.cards.map((c) =>
                c.id === card.id ? { ...c, mustChangePin: false } : c,
              ),
            }
          : prev,
      );
    },
    [data],
  );

  const updateCurrentCardProfile = useCallback(
    async (pin: string, patch: Record<string, string | undefined>) => {
      const card = getCurrentCard(data);
      if (!card) {
        throw new Error('Bạn chưa có thẻ thông minh đang hoạt động.');
      }
      const updated = await backendService.updateCardProfile(
        card.id,
        pin,
        patch,
      );
      const merged = { ...(unlockedProfile ?? {}), ...updated };
      setUnlockedProfile(merged);
      await fetchDashboard(merged);
    },
    [data, unlockedProfile, fetchDashboard],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isSignedIn,
      user,
      baseUrl: backendService.baseUrl,
      data,
      loading,
      error,
      login,
      logout,
      refreshDashboard,
      unlockProfileWithPin,
      lockSensitiveDetails,
      scanCurrentCard,
      changeCurrentCardPin,
      updateCurrentCardProfile,
    }),
    [
      isSignedIn,
      user,
      data,
      loading,
      error,
      login,
      logout,
      refreshDashboard,
      unlockProfileWithPin,
      lockSensitiveDetails,
      scanCurrentCard,
      changeCurrentCardPin,
      updateCurrentCardProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
