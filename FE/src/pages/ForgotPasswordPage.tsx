import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Mail, type LucideIcon } from 'lucide-react'
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from '../lib/validation/auth'
import { api, describeApiError } from '../lib/api'

/* Fonts: same Fraunces + Manrope pair as the Login and Register pages. */
const FONT_UI = "'Manrope', ui-sans-serif, system-ui, sans-serif"
const FONT_DISPLAY = "'Fraunces', Georgia, serif"

// ---------- presentational helpers (UI only) ----------

interface GlassFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  icon: LucideIcon
}

// forwardRef so react-hook-form's register() ref/onChange/onBlur still reach the input.
const GlassField = forwardRef<HTMLInputElement, GlassFieldProps>(function GlassField(
  { label, error, icon: Icon, className = '', ...rest },
  ref,
) {
  const id = useId()
  const errId = `${id}-err`
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-emerald-100/80">
        {label}
      </label>
      <div
        className={`group flex items-center gap-3 rounded-xl border bg-black/25 px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md transition duration-200 focus-within:border-emerald-300/60 focus-within:bg-black/35 focus-within:shadow-[0_0_0_4px_rgba(94,140,98,0.22),inset_0_1px_0_rgba(255,255,255,0.08)] ${
          error ? 'border-amber-300/60' : 'border-white/15 hover:border-white/25'
        }`}
      >
        <Icon
          className="h-4 w-4 shrink-0 text-emerald-200/50 transition-colors group-focus-within:text-emerald-200"
          aria-hidden="true"
        />
        <input
          id={id}
          ref={ref}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errId : undefined}
          className={`w-full bg-transparent py-2.5 text-sm [@media(max-height:720px)]:py-2 text-white placeholder:text-emerald-100/30 focus:outline-none ${className}`}
          {...rest}
        />
      </div>
      <div className="min-h-[1.25rem] pt-1">
        <AnimatePresence>
          {error && (
            <motion.p
              id={errId}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-xs leading-4 text-amber-200"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
})

// ---------- page ----------

export default function ForgotPasswordPage() {
  const [notice, setNotice] = useState('')
  const reduce = useReducedMotion()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema) })

   const onSubmit = async (values: ForgotPasswordValues) => {
    setNotice('Sending…')
    try {
      const { message } = await api<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: values,
        auth: false,
      })
      setNotice(message)
    } catch (error) {
      setNotice(describeApiError(error))
    }
  }

  return (
    // Full-screen scene: sits above the surrounding layout so the glass design has its own stage.
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-[#0f1f17] text-emerald-50"
      style={{ fontFamily: FONT_UI }}
    >
      {/* backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:radial-gradient(rgba(180,220,190,0.9)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_45%,black,transparent)]"
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-20 h-[440px] w-[440px] rounded-full bg-[#3e5a3f] opacity-55 blur-[110px]"
        animate={reduce ? undefined : { x: [0, 60, 0], y: [0, 40, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 h-[480px] w-[480px] rounded-full bg-[#2f6b4a] opacity-45 blur-[120px]"
        animate={reduce ? undefined : { x: [0, -50, 0], y: [0, -40, 0] }}
        transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* the page never scrolls: content is centered inside the viewport */}
      <div className="relative mx-auto grid h-full max-w-5xl items-center gap-12 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-20">
        {/* Left: brand + tagline (large screens) */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="hidden lg:block"
        >
          <Link
            to="/"
            className="rounded-md text-xl font-semibold tracking-tight text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70"
            style={{ fontFamily: FONT_DISPLAY }}
          >
            WhisperSpend{' '}
            <span className="bg-gradient-to-r from-emerald-200 to-lime-200 bg-clip-text text-transparent italic">
              AI
            </span>
          </Link>
          <h2
            className="mt-8 max-w-md text-5xl leading-[1.05] font-semibold tracking-tight text-white"
            style={{ fontFamily: FONT_DISPLAY }}
          >
            Locked out? It happens.
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-emerald-100/70">
            Enter the email you signed up with and we’ll send you a link to choose a new password.
          </p>
        </motion.div>

        {/* Right: the reset card */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-md lg:mx-0"
        >
          <Link
            to="/"
            className="mb-4 block rounded-md text-center [@media(max-height:720px)]:hidden text-xl font-semibold tracking-tight text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70 lg:hidden"
            style={{ fontFamily: FONT_DISPLAY }}
          >
            WhisperSpend{' '}
            <span className="bg-gradient-to-r from-emerald-200 to-lime-200 bg-clip-text text-transparent italic">
              AI
            </span>
          </Link>

          <div className="relative max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl border border-white/15 bg-white/[0.07] p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl [scrollbar-width:none] sm:p-7 [@media(max-height:720px)]:p-5 [&::-webkit-scrollbar]:hidden">
            {/* soft top-edge sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-200/60 to-transparent"
            />

            <h1
              className="text-3xl font-semibold tracking-tight text-white"
              style={{ fontFamily: FONT_DISPLAY }}
            >
              Reset your password
            </h1>
            <p className="mt-1.5 text-sm text-emerald-100/65 [@media(max-height:720px)]:hidden">
              Enter your email and we'll send you a reset link.
            </p>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-1">
              <GlassField
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                icon={Mail}
                error={errors.email?.message}
                {...register('email')}
              />

              <motion.button
                type="submit"
                whileHover={reduce ? undefined : { y: -2 }}
                whileTap={reduce ? undefined : { scale: 0.97 }}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#5b7f5c] to-[#3e5a3f] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-8px_rgba(94,140,98,0.75),inset_0_1px_0_rgba(255,255,255,0.3)] transition-shadow hover:shadow-[0_14px_36px_-8px_rgba(94,140,98,0.95),inset_0_1px_0_rgba(255,255,255,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1f17]"
              >
                Send reset link
              </motion.button>

              <AnimatePresence>
                {notice && (
                  <motion.p
                    role="status"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="mt-3 rounded-xl border border-emerald-300/30 bg-emerald-300/10 px-3.5 py-2.5 text-sm text-emerald-100"
                  >
                    {notice}
                  </motion.p>
                )}
              </AnimatePresence>
            </form>

            <p className="mt-4 text-center text-sm text-emerald-100/65">
              <Link
                to="/login"
                className="rounded-md font-semibold text-emerald-200 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70"
              >
                Back to sign in
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
