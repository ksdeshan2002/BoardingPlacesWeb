/**
 * Form validators shared by the auth popup and owner onboarding.
 * The backend must run the same checks again — these only help the user.
 */

/** Old NIC (9 digits + V/X) or new NIC (12 digits). */
export const nicOk = (v: string) => /^(\d{9}[vVxX]|\d{12})$/.test(v.trim())

/**
 * Sri Lankan mobile number → E.164 (+947XXXXXXXX), or null if it is not one.
 * Accepts 0771234567, 077 123 4567, +94771234567, 94771234567.
 */
export function normalizeLkMobile(v: string): string | null {
  const s = v.replace(/[\s\-().]/g, '')
  const m = /^(?:\+94|0094|94|0)?(7\d{8})$/.exec(s)
  return m ? `+94${m[1]}` : null
}

/** +94771234542 → "077 123 4542" */
export function formatLkMobile(e164: string) {
  const d = `0${e164.replace(/^\+94/, '')}`
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`
}

/** +94771234542 → "077 ••• •• 42" */
export function maskLkMobile(e164: string) {
  const d = `0${e164.replace(/^\+94/, '')}`
  return `${d.slice(0, 3)} ••• •• ${d.slice(-2)}`
}

export const isEmail = (v: string) => {
  const s = v.trim()
  return s.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(s)
}

/** 0–4, used by the strength meter. */
export const passwordScore = (v: string) =>
  [v.length >= 8, /[A-Z]/.test(v), /[0-9]/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length

/** Minimum the app accepts: 8–128 characters with at least one letter and one number. */
export const passwordOk = (v: string) => v.length >= 8 && v.length <= 128 && /[A-Za-z]/.test(v) && /\d/.test(v)

/** yyyy-mm-dd for <input type="date"> limits. */
export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Latest date of birth allowed for someone who must be `years` old today. */
export function latestDobFor(years: number, today = new Date()) {
  return isoDate(new Date(today.getFullYear() - years, today.getMonth(), today.getDate()))
}

/** Max lengths for free-text fields (also enforced by the API). */
export const MAX = { name: 100, email: 254, address: 200, city: 60, password: 128 } as const
