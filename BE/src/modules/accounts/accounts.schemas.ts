import { z } from 'zod'

export const accountTypes = [
  'CASH',
  'BANK_SAVINGS',
  'BANK_CURRENT',
  'WALLET',
  'CREDIT_CARD',
  'OTHER',
] as const

// Trimmed, with repeated spaces collapsed ("HDFC   Savings" becomes "HDFC Savings").
const name = z
  .string()
  .trim()
  .min(1, 'Enter an account name')
  .max(60, 'Name is too long')
  .transform((value) => value.replace(/\s+/g, ' '))

// Money is sent as TEXT, never as a number: up to 2 decimal places, not negative.
const money = z
  .string()
  .trim()
  .regex(/^\d{1,15}(\.\d{1,2})?$/, 'Enter an amount like 1250 or 1250.50')

export const createAccountSchema = z.object({
  name,
  type: z.enum(accountTypes),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code')
    .optional(),
  // For a credit card this is the amount currently OWED.
  openingBalance: money.default('0'),
})

export const updateAccountSchema = z
  .object({
    name: name.optional(),
    archived: z.boolean().optional(),
  })
  .refine((value) => value.name !== undefined || value.archived !== undefined, {
    message: 'Nothing to update',
  })

export type CreateAccountInput = z.infer<typeof createAccountSchema>
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>