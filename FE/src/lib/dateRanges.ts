// The range options from the product spec.
export type DateRangeId =
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'last30'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisYear'
  | 'custom'

export const dateRanges: { id: DateRangeId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7', label: 'Last 7 days' },
  { id: 'last30', label: 'Last 30 days' },
  { id: 'thisMonth', label: 'This month' },
  { id: 'lastMonth', label: 'Last month' },
  { id: 'thisYear', label: 'This year' },
  { id: 'custom', label: 'Custom range' },
]

// Turns "2026-03-15" into "15-03-2026" by splitting the text.
// No Date object is used, so there is no timezone shift.
// DD-MM-YYYY is the app default; it will follow the user's setting later.
export function formatDisplayDate(iso: string): string {
  const [year, month, day] = iso.split('-')
  return `${day}-${month}-${year}`
}

// ISO dates (YYYY-MM-DD) sort correctly as plain text, so < and > work on them.
export function customRangeError(from: string, to: string): string | undefined {
  if (from && to && from > to) {
    return 'The start date must be on or before the end date.'
  }
  return undefined
}

// A short sentence describing the current selection.
export function describeRange(id: DateRangeId, from: string, to: string): string {
  if (id !== 'custom') {
    return dateRanges.find((r) => r.id === id)?.label ?? ''
  }
  if (!from || !to) return 'Custom range: choose a start and an end date'
  if (customRangeError(from, to)) return 'Custom range: please fix the dates'
  return `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
}