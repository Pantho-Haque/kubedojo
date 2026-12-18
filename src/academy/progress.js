// Academy progress in this browser (one key, kd.academy.v1): finished lessons, quiz answers, checklist ticks,
// practice challenges, and where you stopped. Signed-in people also keep a copy in their account (src/account/sync.js).
// Simulate sessions and lesson terminals keep their own keys (see the storage list on the profile page); they are not synced.
import { useSyncExternalStore } from 'react';
import { event } from '@pantho075/trackima';

const KEY = 'kd.academy.v1';
const EMPTY = Object.freeze({ done: {}, quiz: {}, tasks: {}, ch: {}, step: {}, last: null });
let state = null; const subs = new Set();
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
// Field by field, so a save edited by hand (or from an old version) cannot put a null where a page expects an object.
function clean(d) {
  if (!isObj(d) || d.v !== 1) return { ...EMPTY };
  const out = { ...EMPTY, ...d }; // unknown keys (resets) are kept for the account sync
  for (const k of ['done', 'quiz', 'tasks', 'ch', 'step']) if (!isObj(out[k])) out[k] = {};
  out.quiz = Object.fromEntries(Object.entries(out.quiz).filter(([, v]) => isObj(v)));
  if (!(isObj(out.last) && typeof out.last.href === 'string')) out.last = null;
  if ('resets' in out && !isObj(out.resets)) delete out.resets;
  return out;
}
const read = () => { try { return clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return { ...EMPTY }; } };
const write = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, ...state })); } catch { /* private mode or full: progress lives for this visit only */ } };
const get = () => (state ||= read());
function update(fn) { const next = structuredClone(get()); fn(next); state = next; write(); subs.forEach(f => f()); }
const subscribe = f => { subs.add(f); return () => subs.delete(f); };
/** Read the key again: after an account sync wrote it, or another tab changed it. */
export function reloadProgress() { state = read(); subs.forEach(f => f()); }
if (typeof window !== 'undefined') addEventListener('storage', e => { if (e.key === KEY || e.key === null) reloadProgress(); });

// A reset while signed in is recorded, so the account (and your other browsers) drop the same lessons; see worker/src/merge.ts.
const signedIn = () => typeof document !== 'undefined' && /(?:^|;\s*)kd_in=1(?:;|$)/.test(document.cookie);
const resetRecord = ids => ({ id: Math.random().toString(36).slice(2) + Date.now().toString(36), ids });
const announceReset = () => { if (typeof window !== 'undefined') dispatchEvent(new Event('kd:progress-reset')); };

// Empty on the server and during hydration (so the HTML matches), the saved progress right after.
export const useProgress = () => useSyncExternalStore(subscribe, get, () => EMPTY);
export const getProgress = get;

export const markDone = id => { if (!get().done[id]) { event('lesson_complete', { lesson: id }); update(s => { s.done[id] = 1; }); } };
export const answer = (id, qi, opt) => update(s => { (s.quiz[id] ||= {})[qi] = opt; });
// checklist ticks are stored as lessonId:taskKey, so a course reset can find its own
export const setTask = (lessonId, key, on) => update(s => { const k = lessonId + ':' + key; if (on) s.tasks[k] = 1; else delete s.tasks[k]; });
export const winChallenge = id => { if (!get().ch[id]) { event('challenge_won', { lesson: id }); update(s => { s.ch[id] = 1; }); } };
// the card a dojo lesson was left on (0-based), so coming back lands there
export const setStep = (id, n) => update(s => { (s.step ||= {})[id] = n; });
// the home page reads `last` to offer "Continue …" without loading the Academy's data
export const setLast = last => update(s => { s.last = { ...last, at: Date.now() }; });

// Saved simulator state lives under these prefixes; a reset removes it with the progress.
export const simKey = course => `kd.academy.sim.v1.${course}`;
export const tryKey = (course, lesson) => `kd.academy.try.v1.${course}.${lesson}`;
export const tourKey = course => `kd.academy.tour.v1.${course}`;
function removeKeys(match) { try { for (const k of Object.keys(localStorage)) if (match(k)) localStorage.removeItem(k); } catch { /* storage blocked: nothing saved anyway */ } }

export function resetCourse(course) {
  event('academy_reset', { course: course.slug });
  update(s => {
    const ids = new Set(course.lessons.map(l => l.id));
    for (const id of ids) { delete s.done[id]; delete s.quiz[id]; delete s.ch[id]; delete s.step?.[id]; }
    for (const k of Object.keys(s.tasks)) if (ids.has(k.split(':')[0])) delete s.tasks[k];
    if (s.last?.course === course.slug) s.last = null;
    if (signedIn()) s.resets = { ...s.resets, [course.slug]: resetRecord([...ids]) };
  });
  removeKeys(k => k === simKey(course.slug) || k.startsWith(simKey(course.slug) + '.') || k.startsWith(`kd.academy.try.v1.${course.slug}.`) || k === tourKey(course.slug));
  announceReset();
}
export function resetAcademy() {
  event('academy_reset', { course: 'all' });
  removeKeys(k => k.startsWith('kd.academy.'));
  state = signedIn() ? { ...EMPTY, resets: { '*': resetRecord('*') } } : { ...EMPTY }; write(); subs.forEach(f => f());
  announceReset();
}
