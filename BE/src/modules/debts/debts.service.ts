import { isoDateToDate, todayInTimeZone } from '../../common/dates.js'
import { isUniqueViolation } from '../../common/db.js'
import { AppError } from '../../common/errors.js'
import { absDecimalString, minorUnitsToString, toMinorUnits } from '../../common/money.js'
import { prisma } from '../../database/prisma.js'
import type { CreateDebtInput, CreateRepaymentInput, ListDebtsQuery } from './debts.schemas.js'
import { storeEmbedding } from '../chat/embeddings.service.js'

async function findOwnedAccount(userId: string, id: string) {
  const account = await prisma.account.findFirst({ where: { id, userId, archivedAt: null } })
  if (!account) throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Account not found or archived')
  return account
}

// Resolves a person by name (case-insensitive) or creates one, the same
// pattern as resolveCategoryByName in the transactions module.
async function resolvePerson(userId: string, input: { personId?: string; personName?: string }) {
  if (input.personId) {
    const person = await prisma.person.findFirst({
      where: { id: input.personId, userId, archivedAt: null },
    })
    if (!person) throw new AppError(404, 'PERSON_NOT_FOUND', 'Person not found or archived')
    return person
  }

  const name = input.personName!.trim().replace(/\s+/g, ' ')
  const existing = await prisma.person.findFirst({
    where: { userId, name: { equals: name, mode: 'insensitive' } },
  })
  if (existing) return existing

  try {
    return await prisma.person.create({ data: { userId, name } })
  } catch (error) {
    if (isUniqueViolation(error)) {
      const race = await prisma.person.findFirst({
        where: { userId, name: { equals: name, mode: 'insensitive' } },
      })
      if (race) return race
    }
    throw error
  }
}

type DebtRecordRow = {
  id: string
  direction: string
  dueDate: Date | null
  notes: string | null
  createdAt: Date
  person: { id: string; name: string }
  transactions: { type: string; entries: { amount: { toFixed(places: number): string } }[] }[]
}

// The outstanding amount is never stored: it is derived from the linked
// transactions' ledger entries, the same way an account's balance is.
// Borrowing/lending moves it toward the original amount; a repayment moves
// it back toward zero. We track it from the PERSON's point of view, not
// the account's, so the sign convention here is independent of the ledger.
function computeOutstanding(row: DebtRecordRow): bigint {
  let outstandingMinor = 0n
  for (const tx of row.transactions) {
    const entryMinor = tx.entries[0] ? toMinorUnits(absDecimalString(tx.entries[0].amount)) : 0n
    if (tx.type === 'BORROWING' || tx.type === 'LENDING') outstandingMinor += entryMinor
    if (tx.type === 'LOAN_REPAYMENT_MADE' || tx.type === 'LOAN_REPAYMENT_RECEIVED') outstandingMinor -= entryMinor
  }
  return outstandingMinor
}
// Lifetime totals, independent of any date range — a debt matters until
// it's settled, regardless of when it was taken out.
export async function getDebtSummary(userId: string) {
  const records = await prisma.debtRecord.findMany({ where: { userId }, include })

  let totalBorrowedMinor = 0n
  let totalLentMinor = 0n
  let outstandingLiabilitiesMinor = 0n
  let outstandingReceivablesMinor = 0n

  for (const record of records) {
    let principalMinor = 0n
    for (const tx of record.transactions) {
      if (tx.type === 'BORROWING' || tx.type === 'LENDING') {
        principalMinor += tx.entries[0] ? toMinorUnits(absDecimalString(tx.entries[0].amount)) : 0n
      }
    }
    const outstandingMinor = computeOutstanding(record)

    if (record.direction === 'I_OWE') {
      totalBorrowedMinor += principalMinor
      outstandingLiabilitiesMinor += outstandingMinor
    } else {
      totalLentMinor += principalMinor
      outstandingReceivablesMinor += outstandingMinor
    }
  }

  return {
    totalBorrowed: minorUnitsToString(totalBorrowedMinor),
    totalLent: minorUnitsToString(totalLentMinor),
    outstandingLiabilities: minorUnitsToString(outstandingLiabilitiesMinor),
    outstandingReceivables: minorUnitsToString(outstandingReceivablesMinor),
  }
}

function toDebtDto(row: DebtRecordRow) {
  const outstandingMinor = computeOutstanding(row)
  return {
    id: row.id,
    direction: row.direction,
    person: row.person,
    dueDate: row.dueDate ? row.dueDate.toISOString().slice(0, 10) : null,
    notes: row.notes,
    outstandingAmount: minorUnitsToString(outstandingMinor),
    settled: outstandingMinor === 0n,
    createdAt: row.createdAt.toISOString(),
  }
}

const include = {
  person: true,
  transactions: { include: { entries: true } },
} as const

export async function getDebt(userId: string, id: string) {
  const record = await prisma.debtRecord.findFirst({ where: { id, userId }, include })
  if (!record) throw new AppError(404, 'DEBT_NOT_FOUND', 'Debt record not found')
  return toDebtDto(record)
}

export async function listDebts(userId: string, filter: ListDebtsQuery) {
  const records = await prisma.debtRecord.findMany({
    where: { userId, ...(filter.direction ? { direction: filter.direction } : {}) },
    include,
    orderBy: { createdAt: 'desc' },
  })
  const dtos = records.map(toDebtDto)
  return filter.includeSettled ? dtos : dtos.filter((d) => !d.settled)
}

