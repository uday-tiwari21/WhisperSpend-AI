import { PrismaPg } from '@prisma/adapter-pg'
import { env } from '../config/env.js'
import { PrismaClient } from '../generated/prisma/client.js'

// The adapter is the driver that actually talks to PostgreSQL.
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL })

// One shared client for the whole app.
export const prisma = new PrismaClient({ adapter })