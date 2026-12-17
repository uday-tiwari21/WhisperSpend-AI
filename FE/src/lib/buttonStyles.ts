export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'inverse' | 'danger'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700',
  secondary: 'bg-surface text-ink ring-1 ring-inset ring-line hover:bg-canvas',
  ghost: 'text-ink-muted hover:bg-brand-50 hover:text-brand-700',
  inverse: 'bg-white text-brand-700 hover:bg-brand-50',
  danger: 'bg-expense text-white hover:bg-rose-700',
}

// One source for button styling, used by <Button> and by links that look like buttons.
export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${extra}`
}