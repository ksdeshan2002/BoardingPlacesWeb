import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Camera, Check, Clock, CreditCard, FileCheck2, Info, Loader2, Lock, Phone, ShieldCheck } from 'lucide-react'
import { FocusShell, UploadBox } from '../components/Upload'
import { Button, Card, Checkbox, Field, SelectField, Stepper, VerifiedBadge, cx } from '../components/ui'
import { useAuth } from '../lib/auth'
import { api, errorMessage, type Address, type DocumentKind } from '../lib/api'
import { clearDrafts, useDraft } from '../lib/draft'
import { ACCEPT_ATTR, checkImage, type CheckedImage } from '../lib/imageGuard'
import { MAX, formatLkMobile, latestDobFor, nicOk } from '../lib/validate'

const STEPS = ['Create account', 'Personal details', 'ID verification', 'Review']
const DISTRICTS = ['Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya']
/** Any Sri Lankan mobile or landline: 0XXXXXXXXX or +94XXXXXXXXX. */
const lkPhoneOk = (v: string) => /^(?:\+94|0)\d{9}$/.test(v.replace(/[\s\-().]/g, ''))
const PHOTO_MAX_AGE_MONTHS = 4

export default function OwnerOnboarding() {
  const [step, setStep] = useState(1)
  const docs = useDocs()

  return (
    <FocusShell>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[260px_1fr] lg:px-8 lg:py-12">
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-6">
            <Stepper steps={STEPS} current={step} vertical />
            <div className="rounded-2xl bg-white p-4 text-sm text-ink-600 ring-1 ring-line">
              <p className="flex items-center gap-2 font-semibold text-ink-900"><Lock size={16} className="text-iris-600" /> Your data is private</p>
              <p className="mt-1.5">ID photos are encrypted and only seen by our verification team. They are never shown to students.</p>
            </div>
          </div>
        </aside>
        <main className="min-w-0">
          <div className="mb-6 lg:hidden"><Stepper steps={STEPS} current={step} /></div>
          {step === 1 && <PersonalDetails onDone={() => setStep(2)} />}
          {step === 2 && <IdVerification docs={docs} onBack={() => setStep(1)} onDone={() => setStep(3)} />}
          {step === 3 && <UnderReview />}
        </main>
      </div>
    </FocusShell>
  )
}

/* ---------- Step 2 of 3: personal details ---------- */

const PROFILE0 = {
  fullName: '', nic: '', dob: '', phone2: '',
  nicLine: '', nicCity: '', nicDistrict: '',
  livesElsewhere: false,
  curLine: '', curCity: '', curDistrict: '',
}

