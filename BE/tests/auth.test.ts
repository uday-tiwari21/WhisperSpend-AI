import { SignJWT } from 'jose'
import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import { app, registerViaApi, resetDatabase, validUser } from './helpers.js'

beforeEach(resetDatabase)

afterAll(async () => {
  await prisma.$disconnect()
})

// Builds a token like the real one, so we can test expired and forged tokens.
async function makeToken(userId: string, secret: string, secondsUntilExpiry: number) {
  const now = Math.floor(Date.now() / 1000)
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer('spendwise-api')
    .setIssuedAt(now - 3600)
    .setExpirationTime(now + secondsUntilExpiry)
    .sign(new TextEncoder().encode(secret))
}

describe('POST /api/auth/register', () => {
  it('creates an account, lowercases the email and returns an access token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'Test.User@Example.COM' })

    expect(res.status).toBe(201)
    expect(res.body.user.email).toBe('test.user@example.com')
    expect(typeof res.body.accessToken).toBe('string')
    expect(res.body.user).not.toHaveProperty('passwordHash')
  })

  it('creates the default settings together with the user', async () => {
    await registerViaApi()

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: validUser.email },
      include: { settings: true },
    })

    expect(user.settings).toMatchObject({
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      dateFormat: 'DD-MM-YYYY',
      language: 'en',
      monthlyBudget: null,
    })
  })

  it('never stores the plain password', async () => {
    await registerViaApi()

    const row = await prisma.user.findUniqueOrThrow({ where: { email: validUser.email } })

    expect(row.passwordHash).toMatch(/^\$argon2id\$/)
    expect(row.passwordHash).not.toContain(validUser.password)
  })

  it('rejects a second account with the same email, whatever its letter case', async () => {
    await registerViaApi()

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'TEST.USER@example.com' })

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('EMAIL_TAKEN')
    expect(await prisma.user.count()).toBe(1)
  })

  it('rejects invalid input, names the faulty fields and saves nothing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'A', email: 'not-an-email', password: 'qz7' })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')

    const fields = res.body.error.details.map((d: { field: string }) => d.field)
    expect(fields).toEqual(expect.arrayContaining(['fullName', 'email', 'password']))
    expect(await prisma.user.count()).toBe(0)
  })

  it('does not echo the submitted password back in an error', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'A B', email: 'a@example.com', password: 'qz7' })

    expect(res.status).toBe(400)
    expect(JSON.stringify(res.body)).not.toContain('qz7')
  })
})

describe('POST /api/auth/login', () => {
  it('logs in with the right password, even if the email is typed in another case', async () => {
    await registerViaApi()

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'TEST.USER@example.com', password: validUser.password })

    expect(res.status).toBe(200)
    expect(res.body.user.email).toBe(validUser.email)
    expect(typeof res.body.accessToken).toBe('string')
  })

  it('rejects a wrong password', async () => {
    await registerViaApi()

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'WrongPassword1' })

    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS')
  })

  it('gives the identical answer for an unknown email and a wrong password', async () => {
    await registerViaApi()

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'WrongPassword1' })
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'WrongPassword1' })

    expect(unknownEmail.status).toBe(401)
    expect(unknownEmail.body).toEqual(wrongPassword.body)
  })
})

describe('GET /api/auth/me', () => {
  it('requires a token', async () => {
    const res = await request(app).get('/api/auth/me')

    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('UNAUTHENTICATED')
  })

  it('returns the profile and default settings for a valid token', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${accessToken}`)

    expect(res.status).toBe(200)
    expect(res.body.user.email).toBe(validUser.email)
    expect(res.body.user.emailVerified).toBe(false)
    expect(res.body.user.settings).toMatchObject({ currency: 'INR', monthlyBudget: null })
  })

  it('rejects a garbage token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token')

    expect(res.status).toBe(401)
  })

  it('rejects an expired token', async () => {
    const { user } = await registerViaApi()
    const expired = await makeToken(user.id, process.env.JWT_ACCESS_SECRET!, -60)

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`)

    expect(res.status).toBe(401)
  })

  it('rejects a token signed with a different secret', async () => {
    const { user } = await registerViaApi()
    const forged = await makeToken(user.id, 'a-completely-different-secret-value-0123456789', 600)

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`)

    expect(res.status).toBe(401)
  })

  it('rejects a valid token whose account has been deleted', async () => {
    const { user, accessToken } = await registerViaApi()
    await prisma.user.delete({ where: { id: user.id } })

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${accessToken}`)

    expect(res.status).toBe(401)
  })

  it('lets each user see only their own profile', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice Example' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob Example' })

    const aliceView = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${alice.accessToken}`)
    const bobView = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${bob.accessToken}`)

    expect(aliceView.body.user.email).toBe('alice@example.com')
    expect(bobView.body.user.email).toBe('bob@example.com')
    expect(JSON.stringify(aliceView.body)).not.toContain('bob@example.com')
  })
})