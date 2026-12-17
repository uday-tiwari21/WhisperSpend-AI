import { Router } from 'express'
import { AppError } from '../../common/errors.js'
import { readIdempotencyKey } from '../../common/idempotency.js'
import { requireUuid, validateBody } from '../../common/validate.js'
import { requireAuth } from '../auth/auth.middleware.js'
import {
  createTransactionSchema,
  listTransactionsQuerySchema,
  type CreateTransactionInput,
} from './transactions.schemas.js'
import { createTransaction, deleteTransaction, getTransaction, listTransactions } from './transactions.service.js'

export const transactionsRouter = Router()

transactionsRouter.use(requireAuth)

transactionsRouter.get('/', async (req, res) => {
  const parsed = listTransactionsQuerySchema.safeParse(req.query)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid query parameters')

  res.json(await listTransactions(res.locals.userId, parsed.data))
})

transactionsRouter.post('/', validateBody(createTransactionSchema), async (req, res) => {
  const idempotencyKey = readIdempotencyKey(req)
  const transaction = await createTransaction(
    res.locals.userId,
    req.body as CreateTransactionInput,
    idempotencyKey,
  )
  res.status(201).json({ transaction })
})

transactionsRouter.get('/:id', async (req, res) => {
  res.json({ transaction: await getTransaction(res.locals.userId, requireUuid(req.params.id)) })
})

transactionsRouter.delete('/:id', async (req, res) => {
  await deleteTransaction(res.locals.userId, requireUuid(req.params.id))
  res.status(204).end()
})