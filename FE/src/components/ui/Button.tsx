import { motion, type HTMLMotionProps } from 'motion/react'
import { buttonClass, type ButtonVariant } from '../../lib/buttonStyles'

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant
}

export default function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className={buttonClass(variant, className)}
      {...props}
    />
  )
}