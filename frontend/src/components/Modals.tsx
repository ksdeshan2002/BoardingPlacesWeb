import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Button, Checkbox, Modal, Stars, TextArea, cx } from './ui'

const CATS = ['Safety', 'Cleanliness', 'Owner', 'Value for money', 'Location'] as const

export function ReviewModal({ open, onClose, place }: { open: boolean; onClose: () => void; place: string }) {
  const [scores, setScores] = useState<Record<string, number>>({})
  const [text, setText] = useState('')
  const [stayed, setStayed] = useState(false)
  const [done, setDone] = useState(false)
  const ready = CATS.every((c) => scores[c]) && text.trim().length >= 30 && stayed
  const close = () => { onClose(); setTimeout(() => { setDone(false); setScores({}); setText(''); setStayed(false) }, 200) }
  return (
    <Modal open={open} onClose={close} title={done ? 'Thank you!' : `Review ${place}`}
      footer={!done && <><Button variant="ghost" className="flex-1" onClick={close}>Cancel</Button><Button className="flex-1" disabled={!ready} onClick={() => setDone(true)}>Submit review</Button></>}>
      {done ? (
        <div className="py-6 text-center">
          <CheckCircle2 size={48} className="mx-auto text-mint-600" />
          <p className="mt-3 font-semibold">Your review was sent for a quick check.</p>
          <p className="mt-1 text-sm text-ink-600">It usually appears within 24 hours.</p>
          <Button className="mt-5" onClick={close}>Done</Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="space-y-3">
            {CATS.map((c) => (
              <div key={c} className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">{c}</span>
                <Stars value={scores[c] ?? 0} onChange={(v) => setScores({ ...scores, [c]: v })} />
              </div>
            ))}
          </div>
          <TextArea label="Your experience" placeholder="What was it like to live here? Think about safety, the owner, noise, Wi-Fi…" value={text} onChange={(e) => setText(e.target.value)} help={`${text.trim().length}/30 characters minimum`} />
          <Checkbox checked={stayed} onChange={() => setStayed(!stayed)} label="I confirm I stayed at this place" />
        </div>
      )}
    </Modal>
  )
}

const REASONS = ['Fake or misleading photos', 'Place is already full / not available', 'Wrong price or location', 'Owner asked for money before visiting', 'Unsafe or inappropriate', 'Something else']

export function ReportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const [done, setDone] = useState(false)
  const close = () => { onClose(); setTimeout(() => { setDone(false); setReason('') }, 200) }
  return (
    <Modal open={open} onClose={close} title={done ? 'Report received' : 'Report this listing'}
      footer={!done && <><Button variant="ghost" className="flex-1" onClick={close}>Cancel</Button><Button className="flex-1" disabled={!reason} onClick={() => setDone(true)}>Send report</Button></>}>
      {done ? (
        <p className="py-4 text-center text-ink-600">Thanks — our team will review this listing within 24 hours. Reports are anonymous.</p>
      ) : (
        <div className="space-y-2">
          {REASONS.map((r) => (
            <button key={r} onClick={() => setReason(r)} className={cx('flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition', reason === r ? 'border-iris-600 bg-iris-50 font-semibold text-iris-700' : 'border-line hover:border-iris-300')}>
              <span className={cx('size-4 shrink-0 rounded-full border-2', reason === r ? 'border-[5px] border-iris-600' : 'border-line')} /> {r}
            </button>
          ))}
          {reason === 'Something else' && <TextArea placeholder="Tell us more" />}
        </div>
      )}
    </Modal>
  )
}
