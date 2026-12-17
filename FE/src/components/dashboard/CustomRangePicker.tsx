import { AnimatePresence, motion } from 'motion/react'
import { CalendarRange } from 'lucide-react'
import Card from '../ui/Card'
import FieldError from '../ui/FieldError'
import TextField from '../ui/TextField'
import { customRangeError } from '../../lib/dateRanges'

interface CustomRangePickerProps {
  open: boolean
  from: string
  to: string
  onChange: (next: { from: string; to: string }) => void
}

export default function CustomRangePicker({ open, from, to, onChange }: CustomRangePickerProps) {
  const error = customRangeError(from, to)

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="custom-range"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.25 }}
          className="overflow-hidden"
        >
          <Card>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-medium text-ink-muted">
              <CalendarRange className="h-4 w-4" aria-hidden="true" />
              Custom range
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="range-from"
                label="From"
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => onChange({ from: e.target.value, to })}
              />
              <TextField
                id="range-to"
                label="To"
                type="date"
                value={to}
                min={from || undefined}
                onChange={(e) => onChange({ from, to: e.target.value })}
              />
            </div>

            <FieldError id="range-error" message={error} />
            {(!from || !to) && (
              <p className="mt-3 text-xs text-ink-muted">Choose both dates to apply the range.</p>
            )}
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  )
}