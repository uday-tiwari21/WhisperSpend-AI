import { Router, type Request } from 'express'
import { AppError } from '../../common/errors.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { analyticsQuerySchema } from './analytics.schemas.js'
import { getCategoryBreakdown, getItemBreakdown, getSummary, getTrend } from './analytics.service.js'
export const analyticsRouter = Router()
analyticsRouter.use(requireAuth)

function parseQuery(req: Request) {
  const parsed = analyticsQuerySchema.safeParse(req.query)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid query parameters')
  return parsed.data
}

analyticsRouter.get('/summary', async (req, res) => {
  res.json(await getSummary(res.locals.userId, parseQuery(req)))
})

analyticsRouter.get('/categories', async (req, res) => {
  const type = req.query.type === 'INCOME' ? 'INCOME' : 'EXPENSE'
  res.json(await getCategoryBreakdown(res.locals.userId, { ...parseQuery(req), type }))
})
analyticsRouter.get('/trend', async (req, res) => {
  res.json(await getTrend(res.locals.userId, parseQuery(req)))
})
analyticsRouter.get('/items', async (req, res) => {
  res.json(await getItemBreakdown(res.locals.userId, parseQuery(req)))
})