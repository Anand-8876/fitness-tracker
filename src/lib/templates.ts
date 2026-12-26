import type { Exercise, Plan, RoutineItem, Targets, Workout } from './types'

export const uid = () => Math.random().toString(36).slice(2, 9)

const ALL = [0, 1, 2, 3, 4, 5, 6]
const WORKDAYS = [1, 2, 3, 4, 5, 6]

const item = (id: string, time: string, end: string, title: string, kind: RoutineItem['kind'], note = '', days = ALL): RoutineItem => ({
  id,
  time,
  end,
  title,
  note,
  kind,
  days,
})
const ex = (id: string, name: string, sets = 3, reps = '10–12'): Exercise => ({ id, name, sets, reps })
const w = (name: string, exercises: Exercise[]): Workout => ({ name, exercises })
const REST = (): Workout => ({ name: 'Rest', exercises: [] })

export const DEFAULT_TARGETS: Targets = { kcal: 2000, protein: 120, water: 3, steps: 8000 }

/* ------------------------------------------------------------- gym splits */

export const SPLITS: Record<string, { label: string; description: string; build: () => Workout[] }> = {
  bro: {
    label: 'Bro split',
    description: 'One muscle group a day, six days a week.',
    build: () => [
      REST(),
      w('Chest', [ex('bench', 'Flat bench press'), ex('incdb', 'Incline dumbbell press'), ex('pecdeck', 'Pec deck fly'), ex('pushup', 'Push-ups', 3, 'to failure')]),
      w('Back', [ex('latpd', 'Lat pulldown'), ex('crow', 'Seated cable row'), ex('dbrow', 'One-arm dumbbell row'), ex('backext', 'Back extension')]),
      w('Shoulders', [ex('dbpress', 'Dumbbell shoulder press'), ex('lateral', 'Lateral raises', 4), ex('front', 'Front raises'), ex('rear', 'Rear-delt fly')]),
      w('Arms + forearms', [ex('bbcurl', 'Barbell curl'), ex('hammer', 'Hammer curl'), ex('pushdown', 'Triceps pushdown'), ex('ohext', 'Overhead triceps extension'), ex('wrist', 'Wrist curls')]),
      w('Legs', [ex('squat', 'Squat or leg press'), ex('rdl', 'Romanian deadlift'), ex('legext', 'Leg extension'), ex('legcurl', 'Leg curl'), ex('calf', 'Calf raises')]),
      w('Arms + shoulders', [ex('dbcurl', 'Dumbbell curl'), ex('rope', 'Rope pushdown'), ex('lateral', 'Lateral raises', 4), ex('revwrist', 'Reverse wrist curls'), ex('farmer', "Farmer's walk", 3, '3 walks')]),
    ],
  },
  ppl: {
    label: 'Push · Pull · Legs',
    description: 'Each muscle twice a week, six days.',
    build: () => {
      const push = () => w('Push', [ex(uid(), 'Bench press', 4, '6–8'), ex(uid(), 'Overhead press', 3, '8–10'), ex(uid(), 'Incline dumbbell press'), ex(uid(), 'Lateral raises', 4), ex(uid(), 'Triceps pushdown')])
      const pull = () => w('Pull', [ex(uid(), 'Deadlift', 3, '5'), ex(uid(), 'Pull-ups', 3, '6–10'), ex(uid(), 'Barbell row', 3, '8–10'), ex(uid(), 'Face pulls', 3, '12–15'), ex(uid(), 'Barbell curl')])
      const legs = () => w('Legs', [ex(uid(), 'Back squat', 4, '6–8'), ex(uid(), 'Romanian deadlift', 3, '8–10'), ex(uid(), 'Leg press'), ex(uid(), 'Leg curl'), ex(uid(), 'Calf raises', 4, '12–15')])
      return [REST(), push(), pull(), legs(), push(), pull(), legs()]
    },
  },
  upperlower: {
    label: 'Upper · Lower',
    description: 'Four days, upper and lower body twice each.',
    build: () => {
      const upper = () => w('Upper body', [ex(uid(), 'Bench press', 4, '6–8'), ex(uid(), 'Barbell row', 4, '6–8'), ex(uid(), 'Overhead press', 3, '8–10'), ex(uid(), 'Lat pulldown'), ex(uid(), 'Curl + pushdown superset')])
      const lower = () => w('Lower body', [ex(uid(), 'Back squat', 4, '6–8'), ex(uid(), 'Romanian deadlift', 3, '8–10'), ex(uid(), 'Walking lunges', 3, '10 each leg'), ex(uid(), 'Leg curl'), ex(uid(), 'Plank', 3, '45 s')])
      return [REST(), upper(), lower(), REST(), upper(), lower(), REST()]
    },
  },
  fullbody: {
    label: 'Full body ×3',
    description: 'Three whole-body sessions, great for beginners.',
    build: () => {
      const full = (n: string) => w(`Full body ${n}`, [ex(uid(), 'Goblet squat'), ex(uid(), 'Push-ups', 3, '8–15'), ex(uid(), 'Dumbbell row'), ex(uid(), 'Dumbbell shoulder press'), ex(uid(), 'Glute bridge', 3, '12–15'), ex(uid(), 'Plank', 3, '30–45 s')])
      return [REST(), full('A'), REST(), full('B'), REST(), full('C'), REST()]
    },
  },
  none: { label: 'No gym plan', description: 'Every day is a rest day. Add sessions later.', build: () => ALL.map(REST) },
}

