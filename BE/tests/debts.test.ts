import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import { app, registerViaApi, resetDatabase } from './helpers.js'

beforeEach(resetDatabase)
afterAll(async () => {
  await prisma.$disconnect()
})

const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

async function account(token: string, openingBalance = '1000') {
  const res = await request(app)
    .post('/api/accounts')
    .set(auth(token))
    .send({ name: 'Wallet', type: 'WALLET', openingBalance })
  return res.body.account.id as string
}

async function accountBalance(token: string, accountId: string) {
  const res = await request(app).get(`/api/accounts/${accountId}`).set(auth(token))
  return res.body.account.balance as string
}

describe('DELETE /api/debts/:id', () => {
  it('deletes a debt with no repayments and reverses the account effect', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '1000')
    const created = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '500', personName: 'Rahul' })

    const res = await request(app).delete(`/api/debts/${created.body.debt.id}`).set(auth(accessToken))

    expect(res.status).toBe(204)
    expect(await accountBalance(accessToken, accountId)).toBe('1000.00')
  })

  it('refuses to delete a debt that already has a repayment', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '1000')
    const created = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '500', personName: 'Rahul' })
    await request(app).post(`/api/debts/${created.body.debt.id}/repayments`).set(auth(accessToken)).send({ accountId, amount: '100' })

    const res = await request(app).delete(`/api/debts/${created.body.debt.id}`).set(auth(accessToken))

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('DEBT_HAS_REPAYMENTS')
  })
})

describe('GET /api/debts/summary', () => {
  it('computes lifetime totals, unaffected by repayments to total borrowed/lent', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '5000')

    const debt1 = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '1000', personName: 'Rahul' })
    await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'OWED_TO_ME', accountId, amount: '2000', personName: 'Amit' })
    await request(app).post(`/api/debts/${debt1.body.debt.id}/repayments`).set(auth(accessToken)).send({ accountId, amount: '400' })

    const res = await request(app).get('/api/debts/summary').set(auth(accessToken))

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      totalBorrowed: '1000.00', // the original principal, not reduced by repayment
      totalLent: '2000.00',
      outstandingLiabilities: '600.00', // 1000 - 400 repaid
      outstandingReceivables: '2000.00',
    })
  })

  it('shows all zeros for a user with no debts', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app).get('/api/debts/summary').set(auth(accessToken))

    expect(res.body).toMatchObject({
      totalBorrowed: '0.00',
      totalLent: '0.00',
      outstandingLiabilities: '0.00',
      outstandingReceivables: '0.00',
    })
  })
})

describe('authentication', () => {
  it('is required for the debts endpoints', async () => {
    expect((await request(app).get('/api/debts')).status).toBe(401)
    expect((await request(app).post('/api/debts').send({})).status).toBe(401)
  })
})

describe('POST /api/debts — borrowing', () => {
  it('records a borrow: increases cash balance, never counted as income', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '1000')

    const res = await request(app)
      .post('/api/debts')
      .set(auth(accessToken))
      .send({ direction: 'I_OWE', accountId, amount: '5000', personName: 'Rahul' })

    expect(res.status).toBe(201)
    expect(res.body.debt).toMatchObject({
      direction: 'I_OWE',
      person: { name: 'Rahul' },
      outstandingAmount: '5000.00',
      settled: false,
    })
    expect(await accountBalance(accessToken, accountId)).toBe('6000.00')

    // Never classified as ordinary income.
    const summary = await request(app).get('/api/analytics/summary?range=thisYear').set(auth(accessToken))
    expect(summary.body.totalIncome).toBe('0.00')
  })

  it('reuses an existing person, matching case-insensitively', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '1000')

    await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '100', personName: 'Rahul' })
    const second = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '200', personName: 'rahul' })

    expect(second.body.debt.person.name).toBe('Rahul')
    expect(await prisma.person.count()).toBe(1)
  })
})

describe('POST /api/debts — lending', () => {
  it('records a lend: decreases cash balance, never counted as an expense', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '1000')

    const res = await request(app)
      .post('/api/debts')
      .set(auth(accessToken))
      .send({ direction: 'OWED_TO_ME', accountId, amount: '2000', personName: 'Amit' })

    expect(res.status).toBe(201)
    expect(res.body.debt.outstandingAmount).toBe('2000.00')
    expect(await accountBalance(accessToken, accountId)).toBe('-1000.00')

    const summary = await request(app).get('/api/analytics/summary?range=thisYear').set(auth(accessToken))
    expect(summary.body.totalExpenses).toBe('0.00')
  })
})

