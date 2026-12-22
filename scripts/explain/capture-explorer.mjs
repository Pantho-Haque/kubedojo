// Captures what the Explorer labs (Helm 3, Helm 4, Terraform, CI/CD) and the Helm 2 course really print, for the line explainer's coverage
// test (scripts/explain.test.mjs). Node only: the Explorer is a DOM component, so this runs the real src/academy/engine/explorer.js over a
// tiny fake DOM (just what sims.js and explorer.js use), a stand-in Terminal that records print/echo, and a timer queue that runs at once.
//   usage: node scripts/build-academy.mjs && node scripts/explain/capture-explorer.mjs
//   → scripts/explain/corpus/explorer.json (terraform, cicd, helm-3, helm-4) and scripts/explain/corpus/helm2.json (helm-2, via tests/.engine.cjs)
// Per course: the lessons in order, in one persistent world (like the learner): each task's command, then each command of the lesson's code
// blocks. Then every dictionary example and every quiz `try` line, each in a fresh world and again after the lesson run.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = f => readFileSync(join(root, f), 'utf8');
const readJson = f => JSON.parse(read(f));

/* ---------- module hooks: css → nothing, the site's Terminal → a recorder ---------- */
const TERM = `
const TONE = { o: '', out: '', e: 'err', err: 'err', bad: 'err', d: 'dim', dim: 'dim', note: 'dim', ev: 'dim', muted: 'dim', ok: 'ok', warn: 'warn', tip: 'tip', 'lx-dojo': 'tip', c: 'cmd', cmd: 'cmd' };
export class Terminal {
  constructor(o) { this.shell = o.shell; this.lines = []; this.hist = []; this.rec = []; globalThis.__term = this; }
  mount() {} focus() {} dispose() {} setBusy() {} put() {} load() {} refresh() {}
  print(text, cls) { let s = String(text ?? ''); if (s.endsWith('\\n')) s = s.slice(0, -1); for (const t of s.split('\\n')) { const l = { text: t, cls: TONE[cls] ?? '' }; this.lines.push(l); this.rec.push(l); } }
  echo(prompt, text) { this.lines.push({ cmd: true, prompt, text }); }
  clear() { this.lines = []; }
  async run(text) { for (const line of String(text).split('\\n')) await this.shell.run(line, this, {}); }
}`;
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.endsWith('.css')) return { url: 'data:text/javascript,', shortCircuit: true };
    const r = next(spec, ctx);
    return r.url.endsWith('/src/terminal/terminal.js') ? { url: 'data:text/javascript,' + encodeURIComponent(TERM), shortCircuit: true } : r;
  },
});