/* ---------------------------------------------------------- whole plans */

// Uses the same ids as the first version of this app, so its old logs carry over.
const officeCut = (): Plan => ({
  targets: { kcal: 1605, protein: 103, water: 3.5, steps: 10000 },
  routine: [
    item('wake', '06:00', '', 'Wake up + 1 glass of water', 'wake', 'Half a banana if you feel weak.'),
    item('run', '06:15', '07:00', 'Morning run', 'cardio', 'Weeks 1–2: 3–4 km. Weeks 3–4: 5–6 km.'),
    item('bfast', '08:30', '', 'Breakfast at the office', 'meal', 'Oats + whey.', WORKDAYS),
    item('brk', '11:00', '', 'Break: egg whites + black coffee', 'meal', '', WORKDAYS),
    item('walk10', '13:30', '13:40', '10-minute walk after lunch', 'walk'),
    item('gym', '19:00', '20:00', 'Gym', 'workout', 'Follow the split for the day.', WORKDAYS),
    item('nwalk', '22:00', '22:45', 'Walk 30–45 minutes', 'walk', 'Aim for 10,000 steps in the day.'),
    item('sleep', '23:00', '', 'Sleep (7 hours minimum)', 'sleep'),
  ],
  meals: [
    { id: 'bf', name: 'Breakfast', time: '08:30', foods: [
      { id: 'oats', name: 'Oats (dry)', amount: '40 g', kcal: 150, protein: 5 },
      { id: 'whey', name: 'Whey protein', amount: '1 scoop (30 g)', kcal: 120, protein: 24 },
      { id: 'milk', name: 'Toned milk', amount: '150 ml', kcal: 90, protein: 5 },
    ] },
    { id: 'brk', name: 'Break', time: '11:00', foods: [
      { id: 'ew', name: 'Boiled egg whites', amount: '3', kcal: 50, protein: 11 },
      { id: 'coffee', name: 'Black coffee, no sugar', amount: '1 cup', kcal: 5, protein: 0 },
    ] },
    { id: 'lunch', name: 'Lunch', time: '13:30', foods: [
      { id: 'lroti', name: 'Roti', amount: '2 medium', kcal: 200, protein: 7 },
      { id: 'paneer', name: 'Roasted paneer', amount: '100 g', kcal: 265, protein: 18 },
      { id: 'oil', name: 'Oil', amount: '1 tsp', kcal: 45, protein: 0 },
      { id: 'salad', name: 'Salad', amount: '150 g', kcal: 35, protein: 1 },
      { id: 'fruit', name: 'Fruit (apple or guava)', amount: '1 medium', kcal: 80, protein: 0 },
    ] },
    { id: 'post', name: 'Post-gym', time: '20:15', foods: [
      { id: 'omelette', name: 'Whole-egg omelette', amount: '3 eggs', kcal: 210, protein: 18 },
      { id: 'butter', name: 'Butter', amount: '1 tsp max', kcal: 35, protein: 0 },
    ] },
    { id: 'dinner', name: 'Dinner', time: '21:30', foods: [
      { id: 'droti', name: 'Roti', amount: '2 medium', kcal: 200, protein: 7 },
      { id: 'curd', name: 'Curd', amount: '200 g', kcal: 120, protein: 7 },
    ] },
  ],
  split: SPLITS.bro.build(),
  habits: [
    { id: 'sugar', text: 'No added sugar' },
    { id: 'junk', text: 'No junk or deep-fried food' },
  ],
})

