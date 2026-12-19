import { useState } from 'react'
import { motion } from 'motion/react'
import { ListOrdered, PieChart } from 'lucide-react'
import Card from '../ui/Card'
import EmptyState from '../ui/EmptyState'
import SegmentedControl from '../ui/SegmentedControl'
import { baseTransition } from '../../lib/motion'
import { formatMoney, type ItemStat } from '../../lib/analytics'

type View = 'category' | 'item'
type Sort = 'amount' | 'frequency'

const COLLAPSED_COUNT = 8

// Each rank gets its own accent. Full class names so Tailwind can detect them.
const accents = [
  { bar: 'from-[#10b981] to-[#6ee7b7]', glow: 'shadow-[0_0_12px_rgba(52,211,153,0.5)]', badge: 'bg-[#34d399]/15 text-[#6ee7b7] ring-[#34d399]/40' },
  { bar: 'from-[#0ea5e9] to-[#7dd3fc]', glow: 'shadow-[0_0_12px_rgba(56,189,248,0.5)]', badge: 'bg-[#38bdf8]/15 text-[#7dd3fc] ring-[#38bdf8]/40' },
  { bar: 'from-[#8b5cf6] to-[#c4b5fd]', glow: 'shadow-[0_0_12px_rgba(167,139,250,0.5)]', badge: 'bg-[#a78bfa]/15 text-[#c4b5fd] ring-[#a78bfa]/40' },
  { bar: 'from-[#f59e0b] to-[#fcd34d]', glow: 'shadow-[0_0_12px_rgba(251,191,36,0.5)]', badge: 'bg-[#fbbf24]/15 text-[#fcd34d] ring-[#fbbf24]/40' },
  { bar: 'from-[#f43f5e] to-[#fda4af]', glow: 'shadow-[0_0_12px_rgba(251,113,133,0.5)]', badge: 'bg-[#fb7185]/15 text-[#fda4af] ring-[#fb7185]/40' },
  { bar: 'from-[#14b8a6] to-[#5eead4]', glow: 'shadow-[0_0_12px_rgba(45,212,191,0.5)]', badge: 'bg-[#2dd4bf]/15 text-[#5eead4] ring-[#2dd4bf]/40' },
]

interface Coverage {
  itemized: number // expenses in the period that have items
  total: number // all expenses in the period
}

// Matches the backend getCategoryBreakdown rows, highest spend first.
export interface CategoryStat {
  name: string
  total: string
  share: number // relative to the top category (top = 100)
}

interface SpendingBreakdownProps {
  periodLabel: string
  items?: ItemStat[]
  categories?: CategoryStat[]
  coverage?: Coverage
}

interface RowProps {
  index: number
  name: string
  amount: string
  share: number
  detail?: string
  showPercent?: boolean
}

