interface PlaceholderPageProps {
  title: string
  description: string
}

// Temporary screen shown until a feature is built. It shows no fake data.
export default function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-ink-muted">{description}</p>
      <div className="mt-8 rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-sm text-ink-muted">
        This screen will be built in a later step.
      </div>
    </div>
  )
}