const starter = (): Plan => ({
  targets: { ...DEFAULT_TARGETS },
  routine: [
    item(uid(), '07:00', '', 'Wake up + glass of water', 'wake'),
    item(uid(), '07:30', '', 'Breakfast', 'meal'),
    item(uid(), '13:00', '', 'Lunch', 'meal'),
    item(uid(), '18:00', '19:00', 'Workout', 'workout', '', [1, 3, 5]),
    item(uid(), '20:00', '', 'Dinner', 'meal'),
    item(uid(), '21:00', '21:30', 'Evening walk', 'walk'),
    item(uid(), '23:00', '', 'Sleep', 'sleep'),
  ],
  meals: [
    { id: uid(), name: 'Breakfast', time: '07:30', foods: [
      { id: uid(), name: 'Eggs', amount: '3', kcal: 210, protein: 18 },
      { id: uid(), name: 'Wholegrain toast', amount: '2 slices', kcal: 160, protein: 6 },
    ] },
    { id: uid(), name: 'Lunch', time: '13:00', foods: [
      { id: uid(), name: 'Chicken or paneer', amount: '150 g', kcal: 300, protein: 35 },
      { id: uid(), name: 'Rice', amount: '1 cup cooked', kcal: 200, protein: 4 },
      { id: uid(), name: 'Vegetables', amount: '1 bowl', kcal: 80, protein: 3 },
    ] },
    { id: uid(), name: 'Snack', time: '16:30', foods: [{ id: uid(), name: 'Greek yogurt', amount: '200 g', kcal: 130, protein: 18 }] },
    { id: uid(), name: 'Dinner', time: '20:00', foods: [
      { id: uid(), name: 'Dal or lentils', amount: '1 bowl', kcal: 230, protein: 14 },
      { id: uid(), name: 'Roti', amount: '2', kcal: 200, protein: 7 },
    ] },
  ],
  split: SPLITS.fullbody.build(),
  habits: [{ id: uid(), text: 'No sugary drinks' }],
})

const blank = (): Plan => ({ targets: { ...DEFAULT_TARGETS }, routine: [], meals: [], split: SPLITS.none.build(), habits: [] })

export const TEMPLATES: Record<string, { label: string; description: string; build: () => Plan }> = {
  starter: { label: 'Simple starter', description: 'Three meals, a walk, three full-body workouts a week. Edit anything.', build: starter },
  office: { label: 'Office fat-loss day', description: 'Morning run, office meals (~1,600 kcal, 100 g protein), six-day bro split, evening walk.', build: officeCut },
  blank: { label: 'Start from scratch', description: 'An empty plan. Build every block yourself.', build: blank },
}

export const KIND_LABEL: Record<RoutineItem['kind'], string> = {
  wake: 'Wake up',
  meal: 'Meal',
  workout: 'Workout',
  cardio: 'Cardio',
  walk: 'Walk',
  water: 'Hydration',
  work: 'Work',
  study: 'Study',
  habit: 'Habit',
  sleep: 'Sleep',
  other: 'Other',
}

