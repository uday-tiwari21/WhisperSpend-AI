import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../../lib/api'
import { refreshSession, setAccessToken } from '../../lib/session'
import { AuthContext, type AuthContextValue, type AuthStatus } from './AuthContext'
import type { AuthResponse, AuthUser } from './types'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<AuthUser | null>(null)

  const loadProfile = useCallback(async () => {
    const data = await api<{ user: AuthUser }>('/api/auth/me')
    setUser(data.user)
    setStatus('authenticated')
  }, [])

  const clearSession = useCallback(() => {
    setAccessToken(null)
    setUser(null)
    setStatus('anonymous')
  }, [])

  // When the app first loads, try to restore the session from the refresh cookie.
  useEffect(() => {
    async function restore() {
      try {
        if (await refreshSession()) {
          await loadProfile()
        } else {
          setStatus('anonymous')
        }
      } catch {
        setStatus('anonymous')
      }
    }
    void restore()
  }, [loadProfile])

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      })
      setAccessToken(data.accessToken)
      await loadProfile()
    },
    [loadProfile],
  )

  const registerAccount = useCallback(
    async (input: { fullName: string; email: string; password: string }) => {
      const data = await api<AuthResponse>('/api/auth/register', {
        method: 'POST',
        body: input,
        auth: false,
      })
      setAccessToken(data.accessToken)
      await loadProfile()
    },
    [loadProfile],
  )

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST', auth: false })
    } finally {
      clearSession()
    }
  }, [clearSession])

  const logoutEverywhere = useCallback(async () => {
    try {
      await api('/api/auth/logout-all', { method: 'POST' })
    } finally {
      clearSession()
    }
  }, [clearSession])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, register: registerAccount, logout, logoutEverywhere }),
    [status, user, login, registerAccount, logout, logoutEverywhere],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}