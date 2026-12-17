import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler, notFound } from './common/middleware.js'
import { accountsRouter } from './modules/accounts/accounts.routes.js'
import { authRouter } from './modules/auth/auth.routes.js'
import { categoriesRouter } from './modules/categories/categories.routes.js'
import { healthRouter } from './modules/health/health.routes.js'
import { transactionsRouter } from './modules/transactions/transactions.routes.js'
import { voiceRouter } from './modules/voice/voice.routes.js'
import { analyticsRouter } from './modules/analytics/analytics.routes.js'
import { debtsRouter } from './modules/debts/debts.routes.js'
import { budgetsRouter } from './modules/budgets/budgets.routes.js'
import { chatRouter } from './modules/chat/chat.routes.js'
import { settingsRouter } from './modules/settings/settings.routes.js'
import { dataRouter } from './modules/data/data.routes.js'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }))
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())

  app.use('/api/health', healthRouter)
  app.use('/api/auth', authRouter)
  app.use('/api/accounts', accountsRouter)
  app.use('/api/categories', categoriesRouter)
  app.use('/api/transactions', transactionsRouter)
  app.use('/api/debts', debtsRouter)
  app.use('/api/budgets', budgetsRouter)
  app.use('/api/analytics', analyticsRouter)
  app.use('/api/voice', voiceRouter)
  app.use('/api/chat', chatRouter)
  app.use('/api/settings', settingsRouter)
  app.use('/api/data', dataRouter)

  app.use(notFound)
  app.use(errorHandler)

  return app
}
export default createApp()