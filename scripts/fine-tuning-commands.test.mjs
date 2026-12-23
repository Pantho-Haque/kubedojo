// The fine-tuning course: complete command dictionary, every goal solution runs, the terminal labs refuse what the real lab
// would get wrong, and the numbers in the simulators agree with hand-computed values.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { checkCommands } from './lib/academy.mjs';

const dir = fileURLToPath(new URL('../content/academy/fine-tuning/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const X = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;({ COURSE, M1_SOFT, M2_MARGIN, M2_APART, M3_TAKE, M4_ROUND })', { console });
const C = X.COURSE, lessons = C.modules.flatMap(m => m.lessons);
const plays = lessons.flatMap(l => l.cards.filter(c => c.t === 'play').map(c => ({ l, c })));
const play = id => plays.find(p => p.l.id === id).c;
const io = { send() {}, focus() {}, note() {} };
const run = (card, s, line) => { for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, io); return r && r.err !== undefined ? { err: String(r.err) } : { out: String(r ?? '') }; } } return { err: 'command not found: ' + line }; };
const load = (card, code) => { const out = [], log = (...v) => out.push(v.join(' ')); try { return { code, out, err: null, api: vm.runInNewContext(`(function(console){"use strict";\n${code}\n;return {${card.expose.join(',')}}})`)({ log }) }; } catch (e) { return { code, out, err: String(e), api: {} }; } };
const start = card => { const s = card.init(); if (card.kind === 'controls') s.v = Object.fromEntries(card.controls.filter(k => k.type !== 'button').map(k => [k.id, k.value ?? k.min])); return s; };
const step = (card, s, a) => { if (typeof a === 'string') card.controls.find(x => x.id === a).run(s, io); else { Object.assign(s.v, a); card.update?.(s, io); } };

test('every command entry is complete and every playground command and flag is explained', () => { const p = []; checkCommands(C, 'fine-tuning', p); assert.deepEqual(p, []); });

test('lesson ids are unique and prefixed, and every lesson has the required cards, a predict and 2 graded quizzes', () => {
  assert.equal(lessons.length, 16); assert.equal(new Set(lessons.map(l => l.id)).size, 16);
  for (const l of lessons) {
    assert.match(l.id, /^ft-/); assert.equal(l.cards[0].t, 'read', l.id); assert.equal(l.cards.at(-1).t, 'recap', l.id);
    assert.ok(l.cards.some(c => c.t === 'viz' && c.predict) && l.cards.some(c => c.t === 'play'), l.id);
    for (const c of l.cards.filter(c => c.t === 'quiz' && ['mcq', 'multi', undefined].includes(c.kind))) c.options.forEach((o, i) => assert.ok([].concat(c.answer).includes(i) || c.whyNot?.[i], `${l.id}: no reason why "${o}" is wrong`));
    assert.ok(l.cards.some(c => /^Common mistake/.test(c.h || '')), `${l.id}: no mistake card`);
  }
});

test('no goal starts done, and "Show me" reaches every goal in order', () => {
  for (const { l, c } of plays) {
    const s0 = c.kind === 'code' ? load(c, c.starter) : start(c);
    c.goals.forEach(g => assert.ok(!g.check(s0), `${l.id}: done at the start: ${g.text}`));
    let s = s0;
    for (const g of c.goals) {
      for (const a of g.solve) { if (c.kind === 'code') s = load(c, a); else if (c.kind === 'controls') step(c, s, a); else { const r = run(c, s, a); assert.ok(!r.err || /^Break it/.test(g.text), `${l.id}: ${a} → ${r.err}`); } c.view(s); }
      assert.ok(g.check(s), `${l.id}: not reached: ${g.text}`);
    }
  }
});

test('every Try chip is a command the lab knows', () => { for (const { l, c } of plays.filter(p => p.c.kind === 'terminal')) for (const t of c.try) assert.ok(c.cmds.some(x => x.re.test(t)), `${l.id}: ${t}`); });

test('the terminal labs refuse the mistakes a learner will make', () => {
  const ask = play('ft-ask-model'), s = ask.init(), curl = ask.try[2];
  assert.match(run(ask, s, curl).err, /curl: \(7\) Failed to connect/);
  assert.match(run(ask, s, './lab serve hittable-0.8b-v2').err, /Add &/); assert.equal(s.up, null);
  run(ask, s, './lab serve hittable-0.8b-v2 &'); assert.match(run(ask, s, './lab serve qwen3.5-0.8b &').err, /already using port 8090/);
  assert.deepEqual(Object.keys(JSON.parse(run(ask, s, curl).out)), ['email', 'name']);
  assert.equal(JSON.parse(JSON.parse(run(ask, s, curl.split(' | ')[0]).out).choices[0].message.content).name, 'Ada Lovelace');
  const v3 = play('ft-make-v3'), t = v3.init(), [data, cp, train, pack, exam, cmp] = v3.try;
  for (const early of [cp, train, pack, exam, cmp]) assert.ok(run(v3, t, early).err, early);
  run(v3, t, data); assert.match(run(v3, t, train).err, /only completion examples/); run(v3, t, cp);
  assert.match(run(v3, t, train.replace('--from hittable-0.8b-v2 ', '')).err, /start again from the base/); assert.equal(t.n, 2);
  run(v3, t, train); run(v3, t, pack); assert.match(run(v3, t, exam + ' --task body').err, /every job/);
  const j = play('ft-compare'), u = j.init();
  assert.ok(run(j, u, './lab compare hittable-0.8b-v2 hittable-0.8b-v1').err && run(j, u, './lab compare a b').err); assert.equal(u.pair, null);
});

test('the code labs reject the starter, half-done and throwing code', () => {
  for (const id of ['ft-inside-layers', 'ft-exam']) { const c = play(id); for (const code of [c.starter, `function ${c.expose[0]}() { throw new Error('x'); }`, `function ${c.expose[0]}() { return true; }`]) { const s = load(c, code); c.view(s); assert.ok(!c.goals[0].check(s), `${id}: ${code.slice(0, 40)}`); } }
});

test('the numbers in the simulators match hand-computed values', () => {
  assert.equal(X.M1_SOFT(1).reduce((a, [, v]) => a + v, 0), 100); assert.equal(X.M1_SOFT(0)[0][1], 100);
  assert.equal(X.M2_MARGIN(200, 0.2), 5.5); assert.equal(X.M2_APART({ n: 200, a: 20, b: 21 }), false); assert.equal(X.M2_APART({ n: 120, a: 14, b: 76 }), true);
  assert.equal(['commit', 'fim', 'body', 'explain'].reduce((a, k) => a + X.M3_TAKE(k, k === 'fim' ? 0.2 : 2), 0), 1892); // the real run: 1892 - 90 - 36 = 1766
  assert.ok(Math.abs(X.M4_ROUND(0.137, 4) - 0.2) < 1e-9); assert.ok(Math.abs(X.M4_ROUND(0.137, 2) - 1 / 3) < 1e-9);
  assert.equal(3584 * 16 + 16 * 1024, 73728); assert.ok(Math.abs(-Math.log(0.28) - 1.27) < 0.01 && Math.abs(-Math.log(0.57) - 0.56) < 0.01);
});
