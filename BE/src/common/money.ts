// Converts a validated decimal string like "56" or "19.50" into an exact integer
// count of paise, so sums and comparisons never touch floating-point numbers.
export function toMinorUnits(amount: string): bigint {
  const [whole, fraction = ''] = amount.split('.')
  const paise = (fraction + '00').slice(0, 2)
  return BigInt(whole) * 100n + BigInt(paise)
}

export function minorUnitsToString(minor: bigint): string {
  const negative = minor < 0n
  const abs = negative ? -minor : minor
  const whole = abs / 100n
  const fraction = (abs % 100n).toString().padStart(2, '0')
  return `${negative ? '-' : ''}${whole}.${fraction}`
}

// Strips a leading minus sign from a Decimal's text form, for display.
export function absDecimalString(value: { toFixed(places: number): string }): string {
  const text = value.toFixed(2)
  return text.startsWith('-') ? text.slice(1) : text
}