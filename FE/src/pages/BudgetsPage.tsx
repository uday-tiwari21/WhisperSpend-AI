import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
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

  async function refresh() {
    setLoading(true)
    try {
      const [b, c] = await Promise.all([
        listBudgets(month),
        listCategories('EXPENSE'),
      ])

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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Budgets</h1>
        <p className="mt-1 text-ink-muted">
          Monthly spending limits by category.
        </p>
      </div>

      <FormError message={deleteError} />

      {/* Create budget */}
      <GlassPanel>
        <h2 className="mb-4 text-sm font-medium">
          Set a budget for this month
        </h2>

        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-3">
          <SelectField
            id="budget-category"
            label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            options={
              unbudgetedCategories.length > 0
                ? unbudgetedCategories.map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))
                : categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))
            }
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
            <Button
              type="submit"
              disabled={submitting || !categoryId || !amount}
            >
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
        <h2 className="mb-4 text-sm font-medium">This month</h2>

        {loading ? (
          <p className="text-sm text-ink-muted">Loading…</p>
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
            className="space-y-5"
          >
            {budgets.map((b) => (
              <motion.li key={b.id} variants={fadeUp}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">
                    {b.category.name}
                  </p>

                  <div className="flex items-center gap-3">
                    <p
                      className={`text-sm font-semibold ${
                        b.exceeded ? 'text-expense' : 'text-[#e4e7e5]'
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
                      <Trash2
                        className="h-4 w-4"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className={`h-full rounded-full ${
                      b.exceeded ? 'bg-expense' : 'bg-brand-500'
                    }`}
                    initial={{ width: 0 }}
                    animate={{
                      width: `${Math.min(b.utilizationPercent, 100)}%`,
                    }}
                    transition={{ duration: 0.4 }}
                  />
                </div>

                <p
                  className={`mt-1 text-xs ${
                    b.exceeded ? 'text-expense' : 'text-ink-muted'
                  }`}
                >
                  {b.exceeded
                    ? `Exceeded by ${fmt(
                        (
                          Number(b.spentAmount) -
                          Number(b.budgetedAmount)
                        ).toFixed(2),
                      )}`
                    : `${b.utilizationPercent}% used · ${fmt(
                        b.remainingAmount,
                      )} remaining`}
                </p>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </GlassPanel>
    </div>
  )
}