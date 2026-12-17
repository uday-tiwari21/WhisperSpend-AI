import 'dotenv/config'
import { prisma } from '../src/database/prisma.js'
import { embeddingProvider } from '../src/modules/chat/embeddingProvider.js'
import { knowledgeBaseArticles } from '../src/modules/chat/knowledgeBase.js'

async function main() {
  await prisma.embedding.deleteMany({ where: { ownerType: 'knowledge' } })
  for (const article of knowledgeBaseArticles) {
    const vector = await embeddingProvider.embed(article.content)
    await prisma.embedding.create({
      data: { userId: null, ownerType: 'knowledge', ownerId: null, content: article.content, vectorJson: JSON.stringify(vector) },
    })
    console.log(`Embedded: ${article.key}`)
  }
  console.log('Done.')
}

main().finally(() => prisma.$disconnect())