import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Card from '../ui/Card'
import EmptyState from '../ui/EmptyState'
import { BarChart3, TrendingDown, TrendingUp } from 'lucide-react'
import type { TrendDto } from '../../lib/endpoints'

function formatLabel(label: string, granularity: 'day' | 'month'): string {
  if (granularity === 'month') {
    const [year, month] = label.split('-')
    return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-IN', {
      month: 'short',
      year: '2-digit',
    })
  }
  const [, month, day] = label.split('-')
  return `${day}/${month}`
}

const rupees = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const compact = (n: number) => (Math.abs(n) >= 1000 ? `${Math.round(n / 100) / 10}k` : `${n}`)

interface TooltipEntry {
  name?: string | number
  value?: number | string
}
interface GlassTooltipProps {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string | number
}

function GlassTooltip({ active, payload, label }: GlassTooltipProps) {
  if (!active || !payload?.length) return null
  const income = Number(payload.find((p) => p.name === 'Income')?.value ?? 0)
  const expense = Number(payload.find((p) => p.name === 'Expense')?.value ?? 0)
  const net = income - expense
  const positive = net >= 0

  return (
    <div
      className="min-w-[11rem] rounded-xl border border-[#ccd0cf]/15 bg-[#11212d]/85 p-3
                 backdrop-blur-xl shadow-[0_8px_32px_rgba(6,20,27,0.6),inset_0_1px_0_rgba(204,208,207,0.1)]"
    >
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#9ba8ab]">{label}</p>
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-[#9ba8ab]">
            <span className="h-2 w-2 rounded-full bg-[#34d399] shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            Income
          </span>
          <span className="font-semibold text-[#6ee7b7]">{rupees(income)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-[#9ba8ab]">
            <span className="h-2 w-2 rounded-full bg-[#fb7185] shadow-[0_0_8px_rgba(251,113,133,0.8)]" />
            Expense
          </span>
          <span className="font-semibold text-[#fda4af]">{rupees(expense)}</span>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-4 border-t border-[#ccd0cf]/10 pt-2 text-xs">
        <span className="text-[#9ba8ab]">Net</span>
        <span className={`font-semibold ${positive ? 'text-[#6ee7b7]' : 'text-[#fda4af]'}`}>
          {positive ? '+' : '-'}
          {rupees(Math.abs(net))}
        </span>
      </div>
    </div>
  )
}

export default function IncomeExpenseChart({ trend }: { trend: TrendDto | null }) {
  if (!trend || trend.points.length === 0) {
    return (
      <Card>
        <h2 className="text-sm font-medium text-[#ccd0cf]">Income vs expenses</h2>
        <EmptyState
          icon={BarChart3}
          title="No transactions yet"
          description="This chart appears once you add your first income or expense."
        />
      </Card>
    )
  }

  const data = trend.points.map((p) => ({
    label: formatLabel(p.label, trend.granularity),
    Income: Number(p.income),
    Expense: Number(p.expense),
  }))

  const totalIncome = data.reduce((s, d) => s + d.Income, 0)
  const totalExpense = data.reduce((s, d) => s + d.Expense, 0)

  return (
    <Card>
      {/* Header with live totals acting as the legend */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-[#ccd0cf]">Income vs expenses</h2>
          <p className="mt-0.5 text-xs text-[#9ba8ab]">Hover a bar for the breakdown</p>
        </div>
        <div className="flex gap-3">
          <div
            className="relative overflow-hidden rounded-xl border border-[#34d399]/25 bg-[#34d399]/10
                       px-3.5 py-2 backdrop-blur-md shadow-[0_0_24px_rgba(52,211,153,0.15)]"
          >
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#6ee7b7]">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              Income
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[#ccd0cf]">{rupees(totalIncome)}</div>
          </div>
          <div
            className="relative overflow-hidden rounded-xl border border-[#fb7185]/25 bg-[#fb7185]/10
                       px-3.5 py-2 backdrop-blur-md shadow-[0_0_24px_rgba(251,113,133,0.15)]"
          >
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#fda4af]">
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              Expense
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[#ccd0cf]">{rupees(totalExpense)}</div>
          </div>
        </div>
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ left: -10, right: 10, top: 5, bottom: 0 }}
            barGap={4}
            barCategoryGap="22%"
          >
            <defs>
              <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6ee7b7" stopOpacity={1} />
                <stop offset="100%" stopColor="#10b981" stopOpacity={0.3} />
              </linearGradient>
              <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fda4af" stopOpacity={1} />
                <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.3} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="2 6"
              vertical={false}
              stroke="#ccd0cf"
              strokeOpacity={0.1}
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#9ba8ab' }}
              tickLine={false}
              axisLine={{ stroke: '#4a5c6a', strokeOpacity: 0.4 }}
              tickMargin={8}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#9ba8ab' }}
              tickLine={false}
              axisLine={false}
              width={48}
              tickFormatter={compact}
            />
            <Tooltip
              content={<GlassTooltip />}
              cursor={{ fill: 'rgba(204, 208, 207, 0.06)', radius: 8 }}
            />
            <Legend wrapperStyle={{ display: 'none' }} />
            <Bar
              dataKey="Income"
              fill="url(#incomeFill)"
              radius={[8, 8, 2, 2]}
              stroke="#34d399"
              strokeOpacity={0.5}
              maxBarSize={28}
              background={{ fill: 'rgba(204, 208, 207, 0.03)', radius: 8 }}
              animationDuration={900}
            />
            <Bar
              dataKey="Expense"
              fill="url(#expenseFill)"
              radius={[8, 8, 2, 2]}
              stroke="#fb7185"
              strokeOpacity={0.5}
              maxBarSize={28}
              animationDuration={900}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}