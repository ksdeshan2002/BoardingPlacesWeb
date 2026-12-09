import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Building2, Eye, EyeOff, GraduationCap, Lock, Mail, MailCheck, Phone, ShieldCheck, User } from 'lucide-react'
import { Logo } from '../components/Layout'
import { Button, Checkbox, Field, cx } from '../components/ui'
import { homeFor, mockUser, useAuth } from '../lib/auth'

/** Only allow redirects to pages on this site (blocks ?next=https://evil.com). */
const safeNext = (next: string | null) => (next && next.startsWith('/') && !next.startsWith('//') ? next : null)

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
  )
}

/** Split auth layout: brand panel on desktop, form card everywhere. */
export function AuthShell({ title, sub, children, aside }: { title: string; sub?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="relative hidden overflow-hidden bg-iris-900 p-12 text-white lg:flex lg:flex-col">
        <Logo light />
        <img src="/img/hero.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-25" />
        <div className="relative mt-auto max-w-md">
          {aside ?? (
            <>
              <p className="text-4xl font-bold leading-tight">“My parents checked the reviews and safety details before I even visited.”</p>
              <p className="mt-4 text-iris-300">Nethmi · 2nd year, University of Moratuwa</p>
            </>
          )}
          <div className="mt-10 flex gap-6 text-sm text-iris-100">
            <span className="flex items-center gap-2"><ShieldCheck size={18} className="text-mint-600" /> Verified owners</span>
            <span className="flex items-center gap-2"><Lock size={18} className="text-coral-400" /> Encrypted & private</span>
          </div>
        </div>
      </div>
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end">
          <span className="lg:hidden"><Logo /></span>
          <Link to="/" className="flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-iris-600"><ArrowLeft size={16} /> Back to site</Link>
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-3xl">{title}</h1>
          {sub && <p className="mt-2 text-ink-600">{sub}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  )
}

const Divider = () => <div className="my-6 flex items-center gap-3 text-xs font-medium text-ink-400"><span className="h-px flex-1 bg-line" /> OR <span className="h-px flex-1 bg-line" /></div>
const GoogleButton = ({ label = 'Continue with Google' }) => (
  <Button variant="ghost" size="lg" type="button" className="w-full border-[1.5px] border-line bg-white text-ink-900"><GoogleIcon /> {label}</Button>
)

function PasswordField({ label = 'Password', value, onChange, showMeter }: { label?: string; value: string; onChange: (v: string) => void; showMeter?: boolean }) {
  const [show, setShow] = useState(false)
  const score = [value.length >= 8, /[A-Z]/.test(value), /[0-9]/.test(value), /[^A-Za-z0-9]/.test(value)].filter(Boolean).length
  const meter = ['Too weak', 'Weak', 'Okay', 'Good', 'Strong'][score]
  return (
    <div>
      <Field label={label} icon={Lock} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder="••••••••" autoComplete={showMeter ? 'new-password' : 'current-password'}
        trailing={<button type="button" onClick={() => setShow(!show)} className="cursor-pointer p-1 text-ink-400 hover:text-ink-900" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>} />
      {showMeter && value && (
        <div className="mt-2">
          <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={cx('h-1 flex-1 rounded-full', i < score ? (score < 2 ? 'bg-danger' : score < 4 ? 'bg-star' : 'bg-mint-600') : 'bg-line')} />)}</div>
          <p className="mt-1 text-xs text-ink-400">{meter} · use 8+ characters with a number, a capital and a symbol</p>
        </div>
      )}
    </div>
  )
}

