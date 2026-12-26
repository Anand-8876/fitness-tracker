import { between, key, minutes, shift, weekday } from './dates'
import { blankDay } from './store'
import type { Data, DayLog, Plan, Profile, SetLog, Targets } from './types'

/** What the plan asks for on a given date. */
export function planFor(plan: Plan, date: string) {
  const wd = weekday(date)
  const routine = plan.routine.filter((r) => r.days.includes(wd)).sort((a, b) => minutes(a.time) - minutes(b.time))
  const workout = plan.split[wd]
  return { routine, meals: plan.meals, workout, isRest: !workout || workout.exercises.length === 0, habits: plan.habits }
}

export const logFor = (data: Data, date: string): DayLog => data.logs[date] ?? blankDay()

export function eaten(plan: Plan, log: DayLog) {
  let kcal = 0
  let protein = 0
  for (const m of plan.meals) for (const f of m.foods) if (log.done.includes(`f:${f.id}`)) {
    kcal += f.kcal
    protein += f.protein
  }
  return { kcal, protein }
}

export const planTotals = (plan: Plan) =>
  plan.meals.reduce(
    (t, m) => {
      for (const f of m.foods) {
        t.kcal += f.kcal
        t.protein += f.protein
      }
      return t
    },
    { kcal: 0, protein: 0 },
  )

export type Score = { percent: number; done: number; total: number; parts: { label: string; done: number; total: number }[] }

/**
 * How much of the day's plan is done: every routine block, food, habit and the
 * workout counts as one item; water and steps count as one item each, filled in
 * proportion to the target.
 */
export function score(data: Data, date: string): Score {
  const { plan } = data
  const p = planFor(plan, date)
  const log = logFor(data, date)
  const has = (id: string) => log.done.includes(id)
  const foods = plan.meals.flatMap((m) => m.foods)
  const parts = [
    { label: 'Routine', done: p.routine.filter((r) => has(`r:${r.id}`)).length, total: p.routine.length },
    { label: 'Meals', done: foods.filter((f) => has(`f:${f.id}`)).length, total: foods.length },
    { label: 'Workout', done: !p.isRest && has('workout') ? 1 : 0, total: p.isRest ? 0 : 1 },
    { label: 'Habits', done: p.habits.filter((h) => has(`h:${h.id}`)).length, total: p.habits.length },
  ]
  let done = parts.reduce((n, x) => n + x.done, 0)
  let total = parts.reduce((n, x) => n + x.total, 0)
  if (plan.targets.water > 0) {
    done += Math.min(1, log.water / plan.targets.water)
    total += 1
  }
  if (plan.targets.steps > 0) {
    done += Math.min(1, log.steps / plan.targets.steps)
    total += 1
  }
  return { percent: total ? Math.round((done / total) * 100) : 0, done, total, parts }
}

export const isLogged = (log: DayLog | undefined) =>
  !!log && (log.done.length > 0 || log.water > 0 || log.steps > 0 || !!log.note || Object.values(log.sets).some((r) => r.some((s) => +s.reps > 0)))

/** Every date from the start up to today (or `until`). */
export function trackedDates(profile: Profile, until = key()): string[] {
  const n = between(until, profile.startDate)
  return n < 0 ? [] : Array.from({ length: n + 1 }, (_, i) => shift(profile.startDate, i))
}

/** Days in a row, ending today or yesterday, at or above `threshold` percent. */
export function streak(data: Data, threshold = 60, today = key()) {
  if (!data.profile) return 0
  let n = 0
  let d = score(data, today).percent >= threshold ? today : shift(today, -1)
  while (d >= data.profile.startDate && score(data, d).percent >= threshold) {
    n++
    d = shift(d, -1)
  }
  return n
}

export function average(data: Data, daysBack: number, today = key()) {
  if (!data.profile) return 0
  const dates = trackedDates(data.profile, today).slice(-daysBack)
  if (!dates.length) return 0
  return Math.round(dates.reduce((n, d) => n + score(data, d).percent, 0) / dates.length)
}

export const weightSeries = (data: Data): [string, number][] => Object.entries(data.weights).sort(([a], [b]) => a.localeCompare(b))

export function currentWeight(data: Data) {
  return weightSeries(data).at(-1)?.[1] ?? data.profile?.startWeight ?? 0
}

/** Progress toward the goal weight, 0–1 (null without a goal). */
export function goalProgress(data: Data) {
  const p = data.profile
  if (!p?.goalWeight || p.goalWeight === p.startWeight) return null
  return Math.max(0, Math.min(1, (p.startWeight - currentWeight(data)) / (p.startWeight - p.goalWeight)))
}

const validSets = (rows: SetLog[] | undefined) => (rows ?? []).filter((s) => s.kg !== '' && +s.reps > 0)

/** The last logged set and the best weight for an exercise, before a date. */
export function history(data: Data, exerciseId: string, before: string) {
  let last: SetLog | null = null
  let best = 0
  for (const [d, log] of Object.entries(data.logs).sort(([a], [b]) => a.localeCompare(b))) {
    if (d >= before) continue
    const rows = validSets(log.sets[exerciseId])
    if (!rows.length) continue
    last = rows.at(-1)!
    best = Math.max(best, ...rows.map((s) => +s.kg))
  }
  return { last, best }
}

export function liftSeries(data: Data, exerciseId: string): [string, number][] {
  return Object.entries(data.logs)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([d, log]) => {
      const rows = validSets(log.sets[exerciseId])
      return rows.length ? [[d, Math.max(...rows.map((s) => +s.kg))] as [string, number]] : []
    })
}

/**
 * A starting point for daily targets: Mifflin–St Jeor resting burn × light
 * activity, adjusted for the goal; protein from body weight.
 */
export function suggestTargets(p: Pick<Profile, 'startWeight' | 'goalWeight' | 'heightCm' | 'age' | 'sex' | 'goal'>): Targets {
  const w = p.startWeight
  const bmr = p.heightCm && p.age ? 10 * w + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'female' ? -161 : p.sex === 'male' ? 5 : -78) : 22 * w
  const tdee = bmr * 1.4
  const adjust = p.goal === 'lose' ? -500 : p.goal === 'gain' ? 300 : 0
  const kcal = Math.max(1200, Math.round((tdee + adjust) / 10) * 10)
  const proteinPerKg = p.goal === 'gain' || p.goal === 'lose' ? 1.8 : 1.4
  return {
    kcal,
    protein: Math.round((p.goalWeight && p.goal === 'lose' ? Math.max(p.goalWeight, w * 0.85) : w) * proteinPerKg),
    water: Math.round(w * 0.035 * 4) / 4,
    steps: p.goal === 'lose' ? 10000 : 8000,
  }
}
