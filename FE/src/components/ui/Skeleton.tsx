interface SkeletonProps {
  className?: string
}

// A pulsing placeholder shown while real data is loading.
export default function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-lg bg-slate-200 ${className}`} />
  )
}