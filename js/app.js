import { GOAL, DAY_PLAN, ROUTINE, MEALS, ITEMS, EXERCISES, target, SPLIT, BY_WEEKDAY, RAMP, RULES } from './plan.js';
import * as store from './store.js';

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const main = $('#main');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const between = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const fmt = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => parse(s).toLocaleDateString('en-IN', o);
const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const has = v => v !== '' && v != null && Number.isFinite(parseFloat(v));
const f1 = n => (Math.round(n * 10) / 10).toLocaleString('en-IN');
const fN = n => Math.round(n).toLocaleString('en-IN');
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + f1(Math.abs(n));
const avg = a => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
const today = () => iso(new Date());

// ---------- state ----------
const VIEWS = ['today', 'workout', 'progress', 'plan'];
let view = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
let sel = today();
let liftSel = null;
let editingWeigh = false;
let liftPts = [];
let weightPts = [];

const S = () => store.data();
const started = () => !!S().start && S().start <= today();
const dayNo = d => between(S().start, d) + 1;
const weekNo = d => Math.floor(between(S().start, d) / 7) + 1;
const weekDates = w => [...Array(7)].map((_, i) => addDays(S().start, (w - 1) * 7 + i));
const rec = d => S().days[d] || {};
const splitOf = (d, r = rec(d)) => r.split || BY_WEEKDAY[parse(d).getDay()];

function ramp(d) {
  const week = weekNo(d);
  const r = RAMP.find(x => week <= x[0]);
  return { week, label: r[1], run: r[2], gym: r[3], runs: r[4] };
}

/** Change the selected day's record and save. */
function edit(fn) {
  store.update(() => fn(store.day(sel, true)));
  showSaveError();
}

function totals(r) {
  let kcal = num(r.xk), protein = num(r.xp);
  for (const [id, on] of Object.entries(r.items || {})) {
    if (on && ITEMS[id]) { kcal += ITEMS[id][3]; protein += ITEMS[id][4]; }
  }
  return { kcal, protein };
}

/** Share of the day's plan done: routine, full meals, water, steps and the two food rules. */
function score(r) {
  const c = r.checks || {}, it = r.items || {}, cl = r.clean || {};
  const parts = [
    ...ROUTINE.map(x => !!c[x[0]]),
    ...MEALS.filter(m => !m.optional).map(m => m.items.every(i => it[i[0]])),
    num(r.water) >= 3, num(r.steps) >= GOAL.steps, !!cl.sugar, !!cl.junk,
  ];
  return parts.filter(Boolean).length / parts.length;
}

const validSets = a => (a || []).filter(s => has(s.kg) || has(s.reps));
const setText = s => `${has(s.kg) ? f1(num(s.kg)) + ' kg' : 'BW'} × ${has(s.reps) ? num(s.reps) : '?'}`;

// ---------- render ----------
function render() {
  const pre = !started();
  document.body.classList.toggle('pre', pre);
  if (pre) {
    main.innerHTML = S().start ? vWaiting() : vWelcome();
    return;
  }
  if (sel < S().start) sel = S().start;
  if (sel > today()) sel = today();
  const date = $('#date');
  date.min = S().start; date.max = today(); date.value = sel;
  $('#prev').disabled = sel <= S().start;
  $('#next').disabled = sel >= today();
  $('#toToday').hidden = sel === today();
  document.querySelectorAll('#tabs a').forEach(a => a.setAttribute('aria-current', a.hash === '#' + view ? 'page' : 'false'));
  main.innerHTML = { today: vToday, workout: vWorkout, progress: vProgress, plan: vPlan }[view]();
  paint();
  if (view === 'progress') {
    chart($('#wchart'), weightPts, 'kg');
    chart($('#lchart'), liftPts, 'kg');
  }
}

/** Updates the totals without rebuilding the inputs. */
function paint() {
  const r = rec(sel);
  const sum = $('#sum');
  if (sum) {
    const t = totals(r), pct = Math.round(score(r) * 100), R = 52, C = 2 * Math.PI * R;
    const rows = [
      ['Calories', t.kcal, GOAL.kcal, 'kcal', fN],
      ['Protein', t.protein, GOAL.protein, 'g', fN],
      ['Water', num(r.water), GOAL.water, 'L', f1],
      ['Steps', num(r.steps), GOAL.steps, '', fN],
    ];
    sum.innerHTML = `
      <div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true">
        <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2a6d"/><stop offset="1" stop-color="#05d9e8"/></linearGradient></defs>
        <circle cx="60" cy="60" r="58.5" class="ticks"/>
        <circle cx="60" cy="60" r="${R}" class="trk"/>
        <circle cx="60" cy="60" r="${R}" class="val" stroke="url(#ringGrad)" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/></svg>
        <div><b>${pct}%</b><span>of today's plan</span></div></div>
      <div class="meters">${rows.map(([n, v, g, u, f]) => `
        <div class="meter"><div class="mh"><span>${n}</span><span><b>${f(v)}</b> / ${f(g)} ${u}</span></div>
        <div class="track"><i style="width:${Math.min(100, (v / g) * 100)}%"${n === 'Calories' && v > g + 100 ? ' class="over"' : ''}></i></div></div>`).join('')}
      </div>`;
  }
  const wv = $('#wv');
  if (wv) wv.textContent = `${f1(num(r.water))} L`;
  const ft = $('#foodTot');
  if (ft) { const t = totals(r); ft.textContent = `${fN(t.kcal)} kcal · ${fN(t.protein)} g protein`; }
  const vol = $('#vol');
  if (vol) vol.textContent = volumeText(r);
  document.querySelectorAll('[data-meal]').forEach(b => {
    const m = MEALS.find(x => x.id === b.dataset.meal);
    b.textContent = m.items.every(i => r.items?.[i[0]]) ? 'Untick all' : 'Ate it all';
  });
}

