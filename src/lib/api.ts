import type { AdminData, CreateOrderPayload, Order, Product, Settings, StoreData } from './types';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
}

async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const init: RequestInit = {
    method: options.method ?? 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
  };
  if (options.body !== undefined) {
    init.headers = { ...(init.headers as Record<string, string>), 'Content-Type': 'application/json' };
    init.body = JSON.stringify(options.body);
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError(0, 'No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.');
  }

  let data: unknown = null;
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const message =
      (data as { error?: string } | null)?.error ??
      (res.status === 404 ? 'No encontramos el servicio. Inténtalo más tarde.' : 'Ocurrió un error inesperado.');
    throw new ApiError(res.status, message);
  }

  return data as T;
}

// ---------- Público ----------

export function getStore(): Promise<StoreData> {
  return request<StoreData>('/api/store');
}

export function createOrder(payload: CreateOrderPayload): Promise<{ ok: boolean; order: Order }> {
  return request<{ ok: boolean; order: Order }>('/api/orders', { method: 'POST', body: payload });
}

// ---------- Autenticación ----------

export function getAuth(): Promise<{ authenticated: boolean; email: string | null }> {
  return request<{ authenticated: boolean; email: string | null }>('/api/auth');
}

export function login(email: string, password: string): Promise<{ ok: boolean; authenticated: boolean; email: string }> {
  return request('/api/auth', { method: 'POST', body: { action: 'login', email, password } });
}

export function logout(): Promise<{ ok: boolean }> {
  return request('/api/auth', { method: 'POST', body: { action: 'logout' } });
}

export function changePassword(currentPassword: string, newPassword: string): Promise<{ ok: boolean }> {
  return request('/api/auth', {
    method: 'POST',
    body: { action: 'change_password', current_password: currentPassword, new_password: newPassword },
  });
}

// ---------- Administración ----------

export function adminGetAll(): Promise<AdminData> {
  return request<AdminData>('/api/admin');
}

export function adminAction<T = Record<string, unknown>>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  return request<T>('/api/admin', { method: 'POST', body: { action, ...payload } });
}

export interface SaveProductResult {
  ok: boolean;
  product: Product;
}

export function uploadImage(dataUrl: string): Promise<{ ok: boolean; url: string }> {
  return request<{ ok: boolean; url: string }>('/api/upload', { method: 'POST', body: { dataUrl } });
}

export interface SaveSettingsResult {
  ok: boolean;
  settings: Settings;
}
