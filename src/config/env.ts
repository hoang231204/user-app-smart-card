import { Platform } from 'react-native';

function trimTrailingSlashes(url: string): string {
  return url.replace(/\/+$/, '');
}

export function resolveBackendBaseUrl(): string {
  const defined = process.env.EXPO_PUBLIC_BACKEND_URL?.trim();
  if (defined) {
    return trimTrailingSlashes(defined);
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }
  return 'http://localhost:3000';
}

export function resolveSimulatorBaseUrl(): string {
  const defined = process.env.EXPO_PUBLIC_SIMULATOR_URL?.trim();
  if (defined) {
    return trimTrailingSlashes(defined);
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8080';
  }
  return 'http://localhost:8080';
}

export const ENV = {
  backendBaseUrl: resolveBackendBaseUrl(),
  simulatorBaseUrl: resolveSimulatorBaseUrl(),
  simulatorToken:
    process.env.EXPO_PUBLIC_SIMULATOR_TOKEN?.trim() ||
    'dev-simulator-secret-token-12345',
} as const;
