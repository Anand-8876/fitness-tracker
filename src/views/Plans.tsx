import { useState } from 'react'
import { WEEKDAYS, WEEK_ORDER, clock } from '../lib/dates'
import { planTotals, suggestTargets } from '../lib/stats'
import { SPLITS, uid } from '../lib/templates'
import type { Exercise, Food, Meal, Plan, Profile, Targets, Workout } from '../lib/types'
import { Bar, Empty, Heading, Icon, button, card, field, fmt, ghost, pill, solid } from '../components/ui'

const small = 'min-h-10 w-full rounded-lg border border-line bg-base px-2.5 text-sm text-ink placeholder:text-dim'

function TargetsCard({ plan, setPlan, profile }: { plan: Plan; setPlan: (p: Plan) => void; profile: Profile }) {
  const t = plan.targets
  const totals = planTotals(plan)
  const set = (p: Partial<Targets>) => setPlan({ ...plan, targets: { ...t, ...p } })
  const rows = [
    { k: 'kcal', label: 'Calories', unit: 'kcal', icon: 'fire', planned: totals.kcal },
    { k: 'protein', label: 'Protein', unit: 'g', icon: 'protein', planned: totals.protein },
    { k: 'water', label: 'Water', unit: 'L', icon: 'water', planned: null },
    { k: 'steps', label: 'Steps', unit: 'steps', icon: 'steps', planned: null },
  ] as const
  return (
    <section className={card}>
      <Heading icon="target" sub="What a full day should add up to" aside={<button className={button} onClick={() => set(suggestTargets(profile))}><Icon name="bolt" size={16} /><span className="hidden sm:inline">Suggest</span></button>}>
        Daily targets
      </Heading>
      <div className="grid grid-cols-2 gap-3 border-t border-line p-4 sm:p-5 [&>*]:min-w-0">
        {rows.map((r) => (
          <div key={r.k} className="flex flex-col gap-2.5 rounded-xl border border-line bg-base p-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-sub"><Icon name={r.icon} size={16} />{r.label}</span>
            <label className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-panel px-3 transition focus-within:border-sub">
              <input type="number" min="0" step="any" inputMode="decimal" aria-label={`${r.label} target`} className="min-h-11 w-full min-w-0 [appearance:textfield] bg-transparent font-display text-[26px] leading-none text-ink outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" value={t[r.k]} onChange={(e) => set({ [r.k]: Math.max(0, +e.target.value) })} />
              <span className="shrink-0 text-xs font-semibold text-sub">{r.unit}</span>
            </label>
            {r.planned !== null ? (
              <div className="space-y-1.5 text-xs text-sub">
                <Bar value={r.planned} max={t[r.k]} />
                <span className="block truncate tabular-nums">Meals: {fmt(r.planned, 0)} / {fmt(t[r.k], 0)} {r.unit}</span>
              </div>
            ) : (
              <span className="text-xs text-sub">{r.k === 'water' ? 'Logged in 0.25 L steps' : 'Typed in each day'}</span>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

function MealCard({ meal, onChange, onRemove, onMove, first, last }: { meal: Meal; onChange: (m: Meal) => void; onRemove: () => void; onMove: (d: -1 | 1) => void; first: boolean; last: boolean }) {
  const total = meal.foods.reduce((t, f) => ({ kcal: t.kcal + f.kcal, protein: t.protein + f.protein }), { kcal: 0, protein: 0 })
  const setFood = (id: string, p: Partial<Food>) => onChange({ ...meal, foods: meal.foods.map((f) => (f.id === id ? { ...f, ...p } : f)) })
  return (
    <section className={`${card} rise`}>
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-5">
        <span className="flex size-9 items-center justify-center rounded-xl border border-line bg-raised"><Icon name="food" size={18} /></span>
        <input aria-label="Meal name" maxLength={60} className="min-h-10 min-w-0 flex-1 basis-[calc(100%-3rem)] bg-transparent font-display text-[24px] sm:basis-auto uppercase outline-none focus:underline" value={meal.name} onChange={(e) => onChange({ ...meal, name: e.target.value })} />
        <input aria-label="Meal time" type="time" className="min-h-10 rounded-lg max-sm:ml-11 border border-line bg-base px-2 text-sm" value={meal.time} onChange={(e) => onChange({ ...meal, time: e.target.value })} />
        <div className="ml-auto flex">
          <button className={ghost} disabled={first} aria-label="Move meal up" onClick={() => onMove(-1)}><Icon name="up" size={16} /></button>
          <button className={ghost} disabled={last} aria-label="Move meal down" onClick={() => onMove(1)}><Icon name="down" size={16} /></button>
          <button className={ghost} aria-label={`Delete ${meal.name}`} onClick={() => window.confirm(`Delete ${meal.name}?`) && onRemove()}><Icon name="trash" size={16} /></button>
        </div>
      </div>
      <p className="px-4 pt-1 text-sm text-sub sm:px-5">{meal.time ? `${clock(meal.time)} · ` : ''}{fmt(total.kcal, 0)} kcal · {fmt(total.protein, 0)} g protein</p>
      <div className="mt-3 space-y-2 border-t border-line p-4 sm:p-5">
        {meal.foods.length > 0 && (
          <div className="hidden grid-cols-[1fr_110px_76px_76px_40px] gap-2 px-1 text-xs font-semibold text-sub sm:grid">
            <span>Food</span><span>Amount</span><span>kcal</span><span>Protein g</span><span />
          </div>
        )}
        {meal.foods.map((f) => (
          <div key={f.id} className="grid grid-cols-[1fr_84px_72px] gap-2 rounded-xl border border-line p-2 sm:grid-cols-[1fr_110px_76px_76px_40px] sm:border-0 sm:p-0">
            <input aria-label="Food" maxLength={80} className={`${small} col-span-2 sm:col-span-1`} value={f.name} placeholder="Food" onChange={(e) => setFood(f.id, { name: e.target.value })} />
            <button className={`${ghost} justify-self-end sm:!hidden`} aria-label={`Remove ${f.name}`} onClick={() => onChange({ ...meal, foods: meal.foods.filter((x) => x.id !== f.id) })}><Icon name="close" size={16} /></button>
            <input aria-label="Amount" maxLength={40} className={small} value={f.amount} placeholder="Amount" onChange={(e) => setFood(f.id, { amount: e.target.value })} />
            <label className="relative sm:contents"><span className="sr-only">Calories</span>
              <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[11px] text-dim sm:hidden">kcal</span>
              <input type="number" min="0" step="any" className={`${small} max-sm:pr-9`} value={f.kcal || ''} placeholder="0" onChange={(e) => setFood(f.id, { kcal: Math.max(0, +e.target.value) })} />
            </label>
            <label className="relative sm:contents"><span className="sr-only">Protein grams</span>
              <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-[11px] text-dim sm:hidden">g prot</span>
              <input type="number" min="0" step="any" className={`${small} max-sm:pr-12`} value={f.protein || ''} placeholder="0" onChange={(e) => setFood(f.id, { protein: Math.max(0, +e.target.value) })} />
            </label>
            <button className={`${ghost} max-sm:!hidden`} aria-label={`Remove ${f.name}`} onClick={() => onChange({ ...meal, foods: meal.foods.filter((x) => x.id !== f.id) })}><Icon name="close" size={16} /></button>
          </div>
        ))}
        <button className={`${button} w-full`} onClick={() => onChange({ ...meal, foods: [...meal.foods, { id: uid(), name: '', amount: '', kcal: 0, protein: 0 }] })}><Icon name="plus" size={16} />Add food</button>
      </div>
    </section>
  )
}

function Diet({ plan, setPlan, profile }: { plan: Plan; setPlan: (p: Plan) => void; profile: Profile }) {
  const setMeal = (m: Meal) => setPlan({ ...plan, meals: plan.meals.map((x) => (x.id === m.id ? m : x)) })
  const move = (i: number, d: -1 | 1) => {
    const meals = [...plan.meals]
    ;[meals[i], meals[i + d]] = [meals[i + d], meals[i]]
    setPlan({ ...plan, meals })
  }
  const add = () => setPlan({ ...plan, meals: [...plan.meals, { id: uid(), name: `Meal ${plan.meals.length + 1}`, time: '', foods: [{ id: uid(), name: '', amount: '', kcal: 0, protein: 0 }] }] })
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[400px_1fr] [&>*]:min-w-0">
      <div className="space-y-4 xl:sticky xl:top-24">
        <TargetsCard plan={plan} setPlan={setPlan} profile={profile} />
        <p className="px-1 text-sm text-sub">Every food becomes a tick box on the calendar. Calories and protein add up as you tick.</p>
      </div>
      <div className="space-y-4">
        {plan.meals.map((m, i) => <MealCard key={m.id} meal={m} onChange={setMeal} onRemove={() => setPlan({ ...plan, meals: plan.meals.filter((x) => x.id !== m.id) })} onMove={(d) => move(i, d)} first={i === 0} last={i === plan.meals.length - 1} />)}
        {!plan.meals.length && <section className={card}><Empty icon="food" title="No meals yet" action={<button className={solid} onClick={add}><Icon name="plus" size={18} />Add a meal</button>}>Add your meals and what goes in them, with calories and protein.</Empty></section>}
        {plan.meals.length > 0 && <button className={`${solid} w-full`} onClick={add}><Icon name="plus" size={18} />Add meal</button>}
      </div>
    </div>
  )
}

function DayCard({ wd, workout, onChange, onCopy }: { wd: number; workout: Workout; onChange: (w: Workout) => void; onCopy: (from: number) => void }) {
  const rest = workout.exercises.length === 0
  const setEx = (id: string, p: Partial<Exercise>) => onChange({ ...workout, exercises: workout.exercises.map((e) => (e.id === id ? { ...e, ...p } : e)) })
  const addEx = () => onChange({ name: rest && (workout.name === 'Rest' || !workout.name) ? 'Workout' : workout.name, exercises: [...workout.exercises, { id: uid(), name: '', sets: 3, reps: '10–12' }] })
  return (
    <section className={`${card} flex flex-col`}>
      <div className="flex items-center gap-2 px-4 pt-4 sm:px-5">
        <span className={`${pill} !text-ink`}>{WEEKDAYS[wd].slice(0, 3)}</span>
        <input aria-label={`${WEEKDAYS[wd]} session name`} maxLength={60} className="min-h-10 min-w-0 flex-1 bg-transparent font-display text-[24px] uppercase outline-none focus:underline" value={workout.name} placeholder={rest ? 'Rest' : 'Session name'} onChange={(e) => onChange({ ...workout, name: e.target.value })} />
        <select aria-label={`Copy a day into ${WEEKDAYS[wd]}`} className="min-h-9 max-w-28 rounded-lg border border-line bg-base px-2 text-xs text-sub" value="" onChange={(e) => e.target.value && onCopy(+e.target.value)}>
          <option value="">Copy from…</option>
          {WEEK_ORDER.filter((d) => d !== wd).map((d) => <option key={d} value={d}>{WEEKDAYS[d]}</option>)}
        </select>
      </div>
      <div className="mt-3 flex-1 space-y-2 border-t border-line p-4 sm:p-5">
        {rest && <p className="flex items-center gap-2 text-sm text-sub"><Icon name="moon" size={16} />Rest day. Add an exercise to make it a training day.</p>}
        {workout.exercises.map((e, i) => (
          <div key={e.id} className="grid grid-cols-[22px_1fr_52px_72px_36px] items-center gap-1.5">
            <span className="text-center font-display text-lg text-sub">{i + 1}</span>
            <input aria-label="Exercise" maxLength={80} className={small} value={e.name} placeholder="Exercise" onChange={(ev) => setEx(e.id, { name: ev.target.value })} />
            <label><span className="sr-only">Sets</span><input type="number" min="1" max="20" className={`${small} text-center`} value={e.sets} onChange={(ev) => setEx(e.id, { sets: Math.max(1, Math.min(20, Math.round(+ev.target.value) || 1)) })} /></label>
            <label><span className="sr-only">Reps</span><input maxLength={20} className={`${small} text-center`} value={e.reps} placeholder="reps" onChange={(ev) => setEx(e.id, { reps: ev.target.value })} /></label>
            <button className={`${ghost} !size-9`} aria-label={`Remove ${e.name || 'exercise'}`} onClick={() => onChange({ ...workout, exercises: workout.exercises.filter((x) => x.id !== e.id) })}><Icon name="close" size={15} /></button>
          </div>
        ))}
        {workout.exercises.length > 0 && <p className="pl-7 text-xs text-sub">Sets × reps target</p>}
        <div className="flex gap-2 pt-1">
          <button className={`${button} flex-1`} onClick={addEx}><Icon name="plus" size={16} />Exercise</button>
          {!rest && <button className={button} onClick={() => onChange({ name: 'Rest', exercises: [] })}>Make rest day</button>}
        </div>
      </div>
    </section>
  )
}

function Gym({ plan, setPlan }: { plan: Plan; setPlan: (p: Plan) => void }) {
  const [pick, setPick] = useState('')
  const setDay = (wd: number, w: Workout) => setPlan({ ...plan, split: plan.split.map((x, i) => (i === wd ? w : x)) })
  const copy = (to: number, from: number) => setDay(to, { name: plan.split[from].name, exercises: plan.split[from].exercises.map((e) => ({ ...e })) })
  const sessions = plan.split.filter((w) => w.exercises.length).length
  return (
    <div className="space-y-4">
      <section className={`${card} flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5`}>
        <div>
          <p className="font-display text-[26px] leading-none uppercase">Weekly split</p>
          <p className="mt-1 text-sm text-sub">{sessions} training day{sessions === 1 ? '' : 's'} · {7 - sessions} rest. Each session is ticked and logged on the calendar.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Split template" className={`${field} !min-h-11 !w-auto rounded-full`} value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Use a template…</option>
            {Object.entries(SPLITS).map(([id, s]) => <option key={id} value={id}>{s.label}: {s.description}</option>)}
          </select>
          <button className={solid} disabled={!pick} onClick={() => { if (window.confirm(`Replace your whole week with "${SPLITS[pick].label}"? Logged sets stay in your history.`)) { setPlan({ ...plan, split: SPLITS[pick].build() }); setPick('') } }}>Apply</button>
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3 [&>*]:min-w-0">
        {WEEK_ORDER.map((wd) => <DayCard key={wd} wd={wd} workout={plan.split[wd]} onChange={(w) => setDay(wd, w)} onCopy={(from) => copy(wd, from)} />)}
      </div>
    </div>
  )
}

export function Plans({ plan, setPlan, profile }: { plan: Plan; setPlan: (p: Plan) => void; profile: Profile }) {
  const [view, setView] = useState<'diet' | 'gym'>('diet')
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Diet or gym" className="inline-flex rounded-full border border-line bg-panel p-1">
        {(['diet', 'gym'] as const).map((v) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold transition ${view === v ? 'bg-ink text-[color:var(--base)]' : 'text-sub hover:text-ink'}`}>
            <Icon name={v === 'diet' ? 'food' : 'gym'} size={16} />{v === 'diet' ? 'Diet' : 'Gym'}
          </button>
        ))}
      </div>
      {view === 'diet' ? <Diet plan={plan} setPlan={setPlan} profile={profile} /> : <Gym plan={plan} setPlan={setPlan} />}
    </div>
  )
}
