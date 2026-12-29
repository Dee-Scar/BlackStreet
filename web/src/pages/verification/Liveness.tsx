import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Video, Rotate3d, CheckCircle2, ScanFace, VideoOff } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Badge, Button, Panel } from '@/components/ui'
import { Shine } from '@/components/fx'
import { VHeader, Tips } from './shared'
import { toast } from 'sonner'
import { LIVE } from '@/lib/env'
import { captureFrame, submitKycLive } from '@/lib/kycLive'

const prompts = ['Look straight at the camera', 'Turn your head slowly to the left', 'Now slowly to the right']

export default function Liveness() {
  useTitle('Verification', 'Step 3 of 4 · Tier 2')
  const nav = useNavigate()
  const submitKyc = useApp((s) => s.submitKyc)
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [cam, setCam] = useState<'idle' | 'ready' | 'denied'>('idle')
  const [phase, setPhase] = useState<'wait' | 'run' | 'done'>('wait')
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const submitLive = async () => {
    setBusy(true)
    const r = await submitKycLive(captureFrame(video.current))
    stream.current?.getTracks().forEach((t) => t.stop())
    setBusy(false)
    if (r.status === 'approved') { toast.success('Verification approved', { description: 'Tier 2 is active.' }); nav('/verification/approved') }
    else if (r.status === 'review') nav('/verification/review')
    else { toast.error('Verification unsuccessful', { description: r.reason }); nav('/verification/details') }
  }

  useEffect(() => {
    let cancelled = false
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user', width: 640 } })
      .then((s) => { if (cancelled) { s.getTracks().forEach((t) => t.stop()); return } stream.current = s; if (video.current) video.current.srcObject = s; setCam('ready') })
      .catch(() => setCam('denied'))
    return () => { cancelled = true; stream.current?.getTracks().forEach((t) => t.stop()) }
  }, [])

  const start = () => {
    setPhase('run'); setStep(0)
    prompts.forEach((_, i) => setTimeout(() => setStep(i), i * 1800))
    setTimeout(() => setPhase('done'), prompts.length * 1800 + 400)
  }

  return (
    <div>
      <VHeader title="Prove it's you" sub="A short liveness check confirms the person holding the ID is you. It takes about ten seconds." step={2} />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <Panel title="Camera" sub="Nothing is recorded until you press start"
          action={cam === 'denied' ? <Badge tone="amber" icon={VideoOff}>Simulated camera</Badge> : <Badge tone="green" icon={Video}>Camera {cam === 'ready' ? 'ready' : 'starting…'}</Badge>}>
          <div className="relative h-[346px] overflow-hidden rounded-[12px] border border-line bg-[#0d0d0d] text-white">
            <video ref={video} autoPlay muted playsInline className="absolute inset-0 size-full -scale-x-100 object-cover opacity-80" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_110px_134px_at_50%_48%,transparent_98%,#0d0d0dd9_100%)]" />
            <m.div className="absolute top-1/2 left-1/2 h-[268px] w-[220px] -translate-x-1/2 -translate-y-[54%] rounded-[50%] border-[3px]"
              animate={{ borderColor: phase === 'done' ? '#24c78a' : '#d5ad62', scale: phase === 'run' ? [1, 1.03, 1] : 1 }} transition={{ scale: { repeat: Infinity, duration: 1.4 } }} />
            {phase === 'run' && (
              <svg className="absolute top-1/2 left-1/2 h-[284px] w-[236px] -translate-x-1/2 -translate-y-[54%]" viewBox="0 0 236 284">
                <m.ellipse cx="118" cy="142" rx="116" ry="140" fill="none" stroke="#24c78a" strokeWidth="3" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: prompts.length * 1.8, ease: 'linear' }} />
              </svg>
            )}
            <AnimatePresence>
              {phase === 'done' && (
                <m.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="absolute inset-0 grid place-items-center">
                  <span className="grid size-16 place-items-center rounded-full bg-green text-on-gold"><CheckCircle2 className="size-8" /></span>
                </m.div>
              )}
            </AnimatePresence>
            {cam === 'denied' && phase === 'wait' && <ScanFace className="absolute top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-[60%] text-ink-3" />}
            <p className="absolute inset-x-0 bottom-4 text-center text-xs text-ink-3">{phase === 'done' ? 'Liveness captured — 98% match' : 'Line your face up with the oval'}</p>
          </div>
          <div className="mt-4 flex items-center gap-4 rounded-[12px] bg-gold/[0.1] px-4 py-3.5">
            <span className="grid size-8 place-items-center rounded-full bg-gold text-on-gold"><Rotate3d className="size-4" /></span>
            <div className="flex-1">
              <AnimatePresence mode="wait">
                <m.p key={phase + step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="text-sm font-semibold">
                  {phase === 'done' ? 'All done — looking good' : phase === 'run' ? prompts[step] : 'Press start when you’re ready'}
                </m.p>
              </AnimatePresence>
              <p className="text-xs text-ink-3">Follow each instruction as it appears. Keep your eyes open.</p>
            </div>
            <span className="font-mono text-xs text-gold">{phase === 'wait' ? 0 : Math.min(3, step + 1)} of 3</span>
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel title="Before you start"><Tips good={['Find even lighting — face a window if you can', 'Remove hats, sunglasses and face coverings', 'Hold the device at eye level']} bad={['No filters, masks or other people in frame', 'Do not photograph a photo or a screen']} /></Panel>
          {phase === 'done' ? (
            <Button block size="lg" icon={CheckCircle2} className="group" loading={busy} onClick={() => { if (LIVE) { void submitLive(); return } stream.current?.getTracks().forEach((t) => t.stop()); submitKyc(); nav('/verification/review') }}>Submit for review<Shine /></Button>
          ) : (
            <Button block size="lg" icon={Video} loading={phase === 'run'} onClick={start}>{phase === 'run' ? 'Checking…' : 'Start liveness check'}</Button>
          )}
          <button onClick={() => nav('/verification/id')} className="block w-full py-2 text-center text-[15px] text-ink-2 hover:text-ink">Back to document</button>
        </div>
      </div>
    </div>
  )
}
