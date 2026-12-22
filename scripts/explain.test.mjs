// The terminal's "click a line to explain it" (src/terminal/explain): every line the lessons' commands really print is explained.
// The corpus (scripts/explain/corpus/*.json) is captured from the simulators by scripts/explain/capture-*.mjs; re-run those when a
// simulator or a lesson changes. Each entry: { course, lesson?, prompt, cmd, out: [{ text, cls }] }.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { TOOLS, explain, md } from '../src/terminal/explain/index.js';
import { columns, isHeader, tableAt, bare } from '../src/terminal/explain/core.js';

const dir = new URL('./explain/corpus/', import.meta.url);
const corpus = readdirSync(dir).filter(f => f.endsWith('.json')).flatMap(f => JSON.parse(readFileSync(new URL(f, dir), 'utf8')).map(e => ({ ...e, file: f })));
const ONLY = (process.env.EXPLAIN_ONLY || '').split(',').filter(Boolean); // EXPLAIN_ONLY=kubernetes,docker checks just those courses
const mine = ONLY.length ? corpus.filter(e => ONLY.includes(e.course)) : corpus;

test('the engine: headers, columns, tables, prefixes', () => {
  assert.ok(isHeader('NAME    READY   STATUS    RESTARTS   AGE'));
  assert.ok(isHeader('CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES'));
  assert.ok(!isHeader('Error: something failed'));
  assert.ok(!isHeader('hello world'));
  assert.deepEqual(columns('a  b c   d').map(c => c.name), ['a', 'b c', 'd']);
  const out = [{ text: 'NAME    READY   STATUS             RESTARTS   AGE' }, { text: 'web-1   0/1     CrashLoopBackOff   4          2m' }];
  const t = tableAt(out, 1); assert.deepEqual(t.cells, ['web-1', '0/1', 'CrashLoopBackOff', '4', '2m']);
  const p = [{ text: ' id | name ' }, { text: '----+------' }, { text: '  1 | ada' }];
  assert.deepEqual(tableAt(p, 2).cells, ['1', 'ada']); assert.ok(tableAt(p, 0).header);
  const df = [{ text: 'Filesystem      Size  Used Avail Use% Mounted on' }, { text: '/dev/sda1        20G  5.1G   15G  26% /' }];
  assert.ok(tableAt(df, 1, [['Filesystem', 'Size']]));
  assert.equal(bare('sudo -E FOO=1 kubectl get pods'), 'kubectl get pods');
  assert.equal(md('`a<b>` **x**'), '<code>a&lt;b&gt;</code> <b>x</b>');
});

test('every tool is well formed, and no rule matches nonsense (no catch-alls)', () => {
  const junk = ['zq9 xxv 77 plimf', 'qqqq', '#### ~~~~ ####', 'lorem ipsum dolor sit amet'];
  for (const t of TOOLS) {
    assert.match(t.id, /^[a-z][a-z0-9-]*$/);
    for (const [re, text] of t.lines || []) {
      assert.ok(re instanceof RegExp && typeof text === 'string' && text.trim(), `${t.id}: ${re}`);
      for (const j of junk) assert.ok(!re.test(j), `${t.id}: ${re} matches nonsense "${j}"`);
    }
    for (const s of t.tables || []) {
      assert.ok(Array.isArray(s.head) && s.head.length && s.cols && typeof s.cols === 'object', `${t.id}: a table needs head and cols`);
      for (const h of s.head) assert.ok(s.cols[h], `${t.id}: column ${h} has no meaning`);
    }
    if (!t.any) for (const j of junk) assert.equal(explain({ cmd: t.id + ' x', prompt: '$ ', out: [{ text: j }], i: 0, col: -1 }), null, `${t.id} explains nonsense "${j}"`);
  }
});

test('every line the lessons print is explained', () => {
  assert.ok(corpus.length > 0, 'no corpus: run scripts/explain/capture-*.mjs');
  const miss = new Map(); let n = 0;
  for (const e of mine) e.out.forEach((o, i) => {
    if (!o.text.trim()) return; n++;
    let r; try { r = explain({ cmd: e.cmd, prompt: e.prompt || '$ ', out: e.out, i, col: -1 }); } catch (err) { r = null; o.err = err.message; }
    const ok = r && (r.body || r.rows?.some(x => x[2]));
    if (!ok) { const k = e.course + ' | ' + e.cmd.split(/\s+/).slice(0, 2).join(' '); if (!miss.has(k)) miss.set(k, []); miss.get(k).push(o.text.slice(0, 120)); }
    else if (r.rows) for (const [h, , m] of r.rows) if (!m) { const k = e.course + ' | column ' + h + ' of ' + e.cmd.split(/\s+/).slice(0, 3).join(' '); if (!miss.has(k)) miss.set(k, []); }
  });
  const report = [...miss].slice(0, 60).map(([k, v]) => `${k}\n      ${v.slice(0, 3).join('\n      ')}`).join('\n');
  assert.equal(miss.size, 0, `${miss.size} commands/columns with unexplained output (of ${n} lines):\n${report}`);
});
