import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import { app, registerViaApi, resetDatabase } from './helpers.js'

beforeEach(resetDatabase)
afterAll(async () => {
  await prisma.$disconnect()
})

const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

async function createAccount(token: string, openingBalance = '1000') {
  const res = await request(app)
    .post('/api/accounts')
    .set(auth(token))
    .send({ name: 'Wallet', type: 'WALLET', openingBalance })
  return res.body.account.id as string
}

async function categoryId(token: string, kind: 'EXPENSE' | 'INCOME', name: string) {
  const res = await request(app).get(`/api/categories?kind=${kind}`).set(auth(token))
  return (res.body.categories as { id: string; name: string }[]).find((c) => c.name === name)!.id
}

async function accountBalance(token: string, accountId: string) {
  const res = await request(app).get(`/api/accounts/${accountId}`).set(auth(token))
  return res.body.account.balance as string
}
describe('DELETE /api/transactions/:id', () => {
  it('deletes a transaction and reverses its effect on the account balance', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '1000')
    const created = await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, amount: '75' })

    const res = await request(app).delete(`/api/transactions/${created.body.transaction.id}`).set(auth(accessToken))

    expect(res.status).toBe(204)
    expect(await accountBalance(accessToken, accountId)).toBe('1000.00')
    expect(await prisma.transaction.findUnique({ where: { id: created.body.transaction.id } })).toBeNull()
  })

  it('refuses to delete another user\'s transaction', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob' })
    const accountId = await createAccount(alice.accessToken, '1000')
    const created = await request(app).post('/api/transactions').set(auth(alice.accessToken)).send({ type: 'EXPENSE', accountId, amount: '75' })

    const res = await request(app).delete(`/api/transactions/${created.body.transaction.id}`).set(auth(bob.accessToken))

    expect(res.status).toBe(404)
    expect(await prisma.transaction.findUnique({ where: { id: created.body.transaction.id } })).not.toBeNull()
  })
})

describe('authentication', () => {
  it('is required for the transactions endpoints', async () => {
    expect((await request(app).get('/api/transactions')).status).toBe(401)
    expect((await request(app).post('/api/transactions').send({})).status).toBe(401)
  })
})

describe('POST /api/transactions — simple amount', () => {
  it('records an expense and reduces the account balance', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '1000')
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({ type: 'EXPENSE', accountId, categoryId: groceries, amount: '75' })

    expect(res.status).toBe(201)
    expect(res.body.transaction).toMatchObject({
      type: 'EXPENSE',
      amount: '75.00',
      category: { name: 'Groceries' },
    })
    expect(await accountBalance(accessToken, accountId)).toBe('925.00')
  })

  it('records income and increases the account balance', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '0')
    const salary = await categoryId(accessToken, 'INCOME', 'Salary')

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({ type: 'INCOME', accountId, categoryId: salary, amount: '25000' })

    expect(res.status).toBe(201)
    expect(await accountBalance(accessToken, accountId)).toBe('25000.00')
  })

  it('defaults the date to today and accepts a description and payment method', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken)

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({ type: 'EXPENSE', accountId, amount: '20', description: 'Chai', paymentMethod: 'CASH' })

    expect(res.status).toBe(201)
    expect(res.body.transaction.description).toBe('Chai')
    expect(res.body.transaction.paymentMethod).toBe('CASH')
    expect(res.body.transaction.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('rejects a request with neither an amount nor items', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '0')

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({ type: 'EXPENSE', accountId })

    expect(res.status).toBe(400)
  })
})

describe('POST /api/transactions — itemized (voice-style) entries', () => {
  it('stores "2 packet doodh 56, 1 packet maggie 19" as two items totaling 75', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '1000')
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({
        type: 'EXPENSE',
        accountId,
        categoryId: groceries,
        items: [
          { name: 'Doodh', quantity: '2', unit: 'packet', lineTotal: '56' },
          { name: 'Maggie', quantity: '1', unit: 'packet', lineTotal: '19' },
        ],
      })

    expect(res.status).toBe(201)
    expect(res.body.transaction.amount).toBe('75.00')
    expect(res.body.transaction.items).toHaveLength(2)
    expect(res.body.transaction.items[0]).toMatchObject({ name: 'Doodh', quantity: '2.00', lineTotal: '56.00' })
    expect(await accountBalance(accessToken, accountId)).toBe('925.00')
  })

  it('rejects items that do not add up to a separately stated total', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '0')

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({
        type: 'EXPENSE',
        accountId,
        amount: '100',
        items: [{ name: 'Doodh', quantity: '1', lineTotal: '56' }],
      })

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('ITEMS_TOTAL_MISMATCH')
    expect(await prisma.transaction.count()).toBe(0)
  })
})

