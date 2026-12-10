import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { backendService } from '../services';
import {
  AuthUser,
  CardScanResponse,
  StudentDashboardData,
  UnlockedStudentProfile,
} from '../types';
import { getCurrentCard } from '../utils';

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
  scanCurrentCard: () => Promise<CardScanResponse>;
  changeCurrentCardPin: (oldPin: string, newPin: string) => Promise<void>;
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
        setError(err instanceof Error ? err.message : String(err));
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
    backendService.logout();
    setUser(null);
    setUnlockedProfile(null);
    setData(null);
    setError(null);
  }, []);

  const refreshDashboard = useCallback(async () => {
    await fetchDashboard();
  }, [fetchDashboard]);

  const unlockProfileWithPin = useCallback(
    async (pin: string) => {
      const card = getCurrentCard(data);
      if (!card || !data) {
        throw new Error('Bạn chưa có thẻ thông minh đang hoạt động.');
      }
      await backendService.verifyCardPin(card.id, pin);
      const profile = await backendService.getStudentProfile(
        data.student.id,
        card.id,
      );
      setUnlockedProfile(profile);
      await fetchDashboard(profile);
    },
    [data, fetchDashboard],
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
    },
    [data],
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
      scanCurrentCard,
      changeCurrentCardPin,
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
      scanCurrentCard,
      changeCurrentCardPin,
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
