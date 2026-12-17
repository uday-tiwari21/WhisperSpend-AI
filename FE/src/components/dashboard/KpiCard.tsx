import { motion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import { fadeUp } from '../../lib/motion'

type Tone = 'income' | 'expense' | 'neutral' | 'debt'

// Full class names so Tailwind can detect them.
const tones: Record<
  Tone,
  { chip: string; line: string; glow: string; accent: string; hover: string; bar: string }
> = {
  // Emerald
  income: {
    chip: 'bg-[#34d399]/15 text-[#6ee7b7] ring-1 ring-[#34d399]/40 shadow-[0_0_20px_rgba(52,211,153,0.35)]',
    line: 'via-[#34d399]',
    glow: 'bg-[#10b981]/35',
    accent: 'text-[#6ee7b7]',
    hover: 'hover:border-[#34d399]/40 hover:shadow-[0_12px_40px_rgba(16,185,129,0.25)]',
    bar: 'from-[#10b981] to-[#6ee7b7]',
  },
  // Rose
  expense: {
    chip: 'bg-[#fb7185]/15 text-[#fda4af] ring-1 ring-[#fb7185]/40 shadow-[0_0_20px_rgba(251,113,133,0.35)]',
    line: 'via-[#fb7185]',
    glow: 'bg-[#f43f5e]/35',
    accent: 'text-[#fda4af]',
    hover: 'hover:border-[#fb7185]/40 hover:shadow-[0_12px_40px_rgba(244,63,94,0.25)]',
    bar: 'from-[#f43f5e] to-[#fda4af]',
  },
  // Sky
  neutral: {
    chip: 'bg-[#38bdf8]/15 text-[#7dd3fc] ring-1 ring-[#38bdf8]/40 shadow-[0_0_20px_rgba(56,189,248,0.35)]',
    line: 'via-[#38bdf8]',
    glow: 'bg-[#0ea5e9]/35',
    accent: 'text-[#7dd3fc]',
    hover: 'hover:border-[#38bdf8]/40 hover:shadow-[0_12px_40px_rgba(14,165,233,0.25)]',
    bar: 'from-[#0ea5e9] to-[#7dd3fc]',
  },
  // Amber
  debt: {
    chip: 'bg-[#fbbf24]/15 text-[#fcd34d] ring-1 ring-[#fbbf24]/40 shadow-[0_0_20px_rgba(251,191,36,0.35)]',
    line: 'via-[#fbbf24]',
    glow: 'bg-[#f59e0b]/35',
    accent: 'text-[#fcd34d]',
    hover: 'hover:border-[#fbbf24]/40 hover:shadow-[0_12px_40px_rgba(245,158,11,0.25)]',
    bar: 'from-[#f59e0b] to-[#fcd34d]',
  },
}

interface KpiCardProps {
  label: string
  icon: LucideIcon
  tone: Tone
  value?: string // undefined means "no data yet"
}

export default function KpiCard({ label, icon: Icon, tone, value }: KpiCardProps) {
  const t = tones[tone]
  // Split the currency symbol from the number so it can be styled separately.
  const match = value?.match(/^([^\d]*)(.*)$/)
  const prefix = match?.[1] ?? ''
  const number = match?.[2] ?? ''

  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -4 }}
      className={`group relative overflow-hidden rounded-2xl border border-[#ccd0cf]/10
                  bg-gradient-to-br from-[#ccd0cf]/[0.10] via-[#ccd0cf]/[0.03] to-transparent
                  p-5 backdrop-blur-xl backdrop-saturate-150
                  shadow-[0_8px_32px_rgba(6,20,27,0.45),inset_0_1px_0_rgba(204,208,207,0.1)]
                  transition-all duration-300 ${t.hover}`}
    >
      {/* Colored accent line along the top edge */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent ${t.line} to-transparent`}
      />

      {/* Colored glow orb */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-3xl
                    opacity-60 transition-opacity duration-300 group-hover:opacity-100 ${t.glow}`}
      />

      {/* Decorative wave at the bottom, tinted with the accent color */}
      <svg
        aria-hidden="true"
        viewBox="0 0 200 40"
        preserveAspectRatio="none"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 w-full opacity-30
                    transition-opacity duration-300 group-hover:opacity-60 ${t.accent}`}
      >
        <path
          d="M0 30 C 20 10, 40 38, 70 22 S 120 6, 150 20 S 185 30, 200 12 L200 40 L0 40 Z"
          fill="currentColor"
          fillOpacity="0.12"
        />
        <path
          d="M0 30 C 20 10, 40 38, 70 22 S 120 6, 150 20 S 185 30, 200 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Oversized watermark icon */}
      <Icon
        aria-hidden="true"
        strokeWidth={1}
        className={`pointer-events-none absolute -bottom-6 -right-4 h-28 w-28 -rotate-12 opacity-[0.07]
                    transition-all duration-500 group-hover:-rotate-6 group-hover:scale-110
                    group-hover:opacity-[0.14] ${t.accent}`}
      />

      <div className="relative flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-[#9ba8ab]">{label}</span>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl backdrop-blur-md
                      transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${t.chip}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      <div className="relative mb-4 mt-5 flex items-baseline gap-1 text-3xl font-semibold tracking-tight">
        {value === undefined ? (
          <span className="text-[#4a5c6a]">—</span>
        ) : (
          <>
            {prefix && <span className={`text-xl font-medium ${t.accent}`}>{prefix}</span>}
            <span className="bg-gradient-to-b from-white to-[#ccd0cf] bg-clip-text text-transparent">
              {number}
            </span>
          </>
        )}
      </div>
      {value === undefined && (
        <div className="relative -mt-3 mb-4 text-xs text-[#4a5c6a]">No data yet</div>
      )}

      {/* Accent bar that fills in on hover */}
      <div
        aria-hidden="true"
        className={`absolute bottom-0 left-0 h-[3px] w-0 bg-gradient-to-r transition-all duration-500
                    group-hover:w-full ${t.bar}`}
      />
    </motion.div>
  )
}