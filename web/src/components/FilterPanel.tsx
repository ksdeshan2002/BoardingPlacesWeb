import type { Gender, PropertyType } from '../types'
import { FACILITIES, GENDER_LABEL, SAFETY, TYPE_LABEL } from '../lib/utils'
import { Checkbox, Chip } from './ui'

export interface Filters {
  gender: Gender[]
  types: PropertyType[]
  facilities: string[]
  safety: string[]
  minRating: number
  verifiedOnly: boolean
  billsIncluded: boolean
  availableNow: boolean
}
export const EMPTY_FILTERS: Filters = { gender: [], types: [], facilities: [], safety: [], minRating: 0, verifiedOnly: false, billsIncluded: false, availableNow: false }

/** Flat list of active filters as {label, remove()} for chips. */
export function activeFilters(f: Filters, set: (f: Filters) => void) {
  const out: { label: string; remove: () => void }[] = []
  f.gender.forEach((g) => out.push({ label: GENDER_LABEL[g], remove: () => set({ ...f, gender: f.gender.filter((x) => x !== g) }) }))
  f.types.forEach((t) => out.push({ label: TYPE_LABEL[t], remove: () => set({ ...f, types: f.types.filter((x) => x !== t) }) }))
  ;[...f.facilities, ...f.safety].forEach((x) => out.push({ label: x, remove: () => set({ ...f, facilities: f.facilities.filter((y) => y !== x), safety: f.safety.filter((y) => y !== x) }) }))
  if (f.minRating) out.push({ label: `${f.minRating}+ rating`, remove: () => set({ ...f, minRating: 0 }) })
  if (f.verifiedOnly) out.push({ label: 'Verified owners', remove: () => set({ ...f, verifiedOnly: false }) })
  if (f.billsIncluded) out.push({ label: 'Bills included', remove: () => set({ ...f, billsIncluded: false }) })
  if (f.availableNow) out.push({ label: 'Available soon', remove: () => set({ ...f, availableNow: false }) })
  return out
}

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

function Section({ title, children, wrap }: { title: string; children: React.ReactNode; wrap?: boolean }) {
  return (
    <section className="border-b border-line py-5 last:border-0">
      <h4 className="mb-3 text-[15px] font-semibold">{title}</h4>
      <div className={wrap ? 'flex flex-wrap gap-2' : 'space-y-3'}>{children}</div>
    </section>
  )
}

export default function FilterPanel({ value: f, onChange, counts }: { value: Filters; onChange: (f: Filters) => void; counts?: (key: string) => number }) {
  const set = (patch: Partial<Filters>) => onChange({ ...f, ...patch })
  return (
    <div>
      <Section title="Who is it for?" wrap>
        {(Object.keys(GENDER_LABEL) as Gender[]).map((g) => <Chip key={g} active={f.gender.includes(g)} onClick={() => set({ gender: toggle(f.gender, g) })}>{GENDER_LABEL[g]}</Chip>)}
      </Section>
      <Section title="Property type" wrap>
        {(Object.keys(TYPE_LABEL) as PropertyType[]).map((t) => <Chip key={t} active={f.types.includes(t)} onClick={() => set({ types: toggle(f.types, t) })}>{TYPE_LABEL[t]}</Chip>)}
      </Section>
      <Section title="Facilities">
        {FACILITIES.map((x) => <Checkbox key={x} label={x} count={counts?.(x)} checked={f.facilities.includes(x)} onChange={() => set({ facilities: toggle(f.facilities, x) })} />)}
      </Section>
      <Section title="Safety">
        {SAFETY.map((x) => <Checkbox key={x} label={x} count={counts?.(x)} checked={f.safety.includes(x)} onChange={() => set({ safety: toggle(f.safety, x) })} />)}
      </Section>
      <Section title="Student rating" wrap>
        {[0, 3.5, 4, 4.5].map((r) => <Chip key={r} active={f.minRating === r} onClick={() => set({ minRating: r })}>{r ? `${r}+` : 'Any'}</Chip>)}
      </Section>
      <Section title="More">
        <Checkbox label="Verified owners only" checked={f.verifiedOnly} onChange={() => set({ verifiedOnly: !f.verifiedOnly })} />
        <Checkbox label="Bills included" checked={f.billsIncluded} onChange={() => set({ billsIncluded: !f.billsIncluded })} />
        <Checkbox label="Available within a month" checked={f.availableNow} onChange={() => set({ availableNow: !f.availableNow })} />
      </Section>
    </div>
  )
}