function showSaveError() {
  $('#saveErr').textContent = store.lastError() ? "Couldn't save: this browser's storage is full or blocked. Download a backup from Plan." : '';
}

// ---------- start screens ----------
function glance() {
  return `<div class="glance">
    <div><b>1,605</b><span>kcal a day</span></div>
    <div><b>103 g</b><span>protein a day</span></div>
    <div><b>6</b><span>gym days, Sunday off</span></div>
    <div><b>10,000</b><span>steps plus the run</span></div>
  </div>`;
}

function vWelcome() {
  return `
  <section class="band"><div class="wrap split2">
    <div>
      <h2>Your plan starts when you do</h2>
      <p class="bandnote">Nothing is tracked until you press Start. From then on, every tick, meal, set and weekly weigh-in counts toward your progress.</p>
      <form id="startForm" class="startform" novalidate>
        <label for="sw">Starting weight</label>
        <span class="inl"><input id="sw" type="number" inputmode="decimal" step="0.1" min="30" max="300" required><em>kg</em></span>
        <label for="gw">Goal weight <small>optional</small></label>
        <span class="inl"><input id="gw" type="number" inputmode="decimal" step="0.1" min="30" max="300"><em>kg</em></span>
        <label for="sd">Start date</label>
        <input id="sd" class="ondark" type="date" value="${today()}" min="${addDays(today(), -60)}" max="${addDays(today(), 90)}" required>
        <p id="startErr" class="err" role="alert"></p>
        <button class="pri big">Start my plan</button>
      </form>
    </div>
    ${glance()}
  </div></section>
  ${planReference()}`;
}

function vWaiting() {
  return `
  <section class="band"><div class="wrap">
    <h2>Your plan starts ${fmt(S().start, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
    <p class="bandnote">${between(today(), S().start) === 1 ? 'That’s tomorrow. ' : `That’s in ${between(today(), S().start)} days. `}Pack your eggs and lunch and put your running shoes out. Tracking begins that morning.</p>
    <form id="moveForm" class="inlform">
      <label class="swap">Change the date <input id="md" class="ondark" type="date" value="${S().start}" min="${today()}" max="${addDays(today(), 90)}" required></label>
      <button class="onband">Save date</button>
    </form>
    <div class="exbtns"><button type="button" class="pri" data-act="start-now">Start today instead</button><button type="button" class="onband" data-act="reset">Start again</button></div>
  </div></section>
  ${planReference()}`;
}

// ---------- today ----------
function weighCard() {
  const w = weekNo(sel), cur = S().weights[w];
  if (cur && !editingWeigh) {
    return `<section class="wrap blk weigh"><p><b>Week ${w} weigh-in:</b> ${f1(num(cur.kg))} kg on ${fmt(cur.date)} <button type="button" class="link" data-act="weigh-edit">Change</button></p></section>`;
  }
  return `<section class="wrap blk weigh"><div class="card accent">
    <h3>Week ${w} weigh-in</h3>
    <p class="hint">Once a week, in the morning before breakfast. Best on ${fmt(S().start, { weekday: 'long' })}s, the day you started.</p>
    <form id="weighForm" class="inlform"><span class="inl"><input id="wkg" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="${esc(cur?.kg)}" required aria-label="Weight in kg"><em>kg</em></span><button class="pri">Save</button></form>
  </div></section>`;
}

