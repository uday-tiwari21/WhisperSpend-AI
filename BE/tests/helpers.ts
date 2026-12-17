import request from 'supertest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/database/prisma.js'

// The app itself, without opening a network port. Supertest calls it directly.
export const app = createApp()

export const validUser = {
  fullName: 'Test User',
  email: 'test.user@example.com',
  password: 'CorrectHorse123',
}

// The header our frontend always sends on cookie-based requests.
export const csrfHeaders = { 'X-Requested-With': 'spendwise-web' }

// Empties the test database. Only safe because setup.ts refuses any other database.
export async function resetDatabase(): Promise<void> {
  await prisma.user.deleteMany() // settings and sessions go too (cascade)
}

// Pulls the refresh token out of the Set-Cookie header of a response.
export function refreshTokenFrom(res: { headers: Record<string, unknown> }): string {
  const cookies = ([] as string[]).concat((res.headers['set-cookie'] as string[] | undefined) ?? [])
  const line = cookies.find((c) => c.startsWith('refresh_token='))
  if (!line) throw new Error('No refresh cookie was set')
  return line.split(';')[0].slice('refresh_token='.length)
}

type AuthResult = {
  user: { id: string; email: string; fullName: string }
  accessToken: string
  refreshToken: string
}

// Creates an account through the real API.
export async function registerViaApi(overrides: Partial<typeof validUser> = {}): Promise<AuthResult> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ ...validUser, ...overrides })

  if (res.status !== 201) {
    throw new Error(`Test setup failed: register returned status ${res.status}`)
  }
  return { ...res.body, refreshToken: refreshTokenFrom(res) }
}

// Logs in through the real API, which starts a new session.
export async function loginViaApi(email = validUser.email, password = validUser.password): Promise<AuthResult> {
  const res = await request(app).post('/api/auth/login').send({ email, password })

  if (res.status !== 200) {
    throw new Error(`Test setup failed: login returned status ${res.status}`)
  }
  return { ...res.body, refreshToken: refreshTokenFrom(res) }
}