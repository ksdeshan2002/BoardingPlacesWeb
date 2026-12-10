/**
 * Client-side checks for ID-verification photos (NIC front/back, owner photo).
 *
 * Goals:
 *  - Never trust the file name or the browser's MIME type: read the real file
 *    signature ("magic bytes") and allow only JPEG, PNG and WebP. SVG, HTML,
 *    PDFs and renamed executables are rejected.
 *  - Reject oversized files and "decompression bombs" (tiny files that expand to
 *    huge pixel counts) BEFORE decoding, by reading width/height from the header.
 *  - Read the EXIF capture date (JPEG) to enforce "taken within N months".
 *  - Re-encode to a fresh JPEG (max 2000px) through a canvas. This strips all
 *    metadata (GPS location etc.), drops anything appended to the file
 *    (polyglot payloads) and keeps uploads small (~300–600 KB).
 *
 * This protects honest users and reduces load. It is NOT a security boundary:
 * anyone can call the API directly, so the server must repeat these checks
 * (see docs/api.md → "Upload security").
 */

export const IMAGE_LIMITS = {
  /** Reject files above this before reading them. Server limit should match. */
  maxBytes: 5 * 1024 * 1024,
  /** Below this a "photo" is almost certainly not a readable ID image. */
  minBytes: 10 * 1024,
  /** Largest side and total pixels allowed before decoding (bomb protection). */
  maxSide: 12000,
  maxPixels: 50_000_000,
  /** Re-encoded output. */
  outputMaxSide: 2000,
  outputQuality: 0.85,
  /** How much of the file we read to find the header + EXIF. */
  headBytes: 1024 * 1024,
} as const

export const ACCEPT_ATTR = 'image/jpeg,image/png,image/webp'

type Kind = 'jpeg' | 'png' | 'webp'
interface HeaderInfo { width: number; height: number; takenAt?: Date }

export interface CheckedImage {
  /** Clean re-encoded JPEG — upload this, never the original file. */
  blob: Blob
  /** Object URL for the preview. Revoke it when replaced. */
  url: string
  width: number
  height: number
  /** Capture date from EXIF, when the photo has one. */
  takenAt?: Date
}

export type CheckResult = { ok: true; image: CheckedImage } | { ok: false; error: string }

export interface CheckOptions {
  /** Smallest allowed short side in pixels (text on a NIC must be readable). */
  minSide?: number
  /** If set and the photo has an EXIF date, it must be newer than this many months. */
  maxAgeMonths?: number
  now?: Date
}

const ascii = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n))

function sniff(b: Uint8Array): Kind | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg'
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return 'png'
  if (b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'webp'
  return null
}

function pngInfo(b: Uint8Array, v: DataView): HeaderInfo | null {
  if (b.length < 24 || ascii(b, 12, 4) !== 'IHDR') return null
  return { width: v.getUint32(16), height: v.getUint32(20) }
}

function webpInfo(b: Uint8Array, v: DataView): HeaderInfo | null {
  if (b.length < 30) return null
  const chunk = ascii(b, 12, 4)
  if (chunk === 'VP8 ') return { width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff }
  if (chunk === 'VP8L') {
    const [b0, b1, b2, b3] = [b[21], b[22], b[23], b[24]]
    return { width: 1 + (((b1 & 0x3f) << 8) | b0), height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)) }
  }
  if (chunk === 'VP8X') return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) }
  return null
}

/** Reads DateTimeOriginal (or DateTimeDigitized / DateTime) from a TIFF/EXIF block. */
function exifDate(v: DataView, start: number, length: number): Date | undefined {
  const end = Math.min(v.byteLength, start + length)
  try {
    const order = v.getUint16(start)
    const le = order === 0x4949
    if (!le && order !== 0x4d4d) return
    const u16 = (o: number) => v.getUint16(start + o, le)
    const u32 = (o: number) => v.getUint32(start + o, le)
    if (u16(2) !== 42) return

    type Entry = { count: number; offset: number }
    const readIfd = (off: number) => {
      const tags = new Map<number, Entry>()
      if (start + off + 2 > end) return tags
      const n = u16(off)
      if (n > 512) return tags // corrupt / hostile
      for (let k = 0; k < n; k++) {
        const e = off + 2 + k * 12
        if (start + e + 12 > end) break
        tags.set(u16(e), { count: u32(e + 4), offset: u32(e + 8) })
      }
      return tags
    }
    const readAscii = (en?: Entry) => {
      if (!en || en.count < 19 || en.count > 64 || start + en.offset + 19 > end) return
      let s = ''
      for (let i = 0; i < 19; i++) s += String.fromCharCode(v.getUint8(start + en.offset + i))
      const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(s)
      if (!m) return
      const [y, mo, d, h, mi, se] = m.slice(1).map(Number)
      if (y < 1990 || y > 2100) return
      const date = new Date(y, mo - 1, d, h, mi, se)
      return Number.isNaN(date.getTime()) ? undefined : date
    }

    const ifd0 = readIfd(u32(4))
    const exifPtr = ifd0.get(0x8769)
    const exif = exifPtr ? readIfd(exifPtr.offset) : new Map<number, Entry>()
    return readAscii(exif.get(0x9003)) ?? readAscii(exif.get(0x9004)) ?? readAscii(ifd0.get(0x0132))
  } catch {
    return undefined
  }
}

