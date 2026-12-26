import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { shortDate } from '../lib/dates'

/* ------------------------------------------------------------------ icons */

const paths: Record<string, ReactNode> = {
  logo: <><path d="m2 17 5-10h5L7 17zM10 17l5-10h5l-5 10z" fill="currentColor" stroke="none" /><path d="m17 17 3-6h3l-3 6z" fill="currentColor" stroke="none" /></>,
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  routine: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  plan: <><rect x="5" y="4" width="14" height="17" rx="2" /><rect x="9" y="2" width="6" height="4" rx="1" /><path d="M9 11h6m-6 4h6" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  gym: <path d="m6 18 12-12M4 15l5 5m6-16 5 5M2 17l5 5M17 2l5 5M3 18l-1 1 3 3 1-1M18 3l1-1 3 3-1 1" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
  moon: <path d="M20 15A8 8 0 0 1 9 4a8 8 0 1 0 11 11Z" />,
  left: <path d="m15 6-6 6 6 6" />,
  right: <path d="m9 6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  up: <path d="m6 15 6-6 6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  edit: <path d="m4 20 4-1 11-11-3-3L5 16zm10-13 3 3" />,
  trash: <path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
  fire: <path d="M12 22c-4 0-7-3-7-7 0-3 2-6 4-8 0 3 1 4 2 4 2-2 3-5 2-9 5 4 7 8 7 13 0 4-3 7-8 7Zm0 0c-2 0-3-2-3-3 0-2 2-4 3-5 0 2 3 3 3 5 0 1-1 3-3 3Z" />,
  protein: <><path d="m8 3 8 0 5 9-5 9H8l-5-9z" /><path d="M8 12h8m-4-4v8" /></>,
  water: <path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13ZM8 16a4 4 0 0 0 3 3" />,
  steps: <path d="M6 14c2 0 3-3 3-6S8 3 6 3 3 6 3 9s1 5 3 5Zm0 3v2m12-1c-2 0-3-3-3-6s1-5 3-5 3 3 3 6-1 5-3 5Zm0 3v1" />,
  check: <path d="m5 12 4 4L19 6" />,
  run: <><circle cx="16" cy="4" r="2" /><path d="m4 9 5-2 4 2 3 4 4 1M13 9l-3 6 5 2 1 4m-6-6-3 4H3" /></>,
  walk: <><circle cx="13" cy="4" r="2" /><path d="m9 21 3-7 3 3v4M12 14l-1-5 4 3 3 1M11 9 7 11v4" /></>,
  food: <path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18m13 0V3c-4 2-5 6-5 10h5" />,
  scale: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M7 9a7 7 0 0 1 10 0l-2 3H9zm5 1 2-2" /></>,
  note: <><path d="M5 3h14v13l-5 5H5zM14 21v-5h5M8 8h8m-8 4h6" /></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />,
  upload: <path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5" />,
  pdf: <><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6M9 13h2a1.5 1.5 0 0 1 0 3H9v-5m6 5v-5h2m-2 2.5h1.5" /></>,
  work: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V4h6v3M3 13h18" /></>,
  study: <path d="M2 8l10-4 10 4-10 4zm4 2v5c3 2 9 2 12 0v-5" />,
  habit: <path d="M12 3 3 8l9 5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
  other: <><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></>,
  trend: <path d="M3 3v18h18M7 15l5-5 4 3 5-7m-5 0h5v5" />,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  install: <><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M12 8v6m-3-3 3 3 3-3M10 19h4" /></>,
}
const kindIcon: Record<string, string> = { wake: 'sun', meal: 'food', workout: 'gym', cardio: 'run', walk: 'walk', water: 'water', work: 'work', study: 'study', habit: 'habit', sleep: 'moon', other: 'other' }
export const iconForKind = (k: string) => kindIcon[k] ?? 'other'

export function Icon({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      {paths[name] ?? paths.other}
    </svg>
  )
}

/* ---------------------------------------------------------------- styles */

export const card = 'rounded-2xl border border-line bg-panel'
export const field = 'min-h-11 w-full rounded-xl border border-line bg-base px-3 text-ink placeholder:text-dim'
export const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-raised px-4 text-sm font-semibold transition hover:border-sub disabled:cursor-not-allowed disabled:opacity-50'
export const solid = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-[color:var(--base)] transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50'
export const ghost = 'inline-flex size-10 items-center justify-center rounded-full text-sub transition hover:bg-raised hover:text-ink'
export const label = 'text-xs font-semibold tracking-[.16em] text-sub uppercase'
export const pill = 'rounded-full border border-line bg-raised px-2.5 py-1 text-xs font-semibold text-sub'

export const fmt = (n: number, digits = 1) => n.toLocaleString('en-US', { maximumFractionDigits: digits })

/* ------------------------------------------------------------ components */

