import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import { app, registerViaApi, resetDatabase } from './helpers.js'

beforeEach(resetDatabase)

afterAll(async () => {
  await prisma.$disconnect()
})

const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

type Category = { id: string; kind: string; name: string; isDefault: boolean; archived: boolean }

async function list(token: string, query = '') {
  const res = await request(app).get(`/api/categories${query}`).set(auth(token))
  return res.body.categories as Category[]
}

function create(token: string, body: Record<string, unknown>) {
  return request(app).post('/api/categories').set(auth(token)).send(body)
}

describe('default categories', () => {
  it('are created for every new user: 15 for expenses and 9 for income', async () => {
    const { accessToken } = await registerViaApi()

    const all = await list(accessToken)

    expect(all.filter((c) => c.kind === 'EXPENSE')).toHaveLength(15)
    expect(all.filter((c) => c.kind === 'INCOME')).toHaveLength(9)
    expect(all.every((c) => c.isDefault && !c.archived)).toBe(true)
    expect(all.map((c) => c.name)).toEqual(expect.arrayContaining(['Groceries', 'Transport & Fuel', 'Salary']))
  })

  it('can be filtered by kind', async () => {
    const { accessToken } = await registerViaApi()

    const income = await list(accessToken, '?kind=INCOME')

    expect(income).toHaveLength(9)
    expect(income.every((c) => c.kind === 'INCOME')).toBe(true)
  })

  it('reject a kind that does not exist', async () => {
    const { accessToken } = await registerViaApi()

    const res = await request(app).get('/api/categories?kind=BOGUS').set(auth(accessToken))

    expect(res.status).toBe(400)
  })

  it('belong to each user separately', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice Example' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob Example' })
    const groceries = (await list(alice.accessToken)).find((c) => c.name === 'Groceries')!

    await request(app).patch(`/api/categories/${groceries.id}`).set(auth(alice.accessToken)).send({ name: 'Kirana' })

    const bobNames = (await list(bob.accessToken)).map((c) => c.name)
    expect(bobNames).toContain('Groceries')
    expect(bobNames).not.toContain('Kirana')
  })
})

describe('authentication', () => {
  it('is required for the categories endpoints', async () => {
    expect((await request(app).get('/api/categories')).status).toBe(401)
    expect((await request(app).post('/api/categories').send({})).status).toBe(401)
  })
})

describe('POST /api/categories', () => {
  it('adds a custom category', async () => {
    const { accessToken } = await registerViaApi()

    const res = await create(accessToken, { name: '  Pet   care ', kind: 'EXPENSE' })

    expect(res.status).toBe(201)
    expect(res.body.category).toMatchObject({ name: 'Pet care', kind: 'EXPENSE', isDefault: false, archived: false })
    expect((await list(accessToken, '?kind=EXPENSE')).map((c) => c.name)).toContain('Pet care')
  })

  it('refuses a duplicate name of the same kind, whatever the letter case', async () => {
    const { accessToken } = await registerViaApi()

    const res = await create(accessToken, { name: 'groceries', kind: 'EXPENSE' })

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('CATEGORY_NAME_TAKEN')
  })

  it('allows the same name for a different kind', async () => {
    const { accessToken } = await registerViaApi()

    // "Gifts" already exists as income, but not as an expense.
    const res = await create(accessToken, { name: 'Gifts', kind: 'EXPENSE' })

    expect(res.status).toBe(201)
  })

  it('rejects a blank name and an unknown kind', async () => {
    const { accessToken } = await registerViaApi()

    expect((await create(accessToken, { name: '   ', kind: 'EXPENSE' })).status).toBe(400)
    expect((await create(accessToken, { name: 'X', kind: 'OTHER' })).status).toBe(400)
  })
})

describe('PATCH /api/categories/:id', () => {
  it('renames a category, and refuses a name already used by the same kind', async () => {
    const { accessToken } = await registerViaApi()
    const all = await list(accessToken, '?kind=EXPENSE')
    const rent = all.find((c) => c.name === 'Rent')!

    const renamed = await request(app).patch(`/api/categories/${rent.id}`).set(auth(accessToken)).send({ name: 'House rent' })
    const clash = await request(app).patch(`/api/categories/${rent.id}`).set(auth(accessToken)).send({ name: 'shopping' })

    expect(renamed.status).toBe(200)
    expect(renamed.body.category.name).toBe('House rent')
    expect(clash.status).toBe(409)
  })

  it('archives a category, hides it from the normal list, and can restore it', async () => {
    const { accessToken } = await registerViaApi()
    const travel = (await list(accessToken)).find((c) => c.name === 'Travel')!

    await request(app).patch(`/api/categories/${travel.id}`).set(auth(accessToken)).send({ archived: true })

    expect((await list(accessToken)).map((c) => c.name)).not.toContain('Travel')
    expect((await list(accessToken, '?includeArchived=true')).map((c) => c.name)).toContain('Travel')

    await request(app).patch(`/api/categories/${travel.id}`).set(auth(accessToken)).send({ archived: false })

    expect((await list(accessToken)).map((c) => c.name)).toContain('Travel')
  })

  it('answers 404 for another user\'s category and for an invalid id', async () => {
    const alice = await registerViaApi({ email: 'alice@example.com', fullName: 'Alice Example' })
    const bob = await registerViaApi({ email: 'bob@example.com', fullName: 'Bob Example' })
    const aliceCategory = (await list(alice.accessToken))[0]

    const other = await request(app).patch(`/api/categories/${aliceCategory.id}`).set(auth(bob.accessToken)).send({ name: 'Hacked' })
    const invalid = await request(app).patch('/api/categories/not-an-id').set(auth(bob.accessToken)).send({ name: 'X' })

    expect(other.status).toBe(404)
    expect(invalid.status).toBe(404)
    expect((await list(alice.accessToken)).map((c) => c.name)).not.toContain('Hacked')
  })

  it('rejects an update that changes nothing', async () => {
    const { accessToken } = await registerViaApi()
    const first = (await list(accessToken))[0]

    const res = await request(app).patch(`/api/categories/${first.id}`).set(auth(accessToken)).send({})

    expect(res.status).toBe(400)
  })
})

describe('database rules', () => {
  it('refuses a blank category name', async () => {
    const { user } = await registerViaApi()

    await expect(
      prisma.category.create({ data: { userId: user.id, kind: 'EXPENSE', name: '   ' } }),
    ).rejects.toThrow()
  })

  it('removes a user\'s categories when the user is deleted', async () => {
    const { user } = await registerViaApi()
    expect(await prisma.category.count()).toBe(24)

    await prisma.user.delete({ where: { id: user.id } })

    expect(await prisma.category.count()).toBe(0)
  })
})