// Everything lives in this browser's localStorage under one key. Nothing is sent anywhere.

import { useEffect, useState } from 'react'
import { isDate } from './dates'
import { DEFAULT_TARGETS, KIND_LABEL, SPLITS } from './templates'
import type { Data, DayLog, Plan, Profile, SetLog } from './types'

export const STORAGE_KEY = 'fitplan-v3'
const LEGACY_KEY = 'fitness-tracker-v2'

export const blankDay = (): DayLog => ({ done: [], water: 0, steps: 0, sets: {}, note: '' })

export const emptyPlan = (): Plan => ({ routine: [], meals: [], split: SPLITS.none.build(), habits: [], targets: { ...DEFAULT_TARGETS } })

export const emptyData = (): Data => ({
  v: 3,
  profile: null,
  plan: emptyPlan(),
  logs: {},
  weights: {},
  theme: 'dark',
  weighDay: 0,
  lastExport: null,
})

/* ------------------------------------------------------------ validation */

type Obj = Record<string, unknown>
const obj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown, min = 0, max = 1e7) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null)
const text = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : '')
const list = (v: unknown) => (Array.isArray(v) ? v : [])
const time = (v: unknown) => (typeof v === 'string' && /^\d{2}:\d{2}$/.test(v) ? v : '')
const days = (v: unknown) => [...new Set(list(v).filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort()

function cleanPlan(raw: unknown): Plan {
  const p = obj(raw) ? raw : {}
  const t = obj(p.targets) ? p.targets : {}
  const split = list(p.split)
  return {
    targets: {
      kcal: num(t.kcal, 0, 20000) ?? DEFAULT_TARGETS.kcal,
      protein: num(t.protein, 0, 1000) ?? DEFAULT_TARGETS.protein,
      water: num(t.water, 0, 20) ?? DEFAULT_TARGETS.water,
      steps: num(t.steps, 0, 200000) ?? DEFAULT_TARGETS.steps,
    },
    routine: list(p.routine).filter(obj).map((r) => ({
      id: text(r.id, 40) || Math.random().toString(36).slice(2, 9),
      time: time(r.time) || '08:00',
      end: time(r.end),
      title: text(r.title, 80) || 'Untitled',
      note: text(r.note, 300),
      kind: (typeof r.kind === 'string' && r.kind in KIND_LABEL ? r.kind : 'other') as Plan['routine'][number]['kind'],
      days: Array.isArray(r.days) ? days(r.days) : [0, 1, 2, 3, 4, 5, 6],
    })),
    meals: list(p.meals).filter(obj).map((m) => ({
      id: text(m.id, 40) || Math.random().toString(36).slice(2, 9),
      name: text(m.name, 60) || 'Meal',
      time: time(m.time),
      foods: list(m.foods).filter(obj).map((f) => ({
        id: text(f.id, 40) || Math.random().toString(36).slice(2, 9),
        name: text(f.name, 80) || 'Food',
        amount: text(f.amount, 40),
        kcal: num(f.kcal, 0, 10000) ?? 0,
        protein: num(f.protein, 0, 1000) ?? 0,
      })),
    })),
    split: Array.from({ length: 7 }, (_, i) => {
      const w = obj(split[i]) ? (split[i] as Obj) : {}
      return {
        name: text(w.name, 60) || 'Rest',
        exercises: list(w.exercises).filter(obj).map((e) => ({
          id: text(e.id, 40) || Math.random().toString(36).slice(2, 9),
          name: text(e.name, 80) || 'Exercise',
          sets: Math.round(num(e.sets, 1, 20) ?? 3),
          reps: text(e.reps, 20) || '10',
        })),
      }
    }),
    habits: list(p.habits).filter(obj).map((h) => ({ id: text(h.id, 40) || Math.random().toString(36).slice(2, 9), text: text(h.text, 120) || 'Habit' })),
  }
}

const cleanSets = (v: unknown): Record<string, SetLog[]> =>
  Object.fromEntries(
    Object.entries(obj(v) ? v : {}).map(([k, rows]) => [
      k.slice(0, 40),
      list(rows).map((s) => ({ kg: obj(s) && s.kg != null ? String(s.kg).slice(0, 8) : '', reps: obj(s) && s.reps != null ? String(s.reps).slice(0, 8) : '' })),
    ]),
  )

function cleanProfile(v: unknown): Profile | null {
  if (!obj(v)) return null
  const startWeight = num(v.startWeight, 1, 700)
  if (!startWeight || !isDate(v.startDate)) return null
  return {
    name: text(v.name, 40) || 'You',
    startWeight,
    goalWeight: num(v.goalWeight, 1, 700),
    heightCm: num(v.heightCm, 50, 260),
    age: num(v.age, 5, 120),
    sex: v.sex === 'male' || v.sex === 'female' || v.sex === 'other' ? v.sex : null,
    goal: v.goal === 'gain' || v.goal === 'maintain' || v.goal === 'fit' ? v.goal : 'lose',
    startDate: v.startDate,
  }
}

/** Accepts anything (a saved state or a backup file); returns clean data, or null if it is not ours. */
export function sanitize(raw: unknown): Data | null {
  if (!obj(raw) || raw.v !== 3 || !obj(raw.plan) || !obj(raw.logs) || !obj(raw.weights)) return null
  const logs: Data['logs'] = {}
  for (const [d, l] of Object.entries(raw.logs)) {
    if (!isDate(d) || !obj(l)) continue
    logs[d] = {
      done: [...new Set(list(l.done).filter((x): x is string => typeof x === 'string'))],
      water: num(l.water, 0, 30) ?? 0,
      steps: Math.round(num(l.steps, 0, 300000) ?? 0),
      sets: cleanSets(l.sets),
      note: text(l.note, 2000),
    }
  }
  const weights: Data['weights'] = {}
  for (const [d, w] of Object.entries(raw.weights)) if (isDate(d) && num(w, 1, 700)) weights[d] = w as number
  return {
    v: 3,
    profile: cleanProfile(raw.profile),
    plan: cleanPlan(raw.plan),
    logs,
    weights,
    theme: raw.theme === 'light' ? 'light' : 'dark',
    weighDay: Number.isInteger(raw.weighDay) && (raw.weighDay as number) >= 0 && (raw.weighDay as number) <= 6 ? (raw.weighDay as number) : 0,
    lastExport: isDate(raw.lastExport) ? raw.lastExport : null,
  }
}

/* --------------------------------------------------------------- legacy */

/** Data from the first version of this app (one fixed plan), if this browser has it. */
export type Legacy = { start: string; startWeight: number | null; goalWeight: number | null; logs: Data['logs']; weights: Data['weights'] }

export function readLegacy(): Legacy | null {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(LEGACY_KEY) ?? 'null')
    if (!obj(raw) || !isDate(raw.start)) return null
    const logs: Data['logs'] = {}
    for (const [d, r] of Object.entries(obj(raw.days) ? raw.days : {})) {
      if (!isDate(d) || !obj(r)) continue
      const on = (v: unknown) => Object.entries(obj(v) ? v : {}).filter(([, x]) => x === true).map(([k]) => k)
      const checks = on(r.checks)
      const done = [...checks.map((k) => `r:${k}`), ...on(r.items).map((k) => `f:${k}`), ...on(r.clean).map((k) => `h:${k}`)]
      if (checks.includes('gym')) done.push('workout')
      logs[d] = { done, water: num(Number(r.water), 0, 30) ?? 0, steps: Math.round(num(Number(r.steps), 0, 300000) ?? 0), sets: cleanSets(r.sets), note: text(r.note, 2000) }
    }
    const weights: Data['weights'] = {}
    let startWeight: number | null = null
    for (const [week, wv] of Object.entries(obj(raw.weights) ? raw.weights : {})) {
      if (!obj(wv) || !isDate(wv.date)) continue
      const kg = num(Number(wv.kg), 1, 700)
      if (!kg) continue
      weights[wv.date] = kg
      if (week === '1') startWeight = kg
    }
    if (!Object.keys(logs).length && !Object.keys(weights).length) return null
    return { start: raw.start, startWeight, goalWeight: num(Number(raw.goalWeight), 1, 700), logs, weights }
  } catch {
    return null
  }
}

/* ---------------------------------------------------------------- state */

function load(): Data {
  try {
    const saved = sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
    if (saved) return saved
  } catch {
    /* first visit, or storage blocked */
  }
  return emptyData()
}

/** The app's state, saved to localStorage on every change. */
export function useData() {
  const [data, setData] = useState<Data>(load)
  const [saveError, setSaveError] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
    document.documentElement.dataset.theme = data.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', data.theme === 'dark' ? '#090909' : '#ffffff')
  }, [data])
  return [data, setData, saveError] as const
}

export function downloadFile(content: BlobPart, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