function AddressFields({ title, sub, value, onChange, errors }: {
  title: string; sub: string; value: Address; onChange: (a: Partial<Address>) => void; errors: Partial<Record<keyof Address, string>>
}) {
  return (
    <>
      <div className="border-t border-line pt-5 sm:col-span-2">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-ink-600">{sub}</p>
      </div>
      <Field className="sm:col-span-2" label="Address" placeholder="No., street, area" autoComplete="street-address" maxLength={MAX.address} required
        value={value.line1} onChange={(e) => onChange({ line1: e.target.value })} error={errors.line1} />
      <Field label="City" placeholder="Moratuwa" autoComplete="address-level2" maxLength={MAX.city} required
        value={value.city} onChange={(e) => onChange({ city: e.target.value })} error={errors.city} />
      <SelectField label="District" required value={value.district} onChange={(e) => onChange({ district: e.target.value })} error={errors.district}>
        <option value="" disabled>Select district</option>
        {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
      </SelectField>
    </>
  )
}

function PersonalDetails({ onDone }: { onDone: () => void }) {
  const { user, login } = useAuth()
  const [d, set] = useDraft('owner:onboarding', PROFILE0)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const maxDob = latestDobFor(18)

  const need = (v: string, msg: string) => (v.trim() ? '' : msg)
  const errs = {
    fullName: d.fullName.trim().length < 3 ? 'Enter your full name as shown on your NIC' : '',
    nic: !nicOk(d.nic) ? 'Enter 12 digits, or 9 digits followed by V/X' : '',
    dob: !d.dob ? 'Enter your date of birth' : d.dob > maxDob ? 'You must be at least 18 years old' : d.dob < '1900-01-01' ? 'Enter a valid date' : '',
    phone2: d.phone2.trim() && !lkPhoneOk(d.phone2) ? 'Enter a valid number, e.g. 077 123 4567 or 011 234 5678' : '',
    nicLine: need(d.nicLine, 'Enter the address on your NIC'),
    nicCity: need(d.nicCity, 'Enter the city'),
    nicDistrict: need(d.nicDistrict, 'Select a district'),
    curLine: d.livesElsewhere ? need(d.curLine, 'Enter where you live now') : '',
    curCity: d.livesElsewhere ? need(d.curCity, 'Enter the city') : '',
    curDistrict: d.livesElsewhere ? need(d.curDistrict, 'Select a district') : '',
  }
  // Format errors show while typing; "required" errors only after pressing Continue.
  const show = (k: keyof typeof errs, live = false) => (tried || (live && (d[k] as string).trim()) ? errs[k] || undefined : undefined)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (Object.values(errs).some(Boolean) || busy) return
    setBusy(true); setError('')
    try {
      const fullName = d.fullName.trim().replace(/\s+/g, ' ')
      await api.saveOwnerProfile({
        fullName,
        nic: d.nic.trim().toUpperCase(),
        dateOfBirth: d.dob,
        secondaryPhone: d.phone2.trim() || undefined,
        nicAddress: { line1: d.nicLine.trim(), city: d.nicCity.trim(), district: d.nicDistrict },
        currentAddress: d.livesElsewhere ? { line1: d.curLine.trim(), city: d.curCity.trim(), district: d.curDistrict } : undefined,
      })
      if (user) login({ ...user, name: fullName })
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally { setBusy(false) }
  }

  return (
    <Card>
      <h1 className="text-2xl sm:text-3xl">Tell us about yourself</h1>
      <p className="mt-1 text-ink-600">Use the details exactly as they appear on your National Identity Card. All fields are required unless marked optional.</p>
      <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Field className="sm:col-span-2" label="Full name (as on NIC)" autoComplete="name" maxLength={MAX.name} required autoFocus
          value={d.fullName} onChange={(e) => set({ fullName: e.target.value })} error={show('fullName')} />
        <Field label="NIC number" placeholder="200012345678 or 991234567V" maxLength={12} required
          value={d.nic} onChange={(e) => set({ nic: e.target.value.replace(/\s/g, '') })} error={show('nic', true)} help="Old or new NIC format" />
        <Field label="Date of birth" type="date" min="1900-01-01" max={maxDob} required value={d.dob} onChange={(e) => set({ dob: e.target.value })} error={show('dob', true)} />
        <Field label="Mobile number" icon={Phone} value={user?.phone ? formatLkMobile(user.phone) : '—'} disabled
          trailing={user?.phone && <span className="flex items-center gap-1 text-xs font-semibold text-mint-600"><BadgeCheck size={15} />Verified</span>} />
        <Field label="Second contact number (optional)" type="tel" inputMode="tel" placeholder="07X XXX XXXX" maxLength={16}
          value={d.phone2} onChange={(e) => set({ phone2: e.target.value })} error={show('phone2', true)} />

        <AddressFields title="Address on your NIC" sub="As printed on your National Identity Card."
          value={{ line1: d.nicLine, city: d.nicCity, district: d.nicDistrict }}
          onChange={(a) => set({ ...(a.line1 !== undefined && { nicLine: a.line1 }), ...(a.city !== undefined && { nicCity: a.city }), ...(a.district !== undefined && { nicDistrict: a.district }) })}
          errors={{ line1: show('nicLine'), city: show('nicCity'), district: show('nicDistrict') }} />

        <div className="sm:col-span-2">
          <Checkbox checked={d.livesElsewhere} onChange={() => set({ livesElsewhere: !d.livesElsewhere })} label="I currently live at a different address from my NIC" />
        </div>

        {d.livesElsewhere && (
          <AddressFields title="Current living address" sub="Where you live now. Only our verification team sees this."
            value={{ line1: d.curLine, city: d.curCity, district: d.curDistrict }}
            onChange={(a) => set({ ...(a.line1 !== undefined && { curLine: a.line1 }), ...(a.city !== undefined && { curCity: a.city }), ...(a.district !== undefined && { curDistrict: a.district }) })}
            errors={{ line1: show('curLine'), city: show('curCity'), district: show('curDistrict') }} />
        )}

        {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-danger sm:col-span-2">{error}</p>}
        <div className="flex items-center justify-end gap-3 pt-2 sm:col-span-2">
          {tried && Object.values(errs).some(Boolean) && <p className="text-sm font-medium text-danger">Please fix the highlighted fields.</p>}
          <Button size="lg" disabled={busy}>{busy && <Loader2 size={18} className="animate-spin" />} Continue</Button>
        </div>
      </form>
    </Card>
  )
}

/* ---------- Step 3 of 3: ID verification ---------- */

type DocKey = 'front' | 'back' | 'photo'
const DOC_KIND: Record<DocKey, DocumentKind> = { front: 'NIC_FRONT', back: 'NIC_BACK', photo: 'OWNER_PHOTO' }
const DOC_LABEL: Record<DocKey, string> = { front: 'NIC front', back: 'NIC back', photo: 'your photo' }

/** Checked photos live in the page (not the step) so "Back" doesn't lose them. */
function useDocs() {
  const [files, setFiles] = useState<Partial<Record<DocKey, CheckedImage>>>({})
  const [errors, setErrors] = useState<Partial<Record<DocKey, string>>>({})
  const [checking, setChecking] = useState<DocKey | null>(null)
  const latest = useRef(files)
  latest.current = files
  useEffect(() => () => Object.values(latest.current).forEach((f) => f && URL.revokeObjectURL(f.url)), [])

  const pick = async (key: DocKey, file: File) => {
    if (checking) return // one file at a time
    setChecking(key)
    setErrors((e) => ({ ...e, [key]: undefined }))
    const r = await checkImage(file, key === 'photo' ? { minSide: 400, maxAgeMonths: PHOTO_MAX_AGE_MONTHS } : { minSide: 600 })
    setChecking(null)
    if (!r.ok) return setErrors((e) => ({ ...e, [key]: r.error }))
    const old = latest.current[key]
    if (old) URL.revokeObjectURL(old.url)
    setFiles((f) => ({ ...f, [key]: r.image }))
  }
  return { files, errors, checking, pick }
}

function IdVerification({ docs, onBack, onDone }: { docs: ReturnType<typeof useDocs>; onBack: () => void; onDone: () => void }) {
  const { files, errors, checking, pick } = docs
  const [recent, setRecent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const uploaded = useRef(new Map<Blob, string>()) // retry won't re-upload photos that already went through
  const ready = !!(files.front && files.back && files.photo && recent)

  const submit = async () => {
    if (!ready || busy) return
    setBusy(true); setError('')
    try {
      const ids = {} as Record<DocKey, string>
      for (const key of ['front', 'back', 'photo'] as const) {
        const blob = files[key]!.blob
        let id = uploaded.current.get(blob)
        if (!id) {
          setProgress(`Uploading ${DOC_LABEL[key]}…`)
          id = (await api.uploadVerificationDocument(DOC_KIND[key], blob)).documentId
          uploaded.current.set(blob, id)
        }
        ids[key] = id
      }
      setProgress('Submitting…')
      await api.submitVerification({ nicFrontId: ids.front, nicBackId: ids.back, ownerPhotoId: ids.photo, photoTakenWithin4Months: true })
      clearDrafts('owner:')
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally { setBusy(false); setProgress('') }
  }

  const box = (key: DocKey, label: string, hint: string, icon: typeof Camera) => (
    <UploadBox label={label} hint={hint} icon={icon} file={files[key]?.url} onFile={(f) => pick(key, f)} accept={ACCEPT_ATTR}
      busy={checking === key} disabled={busy || (!!checking && checking !== key)} error={errors[key]} />
  )

  return (
    <Card>
      <h1 className="text-2xl sm:text-3xl">Verify your identity</h1>
      <p className="mt-1 text-ink-600">This keeps students safe and gives your listings the <VerifiedBadge /> shield.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {box('front', 'NIC — front side', 'Clear photo, all corners visible', CreditCard)}
        {box('back', 'NIC — back side', 'Make sure the text is readable', CreditCard)}
        <div className="sm:col-span-2 sm:mx-auto sm:w-1/2">
          {box('photo', 'A recent photo of you', `Taken within the last ${PHOTO_MAX_AGE_MONTHS} months · face clearly visible`, Camera)}
        </div>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-iris-50 p-4 text-sm text-iris-700">
        <Info size={18} className="mt-0.5 shrink-0" />
        <span>Your photo must be <b>taken within the last {PHOTO_MAX_AGE_MONTHS} months</b> — no filters, sunglasses or hats. We use it to match you with your NIC.</span>
      </p>
      <ul className="mt-3 grid gap-2 rounded-2xl bg-sand p-4 text-sm text-ink-600 sm:grid-cols-3">
        {['Good lighting, no glare', 'Photo not cropped or edited', 'Card is valid and not expired'].map((t) => <li key={t} className="flex gap-2"><Check size={16} className="shrink-0 text-mint-600" />{t}</li>)}
      </ul>
      <p className="mt-3 text-xs text-ink-400">JPG, PNG or WebP · up to 5 MB each. We remove location data from your photos before they are uploaded.</p>

      <div className="mt-5">
        <Checkbox checked={recent} onChange={() => setRecent(!recent)} label={`I confirm the photo of me was taken within the last ${PHOTO_MAX_AGE_MONTHS} months`} />
      </div>
      {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error}</p>}

      <div className="mt-6 flex items-center justify-between gap-2">
        <Button variant="ghost" size="lg" onClick={onBack} disabled={busy}>Back</Button>
        <div className="flex items-center gap-3">
          {progress && <span className="hidden text-sm text-ink-600 sm:inline">{progress}</span>}
          <Button size="lg" disabled={!ready || busy} onClick={submit}>{busy && <Loader2 size={18} className="animate-spin" />} Submit for verification</Button>
        </div>
      </div>
    </Card>
  )
}

/* ---------- After submit ---------- */

function UnderReview() {
  return (
    <Card>
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-iris-50 text-iris-600"><FileCheck2 size={32} /></span>
        <h1 className="mt-4 text-2xl sm:text-3xl">We’re checking your ID</h1>
        <p className="mx-auto mt-2 max-w-md text-ink-600">This usually takes less than 24 hours. We’ll SMS and email you as soon as you’re verified.</p>
      </div>
      <ol className="mx-auto mt-8 max-w-sm space-y-0">
        {[
          { t: 'Account created', d: 'Phone number confirmed', s: 'done' },
          { t: 'Documents submitted', d: 'NIC front, back and your photo', s: 'done' },
          { t: 'Under review', d: 'Our team is matching your photo and NIC', s: 'now' },
          { t: 'Verified', d: 'Your listings go live with the mint shield', s: 'next' },
        ].map(({ t, d, s }, i, arr) => (
          <li key={t} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span className={cx('grid size-8 place-items-center rounded-full', s === 'done' ? 'bg-mint-600 text-white' : s === 'now' ? 'bg-iris-600 text-white' : 'border-2 border-line text-ink-400')}>
                {s === 'done' ? <Check size={16} strokeWidth={3} /> : s === 'now' ? <Clock size={16} /> : <ShieldCheck size={16} />}
              </span>
              {i < arr.length - 1 && <span className={cx('w-0.5 flex-1', s === 'done' ? 'bg-mint-600' : 'bg-line')} />}
            </div>
            <div className="pb-6"><p className="font-semibold">{t}</p><p className="text-sm text-ink-600">{d}</p></div>
          </li>
        ))}
      </ol>
      <div className="mt-2 flex flex-col justify-center gap-2 sm:flex-row">
        <Link to="/owner/listings/new"><Button size="lg" className="w-full">Start your first listing</Button></Link>
        <Link to="/owner"><Button variant="outline" size="lg" className="w-full">Go to dashboard</Button></Link>
      </div>
      <p className="mt-4 text-center text-xs text-ink-400">You can prepare listings now — they publish automatically once you’re verified.</p>
    </Card>
  )
}
