import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { WEEKDAYS, between, clock, key, longDate, monthName, parse, shift } from '../lib/dates'
import { blankDay } from '../lib/store'
import { eaten, history, logFor, planFor, score } from '../lib/stats'
import type { Data, DayLog, SetLog } from '../lib/types'
import { Bar, Check, Heading, Icon, Ring, button, card, field, fmt, ghost, iconForKind, pill, solid } from '../components/ui'

export const shade = (p: number) => (p >= 90 ? 'bg-ink text-[color:var(--base)] border-ink' : p >= 60 ? 'bg-ink/60 text-[color:var(--base)] border-transparent' : p >= 30 ? 'bg-ink/30 border-transparent' : p > 0 ? 'bg-ink/12 border-transparent' : 'bg-base border-line')

function Row({ checked, onClick, disabled, children, aside }: { checked: boolean; onClick: () => void; disabled: boolean; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex min-h-[58px] items-center gap-3 border-b border-line last:border-0">
      <button type="button" role="checkbox" aria-checked={checked} disabled={disabled} onClick={onClick} className="flex min-h-[58px] min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default">
        <Check checked={checked} />
        <span className={`min-w-0 transition ${checked ? 'opacity-55' : ''}`}>{children}</span>
      </button>
      {aside}
    </div>
  )
}

type Props = { data: Data; date: string; update: (date: string, fn: (l: DayLog) => DayLog) => void; onWeight: (date: string, kg: number | null) => void }

