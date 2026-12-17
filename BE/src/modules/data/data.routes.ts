import { Router } from 'express'
import { z } from 'zod'
import { AppError } from '../../common/errors.js'
import { authLimiter } from '../../common/rateLimit.js'
import { validateBody } from '../../common/validate.js'
import { prisma } from '../../database/prisma.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { verifyPassword } from '../auth/password.js'
import { clearRefreshCookie } from '../auth/refreshCookie.js'

export const dataRouter = Router()
dataRouter.use(requireAuth)

const deleteAccountSchema = z.object({ password: z.string().min(1).max(200) })

// Everything stored about the signed-in user (no password or token hashes).
dataRouter.get('/export', async (_req, res) => {
  const userId: string = res.locals.userId
  const where = { userId }

  const [user, settings, accounts, categories, people, debts, budgets, transactions, searchTexts, sessions] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, fullName: true, createdAt: true },
      }),
      prisma.userSettings.findUnique({ where }),
      prisma.account.findMany({ where }),
      prisma.category.findMany({ where }),
      prisma.person.findMany({ where }),
      prisma.debtRecord.findMany({ where }),
      prisma.budget.findMany({ where }),
      prisma.transaction.findMany({
        where,
        include: { entries: true, items: true },
        orderBy: { transactionDate: 'asc' },
      }),
      prisma.embedding.findMany({
        where,
        select: { ownerType: true, ownerId: true, content: true, createdAt: true },
      }),
      prisma.refreshToken.findMany({
        where,
        select: { userAgent: true, createdAt: true, expiresAt: true, revokedAt: true },
      }),
    ])

  res.setHeader('Cache-Control', 'no-store')
  res.json({
    exportedAt: new Date().toISOString(),
    user,
    settings,
    accounts,
    categories,
    people,
    debts,
    budgets,
    transactions,
    searchTexts,
    sessions,
  })
})

dataRouter.delete('/account', authLimiter, validateBody(deleteAccountSchema), async (req, res) => {
  const userId: string = res.locals.userId
  const { password } = req.body as z.infer<typeof deleteAccountSchema>

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Account no longer exists')

  // 400, not 401, so the frontend doesn't treat it as an expired session.
  if (!(await verifyPassword(user.passwordHash, password))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Incorrect password')
  }

  const where = { userId }
  // Children first. All of it succeeds, or none of it does.
  await prisma.$transaction([
    prisma.embedding.deleteMany({ where }),
    prisma.transaction.deleteMany({ where }), // also removes ledger entries and items
    prisma.debtRecord.deleteMany({ where }),
    prisma.budget.deleteMany({ where }),
    prisma.person.deleteMany({ where }),
    prisma.category.deleteMany({ where }),
    prisma.account.deleteMany({ where }),
    prisma.user.delete({ where: { id: userId } }), // also removes settings and sessions
  ])

  clearRefreshCookie(res)
  res.status(204).end()
})