import { z } from 'zod'

export interface Option {
  value: string
  label: string
}

export const currencyOptions: Option[] = [
  { value: 'INR', label: 'Indian Rupee (₹)' },
  { value: 'USD', label: 'US Dollar ($)' },
  { value: 'EUR', label: 'Euro (€)' },
  { value: 'GBP', label: 'British Pound (£)' },
  { value: 'AED', label: 'UAE Dirham (AED)' },
]

export const timezoneOptions: Option[] = [
  { value: 'Asia/Kolkata', label: 'India (Asia/Kolkata)' },
  { value: 'Asia/Dubai', label: 'Dubai (Asia/Dubai)' },
  { value: 'Asia/Singapore', label: 'Singapore (Asia/Singapore)' },
  { value: 'Europe/London', label: 'London (Europe/London)' },
  { value: 'America/New_York', label: 'New York (America/New_York)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (America/Los_Angeles)' },
  { value: 'Australia/Sydney', label: 'Sydney (Australia/Sydney)' },
]

export const dateFormatOptions: Option[] = [
  { value: 'DD-MM-YYYY', label: 'DD-MM-YYYY' },
  { value: 'MM-DD-YYYY', label: 'MM-DD-YYYY' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
]

export const languageOptions: Option[] = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi (interface translation planned)' },
]

export const voiceLanguageOptions: Option[] = [
  { value: 'en-IN', label: 'English (India)' },
  { value: 'hi-IN', label: 'Hindi' },
  { value: 'hinglish', label: 'Hinglish (Hindi and English mixed)' },
]

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
})

export const preferencesSchema = z.object({
  currency: z.string().min(1, 'Choose a currency'),
  timezone: z.string().min(1, 'Choose a timezone'),
  dateFormat: z.string().min(1, 'Choose a date format'),
  language: z.string().min(1, 'Choose a language'),
  // Money stays a string: it is never converted to a floating-point number.
  monthlyBudget: z
    .string()
    .trim()
    .regex(/^(\d{1,12}(\.\d{1,2})?)?$/, 'Enter an amount such as 25000 or 25000.50')
    .refine((v) => v === '' || /[1-9]/.test(v), 'Budget must be greater than zero'),
})

export type ProfileValues = z.infer<typeof profileSchema>
export type PreferencesValues = z.infer<typeof preferencesSchema>