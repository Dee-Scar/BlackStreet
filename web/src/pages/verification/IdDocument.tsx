import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { toast } from 'sonner'
import { IdCard, Car, BookUser, UploadCloud, Smartphone, ArrowRight, X, CheckCircle2, QrCode } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { Button, Panel, Radio, Modal } from '@/components/ui'
import { Shine } from '@/components/fx'
import { VHeader, Tips } from './shared'
import { cn } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { uploadKycDoc } from '@/lib/kycLive'

const docs = [
  { id: 'nin', icon: IdCard, t: 'NIN slip', s: 'Fastest — usually instant' },
  { id: 'dl', icon: Car, t: 'Driver’s licence', s: 'Front and back' },
  { id: 'pp', icon: BookUser, t: 'Passport', s: 'Photo page only' },
]

export default function IdDocument() {
  useTitle('Verification', 'Step 2 of 4 · Tier 2')
  const nav = useNavigate()
  const [doc, setDoc] = useState('nin')
  const [file, setFile] = useState<{ name: string; url: string; size: number } | null>(null)
  const [drag, setDrag] = useState(false)
  const [qr, setQr] = useState(false)
  const [progress, setProgress] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const raw = useRef<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const next = async () => {
    if (LIVE && raw.current) {
      setUploading(true)
      try {
        const docPath = await uploadKycDoc(raw.current)
        const prev = JSON.parse(sessionStorage.getItem('bs-kyc') ?? '{}')
        sessionStorage.setItem('bs-kyc', JSON.stringify({ ...prev, docPath, docKind: doc }))
      } catch (e) { setUploading(false); return toast.error('Upload failed', { description: String((e as Error).message ?? e) }) }
      setUploading(false)
    }
    nav('/verification/liveness')
  }
  const d = docs.find((x) => x.id === doc)!

  const take = (f?: File) => {
    if (!f) return
    if (!/image\/(png|jpe?g|webp)/.test(f.type)) return toast.error('Use a JPG or PNG photo')
    if (f.size > 10 * 1024 * 1024) return toast.error('That file is over 10 MB')
    raw.current = f
    setFile({ name: f.name, url: URL.createObjectURL(f), size: f.size })
    setProgress(0)
    let p = 0
    const t = setInterval(() => { p += 12 + Math.random() * 18; setProgress(Math.min(100, p)); if (p >= 100) clearInterval(t) }, 120)
  }

  return (
    <div>
      <VHeader title="Upload your ID" sub="One clear photo of a valid government document. We check it against the details you just entered." step={1} />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="Choose your document" sub="It must be valid and not expired" bodyClass="grid grid-cols-3 gap-3">
            {docs.map((x) => (
              <button key={x.id} onClick={() => setDoc(x.id)} className={cn('rounded-[12px] border p-4 text-left transition-all', doc === x.id ? 'border-gold bg-gold/[0.08]' : 'border-line bg-surface-2 hover:border-line-strong')}>
                <div className="flex justify-between"><x.icon className={cn('size-5', doc === x.id ? 'text-gold' : 'text-ink-2')} /><Radio on={doc === x.id} /></div>
                <p className="mt-3 font-display text-[15px] font-semibold">{x.t}</p>
                <p className="text-xs text-ink-3">{x.s}</p>
              </button>
            ))}
          </Panel>
          <Panel title={`Upload ${d.t}`} bodyClass="space-y-3">
            <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => take(e.target.files?.[0])} />
            <AnimatePresence mode="wait">
              {!file ? (
                <m.button key="drop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => input.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]) }}
                  className={cn('flex h-[200px] w-full flex-col items-center justify-center rounded-[12px] border border-dashed transition-all', drag ? 'scale-[1.01] border-gold bg-gold/[0.06]' : 'border-line-strong bg-surface-2 hover:border-ink-3')}>
                  <m.span animate={drag ? { y: -6 } : { y: 0 }} className="grid size-11 place-items-center rounded-full bg-surface-3"><UploadCloud className="size-5 text-ink-2" /></m.span>
                  <p className="mt-4 font-display font-semibold">Drag a photo here or browse</p>
                  <p className="mt-1 text-xs text-ink-3">JPG or PNG · up to 10 MB · all four corners visible</p>
                </m.button>
              ) : (
                <m.div key="file" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="flex gap-4 rounded-[12px] border border-line bg-surface-2 p-4">
                  <img src={file.url} alt="Uploaded document preview" className="h-[120px] w-[180px] rounded-[8px] object-cover" />
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div><p className="font-medium">{file.name}</p><p className="text-xs text-ink-3">{(file.size / 1024 / 1024).toFixed(2)} MB · {d.t}</p></div>
                      <button onClick={() => setFile(null)} className="rounded-md p-1 text-ink-3 hover:bg-surface-3 hover:text-ink" aria-label="Remove"><X className="size-4" /></button>
                    </div>
                    <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-surface-3"><m.div className="h-full bg-green" animate={{ width: `${progress}%` }} /></div>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-2">{progress >= 100 ? <><CheckCircle2 className="size-3.5 text-green" />Uploaded · quality check passed</> : `Uploading… ${Math.round(progress)}%`}</p>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
            <div className="flex items-center gap-3 rounded-[12px] border border-line bg-surface-2 px-4 py-3.5">
              <Smartphone className="size-5 text-ink-2" />
              <div className="flex-1"><p className="text-sm font-semibold">Use your phone instead</p><p className="text-xs text-ink-3">Scan a QR code and photograph the document directly</p></div>
              <button onClick={() => setQr(true)} className="text-[13px] font-semibold text-gold">Show QR</button>
            </div>
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Photo tips"><Tips good={['Lay it flat on a dark surface', 'All four corners inside the frame', 'No glare on the photo or hologram']} bad={['No screenshots or photocopies', 'Nothing covering the document']} /></Panel>
          <Button block size="lg" icon={ArrowRight} className="group" disabled={!file || progress < 100} loading={uploading} onClick={() => void next()}>Continue to selfie<Shine /></Button>
          <button onClick={() => nav('/verification/details')} className="block w-full py-2 text-center text-[15px] text-ink-2 hover:text-ink">Back to details</button>
        </div>
      </div>
      <Modal open={qr} onClose={() => setQr(false)} width={380}>
        <div className="text-center">
          <p className="font-display text-xl font-bold">Scan with your phone</p>
          <p className="mt-1 text-sm text-ink-2">Opens a secure capture page — link expires in 10 minutes.</p>
          <div className="mx-auto mt-6 grid size-48 place-items-center rounded-[16px] bg-white"><QrCode className="size-40 text-black" strokeWidth={1.2} /></div>
          <Button variant="outline" className="mt-6" onClick={() => setQr(false)}>Done</Button>
        </div>
      </Modal>
    </div>
  )
}
