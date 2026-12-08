import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth, type Role } from '../lib/auth'

/**
 * Route guard. Use as a parent route:
 *   <Route element={<RequireAuth roles={['OWNER']} />}> ...protected routes... </Route>
 *
 * - Not logged in → /login?next=<current page>
 * - Logged in with the wrong role → home page
 * - Leave `roles` out to allow any logged-in user.
 */
export default function RequireAuth({ roles }: { roles?: Role[] }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace />
  }
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return <Outlet />
}