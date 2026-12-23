# Fitness tracker

A daily tracker built around one fat-loss plan: a morning run, a fixed office-day diet, a six-day gym bro split and a weekly weigh-in. Plain HTML, CSS and JavaScript with no build step and no backend. Everything is saved in your browser.

## How it works

- **Nothing is tracked until you press Start.** Enter your starting weight (and an optional goal), start today or tomorrow, and that day becomes Day 1. The ramp-up weeks and every progress number count from there.
- **Today** is a checklist for the day: wake-up, run (with km), walks, gym and sleep; every meal item from the diet plan with running calories and protein; water in quarter litres, steps and sleep; and the no-sugar and no-junk rules. A ring shows how much of the day's plan is done.
- **Weekly weigh-in.** Each plan week asks for one morning weight. Progress compares week to week against a healthy 0.5–1 kg a week.
- **Workout** shows the day's split (you can swap days), with weight and reps boxes for each set, your numbers from last time and your best so far.
- **Progress** has the weigh-in chart, a week-by-week table (gym sessions, runs, average protein and calories, clean days, weight change), a grid of every day since you started and a chart for each lift.
- **Plan** holds the full routine, diet, split, ramp-up and rules, your goal weight, backup download and restore, and a start-over button.

## Run it

It uses ES modules, so serve the folder instead of opening the file directly:

```bash
python -m http.server 5500
```

Then open http://localhost:5500. It deploys as a static site anywhere (Vercel, Netlify, GitHub Pages).

## Your data

All data lives in this browser's `localStorage` under `fitness-tracker-v2`. Nothing is sent anywhere. Clearing site data, private browsing or switching phones loses it, so use **Plan → Download backup** now and then and **Restore a backup** on a new device.

## Changing the plan

Everything about the plan lives in [`js/plan.js`](js/plan.js): meals and their calories and protein, the routine checklist, exercises and sets, the weekly split, the ramp-up and the rules. Edit it and the whole app follows.

| File | What |
|---|---|
| `index.html` | Page shell: header, date navigation and tabs |
| `css/style.css` | All styles, light and dark |
| `js/plan.js` | The plan data |
| `js/store.js` | localStorage, backup export and import |
| `js/app.js` | Views (Today, Workout, Progress, Plan), charts and events |

This is a personal tracker, not medical advice. If you feel dizzy or weak, eat more and talk to a doctor.
