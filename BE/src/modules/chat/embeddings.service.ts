import { prisma } from '../../database/prisma.js'
import { embeddingProvider } from './embeddingProvider.js'

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0
  const len = Math.min(a.length, b.length)
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

// Indexing is best-effort: a failure here must never block saving real
// financial data, so callers wrap this in try/catch and ignore errors.
export async function storeEmbedding(params: {
  userId: string | null
  ownerType: string
  ownerId: string | null
  content: string
}): Promise<void> {
  const vector = await embeddingProvider.embed(params.content)
  await prisma.embedding.create({
    data: {
      userId: params.userId,
      ownerType: params.ownerType,
      ownerId: params.ownerId,
      content: params.content,
      vectorJson: JSON.stringify(vector),
    },
  })
}

export interface SearchResult {
  content: string
  ownerId: string | null
  score: number
}

// Ranks candidate rows by cosine similarity in plain code. Fine at a single
// user's data scale — see the Embedding model's schema comment.
export async function searchEmbeddings(
  userId: string | null,
  ownerTypes: string[],
  query: string,
  topK = 5,
): Promise<SearchResult[]> {
  const queryVector = await embeddingProvider.embed(query)
  const rows = await prisma.embedding.findMany({ where: { ownerType: { in: ownerTypes }, userId } })

  return rows
    .map((row) => ({
      content: row.content,
      ownerId: row.ownerId,
      score: cosineSimilarity(queryVector, JSON.parse(row.vectorJson) as number[]),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
}