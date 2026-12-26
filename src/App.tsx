import { useEffect, useRef, useState } from 'react'
import { key } from './lib/dates'
import { blankDay, useData } from './lib/store'
import type { Data, Plan } from './lib/types'
import { Icon, button, card } from './components/ui'
import { Onboarding } from './views/Onboarding'
import { Dashboard } from './views/Dashboard'
import { Routine } from './views/Routine'
import { Plans } from './views/Plans'
import { Calendar } from './views/Calendar'
import { Settings } from './views/Settings'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', short: 'Home', icon: 'dashboard', kicker: 'Your overview' },
  { id: 'routine', label: 'Routine', short: 'Routine', icon: 'routine', kicker: 'Build your day' },
  { id: 'plans', label: 'Diet & Gym', short: 'Diet & Gym', icon: 'plan', kicker: 'What you eat and train' },
  { id: 'calendar', label: 'Calendar', short: 'Calendar', icon: 'calendar', kicker: 'Tick off each day' },
  { id: 'settings', label: 'Profile', short: 'Profile', icon: 'user', kicker: 'You and your data' },
] as const
type Tab = (typeof TABS)[number]['id']
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const fromHash = (): Tab => {
  const h = location.hash.slice(1)
  return (TABS.some((t) => t.id === h) ? h : 'dashboard') as Tab
}

