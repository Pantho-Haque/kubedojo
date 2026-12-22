// Captures what the Linux course simulator really prints, for the line explainer's coverage test (scripts/explain.test.mjs).
// Per lesson, on one fresh world (as a learner works through it): every task command, every `$ ` line of the read steps and recap
// cheats, then the quiz "try" line; then every dictionary example (each command's examples in order on its own world).
//   usage: node scripts/explain/capture-linux.mjs   → scripts/explain/corpus/linux.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const src = f => pathToFileURL(join(root, 'src/linux', f)).href;
globalThis.matchMedia = () => ({ matches: true });
const { SH } = await import(src('engine.js'));
await import(src('man.js'));
const { LESSONS } = await import(src('lessons.js'));
const { CMDS, shellLines } = await import(src('commands.js'));
const quiz = JSON.parse(readFileSync(join(root, 'content/quiz/linux.json'), 'utf8'));

const entries = [];
const fresh = () => { const w = SH.newWorld(); SH.start(w); return w; };
function run(w, line, lesson) {
  const skip = /^\s*(?:kubectl|docker|helm)\b/.test(line); // another tool's output: the kubectl/docker corpora cover it
  const r = SH.runLine(w, line);
  if (skip) return; // chunks: { s: text, e: true for stderr }
  const out = [];
  for (const c of r.chunks) for (const text of c.s.replace(/\n$/, '').split('\n')) out.push({ text, cls: c.e ? 'err' : 'ok' });
  if (r.edit || /<<-?\s*['"]?\w+/.test(line) || !out.some(o => o.text.trim())) return; // vi opened, or nothing printed
  entries.push({ course: 'linux', ...(lesson ? { lesson } : {}), prompt: '$ ', cmd: line, out });
}
const seen = new Set();
const once = (w, key, line, lesson) => { const k = key + '|' + line; if (seen.has(k)) return; seen.add(k); run(w, line, lesson); };

for (const l of LESSONS) {
  const w = fresh();
  for (const s of l.steps) {
    const lines = s.t === 'try' ? s.tasks.flatMap(t => shellLines(t.cmd)) : s.t === 'read' && s.code ? shellLines(s.code, 'code') : s.t === 'recap' ? (s.cheat || []).flatMap(c => shellLines(c[0])) : [];
    for (const line of lines) if (line.trim()) once(w, l.id, line, l.id);
  }
  for (const q of quiz.filter(q => q.l === l.id && q.try)) for (const line of shellLines(q.try)) if (line.trim()) once(w, l.id, line, l.id);
}
for (const [name, e] of Object.entries(CMDS)) {
  const w = fresh();
  for (const [cmd, , opt] of e.ex || []) {
    if (opt?.on && !SH.curSess(w).h.startsWith(opt.on)) SH.runLine(w, `kubectl exec -it ${Object.keys(w.hosts).find(h => h.startsWith(opt.on))} -- sh`);
    for (const line of shellLines(cmd)) if (line.trim()) once(w, 'dict:' + name, line, 'dict');
  }
}
mkdirSync(join(root, 'scripts/explain/corpus'), { recursive: true });
writeFileSync(join(root, 'scripts/explain/corpus/linux.json'), JSON.stringify(entries));
console.log(`linux corpus: ${entries.length} commands, ${entries.reduce((n, e) => n + e.out.length, 0)} lines`);
