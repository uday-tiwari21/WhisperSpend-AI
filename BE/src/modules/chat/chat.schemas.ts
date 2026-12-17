import { z } from 'zod'

const historyMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().trim().min(1).max(500),
})

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(500),
  history: z.array(historyMessageSchema).max(8).optional(),
})

export type ChatRequestInput = z.infer<typeof chatRequestSchema>
export type HistoryMessage = z.infer<typeof historyMessageSchema>