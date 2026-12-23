import { z } from 'zod'
import { getCategoryBreakdown, getSummary } from '../analytics/analytics.service.js'
import { getDebtSummary } from '../debts/debts.service.js'
import { chatAnswerProvider, chatRouterProvider } from './chatLlmProvider.js'
import { searchEmbeddings } from './embeddings.service.js'
import type { HistoryMessage } from './chat.schemas.js'

const routerOutputSchema = z.object({
  intent: z.enum(['NUMERIC', 'SEMANTIC', 'ADVICE', 'GREETING', 'CLARIFY']),
  tool: z.enum(['summary', 'debtSummary', 'expenseCategories']).optional(),
  range: z.enum(['thisMonth', 'lastMonth', 'thisYear']).optional(),
  reason: z.string().optional(),
})

function buildRouterPrompt(message: string, history: HistoryMessage[]): string {
  const historyBlock =
    history.length > 0
      ? `\nRECENT CONVERSATION (oldest first):\n${history.map((h) => `${h.role === 'user' ? 'User' : 'Dime'}: ${h.text}`).join('\n')}\n`
      : ''

  return [
    'Classify a message sent to Dime, the chat assistant inside a personal',
    'finance app, into ONE intent.',
    'The message may be a short follow-up that only makes sense together',
    'with the recent conversation below (e.g. "for last month" after a',
    'question about income) — use the conversation to understand it.',
    'Respond with ONLY this JSON, nothing else:',
    '{"intent":"GREETING"|"NUMERIC"|"SEMANTIC"|"ADVICE"|"CLARIFY","tool"?:"summary"|"debtSummary"|"expenseCategories","range"?:"thisMonth"|"lastMonth"|"thisYear","reason"?:"string"}',
    '',
    'GREETING: a hello, thanks, goodbye, or other social pleasantry with no',
    '  actual finance question in it (e.g. "hi", "hey", "thanks", "bye").',
    'NUMERIC: the message asks for an exact total the app already computes.',
    '  tool "summary" -> income, expenses, net cash flow, savings rate.',
    '  tool "debtSummary" -> borrowed, lent, outstanding debt totals.',
    '  tool "expenseCategories" -> "what category do I spend most on".',
    '  range defaults to "thisMonth" if not stated or implied otherwise.',
    'SEMANTIC: asks about specific past purchases/items by meaning.',
    'ADVICE: asks for general guidance or strategy on managing money or',
    '  debt (e.g. "how should I manage my debts", "how can I save more",',
    '  "what should I do about my spending"). This is NOT asking for a',
    '  number — it is asking what to DO.',
    'CLARIFY: unrelated to personal finance, or still too vague even with',
    '  the conversation history above. Provide a short, friendly "reason"',
    '  that invites the user to ask a specific finance question.',
    historyBlock,
    `MESSAGE: "${message}"`,
  ].join('\n')
}

export interface ChatReply {
  reply: string
}

