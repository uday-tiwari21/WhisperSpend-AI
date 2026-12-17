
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

  // Only the first part of the URL decides when the whole page re-animates.
  const section = pathname.split('/')[1] ?? ''

  return (
    <div className="relative isolate min-h-screen bg-[#06141b] text-[#ccd0cf] lg:pl-64">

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
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 lg:flex flex-col border-r border-[#ccd0cf]/10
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
            onClick={() => void logout()}
            className="mt-3 flex w-full items-center gap-3 rounded-xl px-2 py-2 text-sm font-medium
                       text-[#9ba8ab] transition-colors duration-200 hover:bg-[#ccd0cf]/10
                       hover:text-[#ccd0cf] focus-visible:outline-2 focus-visible:outline-[#9ba8ab]"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Page content */}
      <main className="lg:ml-64 mx-auto max-w-5xl px-5 pb-28 pt-8 lg:px-10 lg:pb-12 lg:pt-12">
        <motion.div
          key={section}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={baseTransition}
        >
          <Outlet />
        </motion.div>
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-[#ccd0cf]/10
                   bg-[#11212d]/70 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl
                   backdrop-saturate-150 shadow-[0_-8px_32px_rgba(6,20,27,0.4)] lg:hidden"
      >
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors duration-200 ${
                isActive ? 'text-[#ccd0cf]' : 'text-[#9ba8ab]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="tab-active"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-gradient-to-r
                               from-[#4a5c6a] via-[#ccd0cf] to-[#4a5c6a]
                               shadow-[0_0_10px_rgba(204,208,207,0.5)]"
                    transition={spring}
                  />
                )}
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Floating Dime Widget - Bottom Right */}
      <div className="fixed bottom-24 right-6 z-50 lg:bottom-8 lg:right-8">
        <DimeWidget />
      </div>

    </div>
  )
}
