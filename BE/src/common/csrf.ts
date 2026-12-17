import type { RequestHandler } from 'express'
import { env } from '../config/env.js'
import { AppError } from './errors.js'

export const CSRF_HEADER = 'x-requested-with'
export const CSRF_VALUE = 'spendwise-web'

// Guards endpoints that rely on a cookie. A malicious website can make the browser
// send our cookie, but it cannot add this custom header (the browser would first ask
// our server for permission, and CORS only grants it to our own frontend).
// We also reject requests whose Origin is some other website.
export const requireCsrfHeader: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin')
  const headerOk = req.get(CSRF_HEADER) === CSRF_VALUE
  const originOk = origin === undefined || origin === env.CORS_ORIGIN

  if (!headerOk || !originOk) {
    next(new AppError(403, 'CSRF_REJECTED', 'Request rejected'))
    return
  }
  next()
}