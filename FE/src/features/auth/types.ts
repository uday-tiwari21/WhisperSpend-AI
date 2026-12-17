export interface AuthUser {
  id: string
  email: string
  fullName: string
  emailVerified: boolean
  settings: {
    currency: string
    timezone: string
    dateFormat: string
    language: string
    monthlyBudget: string | null // exact decimal as text
  } | null
}

// What the login and register endpoints return.
export interface AuthResponse {
  user: { id: string; email: string; fullName: string }
  accessToken: string
  expiresInSeconds: number
}