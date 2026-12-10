import type { Location } from 'react-router-dom'

/**
 * Login, sign-up and friends open as a popup over the page the user was on.
 * The page behind the popup travels in history state as `background`
 * (react-router "modal route" pattern). Opening one of these paths directly
 * (bookmark, refresh, redirect from a guarded page) shows the home page behind it.
 */
export const AUTH_PATHS = ['/login', '/register', '/verify', '/forgot', '/reset']

export const isAuthPath = (pathname: string) => AUTH_PATHS.includes(pathname.replace(/\/+$/, '') || '/')

export interface ModalState {
  background?: Location
}

/** The page shown behind the auth popup, if there is a valid one. */
export function backgroundOf(location: Location): Location | undefined {
  const bg = (location.state as ModalState | null)?.background
  return bg && typeof bg.pathname === 'string' && bg.pathname.startsWith('/') && !isAuthPath(bg.pathname) ? bg : undefined
}

export const hrefOf = (l: Pick<Location, 'pathname' | 'search' | 'hash'>) => `${l.pathname}${l.search ?? ''}${l.hash ?? ''}`

/**
 * `state` to pass on a <Link> / navigate() that opens an auth popup.
 * From a normal page the current page becomes the background; from inside the
 * popup the existing background is kept.
 */
export function modalState(location: Location): ModalState {
  return isAuthPath(location.pathname) ? { background: backgroundOf(location) } : { background: location }
}
