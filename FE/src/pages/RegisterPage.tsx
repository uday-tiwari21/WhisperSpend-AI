import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Eye, EyeOff, KeyRound, Loader2, Lock, Mail, User, type LucideIcon } from 'lucide-react'
import { useAuth } from '../features/auth/useAuth'
import { ApiError, describeApiError } from '../lib/api'
import { registerSchema, type RegisterValues } from '../lib/validation/auth'

const formFields = new Set(['fullName', 'email', 'password'])

/* Fonts: same Fraunces + Manrope pair as the rest of the site. */
const FONT_UI = "'Manrope', ui-sans-serif, system-ui, sans-serif"
const FONT_DISPLAY = "'Fraunces', Georgia, serif"

// ---------- presentational helpers (UI only) ----------

interface GlassFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  icon: LucideIcon
  trailing?: ReactNode
}

// forwardRef so react-hook-form's register() ref/onChange/onBlur still reach the input.
const GlassField = forwardRef<HTMLInputElement, GlassFieldProps>(function GlassField(
  { label, error, icon: Icon, trailing, className = '', ...rest },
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
        {trailing}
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

// Two soft comets of green light that travel around the card edge.
const CONIC =
  'conic-gradient(from 0deg, transparent 0deg, #3e5a3f 40deg, #6ee7b7 80deg, #d9f99d 100deg, transparent 135deg, transparent 180deg, #2f6b4a 220deg, #8fb690 260deg, #bbf7d0 280deg, transparent 315deg, transparent 360deg)'

// A big square, centered on its parent, spinning forever. The parent clips it
// (overflow-hidden) so only the rim or the blurred halo shows.
function GradientSpinner({ reduce }: { reduce: boolean | null }) {
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-1/2 h-[56rem] w-[56rem] will-change-transform"
      style={{ x: '-50%', y: '-50%', background: CONIC }}
      animate={reduce ? undefined : { rotate: 360 }}
      transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
    />
  )
}

// ---------- page ----------

export default function RegisterPage() {
  const { register: registerAccount } = useAuth()
  const [formError, setFormError] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const reduce = useReducedMotion()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) })

  const onSubmit = async (values: RegisterValues) => {
    setFormError('')
    try {
      // The "confirm password" field is only a typing check, so it is not sent.
      await registerAccount({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_TAKEN') {
        setError('email', { message: 'An account with this email already exists' })
      } else if (error instanceof ApiError && error.code === 'VALIDATION_ERROR' && error.details) {
        // The server found problems the browser check missed: show them on the fields.
        for (const issue of error.details) {
          if (formFields.has(issue.field)) {
            setError(issue.field as keyof RegisterValues, { message: issue.message })
          }
        }
      } else {
        setFormError(describeApiError(error))
      }
    }
  }

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPasswords((s) => !s)}
      aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
      className="rounded-md p-1 text-emerald-200/60 transition-colors hover:text-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70"
    >
      {showPasswords ? (
        <EyeOff className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Eye className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  )

  return (
    // Full-screen scene: sits above the surrounding layout so the design has its own stage.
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
            Start by just saying it.
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-emerald-100/70">
            Create an account and record your first transaction by voice. Every entry waits for
            your approval before it’s saved.
          </p>
        </motion.div>

        {/* Right: the sign-up card with a rotating gradient border and glow */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-md lg:mx-0"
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

          <div className="relative">
            {/* glow: static layered shadow that breathes (cheap, no per-frame blur) */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-px rounded-3xl"
              style={{
                opacity: 0.7,
                boxShadow:
                  '0 0 40px 4px rgba(110,231,183,0.28), 0 0 110px 24px rgba(47,107,74,0.45)',
              }}
              animate={reduce ? undefined : { opacity: [0.45, 0.9, 0.45] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            />

            {/* border: spinner clipped to a 1.5px rim around the card */}
            <div className="relative overflow-hidden rounded-3xl bg-white/10 p-[1.5px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.75)]">
              <GradientSpinner reduce={reduce} />

              <div className="relative max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[calc(1.5rem-1.5px)] bg-[#0d1b14] p-6 [scrollbar-width:none] sm:p-7 [@media(max-height:720px)]:p-5 [&::-webkit-scrollbar]:hidden">
                {/* glass sheen over the solid card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-[#2f6b4a]/15"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-200/50 to-transparent"
                />

                <div className="relative">
                  <h1
                    className="text-3xl font-semibold tracking-tight text-white"
                    style={{ fontFamily: FONT_DISPLAY }}
                  >
                    Create your account
                  </h1>
                  <p className="mt-1.5 text-sm text-emerald-100/65 [@media(max-height:720px)]:hidden">
                    Start tracking your money by voice.
                  </p>

                  <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-1">
                    <GlassField
                      label="Full name"
                      autoComplete="name"
                      icon={User}
                      error={errors.fullName?.message}
                      {...register('fullName')}
                    />
                    <GlassField
                      label="Email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      icon={Mail}
                      error={errors.email?.message}
                      {...register('email')}
                    />
                    <GlassField
                      label="Password"
                      type={showPasswords ? 'text' : 'password'}
                      autoComplete="new-password"
                      icon={Lock}
                      trailing={passwordToggle}
                      error={errors.password?.message}
                      {...register('password')}
                    />
                    <GlassField
                      label="Confirm password"
                      type={showPasswords ? 'text' : 'password'}
                      autoComplete="new-password"
                      icon={KeyRound}
                      error={errors.confirmPassword?.message}
                      {...register('confirmPassword')}
                    />

                    <motion.button
                      type="submit"
                      disabled={isSubmitting}
                      whileHover={reduce || isSubmitting ? undefined : { y: -2 }}
                      whileTap={reduce || isSubmitting ? undefined : { scale: 0.97 }}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-[#5b7f5c] to-[#3e5a3f] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-8px_rgba(94,140,98,0.75),inset_0_1px_0_rgba(255,255,255,0.3)] transition-shadow hover:shadow-[0_14px_36px_-8px_rgba(94,140,98,0.95),inset_0_1px_0_rgba(255,255,255,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1b14] disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isSubmitting && (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      )}
                      {isSubmitting ? 'Creating account…' : 'Create account'}
                    </motion.button>
                  </form>

                  <p className="mt-4 text-center text-sm text-emerald-100/65">
                    Already have an account?{' '}
                    <Link
                      to="/login"
                      className="rounded-md font-semibold text-emerald-200 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70"
                    >
                      Sign in
                    </Link>
                  </p>
                </div>
              </div>
            </div>

            {/* general error: floats under the card so the card never changes height */}
            <AnimatePresence>
              {formError && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0, x: reduce ? 0 : [0, -6, 6, -4, 4, 0] }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.4 }}
                  className="absolute inset-x-0 top-full z-10 mt-3 rounded-xl border border-amber-300/30 bg-[#0d1b14]/90 px-3.5 py-2.5 text-sm text-amber-100 backdrop-blur-md"
                >
                  {formError}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
