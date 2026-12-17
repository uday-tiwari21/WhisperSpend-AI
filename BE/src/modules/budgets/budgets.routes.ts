import { Router } from 'express'
import { AppError } from '../../common/errors.js'
import { prisma } from '../../database/prisma.js'
import { requireUuid, validateBody } from '../../common/validate.js'
import { requireAuth } from '../auth/auth.middleware.js'
import {
  listBudgetsQuerySchema,
  upsertBudgetSchema,
  type UpsertBudgetInput,
} from './budgets.schemas.js'
import { deleteBudget, listBudgets, upsertBudget } from './budgets.service.js'

export const budgetsRouter = Router()
budgetsRouter.use(requireAuth)

async function timeZoneFor(userId: string): Promise<string> {
  const settings = await prisma.userSettings.findUnique({ where: { userId } })
  return settings?.timezone ?? 'Asia/Kolkata'
}

budgetsRouter.get('/', async (req, res) => {
  const parsed = listBudgetsQuerySchema.safeParse(req.query)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid query parameters')
  const timeZone = await timeZoneFor(res.locals.userId)
  res.json({ budgets: await listBudgets(res.locals.userId, parsed.data, timeZone) })
})

budgetsRouter.put('/', validateBody(upsertBudgetSchema), async (req, res) => {
  const timeZone = await timeZoneFor(res.locals.userId)
  const budget = await upsertBudget(res.locals.userId, req.body as UpsertBudgetInput, timeZone)
  res.json({ budget })
})

budgetsRouter.delete('/:id', async (req, res) => {
  await deleteBudget(res.locals.userId, requireUuid(req.params.id))
  res.status(204).end()
})