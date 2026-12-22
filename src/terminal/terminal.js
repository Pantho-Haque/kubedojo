// The one terminal every course uses: the k8s/Docker playground (/app, Docker, Helm 2), Linux, the Explorer labs (Terraform,
// CI/CD, Helm 3/4), the AI & ML studio and the Kubernetes lab. Framework-free; React hosts mount it with TerminalView.jsx.
//
// A course connects its simulator through a small "shell" bridge (only prompt and run are required):
//   prompt()               the prompt to show now; read again after every command
//   run(line, term, opts)  run one line and print with term.print(). May return a Promise: the prompt waits, Ctrl-C calls abort()
//                          opts.typed: the line came from "Show me" typing
//   complete(left)         Tab: { word, matches, show? } where `word` is the end of `left` being completed, `show` what to list
//   history()              the shell's own history for ↑/↓ (bash's `history`); otherwise the terminal keeps one
//   abort()                Ctrl-C while a command runs
//   interrupt()            Ctrl-C at the prompt (e.g. drop a half-typed heredoc)
//   eof()                  Ctrl-D on an empty line
// Options: { shell, label, placeholder, suggestions() (grey-suggestion fallback after your history),
//            onCommand({ line, ok, out }) after each command, onChange(term) when there is something to save }.
//
// The course drives the terminal back through: print(text, tone), echo(prompt, text), clear(), put(text) (on the prompt, not run),
// run(text) (now, echoed), type(text) ("Show me": typed visibly, then run; while vi is open the lines are keystrokes such as
// "ihello<Esc>:wq<Enter>"), edit(vi) (full-pane editor until it quits), setBusy(), refresh(), snapshot()/load(), focus(), cols.
// Tones: '' (output), err, dim, ok, warn, tip, cmd. The older names the engines print with are mapped in TONE.
//
// Click any output line (or press Alt+↑ at the prompt, then ↑ ↓ Enter) and a panel explains it: what the line means, and for a table
// row each column's value. The knowledge lives in ./explain/ (one file per tool) and loads on the first click.
import { accept, remember, suggest } from './fish.js';
import './terminal.css';

const MAX = 2000; // lines kept on screen and in memory
const TONE = { o: '', out: '', e: 'err', err: 'err', bad: 'err', d: 'dim', dim: 'dim', note: 'dim', ev: 'dim', muted: 'dim', ok: 'ok', warn: 'warn', tip: 'tip', 'lx-dojo': 'tip', c: 'cmd', cmd: 'cmd' };
const tone = c => TONE[c] ?? '';
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
let explainLib = null; // ./explain/index.js, loaded on the first click
// the character column under the pointer in a line (to pick the clicked table cell), or -1
function colAt(e, ln) {
  const d = ln.ownerDocument, p = d.caretPositionFromPoint?.(e.clientX, e.clientY), r = p ? null : d.caretRangeFromPoint?.(e.clientX, e.clientY);
  const node = p ? p.offsetNode : r?.startContainer, off = p ? p.offset : r?.startOffset;
  return node && ln.contains(node) ? off : -1;
}
const wait = ms => (matchMedia('(prefers-reduced-motion: reduce)').matches ? null : new Promise(r => setTimeout(r, ms)));

// vi keys: a character, or Escape Enter Backspace Delete Tab Left Right Up Down Home End PageUp PageDown C-x
const VI_NAMED = ['Escape', 'Enter', 'Backspace', 'Delete', 'Tab', 'Home', 'End', 'PageUp', 'PageDown'];
function viKey(e) {
  if (e.metaKey || e.altKey) return null;
  if (e.ctrlKey) { const c = e.key.toLowerCase(); return c === '[' ? 'Escape' : /^[a-z]$/.test(c) ? 'C-' + c : null; }
  if (e.key.length === 1) return e.key;
  if (e.key.startsWith('Arrow')) return e.key.slice(5);
  return VI_NAMED.includes(e.key) ? e.key : null;
}
const VI_NOTATION = { '<Esc>': 'Escape', '<Enter>': 'Enter', '<BS>': 'Backspace', '<Tab>': 'Tab', '<Up>': 'Up', '<Down>': 'Down', '<Left>': 'Left', '<Right>': 'Right' };
const viKeys = s => (s.match(/<(Esc|Enter|BS|Tab|Up|Down|Left|Right)>|./g) || []).map(k => VI_NOTATION[k] || k);

