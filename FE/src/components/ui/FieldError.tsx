import { AnimatePresence, motion } from 'motion/react'

interface FieldErrorProps {
  id: string
  message?: string
}

// An error message that slides open and closed smoothly.
export default function FieldError({ id, message }: FieldErrorProps) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          id={id}
          role="alert"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className="flex items-start gap-1.5 overflow-hidden pt-1.5 text-xs font-medium text-[#ccd0cf]"
        >
          <span
            aria-hidden="true"
            className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#ccd0cf]
                       shadow-[0_0_8px_rgba(204,208,207,0.6)]"
          />
          <span>{message}</span>
        </motion.p>
      )}
    </AnimatePresence>
  )
}