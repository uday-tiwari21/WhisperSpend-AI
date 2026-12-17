import { Router, type Request } from 'express'
import { requireCsrfHeader } from '../../common/csrf.js'
import { AppError } from '../../common/errors.js'
import { authLimiter } from '../../common/rateLimit.js'
import { validateBody } from '../../common/validate.js'
import { requireAuth } from './auth.middleware.js'
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from './auth.schemas.js'
import { getProfile, loginUser, registerUser, updateProfile } from './auth.service.js'
import { REFRESH_COOKIE, clearRefreshCookie, setRefreshCookie } from './refreshCookie.js'
import { createSession, revokeAllSessions, revokeSession, rotateSession } from './sessions.js'
import { ACCESS_TOKEN_TTL_SECONDS, signAccessToken } from './tokens.js'
import {updateProfileSchema} from "./auth.schemas.js";
import type {UpdateProfileInput} from "./auth.schemas.js";
import { forgotPasswordSchema, resetPasswordSchema } from './auth.schemas.js'
import { requestPasswordReset, resetPassword } from './passwordReset.service.js'
import { waitUntil } from '@vercel/functions'

export const authRouter = Router()

function userAgentOf(req: Request): string | undefined {
  return req.get('user-agent')?.slice(0, 200)
}

function refreshTokenOf(req: Request): string | undefined {
  const value = req.cookies?.[REFRESH_COOKIE]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

authRouter.post('/register', authLimiter, validateBody(registerSchema), async (req, res) => {
  const user = await registerUser(req.body as RegisterInput)
  setRefreshCookie(res, await createSession(user.id, userAgentOf(req)))
  res.status(201).json({
    user,
    accessToken: await signAccessToken(user.id),
    expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS,
  })
})

authRouter.post('/login', authLimiter, validateBody(loginSchema), async (req, res) => {
  const user = await loginUser(req.body as LoginInput)
  setRefreshCookie(res, await createSession(user.id, userAgentOf(req)))
  res.json({
    user,
    accessToken: await signAccessToken(user.id),
    expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS,
  })
})

// Trades the refresh cookie for a new access token and a new refresh cookie.
authRouter.post('/refresh', requireCsrfHeader, async (req, res) => {
  const token = refreshTokenOf(req)
  if (!token) throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please sign in again.')

  try {
    const { userId, refreshToken } = await rotateSession(token, userAgentOf(req))
    setRefreshCookie(res, refreshToken)
    res.json({
      accessToken: await signAccessToken(userId),
      expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS,
    })
  } catch (error) {
    if (error instanceof AppError) clearRefreshCookie(res) // a bad cookie is removed
    throw error
  }
})

// Ends this session. Always succeeds, even if there was no valid session.
authRouter.post('/logout', requireCsrfHeader, async (req, res) => {
  const token = refreshTokenOf(req)
  if (token) await revokeSession(token)
  clearRefreshCookie(res)
  res.status(204).end()
})

// Ends every session of the signed-in user.
authRouter.post('/logout-all', requireAuth, async (_req, res) => {
  await revokeAllSessions(res.locals.userId)
  clearRefreshCookie(res)
  res.status(204).end()
})

// Protected: only works with a valid access token.
authRouter.get('/me', requireAuth, async (_req, res) => {
  res.json({ user: await getProfile(res.locals.userId) })
})

authRouter.patch('/me', requireAuth, validateBody(updateProfileSchema), async (req, res) => {
  res.json({ user: await updateProfile(res.locals.userId, req.body as UpdateProfileInput) })
})

authRouter.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), (req, res) => {
  // Same reply whether or not the account exists. Not awaited, so timing doesn't reveal it either.
  waitUntil(requestPasswordReset(req.body.email).catch((error) => console.error(error)))
  res.json({ message: 'If an account exists for that email, a reset link has been sent.' })
})

authRouter.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), async (req, res) => {
  await resetPassword(req.body.token, req.body.password)
  res.status(204).end()
})