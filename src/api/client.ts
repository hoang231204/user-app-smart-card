export class BackendApiException extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(`[${code}] ${message}`);
    this.name = 'BackendApiException';
    this.code = code;
  }

  override toString(): string {
    return `[${this.code}] ${this.message.replace(/^\[[^\]]+\]\s*/, '')}`;
  }
}

export class SimulatorApiException extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(`[${code}] ${message}`);
    this.name = 'SimulatorApiException';
    this.code = code;
  }
}

export interface JsonRequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  bearerToken?: string | null;
  body?: Record<string, unknown>;
}

export interface JsonResponseMeta<T = unknown> {
  ok: boolean;
  status: number;
  body: T;
}

export async function sendJsonWithMeta<T = Record<string, unknown>>(
  options: JsonRequestOptions,
): Promise<JsonResponseMeta<T>> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.bearerToken) {
    headers.Authorization = `Bearer ${options.bearerToken}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  let response: Response;
  try {
    response = await fetch(options.url, {
      method: options.method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(
        'Yêu cầu tới máy chủ bị quá thời gian chờ. Nếu đang thanh toán, hãy bấm "Kiểm tra trạng thái" thay vì thử lại ngay.',
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  const text = await response.text();
  if (!text) {
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return { ok: response.ok, status: response.status, body: {} as T };
  }

  try {
    return {
      ok: response.ok,
      status: response.status,
      body: JSON.parse(text) as T,
    };
  } catch {
    throw new Error(`Invalid JSON response (HTTP ${response.status})`);
  }
}

export async function sendJsonRequest<T = Record<string, unknown>>(
  options: JsonRequestOptions,
): Promise<T> {
  const res = await sendJsonWithMeta<T>(options);
  return res.body;
}
