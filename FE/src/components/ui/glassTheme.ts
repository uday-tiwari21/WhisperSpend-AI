import type { CSSProperties } from 'react'

// Shared by GlassStage and AuthLayout so both re-point the same theme tokens.
export const FONT_UI = "'Manrope', ui-sans-serif, system-ui, sans-serif"

// Re-points the app's theme tokens, so shared components that are not restyled directly
// (TextField, SelectField, Button, FormError…) pick up the dark blue palette.
// --color-expense is intentionally NOT overridden, so red stays the app's original red.
export const glassThemeVars = {
  '--color-canvas': '#06141b',
  '--color-surface': 'rgba(204, 208, 207, 0.08)',
  '--color-line': 'rgba(204, 208, 207, 0.14)',
  '--color-ink': '#ccd0cf',
  '--color-ink-muted': '#9ba8ab',
  '--color-brand-50': 'rgba(56, 189, 248, 0.15)',
  '--color-brand-100': '#7dd3fc',
  '--color-brand-400': '#5ee7ff',
  '--color-brand-500': '#22d3ee',
  '--color-brand-600': '#0ea5e9',
  '--color-brand-700': '#00d0ff',
  '--color-brand-800': '#00b8f0',
  '--color-brand-900': '#0094c8',
  '--color-income': '#6ee7b7',
  '--color-debt': '#fcd34d',
} as CSSProperties