export class Terminal {
  constructor(o = {}) {
    this.o = o; this.shell = o.shell;
    this.lines = []; this.hist = []; this.hi = -1; this.draft = ''; this.v = '';
    this.running = false; this.busy = false; this.typing = false; this.vi = null; this.sg = ''; this.stick = true;
    this.el = null; this.pending = []; this.cap = null;
  }

  /* ---- what the course calls ---- */
  print(text, cls) { let s = String(text ?? ''); if (s.endsWith('\n')) s = s.slice(0, -1); for (const t of s.split('\n')) this.push({ text: t, cls }); }
  echo(prompt, text) { this.push({ cmd: true, prompt, text }); }
  clear() { this.closeX?.(); this.lines = []; this.pending = []; if (this.out) this.out.textContent = ''; this.changed(); }
  put(text) { this.setInput(String(text)); }
  run(text) { // synchronous while the shell is; a Promise from the shell makes the rest of the lines wait for it
    const lines = String(text).split('\n'); let i = 0;
    const next = () => { while (i < lines.length) { const r = this.exec(lines[i++]); if (r && r.then) return r.then(next); } };
    return next() || Promise.resolve();
  }
  async type(text, { run = true } = {}) {
    if (this.typing || this.running) return; this.typing = true; this.focus();
    try {
      for (const ln of String(text).split('\n')) {
        if (this.vi) { for (const k of viKeys(ln)) { if (!this.vi) break; this.viPress(k); await wait(45); } continue; }
        this.setInput('');
        for (const ch of ln) { this.setInput(this.value + ch); await wait(ln.length > 50 ? 8 : 22); }
        if (!run) break;
        this.setInput(''); await this.exec(ln, { typed: true }); await wait(120);
      }
    } finally { this.typing = false; }
  }
  edit(vi) { return new Promise(resolve => { this.vi = { vi, resolve }; if (this.el) this.openVi(); }); }
  setBusy(b) { this.busy = !!b; this.paint(); }
  refresh() { this.paint(); }
  snapshot() { return { lines: this.lines.slice(-500), hist: this.hist.slice(-200) }; }
  load(d) { this.lines = (d && d.lines) || []; this.hist = (d && d.hist) || []; this.hi = -1; this.pending = []; if (this.out) { this.renderAll(); this.scrollEnd(true); } }
  focus() { (this.viEl || this.inp)?.focus({ preventScroll: true }); }
  get value() { return this.inp ? this.inp.value : this.v; }
  get cols() { // for ls-style column layouts
    if (!this.out || !this.out.clientWidth) return 80;
    const p = document.createElement('span'); p.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; p.textContent = 'M'.repeat(20);
    this.out.append(p); const cw = p.getBoundingClientRect().width / 20 || 7.6; p.remove(); return Math.max(30, Math.floor(this.out.clientWidth / cw) - 1);
  }
  prompt() { return this.shell?.prompt?.() ?? '$ '; }

  /* ---- running a line ---- */
  exec(line, opts = {}) {
    if (this.running) return false;
    const hadFocus = this.hasFocus(), fail = err => this.print('internal error: ' + (err && err.message || err), 'err');
    this.echo(this.prompt(), line);
    if (line.trim()) { if (this.hist[this.hist.length - 1] !== line) this.hist.push(line); if (this.hist.length > 500) this.hist.shift(); remember(line); }
    this.hi = -1; this.draft = ''; this.stick = true;
    const cap = this.cap = []; this.running = true; this.paint();
    const done = () => {
      this.cap = null; this.running = false; this.paint(); this.flush(); this.scrollEnd(true);
      if (hadFocus || this.hasFocus()) this.focus();
      if (line.trim()) this.o.onCommand?.({ line, ok: !cap.some(l => tone(l.cls) === 'err'), out: cap.map(l => l.text).join('\n') });
      return true;
    };
    let r; try { r = this.shell?.run(line, this, opts); } catch (err) { fail(err); }
    return r && r.then ? r.then(done, err => { fail(err); return done(); }) : done();
  }

