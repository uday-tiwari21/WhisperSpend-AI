import { Link, Outlet } from 'react-router'
import { motion } from 'motion/react'
import { useAuth } from '../../features/auth/useAuth'

/* Fonts: same Fraunces + Manrope pair as the landing page (one Google Fonts <link> covers all). */
const FONT_UI = "'Manrope', ui-sans-serif, system-ui, sans-serif"
const FONT_DISPLAY = "'Fraunces', Georgia, serif"

// Button looks (replace buttonClass so the nav matches the glass theme).
const btnBase =
  'inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f1f17] active:scale-[0.97]'
const btnPrimary = `${btnBase} bg-gradient-to-br from-[#5b7f5c] to-[#3e5a3f] text-white shadow-[0_6px_22px_-6px_rgba(94,140,98,0.7),inset_0_1px_0_rgba(255,255,255,0.3)] hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-6px_rgba(94,140,98,0.9),inset_0_1px_0_rgba(255,255,255,0.4)]`
const btnGhost = `${btnBase} text-emerald-100/80 hover:bg-white/10 hover:text-white`

export default function PublicLayout() {
  const { status } = useAuth()

  return (
    <div
      className="flex min-h-screen flex-col bg-[#0f1f17] text-emerald-50"
      style={{ fontFamily: FONT_UI }}
    >
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-20 border-b border-white/10 bg-[#0f1f17]/60 pt-[env(safe-area-inset-top)] shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6),inset_0_-1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link
            to="/"
            className="text-xl font-semibold tracking-tight text-white transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/70 rounded-md"
            style={{ fontFamily: FONT_DISPLAY }}
          >
            WhisperSpend{' '}
            <span className="bg-gradient-to-r from-emerald-200 to-lime-200 bg-clip-text text-transparent italic">
              AI
            </span>
          </Link>
          <nav aria-label="Account" className="flex items-center gap-2">
            {status === 'authenticated' ? (
              <Link to="/dashboard" className={btnPrimary}>
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className={btnGhost}>
                  Sign in
                </Link>
                <Link to="/register" className={btnPrimary}>
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </motion.header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-white/10 bg-black/20 py-8 text-center text-sm text-emerald-100/55 backdrop-blur-sm">
        © {new Date().getFullYear()} WhisperSpend AI. Built as a learning project.
      </footer>
    </div>
  )
}
