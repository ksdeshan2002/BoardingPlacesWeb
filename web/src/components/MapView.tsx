import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import type { Listing, University } from '../types'
import { lkr, minPrice, walkMin } from '../lib/utils'
import { GenderBadge, Rating, VerifiedBadge } from './ui'

const uniIcon = L.divIcon({
  html: '<span class="uni-pin"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/></svg></span>',
  className: '',
})
const priceIcon = (price: number, active: boolean) =>
  L.divIcon({ html: `<span class="price-pin ${active ? 'active' : ''}">LKR ${+(price / 1000).toFixed(1)}k</span>`, className: '' })

/** Fits the map to the search radius whenever it changes. */
function FitRadius({ uni, km }: { uni: University; km: number }) {
  const map = useMap()
  useEffect(() => {
    const fit = () => { map.invalidateSize(); map.fitBounds(L.latLng(uni.lat, uni.lng).toBounds(km * 2000), { padding: [20, 20] }) }
    fit()
    const t = setTimeout(fit, 200)
    return () => clearTimeout(t)
  }, [map, uni, km])
  return null
}

interface Props {
  uni: University
  km: number
  listings: (Listing & { distance?: number })[]
  activeId?: string | null
  onSelect?: (id: string) => void
  className?: string
  preview?: boolean
}

export default function MapView({ uni, km, listings, activeId, onSelect, className, preview }: Props) {
  return (
    <MapContainer center={[uni.lat, uni.lng]} zoom={14} scrollWheelZoom={!preview} zoomControl={!preview} attributionControl={!preview} className={className ?? 'size-full'}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FitRadius uni={uni} km={km} />
      <Circle center={[uni.lat, uni.lng]} radius={km * 1000} pathOptions={{ color: '#5246e8', fillColor: '#6a5cff', fillOpacity: 0.08, weight: 2, dashArray: '8 6' }} />
      <Marker position={[uni.lat, uni.lng]} icon={uniIcon}>
        <Popup><p className="!m-0 px-4 py-2.5 font-semibold">{uni.name}</p></Popup>
      </Marker>
      {listings.map((l) => (
        <Marker
          key={l.id}
          position={[l.lat, l.lng]}
          icon={priceIcon(minPrice(l), l.id === activeId)}
          zIndexOffset={l.id === activeId ? 1000 : 0}
          eventHandlers={{ click: () => onSelect?.(l.id) }}
        >
          <Popup minWidth={260} maxWidth={260}>
            <Link to={`/listing/${l.id}`} className="block w-[260px] !text-ink-900 no-underline">
              <img src={l.photos[0]} alt="" className="h-32 w-full object-cover" />
              <div className="space-y-1.5 p-3.5">
                <div className="flex justify-between gap-2"><b className="text-[15px]">{l.title}</b><Rating value={l.rating} /></div>
                {l.distance !== undefined && <p className="!m-0 text-xs text-ink-600">{walkMin(l.distance)} min walk · {l.distance.toFixed(1)} km to {uni.short}</p>}
                <div className="flex gap-1"><GenderBadge gender={l.gender} />{l.owner.verified && <VerifiedBadge />}</div>
                <div className="flex items-center justify-between pt-1">
                  <b className="text-[15px] text-iris-700">{lkr(minPrice(l))}<span className="text-xs font-medium text-ink-400"> /mo</span></b>
                  <span className="rounded-full bg-iris-600 px-3 py-1.5 text-xs font-semibold text-white">View →</span>
                </div>
              </div>
            </Link>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