function vToday() {
  const r = rec(sel), rp = ramp(sel), sp = splitOf(sel), c = r.checks || {}, it = r.items || {}, cl = r.clean || {};
  const routine = ROUTINE.map(([k, t, l]) => {
    let label = l, sub = '', extra = '';
    if (k === 'wake') sub = 'Half a banana if you feel weak';
    if (k === 'run') {
      sub = rp.run;
      extra = `<span class="inl"><input data-f="runKm" type="number" inputmode="decimal" step="0.1" min="0" value="${esc(r.runKm)}" placeholder="0" aria-label="Run distance in km"><em>km</em></span>`;
    }
    if (k === 'gym') {
      label = sp === 'rest' ? 'Rest day: light walk only' : `Gym: ${SPLIT[sp][0]}`;
      if (sp !== 'rest') { sub = rp.gym; extra = '<a class="go" href="#workout">Log sets</a>'; }
    }
    return `<div class="row"><label class="chk"><input type="checkbox" data-check="${k}" ${c[k] ? 'checked' : ''}><span class="time">${t}</span><span class="lbl">${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></label>${extra}</div>`;
  }).join('');

  const meals = MEALS.map(m => `
    <div class="card meal">
      <div class="mhd"><span class="time">${m.time}</span><h3>${m.name}</h3><button type="button" class="sm" data-meal="${m.id}"></button></div>
      ${m.items.map(([id, n, a, k, p]) => `<label class="item"><input type="checkbox" data-item="${id}" ${it[id] ? 'checked' : ''}><span class="nm">${n}<small>${a}</small></span><span class="kp">${k} kcal<br>${p} g</span></label>`).join('')}
    </div>`).join('');

  const rules = [
    ['sugar', 'No sugar: nothing in tea or coffee, no juice, cold drinks or sweets'],
    ['junk', 'No junk food and nothing deep fried'],
    ['relax', 'Had my relaxed home-style meal (one a week is fine)'],
  ].map(([k, l]) => `<div class="row"><label class="chk"><input type="checkbox" data-clean="${k}" ${cl[k] ? 'checked' : ''}><span class="lbl">${l}</span></label></div>`).join('');

  return `
  <section class="band"><div class="wrap">
    <p class="kicker">Day ${dayNo(sel)} · Week ${rp.week} · ${rp.label}</p>
    <h2>${sel === today() ? 'Today' : fmt(sel, { weekday: 'long' })}, ${fmt(sel, { day: 'numeric', month: 'long' })}</h2>
    <div class="hero" id="sum"></div>
  </div></section>
  ${weighCard()}
  <section class="wrap blk"><h2>Routine</h2><div class="list">${routine}</div></section>
  <section class="wrap blk"><h2>Food <span class="h-note" id="foodTot"></span></h2><div class="cols">${meals}
    <div class="card meal"><div class="mhd"><h3>Anything off-plan</h3></div>
      <p class="hint">Add what you ate outside the plan so the totals stay honest.</p>
      <div class="pair">
        <label>Calories<span class="inl"><input data-f="xk" type="number" inputmode="numeric" min="0" value="${esc(r.xk)}" placeholder="0"><em>kcal</em></span></label>
        <label>Protein<span class="inl"><input data-f="xp" type="number" inputmode="numeric" min="0" value="${esc(r.xp)}" placeholder="0"><em>g</em></span></label>
      </div>
    </div>
  </div></section>
  <section class="wrap blk"><h2>Water, steps and sleep</h2><div class="cols">
    <div class="card"><h3>Water</h3><div class="stepper"><button type="button" data-water="-0.25" aria-label="Less water">−</button><output id="wv"></output><button type="button" data-water="0.25" aria-label="More water">+</button></div><p class="hint">Goal 3–4 L. Each tap is a quarter litre.</p></div>
    <div class="card"><h3>Steps</h3><span class="inl"><input data-f="steps" type="number" inputmode="numeric" min="0" step="100" value="${esc(r.steps)}" placeholder="0" aria-label="Steps"><em>steps</em></span><p class="hint">Aim for 10,000, not counting the run.</p></div>
    <div class="card"><h3>Sleep</h3><span class="inl"><input data-f="sleep" type="number" inputmode="decimal" min="0" max="16" step="0.5" value="${esc(r.sleep)}" placeholder="0" aria-label="Hours of sleep"><em>hours</em></span><p class="hint">7 hours minimum.</p></div>
  </div></section>
  <section class="wrap blk"><h2>Rules</h2><div class="list">${rules}</div></section>
  <section class="wrap blk"><h2>Notes</h2><textarea data-f="notes" rows="3" placeholder="How did today feel? Energy, soreness, cravings…" aria-label="Notes">${esc(r.notes)}</textarea></section>`;
}

// ---------- workout ----------
function lastSession(id, before) {
  const dates = Object.keys(S().days).filter(d => d < before).sort().reverse();
  for (const d of dates) {
    const s = validSets(S().days[d].sets?.[id]);
    if (s.length) return { date: d, sets: s };
  }
  return null;
}

/** Heaviest weight lifted for this exercise before the given day. */
function bestKg(id, before) {
  let b = 0;
  for (const [d, r] of Object.entries(S().days)) if (d < before) for (const s of validSets(r.sets?.[id])) b = Math.max(b, num(s.kg));
  return b;
}

function volumeText(r) {
  let v = 0, n = 0;
  for (const a of Object.values(r.sets || {})) for (const s of validSets(a)) { n++; v += num(s.kg) * num(s.reps); }
  return n ? `${n} sets logged · ${fN(v)} kg total volume` : 'No sets logged yet';
}

