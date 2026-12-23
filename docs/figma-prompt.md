# Figma prompt: Fitness tracker (mobile + desktop)

## Short prompt (under 2,000 characters)

Paste this into Figma Make:

```text
Design "Fitness tracker", a personal fat-loss plan tracker installed as a phone app (390×844) and a desktop app (1440×900). No accounts, data on device, works offline. Must feel native.

Style: cyberpunk HUD, dark only. Near-black #07060D with a faint cyan grid and scanlines, neon magenta #FF2A6D and cyan #05D9E8 glow, yellow #F5E94B for warnings. Chakra Petch uppercase headings with a slight RGB-split glitch, Rajdhani body, Share Tech Mono labels and numbers. Cut-corner buttons, cards with cyan and magenta corner brackets, segmented gradient ring and bars, 44px touch targets.

Nav: phone bottom tab bar (Today, Workout, Progress, Plan) with a top day switcher (‹ date ›). Desktop left sidebar.

Screens, both sizes:
1. Start: starting weight, optional goal, start date picker, "Start my plan". Tiles: 1,605 kcal, 103 g protein, 6 gym days, 10,000 steps.
2. Waiting: "Your plan starts Mon, 28 Dec", change date, "Start today instead".
3. Today (hero screen): "Day 21 · Week 3", coral ring "64% of today's plan", meters Calories 1,030/1,605, Protein 72/103 g, Water 2.5/3.5 L, Steps 6,400/10,000. Weekly weigh-in card. Routine checklist with times: 6:00 wake, 6:15 run (km input), 1:30 walk, 7:00 gym, 10:00 walk, 11:00 sleep. Meal cards (Breakfast, Break, Lunch, Fruit, Post-gym, Dinner) with tickable foods showing kcal and protein, and "Ate it all". Water stepper, steps, sleep, no-sugar and no-junk rules, notes.
4. Workout: "Chest day", day switcher, exercise cards with "Last time: 26.5 kg × 12", rows Set 1 [kg] [reps], "Add a set", "Mark session done".
5. Progress: "Down 1.4 kg since you started", stats (day, streak, start, latest, −0.7 kg/week on pace, to goal), weekly weight chart, week table (cards on phone), coral day grid, lift chart.
6. Plan: goal weight, install app, backup and restore, start over, plan tables.

Add variants (rows checked and unchecked, meal card states, meter over target) and empty states.
```

## Detailed brief (reference)

The full spec behind the short prompt: exact copy, every state and component. Use it for follow-up prompts, one screen at a time.

Design a personal fitness tracker app that works as an installed mobile app (iPhone and Android, added to the home screen) and as a desktop app (installed from Chrome or Edge, own window). One person uses it to follow one fixed fat-loss plan every day. There are no accounts, no social features and no backend: data is saved on the device. It must feel like a polished native app, not a website.

## Frames to deliver

Make every screen in two sizes:
- **Mobile:** 390 × 844 (iPhone 15). Respect the status bar and home indicator safe areas.
- **Desktop:** 1440 × 900 window.

Screens:
1. **Welcome / Start**: before the plan starts
2. **Starts on (waiting)**: when the chosen start date is in the future
3. **Today**: the daily checklist (main screen)
4. **Workout**: today's gym session with set logging
5. **Progress**: weight trend, weekly summary, day grid, lifts
6. **Plan**: the full plan, settings, backup and install
7. **Weekly weigh-in**: a sheet on mobile, a dialog on desktop
8. **Empty and first-time states** for Progress and Workout

## Navigation

- **Mobile:** bottom tab bar with 4 tabs (Today, Workout, Progress, Plan), icon above label, 60 pt tall plus the home indicator inset. The active tab gets a coral bar or highlight. Top bar: app name on the left, day navigation (previous day, date, next day) on the right. Next is disabled on today; previous is disabled on the start date.
- **Desktop:** left sidebar (240 px) with the app mark, the 4 tabs as rows with icons, and the date navigation at the bottom of the sidebar. Content area max 1100 px wide. Use the width: Today shows Routine and Food side by side; Progress shows charts and the weekly table side by side.

## Visual style

> Replaced: the app now uses the cyberpunk style in the short prompt above (near-black, neon magenta and cyan, Chakra Petch, Rajdhani, Share Tech Mono, dark only). The plum style below is the earlier version.

