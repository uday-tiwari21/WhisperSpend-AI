import { API_URL, CSRF_HEADERS } from './config'

// The access token lives ONLY in this variable: never in localStorage or a cookie.
// A page reload clears it, and we get a new one using the refresh cookie.
let accessToken: string | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null): void {
  accessToken = token
}

async function requestNewAccessToken(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include', // lets the browser send the HttpOnly refresh cookie
      headers: CSRF_HEADERS,
    })
    if (!res.ok) {
      accessToken = null
      return false
    }
    const data = (await res.json()) as { accessToken: string }
    accessToken = data.accessToken
    return true
  } catch {
    return false // the server could not be reached
  }
}

// If several parts of the app ask at once, they share ONE request. A refresh token
// works only once, so two simultaneous refreshes would collide.
let inFlight: Promise<boolean> | null = null

export function refreshSession(): Promise<boolean> {
  inFlight ??= requestNewAccessToken().finally(() => {
    inFlight = null
  })
  return inFlight
}