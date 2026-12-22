// The studio engine's playground start state. engine.js needs a DOM, so the pure part lives in src/academy/studio/ctrl.js.
// The sweep also guards the on-open goal check: no fresh play of any studio course may open with a goal already met.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { ctrlStart } from '../src/academy/studio/ctrl.js';

const sel = (extra = {}) => ({ id: 'm', type: 'select', options: ['a', 'b', 'c'], ...extra });

test('a select starts at its own value, else at what init() put in s.v, else at the first option', () => {
  assert.equal(ctrlStart([sel()], {}).m, 'a');
  assert.equal(ctrlStart([sel({ value: 'b' })], undefined).m, 'b');
  assert.equal(ctrlStart([sel()], { m: 'c' }).m, 'c', 'init().v must not be overwritten by the first option');
  assert.equal(ctrlStart([sel({ value: 'b' })], { m: 'c' }).m, 'c', 'init().v wins over the control value');
});

test('other controls: range starts at value or min, toggle at off, buttons have no value, extra init keys survive', () => {
  const v = ctrlStart([{ id: 'r', type: 'range', min: 3, max: 9 }, { id: 'q', type: 'range', min: 0, max: 9, value: 0 }, { id: 't', type: 'toggle' }, { id: 'b', type: 'button' }], { extra: 1, r: 7 });
  assert.deepEqual(v, { r: 7, q: 0, t: false, extra: 1 });
});

test('no studio course opens a fresh playground with a goal already met (controls start from ctrlStart)', () => {
  const root = fileURLToPath(new URL('../content/academy/', import.meta.url)); let plays = 0;
  for (const d of readdirSync(root)) {
    if (!existsSync(root + d + '/index.md')) continue;
    const m = matter(readFileSync(root + d + '/index.md', 'utf8')).data; if (m.engine !== 'studio') continue;
    const C = vm.runInNewContext(m.files.map(f => readFileSync(root + d + '/' + f, 'utf8')).join('\n;\n') + '\n;COURSE', { console });
    for (const l of C.modules.flatMap(x => x.lessons)) for (const c of l.cards.filter(c => c.t === 'play' && (c.kind || 'controls') !== 'code')) {
      const s = c.init ? c.init() : {}; if (!c.kind || c.kind === 'controls') s.v = ctrlStart(c.controls, s.v); plays++;
      for (const g of c.goals || []) assert.ok(!g.check(s), `${d}/${l.id}: goal already met on open: ${g.text}`);
    }
  }
  assert.ok(plays > 50);
});
