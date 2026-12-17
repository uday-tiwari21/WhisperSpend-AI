import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGIN: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
  AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(20),
  LLM_PROVIDER: z.enum(['stub', 'gemini']).default('stub'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  GEMINI_EMBEDDING_MODEL: z.string().default('gemini-embedding-001'),
  APP_URL: z.string().url().default('http://localhost:5173'),
   GMAIL_USER: z.string().optional(),
  GMAIL_APP_PASSWORD: z.string().optional(),
})

const parsed = envSchema.safeParse(process.env)



if (!parsed.success) {
  console.error('Invalid environment configuration:')
  for (const issue of parsed.error.issues) {
    console.error(` - ${issue.path.join('.')}: ${issue.message}`)
  }
  process.exit(1)
}

// A real key is required only when the gemini provider is actually selected.
if (parsed.data.LLM_PROVIDER === 'gemini' && !parsed.data.GEMINI_API_KEY) {
  console.error('LLM_PROVIDER is "gemini" but GEMINI_API_KEY is not set.')
  process.exit(1)
}

if (parsed.data.NODE_ENV === 'production' && (!parsed.data.GMAIL_USER || !parsed.data.GMAIL_APP_PASSWORD)) {
  console.error('GMAIL_USER and GMAIL_APP_PASSWORD are required in production.')
  process.exit(1)
}

export const env = parsed.data