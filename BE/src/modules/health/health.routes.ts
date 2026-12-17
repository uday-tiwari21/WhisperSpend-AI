import { Router } from 'express'
import { prisma } from '../../database/prisma.js'

export const healthRouter = Router()

// Used by hosting platforms and monitoring to check the API is alive.
healthRouter.get('/', async (_req, res) => {
  let database: 'up' | 'down' = 'up'
  try {
    await prisma.$queryRaw`SELECT 1`
  } catch {
    database = 'down'
  }

  res.status(database === 'up' ? 200 : 503).json({
    status: database === 'up' ? 'ok' : 'degraded',
    database,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  })
})