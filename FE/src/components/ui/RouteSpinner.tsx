import { motion } from 'motion/react'

export default function RouteSpinner() {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[9999] flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-[#06141b]/95 backdrop-blur-md"
      role="status"
      aria-label="Loading page"
    >
      <div className="flex flex-col items-center gap-6">

        {/* DIME branding */}
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-xl font-bold text-emerald-400">
          D
        </div>

        {/* Brand name */}
        <div className="text-center">
          <p className="text-base font-bold tracking-[0.2em] text-white">
            WHISPERSPEND AI
          </p>

          <p className="mt-2 text-sm text-slate-400">
            Getting things ready...
          </p>
        </div>

        {/* Stable jumping dots */}
        <div className="flex h-8 w-16 items-center justify-center gap-2">
          {[0, 1, 2].map((dot) => (
            <motion.span
              key={dot}
              className="block h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.6)]"
              animate={{
                y: [0, -8, 0],
                opacity: [0.6, 1, 0.6],
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                delay: dot * 0.15,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>

      </div>
    </motion.div>
  )
}