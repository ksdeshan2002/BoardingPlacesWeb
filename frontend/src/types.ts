export type PropertyType = 'annex' | 'single' | 'shared' | 'hostel' | 'house'
export type Gender = 'girls' | 'boys' | 'mixed'

export interface University {
  id: string
  name: string
  short: string
  city: string
  lat: number
  lng: number
}

export interface RoomType {
  name: string
  price: number // LKR per month, per person
  capacity: number // persons per room
  available: number // beds available
  attachedBath: boolean
  ac: boolean
}

export interface Review {
  author: string
  date: string
  rating: number
  text: string
  scores: { cleanliness: number; safety: number; owner: number; value: number; location: number }
}

export interface Listing {
  id: string
  title: string
  type: PropertyType
  gender: Gender
  area: string
  lat: number
  lng: number
  photos: string[]
  description: string
  rooms: RoomType[]
  facilities: string[]
  safety: string[]
  rules: { gateClose: string; visitors: string; cooking: boolean; keyMoney: number }
  billsIncluded: boolean
  availableFrom: string
  createdAt: string
  owner: { name: string; verified: boolean; phone: string; since: string }
  rating: number
  reviews: Review[]
}
