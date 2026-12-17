import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import Button from '../ui/Button'
import Card from '../ui/Card'
import FormError from '../ui/FormError'
import SelectField from '../ui/SelectField'
import TextField from '../ui/TextField'
import type { AccountSummary, VoiceItem, VoiceProposal } from '../../lib/endpoints'

interface TransactionConfirmProps {
  type: 'EXPENSE' | 'INCOME'
  accountId: string
  categoryName?: string
  amount?: string
  items?: VoiceItem[]
  description?: string
}
interface DebtConfirmProps {
  action: 'new-debt'
  direction: 'I_OWE' | 'OWED_TO_ME'
  accountId: string
  personName: string
  amount: string
}
interface RepaymentConfirmProps {
  action: 'repayment'
  debtId: string
  accountId: string
  amount: string
}

interface ConfirmationCardProps {
  proposal: VoiceProposal
  accounts: AccountSummary[]
  matchingDebts: { id: string; direction: 'I_OWE' | 'OWED_TO_ME'; outstandingAmount: string }[]
  onConfirmTransaction: (edited: TransactionConfirmProps) => void
  onConfirmDebt: (edited: DebtConfirmProps) => void
  onConfirmRepayment: (edited: RepaymentConfirmProps) => void
  onCancel: () => void
}

export default function ConfirmationCard({
  proposal,
  accounts,
  matchingDebts,
  onConfirmTransaction,
  onConfirmDebt,
  onConfirmRepayment,
  onCancel,
}: ConfirmationCardProps) {
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '')
  useEffect(() => {
    if (!accountId && accounts.length > 0) setAccountId(accounts[0].id)
  }, [accounts, accountId])

  // --- Ordinary transaction state ---
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>(
    proposal.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
  )
  const [categoryName, setCategoryName] = useState(proposal.categoryName ?? '')
  const [amount, setAmount] = useState(proposal.amount ?? '')
  const [items, setItems] = useState<VoiceItem[]>(proposal.items ?? [])
  const [description, setDescription] = useState(proposal.description ?? '')

  // --- Debt state (borrowing/lending) ---
  const [personName, setPersonName] = useState(proposal.personName ?? '')
  const [debtDirection, setDebtDirection] = useState<'I_OWE' | 'OWED_TO_ME'>(
    proposal.type === 'LENDING' ? 'OWED_TO_ME' : 'I_OWE',
  )
  const [debtAmount, setDebtAmount] = useState(proposal.amount ?? '')

  // --- Repayment state ---
  const [selectedDebtId, setSelectedDebtId] = useState(matchingDebts[0]?.id ?? '')
  const [repayAmount, setRepayAmount] = useState(proposal.amount ?? '')
  const [repayError, setRepayError] = useState('')

  useEffect(() => {
    if (!selectedDebtId && matchingDebts.length > 0) setSelectedDebtId(matchingDebts[0].id)
  }, [matchingDebts, selectedDebtId])

  if (proposal.kind === 'debt' && proposal.type === 'REPAYMENT') {
    if (matchingDebts.length === 0) {
      return (
        <Card>
          <h2 className="text-sm font-medium">No matching debt found</h2>
          <p className="mt-2 text-sm text-ink-muted">
            You mentioned a repayment involving "{proposal.personName}", but there's no outstanding
            debt with that name. Please record it from the Debts page instead.
          </p>
          <Button variant="secondary" className="mt-4" onClick={onCancel}>
            Close
          </Button>
        </Card>
      )
    }

    return (
      <Card>
        <h2 className="text-sm font-medium">Confirm repayment</h2>
        <p className="mt-1 text-xs text-ink-muted">Review and edit before saving. Nothing is saved yet.</p>

        <div className="mt-5 space-y-4">
          <SelectField
            id="confirm-debt"
            label="Which debt"
            value={selectedDebtId}
            onChange={(e) => setSelectedDebtId(e.target.value)}
            options={matchingDebts.map((d) => ({
              value: d.id,
              label: `${d.direction === 'I_OWE' ? 'You owe' : 'Owed to you'}: ₹${d.outstandingAmount}`,
            }))}
          />
          <SelectField
            id="confirm-account"
            label="Account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            options={accounts.map((a) => ({ value: a.id, label: `${a.name} (${a.balance})` }))}
          />
          <TextField
            id="confirm-repay-amount"
            label="Amount"
            inputMode="decimal"
            value={repayAmount}
            onChange={(e) => setRepayAmount(e.target.value)}
          />
          <FormError message={repayError} />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              disabled={!accountId || !selectedDebtId || !repayAmount}
              onClick={() => {
                setRepayError('')
                onConfirmRepayment({ action: 'repayment', debtId: selectedDebtId, accountId, amount: repayAmount })
              }}
            >
              Confirm and save
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  if (proposal.kind === 'debt') {
    return (
      <Card>
        <h2 className="text-sm font-medium">Confirm debt</h2>
        <p className="mt-1 text-xs text-ink-muted">Review and edit before saving. Nothing is saved yet.</p>

        <div className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="confirm-direction"
              label="Type"
              value={debtDirection}
              onChange={(e) => setDebtDirection(e.target.value as 'I_OWE' | 'OWED_TO_ME')}
              options={[
                { value: 'I_OWE', label: 'I borrowed money' },
                { value: 'OWED_TO_ME', label: 'I lent money' },
              ]}
            />
            <SelectField
              id="confirm-account-debt"
              label="Account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              options={accounts.map((a) => ({ value: a.id, label: `${a.name} (${a.balance})` }))}
            />
          </div>
          <TextField
            id="confirm-person"
            label="Person"
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
          />
          <TextField
            id="confirm-debt-amount"
            label="Amount"
            inputMode="decimal"
            value={debtAmount}
            onChange={(e) => setDebtAmount(e.target.value)}
          />
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              disabled={!accountId || !personName || !debtAmount}
              onClick={() =>
                onConfirmDebt({
                  action: 'new-debt',
                  direction: debtDirection,
                  accountId,
                  personName,
                  amount: debtAmount,
                })
              }
            >
              Confirm and save
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  // --- Ordinary transaction view (unchanged from before) ---
  const hasItems = items.length > 0
  const total = hasItems
    ? items.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0).toFixed(2)
    : amount

  const updateItem = (index: number, field: keyof VoiceItem, value: string) => {
    setItems((current) => current.map((item, i) => (i === index ? { ...item, [field]: value } : item)))
  }

  return (
    <Card>
      <h2 className="text-sm font-medium">Confirm transaction</h2>
      <p className="mt-1 text-xs text-ink-muted">Review and edit before saving. Nothing is saved yet.</p>

      <div className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id="confirm-type"
            label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as 'EXPENSE' | 'INCOME')}
            options={[
              { value: 'EXPENSE', label: 'Expense' },
              { value: 'INCOME', label: 'Income' },
            ]}
          />
          <SelectField
            id="confirm-account"
            label="Account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            options={accounts.map((a) => ({ value: a.id, label: `${a.name} (${a.balance})` }))}
          />
        </div>

        <TextField
          id="confirm-category"
          label="Category"
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
          placeholder="e.g. Groceries"
        />

        {hasItems ? (
          <div>
            <p className="mb-2 text-sm font-medium">Items</p>
            <ul className="space-y-2">
              {items.map((item, i) => (
                <motion.li key={i} layout className="grid grid-cols-[1fr_70px_90px] gap-2">
                  <TextField
                    id={`item-name-${i}`}
                    label={i === 0 ? 'Name' : ''}
                    value={item.name}
                    onChange={(e) => updateItem(i, 'name', e.target.value)}
                  />
                  <TextField
                    id={`item-qty-${i}`}
                    label={i === 0 ? 'Qty' : ''}
                    value={item.quantity}
                    onChange={(e) => updateItem(i, 'quantity', e.target.value)}
                  />
                  <TextField
                    id={`item-total-${i}`}
                    label={i === 0 ? 'Amount' : ''}
                    value={item.lineTotal}
                    onChange={(e) => updateItem(i, 'lineTotal', e.target.value)}
                  />
                </motion.li>
              ))}
            </ul>
            <p className="mt-2 text-right text-sm font-semibold">Total: ₹{total}</p>
          </div>
        ) : (
          <TextField
            id="confirm-amount"
            label="Amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        )}

        <TextField
          id="confirm-description"
          label="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="flex gap-3 pt-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            disabled={!accountId || (!hasItems && !amount)}
            onClick={() =>
              onConfirmTransaction({
                type,
                accountId,
                categoryName: categoryName || undefined,
                amount: hasItems ? undefined : amount,
                items: hasItems ? items : undefined,
                description: description || undefined,
              })
            }
          >
            Confirm and save
          </Button>
        </div>
      </div>
    </Card>
  )
}