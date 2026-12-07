import { Link } from 'react-router-dom'
import { Ban, Eye, MapPinned, ShieldCheck, Users, Wallet } from 'lucide-react'
import { LISTINGS } from '../data/listings'
import ListingCard from '../components/ListingCard'
import { Badge, Button, Card, Checkbox, Chip, Field, GenderBadge, IconTile, Rating, Stars, Stepper, Toggle, VerifiedBadge } from '../components/ui'

export function Safety() {
  const tips = [
    { icon: Eye, t: 'Always visit first', d: 'See the room, bathroom and street at night before you agree to anything.' },
    { icon: Wallet, t: 'Never pay online before visiting', d: 'Pay key money only after a visit and get a written receipt.' },
    { icon: ShieldCheck, t: 'Prefer verified owners', d: 'The mint shield means we checked the owner’s NIC and selfie.' },
    { icon: Users, t: 'Bring a parent or friend', d: 'Visit together and share the listing link before you go.' },
    { icon: MapPinned, t: 'Check the walk to campus', d: 'Walk the route once — lighting and traffic matter more than distance.' },
    { icon: Ban, t: 'Report anything wrong', d: 'Use “Report this listing” on any page. Reports are anonymous.' },
  ]
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 lg:py-16">
      <Badge tone="mint"><ShieldCheck size={13} /> Safety</Badge>
      <h1 className="mt-3 text-3xl sm:text-4xl">Stay safe while finding a place</h1>
      <p className="mt-2 max-w-2xl text-ink-600">Simple habits that protect students and give parents peace of mind.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tips.map(({ icon, t, d }) => <Card key={t}><IconTile icon={icon} tone="mint" /><h2 className="mt-4 text-lg">{t}</h2><p className="mt-1 text-sm text-ink-600">{d}</p></Card>)}
      </div>
    </div>
  )
}

export function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-7xl font-extrabold text-iris-100">404</p>
      <h1 className="mt-2 text-2xl">This page moved out</h1>
      <p className="mt-2 text-ink-600">The link may be old or the listing was removed.</p>
      <Link to="/"><Button className="mt-6">Back to home</Button></Link>
    </div>
  )
}

const COLORS = [
  ['iris-50', '#F0EFFF'], ['iris-100', '#E1DEFF'], ['iris-300', '#A9A2FF'], ['iris-500', '#6A5CFF'], ['iris-600', '#5246E8'], ['iris-700', '#3F33C4'], ['iris-900', '#1D1757'],
  ['coral-100', '#FFE6DC'], ['coral-400', '#FF8A65'], ['coral-500', '#FF6B45'], ['coral-600', '#EC5530'], ['mint-50', '#E3F7EF'], ['mint-600', '#12A877'],
  ['sand', '#FAF7F2'], ['sand-200', '#F3EEE6'], ['line', '#ECE6DC'], ['ink-400', '#8F8BA3'], ['ink-600', '#5E5A72'], ['ink-900', '#1B1830'],
]
export function StyleGuide() {
  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10">
      <div><h1 className="text-4xl font-extrabold sm:text-5xl">BodimHub design system</h1><p className="mt-2 text-ink-600">Iris for trust, coral for the one main action, sand for warmth, mint for safety.</p></div>
      <section>
        <h2 className="mb-4 text-xl">Colours</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
          {COLORS.map(([n, hex]) => <div key={n} className="overflow-hidden rounded-2xl border border-line bg-white"><div className="h-16" style={{ background: hex }} /><p className="px-2.5 pt-2 text-xs font-semibold">{n}</p><p className="px-2.5 pb-2 text-xs text-ink-400">{hex}</p></div>)}
        </div>
      </section>
      <section className="space-y-2">
        <h2 className="mb-4 text-xl">Typography — Plus Jakarta Sans</h2>
        <p className="text-5xl font-extrabold tracking-tight">Display 52</p><p className="text-4xl font-bold">H1 36</p><p className="text-3xl font-bold">H2 28</p><p className="text-xl font-bold">H3 20</p>
        <p className="font-semibold">Title 16</p><p className="text-[15px]">Body 15</p><p className="text-[13px] text-ink-600">Small 13</p><p className="text-xs font-semibold uppercase tracking-wider text-ink-400">Caption 12</p>
      </section>
      <section className="space-y-4">
        <h2 className="text-xl">Controls</h2>
        <div className="flex flex-wrap gap-3"><Button variant="accent">Accent</Button><Button>Primary</Button><Button variant="outline">Outline</Button><Button variant="dark">Dark</Button><Button variant="ghost">Ghost</Button><Button disabled>Disabled</Button></div>
        <div className="flex flex-wrap items-center gap-2"><GenderBadge gender="girls" /><GenderBadge gender="boys" /><GenderBadge gender="mixed" /><VerifiedBadge /><Badge tone="coral">Coral</Badge><Badge tone="danger">Full</Badge><Badge>Neutral</Badge><Rating value={4.6} count={23} /><Stars value={4} /></div>
        <div className="flex flex-wrap gap-2"><Chip active>Selected</Chip><Chip>Default</Chip></div>
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2"><Field label="Default" placeholder="you@example.com" /><Field label="Error" defaultValue="nimali@" error="Please enter a valid email" /></div>
        <div className="flex flex-wrap gap-8"><Checkbox checked onChange={() => {}} label="Checked" /><Checkbox checked={false} onChange={() => {}} label="Unchecked" /><Toggle on onChange={() => {}} label="Toggle" /></div>
        <div className="max-w-md"><Stepper steps={['Type', 'Info', 'Location']} current={1} /></div>
      </section>
      <section>
        <h2 className="mb-4 text-xl">Listing cards</h2>
        <div className="grid gap-5 sm:grid-cols-3"><ListingCard listing={{ ...LISTINGS[0], distance: 0.6 }} uniShort="UOC" /></div>
        <div className="mt-5"><ListingCard listing={{ ...LISTINGS[3], distance: 1.1 }} uniShort="UOC" variant="list" /></div>
        <div className="mt-5 max-w-md"><ListingCard listing={{ ...LISTINGS[5], distance: 0.9 }} uniShort="UOC" variant="compact" /></div>
      </section>
    </div>
  )
}