function exCard(id, r) {
  const [n, label] = target(id), sets = r.sets?.[id] || [], rows = Math.max(n, sets.length);
  const last = lastSession(id, sel), best = bestKg(id, sel);
  const ph = i => last?.sets[i] || last?.sets.at(-1) || {};
  const name = EXERCISES[id];
  return `<div class="card ex">
    <div class="mhd"><h3>${name}</h3><span class="tag">${label}</span></div>
    <p class="hint">${last ? `Last time (${fmt(last.date)}): ${last.sets.map(setText).join(', ')}` : 'First time: pick a weight you can lift 12 times with good form.'}${best ? ` · Best ${f1(best)} kg` : ''}</p>
    ${[...Array(rows)].map((_, i) => { const s = sets[i] || {}; return `
      <div class="set"><span>Set ${i + 1}</span>
        <span class="inl"><input data-set="${id}:${i}:kg" type="number" inputmode="decimal" step="0.5" min="0" value="${esc(s.kg)}" placeholder="${esc(ph(i).kg ?? '')}" aria-label="${name} set ${i + 1} weight"><em>kg</em></span>
        <span class="inl"><input data-set="${id}:${i}:reps" type="number" inputmode="numeric" min="0" value="${esc(s.reps)}" placeholder="${esc(ph(i).reps ?? '')}" aria-label="${name} set ${i + 1} reps"><em>reps</em></span>
      </div>`; }).join('')}
    <div class="exbtns"><button type="button" class="sm" data-addset="${id}">Add a set</button>${rows > n ? `<button type="button" class="sm ghost" data-delset="${id}">Remove last set</button>` : ''}</div>
  </div>`;
}

function vWorkout() {
  const r = rec(sel), sp = splitOf(sel), [name, list] = SPLIT[sp], rp = ramp(sel), c = r.checks || {};
  const opts = Object.entries(SPLIT).map(([k, [n]]) => `<option value="${k}" ${k === sp ? 'selected' : ''}>${n}</option>`).join('');
  const head = `
  <section class="band"><div class="wrap">
    <p class="kicker">Day ${dayNo(sel)} · ${fmt(sel, { weekday: 'long', day: 'numeric', month: 'short' })}</p>
    <h2>${sp === 'rest' ? 'Rest day' : name + ' day'}</h2>
    <p class="bandnote">${sp === 'rest' ? 'Light walk only. Recovery is part of the plan.' : `${rp.label}: ${rp.gym}.`}</p>
    <label class="swap">Doing a different day? <select data-split>${opts}</select></label>
  </div></section>`;
  if (sp === 'rest') {
    return head + `<section class="wrap blk"><div class="list"><div class="row"><label class="chk"><input type="checkbox" data-check="gym" ${c.gym ? 'checked' : ''}><span class="lbl">Light walk done</span></label></div></div></section>`;
  }
  return head + `
  <section class="wrap blk"><div class="list"><div class="row"><label class="chk"><input type="checkbox" data-check="warm" ${c.warm ? 'checked' : ''}><span class="lbl">Warm-up: 5 minutes on the treadmill or cycle</span></label></div></div></section>
  <section class="wrap blk"><div class="cols">${list.map(id => exCard(id, r)).join('')}</div></section>
  <section class="wrap blk">
    <div class="list"><div class="row"><label class="chk"><input type="checkbox" data-check="stretch" ${c.stretch ? 'checked' : ''}><span class="lbl">Stretch: 5 minutes</span></label></div></div>
    <div class="donebar"><p id="vol"></p><button type="button" class="${c.gym ? '' : 'pri'} big" data-act="done">${c.gym ? 'Session done ✓ Undo' : 'Mark session done'}</button></div>
  </section>`;
}

