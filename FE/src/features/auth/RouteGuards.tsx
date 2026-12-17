import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './useAuth'

function FullScreenLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-100 border-t-brand-600" />
    </div>
  )
}

// Only signed-in users may see the routes inside. Others are sent to /login.
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <FullScreenLoading />
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}

// Login and register pages: signed-in users are sent on to the app, or back to
// the page they originally wanted.
export function GuestOnly() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <FullScreenLoading />
  if (status === 'authenticated') {
    const from = (location.state as { from?: string } | null)?.from
    // Only follow internal paths, never an address pointing to another site.
    const safe = from && from.startsWith('/') && !from.startsWith('//') ? from : '/dashboard'
    return <Navigate to={safe} replace />
  }
  return <Outlet />
}