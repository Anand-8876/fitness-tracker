import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { between, fullDate, key, shift } from '../lib/dates'
import { readLegacy } from '../lib/store'
import { suggestTargets } from '../lib/stats'
import { TEMPLATES } from '../lib/templates'
import type { Data, Goal, Profile, Sex, Targets } from '../lib/types'
import { Icon, button, field, fmt, label, solid } from '../components/ui'

const GOALS: { id: Goal; title: string; text: string; icon: string }[] = [
  { id: 'lose', title: 'Lose fat', text: 'Eat in a deficit, keep muscle', icon: 'fire' },
  { id: 'gain', title: 'Build muscle', text: 'Small surplus, train hard', icon: 'gym' },
  { id: 'maintain', title: 'Maintain', text: 'Hold weight, build habits', icon: 'target' },
  { id: 'fit', title: 'Get fitter', text: 'Move more, feel better', icon: 'run' },
]

export function Onboarding({ data, onDone }: { data: Data; onDone: (d: Data) => void }) {
  const legacy = useMemo(readLegacy, [])
  const today = key()
  const [step, setStep] = useState(0)
  const [keepLegacy, setKeepLegacy] = useState(!!legacy)
  const [name, setName] = useState('')
  const [sex, setSex] = useState<Sex | null>(null)
  const [age, setAge] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState(legacy?.startWeight ? String(legacy.startWeight) : '')
  const [goal, setGoal] = useState<Goal>('lose')
  const [goalWeight, setGoalWeight] = useState(legacy?.goalWeight ? String(legacy.goalWeight) : '')
  const [start, setStart] = useState(legacy?.start ?? today)
  const [template, setTemplate] = useState(legacy ? 'office' : 'starter')
  const [targets, setTargets] = useState<Targets | null>(null)

  const profileDraft = {
    startWeight: +weight || 70,
    goalWeight: goalWeight ? +goalWeight : null,
    heightCm: height ? +height : null,
    age: age ? +age : null,
    sex,
    goal,
  }
  const suggested = suggestTargets(profileDraft)
  const t = targets ?? (template === 'office' ? TEMPLATES.office.build().targets : suggested)

  const steps = ['You', 'Body & goal', 'Your plan']
  const next = (e: FormEvent) => {
    e.preventDefault()
    if (step < steps.length - 1) setStep(step + 1)
    else finish()
  }

  function finish() {
    const profile: Profile = { name: name.trim(), startWeight: +weight, goalWeight: goalWeight ? +goalWeight : null, heightCm: height ? +height : null, age: age ? +age : null, sex, goal, startDate: start }
    const plan = TEMPLATES[keepLegacy ? 'office' : template].build()
    plan.targets = t
    const useOld = keepLegacy && legacy
    onDone({
      ...data,
      profile,
      plan,
      logs: useOld ? legacy.logs : {},
      weights: useOld ? { ...legacy.weights, [start]: legacy.weights[start] ?? +weight } : { [start]: +weight },
      weighDay: new Date(`${start}T12:00:00`).getDay(),
    })
  }

  const startNote = between(start, today) > 0 ? `Tracking begins ${fullDate(start)}. You can plan until then.` : between(start, today) < 0 ? `Starting ${-between(start, today)} days ago lets you fill in past days.` : 'Day 1 is today.'

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative isolate hidden overflow-hidden border-r border-line bg-[#0b0b0b] lg:block">
        <img src="/iron.webp" alt="" aria-hidden="true" className="absolute inset-0 -z-10 size-full object-cover object-[60%_50%] opacity-90" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="flex h-full flex-col justify-between p-10 text-white">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-white text-black"><Icon name="logo" size={28} /></span>
            <p className="font-display text-3xl uppercase">FitPlan</p>
          </div>
          <div>
            <p className="text-sm font-semibold tracking-[.2em] text-[#c4c4c4] uppercase">Your plan. Your rules.</p>
            <h1 className="mt-3 font-display text-[88px] leading-[.9] uppercase xl:text-[110px]">Build it.<br />Tick it.<br />Own it.</h1>
            <p className="mt-5 max-w-md text-[#d1d1d1]">Design your own day, diet and training split, then check it off on the calendar. Everything stays on this device.</p>
          </div>
        </div>
      </aside>

      <main className="flex flex-col justify-center px-5 py-8 sm:px-10">
        <div className="mx-auto w-full max-w-xl">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-ink text-[color:var(--base)]"><Icon name="logo" size={26} /></span>
            <p className="font-display text-3xl uppercase">FitPlan</p>
          </div>

          <ol className="mb-7 flex gap-2" aria-label="Setup steps">
            {steps.map((s, i) => (
              <li key={s} className="flex-1">
                <div className={`h-1 rounded-full ${i <= step ? 'bg-ink' : 'bg-track'}`} />
                <p className={`mt-2 text-xs font-semibold tracking-[.14em] uppercase ${i === step ? 'text-ink' : 'text-sub'}`} aria-current={i === step ? 'step' : undefined}>{i + 1}. {s}</p>
              </li>
            ))}
          </ol>

          <form key={step} onSubmit={next} className="rise space-y-5">
            {step === 0 && (
              <>
                <div>
                  <p className={label}>Let's set you up</p>
                  <h2 className="mt-2 font-display text-[52px] leading-[.95] uppercase sm:text-6xl">What should we call you?</h2>
                </div>
                <label className="block text-sm font-semibold">Your name
                  <input autoFocus required maxLength={40} className={`${field} mt-1.5 text-lg`} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Anand" autoComplete="given-name" />
                </label>
                {legacy && (
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-panel p-4">
                    <input type="checkbox" className="mt-1 size-5 accent-[var(--ink)]" checked={keepLegacy} onChange={(e) => setKeepLegacy(e.target.checked)} />
                    <span>
                      <span className="block font-semibold">Keep my earlier tracking</span>
                      <span className="block text-sm text-sub">This browser has {Object.keys(legacy.logs).length} logged days from the previous version, starting {fullDate(legacy.start)}. They carry over with the office fat-loss plan they were logged against, which you can then edit.</span>
                    </span>
                  </label>
                )}
              </>
            )}

            {step === 1 && (
              <>
                <div>
                  <p className={label}>Hi {name || 'there'}</p>
                  <h2 className="mt-2 font-display text-[52px] leading-[.95] uppercase sm:text-6xl">Your body & goal</h2>
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Main goal</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {GOALS.map((g) => (
                      <button type="button" key={g.id} aria-pressed={goal === g.id} onClick={() => setGoal(g.id)} className={`flex min-h-[76px] items-center gap-3 rounded-2xl border p-3 text-left transition ${goal === g.id ? 'border-ink bg-ink text-[color:var(--base)]' : 'border-line bg-panel hover:border-sub'}`}>
                        <Icon name={g.icon} size={22} />
                        <span><span className="block font-semibold">{g.title}</span><span className={`block text-xs ${goal === g.id ? 'opacity-75' : 'text-sub'}`}>{g.text}</span></span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-semibold">Current weight (kg)
                    <input autoFocus required type="number" min="25" max="400" step="any" className={`${field} mt-1.5`} value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="78.5" />
                  </label>
                  <label className="text-sm font-semibold">Goal weight (kg) <span className="font-normal text-sub">· optional</span>
                    <input type="number" min="25" max="400" step="any" className={`${field} mt-1.5`} value={goalWeight} onChange={(e) => setGoalWeight(e.target.value)} placeholder="72" />
                  </label>
                  <label className="text-sm font-semibold">Height (cm) <span className="font-normal text-sub">· optional</span>
                    <input type="number" min="100" max="250" className={`${field} mt-1.5`} value={height} onChange={(e) => setHeight(e.target.value)} placeholder="175" />
                  </label>
                  <label className="text-sm font-semibold">Age <span className="font-normal text-sub">· optional</span>
                    <input type="number" min="10" max="100" className={`${field} mt-1.5`} value={age} onChange={(e) => setAge(e.target.value)} placeholder="25" />
                  </label>
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">Sex <span className="font-normal text-sub">· optional, used for calorie estimates</span></legend>
                  <div className="flex flex-wrap gap-2">
                    {(['male', 'female', 'other'] as Sex[]).map((s) => (
                      <button type="button" key={s} aria-pressed={sex === s} onClick={() => setSex(sex === s ? null : s)} className={`${button} capitalize ${sex === s ? '!border-ink !bg-ink !text-[color:var(--base)]' : ''}`}>{s === 'other' ? 'Prefer not to say' : s}</button>
                    ))}
                  </div>
                </fieldset>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <p className={label}>Almost there</p>
                  <h2 className="mt-2 font-display text-[52px] leading-[.95] uppercase sm:text-6xl">Start your plan</h2>
                </div>
                <label className="block text-sm font-semibold">Start date
                  <input type="date" required className={`${field} mt-1.5`} min={shift(today, -180)} max={shift(today, 180)} value={start} onChange={(e) => e.target.value && setStart(e.target.value)} />
                  <span className="mt-1.5 block text-sm font-normal text-sub">{startNote}</span>
                </label>
                {!keepLegacy && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold">Begin with</legend>
                    <div className="space-y-2">
                      {Object.entries(TEMPLATES).map(([id, tp]) => (
                        <button type="button" key={id} aria-pressed={template === id} onClick={() => { setTemplate(id); setTargets(null) }} className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition ${template === id ? 'border-ink bg-raised' : 'border-line bg-panel hover:border-sub'}`}>
                          <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${template === id ? 'border-ink' : 'border-sub'}`}>{template === id && <span className="size-2.5 rounded-full bg-ink" />}</span>
                          <span><span className="block font-semibold">{tp.label}</span><span className="block text-sm text-sub">{tp.description}</span></span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-sm text-sub">Everything is editable afterwards in Routine and Diet & Gym.</p>
                  </fieldset>
                )}
                <div className="rounded-2xl border border-line bg-panel p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="font-semibold">Daily targets</p>
                    {targets && <button type="button" className="text-sm text-sub underline" onClick={() => setTargets(null)}>Reset</button>}
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {([['kcal', 'Calories', 'kcal'], ['protein', 'Protein', 'g'], ['water', 'Water', 'L'], ['steps', 'Steps', '']] as const).map(([k, l, u]) => (
                      <label key={k} className="text-xs font-semibold text-sub">{l}{u && ` (${u})`}
                        <input type="number" min="0" step="any" className={`${field} mt-1 text-[16px] text-ink`} value={t[k]} onChange={(e) => setTargets({ ...t, [k]: Math.max(0, +e.target.value) })} />
                      </label>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-sub">
                    {template === 'office' || keepLegacy ? 'From the office fat-loss plan.' : `Estimated from your details: about ${fmt(suggested.kcal, 0)} kcal for your goal and ${suggested.protein} g protein. A starting point, not medical advice.`}
                  </p>
                </div>
              </>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              {step > 0 ? <button type="button" className={button} onClick={() => setStep(step - 1)}><Icon name="left" size={16} />Back</button> : <span />}
              <button className={`${solid} min-w-40`}>{step < steps.length - 1 ? 'Continue' : 'Start tracking'}<Icon name="arrow" size={18} /></button>
            </div>
          </form>
          <p className="mt-8 text-center text-xs text-sub">No account. Your data never leaves this device.</p>
        </div>
      </main>
    </div>
  )
}
