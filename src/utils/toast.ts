import { BackendApiException } from '../api/client';

export type ToastType = 'success' | 'error';

export interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

type ToastListener = (toasts: ToastItem[]) => void;

let nextToastId = 1;
let toasts: ToastItem[] = [];
const listeners = new Set<ToastListener>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function emit() {
  const snapshot = [...toasts];
  listeners.forEach((listener) => listener(snapshot));
}

export function dismissToast(id: number): void {
  const timer = timers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(id);
  }
  toasts = toasts.filter((item) => item.id !== id);
  emit();
}

export function pushToast(input: {
  type: ToastType;
  message: string;
  durationMs?: number;
}): number {
  const id = nextToastId++;
  const item: ToastItem = {
    id,
    type: input.type,
    message: input.message,
  };
  toasts = [item, ...toasts].slice(0, 5);
  emit();

  const duration = input.durationMs ?? (input.type === 'error' ? 5500 : 4000);
  if (duration > 0) {
    const timer = setTimeout(() => {
      dismissToast(id);
    }, duration);
    timers.set(id, timer);
  }
  return id;
}

export function subscribeToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  listener([...toasts]);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyApiSuccess(message = 'Thao tác thành công.'): void {
  pushToast({
    type: 'success',
    message: message.trim() || 'Thao tác thành công.',
  });
}

export function notifyApiError(
  err: unknown,
  fallbackMessage = 'Thao tác thất bại.',
): void {
  if (err instanceof BackendApiException) {
    pushToast({
      type: 'error',
      message:
        err.code === 'ACTIVE_CARD_REQUIRED'
          ? 'Bạn chưa được cấp thẻ'
          : err.message || fallbackMessage,
    });
    return;
  }
  pushToast({
    type: 'error',
    message: err instanceof Error && err.message ? err.message : fallbackMessage,
  });
}
