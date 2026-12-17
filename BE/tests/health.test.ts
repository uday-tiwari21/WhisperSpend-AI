import request from 'supertest'
import { afterAll, describe, expect, it } from 'vitest'
import { prisma } from '../src/database/prisma.js'
import { app } from './helpers.js'

afterAll(async () => {
  await prisma.$disconnect()
})

describe('GET /api/health', () => {
  it('reports that the API and the database are up', async () => {
    const res = await request(app).get('/api/health')

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ status: 'ok', database: 'up' })
  })
})