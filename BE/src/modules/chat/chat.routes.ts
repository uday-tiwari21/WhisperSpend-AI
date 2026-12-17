import { Router } from 'express'
import { validateBody } from '../../common/validate.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { chatRequestSchema, type ChatRequestInput } from './chat.schemas.js'
import { answerChatMessage } from './chat.service.js'

export const chatRouter = Router()
chatRouter.use(requireAuth)

chatRouter.post('/', validateBody(chatRequestSchema), async (req, res) => {
  const { message, history } = req.body as ChatRequestInput
  res.json(await answerChatMessage(res.locals.userId, message, history ?? []))
})