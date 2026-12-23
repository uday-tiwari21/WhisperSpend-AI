import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { api, describeApiError } from '../lib/api'

const FONT_UI = "'Manrope', ui-sans-serif, system-ui, sans-serif"
const FONT_DISPLAY = "'Fraunces', Georgia, serif"

function PasswordField({ id, label, value, onChange }: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const [show, setShow] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-emerald-100/80">
        {label}
      </label>
      <div className="group flex items-center gap-3 rounded-xl border border-white/15 bg-black/25 px-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md transition duration-200 hover:border-white/25 focus-within:border-emerald-300/60 focus-within:bg-black/35 focus-within:shadow-[0_0_0_4px_rgba(94,140,98,0.22),inset_0_1px_0_rgba(255,255,255,0.08)]">
        <Lock className="h-4 w-4 shrink-0 text-emerald-200/50 group-focus-within:text-emerald-200" aria-hidden="true" />
        <input
          id={id}
          type={show ? 'text' : 'password'}
          autoComplete="new-password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent py-2.5 text-sm text-white focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="rounded-md text-emerald-200/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  )
}

function Brand({ className }: { className: string }) {
  return (
    <Link to="/" className={`text-xl font-semibold tracking-tight text-white ${className}`} style={{ fontFamily: FONT_DISPLAY }}>
      WhisperSpend{' '}
      <span className="bg-gradient-to-r from-emerald-200 to-lime-200 bg-clip-text text-transparent italic">AI</span>
    </Link>
  )
}

export default function ResetPasswordPage() {
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token') ?? ''
  const reduce = useReducedMotion()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (password.length < 8) return setNotice('Use at least 8 characters.')
    if (password !== confirm) return setNotice('Passwords do not match.')
    setBusy(true)
    setNotice('')
    try {
      await api<void>('/api/auth/reset-password', { method: 'POST', body: { token, password }, auth: false })
      setDone(true)
    } catch (error) {
      setNotice(describeApiError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#0f1f17] text-emerald-50" style={{ fontFamily: FONT_UI }}>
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

      <div className="relative mx-auto grid h-full max-w-5xl items-center gap-12 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-20">
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="hidden lg:block"
        >
          <Brand className="" />
          <h2 className="mt-8 max-w-md text-5xl leading-[1.05] font-semibold tracking-tight text-white" style={{ fontFamily: FONT_DISPLAY }}>
            A fresh start.
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-emerald-100/70">
            Choose a new password and get back to your money.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-md lg:mx-0"
        >
          <Brand className="mb-4 block text-center lg:hidden" />

          <div className="relative max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-3xl border border-white/15 bg-white/[0.07] p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl sm:p-7">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-200/60 to-transparent" />
            <h1 className="text-3xl font-semibold tracking-tight text-white" style={{ fontFamily: FONT_DISPLAY }}>
              Choose a new password
            </h1>

            {done ? (
              <p role="status" className="mt-4 text-sm text-emerald-100">
                Your password has been changed. Sign in with the new one.
              </p>
            ) : !token ? (
              <p className="mt-4 text-sm text-amber-200">This link is incomplete. Request a new one.</p>
            ) : (
              <form onSubmit={submit} noValidate className="mt-5 space-y-4">
                <PasswordField id="new-password" label="New password" value={password} onChange={setPassword} />
                <PasswordField id="confirm-password" label="Confirm password" value={confirm} onChange={setConfirm} />
                <motion.button
                  type="submit"
                  disabled={busy}
                  whileHover={reduce ? undefined : { y: -2 }}
                  whileTap={reduce ? undefined : { scale: 0.97 }}
                  className="flex w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#5b7f5c] to-[#3e5a3f] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-8px_rgba(94,140,98,0.75),inset_0_1px_0_rgba(255,255,255,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70 disabled:opacity-60"
                >
                  {busy ? 'Saving…' : 'Reset password'}
                </motion.button>
                {notice && (
                  <p role="status" className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-3.5 py-2.5 text-sm text-amber-200">
                    {notice}
                  </p>
                )}
              </form>
            )}

            <div className="mt-4 flex justify-between text-sm font-semibold text-emerald-200">
              <Link to="/login" className="hover:text-white hover:underline">Back to sign in</Link>
              <Link to="/forgot-password" className="hover:text-white hover:underline">Request a new link</Link>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}