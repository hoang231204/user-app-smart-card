function trimTrailingSlashes(url: string): string {
  return url.replace(/\/+$/, '');
}

export function resolveBackendBaseUrl(): string {
  const defined = process.env.EXPO_PUBLIC_BACKEND_URL?.trim();
  if (defined) {
    return trimTrailingSlashes(defined);
  }
  return 'https://smartcardbe.onrender.com';
}

export const ENV = {
  backendBaseUrl: resolveBackendBaseUrl(),
} as const;
