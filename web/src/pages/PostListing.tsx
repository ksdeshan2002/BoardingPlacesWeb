import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, Marker, TileLayer, Circle, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { Bath, BedDouble, Building, Building2, CheckCircle2, DoorOpen, Footprints, Home, Lightbulb, MapPin, Plus, Snowflake, Trash2, Users, type LucideIcon } from 'lucide-react'
import type { Gender, PropertyType } from '../types'
import { UNIVERSITIES } from '../data/universities'
import { FACILITIES, GENDER_LABEL, SAFETY, TYPE_LABEL, distanceKm, lkr, walkMin } from '../lib/utils'
import { FocusShell, PhotoGrid } from '../components/Upload'
import { Badge, Button, Card, Checkbox, Chip, Field, GenderBadge, SelectField, Stepper, TextArea, Toggle, cx } from '../components/ui'

const STEPS = ['Property type', 'Basic info', 'Location', 'Rooms & prices', 'Facilities & rules', 'Photos', 'Preview']
const TYPE_INFO: Record<PropertyType, { icon: LucideIcon; d: string }> = {
  annex: { icon: Home, d: 'Separate unit with its own entrance' },
  single: { icon: DoorOpen, d: 'One private room in a house' },
  shared: { icon: BedDouble, d: 'A room shared by 2–4 students' },
  hostel: { icon: Building2, d: 'Many rooms, several room types' },
  house: { icon: Building, d: 'Whole house for a group' },
}
const TIPS = [
  'Choose “Hostel” if you have different kinds of rooms — you can add each type with its own price.',
  'Mention the walk to campus, nearby bus halts and shops. Parents read descriptions carefully.',
  'Drop the pin on your gate. Students only see an approximate area until they contact you.',
  'Add every room type separately. Mark a type as full instead of deleting it.',
  'Clear rules (gate time, visitors) reduce awkward questions and attract the right tenants.',
  'Bright, landscape photos of the room, bathroom, kitchen and entrance get 3× more enquiries.',
  'Your listing is reviewed within 24 hours. You can edit it any time from your dashboard.',
]
interface Room { name: string; capacity: number; available: number; price: string; attachedBath: boolean; ac: boolean }
const newRoom = (name = 'Single room'): Room => ({ name, capacity: 1, available: 1, price: '', attachedBath: false, ac: false })
const pinIcon = L.divIcon({ html: '<span class="uni-pin" style="background:#ff6b45"></span>', className: '' })

function PinPicker({ pos, setPos }: { pos: [number, number] | null; setPos: (p: [number, number]) => void }) {
  useMapEvents({ click: (e) => setPos([e.latlng.lat, e.latlng.lng]) })
  return pos ? <Marker position={pos} icon={pinIcon} draggable eventHandlers={{ dragend: (e) => { const ll = (e.target as L.Marker).getLatLng(); setPos([ll.lat, ll.lng]) } }} /> : null
}