export function DayChecklist({ data, date, update, onWeight }: Props) {
  const profile = data.profile!
  const today = key()
  const editable = date >= profile.startDate && date <= today
  const { plan } = data
  const p = planFor(plan, date)
  const log = logFor(data, date)
  const s = score(data, date)
  const food = eaten(plan, log)
  const [open, setOpen] = useState<string[]>([])
  const [weight, setWeight] = useState('')
  const has = (id: string) => log.done.includes(id)
  const toggle = (id: string) => update(date, (l) => ({ ...l, done: l.done.includes(id) ? l.done.filter((x) => x !== id) : [...l.done, id] }))
  const setMany = (ids: string[], on: boolean) => update(date, (l) => ({ ...l, done: on ? [...new Set([...l.done, ...ids])] : l.done.filter((x) => !ids.includes(x)) }))
  const setSets = (exId: string, rows: SetLog[]) => update(date, (l) => ({ ...l, sets: { ...l.sets, [exId]: rows } }))
  const dayNo = between(date, profile.startDate) + 1
  const isWeighDay = parse(date).getDay() === data.weighDay
  const logged = data.weights[date]

  return (
    <div className="space-y-4">
      <section className={`${card} flex flex-wrap items-center gap-4 p-4 sm:p-5`}>
        <Ring percent={s.percent} size={104} label="Done" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-[.16em] text-sub uppercase">{dayNo > 0 ? `Day ${dayNo} · Week ${Math.ceil(dayNo / 7)}` : `${-dayNo + 1} day${dayNo === 0 ? '' : 's'} before you start`}</p>
          <h2 className="mt-1 font-display text-[34px] leading-none uppercase sm:text-[40px]">{date === today ? 'Today' : longDate(date)}</h2>
          {date === today && <p className="text-sm text-sub">{longDate(date)}</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {s.parts.filter((x) => x.total).map((x) => <span key={x.label} className={pill}>{x.label} {x.done}/{x.total}</span>)}
          </div>
        </div>
        {!editable && <p className="w-full rounded-xl border border-line bg-base p-3 text-sm text-sub">{date > today ? 'This day is in the future: here is what the plan holds. You can tick it off when it comes.' : 'This is before your start date, so it is not tracked.'}</p>}
      </section>

      <div className="grid items-start gap-4 2xl:grid-cols-2 [&>*]:min-w-0">
        <div className="space-y-4">
          <section className={card}>
            <Heading icon="routine" aside={<span className={pill}>{p.routine.filter((r) => has(`r:${r.id}`)).length}/{p.routine.length}</span>}>Routine</Heading>
            <div className="border-t border-line px-4 sm:px-5">
              {p.routine.map((r) => (
                <Row key={r.id} checked={has(`r:${r.id}`)} disabled={!editable} onClick={() => toggle(`r:${r.id}`)} aside={<span className="flex items-center gap-2 text-sm text-sub"><span className="hidden tabular-nums sm:inline">{clock(r.time)}</span><Icon name={iconForKind(r.kind)} size={17} /></span>}>
                  <span className="block font-semibold leading-tight">{r.title}</span>
                  <span className="block text-sm leading-tight text-sub"><span className="sm:hidden">{clock(r.time)}{r.end ? `–${clock(r.end)}` : ''}{r.note ? ' · ' : ''}</span><span className="hidden sm:inline">{r.end ? `until ${clock(r.end)}${r.note ? ' · ' : ''}` : ''}</span>{r.note}</span>
                </Row>
              ))}
              {!p.routine.length && <p className="py-4 text-sm text-sub">No routine blocks on {WEEKDAYS[parse(date).getDay()]}s. Add some in Routine.</p>}
            </div>
          </section>

          {!p.isRest && (
            <section className={card}>
              <Heading icon="gym" sub={`${p.workout.exercises.length} exercises`} aside={<button disabled={!editable} onClick={() => toggle('workout')} className={has('workout') ? button : solid} aria-pressed={has('workout')}><Icon name="check" size={16} />{has('workout') ? 'Done' : 'Mark done'}</button>}>
                {p.workout.name || 'Workout'}
              </Heading>
              <div className="space-y-3 border-t border-line p-4 sm:p-5">
                {p.workout.exercises.map((e, i) => {
                  const rows = log.sets[e.id]?.length ? log.sets[e.id] : Array.from({ length: e.sets }, () => ({ kg: '', reps: '' }))
                  const h = history(data, e.id, date)
                  return (
                    <div key={e.id} className="rounded-xl border border-line bg-base p-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-semibold"><span className="mr-2 font-display text-lg text-sub">{String(i + 1).padStart(2, '0')}</span>{e.name}</p>
                        <span className="shrink-0 text-xs text-sub">{e.sets} × {e.reps}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-sub">{h.last ? `Last: ${h.last.kg} kg × ${h.last.reps} · Best ${fmt(h.best)} kg` : 'First time: pick a weight you can do with good form.'}</p>
                      <div className="mt-2 space-y-1.5">
                        {rows.map((r, j) => (
                          <div key={j} className="grid grid-cols-[44px_1fr_1fr_36px] items-center gap-1.5">
                            <span className="text-xs font-semibold text-sub">Set {j + 1}</span>
                            <label><span className="sr-only">Set {j + 1} weight kg</span><input disabled={!editable} type="number" min="0" step=".5" inputMode="decimal" placeholder="kg" className={`${field} !min-h-10 text-center`} value={r.kg} onChange={(ev) => setSets(e.id, rows.map((x, k) => (k === j ? { ...x, kg: ev.target.value } : x)))} /></label>
                            <label><span className="sr-only">Set {j + 1} reps</span><input disabled={!editable} type="number" min="0" step="1" inputMode="numeric" placeholder="reps" className={`${field} !min-h-10 text-center`} value={r.reps} onChange={(ev) => setSets(e.id, rows.map((x, k) => (k === j ? { ...x, reps: ev.target.value } : x)))} /></label>
                            <button className={`${ghost} !size-9`} disabled={!editable || rows.length <= 1} aria-label={`Remove set ${j + 1}`} onClick={() => setSets(e.id, rows.filter((_, k) => k !== j))}><Icon name="minus" size={15} /></button>
                          </div>
                        ))}
                      </div>
                      {editable && <button className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-sub hover:text-ink" onClick={() => setSets(e.id, [...rows, { kg: rows.at(-1)?.kg ?? '', reps: '' }])}><Icon name="plus" size={15} />Add set</button>}
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </div>

        <div className="space-y-4">
          <section className={card}>
            <Heading icon="food" sub={`${fmt(food.kcal, 0)} / ${fmt(plan.targets.kcal, 0)} kcal · ${fmt(food.protein, 0)} / ${plan.targets.protein} g protein`}>Meals</Heading>
            <div className="flex gap-3 px-4 pb-3 sm:px-5"><Bar value={food.kcal} max={plan.targets.kcal} /><Bar value={food.protein} max={plan.targets.protein} /></div>
            <div className="border-t border-line px-4 sm:px-5">
              {p.meals.map((m) => {
                const ids = m.foods.map((f) => `f:${f.id}`)
                const n = ids.filter(has).length
                const all = ids.length > 0 && n === ids.length
                const expanded = open.includes(m.id)
                const kcal = m.foods.reduce((t, f) => t + f.kcal, 0)
                return (
                  <div key={m.id} className="border-b border-line last:border-0">
                    <div className="flex min-h-[58px] items-center gap-3">
                      <button role="checkbox" aria-checked={all} disabled={!editable || !ids.length} aria-label={`Ate all of ${m.name}`} onClick={() => setMany(ids, !all)} className="disabled:cursor-default"><Check checked={all} /></button>
                      <button className="flex min-h-[58px] min-w-0 flex-1 items-center gap-2 text-left" aria-expanded={expanded} onClick={() => setOpen(expanded ? open.filter((x) => x !== m.id) : [...open, m.id])}>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold leading-tight">{m.name}</span>
                          <span className="block text-sm leading-tight text-sub">{m.time ? `${clock(m.time)} · ` : ''}{kcal} kcal{n > 0 && !all ? ` · ${n}/${ids.length} eaten` : ''}</span>
                        </span>
                        <Icon name="down" size={16} className={`text-sub transition ${expanded ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    {expanded && (
                      <div className="mb-3 rounded-xl border border-line bg-base px-3 py-1">
                        {m.foods.map((f) => (
                          <button key={f.id} role="checkbox" aria-checked={has(`f:${f.id}`)} disabled={!editable} onClick={() => toggle(`f:${f.id}`)} className="flex min-h-11 w-full items-center gap-2.5 text-left text-sm disabled:cursor-default">
                            <Check checked={has(`f:${f.id}`)} size={20} />
                            <span className="min-w-0 flex-1">{f.name}{f.amount && <span className="text-sub"> · {f.amount}</span>}</span>
                            <span className="shrink-0 text-sub">{f.kcal} kcal · {f.protein} g</span>
                          </button>
                        ))}
                        {!m.foods.length && <p className="py-2 text-sm text-sub">No foods in this meal.</p>}
                      </div>
                    )}
                  </div>
                )
              })}
              {!p.meals.length && <p className="py-4 text-sm text-sub">No meals planned. Add them in Diet & Gym.</p>}
            </div>
          </section>

          <section className={card}>
            <Heading icon="water">Water & steps</Heading>
            <div className="space-y-4 border-t border-line p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Water <span className="font-normal text-sub">· {fmt(log.water, 2)} / {plan.targets.water} L</span></p>
                  <Bar value={log.water} max={plan.targets.water} className="mt-2 block" />
                </div>
                <div className="flex gap-2">
                  {[-0.25, 0.25].map((n) => <button key={n} disabled={!editable} className={`${button} w-11 !px-0`} aria-label={`${n < 0 ? 'Remove' : 'Add'} 250 ml`} onClick={() => update(date, (l) => ({ ...l, water: Math.max(0, Math.round((l.water + n) * 100) / 100) }))}><Icon name={n < 0 ? 'minus' : 'plus'} size={18} /></button>)}
                </div>
              </div>
              <label className="flex items-center justify-between gap-3">
                <span className="min-w-0 flex-1"><span className="block font-semibold">Steps <span className="font-normal text-sub">· goal {fmt(plan.targets.steps, 0)}</span></span><Bar value={log.steps} max={plan.targets.steps} className="mt-2 block" /></span>
                <input disabled={!editable} type="number" min="0" inputMode="numeric" className={`${field} !w-28 text-right`} value={log.steps || ''} placeholder="0" onChange={(e) => update(date, (l) => ({ ...l, steps: Math.max(0, Math.round(+e.target.value)) }))} />
              </label>
            </div>
          </section>

          {p.habits.length > 0 && (
            <section className={card}>
              <Heading icon="habit">Daily rules</Heading>
              <div className="border-t border-line px-4 sm:px-5">
                {p.habits.map((h) => <Row key={h.id} checked={has(`h:${h.id}`)} disabled={!editable} onClick={() => toggle(`h:${h.id}`)}><span className="font-semibold">{h.text}</span></Row>)}
              </div>
            </section>
          )}

          <section className={card}>
            <Heading icon="scale" sub={logged ? `Logged ${fmt(logged)} kg` : isWeighDay ? 'Weigh-in day: morning, before breakfast' : `Weekly weigh-in is on ${WEEKDAYS[data.weighDay]}s`}>Weight</Heading>
            <form className="flex gap-2 border-t border-line p-4 sm:p-5" onSubmit={(e) => { e.preventDefault(); if (+weight > 0) { onWeight(date, +weight); setWeight('') } }}>
              <input disabled={!editable} type="number" min="25" max="400" step="any" inputMode="decimal" className={field} placeholder={logged ? String(logged) : 'kg'} value={weight} onChange={(e) => setWeight(e.target.value)} aria-label="Weight in kg" />
              <button disabled={!editable || !weight} className={button}>Save</button>
              {logged && editable && <button type="button" className={button} onClick={() => onWeight(date, null)}>Clear</button>}
            </form>
          </section>

          <section className={card}>
            <Heading icon="note">Notes</Heading>
            <div className="border-t border-line p-4 sm:p-5">
              <textarea disabled={!editable} aria-label="Notes for the day" maxLength={2000} className={`${field} min-h-24 resize-y py-2.5`} placeholder="Energy, sleep, cravings, PRs…" value={log.note} onChange={(e) => update(date, (l) => ({ ...l, note: e.target.value }))} />
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export function Calendar({ data, setData, date, setDate }: { data: Data; setData: (fn: (d: Data) => Data) => void; date: string; setDate: (d: string) => void }) {
  const profile = data.profile!
  const today = key()
  const [month, setMonth] = useState(() => { const d = parse(date); return [d.getFullYear(), d.getMonth()] as const })
  const [y, m] = month
  const first = new Date(y, m, 1)
  const offset = (first.getDay() + 6) % 7
  const daysIn = new Date(y, m + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((offset + daysIn) / 7) * 7 }, (_, i) => (i < offset || i >= offset + daysIn ? null : key(new Date(y, m, i - offset + 1))))

  const onWeight = (d: string, kg: number | null) =>
    setData((prev) => {
      const weights = { ...prev.weights }
      if (kg === null) delete weights[d]
      else weights[d] = kg
      return { ...prev, weights }
    })
  const update = (d: string, fn: (l: DayLog) => DayLog) => setData((prev) => ({ ...prev, logs: { ...prev.logs, [d]: fn(prev.logs[d] ?? blankDay()) } }))
  // Keep the visible month on the selected day when it moves across months.
  useEffect(() => {
    const d = parse(date)
    setMonth([d.getFullYear(), d.getMonth()])
  }, [date])
  const go = (n: number) => { const d = new Date(y, m + n, 1); setMonth([d.getFullYear(), d.getMonth()]) }

  const monthDates = cells.filter((c): c is string => !!c && c >= profile.startDate && c <= today)
  const monthAvg = monthDates.length ? Math.round(monthDates.reduce((n, d) => n + score(data, d).percent, 0) / monthDates.length) : 0

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[380px_1fr] xl:grid-cols-[420px_1fr] [&>*]:min-w-0">
      <div className="space-y-4 lg:sticky lg:top-24">
        <section className={card}>
          <div className="flex items-center justify-between gap-2 px-4 pt-4 sm:px-5">
            <button className={ghost} aria-label="Previous month" onClick={() => go(-1)}><Icon name="left" size={18} /></button>
            <p className="font-display text-[26px] uppercase" aria-live="polite">{monthName(y, m)}</p>
            <button className={ghost} aria-label="Next month" onClick={() => go(1)}><Icon name="right" size={18} /></button>
          </div>
          <div className="grid grid-cols-7 gap-1.5 p-4 pt-3 sm:p-5 sm:pt-3">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => <span key={i} className="pb-1 text-center text-xs font-semibold text-sub">{l}</span>)}
            {cells.map((d, i) => {
              if (!d) return <span key={i} />
              const tracked = d >= profile.startDate && d <= today
              const pct = tracked ? score(data, d).percent : 0
              const sel = d === date
              return (
                <button
                  key={d}
                  onClick={() => setDate(d)}
                  aria-pressed={sel}
                  aria-label={`${longDate(d)}${tracked ? `: ${pct}% done` : d > today ? ': upcoming' : ': before start'}`}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm font-semibold transition ${tracked ? shade(pct) : 'border-transparent text-dim'} ${sel ? 'ring-2 ring-ink ring-offset-2 ring-offset-[color:var(--panel)]' : 'hover:border-sub'}`}
                >
                  {parse(d).getDate()}
                  {d === today && <span className="absolute bottom-1 size-1 rounded-full bg-current" />}
                  {data.weights[d] && <span className="absolute top-1 right-1 size-1.5 rounded-full border border-current" title="Weigh-in" />}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-xs text-sub sm:px-5">
            <span className="flex items-center gap-1.5">Less {[0, 15, 40, 70, 95].map((p) => <span key={p} className={`size-3.5 rounded border ${shade(p)}`} />)} More</span>
            <span>Month average <strong className="text-ink">{monthAvg}%</strong></span>
          </div>
        </section>
        <div className="flex gap-2">
          <button className={`${button} flex-1`} onClick={() => setDate(shift(date, -1))}><Icon name="left" size={16} />Prev day</button>
          <button className={button} disabled={date === today} onClick={() => setDate(today)}>Today</button>
          <button className={`${button} flex-1`} onClick={() => setDate(shift(date, 1))}>Next day<Icon name="right" size={16} /></button>
        </div>
      </div>
      <DayChecklist key={date} data={data} date={date} update={update} onWeight={onWeight} />
    </div>
  )
}
