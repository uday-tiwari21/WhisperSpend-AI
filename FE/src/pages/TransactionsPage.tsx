import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Receipt, Trash2 } from 'lucide-react'

import GlassPanel from '../components/ui/GlassPanel'
import EmptyState from '../components/ui/EmptyState'
import SegmentedControl from '../components/ui/SegmentedControl'
import TextField from '../components/ui/TextField'

import { staggerContainer, fadeUp } from '../lib/motion'
import {
  deleteTransaction,
  listTransactionsApi,
  type TransactionDto,
} from '../lib/endpoints'

type Filter = 'ALL' | 'EXPENSE' | 'INCOME'

const debitTypes = new Set([
  'EXPENSE',
  'LENDING',
  'LOAN_REPAYMENT_MADE',
])

function labelFor(t: TransactionDto): string {
  if (t.category) return t.category.name

  if (t.debtPerson) {
    switch (t.type) {
      case 'BORROWING':
        return `Borrowed from ${t.debtPerson}`
      case 'LENDING':
        return `Lent to ${t.debtPerson}`
      case 'LOAN_REPAYMENT_MADE':
        return `Repaid to ${t.debtPerson}`
      case 'LOAN_REPAYMENT_RECEIVED':
        return `Received from ${t.debtPerson}`
      default:
        return t.debtPerson
    }
  }

  if (t.type === 'OPENING_BALANCE') return 'Opening balance'

  return 'Uncategorized'
}

export default function TransactionsPage() {
  const [filter, setFilter] = useState<Filter>('ALL')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [transactions, setTransactions] = useState<TransactionDto[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    setLoading(true)

    listTransactionsApi({
      type: filter === 'ALL' ? undefined : filter,
      from: from || undefined,
      to: to || undefined,
    })
      .then((data) => {
        setTransactions(data.transactions)
        setTotal(data.total)
      })
      .finally(() => setLoading(false))
  }, [filter, from, to])

  async function handleDelete(id: string) {
    setDeletingId(id)

    try {
      await deleteTransaction(id)

      setTransactions((current) =>
        current.filter((t) => t.id !== id),
      )

      setTotal((current) => current - 1)
    } finally {
      setDeletingId(null)
    }
  }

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
    <div className="space-y-6 [color-scheme:dark]">

      {/* Page heading and filter */}
      <motion.div
        {...rise(0)}
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Transactions
          </h1>

          <p className="mt-1 text-[#9ba8ab]">
            {total} total
          </p>
        </div>

        <SegmentedControl
          label="Filter"
          layoutId="transactions-filter"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'EXPENSE', label: 'Expenses' },
            { value: 'INCOME', label: 'Income' },
          ]}
        />
      </motion.div>

      {/* Date filters */}
      <GlassPanel>
        <div className="flex flex-wrap items-end gap-3">
          <TextField
            id="filter-from"
            label="From"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
          />

          <TextField
            id="filter-to"
            label="To"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
          />

          {(from || to) && (
            <button
              type="button"
              onClick={() => {
                setFrom('')
                setTo('')
              }}
              className="pb-2.5 text-sm font-medium text-[#a3b8b0] hover:underline"
            >
              Clear dates
            </button>
          )}
        </div>
      </GlassPanel>

      {/* Transaction list */}
      <GlassPanel>
        {loading ? (
          <p className="py-10 text-center text-sm text-[#9ba8ab]">
            Loading…
          </p>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No transactions found"
            description="Try a different date range, or add one via voice or manually."
          />
        ) : (
          <motion.ul
            variants={staggerContainer}
            initial="hidden"
            animate="show"
            className="divide-y divide-[#ccd0cf]/10"
          >
            {transactions.map((t) => {
              const isDebit = debitTypes.has(t.type)

              return (
                <motion.li
                  key={t.id}
                  variants={fadeUp}
                  className="flex items-start justify-between gap-4 py-4"
                >
                  {/* Transaction details */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-2 w-2 shrink-0 rounded-full ${
                          isDebit ? 'bg-expense' : 'bg-income'
                        }`}
                        aria-hidden="true"
                      />

                      <p className="truncate text-sm font-medium text-white">
                        {labelFor(t)}
                      </p>
                    </div>

                    {t.items.length > 0 && (
                      <p className="mt-1 truncate text-xs text-[#9ba8ab]">
                        {t.items
                          .map((i) => `${i.quantity}× ${i.name}`)
                          .join(', ')}
                      </p>
                    )}

                    <p className="mt-1 text-xs text-[#9ba8ab]">
                      {t.date}
                    </p>
                  </div>

                  {/* Amount and delete */}
                  <div className="flex shrink-0 items-center gap-3">
                    <p
                      className={`text-sm font-semibold ${
                        isDebit ? 'text-expense' : 'text-income'
                      }`}
                    >
                      {isDebit ? '−' : '+'}₹{t.amount}
                    </p>

                    <button
                      type="button"
                      aria-label="Delete transaction"
                      disabled={deletingId === t.id}
                      onClick={() => void handleDelete(t.id)}
                      className="rounded-lg p-1.5 text-[#9ba8ab]
                                 transition-colors
                                 hover:bg-expense/10 hover:text-expense
                                 disabled:opacity-50"
                    >
                      <Trash2
                        className="h-4 w-4"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </motion.li>
              )
            })}
          </motion.ul>
        )}
      </GlassPanel>
    </div>
  )
}