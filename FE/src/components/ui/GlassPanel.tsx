import type { ReactNode } from 'react'

/* Frosted-glass card — same recipe as KpiCard. */
export default function GlassPanel({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={`relative min-w-0 overflow-hidden rounded-2xl border border-[#ccd0cf]/10
                  bg-gradient-to-br from-[#ccd0cf]/[0.10] via-[#ccd0cf]/[0.03] to-transparent
                  p-3.5 backdrop-blur-xl backdrop-saturate-150
                  shadow-[0_8px_32px_rgba(6,20,27,0.45),inset_0_1px_0_rgba(204,208,207,0.1)] sm:p-6 ${className}`}
    >
      {/* Sky accent line along the top edge */}
      <div
        aria-hidden="true"
        className="absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent"
      />
      {/* Soft glow orb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#0ea5e9]/25 blur-3xl"
      />
      <div className="relative min-w-0">{children}</div>
    </section>
  )
}