- Mood: focused, energetic, a gym at night. Dark aubergine with one hot accent. Not neon, not glassmorphism, no purple gradients.
- Colours:
  - Header/hero background: deep plum `#211927`
  - Hero text: `#F6F1F8`; muted hero text: `#C4B8CB`
  - Accent (coral): `#FF4F2E` for progress, the active tab, primary buttons and ticks
  - Light theme: page `#FAFAF9`, cards `#FFFFFF`, ink `#19151C`, muted `#635C69`, lines `#E4E0E7`
  - Dark theme: page `#141116`, cards `#1E1921`, ink `#F2EEF4`, muted `#AAA1B0`, lines `#332C37`
- Design both light and dark themes. The plum header and hero stay plum in both.
- Type: **Barlow Condensed** 600/700 for headings, big numbers and tab labels; **Barlow** 400/500/600 for body. Headings 32–44 px, big stats 36–52 px, body 16 px, nothing under 13 px.
- Shape: 12 px card radius, 10 px list-row radius, 8 px inputs and buttons. 1 px borders, no heavy shadows.
- Icons: simple 2 px line icons. The app mark is a coral dumbbell on plum.
- Touch targets at least 44 × 44. Number inputs open the numeric keypad.

## Screen details (use this real content)

### 1. Welcome / Start
- Hero: "Your plan starts when you do". Subtext: "Nothing is tracked until you press Start. From then on, every tick, meal, set and weekly weigh-in counts toward your progress."
- Form: Starting weight (kg, required), Goal weight (kg, optional), **Start date** (a date picker, default today; past dates allowed for backfilling, future dates allowed), and a big coral **Start my plan** button. Show the validation error state for a missing weight.
- Beside or under the form, a 2 × 2 "plan at a glance" grid: **1,605** kcal a day · **103 g** protein a day · **6** gym days, Sunday off · **10,000** steps plus the run.
- Below: a preview of the plan (routine, diet, split) that the user can scroll.

### 2. Starts on (waiting)
- "Your plan starts Monday, 28 December" and "That's in 5 days. Pack your eggs and lunch and put your running shoes out."
- Change-date picker with Save, plus **Start today instead** (primary) and **Start again** (secondary).

### 3. Today (main screen; make this the hero design)
- Plum hero: kicker "Day 21 · Week 3 · Weeks 3–4", title "Today, 23 December".
- A large coral progress ring with "64%" and "of today's plan" in the middle, and 4 meters: Calories 1,030 / 1,605 kcal · Protein 72 / 103 g · Water 2.5 / 3.5 L · Steps 6,400 / 10,000. Show the over-target state for calories (lighter coral).
- Weigh-in row: "Week 3 weigh-in: 83.1 kg on Thu, 17 Dec · Change". Also a highlighted card version for when this week's weigh-in is still missing, with a kg input and Save.
- **Routine** checklist rows, each with a time, label, hint and checkbox:
  - 6:00 AM · Wake up, drink 1 glass of water · Half a banana if you feel weak
  - 6:15 AM · Morning run · 5–6 km, 5 days a week, with a km input in the row
  - 1:30 PM · 10-minute walk after lunch
  - 7:00 PM · Gym: Chest · Increase weights slowly, with a "Log sets" link
  - 10:00 PM · Walk 30–45 minutes after dinner
  - 11:00 PM · Sleep (7 hours minimum)
  - Checked rows get a coral border and filled check.
- **Food**: a header total "1,030 kcal · 72 g protein", then one card per meal. Each card has a time, the meal name and an "Ate it all" / "Untick all" button. Each food item row has a checkbox, the name, the amount, and kcal and protein on the right:
  - Breakfast 8:30 AM: Oats (dry) 40 g 150 kcal 5 g; Whey protein 1 scoop 120 / 24; Toned milk 150 ml 90 / 5
  - Break 11:00 AM: Boiled egg whites 3 · 50 / 11; Black coffee, no sugar 5 / 0
  - Lunch 1:30 PM: Roti 2 medium 200 / 7; Roasted paneer 100 g 265 / 18; Oil 1 tsp 45 / 0; Salad 150 g 35 / 1; Fruit (apple or guava) 80 / 0
  - Optional fruit 4:00 PM: Fruit 80 / 0, styled as optional
  - Post-gym 8:15 PM: Whole-egg omelette 3 eggs 210 / 18; Butter 1 tsp max 35 / 0
  - Dinner 9:30 PM: Roti 2 medium 200 / 7; Curd 200 g 120 / 7
  - "Anything off-plan" card with kcal and protein inputs
- **Water, steps and sleep**: a water stepper (− 2.5 L +, a quarter litre per tap, goal 3–4 L), a steps input (goal 10,000, not counting the run), and a sleep hours input.
- **Rules** checkboxes: No sugar (nothing in tea or coffee, no juice, cold drinks or sweets) · No junk food and nothing deep fried · Had my relaxed home-style meal (one a week is fine).
- **Notes**: a text area.
- Mobile: one column; meal cards stack. Desktop: Routine on the left and Food in a 2-column grid on the right.

