import { Router } from 'express'
import { requireUuid, validateBody } from '../../common/validate.js'
import { requireAuth } from '../auth/auth.middleware.js'
import {
  createAccountSchema,
  updateAccountSchema,
  type CreateAccountInput,
  type UpdateAccountInput,
} from './accounts.schemas.js'
import { createAccount, getAccount, listAccounts, updateAccount } from './accounts.service.js'

export const accountsRouter = Router()

// Every accounts route needs a signed-in user. The user id always comes from the
// verified token, never from the request body or URL.
accountsRouter.use(requireAuth)

accountsRouter.get('/', async (req, res) => {
  const accounts = await listAccounts(res.locals.userId, req.query.includeArchived === 'true')
  res.json({ accounts })
})

accountsRouter.post('/', validateBody(createAccountSchema), async (req, res) => {
  const account = await createAccount(res.locals.userId, req.body as CreateAccountInput)
  res.status(201).json({ account })
})

accountsRouter.get('/:id', async (req, res) => {
  const account = await getAccount(res.locals.userId, requireUuid(req.params.id))
  res.json({ account })
})

accountsRouter.patch('/:id', validateBody(updateAccountSchema), async (req, res) => {
  const account = await updateAccount(
    res.locals.userId,
    requireUuid(req.params.id),
    req.body as UpdateAccountInput,
  )
  res.json({ account })
})