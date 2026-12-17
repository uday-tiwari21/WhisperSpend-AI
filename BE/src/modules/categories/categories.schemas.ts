import { z } from 'zod'

// Trimmed, with repeated spaces collapsed.
const name = z
  .string()
  .trim()
  .min(1, 'Enter a category name')
  .max(50, 'Name is too long')
  .transform((value) => value.replace(/\s+/g, ' '))

export const createCategorySchema = z.object({
  name,
  kind: z.enum(['EXPENSE', 'INCOME']),
})

export const updateCategorySchema = z
  .object({
    name: name.optional(),
    archived: z.boolean().optional(),
  })
  .refine((value) => value.name !== undefined || value.archived !== undefined, {
    message: 'Nothing to update',
  })

export type CreateCategoryInput = z.infer<typeof createCategorySchema>
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>