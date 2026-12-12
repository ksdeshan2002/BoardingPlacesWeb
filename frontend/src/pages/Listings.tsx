import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown, LayoutGrid, List, Map as MapIcon, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { LISTINGS } from '../data/listings'
import { UNIVERSITIES, uniById } from '../data/universities'
import { TYPE_LABEL, distanceKm, minPrice } from '../lib/utils'
import SearchBar from '../components/SearchBar'
import FilterPanel, { EMPTY_FILTERS, activeFilters, type Filters } from '../components/FilterPanel'
import ListingCard from '../components/ListingCard'
import MapView from '../components/MapView'
import { Button, EmptyState, RemovableChip, cx } from '../components/ui'
import type { PropertyType } from '../types'

const SORTS = { recommended: 'Best match', priceAsc: 'Price: low to high', priceDesc: 'Price: high to low', distance: 'Closest to campus', rating: 'Top rated', newest: 'Newest' }
type Sort = keyof typeof SORTS
const PAGE_SIZE = 9
const IN_A_MONTH = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)

export default function Listings() {
  const [params, setParams] = useSearchParams()
  const uni = uniById(params.get('uni')) ?? UNIVERSITIES[1]
  const km = Number(params.get('km')) || 2
  const min = Number(params.get('min')) || 0
  const max = Number(params.get('max')) || Infinity
  const showMap = params.get('map') === '1'
  const setShowMap = (on: boolean) => { const p = new URLSearchParams(params); if (on) p.set('map', '1'); else p.delete('map'); setParams(p) }

  const typeParam = params.get('type') as PropertyType | null
  const [filters, setFilters] = useState<Filters>(() => ({ ...EMPTY_FILTERS, types: typeParam && typeParam in TYPE_LABEL ? [typeParam] : [] }))
  const [sort, setSort] = useState<Sort>('recommended')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [page, setPage] = useState(1)
  const [drawer, setDrawer] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)

  const inRange = useMemo(() => LISTINGS.map((l) => ({ ...l, distance: distanceKm(uni, l) })).filter((l) => l.distance <= km && minPrice(l) >= min && minPrice(l) <= max), [uni, km, min, max])
  const results = useMemo(() => {
    const f = filters
    const r = inRange.filter((l) =>
      (!f.gender.length || f.gender.includes(l.gender)) &&
      (!f.types.length || f.types.includes(l.type)) &&
      f.facilities.every((x) => l.facilities.includes(x)) &&
      f.safety.every((x) => l.safety.includes(x)) &&
      l.rating >= f.minRating &&
      (!f.verifiedOnly || l.owner.verified) &&
      (!f.billsIncluded || l.billsIncluded) &&
      (!f.availableNow || l.availableFrom <= IN_A_MONTH))
    const by: Record<Sort, (a: (typeof r)[0], b: (typeof r)[0]) => number> = {
      recommended: (a, b) => b.rating * 2 - b.distance - (a.rating * 2 - a.distance),
      priceAsc: (a, b) => minPrice(a) - minPrice(b),
      priceDesc: (a, b) => minPrice(b) - minPrice(a),
      distance: (a, b) => a.distance - b.distance,
      rating: (a, b) => b.rating - a.rating,
      newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    }
    return r.sort(by[sort])
  }, [inRange, filters, sort])

  const counts = (key: string) => inRange.filter((l) => l.facilities.includes(key) || l.safety.includes(key)).length
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const shown = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const update = (f: Filters) => { setFilters(f); setPage(1) }
  const chips = activeFilters(filters, update)

  return (
    <div>
      <div className="border-b border-line bg-sand-200 py-4">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <SearchBar compact initial={{ uni: uni.id, km, min: params.get('min') ?? '', max: params.get('max') ?? '' }} />
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 lg:grid-cols-[300px_1fr] lg:px-8 lg:py-8">
        <aside className="hidden lg:block">
          <button onClick={() => setShowMap(true)} className="relative mb-4 block h-40 w-full cursor-pointer overflow-hidden rounded-[20px] border border-line">
            <div className="pointer-events-none absolute inset-0"><MapView preview uni={uni} km={km} listings={results} /></div>
            <span className="absolute inset-0 z-[500] grid place-items-center">
              <span className="flex items-center gap-2 rounded-full bg-iris-900 px-4 py-2.5 text-[15px] font-semibold text-white shadow-float"><MapIcon size={17} /> Show on map</span>
            </span>
          </button>
          <div className="rounded-[20px] border border-line bg-white px-5">
            <div className="flex items-center justify-between pt-4">
              <h3 className="flex items-center gap-2 text-lg font-bold"><SlidersHorizontal size={18} /> Filters</h3>
              {chips.length > 0 && <button className="cursor-pointer text-sm font-medium text-iris-600 hover:underline" onClick={() => update(EMPTY_FILTERS)}>Clear all</button>}
            </div>
            <FilterPanel value={filters} onChange={update} counts={counts} />
          </div>
        </aside>

        <section className="min-w-0">
          <h1 className="text-2xl sm:text-[28px]">{results.length} places within {km} km of {uni.name}</h1>
          <p className="mt-1 text-ink-600">Prices are per person, per month · Sorted by {SORTS[sort].toLowerCase()}</p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setDrawer(true)}><SlidersHorizontal size={16} /> Filters{chips.length > 0 && ` · ${chips.length}`}</Button>
            <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setShowMap(true)}><MapIcon size={16} /> Map</Button>
            <div className="hidden flex-1 flex-wrap gap-2 lg:flex">{chips.map((c) => <RemovableChip key={c.label} onRemove={c.remove}>{c.label}</RemovableChip>)}</div>
            <div className="ml-auto flex items-center gap-2">
              <label className="relative">
                <select className="cursor-pointer appearance-none rounded-full border border-line bg-white py-2 pl-4 pr-9 text-sm font-medium outline-none focus:border-iris-600" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>Sort: {v}</option>)}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-600" />
              </label>
              <div className="hidden rounded-full border border-line bg-white p-1 sm:flex">
                {(['grid', 'list'] as const).map((v) => (
                  <button key={v} aria-label={`${v} view`} onClick={() => setView(v)} className={cx('cursor-pointer rounded-full px-2.5 py-1.5', view === v ? 'bg-iris-900 text-white' : 'text-ink-600 hover:text-iris-700')}>
                    {v === 'grid' ? <LayoutGrid size={16} /> : <List size={16} />}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {chips.length > 0 && <div className="mt-3 flex flex-wrap gap-2 lg:hidden">{chips.map((c) => <RemovableChip key={c.label} onRemove={c.remove}>{c.label}</RemovableChip>)}</div>}

          <div className="mt-6">
            {shown.length === 0 ? (
              <EmptyState icon={SearchX} title="No places match your search" text="Try a bigger distance, a wider budget or fewer filters." action={<Button onClick={() => update(EMPTY_FILTERS)}>Clear filters</Button>} />
            ) : (
              <div className={cx('grid gap-5 lg:gap-6', view === 'grid' ? 'sm:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1')}>
                {shown.map((l) => <ListingCard key={l.id} listing={l} uniShort={uni.short} variant={view} />)}
              </div>
            )}
          </div>

          {pages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => (
                <button key={i} onClick={() => { setPage(i + 1); scrollTo({ top: 0, behavior: 'smooth' }) }}
                  className={cx('size-10 cursor-pointer rounded-xl text-[15px] font-semibold', page === i + 1 ? 'bg-iris-900 text-white' : 'border border-line bg-white hover:border-iris-300')}>{i + 1}</button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Mobile filter sheet */}
      {drawer && (
        <div className="fixed inset-0 z-[1600] flex flex-col bg-white lg:hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-4">
            <h3 className="text-lg font-bold">Filters</h3>
            <button onClick={() => setDrawer(false)} aria-label="Close" className="cursor-pointer"><X /></button>
          </div>
          <div className="flex-1 overflow-auto px-4"><FilterPanel value={filters} onChange={update} counts={counts} /></div>
          <div className="flex gap-2 border-t border-line p-4">
            <Button variant="outline" className="flex-1" onClick={() => update(EMPTY_FILTERS)}>Clear all</Button>
            <Button className="flex-1" onClick={() => setDrawer(false)}>Show {results.length} places</Button>
          </div>
        </div>
      )}

      {/* Full-screen map view */}
      {showMap && (
        <div className="fixed inset-0 z-[1600] flex flex-col bg-sand">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-3 lg:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <p className="truncate font-semibold">{results.length} places · {km} km around {uni.short}</p>
              <div className="hidden gap-2 xl:flex">{chips.slice(0, 4).map((c) => <RemovableChip key={c.label} onRemove={c.remove}>{c.label}</RemovableChip>)}</div>
              <Button variant="outline" size="sm" onClick={() => setDrawer(true)} className="hidden sm:inline-flex lg:hidden"><SlidersHorizontal size={15} /> Filters</Button>
            </div>
            <Button variant="dark" size="sm" onClick={() => setShowMap(false)}><X size={16} /> <span className="hidden sm:inline">Close map</span></Button>
          </div>
          <div className="relative flex min-h-0 flex-1">
            <div className="hidden w-[420px] shrink-0 space-y-3 overflow-auto p-4 md:block">
              {results.map((l) => <ListingCard key={l.id} listing={l} uniShort={uni.short} variant="compact" active={l.id === activeId} onHover={setActiveId} />)}
            </div>
            <div className="flex-1"><MapView uni={uni} km={km} listings={results} activeId={activeId} onSelect={setActiveId} /></div>
            {/* Mobile carousel */}
            <div className="absolute inset-x-0 bottom-3 z-[500] flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:hidden">
              {results.map((l) => <div key={l.id} className="w-[85%] shrink-0 snap-center"><ListingCard listing={l} uniShort={uni.short} variant="compact" active={l.id === activeId} /></div>)}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}