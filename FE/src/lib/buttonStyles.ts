export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'inverse' | 'danger'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-[#607f91] text-[#10191e] hover:bg-[#7392a3]',
  secondary:
    'bg-[#18242a] text-[#c4ceca] ring-1 ring-inset ring-white/10 hover:bg-[#223139]',
  ghost: 'text-[#929fa1] hover:bg-white/[0.06] hover:text-[#c4ceca]',
  inverse: 'bg-[#25343d] text-[#c4d0d5] hover:bg-[#304550]',
  danger: 'bg-[#bd756d] text-[#10191e] hover:bg-[#cc837a]',
}

// One source for button styling, used by <Button> and by links that look like buttons.
export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a3b8b0] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${extra}`
}