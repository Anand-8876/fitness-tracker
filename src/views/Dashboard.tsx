import { useEffect, useMemo, useState } from 'react'
import { WEEKDAYS, between, clock, fullDate, key, minutes, shift, shortDate, weekday } from '../lib/dates'
import { average, currentWeight, eaten, goalProgress, liftSeries, logFor, planFor, score, streak, weightSeries } from '../lib/stats'
import type { Data } from '../lib/types'
import { Bar, Chart, Check, Heading, Icon, Ring, button, card, field, fmt, iconForKind, label, pill, solid } from '../components/ui'

function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])
  return now
}

function greeting(h: number) {
  return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export function Dashboard({ data, openDay, toggleToday, exportPdf }: { data: Data; openDay: (d: string) => void; toggleToday: (id: string) => void; exportPdf: () => void }) {
  const profile = data.profile!
  const now = useClock()
  const today = key(now)
  const waiting = profile.startDate > today
  const dayNo = between(today, profile.startDate) + 1
  const s = score(data, today)
  const p = planFor(data.plan, today)
  const log = logFor(data, today)
  const food = eaten(data.plan, log)
  const weights = weightSeries(data)
  const cur = currentWeight(data)
  const change = +(cur - profile.startWeight).toFixed(1)
  const progress = goalProgress(data)
  const toGo = profile.goalWeight ? +(cur - profile.goalWeight).toFixed(1) : null
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const next = p.routine.find((r) => !log.done.includes(`r:${r.id}`) && minutes(r.end || r.time) >= nowMin) ?? p.routine.find((r) => !log.done.includes(`r:${r.id}`))
  const open = p.routine.filter((r) => !log.done.includes(`r:${r.id}`)).slice(0, 5)
  const exercises = useMemo(() => {
    const seen = new Map<string, string>()
    for (const w of data.plan.split) for (const e of w.exercises) if (e.name && !seen.has(e.id)) seen.set(e.id, e.name)
    return [...seen]
  }, [data.plan.split])
  const [lift, setLift] = useState(exercises[0]?.[0] ?? '')
  const last14 = Array.from({ length: 14 }, (_, i) => shift(today, i - 13))
  const backupDue = !waiting && dayNo > 3 && (!data.lastExport || between(today, data.lastExport) >= 7)
  const weighedThisWeek = weights.some(([d]) => between(today, d) < 7 && between(today, d) >= 0)

  const tiles = [
    { label: 'Current weight', value: `${fmt(cur)} kg`, sub: weights.length > 1 ? `Last weigh-in ${shortDate(weights.at(-1)![0])}` : 'Starting weight', icon: 'scale' },
    { label: change <= 0 ? 'Change' : 'Change', value: `${change > 0 ? '+' : ''}${fmt(change)} kg`, sub: `Since ${shortDate(profile.startDate)}`, icon: 'trend' },
    { label: 'To goal', value: toGo === null ? '—' : `${fmt(Math.abs(toGo))} kg`, sub: profile.goalWeight ? `Goal ${fmt(profile.goalWeight)} kg${progress !== null ? ` · ${Math.round(progress * 100)}%` : ''}` : 'Set a goal in Profile', icon: 'target', bar: progress },
    { label: 'Streak', value: `${streak(data)} day${streak(data) === 1 ? '' : 's'}`, sub: `7-day average ${average(data, 7, today)}%`, icon: 'bolt' },
  ]
  const meters = [
    { name: 'Calories', icon: 'fire', v: food.kcal, max: data.plan.targets.kcal, unit: 'kcal' },
    { name: 'Protein', icon: 'protein', v: food.protein, max: data.plan.targets.protein, unit: 'g' },
    { name: 'Water', icon: 'water', v: log.water, max: data.plan.targets.water, unit: 'L' },
    { name: 'Steps', icon: 'steps', v: log.steps, max: data.plan.targets.steps, unit: '' },
  ]

  return (
    <div className="space-y-5">
      <section className="grain relative isolate flex min-h-[230px] flex-wrap items-center justify-between gap-5 overflow-hidden rounded-3xl border border-[#2a2a2a] bg-[#0d0d0d] px-5 py-6 text-white sm:min-h-[270px] sm:px-9">
        <img aria-hidden="true" alt="" src="/iron.webp" className="pointer-events-none absolute inset-0 -z-10 size-full object-cover object-[62%_55%] opacity-95" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />
        <div className="rise min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#575757] bg-black/50 px-3 py-1 text-xs font-semibold tracking-[.17em] uppercase backdrop-blur">
            <span className="size-1.5 animate-pulse rounded-full bg-white" />{waiting ? 'Starts soon' : `Week ${Math.ceil(dayNo / 7)} · ${WEEKDAYS[weekday(today)]}`}
          </span>
          <p className="mt-3 text-[16px] font-medium text-[#d1d1d1]">{greeting(now.getHours())}, {profile.name}</p>
          <h2 className="font-display text-[64px] leading-[.92] uppercase sm:text-[96px]">{waiting ? `In ${-dayNo + 1} day${-dayNo + 1 === 1 ? '' : 's'}` : `Day ${dayNo}`}</h2>
          <p className="mt-2 max-w-sm text-sm text-[#cfcfcf] sm:text-[16px]">{waiting ? `Your plan starts ${fullDate(profile.startDate)}. Use the time to build your routine.` : s.percent >= 100 ? 'Everything done. That is how it is built.' : 'Small wins. Stacked daily.'}</p>
        </div>
        {!waiting && <Ring percent={s.percent} size={150} dark />}
      </section>

      {backupDue && (
        <section className={`${card} flex flex-wrap items-center justify-between gap-3 p-4`}>
          <p className="flex items-center gap-3"><Icon name="pdf" /><span><strong>Keep a copy of your progress.</strong> <span className="text-sub">Your data lives only in this browser{data.lastExport ? `; last report ${shortDate(data.lastExport)}` : ''}.</span></span></p>
          <button className={solid} onClick={exportPdf}><Icon name="download" size={17} />Download PDF</button>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <div key={t.label} className={`${card} rise p-4 sm:p-5`} style={{ animationDelay: `${i * 50}ms` }}>
            <p className="flex items-center gap-2 text-sm font-semibold text-sub"><Icon name={t.icon} size={16} />{t.label}</p>
            <strong className="mt-2 block font-display text-[32px] leading-none uppercase sm:text-[40px]">{t.value}</strong>
            <p className="mt-1.5 text-xs text-sub">{t.sub}</p>
            {t.bar != null && <Bar value={t.bar} max={1} className="mt-2.5 block" />}
          </div>
        ))}
      </div>

      {!waiting && (
        <div className="grid items-start gap-4 lg:grid-cols-[1.1fr_1fr] [&>*]:min-w-0">
          <section className={card}>
            <Heading icon="routine" sub={next ? `Up next: ${clock(next.time)} · ${next.title}` : p.routine.length ? 'Routine complete for today' : 'No routine blocks today'} aside={<button className={button} onClick={() => openDay(today)}>Open today<Icon name="arrow" size={16} /></button>}>
              Today
            </Heading>
            <div className="border-t border-line px-4 sm:px-5">
              {open.map((r) => (
                <button key={r.id} role="checkbox" aria-checked={false} onClick={() => toggleToday(`r:${r.id}`)} className="flex min-h-[56px] w-full items-center gap-3 border-b border-line text-left last:border-0">
                  <Check checked={false} />
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.title}</span><span className="block text-sm text-sub">{clock(r.time)}{r.end ? ` – ${clock(r.end)}` : ''}</span></span>
                  {r.id === next?.id && <span className={pill}>Next</span>}
                  <Icon name={iconForKind(r.kind)} size={17} className="text-sub" />
                </button>
              ))}
              {!open.length && <p className="py-5 text-sm text-sub">{p.routine.length ? 'Every routine block is ticked. 🔥' : 'Build your day in the Routine tab.'}</p>}
            </div>
            <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
              {meters.map((m) => (
                <button key={m.name} onClick={() => openDay(today)} className="bg-panel p-3.5 text-left hover:bg-raised sm:p-4">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-sub"><Icon name={m.icon} size={14} />{m.name}</span>
                  <span className="mt-1 block font-display text-2xl leading-none">{fmt(m.v)}<span className="text-sm font-sans font-normal text-sub"> / {fmt(m.max)} {m.unit}</span></span>
                  <Bar value={m.v} max={m.max} className="mt-2 block" />
                </button>
              ))}
            </div>
            {!p.isRest && (
              <button onClick={() => openDay(today)} className="flex w-full items-center gap-3 border-t border-line px-4 py-3.5 text-left hover:bg-raised sm:px-5">
                <Icon name="gym" />
                <span className="flex-1"><span className="block font-semibold">{p.workout.name}</span><span className="text-sm text-sub">{p.workout.exercises.length} exercises · {log.done.includes('workout') ? 'done' : 'log your sets'}</span></span>
                <Icon name="arrow" size={16} />
              </button>
            )}
          </section>

          <section className={card}>
            <Heading icon="calendar" sub={`Last 14 days · average ${average(data, 14, today)}%`}>Consistency</Heading>
            <div className="border-t border-line p-4 sm:p-5">
              <div className="flex h-40 items-end gap-1.5">
                {last14.map((d) => {
                  const tracked = d >= profile.startDate
                  const pct = tracked ? score(data, d).percent : 0
                  return (
                    <button key={d} onClick={() => tracked && openDay(d)} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5" aria-label={`${fullDate(d)}: ${tracked ? `${pct}%` : 'before start'}`}>
                      <span className="text-[10px] text-sub opacity-0 transition group-hover:opacity-100">{tracked ? `${pct}%` : ''}</span>
                      <span className={`w-full rounded-md transition-[height] duration-500 ${tracked ? 'bg-ink' : 'border border-dashed border-line'} ${d === today ? '' : 'opacity-80'}`} style={{ height: tracked ? `${Math.max(4, pct)}%` : '8%' }} />
                      <span className={`text-[10px] font-semibold ${d === today ? 'text-ink' : 'text-sub'}`}>{['S', 'M', 'T', 'W', 'T', 'F', 'S'][weekday(d)]}</span>
                    </button>
                  )
                })}
              </div>
              {!weighedThisWeek && <button onClick={() => openDay(today)} className={`${button} mt-4 w-full`}><Icon name="scale" size={16} />Log this week's weigh-in</button>}
            </div>
          </section>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <section className={card}>
          <Heading icon="trend" sub={`${weights.length} weigh-in${weights.length === 1 ? '' : 's'}`}>Weight trend</Heading>
          <div className="border-t border-line"><Chart values={weights} unit="kg" goal={profile.goalWeight} empty="Log a weigh-in on the calendar to see your trend." /></div>
        </section>
        <section className={card}>
          <Heading icon="gym" sub="Heaviest set per session">Lift progress</Heading>
          <div className="border-t border-line">
            {exercises.length ? (
              <>
                <div className="px-4 pt-4 sm:px-5">
                  <select aria-label="Exercise" className={field} value={lift} onChange={(e) => setLift(e.target.value)}>
                    {exercises.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                  </select>
                </div>
                <Chart values={liftSeries(data, lift)} unit="kg" empty="Log sets for this exercise to chart it." />
              </>
            ) : (
              <p className="p-5 text-sm text-sub">Add exercises to your split in Diet & Gym.</p>
            )}
          </div>
        </section>
      </div>
      <p className={`${label} text-center`}>Day score = routine, meals, workout and rules ticked + water and steps toward target</p>
    </div>
  )
}
