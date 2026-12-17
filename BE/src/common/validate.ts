import type { RequestHandler } from 'express'
import { z, type ZodType } from 'zod'
import { AppError } from './errors.js'

// Checks the request body against a schema before any business logic runs.
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body)

    if (!result.success) {
      // Say which fields are wrong, but never echo the submitted values back.
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }))
      next(new AppError(400, 'VALIDATION_ERROR', 'Some fields are invalid', details))
      return
    }

    req.body = result.data // the cleaned, normalized version
    next()
  }
}

const uuidSchema = z.string().uuid()

// Reads an id from the URL. Anything that is not a valid id is simply "not found".
export function requireUuid(value: unknown): string {
  const parsed = uuidSchema.safeParse(value)
  if (!parsed.success) throw new AppError(404, 'NOT_FOUND', 'Not found')
  return parsed.data
}