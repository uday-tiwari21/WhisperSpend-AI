// Today's calendar date (YYYY-MM-DD) in the given timezone. "Today" depends on where
// you are: 1:30 AM on the 15th in India is still the 14th in New York.
export function todayInTimeZone(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

// Turns "2026-03-15" into a value for a database DATE column. Midnight UTC means
// the calendar date can never shift by a day.
export function isoDateToDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`)
}

// Turns "14:30" into a value for a database TIME column. Only the hour/minute
// matter; the fixed date part is ignored by PostgreSQL's TIME type.
export function isoTimeToDate(iso: string): Date {
  return new Date(`1970-01-01T${iso}:00.000Z`)
}