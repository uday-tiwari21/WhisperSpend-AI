import { todayInTimeZone } from './dates.js'

export type RangeId =
  | 'today' | 'yesterday' | 'last7' | 'last30' | 'thisMonth' | 'lastMonth' | 'thisYear' | 'custom'

function toUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`)
}
function toIso(date: Date): string {
  return date.toISOString().slice(0, 10)
}
function addDays(iso: string, delta: number): string {
  const d = toUtcDate(iso)
  d.setUTCDate(d.getUTCDate() + delta)
  return toIso(d)
}
function startOfMonth(iso: string): string {
  const d = toUtcDate(iso)
  return toIso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)))
}
function startOfPrevMonth(iso: string): string {
  const d = toUtcDate(iso)
  return toIso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)))
}
function endOfPrevMonth(iso: string): string {
  const d = toUtcDate(iso)
  return toIso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0)))
}
function startOfYear(iso: string): string {
  const d = toUtcDate(iso)
  return toIso(new Date(Date.UTC(d.getUTCFullYear(), 0, 1)))
}

// All ranges are inclusive calendar dates, computed in the user's own timezone.
export function resolveDateRange(
  timeZone: string,
  range: RangeId,
  customFrom?: string,
  customTo?: string,
): { from: string; to: string } {
  const today = todayInTimeZone(timeZone)

  switch (range) {
    case 'today':
      return { from: today, to: today }
    case 'yesterday': {
      const y = addDays(today, -1)
      return { from: y, to: y }
    }
    case 'last7':
      return { from: addDays(today, -6), to: today }
    case 'last30':
      return { from: addDays(today, -29), to: today }
    case 'thisMonth':
      return { from: startOfMonth(today), to: today }
    case 'lastMonth':
      return { from: startOfPrevMonth(today), to: endOfPrevMonth(today) }
    case 'thisYear':
      return { from: startOfYear(today), to: today }
    case 'custom':
      if (!customFrom || !customTo) return { from: startOfMonth(today), to: today }
      return { from: customFrom, to: customTo }
  }
}