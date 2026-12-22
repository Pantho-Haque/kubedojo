// Captures what every studio course's terminal labs really print, for the line explainer's coverage test (scripts/explain.test.mjs).
// For each terminal play: a fresh state, then every goal's "Show me" line, every Try chip, and every dictionary example of the commands the
// lesson lists, run the way src/academy/studio/engine.js runs them (first matching command wins; a string or { out } prints ok, { err } err).
//   usage: node scripts/build-academy.mjs && node scripts/explain/capture-studio.mjs   → scripts/explain/corpus/studio.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const index = JSON.parse(readFileSync(join(root, 'src/academy/generated/index.json'), 'utf8'));
const io = { send() {}, focus() {}, note() {} };
const split = (t, cls) => String(t ?? '').replace(/\n$/, '').split('\n').map(text => ({ text, cls }));
const entries = [];

for (const c of index.courses.filter(x => x.engine === 'studio')) {
  const C = vm.runInNewContext(readFileSync(join(root, 'src/academy/generated/studio', c.slug + '.js'), 'utf8').replace(/^export default COURSE;$/m, '') + '\n;COURSE', { console });
  const dict = C.commands || {};
  for (const l of C.modules.flatMap(m => m.lessons)) {
    const listed = l.cards.filter(k => k.t === 'cmds').flatMap(k => k.list || []);
    for (const card of l.cards.filter(k => k.t === 'play' && k.kind === 'terminal')) {
      const s = card.init ? card.init() : {};
      const lines = [
        ...(card.goals || []).flatMap(g => (g.solve || []).filter(x => typeof x === 'string')),
        ...(card.try || []),
        ...listed.flatMap(n => (dict[n]?.ex || []).map(e => e[0])),
      ];
      const seen = new Set();
      for (const raw of lines) for (const line of String(raw).split('\n').map(x => x.trim()).filter(Boolean)) {
        if (seen.has(line)) continue; seen.add(line);
        let out = [];
        const x = card.cmds.find(k => k.re.test(line));
        if (!x) continue; // a dictionary example this lab does not simulate
        let r; try { r = x.run(line.match(x.re), s, io); } catch (err) { r = { err: 'Simulator error: ' + err.message }; }
        if (typeof r === 'string') out = split(r, 'ok'); else if (r) out = [...(r.out ? split(r.out, 'ok') : []), ...(r.err ? split(r.err, 'err') : [])];
        if (out.some(o => o.text.trim())) entries.push({ course: c.slug, lesson: l.id, prompt: (card.prompt || '$') + ' ', cmd: line, out });
      }
    }
  }
}
mkdirSync(join(root, 'scripts/explain/corpus'), { recursive: true });
writeFileSync(join(root, 'scripts/explain/corpus/studio.json'), JSON.stringify(entries, null, 0));
const by = entries.reduce((m, e) => ({ ...m, [e.course]: (m[e.course] || 0) + 1 }), {});
console.log(`studio corpus: ${entries.length} commands, ${entries.reduce((n, e) => n + e.out.length, 0)} lines`, by);
