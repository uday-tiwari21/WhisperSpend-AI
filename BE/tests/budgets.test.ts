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
  const res = await request(app).post('/api/accounts').set(auth(token)).send({ name: 'Wallet', type: 'WALLET', openingBalance: '0' })
  return res.body.account.id as string
}
async function categoryId(token: string, kind: 'EXPENSE' | 'INCOME', name: string) {
  const res = await request(app).get(`/api/categories?kind=${kind}`).set(auth(token))
  return (res.body.categories as { id: string; name: string }[]).find((c) => c.name === name)!.id
}

describe('authentication', () => {
  it('is required for the budgets endpoints', async () => {
    expect((await request(app).get('/api/budgets')).status).toBe(401)
    expect((await request(app).put('/api/budgets').send({})).status).toBe(401)
  })
})

describe('PUT /api/budgets', () => {
  it('creates a budget for the current month by default', async () => {
    const { accessToken } = await registerViaApi()
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')

    const res = await request(app).put('/api/budgets').set(auth(accessToken)).send({ categoryId: groceries, amount: '5000' })

    expect(res.status).toBe(200)
    expect(res.body.budget).toMatchObject({
      category: { name: 'Groceries' },
      budgetedAmount: '5000.00',
      spentAmount: '0.00',
      remainingAmount: '5000.00',
      utilizationPercent: 0,
      exceeded: false,
    })
  })

  it('updates the amount instead of creating a duplicate when set again for the same month', async () => {
    const { accessToken } = await registerViaApi()
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')

    await request(app).put('/api/budgets').set(auth(accessToken)).send({ categoryId: groceries, amount: '5000' })
    const res = await request(app).put('/api/budgets').set(auth(accessToken)).send({ categoryId: groceries, amount: '6000' })

    expect(res.body.budget.budgetedAmount).toBe('6000.00')
    expect(await prisma.budget.count()).toBe(1)
  })

  it('refuses a category that is not an expense category', async () => {
    const { accessToken } = await registerViaApi()
    const salary = await categoryId(accessToken, 'INCOME', 'Salary')

    const res = await request(app).put('/api/budgets').set(auth(accessToken)).send({ categoryId: salary, amount: '1000' })

    expect(res.status).toBe(404)
  })
})

describe('GET /api/budgets — utilization tracking', () => {
  it('reflects real spending: 80% utilized, not yet exceeded', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken)
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')
    await request(app).put('/api/budgets').set(auth(accessToken)).send({ categoryId: groceries, amount: '5000' })
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, categoryId: groceries, amount: '4000' })

    const res = await request(app).get('/api/budgets').set(auth(accessToken))

    const budget = res.body.budgets[0]
    expect(budget).toMatchObject({ spentAmount: '4000.00', remainingAmount: '1000.00', utilizationPercent: 80, exceeded: false })
  })

  it('flags a budget as exceeded once spending passes it', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken)
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')
    await request(app).put('/api/budgets').set(auth(accessToken)).send({ categoryId: groceries, amount: '5000' })
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, categoryId: groceries, amount: '6000' })

    const res = await request(app).get('/api/budgets').set(auth(accessToken))

    expect(res.body.budgets[0]).toMatchObject({ spentAmount: '6000.00', exceeded: true })
  })

  it('does not count spending in a DIFFERENT category toward this budget', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken)
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')
    const travel = await categoryId(accessToken, 'EXPENSE', 'Travel')
    await request(app).put('/api/budgets').set(auth(accessToken)).send({ categoryId: groceries, amount: '5000' })
    await request(app).post('/api/transactions').set(auth(accessToken)).send({ type: 'EXPENSE', accountId, categoryId: travel, amount: '2000' })

    const res = await request(app).get('/api/budgets').set(auth(accessToken))

    expect(res.body.budgets[0].spentAmount).toBe('0.00')
  })

  it('does not count a borrowing/debt transaction toward any budget', async () => {
    const { accessToken } = await registerViaApi()
    const accountId = await account(accessToken)
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')
    await request(app).put('/api/budgets').set(auth(accessToken)).send({ categoryId: groceries, amount: '5000' })
    await request(app).post('/api/debts').set(auth(accessToken)).send({ direction: 'I_OWE', accountId, amount: '3000', personName: 'Rahul' })

    const res = await request(app).get('/api/budgets').set(auth(accessToken))

    expect(res.body.budgets[0].spentAmount).toBe('0.00')
  })

  it('isolates budgets between users', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob' })
    const aliceGroceries = await categoryId(alice.accessToken, 'EXPENSE', 'Groceries')
    await request(app).put('/api/budgets').set(auth(alice.accessToken)).send({ categoryId: aliceGroceries, amount: '5000' })

    const bobsList = await request(app).get('/api/budgets').set(auth(bob.accessToken))

    expect(bobsList.body.budgets).toHaveLength(0)
  })
})

describe('DELETE /api/budgets/:id', () => {
  it('deletes a budget', async () => {
    const { accessToken } = await registerViaApi()
    const groceries = await categoryId(accessToken, 'EXPENSE', 'Groceries')
    const created = await request(app).put('/api/budgets').set(auth(accessToken)).send({ categoryId: groceries, amount: '5000' })

    const res = await request(app).delete(`/api/budgets/${created.body.budget.id}`).set(auth(accessToken))

    expect(res.status).toBe(204)
    expect(await prisma.budget.count()).toBe(0)
  })

  it('refuses to delete another user\'s budget', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob' })
    const aliceGroceries = await categoryId(alice.accessToken, 'EXPENSE', 'Groceries')
    const created = await request(app).put('/api/budgets').set(auth(alice.accessToken)).send({ categoryId: aliceGroceries, amount: '5000' })

    const res = await request(app).delete(`/api/budgets/${created.body.budget.id}`).set(auth(bob.accessToken))

    expect(res.status).toBe(404)
  })
})