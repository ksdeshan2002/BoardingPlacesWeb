import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { Check, ShieldCheck, Star, X, type LucideIcon } from 'lucide-react'
import type { Gender } from '../types'
import { GENDER_LABEL } from '../lib/utils'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- Buttons ---------- */
type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'dark' | 'white'
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-iris-600 text-white hover:bg-iris-700',
  accent: 'bg-coral-500 text-white hover:bg-coral-600',
  outline: 'border-[1.5px] border-iris-100 bg-white text-iris-700 hover:border-iris-300',
  ghost: 'text-ink-600 hover:bg-sand-200 hover:text-ink-900',
  dark: 'bg-iris-900 text-white hover:bg-iris-700',
  white: 'bg-white text-iris-900 hover:bg-iris-50',
}
export function Button({ variant = 'primary', size = 'md', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'px-3.5 py-2 text-sm', md: 'px-5 py-2.5 text-[15px]', lg: 'px-6 py-3.5 text-base' }
  return (
    <button
      className={cx('inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-50', sizes[size], VARIANTS[variant], className)}
      {...p}
    />
  )
}

/* ---------- Badges & rating ---------- */
const TONES = {
  neutral: 'bg-sand-200 text-ink-600',
  iris: 'bg-iris-50 text-iris-700',
  mint: 'bg-mint-50 text-mint-600',
  coral: 'bg-coral-100 text-coral-600',
  danger: 'bg-red-50 text-danger',
  girls: 'bg-pink-50 text-girls',
  boys: 'bg-blue-50 text-boys',
  mixed: 'bg-iris-50 text-iris-700',
}
export type Tone = keyof typeof TONES
export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold', TONES[tone], className)}>{children}</span>
}
export const GenderBadge = ({ gender }: { gender: Gender }) => <Badge tone={gender}>{GENDER_LABEL[gender]}</Badge>
export const VerifiedBadge = ({ label = 'Verified' }: { label?: string }) => (
  <Badge tone="mint"><ShieldCheck size={13} /> {label}</Badge>
)

export function Rating({ value, count, className }: { value: number; count?: number; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 text-sm', className)}>
      <Star size={14} className="fill-star text-star" />
      <b className="font-semibold">{value.toFixed(1)}</b>
      {count !== undefined && <span className="text-ink-400">({count})</span>}
    </span>
  )
}

export function Stars({ value, onChange, size = 22 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" disabled={!onChange} onClick={() => onChange?.(i)} className={onChange ? 'cursor-pointer' : ''} aria-label={`${i} stars`}>
          <Star size={size} className={i <= value ? 'fill-star text-star' : 'text-line'} />
        </button>
      ))}
    </span>
  )
}

/* ---------- Chips ---------- */
export function Chip({ active, onClick, children, icon: Icon }: { active?: boolean; onClick?: () => void; children: ReactNode; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition',
        active ? 'border-iris-900 bg-iris-900 text-white' : 'border-line bg-white text-ink-900 hover:border-iris-300',
      )}
    >
      {Icon && <Icon size={15} />}
      {children}
    </button>
  )
}

export function RemovableChip({ children, onRemove }: { children: ReactNode; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-iris-50 py-1.5 pl-3 pr-2 text-[13px] font-medium text-iris-700">
      {children}
      <button onClick={onRemove} className="cursor-pointer rounded-full p-0.5 hover:bg-iris-100" aria-label="Remove"><X size={13} /></button>
    </span>
  )
}

/* ---------- Form fields ---------- */
export const fieldBox =
  'w-full rounded-[14px] border-[1.5px] border-line bg-white px-4 py-3 text-[15px] text-ink-900 outline-none transition placeholder:text-ink-400 focus:border-iris-600 focus:ring-4 focus:ring-iris-600/15 disabled:bg-sand-200'

