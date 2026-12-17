import type { ComponentProps } from 'react'

interface ToggleSwitchProps extends Omit<ComponentProps<'input'>, 'type'> {
  label: string // read aloud by screen readers
}

// A real checkbox (role="switch") with a custom look, so keyboard and screen readers work.
export default function ToggleSwitch({ label, className = '', ...props }: ToggleSwitchProps) {
  return (
    <label className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center ${className}`}>
      <input type="checkbox" role="switch" aria-label={label} className="peer sr-only" {...props} />
      {/* Track */}
      <span
        aria-hidden="true"
        className="h-6 w-11 rounded-full border border-[#ccd0cf]/10 bg-[#06141b]/50 backdrop-blur-md
                   shadow-[inset_0_1px_3px_rgba(0,0,0,0.45)] transition-all duration-200
                   peer-checked:border-[#9ba8ab]/40 peer-checked:bg-gradient-to-r
                   peer-checked:from-[#4a5c6a] peer-checked:to-[#9ba8ab]
                   peer-checked:shadow-[0_0_12px_rgba(155,168,171,0.35),inset_0_1px_2px_rgba(0,0,0,0.25)]
                   peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#9ba8ab]"
      />
      {/* Knob */}
      <span
        aria-hidden="true"
        className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-[#9ba8ab]
                   shadow-[0_2px_6px_rgba(6,20,27,0.5)] transition-all duration-200
                   peer-checked:translate-x-5 peer-checked:bg-[#ccd0cf]"
      />
    </label>
  )
}