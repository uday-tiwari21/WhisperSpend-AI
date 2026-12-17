import { prisma } from '../../database/prisma.js'
import { resolveDateRange } from '../../common/dateRanges.js'
import type { AnalyticsQuery } from './analytics.schemas.js'

// Internal helpers: exact integer math (paise) for every money total, the
// same approach used for saving transactions. No JS floats touch money.
function parseDecimalToMinor(value: string | null): bigint {
  if (!value) return 0n
  const negative = value.startsWith('-')
  const abs = negative ? value.slice(1) : value
  const [whole, fraction = ''] = abs.split('.')
  const paise = (fraction + '00').slice(0, 2)
  const result = BigInt(whole || '0') * 100n + BigInt(paise || '0')
  return negative ? -result : result
}
function minorToString(minor: bigint): string {
  const negative = minor < 0n
  const abs = negative ? -minor : minor
  const whole = abs / 100n
  const fraction = (abs % 100n).toString().padStart(2, '0')
  return `${negative ? '-' : ''}${whole}.${fraction}`
}

async function resolveRange(userId: string, query: AnalyticsQuery) {
  const settings = await prisma.userSettings.findUnique({ where: { userId } })
  return resolveDateRange(settings?.timezone ?? 'Asia/Kolkata', query.range, query.from, query.to)
}

export async function getSummary(userId: string, query: AnalyticsQuery) {
  const { from, to } = await resolveRange(userId, query)

  const rows = await prisma.$queryRaw<{ type: string; total: string }[]>`
    SELECT t.type, SUM(le.amount)::text AS total
    FROM transactions t
    JOIN ledger_entries le ON le.transaction_id = t.id AND le.user_id = t.user_id
    WHERE t.user_id = ${userId}::uuid
      AND t.status = 'POSTED'
      AND t.type IN ('INCOME', 'EXPENSE')
      AND t.transaction_date BETWEEN ${from}::date AND ${to}::date
    GROUP BY t.type
  `

  const incomeMinor = parseDecimalToMinor(rows.find((r) => r.type === 'INCOME')?.total ?? null)
  // Expense entries are stored negative; negate to get a positive magnitude.
  const expenseMinor = -parseDecimalToMinor(rows.find((r) => r.type === 'EXPENSE')?.total ?? null)
  const netMinor = incomeMinor - expenseMinor

  // Savings rate is a display ratio derived once from exact sums, not a
  // stored money value, so a final floating-point division is fine here.
  const savingsRate =
    incomeMinor > 0n ? ((Number(netMinor) / Number(incomeMinor)) * 100).toFixed(2) : null

  return {
    from,
    to,
    totalIncome: minorToString(incomeMinor),
    totalExpenses: minorToString(expenseMinor),
    netCashFlow: minorToString(netMinor),
    savingsRate,
  }
}

