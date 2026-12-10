import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams, type LinkProps } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, Building2, Eye, EyeOff, GraduationCap, Loader2, Lock, Mail, MailCheck, Phone, ShieldCheck, User, X } from 'lucide-react'
import { Logo } from '../components/Layout'
import { Button, Checkbox, Field, Modal, cx } from '../components/ui'
import { homeFor, useAuth } from '../lib/auth'
import { api, ApiError, errorMessage } from '../lib/api'
import { clearDrafts, hasDraft, useDraft } from '../lib/draft'
import { backgroundOf, hrefOf } from '../lib/authRoutes'
import { MAX, formatLkMobile, isEmail, maskLkMobile, normalizeLkMobile, passwordOk, passwordScore } from '../lib/validate'

/** Only allow redirects to pages on this site (blocks ?next=https://evil.com). */
const safeNext = (next: string | null) => (next && next.startsWith('/') && !next.startsWith('//') ? next : null)

/** All auth drafts share this prefix so closing the popup can clear them together. */
const DRAFT = 'auth:'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
  )
}

/** A link between auth screens that keeps the page behind the popup. */
function AuthLink(props: Omit<LinkProps, 'state'>) {
  const location = useLocation()
  return <Link {...props} state={location.state} />
}

/** Close the popup: return to the page behind it (or `to`, if given). */
function useLeave() {
  const nav = useNavigate()
  const location = useLocation()
  return useCallback(
    (to?: string) => {
      const bg = backgroundOf(location)
      if (to) nav(to, { replace: true })
      else nav(bg ? hrefOf(bg) : '/', { replace: true, state: bg?.state })
    },
    [nav, location],
  )
}

/**
 * Auth popup. Shown over the page the user came from, which is blurred behind it.
 * - "Go back" returns to the previous page and KEEPS what the user typed.
 * - ✕ / Esc / clicking outside asks "exit the process?" and, if yes, clears it.
 */
export function AuthShell({ title, sub, children, aside }: { title: string; sub?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  const nav = useNavigate()
  const leave = useLeave()
  const [confirm, setConfirm] = useState(false)

  const close = useCallback(() => (hasDraft(DRAFT) ? setConfirm(true) : leave()), [leave])
  const discard = () => { clearDrafts(DRAFT); setConfirm(false); leave() }
  // react-router keeps the history index in history.state; idx 0 means we'd leave the site.
  const goBack = () => (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 ? nav(-1) : leave())

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])
  useEffect(() => {
    if (confirm) return // the confirm dialog handles Esc itself
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [confirm, close])

  return (
    <>
      <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-ink-900/40 backdrop-blur-md sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
        <div role="dialog" aria-modal="true" aria-labelledby="auth-title" className="flex max-h-[94vh] w-full overflow-hidden rounded-t-3xl bg-white shadow-float sm:max-w-lg sm:rounded-3xl lg:max-w-5xl">
          <div className="relative hidden w-[45%] shrink-0 overflow-hidden bg-iris-900 p-10 text-white lg:flex lg:flex-col">
            <img src="/img/hero.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-25" />
            <div className="relative"><Logo light /></div>
            <div className="relative mt-auto pt-16">
              {aside ?? (
                <>
                  <p className="text-3xl font-bold leading-tight">“My parents checked the reviews and safety details before I even visited.”</p>
                  <p className="mt-4 text-iris-300">Nethmi · 2nd year, University of Moratuwa</p>
                </>
              )}
              <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-iris-100">
                <span className="flex items-center gap-2"><ShieldCheck size={18} className="text-mint-600" /> Verified owners</span>
                <span className="flex items-center gap-2"><Lock size={18} className="text-coral-400" /> Encrypted & private</span>
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-white px-5 py-4 sm:px-10">
              <button type="button" onClick={goBack} className="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-iris-600"><ArrowLeft size={16} /> Go back</button>
              <button type="button" onClick={close} className="cursor-pointer rounded-full p-1.5 text-ink-600 hover:bg-sand-200 hover:text-ink-900" aria-label="Close"><X size={20} /></button>
            </div>
            <div className="px-5 pb-8 sm:px-10 sm:pb-10">
              <div className="mb-5 lg:hidden"><Logo /></div>
              <h1 id="auth-title" className="text-3xl">{title}</h1>
              {sub && <p className="mt-2 text-ink-600">{sub}</p>}
              <div className="mt-8">{children}</div>
            </div>
          </div>
        </div>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Exit this process?"
        footer={<>
          <Button variant="ghost" className="flex-1 text-danger hover:text-danger" onClick={discard}>Yes, exit</Button>
          <Button className="flex-1" onClick={() => setConfirm(false)}>Keep going</Button>
        </>}>
        <p className="text-ink-600">Do you want to exit? The details you entered will be removed and you’ll have to start again.</p>
      </Modal>
    </>
  )
}

