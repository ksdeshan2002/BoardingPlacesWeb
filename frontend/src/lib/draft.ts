import { useCallback, useState } from 'react'

/**
 * Form drafts that survive moving between pages ("Go back" in the auth popup)
 * until the user finishes or explicitly exits the process.
 *
 * - Every field is kept in memory for the life of the tab.
 * - Non-sensitive fields are also mirrored to sessionStorage, so a refresh keeps
 *   them. Fields listed as `sensitive` (passwords, verification tokens) are never
 *   written to storage.
 * - A draft equal to its initial value is deleted, so "is there anything to
 *   lose?" is simply "does a draft exist?".
 */

type Primitive = string | number | boolean
type DraftShape = Record<string, Primitive>

const PREFIX = 'bodimhub:draft:'
const mem = new Map<string, DraftShape>()

function storageKeys(): string[] {
  try {
    return Object.keys(sessionStorage).filter((k) => k.startsWith(PREFIX))
  } catch {
    return []
  }
}

/** Only accept stored keys that exist in `initial` with the same type (storage can be tampered with). */
function sanitize<T extends DraftShape>(raw: unknown, initial: T): Partial<T> {
  if (!raw || typeof raw !== 'object') return {}
  const out: Partial<T> = {}
  for (const k of Object.keys(initial) as (keyof T)[]) {
    const v = (raw as Record<string, unknown>)[k as string]
    if (typeof v === typeof initial[k] && (typeof v !== 'string' || v.length <= 500)) out[k] = v as T[keyof T]
  }
  return out
}

function load<T extends DraftShape>(key: string, initial: T): T {
  const inMem = mem.get(key)
  if (inMem) return { ...initial, ...sanitize(inMem, initial) }
  try {
    const raw = sessionStorage.getItem(PREFIX + key)
    if (raw) return { ...initial, ...sanitize(JSON.parse(raw), initial) }
  } catch {
    /* ignore broken storage */
  }
  return initial
}

function save<T extends DraftShape>(key: string, value: T, initial: T, sensitive: readonly (keyof T)[]) {
  const empty = (Object.keys(initial) as (keyof T)[]).every((k) => value[k] === initial[k])
  try {
    if (empty) {
      mem.delete(key)
      sessionStorage.removeItem(PREFIX + key)
      return
    }
    mem.set(key, value)
    const safe: Partial<T> = { ...value }
    for (const k of sensitive) delete safe[k]
    sessionStorage.setItem(PREFIX + key, JSON.stringify(safe))
  } catch {
    /* storage full / disabled — memory copy still works */
  }
}

export function useDraft<T extends DraftShape>(key: string, initial: T, sensitive: readonly (keyof T)[] = []) {
  const [value, setValue] = useState<T>(() => load(key, initial))
  const update = useCallback(
    (patch: Partial<T>) =>
      setValue((prev) => {
        const next = { ...prev, ...patch }
        save(key, next, initial, sensitive)
        return next
      }),
    // initial/sensitive are module constants at every call site
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  )
  return [value, update] as const
}

/** True if any draft whose key starts with `prefix` holds user input. */
export function hasDraft(prefix: string) {
  return [...mem.keys()].some((k) => k.startsWith(prefix)) || storageKeys().some((k) => k.startsWith(PREFIX + prefix))
}

/** Delete every draft whose key starts with `prefix` (e.g. "auth:"). */
export function clearDrafts(prefix: string) {
  for (const k of [...mem.keys()]) if (k.startsWith(prefix)) mem.delete(k)
  try {
    for (const k of storageKeys()) if (k.startsWith(PREFIX + prefix)) sessionStorage.removeItem(k)
  } catch {
    /* ignore */
  }
}
