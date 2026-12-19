import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { PiggyBank, Trash2 } from 'lucide-react'
import Button from '../components/ui/Button'
import GlassPanel from '../components/ui/GlassPanel'
import EmptyState from '../components/ui/EmptyState'
import FormError from '../components/ui/FormError'
import SelectField from '../components/ui/SelectField'
import TextField from '../components/ui/TextField'
import { staggerContainer, fadeUp } from '../lib/motion'
import { describeApiError } from '../lib/api'
import {
  deleteBudget,
  listBudgets,
  listCategories,
  upsertBudget,
  type BudgetDto,
  type CategoryDto,
} from '../lib/endpoints'

function fmt(amount: string): string {
  return `₹${Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function currentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const sectionTitle =
  'mb-4 flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#9ba8ab] uppercase'
const sectionDot =
  'h-1.5 w-1.5 rounded-full bg-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.9)]'

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<BudgetDto[]>([])
  const [categories, setCategories] = useState<CategoryDto[]>([])
  const [loading, setLoading] = useState(true)
  const [month] = useState(currentMonth())

  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const reduce = useReducedMotion()

  async function refresh() {
    setLoading(true)
    try {
      const [b, c] = await Promise.all([listBudgets(month), listCategories('EXPENSE')])
      setBudgets(b.budgets)
      setCategories(c.categories.filter((cat) => cat.kind === 'EXPENSE'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!categoryId && categories.length > 0) {
      setCategoryId(categories[0].id)
    }
  }, [categories, categoryId])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      await upsertBudget({ categoryId, amount, month })
      setAmount('')
      await refresh()
    } catch (err) {
      setFormError(describeApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string) {
    setDeleteError('')
    try {
      await deleteBudget(id)
      await refresh()
    } catch (err) {
      setDeleteError(describeApiError(err))
    }
  }

  const unbudgetedCategories = categories.filter(
    (c) => !budgets.some((b) => b.category.id === c.id),
  )

  // Same entrance as the Accounts heading (skipped for reduced motion).
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
        }

  return (
    <div className="space-y-8">
      <motion.div {...rise(0)}>
        <h1 className="text-4xl font-semibold tracking-tight text-white">Budgets</h1>
        <p className="mt-1 text-[#9ba8ab]">Monthly spending limits by category.</p>
      </motion.div>

      <FormError message={deleteError} />

      {/* Create budget */}
      <GlassPanel>
        <h2 className={sectionTitle}>
          <span className={sectionDot} />
          Set a budget for this month
        </h2>

        <form onSubmit={handleSave} className="grid gap-4 [color-scheme:dark] sm:grid-cols-3">
          <SelectField
            id="budget-category"
            label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            options={(unbudgetedCategories.length > 0 ? unbudgetedCategories : categories).map(
              (c) => ({ value: c.id, label: c.name }),
            )}
          />

          <TextField
            id="budget-amount"
            label="Monthly limit"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 5000"
          />

          <div className="flex items-end">
            <Button type="submit" disabled={submitting || !categoryId || !amount}>
              {submitting ? 'Saving…' : 'Save'}
            </Button>
          </div>

          <div className="sm:col-span-3">
            <FormError message={formError} />
          </div>
        </form>
      </GlassPanel>

      {/* Monthly budgets */}
      <GlassPanel>
        <h2 className={sectionTitle}>
          <span className={sectionDot} />
          This month
        </h2>

        {loading ? (
          <p className="animate-pulse text-sm text-[#9ba8ab] motion-reduce:animate-none">
            Loading…
          </p>
        ) : budgets.length === 0 ? (
          <EmptyState
            icon={PiggyBank}
            title="No budgets set"
            description="Set a monthly limit for a category above to start tracking it."
          />
        ) : (
          <motion.ul
            variants={staggerContainer}
            initial="hidden"
            animate="show"
            className="space-y-2"
          >
            {budgets.map((b) => (
              <motion.li
                key={b.id}
                variants={fadeUp}
                whileHover={reduce ? undefined : { x: 4 }}
                className="group rounded-2xl border border-[#ccd0cf]/10 bg-gradient-to-br from-[#ccd0cf]/[0.08] to-transparent px-4 py-3 shadow-[inset_0_1px_0_rgba(204,208,207,0.1)] backdrop-blur-md transition-all duration-300 hover:border-[#38bdf8]/40 hover:shadow-[0_12px_40px_rgba(14,165,233,0.2)]"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-semibold text-white">{b.category.name}</p>

                  <div className="flex shrink-0 items-center gap-3">
                    <p
                      className={`text-base font-semibold ${
                        b.exceeded ? 'text-expense' : 'text-white'
                      }`}
                    >
                      {fmt(b.spentAmount)} / {fmt(b.budgetedAmount)}
                    </p>

                    <button
                      type="button"
                      aria-label="Delete budget"
                      onClick={() => void handleDelete(b.id)}
                      className="rounded-lg p-1.5 text-[#929fa1] transition-colors duration-200 hover:bg-expense/10 hover:text-expense"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className={`h-full rounded-full ${
                      b.exceeded
                        ? 'bg-expense'
                        : 'bg-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.6)]'
                    }`}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(b.utilizationPercent, 100)}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>

                <p className={`mt-1.5 text-xs ${b.exceeded ? 'text-expense' : 'text-[#9ba8ab]'}`}>
                  {b.exceeded
                    ? `Exceeded by ${fmt((Number(b.spentAmount) - Number(b.budgetedAmount)).toFixed(2))}`
                    : `${b.utilizationPercent}% used · ${fmt(b.remainingAmount)} remaining`}
                </p>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </GlassPanel>
    </div>
  )
}