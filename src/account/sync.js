// Account sync: progress lives in this browser's local storage (as it always has) and, for signed-in people,
// also in their account on the Worker (worker/src/progress.ts). To stay well inside Cloudflare's free plan,
// the page talks to the Worker only:
//   1. once per page load: it sends this browser's copy of every scope and gets the merged copy back (+ the profile);
//   2. when the tab is hidden or closed, and every 15 minutes, but only if something changed since the last send;
//   3. after a reset, a sign-out, or "Sync now".
// Anonymous visitors make no requests: the Worker sets a readable `kd_in=1` cookie next to the session cookie.
// Merging happens on the server (worker/src/merge.ts), so two browsers never overwrite each other.
import { useSyncExternalStore } from 'react';
import { reloadProgress } from '../academy/progress.js';

const STATE = 'kd.sync.v1'; // { base }: the server's updatedAt from the last sync this browser saw
const EVERY = 15 * 60 * 1000;

const ls = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* full or blocked */ } },
  del: k => { try { localStorage.removeItem(k); } catch { /* blocked */ } },
  keys: () => { try { return Object.keys(localStorage); } catch { return []; } },
};
const json = k => { try { return JSON.parse(ls.get(k) ?? 'null'); } catch { return null; } };
const STUDIO = /^ls:[^:]+$/; // the AI & ML courses' own saves (XP, active days, reviews); ls:<course>:backup is not synced

// Each scope: read this browser's copy (only keys that exist, so an empty browser never overwrites anything),
// and write the merged copy back. The keys are the same ones the courses already use.
export const SCOPES = {
  academy: {
    keys: k => k === 'kd.academy.v1' || STUDIO.test(k),
    read() {
      const d = json('kd.academy.v1') || {}, studio = {};
      for (const k of ls.keys()) if (STUDIO.test(k)) { const v = json(k); if (v) studio[k.slice(3)] = v; }
      return Object.keys(studio).length ? { ...d, ls: studio } : d;
    },
    write(d) {
      const { ls: studio, ...rest } = d;
      ls.set('kd.academy.v1', JSON.stringify({ ...rest, v: 1 }));
      for (const [id, v] of Object.entries(studio || {})) ls.set('ls:' + id, JSON.stringify(v));
    },
  },
  blog: {
    keys: k => k === 'kubedojo:read' || k === 'kubedojo:last',
    read() { const read = json('kubedojo:read'), last = ls.get('kubedojo:last'); return { ...(Array.isArray(read) && read.length ? { read } : {}), ...(last ? { last } : {}) }; },
    write(d) { if (d.read) ls.set('kubedojo:read', JSON.stringify(d.read)); if (d.last) ls.set('kubedojo:last', d.last); },
  },
  go: {
    keys: k => k === 'gothik-name' || k === 'gothik-stats-v1',
    read() { const name = json('gothik-name'), stats = json('gothik-stats-v1'); return { ...(name ? { name } : {}), ...(stats ? { stats } : {}) }; },
    write(d) { if (d.name) ls.set('gothik-name', JSON.stringify(d.name)); if (d.stats) ls.set('gothik-stats-v1', JSON.stringify(d.stats)); },
  },
};
const readAll = () => Object.fromEntries(Object.entries(SCOPES).map(([n, s]) => [n, s.read()]));

/* ---- the account state the UI reads: status 'out' | 'syncing' | 'in' | 'error' ('unknown' before the first check) ---- */
let snap = { status: 'unknown', me: null, syncedAt: 0, error: '' };
const subs = new Set();
const set = patch => { snap = { ...snap, ...patch }; subs.forEach(f => f()); };
const SERVER = { status: 'unknown', me: null, syncedAt: 0, error: '' };
export const useAccount = () => useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => snap, () => SERVER);
export const account = () => snap;
export const hasSessionHint = () => typeof document !== 'undefined' && /(?:^|;\s*)kd_in=1(?:;|$)/.test(document.cookie);
export const displayName = me => me?.display_name || me?.name || me?.email?.split('@')[0] || '';

let sent = {}; // JSON of each scope as last sent or received, to know what changed
const base = () => json(STATE)?.base || 0;