/* ---------- a fake DOM: just enough for the sims and the Explorer ---------- */
const VOID = new Set(['input', 'br', 'img', 'hr', 'meta', 'link']);
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
class El {
  constructor(tag = 'div') { this.tag = tag; this.attrs = {}; this.kids = []; this.up = null; this.ls = {}; this._html = ''; this.dataset = new Proxy({}, { get: (_, k) => this.attrs['data-' + String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase())], set: (_, k, v) => { this.attrs['data-' + k] = String(v); return true; } }); }
  get children() { return this.kids; }
  get classList() { const el = this, cs = () => (el.attrs.class || '').split(/\s+/).filter(Boolean), put = a => { el.attrs.class = a.join(' '); }; return { contains: c => cs().includes(c), add: (...c) => put([...new Set([...cs(), ...c])]), remove: (...c) => put(cs().filter(x => !c.includes(x))), toggle: (c, on) => { const has = cs().includes(c); const want = on ?? !has; put(want ? [...new Set([...cs(), c])] : cs().filter(x => x !== c)); return want; } }; }
  get disabled() { return 'disabled' in this.attrs; }
  set disabled(v) { if (v) this.attrs.disabled = ''; else delete this.attrs.disabled; }
  get hidden() { return 'hidden' in this.attrs; }
  get value() {
    if (this.tag === 'select') { const opts = this.all('option'); const sel = opts.find(o => 'selected' in o.attrs) || opts[0]; return this._v !== undefined ? this._v : sel ? (sel.attrs.value ?? sel._own ?? '') : ''; }
    return this._v !== undefined ? this._v : (this.attrs.value ?? '');
  }
  set value(v) { this._v = String(v); }
  get innerHTML() { return this._html; }
  set innerHTML(h) { this._html = String(h); this.kids = []; this._v = undefined; parse(String(h), this); }
  get textContent() { return this._text ?? ''; }
  set textContent(t) { this._text = String(t); this.kids = []; }
  get checked() { return 'checked' in this.attrs; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  all(sel) { const out = []; const walk = n => { for (const k of n.kids) { if (k.is(sel)) out.push(k); walk(k); } }; walk(this); return out; }
  querySelectorAll(sel) { return sel.split(',').flatMap(s => this.within(s.trim())); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  within(sel) { const parts = sel.split(/\s+/); const last = parts.pop(); return this.all(last).filter(n => { let p = n.up, i = parts.length - 1; while (p && p !== this.up && i >= 0) { if (p.is(parts[i])) i--; p = p.up; } return i < 0; }); }
  is(sel) { return sel.split(',').some(s => this.simple(s.trim())); }
  simple(s) {
    const re = /([a-z][a-z0-9-]*)|\.([\w-]+)|\[([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/iy; let m, pos = 0, ok = true;
    while (pos < s.length) {
      re.lastIndex = pos; m = re.exec(s); if (!m) return false; pos += m[0].length;
      if (m[1] && this.tag !== m[1].toLowerCase()) ok = false;
      if (m[2] && !this.classList.contains(m[2])) ok = false;
      if (m[3]) { const want = m[4] ?? m[5] ?? m[6]; if (!(m[3] in this.attrs) || (want !== undefined && this.attrs[m[3]] !== want)) ok = false; }
    }
    return ok && pos === s.length;
  }
  matches(sel) { return this.is(sel); }
  closest(sel) { for (let n = this; n; n = n.up) if (n.is(sel)) return n; return null; }
  contains(n) { for (; n; n = n.up) if (n === this) return true; return false; }
  addEventListener(t, f) { (this.ls[t] ||= []).push(f); }
  removeEventListener() {}
  dispatchEvent(ev) { const e = { type: ev.type, bubbles: ev.bubbles, target: this, preventDefault() {}, stopPropagation() {} }; for (let n = this; n; n = n.up) { n['on' + e.type]?.(e); (n.ls[e.type] || []).forEach(f => f(e)); if (!e.bubbles && e.type !== 'click') break; } return true; }
  click() { if (!this.disabled) this.dispatchEvent({ type: 'click', bubbles: true }); }
  focus() {} scrollIntoView() {} append() {} replaceChildren() {}
}
function parse(html, into) {
  const stack = [into]; let at = 0; const re = /<(\/)?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/)?>/g; let m;
  while ((m = re.exec(html))) {
    const t = html.slice(at, m.index); at = re.lastIndex; if (t && stack.length > 1) stack.at(-1)._own = (stack.at(-1)._own || '') + unesc(t);
    const [, close, name, rest, self] = m, tag = name.toLowerCase();
    if (close) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) { stack.length = i; break; } continue; }
    const el = new El(tag); el.up = stack.at(-1); el.up.kids.push(el);
    for (const a of rest.matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) el.attrs[a[1]] = unesc(a[2] ?? a[3] ?? a[4] ?? '');
    if (!VOID.has(tag) && !self) stack.push(el);
  }
}
const real = { setTimeout, clearTimeout, setInterval, clearInterval };
const timers = []; let now = 0, tid = 0;
Object.assign(globalThis, {
  document: new El('body'), CSS: { escape: s => s }, addEventListener() {}, removeEventListener() {},
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, matchMedia: () => ({ matches: true }),
  setTimeout: (f, ms = 0) => { timers.push({ id: ++tid, at: now + ms, f }); return tid; },
  clearTimeout: id => { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1); },
  setInterval: () => 0, clearInterval() {},
});
const flush = () => { for (let n = 0; timers.length && n < 5000; n++) { timers.sort((a, b) => a.at - b.at || a.id - b.id); const t = timers.shift(); now = Math.max(now, t.at); t.f(); } };
const tick = () => new Promise(r => setImmediate(r));

/* ---------- the Explorer: one world per call to world() ---------- */
const { Explorer } = await import('../../src/academy/engine/explorer.js');
const { CMDS } = await import('../../src/academy/engine/explorerCmds.js');
const { HELM, HELM4 } = await import('../../src/academy/commands/helm.js');
const { TF } = await import('../../src/academy/commands/terraform.js');
const { GITOPS } = await import('../../src/academy/commands/gitops.js');

