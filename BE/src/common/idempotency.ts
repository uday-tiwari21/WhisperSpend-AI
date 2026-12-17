import type { Request } from 'express'

const HEADER = 'idempotency-key'
const MAX_LENGTH = 100

// Reads the client-supplied key that marks one creation attempt, so a retried
// request (double-click, flaky network) doesn't create a second transaction.
// Returns undefined if the client sent none — the request still works, it's
// just not protected against duplication.
export function readIdempotencyKey(req: Request): string | undefined {
  const value = req.get(HEADER)
  if (!value) return undefined
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_LENGTH) return undefined
  return trimmed
}