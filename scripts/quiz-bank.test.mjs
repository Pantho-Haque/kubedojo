// The Quiz arena's question bank (scripts/lib/quizbank.mjs + content/quiz/*.json) and its grading and sampling (src/academy/quiz/arena.js).
// Run: node --test scripts/quiz-bank.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAcademy } from './lib/academy.mjs';
import { quizBank } from './lib/quizbank.mjs';
import { ACADEMY_HINTS } from '../src/playground/academyHints.js';
import { grade, pickQuestions, poolFor, shuffleOptions } from '../src/academy/quiz/arena.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const src = join(root, 'content/academy');
// courses still being written (no index.md yet) are left out, so this test runs while one is in progress
const dir = mkdtempSync(join(tmpdir(), 'kd-quiz-'));
for (const d of readdirSync(src, { withFileTypes: true })) if (!d.isDirectory() || existsSync(join(src, d.name, 'index.md'))) cpSync(join(src, d.name), join(dir, d.name), { recursive: true });
const built = buildAcademy(dir, ACADEMY_HINTS);
const { banks, problems } = quizBank({ dir, root, index: built.index, courses: built.courses, studio: built.studio });
const all = Object.values(banks).flatMap(b => b.qs.map(q => ({ ...q, course: b.slug })));

test('the academy and its question bank build without problems', () => {
  assert.deepEqual(built.problems, []);
  assert.deepEqual(problems, []);
});

test('every course has a bank, and every question is gradable', () => {
  for (const c of built.index.courses) assert.ok(banks[c.slug]?.qs.length >= 5, `${c.slug} has fewer than 5 questions`);
  for (const q of all) {
    const at = `${q.course} ${q.id}`;
    assert.ok(banks[q.course].lessons[q.l], `${at}: unknown lesson`);
    assert.ok(['mcq', 'multi', 'order', 'fill'].includes(q.t), `${at}: kind ${q.t}`);
    const right = q.t === 'mcq' ? q.answer : q.t === 'multi' ? q.answer : q.t === 'order' ? q.items.map((_, i) => i) : q.acc.find(a => a.s != null).s;
    assert.equal(grade(q, right), true, `${at}: its own answer does not grade as right`);
    if (q.t === 'mcq') assert.equal(grade(q, (q.answer + 1) % q.options.length), false, `${at}: a wrong option grades as right`);
    if (q.t === 'fill') assert.equal(grade(q, 'zzqx-not-it'), false, `${at}: nonsense grades as right`);
    assert.ok(!/\bundefined\b|\[\[/.test(q.q + (q.options || []).join('') + (q.items || []).join('') + q.why), `${at}: raw text in the question`);
  }
  assert.equal(new Set(all.map(q => q.course + q.id)).size, all.length, 'question ids are unique');
});

test('grading: multi needs the exact set, order the exact order, fill ignores case and spaces unless exact', () => {
  const multi = { t: 'multi', answer: [0, 2] }, order = { t: 'order', items: ['a', 'b', 'c'] };
  assert.equal(grade(multi, [2, 0]), true); assert.equal(grade(multi, [0]), false); assert.equal(grade(multi, [0, 1, 2]), false); assert.equal(grade(multi, []), false);
  assert.equal(grade(order, [0, 1, 2]), true); assert.equal(grade(order, [1, 0, 2]), false); assert.equal(grade(order, [0, 1]), false);
  const fill = { t: 'fill', acc: [{ s: 'Hello  World' }, { re: '^\\d+ms$', f: 'i' }] };
  assert.equal(grade(fill, '  hello world '), true); assert.equal(grade(fill, '250MS'), true); assert.equal(grade(fill, ''), false); assert.equal(grade(fill, 'hello'), false);
  assert.equal(grade({ t: 'fill', exact: true, acc: [{ s: 'return' }] }, 'Return'), false);
  assert.equal(grade({ t: 'fill', multiline: true, acc: [{ s: 'a\nb' }] }, 'a  \n  b\n'), true);
  assert.equal(grade({ t: 'mcq', answer: 1 }, null), false); assert.equal(grade({ t: 'mcq', answer: 1 }, '1'), false);
});

test('sampling: 20 distinct questions, spread across the chosen courses, only from covered lessons when asked', () => {
  const chosen = ['git', 'docker', 'mcp'].filter(s => banks[s]);
  const full = poolFor(banks, chosen, { scope: 'all' });
  assert.equal(full.length, chosen.reduce((n, s) => n + banks[s].qs.length, 0));
  const got = pickQuestions(full, 20, () => 0.5);
  assert.equal(got.length, Math.min(20, full.length)); assert.equal(new Set(got.map(q => q.course + q.id)).size, got.length);
  for (const s of chosen) assert.ok(got.some(q => q.course === s), `${s} is not represented`);
  const doneLesson = banks.git.qs[0].l;
  const covered = poolFor(banks, chosen, { scope: 'done', done: { [doneLesson]: 1 } });
  assert.ok(covered.length > 0 && covered.every(q => q.l === doneLesson));
  assert.deepEqual(poolFor(banks, chosen, { scope: 'done', done: {} }), []);
  assert.equal(pickQuestions(covered, 20, Math.random).length, covered.length, 'a small pool gives every question once');
  assert.deepEqual(poolFor(banks, ['nope'], { scope: 'all' }), []);
  // missed-only: just the questions you got wrong last time
  const missed = poolFor(banks, chosen, { scope: 'missed', missed: { ['git|' + banks.git.qs[1].id]: 1 } });
  assert.deepEqual(missed.map(q => q.id), [banks.git.qs[1].id]);
});

test('options are shuffled with their answer and whyNot, except when an option points at the others', () => {
  const q = { t: 'mcq', options: ['right', 'b', 'c', 'd'], answer: 0, whyNot: { 1: 'not b', 2: 'not c', 3: 'not d' } };
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const s = shuffleOptions(q);
    assert.equal(s.options[s.answer], 'right'); seen.add(s.answer);
    for (const [k, v] of Object.entries(s.whyNot)) assert.equal(v, 'not ' + s.options[k]);
    assert.equal(grade(s, s.answer), true);
  }
  assert.ok(seen.size > 1, 'the right answer moves');
  const m = shuffleOptions({ t: 'multi', options: ['a', 'b', 'c', 'd'], answer: [0, 2] }, () => 0);
  assert.deepEqual(m.answer.map(i => m.options[i]).sort(), ['a', 'c']);
  const fixed = { t: 'mcq', options: ['x', 'y', 'Both of the above'], answer: 2 };
  assert.equal(shuffleOptions(fixed), fixed);
  // across the whole bank, a 20-question quiz no longer hides the answer in option 1
  const pos = pickQuestions(all, all.length).filter(q => q.t === 'mcq').map(q => q.answer);
  assert.ok(pos.filter(a => a === 0).length / pos.length < 0.5, 'answers are spread over the options');
});
