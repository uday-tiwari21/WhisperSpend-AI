import { api } from './api'

export interface AccountSummary {
  id: string
  name: string
  type: string
  currency: string
  balance: string
  isLiability: boolean
  archived: boolean
}


export function listAccounts() {
  return api<{ accounts: AccountSummary[] }>('/api/accounts')
}

export interface VoiceItem {
  name: string
  quantity: string
  unit?: string
  lineTotal: string
}

export interface VoiceProposal {
  needsClarification: boolean
  reason?: string
  kind?: 'transaction' | 'debt'
  type?: 'EXPENSE' | 'INCOME' | 'BORROWING' | 'LENDING' | 'REPAYMENT'
  amount?: string
  items?: VoiceItem[]
  categoryName?: string
  personName?: string
  description?: string
}

export function parseVoiceText(text: string) {
  return api<{ proposal: VoiceProposal }>('/api/voice/parse-transaction', {
    method: 'POST',
    body: { text },
  })
}

export interface CreateTransactionBody {
  type: 'EXPENSE' | 'INCOME'
  accountId: string
  categoryName?: string
  amount?: string
  items?: VoiceItem[]
  description?: string
  paymentMethod?: string
}

export interface TransactionDto {
  id: string
  type: string
  date: string
  amount: string
  category: { id: string; name: string } | null
  debtPerson: string | null
  items: { name: string; quantity: string; unit: string | null; lineTotal: string }[]
}

export interface SummaryDto {
  from: string
  to: string
  totalIncome: string
  totalExpenses: string
  netCashFlow: string
  savingsRate: string | null
}
export interface TrendDto {
  granularity: 'day' | 'month'
  points: { label: string; income: string; expense: string }[]
}

export interface BudgetDto {
  id: string
  month: string
  category: { id: string; name: string }
  budgetedAmount: string
  spentAmount: string
  remainingAmount: string
  utilizationPercent: number
  exceeded: boolean
}

export function listBudgets(month?: string) {
  const q = month ? `?month=${month}` : ''
  return api<{ budgets: BudgetDto[] }>(`/api/budgets${q}`)
}

export function upsertBudget(body: { categoryId: string; amount: string; month?: string }) {
  return api<{ budget: BudgetDto }>('/api/budgets', { method: 'PUT', body })
}

export function deleteBudget(id: string) {
  return api<void>(`/api/budgets/${id}`, { method: 'DELETE' })
}

export interface CategoryDto {
  id: string
  name: string
  kind: 'EXPENSE' | 'INCOME'
}

export function listCategories(kind: 'EXPENSE' | 'INCOME') {
  return api<{ categories: CategoryDto[] }>(`/api/categories?kind=${kind}`)
}

export function getTrend(range: string, from?: string, to?: string) {
  const params = new URLSearchParams({ range, ...(from && { from }), ...(to && { to }) })
  return api<TrendDto>(`/api/analytics/trend?${params}`)
}
export function getSummary(range: string, from?: string, to?: string) {
  const params = new URLSearchParams({ range, ...(from && { from }), ...(to && { to }) })
  return api<SummaryDto>(`/api/analytics/summary?${params}`)
}

export function sendChatMessage(message: string, history: { role: 'user' | 'assistant'; text: string }[]) {
  return api<{ reply: string }>('/api/chat', { method: 'POST', body: { message, history } })
}

export interface CategoryBreakdownDto {
  categories: { name: string; total: string; share: number }[]
}

export function getCategoryBreakdown(type: 'EXPENSE' | 'INCOME', range: string, from?: string, to?: string) {
  const params = new URLSearchParams({ range, type, ...(from && { from }), ...(to && { to }) })
  return api<CategoryBreakdownDto>(`/api/analytics/categories?${params}`)
}

export interface ItemBreakdownDto {
  items: { name: string; totalAmount: string; purchaseCount: number; share: number }[]
  coverage: { itemized: number; total: number }
}

export interface DebtDto {
  id: string
  direction: 'I_OWE' | 'OWED_TO_ME'
  person: { id: string; name: string }
  dueDate: string | null
  notes: string | null
  outstandingAmount: string
  settled: boolean
  createdAt: string
}

export function listDebts(includeSettled = false) {
  return api<{ debts: DebtDto[] }>(`/api/debts?includeSettled=${includeSettled}`)
}

export function listDebtsByPerson(personName: string) {
  return listDebts(true).then((data) =>
    data.debts.filter((d) => d.person.name.toLowerCase() === personName.toLowerCase() && !d.settled),
  )
}

export interface CreateDebtBody {
  direction: 'I_OWE' | 'OWED_TO_ME'
  accountId: string
  amount: string
  personName: string
  dueDate?: string
  notes?: string
}
export interface DebtSummaryDto {
  totalBorrowed: string
  totalLent: string
  outstandingLiabilities: string
  outstandingReceivables: string
}
export function deleteTransaction(id: string) {
  return api<void>(`/api/transactions/${id}`, { method: 'DELETE' })
}

export function deleteDebt(id: string) {
  return api<void>(`/api/debts/${id}`, { method: 'DELETE' })
}

export function getDebtSummary() {
  return api<DebtSummaryDto>('/api/debts/summary')
}
export function createDebt(body: CreateDebtBody) {
  return api<{ debt: DebtDto }>('/api/debts', { method: 'POST', body })
}

export function repayDebt(debtId: string, body: { accountId: string; amount: string }) {
  return api<{ debt: DebtDto }>(`/api/debts/${debtId}/repayments`, { method: 'POST', body })
}

export function getItemBreakdown(range: string, from?: string, to?: string) {
  const params = new URLSearchParams({ range, ...(from && { from }), ...(to && { to }) })
  return api<ItemBreakdownDto>(`/api/analytics/items?${params}`)
}

export function listTransactionsApi(params: { type?: string; from?: string; to?: string; page?: number }) {
  const q = new URLSearchParams()
  if (params.type) q.set('type', params.type)
  if (params.from) q.set('from', params.from)
  if (params.to) q.set('to', params.to)
  q.set('page', String(params.page ?? 1))
  return api<{ transactions: TransactionDto[]; total: number; page: number; pageSize: number }>(
    `/api/transactions?${q}`,
  )
}

export function createTransaction(body: CreateTransactionBody, idempotencyKey: string) {
  return api<{ transaction: TransactionDto }>('/api/transactions', {
    method: 'POST',
    body,
    headers: { 'Idempotency-Key': idempotencyKey },
  })
}
export function updateProfile(fullName: string) {
  return api<{ user: unknown }>('/api/auth/me', { method: 'PATCH', body: { fullName } })
}
export function updateSettings(body: Partial<{ currency: string; timezone: string; dateFormat: string; language: string; monthlyBudget: string }>) {
  return api<{ settings: unknown }>('/api/settings', { method: 'PATCH', body })
}