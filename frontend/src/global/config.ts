const env = import.meta.env;

/** Backend origin. In dev, Vite proxies /api and /admin, so it is same-origin. */
export const API_URL =
  env.VITE_API_URL ?? (env.DEV ? '' : 'https://nhl.owenmoogk.com');

/** The Django admin, linked from the navbar for superusers. */
export const ADMIN_URL = `${API_URL}/admin`;
