import { NavLink, Outlet } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { settingsTabs } from '../../lib/settingsTabs'

const spring = { type: 'spring', stiffness: 380, damping: 32 } as const

export default function SettingsLayout() {
  const reduce = useReducedMotion()

  // Same entrance as the Budgets / Accounts heading (skipped for reduced motion).
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
        }

  return (
    <div className="[color-scheme:dark]">
      <motion.div {...rise(0)}>
        <h1 className="text-2xl font-semibold tracking-tight text-[#e4e7e5]">
          Settings
        </h1>

        <p className="mt-1 text-[#929fa1]">
          Manage your profile, preferences and privacy.
        </p>
      </motion.div>

      <nav
        aria-label="Settings sections"
        className="mt-6 flex gap-1 overflow-x-auto border-b border-white/10 [scrollbar-width:none]"
      >
        {settingsTabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `relative shrink-0 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                isActive
                  ? 'text-[#a3b8b0]'
                  : 'text-[#929fa1] hover:text-[#e4e7e5]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {tab.label}

                {isActive && (
                  <motion.span
                    layoutId="settings-tab"
                    className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#718f83]"
                    transition={spring}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 max-w-2xl">
        <Outlet />
      </div>
    </div>
  )
}