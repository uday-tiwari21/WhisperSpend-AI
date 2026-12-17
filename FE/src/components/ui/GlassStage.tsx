import type { CSSProperties, ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'

/*
  Deep slate-blue glass "stage" — same palette as KpiCard.
  Palette: #06141b base · #11212d deep · #253745 panels · #4a5c6a dim
           #9ba8ab muted text · #ccd0cf text · accents: sky #38bdf8, emerald, rose, amber
  Fonts: Fraunces + Manrope (unchanged).
*/
const FONT_UI = "'Manrope', ui-sans-serif, system-ui, sans-serif"

// Re-points the app's theme tokens inside the stage, so shared components that are not
// restyled directly (TextField, SelectField, Button, FormError…) pick up the dark blue palette.
const themeVars = {
  '--color-canvas': '#06141b',
  '--color-surface': 'rgba(204, 208, 207, 0.08)',
  '--color-line': 'rgba(204, 208, 207, 0.14)',
  '--color-ink': '#ccd0cf',
  '--color-ink-muted': '#9ba8ab',
  '--color-brand-50': 'rgba(56, 189, 248, 0.15)',
  '--color-brand-100': '#7dd3fc',
  '--color-brand-400': '#5ee7ff',
  '--color-brand-500': '#22d3ee',
  '--color-brand-600': '#0ea5e9',
  '--color-brand-700': '#00d0ff',
  '--color-brand-800': '#00b8f0',
  '--color-brand-900': '#0094c8',
  '--color-income': '#6ee7b7',
  '--color-debt': '#fcd34d',
} as CSSProperties

export default function GlassStage({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  return (
    <div
      className={`relative isolate max-w-full min-w-0 overflow-hidden rounded-2xl border border-[#ccd0cf]/10 bg-[#06141b] p-3.5 text-[#ccd0cf] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(204,208,207,0.08)] sm:rounded-[2rem] sm:p-6 lg:p-8 ${className}`}
      style={{ ...themeVars, fontFamily: FONT_UI }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.12] [background-image:radial-gradient(rgba(204,208,207,0.9)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black,transparent)]"
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-20 -z-10 h-[380px] w-[380px] rounded-full bg-[#253745] opacity-80 blur-[100px]"
        animate={reduce ? undefined : { x: [0, 50, 0], y: [0, 36, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-24 -z-10 h-[420px] w-[420px] rounded-full bg-[#0ea5e9] opacity-20 blur-[120px]"
        animate={reduce ? undefined : { x: [0, -44, 0], y: [0, 44, 0] }}
        transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 left-1/3 -z-10 h-[320px] w-[320px] rounded-full bg-[#4a5c6a] opacity-35 blur-[110px]"
        animate={reduce ? undefined : { x: [0, 40, 0], y: [0, -30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="relative min-w-0">{children}</div>
    </div>
  )
}
