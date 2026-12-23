// Everything is kept in this browser's localStorage under one key.
// Shape: { v, start, goalWeight, days: { 'YYYY-MM-DD': {...} }, weights: { weekNo: { date, kg } } }

const KEY = 'fitness-tracker-v2';
const empty = () => ({ v: 2, start: null, goalWeight: '', days: {}, weights: {} });

let state = load();
let saveError = null;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}

export const data = () => state;
export const lastError = () => saveError;

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveError = null;
  } catch (e) {
    saveError = e;
  }
}

/** The record for one day, created on first edit. */
export function day(date, create = false) {
  if (!state.days[date] && create) state.days[date] = {};
  return state.days[date] || {};
}

export function update(fn) {
  fn(state);
  save();
}

export function reset() {
  state = empty();
  save();
}

export function exportJSON() {
  return JSON.stringify(state, null, 2);
}

/** Replaces all data with a backup. Throws if the file isn't a backup. */
export function importJSON(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || typeof parsed.days !== 'object') {
    throw new Error('This file is not a fitness tracker backup.');
  }
  state = { ...empty(), ...parsed };
  save();
}
