import type { ErrorRequestHandler, RequestHandler } from 'express'
import { AppError } from './errors.js'

// Every error the API returns has the same shape: { error: { code, message, details? } }.

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } })
}

// Express recognises an error handler by its four parameters.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Errors we threw on purpose.
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    })
    return
  }

  // Client mistakes from Express itself, such as malformed JSON, are 4xx.
  const status = err?.status ?? err?.statusCode
  if (typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json({ error: { code: 'BAD_REQUEST', message: 'Invalid request' } })
    return
  }

  console.error(err)
  // Never send internal details to the client.
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } })
}