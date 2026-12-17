// Where the backend API lives. Set VITE_API_URL to override it (for deployment).
export const API_URL: string =
  import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')

// Sent on every request. The backend requires it on cookie-based endpoints
// as part of its CSRF protection.
export const CSRF_HEADERS = { 'X-Requested-With': 'spendwise-web' } as const