import { useState, type SyntheticEvent } from 'react'
import { preload } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronDown, Home as HomeIcon, Map, MapPin, MessageCircle, Search, ShieldCheck } from 'lucide-react'
import { UniversityPicker, toQuery } from '../components/SearchBar'
import ListingCard from '../components/ListingCard'
import { UNIVERSITIES, uniById } from '../data/universities'
import { LISTINGS } from '../data/listings'
import { TYPE_LABEL, distanceKm } from '../lib/utils'
import { Button, IconTile } from '../components/ui'
import { modalState } from '../lib/authRoutes'
import type { PropertyType } from '../types'

const UNI_COLORS = ['bg-iris-600', 'bg-coral-500', 'bg-mint-600', 'bg-iris-900', 'bg-girls', 'bg-boys']
const q = (uni: string, km = 2) => `/search?${toQuery({ uni, km, min: '', max: '' })}`
/** Campus shortcuts under the hero search. */
const POPULAR = ['uom', 'pdn', 'kln', 'uoc']

const segment = 'relative flex items-center gap-3 rounded-2xl px-4 py-3 transition focus-within:bg-iris-50/60 md:px-5'
const segLabel = 'block text-[11px] font-semibold uppercase tracking-wider text-ink-400'

/** Two-field hero search: where (campus or town) + what (room type). Budget, distance and the rest live on /search. */
function HeroSearch() {
  const nav = useNavigate()
  const [uni, setUni] = useState('')
  const [type, setType] = useState<PropertyType | ''>('')
  const [error, setError] = useState(false)
  const submit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!uni) return setError(true)
    const params = new URLSearchParams(toQuery({ uni, km: 2, min: '', max: '' }))
    if (type) params.set('type', type)
    nav(`/search?${params}`)
  }
  return (
    <form role="search" aria-label="Find boarding places" onSubmit={submit} className="grid gap-1 rounded-3xl bg-white p-2 shadow-float ring-1 ring-ink-900/5 md:grid-cols-[1.5fr_auto_1fr_auto] md:items-center">
      <div className={segment}>
        <MapPin size={22} className="shrink-0 text-iris-600" aria-hidden />
        <div className="min-w-0 flex-1">
          <label htmlFor="hero-where" className={segLabel}>University or location</label>
          <UniversityPicker id="hero-where" value={uni} placeholder="Select university or location" onChange={(id) => { setUni(id); setError(false) }} />
          {error && <p role="alert" className="text-xs font-medium text-danger">Please choose a university or town</p>}
        </div>
      </div>
      <span aria-hidden className="mx-4 h-px bg-line md:mx-0 md:h-10 md:w-px" />
      <div className={segment}>
        <HomeIcon size={22} className="shrink-0 text-iris-600" aria-hidden />
        <div className="relative min-w-0 flex-1">
          <label htmlFor="hero-type" className={segLabel}>Room type</label>
          <select id="hero-type" value={type} onChange={(e) => setType(e.target.value as PropertyType | '')}
            className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-[15px] font-semibold text-ink-900 outline-none">
            <option value="">Any room type</option>
            {(Object.keys(TYPE_LABEL) as PropertyType[]).map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden className="pointer-events-none absolute bottom-1 right-0 text-ink-400" />
        </div>
      </div>
      <button type="submit" className="m-1 flex cursor-pointer items-center justify-center gap-2 rounded-[18px] bg-iris-600 px-7 py-4 font-semibold text-white transition hover:bg-iris-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-iris-600/30">
        <Search size={20} aria-hidden /> Find Boarding
      </button>
    </form>
  )
}

export default function Home() {
  const location = useLocation()
  // The library photo sits behind the headline on desktop: fetch it first. Phones don't use it.
  if (typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches) {
    preload('/img/hero-library.webp', { as: 'image', fetchPriority: 'high' })
  }
  const uom = UNIVERSITIES[1]
  const fresh = LISTINGS.map((l) => ({ ...l, distance: distanceKm(uom, l) })).filter((l) => l.distance < 3).sort((a, b) => b.rating - a.rating).slice(0, 4)

  return (
    <>
      {/* Hero (design handoff v2.1): blended photo, white headline, the same search docked at the bottom */}
      <section className="relative mx-auto max-w-[1440px] lg:px-4 lg:pt-4">
        <div className="relative h-[460px] rounded-b-[28px] lg:h-[600px] lg:rounded-[28px]">
          {/* Photo art is clipped on its own layer, so the University dropdown can still open below the card */}
          <div className="hero-art" aria-hidden="true">
            <div className="l-library" /><div className="l-students" /><div className="l-room" />
            <div className="m-room" /><div className="m-students" />
            <div className="tint" /><div className="shade" />
          </div>
          <div className="absolute inset-x-5 bottom-[100px] [text-shadow:0_2px_24px_rgb(27_24_48/0.35)] lg:inset-x-auto lg:bottom-[178px] lg:left-14 lg:max-w-[760px]">
            <h1 className="text-[36px] font-extrabold leading-[1.04] tracking-[-0.035em] text-white lg:text-[68px] lg:leading-[1.02] lg:tracking-[-0.04em]">
              Find a boarding place that <span className="text-[#c9c4ff]">feels like home.</span>
            </h1>
            <p className="mt-2.5 text-[15px] text-white/80 lg:mt-4 lg:text-lg">
              <span className="lg:hidden">Near your university or institute.</span>
              <span className="hidden lg:inline">Rooms, annexes and hostels near your university or institute.</span>
            </p>
          </div>
        </div>
        {/* Phones/tablets: search card below the photo, pulled up over its dark bottom edge. Desktop: docked inside the photo. */}
        <div className="relative z-10 mx-3.5 -mt-[84px] lg:absolute lg:inset-x-10 lg:bottom-6 lg:mx-0 lg:mt-0">
          <HeroSearch />
        </div>
      </section>

      {/* Popular campus shortcuts — same chips and links as before, now under the photo */}
      <div className="mx-auto mt-4 flex max-w-[1440px] flex-wrap items-center gap-2 px-3.5 lg:mt-[18px] lg:px-6">
        <span className="text-[13px] font-medium text-ink-600">Popular:</span>
        {POPULAR.map((id) => {
          const u = uniById(id)!
          return (
            <Link key={id} to={q(id)} className="rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-medium text-ink-900 hover:border-iris-300 hover:text-iris-700">
              {id === 'uom' ? u.name : u.name.replace('University of ', '')}
            </Link>
          )
        })}
      </div>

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