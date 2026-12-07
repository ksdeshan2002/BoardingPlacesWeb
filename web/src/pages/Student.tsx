import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Pencil, Star } from 'lucide-react'
import { LISTINGS } from '../data/listings'
import { UNIVERSITIES } from '../data/universities'
import { distanceKm } from '../lib/utils'
import { useSaved } from '../lib/saved'
import ListingCard from '../components/ListingCard'
import { SecuritySettings } from './Owner'
import { Button, Card, EmptyState, Field, SelectField, Stars, cx } from '../components/ui'

export function Saved() {
  const { ids } = useSaved()
  const items = LISTINGS.filter((l) => ids.includes(l.id)).map((l) => {
    const n = UNIVERSITIES.map((u) => ({ u, d: distanceKm(u, l) })).sort((a, b) => a.d - b.d)[0]
    return { l: { ...l, distance: n.d }, uni: n.u.short }
  })
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8 lg:py-12">
      <h1 className="text-3xl">Saved places</h1>
      <p className="mt-1 text-ink-600">{items.length ? `${items.length} place${items.length > 1 ? 's' : ''} — share this list with your parents.` : 'Tap the heart on any place to keep it here.'}</p>
      <div className="mt-6">
        {items.length === 0 ? (
          <EmptyState icon={Heart} title="No saved places yet" text="Save places while you browse to compare them later." action={<Link to="/search"><Button>Find a place</Button></Link>} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map(({ l, uni }) => <ListingCard key={l.id} listing={l} uniShort={uni} />)}</div>
        )}
      </div>
    </div>
  )
}

export function Account() {
  const [tab, setTab] = useState<'profile' | 'reviews' | 'security'>('profile')
  const mine = LISTINGS.slice(0, 2).map((l) => ({ place: l, r: l.reviews[0] }))
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:py-12">
      <div className="flex items-center gap-4">
        <span className="grid size-16 place-items-center rounded-full bg-iris-600 text-2xl font-bold text-white">N</span>
        <div><h1 className="text-2xl sm:text-3xl">Nethmi Perera</h1><p className="text-ink-600">Student · University of Moratuwa</p></div>
      </div>
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {(['profile', 'reviews', 'security'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx('-mb-px cursor-pointer border-b-2 px-4 py-3 text-sm font-semibold capitalize', tab === t ? 'border-iris-600 text-iris-700' : 'border-transparent text-ink-600')}>{t === 'reviews' ? 'My reviews' : t}</button>
        ))}
      </div>
      <div className="mt-6">
        {tab === 'profile' && (
          <Card title="Personal details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" defaultValue="Nethmi Perera" />
              <Field label="Email" defaultValue="nethmi@example.com" />
              <Field label="Mobile number" defaultValue="071 555 0142" />
              <SelectField label="University" defaultValue="uom">{UNIVERSITIES.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</SelectField>
              <SelectField label="Year" defaultValue="2"><option value="1">1st year</option><option value="2">2nd year</option><option value="3">3rd year</option><option value="4">4th year</option></SelectField>
              <SelectField label="I’m looking for" defaultValue="girls"><option value="girls">Girls-only places</option><option value="boys">Boys-only places</option><option value="any">Any</option></SelectField>
            </div>
            <Button className="mt-5">Save changes</Button>
          </Card>
        )}
        {tab === 'reviews' && (
          <div className="space-y-4">
            {mine.map(({ place, r }) => (
              <Card key={place.id}>
                <div className="flex gap-4">
                  <img src={place.photos[0]} alt="" className="size-16 rounded-xl object-cover" />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2"><Link to={`/listing/${place.id}`} className="font-bold hover:text-iris-600">{place.title}</Link><Stars value={Math.round(r.rating)} size={16} /></div>
                    <p className="mt-1 text-sm text-ink-600">{r.text}</p>
                    <p className="mt-2 flex items-center gap-3 text-xs text-ink-400">{r.date} · <span className="flex items-center gap-1 text-mint-600"><Star size={12} /> Published</span><button className="flex cursor-pointer items-center gap-1 font-semibold text-iris-600"><Pencil size={12} /> Edit</button></p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
        {tab === 'security' && <SecuritySettings />}
      </div>
    </div>
  )
}
