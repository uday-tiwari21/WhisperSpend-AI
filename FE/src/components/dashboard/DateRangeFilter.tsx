import { motion } from 'motion/react'
import { dateRanges, type DateRangeId } from '../../lib/dateRanges'

interface DateRangeFilterProps {
  value: DateRangeId
  onChange: (id: DateRangeId) => void
}

export default function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  return (
    <div
      role="group"
      aria-label="Date range"
      className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-[#ccd0cf]/10 bg-[#ccd0cf]/[0.07] p-1 shadow-[inset_0_1px_0_rgba(204,208,207,0.1)] backdrop-blur-md [scrollbar-width:none]"
    >
      {dateRanges.map((range) => {
        const active = range.id === value
        return (
          <button
            key={range.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(range.id)}
            className={`relative shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#38bdf8] ${
              active ? 'text-white' : 'text-[#9ba8ab] hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId="range-active"
                className="absolute inset-0 rounded-lg border border-[#38bdf8]/40 bg-[#38bdf8]/20 shadow-[0_0_16px_rgba(56,189,248,0.35),inset_0_1px_0_rgba(255,255,255,0.2)]"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative">{range.label}</span>
          </button>
        )
      })}
    </div>
  )
}
