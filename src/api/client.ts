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

export async function sendJsonRequest<T = Record<string, unknown>>(
  options: JsonRequestOptions,
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.bearerToken) {
    headers.Authorization = `Bearer ${options.bearerToken}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(options.url, {
    method: options.method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  if (!text) {
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return {} as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Invalid JSON response (HTTP ${response.status})`);
  }
}