describe('ownership and validity checks', () => {
  it('refuses an account that belongs to someone else', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob' })
    const bobAccount = await createAccount(bob.accessToken)

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(alice.accessToken))
      .send({ type: 'EXPENSE', accountId: bobAccount, amount: '10' })

    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('ACCOUNT_NOT_FOUND')
  })

  it('refuses a category of the wrong kind (an income category on an expense)', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken)
    const salary = await categoryId(accessToken, 'INCOME', 'Salary')

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({ type: 'EXPENSE', accountId, categoryId: salary, amount: '10' })

    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('CATEGORY_NOT_FOUND')
  })

  it('refuses an archived account', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '0')
    await request(app).patch(`/api/accounts/${accountId}`).set(auth(accessToken)).send({ archived: true })

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({ type: 'EXPENSE', accountId, amount: '10' })

    expect(res.status).toBe(404)
  })
})







describe('idempotency', () => {
  it('returns the same transaction on a retried request with the same key', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '1000')
    const key = 'voice-entry-abc123'
    const body = { type: 'EXPENSE', accountId, amount: '75' }

    const first = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .set('Idempotency-Key', key)
      .send(body)
    const retry = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .set('Idempotency-Key', key)
      .send(body)

    expect(first.status).toBe(201)
    expect(retry.status).toBe(201)
    expect(retry.body.transaction.id).toBe(first.body.transaction.id)
    expect(await prisma.transaction.count()).toBe(2)
    expect(await accountBalance(accessToken, accountId)).toBe('925.00')
  })

  it('creates a separate transaction when no key is sent', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '1000')
    const body = { type: 'EXPENSE', accountId, amount: '75' }

    await request(app).post('/api/transactions').set(auth(accessToken)).send(body)
    await request(app).post('/api/transactions').set(auth(accessToken)).send(body)

    expect(await prisma.transaction.count()).toBe(3)
  })
})

describe('category resolution by name', () => {
  it('creates a new custom category when categoryName has no existing match', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '0')

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({ type: 'EXPENSE', accountId, amount: '40', categoryName: 'Pet care' })

    expect(res.status).toBe(201)
    expect(res.body.transaction.category).toMatchObject({ name: 'Pet care' })

    const stored = await prisma.category.findFirstOrThrow({ where: { name: 'Pet care' } })
    expect(stored.isDefault).toBe(false)
    expect(stored.kind).toBe('EXPENSE')
  })

  it('reuses an existing category, matching case-insensitively', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '0')

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({ type: 'EXPENSE', accountId, amount: '10', categoryName: 'groceries' })

    expect(res.status).toBe(201)
    expect(res.body.transaction.category.name).toBe('Groceries') // existing default, original casing kept

    const matches = await prisma.category.count({ where: { name: { equals: 'groceries', mode: 'insensitive' } } })
    expect(matches).toBe(1) // no duplicate created
  })

  it('rejects sending both categoryId and categoryName', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await createAccount(accessToken, '0')
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')

    const res = await request(app)
      .post('/api/transactions')
      .set(auth(accessToken))
      .send({ type: 'EXPENSE', accountId, amount: '10', categoryId: groceries, categoryName: 'Groceries' })

    expect(res.status).toBe(400)
  })
})

describe('GET /api/transactions and /:id', () => {
  it('lists only your own transactions, filterable by type', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob' })
    const aliceAccount = await createAccount(alice.accessToken, '1000')
    await createAccount(bob.accessToken, '0')

    await request(app).post('/api/transactions').set(auth(alice.accessToken)).send({ type: 'EXPENSE', accountId: aliceAccount, amount: '10' })
    await request(app).post('/api/transactions').set(auth(alice.accessToken)).send({ type: 'INCOME', accountId: aliceAccount, amount: '500' })

    const all = await request(app).get('/api/transactions').set(auth(alice.accessToken))
    const expensesOnly = await request(app).get('/api/transactions?type=EXPENSE').set(auth(alice.accessToken))
    const bobsList = await request(app).get('/api/transactions').set(auth(bob.accessToken))

    expect(all.body.total).toBe(3)
    expect(expensesOnly.body.transactions).toHaveLength(1)
    expect(bobsList.body.total).toBe(0)
  })

  it('answers 404 for another users transaction id', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob' })
    const aliceAccount = await createAccount(alice.accessToken)
    const created = await request(app)
      .post('/api/transactions')
      .set(auth(alice.accessToken))
      .send({ type: 'EXPENSE', accountId: aliceAccount, amount: '10' })

    const res = await request(app).get(`/api/transactions/${created.body.transaction.id}`).set(auth(bob.accessToken))

    expect(res.status).toBe(404)
  })
})