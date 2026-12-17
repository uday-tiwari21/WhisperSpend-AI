import { Router } from 'express'
import { requireUuid, validateBody } from '../../common/validate.js'
import { requireAuth } from '../auth/auth.middleware.js'
import {
  createDebtSchema,
  createRepaymentSchema,
  listDebtsQuerySchema,
  type CreateDebtInput,
  type CreateRepaymentInput,
} from './debts.schemas.js'
import { createDebt, createRepayment, deleteDebt, getDebt, getDebtSummary, listDebts } from './debts.service.js'

export const debtsRouter = Router()
debtsRouter.use(requireAuth)

debtsRouter.get('/', async (req, res) => {
  const parsed = listDebtsQuerySchema.safeParse(req.query)
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid query parameters' } })
    return
  }
  res.json({ debts: await listDebts(res.locals.userId, parsed.data) })
})

debtsRouter.post('/', validateBody(createDebtSchema), async (req, res) => {
  const debt = await createDebt(res.locals.userId, req.body as CreateDebtInput)
  res.status(201).json({ debt })
})

debtsRouter.get('/summary', async (_req, res) => {
  res.json(await getDebtSummary(res.locals.userId))
})

debtsRouter.get('/:id', async (req, res) => {
  res.json({ debt: await getDebt(res.locals.userId, requireUuid(req.params.id)) })
})

debtsRouter.post('/:id/repayments', validateBody(createRepaymentSchema), async (req, res) => {
  const debt = await createRepayment(
    res.locals.userId,
    requireUuid(req.params.id),
    req.body as CreateRepaymentInput,
  )
  res.json({ debt })
})

debtsRouter.delete('/:id', async (req, res) => {
  await deleteDebt(res.locals.userId, requireUuid(req.params.id))
  res.status(204).end()
})