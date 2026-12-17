import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { AppError } from '../../common/errors.js'
import { prisma } from '../../database/prisma.js'

export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 days
// If a just-used token shows up again within this window, it is most likely two
// browser tabs refreshing at once, not theft.
const REUSE_GRACE_MS = 10_000

export function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex')
}

function newToken() {
  const raw = randomBytes(32).toString('base64url') // 256 bits of randomness
  return { raw, hash: hashToken(raw) }
}

const invalidToken = () =>
  new AppError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please sign in again.')

// Starts a new login session and returns the raw token to put in the cookie.
// Only the hash is saved, so a database leak does not leak usable tokens.
export async function createSession(userId: string, userAgent?: string): Promise<string> {
  const token = newToken()
  await prisma.refreshToken.create({
    data: {
      userId,
      familyId: randomUUID(),
      tokenHash: token.hash,
      userAgent,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    },
  })
  return token.raw
}

// Swaps a refresh token for a new one. Each token works exactly once.
export async function rotateSession(rawToken: string, userAgent?: string) {
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
  })
  if (!existing) throw invalidToken()

  if (existing.revokedAt) {
    // A token that was already used is being presented again. Outside the short
    // grace window that means it may have been stolen, so end the whole session.
    if (Date.now() - existing.revokedAt.getTime() > REUSE_GRACE_MS) {
      await prisma.refreshToken.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      })
    }
    throw invalidToken()
  }

  if (existing.expiresAt <= new Date()) throw invalidToken()

  const next = newToken()
  const claimed = await prisma.$transaction(async (tx) => {
    // "Revoke only if not yet revoked" is one atomic step: if two requests race,
    // only one of them can win.
    const result = await tx.refreshToken.updateMany({
      where: { id: existing.id, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    if (result.count !== 1) return false

    await tx.refreshToken.create({
      data: {
        userId: existing.userId,
        familyId: existing.familyId,
        tokenHash: next.hash,
        userAgent,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    })
    return true
  })
  if (!claimed) throw invalidToken()

  return { userId: existing.userId, refreshToken: next.raw }
}

// Logout: ends the whole session this token belongs to.
export async function revokeSession(rawToken: string): Promise<void> {
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
  })
  if (!existing) return

  await prisma.refreshToken.updateMany({
    where: { familyId: existing.familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

// "Log out everywhere": ends every session of one user.
export async function revokeAllSessions(userId: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}