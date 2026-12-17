import type { Variants } from 'motion/react'

// One easing curve and one base duration for the whole app.
export const easeSmooth: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const baseTransition = { duration: 0.28, ease: easeSmooth }

// A parent that reveals its children one after another.
export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
}

// A child that fades in while sliding up slightly.
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: baseTransition },
}