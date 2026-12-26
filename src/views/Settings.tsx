import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { WEEKDAYS, WEEK_ORDER, fullDate, key } from '../lib/dates'
import { downloadFile, emptyData, sanitize } from '../lib/store'
import { TEMPLATES } from '../lib/templates'
import type { Data, Goal, Profile, Sex } from '../lib/types'
import { Heading, Icon, button, card, field, solid } from '../components/ui'

export function Settings({ data, setData, exportPdf, install, busy }: { data: Data; setData: (d: Data) => void; exportPdf: () => void; install: () => void; busy: boolean }) {
  const p = data.profile!
  const [form, setForm] = useState({ ...p, startWeight: String(p.startWeight), goalWeight: p.goalWeight ? String(p.goalWeight) : '', heightCm: p.heightCm ? String(p.heightCm) : '', age: p.age ? String(p.age) : '' })
  const [saved, setSaved] = useState(false)
  const [notice, setNotice] = useState('')
  const [template, setTemplate] = useState('')
  const upload = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<typeof form>) => { setForm({ ...form, ...patch }); setSaved(false) }

  const save = (e: FormEvent) => {
    e.preventDefault()
    const profile: Profile = {
      ...p,
      name: form.name.trim() || p.name,
      startWeight: +form.startWeight,
      goalWeight: form.goalWeight ? +form.goalWeight : null,
      heightCm: form.heightCm ? +form.heightCm : null,
      age: form.age ? +form.age : null,
      sex: form.sex,
      goal: form.goal,
      startDate: form.startDate,
    }
    const weights = { ...data.weights }
    if (profile.startDate !== p.startDate && weights[p.startDate] === p.startWeight) delete weights[p.startDate]
    weights[profile.startDate] = profile.startWeight
    setData({ ...data, profile, weights })
    setSaved(true)
  }

  const backup = () => {
    downloadFile(JSON.stringify(data, null, 2), 'application/json', `fitplan-backup-${key()}.json`)
    setData({ ...data, lastExport: key() })
    setNotice('Backup downloaded. Keep it somewhere safe: you can restore it on any device.')
  }

  async function restore(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = sanitize(JSON.parse(await file.text()))
      if (!parsed?.profile) throw new Error()
      if (!window.confirm(`Replace everything on this device with the backup for ${parsed.profile.name} (started ${fullDate(parsed.profile.startDate)})?`)) return
      setData(parsed)
      setNotice('Backup restored.')
    } catch {
      setNotice('That file is not a FitPlan backup (.json). The PDF report cannot be restored; use a JSON backup.')
    }
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
      <section className={card}>
        <Heading icon="user" sub="Used for your targets and progress">Profile</Heading>
        <form onSubmit={save} className="space-y-4 border-t border-line p-4 sm:p-5">
          <label className="block text-sm font-semibold">Name<input required maxLength={40} className={`${field} mt-1.5`} value={form.name} onChange={(e) => set({ name: e.target.value })} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-semibold">Starting weight (kg)<input required type="number" min="25" max="400" step="any" className={`${field} mt-1.5`} value={form.startWeight} onChange={(e) => set({ startWeight: e.target.value })} /></label>
            <label className="text-sm font-semibold">Goal weight (kg)<input type="number" min="25" max="400" step="any" className={`${field} mt-1.5`} value={form.goalWeight} onChange={(e) => set({ goalWeight: e.target.value })} placeholder="Optional" /></label>
            <label className="text-sm font-semibold">Height (cm)<input type="number" min="100" max="250" className={`${field} mt-1.5`} value={form.heightCm} onChange={(e) => set({ heightCm: e.target.value })} placeholder="Optional" /></label>
            <label className="text-sm font-semibold">Age<input type="number" min="10" max="100" className={`${field} mt-1.5`} value={form.age} onChange={(e) => set({ age: e.target.value })} placeholder="Optional" /></label>
            <label className="text-sm font-semibold">Goal
              <select className={`${field} mt-1.5`} value={form.goal} onChange={(e) => set({ goal: e.target.value as Goal })}>
                <option value="lose">Lose fat</option><option value="gain">Build muscle</option><option value="maintain">Maintain</option><option value="fit">Get fitter</option>
              </select>
            </label>
            <label className="text-sm font-semibold">Sex
              <select className={`${field} mt-1.5`} value={form.sex ?? ''} onChange={(e) => set({ sex: (e.target.value || null) as Sex | null })}>
                <option value="">Not set</option><option value="male">Male</option><option value="female">Female</option><option value="other">Prefer not to say</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-semibold">Start date<input type="date" required className={`${field} mt-1.5`} value={form.startDate} onChange={(e) => e.target.value && set({ startDate: e.target.value })} />
            <span className="mt-1 block text-xs font-normal text-sub">Day 1. Days before it are not tracked; logs stay saved.</span>
          </label>
          <button className={solid}>{saved ? 'Saved' : 'Save profile'}</button>
        </form>
      </section>

      <div className="space-y-4">
        <section className={card}>
          <Heading icon="pdf" sub="Your data lives only in this browser">Your data</Heading>
          <div className="space-y-3 border-t border-line p-4 sm:p-5">
            <button className={`${solid} w-full`} disabled={busy} onClick={exportPdf}><Icon name="download" size={17} />{busy ? 'Building PDF…' : 'Download PDF report'}</button>
            <p className="text-sm text-sub">A full report: summary, weight history, every tracked day and your plan. {data.lastExport ? `Last download ${fullDate(data.lastExport)}.` : 'Download one regularly so nothing is lost.'}</p>
            <div className="grid grid-cols-2 gap-2">
              <button className={button} onClick={backup}><Icon name="download" size={16} />Backup (.json)</button>
              <button className={button} onClick={() => upload.current?.click()}><Icon name="upload" size={16} />Restore</button>
            </div>
            <input ref={upload} hidden type="file" accept=".json,application/json" onChange={restore} />
            <p className="text-xs text-sub">The JSON backup can be restored here or on another device; the PDF is for reading and sharing.</p>
            <button className={`${button} w-full`} onClick={install}><Icon name="install" size={16} />Install as an app</button>
            {notice && <p role="status" className="rounded-xl border border-line bg-base p-3 text-sm">{notice}</p>}
          </div>
        </section>

        <section className={card}>
          <Heading icon="calendar">Preferences</Heading>
          <div className="space-y-4 border-t border-line p-4 sm:p-5">
            <label className="flex items-center justify-between gap-3 text-sm font-semibold">Weekly weigh-in day
              <select className={`${field} !w-40`} value={data.weighDay} onChange={(e) => setData({ ...data, weighDay: +e.target.value })}>
                {WEEK_ORDER.map((d) => <option key={d} value={d}>{WEEKDAYS[d]}</option>)}
              </select>
            </label>
            <div className="flex items-center justify-between gap-3 text-sm font-semibold">Theme
              <div className="inline-flex rounded-full border border-line bg-base p-1">
                {(['dark', 'light'] as const).map((t) => <button key={t} aria-pressed={data.theme === t} onClick={() => setData({ ...data, theme: t })} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 capitalize ${data.theme === t ? 'bg-ink text-[color:var(--base)]' : 'text-sub'}`}><Icon name={t === 'dark' ? 'moon' : 'sun'} size={15} />{t}</button>)}
              </div>
            </div>
          </div>
        </section>

        <section className={card}>
          <Heading icon="plan">Plan & reset</Heading>
          <div className="space-y-3 border-t border-line p-4 sm:p-5">
            <div className="flex flex-wrap gap-2">
              <select aria-label="Template" className={`${field} !w-auto flex-1`} value={template} onChange={(e) => setTemplate(e.target.value)}>
                <option value="">Replace plan with a template…</option>
                {Object.entries(TEMPLATES).map(([id, t]) => <option key={id} value={id}>{t.label}</option>)}
              </select>
              <button className={button} disabled={!template} onClick={() => { if (window.confirm(`Replace your routine, diet and split with "${TEMPLATES[template].label}"? Your logs and weights stay.`)) { setData({ ...data, plan: TEMPLATES[template].build() }); setTemplate(''); setNotice('Plan replaced.') } }}>Apply</button>
            </div>
            <button className={`${button} w-full`} onClick={() => { if (window.confirm('Delete your profile, plan and every log on this device? Download a backup first if you want to keep it.')) setData({ ...emptyData(), theme: data.theme }) }}><Icon name="trash" size={16} />Start over</button>
          </div>
        </section>
      </div>
    </div>
  )
}
