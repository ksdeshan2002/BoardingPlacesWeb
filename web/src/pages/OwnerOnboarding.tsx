import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Camera, Check, Clock, CreditCard, FileCheck2, Lock, Phone, ShieldCheck } from 'lucide-react'
import { FocusShell, UploadBox } from '../components/Upload'
import { Button, Card, Field, SelectField, Stepper, VerifiedBadge, cx } from '../components/ui'

const STEPS = ['Create account', 'Personal details', 'ID verification', 'Review']
const DISTRICTS = ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Galle', 'Matara', 'Kurunegala', 'Anuradhapura', 'Jaffna', 'Badulla', 'Ratnapura']
const nicOk = (v: string) => /^(\d{9}[vVxX]|\d{12})$/.test(v.trim())

export default function OwnerOnboarding() {
  const [step, setStep] = useState(1)
  const [nic, setNic] = useState('')
  const [files, setFiles] = useState<{ front?: string; back?: string; selfie?: string }>({})
  const idReady = files.front && files.back && files.selfie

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

          {step === 1 && (
            <Card>
              <h1 className="text-2xl sm:text-3xl">Tell us about yourself</h1>
              <p className="mt-1 text-ink-600">Use the details exactly as they appear on your National Identity Card.</p>
              <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (nicOk(nic)) setStep(2) }}>
                <Field className="sm:col-span-2" label="Full name (as on NIC)" defaultValue="Kumari Perera" required />
                <Field label="NIC number" placeholder="200012345678 or 991234567V" value={nic} onChange={(e) => setNic(e.target.value)} error={nic && !nicOk(nic) ? 'Enter 12 digits, or 9 digits followed by V/X' : undefined} help="Old or new NIC format" required />
                <Field label="Date of birth" type="date" required />
                <Field label="Mobile number" icon={Phone} defaultValue="077 123 4542" disabled trailing={<span className="flex items-center gap-1 text-xs font-semibold text-mint-600"><BadgeCheck size={15} />Verified</span>} />
                <Field label="Second contact number (optional)" type="tel" placeholder="07X XXX XXXX" />
                <Field className="sm:col-span-2" label="Home address" placeholder="No., street" required />
                <Field label="City" placeholder="Moratuwa" required />
                <SelectField label="District" required defaultValue="">
                  <option value="" disabled>Select district</option>
                  {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
                </SelectField>
                <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                  <Button size="lg">Continue</Button>
                </div>
              </form>
            </Card>
          )}

          {step === 2 && (
            <Card>
              <h1 className="text-2xl sm:text-3xl">Verify your identity</h1>
              <p className="mt-1 text-ink-600">This keeps students safe and gives your listings the <VerifiedBadge /> shield.</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <UploadBox label="NIC — front side" hint="Clear photo, all corners visible" icon={CreditCard} file={files.front} onFile={(front) => setFiles({ ...files, front })} />
                <UploadBox label="NIC — back side" hint="Make sure the text is readable" icon={CreditCard} file={files.back} onFile={(back) => setFiles({ ...files, back })} />
                <div className="sm:col-span-2 sm:mx-auto sm:w-1/2"><UploadBox label="Selfie holding your NIC" hint="Face and card both visible, no sunglasses" icon={Camera} file={files.selfie} onFile={(selfie) => setFiles({ ...files, selfie })} /></div>
              </div>
              <ul className="mt-6 grid gap-2 rounded-2xl bg-sand p-4 text-sm text-ink-600 sm:grid-cols-3">
                {['Good lighting, no glare', 'Photo not cropped or edited', 'Card is valid and not expired'].map((t) => <li key={t} className="flex gap-2"><Check size={16} className="shrink-0 text-mint-600" />{t}</li>)}
              </ul>
              <div className="mt-6 flex justify-between gap-2">
                <Button variant="ghost" size="lg" onClick={() => setStep(1)}>Back</Button>
                <Button size="lg" disabled={!idReady} onClick={() => setStep(3)}>Submit for verification</Button>
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card>
              <div className="text-center">
                <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-iris-50 text-iris-600"><FileCheck2 size={32} /></span>
                <h1 className="mt-4 text-2xl sm:text-3xl">We’re checking your ID</h1>
                <p className="mx-auto mt-2 max-w-md text-ink-600">This usually takes less than 24 hours. We’ll SMS and email you as soon as you’re verified.</p>
              </div>
              <ol className="mx-auto mt-8 max-w-sm space-y-0">
                {[
                  { t: 'Account created', d: 'Phone number confirmed', s: 'done' },
                  { t: 'Documents submitted', d: 'NIC front, back and selfie', s: 'done' },
                  { t: 'Under review', d: 'Our team is matching your selfie and NIC', s: 'now' },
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
          )}
        </main>
      </div>
    </FocusShell>
  )
}
