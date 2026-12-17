import { z } from 'zod'

const money = z
  .string()
  .trim()
  .regex(/^\d{1,15}(\.\d{1,2})?$/, 'Enter an amount like 150 or 150.50')
  .refine((v) => /[1-9]/.test(v), 'Amount must be greater than zero')

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')

const personRef = z
  .object({ personId: z.string().uuid().optional(), personName: z.string().trim().min(1).max(60).optional() })
  .refine((v) => v.personId !== undefined || v.personName !== undefined, {
    message: 'Provide either personId or personName',
    path: ['personName'],
  })
  .refine((v) => !(v.personId !== undefined && v.personName !== undefined), {
    message: 'Provide either personId or personName, not both',
    path: ['personName'],
  })

// Starts a new debt: either you borrowed from someone, or you lent to them.
export const createDebtSchema = z
  .object({
    direction: z.enum(['I_OWE', 'OWED_TO_ME']),
    accountId: z.string().uuid('Choose an account'),
    amount: money,
    date: isoDate.optional(),
    dueDate: isoDate.optional(),
    notes: z.string().trim().max(300).optional(),
  })
  .and(personRef)

// Records a repayment against an EXISTING debt record.
export const createRepaymentSchema = z.object({
  accountId: z.string().uuid('Choose an account'),
  amount: money,
  date: isoDate.optional(),
  description: z.string().trim().max(200).optional(),
})

export const listDebtsQuerySchema = z.object({
  direction: z.enum(['I_OWE', 'OWED_TO_ME']).optional(),
  includeSettled: z.coerce.boolean().default(false),
})

export type CreateDebtInput = z.infer<typeof createDebtSchema>
export type CreateRepaymentInput = z.infer<typeof createRepaymentSchema>
export type ListDebtsQuery = z.infer<typeof listDebtsQuerySchema>