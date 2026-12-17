import { API_URL, CSRF_HEADERS } from './config'
import { getAccessToken, refreshSession } from './session'

export interface FieldIssue {
  field: string
  message: string
}

// Every backend error has the shape { error: { code, message, details? } }.
export class ApiError extends Error {
  status: number
  code: string
  details?: FieldIssue[]

  constructor(status: number, code: string, message: string, details?: FieldIssue[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT'
  body?: unknown
  // false for login, register and logout: they don't use the access token.
  auth?: boolean
  headers?: Record<string, string>
}

async function send(path: string, { method = 'GET', body, auth = true, headers: extra }: RequestOptions) {
  const headers: Record<string, string> = { ...CSRF_HEADERS, ...extra }
 
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = getAccessToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  try {
    return await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', "Can't reach the server. Check your connection and try again.")
  }
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res = await send(path, options)

  // The 15-minute access token may have just expired: refresh it once and retry.
  if (res.status === 401 && options.auth !== false && (await refreshSession())) {
    res = await send(path, options)
  }

  if (res.status === 204) return undefined as T

  const data: {
    error?: { code?: string; message?: string; details?: FieldIssue[] }
  } | null = await res.json().catch(() => null)

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.code ?? 'UNKNOWN',
      data?.error?.message ?? 'Something went wrong. Please try again.',
      data?.error?.details,
    )
  }
  return data as T
}

// A short, friendly sentence for showing an error to the user.
export function describeApiError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'INVALID_CREDENTIALS') return 'Incorrect email or password.'
    return error.message
  }
  return 'Something went wrong. Please try again.'
}