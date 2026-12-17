import { z } from 'zod'

const money = z
  .string()
  .trim()
  .regex(/^\d{1,15}(\.\d{1,2})?$/, 'Enter an amount like 5000 or 5000.50')
  .refine((v) => /[1-9]/.test(v), 'Amount must be greater than zero')

const yearMonth = z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM')

export const upsertBudgetSchema = z.object({
  categoryId: z.string().uuid('Choose a category'),
  month: yearMonth.optional(), // defaults to the current month
  amount: money,
})

export const listBudgetsQuerySchema = z.object({
  month: yearMonth.optional(),
})

export type UpsertBudgetInput = z.infer<typeof upsertBudgetSchema>
export type ListBudgetsQuery = z.infer<typeof listBudgetsQuerySchema>