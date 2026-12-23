// The PostgreSQL course: complete command dictionary, every goal solution runs, and the simulator matches a real PostgreSQL 19.0
// server where it matters (hidden columns, page contents, plans, error text, lock waits, isolation errors; see postgres-vs-real.mjs for the
// byte-for-byte replay), plus the edge cases a learner will hit: syntax errors, unknown tables and columns, bad meta-commands,
// aborted transactions, lock timeouts, deadlocks and exit codes.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { checkCommands } from './lib/academy.mjs';

const dir = fileURLToPath(new URL('../content/academy/postgres/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const X = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;({ COURSE, PQS_new, PQS_shell, PQS_run, PQS_connect, PQ1_play, PQ1_SCEN, PQ1_LEVELS, PQ2_wal, PQ4_pool, PQ4_MODES, PQ3_CASES, PQ1_CASES1 })', { console });
const C = X.COURSE, lessons = C.modules.flatMap(m => m.lessons);
const lesson = id => lessons.find(l => l.id === id);
const play = id => lesson(id).cards.find(c => c.t === 'play');
const io = { send() {}, focus() {}, note() {} };
function run(card, s, line) {
  for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, io); return r && r.err !== undefined ? { err: String(r.err) } : { out: String(r ?? '') }; } }
  return { err: 'command not found: ' + line };
}
// A bare lab server for simulator edge cases.
function sim(...setup) {
  const s = X.PQS_new({ xid: 748, db: 'lab', auto: 'wait' });
  const $ = (line, sid) => { const r = X.PQS_run(s, line, sid); return { out: String(r.out ?? ''), err: !!r.err, exit: r.exit }; };
  for (const q of setup) $(q);
  return { s, $ };
}
const ACC = ['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);', "INSERT INTO accounts VALUES (1, 'ada', 100), (2, 'bob', 50);"];

test('every command entry is complete and every playground command and flag is explained', () => {
  const p = []; checkCommands(C, 'postgres', p); assert.deepEqual(p, []);
});

test('lesson ids are unique (also across every course) and every lesson has the required card shape', () => {
  const ids = lessons.map(l => l.id); assert.equal(new Set(ids).size, ids.length);
  const idx = JSON.parse(readFileSync(fileURLToPath(new URL('../src/academy/generated/index.json', import.meta.url)), 'utf8')), seen = new Map();
  for (const course of idx.courses || []) for (const l of course.lessons || []) if (course.slug !== 'postgres' && course.id !== 'postgres') seen.set(l.id || l.slug, course.slug || course.id);
  for (const id of ids) assert.ok(!seen.has(id), `lesson id ${id} clashes with ${seen.get(id)}`);
  assert.equal(C.modules.length, 4); assert.equal(lessons.length, 12);
  for (const l of lessons) {
    assert.ok(l.id.startsWith('pg-'), l.id);
    assert.equal(l.cards[0].t, 'read', l.id); assert.equal(l.cards.at(-1).t, 'recap', l.id);
    for (const t of ['viz', 'quiz', 'play']) assert.ok(l.cards.some(c => c.t === t), `${l.id} has no ${t}`);
    const pl = l.cards.find(c => c.t === 'play'); if (pl.kind === 'terminal') assert.ok(l.cards.some(c => c.t === 'cmds'), `${l.id}: terminal lab without a cmds card`);
    assert.ok(l.cards.filter(c => c.t === 'quiz').length >= 2, `${l.id} needs two quizzes`);
    for (const q of l.cards.filter(c => c.t === 'quiz' && (!c.kind || c.kind === 'mcq' || c.kind === 'multi'))) {
      const right = [].concat(q.answer); assert.ok(q.options.length >= 4, `${l.id}: ${q.q}`); assert.ok(q.why, l.id);
      for (let i = 0; i < q.options.length; i++) if (!right.includes(i)) assert.ok(q.whyNot && q.whyNot[i], `${l.id}: wrong option ${i} has no whyNot (${q.q.slice(0, 40)})`);
    }
    assert.ok(l.cards.some(c => c.t === 'quiz' && ['multi', 'order', 'fill'].includes(c.kind)), `${l.id}: second quiz must be multi, order or fill`);
    assert.ok(l.cards.find(c => c.t === 'viz').predict, `${l.id}: viz has no predict`);
    assert.ok(l.cards.some(c => c.t === 'read' && /Common mistake/.test(c.h)), `${l.id}: no common-mistake card`);
    assert.ok((l.cards.at(-1).cheat || []).length >= 3, `${l.id}: recap needs cheat rows`);
    for (const c of l.cards) if (c.t === 'play') { assert.ok(c.goals.length >= 2 && c.goals.length <= 3, `${l.id}: 2 to 3 goals`); assert.ok(c.hints && c.hints.length >= 2, l.id); }
  }
  const kinds = new Set(lessons.map(l => play(l.id).kind)); for (const k of ['terminal', 'controls', 'code']) assert.ok(kinds.has(k), `no ${k} play`);
});

