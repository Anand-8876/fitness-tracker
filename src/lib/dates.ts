// Dates are kept as local 'YYYY-MM-DD' strings so a day never shifts with time zones.

export const key = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const parse = (s: string) => new Date(`${s}T12:00:00`)
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && key(parse(s)) === s

export function shift(s: string, n: number) {
  const d = parse(s)
  d.setDate(d.getDate() + n)
  return key(d)
}

/** Whole days from b to a. */
export const between = (a: string, b: string) => Math.round((parse(a).getTime() - parse(b).getTime()) / 86400000)
export const weekday = (s: string) => parse(s).getDay()

export const fullDate = (s: string) => parse(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
export const longDate = (s: string) => parse(s).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
export const shortDate = (s: string) => parse(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
export const monthName = (y: number, m: number) => new Date(y, m, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const WD_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
/** Monday-first display order of weekday numbers. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

/** '18:30' -> '6:30 PM' */
export function clock(t: string) {
  if (!/^\d{2}:\d{2}$/.test(t)) return t
  const [h, m] = t.split(':').map(Number)
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export const minutes = (t: string) => (/^\d{2}:\d{2}$/.test(t) ? +t.slice(0, 2) * 60 + +t.slice(3) : 0)
