import { API_URL } from '@global/config';

/** A failed API call: the HTTP status and the parsed JSON body, if any. */
export class ApiError extends Error {
  readonly status: number;
  readonly body: Record<string, unknown>;

  constructor(status: number, body: Record<string, unknown>) {
    super(typeof body.error === 'string' ? body.error : `HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}

/**
 * Django's CSRF token. The backend is on another host, so we can't read its csrftoken
 * cookie; /api/csrf returns it instead. Django rotates it on login and logout, so
 * those calls clear it with forgetCsrfToken().
 */
let csrfToken: Promise<string> | null = null;

async function getCsrfToken() {
  csrfToken ??= request<{ csrfToken: string }>('/api/csrf').then(
    (body) => body.csrfToken,
    (error: unknown) => {
      csrfToken = null;
      throw error;
    }
  );
  return csrfToken;
}

export function forgetCsrfToken() {
  csrfToken = null;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      Accept: 'application/json',
      ...Object.fromEntries(new Headers(init.headers)),
    },
  });
  let body: Record<string, unknown> = {};
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    // not JSON (e.g. a proxy error page); keep the status
  }
  if (!response.ok) throw new ApiError(response.status, body);
  return body as T;
}

export async function apiGet<T>(path: string) {
  return request<T>(path);
}

/**
 * POST form fields, form-encoded, so the Django views read them from
 * request.POST.
 */
export async function apiPost<T>(
  path: string,
  fields: Record<string, string> | FormData
) {
  const body = new URLSearchParams();
  if (fields instanceof FormData) {
    fields.forEach((value, key) => {
      if (typeof value === 'string') body.append(key, value);
    });
  } else {
    Object.entries(fields).forEach(([key, value]) => body.append(key, value));
  }
  return request<T>(path, {
    method: 'POST',
    headers: { 'X-CSRFToken': await getCsrfToken() },
    body,
  });
}