const Divider = () => <div className="my-6 flex items-center gap-3 text-xs font-medium text-ink-400"><span className="h-px flex-1 bg-line" /> OR <span className="h-px flex-1 bg-line" /></div>
const GoogleButton = ({ label = 'Continue with Google' }) => (
  <Button variant="ghost" size="lg" type="button" className="w-full border-[1.5px] border-line bg-white text-ink-900"><GoogleIcon /> {label}</Button>
)
const FormError = ({ children }: { children: ReactNode }) => <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-danger">{children}</p>
const Spinner = () => <Loader2 size={18} className="animate-spin" />

function PasswordField({ label = 'Password', value, onChange, showMeter, autoComplete, error, autoFocus }: {
  label?: string; value: string; onChange: (v: string) => void; showMeter?: boolean; autoComplete?: string; error?: string; autoFocus?: boolean
}) {
  const [show, setShow] = useState(false)
  const score = passwordScore(value)
  const meter = ['Too weak', 'Weak', 'Okay', 'Good', 'Strong'][score]
  const tip = !passwordOk(value) ? 'use 8+ characters with a letter and a number' : score < 4 ? 'add a capital and a symbol to make it stronger' : 'nice!'
  return (
    <div>
      <Field label={label} icon={Lock} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder="••••••••" maxLength={MAX.password}
        autoComplete={autoComplete ?? (showMeter ? 'new-password' : 'current-password')} autoFocus={autoFocus} error={error}
        trailing={<button type="button" onClick={() => setShow(!show)} className="cursor-pointer p-1 text-ink-400 hover:text-ink-900" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>} />
      {showMeter && value && (
        <div className="mt-2">
          <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={cx('h-1 flex-1 rounded-full', i < score ? (score < 2 ? 'bg-danger' : score < 4 ? 'bg-star' : 'bg-mint-600') : 'bg-line')} />)}</div>
          <p className={cx('mt-1 text-xs', passwordOk(value) ? 'text-ink-400' : 'text-danger')}>{meter} · {tip}</p>
        </div>
      )}
    </div>
  )
}

/* ---------- One-time code ---------- */

const EMPTY_CODE = ['', '', '', '', '', '']

function OtpInput({ code, setCode, compact, disabled, onEnter }: { code: string[]; setCode: (c: string[]) => void; compact?: boolean; disabled?: boolean; onEnter?: () => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const set = (i: number, v: string) => {
    let d = v.replace(/\D/g, '')
    if (code[i] && d.length === 2) d = d.startsWith(code[i]) ? d[1] : d[0] // typed over an existing digit
    if (d.length > 1) { // pasted a code
      const next = [...code]
      d.slice(0, 6 - i).split('').forEach((c, k) => { next[i + k] = c })
      setCode(next)
      refs.current[Math.min(i + d.length, 5)]?.focus()
      return
    }
    const next = [...code]; next[i] = d; setCode(next)
    if (d && i < 5) refs.current[i + 1]?.focus()
  }
  return (
    <div className="flex justify-between gap-2">
      {code.map((c, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el }} value={c} inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-label={`Digit ${i + 1}`} disabled={disabled}
          onChange={(e) => set(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !c && i > 0) refs.current[i - 1]?.focus()
            if (e.key === 'Enter' && onEnter) { e.preventDefault(); onEnter() }
          }}
          className={cx('w-full min-w-0 rounded-2xl border-[1.5px] border-line bg-white text-center font-bold outline-none focus:border-iris-600 focus:ring-4 focus:ring-iris-600/15 disabled:bg-sand-200', compact ? 'h-12 text-xl' : 'h-14 text-2xl sm:h-16')} />
      ))}
    </div>
  )
}

