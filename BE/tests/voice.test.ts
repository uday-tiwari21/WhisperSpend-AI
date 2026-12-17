import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import { app, registerViaApi, resetDatabase } from './helpers.js'

beforeEach(resetDatabase)
afterAll(async () => {
  await prisma.$disconnect()
})

const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

describe('authentication', () => {
  it('is required for the voice endpoint', async () => {
    const res = await request(app).post('/api/voice/parse-transaction').send({ text: 'x' })
    expect(res.status).toBe(401)
  })
})

describe('POST /api/voice/parse-transaction', () => {
  it('parses an itemized Hinglish sentence into a proposal, without saving anything', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app)
      .post('/api/voice/parse-transaction')
      .set(auth(accessToken))
      .send({ text: '2 packet doodh 56, 1 packet maggie 19' })

    expect(res.status).toBe(200)
    expect(res.body.proposal.needsClarification).toBe(false)
    expect(res.body.proposal.type).toBe('EXPENSE')
    expect(res.body.proposal.items).toHaveLength(2)
    expect(res.body.proposal.items[0]).toMatchObject({ name: 'doodh', quantity: '2', lineTotal: '56' })
    expect(res.body.proposal.categoryName).toBe('Groceries')

    // Confirms the parse endpoint itself writes nothing to the database.
    expect(await prisma.transaction.count()).toBe(0)
  })

  it('recognizes income-sounding text', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app)
      .post('/api/voice/parse-transaction')
      .set(auth(accessToken))
      .send({ text: 'received salary 25000' })

    expect(res.body.proposal.type).toBe('INCOME')
    expect(res.body.proposal.categoryName).toBe('Salary')
  })

  it('asks for clarification instead of guessing when no amount can be found', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app)
      .post('/api/voice/parse-transaction')
      .set(auth(accessToken))
      .send({ text: 'hello how are you' })

    expect(res.status).toBe(200)
    expect(res.body.proposal.needsClarification).toBe(true)
    expect(typeof res.body.proposal.reason).toBe('string')
  })

  it('the returned proposal can be confirmed via the real create-transaction endpoint', async () => {
    const { accessToken } = await registerViaApi()
    const accountRes = await request(app)
      .post('/api/accounts')
      .set(auth(accessToken))
      .send({ name: 'Wallet', type: 'WALLET', openingBalance: '0' })
    const accountId = accountRes.body.account.id as string

    const parsed = await request(app)
      .post('/api/voice/parse-transaction')
      .set(auth(accessToken))
      .send({ text: '2 packet doodh 56, 1 packet maggie 19' })

    const confirm = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({
        type: parsed.body.proposal.type,
        accountId,
        categoryName: parsed.body.proposal.categoryName,
        items: parsed.body.proposal.items,
      })

    expect(confirm.status).toBe(201)
    expect(confirm.body.transaction.amount).toBe('75.00')
  })
    it('recognizes borrowing from a named person as a debt, not income', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app)
      .post('/api/voice/parse-transaction')
      .set(auth(accessToken))
      .send({ text: 'I borrowed 500 rupees from Rahul' })

    expect(res.body.proposal.kind).toBe('debt')
    expect(res.body.proposal.type).toBe('BORROWING')
    expect(res.body.proposal.personName).toBe('Rahul')
    expect(res.body.proposal.amount).toBe('500')
  })

  it('recognizes lending to a named person as a debt, not an expense', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app)
      .post('/api/voice/parse-transaction')
      .set(auth(accessToken))
      .send({ text: 'I lent Amit 2000' })

    expect(res.body.proposal.kind).toBe('debt')
    expect(res.body.proposal.type).toBe('LENDING')
    expect(res.body.proposal.personName).toBe('Amit')
  })

  it('recognizes a repayment mention', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app)
      .post('/api/voice/parse-transaction')
      .set(auth(accessToken))
      .send({ text: 'Amit returned 500' })

    expect(res.body.proposal.kind).toBe('debt')
    expect(res.body.proposal.type).toBe('REPAYMENT')
    expect(res.body.proposal.personName).toBe('Amit')
    expect(res.body.proposal.amount).toBe('500')
  })
})