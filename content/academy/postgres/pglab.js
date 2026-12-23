// Shared lab plumbing for the PostgreSQL course: a psql prompt on top of the simulator (pgsh.js), a log the goals read, and the
// setup SQL each lab runs before the learner arrives. scripts/postgres-vs-real.mjs replays PQL_SETUP plus every goal's solve lines
// against a real server (PQL_replay), so the lab output is checked, not just the simulator unit tests.

// SQL run before the learner arrives. A string runs in the learner's session; { s: 2, sql } runs in a second connection that stays open.
const PQL_ORDERS = [
  'CREATE TABLE customers (id int PRIMARY KEY, name text, country text);',
  "INSERT INTO customers SELECT g, 'cust' || g, CASE WHEN g % 5 = 0 THEN 'de' WHEN g % 5 = 1 THEN 'fr' ELSE 'us' END FROM generate_series(1, 500) g;",
  'CREATE TABLE orders (id int PRIMARY KEY, customer_id int, status text, total int);',
  "INSERT INTO orders SELECT g, g % 500 + 1, CASE WHEN g % 20 = 0 THEN 'refunded' WHEN g % 4 = 0 THEN 'pending' ELSE 'shipped' END, (g * 37) % 1000 FROM generate_series(1, 10000) g;",
  'VACUUM ANALYZE customers;',
  'VACUUM ANALYZE orders;'
];
const PQL_ACCOUNTS = ['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);', "INSERT INTO accounts VALUES (1, 'ada', 100), (2, 'bob', 50);"];
const PQL_SETUP = {
  'pg-heap': [],
  'pg-toast': [],
  'pg-vacuum': [],
  'pg-indexes': PQL_ORDERS,
  'pg-explain': PQL_ORDERS.concat(['CREATE INDEX ON orders (customer_id);']),
  'pg-locks': PQL_ACCOUNTS.concat([{ s: 2, sql: 'BEGIN;' }, { s: 2, sql: 'UPDATE accounts SET balance = balance - 10 WHERE id = 1;' }]),
  'pg-ops': ['CREATE TABLE orders (id int PRIMARY KEY, customer_id int, status text, total int);',
    "INSERT INTO orders SELECT g, g % 500 + 1, CASE WHEN g % 20 = 0 THEN 'refunded' WHEN g % 4 = 0 THEN 'pending' ELSE 'shipped' END, (g * 37) % 1000 FROM generate_series(1, 2000) g;",
    'CREATE EXTENSION pg_stat_statements;', 'SELECT pg_stat_statements_reset();']
};

// A fresh lab server for one lesson. The learner is connection 1; a second connection (pid 4102) exists only where the lab needs one.
function PQL_init(id) {
  const s = PQS_new({ xid: 748, db: 'lab', auto: 'cancel' });
  for (const st of PQL_SETUP[id] || []) {
    if (typeof st === 'string') PQS_run(s, st, 1);
    else { while (!s.sess[st.s]) PQS_connect(s, { auto: 'wait' }); PQS_run(s, st.sql, st.s); }
  }
  s.log = []; s.exit = 0; return s;
}
// Run one typed line; remember it so goals can ask "did the learner run X, and what did it print?".
function PQL_run(m, s) {
  const line = m[0].trim(), r = PQS_shell(s, line);
  const out = typeof r === 'string' ? r : r && r.err !== undefined ? (r.out ? r.out + '\n' : '') + r.err : '';
  s.log = (s.log || []).concat([{ line, ok: s.exit === 0, out }]).slice(-60);
  return r;
}
const PQL_ran = (s, re) => (s.log || []).some(e => e.ok && re.test(e.line));
const PQL_saw = (s, re) => (s.log || []).some(e => re.test(e.out));
const PQL_sawOk = (s, lineRe, outRe) => (s.log || []).some(e => e.ok && lineRe.test(e.line) && outRe.test(e.out));
// The commands every lab accepts: any SQL statement and any psql backslash command. Specific labs add nothing: help lists these.
const PQL_cmds = () => [
  { re: /^\\[\s\S]*$/, help: '\\d <table>  \\dt  \\di  \\x  \\timing', desc: 'a psql meta-command (backslash command)', run: PQL_run },
  { re: /^(SELECT|INSERT|UPDATE|DELETE|WITH|CREATE|ALTER|DROP|TRUNCATE|VACUUM|ANALYZE|ANALYSE|EXPLAIN|BEGIN|START|COMMIT|END|ROLLBACK|SET|RESET|SHOW|LOCK|CHECKPOINT|REPACK|SAVEPOINT|RELEASE|TABLE|VALUES)\b[\s\S]*$/i, help: 'any SQL statement; end it with a semicolon', desc: 'run SQL on the lab server', cont: true, run: PQL_run }
];
const PQL_cut = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
const PQL_T = (s, n) => s.tables[n] || null;
const PQL_kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n >= 1024 ? Math.round(n / 1024) + ' kB' : n + ' B';

// Every terminal lab as a real-server replay: setup, then each goal's solve lines in order.
function PQL_replay() {
  const out = {};
  for (const m of COURSE.modules) for (const l of m.lessons) {
    const card = l.cards.find(c => c.t === 'play' && c.kind === 'terminal'); if (!card || !PQL_SETUP[l.id]) continue;
    const steps = PQL_SETUP[l.id].map(st => typeof st === 'string' ? st : { s: 'b', sql: st.sql });
    for (const g of card.goals) for (const line of g.solve) { if (/pg_stat_user|VACUUM|pg_stat_statements/i.test(line) && !/^EXPLAIN/i.test(line)) steps.push('@sleep 1500'); steps.push(line); }
    out['lab-' + l.id] = steps;
  }
  return out;
}
