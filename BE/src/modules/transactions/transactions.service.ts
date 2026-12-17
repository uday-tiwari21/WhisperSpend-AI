import { isoDateToDate, isoTimeToDate, todayInTimeZone } from '../../common/dates.js'
import { isUniqueViolation } from '../../common/db.js'
import { AppError } from '../../common/errors.js'
import { absDecimalString, minorUnitsToString, toMinorUnits } from '../../common/money.js'
import { prisma } from '../../database/prisma.js'
import type { CreateTransactionInput, ListTransactionsQuery } from './transactions.schemas.js'
import { storeEmbedding } from '../chat/embeddings.service.js'

async function findOwnedAccount(userId: string, id: string) {
  const account = await prisma.account.findFirst({ where: { id, userId, archivedAt: null } })
  if (!account) throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Account not found or archived')
  return account
}

async function findOwnedCategory(userId: string, id: string, kind: 'EXPENSE' | 'INCOME') {
  const category = await prisma.category.findFirst({
    where: { id, userId, archivedAt: null, kind },
  })
  if (!category) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found, archived, or the wrong kind')
  }
  return category
}

// Finds a category by name (case-insensitive) for this user and kind, or
// creates a new custom one. Never fails silently and never guesses the wrong
// kind — an AI-proposed category name always lands in the right bucket.
async function resolveCategoryByName(userId: string, kind: 'EXPENSE' | 'INCOME', rawName: string) {
  const name = rawName.trim().replace(/\s+/g, ' ')

  const existing = await prisma.category.findFirst({
    where: { userId, kind, name: { equals: name, mode: 'insensitive' } },
  })
  if (existing) return existing

  try {
    return await prisma.category.create({ data: { userId, kind, name, isDefault: false } })
  } catch (error) {
    // Lost a race with a simultaneous create of the same name.
    if (isUniqueViolation(error)) {
      const race = await prisma.category.findFirst({
        where: { userId, kind, name: { equals: name, mode: 'insensitive' } },
      })
      if (race) return race
    }
    throw error
  }
}

function toItemDto(item: {
  id: string
  name: string
  quantity: { toFixed(places: number): string }
  unit: string | null
  unitPrice: { toFixed(places: number): string } | null
  lineTotal: { toFixed(places: number): string }
}) {
  return {
    id: item.id,
    name: item.name,
    quantity: item.quantity.toFixed(2),
    unit: item.unit,
    unitPrice: item.unitPrice ? item.unitPrice.toFixed(2) : null,
    lineTotal: item.lineTotal.toFixed(2),
  }
}

type TransactionRow = {
  id: string
  type: string
  transactionDate: Date
  transactionTime: Date | null
  description: string | null
  paymentMethod: string | null
  createdAt: Date
  category: { id: string; name: string } | null
  debtRecord: { person: { name: string } } | null
  items: Parameters<typeof toItemDto>[0][]
  entries: { amount: { toFixed(places: number): string } }[]
}

function toTransactionDto(row: TransactionRow) {
  const amount = row.entries[0] ? absDecimalString(row.entries[0].amount) : '0.00'

  return {
    id: row.id,
    type: row.type,
    date: row.transactionDate.toISOString().slice(0, 10),
    time: row.transactionTime ? row.transactionTime.toISOString().slice(11, 16) : null,
    description: row.description,
    paymentMethod: row.paymentMethod,
    category: row.category,
    debtPerson: row.debtRecord?.person.name ?? null,
    amount,
    items: row.items.map(toItemDto),
    createdAt: row.createdAt.toISOString(),
  }
}

const include = {
  items: true,
  entries: true,
  category: true,
  debtRecord: { include: { person: true } },
} as const

export async function getTransaction(userId: string, id: string) {
  const transaction = await prisma.transaction.findFirst({ where: { id, userId }, include })
  if (!transaction) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found')
  return toTransactionDto(transaction)
}

