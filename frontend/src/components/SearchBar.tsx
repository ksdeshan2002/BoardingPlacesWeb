import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { GraduationCap, MapPin, Search, Wallet, type LucideIcon } from 'lucide-react'
import { UNIVERSITIES } from '../data/universities'
import { cx } from './ui'

export interface SearchValues { uni: string; km: number; min: string; max: string }
export const DISTANCES = [1, 2, 5, 10]

export function toQuery(v: SearchValues) {
  const q = new URLSearchParams({ uni: v.uni, km: String(v.km) })
  if (v.min) q.set('min', v.min)
  if (v.max) q.set('max', v.max)
  return q.toString()
}

function Segment({ icon: Icon, label, children, className }: { icon: LucideIcon; label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx('relative flex items-center gap-3 px-3 py-2.5 md:px-5', className)}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-iris-50 text-iris-600"><Icon size={20} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">{label}</p>
        {children}
      </div>
    </div>
  )
}
const bare = 'w-full bg-transparent text-[15px] font-semibold text-ink-900 outline-none placeholder:font-medium placeholder:text-ink-400'

export function UniversityPicker({ value, onChange, placeholder = 'Select your campus', id }: { value: string; onChange: (id: string) => void; placeholder?: string; id?: string }) {
  const [text, setText] = useState(UNIVERSITIES.find((u) => u.id === value)?.name ?? '')
  const [open, setOpen] = useState(false)
  const matches = UNIVERSITIES.filter((u) => (u.name + u.short + u.city).toLowerCase().includes(text.toLowerCase()))
  return (
    <>
      <input id={id} className={bare} placeholder={placeholder} autoComplete="off" value={text} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onChange={(e) => { setText(e.target.value); setOpen(true) }} />
      {open && (
        <ul className="absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-auto rounded-2xl bg-white p-1.5 shadow-float ring-1 ring-line">
          {matches.length === 0 && <li className="px-3 py-2 text-sm text-ink-400">No university found</li>}
          {matches.map((u) => (
            <li key={u.id}>
              <button type="button" onMouseDown={() => { onChange(u.id); setText(u.name); setOpen(false) }} className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-iris-50">
                <GraduationCap size={18} className="text-iris-600" />
                <span className="text-sm"><b className="font-semibold">{u.name}</b><span className="block text-xs text-ink-400">{u.city}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default function SearchBar({ initial, compact }: { initial?: Partial<SearchValues>; compact?: boolean }) {
  const nav = useNavigate()
  const [v, setV] = useState<SearchValues>({ uni: '', km: 2, min: '', max: '', ...initial })
  const [error, setError] = useState(false)
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!v.uni) return setError(true)
    nav(`/search?${toQuery(v)}`)
  }
  return (
    <form onSubmit={submit} className={cx('grid gap-1 rounded-3xl bg-white p-2 md:grid-cols-[1.5fr_auto_1fr_auto_1.2fr_auto] md:items-center', compact ? 'shadow-card ring-1 ring-line' : 'shadow-float')}>
      <Segment icon={GraduationCap} label="University">
        <UniversityPicker key={initial?.uni} value={v.uni} onChange={(uni) => { setV({ ...v, uni }); setError(false) }} />
        {error && <p className="text-xs font-medium text-danger">Please choose a university</p>}
      </Segment>
      <span className="mx-3 h-px bg-line md:mx-0 md:h-10 md:w-px" />
      <Segment icon={MapPin} label="Distance">
        <select className={cx(bare, 'cursor-pointer')} value={v.km} onChange={(e) => setV({ ...v, km: +e.target.value })}>
          {DISTANCES.map((d) => <option key={d} value={d}>Within {d} km</option>)}
        </select>
      </Segment>
      <span className="mx-3 h-px bg-line md:mx-0 md:h-10 md:w-px" />
      <Segment icon={Wallet} label="Monthly budget (LKR)">
        <div className="flex items-center gap-1">
          <input className={bare} type="number" min={0} step={500} placeholder="Min" value={v.min} onChange={(e) => setV({ ...v, min: e.target.value })} />
          <span className="text-ink-400">–</span>
          <input className={bare} type="number" min={0} step={500} placeholder="Max" value={v.max} onChange={(e) => setV({ ...v, max: e.target.value })} />
        </div>
      </Segment>
      <button type="submit" className="m-1 flex cursor-pointer items-center justify-center gap-2 rounded-[18px] bg-coral-500 px-7 py-4 font-semibold text-white transition hover:bg-coral-600">
        <Search size={20} /> Search
      </button>
    </form>
  )
}