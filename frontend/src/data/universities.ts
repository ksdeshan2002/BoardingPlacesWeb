import type { University } from '../types'

export const UNIVERSITIES: University[] = [
  { id: 'uoc', name: 'University of Colombo', short: 'UOC', city: 'Colombo 03', lat: 6.9022, lng: 79.8612 },
  { id: 'uom', name: 'University of Moratuwa', short: 'UOM', city: 'Moratuwa', lat: 6.7951, lng: 79.9009 },
  { id: 'pdn', name: 'University of Peradeniya', short: 'UOP', city: 'Peradeniya', lat: 7.2546, lng: 80.5974 },
  { id: 'sjp', name: 'University of Sri Jayewardenepura', short: 'USJ', city: 'Nugegoda', lat: 6.8528, lng: 79.9036 },
  { id: 'kln', name: 'University of Kelaniya', short: 'UOK', city: 'Kelaniya', lat: 6.9734, lng: 79.9156 },
  { id: 'sliit', name: 'SLIIT', short: 'SLIIT', city: 'Malabe', lat: 6.9147, lng: 79.9729 },
]

export const uniById = (id?: string | null) => UNIVERSITIES.find((u) => u.id === id)
