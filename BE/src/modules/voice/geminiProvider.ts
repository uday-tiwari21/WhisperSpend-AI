import { env } from '../../config/env.js'
import { AppError } from '../../common/errors.js'
import type { LlmProvider } from './llmProvider.js'

function endpointFor(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
}

export class GeminiLlmProvider implements LlmProvider {
  constructor(private readonly jsonMode: boolean = true) {}

  async callLlm(prompt: string): Promise<string> {
    const res = await fetch(`${endpointFor(env.GEMINI_MODEL)}?key=${env.GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0,
          ...(this.jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    })

    if (!res.ok) {
      throw new AppError(502, 'LLM_UNAVAILABLE', 'The assistant is unavailable right now')
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[]
    }
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text
    if (!text) throw new AppError(502, 'LLM_UNAVAILABLE', 'The assistant gave an empty response')

    return text
  }
}