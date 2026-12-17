import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import { app, registerViaApi, resetDatabase } from './helpers.js'

beforeEach(resetDatabase)

afterAll(async () => {
  await prisma.$disconnect()
})

const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

function createAccount(token: string, body: Record<string, unknown>) {
  return request(app).post('/api/accounts').set(auth(token)).send(body)
}

describe('authentication', () => {
  it('is required for the accounts endpoints', async () => {
    expect((await request(app).get('/api/accounts')).status).toBe(401)
    expect((await request(app).post('/api/accounts').send({})).status).toBe(401)
  })
})

describe('POST /api/accounts', () => {
  it('creates an account with an opening balance recorded in the ledger', async () => {
    const { accessToken, user } = await registerViaApi()

    const res = await createAccount(accessToken, {
      name: 'HDFC Savings',
      type: 'BANK_SAVINGS',
      openingBalance: '25000.50',
    })

    expect(res.status).toBe(201)
    expect(res.body.account).toMatchObject({
      name: 'HDFC Savings',
      type: 'BANK_SAVINGS',
      currency: 'INR',
      isLiability: false,
      archived: false,
      balance: '25000.50',
    })

    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: { entries: true },
    })
    expect(transactions).toHaveLength(1)
    expect(transactions[0]).toMatchObject({ type: 'OPENING_BALANCE', source: 'SYSTEM', status: 'POSTED' })
    expect(transactions[0].entries).toHaveLength(1)
    expect(transactions[0].entries[0].amount.toFixed(2)).toBe('25000.50')
  })

  it('creates no ledger records for a zero opening balance', async () => {
    const { accessToken } = await registerViaApi()

    const res = await createAccount(accessToken, { name: 'Cash', type: 'CASH' })

    expect(res.status).toBe(201)
    expect(res.body.account.balance).toBe('0.00')
    expect(await prisma.transaction.count()).toBe(0)
    expect(await prisma.ledgerEntry.count()).toBe(0)
  })

  it('treats a credit card opening amount as money owed (a negative balance)', async () => {
    const { accessToken } = await registerViaApi()

    const res = await createAccount(accessToken, {
      name: 'Axis Card',
      type: 'CREDIT_CARD',
      openingBalance: '1500',
    })

    expect(res.body.account).toMatchObject({ isLiability: true, balance: '-1500.00' })
  })

  it('rejects amounts that are negative, too precise, not numeric, or sent as numbers', async () => {
    const { accessToken } = await registerViaApi()

    for (const openingBalance of ['-5', '12.345', 'abc', 100]) {
      const res = await createAccount(accessToken, { name: 'Bad', type: 'CASH', openingBalance })
      expect(res.status).toBe(400)
    }
    expect(await prisma.account.count()).toBe(0)
  })

  it('rejects a blank name and an unknown type', async () => {
    const { accessToken } = await registerViaApi()

    expect((await createAccount(accessToken, { name: '   ', type: 'CASH' })).status).toBe(400)
    expect((await createAccount(accessToken, { name: 'X', type: 'PIGGY_BANK' })).status).toBe(400)
  })

  it('refuses a duplicate name, whatever the letter case, but allows it for another user', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice Example' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob Example' })

    expect((await createAccount(alice.accessToken, { name: 'Cash', type: 'CASH' })).status).toBe(201)

    const duplicate = await createAccount(alice.accessToken, { name: 'cash', type: 'WALLET' })
    expect(duplicate.status).toBe(409)
    expect(duplicate.body.error.code).toBe('ACCOUNT_NAME_TAKEN')

    expect((await createAccount(bob.accessToken, { name: 'Cash', type: 'CASH' })).status).toBe(201)
  })
})

describe('balances', () => {
  it('add up exactly, with no floating-point drift', async () => {
    const { accessToken, user } = await registerViaApi()
    const created = await createAccount(accessToken, { name: 'Wallet', type: 'WALLET', openingBalance: '0.10' })
    const accountId = created.body.account.id as string

    // Pretend another transaction adds 0.20. In plain JavaScript, 0.1 + 0.2 = 0.30000000000000004.
    const transaction = await prisma.transaction.create({
      data: { userId: user.id, type: 'INCOME', transactionDate: new Date('2026-01-01T00:00:00Z') },
    })
    await prisma.ledgerEntry.create({
      data: { transactionId: transaction.id, accountId, userId: user.id, amount: '0.20' },
    })

    const res = await request(app).get(`/api/accounts/${accountId}`).set(auth(accessToken))

    expect(res.body.account.balance).toBe('0.30')
  })
})

describe('GET /api/accounts', () => {
  it('lists only your own accounts, and hides archived ones unless asked', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice Example' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob Example' })
    await createAccount(alice.accessToken, { name: 'Alice Cash', type: 'CASH' })
    const old = await createAccount(alice.accessToken, { name: 'Alice Old', type: 'CASH' })
    await createAccount(bob.accessToken, { name: 'Bob Cash', type: 'CASH' })
    await request(app)
      .patch(`/api/accounts/${old.body.account.id}`)
      .set(auth(alice.accessToken))
      .send({ archived: true })

    const normal = await request(app).get('/api/accounts').set(auth(alice.accessToken))
    const all = await request(app).get('/api/accounts?includeArchived=true').set(auth(alice.accessToken))

    expect(normal.body.accounts.map((a: { name: string }) => a.name)).toEqual(['Alice Cash'])
    expect(all.body.accounts.map((a: { name: string }) => a.name)).toEqual(['Alice Cash', 'Alice Old'])
    expect(JSON.stringify(all.body)).not.toContain('Bob Cash')
  })
})

