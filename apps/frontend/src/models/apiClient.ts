import type { ICookieConsentReader } from './cookieConsentModel.js';

export interface IApiClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  put<T>(path: string, body?: unknown): Promise<T>;
  patch<T>(path: string, body?: unknown): Promise<T>;
  delete(path: string): Promise<void>;
}

export class ApiClient implements IApiClient {
  private readonly baseUrl: string;
  private readonly consentReader?: ICookieConsentReader;

  public constructor(
    baseUrl = import.meta.env.VITE_API_BASE_URL ?? '',
    consentReader?: ICookieConsentReader,
  ) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.consentReader = consentReader;
  }

  public async get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  public async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  public async put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', path, body);
  }

  public async patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', path, body);
  }

  public async delete(path: string): Promise<void> {
    await this.request<void>('DELETE', path);
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const normalizedPath = path.split('?')[0];
    const isLogoutRequest = method === 'POST' && normalizedPath === '/api/auth/logout';
    const cookiesDeclined = Boolean(this.consentReader && !this.consentReader.hasAcceptedCookies());
    const omitCookies = cookiesDeclined && !isLogoutRequest;

    const headers: Record<string, string> = {};
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (omitCookies) {
      headers['X-Cookie-Consent'] = 'declined';
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      credentials: omitCookies ? 'omit' : 'include',
      headers: Object.keys(headers).length > 0 ? headers : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const text = await response.text();
      let message = text || `HTTP ${response.status}`;
      if (text) {
        try {
          const parsed = JSON.parse(text) as { message?: unknown; error?: unknown };
          if (typeof parsed.message === 'string' && parsed.message.trim()) {
            message = parsed.message;
          } else if (typeof parsed.error === 'string' && parsed.error.trim()) {
            message = parsed.error;
          }
        } catch {
          // Keep plain text response
        }
      }
      throw new Error(message);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }
}