### 4. Workout
- Hero: "Day 21 · Wednesday, 23 Dec", title "Chest day", note "Weeks 3–4: Increase weights slowly." Add a "Doing a different day?" selector (Chest, Back, Shoulders, Arms + forearms, Legs, Arms + shoulders, Rest).
- A warm-up checkbox row: "Warm-up: 5 minutes on the treadmill or cycle".
- One card per exercise. Flat bench press, Incline dumbbell press, Pec deck fly, Push-ups. Each card has:
  - the name and a target chip ("3 × 10–12", "4 × 10–12" for lateral raises, "3 × to failure" for push-ups);
  - a "Last time (Wed, 16 Dec): 26.5 kg × 12, 26.5 kg × 10 · Best 26.5 kg" hint;
  - rows "Set 1 [kg] [reps]" with last time's numbers as placeholders;
  - "Add a set" and "Remove last set" buttons.
- A stretch checkbox, a volume summary ("8 sets logged · 2,140 kg total volume") and a big "Mark session done" button with its done state ("Session done ✓ Undo").
- A rest day (Sunday) variant: "Rest day. Light walk only." with a single checkbox.
- On mobile, make set logging fast with one hand: large inputs, and consider a sticky "Mark session done" bar above the tab bar. Desktop: exercise cards in a 2-column grid.

### 5. Progress
- Hero: the headline is the finding, "Down 1.4 kg since you started", above six stats: Day 21 (Week 3 · since Thu, 3 Dec) · Streak 3 days (80% or more of the plan) · Started at 84.5 kg · Latest 83.1 kg · Per week −0.7 kg, "On pace (0.5–1 kg a week)" · To goal 8.1 kg (Goal 75 kg).
- **Weekly weigh-ins**: a clean line chart with one point per week and dates on the x axis.
- **Week by week** table with columns Week, Gym (5/6), Runs (5/5 · 23.3 km), Protein (103 g), kcal (1,592), Clean days (5/7), Plan done (79%), Weight, Change. On mobile, turn rows into cards instead of a wide table.
- **Every day**: a calendar-style grid of plan weeks (W1, W2, W3 down the side, 7 days across). Cell colour goes from line grey to full coral by how much of the plan was done. Days are tappable, and future days are dashed.
- **Lifts**: an exercise selector, a line chart of the top weight per session, and a list of recent sessions (date, top set, sets, volume).
- Empty states: "Log your weekly weigh-in to see your trend" and "Log sets in Workout and your lifts show up here".

### 6. Plan
- Settings cards: Goal weight · Install the app (an "Install app" button; on iPhone, the Share → Add to Home Screen instructions; an "installed" state) · Backup ("Your data lives only on this device…" with Download backup and Restore a backup) · Start over (destructive, with a confirmation dialog).
- Reference sections: Daily routine (time and what to do), Diet table with daily total 1,605 kcal / 103 g, Gym bro split (Mon Chest, Tue Back, Wed Shoulders, Thu Arms + forearms, Fri Legs, Sat Arms + shoulders, Sun Rest), First-month ramp-up (Weeks 1–2: 3–4 km, 4 days, light weights · Weeks 3–4: 5–6 km, 5 days, increase weights slowly · After month 1: build toward 10 km, normal training), and Rules.

### 7. Weekly weigh-in sheet
- Mobile bottom sheet / desktop dialog: "Week 4 weigh-in" with the hint "Once a week, in the morning before breakfast. Best on Thursdays, the day you started." It has a big kg input and Save, and shows last week's weight and the change.

## Components to build as variants

Checklist row (unchecked, checked, with inline input, with link) · Meal card (none, some, all eaten) · Food item row · Meter bar (normal, complete, over) · Progress ring (0, 50, 100%) · Stepper · Number input with unit suffix · Set row · Exercise card (first time, with history) · Stat tile · Week table row and mobile card · Day grid cell (0–100% intensity, today, future) · Tab bar item (mobile and desktop, active and inactive) · Buttons (primary coral, secondary outline, on-dark outline, destructive, small) · Bottom sheet and dialog · Toast ("Backup downloaded").

## Interaction notes

- Ticking anything updates the ring and meters instantly. Animate the ring fill gently, and respect reduced motion.
- The app opens on Today. Swiping left or right on mobile moves between days.
- Everything works offline; there are no loading spinners for data.
- Accessibility: WCAG AA contrast in both themes, visible focus rings (3 px coral), labels on every input, and never colour alone to show state (checked rows also show a filled checkbox).
