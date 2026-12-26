import { useState } from 'react'
import type { FormEvent } from 'react'
import { WD_SHORT, WEEKDAYS, clock, minutes } from '../lib/dates'
import { KIND_LABEL, uid } from '../lib/templates'
import type { Habit, Kind, Plan, RoutineItem } from '../lib/types'
import { DayPills, Empty, Heading, Icon, Sheet, button, card, field, ghost, iconForKind, pill, solid } from '../components/ui'

export const daysText = (d: number[]) => {
  if (d.length === 7) return 'Every day'
  if (!d.length) return 'No days'
  const k = d.join()
  if (k === '1,2,3,4,5') return 'Weekdays'
  if (k === '1,2,3,4,5,6') return 'Mon–Sat'
  if (k === '0,6') return 'Weekends'
  return [1, 2, 3, 4, 5, 6, 0].filter((x) => d.includes(x)).map((x) => WD_SHORT[x]).join(', ')
}

const blankItem = (): RoutineItem => ({ id: uid(), time: '08:00', end: '', title: '', note: '', kind: 'other', days: [0, 1, 2, 3, 4, 5, 6] })

function ItemForm({ initial, onSave, onClose, onDelete, onDuplicate }: { initial: RoutineItem; onSave: (r: RoutineItem) => void; onClose: () => void; onDelete?: () => void; onDuplicate?: (r: RoutineItem) => void }) {
  const [r, setR] = useState(initial)
  const [error, setError] = useState('')
  const set = (p: Partial<RoutineItem>) => setR({ ...r, ...p })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!r.days.length) return setError('Pick at least one day.')
    if (r.end && minutes(r.end) <= minutes(r.time)) return setError('The end time must be after the start time.')
    onSave({ ...r, title: r.title.trim() })
  }
  return (
    <Sheet
      title={onDelete ? 'Edit block' : 'New block'}
      onClose={onClose}
      footer={
        <>
          {onDelete && <button type="button" className={`${button} mr-auto`} aria-label="Delete block" onClick={onDelete}><Icon name="trash" size={16} /><span className="hidden sm:inline">Delete</span></button>}
          {onDuplicate && <button type="button" className={button} aria-label="Duplicate block" onClick={() => onDuplicate(r)}><Icon name="copy" size={16} /><span className="hidden sm:inline">Duplicate</span></button>}
          <button type="button" className={button} onClick={onClose}>Cancel</button>
          <button form="routine-form" className={solid}>Save block</button>
        </>
      }
    >
      <form id="routine-form" onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold">What is it?
          <input required maxLength={80} className={`${field} mt-1.5`} value={r.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Morning run, Breakfast, Read 20 pages" />
        </label>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Type</legend>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
              <button type="button" key={k} aria-pressed={r.kind === k} onClick={() => set({ kind: k })} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition ${r.kind === k ? 'border-ink bg-ink text-[color:var(--base)]' : 'border-line bg-base text-sub hover:border-sub'}`}>
                <Icon name={iconForKind(k)} size={15} />{KIND_LABEL[k]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">Start
            <input type="time" required className={`${field} mt-1.5`} value={r.time} onChange={(e) => set({ time: e.target.value })} />
          </label>
          <label className="text-sm font-semibold">End <span className="font-normal text-sub">· optional</span>
            <input type="time" className={`${field} mt-1.5`} value={r.end} onChange={(e) => set({ end: e.target.value })} />
          </label>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Repeat on <span className="font-normal text-sub">· {daysText(r.days)}</span></legend>
          <DayPills value={r.days} onChange={(days) => set({ days })} />
        </fieldset>
        <label className="block text-sm font-semibold">Note <span className="font-normal text-sub">· optional</span>
          <textarea maxLength={300} className={`${field} mt-1.5 min-h-20 py-2.5`} value={r.note} onChange={(e) => set({ note: e.target.value })} placeholder="Details, targets or reminders" />
        </label>
        {error && <p role="alert" className="text-sm font-semibold">{error}</p>}
      </form>
    </Sheet>
  )
}

export function Routine({ plan, setPlan }: { plan: Plan; setPlan: (p: Plan) => void }) {
  const [editing, setEditing] = useState<RoutineItem | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [filter, setFilter] = useState<number | 'all'>('all')
  const [habit, setHabit] = useState('')

  const items = [...plan.routine].sort((a, b) => minutes(a.time) - minutes(b.time)).filter((r) => filter === 'all' || r.days.includes(filter))
  const save = (r: RoutineItem) => {
    setPlan({ ...plan, routine: plan.routine.some((x) => x.id === r.id) ? plan.routine.map((x) => (x.id === r.id ? r : x)) : [...plan.routine, r] })
    setEditing(null)
  }
  const remove = (id: string) => {
    setPlan({ ...plan, routine: plan.routine.filter((x) => x.id !== id) })
    setEditing(null)
  }
  const addHabit = (e: FormEvent) => {
    e.preventDefault()
    if (!habit.trim()) return
    setPlan({ ...plan, habits: [...plan.habits, { id: uid(), text: habit.trim() }] })
    setHabit('')
  }
  const editHabit = (h: Habit, text: string) => setPlan({ ...plan, habits: plan.habits.map((x) => (x.id === h.id ? { ...x, text } : x)) })

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_380px] [&>*]:min-w-0">
      <section className={card}>
        <Heading icon="routine" sub="Each block becomes a tick box on the calendar" aside={<button className={solid} onClick={() => { setIsNew(true); setEditing(blankItem()) }}><Icon name="plus" size={18} /><span className="hidden sm:inline">Add block</span></button>}>
          Daily timeline
        </Heading>
        <div className="scrollbar-none flex gap-1.5 overflow-x-auto border-t border-line px-4 py-3 sm:px-5">
          {(['all', 1, 2, 3, 4, 5, 6, 0] as const).map((d) => (
            <button key={d} aria-pressed={filter === d} onClick={() => setFilter(d)} className={`min-h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition ${filter === d ? 'border-ink bg-ink text-[color:var(--base)]' : 'border-line text-sub hover:border-sub'}`}>
              {d === 'all' ? 'All days' : WD_SHORT[d]}
            </button>
          ))}
        </div>
        <div className="border-t border-line">
          {!items.length ? (
            <Empty icon="routine" title={plan.routine.length ? `Nothing on ${filter === 'all' ? 'any day' : WEEKDAYS[filter as number]}` : 'Your day is empty'} action={<button className={solid} onClick={() => { setIsNew(true); setEditing(blankItem()) }}><Icon name="plus" size={18} />Add your first block</button>}>
              Add blocks like wake-up, meals, workouts, walks and sleep, each with a time.
            </Empty>
          ) : (
            <ol className="relative px-4 py-4 sm:px-5">
              <span aria-hidden="true" className="absolute top-6 bottom-6 left-[calc(1.25rem+88px)] hidden w-px bg-line sm:block" />
              {items.map((r, i) => (
                <li key={r.id} className="rise relative grid grid-cols-1 items-start py-1 sm:grid-cols-[88px_1fr] sm:gap-3 sm:py-2" style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}>
                  <div className="hidden pt-3 pr-4 text-right sm:block">
                    <p className="font-display text-[19px] leading-none">{clock(r.time)}</p>
                    {r.end && <p className="mt-1 text-xs text-sub">→ {clock(r.end)}</p>}
                  </div>
                  <div className="group relative flex min-w-0 items-center gap-2 rounded-2xl sm:ml-2.5 border border-line bg-base py-2.5 pr-1 pl-3.5 sm:gap-3 sm:p-3 transition hover:border-sub">
                    <span aria-hidden="true" className="absolute top-5 -left-[27px] hidden size-2.5 sm:block rounded-full border-2 border-[color:var(--panel)] bg-ink" />
                    <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl border border-line bg-raised sm:flex"><Icon name={iconForKind(r.kind)} size={18} /></span>
                    <button className="min-w-0 flex-1 text-left" onClick={() => { setIsNew(false); setEditing(r) }}>
                      <span className="mb-0.5 block font-display text-[15px] tracking-wide text-sub sm:hidden">{clock(r.time)}{r.end ? ` – ${clock(r.end)}` : ''}</span>
                      <span className="line-clamp-2 block font-semibold break-words">{r.title}</span>
                      <span className="line-clamp-2 block text-sm text-sub sm:truncate">{KIND_LABEL[r.kind]} · {daysText(r.days)}{r.note ? ` · ${r.note}` : ''}</span>
                    </button>
                    <div className="flex shrink-0">
                      <button className={`${ghost} max-sm:!hidden`} aria-label={`Duplicate ${r.title}`} onClick={() => { setIsNew(true); setEditing({ ...r, id: uid(), title: `${r.title} (copy)` }) }}><Icon name="copy" size={16} /></button>
                      <button className={ghost} aria-label={`Edit ${r.title}`} onClick={() => { setIsNew(false); setEditing(r) }}><Icon name="edit" size={16} /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <div className="space-y-4">
        <section className={card}>
          <Heading icon="habit" sub="Ticked once a day, every day" aside={<span className={pill}>{plan.habits.length}</span>}>Daily rules</Heading>
          <div className="border-t border-line px-4 py-2 sm:px-5">
            {plan.habits.map((h) => (
              <div key={h.id} className="flex min-h-12 items-center gap-2 border-b border-line last:border-0">
                <Icon name="check" size={16} className="text-sub" />
                <input aria-label="Rule" className="min-h-10 flex-1 bg-transparent font-medium outline-none focus:underline" value={h.text} maxLength={120} onChange={(e) => editHabit(h, e.target.value)} onBlur={(e) => !e.target.value.trim() && setPlan({ ...plan, habits: plan.habits.filter((x) => x.id !== h.id) })} />
                <button className={ghost} aria-label={`Remove ${h.text}`} onClick={() => setPlan({ ...plan, habits: plan.habits.filter((x) => x.id !== h.id) })}><Icon name="trash" size={16} /></button>
              </div>
            ))}
            {!plan.habits.length && <p className="py-3 text-sm text-sub">e.g. no sugar, 10 minutes of stretching, no phone after 11 PM.</p>}
          </div>
          <form onSubmit={addHabit} className="flex gap-2 border-t border-line p-4 sm:p-5">
            <input className={field} maxLength={120} value={habit} onChange={(e) => setHabit(e.target.value)} placeholder="Add a rule" aria-label="New rule" />
            <button className={`${button} shrink-0`} aria-label="Add rule"><Icon name="plus" size={18} /></button>
          </form>
        </section>

        <section className={`${card} p-4 sm:p-5`}>
          <p className="font-display text-2xl uppercase">Week at a glance</p>
          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const n = plan.routine.filter((r) => r.days.includes(d)).length
              const w = plan.split[d]
              return (
                <button key={d} onClick={() => setFilter(d)} className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 transition ${filter === d ? 'border-ink' : 'border-line hover:border-sub'}`}>
                  <span className="text-xs font-semibold text-sub">{WD_SHORT[d].slice(0, 2)}</span>
                  <strong className="font-display text-2xl leading-none">{n}</strong>
                  <span className="text-[10px] text-sub">{w?.exercises.length ? 'gym' : 'rest'}</span>
                </button>
              )
            })}
          </div>
          <p className="mt-3 text-sm text-sub">Blocks per day. Gym sessions are set in Diet & Gym.</p>
        </section>
      </div>

      {editing && <ItemForm key={editing.id} onDuplicate={isNew ? undefined : (r) => { setIsNew(true); setEditing({ ...r, id: uid(), title: `${r.title} (copy)` }) }} initial={editing} onSave={save} onClose={() => setEditing(null)} onDelete={isNew ? undefined : () => remove(editing.id)} />}
    </div>
  )
}
