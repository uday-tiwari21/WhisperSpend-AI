import { z } from 'zod'

const money = z
  .string()
  .trim()
  .regex(/^\d{1,15}(\.\d{1,2})?$/, 'Enter an amount like 150 or 150.50')
  .refine((v) => /[1-9]/.test(v), 'Amount must be greater than zero')

const quantity = z
  .string()
  .trim()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, 'Enter a quantity like 2 or 1.5')
  .refine((v) => /[1-9]/.test(v), 'Quantity must be greater than zero')

const itemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter an item name')
    .max(100, 'Name is too long')
    .transform((v) => v.replace(/\s+/g, ' ')),
  quantity,
  unit: z.string().trim().max(20).optional(),
  unitPrice: money.optional(),
  lineTotal: money,
})

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
const isoTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM (24-hour)')

export const paymentMethods = [
  'CASH',
  'UPI',
  'DEBIT_CARD',
  'CREDIT_CARD',
  'BANK_TRANSFER',
  'WALLET',
  'OTHER',
] as const

export const createTransactionSchema = z
  .object({
    type: z.enum(['EXPENSE', 'INCOME']),
    accountId: z.string().uuid('Choose an account'),
    categoryId: z.string().uuid().optional(),
    // An alternative to categoryId: a plain name the backend resolves or creates.
    // Exactly one of categoryId / categoryName may be given, never both.
    categoryName: z.string().trim().min(1).max(50).optional(),
    date: isoDate.optional(),
    time: isoTime.optional(),
    description: z.string().trim().max(200).optional(),
    paymentMethod: z.enum(paymentMethods).optional(),
    amount: money.optional(),
    items: z.array(itemSchema).min(1).max(50).optional(),
  })
  .refine((v) => v.amount !== undefined || v.items !== undefined, {
    message: 'Provide an amount or a list of items',
    path: ['amount'],
  })
  .refine((v) => !(v.categoryId !== undefined && v.categoryName !== undefined), {
    message: 'Provide either categoryId or categoryName, not both',
    path: ['categoryName'],
  })

export const listTransactionsQuerySchema = z.object({
  type: z.enum(['EXPENSE', 'INCOME']).optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>
export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>