function BreakdownRow({ index, name, amount, share, detail, showPercent = true }: RowProps) {
  const a = accents[index % accents.length]

  return (
    <motion.li
      layout="position"
      className="group flex items-center gap-3 rounded-xl border border-[#ccd0cf]/[0.06]
                 bg-[#ccd0cf]/[0.03] px-3.5 py-3 backdrop-blur-md transition-colors
                 hover:border-[#ccd0cf]/20 hover:bg-[#ccd0cf]/[0.07]"
    >
      {/* Rank badge */}
      <span
        aria-hidden="true"
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs
                    font-semibold ring-1 transition-transform duration-300
                    group-hover:scale-110 ${a.badge}`}
      >
        {index + 1}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate text-sm font-medium text-[#ccd0cf]">{name}</span>
          <span className="shrink-0 text-sm font-semibold text-[#ccd0cf]">
            {formatMoney(amount)}
          </span>
        </div>
        <div
          aria-hidden="true"
          className="mt-2 h-2 overflow-hidden rounded-full bg-[#06141b]/60
                     shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)]"
        >
          <motion.div
            className={`h-full rounded-full bg-gradient-to-r ${a.bar} ${a.glow}`}
            initial={{ width: 0 }}
            animate={{ width: `${share}%` }}
            transition={baseTransition}
          />
        </div>
        {(detail || showPercent) && (
          <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-[#9ba8ab]">
            <span>{detail}</span>
            {showPercent && <span className="tabular-nums">{Math.round(share)}%</span>}
          </div>
        )}
      </div>
    </motion.li>
  )
}

export default function SpendingBreakdown({
  periodLabel,
  items = [],
  categories = [],
  coverage,
}: SpendingBreakdownProps) {
  const [view, setView] = useState<View>('category')
  const [sort, setSort] = useState<Sort>('amount')
  const [expanded, setExpanded] = useState(false)

  // "amount" keeps the order the backend sends (highest spend first), so the
  // browser does no money comparisons. "frequency" sorts by purchase count;
  // sort() is stable, so ties keep their amount order.
  const ordered =
    sort === 'amount' ? items : [...items].sort((a, b) => b.purchaseCount - a.purchaseCount)
  const visible = expanded ? ordered : ordered.slice(0, COLLAPSED_COUNT)
  const visibleCategories = expanded ? categories : categories.slice(0, COLLAPSED_COUNT)

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-[#ccd0cf]">Spending breakdown</h2>
          <p className="mt-0.5 text-xs text-[#9ba8ab]">{periodLabel}</p>
        </div>
        <SegmentedControl
          label="Breakdown view"
          layoutId="breakdown-view"
          value={view}
          onChange={(v) => {
            setView(v)
            setExpanded(false)
          }}
          options={[
            { value: 'category', label: 'By category' },
            { value: 'item', label: 'By item' },
          ]}
        />
      </div>

      <motion.div
        key={view}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={baseTransition}
      >
        {view === 'category' ? (
          categories.length === 0 ? (
            <EmptyState
              icon={PieChart}
              title="Nothing to show yet"
              description="Your category breakdown will appear after you record expenses."
            />
          ) : (
            <div className="mt-5">
              <ul className="space-y-3">
                {visibleCategories.map((c, i) => (
                  <BreakdownRow
                    key={c.name}
                    index={i}
                    name={c.name}
                    amount={c.total}
                    share={c.share}
                    showPercent={false}
                  />
                ))}
              </ul>

              {categories.length > COLLAPSED_COUNT && (
                <button
                  type="button"
                  onClick={() => setExpanded((e) => !e)}
                  className="mt-4 rounded text-sm font-medium text-[#7dd3fc] transition-colors
                             hover:text-[#bae6fd] hover:underline focus-visible:outline-none
                             focus-visible:ring-2 focus-visible:ring-[#38bdf8]/50"
                >
                  {expanded ? 'Show fewer' : `Show all ${categories.length} categories`}
                </button>
              )}
            </div>
          )
        ) : items.length === 0 ? (
          <EmptyState
            icon={ListOrdered}
            title="No itemized expenses yet"
            description="Add items to an expense (for example rice 500, milk 100) and your most bought items will appear here."
          />
        ) : (
          <div className="mt-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#9ba8ab]">Sort by</span>
              <SegmentedControl
                label="Sort items"
                layoutId="breakdown-sort"
                value={sort}
                onChange={setSort}
                options={[
                  { value: 'amount', label: 'Most spent' },
                  { value: 'frequency', label: 'Most frequent' },
                ]}
              />
            </div>

            <ul className="mt-5 space-y-3">
              {visible.map((item, i) => (
                <BreakdownRow
                  key={item.name}
                  index={i}
                  name={item.name}
                  amount={item.totalAmount}
                  share={item.share}
                  detail={`Bought in ${item.purchaseCount} ${
                    item.purchaseCount === 1 ? 'purchase' : 'purchases'
                  }`}
                />
              ))}
            </ul>

            {ordered.length > COLLAPSED_COUNT && (
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="mt-4 rounded text-sm font-medium text-[#7dd3fc] transition-colors
                           hover:text-[#bae6fd] hover:underline focus-visible:outline-none
                           focus-visible:ring-2 focus-visible:ring-[#38bdf8]/50"
              >
                {expanded ? 'Show fewer' : `Show all ${ordered.length} items`}
              </button>
            )}

            <div className="mt-5 space-y-1 border-t border-[#ccd0cf]/10 pt-4 text-xs text-[#9ba8ab]">
              {coverage && (
                <p>
                  Based on itemized expenses only: {coverage.itemized} of {coverage.total} expenses
                  in this period.
                </p>
              )}
              <p>Frequency counts how many separate purchases included the item.</p>
            </div>
          </div>
        )}
      </motion.div>
    </Card>
  )
}