export function Login() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const { login, beginLogin } = useAuth()
  const [pw, setPw] = useState('')
  const [remember, setRemember] = useState(true)
  return (
    <AuthShell title="Welcome back" sub={<>New to BodimHub? <Link to="/register" className="font-semibold text-iris-600 hover:underline">Create an account</Link></>}>
      <GoogleButton />
      <Divider />
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault()
        const user = mockUser(String(new FormData(e.currentTarget).get('email') ?? ''))
        const to = safeNext(params.get('next')) ?? homeFor(user.role)
        // Owners confirm new devices with a one-time code; students go straight in.
        if (user.role === 'OWNER') { beginLogin(user); nav(`/verify?mode=2fa&to=${encodeURIComponent(to)}`) }
        else { login(user); nav(to, { replace: true }) }
      }}>
        <Field label="Email or phone number" name="email" icon={Mail} placeholder="you@example.com" autoComplete="username" required />
        <PasswordField value={pw} onChange={setPw} />
        <div className="flex items-center justify-between">
          <Checkbox checked={remember} onChange={() => setRemember(!remember)} label="Keep me signed in" />
          <Link to="/forgot" className="text-sm font-semibold text-iris-600 hover:underline">Forgot password?</Link>
        </div>
        <Button size="lg" className="w-full">Log in</Button>
      </form>
      <p className="mt-6 flex items-start gap-2 text-xs text-ink-400"><ShieldCheck size={16} className="shrink-0 text-mint-600" /> Owners confirm each new device with a one-time code. We lock the account after 5 wrong attempts.</p>
    </AuthShell>
  )
}

export function Register() {
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const { beginLogin } = useAuth()
  const role = params.get('role') as 'student' | 'owner' | null
  const [pw, setPw] = useState('')
  const [agree, setAgree] = useState(false)

  if (!role)
    return (
      <AuthShell title="Join BodimHub" sub={<>Already have an account? <Link to="/login" className="font-semibold text-iris-600 hover:underline">Log in</Link></>}>
        <p className="mb-3 text-sm font-medium">I am a…</p>
        <div className="space-y-3">
          {[
            { r: 'student', icon: GraduationCap, t: 'Student or parent', d: 'Save places, write reviews and contact owners. Takes 30 seconds.' },
            { r: 'owner', icon: Building2, t: 'Boarding owner', d: 'List rooms, annexes or hostels for free. ID verification required.' },
          ].map(({ r, icon: Icon, t, d }) => (
            <button key={r} onClick={() => setParams({ role: r })} className="flex w-full cursor-pointer items-start gap-4 rounded-3xl border-[1.5px] border-line bg-white p-5 text-left transition hover:border-iris-600 hover:shadow-float">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-iris-50 text-iris-600"><Icon size={24} /></span>
              <span><b className="text-lg">{t}</b><span className="mt-1 block text-sm text-ink-600">{d}</span></span>
            </button>
          ))}
        </div>
      </AuthShell>
    )

  const owner = role === 'owner'
  return (
    <AuthShell
      title={owner ? 'Create your owner account' : 'Create your account'}
      sub={<>{owner ? 'Step 1 of 3 · then your details and ID check.' : 'Browsing is free without an account.'} <button onClick={() => setParams({})} className="cursor-pointer font-semibold text-iris-600 hover:underline">Change</button></>}
      aside={owner ? <><p className="text-4xl font-bold leading-tight">List your place free and reach students at 18 universities.</p><p className="mt-4 text-iris-300">Verified owners get a mint shield on every listing — students trust them 3× more.</p></> : undefined}
    >
      {!owner && <><GoogleButton label="Sign up with Google" /><Divider /></>}
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        beginLogin(mockUser(String(f.get('email') ?? ''), String(f.get('name') ?? ''), owner ? 'OWNER' : 'STUDENT'))
        nav(`/verify?to=${owner ? '/owner/onboarding' : '/'}`)
      }}>
        <Field label="Full name" name="name" icon={User} placeholder={owner ? 'As shown on your NIC' : 'Your name'} autoComplete="name" required />
        {owner && <Field label="Mobile number" icon={Phone} type="tel" placeholder="07X XXX XXXX" help="We send a one-time code to confirm it" autoComplete="tel" required />}
        <Field label="Email address" name="email" icon={Mail} type="email" placeholder="you@example.com" autoComplete="email" required />
        <PasswordField value={pw} onChange={setPw} showMeter />
        <Checkbox checked={agree} onChange={() => setAgree(!agree)} label={<span className="text-ink-600">I agree to the <a className="font-semibold text-iris-600">Terms</a> and <a className="font-semibold text-iris-600">Privacy policy</a></span>} />
        <Button size="lg" className="w-full" disabled={!agree}>{owner ? 'Continue' : 'Create account'}</Button>
      </form>
    </AuthShell>
  )
}

