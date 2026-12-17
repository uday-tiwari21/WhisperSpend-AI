import { z } from 'zod'

export const parseTextSchema = z.object({
  text: z.string().trim().min(1, 'Nothing to understand').max(1000, 'Text is too long'),
  accountId: z.string().uuid('Choose an account').optional(),
})

// What we ask the LLM to produce. Two shapes now: an ordinary expense/income
// (with items), or a debt event (borrowing, lending, or a repayment),
// which always needs a person's name — never an id the AI couldn't know.
export const llmOutputSchema = z.union([
  z.object({
    needsClarification: z.literal(true),
    reason: z.string().min(1).max(300),
  }),
  z.object({
    needsClarification: z.literal(false),
    kind: z.literal('transaction'),
    type: z.enum(['EXPENSE', 'INCOME']),
    amount: z
      .string()
      .trim()
      .regex(/^\d{1,15}(\.\d{1,2})?$/)
      .optional(),
    items: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(100),
          quantity: z
            .string()
            .trim()
            .regex(/^\d{1,8}(\.\d{1,2})?$/),
          unit: z.string().trim().max(20).optional(),
          lineTotal: z
            .string()
            .trim()
            .regex(/^\d{1,15}(\.\d{1,2})?$/)
            .optional(),
        }),
      )
      .min(1)
      .max(50)
      .optional(),
    categoryName: z.string().trim().min(1).max(50).optional(),
    description: z.string().trim().max(200).optional(),
  }),
  z.object({
    needsClarification: z.literal(false),
    kind: z.literal('debt'),
    // BORROWING: the speaker took money from someone (I_OWE).
    // LENDING: the speaker gave money to someone (OWED_TO_ME).
    // REPAYMENT: the speaker is paying back, or being paid back, an
    // existing debt with that person — the direction isn't chosen here,
    // because an existing debt record with that person must be matched.
    type: z.enum(['BORROWING', 'LENDING', 'REPAYMENT']),
    personName: z.string().trim().min(1).max(60),
    amount: z
      .string()
      .trim()
      .regex(/^\d{1,15}(\.\d{1,2})?$/),
  }),
])

export type ParseTextInput = z.infer<typeof parseTextSchema>
export type LlmOutput = z.infer<typeof llmOutputSchema>