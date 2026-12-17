import { describe, expect, it } from 'vitest'
import { isoDateToDate, todayInTimeZone } from '../src/common/dates.js'

describe('todayInTimeZone', () => {
  // 20:00 UTC on 14 March is already 01:30 on 15 March in India (UTC+5:30).
  const instant = new Date('2026-03-14T20:00:00Z')

  it('uses the date in the given timezone, not the server date', () => {
    expect(todayInTimeZone('Asia/Kolkata', instant)).toBe('2026-03-15')
    expect(todayInTimeZone('America/New_York', instant)).toBe('2026-03-14')
    expect(todayInTimeZone('UTC', instant)).toBe('2026-03-14')
  })
})

describe('isoDateToDate', () => {
  it('keeps the calendar date exactly, with no shift', () => {
    expect(isoDateToDate('2026-03-15').toISOString()).toBe('2026-03-15T00:00:00.000Z')
  })
})