export default function PostListing() {
  const [step, setStep] = useState(0)
  const [done, setDone] = useState(false)
  const [type, setType] = useState<PropertyType>('hostel')
  const [gender, setGender] = useState<Gender>('girls')
  const [title, setTitle] = useState('Lotus Girls Hostel')
  const [desc, setDesc] = useState('')
  const [bills, setBills] = useState(true)
  const [pos, setPos] = useState<[number, number] | null>([6.7975, 79.8985])
  const [rooms, setRooms] = useState<Room[]>([{ ...newRoom(), price: '16000', available: 3 }, { ...newRoom('Single + attached bathroom'), price: '21500', attachedBath: true }])
  const [facilities, setFacilities] = useState<string[]>(['Wi-Fi', 'Kitchen'])
  const [safety, setSafety] = useState<string[]>(['CCTV'])
  const [cooking, setCooking] = useState(true)
  const [photos, setPhotos] = useState<string[]>(['/img/room1.jpg', '/img/shared1.jpg', '/img/annex1.jpg'])
  const [confirm, setConfirm] = useState(false)

  const multi = type === 'hostel'
  const prices = rooms.map((r) => +r.price).filter(Boolean)
  const from = prices.length ? Math.min(...prices) : 0
  const near = pos ? UNIVERSITIES.map((u) => ({ u, d: distanceKm(u, { lat: pos[0], lng: pos[1] }) })).sort((a, b) => a.d - b.d).slice(0, 3) : []
  const toggleIn = (arr: string[], set: (a: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  const setRoom = (i: number, patch: Partial<Room>) => setRooms(rooms.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const valid = [true, title.trim().length > 4, !!pos, rooms.every((r) => r.name && +r.price > 0), true, photos.length > 0, confirm][step]

  if (done)
    return (
      <FocusShell right={<Link to="/owner"><Button variant="ghost">Go to dashboard</Button></Link>}>
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <CheckCircle2 size={64} className="mx-auto text-mint-600" />
          <h1 className="mt-5 text-3xl">Listing submitted!</h1>
          <p className="mt-2 text-ink-600">We’ll review <b>{title}</b> within 24 hours and notify you by SMS. It will appear in search near {near[0]?.u.name ?? 'your campus'}.</p>
          <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
            <Link to="/owner"><Button size="lg" className="w-full">Go to dashboard</Button></Link>
            <Button variant="outline" size="lg" onClick={() => { setDone(false); setStep(0) }}>Add another place</Button>
          </div>
        </div>
      </FocusShell>
    )

  const preview = (
    <div className="overflow-hidden rounded-[20px] border border-line bg-white shadow-card">
      <div className="relative aspect-[10/7] bg-sand-200">
        {photos[0] ? <img src={photos[0]} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-sm text-ink-400">Cover photo</span>}
        <span className="absolute bottom-3 left-3 rounded-xl bg-iris-900 px-3 py-1.5 text-sm font-bold text-white">{from ? lkr(from) : 'LKR —'} <span className="text-xs font-medium text-iris-300">/ month</span></span>
      </div>
      <div className="space-y-1.5 p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-coral-600">{TYPE_LABEL[type]}{multi && ` · ${rooms.length} room types`}</p>
        <p className="text-lg font-bold">{title || 'Your listing title'}</p>
        {near[0] && <p className="flex items-center gap-1.5 text-[13px] text-ink-600"><Footprints size={14} /> {walkMin(near[0].d)} min walk · {near[0].d.toFixed(1)} km to {near[0].u.short}</p>}
        <GenderBadge gender={gender} />
      </div>
    </div>
  )

  return (
    <FocusShell>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-6 pb-32 lg:grid-cols-[220px_1fr] xl:grid-cols-[240px_1fr_300px] lg:px-8 lg:py-10">
        <aside className="hidden lg:block"><div className="sticky top-24"><p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-ink-400">New listing</p><Stepper steps={STEPS} current={step} vertical /></div></aside>

        <main className="min-w-0">
          <div className="mb-5 lg:hidden"><Stepper steps={STEPS} current={step} /></div>
          <Card>
            {step === 0 && (
              <>
                <h1 className="text-2xl sm:text-3xl">What kind of place is it?</h1>
                <p className="mt-1 text-ink-600">This decides how students find it and how rooms are shown.</p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {(Object.keys(TYPE_INFO) as PropertyType[]).map((t) => {
                    const { icon: Icon, d } = TYPE_INFO[t]
                    return (
                      <button key={t} onClick={() => { setType(t); if (t !== 'hostel') setRooms(rooms.slice(0, 1)) }} className={cx('flex cursor-pointer items-start gap-4 rounded-3xl border-[1.5px] p-5 text-left transition', type === t ? 'border-iris-600 bg-iris-50' : 'border-line hover:border-iris-300')}>
                        <span className={cx('grid size-12 shrink-0 place-items-center rounded-2xl', type === t ? 'bg-iris-600 text-white' : 'bg-sand-200 text-ink-600')}><Icon size={24} /></span>
                        <span><b className="text-[17px]">{TYPE_LABEL[t]}</b><span className="mt-0.5 block text-sm text-ink-600">{d}</span></span>
                      </button>
                    )
                  })}
                </div>
                <h2 className="mt-8 text-lg">Who can stay?</h2>
                <div className="mt-3 flex flex-wrap gap-2">{(Object.keys(GENDER_LABEL) as Gender[]).map((g) => <Chip key={g} active={gender === g} onClick={() => setGender(g)}>{GENDER_LABEL[g]}</Chip>)}</div>
              </>
            )}

            {step === 1 && (
              <>
                <h1 className="text-2xl sm:text-3xl">Basic information</h1>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Field className="sm:col-span-2" label="Listing title" value={title} onChange={(e) => setTitle(e.target.value)} help="e.g. “Quiet single room near UoM main gate”" maxLength={60} />
                  <TextArea className="sm:col-span-2" label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe the place, the neighbourhood, who lives there and what is close by…" help={`${desc.length}/1000 · at least 80 characters recommended`} maxLength={1000} />
                  <Field label="Available from" type="date" defaultValue="2027-01-01" />
                  <SelectField label="Key money / advance" defaultValue="1">
                    <option value="0">No key money</option><option value="1">1 month</option><option value="2">2 months</option><option value="3">3 months</option>
                  </SelectField>
                  <SelectField label="Minimum stay" defaultValue="6">
                    <option value="1">1 month</option><option value="6">6 months</option><option value="12">1 year</option>
                  </SelectField>
                  <div className="flex items-end pb-3"><Toggle on={bills} onChange={() => setBills(!bills)} label={<span className="text-sm font-medium">Electricity & water included</span>} /></div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h1 className="text-2xl sm:text-3xl">Where is it?</h1>
                <p className="mt-1 text-ink-600">Tap the map to drop a pin on your gate. Drag it to adjust.</p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Field className="sm:col-span-2" label="Street address" icon={MapPin} defaultValue="42/1, Temple Road" help="Only shown to students after they contact you" />
                  <Field label="Area / town" defaultValue="Katubedda" />
                  <SelectField label="District" defaultValue="Colombo"><option>Colombo</option><option>Gampaha</option><option>Kandy</option><option>Kalutara</option></SelectField>
                </div>
                <div className="mt-4 h-80 overflow-hidden rounded-[20px] border border-line">
                  <MapContainer center={pos ?? [6.7951, 79.9009]} zoom={14} className="size-full">
                    <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    {UNIVERSITIES.map((u) => <Circle key={u.id} center={[u.lat, u.lng]} radius={120} pathOptions={{ color: '#5246e8', fillOpacity: 0.6 }} />)}
                    <PinPicker pos={pos} setPos={setPos} />
                  </MapContainer>
                </div>
                {near.length > 0 && (
                  <div className="mt-4 grid gap-2 sm:grid-cols-3">
                    {near.map(({ u, d }) => (
                      <div key={u.id} className="rounded-2xl bg-sand p-3"><p className="truncate text-sm font-semibold">{u.name}</p><p className="text-xs text-ink-600">{walkMin(d)} min walk · {d.toFixed(1)} km</p></div>
                    ))}
                  </div>
                )}
              </>
            )}

            {step === 3 && (
              <>
                <h1 className="text-2xl sm:text-3xl">Rooms & prices</h1>
                <p className="mt-1 text-ink-600">{multi ? 'Add each type of room in your hostel. Students see them as a price list.' : 'Tell students what they get and how much it costs.'}</p>
                <div className="mt-6 space-y-4">
                  {rooms.map((r, i) => (
                    <div key={i} className="rounded-3xl border border-line bg-sand p-4 sm:p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <Badge tone="iris">Room type {i + 1}</Badge>
                        {multi && rooms.length > 1 && <button onClick={() => setRooms(rooms.filter((_, j) => j !== i))} className="flex cursor-pointer items-center gap-1 text-sm font-medium text-danger"><Trash2 size={15} /> Remove</button>}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <Field className="sm:col-span-2" label="Room name" value={r.name} onChange={(e) => setRoom(i, { name: e.target.value })} />
                        <Field label="Price / person / month" type="number" placeholder="LKR" value={r.price} onChange={(e) => setRoom(i, { price: e.target.value })} />
                        <SelectField label="Sleeps" value={r.capacity} onChange={(e) => setRoom(i, { capacity: +e.target.value })}>{[1, 2, 3, 4, 6].map((n) => <option key={n} value={n}>{n} {n > 1 ? 'persons' : 'person'}</option>)}</SelectField>
                        <Field label="Beds available now" type="number" min={0} value={r.available} onChange={(e) => setRoom(i, { available: +e.target.value })} />
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Chip icon={Bath} active={r.attachedBath} onClick={() => setRoom(i, { attachedBath: !r.attachedBath })}>Attached bathroom</Chip>
                        <Chip icon={Snowflake} active={r.ac} onClick={() => setRoom(i, { ac: !r.ac })}>Air conditioned</Chip>
                        <Chip icon={BedDouble}>Furnished</Chip>
                        <Chip icon={Users}>Study table</Chip>
                      </div>
                    </div>
                  ))}
                  {multi && <button onClick={() => setRooms([...rooms, newRoom('')])} className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line py-5 font-semibold text-iris-600 hover:border-iris-300 hover:bg-iris-50"><Plus size={18} /> Add another room type</button>}
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h1 className="text-2xl sm:text-3xl">Facilities, rules & safety</h1>
                <h2 className="mt-6 text-lg">Facilities</h2>
                <div className="mt-3 flex flex-wrap gap-2">{FACILITIES.map((f) => <Chip key={f} active={facilities.includes(f)} onClick={() => toggleIn(facilities, setFacilities, f)}>{f}</Chip>)}</div>
                <h2 className="mt-8 text-lg">Safety <span className="text-sm font-medium text-ink-400">— parents look for this</span></h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">{SAFETY.map((s) => <Checkbox key={s} label={s} checked={safety.includes(s)} onChange={() => toggleIn(safety, setSafety, s)} />)}</div>
                <h2 className="mt-8 text-lg">House rules</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <SelectField label="Gate closes" defaultValue="10.00 PM">{['9.00 PM', '10.00 PM', '10.30 PM', '11.00 PM', 'No curfew'].map((t) => <option key={t}>{t}</option>)}</SelectField>
                  <SelectField label="Visitors" defaultValue="Parents only">{['Not allowed inside rooms', 'Allowed until 6 PM', 'Parents only', 'Allowed'].map((t) => <option key={t}>{t}</option>)}</SelectField>
                  <div className="sm:col-span-2"><Toggle on={cooking} onChange={() => setCooking(!cooking)} label={<span className="text-sm font-medium">Students can cook</span>} /></div>
                  <TextArea className="sm:col-span-2" label="Other rules (optional)" placeholder="e.g. No loud music after 10 PM, no smoking" />
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <h1 className="text-2xl sm:text-3xl">Add photos</h1>
                <p className="mt-1 text-ink-600">The first photo is your cover. Show the room, bathroom, kitchen, study area and entrance.</p>
                <div className="mt-6"><PhotoGrid photos={photos} setPhotos={setPhotos} /></div>
                {photos.length < 5 && <p className="mt-3 text-sm font-medium text-coral-600">Add {5 - photos.length} more photo{5 - photos.length > 1 ? 's' : ''} for the best results.</p>}
              </>
            )}

            {step === 6 && (
              <>
                <h1 className="text-2xl sm:text-3xl">Review & submit</h1>
                <div className="mt-6 grid gap-6 md:grid-cols-[1fr_260px]">
                  <dl className="divide-y divide-line text-sm">
                    {[
                      ['Type', `${TYPE_LABEL[type]} · ${GENDER_LABEL[gender]}`, 0],
                      ['Title', title, 1],
                      ['Location', near[0] ? `${walkMin(near[0].d)} min walk to ${near[0].u.name}` : 'Not set', 2],
                      ['Rooms', rooms.map((r) => `${r.name} — ${r.price ? lkr(+r.price) : '?'}`).join(' · '), 3],
                      ['Facilities', `${facilities.length} facilities · ${safety.length} safety features`, 4],
                      ['Photos', `${photos.length} photos`, 5],
                    ].map(([a, b, s]) => (
                      <div key={a as string} className="flex gap-4 py-3">
                        <dt className="w-24 shrink-0 text-ink-400">{a}</dt>
                        <dd className="flex-1 font-medium">{b}</dd>
                        <button onClick={() => setStep(s as number)} className="cursor-pointer font-semibold text-iris-600 hover:underline">Edit</button>
                      </div>
                    ))}
                  </dl>
                  <div className="xl:hidden">{preview}</div>
                </div>
                <div className="mt-6 rounded-2xl bg-sand p-4"><Checkbox checked={confirm} onChange={() => setConfirm(!confirm)} label="I confirm these details and photos are accurate and that I am allowed to rent this place." /></div>
              </>
            )}
          </Card>
        </main>

        <aside className="hidden xl:block">
          <div className="sticky top-24 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Live preview</p>
            {preview}
            <div className="flex gap-3 rounded-2xl bg-iris-50 p-4 text-sm text-iris-900"><Lightbulb size={20} className="shrink-0 text-iris-600" /> {TIPS[step]}</div>
          </div>
        </aside>
      </div>

      {/* Sticky footer nav */}
      <div className="fixed inset-x-0 bottom-0 z-[900] border-t border-line bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 lg:px-8">
          <Button variant="ghost" size="lg" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
          <span className="hidden text-sm text-ink-400 sm:block">Draft saved automatically</span>
          {step < STEPS.length - 1
            ? <Button size="lg" disabled={!valid} onClick={() => { setStep(step + 1); scrollTo({ top: 0 }) }}>Continue</Button>
            : <Button variant="accent" size="lg" disabled={!valid} onClick={() => setDone(true)}>Submit listing</Button>}
        </div>
      </div>
    </FocusShell>
  )
}