describe('POST /api/debts/:id/repayments', () => {
  it('a partial repayment reduces the outstanding amount, not the full debt', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '1000')
    const created = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '5000', personName: 'Rahul' })

    const res = await request(app)
      .post(`/api/debts/${created.body.debt.id}/repayments`)
      .set(auth(accessToken))
      .send({ accountId, amount: '1000' })

    expect(res.status).toBe(200)
    expect(res.body.debt.outstandingAmount).toBe('4000.00')
    expect(res.body.debt.settled).toBe(false)
    expect(await accountBalance(accessToken, accountId)).toBe('5000.00') // 1000 + 5000 borrowed - 1000 repaid

    const summary = await request(app).get('/api/analytics/summary?range=thisYear').set(auth(accessToken))
    expect(summary.body.totalExpenses).toBe('0.00') // repayment is not an ordinary expense
  })

  it('a full repayment settles the debt', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '1000')
    const created = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'OWED_TO_ME', accountId, amount: '2000', personName: 'Amit' })

    const res = await request(app)
      .post(`/api/debts/${created.body.debt.id}/repayments`)
      .set(auth(accessToken))
      .send({ accountId, amount: '2000' })

    expect(res.body.debt.outstandingAmount).toBe('0.00')
    expect(res.body.debt.settled).toBe(true)
    expect(await accountBalance(accessToken, accountId)).toBe('1000.00') // back to where it started
  })

  it('rejects a repayment larger than the outstanding amount', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '1000')
    const created = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '500', personName: 'Rahul' })

    const res = await request(app)
      .post(`/api/debts/${created.body.debt.id}/repayments`)
      .set(auth(accessToken))
      .send({ accountId, amount: '600' })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('REPAYMENT_EXCEEDS_OUTSTANDING')
  })

  it('rejects a repayment on an already-settled debt', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '1000')
    const created = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '500', personName: 'Rahul' })
    await request(app).post(`/api/debts/${created.body.debt.id}/repayments`).set(auth(accessToken)).send({ accountId, amount: '500' })

    const res = await request(app)
      .post(`/api/debts/${created.body.debt.id}/repayments`)
      .set(auth(accessToken))
      .send({ accountId, amount: '1' })

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('DEBT_ALREADY_SETTLED')
  })

  it('supports multiple separate debts with the same person, tracked independently', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '2000')

    const first = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '1000', personName: 'Rahul' })
    const second = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '500', personName: 'Rahul' })

    await request(app).post(`/api/debts/${first.body.debt.id}/repayments`).set(auth(accessToken)).send({ accountId, amount: '1000' })

    const firstView = await request(app).get(`/api/debts/${first.body.debt.id}`).set(auth(accessToken))
    const secondView = await request(app).get(`/api/debts/${second.body.debt.id}`).set(auth(accessToken))

    expect(firstView.body.debt.settled).toBe(true)
    expect(secondView.body.debt.outstandingAmount).toBe('500.00') // untouched
  })
})

describe('GET /api/debts', () => {
  it('hides settled debts by default, and can include them', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '2000')
    const settled = await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '100', personName: 'Rahul' })
    await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'OWED_TO_ME', accountId, amount: '200', personName: 'Amit' })
    await request(app).post(`/api/debts/${settled.body.debt.id}/repayments`).set(auth(accessToken)).send({ accountId, amount: '100' })

    const activeOnly = await request(app).get('/api/debts').set(auth(accessToken))
    const all = await request(app).get('/api/debts?includeSettled=true').set(auth(accessToken))

    expect(activeOnly.body.debts).toHaveLength(1)
    expect(all.body.debts).toHaveLength(2)
  })

  it('filters by direction', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken, '2000')
    await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '100', personName: 'Rahul' })
    await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'OWED_TO_ME', accountId, amount: '200', personName: 'Amit' })

    const res = await request(app).get('/api/debts?direction=OWED_TO_ME').set(auth(accessToken))

    expect(res.body.debts).toHaveLength(1)
    expect(res.body.debts[0].person.name).toBe('Amit')
  })
})

describe('isolation between users', () => {
  it('answers 404 for another user\'s debt', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob' })
    const aliceAccount = await account(alice.accessToken, '1000')
    const created = await request(app).post('/api/debts').set(auth(alice.accessToken)).send({ direction: 'I_OWE', accountId: aliceAccount, amount: '100', personName: 'Rahul' })

    const res = await request(app).get(`/api/debts/${created.body.debt.id}`).set(auth(bob.accessToken))

    expect(res.status).toBe(404)
  })

  it('refuses an account belonging to someone else', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob' })
    const bobAccount = await account(bob.accessToken, '1000')

    const res = await request(app)
      .post('/api/debts')
      .set(auth(alice.accessToken))
      .send({ direction: 'I_OWE', accountId: bobAccount, amount: '100', personName: 'Rahul' })

    expect(res.status).toBe(404)
  })
})