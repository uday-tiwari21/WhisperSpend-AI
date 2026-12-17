import { env } from '../../config/env.js'
import { GeminiLlmProvider } from './geminiProvider.js'

export interface LlmProvider {
  callLlm(prompt: string): Promise<string>
}

// STUB PROVIDER: simple pattern-matching, zero cost, zero network calls.
// Used automatically in tests (LLM_PROVIDER=stub) and whenever no real
// provider is configured, so the app always runs even without an API key.
class StubLlmProvider implements LlmProvider {
  async callLlm(prompt: string): Promise<string> {
    const match = prompt.match(/TEXT:\s*"([\s\S]*?)"\s*END_TEXT/)
    const text = (match?.[1] ?? '').toLowerCase()

    // Debt detection first: "borrowed X from NAME", "lent NAME X",
    // "repaid NAME X", "NAME returned X".
    const borrowMatch = text.match(/borrowed\s+(?:rs\.?|₹)?(\d+(?:\.\d+)?)\s*(?:rupees?|rupay)?\s*from\s+([a-z]+)/)
    if (borrowMatch) {
      return JSON.stringify({
        needsClarification: false,
        kind: 'debt',
        type: 'BORROWING',
        personName: capitalize(borrowMatch[2]),
        amount: borrowMatch[1],
      })
    }

    const lentMatch = text.match(/lent\s+([a-z]+)\s+(?:rs\.?|₹)?(\d+(?:\.\d+)?)/)
    if (lentMatch) {
      return JSON.stringify({
        needsClarification: false,
        kind: 'debt',
        type: 'LENDING',
        personName: capitalize(lentMatch[1]),
        amount: lentMatch[2],
      })
    }

    const repaidMatch = text.match(/repaid\s+([a-z]+)\s+(?:rs\.?|₹)?(\d+(?:\.\d+)?)/)
    const returnedMatch = text.match(/([a-z]+)\s+returned\s+(?:rs\.?|₹)?(\d+(?:\.\d+)?)/)
    if (repaidMatch) {
      return JSON.stringify({
        needsClarification: false,
        kind: 'debt',
        type: 'REPAYMENT',
        personName: capitalize(repaidMatch[1]),
        amount: repaidMatch[2],
      })
    }
    if (returnedMatch) {
      return JSON.stringify({
        needsClarification: false,
        kind: 'debt',
        type: 'REPAYMENT',
        personName: capitalize(returnedMatch[1]),
        amount: returnedMatch[2],
      })
    }

    // Ordinary transaction (unchanged logic from before).
    const items: { name: string; quantity: string; unit?: string; lineTotal: string }[] = []
    for (const part of text.split(/,| and /)) {
      const m = part
        .trim()
        .match(/^(\d+(?:\.\d+)?)\s*(packet|kg|litre|liter|piece|pcs)?s?\s+([a-z\s]+?)\s+(?:for\s+)?(\d+(?:\.\d+)?)/)
      if (m) {
        items.push({ quantity: m[1], unit: m[2], name: m[3].trim(), lineTotal: m[4] })
      }
    }

    const isIncome = /salary|received|income|credited/.test(text)
    const amountMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:rupees?|rupay|rs\.?|₹)?/)

    if (items.length === 0 && !amountMatch) {
      return JSON.stringify({ needsClarification: true, reason: 'Could not find an amount in the text.' })
    }

    return JSON.stringify({
      needsClarification: false,
      kind: 'transaction',
      type: isIncome ? 'INCOME' : 'EXPENSE',
      amount: items.length > 0 ? undefined : amountMatch![1],
      items: items.length > 0 ? items : undefined,
      categoryName: isIncome ? 'Salary' : items.length > 0 ? 'Groceries' : 'Other',
      description: text.trim(),
    })
  }
}

function capitalize(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export const llmProvider: LlmProvider =
  env.LLM_PROVIDER === 'gemini' ? new GeminiLlmProvider() : new StubLlmProvider()