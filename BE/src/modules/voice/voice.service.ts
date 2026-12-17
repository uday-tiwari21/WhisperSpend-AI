import { AppError } from '../../common/errors.js'
import { toMinorUnits } from '../../common/money.js'
import { llmProvider } from './llmProvider.js'
import { llmOutputSchema, type ParseTextInput } from './voice.schemas.js'

function buildPrompt(text: string): string {
  return [
    'You convert a short spoken sentence (English, Hindi, or Hinglish) about',
    'money into JSON. There are three kinds of result: an ordinary',
    'transaction, a new debt (borrowing or lending), or a debt repayment.',
    '',
    'For an ORDINARY EXPENSE or INCOME (buying something, paying a bill,',
    'receiving salary — NOT involving borrowing or lending from a person),',
    'respond with ONLY this JSON shape:',
    '{"needsClarification":false,"kind":"transaction","type":"EXPENSE"|"INCOME",',
    '"amount"?:"string","items"?:[{"name":"string","quantity":"string",',
    '"unit"?:"string","lineTotal"?:"string"}],"categoryName"?:"string",',
    '"description"?:"string"}',
    '',
    'CRITICAL RULE for "lineTotal": it is the TOTAL amount actually paid for',
    'that line, never a per-unit price repeated. If the speaker says a price',
    '"each"/"per packet", MULTIPLY it by the quantity. If they say a price',
    '"total"/"for X rupees" with no "each", use that number directly without',
    'multiplying. If ambiguous, prefer treating it as the TOTAL.',
    '',
    'For BORROWING or LENDING MONEY WITH A PERSON (e.g. "I borrowed 500',
    'rupees from Rahul", "I lent Amit 2000 rupees") — this is NEVER ordinary',
    'income or expense — respond with:',
    '{"needsClarification":false,"kind":"debt","type":"BORROWING"|"LENDING",',
    '"personName":"string","amount":"string"}',
    'Use "BORROWING" when the speaker received money from the person (they',
    'now owe it back). Use "LENDING" when the speaker gave money to the',
    'person (the person owes it back).',
    '',
    'For REPAYING OR RECEIVING REPAYMENT of an EXISTING debt with a person',
    '(e.g. "I repaid Rahul 1000 rupees", "Amit returned 500 rupees he',
    'borrowed"), respond with:',
    '{"needsClarification":false,"kind":"debt","type":"REPAYMENT",',
    '"personName":"string","amount":"string"}',
    '',
    'If the amount, type, or person cannot be determined, respond with',
    '{"needsClarification":true,"reason":"string"} instead.',
    '',
    'TEXT:',
    `"${text}"`,
    'END_TEXT',
  ].join('\n')
}

export interface ProposedTransaction {
  needsClarification: boolean
  reason?: string
  kind?: 'transaction' | 'debt'
  type?: 'EXPENSE' | 'INCOME' | 'BORROWING' | 'LENDING' | 'REPAYMENT'
  amount?: string
  items?: { name: string; quantity: string; unit?: string; lineTotal: string }[]
  categoryName?: string
  personName?: string
  description?: string
}

// Calls the LLM, validates its answer strictly, and returns a PROPOSAL only.
// Nothing is saved here — the caller shows this to the user for confirmation.
export async function parseTransactionText(input: ParseTextInput): Promise<ProposedTransaction> {
  let raw: string
  try {
    raw = await llmProvider.callLlm(buildPrompt(input.text))
  } catch {
    return {
      needsClarification: true,
      reason: 'The assistant is unavailable right now. Please try again or type it manually.',
    }
  }

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(raw)
  } catch {
    return { needsClarification: true, reason: "Couldn't understand that. Please try again or type it manually." }
  }

  const result = llmOutputSchema.safeParse(parsedJson)
  if (!result.success) {
    return { needsClarification: true, reason: "Couldn't understand that. Please try again or type it manually." }
  }

  const output = result.data
  if (output.needsClarification) {
    return { needsClarification: true, reason: output.reason }
  }

  if (output.kind === 'debt') {
    return {
      needsClarification: false,
      kind: 'debt',
      type: output.type,
      personName: output.personName,
      amount: output.amount,
    }
  }

  // kind === 'transaction'
  if (output.items && output.amount) {
    const itemsTotal = output.items.reduce((sum, item) => sum + toMinorUnits(item.lineTotal ?? '0'), 0n)
    if (itemsTotal !== toMinorUnits(output.amount)) {
      return {
        needsClarification: true,
        reason: "The item amounts don't add up to the total I heard. Please check the amounts.",
      }
    }
  }
  if (!output.amount && !output.items) {
    throw new AppError(502, 'LLM_INVALID_RESPONSE', 'The assistant could not work out an amount')
  }

  return {
    needsClarification: false,
    kind: 'transaction',
    type: output.type,
    amount: output.amount,
    items: output.items?.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      lineTotal: item.lineTotal ?? '0',
    })),
    categoryName: output.categoryName,
    description: output.description,
  }
}