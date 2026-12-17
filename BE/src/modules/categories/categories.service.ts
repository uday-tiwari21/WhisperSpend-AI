import { isUniqueViolation } from '../../common/db.js'
import { AppError } from '../../common/errors.js'
import { prisma } from '../../database/prisma.js'
import type { CreateCategoryInput, UpdateCategoryInput } from './categories.schemas.js'

type CategoryRow = {
  id: string
  kind: string
  name: string
  isDefault: boolean
  archivedAt: Date | null
}

function toDto(category: CategoryRow) {
  return {
    id: category.id,
    kind: category.kind,
    name: category.name,
    isDefault: category.isDefault,
    archived: category.archivedAt !== null,
  }
}

const nameTaken = () =>
  new AppError(409, 'CATEGORY_NAME_TAKEN', 'You already have a category with this name')

// Finds a category only if it belongs to this user. Someone else's category looks
// exactly like one that doesn't exist.
async function findOwned(userId: string, id: string) {
  const category = await prisma.category.findFirst({ where: { id, userId } })
  if (!category) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found')
  return category
}

async function assertNameFree(userId: string, kind: 'EXPENSE' | 'INCOME', name: string, exceptId?: string) {
  const existing = await prisma.category.findFirst({
    where: {
      userId,
      kind,
      name: { equals: name, mode: 'insensitive' }, // "groceries" and "Groceries" are the same
      ...(exceptId ? { NOT: { id: exceptId } } : {}),
    },
    select: { id: true },
  })
  if (existing) throw nameTaken()
}

export async function listCategories(
  userId: string,
  filter: { kind?: 'EXPENSE' | 'INCOME'; includeArchived: boolean },
) {
  const categories = await prisma.category.findMany({
    where: {
      userId,
      ...(filter.kind ? { kind: filter.kind } : {}),
      ...(filter.includeArchived ? {} : { archivedAt: null }),
    },
    orderBy: [{ kind: 'asc' }, { name: 'asc' }],
  })
  return categories.map(toDto)
}

export async function createCategory(userId: string, input: CreateCategoryInput) {
  await assertNameFree(userId, input.kind, input.name)

  try {
    const category = await prisma.category.create({
      data: { userId, kind: input.kind, name: input.name },
    })
    return toDto(category)
  } catch (error) {
    if (isUniqueViolation(error)) throw nameTaken()
    throw error
  }
}

export async function updateCategory(userId: string, id: string, input: UpdateCategoryInput) {
  const category = await findOwned(userId, id)
  const data: { name?: string; archivedAt?: Date | null } = {}

  if (input.name !== undefined && input.name !== category.name) {
    await assertNameFree(userId, category.kind, input.name, id)
    data.name = input.name
  }
  if (input.archived === true && category.archivedAt === null) data.archivedAt = new Date()
  if (input.archived === false) data.archivedAt = null

  try {
    await prisma.category.updateMany({ where: { id, userId }, data })
  } catch (error) {
    if (isUniqueViolation(error)) throw nameTaken()
    throw error
  }

  return toDto(await findOwned(userId, id))
}