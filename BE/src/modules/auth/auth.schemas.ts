import { z } from 'zod'

// Emails are trimmed and lowercased here, because the database requires lowercase.
const email = z
  .string()
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(254, 'Email is too long')

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(100, 'Name is too long'),
  email,
  password: z.string().min(8, 'Use at least 8 characters').max(128, 'Password is too long'),
})

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
})
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required').max(128, 'Password is too long'),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>

export const forgotPasswordSchema = z.object({ email })

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(8, 'Use at least 8 characters').max(128, 'Password is too long'),
})