import { createContext, startTransition, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearDrafts } from './draft'

/**
 * Login state for the whole app.
 *
 * MOCK: there is no backend yet, so "logging in" just stores a user in
 * sessionStorage (cleared when the tab closes). When the backend auth
 * endpoints exist, only this file should need to change — pages keep using
 * useAuth().
 */

export type Role = 'STUDENT' | 'OWNER' | 'ADMIN'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: Role
  /** Verified mobile number in E.164 (+947XXXXXXXX), set at sign-up. */
  phone?: string
}

interface AuthContextValue {
  user: AuthUser | null
  /** Sign in immediately. */
  login: (user: AuthUser) => void
  /** Hold a user until the one-time code is confirmed on /verify. */
  beginLogin: (user: AuthUser) => void
  /** Called by /verify: signs in the held user, if any. */
  finishLogin: () => AuthUser | null
  logout: () => void
}

const USER_KEY = 'bodimhub:auth'
const PENDING_KEY = 'bodimhub:auth-pending'

function read(key: string): AuthUser | null {
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as AuthUser) : null
  } catch {
    return null
  }
}

function write(key: string, user: AuthUser | null) {
  try {
    if (user) sessionStorage.setItem(key, JSON.stringify(user))
    else sessionStorage.removeItem(key)
  } catch {
    /* storage unavailable (private mode etc.) — state still works in memory */
  }
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => read(USER_KEY))

  const login = useCallback((u: AuthUser) => {
    write(USER_KEY, u)
    write(PENDING_KEY, null)
    setUser(u)
  }, [])

  const beginLogin = useCallback((u: AuthUser) => write(PENDING_KEY, u), [])

  const finishLogin = useCallback(() => {
    const pending = read(PENDING_KEY)
    if (pending) login(pending)
    return pending
  }, [login])

  const logout = useCallback(() => {
    write(USER_KEY, null)
    write(PENDING_KEY, null)
    clearDrafts('') // don't leave form data behind on a shared device
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, login, beginLogin, finishLogin, logout }), [user, login, beginLogin, finishLogin, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/**
 * Log out and go to the home page. Both updates run in one transition so the
 * route guard doesn't briefly see "logged out" on a protected page and bounce
 * to /login instead.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useSignOut() {
  const { logout } = useAuth()
  const nav = useNavigate()
  return useCallback(() => {
    startTransition(() => {
      nav('/')
      logout()
    })
  }, [logout, nav])
}

/**
 * MOCK ONLY: builds a user from the login form until the backend exists.
 * Emails containing "admin" or "owner" get that role, anything else is a student.
 * e.g. owner@test.lk → OWNER, admin@test.lk → ADMIN, me@test.lk → STUDENT
 */
// eslint-disable-next-line react-refresh/only-export-components
export function mockUser(email: string, name?: string, role?: Role): AuthUser {
  const e = email.trim().toLowerCase()
  const guessed: Role = e.includes('admin') ? 'ADMIN' : e.includes('owner') ? 'OWNER' : 'STUDENT'
  return {
    id: `mock-${e || 'user'}`,
    name: name?.trim() || e.split('@')[0] || 'User',
    email: e,
    role: role ?? guessed,
  }
}

/** Where to send a user after login when no ?next= page was requested. */
// eslint-disable-next-line react-refresh/only-export-components
export function homeFor(role: Role) {
  return role === 'OWNER' ? '/owner' : role === 'ADMIN' ? '/' : '/search'
}

/** Two-letter initials for avatars, e.g. "Kumari Perera" → "KP". */
// eslint-disable-next-line react-refresh/only-export-components
export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?'
}