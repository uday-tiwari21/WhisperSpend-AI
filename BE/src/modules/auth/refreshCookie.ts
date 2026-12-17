import type { Response } from 'express'
import { env } from '../../config/env.js'
import { REFRESH_TOKEN_TTL_MS } from './sessions.js'

export const REFRESH_COOKIE = 'refresh_token'

const baseOptions = {
  httpOnly: true, // JavaScript on the page cannot read it
  secure: env.NODE_ENV === 'production', // HTTPS only in production
  sameSite: 'lax' as const, // not sent with cross-site POST requests
  path: '/api/auth', // only sent to the auth endpoints, nowhere else
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, { ...baseOptions, maxAge: REFRESH_TOKEN_TTL_MS })
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, baseOptions)
}