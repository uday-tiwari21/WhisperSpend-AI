import { rateLimit } from 'express-rate-limit'
import { env } from '../config/env.js'

// Slows down password guessing. Default: 20 attempts per 15 minutes per IP address.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' },
  },
})