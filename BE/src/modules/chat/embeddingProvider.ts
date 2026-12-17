import { env } from '../../config/env.js'

export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>
}

const STUB_DIM = 32

// Deterministic bag-of-words hash embedding: same words land in the same
// buckets, so similar text gets similar vectors — no network call, no cost.
// Used automatically in tests (LLM_PROVIDER=stub).
class StubEmbeddingProvider implements EmbeddingProvider {
  async embed(text: string): Promise<number[]> {
    const vector = new Array(STUB_DIM).fill(0)
    const words = text.toLowerCase().match(/[a-z]+/g) ?? []
    for (const word of words) {
      let hash = 0
      for (const ch of word) hash = (hash * 31 + ch.charCodeAt(0)) % STUB_DIM
      vector[hash] += 1
    }
    const norm = Math.sqrt(vector.reduce((s, v) => s + v * v, 0)) || 1
    return vector.map((v) => v / norm)
  }
}

class GeminiEmbeddingProvider implements EmbeddingProvider {
  async embed(text: string): Promise<number[]> {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_EMBEDDING_MODEL}:embedContent?key=${env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: { parts: [{ text }] }, outputDimensionality: 768 }),
      },
    )
    if (!res.ok) throw new Error('Embedding request failed')
    const data = (await res.json()) as { embedding?: { values?: number[] } }
    if (!data.embedding?.values) throw new Error('Embedding response missing values')
    return data.embedding.values
  }
}

export const embeddingProvider: EmbeddingProvider =
  env.LLM_PROVIDER === 'gemini' ? new GeminiEmbeddingProvider() : new StubEmbeddingProvider()