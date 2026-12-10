import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Heart, Home, LogOut, Map, Menu, Search, User, X } from 'lucide-react'
import { Button, cx } from './ui'
import { useSaved } from '../lib/saved'
import { useAuth, useSignOut } from '../lib/auth'
import { modalState } from '../lib/authRoutes'

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
      <span className="relative grid size-9 place-items-center rounded-[11px] bg-iris-600 text-white">
        <Home size={19} />
        <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-white bg-coral-500" />
      </span>
      <span className={light ? 'text-white' : 'text-ink-900'}>bodim<span className={light ? 'text-coral-400' : 'text-iris-600'}>hub</span></span>
    </Link>
  )
}

const NAV = [
  { to: '/search', label: 'Find a place' },
  { to: '/owner', label: 'For owners' },
  { to: '/safety', label: 'Safety tips' },
]

export function Header() {
  const [open, setOpen] = useState(false)
  const { ids } = useSaved()
  const { user } = useAuth()
  const location = useLocation()
  const popup = modalState(location) // auth links open as a popup over this page
  const logOut = useSignOut()
  const accountLink = user?.role === 'OWNER' ? '/owner' : '/account'
  const signOut = () => { setOpen(false); logOut() }
  return (
    <header className="sticky top-0 z-[1000] border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:h-[72px] lg:px-8">
        <div className="flex items-center gap-10">
          <Logo />
          <nav className="hidden gap-7 lg:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => cx('text-sm font-medium hover:text-iris-600', isActive ? 'text-iris-600' : 'text-ink-600')}>{n.label}</NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link to="/saved" className="relative flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium hover:bg-sand-200">
            <Heart size={19} /> <span className="hidden sm:inline">Saved</span>
            {ids.length > 0 && <span className="absolute right-1 top-0.5 grid size-4 place-items-center rounded-full bg-coral-500 text-[10px] font-bold text-white sm:static sm:size-5 sm:text-xs">{ids.length}</span>}
          </Link>
          {user ? (
            <>
              <Link to={accountLink} className="hidden lg:block"><Button variant="ghost"><User size={18} /> {user.role === 'OWNER' ? 'Owner dashboard' : 'My account'}</Button></Link>
              <Button variant="outline" className="hidden lg:inline-flex" onClick={signOut}><LogOut size={18} /> Log out</Button>
            </>
          ) : (
            <>
              <Link to="/login" state={popup} className="hidden lg:block"><Button variant="ghost">Log in</Button></Link>
              <Link to="/register?role=owner" state={popup} className="hidden lg:block"><Button variant="outline">List your place — free</Button></Link>
            </>
          )}
          <button onClick={() => setOpen(true)} className="cursor-pointer rounded-full p-2 hover:bg-sand-200 lg:hidden" aria-label="Menu"><Menu size={22} /></button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-[1500] bg-ink-900/40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="ml-auto flex h-full w-80 max-w-[85%] flex-col bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between"><Logo /><button onClick={() => setOpen(false)} className="cursor-pointer p-1" aria-label="Close"><X /></button></div>
            {[...NAV, { to: '/saved', label: 'Saved places' }, { to: accountLink, label: user?.role === 'OWNER' ? 'Owner dashboard' : 'My account' }].map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-medium hover:bg-sand-200">{n.label}</Link>
            ))}
            <div className="mt-auto space-y-2">
              {user ? (
                <>
                  <p className="px-3 text-sm text-ink-600">Signed in as <b className="text-ink-900">{user.name}</b></p>
                  <Button variant="outline" className="w-full" onClick={signOut}><LogOut size={18} /> Log out</Button>
                </>
              ) : (
                <>
                  <Link to="/login" state={popup} onClick={() => setOpen(false)}><Button variant="outline" className="w-full">Log in</Button></Link>
                  <Link to="/register?role=owner" state={popup} onClick={() => setOpen(false)}><Button className="mt-2 w-full">List your place — free</Button></Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

function BottomNav() {
  const location = useLocation()
  const { pathname, search } = location
  const { user } = useAuth()
  const tabs = [
    { to: '/search', icon: Search, label: 'Explore', on: pathname === '/' || (pathname === '/search' && !search.includes('map=1')) },
    { to: '/search?uni=uom&km=2&map=1', icon: Map, label: 'Map', on: search.includes('map=1') },
    { to: '/saved', icon: Heart, label: 'Saved', on: pathname === '/saved' },
    { to: user ? '/account' : '/login', icon: User, label: 'Account', on: pathname === '/account' },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[1000] flex justify-around border-t border-line bg-white pb-[max(env(safe-area-inset-bottom),10px)] pt-2 lg:hidden">
      {tabs.map(({ to, icon: Icon, label, on }) => (
        <Link key={label} to={to} state={to === '/login' ? modalState(location) : undefined} className={cx('flex w-20 flex-col items-center gap-1 text-[11px] font-semibold', on ? 'text-iris-600' : 'text-ink-400')}>
          <Icon size={22} /> {label}
        </Link>
      ))}
    </nav>
  )
}

export function Footer() {
  const location = useLocation()
  return (
    <footer className="mt-20 bg-sand-200 pb-24 lg:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="sm:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-ink-600">Safe, verified boarding places near Sri Lankan universities — free for students and owners.</p>
        </div>
        <div className="space-y-2 text-sm text-ink-600">
          <p className="font-semibold text-ink-900">Students</p>
          <Link to="/search" className="block hover:text-iris-600">Find a place</Link>
          <Link to="/saved" className="block hover:text-iris-600">Saved places</Link>
          <Link to="/safety" className="block hover:text-iris-600">Safety tips</Link>
        </div>
        <div className="space-y-2 text-sm text-ink-600">
          <p className="font-semibold text-ink-900">Owners</p>
          <Link to="/register?role=owner" state={modalState(location)} className="block hover:text-iris-600">List your place free</Link>
          <Link to="/owner" className="block hover:text-iris-600">Owner dashboard</Link>
          <Link to="/styleguide" className="block hover:text-iris-600">Design system</Link>
        </div>
      </div>
      <p className="border-t border-line px-4 py-5 text-center text-xs text-ink-400">© 2026 BodimHub · Made for students in Sri Lanka</p>
    </footer>
  )
}

/** Public site layout: header, page, footer, mobile bottom tabs. */
export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1"><Outlet /></main>
      <Footer />
      <BottomNav />
    </div>
  )
}