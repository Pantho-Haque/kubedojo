// Fish-style autosuggestions for the terminal (terminal.js). Pure, so Node tests can import it:
// - one command history kept in this browser (like fish_history), shared by every course, so suggestions survive a reload
// - the grey suggestion, and the keys that take it: → / End / Tab / Ctrl-F take it all, Option(or Ctrl)+→ / Option+F one word
const KEY = 'kd.fish.hist.v1', MAX = 1000;
let hist = null;
const load = () => hist ??= (() => { try { const h = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(h) ? h : []; } catch { return []; } })();

export function remember(cmd) {
  cmd = String(cmd).trim(); if (!cmd || cmd.includes('\n')) return;
  const h = load(), i = h.lastIndexOf(cmd); if (i >= 0) h.splice(i, 1); h.push(cmd); if (h.length > MAX) h.splice(0, h.length - MAX);
  try { localStorage.setItem(KEY, JSON.stringify(h)); } catch { /* full or blocked: this page only */ }
}

// newest history entry that extends what you typed, else the first of `extra` (e.g. the course's own commands)
export function suggest(v, extra = []) {
  if (!v || !v.trim() || v.includes('\n')) return '';
  const h = load(); for (let i = h.length - 1; i >= 0; i--) if (h[i].length > v.length && h[i].startsWith(v)) return h[i];
  return extra.find(c => c.length > v.length && c.startsWith(v)) || '';
}

// The value after this key press if it takes (part of) the suggestion `sg` for `v`, else null.
export function accept(e, v, sg) {
  if (!sg || e.metaKey) return null;
  if ((e.key === 'ArrowRight' && (e.altKey || e.ctrlKey)) || (e.altKey && e.code === 'KeyF')) { const m = /^\s*\S+/.exec(sg.slice(v.length)); return v + (m ? m[0] : sg.slice(v.length)); }
  if (!e.shiftKey && !e.altKey && ((e.key === 'ArrowRight' && !e.ctrlKey) || e.key === 'End' || e.key === 'Tab' || (e.ctrlKey && e.key === 'f'))) return sg;
  return null;
}
