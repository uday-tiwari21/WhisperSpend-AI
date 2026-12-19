import { useEffect, useState } from 'react'
import IncomeExpenseChart from '../components/dashboard/IncomeExpenseChart'
import { getTrend, type TrendDto } from '../lib/endpoints'
import { motion, useReducedMotion } from 'motion/react'
import { triggerDimeGreeting } from '../components/mascot/DimeWidget'
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  HandCoins,
  Hourglass,
  Percent,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import Card from '../components/ui/Card'
import CustomRangePicker from '../components/dashboard/CustomRangePicker'
import DateRangeFilter from '../components/dashboard/DateRangeFilter'
import KpiCard from '../components/dashboard/KpiCard'
import SpendingBreakdown from '../components/dashboard/SpendingBreakdown'
import VoiceEntryFlow from '../components/voice/VoiceEntryFlow'
import { staggerContainer } from '../lib/motion'
import { describeRange, type DateRangeId } from '../lib/dateRanges'
import {
  getCategoryBreakdown,
  getDebtSummary,
  getItemBreakdown,
  getSummary,
  type CategoryBreakdownDto,
  type DebtSummaryDto,
  type ItemBreakdownDto,
  type SummaryDto,
} from '../lib/endpoints'

const gridClass = 'grid grid-cols-2 gap-3 min-[480px]:gap-4 lg:grid-cols-4'

function fmt(amount: string): string {
  return `₹${Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function DashboardPage() {
  const [range, setRange] = useState<DateRangeId>('thisMonth')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')

  const [summary, setSummary] = useState<SummaryDto | null>(null)
  const [itemData, setItemData] = useState<ItemBreakdownDto | null>(null)
  const [categoryData, setCategoryData] = useState<CategoryBreakdownDto | null>(null)
  const [debtSummary, setDebtSummary] = useState<DebtSummaryDto | null>(null)
  const [trend, setTrend] = useState<TrendDto | null>(null)

  const [loading, setLoading] = useState(true)
  const reduce = useReducedMotion()

  const periodLabel = describeRange(range, customFrom, customTo)

  async function refresh() {
    if (range === 'custom' && (!customFrom || !customTo)) return

    // Only show initial loading placeholders when no data exists.
    // Keep the existing dashboard visible during subsequent refreshes.
    setLoading((current) => current || !summary)

    try {
      const [s, items, cats, debts, trendData] = await Promise.all([
        getSummary(range, customFrom, customTo),
        getItemBreakdown(range, customFrom, customTo),
        getCategoryBreakdown('EXPENSE', range, customFrom, customTo),
        getDebtSummary(),
        getTrend(range, customFrom, customTo),
      ])

      setSummary(s)
      setItemData(items)
      setCategoryData(cats)
      setDebtSummary(debts)
      setTrend(trendData)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, customFrom, customTo])

  useEffect(() => {
    triggerDimeGreeting()
  }, [])

  // Same entrance as the Budgets / Accounts heading (skipped for reduced motion).
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
        }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Dashboard header */}
      <motion.div {...rise(0)} className="space-y-4">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
              Dashboard
            </h1>
            <p className="mt-1 text-ink-muted">
              Your money at a glance.
            </p>
          </div>

          <DateRangeFilter value={range} onChange={setRange} />
        </div>

        <CustomRangePicker
          open={range === 'custom'}
          from={customFrom}
          to={customTo}
          onChange={({ from, to }) => {
            setCustomFrom(from)
            setCustomTo(to)
          }}
        />

        <p aria-live="polite" className="text-sm text-ink-muted">
          Showing:{' '}
          <span className="font-medium text-[#00d4ff]">
            {periodLabel}
          </span>
        </p>
      </motion.div>

      {/* Voice transaction entry */}
      <Card className="flex flex-col items-center py-6 text-center sm:py-8">
        <VoiceEntryFlow onSaved={refresh} />
      </Card>

      {/* Cash flow */}
      <section aria-labelledby="cashflow-heading">
        <h2
          id="cashflow-heading"
          className="mb-3 text-sm font-medium text-ink-muted"
        >
          Cash flow
        </h2>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className={gridClass}
        >
          <KpiCard
            label="Total income"
            icon={TrendingUp}
            tone="income"
            value={
              loading
                ? undefined
                : fmt(summary?.totalIncome ?? '0')
            }
          />

          <KpiCard
            label="Total expenses"
            icon={TrendingDown}
            tone="expense"
            value={
              loading
                ? undefined
                : fmt(summary?.totalExpenses ?? '0')
            }
          />

          <KpiCard
            label="Net cash flow"
            icon={Activity}
            tone="neutral"
            value={
              loading
                ? undefined
                : fmt(summary?.netCashFlow ?? '0')
            }
          />

          <KpiCard
            label="Savings rate"
            icon={Percent}
            tone="neutral"
            value={
              loading
                ? undefined
                : summary?.savingsRate
                  ? `${summary.savingsRate}%`
                  : undefined
            }
          />
        </motion.div>
      </section>

      {/* Debts */}
      <section aria-labelledby="debts-heading">
        <h2
          id="debts-heading"
          className="mb-3 text-sm font-medium text-ink-muted"
        >
          Debts
        </h2>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className={gridClass}
        >
          <KpiCard
            label="Total borrowed"
            icon={ArrowDownLeft}
            tone="debt"
            value={
              loading
                ? undefined
                : fmt(debtSummary?.totalBorrowed ?? '0')
            }
          />

          <KpiCard
            label="Total lent"
            icon={ArrowUpRight}
            tone="debt"
            value={
              loading
                ? undefined
                : fmt(debtSummary?.totalLent ?? '0')
            }
          />

          <KpiCard
            label="Outstanding liabilities"
            icon={HandCoins}
            tone="debt"
            value={
              loading
                ? undefined
                : fmt(debtSummary?.outstandingLiabilities ?? '0')
            }
          />

          <KpiCard
            label="Outstanding receivables"
            icon={Hourglass}
            tone="debt"
            value={
              loading
                ? undefined
                : fmt(debtSummary?.outstandingReceivables ?? '0')
            }
          />
        </motion.div>
      </section>

      {/* Charts (stacked: spending breakdown below income vs expense) */}
      <div className="grid min-w-0 gap-3 sm:gap-4">
        <IncomeExpenseChart trend={loading ? null : trend} />

        <SpendingBreakdown
          periodLabel={periodLabel}
          items={itemData?.items}
          categories={categoryData?.categories}
          coverage={itemData?.coverage}
        />
      </div>
    </div>
  )
}