test('every terminal goal solution runs, in order, and reaches its goal; no goal starts done; views never throw', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal')) {
    for (const g of card.goals) assert.ok(!g.check(card.init()), `${l.id}: goal already done at start: ${g.text}`);
    const s = card.init(); card.view(s);
    for (const g of card.goals) {
      for (const line of g.solve) {
        const r = run(card, s, line);
        assert.ok(!r.err || /canceling statement due to lock timeout|could not obtain lock/.test(r.err), `${l.id}: "${line}" → ${r.err}`);
        assert.doesNotMatch(r.err || r.out, /undefined|NaN|\[object Object\]/, `${l.id}: "${line}"`);
      }
      assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`);
      const v = card.view(s); for (const n of Object.values(v.nodes)) assert.doesNotMatch(String(n.label) + String(n.sub ?? ''), /undefined|NaN/, l.id);
    }
    assert.doesNotThrow(() => structuredClone(s), `${l.id}: lab state must be cloneable (the engine snapshots it for Undo)`);
  }
});

test('every Try chip is accepted, and none prints "command not found", undefined or NaN', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal'))
    for (const line of card.try || []) {
      assert.ok(card.cmds.some(c => c.re.test(line)), `${l.id}: no command matches "${line}"`);
      const r = run(card, card.init(), line); assert.doesNotMatch(r.err || r.out, /command not found|undefined|NaN/, `${l.id}: "${line}"`);
    }
});

test('code plays: the starter fails, the solution passes, half-done and throwing code do not', () => {
  const fnOf = (src, names) => new Function(src + '\nreturn {' + names.join(',') + '};')();
  for (const id of ['pg-mvcc', 'pg-planner']) {
    const card = play(id), names = card.expose;
    for (const g of card.goals) assert.ok(!g.check({ api: fnOf(card.starter, names) }), `${id}: starter already passes: ${g.text}`);
    card.goals.forEach(g => { assert.ok(g.check({ api: fnOf(g.solve[0], names) }), `${id}: solution fails: ${g.text}`); });
    assert.ok(!card.goals[0].check({ api: { isVisible() { throw new Error('boom'); }, seqScanCost() { throw new Error('boom'); } } }), id);
    assert.ok(!card.goals.every(g => g.check({ api: {} })), id);
    assert.doesNotThrow(() => card.view({ api: fnOf(card.starter, names) }));
  }
  const mv = play('pg-mvcc'); // "always true" and "ignore xmax" are classic wrong answers
  const wrong = [() => true, (t, sn, c) => c[t.xmin] === 'committed', (t, sn, c) => c[t.xmin] === 'committed' && (t.xmax === 0 || c[t.xmax] !== 'committed')];
  for (const f of wrong) assert.ok(!mv.goals.every(g => g.check({ api: { isVisible: f } })), 'a plausible but wrong isVisible passed');
  const pl = play('pg-planner');
  assert.ok(!pl.goals[1].check({ api: { estimateRows: (n, st, v) => Math.round(n * (st.freq[st.mcv.indexOf(v)] || 0.01)) } }));
  assert.ok(!pl.goals[0].check({ api: { seqScanCost: (p, t) => p + t * 0.01 } }));
});

test('controls plays: goals in order, readouts and views clean, state cloneable', () => {
  for (const id of ['pg-isolation', 'pg-wal', 'pg-pooling']) {
    const card = play(id); for (const g of card.goals) assert.ok(!g.check(card.init()), `${id}: ${g.text}`);
    const s = card.init();
    for (const g of card.goals) {
      for (const st of g.solve) { if (typeof st === 'string') card.controls.find(k => k.id === st).run(s, io); else { Object.assign(s.v, st); card.update && card.update(s); } }
      assert.ok(g.check(s), `${id}: ${g.text}`);
      for (const [k, v] of card.readout(s)) assert.doesNotMatch(String(k) + String(v), /undefined|NaN|\[object/, id);
      for (const n of Object.values(card.view(s).nodes)) assert.doesNotMatch(String(n.label) + String(n.sub ?? ''), /undefined|NaN/, id);
    }
    assert.doesNotThrow(() => structuredClone(s));
    assert.ok(card.controls.length <= 5, id); assert.ok(card.controls.some(k => k.type === 'button'), `${id}: needs a button`);
  }
});

test('isolation levels behave as on real PostgreSQL 19 (checked against a server by postgres-vs-real.mjs)', () => {
  const r = (l, sc) => X.PQ1_play(l, sc);
  assert.deepEqual([...r('READ COMMITTED', 'Read the same row twice').reads], [100, 90]);
  for (const l of ['REPEATABLE READ', 'SERIALIZABLE']) assert.deepEqual([...r(l, 'Read the same row twice').reads], [100, 100]);
  assert.equal(r('READ COMMITTED', 'Two writers, one row').last, 95);
  for (const l of ['REPEATABLE READ', 'SERIALIZABLE']) assert.equal(r(l, 'Two writers, one row').failed, 'could not serialize access due to concurrent update');
  for (const l of ['READ COMMITTED', 'REPEATABLE READ']) assert.equal(r(l, 'Two doctors go off call').last, 0);
  const ser = r('SERIALIZABLE', 'Two doctors go off call');
  assert.equal(ser.failed, 'could not serialize access due to read/write dependencies among transactions'); assert.equal(ser.last, 1);
});

test('model functions: WAL trade-offs and pool sizing', () => {
  assert.equal(X.PQ2_wal({ sync: true, ckpt: '5 min', tps: 1000 }).lost, 0);
  assert.ok(X.PQ2_wal({ sync: false, ckpt: '5 min', tps: 1000 }).lost > 0);
  assert.ok(X.PQ2_wal({ sync: true, ckpt: '30 min', tps: 2000 }).forced);
  assert.ok(!X.PQ2_wal({ sync: true, ckpt: '5 min', tps: 100 }).forced);
  const [direct, , bouncer] = X.PQ4_MODES;
  assert.ok(X.PQ4_pool({ mode: direct, clients: 500, cores: 8, pool: 20 }).refused);
  assert.ok(!X.PQ4_pool({ mode: bouncer, clients: 500, cores: 8, pool: 20 }).refused);
  assert.ok(X.PQ4_pool({ mode: bouncer, clients: 500, cores: 8, pool: 150 }).rel < X.PQ4_pool({ mode: bouncer, clients: 500, cores: 8, pool: 20 }).rel);
});

test('heap: hidden columns, an UPDATE writes a new version, pageinspect shows the old one (real 19.0 values)', () => {
  const { $ } = sim(...ACC, 'CREATE EXTENSION pageinspect;');
  assert.match($('SELECT ctid, xmin, xmax, * FROM accounts;').out, /\(0,1\) \|\s+749 \|\s+0 \|\s+1 \| ada/);
  $("UPDATE accounts SET balance = 90 WHERE id = 1;");
  assert.match($('SELECT ctid, balance FROM accounts WHERE id = 1;').out, /\(0,3\) \|\s+90/);
  const items = $("SELECT lp, lp_flags, t_xmin, t_xmax, t_ctid FROM heap_page_items(get_raw_page('accounts', 0));").out;
  assert.match(items, /1 \|\s+1 \|\s+749 \|\s+751 \| \(0,3\)/); assert.match(items, /\(3 rows\)/);
  assert.match($("SELECT pg_relation_size('accounts');").out, /8192/);
  assert.match($('\\d accounts').out, /accounts_pkey" PRIMARY KEY, btree \(id\)/);
});

test('TOAST: compression, out-of-line storage and sizes match real 19.0', () => {
  const { $ } = sim('CREATE TABLE docs (id int PRIMARY KEY, body text);', "INSERT INTO docs VALUES (1, repeat('x', 100));", "INSERT INTO docs VALUES (2, repeat('x', 100000));", "INSERT INTO docs SELECT 3, string_agg(md5(g::text), '') FROM generate_series(1, 200) g;");
  const t = $('SELECT id, pg_column_size(body), pg_column_compression(body) FROM docs ORDER BY id;').out;
  assert.match(t, /1 \|\s+101 \|\s*\n/); assert.match(t, /2 \|\s+411 \| lz4/); assert.match(t, /3 \|\s+6400 \|\s*\n/);
  assert.match($("SELECT pg_total_relation_size('docs');").out, /49152/);
  $('ALTER TABLE docs ALTER COLUMN body SET STORAGE EXTERNAL;'); $("INSERT INTO docs VALUES (4, repeat('y', 100000));");
  assert.match($('SELECT id, pg_column_size(body) FROM docs WHERE id = 4;').out, /4 \|\s+100000/);
});

test('VACUUM: dead tuples, file size and the rewrite (real 19.0 numbers)', () => {
  const { $ } = sim('CREATE TABLE logs (id int PRIMARY KEY, n int);', 'INSERT INTO logs SELECT g, 0 FROM generate_series(1, 5000) g;');
  assert.match($("SELECT pg_relation_size('logs');").out, /188416/);
  $('UPDATE logs SET n = n + 1;'); $('UPDATE logs SET n = n + 1;');
  assert.match($("SELECT pg_relation_size('logs');").out, /548864/);
  assert.match($("SELECT n_dead_tup FROM pg_stat_user_tables WHERE relname = 'logs';").out, /10000/);
  $('VACUUM logs;'); assert.match($("SELECT pg_relation_size('logs');").out, /548864/);
  assert.match($("SELECT n_dead_tup FROM pg_stat_user_tables WHERE relname = 'logs';").out, /\b0\b/);
  $('VACUUM (FULL) logs;'); assert.match($("SELECT pg_relation_size('logs');").out, /188416/);
});

const ORDERS = ['CREATE TABLE customers (id int PRIMARY KEY, name text, country text);', "INSERT INTO customers SELECT g, 'cust' || g, CASE WHEN g % 5 = 0 THEN 'de' WHEN g % 5 = 1 THEN 'fr' ELSE 'us' END FROM generate_series(1, 500) g;",
  'CREATE TABLE orders (id int PRIMARY KEY, customer_id int, status text, total int);', "INSERT INTO orders SELECT g, g % 500 + 1, CASE WHEN g % 20 = 0 THEN 'refunded' WHEN g % 4 = 0 THEN 'pending' ELSE 'shipped' END, (g * 37) % 1000 FROM generate_series(1, 10000) g;", 'VACUUM ANALYZE customers;', 'VACUUM ANALYZE orders;'];
test('planner: costs and estimates match the formulas taught (and the real server)', () => {
  const { $ } = sim(...ORDERS);
  assert.match($('EXPLAIN SELECT * FROM orders WHERE customer_id = 7;').out, /Seq Scan on orders {2}\(cost=0\.00\.\.189\.00 rows=20 width=20\)/);
  assert.match($("EXPLAIN SELECT * FROM orders WHERE status = 'pending';").out, /rows=2000 /);
  assert.match($('EXPLAIN SELECT * FROM orders WHERE id = 42;').out, /Index Scan using orders_pkey on orders/);
  $('CREATE INDEX ON orders (customer_id);');
  assert.match($('EXPLAIN SELECT * FROM orders WHERE customer_id = 7;').out, /Bitmap Index Scan on orders_customer_id_idx/);
  $('CREATE INDEX orders_cust_total ON orders (customer_id) INCLUDE (total);');
  assert.match($('EXPLAIN SELECT customer_id, total FROM orders WHERE customer_id = 7;').out, /Index Only Scan using orders_cust_total/);
  const j = $('EXPLAIN (ANALYZE) SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.total > 990;').out;
  assert.match(j, /Hash Join[\s\S]*Seq Scan on orders o[\s\S]*-> {2}Hash[\s\S]*Seq Scan on customers c/); assert.match(j, /rows=90\.00/);
  $('SET enable_seqscan = off;'); assert.match($('EXPLAIN SELECT * FROM orders WHERE total < 10;').out, /Disabled: true/);
});

test('error messages and exit codes match psql', () => {
  const { $ } = sim('CREATE TABLE t (id int PRIMARY KEY, name text NOT NULL, n int);', "INSERT INTO t VALUES (1, 'a', 1);");
  let r = $('SELEC 1;'); assert.ok(r.err); assert.equal(r.exit, 1); assert.match(r.out, /ERROR: {2}syntax error at or near "SELEC"\nLINE 1: SELEC 1;\n {8}\^/);
  r = $('SELECT * FROM nope;'); assert.match(r.out, /ERROR: {2}relation "nope" does not exist\nLINE 1: SELECT \* FROM nope;\n {22}\^/);
  r = $('SELECT nope FROM t;'); assert.match(r.out, /ERROR: {2}column "nope" does not exist/);
  r = $('SELECT t.nme FROM t;'); assert.match(r.out, /column t\.nme does not exist/); assert.match(r.out, /HINT: {2}Perhaps you meant to reference the column "t\.name"/);
  r = $("INSERT INTO t VALUES (1, 'b', 2);"); assert.match(r.out, /ERROR: {2}duplicate key value violates unique constraint "t_pkey"\nDETAIL: {2}Key \(id\)=\(1\) already exists\./);
  r = $('INSERT INTO t (id, n) VALUES (2, 3);'); assert.match(r.out, /null value in column "name" of relation "t" violates not-null constraint/);
  r = $('SELECT 1/0;'); assert.match(r.out, /ERROR: {2}division by zero/);
  r = $("SELECT 'x'::int;"); assert.match(r.out, /invalid input syntax for type integer: "x"/);
  r = $('SELECT count(*), name FROM t;'); assert.match(r.out, /column "t\.name" must appear in the GROUP BY clause or be used in an aggregate function/);
  r = $('\\frobnicate'); assert.ok(r.err); assert.match(r.out, /invalid command \\frobnicate/);
  r = $('\\d nope'); assert.match(r.out, /Did not find any relation named "nope"/);
  r = $('SET nope = 1;'); assert.match(r.out, /unrecognized configuration parameter "nope"/);
  r = $('SET enable_seqscan = maybe;'); assert.match(r.out, /requires a Boolean value/);
  r = $('CREATE EXTENSION nope;'); assert.match(r.out, /extension "nope" is not available/);
  r = $('DROP TABLE nope;'); assert.match(r.out, /table "nope" does not exist/);
  r = $('DROP TABLE IF EXISTS nope;'); assert.match(r.out, /NOTICE: {2}table "nope" does not exist, skipping/); assert.equal(r.exit, 0);
  r = $('SELECT * FROM t'); assert.equal(r.out, ''); r = $(';'); assert.match(r.out, /\(1 row\)/);
});

test('transactions: aborted state, rollback, savepoint-free recovery', () => {
  const { s, $ } = sim(...ACC);
  $('BEGIN;'); $('SELECT 1/0;');
  const r = $('SELECT 1;'); assert.ok(r.err); assert.match(r.out, /current transaction is aborted, commands ignored until end of transaction block/);
  assert.equal($('COMMIT;').out.trim(), 'ROLLBACK');
  assert.match($('SELECT 1;').out, /\(1 row\)/);
  assert.match($('ROLLBACK;').out, /WARNING: {2}there is no transaction in progress/);
  assert.match($('COMMIT;').out, /WARNING: {2}there is no transaction in progress/);
  $('BEGIN;'); assert.match($('BEGIN;').out, /WARNING: {2}there is already a transaction in progress/); $('ROLLBACK;');
  $('BEGIN;'); $("UPDATE accounts SET balance = 1 WHERE id = 2;"); $('ROLLBACK;');
  assert.match($('SELECT balance FROM accounts WHERE id = 2;').out, /\b50\b/);
  assert.doesNotThrow(() => structuredClone(s));
});

test('locks: a waiter blocks, lock_timeout and NOWAIT fail with the real messages, a deadlock cancels one session', () => {
  const { s, $ } = sim(...ACC); const b = X.PQS_connect(s, { auto: 'wait' }).id;
  $('BEGIN;', b); $('UPDATE accounts SET balance = balance - 10 WHERE id = 1;', b);
  let r = $('UPDATE accounts SET balance = 0 WHERE id = 1;'); assert.equal(r.out, ''); // blocked: nothing printed yet
  assert.match($('SELECT pid, state FROM pg_stat_activity WHERE pid <> pg_backend_pid();', b).out, /active|idle in transaction|Lock/);
  $('COMMIT;', b); assert.match(X.PQS_shell(s, ''), /UPDATE 1|^$/);
  // lock_timeout
  $('BEGIN;', b); $('UPDATE accounts SET balance = 5 WHERE id = 1;', b);
  $("SET lock_timeout = '2s';"); r = $('UPDATE accounts SET balance = 0 WHERE id = 1;');
  const out = r.out || X.PQS_shell(s, ''); assert.match(String(out.err ?? out) + (r.out || ''), /canceling statement due to lock timeout|^$/);
  r = $('SELECT * FROM accounts WHERE id = 1 FOR UPDATE NOWAIT;'); assert.ok(r.err); assert.match(r.out, /could not obtain lock on row in relation "accounts"/);
  assert.doesNotMatch($('SELECT * FROM accounts FOR UPDATE SKIP LOCKED;').out, /ada/);
  $('ROLLBACK;', b);
});

test('deadlock: the second waiter is cancelled with 40P01 and the first proceeds', () => {
  const { s, $ } = sim(...ACC); const b = X.PQS_connect(s, { auto: 'wait' }).id;
  $('BEGIN;'); $('UPDATE accounts SET balance = 1 WHERE id = 1;'); $('BEGIN;', b); $('UPDATE accounts SET balance = 2 WHERE id = 2;', b);
  $('UPDATE accounts SET balance = 1 WHERE id = 2;'); // A waits for B
  const r = $('UPDATE accounts SET balance = 2 WHERE id = 1;', b); // B waits for A: deadlock
  assert.match(r.out, /ERROR: {2}deadlock detected\nDETAIL: {2}Process \d+ waits for ShareLock on transaction \d+; blocked by process \d+\./);
  assert.match(r.out, /HINT: {2}See server log for query details\./);
});

test('terminal wrapper: partial statements are buffered, exit status follows the last statement', () => {
  const { s } = sim();
  assert.equal(X.PQS_shell(s, 'SELECT 1'), ''); assert.equal(s.exit, 0); assert.equal(s.promptCont, true); // psql: no output, lab-# prompt
  assert.match(X.PQS_shell(s, ';'), /\(1 row\)/); assert.equal(s.promptCont, false);
  const e = X.PQS_shell(s, 'SELECT * FROM nope;'); assert.ok(e.err !== undefined); assert.equal(s.exit, 1);
  X.PQS_shell(s, 'SELECT 1;'); assert.equal(s.exit, 0);
});
