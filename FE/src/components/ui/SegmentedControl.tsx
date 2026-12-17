import { motion } from 'motion/react'

interface Option<T extends string> {
  value: T
  label: string
}

interface SegmentedControlProps<T extends string> {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  layoutId: string // must be unique per control on the page
}

// A small "pill" selector with a sliding highlight. Used for view and sort switches.
export default function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  layoutId,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex w-full max-w-full gap-1 overflow-x-auto rounded-xl border border-[#ccd0cf]/10 bg-[#06141b]/40 p-1
                 backdrop-blur-xl shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)] [scrollbar-width:none] sm:inline-flex sm:w-auto [&::-webkit-scrollbar]:hidden"
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`relative min-h-9 shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#9ba8ab] sm:px-3 sm:text-xs ${
              active ? 'text-[#ccd0cf]' : 'text-[#9ba8ab] hover:text-[#ccd0cf]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-lg border border-[#9ba8ab]/25
                           bg-gradient-to-br from-[#4a5c6a]/60 to-[#253745]/70
                           shadow-[0_4px_16px_rgba(6,20,27,0.4),inset_0_1px_0_rgba(204,208,207,0.15)]"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}