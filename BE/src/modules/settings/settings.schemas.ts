import { z } from 'zod'
export const updateSettingsSchema = z.object({
  currency: z.string().length(3).optional(),
  timezone: z.string().min(1).optional(),
  dateFormat: z.string().min(1).optional(),
  language: z.string().min(1).optional(),
  monthlyBudget: z.string().regex(/^\d{1,15}(\.\d{1,2})?$/).optional(),
})
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>