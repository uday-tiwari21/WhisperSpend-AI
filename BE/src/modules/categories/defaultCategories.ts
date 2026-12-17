export const defaultExpenseCategories = [
  'Groceries',
  'Food & Dining',
  'Transport & Fuel',
  'Bills & Utilities',
  'Rent',
  'Health & Medical',
  'Shopping',
  'Entertainment',
  'Education',
  'Travel',
  'Subscriptions',
  'Insurance',
  'Personal Care',
  'Gifts & Donations',
  'Other',
]

export const defaultIncomeCategories = [
  'Salary',
  'Freelance',
  'Business',
  'Interest',
  'Investments',
  'Rental income',
  'Gifts',
  'Cashback',
  'Other',
]

// The rows created for every new user. The user id is filled in by the database
// write that creates the user.
export function defaultCategoryRows() {
  return [
    ...defaultExpenseCategories.map((name) => ({ kind: 'EXPENSE' as const, name, isDefault: true })),
    ...defaultIncomeCategories.map((name) => ({ kind: 'INCOME' as const, name, isDefault: true })),
  ]
}