import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

export default function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`relative min-w-0 overflow-hidden rounded-2xl border border-[#ccd0cf]/10
                  bg-gradient-to-br from-[#ccd0cf]/[0.09] to-[#ccd0cf]/[0.02] p-3.5 sm:p-5
                  backdrop-blur-xl backdrop-saturate-150
                  shadow-[0_8px_32px_rgba(6,20,27,0.45),inset_0_1px_0_rgba(204,208,207,0.08)]
                  ${className}`}
    >
      {/* light-catching top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-px
                   bg-gradient-to-r from-transparent via-[#ccd0cf]/40 to-transparent"
      />
      {/* soft corner glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full
                   bg-[#4a5c6a]/25 blur-3xl"
      />
      <div className="relative min-w-0">{children}</div>
    </div>
  )
}