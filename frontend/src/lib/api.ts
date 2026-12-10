import { mockUser, type AuthUser, type Role } from './auth'

/**
 * Backend API client. Every endpoint the frontend uses lives here.
 * Full contract for the backend team: /docs/api.md (repo root).
 *
 * Set VITE_API_BASE_URL (e.g. https://api.bodimhub.lk) in frontend/.env.local
 * to talk to the real server. When it is NOT set, every call is answered by a
 * local mock so the UI can be built and tested without a backend.
 *
 * Mock behaviour:
 *  - OTP: any 6 digits verify, except 000000 (use it to test the error state).
 *  - Login: email containing "owner" → owner (needs 2FA), "admin" → admin, else student.
 *  - Uploads: resolve after a short delay; nothing leaves the browser.
 */

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ?? ''
export const USE_MOCK = !BASE

export const ENDPOINTS = {
  otpSend: '/v1/auth/otp/send',
  otpVerify: '/v1/auth/otp/verify',
  register: '/v1/auth/register',
  login: '/v1/auth/login',
  login2fa: '/v1/auth/login/2fa',
  logout: '/v1/auth/logout',
  ownerProfile: '/v1/owners/me/profile',
  verificationDocuments: '/v1/owners/me/verification/documents',
  verificationSubmit: '/v1/owners/me/verification/submit',
} as const

export class ApiError extends Error {
  status: number
  /** Stable machine-readable code, e.g. OTP_INVALID (see docs/api.md → Error codes). */
  code: string
  /** Seconds to wait, from the Retry-After header on 429s. */
  retryAfter?: number
  /** Per-field validation messages on 422s. */
  fields?: Record<string, string>
  constructor(status: number, code: string, message: string, retryAfter?: number, fields?: Record<string, string>) {
    super(message)
    this.status = status
    this.code = code
    this.retryAfter = retryAfter
    this.fields = fields
  }
}

/** User-facing message for any thrown value. */
export const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.')

function readCookie(name: string) {
  return document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1)
}

interface RequestOptions { method?: string; json?: unknown; body?: BodyInit; timeoutMs?: number }

async function request<T>(path: string, { method = 'GET', json, body, timeoutMs = 15_000 }: RequestOptions = {}): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  const headers = new Headers({ Accept: 'application/json' })
  if (json !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(json)
  }
  // Double-submit CSRF token: the server sets a readable `bh_csrf` cookie and checks this header.
  const csrf = readCookie('bh_csrf')
  if (csrf && method !== 'GET') headers.set('X-CSRF-Token', decodeURIComponent(csrf))

  try {
    const res = await fetch(BASE + path, { method, headers, body, credentials: 'include', signal: ctrl.signal })
    const data = await res.json().catch(() => null)
    if (!res.ok) {
      const err = data?.error ?? {}
      throw new ApiError(
        res.status,
        String(err.code ?? `HTTP_${res.status}`),
        String(err.message ?? (res.status === 429 ? 'Too many attempts. Please wait a moment and try again.' : 'Something went wrong. Please try again.')),
        Number(res.headers.get('Retry-After')) || undefined,
        err.fields,
      )
    }
    return data as T
  } catch (e) {
    if (e instanceof ApiError) throw e
    if (ctrl.signal.aborted) throw new ApiError(0, 'TIMEOUT', 'The server took too long to respond. Please try again.')
    throw new ApiError(0, 'NETWORK', 'Check your internet connection and try again.')
  } finally {
    clearTimeout(timer)
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const mockId = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`

/* ---------- Types (mirror docs/api.md) ---------- */

export type OtpPurpose = 'REGISTER' | 'LOGIN_2FA' | 'CHANGE_PHONE'

export interface RegisterInput {
  role: Exclude<Role, 'ADMIN'>
  /** Students give their name here; owners give it in onboarding step 2. */
  name?: string
  /** E.164, e.g. +94771234567 */
  phone: string
  email: string
  password: string
  /** From verifyOtp — proves the phone was confirmed. */
  verificationToken: string
}

export interface Address { line1: string; city: string; district: string }

export interface OwnerProfileInput {
  fullName: string
  nic: string
  /** yyyy-mm-dd */
  dateOfBirth: string
  secondaryPhone?: string
  nicAddress: Address
  /** Present only when the owner lives somewhere other than the NIC address. */
  currentAddress?: Address
}

export type DocumentKind = 'NIC_FRONT' | 'NIC_BACK' | 'OWNER_PHOTO'

/* ---------- Endpoints ---------- */

export const api = {
  async sendOtp(phone: string, purpose: OtpPurpose): Promise<{ requestId: string; expiresIn: number; resendIn: number }> {
    if (USE_MOCK) { await wait(700); return { requestId: mockId('otp'), expiresIn: 300, resendIn: 30 } }
    return request(ENDPOINTS.otpSend, { method: 'POST', json: { phone, purpose } })
  },

  async verifyOtp(requestId: string, code: string): Promise<{ verificationToken: string; expiresIn: number }> {
    if (USE_MOCK) {
      await wait(600)
      if (code === '000000') throw new ApiError(400, 'OTP_INVALID', 'That code is not correct.')
      return { verificationToken: mockId('vt'), expiresIn: 900 }
    }
    return request(ENDPOINTS.otpVerify, { method: 'POST', json: { requestId, code } })
  },

  async register(input: RegisterInput): Promise<{ user: AuthUser }> {
    if (USE_MOCK) { await wait(700); return { user: { ...mockUser(input.email, input.name, input.role), phone: input.phone } } }
    return request(ENDPOINTS.register, { method: 'POST', json: input })
  },

  async login(identifier: string, password: string): Promise<{ user: AuthUser; twoFactorRequired: boolean }> {
    if (USE_MOCK) { await wait(500); const user = mockUser(identifier); return { user, twoFactorRequired: user.role === 'OWNER' } }
    return request(ENDPOINTS.login, { method: 'POST', json: { identifier, password } })
  },

  async saveOwnerProfile(profile: OwnerProfileInput): Promise<{ ok: true }> {
    if (USE_MOCK) { await wait(600); return { ok: true } }
    return request(ENDPOINTS.ownerProfile, { method: 'PUT', json: profile })
  },

  /** Upload ONE re-encoded JPEG (from imageGuard.checkImage). */
  async uploadVerificationDocument(kind: DocumentKind, image: Blob): Promise<{ documentId: string }> {
    if (USE_MOCK) { await wait(900); return { documentId: mockId('doc') } }
    const form = new FormData()
    form.append('kind', kind)
    form.append('file', image, `${kind.toLowerCase()}.jpg`)
    return request(ENDPOINTS.verificationDocuments, { method: 'POST', body: form, timeoutMs: 60_000 })
  },

  async submitVerification(ids: { nicFrontId: string; nicBackId: string; ownerPhotoId: string; photoTakenWithin4Months: true }): Promise<{ status: 'PENDING_REVIEW' }> {
    if (USE_MOCK) { await wait(600); return { status: 'PENDING_REVIEW' } }
    return request(ENDPOINTS.verificationSubmit, { method: 'POST', json: ids })
  },
}
