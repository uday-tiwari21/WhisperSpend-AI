import { Router } from 'express'
import { validateBody } from '../../common/validate.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { parseTextSchema, type ParseTextInput } from './voice.schemas.js'
import { parseTransactionText } from './voice.service.js'

export const voiceRouter = Router()

voiceRouter.use(requireAuth)

// Understands text and returns a PROPOSED transaction. Saves nothing.
// The frontend shows this as an editable confirmation card; only a later
// POST /api/transactions (made by the user tapping Confirm) ever writes data.
voiceRouter.post('/parse-transaction', validateBody(parseTextSchema), async (req, res) => {
  const proposal = await parseTransactionText(req.body as ParseTextInput)
  res.json({ proposal })
})