export function VerifyOtp() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { finishLogin } = useAuth()
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [timer, setTimer] = useState(30)
  const refs = useRef<(HTMLInputElement | null)[]>([])
  useEffect(() => { const t = setInterval(() => setTimer((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(t) }, [])
  const set = (i: number, v: string) => {
    const d = v.replace(/\D/g, '')
    if (d.length > 1) { const all = d.slice(0, 6).split(''); setCode([...all, ...Array(6 - all.length).fill('')]); refs.current[Math.min(all.length, 5)]?.focus(); return }
    const next = [...code]; next[i] = d; setCode(next)
    if (d && i < 5) refs.current[i + 1]?.focus()
  }
  const twoFa = params.get('mode') === '2fa'
  return (
    <AuthShell title={twoFa ? 'Confirm it’s you' : 'Verify your number'} sub={<>We sent a 6-digit code to <b className="text-ink-900">077 ••• •• 42</b>{twoFa ? ' because this is a new device.' : '.'}</>}>
      <form onSubmit={(e) => {
        e.preventDefault()
        // MOCK: any 6 digits are accepted. The backend will check the code.
        const user = finishLogin()
        if (!user) return nav('/login', { replace: true }) // opened /verify directly
        nav(safeNext(params.get('to')) ?? homeFor(user.role), { replace: true })
      }}>
        <div className="flex justify-between gap-2">
          {code.map((c, i) => (
            <input key={i} ref={(el) => { refs.current[i] = el }} value={c} inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-label={`Digit ${i + 1}`}
              onChange={(e) => set(i, e.target.value)} onKeyDown={(e) => e.key === 'Backspace' && !c && i > 0 && refs.current[i - 1]?.focus()}
              className="h-14 w-full min-w-0 rounded-2xl border-[1.5px] border-line bg-white text-center text-2xl font-bold outline-none focus:border-iris-600 focus:ring-4 focus:ring-iris-600/15 sm:h-16" />
          ))}
        </div>
        <Button size="lg" className="mt-6 w-full" disabled={code.join('').length < 6}>Verify</Button>
      </form>
      <p className="mt-5 text-center text-sm text-ink-600">
        Didn’t get it? {timer ? <span>Resend in 0:{String(timer).padStart(2, '0')}</span> : <button onClick={() => setTimer(30)} className="cursor-pointer font-semibold text-iris-600 hover:underline">Resend code</button>}
      </p>
    </AuthShell>
  )
}

export function ForgotPassword() {
  const [sent, setSent] = useState(false)
  return sent ? (
    <AuthShell title="Check your inbox" sub="If an account exists for that email, a reset link is on its way. The link expires in 30 minutes.">
      <div className="grid place-items-center rounded-3xl bg-iris-50 py-10"><MailCheck size={48} className="text-iris-600" /></div>
      <Link to="/reset"><Button size="lg" variant="outline" className="mt-6 w-full">I have the link — set a new password</Button></Link>
      <p className="mt-4 text-center text-sm"><Link to="/login" className="font-semibold text-iris-600 hover:underline">Back to log in</Link></p>
    </AuthShell>
  ) : (
    <AuthShell title="Forgot your password?" sub="Enter the email you signed up with and we’ll send you a secure reset link.">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true) }}>
        <Field label="Email address" icon={Mail} type="email" placeholder="you@example.com" required />
        <Button size="lg" className="w-full">Send reset link</Button>
      </form>
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-semibold text-iris-600 hover:underline">Back to log in</Link></p>
    </AuthShell>
  )
}

export function ResetPassword() {
  const nav = useNavigate()
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const mismatch = b.length > 0 && a !== b
  return (
    <AuthShell title="Set a new password" sub="You’ll be signed out of all other devices.">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); nav('/login') }}>
        <PasswordField label="New password" value={a} onChange={setA} showMeter />
        <PasswordField label="Confirm password" value={b} onChange={setB} />
        {mismatch && <p className="text-xs font-medium text-danger">Passwords don’t match</p>}
        <Button size="lg" className="w-full" disabled={!a || mismatch}>Update password</Button>
      </form>
    </AuthShell>
  )
}