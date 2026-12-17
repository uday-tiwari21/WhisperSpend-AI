import { Router } from 'express'
import { prisma } from '../../database/prisma.js'
import { validateBody } from '../../common/validate.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { updateSettingsSchema, type UpdateSettingsInput } from './settings.schemas.js'

export const settingsRouter = Router()
settingsRouter.use(requireAuth)

settingsRouter.patch('/', validateBody(updateSettingsSchema), async (req, res) => {
  const body = req.body as UpdateSettingsInput
  const updated = await prisma.userSettings.update({
    where: { userId: res.locals.userId },
    data: body,
  })
  res.json({
    settings: {
      currency: updated.currency,
      timezone: updated.timezone,
      dateFormat: updated.dateFormat,
      language: updated.language,
      monthlyBudget: updated.monthlyBudget?.toString() ?? null,
    },
  })
})