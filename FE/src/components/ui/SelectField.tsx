import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Option } from '../../lib/settings'
import FieldError from './FieldError'

interface SelectFieldProps extends ComponentProps<'select'> {
  label: string
  options: Option[]
  error?: string
}

export default function SelectField({
  label,
  options,
  error,
  id,
  className = '',
  ...props
}: SelectFieldProps) {
  const selectId = id ?? props.name
  const errorId = `${selectId}-error`

  return (
    <div className="min-w-0 w-full">
      <label htmlFor={selectId} className="mb-1.5 block text-sm font-medium text-[#ccd0cf]">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full appearance-none rounded-xl border bg-[#06141b]/40 px-3.5 py-2.5 pr-10
                      text-sm text-[#ccd0cf] outline-none backdrop-blur-md [color-scheme:dark]
                      shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]
                      transition-all duration-200 focus:bg-[#06141b]/60 focus:ring-2 ${
                        error
                          ? 'border-[#ccd0cf]/60 focus:ring-[#ccd0cf]/30'
                          : 'border-[#ccd0cf]/10 hover:border-[#9ba8ab]/30 focus:border-[#9ba8ab]/50 focus:ring-[#9ba8ab]/20'
                      } ${className}`}
          {...props}
        >
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              className="bg-[#11212d] text-[#ccd0cf]"
            >
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9ba8ab]"
        />
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  )
}