// Buckets by day for short ranges, by month for longer ones, so a year-long
// range doesn't return 365 nearly-empty points.
function pickGranularity(from: string, to: string): 'day' | 'month' {
  const days = (new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86_400_000
  return days > 62 ? 'month' : 'day'
}

export async function getTrend(userId: string, query: AnalyticsQuery) {
  const { from, to } = await resolveRange(userId, query)
  const granularity = pickGranularity(from, to)
  const bucketExpr = granularity === 'month' ? `to_char(t.transaction_date, 'YYYY-MM')` : `t.transaction_date::text`

  const rows = await prisma.$queryRawUnsafe<{ bucket: string; type: string; total: string }[]>(
    `
    SELECT ${bucketExpr} AS bucket, t.type, SUM(le.amount)::text AS total
    FROM transactions t
    JOIN ledger_entries le ON le.transaction_id = t.id AND le.user_id = t.user_id
    WHERE t.user_id = $1::uuid
      AND t.status = 'POSTED'
      AND t.type IN ('INCOME', 'EXPENSE')
      AND t.transaction_date BETWEEN $2::date AND $3::date
    GROUP BY bucket, t.type
    ORDER BY bucket ASC
  `,
    userId,
    from,
    to,
  )

  const buckets = new Map<string, { income: bigint; expense: bigint }>()
  for (const row of rows) {
    const entry = buckets.get(row.bucket) ?? { income: 0n, expense: 0n }
    const minor = parseDecimalToMinor(row.total)
    if (row.type === 'INCOME') entry.income += minor
    if (row.type === 'EXPENSE') entry.expense -= minor // stored negative; flip to positive
    buckets.set(row.bucket, entry)
  }

  return {
    from,
    to,
    granularity,
    points: [...buckets.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([bucket, totals]) => ({
        label: bucket,
        income: minorToString(totals.income),
        expense: minorToString(totals.expense),
      })),
  }
}

export async function getCategoryBreakdown(
  userId: string,
  query: AnalyticsQuery & { type: 'EXPENSE' | 'INCOME' },
) {
  const { from, to } = await resolveRange(userId, query)

  const rows = await prisma.$queryRaw<{ name: string | null; total: string }[]>`
    SELECT c.name AS name, SUM(ABS(le.amount))::text AS total
    FROM transactions t
    JOIN ledger_entries le ON le.transaction_id = t.id AND le.user_id = t.user_id
    LEFT JOIN categories c ON c.id = t.category_id AND c.user_id = t.user_id
    WHERE t.user_id = ${userId}::uuid
      AND t.status = 'POSTED'
      AND t.type = ${query.type}
      AND t.transaction_date BETWEEN ${from}::date AND ${to}::date
    GROUP BY c.name
    ORDER BY SUM(ABS(le.amount)) DESC
  `

  const maxMinor = rows.length > 0 ? parseDecimalToMinor(rows[0].total) : 0n

  return {
    from,
    to,
    categories: rows.map((row) => {
      const minor = parseDecimalToMinor(row.total)
      return {
        name: row.name ?? 'Uncategorized',
        total: minorToString(minor),
        share: maxMinor > 0n ? Math.round((Number(minor) / Number(maxMinor)) * 100) : 0,
      }
    }),
  }
}

export async function getItemBreakdown(userId: string, query: AnalyticsQuery) {
  const { from, to } = await resolveRange(userId, query)
  const fromDate = new Date(`${from}T00:00:00.000Z`)
  const toDate = new Date(`${to}T00:00:00.000Z`)

  const rows = await prisma.$queryRaw<
    { display_name: string; total: string; purchase_count: bigint }[]
  >`
    SELECT
      (array_agg(ti.name ORDER BY ti.created_at ASC))[1] AS display_name,
      SUM(ti.line_total)::text AS total,
      COUNT(DISTINCT ti.transaction_id) AS purchase_count
    FROM transaction_items ti
    JOIN transactions t ON t.id = ti.transaction_id AND t.user_id = ti.user_id
    WHERE ti.user_id = ${userId}::uuid
      AND t.status = 'POSTED'
      AND t.transaction_date BETWEEN ${from}::date AND ${to}::date
    GROUP BY lower(btrim(ti.name))
    ORDER BY SUM(ti.line_total) DESC
  `

  const maxMinor = rows.length > 0 ? parseDecimalToMinor(rows[0].total) : 0n

  const [itemizedCount, totalExpenseCount] = await Promise.all([
    prisma.transaction.count({
      where: {
        userId,
        type: 'EXPENSE',
        status: 'POSTED',
        transactionDate: { gte: fromDate, lte: toDate },
        items: { some: {} },
      },
    }),
    prisma.transaction.count({
      where: { userId, type: 'EXPENSE', status: 'POSTED', transactionDate: { gte: fromDate, lte: toDate } },
    }),
  ])

  return {
    from,
    to,
    items: rows.map((row) => {
      const minor = parseDecimalToMinor(row.total)
      return {
        name: row.display_name,
        totalAmount: minorToString(minor),
        purchaseCount: Number(row.purchase_count),
        share: maxMinor > 0n ? Math.round((Number(minor) / Number(maxMinor)) * 100) : 0,
      }
    }),
    coverage: { itemized: itemizedCount, total: totalExpenseCount },
  }
}