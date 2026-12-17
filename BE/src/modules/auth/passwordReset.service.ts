import { randomBytes } from 'node:crypto'
import { sendPasswordResetEmail } from '../../common/email.js'
import { AppError } from '../../common/errors.js'
import { env } from '../../config/env.js'
import { prisma } from '../../database/prisma.js'
import { hashPassword } from './password.js'
import { hashToken } from './sessions.js'

const TTL_MS = 15 * 60 * 1000
const COOLDOWN_MS = 60 * 1000

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) return

  // Don't send another email if one went out in the last minute.
  const recent = await prisma.passwordResetToken.findFirst({
    where: { userId: user.id, createdAt: { gt: new Date(Date.now() - COOLDOWN_MS) } },
  })
  if (recent) return

  const token = randomBytes(32).toString('base64url')
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TTL_MS) },
    }),
  ])
  // The token goes after "#", so it isn't sent to web servers or written to their logs.
  await sendPasswordResetEmail(user.email, `${env.APP_URL}/reset-password#token=${token}`)
}

export async function resetPassword(token: string, password: string) {
  const invalid = () => new AppError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired.')

  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } })
  if (!record) throw invalid()

  const passwordHash = await hashPassword(password)

  await prisma.$transaction(async (tx) => {
    // Only one request can use the link.
    const claimed = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    })
    if (claimed.count !== 1) throw invalid()

    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } })
    await tx.refreshToken.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  })
}