export async function deleteTransaction(userId: string, id: string): Promise<void> {
  const deleted = await prisma.transaction.deleteMany({ where: { id, userId } })
  if (deleted.count === 0) throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaction not found')
}

export async function createTransaction(
  userId: string,
  input: CreateTransactionInput,
  idempotencyKey: string | undefined,
) {
  if (idempotencyKey) {
    const existing = await prisma.transaction.findUnique({
      where: { userId_idempotencyKey: { userId, idempotencyKey } },
    })
    if (existing) return getTransaction(userId, existing.id)
  }

  const account = await findOwnedAccount(userId, input.accountId)

  let categoryIdToUse: string | undefined
  if (input.categoryId) {
    categoryIdToUse = (await findOwnedCategory(userId, input.categoryId, input.type)).id
  } else if (input.categoryName) {
    categoryIdToUse = (await resolveCategoryByName(userId, input.type, input.categoryName)).id
  }

  const itemsWithMinor = (input.items ?? []).map((item) => ({
    ...item,
    lineTotalMinor: toMinorUnits(item.lineTotal),
  }))
  const itemsTotalMinor = itemsWithMinor.reduce((sum, item) => sum + item.lineTotalMinor, 0n)

  let totalMinor: bigint
  if (input.items) {
    totalMinor = itemsTotalMinor
    if (input.amount !== undefined && toMinorUnits(input.amount) !== totalMinor) {
      throw new AppError(
        400,
        'ITEMS_TOTAL_MISMATCH',
        'The item amounts do not add up to the total you entered',
      )
    }
  } else {
    totalMinor = toMinorUnits(input.amount!)
  }

  const settings = await prisma.userSettings.findUnique({ where: { userId } })
  const timeZone = settings?.timezone ?? 'Asia/Kolkata'
  const date = input.date ?? todayInTimeZone(timeZone)
  const signedAmount = input.type === 'EXPENSE' ? -totalMinor : totalMinor

  try {
    const created = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.create({
        data: {
          userId,
          categoryId: categoryIdToUse,
          type: input.type,
          transactionDate: isoDateToDate(date),
          transactionTime: input.time ? isoTimeToDate(input.time) : null,
          description: input.description,
          paymentMethod: input.paymentMethod,
          source: 'MANUAL',
          idempotencyKey,
        },
      })

      if (input.items) {
        await tx.transactionItem.createMany({
          data: itemsWithMinor.map((item) => ({
            transactionId: transaction.id,
            userId,
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
          })),
        })
      }

      await tx.ledgerEntry.create({
        data: {
          transactionId: transaction.id,
          accountId: account.id,
          userId,
          amount: minorUnitsToString(signedAmount),
        },
      })

      return transaction
    })

     // Best-effort indexing for semantic search; never block the save.
  if (input.items) {
    try {
      for (const item of input.items) {
        await storeEmbedding({ userId, ownerType: 'transaction_item', ownerId: created.id, content: `${item.name}${input.description ? `: ${input.description}` : ''}` })
      }
    } catch {
      // ignored — indexing is non-critical
    }
  }


    return getTransaction(userId, created.id)
  } catch (error) {
    if (isUniqueViolation(error) && idempotencyKey) {
      const existing = await prisma.transaction.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey } },
      })
      if (existing) return getTransaction(userId, existing.id)
    }
    throw error
  }
}

export async function listTransactions(userId: string, filter: ListTransactionsQuery) {
  const where = {
    userId,
    ...(filter.type ? { type: filter.type } : {}),
    ...(filter.from || filter.to
      ? {
          transactionDate: {
            ...(filter.from ? { gte: isoDateToDate(filter.from) } : {}),
            ...(filter.to ? { lte: isoDateToDate(filter.to) } : {}),
          },
        }
      : {}),
  }

  const [total, rows] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      include,
      orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
      skip: (filter.page - 1) * filter.pageSize,
      take: filter.pageSize,
    }),
  ])

  return {
    transactions: rows.map(toTransactionDto),
    page: filter.page,
    pageSize: filter.pageSize,
    total,
  }
}