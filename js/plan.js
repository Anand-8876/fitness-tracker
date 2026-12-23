// The plan: daily routine, diet, gym split, ramp-up and rules.
// Change it here and the whole app follows.

export const GOAL = { kcal: 1605, protein: 103, water: 3.5, steps: 10000 };

// The full day, for the Plan page
export const DAY_PLAN = [
  ['6:00 AM', 'Wake up, drink 1 glass of water. Half a banana if you feel weak.'],
  ['6:15 – 7:00 AM', 'Morning run'],
  ['8:30 AM', 'Reach office: breakfast (oats + whey)'],
  ['11:00 AM', 'Break: 3 egg whites + black coffee'],
  ['1:30 PM', 'Lunch, then a 10-minute walk'],
  ['4:00 PM', 'Optional: 1 fruit'],
  ['6:30 PM', 'Leave office'],
  ['7:00 – 8:00 PM', 'Gym (bro split)'],
  ['8:15 PM', 'Post-gym: 3-egg omelette'],
  ['9:30 PM', 'Dinner: curd + roti'],
  ['10:00 PM', 'Walk 30–45 minutes (aim for 10,000 steps in the day, not counting the run)'],
  ['11:00 PM', 'Sleep (7 hours minimum)'],
];

// The checklist on the Today page: [id, time, label]
export const ROUTINE = [
  ['wake', '6:00 AM', 'Wake up, drink 1 glass of water'],
  ['run', '6:15 AM', 'Morning run'],
  ['walk10', '1:30 PM', '10-minute walk after lunch'],
  ['gym', '7:00 PM', 'Gym'],
  ['nwalk', '10:00 PM', 'Walk 30–45 minutes after dinner'],
  ['sleep', '11:00 PM', 'Sleep (7 hours minimum)'],
];

// Items: [id, food, amount, kcal, protein g]
export const MEALS = [
  { id: 'bf', time: '8:30 AM', name: 'Breakfast', items: [
    ['oats', 'Oats (dry)', '40 g', 150, 5],
    ['whey', 'Whey protein', '1 scoop (30 g)', 120, 24],
    ['milk', 'Toned milk', '150 ml', 90, 5],
  ] },
  { id: 'brk', time: '11:00 AM', name: 'Break', items: [
    ['ew', 'Boiled egg whites', '3', 50, 11],
    ['coffee', 'Black coffee, no sugar', '1 cup', 5, 0],
  ] },
  { id: 'lunch', time: '1:30 PM', name: 'Lunch', items: [
    ['lroti', 'Roti', '2 medium (60 g atta)', 200, 7],
    ['paneer', 'Roasted paneer', '100 g', 265, 18],
    ['oil', 'Oil', '1 tsp (5 ml)', 45, 0],
    ['salad', 'Salad (cucumber, tomato, onion, carrot)', '150 g', 35, 1],
    ['fruit', 'Fruit (apple or guava)', '1 medium (150 g)', 80, 0],
  ] },
  { id: 'snack', time: '4:00 PM', name: 'Optional fruit', optional: true, items: [
    ['ofruit', 'Fruit', '1 medium', 80, 0],
  ] },
  { id: 'post', time: '8:15 PM', name: 'Post-gym', items: [
    ['omelette', 'Whole-egg omelette', '3 eggs', 210, 18],
    ['butter', 'Butter', '1 tsp (5 g) max', 35, 0],
  ] },
  { id: 'dinner', time: '9:30 PM', name: 'Dinner', items: [
    ['droti', 'Roti', '2 medium', 200, 7],
    ['curd', 'Curd', '1 katori (200 g)', 120, 7],
  ] },
];

export const ITEMS = Object.fromEntries(MEALS.flatMap(m => m.items.map(i => [i[0], i])));

export const EXERCISES = {
  bench: 'Flat bench press', incdb: 'Incline dumbbell press', pecdeck: 'Pec deck fly', pushup: 'Push-ups',
  latpd: 'Lat pulldown', crow: 'Seated cable row', dbrow: 'One-arm dumbbell row', backext: 'Back extension',
  dbpress: 'Dumbbell shoulder press', lateral: 'Lateral raises', front: 'Front raises', rear: 'Rear-delt fly',
  bbcurl: 'Barbell curl', hammer: 'Hammer curl', pushdown: 'Triceps pushdown', ohext: 'Overhead triceps extension',
  wrist: 'Wrist curls', squat: 'Squat or leg press', rdl: 'Romanian deadlift', legext: 'Leg extension',
  legcurl: 'Leg curl', calf: 'Calf raises', dbcurl: 'Dumbbell curl', rope: 'Rope pushdown',
  revwrist: 'Reverse wrist curls', farmer: "Farmer's walk",
};

// Sets and target, where it differs from 3 × 10–12
export const TARGET = { lateral: [4, '4 × 10–12'], pushup: [3, '3 × to failure'], farmer: [3, '3 walks'] };
export const target = id => TARGET[id] || [3, '3 × 10–12'];

export const SPLIT = {
  chest: ['Chest', ['bench', 'incdb', 'pecdeck', 'pushup']],
  back: ['Back', ['latpd', 'crow', 'dbrow', 'backext']],
  shoulders: ['Shoulders', ['dbpress', 'lateral', 'front', 'rear']],
  arms: ['Arms + forearms', ['bbcurl', 'hammer', 'pushdown', 'ohext', 'wrist']],
  legs: ['Legs', ['squat', 'rdl', 'legext', 'legcurl', 'calf']],
  armsh: ['Arms + shoulders', ['dbcurl', 'rope', 'lateral', 'revwrist', 'farmer']],
  rest: ['Rest', []],
};

// Indexed by Date.getDay(): Sunday first
export const BY_WEEKDAY = ['rest', 'chest', 'back', 'shoulders', 'arms', 'legs', 'armsh'];

// [last week of the phase, label, run, gym, runs per week]
export const RAMP = [
  [2, 'Weeks 1–2', '3–4 km, 4 days a week, walk when needed', 'Light weights, focus on form', 4],
  [4, 'Weeks 3–4', '5–6 km, 5 days a week', 'Increase weights slowly', 5],
  [Infinity, 'After month 1', 'Build toward 10 km if your body feels good', 'Normal training', 5],
];

export const RULES = [
  'No sugar in tea or coffee. No packaged juice, cold drinks or sweets.',
  'No junk food and nothing deep fried: no samosa, pakora, burgers or fries.',
  'Drink 3–4 litres of water a day. Keep a 1-litre bottle at your desk.',
  'Pack your 11 AM eggs and lunch from home.',
  'Weigh yourself once a week, in the morning before breakfast.',
  'Use a kitchen scale for the first 2 weeks to learn portion sizes.',
  'One relaxed home-style meal a week is fine.',
  'If you feel dizzy or weak, add 1 roti at lunch or a banana before the run.',
];