// ---------- progress ----------
function vProgress() {
  const s = S(), t = today(), curW = weekNo(t);
  const W = Object.entries(s.weights).map(([w, x]) => [Number(w), num(x.kg), x.date]).filter(x => x[1] > 0).sort((a, b) => a[0] - b[0]);
  const first = W[0], last = W.at(-1), prev = W.at(-2);
  weightPts = W.map(x => [+parse(x[2]), x[1]]);

  let head = 'Log your weekly weigh-in to see your trend';
  if (first && W.length > 1) {
    const ch = last[1] - first[1];
    head = Math.abs(ch) < 0.05 ? 'Same weight as when you started' : ch < 0 ? `Down ${f1(-ch)} kg since you started` : `Up ${f1(ch)} kg since you started`;
  } else if (first) head = 'Your trend starts with next week’s weigh-in';

  const perWeek = prev ? (last[1] - prev[1]) / Math.max(1, last[0] - prev[0]) : null;
  const pace = perWeek == null ? 'Needs two weigh-ins'
    : perWeek <= -0.5 && perWeek >= -1 ? 'On pace (0.5–1 kg a week)'
    : perWeek < -1 ? 'Faster than plan: add a roti or a banana'
    : 'Slower than the 0.5–1 kg a week pace';
  const goal = has(s.goalWeight) ? num(s.goalWeight) : null;

  let streak = 0;
  for (let d = t; d >= s.start; d = addDays(d, -1)) {
    if (score(rec(d)) >= 0.8) streak++;
    else if (d !== t) break;
  }

  const figs = [
    ['Day', fN(dayNo(t)), `Week ${curW} · since ${fmt(s.start)}`],
    ['Streak', `${streak} ${streak === 1 ? 'day' : 'days'}`, '80% or more of the plan'],
    ['Started at', first ? `${f1(first[1])} kg` : '–', first ? fmt(first[2]) : ''],
    ['Latest', last ? `${f1(last[1])} kg` : '–', last ? `Week ${last[0]} weigh-in` : ''],
    ['Per week', perWeek == null ? '–' : `${signed(perWeek)} kg`, pace],
    ['To goal', goal && last ? `${f1(Math.max(0, last[1] - goal))} kg` : '–', goal ? `Goal ${f1(goal)} kg` : 'Set a goal in Plan'],
  ];

  const weekRows = [...Array(curW)].map((_, i) => curW - i).map(w => {
    const ds = weekDates(w).filter(d => d <= t), rs = ds.map(d => [d, rec(d)]);
    const gym = rs.filter(([d, r]) => r.checks?.gym && splitOf(d, r) !== 'rest').length;
    const runs = rs.filter(([, r]) => r.checks?.run || num(r.runKm) > 0);
    const km = runs.reduce((a, [, r]) => a + num(r.runKm), 0);
    const fed = rs.filter(([, r]) => totals(r).kcal > 0);
    const p = avg(fed.map(([, r]) => totals(r).protein)), k = avg(fed.map(([, r]) => totals(r).kcal));
    const clean = rs.filter(([, r]) => r.clean?.sugar && r.clean?.junk).length;
    const sc = avg(rs.map(([, r]) => score(r)));
    const wt = s.weights[w], pw = s.weights[w - 1];
    return `<tr><td>Week ${w}${w === curW ? ' (now)' : ''}</td><td>${gym}/6</td><td>${runs.length}/${ramp(weekDates(w)[0]).runs}${km ? ` · ${f1(km)} km` : ''}</td><td>${p ? fN(p) + ' g' : '–'}</td><td>${k ? fN(k) : '–'}</td><td>${clean}/${ds.length}</td><td>${sc == null ? '–' : Math.round(sc * 100) + '%'}</td><td>${wt ? f1(num(wt.kg)) + ' kg' : '–'}</td><td>${wt && pw ? signed(num(wt.kg) - num(pw.kg)) : '–'}</td></tr>`;
  }).join('');

  const fromW = Math.max(1, curW - 11);
  const grid = [...Array(curW - fromW + 1)].map((_, i) => fromW + i).map(w => `<div class="gw"><span>W${w}</span>${weekDates(w).map(d => {
    if (d > t) return '<i class="fut"></i>';
    const v = score(rec(d)), pct = Math.round(v * 100);
    return `<button type="button" data-go="${d}" style="--v:${pct}%" class="${v >= 0.6 ? 'hi' : ''}" title="${fmt(d)}: ${pct}%" aria-label="${fmt(d)}, ${pct}% done">${parse(d).getDate()}</button>`;
  }).join('')}</div>`).join('');

  const exIds = Object.keys(EXERCISES).filter(id => Object.values(s.days).some(r => validSets(r.sets?.[id]).length));
  if (!exIds.includes(liftSel)) liftSel = exIds[0] || null;
  let lifts = '<p class="hint">Log sets in Workout and your lifts show up here.</p>';
  liftPts = [];
  if (liftSel) {
    const sess = Object.keys(s.days).sort().map(d => [d, validSets(s.days[d].sets?.[liftSel])]).filter(x => x[1].length);
    liftPts = sess.map(([d, a]) => [+parse(d), Math.max(...a.map(x => num(x.kg)))]);
    lifts = `<label class="swap">Exercise <select id="lift">${exIds.map(id => `<option value="${id}" ${id === liftSel ? 'selected' : ''}>${EXERCISES[id]}</option>`).join('')}</select></label>
      <div class="chart" id="lchart"></div>
      <table class="stack"><thead><tr><th>Date</th><th>Top set</th><th>Sets</th><th>Volume</th></tr></thead><tbody>
      ${sess.slice(-8).reverse().map(([d, a]) => {
        const top = a.reduce((b, x) => (num(x.kg) > num(b.kg) ? x : b), a[0]);
        return `<tr><td>${fmt(d)}</td><td>${setText(top)}</td><td>${a.length}</td><td>${fN(a.reduce((v, x) => v + num(x.kg) * num(x.reps), 0))} kg</td></tr>`;
      }).join('')}</tbody></table>`;
  }

  return `
  <section class="band"><div class="wrap">
    <p class="kicker">Progress since ${fmt(s.start, { day: 'numeric', month: 'long' })}</p>
    <h2>${head}</h2>
    <div class="figs">${figs.map(([l, v, sub]) => `<div class="fig"><span>${l}</span><b>${v}</b><small>${esc(sub)}</small></div>`).join('')}</div>
  </div></section>
  <section class="wrap blk"><h2>Weekly weigh-ins</h2><div class="chart" id="wchart"></div></section>
  <section class="wrap blk"><h2>Week by week</h2><div class="scroll"><table class="weeks">
    <thead><tr><th>Week</th><th>Gym</th><th>Runs</th><th>Protein</th><th>kcal</th><th>Clean days</th><th>Plan done</th><th>Weight</th><th>Change</th></tr></thead>
    <tbody>${weekRows}</tbody></table></div>
    <p class="hint">Protein and kcal are daily averages over the days you logged food.</p></section>
  <section class="wrap blk"><h2>Every day</h2><p class="hint">Brighter means more of the plan done. Tap a day to open it.</p><div class="grid">${grid}</div></section>
  <section class="wrap blk"><h2>Lifts</h2>${lifts}</section>`;
}

