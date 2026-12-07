import { Link } from 'react-router-dom'
import { Footprints, Heart, Star } from 'lucide-react'
import type { Listing } from '../types'
import { TYPE_LABEL, lkr, minPrice, walkMin } from '../lib/utils'
import { useSaved } from '../lib/saved'
import { GenderBadge, VerifiedBadge, cx } from './ui'

interface Props {
  listing: Listing & { distance?: number }
  uniShort?: string
  variant?: 'grid' | 'list' | 'compact'
  active?: boolean
  onHover?: (id: string | null) => void
}

export const kicker = (l: Listing) =>
  l.type === 'hostel' ? `Hostel · ${l.rooms.length} room types` : `${TYPE_LABEL[l.type]} · ${l.rooms[0].capacity} ${l.rooms[0].capacity > 1 ? 'persons' : 'person'}`

export default function ListingCard({ listing: l, uniShort, variant = 'grid', active, onHover }: Props) {
  const { has, toggle } = useSaved()
  const saved = has(l.id)
  const dist = l.distance !== undefined && `${walkMin(l.distance)} min walk · ${l.distance.toFixed(1)} km${uniShort ? ` to ${uniShort}` : ''}`

  if (variant === 'compact')
    return (
      <Link to={`/listing/${l.id}`} onMouseEnter={() => onHover?.(l.id)} onMouseLeave={() => onHover?.(null)}
        className={cx('flex gap-3.5 rounded-[18px] border bg-white p-2.5 pr-3.5 transition', active ? 'border-iris-600 ring-1 ring-iris-600' : 'border-line hover:border-iris-300')}>
        <img src={l.photos[0]} alt="" className="h-24 w-28 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex justify-between gap-2"><b className="truncate text-[15px]">{l.title}</b><span className="flex shrink-0 items-center gap-0.5 text-sm font-semibold"><Star size={13} className="fill-star text-star" />{l.rating.toFixed(1)}</span></div>
          {dist && <p className="flex items-center gap-1 text-xs text-ink-600"><Footprints size={13} className="text-ink-400" />{dist}</p>}
          <div className="flex gap-1"><GenderBadge gender={l.gender} />{l.owner.verified && <VerifiedBadge />}</div>
          <p className="text-[15px] font-bold text-iris-700">{lkr(minPrice(l))} <span className="text-xs font-medium text-ink-400">/ month</span></p>
        </div>
      </Link>
    )

  const list = variant === 'list'
  return (
    <Link
      to={`/listing/${l.id}`}
      onMouseEnter={() => onHover?.(l.id)}
      onMouseLeave={() => onHover?.(null)}
      className={cx('group flex overflow-hidden rounded-[20px] border border-line bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-float', list ? 'flex-col sm:flex-row' : 'flex-col', active && 'ring-2 ring-iris-600')}
    >
      <div className={cx('relative shrink-0 overflow-hidden bg-sand-200', list ? 'aspect-[10/7] sm:aspect-auto sm:w-80' : 'aspect-[10/7]')}>
        <img src={l.photos[0]} alt={l.title} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold"><Star size={13} className="fill-star text-star" />{l.rating.toFixed(1)}</span>
        <button onClick={(e) => { e.preventDefault(); toggle(l.id) }} aria-label={saved ? 'Remove from saved' : 'Save'}
          className="absolute right-3 top-3 grid size-9 cursor-pointer place-items-center rounded-full bg-white transition hover:scale-110">
          <Heart size={17} className={saved ? 'fill-coral-500 text-coral-500' : 'text-ink-900'} />
        </button>
        <span className="absolute bottom-3 left-3 rounded-xl bg-iris-900 px-3 py-1.5 text-[15px] font-bold text-white">
          {lkr(minPrice(l))} <span className="text-xs font-medium text-iris-300">/ month</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-coral-600">{kicker(l)}</p>
        <h3 className="text-lg font-bold leading-snug group-hover:text-iris-700">{l.title}</h3>
        {dist && <p className="flex items-center gap-1.5 text-[13px] text-ink-600"><Footprints size={15} className="text-ink-400" />{dist}</p>}
        <div className="flex flex-wrap gap-1.5">
          <GenderBadge gender={l.gender} />
          {l.owner.verified && <VerifiedBadge />}
          {l.billsIncluded && list && <span className="rounded-lg bg-sand-200 px-2.5 py-1 text-xs font-semibold text-ink-600">Bills included</span>}
        </div>
        {list && <p className="mt-1 line-clamp-2 text-sm text-ink-600">{l.description}</p>}
      </div>
    </Link>
  )
}
