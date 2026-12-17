import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import { app, registerViaApi, resetDatabase } from './helpers.js'

beforeEach(resetDatabase)
afterAll(async () => {
  await prisma.$disconnect()
})

const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

async function account(token: string) {
  const res = await request(app)
    .post('/api/accounts')
    .set(auth(token))
    .send({ name: 'Wallet', type: 'WALLET', openingBalance: '0' })
  return res.body.account.id as string
}
describe('GET /api/analytics/trend', () => {
  it('buckets by day for a short range and separates income from expense', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken)

    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'INCOME', accountId, amount: '1000' })
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, amount: '300' })

    const res = await request(app).get('/api/analytics/trend?range=thisMonth').set(auth(accessToken))

    expect(res.status).toBe(200)
    expect(res.body.granularity).toBe('day')
    expect(res.body.points).toHaveLength(1) // both happened today
    expect(res.body.points[0]).toMatchObject({ income: '1000.00', expense: '300.00' })
  })

  it('returns an empty points array, not an error, when there are no transactions', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app).get('/api/analytics/trend?range=thisMonth').set(auth(accessToken))

    expect(res.status).toBe(200)
    expect(res.body.points).toEqual([])
  })
})
describe('GET /api/analytics/summary', () => {
  it('computes income, expenses, net and savings rate for this month', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken)

    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'INCOME', accountId, amount: '1000' })
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, amount: '300' })

    const res = await request(app).get('/api/analytics/summary?range=thisMonth').set(auth(accessToken))

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ totalIncome: '1000.00', totalExpenses: '300.00', netCashFlow: '700.00' })
    expect(res.body.savingsRate).toBe('70.00')
  })

  it('shows zero figures, not an error, when there are no transactions', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app).get('/api/analytics/summary?range=thisMonth').set(auth(accessToken))

    expect(res.body).toMatchObject({ totalIncome: '0.00', totalExpenses: '0.00', netCashFlow: '0.00' })
    expect(res.body.savingsRate).toBeNull()
  })
})

describe('GET /api/analytics/categories', () => {
  it('groups expenses by category', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken)

    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, amount: '50', categoryName: 'Groceries' })
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, amount: '20', categoryName: 'Groceries' })
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, amount: '30', categoryName: 'Travel' })

    const res = await request(app).get('/api/analytics/categories?range=thisMonth&type=EXPENSE').set(auth(accessToken))

    const groceries = res.body.categories.find((c: { name: string }) => c.name === 'Groceries')
    expect(groceries.total).toBe('70.00')
  })
})

describe('GET /api/analytics/items', () => {
  it('groups items case-insensitively and counts purchases, with coverage', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken)

    await request(app).post('/api/transactions').set(auth(accessToken)).send({
      type: 'EXPENSE', accountId,
      items: [{ name: 'Doodh', quantity: '1', lineTotal: '30' }],
    })
    await request(app).post('/api/transactions').set(auth(accessToken)).send({
      type: 'EXPENSE', accountId,
      items: [{ name: 'doodh', quantity: '2', lineTotal: '56' }],
    })
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, amount: '10' }) // no items

    const res = await request(app).get('/api/analytics/items?range=thisMonth').set(auth(accessToken))

    const doodh = res.body.items.find((i: { name: string }) => i.name.toLowerCase() === 'doodh')
    expect(doodh.totalAmount).toBe('86.00')
    expect(doodh.purchaseCount).toBe(2)
    expect(res.body.coverage).toEqual({ itemized: 2, total: 3 })
  })
})