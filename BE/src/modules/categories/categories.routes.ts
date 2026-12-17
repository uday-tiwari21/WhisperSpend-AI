import { Router } from 'express'
import { AppError } from '../../common/errors.js'
import { requireUuid, validateBody } from '../../common/validate.js'
import { requireAuth } from '../auth/auth.middleware.js'
import {
  createCategorySchema,
  updateCategorySchema,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from './categories.schemas.js'
import { createCategory, listCategories, updateCategory } from './categories.service.js'

export const categoriesRouter = Router()

// Every categories route needs a signed-in user, taken from the verified token.
categoriesRouter.use(requireAuth)

categoriesRouter.get('/', async (req, res) => {
  const kind = req.query.kind
  if (kind !== undefined && kind !== 'EXPENSE' && kind !== 'INCOME') {
    throw new AppError(400, 'VALIDATION_ERROR', 'kind must be EXPENSE or INCOME')
  }

  const categories = await listCategories(res.locals.userId, {
    kind,
    includeArchived: req.query.includeArchived === 'true',
  })
  res.json({ categories })
})

categoriesRouter.post('/', validateBody(createCategorySchema), async (req, res) => {
  const category = await createCategory(res.locals.userId, req.body as CreateCategoryInput)
  res.status(201).json({ category })
})

categoriesRouter.patch('/:id', validateBody(updateCategorySchema), async (req, res) => {
  const category = await updateCategory(
    res.locals.userId,
    requireUuid(req.params.id),
    req.body as UpdateCategoryInput,
  )
  res.json({ category })
})