function jpegInfo(b: Uint8Array, v: DataView): HeaderInfo | null {
  let i = 2
  let takenAt: Date | undefined
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null
    const m = b[i + 1]
    if (m === 0xff) { i++; continue } // fill byte
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue } // markers without length
    if (m === 0xd9 || m === 0xda) return null // end of image / scan data before a frame header
    const len = v.getUint16(i + 2)
    if (len < 2) return null
    if (m === 0xe1 && !takenAt && ascii(b, i + 4, 6) === 'Exif\0\0') takenAt = exifDate(v, i + 10, len - 8)
    const isSof = m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc
    if (isSof) {
      if (i + 9 > b.length) return null
      return { height: v.getUint16(i + 5), width: v.getUint16(i + 7), takenAt }
    }
    i += 2 + len
  }
  return null
}

async function reencode(file: Blob): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file) // throws if the data is not a decodable image
  try {
    const scale = Math.min(1, IMAGE_LIMITS.outputMaxSide / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('no canvas')
    ctx.fillStyle = '#fff' // transparent PNG areas become white, not black
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(bitmap, 0, 0, width, height)
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('encode failed'))), 'image/jpeg', IMAGE_LIMITS.outputQuality))
    return { blob, width, height }
  } finally {
    bitmap.close()
  }
}

const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export async function checkImage(file: File, { minSide = 600, maxAgeMonths, now = new Date() }: CheckOptions = {}): Promise<CheckResult> {
  const fail = (error: string): CheckResult => ({ ok: false, error })
  if (!file || file.size === 0) return fail('That file is empty.')
  if (file.size > IMAGE_LIMITS.maxBytes) return fail('This photo is larger than 5 MB. Please choose a smaller one.')
  if (file.size < IMAGE_LIMITS.minBytes) return fail('This file is too small to be a clear photo.')

  let head: Uint8Array
  try {
    head = new Uint8Array(await file.slice(0, IMAGE_LIMITS.headBytes).arrayBuffer())
  } catch {
    return fail('We couldn’t open this file. Please try again.')
  }
  const kind = sniff(head)
  if (!kind) return fail('Only JPG, PNG or WebP photos are allowed.')

  const view = new DataView(head.buffer, head.byteOffset, head.byteLength)
  const info = kind === 'jpeg' ? jpegInfo(head, view) : kind === 'png' ? pngInfo(head, view) : webpInfo(head, view)
  if (!info || !info.width || !info.height) return fail('We couldn’t read this photo. Please try a different one.')

  if (info.width > IMAGE_LIMITS.maxSide || info.height > IMAGE_LIMITS.maxSide || info.width * info.height > IMAGE_LIMITS.maxPixels)
    return fail('This image’s resolution is too large. Please upload a normal camera photo.')
  if (Math.min(info.width, info.height) < minSide)
    return fail(`This photo is too small (${info.width}×${info.height}). Use one at least ${minSide}px on its shortest side.`)

  if (maxAgeMonths && info.takenAt) {
    const cutoff = new Date(now)
    cutoff.setMonth(cutoff.getMonth() - maxAgeMonths)
    if (info.takenAt < cutoff) return fail(`This photo was taken on ${fmtDate(info.takenAt)}. Please use one taken within the last ${maxAgeMonths} months.`)
  }

  try {
    const out = await reencode(file)
    return { ok: true, image: { ...out, url: URL.createObjectURL(out.blob), takenAt: info.takenAt } }
  } catch {
    return fail('This file is damaged or is not a real photo.')
  }
}
