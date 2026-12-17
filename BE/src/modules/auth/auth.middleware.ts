import type { RequestHandler } from 'express'
import { AppError } from '../../common/errors.js'
import { verifyAccessToken } from './tokens.js'

// Put this before any route that needs a signed-in user. It sets res.locals.userId.
export const requireAuth: RequestHandler = async (req, res, next) => {
  const header = req.headers.authorization

  if (!header?.startsWith('Bearer ')) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'))
    return
  }

  try {
    res.locals.userId = await verifyAccessToken(header.slice('Bearer '.length))
    next()
  } catch {
    next(new AppError(401, 'UNAUTHENTICATED', 'Invalid or expired token'))
  }
}