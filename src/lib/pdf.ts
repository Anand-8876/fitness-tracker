// The downloadable PDF report. Loaded on demand, so jsPDF is not in the main bundle.

import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { WEEKDAYS, WEEK_ORDER, between, clock, fullDate, key, longDate, shortDate } from './dates'
import { average, currentWeight, eaten, logFor, planFor, planTotals, score, streak, trackedDates, weightSeries } from './stats'
import { KIND_LABEL } from './templates'
import type { Data } from './types'

const INK: [number, number, number] = [9, 9, 9]
const SUB: [number, number, number] = [110, 110, 110]
const LINE: [number, number, number] = [225, 225, 225]
const n1 = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 1 })
// The built-in PDF fonts cover Latin-1 only, so swap anything outside it.
const safe = (s: string) => s.replace(/[–—]/g, '-').replace(/[→]/g, '->').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7E\xA0-\xFF]/g, '')

const daysText = (d: number[]) => (d.length === 7 ? 'Every day' : WEEK_ORDER.filter((x) => d.includes(x)).map((x) => WEEKDAYS[x].slice(0, 3)).join(', '))

export function buildReport(data: Data): jsPDF {
  const p = data.profile!
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 14
  const today = key()
  const dates = trackedDates(p, today)
  const weights = weightSeries(data)
  const cur = currentWeight(data)
  let y = 0

  const heading = (title: string, sub?: string) => {
    if (y > H - 40) {
      doc.addPage()
      y = M
    }
    y += 4
    doc.setFont('helvetica', 'bold').setFontSize(14).setTextColor(...INK).text(safe(title.toUpperCase()), M, y)
    if (sub) doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...SUB).text(safe(sub), W - M, y, { align: 'right' })
    doc.setDrawColor(...INK).setLineWidth(0.6).line(M, y + 2, W - M, y + 2)
    y += 6
  }
  const table = (head: string[], body: (string | number)[][], widths?: Record<number, number>) => {
    autoTable(doc, {
      startY: y,
      head: [head.map(safe)],
      body: body.map((r) => r.map((c) => safe(String(c)))),
      margin: { left: M, right: M },
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.8, textColor: INK, lineColor: LINE, lineWidth: { bottom: 0.2 } },
      headStyles: { fontStyle: 'bold', fontSize: 8, textColor: SUB, lineWidth: { bottom: 0.4 }, lineColor: INK },
      columnStyles: Object.fromEntries(Object.entries(widths ?? {}).map(([k, w]) => [k, { cellWidth: w }])),
    })
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4
  }

  /* -------- cover band */
  doc.setFillColor(...INK).rect(0, 0, W, 40, 'F')
  doc.setFillColor(255, 255, 255)
  // The logo: three slanted bars, each drawn as two triangles.
  for (const [x, w] of [[M, 6], [M + 5.5, 6], [M + 11, 3.6]] as const) {
    doc.triangle(x, 24, x + w * 0.55, 13, x + w, 13, 'F')
    doc.triangle(x, 24, x + w, 13, x + w * 0.45, 24, 'F')
  }
  doc.setTextColor(255, 255, 255).setFont('helvetica', 'bold').setFontSize(22).text('FITPLAN PROGRESS REPORT', M + 20, 20)
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(200, 200, 200).text(safe(`${p.name}  ·  Generated ${longDate(today)}`), M + 20, 28)
  y = 50

  /* -------- summary */
  const avgAll = dates.length ? Math.round(dates.reduce((n, d) => n + score(data, d).percent, 0) / dates.length) : 0
  const workouts = dates.filter((d) => !planFor(data.plan, d).isRest && logFor(data, d).done.includes('workout')).length
  const planned = dates.filter((d) => !planFor(data.plan, d).isRest).length
  const change = cur - p.startWeight
  const summary: [string, string][] = [
    ['Start date', fullDate(p.startDate)],
    ['Days tracked', String(dates.length)],
    ['Starting weight', `${n1(p.startWeight)} kg`],
    ['Current weight', `${n1(cur)} kg`],
    ['Change', `${change > 0 ? '+' : ''}${n1(change)} kg`],
    ['Goal weight', p.goalWeight ? `${n1(p.goalWeight)} kg (${n1(Math.abs(cur - p.goalWeight))} kg to go)` : 'Not set'],
    ['Average day score', `${avgAll}%  (last 7 days ${average(data, 7, today)}%)`],
    ['Current streak', `${streak(data)} days at 60%+`],
    ['Workouts done', `${workouts} of ${planned} planned`],
    ['Daily targets', `${data.plan.targets.kcal} kcal · ${data.plan.targets.protein} g protein · ${data.plan.targets.water} L · ${data.plan.targets.steps} steps`],
  ]
  heading('Summary', p.goal === 'lose' ? 'Goal: lose fat' : p.goal === 'gain' ? 'Goal: build muscle' : p.goal === 'maintain' ? 'Goal: maintain' : 'Goal: get fitter')
  const colW = (W - M * 2) / 2
  summary.forEach(([k, v], i) => {
    const cx = M + (i % 2) * colW
    const cy = y + Math.floor(i / 2) * 11
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...SUB).text(safe(k.toUpperCase()), cx, cy)
    doc.setFont('helvetica', 'bold').setFontSize(10.5).setTextColor(...INK).text(safe(v), cx, cy + 5, { maxWidth: colW - 4 })
  })
  y += Math.ceil(summary.length / 2) * 11 + 2

  /* -------- weight chart */
  if (weights.length >= 2) {
    heading('Weight trend', `${weights.length} weigh-ins`)
    const cx = M + 12
    const cw = W - M * 2 - 12
    const ch = 48
    const vals = weights.map(([, v]) => v).concat(p.goalWeight ? [p.goalWeight] : [])
    const lo = Math.min(...vals) - 0.5
    const hi = Math.max(...vals) + 0.5
    const t0 = between(weights[0][0], p.startDate)
    const span = Math.max(1, between(weights.at(-1)![0], weights[0][0]))
    const px = (d: string) => cx + ((between(d, p.startDate) - t0) / span) * cw
    const py = (v: number) => y + ((hi - v) / (hi - lo)) * ch
    doc.setDrawColor(...LINE).setLineWidth(0.2)
    for (const v of [hi, (hi + lo) / 2, lo]) {
      doc.line(cx, py(v), cx + cw, py(v))
      doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...SUB).text(n1(v), cx - 2, py(v) + 1, { align: 'right' })
    }
    if (p.goalWeight) {
      doc.setDrawColor(...SUB).setLineDashPattern([1, 1.5], 0).line(cx, py(p.goalWeight), cx + cw, py(p.goalWeight)).setLineDashPattern([], 0)
      doc.text('goal', cx + cw, py(p.goalWeight) - 1, { align: 'right' })
    }
    doc.setDrawColor(...INK).setLineWidth(0.7)
    weights.forEach(([d, v], i) => {
      if (i) doc.line(px(weights[i - 1][0]), py(weights[i - 1][1]), px(d), py(v))
    })
    doc.setFillColor(...INK)
    weights.forEach(([d, v]) => doc.circle(px(d), py(v), 0.9, 'F'))
    doc.setFontSize(7).setTextColor(...SUB).text(shortDate(weights[0][0]), cx, y + ch + 4).text(shortDate(weights.at(-1)![0]), cx + cw, y + ch + 4, { align: 'right' })
    y += ch + 9
  }

  if (weights.length) {
    heading('Weigh-ins')
    table(['Date', 'Weight', 'Change from start', 'Change from previous'], weights.map(([d, v], i) => [fullDate(d), `${n1(v)} kg`, `${v - p.startWeight > 0 ? '+' : ''}${n1(v - p.startWeight)} kg`, i ? `${v - weights[i - 1][1] > 0 ? '+' : ''}${n1(v - weights[i - 1][1])} kg` : '-']))
  }

  /* -------- daily log */
  heading('Daily log', `${dates.length} days, newest first`)
  table(
    ['Date', 'Day', 'Score', 'Routine', 'Food', 'Workout', 'Water', 'Steps', 'Weight', 'Note'],
    [...dates].reverse().map((d) => {
      const s = score(data, d)
      const l = logFor(data, d)
      const pl = planFor(data.plan, d)
      const f = eaten(data.plan, l)
      const r = s.parts[0]
      return [
        fullDate(d),
        String(between(d, p.startDate) + 1),
        `${s.percent}%`,
        `${r.done}/${r.total}`,
        `${f.kcal} kcal / ${f.protein} g`,
        pl.isRest ? 'Rest' : l.done.includes('workout') ? `Done (${pl.workout.name})` : `Missed (${pl.workout.name})`,
        `${n1(l.water)} L`,
        l.steps ? l.steps.toLocaleString('en-US') : '-',
        data.weights[d] ? `${n1(data.weights[d])}` : '',
        l.note.slice(0, 80),
      ]
    }),
    { 0: 22, 1: 9, 2: 12, 3: 14, 4: 26, 5: 30, 6: 12, 7: 15, 8: 12 },
  )

  /* -------- training log */
  const exName = new Map(data.plan.split.flatMap((w) => w.exercises.map((e) => [e.id, e.name] as const)))
  const sets = Object.entries(data.logs)
    .sort(([a], [b]) => b.localeCompare(a))
    .flatMap(([d, l]) =>
      Object.entries(l.sets).flatMap(([id, rows]) => {
        const ok = rows.filter((s) => s.kg !== '' && +s.reps > 0)
        return ok.length ? [[fullDate(d), exName.get(id) ?? id, ok.map((s) => `${s.kg} kg x ${s.reps}`).join(',  '), `${Math.max(...ok.map((s) => +s.kg))} kg`]] : []
      }),
    )
  if (sets.length) {
    heading('Training log', `${sets.length} exercise entries`)
    table(['Date', 'Exercise', 'Sets', 'Top set'], sets, { 0: 24, 1: 50, 3: 18 })
  }

  /* -------- the plan */
  doc.addPage()
  y = M
  heading('Your plan: daily routine', `${data.plan.routine.length} blocks`)
  table(
    ['Time', 'Block', 'Type', 'Days', 'Note'],
    [...data.plan.routine].sort((a, b) => a.time.localeCompare(b.time)).map((r) => [`${clock(r.time)}${r.end ? ` - ${clock(r.end)}` : ''}`, r.title, KIND_LABEL[r.kind], daysText(r.days), r.note]),
    { 0: 32, 2: 20, 3: 34 },
  )
  if (data.plan.habits.length) {
    heading('Daily rules')
    table(['Rule'], data.plan.habits.map((h) => [h.text]))
  }
  const tot = planTotals(data.plan)
  heading('Your plan: diet', `${tot.kcal} kcal · ${tot.protein} g protein planned`)
  table(
    ['Meal', 'Food', 'Amount', 'kcal', 'Protein (g)'],
    data.plan.meals.flatMap((m) => m.foods.map((f, i) => [i ? '' : `${m.name}${m.time ? ` (${clock(m.time)})` : ''}`, f.name, f.amount, f.kcal, f.protein])),
    { 0: 38, 3: 14, 4: 20 },
  )
  heading('Your plan: weekly training split')
  table(
    ['Day', 'Session', 'Exercises (sets x reps)'],
    WEEK_ORDER.map((d) => {
      const w = data.plan.split[d]
      return [WEEKDAYS[d], w.exercises.length ? w.name : 'Rest', w.exercises.map((e) => `${e.name} ${e.sets}x${e.reps}`).join('; ')]
    }),
    { 0: 22, 1: 34 },
  )

  /* -------- footers */
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...SUB)
    doc.text(safe(`FitPlan · ${p.name} · ${longDate(today)}`), M, H - 8)
    doc.text(`Page ${i} of ${pages}`, W - M, H - 8, { align: 'right' })
  }
  return doc
}

export function exportPdf(data: Data) {
  const name = (data.profile?.name ?? 'my').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my'
  buildReport(data).save(`fitplan-report-${name}-${key()}.pdf`)
}
