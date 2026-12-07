import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Bath, Check, ChevronLeft, Clock, Cctv, Flag, Footprints, Heart, LayoutGrid, MessageCircle, Phone, Share2, ShieldCheck, Snowflake, Users, Utensils, X } from 'lucide-react'
import { LISTINGS } from '../data/listings'
import { UNIVERSITIES } from '../data/universities'
import { GENDER_LABEL, bedsLeft, distanceKm, lkr, minPrice, walkMin } from '../lib/utils'
import { useSaved } from '../lib/saved'
import MapView from '../components/MapView'
import { kicker } from '../components/ListingCard'
import { ReportModal, ReviewModal } from '../components/Modals'
import { Badge, Button, Card, GenderBadge, IconTile, Rating, VerifiedBadge, cx } from '../components/ui'

const SCORE_LABEL = { safety: 'Safety', cleanliness: 'Cleanliness', owner: 'Owner', value: 'Value for money', location: 'Location' } as const
const word = (r: number) => (r >= 4.5 ? 'Excellent' : r >= 4 ? 'Very good' : r >= 3.5 ? 'Good' : 'Okay')

export default function ListingDetail() {
  const { id } = useParams()
  const l = LISTINGS.find((x) => x.id === id)
  const { has, toggle } = useSaved()
  const [photo, setPhoto] = useState<number | null>(null)
  const [showPhone, setShowPhone] = useState(false)
  const [review, setReview] = useState(false)
  const [report, setReport] = useState(false)
  if (!l) return <p className="p-12 text-center">Listing not found. <Link to="/" className="text-iris-600 underline">Go home</Link></p>

  const near = UNIVERSITIES.map((u) => ({ u, d: distanceKm(u, l) })).sort((a, b) => a.d - b.d)[0]
  const avg = (k: keyof typeof SCORE_LABEL) => l.reviews.reduce((s, r) => s + r.scores[k], 0) / l.reviews.length
  const beds = bedsLeft(l)
  const contact = (
    <>
      <Button variant="accent" size="lg" className="w-full" onClick={() => setShowPhone(true)}><Phone size={18} /> {showPhone ? l.owner.phone : 'Show phone number'}</Button>
      <Button variant="outline" size="lg" className="w-full"><MessageCircle size={18} /> Message on WhatsApp</Button>
    </>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-5 lg:px-8 lg:pb-8">
      <div className="flex items-center gap-2 text-[13px] text-ink-400">
        <button onClick={() => history.back()} className="flex cursor-pointer items-center gap-1 font-medium text-iris-600 lg:hidden"><ChevronLeft size={16} /> Back</button>
        <span className="hidden lg:inline"><Link to="/" className="hover:text-iris-600">Home</Link> / <Link to={`/search?uni=${near.u.id}&km=2`} className="hover:text-iris-600">{near.u.name}</Link> / {l.title}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap gap-2"><Badge tone="iris">{kicker(l)}</Badge><GenderBadge gender={l.gender} />{l.owner.verified && <VerifiedBadge label="Verified owner" />}</div>
          <h1 className="mt-3 text-3xl sm:text-4xl">{l.title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
            <Rating value={l.rating} count={l.reviews.length} />
            <span className="flex items-center gap-1"><Footprints size={15} /> {walkMin(near.d)} min walk to {near.u.name} ({near.d.toFixed(1)} km)</span>
            <span>{l.area}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" className="border border-line bg-white"><Share2 size={16} /> Share</Button>
          <Button variant="ghost" size="sm" className="border border-line bg-white" onClick={() => toggle(l.id)}><Heart size={16} className={has(l.id) ? 'fill-coral-500 text-coral-500' : ''} /> {has(l.id) ? 'Saved' : 'Save'}</Button>
        </div>
      </div>

      {/* Gallery */}
      <div className="relative mt-5 grid gap-2 overflow-hidden rounded-3xl sm:grid-cols-4 sm:grid-rows-2 sm:gap-3">
        <img src={l.photos[0]} alt={l.title} onClick={() => setPhoto(0)} className="aspect-[4/3] size-full cursor-zoom-in object-cover sm:col-span-2 sm:row-span-2 sm:aspect-auto sm:h-[440px]" />
        {l.photos.slice(1, 5).map((p, i) => <img key={p} src={p} alt="" onClick={() => setPhoto(i + 1)} className="hidden size-full cursor-zoom-in object-cover sm:block sm:h-[214px]" />)}
        <button onClick={() => setPhoto(0)} className="absolute bottom-3 right-3 flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold shadow-card"><LayoutGrid size={15} /> All {l.photos.length} photos</button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px] lg:gap-8">
        <div className="min-w-0 space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { icon: Users, a: GENDER_LABEL[l.gender], b: l.gender === 'mixed' ? 'Students' : l.gender === 'girls' ? 'Female students' : 'Male students' },
              { icon: Clock, a: `Gate ${l.rules.gateClose}`, b: l.safety.includes('Warden on site') ? 'Warden on site' : 'House rules apply' },
              { icon: Cctv, a: l.safety.includes('CCTV') ? 'CCTV' : 'No CCTV', b: l.safety.includes('Gated') ? 'Gated compound' : 'Open access' },
              { icon: Utensils, a: l.rules.cooking ? 'Kitchen' : 'No cooking', b: l.facilities.includes('Meals') ? 'Meals available' : l.rules.cooking ? 'Cooking allowed' : 'Meals nearby' },
            ].map(({ icon, a, b }) => (
              <div key={a} className="flex items-center gap-3 rounded-[18px] border border-line bg-white p-3.5">
                <IconTile icon={icon} size="sm" />
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{a}</p><p className="truncate text-xs text-ink-400">{b}</p></div>
              </div>
            ))}
          </div>

          <Card title="About this place"><p className="leading-relaxed text-ink-600">{l.description}</p></Card>

          <Card title="Rooms & prices" action={<span className="text-[13px] text-ink-400">Per person · per month</span>}>
            <div className="space-y-2.5">
              {l.rooms.map((r) => (
                <div key={r.name} className={cx('flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-4 py-3.5', r.available ? 'bg-sand' : 'bg-sand-200')}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{r.name}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-ink-600">
                      <span className="flex items-center gap-1"><Users size={13} /> {r.capacity} {r.capacity > 1 ? 'persons' : 'person'}</span>
                      <span className="flex items-center gap-1"><Bath size={13} /> {r.attachedBath ? 'Attached bathroom' : 'Shared bathroom'}</span>
                      {r.ac && <span className="flex items-center gap-1"><Snowflake size={13} /> AC</span>}
                    </p>
                  </div>
                  {r.available ? <VerifiedBadge label={`${r.available} ${r.available === 1 ? 'bed' : 'beds'} left`} /> : <Badge tone="danger">Full</Badge>}
                  <p className={cx('text-lg font-bold', r.available ? 'text-iris-700' : 'text-ink-400')}>{lkr(r.price)}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Facilities">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {l.facilities.map((f) => <li key={f} className="flex items-center gap-2.5 text-sm"><Check size={18} className="text-iris-600" /> {f}</li>)}
            </ul>
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            <Card title="House rules">
              <dl className="space-y-3 text-sm">
                {[['Gate closes', l.rules.gateClose], ['Visitors', l.rules.visitors], ['Cooking', l.rules.cooking ? 'Allowed' : 'Not allowed'], ['Key money', l.rules.keyMoney ? `${l.rules.keyMoney} month${l.rules.keyMoney > 1 ? 's' : ''}` : 'None'], ['Bills', l.billsIncluded ? 'Included' : 'Paid separately'], ['Available from', l.availableFrom]].map(([a, b]) => (
                  <div key={a} className="flex justify-between gap-4"><dt className="text-ink-600">{a}</dt><dd className="text-right font-medium">{b}</dd></div>
                ))}
              </dl>
            </Card>
            <section className="rounded-3xl bg-mint-50 p-5 sm:p-7">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold sm:text-xl"><ShieldCheck className="text-mint-600" /> Safety for parents</h2>
              <ul className="space-y-3 text-sm">
                {[...l.safety, ...(l.owner.verified ? ['Owner NIC verified by BodimHub'] : [])].map((s) => <li key={s} className="flex gap-2.5"><Check size={18} className="text-mint-600" /> {s}</li>)}
                {l.safety.length === 0 && !l.owner.verified && <li className="text-ink-600">The owner has not listed safety features yet.</li>}
              </ul>
            </section>
          </div>

          <Card title="Location">
            <div className="h-72 overflow-hidden rounded-[18px]"><MapView uni={near.u} km={Math.max(1, Math.ceil(near.d))} listings={[{ ...l, distance: near.d }]} activeId={l.id} /></div>
            <p className="mt-3 text-[13px] text-ink-400">Exact address is shared by the owner after you contact them.</p>
          </Card>

          <Card title="Student reviews" action={<Button variant="outline" size="sm" onClick={() => setReview(true)}>Write a review</Button>}>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="rounded-[20px] bg-iris-900 px-8 py-5 text-center text-white">
                <p className="text-5xl font-extrabold">{l.rating.toFixed(1)}</p>
                <p className="font-semibold text-iris-300">{word(l.rating)}</p>
                <p className="text-xs text-iris-300">{l.reviews.length} reviews</p>
              </div>
              <div className="flex-1 space-y-2.5">
                {(Object.keys(SCORE_LABEL) as (keyof typeof SCORE_LABEL)[]).map((k) => (
                  <div key={k} className="grid grid-cols-[110px_1fr_28px] items-center gap-3 text-sm sm:grid-cols-[130px_1fr_28px]">
                    <span className="text-ink-600">{SCORE_LABEL[k]}</span>
                    <span className="h-2 rounded-full bg-sand-200"><span className="block h-2 rounded-full bg-iris-600" style={{ width: `${(avg(k) / 5) * 100}%` }} /></span>
                    <b className="font-semibold">{avg(k).toFixed(1)}</b>
                  </div>
                ))}
              </div>
            </div>
            <ul className="mt-6 divide-y divide-line border-t border-line">
              {l.reviews.map((r, i) => (
                <li key={i} className="py-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full bg-coral-100 font-semibold text-coral-600">{r.author[0]}</span>
                    <div><p className="font-semibold">{r.author} · <span className="text-star">★</span> {r.rating.toFixed(1)}</p><p className="text-xs text-ink-400">Stayed at this place · {r.date}</p></div>
                  </div>
                  <p className="mt-2.5 text-ink-600">{r.text}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <aside>
          <div className="sticky top-24 space-y-3">
            <div className="space-y-4 rounded-3xl border border-line bg-white p-6 shadow-float">
              <div>
                <p className="text-xs font-semibold tracking-wider text-ink-400">FROM</p>
                <p className="text-4xl font-bold text-iris-900">{lkr(minPrice(l))} <span className="text-base font-medium text-ink-400">/ month</span></p>
                <p className={cx('mt-1 flex items-center gap-2 text-sm font-medium', beds ? 'text-mint-600' : 'text-danger')}>
                  <span className={cx('size-2 rounded-full', beds ? 'bg-mint-600' : 'bg-danger')} />{beds ? `${beds} ${beds === 1 ? 'bed' : 'beds'} available · from ${l.availableFrom}` : 'Currently full'}
                </p>
              </div>
              <div className="flex items-center gap-3 border-t border-line pt-4">
                <span className="grid size-12 place-items-center rounded-full bg-iris-600 font-semibold text-white">{l.owner.name.split(' ')[1][0]}</span>
                <div><p className="font-semibold">{l.owner.name}</p>{l.owner.verified ? <VerifiedBadge label={`ID verified · since ${l.owner.since}`} /> : <Badge>Not verified yet</Badge>}</div>
              </div>
              <p className="text-sm text-ink-600">Usually replies within 2 hours</p>
              <div className="hidden space-y-2 lg:block">{contact}</div>
              <p className="flex gap-2.5 rounded-2xl bg-sand-200 p-3 text-xs text-ink-600"><ShieldCheck size={18} className="shrink-0" /> Visit before paying. Never send key money online.</p>
            </div>
            <button onClick={() => setReport(true)} className="flex cursor-pointer items-center gap-1.5 px-2 text-sm text-ink-400 hover:text-danger"><Flag size={14} /> Report this listing</button>
          </div>
        </aside>
      </div>

      {/* Mobile contact bar */}
      <div className="fixed inset-x-0 bottom-[68px] z-[900] flex items-center gap-3 border-t border-line bg-white px-4 py-3 lg:hidden">
        <div className="flex-1"><p className="text-lg font-bold text-iris-900">{lkr(minPrice(l))}<span className="text-xs font-medium text-ink-400"> /mo</span></p><p className={cx("text-xs", beds ? "text-mint-600" : "text-danger")}>{beds ? `${beds} ${beds === 1 ? "bed" : "beds"} available` : "Currently full"}</p></div>
        <Button variant="accent" onClick={() => setShowPhone(true)}><Phone size={16} /> {showPhone ? l.owner.phone : 'Contact owner'}</Button>
      </div>

      {/* Photo viewer */}
      {photo !== null && (
        <div className="fixed inset-0 z-[2000] flex flex-col bg-ink-900/95 p-4" onClick={() => setPhoto(null)}>
          <button className="ml-auto cursor-pointer p-2 text-white" aria-label="Close"><X /></button>
          <img src={l.photos[photo]} alt="" className="m-auto max-h-[75vh] max-w-full rounded-2xl object-contain" onClick={(e) => e.stopPropagation()} />
          <div className="mx-auto mt-4 flex gap-2 overflow-x-auto" onClick={(e) => e.stopPropagation()}>
            {l.photos.map((p, i) => <img key={p} src={p} alt="" onClick={() => setPhoto(i)} className={cx('h-16 w-24 cursor-pointer rounded-lg object-cover', i === photo ? 'ring-2 ring-coral-500' : 'opacity-60')} />)}
          </div>
        </div>
      )}
      <ReviewModal open={review} onClose={() => setReview(false)} place={l.title} />
      <ReportModal open={report} onClose={() => setReport(false)} />
    </div>
  )
}