const OTP_MAX_TRIES = 5
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * Mobile number + "Send code" + inline 6-digit check.
 * `token` is the proof of verification returned by the API; the form can't
 * continue without it. Editing the number after sending a code cancels it.
 */
function PhoneVerify({ phone, token, onPhone, onToken, autoFocus }: { phone: string; token: string; onPhone: (v: string) => void; onToken: (t: string) => void; autoFocus?: boolean }) {
  const [requestId, setRequestId] = useState('')
  const [code, setCode] = useState(EMPTY_CODE)
  const [busy, setBusy] = useState<'' | 'send' | 'verify'>('')
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [tries, setTries] = useState(0)
  const e164 = normalizeLkMobile(phone)

  useEffect(() => {
    if (!cooldown) return
    const t = setTimeout(() => setCooldown((s) => Math.max(0, s - 1)), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const send = async () => {
    if (!e164 || busy || cooldown) return
    setBusy('send'); setError('')
    try {
      const r = await api.sendOtp(e164, 'REGISTER')
      setRequestId(r.requestId); setCooldown(r.resendIn); setCode(EMPTY_CODE); setTries(0)
    } catch (e) {
      setError(errorMessage(e))
      if (e instanceof ApiError && e.retryAfter) setCooldown(e.retryAfter)
    } finally { setBusy('') }
  }

  const verify = async () => {
    const c = code.join('')
    if (c.length < 6 || busy || !requestId) return
    setBusy('verify'); setError('')
    try {
      const r = await api.verifyOtp(requestId, c)
      onToken(r.verificationToken); setRequestId(''); setCode(EMPTY_CODE)
    } catch (e) {
      const n = tries + 1
      setTries(n); setCode(EMPTY_CODE)
      const dead = n >= OTP_MAX_TRIES || (e instanceof ApiError && ['OTP_EXPIRED', 'OTP_LOCKED'].includes(e.code))
      if (dead) { setRequestId(''); setError(n >= OTP_MAX_TRIES ? 'Too many wrong codes. Please request a new one.' : errorMessage(e)) }
      else setError(`${errorMessage(e)} ${OTP_MAX_TRIES - n} ${OTP_MAX_TRIES - n === 1 ? 'try' : 'tries'} left.`)
    } finally { setBusy('') }
  }

  if (token)
    return (
      <div>
        <Field label="Mobile number" icon={Phone} value={e164 ? formatLkMobile(e164) : phone} disabled
          trailing={<span className="flex items-center gap-1 text-xs font-semibold text-mint-600"><BadgeCheck size={15} />Verified</span>} />
        <button type="button" onClick={() => { onToken(''); setError('') }} className="mt-1.5 cursor-pointer text-xs font-semibold text-iris-600 hover:underline">Use a different number</button>
      </div>
    )

  const invalid = phone.trim().length > 0 && !e164
  return (
    <div>
      <div className="flex items-end gap-2">
        <Field className="min-w-0 flex-1" label="Mobile number" icon={Phone} type="tel" inputMode="tel" placeholder="07X XXX XXXX" autoComplete="tel" maxLength={16} autoFocus={autoFocus}
          value={phone}
          onChange={(e) => { onPhone(e.target.value); setError(''); if (requestId) { setRequestId(''); setCode(EMPTY_CODE) } }} />
        <Button type="button" variant="outline" className="h-[50px] shrink-0" disabled={!e164 || !!busy || cooldown > 0} onClick={send}>
          {busy === 'send' && <Spinner />}
          {cooldown > 0 ? `Resend ${mmss(cooldown)}` : requestId ? 'Resend code' : 'Send code'}
        </Button>
      </div>
      {invalid
        ? <p className="mt-1.5 text-xs font-medium text-danger">Enter a Sri Lankan mobile number, e.g. 077 123 4567</p>
        : !requestId && <p className="mt-1.5 text-xs font-medium text-ink-400">We’ll text you a 6-digit code. You must verify it to continue.</p>}

      {requestId && e164 && (
        <div className="mt-3 rounded-2xl bg-sand p-4">
          <p className="mb-3 text-sm text-ink-600">Enter the code sent to <b className="text-ink-900">{maskLkMobile(e164)}</b></p>
          <OtpInput compact code={code} setCode={setCode} onEnter={verify} disabled={busy === 'verify'} />
          <Button type="button" className="mt-3 w-full" disabled={code.join('').length < 6 || !!busy} onClick={verify}>{busy === 'verify' && <Spinner />} Verify number</Button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-xs font-medium text-danger">{error}</p>}
    </div>
  )
}

/* ---------- Log in ---------- */

const LOGIN0 = { identifier: '', password: '', remember: true }
const LOGIN_SECRET = ['password'] as const

export function Login() {
  const nav = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const { login, beginLogin } = useAuth()
  const [d, set] = useDraft(`${DRAFT}login`, LOGIN0, LOGIN_SECRET)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError('')
    try {
      const { user, twoFactorRequired } = await api.login(d.identifier.trim(), d.password)
      const bg = backgroundOf(location)
      const to = safeNext(params.get('next')) ?? (user.role === 'STUDENT' && bg ? hrefOf(bg) : homeFor(user.role))
      // Owners confirm new devices with a one-time code; students go straight in.
      if (twoFactorRequired) { beginLogin(user); nav(`/verify?mode=2fa&to=${encodeURIComponent(to)}`, { state: location.state }) }
      else { login(user); clearDrafts(DRAFT); nav(to, { replace: true }) }
    } catch (err) {
      setError(errorMessage(err))
    } finally { setBusy(false) }
  }

  return (
    <AuthShell title="Welcome back" sub={<>New to BodimHub? <AuthLink to="/register" className="font-semibold text-iris-600 hover:underline">Create an account</AuthLink></>}>
      <GoogleButton />
      <Divider />
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Email or phone number" icon={Mail} placeholder="you@example.com" autoComplete="username" maxLength={MAX.email} required autoFocus
          value={d.identifier} onChange={(e) => set({ identifier: e.target.value })} />
        <PasswordField value={d.password} onChange={(password) => set({ password })} />
        <div className="flex items-center justify-between">
          <Checkbox checked={d.remember} onChange={() => set({ remember: !d.remember })} label="Keep me signed in" />
          <AuthLink to="/forgot" className="text-sm font-semibold text-iris-600 hover:underline">Forgot password?</AuthLink>
        </div>
        {error && <FormError>{error}</FormError>}
        <Button size="lg" className="w-full" disabled={busy || !d.identifier.trim() || !d.password}>{busy && <Spinner />} Log in</Button>
      </form>
      <p className="mt-6 flex items-start gap-2 text-xs text-ink-400"><ShieldCheck size={16} className="shrink-0 text-mint-600" /> Owners confirm each new device with a one-time code. We lock the account after 5 wrong attempts.</p>
    </AuthShell>
  )
}

/* ---------- Sign up ---------- */

export function Register() {
  const [params] = useSearchParams()
  const role = params.get('role')
  if (role === 'owner' || role === 'student') return <RegisterForm key={role} owner={role === 'owner'} />
  return <RolePicker />
}

function RolePicker() {
  const nav = useNavigate()
  const location = useLocation()
  return (
    <AuthShell title="Join BodimHub" sub={<>Already have an account? <AuthLink to="/login" className="font-semibold text-iris-600 hover:underline">Log in</AuthLink></>}>
      <p className="mb-3 text-sm font-medium">I am a…</p>
      <div className="space-y-3">
        {[
          { r: 'student', icon: GraduationCap, t: 'Student or parent', d: 'Save places, write reviews and contact owners. Takes 30 seconds.' },
          { r: 'owner', icon: Building2, t: 'Boarding owner', d: 'List rooms, annexes or hostels for free. ID verification required.' },
        ].map(({ r, icon: Icon, t, d }) => (
          <button key={r} onClick={() => nav(`/register?role=${r}`, { state: location.state })} className="flex w-full cursor-pointer items-start gap-4 rounded-3xl border-[1.5px] border-line bg-white p-5 text-left transition hover:border-iris-600 hover:shadow-float">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-iris-50 text-iris-600"><Icon size={24} /></span>
            <span><b className="text-lg">{t}</b><span className="mt-1 block text-sm text-ink-600">{d}</span></span>
          </button>
        ))}
      </div>
    </AuthShell>
  )
}

const REG0 = { name: '', phone: '', phoneToken: '', email: '', password: '', confirm: '', agree: false }
const REG_SECRET = ['password', 'confirm', 'phoneToken'] as const

function RegisterForm({ owner }: { owner: boolean }) {
  const nav = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const { login } = useAuth()
  const [d, set] = useDraft(`${DRAFT}register:${owner ? 'owner' : 'student'}`, REG0, REG_SECRET)
  const [emailTouched, setEmailTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const e164 = normalizeLkMobile(d.phone)
  const mismatch = d.confirm.length > 0 && d.confirm !== d.password
  const ready = (owner || d.name.trim().length >= 2) && !!d.phoneToken && !!e164 && isEmail(d.email) && passwordOk(d.password) && d.password === d.confirm && d.agree

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!ready || busy || !e164) return
    setBusy(true); setError('')
    try {
      const { user } = await api.register({
        role: owner ? 'OWNER' : 'STUDENT',
        name: owner ? undefined : d.name.trim(),
        phone: e164,
        email: d.email.trim().toLowerCase(),
        password: d.password,
        verificationToken: d.phoneToken,
      })
      login(user)
      clearDrafts(DRAFT)
      const bg = backgroundOf(location)
      // Owners leave the popup for the full-page profile step; students return to where they were.
      nav(owner ? '/owner/onboarding' : (safeNext(params.get('next')) ?? (bg ? hrefOf(bg) : '/')), { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.code === 'VERIFICATION_TOKEN_INVALID') set({ phoneToken: '' })
      setError(errorMessage(err))
    } finally { setBusy(false) }
  }

  return (
    <AuthShell
      title={owner ? 'Create your owner account' : 'Create your account'}
      sub={owner ? 'Step 1 of 3 · then your details and ID check.' : 'Browsing is free without an account.'}
      aside={owner ? <><p className="text-3xl font-bold leading-tight">List your place free and reach students at 18 universities.</p><p className="mt-4 text-iris-300">Verified owners get a mint shield on every listing — students trust them 3× more.</p></> : undefined}
    >
      {!owner && <><GoogleButton label="Sign up with Google" /><Divider /></>}
      <form className="space-y-4" onSubmit={submit} noValidate>
        {!owner && <Field label="Full name" icon={User} placeholder="Your name" autoComplete="name" maxLength={MAX.name} required autoFocus value={d.name} onChange={(e) => set({ name: e.target.value })} />}
        <PhoneVerify phone={d.phone} token={d.phoneToken} onPhone={(phone) => set({ phone })} onToken={(phoneToken) => set({ phoneToken })} autoFocus={owner} />
        <Field label="Email address" icon={Mail} type="email" placeholder="you@example.com" autoComplete="email" maxLength={MAX.email} required
          value={d.email} onChange={(e) => set({ email: e.target.value })} onBlur={() => setEmailTouched(true)}
          error={emailTouched && d.email && !isEmail(d.email) ? 'Enter a valid email address' : undefined} />
        <PasswordField value={d.password} onChange={(password) => set({ password })} showMeter />
        <PasswordField label="Confirm password" value={d.confirm} onChange={(confirm) => set({ confirm })} autoComplete="new-password" error={mismatch ? 'Passwords don’t match' : undefined} />
        <Checkbox checked={d.agree} onChange={() => set({ agree: !d.agree })} label={<span className="text-ink-600">I agree to the <a className="font-semibold text-iris-600">Terms</a> and <a className="font-semibold text-iris-600">Privacy policy</a></span>} />
        {error && <FormError>{error}</FormError>}
        <Button size="lg" className="w-full" disabled={!ready || busy}>{busy && <Spinner />} {owner ? 'Continue' : 'Create account'}</Button>
        {!d.phoneToken && <p className="text-center text-xs text-ink-400">Verify your mobile number to continue.</p>}
      </form>
    </AuthShell>
  )
}

/* ---------- Owner 2FA on login ---------- */

export function VerifyOtp() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { finishLogin } = useAuth()
  const [code, setCode] = useState(EMPTY_CODE)
  const [timer, setTimer] = useState(30)
  useEffect(() => { const t = setInterval(() => setTimer((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(t) }, [])
  const twoFa = params.get('mode') === '2fa'
  return (
    <AuthShell title={twoFa ? 'Confirm it’s you' : 'Verify your number'} sub={<>We sent a 6-digit code to <b className="text-ink-900">077 ••• •• 42</b>{twoFa ? ' because this is a new device.' : '.'}</>}>
      <form onSubmit={(e) => {
        e.preventDefault()
        // MOCK: any 6 digits are accepted. Backend: POST /v1/auth/login/2fa (see docs/api.md).
        const user = finishLogin()
        clearDrafts(DRAFT)
        if (!user) return nav('/login', { replace: true }) // opened /verify directly
        nav(safeNext(params.get('to')) ?? homeFor(user.role), { replace: true })
      }}>
        <OtpInput code={code} setCode={setCode} />
        <Button size="lg" className="mt-6 w-full" disabled={code.join('').length < 6}>Verify</Button>
      </form>
      <p className="mt-5 text-center text-sm text-ink-600">
        Didn’t get it? {timer ? <span>Resend in 0:{String(timer).padStart(2, '0')}</span> : <button onClick={() => setTimer(30)} className="cursor-pointer font-semibold text-iris-600 hover:underline">Resend code</button>}
      </p>
    </AuthShell>
  )
}

/* ---------- Password reset ---------- */

const FORGOT0 = { email: '' }

export function ForgotPassword() {
  const [sent, setSent] = useState(false)
  const [d, set] = useDraft(`${DRAFT}forgot`, FORGOT0)
  return sent ? (
    <AuthShell title="Check your inbox" sub="If an account exists for that email, a reset link is on its way. The link expires in 30 minutes.">
      <div className="grid place-items-center rounded-3xl bg-iris-50 py-10"><MailCheck size={48} className="text-iris-600" /></div>
      <AuthLink to="/reset"><Button size="lg" variant="outline" className="mt-6 w-full">I have the link — set a new password</Button></AuthLink>
      <p className="mt-4 text-center text-sm"><AuthLink to="/login" className="font-semibold text-iris-600 hover:underline">Back to log in</AuthLink></p>
    </AuthShell>
  ) : (
    <AuthShell title="Forgot your password?" sub="Enter the email you signed up with and we’ll send you a secure reset link.">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true) }}>
        <Field label="Email address" icon={Mail} type="email" placeholder="you@example.com" maxLength={MAX.email} required autoFocus value={d.email} onChange={(e) => set({ email: e.target.value })} />
        <Button size="lg" className="w-full">Send reset link</Button>
      </form>
      <p className="mt-6 text-center text-sm"><AuthLink to="/login" className="font-semibold text-iris-600 hover:underline">Back to log in</AuthLink></p>
    </AuthShell>
  )
}

const RESET0 = { a: '', b: '' }
const RESET_SECRET = ['a', 'b'] as const

export function ResetPassword() {
  const nav = useNavigate()
  const location = useLocation()
  const [d, set] = useDraft(`${DRAFT}reset`, RESET0, RESET_SECRET)
  const mismatch = d.b.length > 0 && d.a !== d.b
  return (
    <AuthShell title="Set a new password" sub="You’ll be signed out of all other devices.">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); clearDrafts(`${DRAFT}reset`); nav('/login', { state: location.state }) }}>
        <PasswordField label="New password" value={d.a} onChange={(a) => set({ a })} showMeter autoFocus />
        <PasswordField label="Confirm password" value={d.b} onChange={(b) => set({ b })} autoComplete="new-password" error={mismatch ? 'Passwords don’t match' : undefined} />
        <Button size="lg" className="w-full" disabled={!passwordOk(d.a) || d.a !== d.b}>Update password</Button>
      </form>
    </AuthShell>
  )
}