  /* ---- DOM ---- */
  mount(parent) {
    if (!this.el) this.build();
    parent.appendChild(this.el); this.renderAll(); this.paint(); this.scrollEnd(true);
    if (this.vi && !this.viEl) this.openVi();
  }
  unmount() { this.el?.remove(); }
  shown() { this.fit(); this.scrollEnd(true); this.drawVi(); } // after a hidden tab is shown again
  dispose() { clearTimeout(this.saveT); this.ro?.disconnect(); this.el?.remove(); }
  build() {
    const el = this.el = document.createElement('div'); el.className = 'kt';
    el.innerHTML = '<div class="kt-scroll"><div class="kt-out" role="log" aria-live="polite" aria-label="Terminal output"></div>' +
      '<div class="kt-line"><span class="kt-ps"></span><span class="kt-inw"><textarea class="kt-in" rows="1" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" enterkeyhint="send"></textarea><span class="kt-ghost" aria-hidden="true"></span></span></div></div>';
    const q = s => el.querySelector(s);
    this.scr = q('.kt-scroll'); this.out = q('.kt-out'); this.ps = q('.kt-ps'); this.inp = q('.kt-in'); this.ghost = q('.kt-ghost');
    const i = this.inp; i.value = this.v;
    i.setAttribute('aria-label', this.o.label || 'Terminal input. Type a command and press Enter'); if (this.o.placeholder) i.placeholder = this.o.placeholder;
    i.addEventListener('keydown', e => this.key(e));
    i.addEventListener('input', () => { this.v = i.value; this.fit(); this.drawGhost(); });
    for (const ev of ['keyup', 'click', 'focus', 'blur', 'select']) i.addEventListener(ev, () => this.drawGhost());
    i.addEventListener('paste', e => { // several lines run one after another, as in a real terminal
      const t = (e.clipboardData && e.clipboardData.getData('text') || '').replace(/\r/g, ''); if (!t.includes('\n') || this.running) return;
      e.preventDefault(); const first = i.value; this.setInput(''); this.run(first + t.replace(/\n$/, ''));
    });
    this.scr.addEventListener('scroll', () => { const s = this.scr; this.stick = s.scrollHeight - s.scrollTop - s.clientHeight < 150; this.placeX(); }); // reading older output: do not yank it down
    // like a real terminal: a click anywhere in it that is not selecting text puts the cursor on the prompt
    el.addEventListener('mouseup', e => {
      if (e.button || getSelection()?.toString() || e.target.closest('button,a,input,select,textarea,.kt-vi,.kt-x')) return;
      const ln = e.target.closest('.kt-out .kt-ln');
      if (ln && !ln.classList.contains('kt-cmd') && ln.textContent.trim()) { this.explainNode(ln, colAt(e, ln)); return; }
      this.closeX(); this.focus();
    });
    this.out.addEventListener('mouseover', e => { const ln = e.target.closest('.kt-ln'); if (ln && !ln.title && !ln.classList.contains('kt-cmd')) ln.title = 'Click to explain this line'; });
    this.out.addEventListener('keydown', e => this.navKey(e));
    this.out.setAttribute('aria-description', 'Click an output line, or press Alt+Up at the prompt, to have it explained');
  }
  lineNode(l) {
    const d = document.createElement('div');
    d._kt = l; // the line it shows, for the explainer
    if (l.cmd) { d.className = 'kt-ln kt-cmd'; const p = document.createElement('span'); p.className = 'kt-ps'; p.textContent = l.prompt || ''; d.append(p, l.text || ''); return d; }
    const t = tone(l.cls); d.className = 'kt-ln' + (t ? ' kt-' + t : '') + (/\S {3,}\S/.test(l.text) ? ' kt-pre' : ''); d.textContent = l.text; return d; // aligned columns (tables) do not wrap
  }
  push(l) {
    this.lines.push(l); if (this.lines.length > MAX) this.lines.splice(0, this.lines.length - MAX); this.cap?.push(l);
    if (this.out) { this.pending.push(l); if (!this.queued) { this.queued = true; queueMicrotask(() => this.flush()); } } // a 3000-line command renders once
    this.changed();
  }
  flush() {
    this.queued = false; const p = this.pending; this.pending = []; if (!this.out || !p.length) return;
    const f = document.createDocumentFragment(); for (const l of p.slice(-MAX)) f.append(this.lineNode(l)); this.out.append(f);
    for (let n = this.out.childElementCount - MAX; n > 0; n--) this.out.firstChild.remove();
    this.scrollEnd();
  }
  renderAll() { this.closeX?.(); this.pending = []; const f = document.createDocumentFragment(); for (const l of this.lines) f.append(this.lineNode(l)); this.out.replaceChildren(f); }
  changed() { if (!this.o.onChange || this.saveT) return; this.saveT = setTimeout(() => { this.saveT = null; this.o.onChange(this); }, 800); }
  paint() {
    if (!this.el) return;
    this.ps.textContent = this.prompt(); this.el.classList.toggle('kt-busy', this.running || this.busy);
    this.drawGhost();
  }
  scrollEnd(force) { if (force) this.stick = true; if (this.scr && this.stick) this.scr.scrollTop = this.scr.scrollHeight; }
  hasFocus() { const r = this.el && this.el.getRootNode(); return !!(r && r.activeElement && this.el.contains(r.activeElement)); } // works inside a shadow root too
  fit() { const i = this.inp; if (!i) return; i.style.height = ''; if (i.scrollHeight > i.clientHeight + 1) i.style.height = i.scrollHeight + 'px'; } // long commands wrap, the box grows
  setInput(v) { this.v = v; const i = this.inp; if (!i) return; i.value = v; this.fit(); i.setSelectionRange(v.length, v.length); this.drawGhost(); }
  drawGhost() {
    const i = this.inp; if (!i) return; const v = i.value;
    const live = i.getRootNode().activeElement === i && !this.running && i.selectionStart === v.length && i.selectionEnd === v.length;
    this.sg = live ? suggest(v, this.o.suggestions?.() || []) : '';
    if (!this.sg) { this.ghost.textContent = ''; return; }
    const typed = document.createElement('i'); typed.textContent = v; this.ghost.replaceChildren(typed, this.sg.slice(v.length));
  }

