import { useRef, useState, type ReactNode } from 'react'
import { Check, ImagePlus, Loader2, Star, Trash2, Upload, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from './Layout'
import { cx } from './ui'

/**
 * Single image upload box with preview (used for NIC front/back and the owner photo).
 * Hands the raw File to `onFile`; the caller validates it (lib/imageGuard) and
 * passes back the preview URL as `file`.
 */
export function UploadBox({ label, hint, icon: Icon = Upload, file, onFile, busy, error, disabled, accept = 'image/jpeg,image/png,image/webp' }: {
  label: string; hint: string; icon?: LucideIcon; file?: string; onFile: (file: File) => void; busy?: boolean; error?: string; disabled?: boolean; accept?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div>
      <button type="button" onClick={() => ref.current?.click()} disabled={busy || disabled} aria-label={file ? `Replace ${label}` : `Upload ${label}`}
        className={cx('group relative flex aspect-[16/10] w-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl border-2 border-dashed p-4 text-center transition disabled:cursor-not-allowed',
          error ? 'border-danger bg-red-50' : file ? 'border-mint-600 bg-mint-50' : 'border-line bg-white hover:border-iris-300 hover:bg-iris-50')}>
        <input ref={ref} type="file" accept={accept} className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f) }} />
        {file ? (
          <>
            <img src={file} alt="" className="absolute inset-0 size-full object-cover" />
            <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-mint-600 px-2.5 py-1 text-xs font-semibold text-white"><Check size={13} /> Added</span>
            <span className="absolute bottom-3 rounded-full bg-white px-3 py-1.5 text-xs font-semibold opacity-0 transition group-hover:opacity-100">Replace</span>
          </>
        ) : (
          <>
            <span className="grid size-12 place-items-center rounded-2xl bg-iris-50 text-iris-600"><Icon size={24} /></span>
            <b className="text-[15px]">{label}</b>
            <span className="text-xs text-ink-400">{hint}</span>
          </>
        )}
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-white/80 text-sm font-semibold text-iris-700">
            <span className="flex items-center gap-2"><Loader2 size={18} className="animate-spin" /> Checking photo…</span>
          </span>
        )}
      </button>
      {error && <p role="alert" className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
    </div>
  )
}

/** Multi-photo uploader with cover selection. */
export function PhotoGrid({ photos, setPhotos }: { photos: string[]; setPhotos: (p: string[]) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  const add = (files: FileList | null) => files && setPhotos([...photos, ...Array.from(files).slice(0, 20 - photos.length).map((f) => URL.createObjectURL(f))])
  return (
    <div>
      <button type="button" onClick={() => ref.current?.click()} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files) }}
        className={cx('flex w-full cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed px-4 py-10 text-center transition', drag ? 'border-iris-600 bg-iris-50' : 'border-line bg-white hover:border-iris-300')}>
        <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={(e) => add(e.target.files)} />
        <span className="grid size-14 place-items-center rounded-2xl bg-iris-50 text-iris-600"><ImagePlus size={26} /></span>
        <b>Drag photos here or click to upload</b>
        <span className="text-sm text-ink-400">JPG or PNG · at least 5 photos · max 20 · landscape looks best</span>
      </button>
      {photos.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {photos.map((p, i) => (
            <div key={p} className="group relative aspect-[4/3] overflow-hidden rounded-2xl">
              <img src={p} alt="" className="size-full object-cover" />
              {i === 0 && <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-coral-500 px-2 py-0.5 text-[11px] font-bold text-white"><Star size={11} className="fill-white" /> Cover</span>}
              <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                {i > 0 && <button type="button" onClick={() => setPhotos([p, ...photos.filter((x) => x !== p)])} className="cursor-pointer rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold">Make cover</button>}
                <button type="button" onClick={() => setPhotos(photos.filter((x) => x !== p))} className="grid size-7 cursor-pointer place-items-center rounded-full bg-white text-danger" aria-label="Remove"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Distraction-free layout for multi-step owner flows. */
export function FocusShell({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="min-h-screen bg-sand">
      <header className="sticky top-0 z-[1000] border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          <Logo />
          <div className="flex items-center gap-2">{right ?? <Link to="/owner" className="rounded-full px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-sand-200">Save & exit</Link>}</div>
        </div>
      </header>
      {children}
    </div>
  )
}
