import { useAuth } from '../contexts';

export function useStudentDashboard() {
  const {
    data,
    loading,
    error,
    baseUrl,
    refreshDashboard,
    unlockProfileWithPin,
    scanCurrentCard,
    changeCurrentCardPin,
    updateCurrentCardProfile,
    logout,
  } = useAuth();

  return {
    data,
    loading,
    error,
    baseUrl,
    refreshDashboard,
    unlockProfileWithPin,
    scanCurrentCard,
    changeCurrentCardPin,
    updateCurrentCardProfile,
    logout,
  };
}
