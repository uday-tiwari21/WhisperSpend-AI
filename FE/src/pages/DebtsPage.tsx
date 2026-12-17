import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { HandCoins, Trash2 } from 'lucide-react'

import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import FormError from '../components/ui/FormError'
import GlassPanel from '../components/ui/GlassPanel'
import SelectField from '../components/ui/SelectField'
import TextField from '../components/ui/TextField'

import { staggerContainer, fadeUp } from '../lib/motion'
import { describeApiError } from '../lib/api'

import {
  createDebt,
  deleteDebt,
  listAccounts,
  listDebts,
  repayDebt,
  type AccountSummary,
  type DebtDto,
} from '../lib/endpoints'

function fmt(amount: string): string {
  return `₹${Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function DebtsPage() {
  const [debts, setDebts] = useState<DebtDto[]>([])
  const [accounts, setAccounts] = useState<AccountSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [showSettled, setShowSettled] = useState(false)

  const [direction, setDirection] = useState<'I_OWE' | 'OWED_TO_ME'>('I_OWE')
  const [personName, setPersonName] = useState('')
  const [amount, setAmount] = useState('')
  const [accountId, setAccountId] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [repayAmounts, setRepayAmounts] = useState<Record<string, string>>({})
  const [repayAccount, setRepayAccount] = useState('')
  const [repayError, setRepayError] = useState<Record<string, string>>({})
  const [repayingId, setRepayingId] = useState<string | null>(null)

  const [deleteError, setDeleteError] = useState('')

  async function refresh() {
    setLoading(true)

    try {
      const [d, a] = await Promise.all([
        listDebts(showSettled),
        listAccounts(),
      ])

      setDebts(d.debts)
      setAccounts(a.accounts.filter((acc) => !acc.archived))
    } finally {
      setLoading(false)
    }
  }

  async function handleDeleteDebt(debtId: string) {
    setDeleteError('')

    try {
      await deleteDebt(debtId)
      await refresh()
    } catch (err) {
      setDeleteError(describeApiError(err))
    }
  }

  useEffect(() => {
    void refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSettled])

  useEffect(() => {
    if (!accountId && accounts.length > 0) {
      setAccountId(accounts[0].id)
    }

    if (!repayAccount && accounts.length > 0) {
      setRepayAccount(accounts[0].id)
    }
  }, [accounts, accountId, repayAccount])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)

    try {
      await createDebt({
        direction,
        accountId,
        amount,
        personName,
      })

      setPersonName('')
      setAmount('')

      await refresh()
    } catch (err) {
      setFormError(describeApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRepay(debtId: string) {
    const value = repayAmounts[debtId]

    if (!value || !repayAccount) return

    setRepayingId(debtId)
    setRepayError((e) => ({ ...e, [debtId]: '' }))

    try {
      await repayDebt(debtId, {
        accountId: repayAccount,
        amount: value,
      })

      setRepayAmounts((a) => ({ ...a, [debtId]: '' }))

      await refresh()
    } catch (err) {
      setRepayError((e) => ({
        ...e,
        [debtId]: describeApiError(err),
      }))
    } finally {
      setRepayingId(null)
    }
  }

  const owed = debts.filter(
    (d) => d.direction === 'I_OWE' && !d.settled,
  )

  const lent = debts.filter(
    (d) => d.direction === 'OWED_TO_ME' && !d.settled,
  )

  const settled = debts.filter((d) => d.settled)

  function DebtRow({ debt }: { debt: DebtDto }) {
    return (
      <motion.li variants={fadeUp} className="py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">
              {debt.person.name}
            </p>

            {debt.notes && (
              <p className="text-xs text-ink-muted">
                {debt.notes}
              </p>
            )}

            {debt.dueDate && (
              <p className="text-xs text-ink-muted">
                Due {debt.dueDate}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <p
              className={`text-sm font-semibold ${
                debt.settled ? 'text-ink-muted' : 'text-white'
              }`}
            >
              {debt.settled ? 'Settled' : fmt(debt.outstandingAmount)}
            </p>

            <button
              type="button"
              aria-label="Delete debt"
              onClick={() => void handleDeleteDebt(debt.id)}
              className="rounded-lg p-1.5 text-ink-muted
                         transition-colors
                         hover:bg-[#e58d83]/10 hover:text-[#e58d83]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {!debt.settled && (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <TextField
              id={`repay-${debt.id}`}
              label=""
              inputMode="decimal"
              placeholder="Amount"
              value={repayAmounts[debt.id] ?? ''}
              onChange={(e) =>
                setRepayAmounts((a) => ({
                  ...a,
                  [debt.id]: e.target.value,
                }))
              }
              className="max-w-[140px]"
            />

            <Button
              variant="secondary"
              disabled={
                repayingId === debt.id || !repayAmounts[debt.id]
              }
              onClick={() => void handleRepay(debt.id)}
            >
              {debt.direction === 'I_OWE'
                ? 'Record repayment'
                : 'Record received'}
            </Button>
          </div>
        )}

        <FormError message={repayError[debt.id]} />
      </motion.li>
    )
  }

  return (
    <div className="space-y-8 [color-scheme:dark]">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Debts
        </h1>

        <p className="mt-1 text-[#929fa1]">
          Money you owe, and money owed to you.
        </p>
      </div>

      <FormError message={deleteError} />

      {/* Create debt */}
      <GlassPanel>
        <h2 className="mb-4 text-sm font-medium text-white">
          Record a new debt
        </h2>

        <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id="debt-direction"
            label="Type"
            value={direction}
            onChange={(e) =>
              setDirection(e.target.value as 'I_OWE' | 'OWED_TO_ME')
            }
            options={[
              { value: 'I_OWE', label: 'I borrowed money' },
              { value: 'OWED_TO_ME', label: 'I lent money' },
            ]}
          />

          <SelectField
            id="debt-account"
            label="Account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            options={accounts.map((a) => ({
              value: a.id,
              label: a.name,
            }))}
          />

          <TextField
            id="debt-person"
            label="Person"
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
            placeholder="e.g. Rahul"
            required
          />

          <TextField
            id="debt-amount"
            label="Amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
          />

          <div className="sm:col-span-2">
            <FormError message={formError} />

            <Button
              type="submit"
              disabled={
                submitting || !personName || !amount || !accountId
              }
            >
              {submitting ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      </GlassPanel>

      {loading ? (
        <p className="text-sm text-[#929fa1]">
          Loading…
        </p>
      ) : (
        <>
          {/* You owe */}
          <GlassPanel>
            <h2 className="mb-2 text-sm font-medium text-white">
              You owe
            </h2>

            {owed.length === 0 ? (
              <EmptyState
                icon={HandCoins}
                title="Nothing outstanding"
                description="Debts you owe will appear here."
              />
            ) : (
              <motion.ul
                variants={staggerContainer}
                initial="hidden"
                animate="show"
                className="divide-y divide-[#ccd0cf]/10"
              >
                {owed.map((d) => (
                  <DebtRow key={d.id} debt={d} />
                ))}
              </motion.ul>
            )}
          </GlassPanel>

          {/* Owed to you */}
          <GlassPanel>
            <h2 className="mb-2 text-sm font-medium text-white">
              Owed to you
            </h2>

            {lent.length === 0 ? (
              <EmptyState
                icon={HandCoins}
                title="Nothing outstanding"
                description="Money lent to others will appear here."
              />
            ) : (
              <motion.ul
                variants={staggerContainer}
                initial="hidden"
                animate="show"
                className="divide-y divide-[#ccd0cf]/10"
              >
                {lent.map((d) => (
                  <DebtRow key={d.id} debt={d} />
                ))}
              </motion.ul>
            )}
          </GlassPanel>

          {/* Settled debts */}
          <div>
            <button
              type="button"
              onClick={() => setShowSettled((v) => !v)}
              className="text-sm font-medium text-[#a3b8b0]
                         transition-colors
                         hover:text-[#c0d0c8] hover:underline"
            >
              {showSettled
                ? 'Hide settled debts'
                : 'Show settled debts'}
            </button>

            {showSettled && settled.length > 0 && (
              <GlassPanel className="mt-3">
                <ul className="divide-y divide-[#ccd0cf]/10">
                  {settled.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between py-3 text-sm text-[#929fa1]"
                    >
                      <span>{d.person.name}</span>
                      <span>Settled</span>
                    </li>
                  ))}
                </ul>
              </GlassPanel>
            )}
          </div>
        </>
      )}
    </div>
  )
}