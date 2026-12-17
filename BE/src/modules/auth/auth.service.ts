import { isUniqueViolation } from '../../common/db.js'
import { AppError } from '../../common/errors.js'
import { prisma } from '../../database/prisma.js'
import { defaultCategoryRows } from '../categories/defaultCategories.js'
import type { LoginInput, RegisterInput } from './auth.schemas.js'
import { getDummyHash, hashPassword, verifyPassword } from './password.js'
import type { UpdateProfileInput } from './auth.schemas.js'

function toPublicUser(user: { id: string; email: string; fullName: string }) {
  return { id: user.id, email: user.email, fullName: user.fullName }
}

export async function registerUser(input: RegisterInput) {
  const passwordHash = await hashPassword(input.password)

  try {
    // One nested write: the user, their default settings and their default categories
    // are saved together, or not at all.
    const user = await prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        passwordHash,
        settings: { create: {} }, // database defaults: INR, Asia/Kolkata, DD-MM-YYYY, en
        categories: { createMany: { data: defaultCategoryRows() } },
      },
    })
    return toPublicUser(user)
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists')
    }
    throw error
  }
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } })

  // Always do one password check, even for an unknown email, so timing doesn't
  // reveal which emails have accounts.
  const hashToCheck = user?.passwordHash ?? (await getDummyHash())
  const passwordOk = await verifyPassword(hashToCheck, input.password)

  if (!user || !passwordOk) {
    // The same message either way.
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password')
  }
  return toPublicUser(user)
}
export async function updateProfile(userId: string, input: UpdateProfileInput) {
  await prisma.user.update({ where: { id: userId }, data: { fullName: input.fullName } })
  return getProfile(userId)
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { settings: true },
  })
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Account no longer exists')

  return {
    ...toPublicUser(user),
    emailVerified: user.emailVerifiedAt !== null,
    settings: user.settings && {
      currency: user.settings.currency,
      timezone: user.settings.timezone,
      dateFormat: user.settings.dateFormat,
      language: user.settings.language,
      // Money is sent as exact text, never as a floating-point number.
      monthlyBudget: user.settings.monthlyBudget?.toString() ?? null,
    },
  }
}