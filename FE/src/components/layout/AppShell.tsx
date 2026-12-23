import { useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { motion } from 'motion/react'

import { useAuth } from '../../features/auth/useAuth'
import { navItems } from '../../lib/nav'
import DimeWidget from '../mascot/DimeWidget'

const spring = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
} as const

export default function AppShell() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()

  const [accountOpen, setAccountOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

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
    <div className="relative isolate min-h-dvh min-w-0 overflow-x-clip bg-[#10191e] text-[#e4e7e5] lg:pl-64">

      {/* Subtle static background texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.025]
                   [background-image:radial-gradient(#ccd0cf_0.7px,transparent_0.7px)]
                   [background-size:24px_24px]"
      />

      {/* Desktop sidebar */}
      <aside
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col
                   border-r border-[#ccd0cf]/[0.08]
                   bg-[#151f25] px-4 py-6
                   shadow-[4px_0_24px_rgba(0,0,0,0.12)]
                   lg:flex"
      >
        {/* Brand */}
        <div className="px-3 text-xl font-semibold tracking-tight text-[#e4e7e5]">
          WhisperSpend <span className="text-[#a3b8b0]">AI</span>
        </div>

        {/* Navigation */}
        <nav aria-label="Main" className="mt-9 flex flex-col gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-xl px-3 py-2.5
                 text-sm font-medium transition-colors duration-200 ${
                   isActive
                     ? 'text-[#e4e7e5]'
                     : 'text-[#929fa1] hover:text-[#e4e7e5]'
                 }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-xl
                                 border border-[#a3b8b0]/15
                                 bg-[#a3b8b0]/[0.08]"
                      transition={spring}
                    />
                  )}

                  <Icon
                    className={`relative h-5 w-5 ${
                      isActive ? 'text-[#a3b8b0]' : ''
                    }`}
                    aria-hidden="true"
                  />

                  <span className="relative">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Signed-in user and sign out */}
        <div className="mt-auto rounded-2xl border border-[#ccd0cf]/[0.08]
                        bg-[#ccd0cf]/[0.035] p-3">
          <p className="truncate px-1 text-sm font-medium text-[#e4e7e5]">
            {user?.fullName}
          </p>

          <p className="truncate px-1 text-xs text-[#929fa1]">
            {user?.email}
          </p>

          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={signingOut}
            className="mt-3 flex min-h-11 w-full items-center gap-3
                       rounded-xl px-2 py-2 text-sm font-medium
                       text-[#929fa1] transition-colors duration-200
                       hover:bg-[#ccd0cf]/[0.06] hover:text-[#e4e7e5]
                       focus-visible:outline-2 focus-visible:outline-[#a3b8b0]
                       disabled:cursor-wait disabled:opacity-70"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </aside>

      {/* Mobile account bar */}
      <header
        className="sticky top-0 z-40 border-b border-[#ccd0cf]/[0.08]
                   bg-[#151f25] lg:hidden"
      >
        <div
          className="mx-auto flex w-full min-w-0 max-w-5xl
                     items-center justify-between gap-3
                     px-3.5 pt-[max(0.5rem,env(safe-area-inset-top,0px))]
                     pb-2.5 sm:px-5"
        >
          <p className="min-w-0 truncate text-sm font-semibold tracking-tight text-[#e4e7e5]">
            WhisperSpend <span className="text-[#a3b8b0]">AI</span>
          </p>

          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={accountOpen}
            onClick={() => setAccountOpen((open) => !open)}
            className="flex h-11 min-w-0 max-w-[60%] items-center gap-2
                       rounded-xl border border-[#ccd0cf]/[0.08]
                       bg-[#ccd0cf]/[0.04] px-2 text-left
                       focus-visible:outline-2 focus-visible:outline-[#a3b8b0]"
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center
                         rounded-full bg-[#a3b8b0]/15
                         text-xs font-semibold text-[#a3b8b0]"
            >
              {initials || 'You'}
            </span>

            <span className="min-w-0 truncate text-sm font-medium text-[#e4e7e5]">
              {user?.fullName ?? 'Account'}
            </span>
          </button>
        </div>

        {accountOpen && (
          <>
            <button
              type="button"
              aria-label="Close account menu"
              className="fixed inset-0 z-40 cursor-default bg-black/40"
              onClick={() => setAccountOpen(false)}
            />

            <div
              role="menu"
              className="absolute top-full right-3.5 z-50 mt-2
                         w-[min(18rem,calc(100dvw-1.75rem))]
                         rounded-2xl border border-[#ccd0cf]/[0.08]
                         bg-[#18242a] p-3
                         shadow-[0_16px_40px_rgba(0,0,0,0.35)]
                         sm:right-5"
            >
              <p className="truncate px-1 text-sm font-medium text-[#e4e7e5]">
                {user?.fullName}
              </p>

              <p className="truncate px-1 text-xs text-[#929fa1]">
                {user?.email}
              </p>

              <button
                type="button"
                role="menuitem"
                onClick={() => void handleLogout()}
                disabled={signingOut}
                className="mt-3 flex min-h-11 w-full items-center gap-3
                           rounded-xl px-2 text-sm font-medium
                           text-[#929fa1] transition-colors
                           hover:bg-[#ccd0cf]/[0.06] hover:text-[#e4e7e5]
                           focus-visible:outline-2 focus-visible:outline-[#a3b8b0]
                           disabled:cursor-wait disabled:opacity-70"
              >
                <LogOut className="h-5 w-5" aria-hidden="true" />
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          </>
        )}
      </header>

      {/* Page content */}
      <main
        className="mx-auto w-full min-w-0 max-w-5xl
                   px-3.5 pt-4
                   pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))]
                   sm:px-5 sm:pt-6
                   lg:px-10 lg:pt-12 lg:pb-12"
      >
        <Outlet />
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 w-full min-w-0
                   border-t border-[#ccd0cf]/[0.08]
                   bg-[#151f25]
                   pb-[env(safe-area-inset-bottom,0px)]
                   shadow-[0_-4px_20px_rgba(0,0,0,0.12)]
                   lg:hidden"
      >
        <div className="mx-auto flex w-full min-w-0 max-w-lg items-stretch">
          {navItems.map(({ to, label, shortLabel, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              aria-label={label}
              className={({ isActive }) =>
                `relative flex min-h-14 min-w-0 flex-1
                 flex-col items-center justify-center gap-0.5
                 px-0.5 py-1.5 text-[10px] leading-none font-medium
                 transition-colors duration-200 ${
                   isActive ? 'text-[#e4e7e5]' : 'text-[#929fa1]'
                 }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="tab-active"
                      className="absolute inset-x-0.5 inset-y-1
                                 rounded-xl border border-[#a3b8b0]/15
                                 bg-[#a3b8b0]/[0.08]"
                      transition={spring}
                    />
                  )}

                  <Icon
                    className={`relative h-5 w-5 shrink-0 ${
                      isActive ? 'text-[#a3b8b0]' : ''
                    }`}
                    aria-hidden="true"
                  />

                  <span className="relative w-full truncate text-center tracking-tight">
                    {shortLabel}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Dime assistant */}
      <DimeWidget />
    </div>
  )
}