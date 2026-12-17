import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
}

export default function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <span className="relative flex h-14 w-14 items-center justify-center">
        {/* soft glow behind the icon */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#4a5c6a]/40 blur-xl"
        />
        {/* glass icon chip */}
        <span
          className="relative flex h-12 w-12 items-center justify-center rounded-full
                     border border-[#ccd0cf]/15 bg-gradient-to-br from-[#ccd0cf]/15 to-[#ccd0cf]/[0.03]
                     text-[#ccd0cf] backdrop-blur-md
                     shadow-[0_4px_16px_rgba(6,20,27,0.4),inset_0_1px_0_rgba(204,208,207,0.2)]"
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </span>
      <p className="mt-4 text-sm font-medium text-[#ccd0cf]">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-[#9ba8ab]">{description}</p>
    </div>
  )
}