// ---------- plan ----------
function planReference() {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const splitRows = days.map((n, i) => {
    const k = BY_WEEKDAY[(i + 1) % 7], [focus, list] = SPLIT[k];
    const ex = k === 'rest' ? 'Light walk only' : list.map(id => EXERCISES[id] + (target(id)[0] !== 3 ? ` (${target(id)[0]} sets)` : id === 'pushup' ? ' (to failure)' : '')).join(', ');
    return `<tr><td>${n}</td><td>${focus}</td><td>${ex}</td></tr>`;
  }).join('');
  const core = MEALS.filter(m => !m.optional).flatMap(m => m.items);
  const dietRows = MEALS.map(m => m.items.map((it, j) => `<tr${m.optional ? ' class="opt"' : ''}><td>${j ? '' : `${m.name} <small>${m.time}</small>`}</td><td>${it[1]}</td><td>${it[2]}</td><td class="num">${it[3]}</td><td class="num">${it[4]}</td></tr>`).join('')).join('');
  return `
  <section class="wrap blk"><h2>Daily routine</h2><table class="stack"><thead><tr><th>Time</th><th>What to do</th></tr></thead><tbody>
    ${DAY_PLAN.map(([t, w]) => `<tr><td>${t}</td><td>${w}</td></tr>`).join('')}</tbody></table></section>
  <section class="wrap blk"><h2>Diet: about 1,605 kcal and 103 g protein</h2><div class="scroll"><table class="diet">
    <thead><tr><th>Meal</th><th>Food</th><th>Amount</th><th class="num">kcal</th><th class="num">Protein (g)</th></tr></thead>
    <tbody>${dietRows}<tr class="tot"><td>Daily total</td><td></td><td>without the optional fruit</td><td class="num">${core.reduce((a, i) => a + i[3], 0)}</td><td class="num">${core.reduce((a, i) => a + i[4], 0)}</td></tr></tbody></table></div>
    <p class="hint">The outside omelette often uses 2–3 tsp butter, so ask for less, or make it at home.</p></section>
  <section class="wrap blk"><h2>Gym bro split, 7–8 PM</h2><p class="hint">3 sets of 10–12 reps unless noted. 5 minutes of warm-up first, 5 minutes of stretching after.</p>
    <table class="stack"><thead><tr><th>Day</th><th>Focus</th><th>Exercises</th></tr></thead><tbody>${splitRows}</tbody></table></section>
  <section class="wrap blk"><h2>First month ramp-up</h2><table class="stack"><thead><tr><th>Week</th><th>Morning run</th><th>Gym</th></tr></thead><tbody>
    ${RAMP.map(r => `<tr><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table>
    <p class="hint">A healthy pace of loss is 0.5–1 kg a week.</p></section>
  <section class="wrap blk"><h2>Rules</h2><ul class="rules">${RULES.map(r => `<li>${r}</li>`).join('')}</ul></section>`;
}

function vPlan() {
  const s = S();
  return `
  <section class="band"><div class="wrap">
    <p class="kicker">Started ${fmt(s.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
    <h2>Your plan</h2>
    <p class="bandnote">About 1,600–1,700 kcal and 100 g protein a day. Zero sugar, zero junk, zero deep-fried food.</p>
  </div></section>
  <section class="wrap blk"><h2>Settings</h2><div class="cols">
    <div class="card"><h3>Goal weight</h3><span class="inl"><input data-setting="goalWeight" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="${esc(s.goalWeight)}" aria-label="Goal weight in kg"><em>kg</em></span></div>
    <div class="card"><h3>Backup</h3>
      <p class="hint">Your data lives only in this browser. Clearing site data or switching phones loses it, so download a backup now and then.</p>
      <div class="exbtns"><button type="button" class="sm" data-act="export">Download backup</button><label class="btn sm">Restore a backup<input type="file" id="importFile" accept="application/json,.json" hidden></label></div>
      <p id="ioMsg" class="hint" role="status"></p></div>
    ${installCard()}
    <div class="card"><h3>Start over</h3><p class="hint">Deletes everything and takes you back to the start screen.</p><button type="button" class="sm danger" data-act="reset">Start over</button></div>
  </div></section>
  ${planReference()}`;
}

// ---------- install as an app ----------
let installPrompt = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function installCard() {
  let body;
  if (standalone()) body = '<p class="hint">You are using the installed app.</p>';
  else if (installPrompt) body = '<p class="hint">Adds it to your home screen or desktop. It opens in its own window and works offline.</p><div class="exbtns"><button type="button" class="pri sm" data-act="install">Install app</button></div>';
  else if (isIOS()) body = '<p class="hint">Open this page in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. It then opens full screen like any other app.</p>';
  else body = '<p class="hint">In Chrome or Edge, use <b>Install app</b> from the address bar or browser menu. On iPhone, use Safari: <b>Share</b>, then <b>Add to Home Screen</b>.</p>';
  return `<div class="card"><h3>Install the app</h3>${body}</div>`;
}

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  if (view === 'plan' && started()) render();
});
addEventListener('appinstalled', () => {
  installPrompt = null;
  if (view === 'plan' && started()) render();
});
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// ---------- chart ----------
const ro = new ResizeObserver(entries => entries.forEach(en => draw(en.target)));
function chart(el, pts, unit) {
  if (!el) return;
  el._pts = pts; el._unit = unit;
  ro.observe(el);
  draw(el);
}
function draw(el) {
  const pts = el._pts || [], W = el.clientWidth, H = 210, P = { l: 46, r: 16, t: 16, b: 30 };
  if (!W) return;
  if (pts.length < 2) {
    el.innerHTML = `<p class="hint">${pts.length ? 'One point so far. The line appears after the next one.' : 'Nothing logged yet.'}</p>`;
    return;
  }
  const x0 = pts[0][0], x1 = Math.max(pts.at(-1)[0], x0 + 1);
  let y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  const pad = Math.max(0.5, (y1 - y0) * 0.2); y0 -= pad; y1 += pad;
  const X = x => P.l + ((x - x0) / (x1 - x0)) * (W - P.l - P.r);
  const Y = y => P.t + (1 - (y - y0) / (y1 - y0)) * (H - P.t - P.b);
  const lbl = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const ticks = [0, 1, 2, 3].map(i => y0 + ((y1 - y0) * i) / 3);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('');
  el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Line chart, ${pts.length} points">
    ${ticks.map(v => `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}" class="gridl"/><text x="${P.l - 8}" y="${Y(v) + 4}" text-anchor="end">${f1(v)}</text>`).join('')}
    <path d="${path}" class="line"/>
    ${pts.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4.5" class="dot"><title>${lbl(p[0])}: ${f1(p[1])} ${el._unit}</title></circle>`).join('')}
    <text x="${P.l}" y="${H - 8}">${lbl(x0)}</text><text x="${W - P.r}" y="${H - 8}" text-anchor="end">${lbl(pts.at(-1)[0])}</text>
  </svg>`;
}

// ---------- backup ----------
function exportBackup() {
  const blob = new Blob([store.exportJSON()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `fitness-backup-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  $('#ioMsg').textContent = 'Backup downloaded.';
}

async function importFile(file) {
  const msg = $('#ioMsg');
  try {
    const text = await file.text();
    if (!confirm('Replace everything in this browser with this backup?')) return;
    store.importJSON(text);
    sel = today();
    render();
    const after = $('#ioMsg');
    if (after) after.textContent = 'Backup restored.';
  } catch (e) {
    msg.textContent = e.message || 'That file could not be read.';
  }
}

// ---------- events ----------
main.addEventListener('input', e => {
  const t = e.target, ds = t.dataset;
  if (ds.f) { edit(r => { r[ds.f] = t.value; }); paint(); }
  else if (ds.set) {
    const [id, i, k] = ds.set.split(':');
    edit(r => {
      r.sets ??= {};
      const a = (r.sets[id] ??= []);
      while (a.length <= +i) a.push({});
      a[+i] = { ...a[+i], [k]: t.value };
    });
    paint();
  } else if (ds.setting) { store.update(s => { s[ds.setting] = t.value; }); showSaveError(); }
});

main.addEventListener('change', e => {
  const t = e.target, ds = t.dataset;
  if (ds.check) { edit(r => { r.checks = { ...r.checks, [ds.check]: t.checked }; }); paint(); }
  else if (ds.item) { edit(r => { r.items = { ...r.items, [ds.item]: t.checked }; }); paint(); }
  else if (ds.clean) { edit(r => { r.clean = { ...r.clean, [ds.clean]: t.checked }; }); paint(); }
  else if ('split' in ds) { edit(r => { r.split = t.value; }); render(); }
  else if (t.id === 'lift') { liftSel = t.value; render(); }
  else if (t.id === 'importFile' && t.files[0]) { importFile(t.files[0]); t.value = ''; }
});

main.addEventListener('click', e => {
  const b = e.target.closest('button[data-water], button[data-meal], button[data-addset], button[data-delset], [data-go], [data-act]');
  if (!b) return;
  const ds = b.dataset;
  if (ds.water) { edit(r => { r.water = Math.max(0, Math.round((num(r.water) + num(ds.water)) * 100) / 100); }); paint(); }
  else if (ds.meal) {
    const m = MEALS.find(x => x.id === ds.meal), all = m.items.every(i => rec(sel).items?.[i[0]]);
    edit(r => { r.items = { ...r.items }; m.items.forEach(i => { r.items[i[0]] = !all; }); });
    m.items.forEach(i => { const cb = main.querySelector(`[data-item="${i[0]}"]`); if (cb) cb.checked = !all; });
    paint();
  } else if (ds.addset) {
    const id = ds.addset;
    edit(r => { r.sets = { ...r.sets }; const a = [...(r.sets[id] || [])]; while (a.length < target(id)[0]) a.push({}); a.push({}); r.sets[id] = a; });
    render();
  } else if (ds.delset) {
    const id = ds.delset;
    edit(r => { const a = [...(r.sets?.[id] || [])]; a.pop(); r.sets = { ...r.sets, [id]: a }; });
    render();
  } else if (ds.go) { sel = ds.go; location.hash = 'today'; }
  else if (ds.act === 'done') { edit(r => { r.checks = { ...r.checks, gym: !r.checks?.gym }; }); render(); }
  else if (ds.act === 'weigh-edit') { editingWeigh = true; render(); $('#wkg')?.focus(); }
  else if (ds.act === 'export') exportBackup();
  else if (ds.act === 'install' && installPrompt) {
    installPrompt.prompt();
    installPrompt.userChoice.finally(() => { installPrompt = null; render(); });
  }
  else if (ds.act === 'start-now') { store.update(s => { s.start = today(); if (s.weights[1]) s.weights[1].date = today(); }); sel = today(); render(); }
  else if (ds.act === 'reset') {
    if (confirm('Delete all your tracking data and go back to the start screen? Download a backup first if you might want it.')) {
      store.reset(); sel = today(); view = 'today'; history.replaceState(null, '', location.pathname); render();
    }
  }
});

main.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'startForm') {
    const sw = num($('#sw').value), gw = $('#gw').value;
    if (sw < 30 || sw > 300) { $('#startErr').textContent = 'Enter your starting weight in kg (30–300).'; $('#sw').focus(); return; }
    const when = $('#sd').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(when) || when < addDays(today(), -60) || when > addDays(today(), 90)) {
      $('#startErr').textContent = 'Pick a start date within 60 days before or 90 days after today.'; $('#sd').focus(); return;
    }
    store.update(s => { s.start = when; s.goalWeight = gw; s.days = {}; s.weights = { 1: { date: when, kg: sw } }; });
    showSaveError();
    // Ask the browser not to clear this site's data when space runs low.
    navigator.storage?.persist?.().catch(() => {});
    sel = today(); view = 'today';
    history.replaceState(null, '', '#today');
    render();
  } else if (e.target.id === 'moveForm') {
    const when = $('#md').value;
    if (!when || when < today() || when > addDays(today(), 90)) { $('#md').focus(); return; }
    store.update(s => { s.start = when; if (s.weights[1]) s.weights[1].date = when; });
    showSaveError();
    sel = today();
    render();
  } else if (e.target.id === 'weighForm') {
    const kg = num($('#wkg').value);
    if (kg < 30 || kg > 300) { $('#wkg').focus(); return; }
    const w = weekNo(sel);
    store.update(s => { s.weights[w] = { date: sel, kg }; });
    showSaveError();
    editingWeigh = false;
    render();
  }
});

$('#prev').addEventListener('click', () => { sel = addDays(sel, -1); editingWeigh = false; render(); });
$('#next').addEventListener('click', () => { sel = addDays(sel, 1); editingWeigh = false; render(); });
$('#toToday').addEventListener('click', () => { sel = today(); render(); });
$('#date').addEventListener('change', e => { if (e.target.value) { sel = e.target.value; editingWeigh = false; render(); } });
addEventListener('hashchange', () => {
  view = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
  render();
  scrollTo(0, 0);
});

// Left open past midnight: move on to the new day.
let lastToday = today();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && today() !== lastToday) {
    if (sel === lastToday) sel = today();
    lastToday = today();
    render();
  }
});

render();
showSaveError();
