import Constants from 'expo-constants';

/**
 * API client for the Laravel backend. Every request carries the Sanctum token as
 * `Authorization: Bearer <token>`. Failures become an ApiError with a message that
 * can be shown as is, plus per-field messages for 422 responses.
 */

/**
 * The hosted API sleeps when unused (Render's free plan) and takes about a minute
 * to wake, so allow that before giving up. Screens explain the wait after a few seconds.
 */
export const REQUEST_TIMEOUT_MS = 90_000;

function resolveBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/+$/, '');
  // In development, assume Laravel runs on port 8000 of the computer serving the bundle.
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host || '127.0.0.1'}:8000`;
}

export const API_URL = resolveBaseUrl();

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  /** HTTP status, or 0 when the server could not be reached. */
  readonly status: number;
  readonly fieldErrors: FieldErrors;
  /** The server accepted the connection but did not answer within REQUEST_TIMEOUT_MS. */
  readonly timedOut: boolean;

  constructor(status: number, message: string, fieldErrors: FieldErrors = {}, timedOut = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.timedOut = timedOut;
  }

  /** First message for a field, e.g. error.field('amount'). */
  field(name: string): string | undefined {
    return this.fieldErrors[name]?.[0];
  }
}

export const NETWORK_ERROR_MESSAGE =
  "Can't reach the server. Check your connection and try again.";

export const TIMEOUT_MESSAGE = 'The server took too long to answer. Please try again.';

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken() {
  return authToken;
}

/** Called once per 401 answer to a request that carried the current token. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

export function buildUrl(path: string, query?: Query): string {
  const params = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => {
      const text = typeof value === 'boolean' ? (value ? '1' : '0') : String(value);
      return `${encodeURIComponent(key)}=${encodeURIComponent(text)}`;
    });
  return `${API_URL}/api${path}${params.length ? `?${params.join('&')}` : ''}`;
}

export function errorFromResponse(
  status: number,
  body: unknown,
  retryAfter?: string | null,
): ApiError {
  const data = (body && typeof body === 'object' ? body : {}) as {
    message?: unknown;
    errors?: unknown;
  };
  const serverMessage = typeof data.message === 'string' ? data.message : '';
  const fieldErrors: FieldErrors = {};
  if (data.errors && typeof data.errors === 'object') {
    for (const [field, messages] of Object.entries(data.errors as Record<string, unknown>)) {
      const list = Array.isArray(messages) ? messages : [messages];
      fieldErrors[field] = list.map(String);
    }
  }

  switch (status) {
    case 401:
      return new ApiError(status, 'Your session has ended. Please sign in again.');
    case 403:
      return new ApiError(status, "You don't have access to this.");
    case 404:
      return new ApiError(status, 'This item no longer exists. It may have been deleted.');
    case 422: {
      const first = Object.values(fieldErrors)[0]?.[0];
      return new ApiError(status, first ?? (serverMessage || 'Please check the highlighted fields.'), fieldErrors);
    }
    case 429: {
      const seconds = Number(retryAfter);
      const wait = Number.isFinite(seconds) && seconds > 0
        ? `Please wait ${Math.ceil(seconds)} seconds`
        : 'Please wait a minute';
      return new ApiError(status, `Too many attempts. ${wait} and try again.`);
    }
    default:
      if (status >= 500) {
        return new ApiError(status, 'The server ran into a problem. Please try again.');
      }
      return new ApiError(status, serverMessage || `Request failed (${status}).`);
  }
}

interface RequestOptions {
  query?: Query;
  body?: unknown;
  form?: FormData;
  /** Expect a text body (CSV) instead of JSON. */
  text?: boolean;
}

async function send(method: string, path: string, options: RequestOptions = {}): Promise<Response> {
  const token = authToken;
  const headers: Record<string, string> = { Accept: options.text ? 'text/csv, application/json' : 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (options.form) {
    body = options.form;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), { method, headers, body, signal: controller.signal });
  } catch {
    throw timedOut ? new ApiError(0, TIMEOUT_MESSAGE, {}, true) : new ApiError(0, NETWORK_ERROR_MESSAGE);
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    // Only sign out when the rejected token is still the current one.
    if (response.status === 401 && token && token === authToken) unauthorizedHandler?.();
    throw errorFromResponse(response.status, data, response.headers.get('Retry-After'));
  }
  return response;
}

export async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(method, path, options);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function requestText(path: string, query?: Query): Promise<string> {
  const response = await send('GET', path, { query, text: true });
  return response.text();
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  delete: (path: string) => request<void>('DELETE', path),
  upload: <T>(path: string, form: FormData) => request<T>('POST', path, { form }),
};

/** Human-readable message for any thrown value. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}
