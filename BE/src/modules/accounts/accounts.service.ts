import { isoDateToDate, todayInTimeZone } from '../../common/dates.js'
import { isUniqueViolation } from '../../common/db.js'
import { AppError } from '../../common/errors.js'
import { prisma } from '../../database/prisma.js'
import type { CreateAccountInput, UpdateAccountInput } from './accounts.schemas.js'

// The little we need from a database Decimal (an exact number, not a float).
type Money = { toFixed(decimalPlaces: number): string; isZero(): boolean }

type AccountRow = {
  id: string
  name: string
  type: string
  currency: string
  archivedAt: Date | null
}

// A credit card is a liability: what you OWE is a negative balance.
const isLiability = (type: string) => type === 'CREDIT_CARD'

function toDto(account: AccountRow, balance: Money | null) {
  return {
    id: account.id,
    name: account.name,
    type: account.type,
    currency: account.currency,
    isLiability: isLiability(account.type),
    archived: account.archivedAt !== null,
    balance: balance ? balance.toFixed(2) : '0.00', // exact text, e.g. "-1500.00"
  }
}

// Balance = the sum of the account's ledger entries. This is the ONLY way it is computed.
async function balancesFor(userId: string, accountIds: string[]): Promise<Map<string, Money>> {
  const balances = new Map<string, Money>()
  if (accountIds.length === 0) return balances

  const rows = await prisma.ledgerEntry.groupBy({
    by: ['accountId'],
    where: { userId, accountId: { in: accountIds } },
    _sum: { amount: true },
  })
  for (const row of rows) {
    if (row._sum.amount) balances.set(row.accountId, row._sum.amount)
  }
  return balances
}

// Finds an account only if it belongs to this user. Someone else's account looks
// exactly like one that doesn't exist.
async function findOwned(userId: string, id: string) {
  const account = await prisma.account.findFirst({ where: { id, userId } })
  if (!account) throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Account not found')
  return account
}

async function assertNameFree(userId: string, name: string, exceptId?: string) {
  const existing = await prisma.account.findFirst({
    where: {
      userId,
      name: { equals: name, mode: 'insensitive' }, // "cash" and "Cash" are the same name
      ...(exceptId ? { NOT: { id: exceptId } } : {}),
    },
    select: { id: true },
  })
  if (existing) {
    throw new AppError(409, 'ACCOUNT_NAME_TAKEN', 'You already have an account with this name')
  }
}

export async function getAccount(userId: string, id: string) {
  const account = await findOwned(userId, id)
  const balances = await balancesFor(userId, [account.id])
  return toDto(account, balances.get(account.id) ?? null)
}

export async function listAccounts(userId: string, includeArchived: boolean) {
  const accounts = await prisma.account.findMany({
    where: { userId, ...(includeArchived ? {} : { archivedAt: null }) },
    orderBy: { createdAt: 'asc' },
  })
  const balances = await balancesFor(
    userId,
    accounts.map((account) => account.id),
  )
  return accounts.map((account) => toDto(account, balances.get(account.id) ?? null))
}

export async function createAccount(userId: string, input: CreateAccountInput) {
  await assertNameFree(userId, input.name)

  const settings = await prisma.userSettings.findUnique({ where: { userId } })
  const currency = input.currency ?? settings?.currency ?? 'INR'
  const timeZone = settings?.timezone ?? 'Asia/Kolkata'

  const opening = input.openingBalance
  const hasOpening = /[1-9]/.test(opening) // any non-zero digit
  // A card's opening amount is what is owed, so it is stored as a negative entry.
  const signedAmount = isLiability(input.type) ? `-${opening}` : opening

  try {
    const created = await prisma.$transaction(async (tx) => {
      const account = await tx.account.create({
        data: { userId, name: input.name, type: input.type, currency },
      })

      if (hasOpening) {
        const transaction = await tx.transaction.create({
          data: {
            userId,
            type: 'OPENING_BALANCE',
            transactionDate: isoDateToDate(todayInTimeZone(timeZone)),
            description: 'Opening balance',
            source: 'SYSTEM',
          },
        })
        await tx.ledgerEntry.create({
          data: { transactionId: transaction.id, accountId: account.id, userId, amount: signedAmount },
        })
      }
      return account
    })

    return getAccount(userId, created.id)
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'ACCOUNT_NAME_TAKEN', 'You already have an account with this name')
    }
    throw error
  }
}

export async function updateAccount(userId: string, id: string, input: UpdateAccountInput) {
  const account = await findOwned(userId, id)
  const data: { name?: string; archivedAt?: Date | null } = {}

  if (input.name !== undefined && input.name !== account.name) {
    await assertNameFree(userId, input.name, id)
    data.name = input.name
  }

  if (input.archived === true && account.archivedAt === null) {
    // Safety rule: an account holding money (or owing money) cannot be archived.
    const balance = (await balancesFor(userId, [id])).get(id)
    if (balance && !balance.isZero()) {
      throw new AppError(
        409,
        'ACCOUNT_NOT_EMPTY',
        'Move the remaining balance out of this account before archiving it',
      )
    }
    data.archivedAt = new Date()
  }
  if (input.archived === false) data.archivedAt = null

  try {
    await prisma.account.updateMany({ where: { id, userId }, data })
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'ACCOUNT_NAME_TAKEN', 'You already have an account with this name')
    }
    throw error
  }

  return getAccount(userId, id)
}