export function Check({ checked, size = 22 }: { checked: boolean; size?: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-[7px] border transition ${checked ? 'border-ink bg-ink text-[color:var(--base)]' : 'border-sub text-transparent'}`}
    >
      <Icon name="check" size={size - 7} />
    </span>
  )
}

export function Heading({ children, icon, aside, sub }: { children: ReactNode; icon?: string; aside?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <span className="flex size-9 items-center justify-center rounded-xl border border-line bg-raised text-ink">
            <Icon name={icon} size={18} />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-display text-[24px] leading-none uppercase sm:text-[26px]">{children}</h2>
          {sub && <p className="mt-1 truncate text-sm text-sub">{sub}</p>}
        </div>
      </div>
      {aside}
    </div>
  )
}

export function Ring({ percent, size = 140, label = 'Daily score', dark = false }: { percent: number; size?: number; label?: string; dark?: boolean }) {
  const p = Math.max(0, Math.min(100, percent))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="52" fill={dark ? '#111' : 'none'} fillOpacity=".9" stroke={dark ? '#3a3a3a' : 'var(--track)'} strokeWidth="6" />
        <circle cx="60" cy="60" r="52" fill="none" stroke={dark ? '#fff' : 'var(--ink)'} strokeWidth="6" pathLength="100" strokeDasharray={`${p} 100`} strokeLinecap="round" className="transition-[stroke-dasharray] duration-700" />
      </svg>
      <div className={`absolute inset-0 flex flex-col items-center justify-center ${dark ? 'text-white' : ''}`}>
        <strong className="font-display leading-[.9]" style={{ fontSize: size * 0.33 }}>{Math.round(p)}%</strong>
        {label && <span className={`mt-1 text-[10px] font-semibold tracking-[.14em] uppercase ${dark ? 'text-[#c4c4c4]' : 'text-sub'}`}>{label}</span>}
      </div>
    </div>
  )
}

export function Bar({ value, max, className = '' }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className={`h-[6px] flex-1 overflow-hidden rounded-full bg-track ${className}`}>
      <div className="h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Chart({ values, unit, empty, goal }: { values: [string, number][]; unit: string; empty: string; goal?: number | null }) {
  if (!values.length) return <p className="flex min-h-44 items-center justify-center p-5 text-center text-sub">{empty}</p>
  const series = values.slice(-12)
  const nums = series.map(([, v]) => v).concat(goal ? [goal] : [])
  const min = Math.min(...nums) - 0.5
  const max = Math.max(...nums) + 0.5
  const y = (n: number) => 10 + ((max - n) * 124) / (max - min)
  const coords = series.map(([, n], i) => [series.length === 1 ? 235 : 12 + (i * 446) / (series.length - 1), y(n)])
  return (
    <div className="grid grid-cols-[52px_1fr] gap-x-2 p-4 sm:p-5">
      <div className="flex flex-col justify-between pt-0.5 pb-2 text-right text-xs text-sub">
        {[max, (min + max) / 2, min].map((n) => <span key={n}>{fmt(n)} {unit}</span>)}
      </div>
      <svg viewBox="0 0 470 145" preserveAspectRatio="none" className="h-40 w-full overflow-visible text-ink" role="img" aria-label={series.map(([d, v]) => `${shortDate(d)}: ${v} ${unit}`).join(', ')}>
        {[10, 72, 134].map((yy) => <path key={yy} d={`M0 ${yy}H470`} className="stroke-line" strokeDasharray="4 5" />)}
        {goal ? <path d={`M0 ${y(goal)}H470`} stroke="currentColor" strokeOpacity=".45" strokeDasharray="2 6" vectorEffect="non-scaling-stroke" /> : null}
        <polygon points={`${coords[0][0]},145 ${coords.map((c) => c.join(',')).join(' ')} ${coords.at(-1)![0]},145`} fill="currentColor" fillOpacity=".06" />
        <polyline points={coords.map((c) => c.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {coords.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="3.6" fill="currentColor" />)}
      </svg>
      <div className={`col-start-2 mt-2 flex gap-1 text-xs text-sub ${series.length === 1 ? 'justify-center' : 'justify-between'}`}>
        {series.map(([d], i) => <span key={d + i} className={series.length > 5 && i % 2 && i !== series.length - 1 ? 'hidden sm:inline' : ''}>{shortDate(d)}</span>)}
      </div>
      {goal ? <p className="col-start-2 mt-2 text-xs text-sub">Dotted line: goal {fmt(goal)} {unit}</p> : null}
    </div>
  )
}

/** A centred dialog on desktop, a bottom sheet on phones. */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    box.current?.querySelector<HTMLElement>('input, select, textarea, button')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby={id} className="pop flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-line bg-panel sm:max-w-xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 id={id} className="font-display text-[26px] leading-none uppercase">{title}</h2>
          <button className={ghost} onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  )
}

export function DayPills({ value, onChange }: { value: number[]; onChange: (d: number[]) => void }) {
  const order = [1, 2, 3, 4, 5, 6, 0]
  const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  return (
    <div className="flex flex-wrap gap-1.5">
      {order.map((d) => {
        const on = value.includes(d)
        return (
          <button
            type="button"
            key={d}
            aria-pressed={on}
            aria-label={names[d]}
            onClick={() => onChange(on ? value.filter((x) => x !== d) : [...value, d].sort())}
            className={`size-10 rounded-full border text-sm font-semibold transition ${on ? 'border-ink bg-ink text-[color:var(--base)]' : 'border-line bg-base text-sub hover:border-sub'}`}
          >
            {letters[d]}
          </button>
        )
      })}
    </div>
  )
}

export function Empty({ icon, title, children, action }: { icon: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl border border-line bg-raised"><Icon name={icon} /></span>
      <p className="font-display text-2xl uppercase">{title}</p>
      {children && <p className="max-w-sm text-sm text-sub">{children}</p>}
      {action}
    </div>
  )
}
