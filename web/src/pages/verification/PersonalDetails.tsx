import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { User, CalendarDays, Flag, Hash, MapPin, Building2, Map, Scale, ShieldCheck, TrendingUp, ArrowRight } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Button, Field, IconBox, Panel, Select } from '@/components/ui'
import { Shine } from '@/components/fx'
import { VHeader } from './shared'

export default function PersonalDetails() {
  useTitle('Verification', 'Step 1 of 4 · Tier 2')
  const user = useApp((s) => s.user)
  const nav = useNavigate()
  const saved = JSON.parse(sessionStorage.getItem('bs-kyc') ?? 'null')
  const [f, setF] = useState(saved ?? { first: user.name.split(' ')[0], last: user.name.split(' ').slice(1).join(' '), dob: '1994-03-14', nat: 'Nigeria', bvn: '', street: '', city: '', state: 'Lagos', post: '' })
  const [touched, setTouched] = useState(false)
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const errs = {
    first: !f.first.trim() && 'Required', last: !f.last.trim() && 'Required',
    bvn: f.bvn.replace(/\D/g, '').length !== 11 && 'BVN must be 11 digits',
    street: f.street.trim().length < 4 && 'Enter your street address', city: !f.city.trim() && 'Required',
  }
  const ok = !Object.values(errs).some(Boolean)
  const next = () => {
    setTouched(true)
    if (!ok) return toast.error('A few details need attention')
    sessionStorage.setItem('bs-kyc', JSON.stringify(f))
    nav('/verification/id')
  }

  return (
    <div>
      <VHeader title="Your details" sub="Use your legal name exactly as it appears on the ID you will upload next." step={0} />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="Personal information" sub="Must match your government ID" bodyClass="grid grid-cols-2 gap-4">
            <Field label="Legal first name" icon={User} value={f.first} onChange={set('first')} error={touched && errs.first} />
            <Field label="Legal last name" icon={User} value={f.last} onChange={set('last')} error={touched && errs.last} />
            <Field label="Date of birth" icon={CalendarDays} type="date" value={f.dob} onChange={set('dob')} className="[color-scheme:dark]" />
            <div><p className="mb-2 text-[13px] font-medium">Nationality</p><Select value={f.nat} onChange={(v) => setF({ ...f, nat: v })} icon={Flag} options={['Nigeria', 'Ghana', 'Kenya', 'South Africa', 'Senegal', 'Egypt']} className="[&>div]:h-12" /></div>
            <Field wrapClass="col-span-2" label="Bank Verification Number (BVN)" icon={Hash} inputMode="numeric" maxLength={11} placeholder="11-digit BVN" value={f.bvn} onChange={(e) => setF({ ...f, bvn: e.target.value.replace(/\D/g, '') })} valid={f.bvn.length === 11} error={touched && errs.bvn} hint="Dial *565*0# on your registered line to retrieve it. We only check the name match." />
          </Panel>
          <Panel title="Residential address" sub="Where you actually live — not a PO box or office" bodyClass="space-y-4">
            <Field label="Street address" icon={MapPin} placeholder="14B Ogunlana Drive" value={f.street} onChange={set('street')} error={touched && errs.street} />
            <div className="grid grid-cols-3 gap-4">
              <Field label="City" icon={Building2} placeholder="Surulere" value={f.city} onChange={set('city')} error={touched && errs.city} />
              <div><p className="mb-2 text-[13px] font-medium">State</p><Select value={f.state} onChange={(v) => setF({ ...f, state: v })} icon={Map} options={['Lagos', 'Abuja FCT', 'Rivers', 'Oyo', 'Kano', 'Enugu', 'Kaduna']} /></div>
              <Field label="Postcode" icon={Hash} placeholder="101241" value={f.post} onChange={set('post')} />
            </div>
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="Why we ask" bodyClass="space-y-4">
            {[[Scale, 'Regulation', 'Licensed money services must identify who is trading. This is not optional.'], [ShieldCheck, 'Dispute protection', 'A verified name is what lets a reviewer rule in your favour when an order goes wrong.'], [TrendingUp, 'Higher limits', 'Tier 2 raises your daily ceiling from ₦50,000 to ₦5,000,000.']].map(([I, t, b]) => (
              <div key={t as string} className="flex gap-3"><IconBox icon={I as typeof Scale} tone="neutral" size={32} /><div><p className="text-sm font-semibold">{t as string}</p><p className="text-[13px] text-ink-3">{b as string}</p></div></div>
            ))}
          </Panel>
          <Button block size="lg" icon={ArrowRight} className="group" onClick={next}>Continue to document<Shine /></Button>
          <button onClick={() => { sessionStorage.setItem('bs-kyc', JSON.stringify(f)); toast.success('Progress saved'); nav('/home') }} className="block w-full py-2 text-center text-[15px] text-ink-2 hover:text-ink">Save and finish later</button>
        </div>
      </div>
    </div>
  )
}
