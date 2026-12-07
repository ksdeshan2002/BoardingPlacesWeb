import type { Gender, Listing, PropertyType } from '../types'

/** Distance in km between two coordinates (haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export const lkr = (n: number) => 'LKR ' + n.toLocaleString('en-LK')
export const minPrice = (l: Listing) => Math.min(...l.rooms.map((r) => r.price))
export const bedsLeft = (l: Listing) => l.rooms.reduce((s, r) => s + r.available, 0)

export const TYPE_LABEL: Record<PropertyType, string> = {
  annex: 'Annex',
  single: 'Single room',
  shared: 'Shared room',
  hostel: 'Hostel',
  house: 'Full house',
}

export const GENDER_LABEL: Record<Gender, string> = { girls: 'Girls only', boys: 'Boys only', mixed: 'Mixed' }

export const FACILITIES = ['Wi-Fi', 'Attached bathroom', 'AC', 'Kitchen', 'Laundry', 'Parking', 'Meals', 'Study area', 'Hot water', 'Furnished']
export const SAFETY = ['CCTV', 'Warden on site', 'Owner lives on site', 'Gated', 'Security guard']

/** Walking minutes at ~5 km/h. */
export const walkMin = (km: number) => Math.max(1, Math.round(km * 12))
