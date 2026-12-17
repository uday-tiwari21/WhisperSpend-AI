import { NavLink, Outlet, useLocation } from 'react-router'
import { motion } from 'motion/react'
import GlassStage from '../../components/ui/GlassStage'
import { settingsTabs } from '../../lib/settingsTabs'
import { baseTransition } from '../../lib/motion'

const spring = { type: 'spring', stiffness: 380, damping: 32 } as const

export default function SettingsLayout() {
  const { pathname } = useLocation()

  return (
    <GlassStage>
      <div className="[color-scheme:dark]">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Settings</h1>
        <p className="mt-1 text-[#9ba8ab]">Manage your profile, preferences and privacy.</p>

        <nav
          aria-label="Settings sections"
          className="mt-6 flex gap-1 overflow-x-auto border-b border-[#ccd0cf]/10 [scrollbar-width:none]"
        >
          {settingsTabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `relative shrink-0 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                  isActive ? 'text-[#5ee7ff]' : 'text-[#9ba8ab] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {tab.label}
                  {isActive && (
                    <motion.span
                      layoutId="settings-tab"
                      className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#38bdf8] shadow-[0_0_12px_rgba(56,189,248,0.9)]"
                      transition={spring}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={baseTransition}
          className="mt-6 max-w-2xl"
        >
          <Outlet />
        </motion.div>
      </div>
    </GlassStage>
  )
}
