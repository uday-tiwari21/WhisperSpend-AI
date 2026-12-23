import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import {
  HandCoins,
  ListChecks,
  Lock,
  Mic,
  PiggyBank,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import HeroDemo from '../components/landing/HeroDemo'
import { fadeUp, staggerContainer } from '../lib/motion'

/*
  Fonts: same two as HeroDemo (Fraunces + Manrope). Add the Google Fonts <link>
  from HeroDemo.tsx to index.html once.

  Palette:
  #06141b page bg · #11212d section bg · #253745 cards · #4a5c6a soft accents
  #9ba8ab secondary text/borders · #ccd0cf primary text
  #0f1f17 / #1e3a2e attention (buttons, icon tiles, step badges)
*/
const FONT_UI = "'Manrope', ui-sans-serif, system-ui, sans-serif"
const FONT_DISPLAY = "'Fraunces', Georgia, serif"

// Button looks (replace buttonClass so the buttons match the glass theme).
const btnBase =
  'inline-flex items-center justify-center rounded-xl font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9ba8ab]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#06141b] active:scale-[0.97]'
const btnPrimary = `${btnBase} border border-[#9ba8ab]/30 bg-gradient-to-br from-[#1e3a2e] to-[#0f1f17] text-[#ccd0cf] shadow-[0_8px_30px_-6px_rgba(30,58,46,0.95),inset_0_1px_0_rgba(204,208,207,0.25)] hover:-translate-y-0.5 hover:border-[#ccd0cf]/50 hover:shadow-[0_12px_36px_-6px_rgba(30,58,46,1),inset_0_1px_0_rgba(204,208,207,0.35)]`
const btnSecondary = `${btnBase} border border-[#9ba8ab]/30 bg-[#253745]/40 text-[#ccd0cf] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(204,208,207,0.15)] hover:-translate-y-0.5 hover:border-[#9ba8ab]/60 hover:bg-[#253745]/70`
const btnInverse = `${btnBase} bg-[#ccd0cf] text-[#0f1f17] shadow-[0_10px_30px_-8px_rgba(0,0,0,0.7)] hover:-translate-y-0.5 hover:brightness-110`

const glassCard =
  'rounded-2xl border border-[#9ba8ab]/15 bg-[#253745]/30 p-5 shadow-[0_10px_40px_-15px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(204,208,207,0.1)] backdrop-blur-xl transition-colors duration-300 hover:border-[#9ba8ab]/40 hover:bg-[#253745]/55'

interface Feature {
  icon: LucideIcon
  title: string
  text: string
}

const features: Feature[] = [
  {
    icon: Mic,
    title: 'Speak naturally',
    text: 'Say what happened in your own words. English first, with Hindi and Hinglish planned.',
  },
  {
    icon: ShieldCheck,
    title: 'You stay in control',
    text: 'Every voice entry shows a confirmation card. Nothing is saved until you approve it.',
  },
  {
    icon: HandCoins,
    title: 'Debts done right',
    text: 'Money you borrow or lend is tracked as a debt, not as income or expense, with a full history per person.',
  },
  {
    icon: ListChecks,
    title: 'Itemized expenses',
    text: 'Split one purchase into items. Totals are reconciled so nothing is counted twice.',
  },
  {
    icon: PiggyBank,
    title: 'Budgets that track you',
    text: 'Set monthly and category budgets and watch your progress as you spend.',
  },
  {
    icon: Lock,
    title: 'Private by design',
    text: 'Your records are separated from every other user’s, and you decide what to keep or delete.',
  },
]

const steps = [
  { title: 'Speak', text: 'Tap the microphone and say what you spent, earned, borrowed or lent.' },
  { title: 'Review', text: 'Check the details WhisperSpend understood and fix anything that’s off.' },
  { title: 'Save', text: 'Confirm, and your accounts, budgets and dashboard update together.' },
]

// Reveals a section's children one after another when it scrolls into view.
const reveal = {
  variants: staggerContainer,
  initial: 'hidden',
  whileInView: 'show',
  viewport: { once: true, margin: '-60px' },
} as const

export default function LandingPage() {
  const reduce = useReducedMotion()

  return (
    <div
      className="relative isolate overflow-hidden bg-[#06141b] text-[#ccd0cf]"
      style={{ fontFamily: FONT_UI }}
    >
      {/* page backdrop: soft grid + drifting colour fields */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18] [background-image:linear-gradient(rgba(155,168,171,0.35)_1px,transparent_1px),linear-gradient(90deg,rgba(155,168,171,0.35)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]"
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 -z-10 h-[420px] w-[420px] rounded-full bg-[#253745] opacity-60 blur-[110px]"
        animate={reduce ? undefined : { x: [0, 60, 0], y: [0, 40, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-40 -right-24 -z-10 h-[460px] w-[460px] rounded-full bg-[#1e3a2e] opacity-60 blur-[120px]"
        animate={reduce ? undefined : { x: [0, -50, 0], y: [0, 50, 0] }}
        transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:py-24">
        <motion.div variants={staggerContainer} initial="hidden" animate="show">
          <motion.p
            variants={fadeUp}
            className="inline-flex items-center gap-2 rounded-full border border-[#9ba8ab]/25 bg-[#253745]/40 px-3.5 py-1.5 text-sm font-semibold text-[#ccd0cf] shadow-[inset_0_1px_0_rgba(204,208,207,0.15)] backdrop-blur-xl"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#ccd0cf] shadow-[0_0_10px_rgba(204,208,207,0.8)]" />
            Voice-first personal finance
          </motion.p>
          <motion.h1
            variants={fadeUp}
            className="mt-5 text-5xl leading-[1.05] font-semibold tracking-tight text-white sm:text-6xl"
            style={{ fontFamily: FONT_DISPLAY }}
          >
            Just say what you{' '}
            <span className="bg-gradient-to-r from-[#9ba8ab] via-[#ccd0cf] to-[#9ba8ab] bg-clip-text text-transparent italic">
              spent
            </span>
            .
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-6 max-w-lg text-lg leading-relaxed text-[#9ba8ab]">
            WhisperSpend AI turns everyday sentences into organized records: expenses, income,
            transfers, and money you borrow or lend. You review every entry before it’s saved.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-9 flex flex-wrap gap-3">
            <Link to="/register" className={`${btnPrimary} px-6 py-3`}>
              Get started
            </Link>
            <Link to="/login" className={`${btnSecondary} px-6 py-3`}>
              Sign in
            </Link>
          </motion.div>
          <motion.p variants={fadeUp} className="mt-5 text-sm text-[#9ba8ab]/75">
            Made for India: rupees, Indian number format, and your own timezone.
          </motion.p>
        </motion.div>

        <HeroDemo />
      </section>

      {/* Features */}
      <section className="border-y border-[#9ba8ab]/10 bg-[#11212d]/70 py-16 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-5">
          <h2
            className="text-3xl font-semibold tracking-tight text-white"
            style={{ fontFamily: FONT_DISPLAY }}
          >
            Built to get the money math right
          </h2>
          <motion.div {...reveal} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <motion.div
                key={title}
                variants={fadeUp}
                whileHover={reduce ? undefined : { y: -6 }}
                className={`group ${glassCard}`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#9ba8ab]/30 bg-gradient-to-br from-[#1e3a2e] to-[#0f1f17] text-[#ccd0cf] shadow-[0_0_22px_rgba(30,58,46,0.8),inset_0_1px_0_rgba(204,208,207,0.25)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-semibold text-white">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#9ba8ab]">{text}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2
          className="text-3xl font-semibold tracking-tight text-white"
          style={{ fontFamily: FONT_DISPLAY }}
        >
          How it works
        </h2>
        <motion.ol {...reveal} className="relative mt-8 grid gap-4 sm:grid-cols-3">
          {/* connector line running through the step badges */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[2.25rem] right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-[#9ba8ab]/35 to-transparent sm:block"
          />
          {steps.map((step, i) => (
            <motion.li
              key={step.title}
              variants={fadeUp}
              whileHover={reduce ? undefined : { y: -6 }}
              className={`relative ${glassCard}`}
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#9ba8ab]/30 bg-gradient-to-br from-[#1e3a2e] to-[#0f1f17] text-sm font-semibold text-[#ccd0cf] shadow-[0_0_20px_rgba(30,58,46,0.9),inset_0_1px_0_rgba(204,208,207,0.3)]"
                style={{ fontFamily: FONT_DISPLAY }}
              >
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold text-white">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#9ba8ab]">{step.text}</p>
            </motion.li>
          ))}
        </motion.ol>
      </section>

      {/* Final call to action */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-[#9ba8ab]/20 bg-gradient-to-br from-[#1e3a2e]/80 via-[#11212d]/90 to-[#0f1f17]/90 px-6 py-14 text-center text-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(204,208,207,0.18)] backdrop-blur-2xl"
        >
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/4 h-56 w-56 rounded-full bg-[#9ba8ab]/20 blur-3xl"
            animate={reduce ? undefined : { x: [0, 80, 0], opacity: [0.5, 0.9, 0.5] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -bottom-24 h-64 w-64 rounded-full bg-[#4a5c6a]/25 blur-3xl"
            animate={reduce ? undefined : { x: [0, -60, 0], opacity: [0.4, 0.8, 0.4] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
          <h2
            className="relative text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ fontFamily: FONT_DISPLAY }}
          >
            Ready to see where your money goes?
          </h2>
          <p className="relative mx-auto mt-3 max-w-md text-[#ccd0cf]/80">
            Create an account and record your first transaction by voice.
          </p>
          <Link to="/register" className={`${btnInverse} relative mt-7 px-7 py-3`}>
            Create your account
          </Link>
        </motion.div>
      </section>
    </div>
  )
}