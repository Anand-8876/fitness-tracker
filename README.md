# FitPlan — Routine, Diet & Training Tracker

A browser-based fitness journal where **you** build the plan: your daily routine with times, your meal plan, and your weekly gym split. Then tick it off day by day on a calendar and watch your progress.

No account, no server: everything is stored in your browser (localStorage). Works on mobile and desktop and can be installed as an app (PWA).

## Features

- **Onboarding**: name, goal, weight, goal weight, height, age, start date. Daily targets (kcal, protein, water, steps) are suggested from your stats, or you set your own. Start from a template or a blank plan.
- **Dashboard**: day/week counter, daily score ring, current weight, change, distance to goal, streak, today's checklist with "up next", 14-day consistency, weight trend and lift progress charts.
- **Routine builder**: timeline of blocks (wake up, meals, workout, walks, sleep…) with start/end time, days of the week and notes, plus daily rules like "no added sugar".
- **Diet & Gym**: meals with foods (kcal and protein) compared with your targets, and a 7-day training split with exercises, sets and reps (templates: bro split, PPL, upper/lower, full body).
- **Calendar**: month view shaded by completion. Each day opens a checklist of that day's routine, workout (log kg × reps per set, with your last and best weights), meals, water, steps, rules, weigh-in and notes.
- **Backups**: download a **PDF progress report** (summary, weight chart, daily log, training log, full plan) or a JSON backup you can restore later.
- Dark/light theme. Data from the old v2 tracker is migrated automatically.

## Stack

React 19 · Vite · Tailwind CSS v4 · TypeScript · jsPDF

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs dist/
```

Deploys to Vercel as a Vite project (see `vercel.json`).
