import { z } from 'zod'

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')

export const analyticsQuerySchema = z.object({
  range: z
    .enum(['today', 'yesterday', 'last7', 'last30', 'thisMonth', 'lastMonth', 'thisYear', 'custom'])
    .default('thisMonth'),
  from: isoDate.optional(),
  to: isoDate.optional(),
})

export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>