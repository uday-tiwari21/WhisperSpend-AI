import type { ReactNode } from 'react'

export default function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
      {children}
    </p>
  )
}