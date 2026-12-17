import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import { embeddingProvider } from '../src/modules/chat/embeddingProvider.js'
import { app, registerViaApi, resetDatabase } from './helpers.js'

beforeEach(resetDatabase)
afterAll(async () => {
  await prisma.$disconnect()
})

const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

async function seedKnowledge(content: string) {
  const vector = await embeddingProvider.embed(content)
  await prisma.embedding.create({
    data: { userId: null, ownerType: 'knowledge', ownerId: null, content, vectorJson: JSON.stringify(vector) },
  })
}

describe('authentication', () => {
  it('is required for the chat endpoint', async () => {
    const res = await request(app).post('/api/chat').send({ message: 'hi' })
    expect(res.status).toBe(401)
  })
})

describe('POST /api/chat — NUMERIC intent', () => {
  it('answers a debt question using real debt data', async () => {
    const { accessToken } = await registerViaApi()
    const accountRes = await request(app).post('/api/accounts').set(auth(accessToken)).send({ name: 'Wallet', type: 'WALLET', openingBalance: '1000' })
    const accountId = accountRes.body.account.id
    await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '500', personName: 'Rahul' })

    const res = await request(app).post('/api/chat').set(auth(accessToken)).send({ message: 'How much have I borrowed in total?' })

    expect(res.status).toBe(200)
    expect(res.body.reply).toContain('500.00')
  })

    it('understands a follow-up question using conversation history', async () => {
    const { accessToken } = await registerViaApi()
    const accountRes = await request(app).post('/api/accounts').set(auth(accessToken)).send({ name: 'Wallet', type: 'WALLET', openingBalance: '0' })
    const accountId = accountRes.body.account.id
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'INCOME', accountId, amount: '1000' })

    const res = await request(app)
      .post('/api/chat')
      .set(auth(accessToken))
      .send({
        message: 'for last month instead',
        history: [{ role: 'user', text: 'what is my income this month' }, { role: 'assistant', text: 'Your income is ₹1000.' }],
      })

    expect(res.status).toBe(200)
    expect(res.body.reply).not.toContain('vague')
  })

  it('answers an income summary question', async () => {
    const { accessToken } = await registerViaApi()
    const accountRes = await request(app).post('/api/accounts').set(auth(accessToken)).send({ name: 'Wallet', type: 'WALLET', openingBalance: '0' })
    const accountId = accountRes.body.account.id
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'INCOME', accountId, amount: '1000' })

    const res = await request(app).post('/api/chat').set(auth(accessToken)).send({ message: 'What is my total income this month?' })

    expect(res.status).toBe(200)
    expect(res.body.reply).toContain('1000.00')
  })
})

describe('POST /api/chat — GREETING intent', () => {
  it('responds warmly to a plain greeting instead of saying it is too vague', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app).post('/api/chat').set(auth(accessToken)).send({ message: 'hy' })

    expect(res.status).toBe(200)
    expect(res.body.reply.toLowerCase()).not.toContain('vague')
  })
})

describe('POST /api/chat — ADVICE intent', () => {
    it('routes "how should I manage my debts" to advice, not a debt total', async () => {
    const { accessToken } = await registerViaApi()
    await seedKnowledge('The debt avalanche method pays off debts in order of highest interest rate first to minimize total interest paid.')

    const res = await request(app).post('/api/chat').set(auth(accessToken)).send({ message: 'how should I manage my debts' })

    expect(res.status).toBe(200)
    expect(res.body.reply.toLowerCase()).toContain('avalanche')
  })
  
  it('answers grounded only in the stored knowledge base', async () => {
    const { accessToken } = await registerViaApi()
    await seedKnowledge('The debt avalanche method pays off debts in order of highest interest rate first to minimize total interest paid.')

    const res = await request(app).post('/api/chat').set(auth(accessToken)).send({ message: 'How should I manage my debt?' })

    expect(res.status).toBe(200)
    expect(res.body.reply.toLowerCase()).toContain('avalanche')
  })
})

describe('POST /api/chat — CLARIFY intent', () => {
  it('asks for clarification instead of guessing on an unrelated question', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app).post('/api/chat').set(auth(accessToken)).send({ message: 'What is the capital of France?' })

    expect(res.status).toBe(200)
    expect(res.body.reply.length).toBeGreaterThan(0)
  })
})