function world(subject) {
  const el = new El('div'); const app = Explorer(el, subject, { name: subject, storageKey: 'capture' });
  const term = globalThis.__term; flush();
  return { app, term, async run(line) { term.rec = []; term.lines = []; await term.shell.run(line, term, {}); flush(); await tick(); flush(); return term.rec.map(l => ({ text: l.text, cls: l.cls })); } };
}

const SUBJECT = { 'helm-3': 'helm', 'helm-4': 'helm4', terraform: 'terraform', cicd: 'gitops' };
const dictOf = slug => ({ 'helm-3': HELM, 'helm-4': { ...HELM, ...HELM4 }, terraform: TF, cicd: GITOPS })[slug];
const SETUP = { 'helm-3': ['helm install pizza ./pizza-chart'], 'helm-4': ['helm install pizza ./pizza-chart'], terraform: ['terraform init', 'terraform plan -out=tfplan', 'terraform apply tfplan'], cicd: ['git commit -am "Update menu" && git push'] };
const TOOLS = /^(kind|helm2?|terraform|tofu|argocd|flux|gh|kustomize|act|git|kubectl|docker|edit|simulate|break|man|help)\b/;
const NOT_SIMULATED = /^This practice terminal models only|^command not found: /;
const plain = h => unesc(h.replace(/<[^>]+>/g, ''));
// the commands a lesson's code blocks show: `$ ` prompts and trailing comments removed, continuation lines joined
function blockLines(html) {
  const out = [];
  for (const m of html.matchAll(/<div class="cmd"[^>]*><pre[^>]*>([\s\S]*?)<\/pre>/g)) {
    const text = plain(m[1]).replace(/\\\n\s*/g, ' ');
    for (let l of text.split('\n')) { l = l.replace(/^\s*\$\s+/, '').trim(); if (l && !l.startsWith('#') && TOOLS.test(l) && !/--help|\s-h$/.test(l)) out.push(l.replace(/\s+#\s.*$/, '')); }
  }
  return out;
}
const quizTry = slug => readJson(`content/quiz/${slug}.json`).filter(q => q.try).map(q => q.try);
const taskCmds = l => (l.tasks || []).map(t => t.cmd).filter(Boolean);

const entries = [];
const seen = new Set();
const record = (course, lesson, w, line, out) => {
  if (!out.some(o => o.text.trim()) || out.some(o => NOT_SIMULATED.test(o.text))) return;
  const key = course + '\n' + line + '\n' + JSON.stringify(out); if (seen.has(key)) return; seen.add(key);
  entries.push({ course, ...(lesson && { lesson }), prompt: w.term.shell.prompt(), cmd: line, out });
};
async function drive(course, lesson, w, lines) { for (const line of lines) { const out = await w.run(line); record(course, lesson, w, line, out); } }

for (const slug of Object.keys(SUBJECT)) {
  const c = readJson(`src/academy/generated/courses/${slug}.json`);
  const lessons = Object.values(c.lessons);
  const w = world(SUBJECT[slug]);
  for (const l of lessons) await drive(slug, l.id, w, [...taskCmds(l), ...blockLines(l.html || '')]);
  w.app.stop();
  const extra = [...new Set([...Object.values(dictOf(slug)).flatMap(e => (e.ex || []).map(x => x[0])), ...quizTry(slug), ...CMDS[SUBJECT[slug]].map(c => c[1])])].filter(l => !/^(man|help)\b/.test(l));
  const p = world(SUBJECT[slug]); await drive(slug, 'tour', p, SETUP[slug]); await drive(slug, 'tour', p, extra); p.app.stop(); // the same commands, in a world that has something in it
  for (const line of extra) { const f = world(SUBJECT[slug]); await drive(slug, 'dictionary', f, [line]); f.app.stop(); } // each in a fresh world
  for (const line of ['man ' + Object.keys(dictOf(slug))[0], 'help']) { const f = world(SUBJECT[slug]); await drive(slug, 'manual', f, [line]); f.app.stop(); }
}
const save = (file, list) => {
  mkdirSync(join(root, 'scripts/explain/corpus'), { recursive: true });
  writeFileSync(join(root, 'scripts/explain/corpus', file), JSON.stringify(list));
  const by = list.reduce((m, e) => ({ ...m, [e.course]: (m[e.course] || 0) + 1 }), {});
  console.log(`${file}: ${list.length} commands, ${list.reduce((n, e) => n + e.out.length, 0)} lines`, by);
};
save('explorer.json', entries);

/* ---------- Helm 2: the Kubernetes engine (src/engine/parts, built into tests/.engine.cjs) ---------- */
const { HELM2 } = await import('../../src/academy/commands/helm.js');
const PG = createRequire(import.meta.url)('../../tests/.engine.cjs'); PG.fast = true; PG.resetHook = async () => {};
Object.assign(globalThis, real); entries.length = 0; // the engine runs on real timers (PG.fast keeps them short)
const H2_SETUP = ['kind create cluster --name h2', 'kubectl -n kube-system create serviceaccount tiller', 'kubectl create clusterrolebinding tiller --clusterrole=cluster-admin --serviceaccount=kube-system:tiller', 'helm2 init --service-account tiller --wait', 'kubectl -n kube-system rollout status deploy/tiller-deploy'];
// every Helm 2 command the simulator documents (helm2 COMMAND --help), beyond the lessons' own
const H2_TOUR = ['helm2 install ~/myapp --name pizza --wait --timeout 120', 'helm2 ls', 'helm2 list', 'helm2 get pizza', 'helm2 get values pizza', 'helm2 get manifest pizza', 'helm2 get notes pizza', 'helm2 status pizza', 'helm2 history pizza',
  'helm2 upgrade pizza ~/myapp --set replicaCount=3 --wait --timeout 120', 'helm2 upgrade pizza ~/myapp --set image.tag=does-not-exist --wait --timeout 5', 'helm2 ls -a', 'helm2 history pizza', 'helm2 rollback pizza 2 --wait', 'helm2 lint ~/myapp', 'helm2 template ~/myapp', 'helm2 template ~/myapp --set replicaCount=2',
  'helm2 install ~/myapp --name pizza --dry-run --debug', 'helm2 install ~/myapp --name dry --dry-run', 'helm2 test pizza', 'helm2 dependency update ~/myapp', 'helm2 search nginx', 'helm2 repo list', 'helm2 repo add stable https://charts.helm.sh/stable', 'helm2 create demo', 'helm2 package ~/myapp',
  'helm2 delete pizza', 'helm2 ls --deleted', 'helm2 delete --purge pizza', 'helm2 status nope', 'helm2 rollback nope 1', 'helm2 install ~/myapp --name pizza', 'helm2 install ~/myapp --name pizza', 'helm2 upgrade pizza ~/nothing', 'helm2 version', 'helm2 version --client', 'helm2 version --server', 'helm2 frobnicate'];
function engineWorld() {
  const sim = new PG.Sim(); sim.start(2, 1); let rec = [];
  const term = { print: (t, cls) => { let x = String(t ?? ''); if (x.endsWith('\n')) x = x.slice(0, -1); for (const text of x.split('\n')) rec.push({ text, cls: cls || '' }); }, clear() {} };
  const sh = new PG.Shell(sim, term); sim.shells.push(sh);
  return { sim, term: { shell: { prompt: () => sh.prompt() } }, async run(line) { rec = []; await sh.submit(line); return rec; }, stop: () => sim.stop() };
}
{
  const c = readJson('src/academy/generated/courses/helm-2.json');
  const w = engineWorld();
  for (const l of Object.values(c.lessons)) await drive('helm-2', l.id, w, [...taskCmds(l), ...blockLines(l.html || '')]);
  w.stop();
  const extra = [...H2_TOUR, ...Object.values(HELM2).flatMap(e => (e.ex || []).map(x => x[0])), ...quizTry('helm-2')].filter(l => !/^(man|help)\b/.test(l));
  const p = engineWorld(); await drive('helm-2', 'tour', p, H2_SETUP); await drive('helm-2', 'tour', p, extra); p.stop(); // the same commands, in a cluster with Tiller and a release
  for (const line of extra) { const f = engineWorld(); await drive('helm-2', 'dictionary', f, [line]); f.stop(); }
}
save('helm2.json', entries);
process.exit(0); // the engine keeps timers alive
