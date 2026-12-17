import { env } from '../../config/env.js'
import { GeminiLlmProvider } from '../voice/geminiProvider.js'
import type { LlmProvider } from '../voice/llmProvider.js'

// A chat-specific stub that keeps tests free, instant and deterministic.
class StubChatProvider implements LlmProvider {
  async callLlm(prompt: string): Promise<string> {
      if (prompt.includes('Classify a message')) {
      const match = prompt.match(/MESSAGE:\s*"([\s\S]*?)"/)
      const q = (match?.[1] ?? '').toLowerCase().trim()

      if (/^(hi|hey|hello|hy|thanks|thank you|bye|goodbye)\b/.test(q) || q.length <= 3) {
        return JSON.stringify({ intent: 'GREETING' })
      }
      if (/manage|advice|should i|how do i|how should i|repay|reduce|strategy|what should i do/.test(q)) {
        return JSON.stringify({ intent: 'ADVICE' })
      }
      const askedAboutSummaryBefore = /RECENT CONVERSATION/.test(prompt) && /income|expense|spend|cash flow/i.test(prompt.split('RECENT CONVERSATION')[1] ?? '')
      if (/income|expense|spend|spent|save|savings|cash flow/.test(q) || (askedAboutSummaryBefore && /last month|previous month/.test(q))) {
        const range = /last month|previous month/.test(q) ? 'lastMonth' : 'thisMonth'
        return JSON.stringify({ intent: 'NUMERIC', tool: 'summary', range })
      }
      if (/borrow|lend|lent|owe|debt/.test(q)) {
        return JSON.stringify({ intent: 'NUMERIC', tool: 'debtSummary' })
      }
      if (/category|most on/.test(q)) {
        return JSON.stringify({ intent: 'NUMERIC', tool: 'expenseCategories' })
      }
      if (/bought|purchase|dairy|item/.test(q)) {
        return JSON.stringify({ intent: 'SEMANTIC' })
      }
      return JSON.stringify({ intent: 'CLARIFY', reason: "I'm not quite sure what you're asking — try asking about your spending, income, debts, or budgets!" })
    }
    const factsMatch = prompt.match(/FACTS:\n([\s\S]*?)\n\n/)
    return factsMatch ? factsMatch[1].trim() : 'Here is what I found.'
  }
}

// Used for the router step, which must return strict JSON.
export const chatRouterProvider: LlmProvider =
  env.LLM_PROVIDER === 'gemini' ? new GeminiLlmProvider(true) : new StubChatProvider()

// Used for the final, human-facing answer, which must be plain text.
export const chatAnswerProvider: LlmProvider =
  env.LLM_PROVIDER === 'gemini' ? new GeminiLlmProvider(false) : new StubChatProvider()