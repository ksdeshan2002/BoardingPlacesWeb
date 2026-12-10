import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, GraduationCap, Map, MessageCircle, ShieldCheck } from 'lucide-react'
import SearchBar, { toQuery } from '../components/SearchBar'
import ListingCard from '../components/ListingCard'
import { UNIVERSITIES } from '../data/universities'
import { LISTINGS } from '../data/listings'
import { distanceKm } from '../lib/utils'
import { Button, IconTile } from '../components/ui'
import { modalState } from '../lib/authRoutes'

const UNI_COLORS = ['bg-iris-600', 'bg-coral-500', 'bg-mint-600', 'bg-iris-900', 'bg-girls', 'bg-boys']
const q = (uni: string, km = 2) => `/search?${toQuery({ uni, km, min: '', max: '' })}`

export default function Home() {
  const location = useLocation()
  const uom = UNIVERSITIES[1]
  const fresh = LISTINGS.map((l) => ({ ...l, distance: distanceKm(uom, l) })).filter((l) => l.distance < 3).sort((a, b) => b.rating - a.rating).slice(0, 4)

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-6 pt-8 lg:px-8 lg:pt-14">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-iris-50 px-3.5 py-1.5 text-[13px] font-medium text-iris-700">
              <GraduationCap size={16} /> Built for Sri Lankan university students
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Find a boarding place that <span className="text-iris-600">feels like home.</span>
            </h1>
            <p className="mt-5 max-w-lg text-ink-600 sm:text-lg">Rooms, annexes and hostels near your campus — from ID-verified owners, with honest reviews from students who lived there.</p>
            <div className="mt-7 flex gap-8">
              {[['2,400+', 'places listed'], ['18', 'universities'], ['4.6★', 'avg. student rating']].map(([a, b]) => (
                <div key={b}><p className="text-2xl font-bold sm:text-3xl">{a}</p><p className="text-[13px] text-ink-400">{b}</p></div>
              ))}
            </div>
          </div>
          <div className="relative mx-auto hidden h-[520px] w-full max-w-[520px] lg:block">
            <div className="absolute inset-x-6 top-6 bottom-0 rounded-full bg-iris-100" />
            <img src="/img/hero.jpg" alt="Students walking near campus" className="absolute left-16 right-0 top-0 h-[500px] w-[400px] rounded-[32px] object-cover" />
            <div className="absolute left-0 top-20 flex items-center gap-3 rounded-[18px] bg-white px-4 py-3 shadow-float">
              <IconTile icon={ShieldCheck} tone="mint" size="sm" />
              <div><p className="text-[15px] font-semibold">Owner ID verified</p><p className="text-xs text-ink-400">NIC + photo checked</p></div>
            </div>
            <div className="absolute -right-4 top-80 flex items-center gap-3 rounded-[18px] bg-white p-2.5 pr-4 shadow-float">
              <img src="/img/room1.jpg" alt="" className="size-12 rounded-xl object-cover" />
              <div><p className="text-[15px] font-semibold">Lotus Girls Hostel</p><p className="text-xs text-ink-600">★ 4.8 · 6 min walk to UoM</p></div>
            </div>
          </div>
        </div>
        <div className="relative z-10 mt-8 lg:-mt-24 lg:max-w-[1000px]"><SearchBar /></div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-ink-400">Popular:</span>
          {UNIVERSITIES.map((u) => (
            <Link key={u.id} to={q(u.id)} className="rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-medium hover:border-iris-300 hover:text-iris-700">{u.short === 'SLIIT' ? 'SLIIT' : u.name.replace('University of ', '')}</Link>
          ))}
        </div>
      </section>

      {/* Fresh listings */}
      <section className="mx-auto max-w-7xl px-4 pt-14 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl">Fresh places near {uom.name}</h2>
            <p className="mt-1 text-ink-600">Hand-picked from owners who verified their ID this week.</p>
          </div>
          <Link to={q(uom.id, 5)} className="hidden shrink-0 items-center gap-1.5 font-semibold text-iris-600 hover:underline sm:flex">View all <ArrowRight size={16} /></Link>
        </div>
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4 lg:gap-6">
          {fresh.map((l) => <div key={l.id} className="w-[78%] shrink-0 snap-start sm:w-auto"><ListingCard listing={l} uniShort={uom.short} /></div>)}
        </div>
      </section>

      {/* Campuses */}
      <section className="mx-auto max-w-7xl px-4 pt-16 lg:px-8">
        <h2 className="text-2xl sm:text-3xl">Search by campus</h2>
        <p className="mt-1 text-ink-600">Every place shows walking time to your faculty gate.</p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
          {UNIVERSITIES.map((u, i) => (
            <Link key={u.id} to={q(u.id, 5)} className="rounded-[20px] border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-float">
              <span className={`grid size-12 place-items-center rounded-[14px] text-[15px] font-bold text-white ${UNI_COLORS[i]}`}>{u.short.slice(0, 3)}</span>
              <p className="mt-3.5 font-semibold leading-tight">{u.name.replace('University of ', '')}</p>
              <p className="mt-0.5 text-[13px] text-ink-400">{LISTINGS.filter((l) => distanceKm(u, l) <= 5).length} places · {u.city}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="mx-auto max-w-7xl px-4 pt-16 lg:px-8">
        <h2 className="text-2xl sm:text-3xl">Why parents trust BodimHub</h2>
        <p className="mt-1 text-ink-600">Details that matter when your daughter or son moves away from home.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3 lg:gap-6">
          {[
            { icon: ShieldCheck, tone: 'mint' as const, t: 'Verified owners', d: 'Every owner uploads their NIC and a recent photo before a listing goes live.' },
            { icon: Map, tone: 'iris' as const, t: 'See the real distance', d: 'Map pins, walking time and a radius around your campus — no surprises.' },
            { icon: MessageCircle, tone: 'coral' as const, t: 'Reviews by students', d: 'Scores for safety, cleanliness, owner and value — from people who stayed.' },
          ].map(({ icon, tone, t, d }) => (
            <div key={t} className="rounded-3xl border border-line bg-white p-7">
              <IconTile icon={icon} tone={tone} size="lg" />
              <h3 className="mt-5 text-xl">{t}</h3>
              <p className="mt-2 text-ink-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Owner CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-16 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[32px] bg-iris-900 p-8 sm:p-12 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-bold tracking-widest text-coral-400">OWNERS</p>
            <h2 className="mt-2 text-3xl text-white sm:text-4xl">Have a room or annex near a campus?</h2>
            <p className="mt-2 max-w-xl text-iris-300">List it free. Verify your ID once, add room types and photos, and students contact you directly.</p>
          </div>
          <Link to="/register?role=owner" state={modalState(location)}><Button variant="white" size="lg">List your place — free</Button></Link>
        </div>
      </section>
    </>
  )
}
