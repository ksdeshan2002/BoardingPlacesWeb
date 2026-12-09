import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { BadgeCheck, Building2, Clock, Eye, Heart, IdCard, LayoutGrid, LogOut, MessageCircle, Minus, Pencil, Phone, Plus, Settings, Star, Trash2 } from 'lucide-react'
import { LISTINGS } from '../data/listings'
import { bedsLeft, lkr, minPrice } from '../lib/utils'
import { Logo } from '../components/Layout'
import { initials, useAuth, useSignOut } from '../lib/auth'
import { Badge, Button, Card, Field, Stars, TextArea, Toggle, VerifiedBadge, cx, type Tone } from '../components/ui'

const NAV = [
  { to: '/owner', icon: LayoutGrid, label: 'Dashboard', end: true },
  { to: '/owner/listings', icon: Building2, label: 'My listings', count: 4 },
  { to: '/owner/listings/new', icon: Plus, label: 'Add new listing' },
  { to: '/owner/reviews', icon: Star, label: 'Reviews', count: 2 },
  { to: '/owner/enquiries', icon: MessageCircle, label: 'Enquiries', count: 5 },
  { to: '/owner/verification', icon: IdCard, label: 'Verification' },
  { to: '/owner/settings', icon: Settings, label: 'Settings' },
]

type Status = 'Live' | 'Pending review' | 'Draft' | 'Needs changes'
const STATUS_TONE: Record<Status, Tone> = { Live: 'mint', 'Pending review': 'iris', Draft: 'neutral', 'Needs changes': 'coral' }
const MINE = LISTINGS.slice(6, 10).map((l, i) => ({ ...l, status: (['Live', 'Live', 'Pending review', 'Needs changes'] as Status[])[i], views: [842, 516, 0, 37][i], enquiries: [14, 9, 0, 1][i] }))
const ENQUIRIES = [
  { name: 'Nethmi P.', uni: 'UoM · Engineering', place: MINE[0].title, how: 'Called', when: '12 min ago' },
  { name: 'Mrs. Senanayake (parent)', uni: 'For daughter · UoM', place: MINE[0].title, how: 'WhatsApp', when: '1 h ago' },
  { name: 'Sachini D.', uni: 'UoM · IT', place: MINE[1].title, how: 'WhatsApp', when: 'Yesterday' },
  { name: 'Ishara W.', uni: 'UoM · Architecture', place: MINE[0].title, how: 'Called', when: 'Yesterday' },
  { name: 'Dulani S.', uni: 'USJ · Management', place: MINE[1].title, how: 'Called', when: '3 days ago' },
]

