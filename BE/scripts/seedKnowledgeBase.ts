import { prisma } from '../src/database/prisma.js'
import { knowledgeBaseArticles } from '../src/modules/chat/knowledgeBase.js'
import { storeEmbedding } from '../src/modules/chat/embeddings.service.js'

async function main() {
  const removed = await prisma.embedding.deleteMany({
    where: { ownerType: 'knowledge', userId: null },
  })
  console.log(`Removed ${removed.count} existing knowledge rows`)

  let stored = 0
  for (const article of knowledgeBaseArticles) {
    await storeEmbedding({
      userId: null,
      ownerType: 'knowledge',
      ownerId: null,
      content: article.content,
    })
    stored++
    console.log(`Stored ${stored}/${knowledgeBaseArticles.length}: ${article.key}`)
  }
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())