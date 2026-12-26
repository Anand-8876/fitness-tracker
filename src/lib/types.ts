export type Kind = 'wake' | 'meal' | 'workout' | 'cardio' | 'walk' | 'water' | 'work' | 'study' | 'habit' | 'sleep' | 'other'

export type Goal = 'lose' | 'gain' | 'maintain' | 'fit'
export type Sex = 'male' | 'female' | 'other'

export type Profile = {
  name: string
  startWeight: number
  goalWeight: number | null
  heightCm: number | null
  age: number | null
  sex: Sex | null
  goal: Goal
  startDate: string
}

/** One block of the day. `days` holds the weekdays it applies to, 0 = Sunday. */
export type RoutineItem = { id: string; time: string; end: string; title: string; note: string; kind: Kind; days: number[] }

export type Food = { id: string; name: string; amount: string; kcal: number; protein: number }
export type Meal = { id: string; name: string; time: string; foods: Food[] }

export type Exercise = { id: string; name: string; sets: number; reps: string }
/** A weekday's session; no exercises means a rest day. */
export type Workout = { name: string; exercises: Exercise[] }

export type Habit = { id: string; text: string }
export type Targets = { kcal: number; protein: number; water: number; steps: number }

export type Plan = {
  routine: RoutineItem[]
  meals: Meal[]
  /** Indexed by weekday, 0 = Sunday. */
  split: Workout[]
  habits: Habit[]
  targets: Targets
}

export type SetLog = { kg: string; reps: string }

/**
 * One day's log. `done` holds ticked ids: r:<routine>, f:<food>, h:<habit>, and
 * "workout" for the gym session.
 */
export type DayLog = { done: string[]; water: number; steps: number; sets: Record<string, SetLog[]>; note: string }

export type Data = {
  v: 3
  profile: Profile | null
  plan: Plan
  logs: Record<string, DayLog>
  weights: Record<string, number>
  theme: 'dark' | 'light'
  /** Weekday for the weekly weigh-in, 0 = Sunday. */
  weighDay: number
  lastExport: string | null
}