/** Owner area shell: dark sidebar on desktop, scrollable tabs on mobile. */
export function OwnerLayout() {
  const { user } = useAuth()
  const signOut = useSignOut()
  const name = user?.name ?? 'Owner'
  return (
    <div className="min-h-screen bg-sand lg:flex">
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col bg-iris-900 p-4 lg:flex">
        <div className="px-2 pb-8 pt-2"><Logo light /></div>
        <p className="mb-2 px-3 text-[11px] font-semibold tracking-widest text-iris-300">OWNER</p>
        <nav className="space-y-1">
          {NAV.map(({ to, icon: Icon, label, count, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-iris-700 text-white' : 'text-iris-100 hover:bg-iris-700/50')}>
              <Icon size={19} /> <span className="flex-1">{label}</span>
              {count && <span className="rounded-full bg-coral-500 px-2 text-xs font-bold text-white">{count}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-2xl bg-iris-700 p-3">
          <span className="grid size-9 place-items-center rounded-full bg-coral-400 text-sm font-bold text-white">{initials(name)}</span>
          <div className="min-w-0 flex-1 text-sm"><p className="truncate font-semibold text-white">{name}</p><p className="truncate text-xs text-mint-50">{user?.email}</p></div>
          <button onClick={signOut} aria-label="Log out" className="cursor-pointer text-iris-300 hover:text-white"><LogOut size={18} /></button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-[900] border-b border-line bg-white lg:hidden">
          <div className="flex h-14 items-center justify-between px-4"><Logo /><span className="flex items-center gap-2"><span className="grid size-9 place-items-center rounded-full bg-coral-400 text-sm font-bold text-white">{initials(name)}</span><button onClick={signOut} aria-label="Log out" className="cursor-pointer p-1 text-ink-400 hover:text-ink-900"><LogOut size={18} /></button></span></div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
            {NAV.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold', isActive ? 'bg-iris-900 text-white' : 'text-ink-600')}>{label}</NavLink>
            ))}
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 lg:px-10 lg:py-10"><Outlet /></main>
      </div>
    </div>
  )
}

const PageHead = ({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div><h1 className="text-2xl sm:text-3xl">{title}</h1>{sub && <p className="mt-1 text-ink-600">{sub}</p>}</div>
    {action}
  </div>
)

export function OwnerDashboard() {
  const bars = [30, 45, 38, 60, 52, 75, 68, 82, 70, 90, 85, 100]
  return (
    <>
      <PageHead title="Good morning, Kumari 👋" sub="Here’s how your places are doing this month." action={<Link to="/owner/listings/new"><Button><Plus size={18} /> Add new listing</Button></Link>} />
      <div className="mb-6 flex flex-col gap-3 rounded-3xl bg-mint-50 p-5 sm:flex-row sm:items-center">
        <BadgeCheck size={28} className="shrink-0 text-mint-600" />
        <div className="flex-1"><p className="font-semibold">Your identity is verified</p><p className="text-sm text-ink-600">All your listings show the verified shield. Students trust verified owners 3× more.</p></div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[
          { icon: Eye, l: 'Listing views', v: '1,395', d: '+18% vs last month' },
          { icon: Phone, l: 'Contacts', v: '24', d: '+6 this week' },
          { icon: Heart, l: 'Saved by students', v: '61', d: '+12 this week' },
          { icon: Star, l: 'Average rating', v: '4.7', d: 'from 31 reviews' },
        ].map(({ icon: Icon, l, v, d }) => (
          <div key={l} className="rounded-3xl border border-line bg-white p-5">
            <div className="flex items-center justify-between"><p className="text-sm text-ink-600">{l}</p><Icon size={18} className="text-iris-600" /></div>
            <p className="mt-2 text-3xl font-bold">{v}</p>
            <p className="mt-1 text-xs font-medium text-mint-600">{d}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Views — last 12 weeks">
          <div className="flex h-40 items-end gap-2">{bars.map((b, i) => <span key={i} className={cx('flex-1 rounded-t-lg', i === bars.length - 1 ? 'bg-coral-500' : 'bg-iris-100')} style={{ height: `${b}%` }} />)}</div>
        </Card>
        <Card title="Latest enquiries" action={<Link to="/owner/enquiries" className="text-sm font-semibold text-iris-600">See all</Link>}>
          <ul className="space-y-3">{ENQUIRIES.slice(0, 3).map((e) => <EnquiryRow key={e.name} e={e} />)}</ul>
        </Card>
      </div>
      <Card className="mt-6" title="Your listings" action={<Link to="/owner/listings" className="text-sm font-semibold text-iris-600">Manage</Link>}>
        <ul className="divide-y divide-line">
          {MINE.map((l) => (
            <li key={l.id} className="flex items-center gap-4 py-3">
              <img src={l.photos[0]} alt="" className="size-14 rounded-xl object-cover" />
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{l.title}</p><p className="text-sm text-ink-600">{l.views} views · {l.enquiries} contacts</p></div>
              <Badge tone={STATUS_TONE[l.status]}>{l.status}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

function EnquiryRow({ e }: { e: (typeof ENQUIRIES)[0] }) {
  return (
    <li className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-coral-100 font-semibold text-coral-600">{e.name[0]}</span>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{e.name}</p><p className="truncate text-xs text-ink-400">{e.uni} · {e.place}</p></div>
      <div className="text-right"><Badge tone={e.how === 'Called' ? 'iris' : 'mint'}>{e.how}</Badge><p className="mt-1 text-[11px] text-ink-400">{e.when}</p></div>
    </li>
  )
}

export function OwnerListings() {
  const [items, setItems] = useState(MINE.map((l) => ({ ...l, beds: bedsLeft(l) })))
  const setBeds = (id: string, d: number) => setItems(items.map((x) => (x.id === id ? { ...x, beds: Math.max(0, x.beds + d) } : x)))
  return (
    <>
      <PageHead title="My listings" sub="Keep availability up to date so students don’t call about full rooms." action={<Link to="/owner/listings/new"><Button><Plus size={18} /> Add new listing</Button></Link>} />
      <div className="space-y-4">
        {items.map((l) => (
          <div key={l.id} className="flex flex-col gap-4 rounded-3xl border border-line bg-white p-4 sm:flex-row sm:items-center">
            <img src={l.photos[0]} alt="" className="aspect-[16/10] w-full rounded-2xl object-cover sm:aspect-square sm:w-28" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2"><Badge tone={STATUS_TONE[l.status]}>{l.status}</Badge><span className="text-xs text-ink-400">Updated 2 days ago</span></div>
              <Link to={`/listing/${l.id}`} className="block text-lg font-bold hover:text-iris-600">{l.title}</Link>
              <p className="text-sm text-ink-600">From {lkr(minPrice(l))} · {l.rooms.length} room type{l.rooms.length > 1 ? 's' : ''} · {l.views} views · {l.enquiries} contacts</p>
              {l.status === 'Needs changes' && <p className="rounded-xl bg-coral-100 px-3 py-2 text-sm text-coral-600">Reviewer note: please add a photo of the bathroom and the entrance.</p>}
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
              <div className="flex items-center gap-2">
                <span className="text-sm text-ink-600">Beds free</span>
                <button onClick={() => setBeds(l.id, -1)} className="grid size-8 cursor-pointer place-items-center rounded-full border border-line hover:border-iris-300" aria-label="Decrease"><Minus size={14} /></button>
                <b className={cx('w-6 text-center', !l.beds && 'text-danger')}>{l.beds}</b>
                <button onClick={() => setBeds(l.id, 1)} className="grid size-8 cursor-pointer place-items-center rounded-full border border-line hover:border-iris-300" aria-label="Increase"><Plus size={14} /></button>
              </div>
              <div className="flex gap-1">
                <Link to="/owner/listings/new"><Button variant="ghost" size="sm"><Pencil size={15} /> Edit</Button></Link>
                <Button variant="ghost" size="sm" className="text-danger" onClick={() => confirm('Delete this listing? This cannot be undone.') && setItems(items.filter((x) => x.id !== l.id))}><Trash2 size={15} /></Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

export function OwnerReviews() {
  const reviews = MINE.slice(0, 2).flatMap((l) => l.reviews.slice(0, 2).map((r) => ({ ...r, place: l.title })))
  const [reply, setReply] = useState<number | null>(0)
  return (
    <>
      <PageHead title="Reviews" sub="Reply politely — students read your answers too." />
      <div className="space-y-4">
        {reviews.map((r, i) => (
          <Card key={i}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-coral-100 font-semibold text-coral-600">{r.author[0]}</span><div><p className="font-semibold">{r.author}</p><p className="text-xs text-ink-400">{r.place} · {r.date}</p></div></div>
              <Stars value={Math.round(r.rating)} size={18} />
            </div>
            <p className="mt-3 text-ink-600">{r.text}</p>
            {reply === i ? (
              <div className="mt-4 space-y-2"><TextArea placeholder="Write a public reply…" /><div className="flex justify-end gap-2"><Button variant="ghost" size="sm" onClick={() => setReply(null)}>Cancel</Button><Button size="sm" onClick={() => setReply(null)}>Post reply</Button></div></div>
            ) : (
              <button onClick={() => setReply(i)} className="mt-3 cursor-pointer text-sm font-semibold text-iris-600 hover:underline">Reply</button>
            )}
          </Card>
        ))}
      </div>
    </>
  )
}

export function OwnerEnquiries() {
  return (
    <>
      <PageHead title="Enquiries" sub="Students who called or messaged you from a listing." />
      <Card><ul className="space-y-4">{ENQUIRIES.map((e) => <EnquiryRow key={e.name} e={e} />)}</ul></Card>
      <p className="mt-4 flex items-center gap-2 text-sm text-ink-400"><Clock size={16} /> In-app messaging is coming soon.</p>
    </>
  )
}

export function OwnerVerification() {
  return (
    <>
      <PageHead title="Verification" />
      <Card>
        <div className="flex items-center gap-4"><span className="grid size-14 place-items-center rounded-2xl bg-mint-50 text-mint-600"><BadgeCheck size={30} /></span><div><p className="text-lg font-bold">Identity verified</p><p className="text-sm text-ink-600">Approved on 12 Nov 2026 · NIC ending ••••5678</p></div></div>
        <ul className="mt-6 divide-y divide-line text-sm">
          {['NIC front side', 'NIC back side', 'Selfie with NIC', 'Mobile number'].map((d) => <li key={d} className="flex items-center justify-between py-3"><span>{d}</span><VerifiedBadge label="Approved" /></li>)}
        </ul>
        <p className="mt-4 text-xs text-ink-400">Documents are encrypted and deleted 90 days after approval. Need to update your NIC? Contact support.</p>
      </Card>
    </>
  )
}

export function SecuritySettings() {
  const [twoFa, setTwoFa] = useState(true)
  const [alerts, setAlerts] = useState(true)
  return (
    <Card title="Login & security">
      <div className="space-y-4">
        <Toggle on={twoFa} onChange={() => setTwoFa(!twoFa)} label={<span><b className="block text-[15px]">Two-step verification</b><span className="text-ink-600">Ask for an SMS code on new devices</span></span>} />
        <Toggle on={alerts} onChange={() => setAlerts(!alerts)} label={<span><b className="block text-[15px]">Login alerts</b><span className="text-ink-600">Email me when someone logs in from a new place</span></span>} />
        <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <Field label="Current password" type="password" />
          <Field label="New password" type="password" />
        </div>
        <Button variant="outline">Update password</Button>
        <div className="border-t border-line pt-4">
          <p className="mb-2 text-[15px] font-bold">Active sessions</p>
          {[['Chrome on Windows · Moratuwa', 'This device'], ['Safari on iPhone · Colombo', '2 days ago']].map(([d, w]) => (
            <div key={d} className="flex items-center justify-between py-2 text-sm"><span>{d}</span><span className="flex items-center gap-3 text-ink-400">{w}{w !== 'This device' && <button className="cursor-pointer font-semibold text-danger">Sign out</button>}</span></div>
          ))}
        </div>
      </div>
    </Card>
  )
}

export function OwnerSettings() {
  return (
    <>
      <PageHead title="Settings" />
      <div className="space-y-6">
        <Card title="Profile">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" defaultValue="Kumari Perera" disabled help="Matches your verified NIC" />
            <Field label="Display name" defaultValue="Mrs. K. Perera" />
            <Field label="Mobile number" defaultValue="077 123 4542" />
            <Field label="WhatsApp number" defaultValue="077 123 4542" />
            <Field className="sm:col-span-2" label="Email" defaultValue="kumari.p@example.com" />
          </div>
          <Button className="mt-5">Save changes</Button>
        </Card>
        <SecuritySettings />
        <Card title="Danger zone"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-ink-600">Delete your account and all listings permanently.</p><Button variant="ghost" className="border border-danger text-danger">Delete account</Button></div></Card>
      </div>
    </>
  )
}