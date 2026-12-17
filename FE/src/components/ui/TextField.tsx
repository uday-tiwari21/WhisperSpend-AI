import type { ComponentProps } from 'react'
import FieldError from './FieldError'

interface TextFieldProps extends ComponentProps<'input'> {
  label: string
  error?: string
}

export default function TextField({ label, error, id, className = '', ...props }: TextFieldProps) {
  const inputId = id ?? props.name
  const errorId = `${inputId}-error`

  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-[#ccd0cf]">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-xl border bg-[#06141b]/40 px-3.5 py-2.5 text-sm text-[#ccd0cf]
                    outline-none backdrop-blur-md [color-scheme:dark]
                    shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]
                    transition-all duration-200 placeholder:text-[#4a5c6a]
                    focus:bg-[#06141b]/60 focus:ring-2 ${
                      error
                        ? 'border-[#ccd0cf]/60 focus:ring-[#ccd0cf]/30'
                        : 'border-[#ccd0cf]/10 hover:border-[#9ba8ab]/30 focus:border-[#9ba8ab]/50 focus:ring-[#9ba8ab]/20'
                    } ${className}`}
        {...props}
      />
      <FieldError id={errorId} message={error} />
    </div>
  )
}