import { useEffect, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import { Mic } from 'lucide-react'
import { baseTransition } from '../../lib/motion'

/*
  Fonts (add once to index.html <head>, or your global CSS):
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
*/
const FONT_UI = "'Manrope', ui-sans-serif, system-ui, sans-serif"
const FONT_DISPLAY = "'Fraunces', Georgia, serif"

interface Example {
  phrase: string
  type: string
  symbol: string
  tone: string
  amount: string
  rows: [string, string][]
  note?: string
}

// Illustrative sentences for the landing page only. This is not user data.
const examples: Example[] = [
  {
    phrase: 'I spent ₹500 on groceries today.',
    type: 'Expense',
    symbol: '−',
    tone: 'bg-[#0f1f17]/80 text-emerald-200 ring-1 ring-emerald-300/30',
    amount: '₹500',
    rows: [
      ['Category', 'Groceries'],
      ['Date', 'Today'],
    ],
  },
  {
    phrase: 'I borrowed ₹5,000 from Rahul.',
    type: 'Borrowing',
    symbol: '◆',
    tone: 'bg-[#3e5a3f]/60 text-lime-100 ring-1 ring-lime-200/25',
    amount: '₹5,000',
    rows: [
      ['Person', 'Rahul'],
      ['Effect', 'You owe Rahul'],
    ],
    note: 'Tracked as a debt, not counted as income.',
  },
  {
    phrase: 'Amit returned ₹500 that I lent him.',
    type: 'Repayment received',
    symbol: '◆',
    tone: 'bg-[#3e5a3f]/60 text-lime-100 ring-1 ring-lime-200/25',
    amount: '₹500',
    rows: [
      ['Person', 'Amit'],
      ['Effect', 'Amount owed to you goes down'],
    ],
    note: 'Not counted as income.',
  },
]

export default function HeroDemo() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % examples.length), 4500)
    return () => clearInterval(timer)
  }, [])

  const ex = examples[index]

  // ---- visual-only: cursor tilt + spotlight ----
  const reduce = useReducedMotion()
  const px = useMotionValue(0.5)
  const py = useMotionValue(0.5)
  const sx = useSpring(px, { stiffness: 140, damping: 18 })
  const sy = useSpring(py, { stiffness: 140, damping: 18 })
  const rotateY = useTransform(sx, [0, 1], [-6, 6])
  const rotateX = useTransform(sy, [0, 1], [5, -5])
  const spotX = useTransform(sx, [0, 1], ['0%', '100%'])
  const spotY = useTransform(sy, [0, 1], ['0%', '100%'])
  const spotlight = useMotionTemplate`radial-gradient(360px circle at ${spotX} ${spotY}, rgba(120,170,125,0.22), transparent 65%)`

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    px.set((e.clientX - r.left) / r.width)
    py.set((e.clientY - r.top) / r.height)
  }
  const onLeave = () => {
    px.set(0.5)
    py.set(0.5)
  }

  return (
    <div
      className="relative mx-auto w-full max-w-md"
      style={{ perspective: 1000, fontFamily: FONT_UI }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {/* drifting colour orbs behind the glass */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -left-10 h-48 w-48 rounded-full bg-[#3e5a3f] opacity-60 blur-3xl"
        animate={reduce ? undefined : { x: [0, 24, 0], y: [0, 18, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -bottom-10 h-56 w-56 rounded-full bg-[#2f6b4a] opacity-60 blur-3xl"
        animate={reduce ? undefined : { x: [0, -22, 0], y: [0, -16, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-white/[0.12] via-[#0f1f17]/60 to-[#2f6b4a]/25 p-5 text-emerald-50 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-2xl"
      >
        {/* cursor spotlight */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: spotlight }}
        />

        <div className="relative mb-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-100/80">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-70 motion-reduce:animate-none" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />
            </span>
            Example
          </span>

          <span className="relative flex h-10 w-10 items-center justify-center">
            {!reduce &&
              [0, 1].map((n) => (
                <motion.span
                  key={n}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full border border-emerald-300/40"
                  initial={{ scale: 1, opacity: 0.6 }}
                  animate={{ scale: 1.9, opacity: 0 }}
                  transition={{ duration: 2.4, repeat: Infinity, delay: n * 1.2, ease: 'easeOut' }}
                />
              ))}
            <motion.span
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.94 }}
              className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#5b7f5c] to-[#3e5a3f] text-white shadow-[0_0_24px_rgba(94,140,98,0.55),inset_0_1px_0_rgba(255,255,255,0.35)]"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
            </motion.span>
          </span>
        </div>

        <div className="relative min-h-[220px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={baseTransition}
            >
              <p
                className="text-xl leading-snug font-medium text-white"
                style={{ fontFamily: FONT_DISPLAY }}
              >
                “{ex.phrase}”
              </p>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5 rounded-2xl border border-white/10 bg-[#0f1f17]/55 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${ex.tone}`}
                  >
                    <span aria-hidden="true">{ex.symbol}</span>
                    {ex.type}
                  </span>
                  <motion.span
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.22, type: 'spring', stiffness: 260, damping: 16 }}
                    className="text-2xl font-semibold tracking-tight text-white"
                    style={{ fontFamily: FONT_DISPLAY }}
                  >
                    {ex.amount}
                  </motion.span>
                </div>

                <dl className="mt-4 space-y-1.5 text-sm">
                  {ex.rows.map(([label, value], i) => (
                    <motion.div
                      key={label}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.1, duration: 0.35 }}
                      className="flex justify-between gap-4 border-b border-white/5 pb-1.5 last:border-0 last:pb-0"
                    >
                      <dt className="text-emerald-100/55">{label}</dt>
                      <dd className="text-right font-medium text-emerald-50">{value}</dd>
                    </motion.div>
                  ))}
                </dl>

                {ex.note && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.55 }}
                    className="mt-3 text-xs text-emerald-100/60"
                  >
                    {ex.note}
                  </motion.p>
                )}
              </motion.div>

              <p className="mt-3 text-xs text-emerald-100/60">
                You review and confirm before anything is saved.
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* cycle indicator, matches the 4.5s interval */}
        <div className="relative mt-4 flex gap-1.5" aria-hidden="true">
          {examples.map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              {i === index ? (
                <motion.span
                  key={`bar-${index}`}
                  className="block h-full origin-left rounded-full bg-gradient-to-r from-[#5b7f5c] to-emerald-200"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 4.5, ease: 'linear' }}
                />
              ) : (
                <span className={`block h-full rounded-full bg-emerald-200/40 ${i < index ? 'w-full' : 'w-0'}`} />
              )}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  )
}