describe('isolation between users', () => {
  it('answers 404 when you ask for, or change, another user\'s account', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice Example' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob Example' })
    const created = await createAccount(alice.accessToken, { name: 'Alice Cash', type: 'CASH' })
    const id = created.body.account.id as string

    const view = await request(app).get(`/api/accounts/${id}`).set(auth(bob.accessToken))
    const change = await request(app).patch(`/api/accounts/${id}`).set(auth(bob.accessToken)).send({ name: 'Hacked' })

    expect(view.status).toBe(404)
    expect(change.status).toBe(404)
    const stored = await prisma.account.findUniqueOrThrow({ where: { id } })
    expect(stored.name).toBe('Alice Cash')
  })

  it('answers 404 for an id that is not even a valid id', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app).get('/api/accounts/not-an-id').set(auth(accessToken))

    expect(res.status).toBe(404)
  })

  it('is enforced by the database: an entry cannot link one user to another user\'s account', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice Example' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob Example' })
    await createAccount(alice.accessToken, { name: 'Alice Cash', type: 'CASH', openingBalance: '100' })
    const bobAccount = (await createAccount(bob.accessToken, { name: 'Bob Cash', type: 'CASH' })).body.account
    const aliceTransaction = await prisma.transaction.findFirstOrThrow({ where: { userId: alice.user.id } })

    await expect(
      prisma.ledgerEntry.create({
        data: {
          transactionId: aliceTransaction.id,
          accountId: bobAccount.id,
          userId: alice.user.id,
          amount: '10',
        },
      }),
    ).rejects.toThrow()
  })
})

describe('database rules', () => {
  it('refuses a ledger entry with a zero amount', async () => {
    const { accessToken, user } = await registerViaApi()
    const created = await createAccount(accessToken, { name: 'Cash', type: 'CASH', openingBalance: '10' })
    const transaction = await prisma.transaction.findFirstOrThrow({ where: { userId: user.id } })

    await expect(
      prisma.ledgerEntry.create({
        data: { transactionId: transaction.id, accountId: created.body.account.id, userId: user.id, amount: '0' },
      }),
    ).rejects.toThrow()
  })

  it('removes accounts, transactions and entries together when a user is deleted', async () => {
    const { accessToken, user } = await registerViaApi()
    await createAccount(accessToken, { name: 'Cash', type: 'CASH', openingBalance: '10' })

    await prisma.user.delete({ where: { id: user.id } })

    expect(await prisma.account.count()).toBe(0)
    expect(await prisma.transaction.count()).toBe(0)
    expect(await prisma.ledgerEntry.count()).toBe(0)
  })
})

describe('PATCH /api/accounts/:id', () => {
  it('renames an account, and refuses a name that is already taken', async () => {
    const { accessToken } = await registerViaApi()
    const first = await createAccount(accessToken, { name: 'Cash', type: 'CASH' })
    await createAccount(accessToken, { name: 'Wallet', type: 'WALLET' })
    const id = first.body.account.id as string

    const renamed = await request(app).patch(`/api/accounts/${id}`).set(auth(accessToken)).send({ name: '  Pocket   cash ' })
    const clash = await request(app).patch(`/api/accounts/${id}`).set(auth(accessToken)).send({ name: 'wallet' })

    expect(renamed.status).toBe(200)
    expect(renamed.body.account.name).toBe('Pocket cash')
    expect(clash.status).toBe(409)
  })

  it('refuses to archive an account that still holds money', async () => {
    const { accessToken } = await registerViaApi()
    const created = await createAccount(accessToken, { name: 'Savings', type: 'BANK_SAVINGS', openingBalance: '500' })

    const res = await request(app)
      .patch(`/api/accounts/${created.body.account.id}`)
      .set(auth(accessToken))
      .send({ archived: true })

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('ACCOUNT_NOT_EMPTY')
  })

  it('archives an empty account and can restore it', async () => {
    const { accessToken } = await registerViaApi()
    const created = await createAccount(accessToken, { name: 'Cash', type: 'CASH' })
    const id = created.body.account.id as string

    const archived = await request(app).patch(`/api/accounts/${id}`).set(auth(accessToken)).send({ archived: true })
    const restored = await request(app).patch(`/api/accounts/${id}`).set(auth(accessToken)).send({ archived: false })

    expect(archived.body.account.archived).toBe(true)
    expect(restored.body.account.archived).toBe(false)
  })

  it('rejects an update that changes nothing', async () => {
    const { accessToken } = await registerViaApi()
    const created = await createAccount(accessToken, { name: 'Cash', type: 'CASH' })

    const res = await request(app).patch(`/api/accounts/${created.body.account.id}`).set(auth(accessToken)).send({})

    expect(res.status).toBe(400)
  })
})