async function send(scopes, { keepalive = false } = {}) {
  const sentNow = Object.fromEntries(Object.entries(scopes).map(([n, d]) => [n, JSON.stringify(d)]));
  Object.assign(sent, sentNow); // optimistic: a save on leaving never gets to read its answer
  const body = JSON.stringify({ base: base(), scopes });
  const res = await fetch('/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, credentials: 'same-origin', keepalive: keepalive && body.length < 60_000 });
  if (res.status === 401) { sent = {}; set({ status: 'out', me: null }); return false; }
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `sync failed (${res.status})`);
  const data = await res.json();
  ls.set(STATE, JSON.stringify({ base: data.updatedAt || 0 }));
  for (const [n, d] of Object.entries(data.scopes || {})) {
    const s = SCOPES[n]; if (!s) continue;
    if (n in sentNow && JSON.stringify(s.read()) !== sentNow[n]) continue; // changed while the request was out: keep it, the next sync merges it
    s.write(d); sent[n] = JSON.stringify(s.read());
  }
  reloadProgress();
  set({ status: 'in', me: data.me, syncedAt: Date.now(), error: '' });
  return true;
}

/** Send what changed since the last sync (everything if `all`). Resolves to false when signed out. */
export async function syncNow({ all = false, keepalive = false } = {}) {
  if (!hasSessionHint()) { if (snap.status !== 'out') set({ status: 'out', me: null }); return false; }
  const cur = readAll(), scopes = all ? cur : Object.fromEntries(Object.entries(cur).filter(([n, d]) => JSON.stringify(d) !== sent[n]));
  if (!Object.keys(scopes).length) return true;
  if (!keepalive) set({ status: 'syncing' });
  try { return await send(scopes, { keepalive }); } catch (e) {
    for (const n of Object.keys(scopes)) delete sent[n]; // try these again next time
    if (!keepalive) set({ status: snap.me ? 'error' : 'out', error: e.message || 'offline' });
    return false;
  }
}

let started = false;
/** Call once in the browser. */
export function startSync() {
  if (started || typeof window === 'undefined' || !/^https?:$/.test(location.protocol)) return; started = true;
  const flush = () => { if (snap.status === 'in' || snap.status === 'error') syncNow({ keepalive: true }); };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);
  addEventListener('kd:progress-reset', () => syncNow());
  setInterval(() => { if (document.visibilityState === 'visible') flush(); }, EVERY);
  syncNow({ all: true });
}

export const signInHref = next => `/auth/google?next=${encodeURIComponent(next || '/profile')}`;
export const devSignInHref = next => `/auth/dev?email=dev@localhost&next=${encodeURIComponent(next || '/profile')}`;

/** Every local key the account syncs, so signing out can offer to remove them from this browser. */
export function clearLocalProgress() {
  for (const k of ls.keys()) if (k.startsWith('kd.academy.') || Object.values(SCOPES).some(s => s.keys(k)) || k === STATE) ls.del(k);
  sent = {}; reloadProgress();
}

async function call(method, path, body) {
  const res = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  if (res.status === 401) { set({ status: 'out', me: null }); throw new Error('Your session ended. Sign in again.'); }
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || `request failed (${res.status})`);
  return res.status === 204 ? null : res.json();
}

export async function saveDisplayName(name) { const me = await call('PATCH', '/api/me', { displayName: name }); set({ me }); return me; }

export async function signOut({ clear = false } = {}) {
  await syncNow(); // whatever changed since the last sync goes to the account first
  await call('POST', '/auth/logout').catch(() => null);
  ls.del(STATE); sent = {};
  if (clear) clearLocalProgress();
  set({ status: 'out', me: null, syncedAt: 0, error: '' });
}

export async function deleteAccount(email, { clear = true } = {}) {
  await call('DELETE', '/api/me', { confirm: email });
  ls.del(STATE); sent = {};
  if (clear) clearLocalProgress();
  set({ status: 'out', me: null, syncedAt: 0, error: '' });
}

/** Everything this site knows about you: the account (if signed in) and this browser's progress. */
export function exportData() {
  return { exportedAt: new Date().toISOString(), account: snap.me, progress: readAll() };
}