  /* ---- keyboard ---- */
  key(e) {
    const i = this.inp, k = e.key, low = k.length === 1 ? k.toLowerCase() : k; this.scrollEnd(true);
    if (k === 'Escape' && this.xEl) { e.preventDefault(); this.closeX(); return; }
    if (k === 'ArrowUp' && e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); this.navStart(); return; }
    const nv = accept(e, i.value, this.sg); if (nv != null) { e.preventDefault(); this.setInput(nv); return; } // take the grey suggestion
    if (k === 'Enter' && !e.shiftKey) { e.preventDefault(); if (this.running || this.typing) return; const t = i.value; this.setInput(''); this.run(t); return; }
    if ((k === 'ArrowUp' || k === 'ArrowDown') && !i.value.includes('\n')) { e.preventDefault(); this.histStep(k === 'ArrowUp' ? -1 : 1); return; }
    if (k === 'Tab' && !e.shiftKey) { e.preventDefault(); this.complete(); return; }
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && low === 'k') { e.preventDefault(); if (!this.running) this.clear(); return; }
    if (!e.ctrlKey || e.metaKey || e.altKey) return;
    if (low === 'c') {
      if (getSelection()?.toString() || i.selectionStart !== i.selectionEnd) return; // copy, do not interrupt
      e.preventDefault();
      if (this.running) { this.shell?.abort?.(); this.print('^C', 'dim'); }
      else { this.echo(this.prompt(), i.value + '^C'); this.setInput(''); this.shell?.interrupt?.(); this.paint(); }
    } else if (low === 'l') { e.preventDefault(); this.clear(); }
    else if (low === 'u') { e.preventDefault(); this.setInput(i.value.slice(i.selectionStart)); i.setSelectionRange(0, 0); }
    else if (low === 'w') { e.preventDefault(); const p = i.selectionStart, l = i.value.slice(0, p).replace(/\S+\s*$/, ''); this.setInput(l + i.value.slice(p)); i.setSelectionRange(l.length, l.length); }
    else if (low === 'a') { e.preventDefault(); i.setSelectionRange(0, 0); this.drawGhost(); }
    else if (low === 'e') { e.preventDefault(); i.setSelectionRange(i.value.length, i.value.length); this.drawGhost(); }
    else if (low === 'd' && !i.value) { e.preventDefault(); this.shell?.eof?.(); }
  }
  histStep(d) {
    const h = this.shell?.history?.() || this.hist; if (!h.length) return;
    if (this.hi < 0 || this.hi > h.length) { this.draft = this.inp.value; this.hi = h.length; }
    this.hi = Math.max(0, Math.min(h.length, this.hi + d)); this.setInput(this.hi === h.length ? this.draft : h[this.hi]);
  }
  complete() {
    const i = this.inp, pos = i.selectionStart, left = i.value.slice(0, pos); let r;
    try { r = this.shell?.complete?.(left); } catch { return; }
    if (!r || !r.matches || !r.matches.length) return;
    const word = r.word || '', m = r.matches;
    let common = m.reduce((a, b) => { let n = 0; while (n < a.length && a[n] === b[n]) n++; return a.slice(0, n); });
    if (m.length === 1) common = m[0] + (/[/=]$/.test(m[0]) ? '' : ' ');
    if (common.length > word.length) { const head = left.slice(0, left.length - word.length), nv = head + common + i.value.slice(pos); this.setInput(nv); const np = head.length + common.length; i.setSelectionRange(np, np); this.drawGhost(); }
    else if (m.length > 1) { this.echo(this.prompt(), i.value); this.print((r.show || m).join('   '), 'dim'); }
  }

  /* ---- explain a line: the command that printed it, its whole output, the panel ---- */
  context(node) {
    const l = node._kt, at = this.lines.lastIndexOf(l); if (at < 0) return null;
    let k = at; while (k >= 0 && !this.lines[k].cmd) k--;
    let end = at + 1; while (end < this.lines.length && !this.lines[end].cmd) end++;
    const out = this.lines.slice(k + 1, end).map(x => ({ text: x.text || '', cls: tone(x.cls) }));
    return { cmd: k >= 0 ? this.lines[k].text || '' : '', prompt: k >= 0 ? this.lines[k].prompt || '' : '', out, i: at - k - 1 };
  }
  async explainNode(node, col = -1) {
    const ctx = this.context(node); if (!ctx) return;
    const seq = this.xSeq = (this.xSeq || 0) + 1;
    let r = null, lib; try { lib = await (explainLib ||= import('./explain/index.js')); r = lib.explain({ ...ctx, col }); } catch (err) { r = { title: 'Could not explain this line', body: String(err && err.message || err) }; }
    if (seq !== this.xSeq || !this.el) return; // a newer click won
    this.showX(node, r, ctx, lib);
  }
  showX(node, r, ctx, lib) {
    this.closeX(false); node.classList.add('kt-ln-x'); this.xNode = node;
    const md = lib?.md || esc, x = this.xEl = document.createElement('div');
    x.className = 'kt-x'; x.setAttribute('role', 'dialog'); x.setAttribute('aria-label', 'What this line means');
    const name = (ctx.cmd.trim().split(/\s+/).slice(0, 2).join(' ') || 'this output');
    const rows = r?.rows?.length ? '<table class="kt-x-t"><tbody>' + r.rows.map(([h, v, m], k) => `<tr${k === r.focus ? ' class="kt-x-on"' : ''}><th scope="row">${esc(h)}</th>${v === null ? '' : `<td class="kt-x-v">${v === '' ? '<i>empty</i>' : '<code>' + esc(v) + '</code>'}</td>`}<td>${m ? md(m) : '<i>no notes for this column yet</i>'}</td></tr>`).join('') + '</tbody></table>' : '';
    x.innerHTML = `<div class="kt-x-h"><b>${r?.title ? md(r.title) : 'What this line means'}</b><button type="button" class="kt-x-close" aria-label="Close the explanation">×</button></div>`
      + (r ? (r.body ? `<p>${md(r.body)}</p>` : '') + rows : `<p>No explanation for this line of <code>${esc(name)}</code> yet.</p>`)
      + '<p class="kt-x-foot">Esc closes · Alt+↑ at the prompt walks the output</p>';
    x.querySelector('.kt-x-close').addEventListener('click', () => { this.closeX(); this.focus(); });
    x.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.closeX(); this.focus(); } });
    this.el.append(x); this.placeX();
  }
  placeX() {
    const x = this.xEl, n = this.xNode; if (!x || !n || !n.isConnected) return;
    const box = this.el.getBoundingClientRect(), r = n.getBoundingClientRect(), h = x.offsetHeight, below = r.bottom - box.top + 4;
    x.style.top = Math.max(4, below + h <= box.height - 4 ? below : r.top - box.top - h - 4) + 'px';
  }
  closeX(clearNav = true) {
    this.xSeq = (this.xSeq || 0) + 1; this.xEl?.remove(); this.xEl = null; this.xNode?.classList.remove('kt-ln-x'); this.xNode = null;
    if (clearNav && this.navEl) { this.navEl.removeAttribute('tabindex'); this.navEl.classList.remove('kt-ln-nav'); this.navEl = null; }
  }
  // keyboard: Alt+↑ at the prompt lands on the last output line; ↑ ↓ move, Enter explains, Escape goes back to the prompt
  navStart() { const ls = [...this.out.querySelectorAll('.kt-ln:not(.kt-cmd)')].filter(n => n.textContent.trim()); if (ls.length) this.navTo(ls[ls.length - 1]); }
  navTo(n) {
    if (!n) return; if (this.navEl) { this.navEl.removeAttribute('tabindex'); this.navEl.classList.remove('kt-ln-nav'); }
    this.navEl = n; n.tabIndex = -1; n.classList.add('kt-ln-nav'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
  }
  navKey(e) {
    const n = this.navEl; if (!n || e.target !== n) return;
    const step = d => { let m = n; do { m = d < 0 ? m.previousElementSibling : m.nextElementSibling; } while (m && (m.classList.contains('kt-cmd') || !m.textContent.trim())); return m; };
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const m = step(e.key === 'ArrowUp' ? -1 : 1); if (m) { this.navTo(m); if (this.xEl) this.explainNode(m); } }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.explainNode(n); }
    else if (e.key === 'Escape') { e.preventDefault(); this.closeX(); this.focus(); }
  }

  /* ---- full-pane vi: every key goes to the editor until it quits ---- */
  openVi() {
    const { vi } = this.vi, v = this.viEl = document.createElement('div');
    v.className = 'kt-vi'; v.tabIndex = 0; v.setAttribute('role', 'application'); v.setAttribute('aria-label', 'vi editor: press i to type, Escape then :wq to save and quit');
    v.innerHTML = '<pre></pre><div class="kt-vbar"><span class="kt-vl"></span><span class="kt-vr"></span></div><div class="kt-vhelp">i insert · Esc normal · :w save · :q quit · :wq save+quit · :q! quit without saving · dd delete line · u undo · /text search</div><span class="kt-probe" aria-hidden="true">MMMMMMMMMM</span>';
    v.addEventListener('keydown', e => {
      if (e.ctrlKey && e.key.toLowerCase() === 'c' && getSelection()?.toString()) return;
      const k = viKey(e); if (!k) return; e.preventDefault(); e.stopPropagation(); this.viPress(k);
    });
    v.addEventListener('paste', e => { e.preventDefault(); if (vi.mode === 'n') return; for (const ch of (e.clipboardData.getData('text') || '').replace(/\r/g, '')) vi.key(ch === '\n' ? 'Enter' : ch === '\t' ? 'Tab' : ch); this.drawVi(); });
    v.addEventListener('mouseup', () => { if (!getSelection()?.toString()) v.focus(); });
    this.el.append(v); this.ro = new ResizeObserver(() => this.drawVi()); this.ro.observe(v);
    this.drawVi(); v.focus();
  }
  viPress(k) { if (!this.vi) return; const { vi } = this.vi; vi.key(k); if (vi.done) this.closeVi(); else this.drawVi(); }
  drawVi() {
    const v = this.viEl; if (!v || !this.vi || !v.clientWidth) return; const { vi } = this.vi, pre = v.querySelector('pre');
    const cw = v.querySelector('.kt-probe').getBoundingClientRect().width / 10 || 7.5, lh = parseFloat(getComputedStyle(pre).lineHeight) || 18;
    vi.cols = Math.max(20, Math.floor((pre.clientWidth - 20) / cw)); vi.rows = Math.max(5, Math.floor((pre.clientHeight - 12) / lh)); vi.scroll?.();
    const sc = vi.screen();
    pre.innerHTML = sc.rows.map((r, n) => {
      if (r === '~' && n + (vi.top || 0) >= vi.lines.length) return '<span class="kt-tilde">~</span>';
      if (n !== sc.cursor.row || sc.mode === 'c') return esc(r);
      const c = Math.min(sc.cursor.col, r.length); return esc(r.slice(0, c)) + '<span class="kt-cur">' + esc(r[c] || ' ') + '</span>' + esc(r.slice(c + 1));
    }).join('\n');
    v.querySelector('.kt-vl').innerHTML = esc(sc.bottom || '') + (sc.mode === 'c' ? '<span class="kt-cur"> </span>' : '');
    v.querySelector('.kt-vr').textContent = sc.ruler || '';
  }
  closeVi() { const x = this.vi; this.ro?.disconnect(); this.ro = null; this.viEl?.remove(); this.viEl = null; this.vi = null; this.paint(); this.focus(); x?.resolve(); }
}