// Creates a new debt record AND its first transaction (the borrow/lend
// event itself) atomically. Borrowing increases the account's cash balance
// (you received money); lending decreases it (you gave money away).
export async function createDebt(userId: string, input: CreateDebtInput) {
  const account = await findOwnedAccount(userId, input.accountId)
  const person = await resolvePerson(userId, input)

  const settings = await prisma.userSettings.findUnique({ where: { userId } })
  const timeZone = settings?.timezone ?? 'Asia/Kolkata'
  const date = input.date ?? todayInTimeZone(timeZone)

  const amountMinor = toMinorUnits(input.amount)
  const transactionType = input.direction === 'I_OWE' ? 'BORROWING' : 'LENDING'
  // Borrowing: cash comes IN (positive). Lending: cash goes OUT (negative).
  const signedAmount = input.direction === 'I_OWE' ? amountMinor : -amountMinor

  const created = await prisma.$transaction(async (tx) => {
    const debtRecord = await tx.debtRecord.create({
      data: {
        userId,
        personId: person.id,
        direction: input.direction,
        dueDate: input.dueDate ? isoDateToDate(input.dueDate) : null,
        notes: input.notes,
      },
    })

    const transaction = await tx.transaction.create({
      data: {
        userId,
        debtRecordId: debtRecord.id,
        type: transactionType,
        transactionDate: isoDateToDate(date),
        description: input.notes,
        source: 'MANUAL',
      },
    })

    await tx.ledgerEntry.create({
      data: {
        transactionId: transaction.id,
        accountId: account.id,
        userId,
        amount: minorUnitsToString(signedAmount),
      },
    })

    return debtRecord
  })

    if (input.notes) {
    try {
      await storeEmbedding({ userId, ownerType: 'debt', ownerId: created.id, content: `${person.name}: ${input.notes}` })
    } catch {
      // ignored — indexing is non-critical
    }
  }

  return getDebt(userId, created.id)
}

// Records a repayment against an existing debt. Repaying what you owe
// (I_OWE) pays cash OUT; receiving a repayment of what's owed to you
// (OWED_TO_ME) brings cash IN. Overpaying beyond the outstanding amount is
// rejected rather than silently allowed, so a debt never goes negative.
export async function createRepayment(userId: string, debtId: string, input: CreateRepaymentInput) {
  const record = await prisma.debtRecord.findFirst({
    where: { id: debtId, userId },
    include,
  })

  
  
  if (!record) throw new AppError(404, 'DEBT_NOT_FOUND', 'Debt record not found')

  const outstandingMinor = computeOutstanding(record)
  if (outstandingMinor <= 0n) {
    throw new AppError(409, 'DEBT_ALREADY_SETTLED', 'This debt is already fully settled')
  }

  const account = await findOwnedAccount(userId, input.accountId)
  const repaymentMinor = toMinorUnits(input.amount)
  if (repaymentMinor > outstandingMinor) {
    throw new AppError(
      400,
      'REPAYMENT_EXCEEDS_OUTSTANDING',
      `The outstanding amount is only ${minorUnitsToString(outstandingMinor)}`,
    )
  }

  const settings = await prisma.userSettings.findUnique({ where: { userId } })
  const timeZone = settings?.timezone ?? 'Asia/Kolkata'
  const date = input.date ?? todayInTimeZone(timeZone)

  const transactionType = record.direction === 'I_OWE' ? 'LOAN_REPAYMENT_MADE' : 'LOAN_REPAYMENT_RECEIVED'
  // Repaying what you owe: cash goes OUT. Receiving a repayment: cash comes IN.
  const signedAmount = record.direction === 'I_OWE' ? -repaymentMinor : repaymentMinor

  await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
      data: {
        userId,
        debtRecordId: debtId,
        type: transactionType,
        transactionDate: isoDateToDate(date),
        description: input.description,
        source: 'MANUAL',
      },
    })

    await tx.ledgerEntry.create({
      data: {
        transactionId: transaction.id,
        accountId: account.id,
        userId,
        amount: minorUnitsToString(signedAmount),
      },
    })
  })

  return getDebt(userId, debtId)
}
// A debt can only be deleted while it has just its original borrow/lend
// event and no repayments yet — once money has moved against it, deleting
// would erase real history, so we refuse instead.
export async function deleteDebt(userId: string, debtId: string): Promise<void> {
  const record = await prisma.debtRecord.findFirst({
    where: { id: debtId, userId },
    include: { transactions: true },
  })
  if (!record) throw new AppError(404, 'DEBT_NOT_FOUND', 'Debt record not found')

  if (record.transactions.length > 1) {
    throw new AppError(
      409,
      'DEBT_HAS_REPAYMENTS',
      'This debt already has repayments recorded and cannot be deleted',
    )
  }

  await prisma.$transaction(async (tx) => {
    // Delete the original borrow/lend transaction first (cascades its
    // ledger entry), then the debt record itself.
    if (record.transactions[0]) {
      await tx.transaction.delete({ where: { id: record.transactions[0].id } })
    }
    await tx.debtRecord.delete({ where: { id: debtId } })
  })
}