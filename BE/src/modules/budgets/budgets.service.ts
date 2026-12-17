import { todayInTimeZone } from '../../common/dates.js'
import { AppError } from '../../common/errors.js'
import { minorUnitsToString, toMinorUnits } from '../../common/money.js'
import { prisma } from '../../database/prisma.js'
import type { ListBudgetsQuery, UpsertBudgetInput } from './budgets.schemas.js'

function currentYearMonth(timeZone: string): string {
  return todayInTimeZone(timeZone).slice(0, 7) // "YYYY-MM-DD" -> "YYYY-MM"
}

function monthToDate(yearMonth: string): Date {
  return new Date(`${yearMonth}-01T00:00:00.000Z`)
}
function monthRange(yearMonth: string): { start: Date; end: Date } {
  const start = monthToDate(yearMonth)
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1))
  return { start, end }
}

async function findOwnedCategory(userId: string, id: string) {
  const category = await prisma.category.findFirst({
    where: { id, userId, kind: 'EXPENSE', archivedAt: null },
  })
  if (!category) {
    throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found, archived, or not an expense category')
  }
  return category
}

type BudgetRow = {
  id: string
  periodMonth: Date
  amount: { toFixed(places: number): string }
  category: { id: string; name: string }
}

async function spentForCategory(userId: string, categoryId: string, yearMonth: string): Promise<string> {
  const { start, end } = monthRange(yearMonth)
  const result = await prisma.ledgerEntry.aggregate({
    where: {
      userId,
      transaction: { userId, categoryId, type: 'EXPENSE', status: 'POSTED', transactionDate: { gte: start, lt: end } },
    },
    _sum: { amount: true },
  })
  // Expense entries are stored negative; flip to a positive "spent" figure.
  const spentMinor = result._sum.amount ? -toMinorUnits(result._sum.amount.toFixed(2)) : 0n
  return minorUnitsToString(spentMinor)
}

async function toBudgetDto(userId: string, row: BudgetRow) {
  const yearMonth = row.periodMonth.toISOString().slice(0, 7)
  const spent = await spentForCategory(userId, row.category.id, yearMonth)
  const budgetedMinor = toMinorUnits(row.amount.toFixed(2))
  const spentMinor = toMinorUnits(spent)
  const utilization = budgetedMinor > 0n ? Math.round((Number(spentMinor) / Number(budgetedMinor)) * 100) : 0

  return {
    id: row.id,
    month: yearMonth,
    category: row.category,
    budgetedAmount: row.amount.toFixed(2),
    spentAmount: spent,
    remainingAmount: minorUnitsToString(budgetedMinor - spentMinor),
    utilizationPercent: utilization,
    exceeded: spentMinor > budgetedMinor,
  }
}

const include = { category: true } as const

export async function listBudgets(userId: string, filter: ListBudgetsQuery, timeZone: string) {
  const yearMonth = filter.month ?? currentYearMonth(timeZone)
  const rows = await prisma.budget.findMany({
    where: { userId, periodMonth: monthToDate(yearMonth) },
    include,
    orderBy: { category: { name: 'asc' } },
  })
  return Promise.all(rows.map((row) => toBudgetDto(userId, row)))
}

// Creates a budget, or updates the amount if one already exists for this
// category and month — a budget is one per (user, category, month), so
// setting it again is an update, never a duplicate.
export async function upsertBudget(userId: string, input: UpsertBudgetInput, timeZone: string) {
  const category = await findOwnedCategory(userId, input.categoryId)
  const yearMonth = input.month ?? currentYearMonth(timeZone)

  const row = await prisma.budget.upsert({
    where: {
      userId_categoryId_periodMonth: {
        userId,
        categoryId: category.id,
        periodMonth: monthToDate(yearMonth),
      },
    },
    create: { userId, categoryId: category.id, periodMonth: monthToDate(yearMonth), amount: input.amount },
    update: { amount: input.amount },
    include,
  })

  return toBudgetDto(userId, row)
}

export async function deleteBudget(userId: string, id: string): Promise<void> {
  const deleted = await prisma.budget.deleteMany({ where: { id, userId } })
  if (deleted.count === 0) throw new AppError(404, 'BUDGET_NOT_FOUND', 'Budget not found')
}