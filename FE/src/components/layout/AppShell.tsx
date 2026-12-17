
import { useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { motion } from 'motion/react'
import { useAuth } from '../../features/auth/useAuth'
import { navItems } from '../../lib/nav'
import { baseTransition } from '../../lib/motion'
import DimeWidget from '../mascot/DimeWidget'

const spring = { type: 'spring', stiffness: 380, damping: 32 } as const

export default function AppShell() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const [accountOpen, setAccountOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  // Only the first part of the URL decides when the whole page re-animates.
  const section = pathname.split('/')[1] ?? ''

  useEffect(() => {
    setAccountOpen(false)
  }, [pathname])

  async function handleLogout() {
    if (signingOut) return
    setSigningOut(true)
    try {
      await logout()
    } finally {
      setSigningOut(false)
    }
  }

  const initials = (user?.fullName ?? 'You')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <div className="relative isolate min-h-dvh min-w-0 overflow-x-clip bg-[#06141b] text-[#ccd0cf] lg:pl-64">

      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-[#253745]/60 blur-3xl" />
        <div className="absolute -right-24 top-1/3 h-[24rem] w-[24rem] rounded-full bg-[#4a5c6a]/25 blur-3xl" />
        <div className="absolute -bottom-40 left-1/4 h-[30rem] w-[30rem] rounded-full bg-[#11212d] blur-3xl" />
      </div>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#ccd0cf]/10
                   bg-[#11212d]/60 px-4 py-6 backdrop-blur-2xl backdrop-saturate-150
                   shadow-[8px_0_32px_rgba(6,20,27,0.35),inset_-1px_0_0_rgba(204,208,207,0.05)] lg:flex"
      >
        <div className="px-3 text-xl font-semibold tracking-tight text-[#ccd0cf]">
          SpendWise <span className="text-[#9ba8ab]">AI</span>
        </div>

        <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${
                  isActive ? 'text-[#ccd0cf]' : 'text-[#9ba8ab] hover:text-[#ccd0cf]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-xl border border-[#9ba8ab]/25
                                 bg-gradient-to-br from-[#4a5c6a]/50 to-[#253745]/60
                                 shadow-[0_4px_16px_rgba(6,20,27,0.4),inset_0_1px_0_rgba(204,208,207,0.12)]"
                      transition={spring}
                    />
                  )}
                  <Icon className="relative h-5 w-5" aria-hidden="true" />
                  <span className="relative">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Signed-in user and sign out */}
        <div className="mt-auto rounded-2xl border border-[#ccd0cf]/10 bg-[#ccd0cf]/[0.04] p-3 backdrop-blur-md">
          <p className="truncate px-1 text-sm font-medium text-[#ccd0cf]">
            {user?.fullName}
          </p>
          <p className="truncate px-1 text-xs text-[#9ba8ab]">
            {user?.email}
          </p>

          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={signingOut}
            className="mt-3 flex min-h-11 w-full items-center gap-3 rounded-xl px-2 py-2 text-sm font-medium
                       text-[#9ba8ab] transition-colors duration-200 hover:bg-[#ccd0cf]/10
                       hover:text-[#ccd0cf] focus-visible:outline-2 focus-visible:outline-[#9ba8ab]
                       disabled:cursor-wait disabled:opacity-70"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </aside>

      {/* Mobile account bar. Sign out lives here so the bottom tabs stay uncrowded. */}
      <header className="sticky top-0 z-40 border-b border-[#ccd0cf]/10 bg-[#11212d]/85 backdrop-blur-2xl lg:hidden">
        <div className="mx-auto flex w-full min-w-0 max-w-5xl items-center justify-between gap-3 px-3.5 pt-[max(0.5rem,env(safe-area-inset-top,0px))] pb-2.5 sm:px-5">
          <p className="min-w-0 truncate text-sm font-semibold tracking-tight text-[#ccd0cf]">
            SpendWise <span className="text-[#9ba8ab]">AI</span>
          </p>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            onClick={() => setAccountOpen((open) => !open)}
            className="flex h-11 min-w-0 max-w-[60%] items-center gap-2 rounded-xl border border-[#ccd0cf]/10 bg-[#ccd0cf]/[0.06] px-2 text-left focus-visible:outline-2 focus-visible:outline-[#9ba8ab]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4a5c6a] text-xs font-semibold text-[#ccd0cf]">
              {initials || 'You'}
            </span>
            <span className="min-w-0 truncate text-sm font-medium text-[#ccd0cf]">
              {user?.fullName ?? 'Account'}
            </span>
          </button>
        </div>
        {accountOpen && (
          <>
            <button
              type="button"
              aria-label="Close account menu"
              className="fixed inset-0 z-40 cursor-default bg-[#06141b]/40"
              onClick={() => setAccountOpen(false)}
            />
            <div
              role="menu"
              className="absolute top-full right-3.5 z-50 mt-2 w-[min(18rem,calc(100dvw-1.75rem))] rounded-2xl border border-[#ccd0cf]/10 bg-[#11212d]/95 p-3 shadow-[0_16px_40px_rgba(6,20,27,0.55)] backdrop-blur-xl sm:right-5"
            >
              <p className="truncate px-1 text-sm font-medium text-[#ccd0cf]">{user?.fullName}</p>
              <p className="truncate px-1 text-xs text-[#9ba8ab]">{user?.email}</p>
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleLogout()}
                disabled={signingOut}
                className="mt-3 flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-sm font-medium text-[#9ba8ab] transition-colors hover:bg-[#ccd0cf]/10 hover:text-[#ccd0cf] focus-visible:outline-2 focus-visible:outline-[#9ba8ab] disabled:cursor-wait disabled:opacity-70"
              >
                <LogOut className="h-5 w-5" aria-hidden="true" />
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          </>
        )}
      </header>

      {/* Page content */}
      <main className="mx-auto w-full min-w-0 max-w-5xl px-3.5 pt-4 pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))] sm:px-5 sm:pt-6 lg:px-10 lg:pt-12 lg:pb-12">
        <motion.div
          key={section}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={baseTransition}
        >
          <Outlet />
        </motion.div>
      </main>

      {/* Mobile bottom tab bar. Fixed to the viewport, not the scrolling page. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 w-full min-w-0 border-t border-[#ccd0cf]/10
                   bg-[#11212d]/85 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-2xl
                   backdrop-saturate-150 shadow-[0_-8px_32px_rgba(6,20,27,0.45)] lg:hidden"
      >
        <div className="mx-auto flex w-full min-w-0 max-w-lg items-stretch">
          {navItems.map(({ to, label, shortLabel, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              aria-label={label}
              className={({ isActive }) =>
                `relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-1.5 text-[10px] leading-none font-medium transition-colors duration-200 ${
                  isActive ? 'text-[#ccd0cf]' : 'text-[#9ba8ab]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="tab-active"
                      className="absolute inset-x-0.5 inset-y-1 rounded-xl border border-[#9ba8ab]/25
                                 bg-gradient-to-br from-[#4a5c6a]/55 to-[#253745]/70
                                 shadow-[0_4px_16px_rgba(6,20,27,0.35),inset_0_1px_0_rgba(204,208,207,0.12)]"
                      transition={spring}
                    />
                  )}
                  <Icon className="relative h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="relative w-full truncate text-center tracking-tight">{shortLabel}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <DimeWidget />

    </div>
  )
}
