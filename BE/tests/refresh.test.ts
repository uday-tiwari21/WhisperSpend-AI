import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import {
  app,
  csrfHeaders,
  loginViaApi,
  refreshTokenFrom,
  registerViaApi,
  resetDatabase,
  validUser,
} from './helpers.js'

beforeEach(resetDatabase)

afterAll(async () => {
  await prisma.$disconnect()
})

function refresh(token?: string) {
  const req = request(app).post('/api/auth/refresh').set(csrfHeaders)
  return token ? req.set('Cookie', `refresh_token=${token}`) : req
}

function logout(token: string) {
  return request(app).post('/api/auth/logout').set(csrfHeaders).set('Cookie', `refresh_token=${token}`)
}

describe('the refresh cookie', () => {
  it('is HttpOnly, limited to the auth routes, and kept out of the response body', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser)
    const token = refreshTokenFrom(res)
    const cookie = (res.headers['set-cookie'] as string[]).find((c) => c.startsWith('refresh_token='))!

    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('Path=/api/auth')
    expect(cookie).toContain('SameSite=Lax')
    expect(JSON.stringify(res.body)).not.toContain(token)
  })

  it('is stored in the database only as a hash', async () => {
    const { refreshToken } = await registerViaApi()

    const rows = await prisma.refreshToken.findMany()

    expect(rows).toHaveLength(1)
    expect(rows[0].tokenHash).not.toBe(refreshToken)
    expect(rows[0].tokenHash).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe('POST /api/auth/refresh', () => {
  it('issues a new access token and rotates the refresh token', async () => {
    const { refreshToken } = await registerViaApi()

    const res = await refresh(refreshToken)

    expect(res.status).toBe(200)
    const newToken = refreshTokenFrom(res)
    expect(newToken).not.toBe(refreshToken)

    const rows = await prisma.refreshToken.findMany({ orderBy: { createdAt: 'asc' } })
    expect(rows).toHaveLength(2)
    expect(rows[0].revokedAt).not.toBeNull() // the old one is used up
    expect(rows[1].revokedAt).toBeNull() // the new one is live
    expect(rows[0].familyId).toBe(rows[1].familyId) // same session

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${res.body.accessToken}`)
    expect(me.status).toBe(200)
  })

  it('requires the CSRF header and leaves the token untouched when it is missing', async () => {
    const { refreshToken } = await registerViaApi()

    const res = await request(app).post('/api/auth/refresh').set('Cookie', `refresh_token=${refreshToken}`)

    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('CSRF_REJECTED')
    const rows = await prisma.refreshToken.findMany()
    expect(rows[0].revokedAt).toBeNull()
  })

  it('rejects a request that comes from another website', async () => {
    const { refreshToken } = await registerViaApi()

    const res = await refresh(refreshToken).set('Origin', 'http://evil.example')

    expect(res.status).toBe(403)
  })

  it('rejects a request with no cookie', async () => {
    const res = await refresh()

    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('INVALID_REFRESH_TOKEN')
  })

  it('rejects a made-up token', async () => {
    const res = await refresh('this-token-was-never-issued')

    expect(res.status).toBe(401)
  })

  it('rejects an expired token', async () => {
    const { refreshToken } = await registerViaApi()
    await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } })

    const res = await refresh(refreshToken)

    expect(res.status).toBe(401)
  })

  it('detects reuse of an old token and ends the whole session', async () => {
    const { refreshToken: first } = await registerViaApi()
    const rotated = await refresh(first)
    const second = refreshTokenFrom(rotated)

    // Pretend the first token was used a minute ago, so this is not a simple race.
    await prisma.refreshToken.updateMany({
      where: { revokedAt: { not: null } },
      data: { revokedAt: new Date(Date.now() - 60_000) },
    })

    const replay = await refresh(first)
    expect(replay.status).toBe(401)

    // The legitimate newer token is now dead too.
    const afterwards = await refresh(second)
    expect(afterwards.status).toBe(401)
    const live = await prisma.refreshToken.count({ where: { revokedAt: null } })
    expect(live).toBe(0)
  })

  it('treats a second use right after rotation as a race, not as theft', async () => {
    const { refreshToken: first } = await registerViaApi()
    const rotated = await refresh(first)
    const second = refreshTokenFrom(rotated)

    const raced = await refresh(first) // arrives a moment later (for example, a second tab)
    expect(raced.status).toBe(401)

    const stillWorks = await refresh(second)
    expect(stillWorks.status).toBe(200)
  })
})

describe('POST /api/auth/logout', () => {
  it('ends the session and clears the cookie', async () => {
    const { refreshToken } = await registerViaApi()

    const res = await logout(refreshToken)

    expect(res.status).toBe(204)
    expect((res.headers['set-cookie'] as string[]).join(';')).toContain('refresh_token=;')
    expect((await refresh(refreshToken)).status).toBe(401)
  })

  it('succeeds quietly when there is no session', async () => {
    const res = await request(app).post('/api/auth/logout').set(csrfHeaders)

    expect(res.status).toBe(204)
  })

  it('requires the CSRF header', async () => {
    const { refreshToken } = await registerViaApi()

    const res = await request(app).post('/api/auth/logout').set('Cookie', `refresh_token=${refreshToken}`)

    expect(res.status).toBe(403)
    expect((await refresh(refreshToken)).status).toBe(200) // the session is still alive
  })
})

describe('POST /api/auth/logout-all', () => {
  it('ends every session of the user', async () => {
    const phone = await registerViaApi()
    const laptop = await loginViaApi()

    const res = await request(app)
      .post('/api/auth/logout-all')
      .set('Authorization', `Bearer ${laptop.accessToken}`)

    expect(res.status).toBe(204)
    expect((await refresh(phone.refreshToken)).status).toBe(401)
    expect((await refresh(laptop.refreshToken)).status).toBe(401)
  })

  it('requires a valid access token', async () => {
    const res = await request(app).post('/api/auth/logout-all')

    expect(res.status).toBe(401)
  })

  it('does not touch other users sessions', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice Example' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob Example' })

    await request(app).post('/api/auth/logout-all').set('Authorization', `Bearer ${alice.accessToken}`)

    expect((await refresh(alice.refreshToken)).status).toBe(401)
    expect((await refresh(bob.refreshToken)).status).toBe(200)
  })
})