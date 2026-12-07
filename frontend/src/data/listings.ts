// Mock data generator — replaced by the API later.
import type { Gender, Listing, PropertyType, Review, RoomType } from '../types'
import { FACILITIES, SAFETY } from '../lib/utils'
import { UNIVERSITIES } from './universities'

let seed = 42
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)]
const some = <T,>(arr: T[], p: number) => arr.filter(() => rand() < p)
const round500 = (n: number) => Math.round(n / 500) * 500

const AREAS: Record<string, string[]> = {
  uoc: ['Bambalapitiya', 'Wellawatte', 'Kollupitiya', 'Borella'],
  uom: ['Katubedda', 'Rawathawatte', 'Soysapura', 'Angulana'],
  pdn: ['Peradeniya', 'Gannoruwa', 'Kiribathkumbura', 'Getambe'],
  sjp: ['Gangodawila', 'Nugegoda', 'Pagoda', 'Udahamulla'],
  kln: ['Dalugama', 'Kiribathgoda', 'Wedamulla', 'Thorana Junction'],
  sliit: ['Malabe', 'Kaduwela', 'Pittugala', 'Thalangama'],
}
const NAMES = ['Green Nest', 'Lotus', 'Sunrise', 'Blue Haven', 'Comfort', 'Palm Grove', 'Lakeview', 'Hill Top', 'Serene', 'Study Nest']
const SUFFIX: Record<PropertyType, string> = { annex: 'Annex', single: 'Room', shared: 'Shared Room', hostel: 'Hostel', house: 'House' }
const AUTHORS = ['Nethmi P.', 'Kavindu R.', 'Sachini D.', 'Tharindu M.', 'Ishara W.', 'Dulani S.', 'Ruwan K.']
const REVIEW_TEXT = [
  'Very clean and quiet place. Owner is helpful and the walk to campus is short.',
  'Safe area and the gate is locked at night. Wi-Fi could be faster.',
  'Good value for the price. Kitchen is shared but well maintained.',
  'Parents felt comfortable after visiting. Warden is strict but kind.',
  'Rooms are a bit small but bathrooms are always clean.',
]

function makeRooms(type: PropertyType, base: number): RoomType[] {
  if (type === 'hostel')
    return [
      { name: 'Single room', price: base, capacity: 1, available: 1 + Math.floor(rand() * 3), attachedBath: false, ac: false },
      { name: 'Single room + attached bathroom', price: round500(base * 1.35), capacity: 1, available: Math.floor(rand() * 3), attachedBath: true, ac: false },
      { name: 'Double sharing', price: round500(base * 0.7), capacity: 2, available: 2 + Math.floor(rand() * 4), attachedBath: false, ac: false },
      { name: 'AC single + attached bathroom', price: round500(base * 1.8), capacity: 1, available: Math.floor(rand() * 2), attachedBath: true, ac: true },
    ]
  const capacity = type === 'shared' ? 2 : type === 'house' ? 4 : type === 'annex' ? 2 : 1
  return [{ name: type === 'annex' ? 'Full annex' : type === 'house' ? 'Full house (per person)' : 'Room', price: base, capacity, available: 1 + Math.floor(rand() * capacity), attachedBath: type !== 'shared' && rand() > 0.4, ac: rand() > 0.75 }]
}

function makeReviews(): Review[] {
  return Array.from({ length: 2 + Math.floor(rand() * 5) }, (_, i) => {
    const s = () => 3 + Math.round(rand() * 2)
    const scores = { cleanliness: s(), safety: s(), owner: s(), value: s(), location: s() }
    const rating = +(Object.values(scores).reduce((a, b) => a + b) / 5).toFixed(1)
    return { author: pick(AUTHORS), date: `2026-${String(1 + ((i * 3) % 11)).padStart(2, '0')}-1${i % 9}`, rating, text: pick(REVIEW_TEXT), scores }
  })
}

const LOCAL: Record<PropertyType, string[]> = {
  annex: ['/img/annex1.jpg', '/img/annex1.jpg'],
  single: ['/img/room1.jpg', '/img/room1.jpg'],
  shared: ['/img/shared1.jpg', '/img/shared1.jpg'],
  hostel: ['/img/shared1.jpg', '/img/room1.jpg'],
  house: ['/img/annex1.jpg', '/img/annex1.jpg'],
}

const TYPES: PropertyType[] = ['annex', 'single', 'shared', 'hostel', 'house', 'single', 'hostel']
const GENDERS: Gender[] = ['girls', 'boys', 'mixed', 'girls']

export const LISTINGS: Listing[] = UNIVERSITIES.flatMap((u, ui) =>
  Array.from({ length: 6 }, (_, i) => {
    const type = pick(TYPES)
    const base = round500(9000 + rand() * 16000)
    const reviews = makeReviews()
    const photoIdx = ui * 6 + i
    return {
      id: `${u.id}-${i + 1}`,
      title: `${pick(NAMES)} ${SUFFIX[type]}`,
      type,
      gender: pick(GENDERS),
      area: pick(AREAS[u.id]),
      lat: u.lat + (rand() - 0.5) * 0.06,
      lng: u.lng + (rand() - 0.5) * 0.06,
      photos: [LOCAL[type][i % 2], ...[1, 2, 3, 4].map((k) => `https://picsum.photos/seed/bodim${photoIdx}-${k}/800/560`)],
      description:
        'A calm and well-kept boarding place close to campus, bus routes and shops. Suitable for students who want a quiet study environment. Rooms are cleaned weekly and the owner family lives nearby.',
      rooms: makeRooms(type, base),
      facilities: ['Wi-Fi', ...some(FACILITIES.slice(1), 0.5)],
      safety: some(SAFETY, 0.55),
      rules: { gateClose: pick(['9.00 PM', '10.00 PM', '10.30 PM', 'No curfew']), visitors: pick(['Not allowed inside rooms', 'Allowed until 6 PM', 'Parents only']), cooking: rand() > 0.4, keyMoney: pick([0, 1, 2]) },
      billsIncluded: rand() > 0.5,
      availableFrom: `2027-0${1 + Math.floor(rand() * 4)}-01`,
      createdAt: `2026-1${Math.floor(rand() * 2)}-${String(1 + Math.floor(rand() * 28)).padStart(2, '0')}`,
      owner: { name: pick(['Mrs. Perera', 'Mr. Silva', 'Mrs. Fernando', 'Mr. Jayasinghe', 'Mrs. Bandara']), verified: rand() > 0.25, phone: '07' + Math.floor(10000000 + rand() * 89999999), since: `202${3 + Math.floor(rand() * 3)}` },
      rating: +(reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1),
      reviews,
    } satisfies Listing
  }),
)