export default function App() {
  const [data, setData, saveError] = useData()
  const [tab, setTabState] = useState<Tab>(fromHash)
  const [date, setDate] = useState(key)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const installEvent = useRef<InstallEvent | null>(null)

  useEffect(() => {
    const onHash = () => setTabState(fromHash())
    const before = (e: Event) => {
      e.preventDefault()
      installEvent.current = e as InstallEvent
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('beforeinstallprompt', before)
    if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
    navigator.storage?.persist?.().catch(() => {})
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('beforeinstallprompt', before)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const setTab = (t: Tab) => {
    history.replaceState(null, '', t === 'dashboard' ? location.pathname : `#${t}`)
    setTabState(t)
    window.scrollTo({ top: 0 })
  }

  async function exportPdf() {
    setBusy(true)
    try {
      const { exportPdf: run } = await import('./lib/pdf')
      run(data)
      setData((d) => ({ ...d, lastExport: key() }))
      setToast('PDF report downloaded')
    } catch {
      setToast('Could not build the PDF. Try again, or download a JSON backup.')
    } finally {
      setBusy(false)
    }
  }

  async function install() {
    if (matchMedia('(display-mode: standalone)').matches) return setToast('Already installed: you are using the app.')
    const e = installEvent.current
    if (!e) return setToast(/iPhone|iPad/.test(navigator.userAgent) ? 'In Safari: tap Share, then Add to Home Screen.' : 'Use your browser menu: Install app / Add to Home screen.')
    await e.prompt()
    installEvent.current = null
  }

  if (!data.profile) return <Onboarding data={data} onDone={(d) => { setData(d); setTab('dashboard') }} />

  const setPlan = (plan: Plan) => setData((d: Data) => ({ ...d, plan }))
  const current = TABS.find((t) => t.id === tab)!
  const openDay = (d: string) => {
    setDate(d)
    setTab('calendar')
  }
  const toggleToday = (id: string) =>
    setData((d) => {
      const today = key()
      const l = d.logs[today] ?? blankDay()
      return { ...d, logs: { ...d.logs, [today]: { ...l, done: l.done.includes(id) ? l.done.filter((x) => x !== id) : [...l.done, id] } } }
    })
  const flipTheme = () => setData((d) => ({ ...d, theme: d.theme === 'dark' ? 'light' : 'dark' }))

  return (
    <div className="min-h-dvh bg-base text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-[color:var(--base)]">Skip to content</a>

      <header className="sticky top-0 z-30 border-b border-line bg-[color:var(--base)]/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:px-6">
          <button onClick={() => setTab('dashboard')} className="flex shrink-0 items-center gap-2.5" aria-label="FitPlan home">
            <span className="flex size-10 items-center justify-center rounded-xl bg-ink text-[color:var(--base)]"><Icon name="logo" size={26} /></span>
            <span className="hidden text-left sm:block">
              <span className="block font-display text-[24px] leading-none uppercase">FitPlan</span>
              <span className="block text-[10px] font-semibold tracking-[.18em] text-sub uppercase">{data.profile.name}'s journal</span>
            </span>
          </button>

          <nav aria-label="Sections" className="mx-auto hidden rounded-full border border-line bg-panel p-1 md:flex">
            {TABS.slice(0, 4).map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined} className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition lg:px-5 ${tab === t.id ? 'bg-ink text-[color:var(--base)] shadow-[0_4px_18px_rgba(0,0,0,.35)]' : 'text-sub hover:text-ink'}`}>
                <Icon name={t.icon} size={17} />{t.label}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 md:ml-0">
            <button onClick={flipTheme} className="flex size-10 items-center justify-center rounded-full border border-line bg-panel text-sub hover:text-ink" aria-label={`Switch to ${data.theme === 'dark' ? 'light' : 'dark'} mode`}>
              <Icon name={data.theme === 'dark' ? 'sun' : 'moon'} size={18} />
            </button>
            <button onClick={() => setTab('settings')} aria-current={tab === 'settings' ? 'page' : undefined} className={`flex h-10 items-center gap-2 rounded-full border pr-3 pl-1 text-sm font-semibold transition ${tab === 'settings' ? 'border-ink bg-ink text-[color:var(--base)]' : 'border-line bg-panel hover:border-sub'}`} aria-label="Profile and data">
              <span className={`flex size-8 items-center justify-center rounded-full font-display text-lg uppercase ${tab === 'settings' ? 'bg-[color:var(--base)] text-ink' : 'bg-raised'}`}>{data.profile.name.slice(0, 1)}</span>
              <span className="hidden lg:inline">Profile</span>
            </button>
          </div>
        </div>

        {/* Phones and small tablets: the capsule tabs get their own row. */}
        <nav aria-label="Sections" className="px-3 pb-3 md:hidden">
          <div className="grid grid-cols-4 rounded-full border border-line bg-panel p-1">
            {TABS.slice(0, 4).map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined} className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full px-1 text-[13px] font-semibold transition ${tab === t.id ? 'bg-ink text-[color:var(--base)]' : 'text-sub'}`}>
                <Icon name={t.icon} size={17} />
                <span className={`truncate ${tab === t.id ? '' : 'max-[420px]:sr-only'}`}>{t.short}</span>
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-[1400px] px-4 pt-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-7">
        {tab !== 'dashboard' && (
          <div className="rise mb-5">
            <p className="text-xs font-semibold tracking-[.19em] text-sub uppercase">{current.kicker}</p>
            <h1 className="mt-1 font-display text-[44px] leading-none uppercase sm:text-[58px]">{current.label}</h1>
          </div>
        )}
        {saveError && <p role="alert" className={`${card} mb-4 p-4`}>This browser is not letting the app save (private mode or storage full). Download a backup from Profile before you leave.</p>}

        {tab === 'dashboard' && <Dashboard data={data} openDay={openDay} toggleToday={toggleToday} exportPdf={exportPdf} />}
        {tab === 'routine' && <Routine plan={data.plan} setPlan={setPlan} />}
        {tab === 'plans' && <Plans plan={data.plan} setPlan={setPlan} profile={data.profile} />}
        {tab === 'calendar' && <Calendar data={data} setData={setData} date={date} setDate={setDate} />}
        {tab === 'settings' && <Settings data={data} setData={(d) => setData(d)} exportPdf={exportPdf} install={install} busy={busy} />}

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-xs text-sub">
          <span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-sub" />Stored on this device only · no account</span>
          <button className={`${button} !min-h-9`} onClick={exportPdf} disabled={busy}><Icon name="pdf" size={15} />{busy ? 'Building…' : 'Download PDF'}</button>
        </footer>
      </main>

      {toast && <div role="status" className="pop fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-[color:var(--base)] shadow-xl">{toast}</div>}
    </div>
  )
}
