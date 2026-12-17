import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Banknote, Coins, CreditCard, Landmark, Wallet, type LucideIcon } from 'lucide-react'
import Button from '../components/ui/Button'
import FormError from '../components/ui/FormError'
import GlassPanel from '../components/ui/GlassPanel'
import GlassStage from '../components/ui/GlassStage'
import SelectField from '../components/ui/SelectField'
import TextField from '../components/ui/TextField'
import { api, describeApiError } from '../lib/api'
import type { AccountSummary } from '../lib/endpoints'
import { listAccounts } from '../lib/endpoints'
import { fadeUp, staggerContainer } from '../lib/motion'


const accountTypes = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_SAVINGS', label: 'Bank (savings)' },
  { value: 'BANK_CURRENT', label: 'Bank (current)' },
  { value: 'WALLET', label: 'Wallet' },
  { value: 'CREDIT_CARD', label: 'Credit card' },
  { value: 'OTHER', label: 'Other' },
]

// Decoration only: which icon each account type gets.
const typeIcons: Record<string, LucideIcon> = {
  CASH: Banknote,
  BANK_SAVINGS: Landmark,
  BANK_CURRENT: Landmark,
  WALLET: Wallet,
  CREDIT_CARD: CreditCard,
  OTHER: Coins,
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<AccountSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [type, setType] = useState('CASH')
  const [openingBalance, setOpeningBalance] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const reduce = useReducedMotion()

  async function refresh() {
    setLoading(true)
    try {
      const data = await listAccounts()
      setAccounts(data.accounts)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await api('/api/accounts', {
        method: 'POST',
        body: { name, type, openingBalance: openingBalance || '0' },
      })
      setName('')
      setOpeningBalance('')
      await refresh()
    } catch (err) {
      setError(describeApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  // Staggered entrance for each block (skipped for reduced motion).
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
        }

  return (
    <GlassStage>
      <div className="space-y-8">
        <motion.div {...rise(0)}>
          <h1
            className="text-4xl font-semibold tracking-tight text-white"
          >
            Accounts
          </h1>
          <p className="mt-1 text-[#9ba8ab]">Cash, bank accounts, wallets and cards.</p>
        </motion.div>

        <motion.div {...rise(0.1)}>
          <GlassPanel>
            <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#9ba8ab] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.9)]" />
              Add an account
            </h2>
            {/* [color-scheme:dark] keeps native dropdowns readable on the dark glass */}
            <form
              onSubmit={handleCreate}
              className="grid gap-4 [color-scheme:dark] sm:grid-cols-3"
            >
              <TextField
                id="account-name"
                label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Wallet"
                required
              />
              <SelectField
                id="account-type"
                label="Type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                options={accountTypes}
              />
              <TextField
                id="account-opening"
                label="Opening balance"
                inputMode="decimal"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                placeholder="0"
              />
              <div className="sm:col-span-3">
                <FormError message={error} />
                <Button type="submit" disabled={submitting || !name}>
                  {submitting ? 'Adding…' : 'Add account'}
                </Button>
              </div>
            </form>
          </GlassPanel>
        </motion.div>

        <motion.div {...rise(0.2)}>
          <GlassPanel>
            <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#9ba8ab] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.9)]" />
              Your accounts
            </h2>
            {loading ? (
              <p className="animate-pulse text-sm text-[#9ba8ab] motion-reduce:animate-none">
                Loading…
              </p>
            ) : accounts.length === 0 ? (
              <p className="text-sm text-[#9ba8ab]">No accounts yet. Add one above.</p>
            ) : (
              <motion.ul
                variants={staggerContainer}
                initial="hidden"
                animate="show"
                className="space-y-2"
              >
                {accounts.map((account) => {
                  const Icon = typeIcons[account.type] ?? Coins
                  const typeLabel =
                    accountTypes.find((t) => t.value === account.type)?.label ?? account.type
                  return (
                    <motion.li
                      key={account.id}
                      variants={fadeUp}
                      whileHover={reduce ? undefined : { x: 4 }}
                      className="group flex items-center justify-between gap-4 rounded-2xl border border-[#ccd0cf]/10 bg-gradient-to-br from-[#ccd0cf]/[0.08] to-transparent px-4 py-3 shadow-[inset_0_1px_0_rgba(204,208,207,0.1)] backdrop-blur-md transition-all duration-300 hover:border-[#38bdf8]/40 hover:shadow-[0_12px_40px_rgba(14,165,233,0.2)]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 ${
                            account.isLiability
                              ? 'bg-[#fbbf24]/15 text-[#fcd34d] ring-[#fbbf24]/40 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                              : 'bg-[#38bdf8]/15 text-[#7dd3fc] ring-[#38bdf8]/40 shadow-[0_0_20px_rgba(56,189,248,0.3)]'
                          }`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{account.name}</p>
                          <p className="text-xs text-[#9ba8ab]">{typeLabel}</p>
                        </div>
                      </div>
                      <p
                        className={`shrink-0 text-base font-semibold ${
                          account.isLiability ? 'text-[#fcd34d]' : 'text-white'
                        }`}
                      >
                        ₹{account.balance}
                      </p>
                    </motion.li>
                  )
                })}
              </motion.ul>
            )}
          </GlassPanel>
        </motion.div>
      </div>
    </GlassStage>
  )
}
