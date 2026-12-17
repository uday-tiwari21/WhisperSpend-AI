// One row of the "By item" breakdown. The backend will compute these from itemized expenses.
export interface ItemStat {
  name: string
  totalAmount: string // exact decimal sent as text, e.g. "1200.00"
  purchaseCount: number // how many separate purchases included this item
  share: number // 0 to 100: this item's total relative to the top item, for the bar length
}

// Display only. The Number conversion is just for showing "₹1,200.00";
// real totals are always calculated by the backend with exact decimals.
export function formatMoney(amount: string, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(Number(amount))
}