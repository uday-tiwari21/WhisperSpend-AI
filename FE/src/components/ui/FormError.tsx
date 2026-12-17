import { AnimatePresence, motion } from 'motion/react'

// A boxed error for a whole form, such as "Incorrect email or password."
export default function FormError({ message }: { message?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <p
            className="flex items-start gap-3 rounded-xl border border-[#ccd0cf]/25
                       bg-[#4a5c6a]/30 px-4 py-3 text-sm font-medium text-[#ccd0cf]
                       backdrop-blur-md
                       shadow-[0_4px_16px_rgba(6,20,27,0.35),inset_0_1px_0_rgba(204,208,207,0.1)]"
          >
            <span
              aria-hidden="true"
              className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#ccd0cf]
                         shadow-[0_0_8px_rgba(204,208,207,0.6)]"
            />
            <span>{message}</span>
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}