export async function answerChatMessage(
  userId: string,
  message: string,
  history: HistoryMessage[] = [],
): Promise<ChatReply> {
  let routerRaw: string
  try {
    routerRaw = await chatRouterProvider.callLlm(buildRouterPrompt(message, history))
  } catch {
    return { reply: "I'm unable to reach the assistant right now. Please try again shortly." }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(routerRaw)
  } catch {
    return { reply: "I didn't quite understand that. Could you rephrase your question about your spending?" }
  }
  const result = routerOutputSchema.safeParse(parsed)
  if (!result.success) {
    return { reply: "I didn't quite understand that. Could you rephrase your question about your spending?" }
  }
  const route = result.data
  const range = route.range ?? 'thisMonth'

  if (route.intent === 'CLARIFY') {
    return { reply: route.reason ? extractPlainText(route.reason) : "I'm not sure what you're asking — could you rephrase it?" }
  }
    if (route.intent === 'GREETING') {
    return { reply: await phraseAnswer(message, 'The user sent a greeting or pleasantry, not a finance question. Respond warmly and briefly, and invite them to ask about their spending, debts, or budgets.', history) }
  }

  if (route.intent === 'NUMERIC') {
    let fact = ''
    if (route.tool === 'debtSummary') {
      const s = await getDebtSummary(userId)
      fact = `Total borrowed (lifetime): ₹${s.totalBorrowed}. Total lent (lifetime): ₹${s.totalLent}. Currently outstanding you owe: ₹${s.outstandingLiabilities}. Currently outstanding owed to you: ₹${s.outstandingReceivables}.`
    } else if (route.tool === 'expenseCategories') {
      const s = await getCategoryBreakdown(userId, { range, type: 'EXPENSE' })
      fact = s.categories.length ? s.categories.map((c) => `${c.name}: ₹${c.total}`).join('; ') : `No expenses recorded for this period.`
    } else {
      const s = await getSummary(userId, { range })
      fact = `For the period ${range} — income: ₹${s.totalIncome}, expenses: ₹${s.totalExpenses}, net: ₹${s.netCashFlow}, savings rate: ${s.savingsRate ?? 'N/A'}%.`
    }
    return { reply: await phraseAnswer(message, fact, history) }
  }

  if (route.intent === 'SEMANTIC') {
    const matches = await searchEmbeddings(userId, ['transaction_item', 'debt'], message, 5)
    const relevant = matches.filter((m) => m.score > 0.3)
    if (relevant.length === 0) {
      return { reply: "I couldn't find anything in your transaction history matching that." }
    }
    const context = relevant.map((m) => `- ${m.content}`).join('\n')
    return { reply: await phraseAnswer(message, `Here are the matching entries from the user's own transaction history:\n${context}`, history) }
  }

  // ADVICE
  const matches = await searchEmbeddings(null, ['knowledge'], message, 3)
  if (matches.length === 0) {
    return {
      reply: "I don't have guidance on that yet. Try asking about your own spending, budgets or debts.",
    }
  }
  const context = matches.map((m) => `- ${m.content}`).join('\n')
  return {
    reply: await phraseAnswer(message, `Answer using ONLY these general financial principles, and mention you are not a financial advisor:\n${context}`, history),
  }
}

async function phraseAnswer(question: string, groundedFact: string, history: HistoryMessage[]): Promise<string> {
  const historyBlock =
    history.length > 0
      ? `\nRECENT CONVERSATION (oldest first), for context only — do not repeat it:\n${history.map((h) => `${h.role === 'user' ? 'User' : 'Dime'}: ${h.text}`).join('\n')}\n`
      : ''

  const prompt = [
    'You are a helpful assistant inside a personal finance app called WhisperSpend-ai.',
    'Answer the user question in 1-3 short sentences.',
    'Respond with PLAIN TEXT ONLY. Do NOT wrap your answer in JSON, markdown,',
    'or any other format. Do NOT include field names like "response" or "answer".',
    'Just write the sentence(s) directly, as if speaking to the user.',
    'Use ONLY the facts given below — never invent a number or fact that is not there.',
    historyBlock,
    `FACTS:\n${groundedFact}`,
    '',
    `QUESTION: "${question}"`,
  ].join('\n')

  try {
    const raw = await chatAnswerProvider.callLlm(prompt)
    return extractPlainText(raw.trim())
  } catch {
    return groundedFact
  }
}

// Defensive fallback: if the model wraps its answer in JSON despite being
// told not to, pull the actual sentence out rather than showing raw JSON.
function extractPlainText(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return trimmed

  try {
    const parsed: unknown = JSON.parse(trimmed)
    if (typeof parsed === 'string') return parsed
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>
      const candidate = obj.response ?? obj.answer ?? obj.text ?? obj.reply ?? obj.message
      if (typeof candidate === 'string') return candidate
    }
  } catch {
    // fall through to returning the raw text below
  }
  return trimmed
}