interface FieldProps { label?: string; help?: string; error?: string; icon?: LucideIcon; trailing?: ReactNode; className?: string }
function FieldWrap({ label, help, error, children, className }: FieldProps & { children: ReactNode }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="mb-1.5 block text-[13px] font-medium text-ink-900">{label}</span>}
      {children}
      {(error || help) && <span className={cx('mt-1.5 block text-xs font-medium', error ? 'text-danger' : 'text-ink-400')}>{error || help}</span>}
    </label>
  )
}
export function Field({ label, help, error, icon: Icon, trailing, className, ...p }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <FieldWrap label={label} help={help} error={error} className={className}>
      <span className="relative block">
        {Icon && <Icon size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />}
        <input className={cx(fieldBox, Icon && 'pl-11', !!trailing && 'pr-12', error && 'border-danger focus:border-danger focus:ring-danger/15')} {...p} />
        {trailing && <span className="absolute right-3 top-1/2 -translate-y-1/2">{trailing}</span>}
      </span>
    </FieldWrap>
  )
}
export function SelectField({ label, help, error, className, children, ...p }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <FieldWrap label={label} help={help} error={error} className={className}>
      <select className={cx(fieldBox, 'appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2718%27 height=%2718%27 fill=%27none%27 stroke=%27%238F8BA3%27 stroke-width=%272%27 viewBox=%270 0 24 24%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E")] bg-[right_14px_center] bg-no-repeat pr-10')} {...p}>
        {children}
      </select>
    </FieldWrap>
  )
}
export function TextArea({ label, help, className, ...p }: FieldProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <FieldWrap label={label} help={help} className={className}>
      <textarea className={cx(fieldBox, 'min-h-28 resize-y')} {...p} />
    </FieldWrap>
  )
}

export function Checkbox({ checked, onChange, label, count }: { checked: boolean; onChange: () => void; label: ReactNode; count?: number }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink-900">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span className={cx('grid size-5 shrink-0 place-items-center rounded-md border-[1.5px] transition peer-focus-visible:ring-4 peer-focus-visible:ring-iris-600/20', checked ? 'border-iris-600 bg-iris-600' : 'border-line bg-white')}>
        {checked && <Check size={14} className="text-white" strokeWidth={3} />}
      </span>
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-ink-400">{count}</span>}
    </label>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label?: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
      {label}
      <button type="button" role="switch" aria-checked={on} onClick={onChange} className={cx('relative h-[26px] w-11 shrink-0 cursor-pointer rounded-full transition', on ? 'bg-iris-600' : 'bg-line')}>
        <span className={cx('absolute top-[3px] size-5 rounded-full bg-white shadow transition-all', on ? 'left-[21px]' : 'left-[3px]')} />
      </button>
    </label>
  )
}

/* ---------- Surfaces ---------- */
export function Card({ title, action, children, className }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('rounded-3xl border border-line bg-white p-5 sm:p-7', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-bold sm:text-xl">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function IconTile({ icon: Icon, tone = 'iris', size = 'md' }: { icon: LucideIcon; tone?: 'iris' | 'mint' | 'coral'; size?: 'sm' | 'md' | 'lg' }) {
  const t = { iris: 'bg-iris-50 text-iris-600', mint: 'bg-mint-50 text-mint-600', coral: 'bg-coral-100 text-coral-600' }[tone]
  const s = { sm: 'size-9 rounded-xl', md: 'size-11 rounded-xl', lg: 'size-13 rounded-2xl' }[size]
  return <span className={cx('grid shrink-0 place-items-center', t, s)}><Icon size={size === 'sm' ? 18 : 22} /></span>
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-ink-900/40 sm:items-center sm:p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className={cx('flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-float sm:rounded-3xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="cursor-pointer rounded-full p-1.5 hover:bg-sand-200" aria-label="Close"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex gap-2 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-iris-50 text-iris-600"><Icon size={26} /></span>
      <p className="mt-4 text-lg font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-ink-600">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Step indicator: horizontal bar on mobile, vertical list on desktop when `vertical`. */
export function Stepper({ steps, current, vertical }: { steps: string[]; current: number; vertical?: boolean }) {
  if (!vertical)
    return (
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Step {current + 1} of {steps.length} · <span className="text-iris-700">{steps[current]}</span></p>
        <div className="flex gap-1.5">{steps.map((s, i) => <span key={s} className={cx('h-1.5 flex-1 rounded-full', i <= current ? 'bg-iris-600' : 'bg-line')} />)}</div>
      </div>
    )
  return (
    <ol className="space-y-1">
      {steps.map((s, i) => (
        <li key={s} className={cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm', i === current && 'bg-iris-50 font-semibold text-iris-700')}>
          <span className={cx('grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold', i < current ? 'bg-mint-600 text-white' : i === current ? 'bg-iris-600 text-white' : 'border-[1.5px] border-line text-ink-400')}>
            {i < current ? <Check size={14} strokeWidth={3} /> : i + 1}
          </span>
          <span className={i > current ? 'text-ink-400' : ''}>{s}</span>
        </li>
      ))}
    </ol>
  )
}
