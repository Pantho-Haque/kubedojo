/* eslint-disable */
// Generated from content/academy/postgres/ (glossary.js, pgsql.js, pgcore.js, pgstore.js, pgplan.js, pgquery.js, pgcmd.js, pgcat.js, pgsh.js, pglab.js, m1.js, m2.js, m3.js, m4.js, commands.js, course.js) by scripts/build-academy.mjs. Do not edit.
// Shared glossary for every PostgreSQL lesson file. Link terms in text with [[term]] or [[term|shown text]].
// Facts checked against PostgreSQL 19.0 (docker postgres:latest, December 2026) and postgresql.org/docs/19.
const GLOSSARY = {
  'heap': 'The main file of a table: a sequence of 8 kB pages holding row versions in no particular order. "Heap" is the name of the table storage format.',
  'page': 'A fixed 8 kB block, the unit PostgreSQL reads, writes and caches. A heap page has a 24-byte header, line pointers at the front, tuples at the back and free space between.',
  'tuple': 'One stored version of a row, with a 23-byte header (xmin, xmax, ctid, hint bits) followed by the column values. An UPDATE creates a new tuple; the old one remains until VACUUM.',
  'ctid': 'The physical address of a row version as (page number, line pointer number), for example (0,3). It changes when the row is updated or the table is rewritten.',
  'xmin': 'Hidden column: the id of the transaction that created this row version. A snapshot sees the version only if that transaction counts as committed for it.',
  'xmax': 'Hidden column: the id of the transaction that deleted, updated or locked this row version, or 0. A snapshot treats the version as gone only if that transaction counts as committed for it.',
  'hot update': 'Heap-only tuple update: an UPDATE that changes no indexed column and finds room on the same page. The new version is chained from the old one and the indexes are not touched.',
  'snapshot': 'The record of which transactions had committed when a query (or a transaction, at REPEATABLE READ) started: an upper bound xmax, and the list of transactions still running. It decides which tuple versions are visible.',
  'mvcc': 'Multi-version concurrency control: several versions of a row coexist, and each query sees the ones its snapshot allows. Readers never block writers, and writers never block readers.',
  'isolation level': 'How much one transaction sees of others\' concurrent work. PostgreSQL has READ COMMITTED (default; a snapshot per statement), REPEATABLE READ (one snapshot per transaction) and SERIALIZABLE (as if one at a time).',
  'toast': 'The Oversized-Attribute Storage Technique: values in a row larger than about 2 kB are compressed and, if still big, moved in chunks to a hidden TOAST table, leaving a small pointer in the row.',
  'wal': 'The write-ahead log: a sequential record of every change, flushed to disk before COMMIT returns. It makes commits durable, rebuilds pages after a crash, and feeds replicas and point-in-time recovery.',
  'checkpoint': 'The moment when all dirty pages in memory are written to the table files and a redo point is recorded, so crash recovery only has to replay WAL after it. Happens every checkpoint_timeout (5 min) or when WAL reaches the limit.',
  'vacuum': 'Maintenance that removes dead tuples nobody can see, makes their space reusable, updates the visibility map and freezes old rows. VACUUM FULL rewrites the table; plain VACUUM does not shrink the file.',
  'autovacuum': 'Background workers that run VACUUM and ANALYZE for you when enough rows have changed (by default 50 plus 20% of the table), and to prevent transaction id wraparound.',
  'bloat': 'Space in a table or index taken by dead tuples and free space that has not been reused, so scans read more pages than the data needs.',
  'wraparound': 'Transaction ids are 32-bit and compared in a circle. After about 2 billion transactions an unfrozen old row would look as if it were in the future, so vacuum freezes old rows, and PostgreSQL stops accepting writes if it falls too far behind.',
  'b-tree': 'The default index type: a balanced tree of sorted keys. A lookup walks root, internal and leaf pages (3 to 4 for millions of rows), then fetches the row from the heap by ctid.',
  'gin': 'Generalized Inverted Index: maps each element (a word, an array item, a JSON key) to the rows that contain it. The usual index for jsonb, arrays and full-text search.',
  'brin': 'Block Range Index: stores only the minimum and maximum of each range of pages. Tiny, and effective on huge tables whose column values follow the physical order (such as timestamps in an append-only table).',
  'planner': 'The part of PostgreSQL that turns a query into an execution plan: it generates candidate plans, estimates the cost of each from statistics, and picks the cheapest.',
  'statistics': 'What ANALYZE stores for the planner: row and page counts per table (pg_class) and per column the null fraction, distinct count, most common values and histogram (pg_stats).',
  'lock': 'A guard that makes conflicting operations take turns. Row locks serialise writers of a row; table locks (eight modes, from ACCESS SHARE to ACCESS EXCLUSIVE) protect against schema changes. Waiters queue in order.',
  'process': 'A running program of the operating system with its own memory. PostgreSQL starts one backend process per client connection.',
  'connection pool': 'A shared set of server connections lent to many clients, so the database sees few connections however many clients exist.',
  'pgbouncer': 'A lightweight connection pooler for PostgreSQL. In transaction mode it lends a server connection to a client for one transaction at a time, so session state does not persist.',
  'pg_stat_statements': 'An extension (loaded with shared_preload_libraries, then CREATE EXTENSION) that records calls, time and rows for every normalised statement, with constants replaced by $1, $2 ….',
  'streaming replication': 'A standby server connects to the primary and continuously replays its WAL, keeping a near-identical copy. pg_stat_replication on the primary shows each standby and its lag.'
};

;
// SQL front end of the PostgreSQL simulator: tokenizer, parser (a practical subset of SQL) and expression evaluator.
// Pure functions. Every top-level name starts with PQS_. Facts follow PostgreSQL 19.0, December 2026.

class PQS_Err extends Error {
  constructor(msg, o = {}) { super(msg); this.sqlstate = o.code || '42601'; this.pos = o.pos; this.detail = o.detail; this.hint = o.hint; this.ctx = o.ctx; this.sev = o.sev || 'ERROR'; }
}
const PQS_fail = (msg, code, pos, extra = {}) => { throw new PQS_Err(msg, Object.assign({ code, pos }, extra)); };

/* ---------- tokenizer ---------- */
const PQS_KW = new Set('select from where group by having order limit offset insert into values update set delete create table index unique on using include drop alter add column truncate begin start transaction commit rollback end abort explain analyze analyse verbose vacuum freeze full show reset lock in mode nowait skip locked for share key no and or not null is true false as join inner left right outer cross asc desc distinct case when then else like ilike between exists default primary references check constraint if cascade restrict returning extension checkpoint isolation level read committed repeated serializable uncommitted write only deferrable local session to storage all any only with returning generated always identity serial rename'.split(' '));
function PQS_lex(src) {
  const out = []; let i = 0; const n = src.length;
  while (i < n) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '-' && src[i + 1] === '-') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    const pos = i;
    if (c === "'") {
      let v = ''; i++;
      for (;;) { if (i >= n) PQS_fail('unterminated quoted string at or near "' + src.slice(pos) + '"', '42601', pos); if (src[i] === "'") { if (src[i + 1] === "'") { v += "'"; i += 2; continue; } i++; break; } v += src[i++]; }
      out.push({ t: 'str', v, pos, end: i }); continue;
    }
    if (c === '"') {
      let v = ''; i++;
      for (;;) { if (i >= n) PQS_fail('unterminated quoted identifier at or near "' + src.slice(pos) + '"', '42601', pos); if (src[i] === '"') { if (src[i + 1] === '"') { v += '"'; i += 2; continue; } i++; break; } v += src[i++]; }
      out.push({ t: 'id', v, q: true, pos, end: i }); continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let j = i; while (j < n && /[0-9]/.test(src[j])) j++;
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] || '')) { j++; while (j < n && /[0-9]/.test(src[j])) j++; } else if (src[j] === '.' && !/[A-Za-z_.]/.test(src[j + 1] || '')) j++;
      if (/[eE]/.test(src[j] || '') && /[0-9+-]/.test(src[j + 1] || '')) { j += 2; while (j < n && /[0-9]/.test(src[j])) j++; }
      out.push({ t: 'num', v: src.slice(i, j), pos, end: j }); i = j; continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i; while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
      const raw = src.slice(i, j), low = raw.toLowerCase();
      out.push({ t: 'id', v: low, raw, kw: PQS_KW.has(low), pos, end: j }); i = j; continue;
    }
    const two = src.slice(i, i + 2);
    if (['<>', '!=', '<=', '>=', '||', '::', '=>', '->'].includes(two)) { out.push({ t: 'op', v: two === '!=' ? '<>' : two, pos, end: i + 2 }); i += 2; continue; }
    if ('=<>+-*/%^(),.;:[]&|'.includes(c)) { out.push({ t: 'op', v: c, pos, end: i + 1 }); i++; continue; }
    PQS_fail('syntax error at or near "' + c + '"', '42601', pos);
  }
  return out;
}
// Splits psql input into statements the way psql does: at semicolons outside quotes and comments. Returns {stmts, rest}.
function PQS_split(text) {
  const stmts = []; let i = 0, start = 0; const n = text.length;
  while (i < n) {
    const c = text[i];
    if (c === "'") { i++; while (i < n && !(text[i] === "'" && text[i + 1] !== "'")) i += text[i] === "'" ? 2 : 1; i++; continue; }
    if (c === '"') { i++; while (i < n && text[i] !== '"') i++; i++; continue; }
    if (c === '-' && text[i + 1] === '-') { while (i < n && text[i] !== '\n') i++; continue; }
    if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === ';') { stmts.push(text.slice(start, i)); start = i + 1; }
    i++;
  }
  return { stmts, rest: text.slice(start) };
}
const PQS_blank = t => !PQS_lex(t).length;

/* ---------- parser ---------- */
class PQS_P {
  constructor(src) { this.src = src; this.t = PQS_lex(src); this.i = 0; }
  get cur() { return this.t[this.i]; }
  peek(k = 0) { return this.t[this.i + k]; }
  syn() { const c = this.cur; if (!c) PQS_fail('syntax error at end of input', '42601', this.src.length); PQS_fail('syntax error at or near "' + this.src.slice(c.pos, c.end) + '"', '42601', c.pos); }
  isKw(...w) { const c = this.cur; return !!c && c.t === 'id' && !c.q && w.includes(c.v); }
  isOp(...o) { const c = this.cur; return !!c && c.t === 'op' && o.includes(c.v); }
  kw(...w) { if (this.isKw(...w)) return this.t[this.i++].v; return null; }
  kws(...seq) { const save = this.i; for (const w of seq) if (!this.kw(w)) { this.i = save; return false; } return true; }
  expectKw(w) { if (!this.kw(w)) this.syn(); }
  op(o) { if (this.isOp(o)) { this.i++; return true; } return false; }
  expectOp(o) { if (!this.op(o)) this.syn(); }
  ident() { const c = this.cur; if (!c || c.t !== 'id') this.syn(); this.i++; return c.v; }
  ident2() { // an identifier that may not be a reserved word
    const c = this.cur; if (!c || c.t !== 'id') this.syn();
    if (!c.q && PQS_RESERVED.has(c.v)) this.syn();
    this.i++; return c.v;
  }
  name() { // possibly schema-qualified name; the schema is dropped
    let c = this.cur, p = c ? c.pos : 0; let v = this.ident2();
    while (this.isOp('.')) { this.i++; p = this.cur ? this.cur.pos : p; v = this.ident(); }
    return { v, pos: p };
  }
  end() { if (this.cur) this.syn(); }

  /* ----- expressions (precedence climbing) ----- */
  expr() { return this.or(); }
  or() { let a = this.and(); while (this.kw('or')) a = { k: 'or', a, b: this.and() }; return a; }
  and() { let a = this.not(); while (this.kw('and')) a = { k: 'and', a, b: this.not() }; return a; }
  not() { if (this.kw('not')) return { k: 'not', a: this.not() }; return this.cmp(); }
  cmp() {
    let a = this.add();
    for (;;) {
      const c = this.cur;
      if (!c) return a;
      if (c.t === 'op' && ['=', '<', '>', '<=', '>=', '<>'].includes(c.v)) { this.i++; a = { k: 'op', o: c.v, a, b: this.add(), pos: c.pos }; continue; }
      if (this.isKw('is')) {
        this.i++; const neg = !!this.kw('not');
        if (this.kw('null')) { a = { k: 'isnull', a, not: neg }; continue; }
        if (this.kw('true')) { a = { k: 'istf', a, v: true, not: neg }; continue; }
        if (this.kw('false')) { a = { k: 'istf', a, v: false, not: neg }; continue; }
        if (this.kw('distinct')) { this.expectKw('from'); a = { k: 'isdist', a, b: this.add(), not: neg }; continue; }
        this.syn();
      }
      const save = this.i; let neg = false;
      if (this.isKw('not') && this.peek(1) && ['in', 'like', 'ilike', 'between'].includes(this.peek(1).v)) { this.i++; neg = true; }
      if (this.kw('in')) {
        this.expectOp('('); const list = [this.expr()]; while (this.op(',')) list.push(this.expr()); this.expectOp(')');
        a = { k: 'in', a, list, not: neg }; continue;
      }
      if (this.isKw('like', 'ilike')) { const il = this.kw('like', 'ilike') === 'ilike'; a = { k: 'like', a, b: this.add(), not: neg, il, pos: c.pos }; continue; }
      if (this.kw('between')) { const lo = this.add(); this.expectKw('and'); const hi = this.add(); a = { k: 'between', a, lo, hi, not: neg }; continue; }
      this.i = save; return a;
    }
  }
  add() {
    let a = this.mul();
    while (this.isOp('+', '-', '||', '&', '|')) { const o = this.cur; this.i++; a = { k: 'op', o: o.v, a, b: this.mul(), pos: o.pos }; }
    return a;
  }
  mul() {
    let a = this.unary();
    while (this.isOp('*', '/', '%')) { const o = this.cur; this.i++; a = { k: 'op', o: o.v, a, b: this.unary(), pos: o.pos }; }
    return a;
  }
  unary() {
    if (this.isOp('-')) { const p = this.cur.pos; this.i++; const a = this.unary(); return a.k === 'num' ? { k: 'num', v: -a.v, pos: p } : { k: 'neg', a, pos: p }; }
    if (this.isOp('+')) { this.i++; return this.unary(); }
    return this.postfix();
  }
  postfix() {
    let a = this.primary();
    while (this.isOp('::')) { const p = this.cur.pos; this.i++; a = { k: 'cast', a, ty: this.typeName(), pos: p }; }
    return a;
  }
  typeName() {
    let v = this.ident(); while (this.isOp('.')) { this.i++; v = this.ident(); }
    if (v === 'double' && this.kw('precision')) v = 'float8';
    if (v === 'character' && this.cur && this.cur.v === 'varying') { this.i++; v = 'varchar'; }
    if (this.isOp('(')) { this.i++; while (!this.isOp(')') && this.cur) this.i++; this.expectOp(')'); }
    return v;
  }
  primary() {
    const c = this.cur; if (!c) this.syn();
    if (c.t === 'num') { this.i++; const v = Number(c.v); return { k: 'num', v, pos: c.pos, dec: /[.eE]/.test(c.v) }; }
    if (c.t === 'str') { this.i++; return { k: 'str', v: c.v, pos: c.pos }; }
    if (c.t === 'op' && c.v === '(') {
      this.i++; if (this.isKw('select')) PQS_fail('this lab simulator does not support subqueries', '0A000', c.pos, { hint: 'Rewrite the query with a JOIN or a literal.' });
      const e = this.expr(); this.expectOp(')'); return e;
    }
    if (c.t === 'op' && c.v === '*') { this.i++; return { k: 'star', pos: c.pos }; }
    if (c.t === 'id' && !c.q) {
      if (c.v === 'null') { this.i++; return { k: 'null' }; }
      if (c.v === 'true' || c.v === 'false') { this.i++; return { k: 'bool', v: c.v === 'true' }; }
      if (c.v === 'case') {
        this.i++; const whens = []; let els = null; let base = null;
        if (!this.isKw('when')) base = this.expr();
        while (this.kw('when')) { const w = this.expr(); this.expectKw('then'); whens.push([w, this.expr()]); }
        if (this.kw('else')) els = this.expr(); this.expectKw('end'); return { k: 'case', base, whens, els };
      }
      if (c.v === 'cast' && this.peek(1) && this.peek(1).v === '(') { this.i += 2; const a = this.expr(); this.expectKw('as'); const ty = this.typeName(); this.expectOp(')'); return { k: 'cast', a, ty, pos: c.pos }; }
      if (PQS_RESERVED.has(c.v) && !(this.peek(1) && this.peek(1).v === '(')) this.syn();
      this.i++;
      if (this.isOp('(')) { // function call
        this.i++; const args = []; let star = false, distinct = false;
        if (this.isOp('*')) { this.i++; star = true; } else if (!this.isOp(')')) { if (this.kw('distinct')) distinct = true; args.push(this.expr()); while (this.op(',')) args.push(this.expr()); }
        this.expectOp(')'); return { k: 'fn', n: c.v, args, star, distinct, pos: c.pos };
      }
      if (this.isOp('.')) {
        this.i++; if (this.isOp('*')) { this.i++; return { k: 'star', t: c.v, pos: c.pos }; }
        const col = this.ident(); return { k: 'col', t: c.v, n: col, pos: c.pos };
      }
      return { k: 'col', n: c.v, pos: c.pos };
    }
    this.syn();
  }
}
const PQS_RESERVED = new Set('select from where group by having order limit offset insert into values update set delete create table index on using drop alter add truncate and or not null is true false as join inner left right outer cross asc desc distinct case when then else end like ilike between in for primary references check constraint default to with all any only union except intersect returning'.split(' '));

/* ---------- statements ---------- */
function PQS_parse(src) {
  const p = new PQS_P(src); if (!p.cur) return null;
  const c = p.cur; if (c.t !== 'id') p.syn();
  const first = c.v; let st;
  switch (first) {
    case 'select': st = PQS_selectStmt(p); break;
    case 'with': PQS_fail('this lab simulator does not support WITH queries', '0A000', c.pos); break;
    case 'insert': st = PQS_insert(p); break;
    case 'update': st = PQS_update(p); break;
    case 'delete': st = PQS_delete(p); break;
    case 'create': st = PQS_create(p); break;
    case 'drop': st = PQS_drop(p); break;
    case 'alter': st = PQS_alter(p); break;
    case 'truncate': { p.i++; p.kw('table'); const t = p.name(); st = { k: 'truncate', table: t.v, pos: t.pos }; break; }
    case 'begin': case 'start': { p.i++; p.kw('transaction'); st = { k: 'begin', iso: PQS_txModes(p) }; break; }
    case 'commit': case 'end': p.i++; p.kw('transaction'); st = { k: 'commit' }; break;
    case 'rollback': case 'abort': p.i++; p.kw('transaction'); st = { k: 'rollback' }; break;
    case 'explain': st = PQS_explainStmt(p); break;
    case 'analyze': case 'analyse': { p.i++; p.kw('verbose'); const t = p.cur ? p.name() : null; st = { k: 'analyze', table: t && t.v, pos: t && t.pos }; break; }
    case 'vacuum': st = PQS_vacuum(p); break;
    case 'show': { p.i++; let n = p.ident(); while (p.op('.')) n += '.' + p.ident(); st = { k: 'show', name: n }; break; }
    case 'set': st = PQS_set(p); break;
    case 'reset': { p.i++; let n = p.ident(); while (p.op('.')) n += '.' + p.ident(); st = { k: 'reset', name: n }; break; }
    case 'lock': st = PQS_lock(p); break;
    case 'checkpoint': p.i++; st = { k: 'checkpoint' }; break;
    case 'repack': { p.i++; if (p.op('(')) { while (p.cur && !p.isOp(')')) p.i++; p.expectOp(')'); } const t = p.cur ? p.name() : null; st = { k: 'repack', table: t && t.v, pos: t && t.pos }; break; }
    default: p.syn();
  }
  p.op(';'); p.end(); st.src = src; return st;
}
function PQS_txModes(p) {
  let iso = null;
  while (p.cur && !p.isOp(';')) {
    if (p.kw('isolation')) { p.expectKw('level'); if (p.kws('read', 'committed')) iso = 'read committed'; else if (p.kws('read', 'uncommitted')) iso = 'read uncommitted'; else if (p.kws('repeatable', 'read')) iso = 'repeatable read'; else if (p.kw('serializable')) iso = 'serializable'; else p.syn(); }
    else if (p.kws('read', 'only') || p.kws('read', 'write') || p.kw('deferrable') || p.kws('not', 'deferrable')) { /* accepted, ignored */ }
    else p.syn();
    p.op(',');
  }
  return iso;
}
function PQS_set(p) {
  p.i++; let local = false; if (p.kw('local')) local = true; else p.kw('session');
  if (p.kw('transaction')) { p.expectKw('isolation'); p.expectKw('level'); let iso; if (p.kws('read', 'committed')) iso = 'read committed'; else if (p.kws('repeatable', 'read')) iso = 'repeatable read'; else if (p.kw('serializable')) iso = 'serializable'; else if (p.kws('read', 'uncommitted')) iso = 'read uncommitted'; else p.syn(); return { k: 'settx', iso }; }
  let n = p.ident(); while (p.op('.')) n += '.' + p.ident();
  if (!p.op('=') && !p.kw('to')) p.syn();
  let v; const c = p.cur; if (!c) p.syn();
  if (c.t === 'str') { v = c.v; p.i++; } else if (c.t === 'num') { v = c.v; p.i++; if (p.cur && p.cur.t === 'id' && !p.isOp(';')) { v += p.cur.raw || p.cur.v; p.i++; } } else if (c.t === 'id') { v = c.v; p.i++; } else p.syn();
  return { k: 'set', name: n, value: v, local, vpos: c.pos };
}
function PQS_lock(p) {
  p.i++; p.kw('table'); const t = p.name(); let mode = 'access exclusive', nowait = false;
  if (p.kw('in')) {
    const modes = [['access', 'share'], ['row', 'share'], ['row', 'exclusive'], ['share', 'update', 'exclusive'], ['share', 'row', 'exclusive'], ['share'], ['exclusive'], ['access', 'exclusive']];
    const m = modes.find(ws => p.kws(...ws)); if (!m) p.syn(); mode = m.join(' '); p.expectKw('mode');
  }
  if (p.kw('nowait')) nowait = true;
  return { k: 'lock', table: t.v, pos: t.pos, mode, nowait };
}
function PQS_vacuum(p) {
  p.i++; const o = { full: false, freeze: false, analyze: false, verbose: false };
  if (p.op('(')) { do { const w = p.ident(); if (!['full', 'freeze', 'analyze', 'analyse', 'verbose', 'index_cleanup', 'truncate', 'parallel', 'skip_locked', 'disable_page_skipping'].includes(w)) PQS_fail('unrecognized VACUUM option "' + w + '"', '42601', p.t[p.i - 1].pos); if (w === 'analyse') o.analyze = true; else o[w] = true; if (p.cur && !p.isOp(',') && !p.isOp(')')) p.i++; } while (p.op(',')); p.expectOp(')'); }
  else while (p.isKw('full', 'freeze', 'analyze', 'verbose')) o[p.kw('full', 'freeze', 'analyze', 'verbose')] = true;
  const t = p.cur ? p.name() : null; return { k: 'vacuum', o, table: t && t.v, pos: t && t.pos };
}
function PQS_explainStmt(p) {
  p.i++; const o = { analyze: false, buffers: null, verbose: false, costs: true, timing: true, summary: null, settings: false, wal: false, format: 'text' };
  if (p.op('(')) {
    do {
      const w = p.ident(); let val = true; const c = p.cur;
      if (c && !p.isOp(',') && !p.isOp(')')) { p.i++; val = ['on', 'true', '1'].includes(c.v) ? true : ['off', 'false', '0'].includes(c.v) ? false : c.v; }
      if (['analyze', 'analyse'].includes(w)) o.analyze = val; else if (['buffers', 'verbose', 'costs', 'timing', 'summary', 'settings', 'wal'].includes(w)) o[w] = val; else if (w === 'format') o.format = val;
      else PQS_fail('unrecognized EXPLAIN option "' + w + '"', '42601', p.t[p.i - 1].pos);
    } while (p.op(','));
    p.expectOp(')');
  } else { while (p.isKw('analyze', 'analyse', 'verbose')) { const w = p.kw('analyze', 'analyse', 'verbose'); if (w === 'verbose') o.verbose = true; else o.analyze = true; } }
  if (!p.cur) p.syn();
  const inner = p.isKw('select') ? PQS_selectStmt(p) : p.isKw('update') ? PQS_update(p) : p.isKw('delete') ? PQS_delete(p) : p.isKw('insert') ? PQS_insert(p) : (p.syn());
  return { k: 'explain', o, inner };
}
function PQS_tableRef(p) {
  if (p.isOp('(')) PQS_fail('this lab simulator does not support subqueries in FROM', '0A000', p.cur.pos);
  const t = p.name(); let fn = null;
  if (p.isOp('(')) { p.i++; const args = []; if (!p.isOp(')')) { args.push(p.expr()); while (p.op(',')) args.push(p.expr()); } p.expectOp(')'); fn = { n: t.v, args }; }
  let alias = null; if (p.kw('as')) alias = p.ident(); else if (p.cur && p.cur.t === 'id' && (p.cur.q || !PQS_RESERVED.has(p.cur.v)) && !p.isKw('on', 'using', 'join', 'inner', 'left', 'cross', 'right', 'natural', 'full', 'for', 'where', 'group', 'order', 'limit', 'offset', 'having')) alias = p.ident();
  return { name: t.v, pos: t.pos, alias: alias || t.v, fn };
}
function PQS_selectStmt(p) {
  p.expectKw('select'); const st = { k: 'select', distinct: false, items: [], from: [], where: null, group: null, having: null, order: [], limit: null, offset: null, lock: null };
  if (p.kw('distinct')) st.distinct = true; else p.kw('all');
  for (;;) {
    const e = p.expr(); let alias = null, apos = null;
    if (p.kw('as')) { apos = p.cur && p.cur.pos; alias = p.ident(); } else if (p.cur && p.cur.t === 'id' && (p.cur.q || !PQS_RESERVED.has(p.cur.v)) && !p.isKw('from', 'where', 'group', 'order', 'limit', 'offset', 'for', 'having')) alias = p.ident();
    st.items.push({ e, alias }); if (!p.op(',')) break;
  }
  if (p.kw('from')) {
    st.from.push(PQS_tableRef(p));
    for (;;) {
      if (p.op(',')) { st.from.push(PQS_tableRef(p)); continue; }
      let kind = null;
      if (p.kws('inner', 'join') || p.kw('join')) kind = 'inner';
      else if (p.kw('left')) { p.kw('outer'); p.expectKw('join'); kind = 'left'; }
      else if (p.kws('cross', 'join')) kind = 'cross';
      if (!kind) break;
      const tr = PQS_tableRef(p); tr.join = kind;
      if (kind !== 'cross') { if (p.kw('on')) tr.on = p.expr(); else p.syn(); }
      st.from.push(tr);
    }
  }
  if (p.kw('where')) st.where = p.expr();
  if (p.kws('group', 'by')) { st.group = [p.expr()]; while (p.op(',')) st.group.push(p.expr()); }
  if (p.kw('having')) st.having = p.expr();
  if (p.kws('order', 'by')) { do { const e = p.expr(); let dir = 'asc'; if (p.kw('desc')) dir = 'desc'; else p.kw('asc'); let nulls = null; if (p.kw('nulls')) nulls = p.ident(); st.order.push({ e, dir, nulls }); } while (p.op(',')); }
  for (;;) {
    if (p.kw('limit')) { st.limit = p.isKw('all') ? (p.i++, null) : p.expr(); continue; }
    if (p.kw('offset')) { st.offset = p.expr(); continue; }
    if (p.isKw('for')) {
      p.i++; const m = ['update', 'no key update', 'share', 'key share'].find(w => p.kws(...w.split(' '))); if (!m) p.syn();
      let wait = 'wait'; if (p.kw('nowait')) wait = 'nowait'; else if (p.kws('skip', 'locked')) wait = 'skip';
      st.lock = { mode: m, wait }; continue;
    }
    break;
  }
  return st;
}
function PQS_insert(p) {
  p.i++; p.expectKw('into'); const t = p.name(); const st = { k: 'insert', table: t.v, pos: t.pos, cols: null, rows: null, sel: null, returning: null };
  if (p.isOp('(') && p.peek(1) && p.peek(1).t === 'id' && !(p.peek(1).v === 'select')) { p.i++; st.cols = []; do { const c = p.cur; st.cols.push({ n: p.ident(), pos: c.pos }); } while (p.op(',')); p.expectOp(')'); }
  if (p.kw('values')) { st.rows = []; do { p.expectOp('('); const r = [p.expr()]; while (p.op(',')) r.push(p.expr()); p.expectOp(')'); st.rows.push(r); } while (p.op(',')); }
  else if (p.isKw('select')) st.sel = PQS_selectStmt(p);
  else if (p.kws('default', 'values')) st.rows = [[]];
  else p.syn();
  if (p.kw('returning')) st.returning = PQS_returning(p);
  return st;
}
function PQS_returning(p) { const items = []; do { const e = p.expr(); let alias = null; if (p.kw('as')) alias = p.ident(); items.push({ e, alias }); } while (p.op(',')); return items; }
function PQS_update(p) {
  p.i++; const t = p.name(); const st = { k: 'update', table: t.v, pos: t.pos, alias: t.v, sets: [], where: null, returning: null };
  if (p.cur && !p.isKw('set')) st.alias = p.ident();
  p.expectKw('set');
  do { const c = p.cur; const n = p.ident(); p.expectOp('='); st.sets.push({ n, pos: c.pos, e: p.expr() }); } while (p.op(','));
  if (p.kw('where')) st.where = p.expr(); if (p.kw('returning')) st.returning = PQS_returning(p); return st;
}
function PQS_delete(p) {
  p.i++; p.expectKw('from'); const t = p.name(); const st = { k: 'delete', table: t.v, pos: t.pos, alias: t.v, where: null, returning: null };
  if (p.cur && !p.isKw('where', 'returning')) st.alias = p.ident();
  if (p.kw('where')) st.where = p.expr(); if (p.kw('returning')) st.returning = PQS_returning(p); return st;
}
function PQS_colDef(p) {
  const c = p.cur; const n = p.ident2(); const ty = PQS_colType(p); const d = { n, pos: c.pos, ty: ty.ty, len: ty.len, nn: false, pk: false, uniq: false, def: null, ser: ty.ser };
  for (;;) {
    if (p.kws('not', 'null')) d.nn = true; else if (p.kw('null')) { /* nullable */ }
    else if (p.kws('primary', 'key')) { d.pk = true; d.nn = true; }
    else if (p.kw('unique')) d.uniq = true;
    else if (p.kw('default')) d.def = p.postfix2();
    else if (p.kws('generated', 'always', 'as', 'identity') || p.kws('generated', 'by', 'default', 'as', 'identity')) { d.ser = true; d.nn = true; d.ident = true; }
    else if (p.kw('references')) PQS_fail('this lab simulator does not support foreign keys', '0A000', p.t[p.i - 1].pos);
    else break;
  }
  return d;
}
PQS_P.prototype.postfix2 = function () { return this.add(); };
function PQS_colType(p) {
  let v = p.ident(), len = null, ser = false;
  if (v === 'double') { p.expectKw('precision'); v = 'float8'; }
  if (v === 'character') { if (p.cur && p.cur.v === 'varying') { p.i++; v = 'varchar'; } else v = 'bpchar'; }
  if (p.isOp('(')) { p.i++; len = Number(p.cur.v); while (!p.isOp(')') && p.cur) p.i++; p.expectOp(')'); }
  const alias = { int: 'int4', integer: 'int4', int4: 'int4', bigint: 'int8', int8: 'int8', smallint: 'int2', int2: 'int2', text: 'text', varchar: 'varchar', boolean: 'bool', bool: 'bool', numeric: 'numeric', decimal: 'numeric', float8: 'float8', real: 'float4', float4: 'float4', serial: 'int4', bigserial: 'int8' };
  if (v === 'serial' || v === 'bigserial') ser = true;
  if (!alias[v]) PQS_fail('type "' + v + '" does not exist', '42704', p.t[p.i - 1].pos);
  return { ty: alias[v], len, ser };
}
function PQS_create(p) {
  p.i++;
  if (p.kw('table')) {
    let ine = false; if (p.kws('if', 'not', 'exists')) ine = true;
    const t = p.name(); const st = { k: 'createtable', table: t.v, pos: t.pos, cols: [], pk: null, uniq: [], ine };
    p.expectOp('(');
    do {
      if (p.kws('primary', 'key')) { p.expectOp('('); st.pk = [p.ident()]; while (p.op(',')) st.pk.push(p.ident()); p.expectOp(')'); }
      else if (p.kw('unique')) { p.expectOp('('); const u = [p.ident()]; while (p.op(',')) u.push(p.ident()); p.expectOp(')'); st.uniq.push(u); }
      else st.cols.push(PQS_colDef(p));
    } while (p.op(','));
    p.expectOp(')');
    if (p.kw('with')) { p.expectOp('('); st.opts = {}; do { const k = p.ident(); p.expectOp('='); st.opts[k] = p.cur.v; p.i++; } while (p.op(',')); p.expectOp(')'); }
    return st;
  }
  let uniq = false; if (p.kw('unique')) uniq = true;
  if (p.kw('index')) {
    p.kw('concurrently'); let ine = false; if (p.kws('if', 'not', 'exists')) ine = true;
    let name = null; if (!p.isKw('on')) name = p.ident2();
    p.expectKw('on'); const t = p.name(); let method = 'btree'; if (p.kw('using')) method = p.ident();
    p.expectOp('('); const cols = []; do { const cp = p.cur; let e; if (p.cur && p.cur.v === '(') { p.i++; e = p.expr(); p.expectOp(')'); } else e = p.expr(); let opc = null, dir = null; if (p.cur && p.cur.t === 'id' && !p.isKw('asc', 'desc', 'nulls') && !p.isOp(',')) opc = p.ident(); if (p.kw('desc')) dir = 'desc'; else p.kw('asc'); cols.push({ e, dir, opc, pos: cp.pos }); } while (p.op(',')); p.expectOp(')');
    const st = { k: 'createindex', name, table: t.v, pos: t.pos, uniq, method, cols, include: [], where: null, ine };
    if (p.kw('include')) { p.expectOp('('); do st.include.push(p.ident()); while (p.op(',')); p.expectOp(')'); }
    if (p.kw('with')) { p.expectOp('('); do { p.ident(); p.expectOp('='); p.i++; } while (p.op(',')); p.expectOp(')'); }
    if (p.kw('where')) { st.where = p.expr(); st.wherePos = true; }
    return st;
  }
  if (uniq) p.syn();
  if (p.kw('extension')) { let ine = false; if (p.kws('if', 'not', 'exists')) ine = true; const c = p.cur; const n = p.ident(); return { k: 'createext', name: n, pos: c.pos, ine }; }
  p.syn();
}
function PQS_drop(p) {
  p.i++; const kind = p.kw('table', 'index', 'extension'); if (!kind) p.syn();
  let ie = false; if (p.kws('if', 'exists')) ie = true;
  const t = p.name(); p.kw('cascade'); p.kw('restrict'); return { k: 'drop', kind, name: t.v, pos: t.pos, ie };
}
function PQS_alter(p) {
  p.i++; p.expectKw('table'); const t = p.name(); const st = { k: 'altertable', table: t.v, pos: t.pos };
  if (p.kw('add')) { p.kw('column'); st.add = PQS_colDef(p); }
  else if (p.kw('alter')) { p.kw('column'); const c = p.cur; st.col = { n: p.ident(), pos: c.pos }; p.expectKw('set'); p.expectKw('storage'); st.storage = p.ident(); }
  else if (p.kw('set')) { p.expectOp('('); st.opts = {}; do { const k = p.ident(); p.expectOp('='); st.opts[k] = p.cur.v; p.i++; } while (p.op(',')); p.expectOp(')'); }
  else if (p.kw('rename')) { p.expectKw('to'); st.rename = p.ident(); }
  else p.syn();
  return st;
}

;
// Core of the PostgreSQL simulator: types, value formatting, the expression compiler and the built-in scalar functions.
// Pure functions; state lives in the object `s` made by PQS_new (pgstore.js). Every top-level name starts with PQS_.

/* ---------- types ---------- */
const PQS_TYNAME = { int2: 'smallint', int4: 'integer', int8: 'bigint', float4: 'real', float8: 'double precision', numeric: 'numeric', text: 'text', varchar: 'character varying', bpchar: 'character', bool: 'boolean', name: 'name', tid: 'tid', xid: 'xid', oid: 'oid', regclass: 'regclass', pg_lsn: 'pg_lsn', unknown: 'unknown', void: 'void', _text: 'text[]', _float4: 'real[]', _int4: 'integer[]', _int2: 'smallint[]', _name: 'name[]', _oid: 'oid[]', _xid: 'xid[]', record: 'record', interval: 'interval', timestamptz: 'timestamp with time zone' };
const PQS_RANK = { int2: 1, int4: 2, int8: 3, numeric: 4, float4: 5, float8: 6 };
const PQS_NUM = new Set(['int2', 'int4', 'int8', 'float4', 'float8', 'numeric']);
const PQS_RIGHT = new Set(['int2', 'int4', 'int8', 'float4', 'float8', 'numeric', 'oid', 'xid']); // psql right-aligns these
// UTF-8 length of a string in bytes
function PQS_blen(str) { let n = 0; for (const ch of String(str)) { const c = ch.codePointAt(0); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; } return n; }
const PQS_isInt = t => t === 'int2' || t === 'int4' || t === 'int8';
const PQS_isText = t => t === 'text' || t === 'varchar' || t === 'bpchar' || t === 'name' || t === 'unknown';
const PQS_tn = t => PQS_TYNAME[t] || t;
function PQS_f4(x) { // shortest decimal that survives a round trip through float4, as PostgreSQL prints it
  if (!isFinite(x)) return Number.isNaN(x) ? 'NaN' : x > 0 ? 'Infinity' : '-Infinity';
  if (x === 0) return Object.is(x, -0) ? '-0' : '0';
  for (let p = 1; p <= 9; p++) { const t = x.toPrecision(p); if (Math.fround(Number(t)) === x) return PQS_numstr(Number(t)); }
  return String(x);
}
function PQS_numstr(x) {
  if (!isFinite(x)) return Number.isNaN(x) ? 'NaN' : x > 0 ? 'Infinity' : '-Infinity';
  let t = String(x);
  if (/e/.test(t)) t = t.replace(/e([+-])(\d)$/, 'e$10$2');
  return t;
}
// Text form of a value, as psql prints it.
function PQS_fmt(v, ty) {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v) && ty === 'tid') return '(' + v[0] + ',' + v[1] + ')';
  if (Array.isArray(v)) { const el = ty.replace(/^_/, ''); return '{' + v.map(x => x === null ? 'NULL' : PQS_arrq(PQS_fmt(x, el), el)).join(',') + '}'; }
  switch (ty) {
    case 'bool': return v ? 't' : 'f';
    case 'float4': return PQS_f4(v);
    case 'float8': return PQS_numstr(v);
    case 'pg_lsn': return PQS_lsn(v);
    case 'regclass': return PQS_CURS ? PQS_relName(PQS_CURS, v) : String(v);
    default: return String(v);
  }
}
const PQS_arrq = (t, el) => PQS_isText(el) && (t === '' || /[\s,{}"\\]/.test(t) || /^null$/i.test(t)) ? '"' + t.replace(/(["\\])/g, '\\$1') + '"' : t;
const PQS_lsn = n => Math.floor(n / 4294967296).toString(16).toUpperCase() + '/' + (n % 4294967296).toString(16).toUpperCase();
const PQS_parseLsn = t => { const m = /^([0-9A-Fa-f]+)\/([0-9A-Fa-f]+)$/.exec(t); return m ? parseInt(m[1], 16) * 4294967296 + parseInt(m[2], 16) : null; };
// Literal as deparsed by EXPLAIN and \d: 'x'::text, 42
const PQS_lit = (v, ty) => v === null ? 'NULL::' + PQS_tn(ty) : PQS_isText(ty) ? "'" + String(v).replace(/'/g, "''") + "'::" + (ty === 'unknown' ? 'text' : ty) : ty === 'bool' ? (v ? 'true' : 'false') : PQS_fmt(v, ty);

let PQS_CURS = null; // the database being printed (regclass values print as relation names)
/* ---------- errors ---------- */
const PQS_E = (msg, code, pos, extra) => PQS_fail(msg, code, pos, extra || {});
const PQS_NOTDIST = { SQLSTATE: 0 };

/* ---------- casts and coercion ---------- */
function PQS_cast(v, from, to, pos) {
  if (v === null) return null;
  if (from === to) return v;
  if (to === 'text' || to === 'varchar' || to === 'name' || to === 'bpchar') return PQS_fmt(v, from);
  if (to === 'regclass') return v;
  if (PQS_isText(from)) {
    const t = String(v).trim();
    if (PQS_isInt(to)) { if (!/^[+-]?\d+$/.test(t)) PQS_E('invalid input syntax for type ' + PQS_tn(to) + ': "' + v + '"', '22P02', pos); return PQS_range(Number(t), to, pos); }
    if (to === 'float8' || to === 'float4' || to === 'numeric') { if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) PQS_E('invalid input syntax for type ' + PQS_tn(to) + ': "' + v + '"', '22P02', pos); return to === 'float4' ? Math.fround(Number(t)) : Number(t); }
    if (to === 'bool') { const l = t.toLowerCase(); if (['t', 'true', 'yes', 'on', '1', 'y'].includes(l)) return true; if (['f', 'false', 'no', 'off', '0', 'n'].includes(l)) return false; PQS_E('invalid input syntax for type boolean: "' + v + '"', '22P02', pos); }
    if (to === 'pg_lsn') { const n = PQS_parseLsn(t); if (n === null) PQS_E('invalid input syntax for type pg_lsn: "' + v + '"', '22P02', pos); return n; }
    if (to === 'oid' || to === 'xid') return Number(t);
  }
  if (PQS_NUM.has(from) && PQS_NUM.has(to)) {
    if (PQS_isInt(to)) return PQS_range(PQS_isInt(from) ? v : Math.round(v), to, pos);
    return to === 'float4' ? Math.fround(v) : v;
  }
  if (from === 'bool' && PQS_isInt(to)) return v ? 1 : 0;
  if ((from === 'oid' || from === 'xid') && PQS_isInt(to)) return v;
  if (PQS_isInt(from) && (to === 'oid' || to === 'xid')) return v;
  PQS_E('cannot cast type ' + PQS_tn(from) + ' to ' + PQS_tn(to), '42846', pos);
}
function PQS_range(n, ty, pos) {
  const lim = { int2: 32768, int4: 2147483648, int8: 9223372036854775808 }[ty];
  if (lim && (n >= lim || n < -lim)) PQS_E((ty === 'int2' ? 'smallint' : ty === 'int4' ? 'integer' : 'bigint') + ' out of range', '22003', pos);
  return n;
}
const PQS_CASTOK = { int2: 1, int4: 1, int8: 1, float4: 1, float8: 1, numeric: 1, text: 1, varchar: 1, bpchar: 1, name: 1, bool: 1, regclass: 1, pg_lsn: 1, oid: 1, xid: 1 };
const PQS_TYALIAS = { int: 'int4', integer: 'int4', bigint: 'int8', smallint: 'int2', boolean: 'bool', 'double precision': 'float8', float8: 'float8', real: 'float4', decimal: 'numeric', character: 'bpchar', serial: 'int4', bigserial: 'int8' };
// Compare two values of compatible types: -1, 0, 1. Text compares like the en_US locale for the plain words used in the labs.
function PQS_cmp(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'boolean') return (a ? 1 : 0) - (b ? 1 : 0);
  if (Array.isArray(a)) { for (let i = 0; i < Math.min(a.length, b.length); i++) { const c = PQS_cmp(a[i], b[i]); if (c) return c; } return a.length - b.length; }
  const x = String(a), y = String(b);
  const xl = x.toLowerCase(), yl = y.toLowerCase();
  if (xl !== yl) return xl < yl ? -1 : 1;
  return x === y ? 0 : x < y ? 1 : -1; // lower case sorts before upper case
}

/* ---------- md5 (for md5(text), used to build incompressible test data) ---------- */
function PQS_utf8(str) { const out = []; for (const ch of String(str)) { let c = ch.codePointAt(0); if (c < 0x80) out.push(c); else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); } return Uint8Array.from(out); }
function PQS_md5(str) {
  const b = PQS_utf8(str), n = b.length, len = ((n + 8) >> 6) * 64 + 64, m = new Uint8Array(len); m.set(b); m[n] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(len - 8, (n * 8) >>> 0, true); dv.setUint32(len - 4, Math.floor(n * 8 / 4294967296), true);
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
  const R = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let o = 0; o < len; o += 64) {
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; } else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + K[i] + dv.getUint32(o + g * 4, true)) >>> 0; A = D; D = C; C = B; B = (B + ((F << R[i]) | (F >>> (32 - R[i])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  return [a0, b0, c0, d0].map(w => [0, 8, 16, 24].map(sh => ((w >>> sh) & 255).toString(16).padStart(2, '0')).join('')).join('');
}

/* ---------- deparse (EXPLAIN conditions, \d index definitions) ---------- */
// scope tells how to print a column: qualified when the query has several relations.
function PQS_dep(e, o = {}) {
  const q = (t, n) => (o.qual && t !== o.own ? (t || '') + (t ? '.' : '') : '') + n;
  switch (e.k) {
    case 'num': return e.v < 0 ? '(' + PQS_numstr(e.v) + ')' : PQS_numstr(e.v);
    case 'str': return "'" + e.v.replace(/'/g, "''") + "'::text";
    case 'bool': return e.v ? 'true' : 'false';
    case 'null': return 'NULL::unknown';
    case 'col': return q(e.rt || e.t, e.n);
    case 'cast': return '(' + PQS_dep(e.a, o) + ')::' + (e.ty === 'bool' ? 'boolean' : e.ty);
    case 'op': { const op = e.o === '<>' ? '<>' : e.o; return '(' + PQS_dep(e.a, o) + ' ' + op + ' ' + PQS_dep(e.b, o) + ')'; }
    case 'and': return '(' + PQS_dep(e.a, o) + ' AND ' + PQS_dep(e.b, o) + ')';
    case 'or': return '(' + PQS_dep(e.a, o) + ' OR ' + PQS_dep(e.b, o) + ')';
    case 'not': return '(NOT ' + PQS_dep(e.a, o) + ')';
    case 'isnull': return '(' + PQS_dep(e.a, o) + (e.not ? ' IS NOT NULL)' : ' IS NULL)');
    case 'istf': return '(' + PQS_dep(e.a, o) + ' IS ' + (e.not ? 'NOT ' : '') + (e.v ? 'TRUE)' : 'FALSE)');
    case 'like': return '(' + PQS_dep(e.a, o) + (e.not ? (e.il ? ' !~~* ' : ' !~~ ') : (e.il ? ' ~~* ' : ' ~~ ')) + PQS_dep(e.b, o) + ')';
    case 'between': return '((' + PQS_dep(e.a, o) + ' >= ' + PQS_dep(e.lo, o) + ') AND (' + PQS_dep(e.a, o) + ' <= ' + PQS_dep(e.hi, o) + '))';
    case 'in': return '(' + PQS_dep(e.a, o) + (e.not ? ' <> ALL (' : ' = ANY (') + "'{" + e.list.map(x => x.k === 'str' ? x.v : PQS_numstr(x.v)).join(',') + "}'::" + (e.list[0] && e.list[0].k === 'str' ? 'text' : 'integer') + '[]))';
    case 'fn': return e.n + '(' + (e.star ? '*' : e.args.map(a => PQS_dep(a, o)).join(', ')) + ')';
    case 'neg': return '(- ' + PQS_dep(e.a, o) + ')';
    default: return '?';
  }
}
const PQS_depIdx = (e) => PQS_dep(e, {});

/* ---------- the expression compiler ---------- */
// scope: { cols: [{t, n, ty, sys}], ctx }.  Returns { ty, f(row) -> value }.  ctx: { s, sess, aggs?, group? , params }
const PQS_AGGS = new Set(['count', 'sum', 'min', 'max', 'avg', 'bool_and', 'bool_or', 'string_agg']);
function PQS_resolve(scope, e) {
  const hits = scope.cols.map((c, i) => [c, i]).filter(([c]) => c.n === e.n && (!e.t || c.t === e.t) && !(c.sys && c.hide));
  if (!hits.length) {
    if (e.t && !scope.cols.some(c => c.t === e.t)) PQS_E('missing FROM-clause entry for table "' + e.t + '"', '42P01', e.pos);
    PQS_colMissing(scope, e);
  }
  if (hits.length > 1 && new Set(hits.map(h => h[0].t)).size > 1) PQS_E('column reference "' + e.n + '" is ambiguous', '42702', e.pos);
  return hits[0][1];
}
function PQS_coerce2(a, b, pos, opname) { // result type of an operation on two operands, and converters
  let ta = a.ty, tb = b.ty;
  if (ta === 'unknown' && tb === 'unknown') return 'text';
  if (ta === 'unknown') return tb;
  if (tb === 'unknown') return ta;
  if (PQS_isText(ta) && PQS_isText(tb)) return 'text';
  if (PQS_NUM.has(ta) && PQS_NUM.has(tb)) return PQS_RANK[ta] >= PQS_RANK[tb] ? ta : tb;
  if (ta === tb) return ta;
  if ((ta === 'oid' || ta === 'xid') && PQS_isInt(tb)) return ta;
  if ((tb === 'oid' || tb === 'xid') && PQS_isInt(ta)) return tb;
  PQS_E('operator does not exist: ' + PQS_tn(ta) + ' ' + opname + ' ' + PQS_tn(tb), '42883', pos, { detail: 'No operator of that name accepts the given argument types.', hint: 'You might need to add explicit type casts.' });
}
function PQS_compile(e, scope, ctx) {
  const C = x => PQS_compile(x, scope, ctx);
  switch (e.k) {
    case 'num': return { ty: e.dec ? 'numeric' : (Math.abs(e.v) < 2147483648 ? 'int4' : Math.abs(e.v) < 9223372036854775808 ? 'int8' : 'numeric'), f: () => e.v, lit: e.v };
    case 'str': return { ty: 'unknown', f: () => e.v, lit: e.v };
    case 'bool': return { ty: 'bool', f: () => e.v, lit: e.v };
    case 'null': return { ty: 'unknown', f: () => null, lit: null };
    case 'star': PQS_E('syntax error at or near "*"', '42601', e.pos); break;
    case 'col': {
      if (ctx.group) { // after grouping: a plain column must be a GROUP BY expression
        const i = PQS_resolve(scope, e), gi = ctx.group.cols.findIndex(g => g.k === 'col' && PQS_resolve(scope, g) === i);
        if (gi < 0 && !ctx.group.inAgg) PQS_E('column "' + (scope.cols[i].t ? scope.cols[i].t + '.' : '') + e.n + '" must appear in the GROUP BY clause or be used in an aggregate function', '42803', e.pos);
        if (!ctx.group.inAgg) return { ty: scope.cols[i].ty, f: () => ctx.group.cur.first[i], col: i };
        return { ty: scope.cols[i].ty, f: r => r[i], col: i };
      }
      const i = PQS_resolve(scope, e); return { ty: scope.cols[i].ty, f: r => r[i], col: i };
    }
    case 'cast': {
      const a = C(e.a), to = PQS_TYALIAS[e.ty] || e.ty;
      if (!PQS_CASTOK[to] && !PQS_TYNAME[to]) PQS_E('type "' + e.ty + '" does not exist', '42704', e.pos);
      const lit = a.lit !== undefined;
      if (to === 'regclass') return { ty: 'regclass', f: r => { const v = a.f(r); if (v === null) return null; if (typeof v === 'number') return v; const nm = String(v).replace(/^public\./, '').replace(/"/g, ''); if (!ctx.s || !PQS_relExists(ctx.s, nm)) PQS_E('relation "' + v + '" does not exist', '42P01', e.a.pos !== undefined ? e.a.pos : e.pos); return PQS_relOid(ctx.s, nm) || PQS_SYSOID[nm]; } };
      const g = r => PQS_cast(a.f(r), a.ty, to, e.a.pos !== undefined ? e.a.pos : e.pos);
      return { ty: to, f: g, lit: lit ? g(null) : undefined };
    }
    case 'neg': { const a = C(e.a); return { ty: a.ty, f: r => { const v = a.f(r); return v === null ? null : -v; } }; }
    case 'and': { const a = C(e.a), b = C(e.b); PQS_needBool(a, e.a), PQS_needBool(b, e.b); return { ty: 'bool', f: r => { const x = a.f(r); if (x === false) return false; const y = b.f(r); if (y === false) return false; return x === null || y === null ? null : true; } }; }
    case 'or': { const a = C(e.a), b = C(e.b); PQS_needBool(a, e.a), PQS_needBool(b, e.b); return { ty: 'bool', f: r => { const x = a.f(r); if (x === true) return true; const y = b.f(r); if (y === true) return true; return x === null || y === null ? null : false; } }; }
    case 'not': { const a = C(e.a); PQS_needBool(a, e.a); return { ty: 'bool', f: r => { const x = a.f(r); return x === null ? null : !x; } }; }
    case 'isnull': { const a = C(e.a); return { ty: 'bool', f: r => (a.f(r) === null) !== !!e.not }; }
    case 'istf': { const a = C(e.a); return { ty: 'bool', f: r => (a.f(r) === e.v) !== !!e.not }; }
    case 'isdist': { const a = C(e.a), b = C(e.b); return { ty: 'bool', f: r => { const x = a.f(r), y = b.f(r); const same = x === null || y === null ? x === y : PQS_cmp(x, y) === 0; return same === !!e.not; } }; }
    case 'op': return PQS_compileOp(e, C(e.a), C(e.b));
    case 'between': { const a = C(e.a), lo = C(e.lo), hi = C(e.hi); const t1 = PQS_coerce2(a, lo, e.pos, '>='), t2 = PQS_coerce2(a, hi, e.pos, '<='); void t1, void t2; return { ty: 'bool', f: r => { const x = a.f(r), l = lo.f(r), h = hi.f(r); if (x === null || l === null || h === null) return null; const v = PQS_cmp(x, l) >= 0 && PQS_cmp(x, h) <= 0; return v !== !!e.not; } }; }
    case 'in': { const a = C(e.a), L = e.list.map(C); L.forEach((b, i) => PQS_coerce2(a, b, e.pos, '=')); return { ty: 'bool', f: r => { const x = a.f(r); if (x === null) return null; let nul = false; for (const b of L) { const y = b.f(r); if (y === null) nul = true; else if (PQS_cmp(x, y) === 0) return !e.not; } return nul ? null : !!e.not; } }; }
    case 'like': {
      const a = C(e.a), b = C(e.b); if (!PQS_isText(a.ty)) PQS_E('operator does not exist: ' + PQS_tn(a.ty) + ' ' + (e.il ? '~~*' : '~~') + ' ' + PQS_tn(b.ty), '42883', e.pos, { detail: 'No operator of that name accepts the given argument types.', hint: 'You might need to add explicit type casts.' });
      return { ty: 'bool', f: r => { const x = a.f(r), p = b.f(r); if (x === null || p === null) return null; const re = new RegExp('^' + String(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '[\\s\\S]*').replace(/_/g, '[\\s\\S]') + '$', e.il ? 'i' : ''); return re.test(x) !== !!e.not; } };
    }
    case 'case': {
      const base = e.base ? C(e.base) : null, W = e.whens.map(([w, t]) => [C(w), C(t)]), el = e.els ? C(e.els) : null;
      const outs = W.map(w => w[1]).concat(el ? [el] : []); let ty = outs.find(o => o.ty !== 'unknown') ? outs.find(o => o.ty !== 'unknown').ty : 'text';
      for (const o of outs) if (PQS_NUM.has(o.ty) && PQS_NUM.has(ty) && PQS_RANK[o.ty] > PQS_RANK[ty]) ty = o.ty;
      return { ty, f: r => { const bv = base ? base.f(r) : null; for (const [w, t] of W) { const wv = w.f(r); if (base ? (bv !== null && wv !== null && PQS_cmp(bv, wv) === 0) : wv === true) return t.f(r); } return el ? el.f(r) : null; }, name: 'case' };
    }
    case 'fn': return PQS_compileFn(e, scope, ctx);
    default: PQS_E('this lab simulator cannot evaluate that expression', '0A000', e.pos);
  }
}
function PQS_needBool(c, e) { if (c.ty !== 'bool' && c.ty !== 'unknown') PQS_E('argument of AND/OR/NOT must be type boolean, not type ' + PQS_tn(c.ty), '42804', e.pos); }
function PQS_compileOp(e, a, b) {
  const o = e.o;
  if (['=', '<>', '<', '>', '<=', '>='].includes(o)) {
    PQS_coerce2(a, b, e.pos, o);
    const cmp = { '=': c => c === 0, '<>': c => c !== 0, '<': c => c < 0, '>': c => c > 0, '<=': c => c <= 0, '>=': c => c >= 0 }[o];
    return { ty: 'bool', f: r => { const x = a.f(r), y = b.f(r); return x === null || y === null ? null : cmp(PQS_cmp(x, y)); } };
  }
  if (o === '||') {
    return { ty: 'text', f: r => { const x = a.f(r), y = b.f(r); return x === null || y === null ? null : PQS_fmt(x, a.ty) + PQS_fmt(y, b.ty); } };
  }
  if (!(PQS_NUM.has(a.ty) || a.ty === 'unknown' || a.ty === 'oid' || a.ty === 'xid') || !(PQS_NUM.has(b.ty) || b.ty === 'unknown' || b.ty === 'oid' || b.ty === 'xid')) {
    if (a.ty === 'pg_lsn' && o === '-' && b.ty === 'pg_lsn') return { ty: 'numeric', f: r => { const x = a.f(r), y = b.f(r); return x === null || y === null ? null : x - y; } };
    PQS_E('operator does not exist: ' + PQS_tn(a.ty) + ' ' + o + ' ' + PQS_tn(b.ty), '42883', e.pos, { detail: 'No operator of that name accepts the given argument types.', hint: 'You might need to add explicit type casts.' });
  }
  let ty = PQS_coerce2(a, b, e.pos, o); if (ty === 'oid' || ty === 'xid') ty = 'int8';
  const intish = PQS_isInt(ty);
  return { ty: o === '&' || o === '|' ? (PQS_isInt(ty) ? ty : 'int4') : ty, f: r => {
    const x = a.f(r), y = b.f(r); if (x === null || y === null) return null;
    let v;
    switch (o) {
      case '+': v = x + y; break; case '-': v = x - y; break; case '*': v = x * y; break;
      case '/': if (y === 0) PQS_E('division by zero', '22012'); v = intish ? Math.trunc(x / y) : x / y; break;
      case '%': if (y === 0) PQS_E('division by zero', '22012'); v = x % y; break;
      case '^': v = Math.pow(x, y); break;
      case '&': v = Number(BigInt(x) & BigInt(y)); break;
      case '|': v = Number(BigInt(x) | BigInt(y)); break;
      default: PQS_E('operator does not exist: ' + o, '42883', e.pos);
    }
    return intish ? PQS_range(v, ty) : ty === 'float4' ? Math.fround(v) : v;
  } };
}

/* ---------- scalar functions ---------- */
// name -> { ret(argTypes) -> type, f(args, ctx) -> value }. A null argument gives null unless nonstrict.
const PQS_FN = {
  length: { ret: () => 'int4', f: a => String(a[0]).length },
  char_length: { ret: () => 'int4', f: a => String(a[0]).length },
  octet_length: { ret: () => 'int4', f: a => PQS_blen(String(a[0])) },
  lower: { ret: () => 'text', f: a => String(a[0]).toLowerCase() },
  upper: { ret: () => 'text', f: a => String(a[0]).toUpperCase() },
  abs: { ret: t => t[0], f: a => Math.abs(a[0]) },
  mod: { ret: t => t[0], f: a => { if (a[1] === 0) PQS_E('division by zero', '22012'); return a[0] % a[1]; } },
  md5: { ret: () => 'text', f: a => PQS_md5(String(a[0])) },
  repeat: { ret: () => 'text', f: a => { if (a[1] * String(a[0]).length > 1073741823) PQS_E('requested length too large', '54000'); return String(a[0]).repeat(Math.max(0, a[1])); } },
  concat: { ret: () => 'text', nonstrict: true, f: (a, c, tys) => a.map((x, i) => x === null ? '' : PQS_fmt(x, tys[i])).join('') },
  coalesce: { ret: t => t.find(x => x !== 'unknown') || 'text', nonstrict: true, f: a => { for (const x of a) if (x !== null) return x; return null; } },
  nullif: { ret: t => t[0], f: a => PQS_cmp(a[0], a[1]) === 0 ? null : a[0] },
  greatest: { ret: t => t[0], nonstrict: true, f: a => a.filter(x => x !== null).reduce((m, x) => PQS_cmp(x, m) > 0 ? x : m) },
  least: { ret: t => t[0], nonstrict: true, f: a => a.filter(x => x !== null).reduce((m, x) => PQS_cmp(x, m) < 0 ? x : m) },
  round: { ret: t => t[0], f: a => a.length > 1 ? Math.round(a[0] * 10 ** a[1]) / 10 ** a[1] : Math.round(a[0]) },
  floor: { ret: t => t[0], f: a => Math.floor(a[0]) }, ceil: { ret: t => t[0], f: a => Math.ceil(a[0]) }, ceiling: { ret: t => t[0], f: a => Math.ceil(a[0]) },
  to_hex: { ret: () => 'text', f: a => Number(a[0]).toString(16) },
  now: { ret: () => 'text', f: () => '2026-12-20 10:00:00.000000+00' },
  pg_backend_pid: { ret: () => 'int4', f: (a, c) => c.sess.pid },
  pg_sleep: { ret: () => 'void', f: () => '' },
  pg_stat_force_next_flush: { ret: () => 'void', f: () => '' },
  pg_reload_conf: { ret: () => 'bool', f: () => true },
  current_database: { ret: () => 'name', f: (a, c) => c.s.db },
  current_user: { ret: () => 'name', f: () => 'postgres' }, current_schema: { ret: () => 'name', f: () => 'public' },
  version: { ret: () => 'text', f: () => 'PostgreSQL 19.0 (Debian 19.0-2.pgdg13+1) on aarch64-unknown-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit' },
  current_setting: { ret: () => 'text', f: (a, c) => PQS_setting(c.s, c.sess, String(a[0]), true) },
  pg_size_pretty: { ret: () => 'text', f: a => PQS_pretty(a[0]) },
  pg_is_in_recovery: { ret: () => 'bool', f: () => false },
  regexp_replace: { ret: () => 'text', f: a => String(a[0]).replace(new RegExp(a[1], /g/.test(a[3] || '') ? 'g' : ''), a[2]) },
  left: { ret: () => 'text', f: a => a[1] >= 0 ? String(a[0]).slice(0, a[1]) : String(a[0]).slice(0, a[1]) },
  substr: { ret: () => 'text', f: a => String(a[0]).substr(a[1] - 1, a[2] === undefined ? undefined : a[2]) },
  substring: { ret: () => 'text', f: a => String(a[0]).substr(a[1] - 1, a[2] === undefined ? undefined : a[2]) },
  trim: { ret: () => 'text', f: a => String(a[0]).trim() }
};
function PQS_pretty(n) {
  if (Math.abs(n) < 10240) return n + ' bytes';
  let v = n / 1024; for (const u of ['kB', 'MB', 'GB', 'TB']) { if (Math.abs(v) < 10240 || u === 'TB') return Math.round(v) + ' ' + u; v /= 1024; }
}
// System functions that need the database state are added by pgcat.js through PQS_FN.
function PQS_compileFn(e, scope, ctx) {
  const n = e.n;
  if (PQS_AGGS.has(n) && !(PQS_FN[n])) {
    if (ctx.noAgg) PQS_E('aggregate functions are not allowed in ' + ctx.noAgg, '42803', e.pos);
    if (!ctx.aggs) PQS_E('aggregate functions are not allowed here', '42803', e.pos);
    const inner = Object.assign({}, ctx, { group: ctx.group ? Object.assign({}, ctx.group, { inAgg: true }) : null });
    const arg = e.star ? null : PQS_compile(e.args[0], scope, inner);
    if (!e.star && e.args.length !== 1 && n !== 'string_agg') PQS_E('function ' + n + '(' + e.args.map(() => 'unknown').join(', ') + ') does not exist', '42883', e.pos);
    if ((n === 'sum' || n === 'avg') && arg && !PQS_NUM.has(arg.ty) && arg.ty !== 'unknown') PQS_E('function ' + n + '(' + PQS_tn(arg.ty) + ') does not exist', '42883', e.pos, { detail: 'No function of that name accepts the given argument types.', hint: 'You might need to add explicit type casts.' });
    const ty = n === 'count' ? 'int8' : n === 'sum' ? (arg.ty === 'int2' || arg.ty === 'int4' ? 'int8' : arg.ty === 'int8' ? 'numeric' : arg.ty) : n === 'avg' ? (arg.ty === 'float8' || arg.ty === 'float4' ? 'float8' : 'numeric') : n === 'bool_and' || n === 'bool_or' ? 'bool' : n === 'string_agg' ? 'text' : arg.ty;
    const idx = ctx.aggs.length; ctx.aggs.push({ n, arg, star: e.star, distinct: e.distinct, ty, dep: PQS_dep(e), extra: e.args[1] ? PQS_compile(e.args[1], scope, inner) : null });
    return { ty, f: () => ctx.group.cur.res[idx], name: n, isAgg: true };
  }
  const fn = PQS_FN[n];
  if (!fn) PQS_E('function ' + n + '(' + e.args.map(a => { try { return PQS_tn(PQS_compile(a, scope, ctx).ty); } catch (x) { return 'unknown'; } }).join(', ') + ') does not exist', '42883', e.pos, { detail: 'There is no function of that name.' });
  const args = e.args.map(a => PQS_compile(a, scope, ctx)), tys = args.map(a => a.ty);
  if (fn.argc !== undefined && e.args.length !== fn.argc && !(Array.isArray(fn.argc) && fn.argc.includes(e.args.length))) PQS_E('function ' + n + '(' + tys.map(PQS_tn).join(', ') + ') does not exist', '42883', e.pos, { detail: 'No function of that name accepts the given argument types.', hint: 'You might need to add explicit type casts.' });
  if (fn.check) fn.check(args, e);
  const ty = fn.ret(tys, args);
  const f = r => { const v = args.map(a => a.f(r)); if (!fn.nonstrict && v.some(x => x === null)) return null; return fn.f(v, ctx, tys); };
  return { ty, f, name: n, vol: fn.vol };
}
// Name PostgreSQL gives an unnamed output column.
function PQS_colName(e) {
  if (e.k === 'col') return e.n;
  if (e.k === 'fn') return e.n;
  if (e.k === 'cast') return e.a.k === 'col' || e.a.k === 'fn' ? PQS_colName(e.a) : (PQS_TYALIAS[e.ty] || e.ty).replace('int4', 'int4').replace('bool', 'bool');
  if (e.k === 'case') return 'case';
  return '?column?';
}

function PQS_lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i].concat(Array(b.length).fill(0))); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
// column "x" does not exist, with PostgreSQL's "Perhaps you meant" suggestion for a close name
function PQS_colMissing(scope, e) {
  let best = null; for (const c of scope.cols) { if (c.sys || (e.t && c.t !== e.t)) continue; const d = PQS_lev(e.n, c.n); if (d <= 3 && d * 2 <= Math.max(e.n.length, 1) && (!best || d < best.d)) best = { d, c }; }
  PQS_E('column ' + (e.t ? e.t + '.' : '') + (e.t ? '' : '"') + e.n + (e.t ? '' : '"') + ' does not exist', '42703', e.pos, best ? { hint: 'Perhaps you meant to reference the column "' + (best.c.t ? best.c.t + '.' : '') + best.c.n + '".' } : {});
}

;
// Storage engine of the PostgreSQL simulator: heap pages and tuples, transactions, snapshots, MVCC visibility with hint bits,
// HOT updates, pruning, VACUUM, row and table locks, waits and deadlock detection, WAL position.
// State lives in the plain object `s` made by PQS_new, so the lab engine can clone it for Undo. Every top-level name starts with PQS_.

const PQS_PAGE = 8192, PQS_PHDR = 24;
// infomask bits (htup_details.h)
const PQS_IM = { NULLS: 0x1, VAR: 0x2, KEYSHR: 0x10, EXCL: 0x40, LOCKONLY: 0x80, XMIN_C: 0x100, XMIN_I: 0x200, XMAX_C: 0x400, XMAX_I: 0x800, MULTI: 0x1000, UPD: 0x2000 };
const PQS_IM2 = { KEYS_UPD: 0x2000, HOT_UPD: 0x4000, ONLY: 0x8000 };
const PQS_ALIGN = n => (n + 7) & ~7;
const PQS_SETTINGS = { // name -> [default, unit, context-ish note]
  autovacuum: 'on', autovacuum_naptime: '1min', autovacuum_vacuum_threshold: '50', autovacuum_vacuum_scale_factor: '0.2', autovacuum_vacuum_insert_threshold: '1000', autovacuum_vacuum_insert_scale_factor: '0.2', autovacuum_analyze_threshold: '50', autovacuum_analyze_scale_factor: '0.1', autovacuum_freeze_max_age: '200000000', autovacuum_max_workers: '3', autovacuum_vacuum_cost_delay: '2ms',
  vacuum_freeze_min_age: '50000000', vacuum_freeze_table_age: '150000000', block_size: '8192', checkpoint_timeout: '5min', max_wal_size: '1GB', min_wal_size: '80MB', wal_level: 'replica', synchronous_commit: 'on', fsync: 'on', full_page_writes: 'on', wal_compression: 'off', wal_segment_size: '16MB',
  random_page_cost: '4', seq_page_cost: '1', cpu_tuple_cost: '0.01', cpu_index_tuple_cost: '0.005', cpu_operator_cost: '0.0025', effective_cache_size: '4GB', shared_buffers: '128MB', work_mem: '4MB', maintenance_work_mem: '64MB', default_statistics_target: '100',
  max_connections: '100', deadlock_timeout: '1s', lock_timeout: '0', statement_timeout: '0', idle_in_transaction_session_timeout: '0', log_lock_waits: 'on', max_locks_per_transaction: '128',
  default_transaction_isolation: 'read committed', default_toast_compression: 'lz4', data_checksums: 'on', server_version: '19.0 (Debian 19.0-2.pgdg13+1)', server_version_num: '190000', jit: 'off', max_parallel_workers_per_gather: '0', shared_preload_libraries: 'pg_stat_statements', hot_standby: 'on', max_wal_senders: '10', synchronous_standby_names: '', track_io_timing: 'off', search_path: '"$user", public', DateStyle: 'ISO, MDY', TimeZone: 'Etc/UTC', client_encoding: 'UTF8', server_encoding: 'UTF8', standard_conforming_strings: 'on', application_name: 'psql', max_wal_senders_: '10', io_method: 'worker', fillfactor: '100', toast_tuple_target: '2032',
  enable_seqscan: 'on', enable_indexscan: 'on', enable_indexonlyscan: 'on', enable_bitmapscan: 'on', enable_hashjoin: 'on', enable_mergejoin: 'on', enable_nestloop: 'on', enable_sort: 'on', enable_hashagg: 'on', enable_material: 'on', enable_memoize: 'on', transaction_isolation: 'read committed', ssl: 'off', port: '5432', listen_addresses: '*', max_prepared_transactions: '0'
};
const PQS_UNITS = { work_mem: 'kB', maintenance_work_mem: 'kB', shared_buffers: '8kB', effective_cache_size: '8kB', checkpoint_timeout: 's', max_wal_size: 'MB', min_wal_size: 'MB', deadlock_timeout: 'ms', lock_timeout: 'ms', statement_timeout: 'ms', idle_in_transaction_session_timeout: 'ms', autovacuum_naptime: 's', autovacuum_vacuum_cost_delay: 'ms', wal_segment_size: 'B' };

function PQS_new(o = {}) {
  const s = { db: o.db || 'lab', xid: o.xid || 748, mxid: 1, oid: 16384, status: {}, tables: {}, indexes: {}, multi: {}, sess: {}, nextPid: o.pid || 4100, nextSess: 1, g: {}, wal: { lsn: 0x1A2B3D8, ckpt: 0x1A00000, ckpts: 0, reqs: 0, lastCkptXid: 0, recs: 0, bytes: 0, fpi: 0 }, stmts: {}, clock: 0, queue: [], exts: ['plpgsql'], dbs: {}, replicas: [], slots: [], readonly: false, ts: 0, log: [], sir: [], sirSeq: 0, commits: 0, rollbacks: 0, deadlocks: 0, stat: { seqscan: {}, idxscan: {}, idxtup: {} } };
  s.lab = o.lab || {};
  PQS_connect(s, { auto: o.auto });
  return s;
}
function PQS_connect(s, o = {}) {
  const id = s.nextSess++;
  const sess = { id, pid: s.nextPid++, state: 'idle', xact: null, guc: {}, local: {}, buf: '', pend: null, inbox: [], xmin: 0, timing: false, x: false, auto: o.auto === undefined ? 'cancel' : o.auto, app: o.app || 'psql', backendStart: s.clock, stateChange: s.clock, query: '', wait: null, held: [], lastErr: null, rows: 0, user: 'postgres', mx: 0, ncmd: 0, locktimeout: 0, vxid: 0 };
  sess.vxid = id + 2; s.sess[id] = sess; return sess;
}
function PQS_setting(s, sess, name, missingOk) {
  const n = name.toLowerCase();
  if (sess && sess.local && sess.local[n] !== undefined) return sess.local[n];
  if (sess && sess.guc[n] !== undefined) return sess.guc[n];
  if (s.g[n] !== undefined) return s.g[n];
  if (n === 'transaction_isolation') return sess && sess.xact ? sess.xact.iso : (sess && sess.guc.default_transaction_isolation) || s.g.default_transaction_isolation || PQS_SETTINGS.default_transaction_isolation;
  const v = PQS_SETTINGS[Object.keys(PQS_SETTINGS).find(k => k.toLowerCase() === n)];
  if (v === undefined) { if (/^[a-z_]+\.[a-z_]+$/.test(n)) return missingOk ? null : ''; PQS_fail('unrecognized configuration parameter "' + name + '"', '42704'); }
  return v;
}
// A setting as a number in its base unit (ms, kB, 8kB pages, s, plain).
function PQS_num(s, sess, name) {
  const v = String(PQS_setting(s, sess, name)); const m = /^(-?[\d.]+)\s*([a-zA-Z]*)$/.exec(v); if (!m) return 0; const n = Number(m[1]), u = m[2];
  const unit = PQS_UNITS[name];
  const toMs = { ms: 1, s: 1000, min: 60000, h: 3600000, d: 86400000, '': 1 }, toKb = { B: 1 / 1024, kB: 1, MB: 1024, GB: 1048576, TB: 1073741824, '': 1 };
  if (unit === 'ms') return n * (toMs[u] ?? 1); if (unit === 's') return n * (toMs[u] ?? 1000) / 1000; if (unit === 'kB') return n * (toKb[u] ?? 1);
  if (unit === '8kB') return n * (toKb[u] ?? 8) / 8; if (unit === 'MB') return n * ((toKb[u] ?? 1024) / 1024);
  return n;
}
const PQS_relExists = (s, nm) => !!(s.tables[nm] || s.indexes[nm] || PQS_SYSREL[nm]);
const PQS_SYSREL = {};

/* ---------- transactions, xids, snapshots ---------- */
function PQS_nextXid(s) { const x = s.xid++; return x; }
// Start the implicit or explicit transaction of a session.
function PQS_xbegin(s, sess, iso) {
  if (sess.xact) return;
  sess.xact = { xid: 0, iso: iso || sess.guc.default_transaction_isolation || s.g.default_transaction_isolation || 'read committed', snap: null, cid: 0, reads: {}, writes: {}, explicit: false, startSeq: s.sirSeq, start: s.clock, wrote: false, readonly: false };
  sess.stateChange = s.clock;
}
function PQS_xidOf(s, sess) { // assign an xid on first write
  PQS_xbegin(s, sess); const x = sess.xact;
  if (!x.xid) { x.xid = PQS_nextXid(s); PQS_wal(s, 24, 'xid'); }
  return x.xid;
}
function PQS_running(s) { const r = []; for (const k in s.sess) { const x = s.sess[k].xact; if (x && x.xid) r.push(x.xid); } return r.sort((a, b) => a - b); }
function PQS_xstate(s, x) { if (x < 3) return 'c'; const st = s.status[x]; if (st) return st; return 'run'; }
function PQS_takeSnap(s, sess) {
  PQS_xbegin(s, sess); const x = sess.xact, me = x.xid, run = PQS_running(s).filter(v => v !== me);
  const snap = { xmin: Math.min(s.xid, ...run, me || s.xid), xmax: s.xid, xip: run, cid: x.cid, taken: s.clock };
  x.snap = snap; sess.xmin = snap.xmin; return snap;
}
// The snapshot a statement uses: READ COMMITTED takes a fresh one per statement; REPEATABLE READ and SERIALIZABLE keep the first.
function PQS_stmtSnap(s, sess) {
  PQS_xbegin(s, sess); const x = sess.xact;
  if (x.iso === 'read committed' || x.iso === 'read uncommitted' || !x.snap) { x.snap = null; return PQS_takeSnap(s, sess); }
  x.snap.cid = x.cid; return x.snap;
}
const PQS_inSnap = (snap, x) => x >= snap.xmax ? true : x < snap.xmin ? false : snap.xip.includes(x);
// The horizon: dead versions whose deleter committed before every snapshot may be removed.
function PQS_horizon(s) {
  let h = s.xid;
  for (const k in s.sess) { const q = s.sess[k]; if (q.xact) { if (q.xact.xid) h = Math.min(h, q.xact.xid); if (q.xact.snap) h = Math.min(h, q.xact.snap.xmin); } }
  for (const r of s.slots) if (r.xmin) h = Math.min(h, r.xmin);
  for (const r of s.replicas) if (r.feedbackXmin) h = Math.min(h, r.feedbackXmin);
  return h;
}
function PQS_wal(s, bytes, kind) { s.wal.lsn += bytes; s.wal.bytes += bytes; s.wal.recs++; }
function PQS_commitX(s, sess) {
  const x = sess.xact; if (!x) return;
  if (x.xid) { s.status[x.xid] = 'c'; PQS_wal(s, 8 + 24, 'commit'); }
  PQS_release(s, sess, true);
}
function PQS_abortX(s, sess) {
  const x = sess.xact; if (!x) return;
  if (x.xid) { s.status[x.xid] = 'a'; PQS_wal(s, 24, 'abort'); }
  PQS_release(s, sess, false);
}
function PQS_release(s, sess, ok) {
  const x = sess.xact; sess.xact = null; sess.xmin = 0; sess.held = []; sess.local = {}; sess.state = 'idle'; sess.stateChange = s.clock;
  if (x && x.sir) PQS_sirDone(s, sess, x, ok);
  PQS_wake(s);
}

/* ---------- tuples ---------- */
const PQS_TYLEN = { int2: [2, 2], int4: [4, 4], int8: [8, 8], float4: [4, 4], float8: [8, 8], bool: [1, 1], oid: [4, 4], xid: [4, 4], pg_lsn: [8, 8] };
// Size of a stored tuple (bytes, before MAXALIGN) and what TOAST does to it.
function PQS_tupSize(T, vals, natts) {
  let hasNull = false, hasVar = false; for (let i = 0; i < natts; i++) if (vals[i] === null || vals[i] === undefined) hasNull = true;
  const hoff = hasNull ? PQS_ALIGN(23 + Math.ceil(natts / 8)) : 24;
  const cols = T.cols, parts = [];
  let off = 0; const toast = {};
  const sizeOf = () => { let o = 0; for (const p of parts) { if (p.n) continue; if (p.var) { if (p.hdr === 1) o += p.size; else { o = (o + 3) & ~3; o += p.size; } } else { o = Math.ceil(o / p.al) * p.al; o += p.size; } } return o; };
  for (let i = 0; i < natts; i++) {
    const c = cols[i], v = vals[i]; const ty = c.ty;
    if (v === null || v === undefined) { parts.push({ n: true }); continue; }
    if (ty === 'text' || ty === 'varchar' || ty === 'bpchar') {
      hasVar = true; const raw = PQS_blen(String(v)); const p = { var: true, raw, str: String(v), hdr: raw <= 126 ? 1 : 4, size: raw <= 126 ? raw + 1 : raw + 4, col: i, storage: c.storage || (T.stor && T.stor[i]) || 'extended' };
      parts.push(p);
    } else { const [sz, al] = PQS_TYLEN[ty] || [8, 8]; parts.push({ size: sz, al }); }
  }
  let total = hoff + sizeOf();
  if (total > (T.toastTarget || 2032)) PQS_toastTuple(T, parts, () => hoff + sizeOf(), toast);
  total = hoff + sizeOf();
  return { len: total, hasNull, hasVar, toast, hoff };
}
// toast_tuple_target: compress the largest extended values, then push the largest ones out of line.
function PQS_toastTuple(T, parts, size, toast) {
  const target = T.toastTarget || 2032, vars = parts.filter(p => p.var);
  const lim = p => p.storage === 'plain' ? 0 : 1;
  // pass 1: compress (extended / main) and externalise (extended / external), largest first
  const order = () => vars.filter(p => p.storage !== 'plain' && !p.done && p.size > 0).sort((a, b) => b.size - a.size);
  for (const p of order()) {
    if (size() <= target) break;
    if (p.storage === 'extended' || p.storage === 'main') {
      const csz = PQS_compressedSize(T, p.raw, p.str); if (csz !== null) { p.comp = csz; p.size = csz + 8; p.hdr = 4; toast[p.col] = { raw: p.raw, comp: csz, ext: false }; }
    }
  }
  for (const p of vars.filter(q => q.storage === 'extended' || q.storage === 'external').sort((a, b) => b.size - a.size)) {
    if (size() <= target) break;
    const stored = p.comp !== undefined ? p.comp : p.raw; const ext = p.comp !== undefined ? stored + 4 : stored; // rawsize header travels with compressed data
    toast[p.col] = { raw: p.raw, comp: p.comp === undefined ? null : p.comp, ext: true, stored: p.comp === undefined ? p.raw : p.comp + 4 };
    p.size = 18; p.hdr = 1; p.external = true;
  }
  for (const p of vars.filter(q => q.storage === 'main').sort((a, b) => b.size - a.size)) { if (size() <= target) break; toast[p.col] = Object.assign(toast[p.col] || { raw: p.raw }, { ext: true, stored: p.comp === undefined ? p.raw : p.comp + 4 }); p.size = 18; p.hdr = 1; }
}
// pglz/lz4: a greedy LZ4 block compressor over the UTF-8 bytes. Returns null if compression would not save at least a little.
// PostgreSQL keeps the compressed copy only if it is at least 2 bytes smaller than the original. Simulator approximation: text that
// shrinks by under 3% (random hex such as md5 output) counts as incompressible; real LZ4 squeezes a few bytes out of it past about 7 KB.
function PQS_compressedSize(T, raw, str) { const d = PQS_lz4(PQS_utf8(str)); return d !== null && d + 8 < raw - 2 && d + 8 < raw * 0.97 ? d : null; }
// A model of LZ4_compress_default (hash table of recent 4-byte sequences, skip acceleration after misses, backward match extension).
function PQS_lz4(bytes) {
  const n = bytes.length; if (n < 32) return null;
  const big = n >= 65537, tab = new Int32Array(big ? 4096 : 8192).fill(-1), shift = big ? 20 : 19;
  const u32 = i => (bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16) | (bytes[i + 3] << 24)) >>> 0;
  const hash = i => Number((BigInt(u32(i) | 0) * 2654435761n & 0xffffffffn) >> BigInt(shift));
  let ip = 0, anchor = 0, size = 0, tries = 64; const lastMatch = n - 12;
  const emit = (lit, mlen) => { size += 1 + lit + (lit >= 15 ? Math.floor((lit - 15) / 255) + 1 : 0); if (mlen) { size += 2; const m = mlen - 4; if (m >= 15) size += Math.floor((m - 15) / 255) + 1; } };
  tab[hash(0)] = 0; ip = 1;
  while (ip <= lastMatch) {
    const h = hash(ip), ref = tab[h]; tab[h] = ip;
    if (ref >= 0 && ip - ref <= 65535 && u32(ref) === u32(ip)) {
      let a = ip, r = ref; while (a > anchor && r > 0 && bytes[a - 1] === bytes[r - 1]) { a--; r--; }
      let m = 4; const maxm = n - 5 - a; while (m < maxm && bytes[r + m] === bytes[a + m]) m++;
      emit(a - anchor, m); ip = a + m; anchor = ip; tries = 64; if (ip - 2 >= 0 && ip - 2 < n - 3) tab[hash(ip - 2)] = ip - 2; continue;
    }
    ip += tries++ >> 6;
  }
  emit(n - anchor, 0);
  return size;
}

/* ---------- heap pages ---------- */
function PQS_page(T) { const p = { lp: [], prune: 0, full: false }; if (T.pages.length) T.fsmMade = true; T.pages.push(p); return p; }
function PQS_pageLower(p) { return PQS_PHDR + 4 * p.lp.length; }
function PQS_pageUpper(p) { let u = PQS_PAGE; for (const l of p.lp) if (l.f === 1 && l.o < u) u = l.o; return u; }
const PQS_pageFree = p => Math.max(0, PQS_pageUpper(p) - PQS_pageLower(p));
// Free space a new tuple needs: its aligned size, plus a new line pointer unless an unused one can be reused.
function PQS_fits(p, len) { const reuse = p.lp.some(l => l.f === 0); const need = PQS_ALIGN(len) + (reuse ? 0 : 4); return PQS_pageFree(p) >= need; }
function PQS_place(p, tup, len) {
  let i = p.lp.findIndex(l => l.f === 0); if (i < 0) { p.lp.push({ f: 0, o: 0, l: 0, t: null }); i = p.lp.length - 1; }
  const l = p.lp[i]; const off = PQS_pageUpper(p) - PQS_ALIGN(len); l.f = 1; l.l = len; l.t = tup; l.o = off; return i;
}
// The page pruning rule: when a page is nearly full, remove dead versions that no snapshot can still see.
function PQS_dead(s, tup, horizon) { // a version nobody can see any more
  const im = tup.im;
  if ((im & PQS_IM.XMIN_I) || (!(im & PQS_IM.XMIN_C) && PQS_xstate(s, tup.xmin) === 'a')) return true;
  if (im & PQS_IM.XMAX_I || tup.xmax === 0 || (im & PQS_IM.LOCKONLY)) return false;
  if (im & PQS_IM.MULTI) return false;
  const st = (im & PQS_IM.XMAX_C) ? 'c' : PQS_xstate(s, tup.xmax);
  return st === 'c' && tup.xmax < horizon;
}
function PQS_prune(s, T, pi, horizon, vac) {
  const p = T.pages[pi]; let changed = false;
  const live = i => p.lp[i] && p.lp[i].f === 1;
  const roots = [];
  for (let i = 0; i < p.lp.length; i++) { const l = p.lp[i]; if (l.f === 1 && !(l.t.im2 & PQS_IM2.ONLY)) roots.push(i); }
  const members = new Set();
  for (const r of roots) { // follow the HOT chain from each root
    const chain = [r]; let cur = p.lp[r].t;
    while ((cur.im2 & PQS_IM2.HOT_UPD) && cur.c[0] === pi && live(cur.c[1]) && p.lp[cur.c[1]].t.xmin === cur.xmax) { chain.push(cur.c[1]); cur = p.lp[cur.c[1]].t; }
    chain.forEach(c => members.add(c));
    let k = 0; while (k < chain.length && PQS_dead(s, p.lp[chain[k]].t, horizon)) k++;
    if (k === 0) continue;
    changed = true;
    if (k === chain.length) { // the whole chain is dead: the root keeps a dead stub, heap-only members vanish
      for (let j = 1; j < chain.length; j++) { Object.assign(p.lp[chain[j]], { f: 0, o: 0, l: 0, t: null }); }
      const rl = p.lp[chain[0]]; if (chain.length === 1 && !(rl.t.im2 & 0) && PQS_isHotRoot(T, rl)) Object.assign(rl, { f: 3, o: 0, l: 0, t: null }); else Object.assign(rl, { f: 3, o: 0, l: 0, t: null });
    } else {
      for (let j = 1; j < k; j++) Object.assign(p.lp[chain[j]], { f: 0, o: 0, l: 0, t: null });
      Object.assign(p.lp[chain[0]], { f: 2, o: chain[k], l: 0, t: null });
    }
  }
  // dead tuples that are not in a HOT chain at all (aborted inserts)
  for (let i = 0; i < p.lp.length; i++) { const l = p.lp[i]; if (l.f === 1 && !members.has(i) && PQS_dead(s, l.t, horizon)) { Object.assign(l, { f: 3, o: 0, l: 0, t: null }); changed = true; } }
  if (changed) { PQS_defrag(p); p.prune = 0; T.vm[pi] = 0; }
  return changed;
}
const PQS_isHotRoot = () => true;
function PQS_defrag(p) { let o = PQS_PAGE; const its = p.lp.filter(l => l.f === 1).sort((a, b) => b.o - a.o); for (const l of its) { o -= PQS_ALIGN(l.l); l.o = o; } }
// Opportunistic prune before touching a page: only when free space is below 10 %.
function PQS_pruneOpt(s, T, pi) {
  const p = T.pages[pi]; if (!p.prune) return;
  if (p.prune >= PQS_horizon(s)) return;
  const minfree = Math.max(PQS_PAGE * (100 - (T.fillfactor || 100)) / 100, PQS_PAGE / 10);
  if (PQS_pageFree(p) >= minfree) return;
  PQS_prune(s, T, pi, PQS_horizon(s), false);
}
function PQS_markPrune(p, xid) { if (!p.prune || xid < p.prune) p.prune = xid; }

/* ---------- visibility ---------- */
function PQS_hint(T, tup, bit) { tup.im |= bit; }
function PQS_visible(s, sess, snap, T, tup) {
  const me = sess.xact && sess.xact.xid; let im = tup.im;
  if (!(im & PQS_IM.XMIN_C)) {
    if (im & PQS_IM.XMIN_I) return false;
    if (me && tup.xmin === me) {
      if (tup.cmin >= snap.cid) return false;
      if (im & PQS_IM.XMAX_I) return true;
      if (im & PQS_IM.LOCKONLY) return true;
      if (tup.xmax !== me) return true;
      return tup.cmax >= snap.cid;
    }
    const st = PQS_xstate(s, tup.xmin);
    if (st === 'run') return false;
    if (st === 'c') tup.im |= PQS_IM.XMIN_C; else { tup.im |= PQS_IM.XMIN_I; return false; }
    im = tup.im;
  }
  if (!tup.frozen && PQS_inSnap(snap, tup.xmin)) return false;
  if (im & PQS_IM.XMAX_I) return true;
  if (im & PQS_IM.LOCKONLY) return true;
  if (im & PQS_IM.MULTI) return true;
  if (!(im & PQS_IM.XMAX_C)) {
    if (me && tup.xmax === me) return tup.cmax >= snap.cid;
    const st = PQS_xstate(s, tup.xmax);
    if (st === 'run') return true;
    if (st === 'a') { tup.im |= PQS_IM.XMAX_I; return true; }
    tup.im |= PQS_IM.XMAX_C;
  }
  return PQS_inSnap(snap, tup.xmax);
}
// The current version at a line pointer, following a HOT redirect. Returns [lpIndex, lp] or null.
function PQS_deref(p, i) { let l = p.lp[i]; if (l && l.f === 2) { i = l.o; l = p.lp[i]; } return l && l.f === 1 ? [i, l] : null; }
// Visible versions of the table, in physical order. visit(pi, i, tup) is called for each; scans check a whole page at once.
function PQS_scanVisible(s, sess, snap, T, out, opt = {}) {
  let pages = 0;
  for (let pi = 0; pi < T.pages.length; pi++) {
    PQS_pruneOpt(s, T, pi); pages++;
    const p = T.pages[pi];
    for (let i = 0; i < p.lp.length; i++) { const l = p.lp[i]; if (l.f !== 1) continue; if (PQS_visible(s, sess, snap, T, l.t)) out.push([pi, i, l.t]); }
    PQS_setAllVisible(s, T, pi);
  }
  return pages;
}
// PostgreSQL 19: a heap scan marks a page all-visible in the visibility map when every row on it is visible to everyone.
function PQS_setAllVisible(s, T, pi) {
  if (T.vm[pi] & 1) return; const p = T.pages[pi], h = PQS_horizon(s); let n = 0;
  for (const l of p.lp) { if (l.f === 3) return; if (l.f !== 1) continue; const t = l.t; if (!(t.im & PQS_IM.XMIN_C) || (!t.frozen && t.xmin >= h) || !(t.im & PQS_IM.XMAX_I)) return; n++; }
  if (n) T.vm[pi] = (T.vm[pi] || 0) | 1;
}
function PQS_heapOnly(t) { return !!(t.im2 & PQS_IM2.ONLY); }

/* ---------- row operations ---------- */
function PQS_vals(T, tup) { return tup.v; }
// Insert one row; returns [page, lp]. vals are fully typed values for every column.
function PQS_hinsert(s, sess, T, vals) {
  const xid = PQS_xidOf(s, sess), x = sess.xact;
  const sz = PQS_tupSize(T, vals, T.cols.length);
  if (PQS_ALIGN(sz.len) + 4 > PQS_PAGE - PQS_PHDR) PQS_fail('row is too big: size ' + sz.len + ', maximum size 8160', '54000');
  const tup = { xmin: xid, xmax: 0, cmin: x.cid, cmax: 0, im: PQS_IM.XMAX_I | (sz.hasNull ? 1 : 0) | (sz.hasVar ? 2 : 0), im2: T.cols.length, c: null, v: vals, toast: sz.toast, hoff: sz.hoff };
  let pi = -1;
  const ok = i => i >= 0 && i < T.pages.length && PQS_fits(T.pages[i], sz.len) && PQS_fillOk(T, T.pages[i], sz.len);
  if (T.tgt != null && ok(T.tgt)) pi = T.tgt;
  else { pi = (T.fsm || []).findIndex((f, i) => f >= PQS_ALIGN(sz.len) + 4 && ok(i)); if (pi < 0 && T.pages.length && ok(T.pages.length - 1)) pi = T.pages.length - 1; if (pi < 0) { PQS_page(T); pi = T.pages.length - 1; T.vm[pi] = 0; } }
  T.tgt = pi; PQS_pruneOpt(s, T, pi);
  const p = T.pages[pi]; const i = PQS_place(p, tup, sz.len); tup.c = [pi, i]; T.vm[pi] = 0;
  s.wal.lsn += 0; PQS_wal(s, 24 + 3 + sz.len + (T.pages[pi].lp.length === 1 ? 8192 : 0) * 0, 'insert');
  T.cnt.ins++; T.cnt.modsince++; x.wrote = true; x.writes[T.name] = 1;
  return [pi, i];
}
function PQS_fillOk(T, p, len) { const ff = T.fillfactor || 100; if (ff >= 100) return true; const used = PQS_PAGE - PQS_pageFree(p); return used + PQS_ALIGN(len) + 4 <= PQS_PAGE * ff / 100; }
// Is a column "key-indexed" (covered by an index) -- decides whether an update can be HOT.
function PQS_indexedCols(s, T) {
  const set = new Set();
  for (const nm of T.idx) { const I = s.indexes[nm]; for (const c of I.colIdx) set.add(c); if (I.whereCols) I.whereCols.forEach(c => set.add(c)); for (const c of I.incIdx || []) set.add(c); }
  return set;
}
const PQS_keyCols = (s, T) => { const set = new Set(); for (const nm of T.idx) { const I = s.indexes[nm]; if (I.unique) I.colIdx.forEach(c => set.add(c)); } return set; };
// Update: write a new version. newVals are complete rows. Returns the new [page, lp].
function PQS_hupdate(s, sess, T, loc, newVals) {
  const xid = PQS_xidOf(s, sess), x = sess.xact; const [pi, i] = loc; const p = T.pages[pi]; const old = p.lp[i].t;
  PQS_pruneOpt(s, T, pi);
  const sz = PQS_tupSize(T, newVals, T.cols.length);
  const idx = PQS_indexedCols(s, T), keys = PQS_keyCols(s, T);
  let changedIdx = false, changedKey = false;
  for (let c = 0; c < T.cols.length; c++) { const a = old.v[c], b = newVals[c]; if (a === b || (a !== null && b !== null && a !== undefined && PQS_cmp(a, b) === 0)) continue; if (idx.has(c)) changedIdx = true; if (keys.has(c)) changedKey = true; }
  const nt = { xmin: xid, xmax: 0, cmin: x.cid, cmax: 0, im: PQS_IM.XMAX_I | PQS_IM.UPD | (sz.hasNull ? 1 : 0) | (sz.hasVar ? 2 : 0), im2: T.cols.length, c: null, v: newVals, toast: sz.toast, hoff: sz.hoff };
  let np = pi, hot = false;
  if (PQS_fits(p, sz.len) && PQS_fillOk(T, p, sz.len) || (PQS_fits(p, sz.len) && (T.fillfactor || 100) >= 100)) { hot = !changedIdx; }
  else { // new version goes to another page
    const ok = k => k >= 0 && k < T.pages.length && k !== pi && PQS_fits(T.pages[k], sz.len);
    np = (T.fsm || []).findIndex((f, k) => f >= PQS_ALIGN(sz.len) + 4 && ok(k)); if (np < 0 && ok(T.pages.length - 1)) np = T.pages.length - 1;
    if (np < 0) { PQS_page(T); np = T.pages.length - 1; }
    T.vm[np] = 0;
  }
  if (np === pi && !PQS_fits(p, sz.len)) PQS_fail('internal: page full', 'XX000');
  if (hot) nt.im2 |= PQS_IM2.ONLY;
  const j = PQS_place(T.pages[np], nt, sz.len); nt.c = [np, j];
  old.xmax = xid; old.cmax = x.cid; old.im = (old.im & ~(PQS_IM.XMAX_I | PQS_IM.XMAX_C | PQS_IM.LOCKONLY | PQS_IM.KEYSHR | PQS_IM.EXCL | PQS_IM.MULTI)); old.c = [np, j];
  if (changedKey) old.im2 |= PQS_IM2.KEYS_UPD; if (hot) old.im2 |= PQS_IM2.HOT_UPD;
  PQS_markPrune(p, xid); T.vm[pi] = 0; T.vm[np] = 0;
  PQS_wal(s, 24 + 14 + sz.len, 'update'); T.cnt.upd++; T.cnt.deadC = (T.cnt.deadC || 0) + 1; if (hot) T.cnt.hot++; T.cnt.modsince++; x.wrote = true; x.writes[T.name] = 1;
  return { loc: [np, j], hot, newIdx: !hot };
}
function PQS_hdelete(s, sess, T, loc) {
  const xid = PQS_xidOf(s, sess), x = sess.xact; const [pi, i] = loc; const p = T.pages[pi]; const t = p.lp[i].t;
  t.xmax = xid; t.cmax = x.cid; t.im = t.im & ~(PQS_IM.XMAX_I | PQS_IM.XMAX_C | PQS_IM.LOCKONLY | PQS_IM.KEYSHR | PQS_IM.EXCL | PQS_IM.MULTI); t.im2 |= PQS_IM2.KEYS_UPD;
  PQS_markPrune(p, xid); T.vm[pi] = 0; PQS_wal(s, 24 + 12, 'delete'); T.cnt.del++; T.cnt.deadC = (T.cnt.deadC || 0) + 1; T.cnt.modsince++; x.wrote = true; x.writes[T.name] = 1;
}
// Row-level locks. Modes: 'key share' < 'share' < 'no key update' < 'update'.
const PQS_RCONF = { 'key share': ['update'], share: ['no key update', 'update'], 'no key update': ['share', 'no key update', 'update'], update: ['key share', 'share', 'no key update', 'update'] };
// Who holds a row lock on this version that conflicts with `mode`? Returns list of xids (other, in progress) or [].
function PQS_rowBlockers(s, sess, tup, mode, snapCheck) {
  const me = sess.xact && sess.xact.xid, out = [];
  if (tup.xmax && !(tup.im & PQS_IM.XMAX_I)) {
    const hold = (x, m) => { if (x === me) return; const st = PQS_xstate(s, x); if (st === 'run' && PQS_RCONF[mode].includes(m)) out.push(x); };
    if (tup.im & PQS_IM.MULTI) for (const mb of (s.multi[tup.xmax] || [])) hold(mb.x, mb.m);
    else if (tup.im & PQS_IM.LOCKONLY) hold(tup.xmax, PQS_lockModeOf(tup));
    else hold(tup.xmax, (tup.im2 & PQS_IM2.KEYS_UPD) ? 'update' : 'no key update');
  }
  return out;
}
function PQS_lockModeOf(t) { const im = t.im; if (im & PQS_IM.EXCL) return (t.im2 & PQS_IM2.KEYS_UPD) ? 'update' : 'no key update'; if ((im & PQS_IM.KEYSHR) && (im & PQS_IM.EXCL)) return 'share'; return (im & PQS_IM.EXCL) ? 'no key update' : (im & PQS_IM.KEYSHR) ? 'key share' : 'share'; }
function PQS_hlock(s, sess, T, loc, mode) {
  const xid = PQS_xidOf(s, sess), x = sess.xact; const t = T.pages[loc[0]].lp[loc[1]].t;
  const bits = { 'key share': PQS_IM.KEYSHR, share: PQS_IM.KEYSHR | PQS_IM.EXCL, 'no key update': PQS_IM.EXCL, update: PQS_IM.EXCL }[mode];
  const live = t.xmax && !(t.im & PQS_IM.XMAX_I) && PQS_xstate(s, t.xmax) === 'run' && t.xmax !== xid;
  const others = [];
  if (t.xmax && !(t.im & PQS_IM.XMAX_I)) { if (t.im & PQS_IM.MULTI) for (const mb of (s.multi[t.xmax] || [])) { if (PQS_xstate(s, mb.x) === 'run' && mb.x !== xid) others.push(mb); } else if (t.xmax !== xid && PQS_xstate(s, t.xmax) === 'run') others.push({ x: t.xmax, m: PQS_lockModeOf(t) }); }
  if (t.xmax === xid && !(t.im & PQS_IM.XMAX_I) && !(t.im & PQS_IM.LOCKONLY)) { x.writes[T.name] = 1; return; } // we already updated or deleted it
  if (others.length) {
    const mx = s.mxid++; s.multi[mx] = others.concat([{ x: xid, m: mode }]); t.xmax = mx; t.im = (t.im & ~(PQS_IM.KEYSHR | PQS_IM.EXCL)) | PQS_IM.MULTI | PQS_IM.LOCKONLY | PQS_IM.XMAX_I * 0; t.im &= ~PQS_IM.XMAX_I;
  } else {
    t.xmax = xid; t.cmax = x.cid; t.im = (t.im & ~(PQS_IM.XMAX_I | PQS_IM.XMAX_C | PQS_IM.KEYSHR | PQS_IM.EXCL | PQS_IM.MULTI)) | PQS_IM.LOCKONLY | bits;
    if (mode === 'update') t.im2 |= PQS_IM2.KEYS_UPD; else t.im2 &= ~PQS_IM2.KEYS_UPD;
  }
  PQS_wal(s, 24 + 10, 'lock'); x.wrote = true; x.writes[T.name] = x.writes[T.name] || 2;
}

/* ---------- table locks, waits, deadlocks ---------- */
const PQS_LM = ['AccessShareLock', 'RowShareLock', 'RowExclusiveLock', 'ShareUpdateExclusiveLock', 'ShareLock', 'ShareRowExclusiveLock', 'ExclusiveLock', 'AccessExclusiveLock'];
// conflict table: mode i conflicts with these modes
const PQS_LCONF = [[7], [6, 7], [4, 5, 6, 7], [3, 4, 5, 6, 7], [2, 3, 5, 6, 7], [2, 3, 4, 5, 6, 7], [1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7]];
const PQS_lname = i => PQS_LM[i];
const PQS_lidx = (n) => PQS_LM.findIndex(m => m.toLowerCase() === (n.toLowerCase().replace(/ /g, '') + 'lock'));
class PQS_Blocked { constructor(o) { Object.assign(this, o); } }
function PQS_heldBy(s, sess, rel) { return sess.held.filter(h => h.rel === rel && h.granted).map(h => h.mode); }
// Take a relation lock; throws PQS_Blocked when another session holds a conflicting one.
function PQS_lockRel(s, sess, rel, mode) {
  PQS_xbegin(s, sess);
  if (sess.held.some(h => h.rel === rel && h.mode >= mode && h.granted && PQS_LCONF[mode].every(c => PQS_LCONF[h.mode].includes(c)))) { return; }
  const blockers = [];
  for (const k in s.sess) { const o = s.sess[k]; if (o === sess) continue; for (const h of o.held) if (h.rel === rel && h.granted && PQS_LCONF[mode].includes(h.mode)) { blockers.push(o.id); break; } }
  // queue fairness: do not jump ahead of an earlier waiter that conflicts with us
  if (!blockers.length) for (const k in s.sess) { const o = s.sess[k]; if (o === sess || !o.pend || o.pend.rel !== rel) continue; if (PQS_LCONF[mode].includes(o.pend.mode) || PQS_LCONF[o.pend.mode].includes(mode)) { if (PQS_LCONF[mode].includes(o.pend.mode)) blockers.push(o.id); } }
  if (blockers.length) throw new PQS_Blocked({ kind: 'relation', rel, mode, on: [...new Set(blockers)] });
  sess.held.push({ rel, mode, granted: true, kind: 'relation' });
}
// Is `target` waiting (directly or through others) for `me`? Used to find deadlock cycles.
function PQS_waitsFor(s, sess) { return sess.pend && sess.pend.on ? sess.pend.on : []; }
function PQS_cycle(s, start, on) {
  const seen = new Set(), path = []; const dfs = (id, trail) => { if (id === start.id) return trail; if (seen.has(id)) return null; seen.add(id); const o = s.sess[id]; if (!o) return null; for (const n of PQS_waitsFor(s, o)) { const r = dfs(n, trail.concat([[id, n]])); if (r) return r; } return null; };
  for (const n of on) { const r = dfs(n, [[start.id, n]]); if (r) return r; }
  return null;
}
// Retry statements of blocked sessions whenever a transaction ends.
function PQS_wake(s) {
  for (const k of Object.keys(s.sess)) { const o = s.sess[k]; if (!o.pend) continue; if (!o.pend.on.some(id => s.sess[id] && PQS_stillBlocks(s, o, s.sess[id]))) s.queue.push(o.id); }
}
function PQS_stillBlocks(s, w, b) { if (w.pend.kind === 'relation') return b.held.some(h => h.rel === w.pend.rel && h.granted && PQS_LCONF[w.pend.mode].includes(h.mode)) && !!b.xact; if (w.pend.xids) return w.pend.xids.some(x => s.status[x] === undefined); return !!b.xact; }

/* ---------- VACUUM, ANALYZE bookkeeping ---------- */
function PQS_vacuumTable(s, sess, T, o) {
  const horizon = PQS_horizon(s); const before = { dead: 0, removed: 0, pages: T.pages.length };
  const vacuumLocal = () => {
    for (let pi = 0; pi < T.pages.length; pi++) {
      const p = T.pages[pi]; const lp0 = p.lp.map(l => l.f);
      PQS_prune(s, T, pi, horizon, true);
      // second heap pass: dead stubs have no index entries left, so they become unused
      let anyDead = false; for (const l of p.lp) if (l.f === 3) { l.f = 0; anyDead = true; }
      // truncate trailing unused line pointers
      while (p.lp.length && p.lp[p.lp.length - 1].f === 0) p.lp.pop();
      PQS_defrag(p);
      // freeze + visibility
      let allv = true, allf = true;
      for (const l of p.lp) { if (l.f !== 1) continue; const t = l.t; if (!PQS_vacVisible(s, t, horizon)) { allv = false; allf = false; continue; } if (!(t.frozen || t.im & PQS_IM.XMIN_C)) t.im |= PQS_IM.XMIN_C; if (t.xmax && !(t.im & PQS_IM.LOCKONLY) && !(t.im & PQS_IM.XMAX_I)) allv = false; if (!t.frozen && (o.freeze || s.xid - t.xmin > PQS_num(s, sess, 'vacuum_freeze_min_age'))) { if (o.freeze || true) { if (o.freeze) t.frozen = true; else allf = false; } } if (!t.frozen) allf = false; }
      T.vm[pi] = allv ? (allf ? 3 : 1) : 0; p.prune = 0;
      T.fsm[pi] = PQS_pageFree(p);
    }
    // truncate empty trailing pages
    while (T.pages.length > 1 && T.pages[T.pages.length - 1].lp.every(l => l.f !== 1) && o.truncate !== false) { T.pages.pop(); T.fsm.pop(); T.vm.pop(); }
    if (T.pages.length === 1 && T.pages[0].lp.every(l => l.f !== 1) && o.truncate !== false && T.pages[0].lp.length === 0) { /* an empty table keeps no pages */ T.pages.pop(); T.fsm.pop(); T.vm.pop(); }
  };
  vacuumLocal(); T.tgt = null;
  let live = 0, dead = 0; const snapAll = { xmin: s.xid, xmax: s.xid, xip: [], cid: 1e9 };
  for (const p of T.pages) for (const l of p.lp) if (l.f === 1) { if (PQS_vacVisible(s, l.t, s.xid)) live++; else if (!PQS_vacLive(s, l.t)) dead++; else live++; }
  T.relpages = T.pages.length; T.reltuples = live; T.relallvisible = T.vm.filter(v => v & 1).length; T.relallfrozen = T.vm.filter(v => v & 2).length; T.cnt.deadAtVac = dead;
  T.cnt.live = live; T.cnt.dead = dead; T.cnt.deadC = dead; T.cnt.lastVacuumXid = s.xid; T.cnt.vacuums = (T.cnt.vacuums || 0) + 1; T.cnt.lastVacuum = s.clock; T.cnt.insSinceVac = 0; T.cnt.vacMod = T.cnt.modsince; T.relfrozenxid = o.freeze || !T.relfrozenxid ? Math.min(s.xid, horizon) : T.relfrozenxid;
  if (o.full) T.relfrozenxid = Math.min(s.xid, horizon);
  PQS_wal(s, 200 + T.pages.length * 8, 'vacuum');
}
// all-visible: the inserter committed and nothing removes or locks the row
function PQS_vacVisible(s, t, horizon) { const st = (t.im & PQS_IM.XMIN_C) ? 'c' : PQS_xstate(s, t.xmin); if (st !== 'c' || t.xmin >= horizon) return false; if (t.xmax && !(t.im & PQS_IM.XMAX_I) && !(t.im & PQS_IM.LOCKONLY)) return false; return true; }
function PQS_vacLive(s, t) { if (t.xmax && !(t.im & PQS_IM.XMAX_I) && !(t.im & PQS_IM.LOCKONLY)) { const st = (t.im & PQS_IM.XMAX_C) ? 'c' : PQS_xstate(s, t.xmax); if (st === 'c') return false; } const sx = (t.im & PQS_IM.XMIN_C) ? 'c' : PQS_xstate(s, t.xmin); return sx !== 'a'; }
// Serializable snapshot isolation bookkeeping lives in pgcmd.js (PQS_sirDone is set there).
function PQS_sirDone() { }

;
// Statistics, the cost-based planner, the executor and EXPLAIN text of the PostgreSQL simulator.
// Cost formulas follow costsize.c and selfuncs.c for the paths the labs use. Every top-level name starts with PQS_.

let PQS_VER = 1; // unique version stamp for caches; bumped on every change to a table
const PQS_CACHE = new Map();
const PQS_bump = T => { T.ver = ++PQS_VER; if (PQS_CACHE.size > 40) PQS_CACHE.clear(); };

/* ---------- table and index helpers ---------- */
const PQS_colIx = (T, n) => T.cols.findIndex(c => c.n === n);
const PQS_tyWidth = c => ({ int2: 2, int4: 4, int8: 8, float4: 4, float8: 8, bool: 1, oid: 4, xid: 4, numeric: 32, text: 32, varchar: c.len ? Math.min(32, c.len) : 32, bpchar: c.len || 1 }[c.ty] || 8);
function PQS_liveCount(T) { let n = 0; for (const p of T.pages) for (const l of p.lp) if (l.f === 1) n++; return n; }
// Entries of a btree index: every stored version, sorted by key. Positions only (the tuples are looked up again).
function PQS_entries(s, T, I) {
  const key = T.oid + ':' + I.name + ':' + T.ver, hit = PQS_CACHE.get(key); if (hit) return hit;
  const out = [];
  for (let pi = 0; pi < T.pages.length; pi++) { const p = T.pages[pi]; for (let i = 0; i < p.lp.length; i++) { const l = p.lp[i]; if (l.f !== 1) continue; out.push({ pi, i, k: I.colIdx.map(c => l.t.v[c]) }); } }
  const dir = I.desc || [];
  out.sort((a, b) => { for (let c = 0; c < a.k.length; c++) { const x = a.k[c], y = b.k[c]; if (x === y) continue; if (x === null) return 1; if (y === null) return -1; const r = PQS_cmp(x, y); if (r) return dir[c] ? -r : r; } return a.pi - b.pi || a.i - b.i; });
  PQS_CACHE.set(key, out); return out;
}
// Size model of a btree index built in one pass (fillfactor 90, deduplication on for non-unique indexes).
function PQS_idxShape(s, T, I) {
  const key = 'shape:' + T.oid + ':' + I.name + ':' + T.ver, hit = PQS_CACHE.get(key); if (hit) return hit;
  const ents = PQS_entries(s, T, I).filter(e => { const t = T.pages[e.pi].lp[e.i].t; return !I.whereFn || I.whereFn(t.v); });
  const widthOf = v => { let o = 8, hasNull = false; const cols = I.colIdx.concat(I.incIdx || []); for (const c of cols) { const col = T.cols[c], x = v[c]; if (x === null) { hasNull = true; continue; } if (PQS_isText(col.ty)) { const n = PQS_blen(String(x)); o += n <= 126 ? n + 1 : n + 4; if (n > 126) o = (o + 3) & ~3; } else { const [sz, al] = PQS_TYLEN[col.ty] || [8, 8]; o = Math.ceil(o / al) * al + sz; } } return PQS_ALIGN(o + (hasNull ? 4 : 0)); };
  const items = [];
  if (I.unique || (I.incIdx && I.incIdx.length)) for (const e of ents) items.push(widthOf(T.pages[e.pi].lp[e.i].t.v) + 4);
  else { let i = 0; while (i < ents.length) { let j = i; const kk = ents[i].k; while (j < ents.length && ents[j].k.every((x, c) => x === kk[c] || (x !== null && kk[c] !== null && PQS_cmp(x, kk[c]) === 0))) j++; const c = j - i; const w = widthOf(T.pages[ents[i].pi].lp[ents[i].i].t.v); if (c === 1) items.push(w + 4); else { let left = c; while (left > 0) { const take = Math.min(left, 400); items.push(PQS_ALIGN(PQS_ALIGN(w) + 6 * take) + 4); left -= take; } } i = j; } }
  const usable = PQS_PAGE - 24 - 16, full = PQS_PAGE * 0.1; let leaves = 0, used = 0;
  for (const it of items) { if (used > 0 && usable - used - it < full + 20) { leaves++; used = 0; } used += it; }
  if (items.length || true) leaves++;
  let pages = 1 + leaves, height = 0, level = leaves;
  while (level > 1) { const per = Math.max(2, Math.floor(usable * 0.7 / 20)); level = Math.ceil(level / per); pages += level; height++; }
  const r = { tuples: ents.length, pages, height, leaves, items: items.length };
  PQS_CACHE.set(key, r); return r;
}
const PQS_relSize = T => T.pages.length * PQS_PAGE;
const PQS_idxSize = (s, T, I) => (T.pages.length || I.built ? PQS_idxShape(s, T, I).pages * PQS_PAGE : 8192);

/* ---------- ANALYZE ---------- */
function PQS_analyze(s, T) {
  const vals = T.cols.map(() => []); let n = 0, dead = 0;
  const snap = { xmin: s.xid, xmax: s.xid, xip: [], cid: 1e9 };
  for (let pi = 0; pi < T.pages.length; pi++) { const p = T.pages[pi]; for (const l of p.lp) { if (l.f !== 1) continue; const t = l.t; const st = (t.im & PQS_IM.XMIN_C) ? 'c' : PQS_xstate(s, t.xmin); if (st !== 'c') continue; if (t.xmax && !(t.im & PQS_IM.XMAX_I) && !(t.im & PQS_IM.LOCKONLY) && ((t.im & PQS_IM.XMAX_C) || PQS_xstate(s, t.xmax) === 'c')) { dead++; continue; } n++; for (let c = 0; c < T.cols.length; c++) vals[c].push(t.v[c]); } }
  const stats = T.cols.map((col, c) => PQS_colStats(T, col, vals[c], n));
  T.stats = stats; T.relpages = T.pages.length; T.reltuples = n; T.relallvisible = T.vm.filter(v => v & 1).length; T.relallfrozen = T.vm.filter(v => v & 2).length;
  T.cnt.analyzes = (T.cnt.analyzes || 0) + 1; T.cnt.lastAnalyze = s.clock; T.cnt.modsince = 0; T.cnt.live = n; T.cnt.dead = dead; T.cnt.deadC = dead;
  PQS_wal(s, 100, 'analyze');
}
function PQS_colStats(T, col, all, total) {
  const ty = col.ty, nn = all.filter(v => v !== null), nullfrac = total ? (total - nn.length) / total : 0;
  const st = { attname: col.n, ty, nullfrac, width: 4, nd: 0, mcv: [], mcf: [], hist: null, corr: null };
  if (!nn.length) { st.nd = 0; st.width = 0; return st; }
  st.width = ty === 'bool' ? 1 : PQS_isText(ty) ? Math.floor(nn.reduce((a, v) => { const b = PQS_blen(String(v)); return a + (b <= 126 ? b + 1 : b + 4); }, 0) / nn.length) : (PQS_TYLEN[ty] || [8])[0];
  const idx = nn.map((v, i) => i); const ord = nn.map((v, i) => [v, i]).sort((a, b) => PQS_cmp(a[0], b[0]) || a[1] - b[1]);
  // count duplicates
  const groups = []; for (let i = 0; i < ord.length;) { let j = i; while (j < ord.length && PQS_cmp(ord[j][0], ord[i][0]) === 0) j++; groups.push({ v: ord[i][0], c: j - i, first: i }); i = j; }
  const d = groups.length, nmult = groups.filter(g => g.c > 1).length, f1 = groups.filter(g => g.c === 1).length, N = nn.length;
  let nd; if (nmult === 0) nd = -1; else if (nmult === d) nd = d; else { const numer = N * d, denom = N - f1 + f1 * N / total; nd = Math.min(Math.max(Math.floor(numer / denom + 0.5), d), total); }
  if (nd > 0 && nd > 0.1 * total) nd = -(nd / total);
  st.nd = nd;
  const target = 100; const tracked = groups.filter(g => g.c > 1).sort((a, b) => b.c - a.c || a.first - b.first).slice(0, target);
  let nm = tracked.length; if (nd < 0 && nm === 0) nm = 0;
  const mcv = tracked.slice(0, nm);
  st.mcv = mcv.map(g => g.v); st.mcf = mcv.map(g => Math.fround(g.c / total));
  const inM = new Set(mcv.map(g => g.first));
  const rest = []; for (const g of groups) { if (inM.has(g.first)) continue; for (let k = 0; k < g.c; k++) rest.push(g.v); }
  if (rest.length >= 2 && !(ty === 'bool')) {
    const restD = groups.filter(g => !inM.has(g.first)).length; let nb = Math.min(target, restD - 0); if (nb < 1) nb = 1;
    const nh = Math.min(restD, target) + 1; if (restD >= 2) {
      const h = []; const delta = Math.floor((rest.length - 1) / (nh - 1)), deltafrac = (rest.length - 1) % (nh - 1); let pos = 0, posfrac = 0;
      for (let i = 0; i < nh; i++) { h.push(rest[pos]); pos += delta; posfrac += deltafrac; if (posfrac >= nh - 1) { pos++; posfrac -= nh - 1; } }
      st.hist = h;
    }
  }
  if (!(ty === 'bool') && N > 1) { // correlation between value order and physical order
    const pos = new Array(N); ord.forEach(([v, i], r) => { pos[i] = r; });
    let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0; const n = N; for (let i = 0; i < n; i++) { const x = i, y = pos[i]; sx += x; sy += y; sxy += x * y; sxx += x * x; syy += y * y; }
    const den = (n * sxx - sx * sx) * (n * syy - sy * sy); st.corr = den > 0 ? Math.fround((n * sxy - sx * sy) / Math.sqrt(den)) : 1;
    // ties: the rank of equal values is the mean position, as ANALYZE does
  }
  return st;
}
// Ranks for ties follow compute_scalar_stats: equal values share the same rank (first position).
function PQS_corrFix(T, col, all) { return null; }

/* ---------- selectivity ---------- */
const PQS_clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const PQS_rowEst = r => Math.max(1, Math.round(r));
function PQS_ndist(st, rows) { return st.nd < 0 ? Math.max(1, -st.nd * rows) : Math.max(1, st.nd); }
// Estimated fraction of rows satisfying expression e (AST) on table T (rel info `R`).
function PQS_sel(R, e) {
  const T = R.T, rows = R.tuples;
  const colOf = x => { if (x.k === 'col' && (!x.t || x.t === R.alias)) { const i = PQS_colIx(T, x.n); return i >= 0 ? i : -1; } return -1; };
  const constOf = x => (x.k === 'num' ? { v: x.v, ty: x.dec ? 'numeric' : 'int4' } : x.k === 'str' ? { v: x.v, ty: 'text' } : x.k === 'bool' ? { v: x.v, ty: 'bool' } : x.k === 'cast' && (x.a.k === 'str' || x.a.k === 'num') ? { v: PQS_cast(x.a.k === 'str' ? x.a.v : x.a.v, x.a.k === 'str' ? 'text' : 'int4', PQS_TYALIAS[x.ty] || x.ty), ty: PQS_TYALIAS[x.ty] || x.ty } : null);
  switch (e.k) {
    case 'and': return PQS_andSel(R, [e.a, e.b], true);
    case 'or': { const a = PQS_sel(R, e.a), b = PQS_sel(R, e.b); return PQS_clamp(a + b - a * b); }
    case 'not': return PQS_clamp(1 - PQS_sel(R, e.a));
    case 'bool': return e.v ? 1 : 0;
    case 'isnull': { const c = colOf(e.a); const st = c >= 0 && T.stats && T.stats[c]; const f = st ? st.nullfrac : 0.005; return e.not ? 1 - f : f; }
    case 'in': { const c = colOf(e.a); let t = 0; for (const x of e.list) t += PQS_sel(R, { k: 'op', o: '=', a: e.a, b: x }); t = PQS_clamp(t); return e.not ? 1 - t : t; }
    case 'between': return PQS_andSel(R, [{ k: 'op', o: '>=', a: e.a, b: e.lo }, { k: 'op', o: '<=', a: e.a, b: e.hi }], true);
    case 'like': return e.not ? 0.995 : 0.005 * (/^[^%_]+%$/.test(e.b.v || '') ? 2 : 1);
    case 'col': { const c = colOf(e); const st = c >= 0 && T.stats && T.stats[c]; if (st) { const i = st.mcv.findIndex(v => v === true); return i >= 0 ? st.mcf[i] : 0.5; } return 0.5; }
    case 'op': {
      let o = e.o, c = colOf(e.a), k = constOf(e.b);
      if (c < 0 || !k) { c = colOf(e.b); k = constOf(e.a); if (c >= 0 && k) o = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' }[o] || o; }
      if (o === '=' && (c < 0 || !k)) { const l = colOf(e.a), r = colOf(e.b); const side = l >= 0 && e.b.k === 'col' && e.b.t !== R.alias ? l : r >= 0 && e.a.k === 'col' && e.a.t !== R.alias ? r : -1; if (side >= 0) { const st2 = T.stats && T.stats[side]; if (st2) return 1 / PQS_ndist(st2, rows) * (1 - st2.nullfrac); if (PQS_isUniqueCol(R, side)) return 1 / Math.max(1, rows); return 0.005; } }
      if (c < 0 || !k) { // column = column or expression: default estimates
        if (o === '=') return 0.005; if (o === '<>') return 0.995; return 0.3333333333333333;
      }
      const st = T.stats && T.stats[c];
      if (!st && o === '=' && PQS_isUniqueCol(R, c)) return 1 / Math.max(1, rows);
      if (!st) return o === '=' ? 0.005 : o === '<>' ? 0.995 : 0.3333333333333333;
      return PQS_opSel(st, o, k.v, rows);
    }
    default: return 0.3333333333333333;
  }
}
function PQS_isUniqueCol(R, c) { const s = R.s; return !!s && R.T.idx.some(nm => { const I = s.indexes[nm]; return I.unique && I.colIdx.length === 1 && I.colIdx[0] === c && !I.where; }); }
function PQS_opSel(st, o, v, rows) {
  const nd = PQS_ndist(st, rows);
  const eq = () => { const i = st.mcv.findIndex(m => PQS_cmp(m, v) === 0); if (i >= 0) return st.mcf[i]; const sm = st.mcf.reduce((a, b) => a + b, 0); const rest = Math.max(1, nd - st.mcv.length); return PQS_clamp((1 - sm - st.nullfrac) / rest, 0, 1 - sm - st.nullfrac); };
  if (o === '=') return eq();
  if (o === '<>') return PQS_clamp(1 - eq() - st.nullfrac);
  // scalar inequality
  const sumc = st.mcf.reduce((a, b) => a + b, 0);
  const lt = (incl) => { // fraction of the non-null population with value < v (or <= v)
    let mcvSel = 0; st.mcv.forEach((m, i) => { const c = PQS_cmp(m, v); if (c < 0 || (incl && c === 0)) mcvSel += st.mcf[i]; });
    let hs = 0; const h = st.hist;
    if (h && h.length > 1) {
      const nb = h.length - 1; let k = -1;
      for (let i = 0; i < h.length; i++) { const c = PQS_cmp(h[i], v); if (c < 0 || (incl && c === 0 && false)) k = i; else break; }
      if (PQS_cmp(v, h[0]) < 0) hs = 0; else if (PQS_cmp(v, h[nb]) > 0) hs = 1;
      else { let bf = 0.5; if (k >= 0 && k < nb && typeof h[k] === 'number' && typeof v === 'number') { const lo = h[k], hi = h[k + 1]; bf = hi === lo ? 0.5 : PQS_clamp((v - lo) / (hi - lo)); } if (k < 0) k = 0; hs = (k + bf) / nb; if (incl && false) hs += 0; }
      if (!incl && k >= 1) hs -= 1 / Math.max(1, nd - st.mcv.length);
      hs = PQS_clamp(hs, 0.0001, 0.9999);
    } else hs = 0.5 * (st.hist ? 1 : 0) || (sumc >= 1 ? 0 : 0.3333);
    return PQS_clamp((1 - st.nullfrac - sumc) * hs + mcvSel, 0, 1);
  };
  if (o === '<') return lt(false);
  if (o === '<=') return lt(true);
  if (o === '>') return PQS_clamp(1 - st.nullfrac - lt(true));
  return PQS_clamp(1 - st.nullfrac - lt(false));
}
// AND of conditions: range pairs on one column combine as hi + lo - 1.
function PQS_andSel(R, list, flat) {
  const conj = []; const walk = x => { if (x.k === 'and') { walk(x.a); walk(x.b); } else conj.push(x); }; list.forEach(walk);
  let sel = 1; const lo = {}, hi = {}, used = new Set();
  const T = R.T;
  conj.forEach((c, i) => {
    if (c.k === 'op' && ['<', '<=', '>', '>='].includes(c.o) && c.a.k === 'col' && (c.b.k === 'num' || c.b.k === 'str')) { const key = c.a.n; if (c.o[0] === '>') (lo[key] = lo[key] || []).push([c, i]); else (hi[key] = hi[key] || []).push([c, i]); }
  });
  for (const key of Object.keys(lo)) if (hi[key]) { const a = PQS_sel(R, lo[key][0][0]), b = PQS_sel(R, hi[key][0][0]); const comb = a + b - 1; used.add(lo[key][0][1]); used.add(hi[key][0][1]); if (comb <= 0) sel *= 0.005; else sel *= comb; }
  conj.forEach((c, i) => { if (!used.has(i)) sel *= PQS_sel(R, c); });
  return PQS_clamp(sel);
}

/* ---------- paths ---------- */
const PQS_g = (s, sess, n) => PQS_num(s, sess, n);
function PQS_relInfo(s, sess, T, alias) {
  s = s || null;
  let pages = T.pages.length; const real = pages;
  if (T.reltuples < 0 && pages < 10) pages = 10; // never vacuumed or analyzed: the planner assumes at least 10 pages
  let tuples, width;
  if (T.reltuples >= 0) { tuples = T.reltuples; }
  else { // never analyzed: estimate from the file size
    const wid = T.cols.reduce((a, c) => a + PQS_tyWidth(c), 0); const tw = wid + 24 + 4; tuples = Math.floor((PQS_PAGE - PQS_PHDR) / tw) * Math.max(pages, pages ? 1 : 0); if (T.reltuples >= 0 && T.relpages > 0) tuples = Math.round(T.reltuples / T.relpages * pages);
    if (pages === 0) tuples = 0;
  }
  const rint = x => { const f = Math.floor(x), d = x - f; return d === 0.5 ? (f % 2 === 0 ? f : f + 1) : Math.round(x); }; // C rint(): halves round to even
  const cur = T.reltuples >= 0 && T.relpages > 0 && pages !== T.relpages ? rint(T.reltuples / T.relpages * pages) : tuples; // the planner scales by current size
  if (T.reltuples >= 0) tuples = pages === T.relpages || T.relpages === 0 ? T.reltuples : cur;
  return { T, s, alias, pages, tuples, cols: T.cols, widthOf: c => (T.stats && T.stats[c] && T.stats[c].width ? (T.stats[c].width) : PQS_tyWidth(T.cols[c])) };
}
const PQS_seqCost = (s, sess, R, nquals) => { const cpu = PQS_g(s, sess, 'cpu_tuple_cost'), op = PQS_g(s, sess, 'cpu_operator_cost'), sp = PQS_g(s, sess, 'seq_page_cost'); return R.pages * sp + R.tuples * cpu + R.tuples * nquals * op; };
// Mackert-Lohman estimate of heap pages fetched when `tuples` rows are read through an index.
function PQS_pagesFetched(s, sess, tuples, T, idxPages, totalPages) {
  const eff = PQS_g(s, sess, 'effective_cache_size'); T = T > 1 ? T : 1; let b = eff * T / totalPages; b = b <= 1 ? 1 : Math.ceil(b);
  let f; if (T <= b) { f = (2 * T * tuples) / (2 * T + tuples); f = f >= T ? T : Math.ceil(f); } else { const lim = (2 * T * b) / (2 * T - b); f = tuples <= lim ? (2 * T * tuples) / (2 * T + tuples) : b + (tuples - lim) * (T - b) / T; f = Math.ceil(f); }
  return f;
}
// Match quals to an index. Returns { eqCols, range: {col, lo, hi}, used: [quals], sel } or null when no leading column is constrained.
function PQS_indexQuals(R, I, conj, outerAlias) {
  const T = R.T, used = []; const m = [];
  const first = I.colIdx[0];
  const colName = c => T.cols[c].n;
  const asKey = (q) => { if (q.k === 'op' && ['=', '<', '<=', '>', '>='].includes(q.o)) { let c = q.a, v = q.b, o = q.o; const isC = x => x.k === 'col' && (!x.t || x.t === R.alias) && PQS_colIx(T, x.n) >= 0; const isK = x => x.k === 'num' || x.k === 'str' || x.k === 'bool' || (x.k === 'cast' && (x.a.k === 'str' || x.a.k === 'num')) || (x.k === 'col' && outerAlias && x.t && x.t !== R.alias); if (!(isC(c) && isK(v))) { if (isC(v) && isK(c)) { [c, v] = [v, c]; o = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' }[o] || o; } else return null; } return { col: PQS_colIx(T, c.n), o, v, q }; } return null; };
  const keyed = conj.map(asKey).filter(Boolean);
  const eqCols = []; const eqQ = [];
  for (let pos = 0; pos < I.colIdx.length; pos++) {
    const c = I.colIdx[pos]; const eq = keyed.find(k => k.col === c && k.o === '=');
    if (eq) { eqCols.push(eq); used.push(eq.q); continue; }
    const rng = keyed.filter(k => k.col === c && k.o !== '=');
    if (rng.length) { rng.forEach(r => used.push(r.q)); return { eq: eqCols, range: { col: c, qs: rng }, used }; }
    break;
  }
  if (!eqCols.length) return null;
  return { eq: eqCols, range: null, used };
}
function PQS_predImplied(I, conj) { if (!I.where) return true; const t = PQS_dep(I.where), d = x => PQS_dep(x); return conj.some(c => d(c) === t); }

/* ---------- the planner: one base relation ---------- */
// need: set of column indexes the query needs from this relation (for index-only scans and widths)
function PQS_basePaths(s, sess, R, conj, need, order, limit, outerAlias, loops) {
  const cpuT = PQS_g(s, sess, 'cpu_tuple_cost'), cpuI = PQS_g(s, sess, 'cpu_index_tuple_cost'), op = PQS_g(s, sess, 'cpu_operator_cost'), rp = PQS_g(s, sess, 'random_page_cost'), sp = PQS_g(s, sess, 'seq_page_cost');
  const T = R.T, on = n => PQS_setting(s, sess, n) !== 'off';
  const selAll = conj.length ? PQS_andSel(R, conj) : 1; const outRows = PQS_rowEst(R.tuples * selAll);
  const width = [...need].reduce((a, c) => a + R.widthOf(c), 0);
  const paths = []; const loopsN = loops || 1; const DIS = 1e10;
  const isJoinQ = q => PQS_aliasesOf(q).size > 1;
  // quals that must be tested on the heap tuple, cheapest first (integer comparisons before text)
  const orderQuals = qs => qs.map((q, i) => [q, i]).sort((a, b) => PQS_qualCost(a[0]) - PQS_qualCost(b[0]) || a[1] - b[1]).map(x => x[0]);
  if (!outerAlias) paths.push({ t: 'Seq Scan', R, T, filter: orderQuals(conj), startup: on('enable_seqscan') ? 0 : DIS, total: PQS_seqCost(s, sess, R, conj.length) + (on('enable_seqscan') ? 0 : DIS), rows: outRows, width, order: null, disabled: !on('enable_seqscan') });
  const totalTablePages = Math.max(1, R.pages + (R.extraPages || 0));
  for (const nm of T.idx.slice().reverse()) { // PostgreSQL lists a table's indexes newest first; on equal cost the first path found wins
    const I = s.indexes[nm]; if (I.method !== 'btree') continue;
    const impl = I.where ? conj.filter(c => PQS_dep(c) === PQS_dep(I.where)) : []; if (I.where && !impl.length) continue;
    const shape0 = PQS_idxShape(s, T, I), shape = Object.assign({}, shape0, { tuples: T.reltuples >= 0 && T.stats ? shape0.tuples : R.tuples }), iq = PQS_indexQuals(R, I, conj, outerAlias);
    const ordered = order && !outerAlias && PQS_orderMatch(R, I, order);
    if (!iq && !ordered) continue;
    const idxQuals = iq ? iq.used : [];
    const rest = orderQuals(conj.filter(c => !idxQuals.includes(c) && !impl.includes(c) && !(outerAlias && isJoinQ(c))));
    const idxSel = iq ? PQS_andSel(R, iq.used.concat(impl)) : (impl.length ? PQS_andSel(R, impl) : 1);
    const unique1 = !!iq && I.unique && iq.eq.length === I.colIdx.length;
    let numIdxTuples = iq || impl.length ? idxSel * R.tuples : R.tuples; if (unique1) numIdxTuples = 1; numIdxTuples = PQS_rowEst(numIdxTuples);
    const descent = Math.ceil(Math.log2(Math.max(2, shape.tuples))) * op + (shape.height + 1) * 50 * op;
    const qualOp = op * idxQuals.length;
    let nIdxPagesCost; // per-loop cost of the index pages (amortised when the scan repeats, as for the inner side of a nested loop)
    if (loopsN > 1) { const pf = PQS_pagesFetched(s, sess, numIdxTuples * loopsN, shape.pages, shape.pages, totalTablePages); nIdxPagesCost = pf * rp / loopsN; }
    else nIdxPagesCost = Math.max(1, Math.ceil(numIdxTuples * shape.pages / Math.max(1, shape.tuples))) * rp;
    const idxRun = nIdxPagesCost + numIdxTuples * (cpuI + qualOp);
    const fetchedSel = iq || impl.length ? PQS_andSel(R, idxQuals.concat(impl)) : 1; const tuplesFetched = PQS_rowEst(R.tuples * fetchedSel);
    const col = T.stats && T.stats[I.colIdx[0]]; const corr = col && col.corr !== null && col.corr !== undefined ? col.corr : 0; const csq = I.colIdx.length === 1 ? corr * corr : 0;
    const cpuPer = cpuT + rest.length * op;
    let maxIO, minIO; const pf1 = PQS_pagesFetched(s, sess, tuplesFetched, R.pages, shape.pages, totalTablePages); const pfSel = Math.ceil(fetchedSel * R.pages);
    if (loopsN > 1) { const pfl = PQS_pagesFetched(s, sess, tuplesFetched * loopsN, R.pages, shape.pages, totalTablePages); maxIO = (pfl * rp) / loopsN; minIO = (rp + Math.max(0, pfSel - 1) * sp) / loopsN; }
    else { maxIO = pf1 * rp; minIO = rp + Math.max(0, pfSel - 1) * sp; }
    const io = maxIO + csq * (minIO - maxIO);
    const covering = [...need].every(c => I.colIdx.includes(c) || (I.incIdx || []).includes(c));
    const ord = ordered ? { I, dir: ordered } : null;
    if (covering) {
      const allvis = R.pages && T.relpages ? Math.min(1, (T.relallvisible || 0) / T.relpages) : 0;
      paths.push({ t: 'Index Only Scan', R, T, I, iq, filter: rest, startup: descent, total: descent + idxRun + io * (1 - allvis) + tuplesFetched * cpuPer, rows: outRows, width, order: ord, backward: ordered === 'back', unique1, kind: 'ios', disabled: !on('enable_indexonlyscan') });
      const last = paths[paths.length - 1]; if (last.disabled) { last.total += DIS; last.startup += DIS; }
    }
    { const pth = { t: 'Index Scan', R, T, I, iq, filter: rest, startup: descent, total: descent + idxRun + io + tuplesFetched * cpuPer, rows: outRows, width, order: ord, backward: ordered === 'back', unique1, kind: 'is', disabled: !on('enable_indexscan') }; if (pth.disabled) { pth.total += DIS; pth.startup += DIS; } paths.push(pth); }
    if (iq && !unique1) {
      const tf = PQS_rowEst(R.tuples * idxSel); const T0 = Math.max(R.pages, 1); let pages = (2 * T0 * tf) / (2 * T0 + tf); pages = pages >= T0 ? T0 : Math.ceil(pages);
      const cpp = pages >= 2 ? rp - (rp - sp) * Math.sqrt(pages / T0) : rp;
      const bmIdx = descent + idxRun; const recheck = idxQuals.concat(impl);
      const pth = { t: 'Bitmap Heap Scan', R, T, I, iq, filter: rest, recheck, startup: bmIdx + 0.1 * op * numIdxTuples, total: bmIdx + 0.1 * op * numIdxTuples + pages * cpp + tf * (cpuT + (rest.length + recheck.length) * op), rows: outRows, width, order: null, bmCost: bmIdx, bmRows: tf, pagesEst: pages, kind: 'bm', disabled: !on('enable_bitmapscan') };
      if (pth.disabled) { pth.total += DIS; pth.startup += DIS; } paths.push(pth);
    }
  }
  return paths;
}
// relative cost of evaluating a qual (PostgreSQL sorts cheaper quals first)
function PQS_qualCost(q) { let c = 0; const w = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(w); if (x.k === 'op' || x.k === 'like' || x.k === 'in' || x.k === 'between') c += (x.k === 'like' ? 3 : 1); if (x.k === 'str') c += 0.5; for (const k of Object.keys(x)) w(x[k]); }; w(q); return c; }
function PQS_orderMatch(R, I, order) { // does the index produce rows in ORDER BY order? returns 'fwd' | 'back' | null
  if (!order.length || I.colIdx.length < order.length) return null; const T = R.T;
  let fwd = true, back = true;
  for (let i = 0; i < order.length; i++) { const o = order[i]; if (o.col !== I.colIdx[i]) return null; const idxDesc = !!(I.desc || [])[i]; const want = o.dir === 'desc'; if (want !== idxDesc) fwd = false; else back = false; }
  return fwd ? 'fwd' : back ? 'back' : null;
}

/* ---------- executor ---------- */
function PQS_rowOf(T, pi, i, t) { const r = t.v.slice(); while (r.length < T.cols.length) { const mc = T.cols[r.length].missing; r.push(mc === undefined ? null : mc); } r.push([pi, i + 1], t.xmin, t.xmax); r.tup = t; return r; }
function PQS_ensure(n) { if (!n.act) n.act = { rows: 0, loops: 0, removed: 0, fetches: 0, blocks: 0, buf: 0, rechecked: 0, idxbuf: 0 }; return n.act; }
function PQS_exec(n, X) {
  const a = PQS_ensure(n); a.loops++;
  let rows;
  switch (n.t) {
    case 'Seq Scan': {
      if (n.sys) { rows = n.gen(X); if (n.ff) { const before = rows.length; rows = rows.filter(r => n.ff(r, X)); a.removed += before - rows.length; } break; }
      const T = n.T; rows = []; const out = [];
      const pages = PQS_scanVisible(X.s, X.sess, X.snap, T, out);
      a.buf += pages;
      for (const [pi, i, t] of out) { const r = PQS_rowOf(T, pi, i, t); if (n.ff && !n.ff(r, X)) { a.removed++; continue; } rows.push(r); }
      X.s.stat.seqscan[T.name] = (X.s.stat.seqscan[T.name] || 0) + 1; T.cnt.seqScans = (T.cnt.seqScans || 0) + 1; T.cnt.seqRead = (T.cnt.seqRead || 0) + out.length;
      if (X.sess.xact && X.sess.xact.iso === 'serializable') X.sess.xact.reads[T.name] = 1;
      break;
    }
    case 'Index Scan': case 'Index Only Scan': case 'Bitmap Heap Scan': {
      const T = n.T, I = n.I; const ents = PQS_entries(X.s, T, I); rows = [];
      const [lo, hi] = PQS_idxRange(X, n, ents);
      let cand = ents.slice(lo, hi); if (n.backward) cand = cand.reverse();
      if (n.t === 'Bitmap Heap Scan') cand.sort((x, y) => x.pi - y.pi || x.i - y.i);
      const pagesSeen = new Set(); const T2 = X.s.tables[T.name];
      T.cnt.idxScans = (T.cnt.idxScans || 0) + 1; X.s.stat.idxscan[I.name] = (X.s.stat.idxscan[I.name] || 0) + 1; X.s.stat.idxtup[I.name] = (X.s.stat.idxtup[I.name] || 0) + cand.length; T.cnt.idxFetch = (T.cnt.idxFetch || 0) + cand.length;
      if (X.sess.xact && X.sess.xact.iso === 'serializable') X.sess.xact.reads[T.name] = 1;
      for (const e of cand) {
        const l = T.pages[e.pi].lp[e.i]; if (!l || l.f !== 1) continue; const t = l.t;
        if (n.t === 'Index Only Scan') { const vm = T.vm[e.pi] & 1; if (!vm) { a.fetches++; pagesSeen.add(e.pi); } }
        else pagesSeen.add(e.pi);
        if (!PQS_visible(X.s, X.sess, X.snap, T, t)) continue;
        if (I.whereFn && !I.whereFn(t.v)) continue;
        const r = PQS_rowOf(T, e.pi, e.i, t);
        if (n.recheckF && !n.recheckF(r, X)) { a.rechecked++; continue; }
        if (n.ff && !n.ff(r, X)) { a.removed++; continue; }
        rows.push(r);
      }
      a.blocks += pagesSeen.size; a.buf += pagesSeen.size + (n.t === 'Index Only Scan' ? 0 : 0); a.idxbuf += Math.max(1, (PQS_idxShape(X.s, T, I).height + 1));
      break;
    }
    case 'Result': rows = [[]]; break;
    case 'Sort': {
      const inp = PQS_exec(n.kids[0], X); rows = inp.slice();
      rows.sort((x, y) => { for (const k of n.keys) { const a1 = k.f(x, X), b1 = k.f(y, X); if (a1 === b1) continue; if (a1 === null) return k.nullsFirst ? -1 : 1; if (b1 === null) return k.nullsFirst ? 1 : -1; const c = PQS_cmp(a1, b1); if (c) return k.desc ? -c : c; } return 0; });
      a.sortRows = rows.length; break;
    }
    case 'Limit': { const inp = PQS_exec(n.kids[0], X); const off = n.off ? n.off.f([], X) : 0, lim = n.lim ? n.lim.f([], X) : null; rows = inp.slice(off, lim === null ? undefined : off + lim); PQS_pulled(n.kids[0], rows.length + off); break; }
    case 'Nested Loop': {
      const outer = PQS_exec(n.kids[0], X); rows = [];
      const inner = n.kids[1], innerRows = n.matInner ? PQS_exec(inner, X) : null;
      for (const o of outer) {
        const save = X.outer; X.outer = o;
        const ir = innerRows || PQS_exec(inner, X); X.outer = save; let matched = false;
        for (const i of ir) { const r = o.concat(i); if (n.cond && n.cond(r, X) !== true) { continue; } matched = true; rows.push(r); }
        if (!matched && n.left) rows.push(o.concat(n.nullRow));
      }
      break;
    }
    case 'Hash Join': {
      const outer = PQS_exec(n.kids[0], X), inner = PQS_exec(n.kids[1], X); rows = []; const h = new Map();
      for (const i of inner) { const k = n.ikey(i, X); if (k === null) continue; const key = typeof k + ':' + k; if (!h.has(key)) h.set(key, []); h.get(key).push(i); }
      for (const o of outer) { const k = n.okey(o, X); let matched = false; if (k !== null) for (const i of h.get(typeof k + ':' + k) || []) { const r = o.concat(i); if (n.cond && n.cond(r, X) !== true) continue; matched = true; rows.push(r); } if (!matched && n.left) rows.push(o.concat(n.nullRow)); }
      break;
    }
    case 'Merge Join': {
      const outer = PQS_exec(n.kids[0], X), inner = PQS_exec(n.kids[1], X); rows = []; let j = 0;
      for (const o of outer) {
        const k = n.okey(o, X); let matched = false;
        if (k !== null) { while (j < inner.length && (n.ikey(inner[j], X) === null || PQS_cmp(n.ikey(inner[j], X), k) < 0)) j++; for (let m = j; m < inner.length && n.ikey(inner[m], X) !== null && PQS_cmp(n.ikey(inner[m], X), k) === 0; m++) { const r = o.concat(inner[m]); if (n.cond && n.cond(r, X) !== true) continue; matched = true; rows.push(r); } }
        if (!matched && n.left) rows.push(o.concat(n.nullRow));
      }
      break;
    }
    case 'Hash': rows = PQS_exec(n.kids[0], X); break;
    case 'Materialize': rows = PQS_exec(n.kids[0], X); break;
    case 'Aggregate': case 'HashAggregate': case 'GroupAggregate': rows = PQS_execAgg(n, X); break;
    case 'LockRows': rows = PQS_lockRows(X, n, PQS_exec(n.kids[0], X)); break;
    case 'Function Scan': { rows = n.gen(X); if (n.ff) { const before = rows.length; rows = rows.filter(r => n.ff(r, X)); a.removed += before - rows.length; } break; }
    default: PQS_fail('internal: unknown plan node ' + n.t, 'XX000');
  }
  if (n.t !== 'Hash') a.rows += rows.length; else a.rows += rows.length;
  return rows;
}
function PQS_idxRange(X, n, ents) { // binary-search the entries that satisfy the index condition prefix
  const iq = n.iq; if (!iq) return [0, ents.length];
  const eqv = iq.eq.map(k => n.kvals(k, X)); const I = n.I;
  const cmpPrefix = (e, vals, ncol) => { for (let c = 0; c < ncol; c++) { const x = e.k[c]; if (x === null) return 1; const r = PQS_cmp(x, vals[c]); if (r) return (I.desc || [])[c] ? -r : r; } return 0; };
  const lowerBound = (pred) => { let lo = 0, hi = ents.length; while (lo < hi) { const m = (lo + hi) >> 1; if (pred(ents[m])) lo = m + 1; else hi = m; } return lo; };
  const ne = eqv.length;
  if (eqv.some(v => v === null)) return [0, 0];
  let start = lowerBound(e => cmpPrefix(e, eqv, ne) < 0), end = lowerBound(e => cmpPrefix(e, eqv, ne) <= 0);
  if (iq.range) {
    const c = iq.range.col, pos = ne; const sub = ents.slice(start, end); let s0 = 0, e0 = sub.length;
    for (const q of iq.range.qs) {
      const v = n.rvals(q, X); if (v === null) return [0, 0]; const desc = (I.desc || [])[pos];
      const f = (cmpf) => { let lo = 0, hi = sub.length; while (lo < hi) { const m = (lo + hi) >> 1; if (cmpf(sub[m])) lo = m + 1; else hi = m; } return lo; };
      const key = e => e.k[pos]; const cm = e => { const x = key(e); if (x === null) return 2; const r = PQS_cmp(x, v); return desc ? -r : r; };
      const lower = (q.o === '>' || q.o === '>=') !== !!desc; // is this a lower bound in index order?
      const strict = q.o === '>' || q.o === '<';
      if (lower) s0 = Math.max(s0, f(e => { const r = cm(e); return r === 2 ? false : (strict ? r <= 0 : r < 0); }));
      else e0 = Math.min(e0, f(e => { const r = cm(e); return r === 2 ? false : (strict ? r < 0 : r <= 0); }));
    }
    // nulls sort last: exclude them from open ended ranges
    let hi2 = e0; while (hi2 > s0 && sub[hi2 - 1].k[pos] === null) hi2--;
    return [start + s0, start + Math.max(s0, hi2)];
  }
  return [start, end];
}
function PQS_execAgg(n, X) {
  const inp = PQS_exec(n.kids[0], X); const G = n.G; const groups = new Map(); const order = [];
  const gk = n.gkeys;
  for (const r of inp) { const key = gk.length ? JSON.stringify(gk.map(f => f(r, X))) : ''; let g = groups.get(key); if (!g) { g = { first: r, rows: [], key }; groups.set(key, g); order.push(g); } g.rows.push(r); }
  if (!inp.length && !gk.length) { const g = { first: [], rows: [], key: '' }; groups.set('', g); order.push(g); }
  let list = order;
  if (n.t === 'GroupAggregate') list = order; else if (n.t === 'HashAggregate') list = order;
  const out = [];
  for (const g of list) {
    g.res = n.aggs.map(ag => PQS_aggRun(ag, g.rows, X));
    G.cur = g;
    if (n.havingF && n.havingF(g.first, X) !== true) continue;
    out.push(n.proj.map(f => f(g.first, X)));
  }
  n.sortedOut = out;
  return out;
}
function PQS_aggRun(ag, rows, X) {
  let vals = ag.star ? rows.map(() => 1) : rows.map(r => ag.arg.f(r, X)).filter(v => v !== null);
  if (ag.distinct) { const seen = new Set(); vals = vals.filter(v => { const k = typeof v + v; if (seen.has(k)) return false; seen.add(k); return true; }); }
  switch (ag.n) {
    case 'count': return vals.length;
    case 'sum': return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
    case 'avg': return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    case 'min': return vals.length ? vals.reduce((a, b) => PQS_cmp(b, a) < 0 ? b : a) : null;
    case 'max': return vals.length ? vals.reduce((a, b) => PQS_cmp(b, a) > 0 ? b : a) : null;
    case 'bool_and': return vals.length ? vals.every(Boolean) : null;
    case 'bool_or': return vals.length ? vals.some(Boolean) : null;
    case 'string_agg': return vals.length ? vals.join(ag.extra ? ag.extra.f([], X) : ',') : null;
  }
  return null;
}

// A Limit stops pulling from streaming children: their actual row counts are what was pulled, not what they could produce.
function PQS_pulled(k, n) { while (k) { const a = k.act; if (a && a.loops === 1 && a.rows > n) a.rows = n; if (['LockRows', 'Index Scan', 'Index Only Scan', 'Seq Scan'].includes(k.t) && k.t !== 'LockRows') break; if (k.t === 'LockRows' || k.t === 'Sort') { if (k.t === 'Sort') break; k = k.kids[0]; continue; } break; } }

;
// Query layer of the PostgreSQL simulator: plans a SELECT (scans, joins, aggregates, sort, limit, row locks), runs INSERT / UPDATE /
// DELETE, and prints EXPLAIN text. Every top-level name starts with PQS_.

const PQS_SCOPE_SYS = [['ctid', 'tid'], ['xmin', 'xid'], ['xmax', 'xid']];
// A FROM entry: a real table, a catalog view, or a set-returning function.
function PQS_relFrom(s, sess, tr, X) {
  const T = s.tables[tr.name];
  if (T && !tr.fn) {
    const cols = T.cols.map(c => ({ t: tr.alias, n: c.n, ty: c.ty })).concat(PQS_SCOPE_SYS.map(([n, ty]) => ({ t: tr.alias, n, ty, sys: true })));
    s.relPos = s.relPos || {}; s.relPos[tr.name] = tr.pos;
    return { kind: 'table', alias: tr.alias, name: tr.name, T, cols, R: PQS_relInfo(s, sess, T, tr.alias), join: tr.join, on: tr.on, pos: tr.pos };
  }
  const gen = tr.fn ? PQS_FNTAB[tr.name] : PQS_SYS[tr.name];
  if (!gen) PQS_E(tr.fn ? 'function ' + tr.name + '(' + tr.fn.args.map(() => 'unknown').join(', ') + ') does not exist' : 'relation "' + tr.name + '" does not exist', tr.fn ? '42883' : '42P01', tr.pos);
  const g = gen(s, sess, tr.fn ? tr.fn.args.map(a => PQS_compile(a, { cols: [] }, { s, sess }).f([])) : []);
  return { kind: tr.fn ? 'fn' : 'sys', alias: tr.alias, name: tr.name, gen, g, cols: g.cols.map(c => ({ t: tr.alias, n: tr.fn && g.cols.length === 1 && tr.alias !== tr.name ? tr.alias : c.n, ty: c.ty })), join: tr.join, on: tr.on, pos: tr.pos, fnName: tr.name };
}
const PQS_aliasesOf = e => { const out = new Set(); const w = x => { if (!x || typeof x !== 'object') return; if (x.k === 'col') out.add(x.t || null); for (const k of Object.keys(x)) { const v = x[k]; if (Array.isArray(v)) v.forEach(w); else if (v && typeof v === 'object') w(v); } }; w(e); return out; };
// Qualify every column with the alias of the relation it belongs to (so join quals can be classified).
function PQS_qualify(e, rels) {
  const w = x => { if (!x || typeof x !== 'object') return x; if (Array.isArray(x)) return x.map(w); if (x.k === 'col') { const hits = rels.filter(r => (!x.t || r.alias === x.t) && r.cols.some(c => c.n === x.n && !c.sys)); const sysHits = hits.length ? hits : rels.filter(r => (!x.t || r.alias === x.t) && r.cols.some(c => c.n === x.n)); if (!x.t && sysHits.length > 1) PQS_E('column reference "' + x.n + '" is ambiguous', '42702', x.pos); if (!sysHits.length) { if (x.t && !rels.some(r => r.alias === x.t)) PQS_E('missing FROM-clause entry for table "' + x.t + '"', '42P01', x.pos); PQS_colMissing({ cols: rels.flatMap(r => r.cols) }, x); } return Object.assign({}, x, { t: sysHits[0].alias }); } const o = {}; for (const k of Object.keys(x)) o[k] = w(x[k]); return o; };
  return w(e);
}
const PQS_conjuncts = (e, out = []) => { if (!e) return out; if (e.k === 'and') { PQS_conjuncts(e.a, out); PQS_conjuncts(e.b, out); } else if (e.k === 'between' && !e.not) { out.push({ k: 'op', o: '>=', a: e.a, b: e.lo, pos: e.pos }, { k: 'op', o: '<=', a: e.a, b: e.hi, pos: e.pos }); } else out.push(e); return out; };
const PQS_scopeOf = rels => ({ cols: rels.flatMap(r => r.cols) });
const PQS_nullRow = rels => rels.flatMap(r => r.cols.map(() => null));

/* ---------- planning ---------- */
function PQS_nodeFor(s, sess, p, rel, ctx) { // turn a path into a plan node with compiled closures
  const scope = PQS_scopeOf([rel]); const n = Object.assign({ kids: [] }, p, { rels: [rel] });
  const comp = es => { if (!es.length) return null; const fs = es.map(e => PQS_compile(e, scope, ctx)); return (r, X) => { for (const f of fs) if (f.f(r) !== true) return false; return true; }; };
  n.ff = comp(p.filter || []);
  if (p.iq) {
    const outerScope = ctx.outerScope;
    const comp2 = e => { const side = PQS_aliasesOf(e); return side.has(rel.alias) ? PQS_compile(e, scope, ctx) : PQS_compile(e, outerScope || { cols: [] }, ctx); };
    n.kvals = (k, X) => { const f = PQS_compile(k.q.a.k === 'col' && PQS_aliasesOf(k.q.a).has(rel.alias) && k.q.a.t === rel.alias ? k.q.b : k.q.a, outerScope || { cols: [] }, ctx); return f.f(X.outer || []); };
    n.rvals = (q, X) => { const v = q.v; const f = PQS_compile(v, outerScope || { cols: [] }, ctx); return f.f(X.outer || []); };
    // pre-compile key expressions once
    n.kcomp = p.iq.eq.map(k => PQS_compile(k.v, outerScope || { cols: [] }, ctx)); n.kvals = (k, X) => n.kcomp[p.iq.eq.indexOf(k)].f(X.outer || []);
    n.rcomp = new Map(); if (p.iq.range) for (const q of p.iq.range.qs) n.rcomp.set(q, PQS_compile(q.v, outerScope || { cols: [] }, ctx)); n.rvals = (q, X) => { const v = n.rcomp.get(q).f(X.outer || []); return PQS_cast(v, n.rcomp.get(q).ty, rel.T.cols[p.iq.range.col].ty); };
    // coerce equality keys to the column type
    n.kvalsRaw = n.kvals; n.kvals = (k, X) => { const c = n.kcomp[p.iq.eq.indexOf(k)]; const v = c.f(X.outer || []); return v === null ? null : PQS_cast(v, c.ty, rel.T.cols[k.col].ty); };
    if (p.t === 'Bitmap Heap Scan') n.recheckF = comp(p.recheck);
  }
  n.condText = (p.iq ? p.iq.used : []).map(q => PQS_dep(q, { qual: ctx.qual }));
  return n;
}
function PQS_scanNode(s, sess, rel, conj, need, ctx, order, limit, outer) {
  if (rel.kind !== 'table') { // catalog views and functions: a plain scan with a filter
    const scope = PQS_scopeOf([rel]); const fs = conj.map(e => PQS_compile(e, scope, ctx));
    const n = { t: rel.kind === 'fn' ? 'Function Scan' : 'Seq Scan', rels: [rel], kids: [], startup: 0, total: 10, rows: rel.g.rows.length || 1, width: 32, ff: fs.length ? (r => fs.every(f => f.f(r) === true)) : null, filter: conj, sys: true, T: null };
    n.gen = (X) => rel.gen(X.s, X.sess, rel.g.args || []).rows.map(r => r.slice()); return n;
  }
  const paths = PQS_basePaths(s, sess, rel.R, conj, need, order, limit, outer ? outer.alias : null, outer ? outer.loops : 1);
  const op = PQS_g(s, sess, 'cpu_operator_cost');
  const eff = p => { if (!order) return p.total; if (p.order) return limit ? p.startup + (p.total - p.startup) * Math.min(1, limit / Math.max(1, p.rows)) : p.total; const n = Math.max(2, p.rows); return p.total + 2 * op * n * (limit && limit * 2 < n ? Math.log2(2 * limit) : Math.log2(n)) + op * n; };
  if (!paths.length) return null;
  paths.sort((a, b) => eff(a) - eff(b) || a.startup - b.startup);
  return PQS_nodeFor(s, sess, paths[0], rel, ctx);
}
function PQS_sortNode(s, sess, kid, keys, ctx, bound) {
  const op = PQS_g(s, sess, 'cpu_operator_cost'); const tup = Math.max(2, kid.rows); const cmp = 2 * op;
  const startup = kid.total + (bound ? cmp * tup * Math.log2(2 * bound) : cmp * tup * Math.log2(tup)) + (PQS_setting(s, sess, 'enable_sort') === 'off' ? 1e10 : 0);
  return { t: 'Sort', kids: [kid], keys, startup, total: startup + op * tup, rows: kid.rows, width: kid.width, rels: kid.rels, sortText: keys.map(k => k.text), bounded: bound };
}
function PQS_joinSel(s, sess, A, rel, quals, relRows, leftRows) {
  let sel = 1; const keys = [];
  for (const q of quals) {
    if (q.k === 'op' && q.o === '=' && q.a.k === 'col' && q.b.k === 'col') {
      const la = PQS_aliasesOf(q.a), lb = PQS_aliasesOf(q.b); let l, r;
      if (la.has(rel.alias) && !lb.has(rel.alias) && !la.has(null)) { r = q.a; l = q.b; } else if (lb.has(rel.alias) && !la.has(rel.alias)) { r = q.b; l = q.a; } else { sel *= 0.005; continue; }
      const ra = A.find(x => x.alias === l.t) || null; const nd1 = PQS_colNd(ra, l, leftRows), nd2 = PQS_colNd(rel, r, relRows);
      const nf = (rr, c) => { const st = rr && rr.T && rr.T.stats && rr.T.stats[PQS_colIx(rr.T, c.n)]; return st ? 1 - st.nullfrac : 1; };
      sel *= (1 / Math.max(nd1, nd2, 1)) * nf(ra, l) * nf(rel, r); keys.push({ l, r, q });
    } else sel *= PQS_sel(Object.assign({}, rel.R || { T: { stats: null, cols: [] }, tuples: 1000, alias: rel.alias }), q);
  }
  return { sel, keys };
}
function PQS_colNd(rel, c, rows) { if (!rel || !rel.T) return 200; const i = PQS_colIx(rel.T, c.n); const st = rel.T.stats && rel.T.stats[i]; if (!st) return Math.min(200, Math.max(1, rows)); return Math.min(PQS_ndist(st, rel.R.tuples), Math.max(1, rows)); }

function PQS_planFrom(s, sess, rels, whereConj, joinQuals, ctx, needOf, order, limit) {
  const cpuT = PQS_g(s, sess, 'cpu_tuple_cost'), op = PQS_g(s, sess, 'cpu_operator_cost');
  const single = a => { const set = PQS_aliasesOf(a); return set.size === 1 ? [...set][0] : null; };
  const baseConj = r => whereConj.filter(c => single(c) === r.alias).concat(joinQuals.filter(c => single(c) === r.alias && r.join === 'left'));
  const perms = (arr) => arr.length <= 1 ? [arr] : arr.flatMap((x, i) => perms(arr.slice(0, i).concat(arr.slice(i + 1))).map(p => [x].concat(p)));
  const hasLeft = rels.some(r => r.join === 'left');
  const orders = hasLeft ? [rels] : perms(rels);
  let best = null;
  const multi = whereConj.filter(c => PQS_aliasesOf(c).size > 1).concat(joinQuals.filter(c => PQS_aliasesOf(c).size > 1 && !hasLeft || (hasLeft && PQS_aliasesOf(c).size > 1)));
  for (const ord of orders) {
    let cur = null; const done = [];
    let ok = true;
    for (let i = 0; i < ord.length; i++) {
      const rel = ord[i];
      if (i === 0) { const ob = order && ord.length === 1 ? order : null; cur = PQS_scanNode(s, sess, rel, baseConj(rel), needOf(rel), ctx, ob, limit); done.push(rel); continue; }
      const allq = multi.filter(c => { const as = PQS_aliasesOf(c); return [...as].every(a => a === rel.alias || done.some(d => d.alias === a)) && as.has(rel.alias); });
      const lefty = rel.join === 'left';
      const inner0 = PQS_scanNode(s, sess, rel, baseConj(rel), needOf(rel), ctx, null, null);
      const js = PQS_joinSel(s, sess, done, rel, allq, inner0.rows, cur.rows);
      let rows = cur.rows * inner0.rows * js.sel; if (lefty) rows = Math.max(rows, cur.rows); rows = PQS_rowEst(rows);
      const equi = js.keys, cands = [];
      // nested loop with a parameterised index on the inner relation
      if (rel.kind === 'table') {
        const outerScope = PQS_scopeOf(done);
        const ictx = Object.assign({}, ctx, { outerScope });
        const innerP = PQS_scanNode(s, sess, rel, baseConj(rel).concat(allq), needOf(rel), ictx, null, null, { alias: done[0].alias, loops: cur.rows });
        if (innerP && innerP.iq) { const n = { t: 'Nested Loop', kids: [cur, innerP], rels: done.concat([rel]), startup: cur.startup + innerP.startup, total: cur.total + cur.rows * innerP.total + cpuT * rows, rows, width: cur.width + innerP.width, left: lefty, nestParam: true }; PQS_perRow(innerP, cur.rows); cands.push(n); }
      }
      // nested loop with a materialised inner side
      { const m = { t: 'Materialize', kids: [inner0], rels: [rel], startup: inner0.startup, total: inner0.total + op * inner0.rows, rows: inner0.rows, width: inner0.width, hidden: false };
        const n = { t: 'Nested Loop', kids: [cur, cur.rows > 1 ? m : inner0], rels: done.concat([rel]), startup: cur.startup + inner0.startup, total: cur.total + inner0.total + Math.max(0, cur.rows - 1) * (op * inner0.rows) + cur.rows * inner0.rows * op * Math.max(1, allq.length) + cpuT * rows, rows, width: cur.width + inner0.width, left: lefty, matInner: cur.rows > 1 };
        if (PQS_setting(s, sess, 'enable_nestloop') === 'off') { n.total += 1e10; n.startup += 1e10; } cands.push(n); }
      if (equi.length && PQS_setting(s, sess, 'enable_hashjoin') !== 'off') {
        const hash = { t: 'Hash', kids: [inner0], rels: [rel], startup: inner0.total, total: inner0.total, rows: inner0.rows, width: inner0.width };
        const nk = equi.length; const startup = inner0.total + (op * nk + cpuT) * inner0.rows;
        // final_cost_hashjoin, fitted to real plans: a unique inner key stops at the first match (no output charge); otherwise every probe
        // compares against the typical bucket (inner rows × bucket fraction, the key's distinct count scaled to the filtered rows).
        const kr = equi[0].r, kix = rel.T ? PQS_colIx(rel.T, kr.n) : -1, kst = kix >= 0 && rel.T.stats && rel.T.stats[kix], rt = rel.R ? rel.R.tuples : inner0.rows;
        const innerUnique = nk === 1 && kix >= 0 && !!rel.R && PQS_isUniqueCol(rel.R, kix);
        const ndEff = Math.max(1, (kst ? PQS_ndist(kst, rt) : Math.min(200, inner0.rows)) * inner0.rows / Math.max(1, rt));
        const f = Math.max(1 / ndEff, 1 / Math.max(1024, 2 ** Math.ceil(Math.log2(Math.max(1, inner0.rows)))));
        const probe = op * nk * cur.rows, extraHash = innerUnique ? probe * (inner0.rows < 5000 ? 0.0588 : 0.05) : probe * Math.max(1, inner0.rows * f) * 0.5 + cpuT * rows;
        const total = startup + cur.total + probe + extraHash;
        cands.push({ t: 'Hash Join', kids: [cur, hash], rels: done.concat([rel]), startup: startup + cur.startup, total, rows, width: cur.width + inner0.width, left: lefty, equi });
      }
      if (equi.length && PQS_setting(s, sess, 'enable_mergejoin') !== 'off') {
        const lkey = equi[0].l, rkey = equi[0].r;
        const mk = (kid, col, relx) => { const ord2 = [{ col: PQS_colIx(relx.T || { cols: [] }, col.n), dir: 'asc' }]; let node = null; if (kid.rels.length === 1 && relx.T) { const sn = PQS_scanNode(s, sess, relx, baseConj(relx), needOf(relx), ctx, ord2, null); if (sn.order) node = sn; } const sk = [{ f: null, text: PQS_dep(col, { qual: ctx.qual }), col }]; const srt = PQS_sortNode(s, sess, kid, sk, ctx); return node && node.total <= srt.total ? node : srt; };
        const L = mk(cur, lkey, done.find(d => d.alias === lkey.t) || done[0]), Rr = mk(inner0, rkey, rel);
        const total = L.total + Rr.total + op * (cur.rows + inner0.rows) + cpuT * rows * 0.5 + (PQS_setting(s, sess, 'enable_mergejoin') === 'off' ? 1e10 : 0);
        cands.push({ t: 'Merge Join', kids: [L, Rr], rels: done.concat([rel]), startup: L.startup + Rr.startup, total: total + cur.rows * 1e-4, rows, width: cur.width + inner0.width, left: lefty, equi, mergeKeys: [lkey, rkey] });
      }
      cands.sort((a, b) => a.total - b.total); const j = cands[0];
      j.allq = allq; j.rel = rel; j.joinKind = lefty ? 'Left' : null; j.baseRel = rel; cur = j; done.push(rel);
    }
    if (!best || cur.total < best.total) best = cur;
  }
  return best;
}
function PQS_perRow(node, loops) { node.loops = loops; }

// Compile closures of join nodes once the final scope is known.
function PQS_finishJoins(n, ctx) {
  for (const k of n.kids) PQS_finishJoins(k, ctx);
  if (n.t === 'Nested Loop' || n.t === 'Hash Join' || n.t === 'Merge Join') {
    const lscope = PQS_scopeOf(n.kids[0].rels), rscope = PQS_scopeOf(n.kids[1].rels), full = PQS_scopeOf(n.rels);
    const rest = n.t === 'Nested Loop' && n.nestParam ? n.allq.filter(q => !(n.kids[1].iq && n.kids[1].iq.used.includes(q))) : n.allq;
    const conds = (n.t === 'Nested Loop' && n.nestParam ? n.allq : n.allq).map(e => PQS_compile(e, full, ctx));
    n.cond = conds.length ? (r => { let res = true; for (const c of conds) { const v = c.f(r); if (v !== true) return v === null ? null : false; } return res; }) : null;
    n.nullRow = PQS_nullRow(n.kids[1].rels);
    if (n.t === 'Hash Join') { const k = n.equi[0]; const ok = PQS_compile(k.l, lscope, ctx), ik = PQS_compile(k.r, rscope, ctx); n.okey = r => ok.f(r); n.ikey = r => ik.f(r); }
    if (n.t === 'Merge Join') { const [a, b] = n.mergeKeys; const ok = PQS_compile(a, lscope, ctx), ik = PQS_compile(b, rscope, ctx); n.okey = r => ok.f(r); n.ikey = r => ik.f(r);
      for (const [kid, key] of [[n.kids[0], a], [n.kids[1], b]]) if (kid.t === 'Sort') { const sc = PQS_scopeOf(kid.rels); const f = PQS_compile(key, sc, ctx); kid.keys = [{ f: r => f.f(r), text: kid.keys[0].text, desc: false }]; } }
    if (n.t === 'Nested Loop') n.cond = conds.length && !n.nestParam ? n.cond : null; // parameterised scans already apply the join qual
    if (n.t === 'Nested Loop' && n.nestParam) { const extra = n.allq.filter(q => !n.kids[1].iq.used.includes(q)); const cs = extra.map(e => PQS_compile(e, full, ctx)); n.cond = cs.length ? (r => cs.every(c => c.f(r) === true)) : null; }
  }
  if (n.t === 'Nested Loop' && n.nestParam) { n.kids[1].paramOuter = true; }
}

/* ---------- SELECT ---------- */
// Returns { plan, cols: [{n, ty}], run(X) -> rows, lock }
function PQS_planSelect(s, sess, st, opt = {}) {
  const ctx = { s, sess, aggs: [], group: null, qual: false };
  const rels = []; if (!st.from.length) { rels.push({ kind: 'none', alias: '', cols: [], join: null }); }
  for (const tr of st.from) rels.push(PQS_relFrom(s, sess, tr));
  if (new Set(rels.filter(r => r.alias).map(r => r.alias)).size !== rels.filter(r => r.alias).length) { const dup = rels.find((r, i) => rels.findIndex(x => x.alias === r.alias) !== i); PQS_E('table name "' + dup.alias + '" specified more than once', '42712', dup.pos); }
  const real = rels.filter(r => r.kind !== 'none'); ctx.qual = real.length > 1;
  const q = e => e ? PQS_qualify(e, real) : e;
  // select list (expand stars)
  const items = [];
  for (const it of st.items) {
    if (it.e.k === 'star') { const rs = it.e.t ? real.filter(r => r.alias === it.e.t) : real; if (it.e.t && !rs.length) PQS_E('missing FROM-clause entry for table "' + it.e.t + '"', '42P01', it.e.pos); if (!real.length) PQS_E('SELECT * with no tables specified is not valid', '42601', it.e.pos); for (const r of rs) for (const c of r.cols) if (!c.sys) items.push({ e: { k: 'col', t: r.alias, n: c.n, pos: it.e.pos }, alias: c.n, star: true }); }
    else items.push({ e: q(it.e), alias: it.alias, raw: it.e });
  }
  const where = q(st.where), group = st.group ? st.group.map(g => g.k === 'num' ? items[g.v - 1].e : q(g)) : null, having = q(st.having);
  const orderIn = st.order.map(o => ({ e: o.e, dir: o.dir, nulls: o.nulls }));
  const hasAgg = it => { let f = false; const w = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(w); if (x.k === 'fn' && PQS_AGGS.has(x.n)) f = true; for (const k of Object.keys(x)) w(x[k]); }; w(it); return f; };
  const isAgg = !!group || items.some(i => hasAgg(i.e)) || (having && hasAgg(having));
  if (where && hasAgg(where)) PQS_E('aggregate functions are not allowed in WHERE', '42803');
  // quals
  const whereConj = PQS_conjuncts(where), joinQuals = real.flatMap(r => PQS_conjuncts(q(r.on)));
  for (const r of real) { if (r.join === 'inner' || r.join === 'cross') { /* ON quals of inner joins behave like WHERE */ } }
  const wc = whereConj.concat(joinQuals.filter((c, i) => { const r = real.find(x => PQS_conjuncts(q(x.on)).includes(c)); return !r || r.join !== 'left'; }));
  const lq = joinQuals.filter(c => { const r = real.find(x => PQS_conjuncts(q(x.on)).includes(c)); return r && r.join === 'left'; });
  // columns the query needs from each relation
  const needOf = r => { if (!r.T) return new Set(); const set = new Set(); const mark = e => { const w = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(w); if (x.k === 'col' && x.t === r.alias) { const i = PQS_colIx(r.T, x.n); if (i >= 0) set.add(i); } for (const k of Object.keys(x)) w(x[k]); }; w(e); }; items.forEach(i => mark(i.e)); mark(having); (group || []).forEach(mark); orderIn.forEach(o => mark(o.e.k === 'num' ? null : q(o.e))); if (real.length > 1) { wc.concat(lq).forEach(c => { if (PQS_aliasesOf(c).size > 1) mark(c); }); } if (st.lock) r.T.cols.forEach((c, i) => set.add(i)); return set; };
  // ORDER BY pathkeys for a single table index order
  let pk = null; if (real.length === 1 && real[0].T && orderIn.length && !isAgg) { pk = []; for (const o of orderIn) { const e = o.e.k === 'num' ? (items[o.e.v - 1] || { e: { k: 'x' } }).e : (items.find(i => i.alias && o.e.k === 'col' && !o.e.t && i.alias === o.e.n) || { e: q(o.e) }).e; if (e.k !== 'col') { pk = null; break; } pk.push({ col: PQS_colIx(real[0].T, e.n), dir: o.dir }); if (o.nulls && ((o.dir === 'asc') === (o.nulls === 'first'))) { pk = null; break; } } }
  const limitN = st.limit && st.limit.k === 'num' ? st.limit.v + (st.offset && st.offset.k === 'num' ? st.offset.v : 0) : null;
  ctx.limitFast = limitN !== null && !isAgg;
  let root;
  if (!real.length) root = { t: 'Result', kids: [], rels: [], startup: 0, total: PQS_g(s, sess, 'cpu_tuple_cost'), rows: 1, width: 0 };
  else if (real.length === 1) root = PQS_scanNode(s, sess, real[0], real[0].join === 'left' ? [] : wc.concat(lq), needOf(real[0]), ctx, pk, limitN);
  else { root = PQS_planFrom(s, sess, real, wc, lq, ctx, needOf, pk, limitN); PQS_finishJoins(root, ctx); const need2 = new Set(); const markJ = e => { const w = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(w); if (x.k === 'col') need2.add(x.t + '.' + x.n); for (const k of Object.keys(x)) w(x[k]); }; w(e); }; items.forEach(i => markJ(i.e)); markJ(having); (group || []).forEach(markJ); orderIn.forEach(o => o.e.k === 'num' ? 0 : markJ(q(o.e))); root.width = [...need2].reduce((a, k) => { const [al, nm] = k.split('.'); const r = real.find(x => x.alias === al); return a + (r && r.T ? r.R.widthOf(PQS_colIx(r.T, nm)) : 8); }, 0); }
  // scalar compile scope: the plan's own row layout
  const scope = PQS_scopeOf(root.rels || real);
  const outCols = [];
  let aggNode = null, projFns, finalScope;
  if (isAgg) {
    ctx.group = { cols: group || [], cur: null, inAgg: false };
    const pf = items.map(i => PQS_compile(i.e, scope, ctx));
    const hv = having ? PQS_compile(having, scope, ctx) : null;
    items.forEach((i, k) => outCols.push({ n: i.alias || PQS_colName(i.raw || i.e) === '?column?' ? (i.alias || '?column?') : (i.alias || PQS_colName(i.raw || i.e)), ty: pf[k].ty === 'unknown' ? 'text' : pf[k].ty }));
    const gk = (group || []).map(g => PQS_compile(g, scope, Object.assign({}, ctx, { group: null })).f);
    const tup = Math.max(1, root.rows), op = PQS_g(s, sess, 'cpu_operator_cost'), cpuT = PQS_g(s, sess, 'cpu_tuple_cost');
    const groupsEst = group ? PQS_groupEst(real, group, root.rows) : 1;
    const nagg = ctx.aggs.length;
    const hashOk = PQS_setting(s, sess, 'enable_hashagg') !== 'off';
    if (!group) aggNode = { t: 'Aggregate', startup: root.total + op * nagg * tup + cpuT, total: root.total + op * nagg * tup + cpuT, rows: 1, width: 8 * Math.max(1, nagg) };
    else if (hashOk) aggNode = { t: 'HashAggregate', startup: root.total + (op * group.length + op * nagg) * tup, total: root.total + (op * group.length + op * nagg) * tup + cpuT * groupsEst, rows: groupsEst, width: items.reduce((a, i) => a + 8, 0), keysText: group.map(g => PQS_dep(g, { qual: ctx.qual })) };
    else { const sk = group.map(g => ({ f: PQS_compile(g, scope, Object.assign({}, ctx, { group: null })).f, text: PQS_dep(g, { qual: ctx.qual }) })); const srt = PQS_sortNode(s, sess, root, sk, ctx); root = srt; aggNode = { t: 'GroupAggregate', startup: srt.total + op * nagg * tup, total: srt.total + op * (nagg + group.length) * tup + cpuT * groupsEst, rows: groupsEst, width: items.length * 8, keysText: group.map(g => PQS_dep(g, { qual: ctx.qual })) }; }
    Object.assign(aggNode, { kids: [root], rels: root.rels, aggs: ctx.aggs, gkeys: gk, proj: pf.map(p => (r, X) => p.f(r)), havingF: hv ? (r => hv.f(r)) : null, G: ctx.group });
    // the group row is passed through G.cur; projections read it
    const grp = ctx.group; aggNode.proj = pf.map(p => (r) => p.f(r));
    root = aggNode; finalScope = { cols: outCols.map(c => ({ t: null, n: c.n, ty: c.ty })) };
  } else {
    projFns = items.map(i => PQS_compile(i.e, scope, ctx));
    items.forEach((i, k) => outCols.push({ n: i.alias || PQS_colName(i.raw || i.e), ty: projFns[k].ty === 'unknown' ? 'text' : projFns[k].ty }));
  }
  // DISTINCT
  if (st.distinct && !isAgg) {
    const op = PQS_g(s, sess, 'cpu_operator_cost'); const pf = projFns; root = { t: 'HashAggregate', kids: [root], rels: root.rels, aggs: [], gkeys: pf.map(p => p.f), proj: pf.map(p => (r) => p.f(r)), G: { cur: null }, startup: root.total + op * pf.length * root.rows, total: root.total + op * pf.length * root.rows + PQS_g(s, sess, 'cpu_tuple_cost') * root.rows, rows: PQS_groupEst(real, items.map(i => i.e), root.rows), width: root.width, keysText: items.map(i => PQS_dep(i.e, { qual: ctx.qual })) };
    isAgg || (finalScope = { cols: outCols.map(c => ({ t: null, n: c.n, ty: c.ty })) }); projFns = null; st._distinctProj = true;
  }
  // ORDER BY
  const outScope = { cols: outCols.map(c => ({ t: null, n: c.n, ty: c.ty })) };
  const postProj = isAgg || st._distinctProj;
  if (orderIn.length) {
    const keys = orderIn.map(o => {
      let k;
      if (o.e.k === 'num') { const idx = o.e.v - 1; if (idx < 0 || idx >= items.length) PQS_E('ORDER BY position ' + o.e.v + ' is not in select list', '42P10', o.e.pos); k = postProj ? { f: r => r[idx], text: outCols[idx].n } : { f: (() => { const c = PQS_compile(items[idx].e, scope, ctx); return r => c.f(r); })(), text: PQS_dep(items[idx].e, { qual: ctx.qual }) }; }
      else {
        const byAlias = o.e.k === 'col' && !o.e.t ? items.findIndex(i => i.alias === o.e.n) : -1;
        if (postProj) { let idx = byAlias; if (idx < 0) idx = items.findIndex(i => PQS_dep(i.e) === PQS_dep(q(o.e))); if (idx < 0) { const c = outCols.findIndex(c => o.e.k === 'col' && c.n === o.e.n); idx = c; } if (idx < 0) PQS_E('this lab simulator can order an aggregate query only by its output columns', '0A000', o.e.pos); k = { f: r => r[idx], text: PQS_dep(items[idx].e, { qual: ctx.qual }) }; }
        else { const ex = byAlias >= 0 ? items[byAlias].e : q(o.e); const c = PQS_compile(ex, scope, ctx); k = { f: r => c.f(r), text: PQS_dep(ex, { qual: ctx.qual }) }; }
      }
      k.desc = o.dir === 'desc'; k.nullsFirst = o.nulls ? o.nulls === 'first' : k.desc; return k;
    });
    const covered = !postProj && root.order && pk && root.order.dir && (root.order.dir === 'fwd' || root.order.dir === 'back');
    if (!covered) { const bound = limitN !== null && limitN * 2 < root.rows ? limitN : null; root = PQS_sortNode(s, sess, root, keys, ctx, bound); }
  }
  if (st.lock) {
    const lockRels = real.filter(r => r.T);
    if (isAgg || st.distinct) PQS_E('FOR UPDATE is not allowed with ' + (isAgg ? 'GROUP BY clause' : 'DISTINCT clause'), '0A000');
    root = { t: 'LockRows', kids: [root], rels: root.rels, startup: root.startup, total: root.total + PQS_g(s, sess, 'cpu_tuple_cost') * root.rows, rows: root.rows, width: root.width, lockRels, mode: st.lock.mode, wait: st.lock.wait };
  }
  if (st.limit !== null || st.offset !== null) {
    const lim = st.limit ? PQS_compile(st.limit, { cols: [] }, ctx) : null, off = st.offset ? PQS_compile(st.offset, { cols: [] }, ctx) : null;
    for (const [c, nm] of [[lim, 'LIMIT'], [off, 'OFFSET']]) if (c && !PQS_isInt(c.ty) && c.ty !== 'unknown') PQS_E('argument of ' + nm + ' must be type bigint, not type ' + PQS_tn(c.ty), '42804');
    const kid = root; const n = limitN !== null ? limitN : (off ? 0 : 0); const L = lim ? lim.f([]) : null; const O = off ? off.f([]) : 0;
    if (L !== null && L < 0) PQS_E('LIMIT must not be negative', '2201W');
    const frac = L !== null && kid.rows > 0 ? Math.min(1, (L + O) / kid.rows) : 1;
    root = { t: 'Limit', kids: [kid], rels: kid.rels, lim, off, startup: kid.startup, total: kid.startup + (kid.total - kid.startup) * frac, rows: L !== null ? Math.max(0, Math.min(PQS_rowEst(L), Math.max(0, kid.rows - O))) : Math.max(0, kid.rows - O), width: kid.width };
  }
  return { plan: root, cols: outCols, projFns, postProj, items, scope, ctx, isAgg, lock: st.lock };
}
const PQS_groupEst = (rels, group, rows) => { let n = 1; for (const g of group) { if (g.k === 'col') { const r = rels.find(x => x.alias === g.t); const nd = r && r.T ? PQS_colNd(r, g, rows) : 200; n *= nd; } else n *= 200; } return PQS_rowEst(Math.min(n, rows)); };

// Locks the rows of a LockRows node. Throws PQS_Blocked when a conflicting row lock must be waited for.
function PQS_lockRows(X, n, rows) {
  const out = [];
  for (const r of rows) {
    let ok = true; const toLock = [];
    let off = 0;
    for (const rel of n.kids[0].rels) { const w = rel.cols.length; if (rel.T) { const ct = r[off + w - 3]; toLock.push([rel.T, [ct[0], ct[1] - 1]]); } off += w; }
    for (const [T, loc] of toLock) {
      PQS_xidOf(X.s, X.sess); const t = T.pages[loc[0]].lp[loc[1]].t;
      const bl = PQS_rowBlockers(X.s, X.sess, t, n.mode);
      if (bl.length) { if (n.wait === 'skip') { ok = false; break; } if (n.wait === 'nowait') PQS_fail('could not obtain lock on row in relation "' + T.name + '"', '55P03'); throw new PQS_Blocked({ kind: 'tuple', rel: T.name, loc, xids: bl, mode: n.mode, on: PQS_sessOf(X.s, bl) }); }
      // a concurrent committed update/delete: follow the chain (read committed) or fail
      if (t.xmax && !(t.im & PQS_IM.XMAX_I) && !(t.im & PQS_IM.LOCKONLY) && t.xmax !== (X.sess.xact && X.sess.xact.xid) && PQS_xstate(X.s, t.xmax) === 'c') { if (X.sess.xact.iso !== 'read committed') PQS_fail('could not serialize access due to concurrent update', '40001'); ok = false; break; }
    }
    if (!ok) continue;
    for (const [T, loc] of toLock) PQS_hlock(X.s, X.sess, T, loc, n.mode);
    out.push(r);
  }
  return out;
}
const PQS_sessOf = (s, xids) => Object.keys(s.sess).map(Number).filter(id => { const x = s.sess[id].xact; return x && xids.includes(x.xid); });
const PQS_runPlan = (P, X) => PQS_exec(P.plan, X);

;
// Statements of the PostgreSQL simulator: DDL, DML, transactions, VACUUM, EXPLAIN text, and the psql front end
// (statement splitting, error and result formatting, backslash commands). Every top-level name starts with PQS_.

/* ---------- table printing ---------- */
function PQS_center(t, w) { const l = Math.floor((w - t.length) / 2); return ' '.repeat(l) + t + ' '.repeat(w - t.length - l); }
// psql's default "aligned" format. cols: [{n, ty}], rows: arrays of values.
function PQS_print(cols, rows, o = {}) {
  const cells = rows.map(r => r.map((v, i) => v === null || v === undefined ? (o.nullText || '') : PQS_fmt(v, cols[i].ty)));
  if (o.x) {
    const hw = Math.max(0, ...cols.map(c => c.n.length)); let out = [];
    cells.forEach((r, ri) => { const dw = Math.max(0, ...r.map(c => Math.max(...c.split('\n').map(x => x.length)))); const label = '-[ RECORD ' + (ri + 1) + ' ]'; const total = hw + 3 + dw; let hdr = label; if (hdr.length < total) { hdr = label + '-'.repeat(Math.max(0, hw + 1 - label.length)); if (hdr.length === hw + 1) hdr += '+' + '-'.repeat(dw + 1); else hdr += '-'.repeat(total - hdr.length); } out.push(hdr); cols.forEach((c, i) => { const parts = r[i].split('\n'); parts.forEach((pt, k) => out.push((k ? ' '.repeat(hw) : c.n.padEnd(hw)) + (k ? ' + ' : ' | ') + pt + '')); }); });
    if (!rows.length) return '(0 rows)\n';
    return out.map(l => l.replace(/ +$/, m => m)).join('\n') + '\n';
  }
  const w = cols.map((c, i) => Math.max(c.n.length, ...cells.map(r => Math.max(0, ...r[i].split('\n').map(x => x.length)))));
  const right = cols.map(c => PQS_RIGHT.has(c.ty));
  const lines = [cols.map((c, i) => ' ' + PQS_center(c.n, w[i]) + ' ').join('|'), w.map(x => '-'.repeat(x + 2)).join('+')];
  for (const r of cells) {
    const parts = r.map(c => c.split('\n')); const h = Math.max(...parts.map(p => p.length));
    for (let k = 0; k < h; k++) {
      lines.push(parts.map((p, i) => { const t = p[k] === undefined ? '' : p[k]; const cont = k < p.length - 1 ? '+' : ''; const last = i === cols.length - 1; if (right[i]) return ' ' + t.padStart(w[i]) + (last ? '' : ' '); return ' ' + (last ? t : t.padEnd(w[i]) + (k < p.length - 1 ? '+' : ' ')); }).join('|'));
    }
  }
  return lines.join('\n') + '\n(' + rows.length + (rows.length === 1 ? ' row)' : ' rows)') + '\n';
}

/* ---------- errors as psql prints them ---------- */
function PQS_errText(e, src) {
  let t = 'ERROR:  ' + e.message;
  if (e.pos !== undefined && e.pos !== null && src) {
    const pos = Math.min(e.pos, src.length); const before = src.slice(0, pos); const ln = before.split('\n').length; const lineStart = before.lastIndexOf('\n') + 1; let lineEnd = src.indexOf('\n', pos); if (lineEnd < 0) lineEnd = src.length;
    let line = src.slice(lineStart, lineEnd), col = pos - lineStart; const DISP = 60, MINR = 10; let pre = '', post = '';
    if (line.length > DISP) { // libpq shows a window around the error position
      let start = 0, end = line.length; if (col >= DISP - MINR) { start = col - (DISP - MINR); } if (line.length - start > DISP) end = start + DISP; if (end < line.length) { post = '...'; } if (start > 0) { pre = '...'; } line = line.slice(start, end); col = col - start;
    }
    const lab = 'LINE ' + ln + ': '; t += '\n' + lab + pre + line + post + '\n' + ' '.repeat(lab.length + pre.length + col) + '^';
  }
  if (e.detail) t += '\nDETAIL:  ' + e.detail.split('\n').join('\n');
  if (e.hint) t += '\nHINT:  ' + e.hint;
  if (e.ctx) t += '\nCONTEXT:  ' + e.ctx;
  return t;
}

/* ---------- catalog changes ---------- */
function PQS_newTable(s, name, cols, opts) { const T = { name, oid: s.oid++, cols, pages: [], vm: [], fsm: [], tgt: null, idx: [], pk: null, fillfactor: 100, toastTarget: 2032, relpages: 0, reltuples: -1, relallvisible: 0, relallfrozen: 0, stats: null, seq: {}, relfrozenxid: s.xid, stor: {}, ver: ++PQS_VER, cnt: { ins: 0, upd: 0, del: 0, hot: 0, modsince: 0, live: 0, dead: 0, vacuums: 0, analyzes: 0 }, opts: opts || {}, compress: {}, rel: 'r' }; s.tables[name] = T; s.stat = s.stat || {}; return T; }
function PQS_statInit(s) { s.stat = s.stat || { seqscan: {}, idxscan: {}, idxtup: {} }; for (const k of ['seqscan', 'idxscan', 'idxtup']) s.stat[k] = s.stat[k] || {}; }
function PQS_defName(T, cols, suffix) { return T.name + '_' + cols.join('_') + '_' + suffix; }
function PQS_uniqueName(s, base) { let n = base, i = 1; while (s.tables[n] || s.indexes[n]) { n = base.replace(/(_[a-z]+)$/, '') + i + '$1'.replace('$1', base.match(/(_[a-z]+)$/)[1]); i++; } return n; }
function PQS_addIndex(s, sess, T, o, pos) {
  const colIdx = o.cols.map(c => { const i = PQS_colIx(T, c); if (i < 0) PQS_E('column "' + c + '" does not exist', '42703', pos); return i; });
  const I = { name: o.name, oid: s.oid++, table: T.name, colIdx, desc: o.desc || colIdx.map(() => false), unique: !!o.unique, pk: !!o.pk, method: o.method || 'btree', where: o.where || null, incIdx: (o.include || []).map(c => { const i = PQS_colIx(T, c); if (i < 0) PQS_E('column "' + c + '" does not exist', '42703', pos); return i; }), cols: o.cols, built: true, colNames: o.cols };
  if (I.where) { const sc = { cols: T.cols.map(c => ({ t: T.name, n: c.n, ty: c.ty })) }; const f = PQS_compile(PQS_qualifyT(I.where, T.name), sc, { s, sess }); Object.defineProperty(I, 'whereFn', { value: v => f.f(v) === true, writable: true, enumerable: false }); /* not enumerable: the engine clones lab state for Undo */ I.whereCols = []; const w = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(w); if (x.k === 'col') { const i = PQS_colIx(T, x.n); if (i >= 0) I.whereCols.push(i); } for (const k of Object.keys(x)) w(x[k]); }; w(I.where); }
  s.indexes[I.name] = I; T.idx.push(I.name); PQS_bump(T);
  T.cnt.seqScans = (T.cnt.seqScans || 0) + 1; T.cnt.seqRead = (T.cnt.seqRead || 0) + PQS_liveCount(T); // building an index reads the whole heap
  return I;
}
const PQS_qualifyT = (e, t) => { const w = x => { if (!x || typeof x !== 'object') return x; if (Array.isArray(x)) return x.map(w); if (x.k === 'col') return Object.assign({}, x, { t }); const o = {}; for (const k of Object.keys(x)) o[k] = w(x[k]); return o; }; return w(e); };
// Re-create I.whereFn after the state was cloned (closures are not cloned).
function PQS_idxFix(s) { for (const nm in s.indexes) { const I = s.indexes[nm]; if (I.where && !I.whereFn) { const T = s.tables[I.table]; const sc = { cols: T.cols.map(c => ({ t: T.name, n: c.n, ty: c.ty })) }; const f = PQS_compile(PQS_qualifyT(I.where, T.name), sc, { s, sess: null }); Object.defineProperty(I, 'whereFn', { value: v => f.f(v) === true, writable: true, enumerable: false }); /* not enumerable: the engine clones lab state for Undo */ } } }
function PQS_indexDef(s, I) {
  const T = s.tables[I.table];
  let d = (I.pk ? 'PRIMARY KEY, ' : I.unique ? 'UNIQUE, ' : '') + I.method + ' (' + I.colIdx.map((c, i) => T.cols[c].n + (I.desc[i] ? ' DESC' : '')).join(', ') + ')';
  if (I.incIdx.length) d += ' INCLUDE (' + I.incIdx.map(c => T.cols[c].n).join(', ') + ')';
  if (I.where) d += ' WHERE ' + PQS_dep(I.where).replace(/^\((.*)\)$/, '$1');
  return d;
}

/* ---------- INSERT / UPDATE / DELETE ---------- */
function PQS_defaultVal(s, sess, T, c) {
  const col = T.cols[c];
  if (col.ser) { T.seq[col.n] = (T.seq[col.n] || 0) + 1; return T.seq[col.n]; }
  if (col.def) { const f = PQS_compile(col.def, { cols: [] }, { s, sess }); return PQS_cast(f.f([]), f.ty, col.ty); }
  return null;
}
function PQS_coerceCol(v, ty, col, pos, T) {
  if (v === null) return null;
  const c = PQS_cast(v, ty, col.ty, pos);
  if (col.ty === 'varchar' && col.len && String(c).length > col.len) PQS_E('value too long for type character varying(' + col.len + ')', '22001', pos);
  return c;
}
function PQS_checkRow(s, T, vals) { const pos = undefined;
  T.cols.forEach((c, i) => { if (c.nn && (vals[i] === null || vals[i] === undefined)) PQS_E('null value in column "' + c.n + '" of relation "' + T.name + '" violates not-null constraint', '23502', pos, { detail: 'Failing row contains (' + vals.map((v, k) => v === null ? 'null' : PQS_fmt(v, T.cols[k].ty)).join(', ') + ').' }); });
}
// Unique indexes: look for a live row with the same key. May throw PQS_Blocked when the other inserter has not finished.
function PQS_uniqueCheck(s, sess, T, vals, uc, pos, selfLoc) {
  for (const nm of T.idx) {
    const I = s.indexes[nm]; if (!I.unique) continue; if (I.whereFn && !I.whereFn(vals)) continue;
    const key = I.colIdx.map(c => vals[c]); if (key.some(k => k === null)) continue;
    const mk = JSON.stringify(key); let map = uc[nm]; if (!map) { map = uc[nm] = new Map(); for (let pi = 0; pi < T.pages.length; pi++) { const p = T.pages[pi]; for (let i = 0; i < p.lp.length; i++) { const l = p.lp[i]; if (l.f !== 1) continue; if (I.whereFn && !I.whereFn(l.t.v)) continue; const kk = I.colIdx.map(c => l.t.v[c]); if (kk.some(k => k === null)) continue; const m = JSON.stringify(kk); if (!map.has(m)) map.set(m, []); map.get(m).push([pi, i]); } } }
    for (const [pi, i] of map.get(mk) || []) {
      if (selfLoc && selfLoc[0] === pi && selfLoc[1] === i) continue;
      const t = T.pages[pi].lp[i] && T.pages[pi].lp[i].t; if (!t) continue; const me = sess.xact && sess.xact.xid;
      const xi = (t.im & PQS_IM.XMIN_C) ? 'c' : t.xmin === me ? 'me' : PQS_xstate(s, t.xmin);
      if (xi === 'a') continue; if (xi === 'run') throw new PQS_Blocked({ kind: 'transactionid', xids: [t.xmin], on: PQS_sessOf(s, [t.xmin]) });
      let dead = false;
      if (t.xmax && !(t.im & PQS_IM.XMAX_I) && !(t.im & PQS_IM.LOCKONLY) && !(t.im & PQS_IM.MULTI)) { const xs = (t.im & PQS_IM.XMAX_C) ? 'c' : t.xmax === me ? 'me' : PQS_xstate(s, t.xmax); if (xs === 'c' || xs === 'me') dead = true; else if (xs === 'run') throw new PQS_Blocked({ kind: 'transactionid', xids: [t.xmax], on: PQS_sessOf(s, [t.xmax]) }); }
      if (dead) continue;
      PQS_E('duplicate key value violates unique constraint "' + I.name + '"', '23505', undefined, { detail: 'Key (' + I.colIdx.map(c => T.cols[c].n).join(', ') + ')=(' + key.map((k, n) => PQS_fmt(k, T.cols[I.colIdx[n]].ty)).join(', ') + ') already exists.' });
    }
    map.has(mk) || map.set(mk, []); map.get(mk).push(selfLoc ? [-1, -1] : []);
  }
}
function PQS_registerKey(s, T, uc, vals, loc) { for (const nm of T.idx) { const I = s.indexes[nm]; if (!I.unique || !uc[nm]) continue; if (I.whereFn && !I.whereFn(vals)) continue; const kk = I.colIdx.map(c => vals[c]); if (kk.some(k => k === null)) continue; const m = JSON.stringify(kk); const arr = uc[nm].get(m) || []; const i = arr.findIndex(a => a.length === 0 || a[0] === -1); if (i >= 0) arr.splice(i, 1); arr.push(loc); uc[nm].set(m, arr); } }
function PQS_relLockFor(s, sess, name, mode) { const T = s.tables[name]; if (!T) return; PQS_lockRel(s, sess, name, mode); }
function PQS_doInsert(s, sess, st, X) {
  const T = s.tables[st.table]; if (!T) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos);
  PQS_lockRel(s, sess, T.name, 2); for (const nm of T.idx) PQS_lockRel(s, sess, nm, 2);
  const cols = st.cols ? st.cols.map(c => { const i = PQS_colIx(T, c.n); if (i < 0) PQS_E('column "' + c.n + '" of relation "' + T.name + '" does not exist', '42703', c.pos); return i; }) : T.cols.map((c, i) => i);
  let rowsIn, tys;
  if (st.sel) { const P = PQS_planSelect(s, sess, st.sel); const snap = PQS_stmtSnap(s, sess); rowsIn = PQS_project(P, PQS_runPlan(P, { s, sess, snap }), { s, sess, snap }); tys = P.cols.map(c => c.ty); if (rowsIn.length && rowsIn[0].length > cols.length) PQS_E('INSERT has more expressions than target columns', '42601', st.pos); }
  else if (st.rows[0].length === 0) { rowsIn = [[]]; tys = []; }
  else {
    const ctx = { s, sess }; rowsIn = []; tys = null;
    for (const r of st.rows) { if (r.length > cols.length) PQS_E('INSERT has more expressions than target columns', '42601', r[cols.length].pos); if (r.length < cols.length && st.cols) PQS_E('INSERT has more target columns than expressions', '42601', st.cols[r.length].pos); const cs = r.map(e => PQS_compile(e, { cols: [] }, ctx)); rowsIn.push(cs.map(c => ({ v: c.f([]), ty: c.ty, pos: 0 }))); }
  }
  const out = []; const uc = {}; let n = 0; const ret = st.returning ? PQS_retCompile(s, sess, T, st.returning) : null;
  PQS_stmtSnap(s, sess);
  for (const r of rowsIn) {
    const vals = T.cols.map(() => undefined);
    cols.forEach((c, k) => { const cell = r[k]; if (cell === undefined) return; const v = Array.isArray(cell) || cell === null || typeof cell !== 'object' ? cell : cell.v; const ty = tys ? tys[k] : (cell && cell.ty); vals[c] = v === null ? null : PQS_coerceCol(v, ty || 'unknown', T.cols[c], st.pos, T); });
    T.cols.forEach((c, i) => { if (vals[i] === undefined) vals[i] = PQS_defaultVal(s, sess, T, i); });
    PQS_checkRow(s, T, vals, st.pos);
    PQS_uniqueCheck(s, sess, T, vals, uc, st.pos, null);
    const loc = PQS_hinsert(s, sess, T, vals); PQS_registerKey(s, T, uc, vals, loc); n++;
    if (ret) out.push(ret.fn(PQS_rowOf(T, loc[0], loc[1], T.pages[loc[0]].lp[loc[1]].t), sess));
  }
  PQS_bump(T); sess.xact.cid++;
  return { tag: 'INSERT 0 ' + n, cols: ret && ret.cols, rows: ret && out, rowCount: n, kind: 'dml' };
}
function PQS_retCompile(s, sess, T, items) {
  const scope = { cols: T.cols.map(c => ({ t: T.name, n: c.n, ty: c.ty })).concat(PQS_SCOPE_SYS.map(([n, ty]) => ({ t: T.name, n, ty, sys: true }))) };
  const cols = [], fns = [];
  for (const it of items) { if (it.e.k === 'star') { T.cols.forEach((c, i) => { cols.push({ n: c.n, ty: c.ty }); fns.push(r => r[i]); }); continue; } const c = PQS_compile(it.e, scope, { s, sess }); cols.push({ n: it.alias || PQS_colName(it.e), ty: c.ty === 'unknown' ? 'text' : c.ty }); fns.push(c.f); }
  return { cols, fn: r => fns.map(f => f(r)) };
}
function PQS_project(P, rows, X) { if (P.postProj) return rows; return rows.map(r => P.projFns.map(f => f.f(r))); }
// Find the rows an UPDATE/DELETE touches, lock-check them, and return their locations.
function PQS_targets(s, sess, T, alias, where, mode, st) {
  const rel = { kind: 'table', alias, name: T.name, T, cols: T.cols.map(c => ({ t: alias, n: c.n, ty: c.ty })).concat(PQS_SCOPE_SYS.map(([n, ty]) => ({ t: alias, n, ty, sys: true }))), R: PQS_relInfo(s, sess, T, alias) };
  const ctx = { s, sess, aggs: [], group: null, qual: false };
  const w = where ? PQS_qualify(where, [rel]) : null;
  const need = new Set(T.cols.map((c, i) => i));
  const node = PQS_scanNode(s, sess, rel, PQS_conjuncts(w), need, ctx, null, null);
  const snap = PQS_stmtSnap(s, sess); const X = { s, sess, snap };
  const rows = PQS_exec(node, X);
  return { node, rows, rel, X };
}
function PQS_conflictCheck(s, sess, T, loc, X) { // concurrent updates: wait, or fail under repeatable read
  const t = T.pages[loc[0]].lp[loc[1]].t, me = sess.xact.xid, iso = sess.xact.iso;
  const bl = PQS_rowBlockers(s, sess, t, 'update');
  if (bl.length) throw new PQS_Blocked({ kind: 'tuple', rel: T.name, loc, xids: bl, on: PQS_sessOf(s, bl), mode: 'no key update', tuple: [loc[0], loc[1] + 1] });
  if (t.xmax && !(t.im & PQS_IM.XMAX_I) && !(t.im & PQS_IM.LOCKONLY) && t.xmax !== me && !(t.im & PQS_IM.MULTI) && PQS_xstate(s, t.xmax) === 'c') { if (iso === 'read committed') return 'retry'; PQS_E('could not serialize access due to concurrent update', '40001'); }
  return null;
}
function PQS_doUpdate(s, sess, st) {
  const T = s.tables[st.table]; if (!T) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos);
  PQS_lockRel(s, sess, T.name, 2); for (const nm of T.idx) PQS_lockRel(s, sess, nm, 2);
  const sets = st.sets.map(x => { const i = PQS_colIx(T, x.n); if (i < 0) PQS_E('column "' + x.n + '" of relation "' + T.name + '" does not exist', '42703', x.pos); return { i, e: x.e }; });
  const { rows, rel, X } = PQS_targets(s, sess, T, st.alias, st.where);
  const scope = PQS_scopeOf([rel]); const fs = sets.map(x => ({ i: x.i, f: PQS_compile(PQS_qualify(x.e, [rel]), scope, { s, sess }) }));
  const ret = st.returning ? PQS_retCompile(s, sess, T, st.returning) : null; const out = []; const uc = {}; let n = 0;
  for (const r of rows) {
    const loc = [r[T.cols.length][0], r[T.cols.length][1] - 1];
    PQS_xidOf(s, sess);
    const cc = PQS_conflictCheck(s, sess, T, loc, X); if (cc === 'retry') throw new PQS_Blocked({ kind: 'retry' });
    const old = T.pages[loc[0]].lp[loc[1]].t; const nv = old.v.slice(); while (nv.length < T.cols.length) nv.push(null);
    for (const x of fs) { const v = x.f.f(r); nv[x.i] = v === null ? null : PQS_coerceCol(v, x.f.ty, T.cols[x.i], st.pos, T); }
    PQS_checkRow(s, T, nv, st.pos);
    const keyChanged = T.idx.some(nm => { const I = s.indexes[nm]; return I.unique && I.colIdx.some(c => PQS_cmp(old.v[c] === undefined ? null : old.v[c], nv[c]) !== 0 && !(old.v[c] === nv[c])); });
    if (keyChanged) PQS_uniqueCheck(s, sess, T, nv, uc, st.pos, loc);
    const res = PQS_hupdate(s, sess, T, loc, nv); n++;
    if (ret) out.push(ret.fn(PQS_rowOf(T, res.loc[0], res.loc[1], T.pages[res.loc[0]].lp[res.loc[1]].t)));
  }
  PQS_bump(T); sess.xact.cid++;
  return { tag: 'UPDATE ' + n, cols: ret && ret.cols, rows: ret && out, rowCount: n, kind: 'dml' };
}
function PQS_doDelete(s, sess, st) {
  const T = s.tables[st.table]; if (!T) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos);
  PQS_lockRel(s, sess, T.name, 2); for (const nm of T.idx) PQS_lockRel(s, sess, nm, 2);
  const { rows, X } = PQS_targets(s, sess, T, st.alias, st.where);
  const ret = st.returning ? PQS_retCompile(s, sess, T, st.returning) : null; const out = []; let n = 0;
  for (const r of rows) { const loc = [r[T.cols.length][0], r[T.cols.length][1] - 1]; PQS_xidOf(s, sess); const cc = PQS_conflictCheck(s, sess, T, loc, X); if (cc === 'retry') throw new PQS_Blocked({ kind: 'retry' }); if (ret) out.push(ret.fn(r)); PQS_hdelete(s, sess, T, loc); n++; }
  PQS_bump(T); sess.xact.cid++;
  return { tag: 'DELETE ' + n, cols: ret && ret.cols, rows: ret && out, rowCount: n, kind: 'dml' };
}

/* ---------- SELECT result ---------- */
function PQS_doSelect(s, sess, st) {
  const P = PQS_planSelect(s, sess, st);
  const rels = new Set(); const walk = n => { if (n.T) rels.add(n.T.name); (n.kids || []).forEach(walk); }; walk(P.plan);
  for (const r of rels) { PQS_lockRel(s, sess, r, P.lock ? 1 : 0); if (P.lock) { /* RowShareLock */ } }
  for (const nm of PQS_idxOfPlan(s, P.plan)) PQS_lockRel(s, sess, nm, P.lock ? 1 : 0);
  const snap = PQS_stmtSnap(s, sess); const X = { s, sess, snap };
  let rows = PQS_runPlan(P, X); rows = PQS_project(P, rows, X);
  if (P.lock) sess.xact.cid++;
  return { cols: P.cols, rows, tag: 'SELECT ' + rows.length, rowCount: rows.length, kind: 'select', P };
}
const PQS_idxOfPlan = (s, n) => { const out = []; const w = m => { if (m.I) out.push(m.I.name); (m.kids || []).forEach(w); }; w(n); return out; };

/* ---------- EXPLAIN ---------- */
function PQS_ms(x) { return x.toFixed(3); }
function PQS_costTxt(n, o) { return o.costs ? '(cost=' + n.startup.toFixed(2) + '..' + n.total.toFixed(2) + ' rows=' + n.rows + ' width=' + Math.round(n.width) + ')' : ''; }
function PQS_planLines(s, n, o, depth, first, lines, ctx) {
  const pad = depth === 0 ? '  ' : ' '.repeat(8 + 6 * (depth - 1));
  const arrow = depth === 0 ? '' : ' '.repeat(2 + 6 * (depth - 1)) + '->  ';
  const act = n.act; let head;
  const relTxt = n.T ? n.T.name + (n.rels[0].alias !== n.T.name ? ' ' + n.rels[0].alias : '') : n.rels[0] && n.rels[0].fnName ? n.rels[0].fnName + (n.rels[0].alias !== n.rels[0].fnName ? ' ' + n.rels[0].alias : '') : n.rels[0] && n.rels[0].name ? n.rels[0].name : '';
  let name = n.t;
  if (n.t === 'Seq Scan') name = (n.sys && n.rels[0].kind === 'fn' ? 'Function Scan' : 'Seq Scan') + ' on ' + relTxt;
  else if (n.t === 'Function Scan') name = 'Function Scan on ' + relTxt;
  else if (n.t === 'Index Scan' || n.t === 'Index Only Scan') name = n.t.replace(' Scan', (n.backward ? ' Scan Backward' : ' Scan')) + ' using ' + n.I.name + ' on ' + relTxt;
  else if (n.t === 'Bitmap Heap Scan') name = 'Bitmap Heap Scan on ' + relTxt;
  else if (n.t === 'Hash Join' || n.t === 'Nested Loop' || n.t === 'Merge Join') name = (n.left ? n.t.replace(' Join', ' Left Join') : n.t);
  else if (n.t === 'Aggregate' && n.aggs && n.aggs.length === 0) name = 'HashAggregate';
  let cost = PQS_costTxt(n, o);
  const loops = act ? act.loops : 0; const per = act && act.loops ? act.rows / act.loops : 0;
  let actual = '';
  if (o.analyze) { if (!act || !act.loops) actual = ' (never executed)'; else { const t0 = 0.01 + (n.startup || 0) * 0.0005, t1 = t0 + 0.002 * (act.rows + 1) / (1 + act.loops) + (n.total || 0) * 0.0004; actual = o.timing ? ' (actual time=' + PQS_ms(t0) + '..' + PQS_ms(t1) + ' rows=' + per.toFixed(2) + ' loops=' + act.loops + ')' : ' (actual rows=' + per.toFixed(2) + ' loops=' + act.loops + ')'; } }
  lines.push(arrow + name + (cost ? '  ' + cost : '') + actual);
  const d = t => lines.push(pad + t);
  if (n.disabled) d('Disabled: true');
  const q = ctx.qual; const own = n.T && n.rels[0] ? n.rels[0].alias : null; const dep = e => PQS_dep(e, { qual: q, own }); const depj = e => PQS_dep(e, { qual: q });
  if (n.t === 'Index Scan' || n.t === 'Index Only Scan') { if (n.iq) d('Index Cond: ' + (n.iq.used.length > 1 ? '(' + n.iq.used.map(dep).join(' AND ') + ')' : n.iq.used.map(dep).join(''))); }
  if (n.t === 'Bitmap Heap Scan') d('Recheck Cond: ' + (n.recheck.length > 1 ? '(' + n.recheck.map(dep).join(' AND ') + ')' : n.recheck.map(dep).join('')));
  if (n.filter && n.filter.length && (n.t === 'Seq Scan' || n.t === 'Function Scan' || n.t === 'Index Scan' || n.t === 'Index Only Scan' || n.t === 'Bitmap Heap Scan')) { const f = n.filter; d('Filter: ' + (f.length > 1 ? '(' + f.map(dep).join(' AND ') + ')' : dep(f[0]))); }
  if (o.analyze && act && act.loops) {
    if (n.filter && n.filter.length && n.ff) d('Rows Removed by Filter: ' + Math.round(act.removed / act.loops));
    if (n.t === 'Bitmap Heap Scan') { if (act.rechecked) d('Rows Removed by Index Recheck: ' + act.rechecked); d('Heap Blocks: exact=' + Math.round(act.blocks / act.loops)); }
    if (n.t === 'Index Only Scan') d('Heap Fetches: ' + Math.round(act.fetches / act.loops));
  }
  if (n.t === 'Sort') { d('Sort Key: ' + n.sortText.join(', ')); if (o.analyze && act && act.loops) { const kb = Math.max(25, Math.ceil(act.rows * (n.width + 16) / 1024)); d('Sort Method: ' + (n.bounded ? 'top-N heapsort' : 'quicksort') + '  Memory: ' + kb + 'kB'); } }
  const orient = k => { const L = n.kids[0].rels.map(r => r.alias); const a = k.q.a; return PQS_aliasesOf(a).size === 1 && L.includes([...PQS_aliasesOf(a)][0]) ? depj(k.q) : depj({ k: 'op', o: '=', a: k.q.b, b: k.q.a }); };
  if (n.t === 'Hash Join') d('Hash Cond: ' + n.equi.map(orient).join(' AND '));
  if (n.t === 'Merge Join') d('Merge Cond: ' + n.equi.map(orient).join(' AND '));
  if ((n.t === 'Hash Join' || n.t === 'Merge Join' || (n.t === 'Nested Loop')) && n.allq && !n.nestParam) { const extra = n.t === 'Nested Loop' ? n.allq : n.allq.filter(q2 => !n.equi.some(k => k.q === q2)); if (extra.length) d('Join Filter: ' + (extra.length > 1 ? '(' + extra.map(depj).join(' AND ') + ')' : depj(extra[0]))); }
  if (n.t === 'Nested Loop' && n.nestParam) { const extra = n.allq.filter(q2 => !n.kids[1].iq.used.includes(q2)); if (extra.length) d('Join Filter: ' + extra.map(dep).join(' AND ')); }
  if (n.t === 'Hash' && o.analyze && act && act.loops) d('Buckets: ' + Math.max(1024, 1 << Math.ceil(Math.log2(Math.max(1, act.rows)))) + '  Batches: 1  Memory Usage: ' + Math.max(9, Math.ceil(act.rows * (n.width + 24) / 1024)) + 'kB');
  if ((n.t === 'HashAggregate' || n.t === 'GroupAggregate') && n.keysText) { d('Group Key: ' + n.keysText.join(', ')); if (o.analyze && n.t === 'HashAggregate' && act) d('Batches: 1  Memory Usage: 24kB'); }
  if (n.t === 'LockRows') { /* nothing extra */ }
  if (o.analyze && act && act.loops && n.T && o.buffers) { const b = Math.round(act.buf); if (n.t === 'Seq Scan' || n.t === 'Index Scan' || n.t === 'Index Only Scan' || n.t === 'Bitmap Heap Scan') d('Buffers: shared hit=' + (b + (n.t.includes('Index') ? act.idxbuf : 0))); }
  if (o.analyze && act && act.loops && (n.t === 'Index Scan' || n.t === 'Index Only Scan')) lines.splice(lines.length - (o.buffers ? 1 : 0), 0, pad + 'Index Searches: ' + act.loops);
  // children
  const kids = n.t === 'Bitmap Heap Scan' ? [{ bm: true }] : n.kids || [];
  for (const k of kids) {
    if (k.bm) { const sub = { t: 'Bitmap Index Scan', I: n.I, T: n.T, startup: 0, total: n.bmCost, rows: n.bmRows, width: 0, rels: n.rels, filter: [], iq: n.iq, act: act ? { rows: act.rows + act.rechecked, loops: act.loops, removed: 0, buf: 0, idxbuf: act.idxbuf } : null }; const bl = []; const ar = ' '.repeat(2 + 6 * depth) + '->  '; const pd = ' '.repeat(8 + 6 * depth);
      let h2 = ar + 'Bitmap Index Scan on ' + n.I.name + '  ' + (o.costs ? '(cost=0.00..' + n.bmCost.toFixed(2) + ' rows=' + n.bmRows + ' width=0)' : ''); if (o.analyze && act && act.loops) { const per2 = (act.rows + act.rechecked) / act.loops; h2 += o.timing ? ' (actual time=0.010..0.010 rows=' + per2.toFixed(2) + ' loops=' + act.loops + ')' : ' (actual rows=' + per2.toFixed(2) + ' loops=' + act.loops + ')'; }
      lines.push(h2.replace(/\s+$/, '')); lines.push(pd + 'Index Cond: ' + (n.iq.used.length > 1 ? '(' + n.iq.used.map(dep).join(' AND ') + ')' : n.iq.used.map(dep).join(''))); if (o.analyze && act && act.loops) { lines.push(pd + 'Index Searches: ' + act.loops); if (o.buffers) lines.push(pd + 'Buffers: shared hit=' + act.idxbuf); } continue; }
    if (k.t === 'Materialize' && k.hidden) { PQS_planLines(s, k.kids[0], o, depth + 1, false, lines, ctx); continue; }
    PQS_planLines(s, k, o, depth + 1, false, lines, ctx);
  }
}
function PQS_explain(s, sess, st) {
  const o = Object.assign({ analyze: false, buffers: null, costs: true, timing: true, summary: null, verbose: false, format: 'text' }, st.o);
  if (o.format !== 'text') PQS_E('this lab simulator prints EXPLAIN in text format only', '0A000');
  if (o.timing === 'false' || o.timing === false) o.timing = false;
  if (o.analyze && o.buffers === null) o.buffers = true; if (o.buffers === 'on' || o.buffers === 'true') o.buffers = true;
  const inner = st.inner; let lines = [], root, P = null, ctxq = { qual: false }; let execMs = 0.05;
  if (inner.k === 'select') { P = PQS_planSelect(s, sess, inner); root = P.plan; ctxq.qual = P.ctx.qual; const rels = new Set(); const walk = n => { if (n.T) rels.add(n.T.name); (n.kids || []).forEach(walk); }; walk(root); for (const r of rels) PQS_lockRel(s, sess, r, 0); if (o.analyze) { const snap = PQS_stmtSnap(s, sess); PQS_runPlan(P, { s, sess, snap }); } else PQS_stmtSnap(s, sess); }
  else {
    const T = s.tables[inner.table]; if (!T) PQS_E('relation "' + inner.table + '" does not exist', '42P01', inner.pos);
    const alias = inner.alias || T.name; const res = inner.k === 'insert' ? null : PQS_targets(s, sess, T, alias, inner.where);
    if (res) { const rel = res.rel; const sw = inner.k === 'update' ? inner.sets.reduce((a, x) => a + rel.R.widthOf(PQS_colIx(T, x.n)), 0) : 0; res.node.width = sw + 6; }
    const kind = { insert: 'Insert', update: 'Update', delete: 'Delete' }[inner.k];
    let kid = res ? res.node : { t: 'Result', kids: [], rels: [], startup: 0, total: 0.01, rows: 1, width: 4 };
    if (o.analyze) { if (inner.k === 'update') { const r = PQS_doUpdate(s, sess, inner); } else if (inner.k === 'delete') PQS_doDelete(s, sess, inner); else PQS_doInsert(s, sess, inner); }
    root = { t: kind + ' on ' + T.name, kids: [kid], rels: [{ alias: T.name }], startup: kid.startup, total: kid.total + (kid.rows || 1) * 0.01, rows: 0, width: 0, dml: true, act: o.analyze ? { rows: 0, loops: 1, removed: 0 } : null };
    if (alias !== T.name) root.t = kind + ' on ' + T.name + ' ' + alias;
  }
  if (root.dml) { const hd = root.t + '  ' + (o.costs ? '(cost=' + root.startup.toFixed(2) + '..' + root.total.toFixed(2) + ' rows=0 width=0)' : '') + (o.analyze ? (o.timing ? ' (actual time=0.020..0.020 rows=0.00 loops=1)' : ' (actual rows=0.00 loops=1)') : ''); lines.push(hd.replace(/\s+$/, '')); PQS_planLines(s, root.kids[0], o, 1, false, lines, ctxq); }
  else PQS_planLines(s, root, o, 0, true, lines, ctxq);
  if (o.summary !== false && o.summary !== 'off' && (o.summary === true || o.analyze)) { lines.push('Planning Time: 0.050 ms'); if (o.analyze) lines.push('Execution Time: ' + (0.05 + (root.total || 1) * 0.001).toFixed(3) + ' ms'); }
  return { cols: [{ n: 'QUERY PLAN', ty: 'text' }], rows: lines.map(l => [l]), tag: 'EXPLAIN', kind: 'select' };
}

;
// Catalog views, system functions and set-returning functions of the PostgreSQL simulator. Every top-level name starts with PQS_.
// Column names and order follow the PostgreSQL 19 catalogs (checked with \d on a real server).

const PQS_TS = '2026-12-20 10:00:00.000000+00';
const PQS_relOid = (s, nm) => { const r = s.tables[nm] || s.indexes[nm]; return r ? r.oid : null; };
const PQS_relName = (s, oid) => { for (const k in s.tables) if (s.tables[k].oid === oid) return k; for (const k in s.indexes) if (s.indexes[k].oid === oid) return k; for (const k in PQS_SYSOID) if (PQS_SYSOID[k] === oid) return k; return String(oid); };
const PQS_SYSOID = { pg_locks: 12345, pg_class: 1259, pg_stat_activity: 12346 };
const PQS_dbOid = 16384 - 1;
const PQS_mapRows = (cols, rows) => ({ cols: cols.map(c => ({ n: c[0], ty: c[1] })), rows });
const PQS_SYS = {};
const PQS_FNTAB = {};

/* ---------- sizes ---------- */
function PQS_toastChunks(s, T) { // pack the out-of-line values of every stored version into toast pages
  let chunks = [], nchunks = 0;
  for (const p of T.pages) for (const l of p.lp) { if (l.f !== 1) continue; const t = l.t; for (const c in t.toast || {}) { const ti = t.toast[c]; if (!ti.ext) continue; let left = ti.stored; while (left > 0) { const n = Math.min(1996, left); chunks.push(PQS_ALIGN(24 + 8 + 4 + n) + 4); left -= n; nchunks++; } } }
  if (!chunks.length) return { pages: 0, chunks: 0, idxPages: 0, any: false };
  let pages = 1, free = PQS_PAGE - PQS_PHDR; for (const c of chunks) { if (c > free) { pages++; free = PQS_PAGE - PQS_PHDR; } free -= c; }
  const perIdxPage = Math.floor((PQS_PAGE - 40) * 0.9 / 24); const leaves = Math.max(1, Math.ceil(nchunks / perIdxPage));
  return { pages, chunks: nchunks, idxPages: 1 + leaves + (leaves > 1 ? 1 : 0), any: true };
}
function PQS_toastKnown(T) { return T.toastMade; }
function PQS_sizeOfRel(s, nm, fork) {
  const T = s.tables[nm]; if (T) { if (fork === 'fsm') return T.fsmMade ? 24576 : 0; if (fork === 'vm') return T.vmMade ? 8192 : 0; return T.pages.length * PQS_PAGE; }
  const I = s.indexes[nm]; if (I) return PQS_idxSize(s, s.tables[I.table], I); return null;
}
function PQS_tableSize(s, T) {
  const ts = PQS_toastChunks(s, T), hasToast = T.cols.some(c => /^(text|varchar|bpchar)$/.test(c.ty));
  const toast = !hasToast ? 0 : ts.pages * PQS_PAGE + (ts.pages >= 2 ? 24576 : 0) + (ts.any ? ts.idxPages : 1) * PQS_PAGE;
  return T.pages.length * PQS_PAGE + (T.fsmMade && T.pages.length ? 24576 : 0) + (T.vmMade ? 8192 : 0) + toast;
}
const PQS_indexesSize = (s, T) => T.idx.reduce((a, nm) => a + PQS_idxSize(s, T, s.indexes[nm]), 0);
const PQS_relArg = (s, v) => typeof v === 'number' ? PQS_relName(s, v) : String(v).replace(/^public\./, '');
function PQS_needRel(s, v) { const nm = PQS_relArg(s, v); if (!PQS_relExists(s, nm)) PQS_fail('relation "' + v + '" does not exist', '42P01'); return nm; }
function PQS_xmaxDisplay(t) { return t.xmax; }

/* ---------- scalar system functions ---------- */
Object.assign(PQS_FN, {
  pg_stat_statements_reset: { ret: () => 'text', ext: 'pg_stat_statements', f: (a, c) => { c.s.stmts = {}; return '2026-12-20 10:00:00.000000+00'; } },
  pg_relation_size: { ret: () => 'int8', f: (a, c) => { const nm = PQS_needRel(c.s, a[0]); const f = a[1]; return PQS_sizeOfRel(c.s, nm, f); } },
  pg_table_size: { ret: () => 'int8', f: (a, c) => { const nm = PQS_needRel(c.s, a[0]); const T = c.s.tables[nm]; return T ? PQS_tableSize(c.s, T) : PQS_sizeOfRel(c.s, nm); } },
  pg_indexes_size: { ret: () => 'int8', f: (a, c) => { const nm = PQS_needRel(c.s, a[0]); const T = c.s.tables[nm]; return T ? PQS_indexesSize(c.s, T) : 0; } },
  pg_total_relation_size: { ret: () => 'int8', f: (a, c) => { const nm = PQS_needRel(c.s, a[0]); const T = c.s.tables[nm]; return T ? PQS_tableSize(c.s, T) + PQS_indexesSize(c.s, T) : PQS_sizeOfRel(c.s, nm); } },
  pg_column_size: { ret: () => 'int4', rowAware: true, f: (a, c, t, r, args) => { const v = a[0]; if (PQS_isText(t[0])) { const raw = PQS_blen(String(v)); const tup = r && r.tup; const ti = tup && tup.toast && args[0].col !== undefined ? tup.toast[args[0].col] : null; if (ti) return ti.comp !== null && ti.comp !== undefined ? (ti.ext ? ti.comp + 4 : ti.comp + 8) : ti.ext ? ti.raw : raw + 4; return raw <= 126 ? raw + 1 : raw + 4; } return ({ int2: 2, int4: 4, int8: 8, bool: 1, float8: 8, float4: 4 })[t[0]] || 8; } },
  pg_column_compression: { ret: () => 'text', nonstrict: true, rowAware: true, f: (a, c, t, r, args) => { const tup = r && r.tup; const ti = tup && tup.toast && args[0].col !== undefined ? tup.toast[args[0].col] : null; return ti && ti.comp !== null && ti.comp !== undefined ? PQS_setting(c.s, c.sess, 'default_toast_compression') : null; } },
  txid_current: { ret: () => 'int8', vol: 1, f: (a, c) => PQS_xidOf(c.s, c.sess) },
  pg_current_xact_id: { ret: () => 'int8', vol: 1, f: (a, c) => PQS_xidOf(c.s, c.sess) },
  pg_current_xact_id_if_assigned: { ret: () => 'int8', nonstrict: true, f: (a, c) => (c.sess.xact && c.sess.xact.xid) || null },
  txid_current_if_assigned: { ret: () => 'int8', nonstrict: true, f: (a, c) => (c.sess.xact && c.sess.xact.xid) || null },
  pg_current_snapshot: { ret: () => 'text', f: (a, c) => { const sn = PQS_takeSnap(c.s, c.sess); return sn.xmin + ':' + sn.xmax + ':' + sn.xip.join(','); } },
  txid_current_snapshot: { ret: () => 'text', f: (a, c) => { const sn = PQS_takeSnap(c.s, c.sess); return sn.xmin + ':' + sn.xmax + ':' + sn.xip.join(','); } },
  age: { ret: () => 'int4', f: (a, c) => c.s.xid - a[0] },
  mxid_age: { ret: () => 'int4', f: () => 0 },
  pg_current_wal_lsn: { ret: () => 'pg_lsn', f: (a, c) => c.s.wal.lsn }, pg_current_wal_insert_lsn: { ret: () => 'pg_lsn', f: (a, c) => c.s.wal.lsn }, pg_current_wal_flush_lsn: { ret: () => 'pg_lsn', f: (a, c) => c.s.wal.lsn },
  pg_wal_lsn_diff: { ret: () => 'numeric', f: a => a[0] - a[1] },
  pg_walfile_name: { ret: () => 'text', f: a => { const seg = Math.floor(a[0] / 16777216); return '000000010000000' + Math.floor(seg / 256).toString(16).toUpperCase().padStart(1, '0') + ('00000000' + (seg % 256).toString(16).toUpperCase()).slice(-8).replace(/^/, '') ; } },
  pg_switch_wal: { ret: () => 'pg_lsn', f: (a, c) => { const w = c.s.wal; w.lsn = (Math.floor(w.lsn / 16777216) + 1) * 16777216 + 24; return w.lsn - 24 - 0; } },
  pg_blocking_pids: { ret: () => '_int4', f: (a, c) => { const o = Object.values(c.s.sess).find(x => x.pid === a[0]); return o && o.pend ? o.pend.on.map(id => c.s.sess[id].pid) : []; } },
  pg_terminate_backend: { ret: () => 'bool', f: (a, c) => { const o = Object.values(c.s.sess).find(x => x.pid === a[0]); if (!o) { return false; } if (o === c.sess) return true; PQS_abortX(c.s, o); o.dead = true; o.pend = null; return true; } },
  pg_cancel_backend: { ret: () => 'bool', f: (a, c) => { const o = Object.values(c.s.sess).find(x => x.pid === a[0]); if (!o) return false; if (o.pend) { o.pend = null; o.inbox.push('ERROR:  canceling statement due to user request'); } return true; } },
  pg_get_indexdef: { ret: () => 'text', f: (a, c) => { const nm = PQS_relArg(c.s, a[0]); const I = c.s.indexes[nm]; if (!I) return null; return 'CREATE ' + (I.unique ? 'UNIQUE ' : '') + 'INDEX ' + I.name + ' ON public.' + I.table + ' USING ' + I.method + ' (' + I.colIdx.map((k, i) => c.s.tables[I.table].cols[k].n + (I.desc[i] ? ' DESC' : '')).join(', ') + ')' + (I.incIdx.length ? ' INCLUDE (' + I.incIdx.map(k => c.s.tables[I.table].cols[k].n).join(', ') + ')' : '') + (I.where ? ' WHERE ' + PQS_dep(I.where) : ''); } },
  get_raw_page: { ret: () => 'bytea', ext: 'pageinspect', f: (a, c) => { const nm = PQS_needRel(c.s, a[0]); const T = c.s.tables[nm]; if (!T) PQS_fail('"' + nm + '" is not a heap', '42809'); if (a[1] >= T.pages.length || a[1] < 0) PQS_fail('block number ' + a[1] + ' is out of range for relation "' + nm + '"', '22023'); return { raw: nm, blk: a[1] }; } },
  pg_stat_get_numscans: { ret: () => 'int8', f: () => 0 },
  pg_postmaster_start_time: { ret: () => 'timestamptz', f: () => PQS_TS },
  pg_get_viewdef: { ret: () => 'text', f: () => '' },
  pg_advisory_lock: { ret: () => 'void', f: () => '' },
  array_length: { ret: () => 'int4', f: a => a[0].length },
  cardinality: { ret: () => 'int4', f: a => a[0].length },
  pg_size_bytes: { ret: () => 'int8', f: a => { const m = /^\s*([\d.]+)\s*([kMGT]?B|bytes)?\s*$/i.exec(a[0]); if (!m) PQS_fail('invalid size: "' + a[0] + '"', '22023'); const u = (m[2] || 'B').toLowerCase(); return Math.round(Number(m[1]) * ({ b: 1, bytes: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 })[u]); } },
  set_config: { ret: () => 'text', f: (a, c) => { c.sess.guc[a[0]] = a[1]; return a[1]; } }
});
const PQS_origCompileFn = PQS_compileFn;
PQS_compileFn = function (e, scope, ctx) {
  const fn = PQS_FN[e.n];
  if (fn && fn.ext && ctx.s && ctx.s.exts.indexOf(fn.ext) < 0) PQS_fail('function ' + e.n + '(' + e.args.map(a => { try { return PQS_tn(PQS_compile(a, scope, ctx).ty); } catch (x) { return 'unknown'; } }).join(', ') + ') does not exist', '42883', e.pos, { detail: 'There is no function of that name.' });
  if (fn && fn.rowAware) { const args = e.args.map(a => PQS_compile(a, scope, ctx)), tys = args.map(a => a.ty); return { ty: fn.ret(tys), name: e.n, f: r => { const v = args.map(a => a.f(r)); if (!fn.nonstrict && v.some(x => x === null)) return null; return fn.f(v, ctx, tys, r, args); } }; }
  return PQS_origCompileFn(e, scope, ctx);
};

/* ---------- set-returning functions ---------- */
PQS_FNTAB.generate_series = (s, sess, a) => { const [lo, hi, st] = a; const step = st === undefined ? 1 : st; if (step === 0) PQS_fail('step size cannot equal zero', '22023'); const out = []; if (step > 0) for (let v = lo; v <= hi; v += step) out.push([v]); else for (let v = lo; v >= hi; v += step) out.push([v]); const ty = [lo, hi].some(v => Math.abs(v) >= 2147483648) ? 'int8' : 'int4'; return { cols: [{ n: 'generate_series', ty }], rows: out, args: a }; };
PQS_FNTAB.heap_page_items = (s, sess, a) => {
  if (s.exts.indexOf('pageinspect') < 0) PQS_fail('function heap_page_items(unknown) does not exist', '42883');
  const pg = a[0]; const T = s.tables[pg.raw], p = T.pages[pg.blk]; const rows = [];
  p.lp.forEach((l, i) => { if (l.f === 1) { const t = l.t; rows.push([i + 1, l.o, 1, l.l, t.xmin, PQS_xmaxDisplay(t), t.cmin || 0, [t.c[0], t.c[1] + 1], t.im2 | 0, t.im, t.hoff, null, null, '\\x']); } else rows.push([i + 1, l.f === 2 ? l.o + 1 : 0, l.f, 0, null, null, null, null, null, null, null, null, null, null]); });
  return { cols: [['lp', 'int4'], ['lp_off', 'int4'], ['lp_flags', 'int4'], ['lp_len', 'int4'], ['t_xmin', 'xid'], ['t_xmax', 'xid'], ['t_field3', 'int4'], ['t_ctid', 'tid'], ['t_infomask2', 'int4'], ['t_infomask', 'int4'], ['t_hoff', 'int4'], ['t_bits', 'text'], ['t_oid', 'oid'], ['t_data', 'bytea']].map(c => ({ n: c[0], ty: c[1] })), rows, args: a };
};
PQS_FNTAB.page_header = (s, sess, a) => { if (s.exts.indexOf('pageinspect') < 0) PQS_fail('function page_header(unknown) does not exist', '42883'); const pg = a[0]; const p = s.tables[pg.raw].pages[pg.blk]; return { cols: [['lsn', 'pg_lsn'], ['checksum', 'int2'], ['flags', 'int2'], ['lower', 'int2'], ['upper', 'int2'], ['special', 'int2'], ['pagesize', 'int2'], ['version', 'int2'], ['prune_xid', 'xid']].map(c => ({ n: c[0], ty: c[1] })), rows: [[s.wal.lsn, 0, 0, PQS_pageLower(p), PQS_pageUpper(p), 8192, 8192, 4, p.prune || 0]], args: a }; };
PQS_FNTAB.pg_stat_get_activity = null;

/* ---------- catalog views ---------- */
const PQS_ts = n => n ? PQS_TS : null;
PQS_SYS.pg_class = (s, sess) => { const rows = []; const mk = (nm, kind, o, extra) => rows.push([o.oid, nm, 2200, o.relpages === undefined ? 0 : o.relpages, o.reltuples === undefined ? -1 : o.reltuples, o.relallvisible || 0, o.relallfrozen || 0, kind, o.natts || 0, o.relfrozenxid || 0, o.toast || 0, !!o.hasidx]); for (const k in s.tables) { const T = s.tables[k]; const ts = PQS_toastChunks(s, T); mk(k, 'r', Object.assign({}, T, { natts: T.cols.length, hasidx: T.idx.length > 0, toast: T.toastMade || ts.any ? T.oid + 100000 : 0 })); } for (const k in s.indexes) { const I = s.indexes[k], T = s.tables[I.table]; const sh = PQS_idxShape(s, T, I); mk(k, 'i', { oid: I.oid, relpages: sh.pages, reltuples: T.reltuples >= 0 ? T.reltuples : -1, natts: I.colIdx.length + I.incIdx.length }); } return PQS_mapRows([['oid', 'oid'], ['relname', 'name'], ['relnamespace', 'oid'], ['relpages', 'int4'], ['reltuples', 'float4'], ['relallvisible', 'int4'], ['relallfrozen', 'int4'], ['relkind', 'bpchar'], ['relnatts', 'int2'], ['relfrozenxid', 'xid'], ['reltoastrelid', 'oid'], ['relhasindex', 'bool']], rows); };
PQS_SYS.pg_tables = s => PQS_mapRows([['schemaname', 'name'], ['tablename', 'name'], ['tableowner', 'name'], ['tablespace', 'name'], ['hasindexes', 'bool'], ['hasrules', 'bool'], ['hastriggers', 'bool'], ['rowsecurity', 'bool']], Object.keys(s.tables).sort().map(k => ['public', k, 'postgres', null, s.tables[k].idx.length > 0, false, false, false]));
PQS_SYS.pg_indexes = s => PQS_mapRows([['schemaname', 'name'], ['tablename', 'name'], ['indexname', 'name'], ['tablespace', 'name'], ['indexdef', 'text']], Object.keys(s.indexes).sort((a, b) => s.indexes[a].table.localeCompare(s.indexes[b].table) || a.localeCompare(b)).map(k => { const I = s.indexes[k]; return ['public', I.table, k, null, PQS_FN.pg_get_indexdef.f([k], { s, sess: null })]; }));
PQS_SYS.pg_stats = (s) => { const rows = []; for (const k of Object.keys(s.tables).sort()) { const T = s.tables[k]; if (!T.stats) continue; T.cols.forEach((c, i) => { const st = T.stats[i]; const arr = a => a && a.length ? a : null; rows.push(['public', k, T.oid, c.n, i + 1, false, Math.fround(st.nullfrac), st.width, Math.fround(st.nd), arr(st.mcv), arr(st.mcf), st.hist, st.corr, null]); }); } return PQS_mapRows([['schemaname', 'name'], ['tablename', 'name'], ['tableid', 'oid'], ['attname', 'name'], ['attnum', 'int2'], ['inherited', 'bool'], ['null_frac', 'float4'], ['avg_width', 'int4'], ['n_distinct', 'float4'], ['most_common_vals', '_text'], ['most_common_freqs', '_float4'], ['histogram_bounds', '_text'], ['correlation', 'float4'], ['most_common_elems', '_text']], rows.map(r => { const T = s.tables[r[1]]; const ty = T.cols[r[4] - 1].ty; const fix = ty; return r; })); };
PQS_SYS.pg_stat_user_tables = s => PQS_mapRows([['relid', 'oid'], ['schemaname', 'name'], ['relname', 'name'], ['seq_scan', 'int8'], ['last_seq_scan', 'timestamptz'], ['seq_tup_read', 'int8'], ['idx_scan', 'int8'], ['last_idx_scan', 'timestamptz'], ['idx_tup_fetch', 'int8'], ['n_tup_ins', 'int8'], ['n_tup_upd', 'int8'], ['n_tup_del', 'int8'], ['n_tup_hot_upd', 'int8'], ['n_tup_newpage_upd', 'int8'], ['n_live_tup', 'int8'], ['n_dead_tup', 'int8'], ['n_mod_since_analyze', 'int8'], ['n_ins_since_vacuum', 'int8'], ['last_vacuum', 'timestamptz'], ['last_autovacuum', 'timestamptz'], ['last_analyze', 'timestamptz'], ['last_autoanalyze', 'timestamptz'], ['vacuum_count', 'int8'], ['autovacuum_count', 'int8'], ['analyze_count', 'int8'], ['autoanalyze_count', 'int8']], Object.keys(s.tables).sort().map(k => { const T = s.tables[k], c = T.cnt; const L = PQS_liveDead(s, T); return [T.oid, 'public', k, c.seqScans || 0, c.seqScans ? PQS_TS : null, c.seqRead || 0, c.idxScans || 0, c.idxScans ? PQS_TS : null, c.idxFetch || 0, c.ins, c.upd, c.del, c.hot, c.upd - c.hot, L.live, L.dead, c.modsince, c.insSince === undefined ? c.ins : c.insSince, c.lastVacuum !== undefined && c.vacuums ? PQS_TS : null, null, c.analyzes ? PQS_TS : null, null, c.vacuums || 0, c.autovacuums || 0, c.analyzes || 0, 0]; }));
// live and dead tuple estimates the stats collector would report right now
function PQS_liveDead(s, T) { let live = 0, dead = 0; for (const p of T.pages) for (const l of p.lp) { if (l.f === 1) { if (PQS_vacLive(s, l.t) && !(l.t.xmax && !(l.t.im & PQS_IM.XMAX_I) && !(l.t.im & PQS_IM.LOCKONLY) && PQS_xstate(s, l.t.xmax) === 'c')) live++; else if (PQS_xstate(s, l.t.xmin) !== 'a' || true) dead++; } } return { live, dead: T.cnt.deadC !== undefined ? T.cnt.deadC : dead }; }
PQS_SYS.pg_stat_user_indexes = s => PQS_mapRows([['relid', 'oid'], ['indexrelid', 'oid'], ['schemaname', 'name'], ['relname', 'name'], ['indexrelname', 'name'], ['idx_scan', 'int8'], ['last_idx_scan', 'timestamptz'], ['idx_tup_read', 'int8'], ['idx_tup_fetch', 'int8']], Object.keys(s.indexes).sort().map(k => { const I = s.indexes[k]; const n = (s.stat.idxscan[k] || 0); return [s.tables[I.table].oid, I.oid, 'public', I.table, k, n, n ? PQS_TS : null, s.stat.idxtup[k] || 0, s.stat.idxtup[k] || 0]; }));
PQS_SYS.pg_database = s => PQS_mapRows([['oid', 'oid'], ['datname', 'name'], ['datfrozenxid', 'xid'], ['datminmxid', 'xid'], ['datconnlimit', 'int4']], [[1, 'template1', 663, 1, -1], [4, 'template0', 663, 1, -1], [5, 'postgres', Math.min(...Object.values(s.tables).map(t => t.relfrozenxid || s.xid).concat([s.lab.dbfrozen || 663])), 1, -1], [PQS_dbOid, s.db, Math.min(...Object.values(s.tables).map(t => t.relfrozenxid || s.xid).concat([s.lab.dbfrozen || 663])), 1, -1]].sort((a, b) => a[1] < b[1] ? -1 : 1));
PQS_SYS.pg_settings = (s, sess) => PQS_mapRows([['name', 'text'], ['setting', 'text'], ['unit', 'text'], ['context', 'text'], ['source', 'text']], Object.keys(PQS_SETTINGS).filter(k => !/_$/.test(k)).sort().map(k => { const v = PQS_setting(s, sess, k); const u = PQS_UNITS[k]; return [k, u ? String(PQS_num(s, sess, k)) : v, u === 'kB' || u === 'ms' || u === 's' || u === 'MB' || u === '8kB' ? u : null, 'user', sess.guc[k] !== undefined ? 'session' : 'default']; }));
PQS_SYS.pg_extension = s => PQS_mapRows([['oid', 'oid'], ['extname', 'name'], ['extversion', 'text']], s.exts.map((e, i) => [13000 + i, e, ({ plpgsql: '1.0', pageinspect: '1.13', pg_stat_statements: '1.12' })[e] || '1.0']));
PQS_SYS.pg_stat_wal = s => PQS_mapRows([['wal_records', 'int8'], ['wal_fpi', 'int8'], ['wal_bytes', 'numeric'], ['wal_fpi_bytes', 'numeric'], ['wal_buffers_full', 'int8'], ['stats_reset', 'text']], [[s.wal.recs, s.wal.fpi, s.wal.bytes, 0, 0, '2026-12-20 09:00:00.000000+00']]);
PQS_SYS.pg_stat_checkpointer = s => PQS_mapRows([['num_timed', 'int8'], ['num_requested', 'int8'], ['num_done', 'int8'], ['write_time', 'float8'], ['sync_time', 'float8'], ['buffers_written', 'int8']], [[s.wal.timed || 0, s.wal.reqs, s.wal.ckpts, 0, 0, s.wal.ckptBuffers || 0]]);
PQS_SYS.pg_stat_replication = s => PQS_mapRows([['pid', 'int4'], ['usesysid', 'oid'], ['usename', 'name'], ['application_name', 'text'], ['client_addr', 'text'], ['client_hostname', 'text'], ['client_port', 'int4'], ['backend_start', 'text'], ['backend_xmin', 'xid'], ['state', 'text'], ['sent_lsn', 'pg_lsn'], ['write_lsn', 'pg_lsn'], ['flush_lsn', 'pg_lsn'], ['replay_lsn', 'pg_lsn'], ['write_lag', 'text'], ['flush_lag', 'text'], ['replay_lag', 'text'], ['sync_priority', 'int4'], ['sync_state', 'text'], ['reply_time', 'text']], s.replicas.map(r => [r.pid, 10, 'replicator', r.name, r.addr, null, 40000, '2026-12-20 09:00:00.000000+00', null, r.state || 'streaming', s.wal.lsn, s.wal.lsn - 0, s.wal.lsn - (r.lag || 0), s.wal.lsn - (r.lag || 0), r.lagt || '00:00:00.0004', r.lagt || '00:00:00.0009', r.lagt || '00:00:00.0011', r.sync ? 1 : 0, r.sync ? 'sync' : 'async', '2026-12-20 10:00:00.000000+00']));
PQS_SYS.pg_replication_slots = s => PQS_mapRows([['slot_name', 'name'], ['plugin', 'name'], ['slot_type', 'text'], ['database', 'name'], ['active', 'bool'], ['xmin', 'xid'], ['restart_lsn', 'pg_lsn'], ['wal_status', 'text'], ['safe_wal_size', 'int8']], s.slots.map(r => [r.name, null, 'physical', null, !!r.active, r.xmin || null, r.restart, 'reserved', null]));
PQS_SYS.pg_stat_activity = (s, sess) => {
  const bg = [['autovacuum launcher'], ['logical replication launcher'], ['io worker'], ['io worker'], ['io worker'], ['background writer'], ['checkpointer'], ['walwriter']];
  const rows = [];
  const cols = ['datid:oid', 'datname:name', 'pid:int4', 'leader_pid:int4', 'usesysid:oid', 'usename:name', 'application_name:text', 'client_addr:text', 'client_hostname:text', 'client_port:int4', 'backend_start:timestamptz', 'xact_start:timestamptz', 'query_start:timestamptz', 'state_change:timestamptz', 'wait_event_type:text', 'wait_event:text', 'state:text', 'backend_xid:xid', 'backend_xmin:xid', 'query_id:int8', 'query:text', 'backend_type:text'].map(c => c.split(':'));
  bg.forEach(([t], i) => rows.push([null, null, 30 + i, null, t === 'logical replication launcher' || t === 'autovacuum launcher' ? 10 : null, t === 'logical replication launcher' || t === 'autovacuum launcher' ? 'postgres' : null, '', null, null, null, PQS_TS, null, null, null, 'Activity', t === 'autovacuum launcher' ? 'AutovacuumMain' : t === 'logical replication launcher' ? 'LogicalLauncherMain' : t === 'io worker' ? 'IoWorkerMain' : t === 'background writer' ? 'BgwriterHibernate' : t === 'checkpointer' ? 'CheckpointerMain' : 'WalWriterMain', null, null, null, null, '', t]));
  for (const k of Object.keys(s.sess)) {
    const o = s.sess[k]; if (o.dead) continue; const cur = o === sess; const st = o.pend ? 'active' : cur ? 'active' : !o.xact ? 'idle' : o.xact.aborted ? 'idle in transaction (aborted)' : 'idle in transaction';
    let wt = null, we = null; if (o.pend) { wt = 'Lock'; we = o.pend.kind === 'relation' ? 'relation' : o.pend.kind === 'tuple' ? 'transactionid' : 'transactionid'; } else if (!cur) { wt = 'Client'; we = 'ClientRead'; }
    const qtxt = cur ? (sess.curQuery || o.query) : o.pend ? o.pend.src : o.query;
    rows.push([PQS_dbOid, s.db, o.pid, null, 10, 'postgres', o.app, '172.17.0.1', null, 40000 + o.id, PQS_TS, o.xact ? PQS_TS : null, o.query ? PQS_TS : null, PQS_TS, wt, we, st, o.xact && o.xact.xid ? o.xact.xid : null, o.xmin || null, null, qtxt, 'client backend']);
  }
  rows.sort((a, b) => a[2] - b[2]);
  return PQS_mapRows(cols, rows);
};
PQS_SYS.pg_locks = (s, sess) => {
  const rows = []; const cols = ['locktype:text', 'database:oid', 'relation:oid', 'page:int4', 'tuple:int2', 'virtualxid:text', 'transactionid:xid', 'classid:oid', 'objid:oid', 'objsubid:int2', 'virtualtransaction:text', 'pid:int4', 'mode:text', 'granted:bool', 'fastpath:bool', 'waitstart:timestamptz'].map(c => c.split(':'));
  for (const k of Object.keys(s.sess)) {
    const o = s.sess[k]; if (o.dead) continue; const vx = (o.id + 2) + '/' + (o.vx || (o.vx = 10 + o.id)); const x = o.xact;
    if (x || o === sess) rows.push(['virtualxid', null, null, null, null, vx, null, null, null, null, vx, o.pid, 'ExclusiveLock', true, true, null]);
    if (x && x.xid) rows.push(['transactionid', null, null, null, null, null, x.xid, null, null, null, vx, o.pid, 'ExclusiveLock', true, false, null]);
    for (const h of o.held) rows.push(['relation', PQS_dbOid, PQS_relOid(s, h.rel) || 0, null, null, null, null, null, null, null, vx, o.pid, PQS_LM[h.mode], !!h.granted, h.mode <= 2, null]);
    if (o === sess) rows.push(['relation', PQS_dbOid, PQS_SYSOID.pg_locks, null, null, null, null, null, null, null, vx, o.pid, 'AccessShareLock', true, true, null]);
    if (o.pend) { const p = o.pend;
      if (p.kind === 'relation') rows.push(['relation', PQS_dbOid, PQS_relOid(s, p.rel) || 0, null, null, null, null, null, null, null, vx, o.pid, PQS_LM[p.mode], false, false, PQS_TS]);
      else { if (p.kind === 'tuple') rows.push(['tuple', PQS_dbOid, PQS_relOid(s, p.rel), p.loc ? p.loc[0] : 0, p.loc ? p.loc[1] + 1 : 0, null, null, null, null, null, vx, o.pid, 'ExclusiveLock', true, false, null]); for (const xid of p.xids || []) rows.push(['transactionid', null, null, null, null, null, xid, null, null, null, vx, o.pid, 'ShareLock', false, false, PQS_TS]); }
    }
  }
  return PQS_mapRows(cols, rows);
};
PQS_SYS.pg_stat_statements = (s, sess) => {
  if (s.exts.indexOf('pg_stat_statements') < 0) PQS_fail('relation "pg_stat_statements" does not exist', '42P01');
  const cols = ['userid:oid', 'dbid:oid', 'toplevel:bool', 'queryid:int8', 'query:text', 'plans:int8', 'total_plan_time:float8', 'calls:int8', 'total_exec_time:float8', 'min_exec_time:float8', 'max_exec_time:float8', 'mean_exec_time:float8', 'stddev_exec_time:float8', 'rows:int8', 'shared_blks_hit:int8', 'shared_blks_read:int8', 'shared_blks_dirtied:int8', 'shared_blks_written:int8'].map(c => c.split(':'));
  const rows = Object.values(s.stmts).map(e => [10, PQS_dbOid, true, e.qid, e.q, 0, 0, e.calls, e.total, e.min, e.max, e.total / e.calls, 0, e.rows, e.hit, 0, 0, 0]);
  return PQS_mapRows(cols, rows);
};
PQS_SYS.pg_stat_database = (s) => PQS_mapRows([['datid', 'oid'], ['datname', 'name'], ['numbackends', 'int4'], ['xact_commit', 'int8'], ['xact_rollback', 'int8'], ['blks_read', 'int8'], ['blks_hit', 'int8'], ['deadlocks', 'int8']], [[PQS_dbOid, s.db, Object.keys(s.sess).length, s.commits || 0, s.rollbacks || 0, 0, 0, s.deadlocks || 0]]);
PQS_SYS.pg_prepared_xacts = () => PQS_mapRows([['transaction', 'xid'], ['gid', 'text'], ['prepared', 'timestamptz'], ['owner', 'name'], ['database', 'name']], []);
PQS_SYS.pg_stat_lock = s => PQS_mapRows([['locktype', 'text'], ['waits', 'int8'], ['wait_time', 'float8'], ['fastpath_exceeded', 'int8']], ['relation', 'transactionid', 'tuple', 'virtualxid'].map(t => [t, (s.lockWaits || {})[t] || 0, 0, 0]));

;
// The psql front end of the simulator: statement dispatch, DDL, transactions, VACUUM, SET/SHOW, locks and waits, backslash
// commands, and the entry points the labs call (PQS_shell, PQS_run). Every top-level name starts with PQS_.

const PQS_EXTS = 'amcheck bloom btree_gin btree_gist citext cube dblink dict_int dict_xsyn earthdistance file_fdw fuzzystrmatch hstore intarray isn lo ltree pageinspect pg_buffercache pg_freespacemap pg_prewarm pg_stat_statements pg_surgery pg_trgm pg_visibility pg_walinspect pgcrypto pgrowlocks pgstattuple postgres_fdw seg sslinfo tablefunc tcn tsm_system_rows tsm_system_time unaccent uuid-ossp xml2'.split(' ');
const PQS_EXTDESC = { plpgsql: 'PL/pgSQL procedural language', pageinspect: 'inspect the contents of database pages at a low level', pg_stat_statements: 'track planning and execution statistics of all SQL statements executed' };
const PQS_EXTVER = { plpgsql: '1.0', pageinspect: '1.13', pg_stat_statements: '1.12' };
const PQS_BOOLGUC = new Set(['enable_seqscan', 'enable_indexscan', 'enable_indexonlyscan', 'enable_bitmapscan', 'enable_hashjoin', 'enable_mergejoin', 'enable_nestloop', 'enable_sort', 'enable_hashagg', 'enable_material', 'enable_memoize', 'autovacuum', 'fsync', 'full_page_writes', 'jit', 'log_lock_waits', 'track_io_timing', 'hot_standby']);
const PQS_NOSET = new Set(['block_size', 'data_checksums', 'server_version', 'server_version_num', 'max_connections', 'shared_buffers', 'wal_level', 'shared_preload_libraries', 'max_wal_senders', 'wal_segment_size', 'max_locks_per_transaction', 'io_method', 'port', 'listen_addresses', 'max_prepared_transactions', 'ssl', 'server_encoding', 'autovacuum_max_workers']);

/* ---------- settings ---------- */
function PQS_gucValue(s, name, raw, pos) {
  const n = name.toLowerCase();
  if (!(Object.keys(PQS_SETTINGS).some(k => k.toLowerCase() === n)) && !/^[a-z_]+\.[a-z_]+$/.test(n)) PQS_fail('unrecognized configuration parameter "' + name + '"', '42704');
  if (PQS_NOSET.has(n)) PQS_fail('parameter "' + n + '" cannot be ' + (n === 'block_size' || n === 'data_checksums' || n === 'server_version' || n === 'server_version_num' || n === 'wal_segment_size' ? 'changed' : 'changed without restarting the server'), '55P02');
  let v = String(raw);
  if (PQS_BOOLGUC.has(n)) { const l = v.toLowerCase(); if (['on', 'true', 'yes', '1', 't'].includes(l)) return 'on'; if (['off', 'false', 'no', '0', 'f'].includes(l)) return 'off'; PQS_fail('parameter "' + n + '" requires a Boolean value', '22023'); }
  if (n === 'default_transaction_isolation' || n === 'transaction_isolation') { const l = v.toLowerCase(); if (['read committed', 'repeatable read', 'serializable', 'read uncommitted'].includes(l)) return l === 'read uncommitted' ? 'read committed' : l; PQS_fail('invalid value for parameter "' + name + '": "' + v + '"', '22023', { hint: 'Available values: serializable, repeatable read, read committed, read uncommitted.' }); }
  const unit = PQS_UNITS[n];
  if (unit) {
    const m = /^\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]*)\s*$/.exec(v); if (!m) PQS_fail('invalid value for parameter "' + name + '": "' + v + '"', '22023');
    let base = Number(m[1]); const u = m[2];
    if (unit === 'ms' || unit === 's') { const f = { '': unit === 'ms' ? 1 : 1000, ms: 1, s: 1000, min: 60000, h: 3600000, d: 86400000 }[u]; if (f === undefined) PQS_fail('invalid value for parameter "' + name + '": "' + v + '"', '22023', { hint: 'Valid units for this parameter are "us", "ms", "s", "min", "h", and "d".' }); const ms = base * f; return PQS_fmtMs(ms, unit); }
    if (unit === 'kB') { const f = { '': 1, B: 1 / 1024, kB: 1, MB: 1024, GB: 1048576, TB: 1073741824 }[u]; if (f === undefined) PQS_fail('invalid value for parameter "' + name + '": "' + v + '"', '22023', { hint: 'Valid units for this parameter are "B", "kB", "MB", "GB", and "TB".' }); return PQS_fmtKb(base * f); }
    if (unit === '8kB' || unit === 'MB') { const f = { '': unit === 'MB' ? 1024 : 8, B: 1 / 1024, kB: 1, MB: 1024, GB: 1048576, TB: 1073741824 }[u]; if (f === undefined) PQS_fail('invalid value for parameter "' + name + '": "' + v + '"', '22023'); return PQS_fmtKb(base * f); }
  }
  if (/^(random_page_cost|seq_page_cost|cpu_tuple_cost|cpu_index_tuple_cost|cpu_operator_cost)$/.test(n) && !/^\d+(\.\d+)?$/.test(v)) PQS_fail('invalid value for parameter "' + name + '": "' + v + '"', '22023');
  return v;
}
function PQS_fmtMs(ms, unit) { if (unit === 's') { ms = ms; } if (ms === 0) return '0'; const steps = [['d', 86400000], ['h', 3600000], ['min', 60000], ['s', 1000], ['ms', 1]]; for (const [u, f] of steps) if (ms % f === 0) return ms / f + u; return ms + 'ms'; }
function PQS_fmtKb(kb) { if (kb === 0) return '0'; const steps = [['TB', 1073741824], ['GB', 1048576], ['MB', 1024], ['kB', 1]]; for (const [u, f] of steps) if (kb % f === 0) return kb / f + u; return kb + 'kB'; }
function PQS_doSet(s, sess, st) {
  if (st.k === 'settx') { if (sess.xact && sess.xact.snap && sess.xact.wrote !== undefined && sess.xact.queried) PQS_fail('SET TRANSACTION ISOLATION LEVEL must be called before any query', '25001'); if (!sess.xact || !sess.xact.explicit) { return { tag: 'SET', notices: ['WARNING:  SET TRANSACTION can only be used in transaction blocks'] }; } sess.xact.iso = st.iso; return { tag: 'SET' }; }
  const n = st.name.toLowerCase(); const v = PQS_gucValue(s, n, st.value, st.vpos);
  if (st.local) { if (!sess.xact || !sess.xact.explicit) return { tag: 'SET', notices: ['WARNING:  SET LOCAL can only be used in transaction blocks'] }; sess.local[n] = v; return { tag: 'SET' }; }
  sess.guc[n] = v; if (n === 'application_name') sess.app = v; return { tag: 'SET' };
}
function PQS_doShow(s, sess, st) {
  const n = st.name.toLowerCase(); let v = PQS_setting(s, sess, n);
  if (n === 'transaction_isolation') v = sess.xact ? sess.xact.iso : PQS_setting(s, sess, 'default_transaction_isolation');
  const unit = PQS_UNITS[n]; if (unit && sess.guc[n] === undefined && s.g[n] === undefined) v = PQS_gucValue(s, n, PQS_SETTINGS[Object.keys(PQS_SETTINGS).find(k => k.toLowerCase() === n)], 0);
  return { cols: [{ n: n, ty: 'text' }], rows: [[v]], tag: 'SHOW', kind: 'select' };
}

/* ---------- DDL ---------- */
const PQS_UNSUPPORTED_TYPES = ['timestamp', 'timestamptz', 'date', 'time', 'uuid', 'jsonb', 'json', 'bytea', 'interval', 'inet', 'money'];
function PQS_createTable(s, sess, st) {
  PQS_xidOf(s, sess);
  if (s.tables[st.table] || s.indexes[st.table]) { if (st.ine) return { tag: 'CREATE TABLE', notices: ['NOTICE:  relation "' + st.table + '" already exists, skipping'] }; PQS_E('relation "' + st.table + '" already exists', '42P07'); }
  const seen = new Set(), cols = [];
  for (const d of st.cols) { if (seen.has(d.n)) PQS_E('column "' + d.n + '" specified more than once', '42701', d.pos); seen.add(d.n); cols.push({ n: d.n, ty: d.ty, len: d.len, nn: d.nn, def: d.def, ser: !!d.ser && !d.ident, ident: !!d.ident, storage: PQS_isText(d.ty) ? 'extended' : 'plain' }); }
  const pkCols = st.pk || st.cols.filter(c => c.pk).map(c => c.n);
  if (st.pk && st.cols.some(c => c.pk) || st.cols.filter(c => c.pk).length > 1) PQS_E('multiple primary keys for table "' + st.table + '" are not allowed', '42P16', st.pos);
  const T = PQS_newTable(s, st.table, cols, st.opts);
  if (st.opts) PQS_applyOpts(T, st.opts);
  if (pkCols.length) { for (const c of pkCols) { const i = PQS_colIx(T, c); if (i < 0) { delete s.tables[st.table]; PQS_E('column "' + c + '" named in key does not exist', '42703', st.pos); } T.cols[i].nn = true; } const I = PQS_addIndex(s, sess, T, { name: st.table + '_pkey', cols: pkCols, unique: true, pk: true }, st.pos); T.pk = I.name; }
  const uniq = st.uniq.concat(st.cols.filter(c => c.uniq).map(c => [c.n]));
  for (const u of uniq) PQS_addIndex(s, sess, T, { name: PQS_uniqueName(s, PQS_defName(T, u, 'key')), cols: u, unique: true }, st.pos);
  PQS_wal(s, 200, 'ddl'); return { tag: 'CREATE TABLE' };
}
function PQS_applyOpts(T, opts) { for (const k of Object.keys(opts)) { const v = opts[k]; if (k === 'fillfactor') { const f = Number(v); if (!(f >= 10 && f <= 100)) PQS_fail('value ' + v + ' out of bounds for option "fillfactor"', '22023', undefined, { detail: 'Valid values are between "10" and "100".' }); T.fillfactor = f; } else if (k === 'toast_tuple_target') T.toastTarget = Number(v); else if (/^autovacuum_|^vacuum_|^toast\./.test(k) || k === 'parallel_workers') T.opts[k] = v; else PQS_fail('unrecognized parameter "' + k + '"', '22023'); } }
function PQS_createIndex(s, sess, st) {
  const T = s.tables[st.table]; if (!T) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos);
  if (!['btree'].includes(st.method)) {
    if (['hash', 'gin', 'gist', 'brin', 'spgist'].includes(st.method)) { const col = st.cols[0] && st.cols[0].e.k === 'col' ? T.cols[PQS_colIx(T, st.cols[0].e.n)] : null; if (col && st.method !== 'hash' && st.method !== 'brin') PQS_E('data type ' + PQS_tn(col.ty) + ' has no default operator class for access method "' + st.method + '"', '42704', undefined, { hint: 'You must specify an operator class for the index or define a default operator class for the data type.' }); PQS_E('this lab simulator builds btree indexes only; ' + st.method + ' indexes are explained in the lesson', '0A000'); }
    PQS_E('access method "' + st.method + '" does not exist', '42704', st.pos);
  }
  const cols = st.cols.map(c => { if (c.e.k !== 'col') PQS_E('this lab simulator builds indexes on plain columns only', '0A000', c.pos); const i = PQS_colIx(T, c.e.n); if (i < 0) PQS_E('column "' + c.e.n + '" does not exist', '42703', c.pos); return c.e.n; });
  const name = st.name || PQS_uniqueName(s, PQS_defName(T, cols, 'idx'));
  if (s.tables[name] || s.indexes[name]) { if (st.ine) return { tag: 'CREATE INDEX', notices: ['NOTICE:  relation "' + name + '" already exists, skipping'] }; PQS_E('relation "' + name + '" already exists', '42P07', st.pos); }
  PQS_lockRel(s, sess, T.name, 4); PQS_xidOf(s, sess);
  if (st.uniq) { const seen = new Map(); for (const p of T.pages) for (const l of p.lp) if (l.f === 1 && PQS_vacLive(s, l.t)) { const k = cols.map(c => l.t.v[PQS_colIx(T, c)]); if (k.some(x => x === null)) continue; const key = JSON.stringify(k); if (seen.has(key)) PQS_E('could not create unique index "' + name + '"', '23505', undefined, { detail: 'Key (' + cols.join(', ') + ')=(' + k.join(', ') + ') is duplicated.' }); seen.set(key, 1); } }
  PQS_addIndex(s, sess, T, { name, cols, unique: st.uniq, desc: st.cols.map(c => c.dir === 'desc'), include: st.include, where: st.where }, st.pos);
  T.relpages = T.pages.length; T.reltuples = PQS_liveCount(T); T.relallvisible = T.vm.filter(v => v & 1).length;
  PQS_wal(s, 300 + T.pages.length * 100, 'index'); return { tag: 'CREATE INDEX' };
}
function PQS_dropRel(s, sess, st) {
  PQS_xidOf(s, sess);
  const nm = st.name; let T = s.tables[nm], I = s.indexes[nm];
  if (st.kind === 'extension') { const i = s.exts.indexOf(nm); if (i < 0) { if (st.ie) return { tag: 'DROP EXTENSION', notices: ['NOTICE:  extension "' + nm + '" does not exist, skipping'] }; PQS_E('extension "' + nm + '" does not exist', '42704', st.pos); } s.exts.splice(i, 1); return { tag: 'DROP EXTENSION' }; }
  if (st.kind === 'table') { if (!T) { if (st.ie) return { tag: 'DROP TABLE', notices: ['NOTICE:  table "' + nm + '" does not exist, skipping'] }; if (I) PQS_E('"' + nm + '" is not a table', '42809', st.pos, { hint: 'Use DROP INDEX to remove an index.' }); PQS_E('table "' + nm + '" does not exist', '42P01'); } PQS_lockRel(s, sess, nm, 7); for (const ix of T.idx) delete s.indexes[ix]; delete s.tables[nm]; return { tag: 'DROP TABLE' }; }
  if (!I) { if (st.ie) return { tag: 'DROP INDEX', notices: ['NOTICE:  index "' + nm + '" does not exist, skipping'] }; if (T) PQS_E('"' + nm + '" is not an index', '42809', st.pos, { hint: 'Use DROP TABLE to remove a table.' }); PQS_E('index "' + nm + '" does not exist', '42704', st.pos); }
  if (I.pk || I.unique && s.tables[I.table].pk === nm) PQS_E('cannot drop index ' + nm + ' because constraint ' + nm + ' on table ' + I.table + ' requires it', '2BP01', st.pos, { hint: 'You can drop constraint ' + nm + ' on table ' + I.table + ' instead.' });
  const t = s.tables[I.table]; PQS_lockRel(s, sess, t.name, 7); t.idx = t.idx.filter(x => x !== nm); delete s.indexes[nm]; PQS_bump(t); return { tag: 'DROP INDEX' };
}
function PQS_alterTable(s, sess, st) {
  PQS_xidOf(s, sess);
  const T = s.tables[st.table]; if (!T) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos);
  PQS_lockRel(s, sess, T.name, 7);
  if (st.add) { const d = st.add; if (PQS_colIx(T, d.n) >= 0) PQS_E('column "' + d.n + '" of relation "' + T.name + '" already exists', '42701', d.pos); const c = { n: d.n, ty: d.ty, len: d.len, nn: d.nn, def: d.def, ser: false, storage: PQS_isText(d.ty) ? 'extended' : 'plain' }; if (d.def) { const f = PQS_compile(d.def, { cols: [] }, { s, sess }); c.missing = PQS_cast(f.f([]), f.ty, c.ty); } if (d.nn && !d.def && PQS_liveCount(T)) PQS_E('column "' + d.n + '" of relation "' + T.name + '" contains null values', '23502', d.pos); T.cols.push(c); if (T.stats) T.stats.push(PQS_colStats(T, c, [], 0)); PQS_bump(T); return { tag: 'ALTER TABLE' }; }
  if (st.col) { const i = PQS_colIx(T, st.col.n); if (i < 0) PQS_E('column "' + st.col.n + '" of relation "' + T.name + '" does not exist', '42703', st.col.pos); const v = st.storage.toLowerCase(); if (!['plain', 'external', 'extended', 'main'].includes(v)) PQS_E('invalid storage type "' + st.storage + '"', '42601'); if (v !== 'plain' && !PQS_isText(T.cols[i].ty)) PQS_E('column data type ' + PQS_tn(T.cols[i].ty) + ' can only have storage PLAIN', '42804'); T.cols[i].storage = v; return { tag: 'ALTER TABLE' }; }
  if (st.opts) { PQS_applyOpts(T, st.opts); return { tag: 'ALTER TABLE' }; }
  if (st.rename) { if (s.tables[st.rename] || s.indexes[st.rename]) PQS_E('relation "' + st.rename + '" already exists', '42P07', st.pos); s.tables[st.rename] = T; delete s.tables[T.name]; for (const ix of T.idx) s.indexes[ix].table = st.rename; T.name = st.rename; return { tag: 'ALTER TABLE' }; }
  PQS_E('syntax error', '42601');
}
function PQS_truncate(s, sess, st) { const T = s.tables[st.table]; if (!T) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos); PQS_lockRel(s, sess, T.name, 7); PQS_xidOf(s, sess); T.pages = []; T.vm = []; T.fsm = []; T.tgt = null; T.relpages = 0; T.reltuples = -1; T.stats = null; T.relallvisible = 0; T.toastMade = false; PQS_bump(T); return { tag: 'TRUNCATE TABLE' }; }
function PQS_createExt(s, sess, st) {
  PQS_xidOf(s, sess);
  if (s.exts.includes(st.name)) { if (st.ine) return { tag: 'CREATE EXTENSION', notices: ['NOTICE:  extension "' + st.name + '" already exists, skipping'] }; PQS_E('extension "' + st.name + '" already exists', '42710'); }
  if (!PQS_EXTS.includes(st.name)) PQS_E('extension "' + st.name + '" is not available', '0A000', undefined, { hint: 'The extension must first be installed on the system where PostgreSQL is running.' });
  s.exts.push(st.name); return { tag: 'CREATE EXTENSION' };
}

/* ---------- maintenance ---------- */
function PQS_doVacuum(s, sess, st) {
  if (sess.xact && sess.xact.explicit) PQS_E((st.k === 'repack' ? 'REPACK' : 'VACUUM') + ' cannot run inside a transaction block', '25001');
  const names = st.table ? [st.table] : Object.keys(s.tables); const out = [];
  if (st.table && !s.tables[st.table]) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos);
  for (const nm of names) {
    const T = s.tables[nm]; PQS_lockRel(s, sess, nm, st.o && st.o.full ? 7 : 3);
    if (st.o && st.o.full) PQS_rewrite(s, sess, T); else PQS_vacuumTable(s, sess, T, st.o || {});
    T.vmMade = T.vmMade || !(st.o && st.o.full); if (!(st.o && st.o.full) && T.pages.length > 3) T.fsmMade = true; else if (!(st.o && st.o.full) && T.pages.length) T.fsmMade = T.fsmMade || T.pages.length >= 3;
    if (st.o && st.o.analyze) PQS_analyze(s, T);
    PQS_bump(T);
  }
  return { tag: 'VACUUM' };
}
// VACUUM FULL / REPACK: write a compact copy of the live rows into new pages.
function PQS_rewrite(s, sess, T) {
  PQS_xidOf(s, sess);
  const snap = { xmin: s.xid, xmax: s.xid, xip: [], cid: 1e9 }; const live = [];
  for (const p of T.pages) for (const l of p.lp) if (l.f === 1 && PQS_vacLive(s, l.t) && !(l.t.xmax && !(l.t.im & PQS_IM.XMAX_I) && !(l.t.im & PQS_IM.LOCKONLY) && PQS_xstate(s, l.t.xmax) === 'c')) live.push(l.t);
  T.pages = []; T.vm = []; T.fsm = []; T.tgt = null; const me = sess.xact.xid;
  for (const t of live) { const sz = PQS_tupSize(T, t.v, T.cols.length); let pi = T.pages.length - 1; if (pi < 0 || !PQS_fits(T.pages[pi], sz.len)) { PQS_page(T); pi = T.pages.length - 1; } const nt = Object.assign({}, t, { xmin: t.frozen ? t.xmin : t.xmin, xmax: 0, im: PQS_IM.XMIN_C | PQS_IM.XMAX_I | (sz.hasNull ? 1 : 0) | (sz.hasVar ? 2 : 0), im2: T.cols.length, cmin: 0, cmax: 0, toast: sz.toast }); const i = PQS_place(T.pages[pi], nt, sz.len); nt.c = [pi, i]; }
  T.pages.forEach((p, i) => { T.vm[i] = 0; T.fsm[i] = PQS_pageFree(p); });
  T.relpages = T.pages.length; T.reltuples = live.length; T.relallvisible = 0; T.cnt.live = live.length; T.cnt.dead = 0; T.cnt.deadC = 0; T.relfrozenxid = Math.min(s.xid, PQS_horizon(s));
  PQS_wal(s, 400 + T.pages.length * 8192 / 4, 'rewrite'); s.wal.fpi += T.pages.length; T.vmMade = false; T.fsmMade = false;
}
function PQS_doRepack(s, sess, st) { if (sess.xact && sess.xact.explicit) PQS_E('REPACK cannot run inside a transaction block', '25001'); const names = st.table ? [st.table] : Object.keys(s.tables); if (st.table && !s.tables[st.table]) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos); for (const nm of names) { const T = s.tables[nm]; PQS_lockRel(s, sess, nm, 7); PQS_rewrite(s, sess, T); PQS_bump(T); } return { tag: 'REPACK' }; }
function PQS_doAnalyze(s, sess, st) { const names = st.table ? [st.table] : Object.keys(s.tables); if (st.table && !s.tables[st.table]) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos); PQS_xidOf(s, sess); for (const nm of names) { PQS_lockRel(s, sess, nm, 3); PQS_analyze(s, s.tables[nm]); PQS_bump(s.tables[nm]); } return { tag: 'ANALYZE' }; }
function PQS_doCheckpoint(s, sess) { if (false) PQS_fail('must be superuser', '42501'); s.wal.ckpt = s.wal.lsn; s.wal.ckpts++; s.wal.reqs++; s.wal.lsn += 100; return { tag: 'CHECKPOINT' }; }
function PQS_doLock(s, sess, st) {
  if (!sess.xact || !sess.xact.explicit) PQS_E('LOCK TABLE can only be used in transaction blocks', '25P01');
  const T = s.tables[st.table]; if (!T) PQS_E('relation "' + st.table + '" does not exist', '42P01', st.pos);
  const mode = PQS_lidx(st.mode.replace(/ /g, ''));
  try { PQS_lockRel(s, sess, T.name, mode); } catch (e) { if (e instanceof PQS_Blocked && st.nowait) PQS_E('could not obtain lock on relation "' + T.name + '"', '55P03', undefined); throw e; }
  return { tag: 'LOCK TABLE' };
}

/* ---------- transactions and SSI ---------- */
function PQS_sirCheck(s, sess) {
  const x = sess.xact; if (!x || x.iso !== 'serializable' || !x.xid) return;
  const conc = s.sir.filter(o => o.commit > x.startSeq);
  const others = Object.values(s.sess).filter(o => o !== sess && o.xact && o.xact.iso === 'serializable' && !o.xact.aborted);
  const touch = (a, b) => Object.keys(a).some(k => b[k]);
  const check = (y, committed) => touch(x.reads, y.writes) && touch(y.reads, x.writes);
  for (const y of conc) if (check(y, true) && true) PQS_fail('could not serialize access due to read/write dependencies among transactions', '40001', undefined, { detail: 'Reason code: Canceled on identification as a pivot, during commit attempt.', hint: 'The transaction might succeed if retried.' });
}
function PQS_commit(s, sess) {
  const x = sess.xact; const was = x && x.aborted;
  if (x && !was) { PQS_sirCheck(s, sess); }
  if (x && !was && x.iso === 'serializable' && x.xid) { s.sirSeq = (s.sirSeq || 0) + 1; s.sir.push({ xid: x.xid, reads: x.reads, writes: x.writes, commit: s.sirSeq }); if (s.sir.length > 20) s.sir.shift(); }
  if (was) PQS_abortX(s, sess); else { s.commits = (s.commits || 0) + 1; PQS_commitX(s, sess); }
  return was;
}
function PQS_abort(s, sess) { s.rollbacks = (s.rollbacks || 0) + 1; PQS_abortX(s, sess); }

/* ---------- statements ---------- */
function PQS_stmt(s, sess, st, src) {
  switch (st.k) {
    case 'select': return PQS_doSelect(s, sess, st);
    case 'insert': return PQS_doInsert(s, sess, st);
    case 'update': return PQS_doUpdate(s, sess, st);
    case 'delete': return PQS_doDelete(s, sess, st);
    case 'createtable': return PQS_createTable(s, sess, st);
    case 'createindex': return PQS_createIndex(s, sess, st);
    case 'createext': return PQS_createExt(s, sess, st);
    case 'drop': return PQS_dropRel(s, sess, st);
    case 'altertable': return PQS_alterTable(s, sess, st);
    case 'truncate': return PQS_truncate(s, sess, st);
    case 'explain': return PQS_explain(s, sess, st);
    case 'vacuum': return PQS_doVacuum(s, sess, st);
    case 'repack': return PQS_doRepack(s, sess, st);
    case 'analyze': return PQS_doAnalyze(s, sess, st);
    case 'checkpoint': return PQS_doCheckpoint(s, sess);
    case 'lock': return PQS_doLock(s, sess, st);
    case 'set': case 'settx': return PQS_doSet(s, sess, st);
    case 'show': return PQS_doShow(s, sess, st);
    case 'reset': { const n = st.name.toLowerCase(); PQS_gucValue(s, n, PQS_SETTINGS[Object.keys(PQS_SETTINGS).find(k => k.toLowerCase() === n)] || '', 0); delete sess.guc[n]; return { tag: 'RESET' }; }
    default: PQS_E('this lab simulator does not support this statement', '0A000');
  }
}
const PQS_NOXACT = new Set(['vacuum', 'repack', 'checkpoint', 'show', 'set', 'reset']);
// Run one statement for a session. Returns { text, err, blocked }.
function PQS_runOne(s, sess, src) {
  const text = src.trim(); if (!text) return { text: '' };
  sess.query = text; sess.curQuery = text; const t0 = s.clock; s.clock += 1;
  let st;
  try { st = PQS_parse(text); } catch (e) { return PQS_fail2(s, sess, e, text, null); }
  if (!st) return { text: '' };
  sess.ncmd++;
  const k = st.k; const out = []; const notices = [];
  // transaction control
  if (k === 'begin') {
    if (sess.xact && sess.xact.explicit) return { text: 'WARNING:  there is already a transaction in progress\nBEGIN' };
    PQS_xbegin(s, sess, st.iso); sess.xact.explicit = true; return { text: 'BEGIN' };
  }
  if (k === 'commit' || k === 'rollback') {
    if (!sess.xact || !sess.xact.explicit) return { text: 'WARNING:  there is no transaction in progress\n' + (k === 'commit' ? 'COMMIT' : 'ROLLBACK') };
    let tag = k === 'commit' ? 'COMMIT' : 'ROLLBACK';
    if (k === 'commit') { try { const was = PQS_commit(s, sess); if (was) tag = 'ROLLBACK'; } catch (e) { if (e instanceof PQS_Err) { PQS_abort(s, sess); return { text: PQS_errText(e, text), err: true }; } throw e; } } else PQS_abort(s, sess);
    PQS_pump(s); return { text: tag };
  }
  if (sess.xact && sess.xact.aborted) return { text: 'ERROR:  current transaction is aborted, commands ignored until end of transaction block', err: true, code: '25P02' };
  const implicit = !(sess.xact && sess.xact.explicit);
  try {
    if (implicit) PQS_xbegin(s, sess);
    if (PQS_NOXACT.has(k) && !implicit && k !== 'show' && k !== 'set' && k !== 'reset') { /* error raised by the statement */ }
    sess.state = 'active'; if (sess.xact) sess.xact.queried = true;
    const res = PQS_stmt(s, sess, st, text);
    if (implicit) { PQS_commit(s, sess); PQS_pump(s); }
    sess.state = 'idle';
    if (s.exts.includes('pg_stat_statements')) PQS_track(s, text, st, res);
    return { text: PQS_format(res, sess, text), res };
  } catch (e) {
    if (e instanceof PQS_Blocked) return PQS_blockedStmt(s, sess, e, text, st, implicit);
    return PQS_fail2(s, sess, e, text, st, implicit);
  }
}
function PQS_fail2(s, sess, e, text, st, implicit) {
  if (!(e instanceof PQS_Err)) throw e;
  sess.lastErr = { msg: e.message, code: e.sqlstate };
  if (sess.xact) { if (sess.xact.explicit) { sess.xact.aborted = true; if (sess.xact.xid) s.status[sess.xact.xid] = 'a'; sess.held = []; sess.xmin = 0; PQS_wake(s); PQS_pump(s); } else { PQS_abort(s, sess); PQS_pump(s); } }
  return { text: PQS_errText(e, text) + (sess.timing ? '\nTime: 0.201 ms' : ''), err: true, code: e.sqlstate };
}
function PQS_blockedStmt(s, sess, b, text, st, implicit) {
  const verb = st && st.k === 'update' ? 'updating' : st && st.k === 'delete' ? 'deleting' : 'locking';
  const wait = b.kind === 'relation' ? 'waiting for ' + PQS_LM[b.mode] + ' on relation ' + PQS_relOid(s, b.rel) + ' of database ' + PQS_dbOid : 'waiting for ShareLock on transaction ' + ((b.xids || [])[0]);
  const ctx0 = b.kind === 'tuple' ? 'while ' + verb + ' tuple (' + (b.loc ? b.loc[0] + ',' + (b.loc[1] + 1) : '0,1') + ') in relation "' + b.rel + '"' : b.kind === 'transactionid' && st && st.k === 'insert' ? 'while inserting index tuple in relation "' + (st.table) + '"' : null;
  const ctx = (ctx0 ? wait + '\n' + ctx0 : b.kind === 'relation' ? wait : null);
  const bpos = b.kind === 'relation' && s.relPos ? s.relPos[b.rel] : undefined;
  sess.pend = { src: text, kind: b.kind, on: b.on || [], rel: b.rel, mode: b.mode, xids: b.xids, loc: b.loc, ctx, verb };
  if (!sess.pend.on.length) { sess.pend = null; return PQS_fail2(s, sess, new PQS_Err('could not serialize access due to concurrent update', { code: '40001' }), text, st, implicit); }
  s.lockWaits = s.lockWaits || {}; s.lockWaits[b.kind === 'relation' ? 'relation' : b.kind === 'tuple' ? 'transactionid' : 'transactionid'] = (s.lockWaits[b.kind === 'relation' ? 'relation' : 'transactionid'] || 0) + 1;
  const cyc = PQS_cycle(s, sess, sess.pend.on);
  const done = (err, extra) => { sess.pend = null; const r = PQS_fail2(s, sess, err, text, st, implicit); if (extra) r.text = extra + r.text; return r; };
  if (cyc) {
    s.deadlocks = (s.deadlocks || 0) + 1; const lines = [];
    const desc = (from, to) => { const f = s.sess[from], t = s.sess[to]; const p = f.pend; if (p && p.kind === 'relation') return 'Process ' + f.pid + ' waits for ' + PQS_LM[p.mode] + ' on relation ' + PQS_relOid(s, p.rel) + ' of database ' + PQS_dbOid + '; blocked by process ' + t.pid + '.'; return 'Process ' + f.pid + ' waits for ShareLock on transaction ' + ((p && p.xids && p.xids[0]) || (t.xact && t.xact.xid)) + '; blocked by process ' + t.pid + '.'; };
    for (const [f, t] of cyc) lines.push(desc(f, t));
    return done(new PQS_Err('deadlock detected', { code: '40P01', detail: lines.join('\n'), hint: 'See server log for query details.', ctx: ctx0 }));
  }
  const lt = PQS_num(s, sess, 'lock_timeout'), stt = PQS_num(s, sess, 'statement_timeout');
  if (lt > 0 && (!stt || lt <= stt)) return done(new PQS_Err('canceling statement due to lock timeout', { code: '55P03', ctx, pos: bpos }));
  if (stt > 0) return done(new PQS_Err('canceling statement due to statement timeout', { code: '57014', ctx }));
  if (sess.auto === 'cancel') return done(new PQS_Err('canceling statement due to user request', { code: '57014', ctx }), '-- waiting for ' + (b.kind === 'relation' ? 'a table lock' : 'a row lock') + ' held by pid ' + s.sess[sess.pend.on[0]].pid + '; Ctrl-C pressed\nCancel request sent\n');
  sess.state = 'active'; return { text: '', blocked: true, on: sess.pend.on };
}
// Re-run statements of sessions whose blocker has finished.
function PQS_pump(s) {
  let guard = 0;
  while (s.queue.length && guard++ < 50) {
    const id = s.queue.shift(); const o = s.sess[id]; if (!o || !o.pend) continue;
    const src = o.pend.src; o.pend = null; const r = PQS_runOne(s, o, src);
    if (r.blocked) continue; o.inbox.push(r.text);
  }
}
function PQS_format(res, sess, src) {
  let out = '';
  if (res.notices) out += res.notices.join('\n') + '\n';
  if (res.cols && res.kind !== 'dml' || (res.cols && res.rows)) out += PQS_print(res.cols, res.rows, { x: sess.x, nullText: sess.nullText || '' }).replace(/\n$/, '') + '\n';
  if (res.kind === 'select' && res.tag && res.tag !== 'EXPLAIN' && res.tag !== 'SHOW') out += '';
  const tag = res.kind === 'select' || res.tag === 'EXPLAIN' || res.tag === 'SHOW' ? '' : res.tag;
  out += tag ? tag : '';
  out = out.replace(/\n$/, '');
  if (sess.timing && !sess.noTiming) out += (res.cols && (res.kind !== 'dml' || res.rows) ? '\n' : '') + '\nTime: ' + (0.1 + (res.rowCount || (res.rows ? res.rows.length : 0)) * 0.002 + 0.123).toFixed(3) + ' ms';
  return out.replace(/^\n+/, '');
}
function PQS_normalize(src) { let n = 0; return PQS_lex(src).map(t => t.t === 'str' || t.t === 'num' ? '$' + (++n) : src.slice(t.pos, t.end)).join(' ').replace(/\s*([(),.;])\s*/g, (m, c) => (c === ',' || c === ')' || c === '.' || c === ';' ? c + (c === ',' ? ' ' : '') : c === '(' ? '(' : c)).replace(/\( /g, '(').replace(/ ;/g, ''); }
function PQS_track(s, src, st, res) {
  const q = ['select', 'insert', 'update', 'delete'].includes(st.k) ? PQS_normText(src) : src.replace(/\s+/g, ' ').replace(/;\s*$/, '').trim(); let h = 7; for (const ch of q) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const e = s.stmts[q] || (s.stmts[q] = { q, qid: h, calls: 0, total: 0, min: 1e9, max: 0, rows: 0, hit: 0 });
  const ms = 0.02 + (res.rowCount || 0) * 0.0005 + (res.P ? res.P.plan.total * 0.0002 : 0); e.calls++; e.total += ms; e.min = Math.min(e.min, ms); e.max = Math.max(e.max, ms); e.rows += res.rowCount || 0; e.hit += 3;
}
// pg_stat_statements text: constants become $1, $2, ...
function PQS_normText(src) {
  const toks = PQS_lex(src); let n = 0, out = '', last = 0; for (const t of toks) { if (t.t === 'str' || t.t === 'num') { out += src.slice(last, t.pos) + '$' + (++n); last = t.end; } } out += src.slice(last); return out.replace(/\s+/g, ' ').replace(/\s*;\s*$/, '').trim();
}

/* ---------- describing relations (\d) ---------- */
function PQS_typeText(c) { return c.ty === 'varchar' && c.len ? 'character varying(' + c.len + ')' : c.ty === 'bpchar' ? 'character(' + (c.len || 1) + ')' : PQS_tn(c.ty); }
function PQS_defText(s, T, c) { if (c.ser) return "nextval('" + T.name + '_' + c.n + "_seq'::regclass)"; if (c.ident) return 'generated always as identity'; if (c.def) return PQS_dep(c.def).replace(/^\((.*)\)$/, '$1'); return ''; }
function PQS_aligned(title, cols, rows, right) { const w = cols.map((c, i) => Math.max(c.length, ...rows.map(r => String(r[i]).length))); const head = cols.map((c, i) => ' ' + PQS_center(c, w[i]) + ' ').join('|'); const sep = w.map(x => '-'.repeat(x + 2)).join('+'); const body = rows.map(r => r.map((v, i) => { const t = String(v); const last = i === r.length - 1; return right && right[i] ? ' ' + t.padStart(w[i]) + (last ? '' : ' ') : ' ' + (last ? t : t.padEnd(w[i]) + ' '); }).join('|')); const W = head.length; const ttl = title ? ' '.repeat(Math.max(0, Math.floor((W - title.length) / 2))) + title + '\n' : ''; return ttl + head + '\n' + sep + (body.length ? '\n' + body.join('\n') : ''); }
function PQS_describe(s, name, plus) {
  const nm = name.replace(/^public\./, '');
  const T = s.tables[nm], I = s.indexes[nm];
  if (T) {
    const cols = ['Column', 'Type', 'Collation', 'Nullable', 'Default'].concat(plus ? ['Storage', 'Compression', 'Stats target', 'Description'] : []);
    const rows = T.cols.map(c => { const r = [c.n, PQS_typeText(c), '', c.nn ? 'not null' : '', PQS_defText(s, T, c)]; if (plus) r.push(c.storage || 'plain', '', '', ''); return r; });
    let out = PQS_aligned('Table "public.' + T.name + '"', cols, rows) + '\n';
    if (T.idx.length) { out += 'Indexes:\n'; const ixs = T.idx.map(n => s.indexes[n]).sort((a, b) => (b.pk - a.pk) || (b.unique - a.unique) || a.name.localeCompare(b.name)); ixs.forEach(I2 => { out += '    "' + I2.name + '" ' + PQS_indexDef(s, I2) + '\n'; }); }
    if (plus) { const nn = T.cols.filter(c => c.nn); if (nn.length) { out += 'Not-null constraints:\n'; nn.forEach(c => { out += '    "' + T.name + '_' + c.n + '_not_null" NOT NULL "' + c.n + '"\n'; }); } out += 'Access method: heap\n'; if (T.fillfactor !== 100 || Object.keys(T.opts).length) { const o = []; if (T.fillfactor !== 100) o.push('fillfactor=' + T.fillfactor); for (const k of Object.keys(T.opts)) o.push(k + '=' + T.opts[k]); out += 'Options: ' + o.join(', ') + '\n'; } }
    return out;
  }
  if (I) {
    const Tb = s.tables[I.table]; const all = I.colIdx.concat(I.incIdx); const rows = all.map((c, k) => [Tb.cols[c].n, PQS_typeText(Tb.cols[c]), k < I.colIdx.length ? 'yes' : 'no', Tb.cols[c].n]);
    return PQS_aligned('Index "public.' + I.name + '"', ['Column', 'Type', 'Key?', 'Definition'], rows) + '\n' + (I.pk ? 'primary key, ' : I.unique ? 'unique, ' : '') + I.method + ', for table "public.' + I.table + '"' + (I.where ? ', predicate (' + PQS_dep(I.where).replace(/^\((.*)\)$/, '$1') + ')' : '') + '\n';
  }
  return null;
}
function PQS_listRels(s, kinds, plus, pat) {
  const rows = []; const ow = 'postgres';
  if (kinds.includes('t')) for (const k of Object.keys(s.tables).sort()) if (!pat || PQS_likeRe(pat).test(k)) rows.push(['public', k, 'table', ow, k]);
  if (kinds.includes('i')) for (const k of Object.keys(s.indexes).sort()) if (!pat || PQS_likeRe(pat).test(k)) rows.push(['public', k, 'index', ow, s.indexes[k].table]);
  return rows;
}
const PQS_likeRe = p => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
function PQS_metaList(s, kind, plus, pat) {
  const rows = PQS_listRels(s, kind === 'd' ? ['t', 'i'] : [kind === 'dt' ? 't' : 'i'], plus, pat);
  const word = kind === 'dt' ? 'tables' : kind === 'di' ? 'indexes' : 'relations';
  if (!rows.length) return pat ? 'Did not find any ' + (kind === 'dt' ? 'tables' : kind === 'di' ? 'indexes' : 'relations') + ' named "' + pat + '".' : 'Did not find any ' + (kind === 'dt' ? 'tables' : kind === 'di' ? 'relations' : 'relations') + '.';
  const sizeOf = nm => { const T = s.tables[nm]; return T ? PQS_pretty(PQS_tableSize(s, T)) : PQS_pretty(PQS_sizeOfRel(s, nm)); };
  let cols, data;
  if (kind === 'di') { cols = ['Schema', 'Name', 'Type', 'Owner', 'Table'].concat(plus ? ['Persistence', 'Access method', 'Size', 'Description'] : []); data = rows.map(r => r.slice(0, 5).concat(plus ? ['permanent', 'btree', sizeOf(r[1]), ''] : [])); }
  else { cols = ['Schema', 'Name', 'Type', 'Owner'].concat(plus ? ['Persistence', 'Access method', 'Size', 'Description'] : []).concat(kind === 'd' ? [] : []); data = rows.map(r => r.slice(0, 4).concat(plus ? ['permanent', r[2] === 'table' ? 'heap' : 'btree', sizeOf(r[1]), ''] : [])); }
  if (kind === 'd') { cols = ['Schema', 'Name', 'Type', 'Owner']; data = rows.map(r => r.slice(0, 4)); }
  return PQS_aligned('List of ' + (kind === 'dt' ? 'tables' : kind === 'di' ? 'indexes' : 'relations'), cols, data) + '\n(' + data.length + (data.length === 1 ? ' row)' : ' rows)');
}
const PQS_HELP = 'General\n  \\q                     quit psql\n\nQuery Buffer\n  (the lab runs each statement as soon as it ends with a semicolon)\n\nInformational\n  \\d[S+]                 list tables, views, and sequences\n  \\d[S+]  NAME           describe table, view, sequence, or index\n  \\di[S+] [PATTERN]      list indexes\n  \\dt[S+] [PATTERN]      list tables\n  \\dx[+]  [PATTERN]      list extensions\n\nFormatting\n  \\x [on|off|auto]       toggle expanded output\n\nOperating System\n  \\timing [on|off]       toggle timing of commands';
function PQS_meta(s, sess, line) {
  const m = /^\\(\S*)\s*(.*)$/.exec(line.trim()); const cmd = m[1], arg = m[2].trim();
  const onoff = (cur, a, label, key) => { let v; if (!a) v = !cur; else if (/^(on|true|1|yes)$/i.test(a)) v = true; else if (/^(off|false|0|no)$/i.test(a)) v = false; else return { text: 'unrecognized value "' + a + '" for "' + key + '": Boolean expected', err: true, v: cur }; return { v, text: label + (v ? ' is on.' : ' is off.') }; };
  if (cmd === 'x') { if (/^auto$/i.test(arg)) return { text: 'Expanded display is used automatically.' }; const r = onoff(sess.x, arg, 'Expanded display', 'expanded'); sess.x = r.v; return { text: r.text, err: r.err }; }
  if (cmd === 'timing') { const r = onoff(sess.timing, arg, 'Timing', 'timing'); sess.timing = r.v; return { text: r.text, err: r.err }; }
  if (cmd === 'q' || cmd === 'quit') return { text: '(psql would exit here; the lab keeps the session open)' };
  if (cmd === '?') return { text: PQS_HELP };
  if (cmd === 'echo') { return { text: arg.replace(/:(LAST_ERROR_SQLSTATE|LAST_ERROR_MESSAGE|ERROR|ROW_COUNT|SQLSTATE)\b/g, (mm, v) => v === 'LAST_ERROR_SQLSTATE' ? (sess.lastErr ? sess.lastErr.code : '00000') : v === 'LAST_ERROR_MESSAGE' ? (sess.lastErr ? sess.lastErr.msg : '') : v === 'ERROR' ? String(!!sess.lastErr && sess.lastErrLast) : v === 'ROW_COUNT' ? String(sess.rows) : sess.lastErr ? sess.lastErr.code : '00000').replace(/^['"](.*)['"]$/, '$1') }; }
  if (cmd === 'dx') { const rows = s.exts.slice().sort().map(e => [e, PQS_EXTVER[e] || '1.0', 'public', PQS_EXTDESC[e] || '']); rows.forEach(r => { if (r[0] === 'plpgsql') r[2] = 'pg_catalog'; }); return { text: PQS_aligned('List of installed extensions', ['Name', 'Version', 'Schema', 'Description'], rows) + '\n(' + rows.length + (rows.length === 1 ? ' row)' : ' rows)') }; }
  if (cmd === 'd' || cmd === 'd+' || cmd === 'dS' || cmd === 'dS+') { if (arg) { const d = PQS_describe(s, arg, /\+/.test(cmd)); if (!d) return { text: 'Did not find any relation named "' + arg + '".', err: true }; return { text: d.replace(/\n$/, '') }; } return { text: PQS_metaList(s, 'd', false, null) }; }
  if (cmd === 'dt' || cmd === 'dt+') return { text: PQS_metaList(s, 'dt', /\+/.test(cmd), arg || null) };
  if (cmd === 'di' || cmd === 'di+') return { text: PQS_metaList(s, 'di', /\+/.test(cmd), arg || null) };
  return { text: 'invalid command \\' + cmd, err: true };
}

/* ---------- entry points ---------- */
// Feed one line of terminal input to a session. Returns { out, err, blocked, exit }.
function PQS_run(s, line, sid) {
  PQS_statInit(s); PQS_idxFix(s); PQS_CURS = s;
  const sess = s.sess[sid || 1]; const outs = []; let errAny = false, blocked = false;
  const text = line;
  if (/^\s*\\/.test(text) && !sess.buf.trim()) { const r = PQS_meta(s, sess, text); if (r.err) errAny = true; return { out: r.text, err: r.err, exit: r.err ? 1 : 0, text: r.text, errParts: [{ t: r.text, err: !!r.err }] }; }
  const all = sess.buf + (sess.buf ? '\n' : '') + text; const sp = PQS_split(all);
  sess.buf = sp.rest.trim() ? sp.rest.replace(/^\n/, '') : '';
  for (const stmt of sp.stmts) {
    if (PQS_blank(stmt)) continue;
    const r = PQS_runOne(s, sess, stmt + ';'); sess.lastErrLast = !!r.err; if (r.err) errAny = true; if (r.blocked) { blocked = true; continue; } sess.rows = r.res ? (r.res.rowCount || 0) : sess.rows;
    // psql prints the error text to stderr, the rest to stdout; keep the order the learner sees
    outs.push({ t: r.text, err: !!r.err });
    if (r.err) { /* continue with the next statement on the line, like psql */ }
  }
  if (!outs.length && !blocked && sess.buf) return { out: '', hint: true, exit: 0 };
  s.sess[sess.id].inboxRead = true;
  return { out: outs.map(o => o.t).join('\n'), err: errAny, errParts: outs, blocked, exit: errAny ? 1 : 0 };
}
// The terminal playground calls this: returns a string or { err }.
function PQS_shell(s, line, sid) {
  const r = PQS_run(s, line, sid); s.exit = r.exit;
  let pre = ''; const sess = s.sess[sid || 1]; if (sess.inbox.length) { pre = sess.inbox.join('\n') + '\n'; sess.inbox = []; }
  s.promptCont = !!r.hint; // psql prints nothing and switches to the lab-# prompt until the semicolon
  if (r.hint) return pre;
  if (r.err) { const errs = r.errParts.filter(p => p.err).map(p => p.t); const oks = r.errParts.filter(p => !p.err).map(p => p.t); if (!r.out || !oks.length) return { err: pre + r.out }; return { out: pre + oks.join('\n'), err: errs.join('\n') }; }
  return pre + r.out;
}
// For scripted two-session scenarios: take output that arrived for a session while it was blocked.
function PQS_drain(s, sid) { const o = s.sess[sid]; const t = o.inbox.join('\n'); o.inbox = []; return t; }

;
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

;
// Module 1: rows and versions. Heap pages and tuple headers; MVCC visibility; isolation levels.
// Every top-level name starts with PQ1_. The simulator (PQS_) lives in pgsql.js … pgsh.js, the lab plumbing (PQL_) in pglab.js.

/* ---------- shared view: one heap page ---------- */
// The first four line pointers of page 0 of a table, with xmin/xmax, and the ctid chain from old version to new.
function PQ1_page(s, table, title) {
  const T = s.tables[table];
  if (!T || !T.pages.length) return { nodes: { none: { x: 400, y: 100, label: 'No rows stored yet', w: 240, sub: 'CREATE TABLE, then INSERT', kind: 'n', state: 'off' } }, edges: [] };
  const nodes = { page: { x: 400, y: 100, w: 770, h: 150, shape: 'group', label: title || table + ', heap page 0 (8 kB)', kind: 'n' } }, edges = [];
  const lps = T.pages[0].lp.slice(0, 4);
  lps.forEach((l, i) => {
    const id = 'lp' + i, x = 125 + i * 183;
    if (l.f !== 1) { nodes[id] = { x, y: 105, label: '(0,' + (i + 1) + ')', w: 160, sub: l.f === 3 ? 'dead line pointer' : l.f === 2 ? 'redirect' : 'unused', kind: 'n', state: 'off' }; return; }
    const t = l.t, v = t.v.map(x => x === null ? 'NULL' : String(x)).filter((x, j) => j > 0).join(' · ');
    nodes[id] = { x, y: 105, label: '(0,' + (i + 1) + ') ' + PQL_cut(v, 9), w: 160, sub: 'xmin ' + t.xmin + ' · xmax ' + t.xmax, kind: 'c', state: t.xmax ? 'warn' : 'ok' };
    if (t.c && t.xmax && t.c[0] === 0 && t.c[1] !== i && lps[t.c[1]]) edges.push([id, 'lp' + t.c[1], { label: 'ctid', tone: 'acc' }]);
  });
  return { nodes, edges, vars: { tuples: T.pages[0].lp.filter(l => l.f === 1).length, 'next xid': s.xid } };
}

/* ---------- Lesson 1: heap pages and tuples ---------- */
const PQ1_heap = {
  id: 'pg-heap', title: 'Where a row actually lives', mins: 12,
  goal: 'see how Postgres stores rows in 8 kB pages, and why an UPDATE writes a new row version instead of changing the old one.',
  cards: [
    { t: 'read', h: 'You update one row. How many rows exist now?',
      body: 'Run `UPDATE accounts SET balance = 90 WHERE id = 1` on a table with two rows. A `SELECT` still shows two rows. The file on disk holds three.\n\nPostgres never edits a row in place. A table is a [[heap]]: a file cut into 8 kB [[page|pages]], and each page holds [[tuple|tuples]], the stored versions of rows. An `UPDATE` writes a **new** version and marks the old one as ended. A `DELETE` only marks the old one as ended.\n\nEvery version carries two hidden numbers, [[xmin]] and [[xmax]]: the transaction that created it and the one that ended it. Those two numbers are the foundation of everything in this course.',
      points: ['A table is a pile of 8 kB pages; a row is addressed by `ctid = (page, line pointer)`', 'UPDATE = insert a new version + set xmax on the old one', 'Old versions stay until VACUUM removes them', 'Readers never wait for writers, because each sees one specific version'],
      analogy: 'A ledger written in pen. You never erase a line: you cross it out and write the corrected line below. The crossed-out line stays until a clerk (VACUUM) tidies the page.' },
    { t: 'viz', h: 'One UPDATE, seen on the page', body: 'A fresh table `accounts` with an empty page. Transaction 749 inserts two rows, then transaction 750 updates one.',
      size: [800, 260],
      nodes: {
        page: { x: 400, y: 120, w: 770, h: 190, shape: 'group', label: 'accounts: heap page 0 (8 kB)', kind: 'n' },
        t1: { x: 150, y: 130, label: '(0,1) ada 100', w: 200, sub: 'not written yet', kind: 'c', state: 'off' },
        t2: { x: 400, y: 130, label: '(0,2) bob 50', w: 200, sub: 'not written yet', kind: 'c', state: 'off' },
        t3: { x: 650, y: 130, label: '(0,3) ada 90', w: 200, sub: 'not written yet', kind: 'c', state: 'off' },
        rd: { x: 150, y: 235, label: 'Reader', w: 130, shape: 'pill', kind: 'a', state: 'off' }
      },
      vars: { xid: 748 },
      steps: [
        { cap: 'An empty page: a 24-byte header, free space, and nothing else. Row versions will be placed from the back, line pointers from the front.', do: [['var', 'xid', 748]] },
        { cap: 'Transaction 749 inserts two rows. Each tuple gets xmin = 749, xmax = 0 and an address (page, slot): (0,1) and (0,2).', do: [['set', 't1', { state: 'ok', sub: 'xmin 749 · xmax 0' }], ['set', 't2', { state: 'ok', sub: 'xmin 749 · xmax 0' }], ['var', 'xid', 749]] },
        { cap: 'A reader asks for ada and gets 100. It simply reads the only version. Nothing is locked.', do: [['set', 'rd', { state: 'active', sub: 'reads (0,1)' }], ['send', 'rd', 't1', 'balance?', 'ok']] },
        { cap: 'Transaction 750 runs UPDATE … SET balance = 90. Postgres writes a brand new tuple at (0,3), with xmin = 750.', do: [['set', 't3', { state: 'active', sub: 'xmin 750 · xmax 0' }], ['var', 'xid', 750]] },
        { cap: 'The old tuple (0,1) is not erased: its xmax becomes 750 and its own ctid now points on to (0,3).', do: [['set', 't1', { state: 'warn', sub: 'xmin 749 · xmax 750' }], ['link', 't1', 't3', { label: 'ctid', tone: 'acc' }], ['set', 't3', { state: 'ok' }]] },
        { cap: 'The page now holds three tuples for two rows. (0,1) is a dead version once nobody can need it; only VACUUM reclaims it.', do: [['set', 'rd', { sub: 'next read → (0,3)' }], ['send', 'rd', 't3', 'balance?', 'ok'], ['focus', 't1', 't3']] }
      ],
      predict: { at: 3, q: 'Transaction 750 updates ada\'s balance. How many tuples does the page hold afterwards?', options: ['Two: the row is changed in place', 'Three: a new version is added and the old one stays', 'One: the old row is deleted first', 'Two: the old version moves to a separate history table'], answer: 1, why: 'There is no in-place edit and no history table. The page keeps the old version (with xmax set) and gets a new one. That is why a table of two rows can occupy space for three.' } },
    { t: 'quiz', q: 'In PostgreSQL, a row shows `ctid = (0,3)`. What does that tell you?',
      options: ['The row version sits on page 0 of the table file, at line pointer 3', 'The row\'s primary key is 3', 'The row has been updated 3 times', 'The row is the third row of the table, permanently'], answer: 0,
      why: '`ctid` is a physical address: (page number, line pointer number). It changes whenever the row is updated or moved by VACUUM FULL, so it is not an identifier.',
      whyNot: { 1: 'The primary key is a normal column. ctid is a storage address and has no relation to it.', 2: 'ctid does not count updates. After an update the new version simply gets a new address, here (0,3).', 3: 'Not permanent: the next UPDATE of this row creates a new version at a new ctid, and VACUUM FULL renumbers everything.' } },
    { t: 'cmds', list: ['CREATE TABLE', 'INSERT INTO', 'SELECT', 'ctid', 'xmin', 'xmax', 'UPDATE', 'CREATE EXTENSION', 'heap_page_items()', 'get_raw_page()', '\\d', '\\dt', 'pg_relation_size()'] },
    { t: 'play', kind: 'terminal', h: 'Try it: watch a row get a new version',
      body: 'You are connected to an empty PostgreSQL 19 database as a superuser. Create a table, then look at the hidden columns before and after an UPDATE. Finally open the page itself with the `pageinspect` extension.',
      size: [800, 220], prompt: 'lab=#',
      welcome: 'psql (19.0). Type SQL ending in a semicolon, or a backslash command such as \\dt. The database is empty.',
      init: () => PQL_init('pg-heap'),
      cmds: PQL_cmds(),
      try: ["CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);", "INSERT INTO accounts VALUES (1, 'ada', 100), (2, 'bob', 50);", 'SELECT ctid, xmin, xmax, * FROM accounts;', 'UPDATE accounts SET balance = 90 WHERE id = 1;', '\\d accounts', '\\dt', "SELECT pg_relation_size('accounts');"],
      view: s => PQ1_page(s, 'accounts'),
      goals: [
        { text: 'Create accounts with two rows, then SELECT ctid, xmin and xmax next to the data', check: s => PQL_sawOk(s, /^SELECT ctid, xmin, xmax/i, /\(0,2\)/),
          solve: ['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);', "INSERT INTO accounts VALUES (1, 'ada', 100), (2, 'bob', 50);", 'SELECT ctid, xmin, xmax, * FROM accounts;'] },
        { text: 'UPDATE ada\'s balance and see that her row moved to a new ctid with a new xmin', check: s => PQL_ran(s, /^UPDATE accounts/i) && PQL_saw(s, /\(0,3\)\s*\|\s*\d+\s*\|\s*0\s*\|\s*1\s*\|\s*ada/),
          solve: ['UPDATE accounts SET balance = 90 WHERE id = 1;', 'SELECT ctid, xmin, xmax, * FROM accounts;'] },
        { text: 'Open the page with heap_page_items and find the old version, now carrying an xmax', check: s => PQL_sawOk(s, /heap_page_items/, /\|\s*\d{3,}\s*\|\s*\(0,3\)/),
          solve: ['CREATE EXTENSION pageinspect;', "SELECT lp, lp_flags, t_xmin, t_xmax, t_ctid FROM heap_page_items(get_raw_page('accounts', 0));"] }
      ],
      hints: ['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int); then INSERT two rows, then SELECT ctid, xmin, xmax, * FROM accounts;', 'UPDATE accounts SET balance = 90 WHERE id = 1; then run the same SELECT again. Ada is now at (0,3).', 'CREATE EXTENSION pageinspect; then SELECT lp, lp_flags, t_xmin, t_xmax, t_ctid FROM heap_page_items(get_raw_page(\'accounts\', 0));'],
      done: 'You saw all three versions on the page: the two inserted rows and the update. The first row\'s old tuple (0,1) is still there with t_xmax set and t_ctid pointing to (0,3). That chain of versions is what MVCC is made of.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** treating an `UPDATE` as cheap because "it only changes one number". Every update writes a whole new tuple (plus new index entries unless it qualifies as a [[HOT update]]), and the old one becomes garbage. A hot counter updated 1000 times a second makes 1000 dead tuples a second.\n\n**Best practice:** update only what changed, keep rows narrow, and leave free space in each page for same-page updates (`fillfactor`, for example 90 on update-heavy tables). Never use `ctid` as an identifier: use a primary key. And expect `count(*)` on a big table to read it all, because only the page and the tuple headers can say which versions you may see.',
      points: ['A HOT update needs no changed indexed column and free room in the same page', '`SELECT count(*)` scans: there is no stored row count', 'ctid changes on UPDATE and on VACUUM FULL'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these statements write a NEW tuple version into the table\'s heap?',
      options: ['UPDATE accounts SET balance = 90 WHERE id = 1', 'INSERT INTO accounts VALUES (3, \'cy\', 10)', 'DELETE FROM accounts WHERE id = 2', 'SELECT * FROM accounts WHERE id = 1 FOR UPDATE'], answer: [0, 1],
      why: 'INSERT writes a first version and UPDATE writes a replacement version. DELETE and SELECT … FOR UPDATE only stamp an existing tuple (xmax) and write nothing new.',
      whyNot: { 2: 'A DELETE only sets xmax on the existing tuple. The row stays on the page, invisible to later snapshots, until VACUUM.', 3: 'A row lock is recorded in the existing tuple\'s xmax (and its infomask). No new version is created.' } },
    { t: 'quiz', kind: 'order', q: 'Order what Postgres does for UPDATE accounts SET balance = 90 WHERE id = 1.',
      items: ['Find the current version of the row and take a row lock on it', 'Write a new tuple with the new values and xmin = the updating transaction', 'Set xmax on the old tuple and point its ctid to the new one', 'On COMMIT, mark the transaction committed (the old version dies later, by VACUUM)'],
      why: 'Lock, then insert the new version, then stamp the old one, then commit. Nothing is deleted at any step: removing the old version is VACUUM\'s job once no snapshot can see it.' },
    { t: 'recap', points: ['A table is a [[heap]] of 8 kB [[page|pages]]; a row version is a [[tuple]] addressed by [[ctid]].', 'Each tuple has [[xmin]] (creator) and [[xmax]] (ender).', 'UPDATE writes a new version and marks the old one; DELETE only marks.', 'Old versions are dead weight until [[vacuum]] cleans them.'],
      cheat: [['SELECT ctid, xmin, xmax, * FROM t;', 'show the hidden columns'], ['CREATE EXTENSION pageinspect;', 'enable page-level views'], ["SELECT * FROM heap_page_items(get_raw_page('t', 0));", 'every version on page 0'], ['\\d t', 'columns and indexes'], ["SELECT pg_relation_size('t');", 'bytes in the table file']] }
  ]
};

/* ---------- Lesson 2: MVCC visibility (code) ---------- */
// The rule PostgreSQL applies, simplified to what this lesson teaches: a version is visible if its creator is visible and its ender is not.
const PQ1_SOLVED = 'function isVisible(tuple, snapshot, clog) {\n  const sees = x => clog[x] === "committed" && x < snapshot.xmax && !snapshot.xip.includes(x);\n  if (!sees(tuple.xmin)) return false;\n  return tuple.xmax === 0 || !sees(tuple.xmax);\n}\n';
const PQ1_STARTER = '// tuple    = { xmin, xmax }            xmax 0 means "nobody ended this version"\n// snapshot = { xmax, xip }             xids >= xmax started after the snapshot; xids in xip were still running\n// clog     = { 100: "committed", 101: "aborted" }   an xid that is not listed is still in progress\nfunction isVisible(tuple, snapshot, clog) {\n  // TODO: return true if this snapshot may see this row version\n  return false;\n}\n\nconsole.log(isVisible({ xmin: 100, xmax: 0 }, { xmax: 105, xip: [] }, { 100: "committed" }));\n';
function PQ1_ref(tuple, snapshot, clog) {
  const sees = x => clog[x] === 'committed' && x < snapshot.xmax && !snapshot.xip.includes(x);
  return sees(tuple.xmin) && (tuple.xmax === 0 || !sees(tuple.xmax));
}
const PQ1_SNAP = { xmax: 105, xip: [103] };
const PQ1_CLOG = { 100: 'committed', 101: 'aborted', 102: 'committed', 103: 'committed', 104: 'committed' };
// each case: [tuple, snapshot, clog]
const PQ1_CASES1 = [[{ xmin: 100, xmax: 0 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 101, xmax: 0 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 105, xmax: 0 }, PQ1_SNAP, Object.assign({ 105: 'committed' }, PQ1_CLOG)], [{ xmin: 106, xmax: 0 }, PQ1_SNAP, Object.assign({ 106: 'committed' }, PQ1_CLOG)], [{ xmin: 107, xmax: 0 }, PQ1_SNAP, PQ1_CLOG]];
const PQ1_CASES2 = [[{ xmin: 100, xmax: 102 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 100, xmax: 101 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 100, xmax: 107 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 100, xmax: 103 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 100, xmax: 106 }, PQ1_SNAP, Object.assign({ 106: 'committed' }, PQ1_CLOG)]];
// An UPDATE by transaction U leaves two versions of one row. Whatever the snapshot, a reader must see exactly one of them.
const PQ1_CHAIN = [];
for (const u of [102, 103, 104, 105]) for (const xmax of [104, 105, 106, 110]) for (const xip of [[], [103], [104]]) for (const st of ['committed', 'aborted', 'running']) {
  const clog = Object.assign({ 100: 'committed' }, st === 'running' ? {} : { [u]: st });
  PQ1_CHAIN.push({ u, snap: { xmax, xip }, clog, old: { xmin: 100, xmax: u }, nw: { xmin: u, xmax: 0 } });
}
function PQ1_try(f) { try { return f(); } catch (e) { return undefined; } }
function PQ1_all(s, cases) { const f = s.api && s.api.isVisible; return typeof f === 'function' && cases.every(c => PQ1_try(() => f(...c.map(x => JSON.parse(JSON.stringify(x))))) === PQ1_ref(...c)); }
function PQ1_chainOk(s) {
  const f = s.api && s.api.isVisible; if (typeof f !== 'function') return false;
  return PQ1_CHAIN.every(c => { const a = PQ1_try(() => f(c.old, c.snap, c.clog)), b = PQ1_try(() => f(c.nw, c.snap, c.clog)); return (a === true) + (b === true) === 1 && a === PQ1_ref(c.old, c.snap, c.clog) && b === PQ1_ref(c.nw, c.snap, c.clog); });
}
const PQ1_mvcc = {
  id: 'pg-mvcc', title: 'MVCC: which version do I see?', mins: 12, needs: 'pg-heap',
  goal: 'decide, from xmin, xmax and a snapshot, which version of a row a query may see.',
  cards: [
    { t: 'read', h: 'Two sessions, one row, no waiting',
      body: 'Session A runs a 10-minute report over `accounts`. Session B updates a balance, and commits, while the report is running. B does not wait for A, and A does not see B\'s change halfway through. How?\n\nBecause the table holds several versions of the row, and every query carries a [[snapshot]]: a note of which transactions had committed when it started. For each version the query asks one question: "Was the transaction that created you committed in my snapshot, and the one that ended you not?" That is [[MVCC]], multi-version concurrency control.',
      points: ['A snapshot = the xids that count as already committed', 'A version is visible if its creator counts and its ender does not', 'Readers take no row locks; writers do not wait for readers', 'The price: dead versions must be cleaned up later'],
      analogy: 'A library that keeps every edition of a book. When you walk in you note the date. For the whole visit you are handed the newest edition printed before that date, whatever the publisher releases meanwhile.' },
    { t: 'viz', h: 'The same page, two snapshots', body: 'A row\'s old version (xmin 100, xmax 105) and new version (xmin 105). Transaction 105 is the UPDATE. Snapshot S1 was taken before 105 committed; snapshot S2 after.',
      size: [800, 300],
      nodes: {
        old: { x: 190, y: 90, label: 'old: ada 100', w: 220, sub: 'xmin 100 · xmax 105', kind: 'c', state: 'ok' },
        nw: { x: 190, y: 230, label: 'new: ada 90', w: 220, sub: 'xmin 105 · xmax 0', kind: 'c', state: 'off' },
        s1: { x: 580, y: 60, label: 'Snapshot S1', w: 200, sub: 'taken before 105 committed', kind: 'a', state: 'off' },
        s2: { x: 580, y: 250, label: 'Snapshot S2', w: 200, sub: 'taken after', kind: 'a', state: 'off' }
      },
      edges: [['old', 'nw', { label: 'ctid', tone: 'acc' }]], vars: { clog: '105 running' },
      steps: [
        { cap: 'Transaction 105 has run the UPDATE but not committed. The commit log (clog) says "105: in progress".', do: [['set', 'nw', { state: 'active' }]] },
        { cap: 'Snapshot S1 is taken now. Both versions are on the page, but 105 has not committed, so for S1 it does not exist.', do: [['set', 's1', { state: 'active', sub: 'xmax 106 · xip [105]' }], ['send', 's1', 'old', 'sees', 'ok']] },
        { cap: 'S1 checks the new version first: xmin 105 is in its xip list, so the creator does not count. Not visible.', do: [['send', 's1', 'nw', 'xmin 105?', 'bad'], ['set', 'nw', { state: 'off', sub: 'hidden from S1' }]] },
        { cap: 'Transaction 105 commits. The clog now says "105: committed". The page itself has not changed at all.', do: [['var', 'clog', '105 committed'], ['set', 'nw', { state: 'ok', sub: 'xmin 105 · xmax 0' }]] },
        { cap: 'Snapshot S2 is taken afterwards. For S2, 105 counts as committed: the new version is visible and the old one is ended.', do: [['set', 's2', { state: 'active', sub: 'xmax 107 · xip []' }], ['send', 's2', 'nw', 'sees', 'ok'], ['set', 'old', { state: 'off', sub: 'ended for S2' }]] },
        { cap: 'S1 keeps seeing the old version for as long as it lives, even though 105 committed. Same page, two correct answers.', do: [['send', 's1', 'old', 'still sees', 'ok'], ['focus', 's1', 'old']] }
      ],
      predict: { at: 3, q: 'Transaction 105 commits while snapshot S1 is still in use. What changes on the heap page?', options: ['Nothing: only the commit log changes, and S1 still ignores 105', 'The old version is deleted', 'The new version is copied over the old one', 'S1 is cancelled'], answer: 0, why: 'Commit does not rewrite tuples. It only flips the transaction\'s state in the commit log. Visibility is computed on read from xmin, xmax, the snapshot and the commit log.' } },
    { t: 'quiz', q: 'Transaction 200 deleted a row (xmax = 200) but has not committed. Transaction 201 now runs a SELECT. What does 201 get?',
      options: ['The row: 200 is not committed, so for 201 the delete has not happened', 'No row: the row is marked deleted', 'It waits until 200 commits or rolls back', 'An error, because the row is locked'], answer: 0,
      why: 'A deletion only counts for snapshots in which the deleting transaction is committed. Readers never wait for writers in PostgreSQL.',
      whyNot: { 1: 'The mark is only a candidate: if 200 later rolls back, the row was never deleted. Until 200 commits, other snapshots ignore its xmax.', 2: 'Plain SELECT never waits for a write lock. Only another writer (UPDATE, DELETE, SELECT FOR UPDATE) would wait on that row.', 3: 'Row locks do not stop reads. A SELECT without FOR UPDATE ignores them.' } },
    { t: 'play', kind: 'code', h: 'Try it: write the visibility test',
      body: 'Write `isVisible(tuple, snapshot, clog)`: true if this snapshot may see this row version. The checks run your function on real combinations of xmin, xmax, snapshots and commit states.',
      size: [800, 240],
      starter: PQ1_STARTER, expose: ['isVisible'],
      view: s => {
        const a = PQ1_all(s, PQ1_CASES1), b = PQ1_all(s, PQ1_CASES2), c = PQ1_chainOk(s);
        return { nodes: {
          fn: { x: 130, y: 110, label: 'isVisible()', w: 160, shape: 'pill', kind: 'b', state: a && b && c ? 'ok' : undefined },
          c1: { x: 520, y: 40, label: 'creator must count', w: 250, sub: 'committed, before snapshot', kind: 'c', state: a ? 'ok' : 'off' },
          c2: { x: 520, y: 110, label: 'ender must not count', w: 250, sub: 'not committed = still visible', kind: 'c', state: b ? 'ok' : 'off' },
          c3: { x: 520, y: 180, label: 'exactly one version', w: 250, sub: 'old XOR new, any snapshot', kind: 'c', state: c ? 'ok' : 'off' }
        }, edges: [['fn', 'c1', { dash: !a }], ['fn', 'c2', { dash: !b }], ['fn', 'c3', { dash: !c }]] };
      },
      goals: [
        { text: 'Rows created by a committed transaction visible to the snapshot are visible; aborted, running and later-started creators are not', check: s => PQ1_all(s, PQ1_CASES1), solve: [PQ1_SOLVED] },
        { text: 'A row whose xmax counts as committed in the snapshot disappears; with xmax running, aborted, later or in xip, it stays visible', check: s => PQ1_all(s, PQ1_CASES2), solve: [PQ1_SOLVED] },
        { text: 'After an UPDATE, every snapshot sees exactly one of the two versions of the row, whatever the updater\'s state', check: PQ1_chainOk, solve: [PQ1_SOLVED] }
      ],
      hints: ['Write a helper `sees(x)`: true when clog[x] === "committed", x < snapshot.xmax, and x is not in snapshot.xip.', 'The creator must count: if (!sees(tuple.xmin)) return false.', 'The ender must not count: return tuple.xmax === 0 || !sees(tuple.xmax).'],
      done: 'That is the heart of PostgreSQL\'s visibility check (real code: HeapTupleSatisfiesMVCC). The real one also handles your own transaction\'s changes, command ids, hint bits and multixacts, but the rule is the one you just wrote.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** leaving a transaction open "just in case": a forgotten `BEGIN` in a script, an idle connection in a pool with `idle in transaction` status, a long report on the primary. Its snapshot pins the oldest [[xmin]] horizon, so VACUUM cannot remove any version newer than it, and the tables grow.\n\n**Best practice:** keep transactions short, set `idle_in_transaction_session_timeout` (for example `5min`), and run long reports on a replica or in a `REPEATABLE READ READ ONLY` transaction you commit when done. Look for the culprits with `pg_stat_activity` (`state = \'idle in transaction\'`, `xact_start`).',
      points: ['Old snapshots keep old versions alive', 'One idle-in-transaction session can bloat every table', 'idle_in_transaction_session_timeout ends them automatically'] },
    { t: 'quiz', kind: 'multi', q: 'A snapshot was taken with xmax = 105 and xip = [103]. Transactions 100, 102, 103 and 106 all commit afterwards, 100 and 102 before the snapshot, 103 and 106 after. Whose newly inserted rows can this snapshot see?',
      options: ['Rows inserted by transaction 100', 'Rows inserted by transaction 102', 'Rows inserted by transaction 103', 'Rows inserted by transaction 106'], answer: [0, 1],
      why: 'A transaction counts only if it committed before the snapshot: its xid is below xmax and not in xip. 103 was still running when the snapshot was taken (it is in xip) and 106 started later (106 ≥ xmax). Neither can ever become visible to this snapshot, even after they commit.',
      whyNot: { 2: '103 is in xip: it was running at snapshot time. Committing later does not change what this snapshot sees.', 3: '106 ≥ xmax means it started after the snapshot. Everything at or above xmax is invisible, committed or not.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the rule: a row version is visible to a snapshot when its ______ transaction is committed in the snapshot and its ______ transaction is not.', pre: 'creating (', post: '), ending (xmax).', answer: ['xmin'], placeholder: 'column',
      why: 'xmin is the creating transaction, xmax the ending one. A version is visible when xmin counts for the snapshot and xmax does not (or is 0).' },
    { t: 'recap', points: ['Every tuple version has an [[xmin]] and an [[xmax]]; a [[snapshot]] decides which transactions count.', 'Visible = creator counts, ender does not.', 'Commit only flips the commit log; page contents are untouched.', 'Long-open transactions hold old versions alive.'],
      cheat: [['SELECT txid_current();', 'your transaction id'], ['SELECT pg_current_snapshot();', 'xmin:xmax:xip of your snapshot'], ["SELECT pid, state, xact_start FROM pg_stat_activity WHERE state = 'idle in transaction';", 'find forgotten transactions'], ['SET idle_in_transaction_session_timeout = \'5min\';', 'end idle transactions'], ['BEGIN ISOLATION LEVEL REPEATABLE READ;', 'one snapshot for the whole transaction']] }
  ]
};

/* ---------- Lesson 3: isolation levels (controls, run on the simulator) ---------- */
const PQ1_LEVELS = ['READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE'];
const PQ1_SETUP_SQL = ['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);', "INSERT INTO accounts VALUES (1, 'ada', 100), (2, 'bob', 50);", 'CREATE TABLE oncall (doc text PRIMARY KEY, on_duty bool);', "INSERT INTO oncall VALUES ('ann', true), ('ben', true);"];
// Scripted two-session scenarios. [session, sql]; {L} is the isolation level.
const PQ1_SCEN = {
  'Read the same row twice': [['a', 'BEGIN ISOLATION LEVEL {L};'], ['a', 'SELECT balance FROM accounts WHERE id = 1;'], ['b', 'UPDATE accounts SET balance = 90 WHERE id = 1;'], ['a', 'SELECT balance FROM accounts WHERE id = 1;'], ['a', 'COMMIT;']],
  'Two writers, one row': [['a', 'BEGIN ISOLATION LEVEL {L};'], ['a', 'SELECT balance FROM accounts WHERE id = 1;'], ['b', 'UPDATE accounts SET balance = balance - 10 WHERE id = 1;'], ['a', 'UPDATE accounts SET balance = balance + 5 WHERE id = 1;'], ['a', 'COMMIT;'], ['b', 'SELECT balance FROM accounts WHERE id = 1;']],
  'Two doctors go off call': [['a', 'BEGIN ISOLATION LEVEL {L};'], ['b', 'BEGIN ISOLATION LEVEL {L};'], ['a', 'SELECT count(*) FROM oncall WHERE on_duty;'], ['b', 'SELECT count(*) FROM oncall WHERE on_duty;'], ['a', "UPDATE oncall SET on_duty = false WHERE doc = 'ann';"], ['b', "UPDATE oncall SET on_duty = false WHERE doc = 'ben';"], ['a', 'COMMIT;'], ['b', 'COMMIT;'], ['a', 'SELECT count(*) FROM oncall WHERE on_duty;']]
};
const PQ1_num = t => { const m = /\n\s*(-?\d+)\s*\n\(1 row\)/.exec('\n' + t); return m ? Number(m[1]) : null; };
// Run a scenario on a fresh simulated server; returns the transcript and the facts the goals look at.
function PQ1_play(level, scen) {
  const s = PQS_new({ xid: 748, db: 'lab', auto: 'wait' }); const b = PQS_connect(s, { auto: 'wait' });
  for (const q of PQ1_SETUP_SQL) PQS_run(s, q, 1);
  const sid = { a: 1, b: b.id }, lines = [], reads = [];
  for (const [who, sql0] of PQ1_SCEN[scen]) {
    const sql = sql0.replace('{L}', level), r = PQS_run(s, sql, sid[who]);
    const text = r.out === undefined ? '' : String(r.out), rows = text.split('\n').filter(l => l.trim());
    lines.push({ who: who.toUpperCase(), sql, out: r.err ? (rows.find(l => /^ERROR:/.test(l)) || rows[0] || '') : (/^\(\d+ rows?\)$/.test(rows[rows.length - 1] || '') && rows.length > 3 ? rows[rows.length - 2].trim() : rows[rows.length - 1] || ''), err: !!r.err });
    if (/^SELECT/.test(sql)) reads.push(PQ1_num(text));
  }
  const errs = lines.filter(l => l.err), last = reads[reads.length - 1];
  return { lines, reads, failed: errs.length ? errs[0].out.replace(/^ERROR:\s*/, '') : '', last,
    result: scen === 'Read the same row twice' ? 'A read ' + reads[0] + ', then ' + reads[1] : scen === 'Two writers, one row' ? (errs.length ? 'A was cancelled; final balance ' + last : 'both applied; final balance ' + last) : (errs.length ? 'B was cancelled; ' + last + ' on duty' : last + ' doctors on duty') };
}
const PQ1_iso = {
  id: 'pg-isolation', title: 'Isolation levels: what can go wrong', mins: 12, needs: 'pg-mvcc',
  goal: 'choose between READ COMMITTED, REPEATABLE READ and SERIALIZABLE by predicting what two concurrent sessions see.',
  cards: [
    { t: 'read', h: 'Your report adds up to a different total than the page',
      body: 'A report runs two queries inside one transaction: the sum of all balances, then the list of accounts. A payment commits between them. The list no longer adds up to the total.\n\nWhether that can happen is decided by the [[isolation level]]. PostgreSQL has three real ones: `READ COMMITTED` (the default: every **statement** gets a fresh snapshot), `REPEATABLE READ` (one snapshot for the whole **transaction**) and `SERIALIZABLE` (the result must be as if the transactions ran one after another). The SQL standard\'s fourth level, `READ UNCOMMITTED`, behaves exactly like `READ COMMITTED` here.',
      points: ['READ COMMITTED: new snapshot per statement (default)', 'REPEATABLE READ: one snapshot per transaction; conflicting writes raise an error', 'SERIALIZABLE: detects dangerous read/write patterns and cancels one transaction', 'Higher levels can fail: the application must retry'],
      analogy: 'Two clerks counting the same cash drawer. At READ COMMITTED each re-count sees whatever is in the drawer now. At REPEATABLE READ you count from a photo taken when you began.' },
    { t: 'viz', h: 'Same two sessions, different level', body: 'Session A reads ada\'s balance twice inside one transaction. Between the reads, session B updates it to 90 and commits.',
      size: [800, 280],
      nodes: {
        a: { x: 130, y: 70, label: 'Session A', w: 150, sub: 'BEGIN', shape: 'pill', kind: 'a' },
        b: { x: 130, y: 210, label: 'Session B', w: 150, sub: 'idle', shape: 'pill', kind: 'b' },
        row: { x: 420, y: 140, label: 'accounts id 1', w: 200, sub: 'balance 100', shape: 'db', kind: 'c' },
        rc: { x: 690, y: 60, label: 'READ COMMITTED', w: 190, sub: 'waiting', kind: 'd', state: 'off' },
        rr: { x: 690, y: 215, label: 'REPEATABLE READ', w: 190, sub: 'waiting', kind: 'd', state: 'off' }
      },
      edges: [['a', 'row', { dash: true }], ['b', 'row', { dash: true }]], vars: { 'A reads': '–' },
      steps: [
        { cap: 'A begins and reads balance = 100 (first read). At READ COMMITTED this snapshot ends with the statement; at REPEATABLE READ it lasts.', do: [['send', 'a', 'row', 'SELECT', 'ok'], ['set', 'a', { sub: 'read 100' }], ['var', 'A reads', '100']] },
        { cap: 'B runs UPDATE … balance = 90 and commits. This is a normal autocommit statement: B does not wait for A.', do: [['send', 'b', 'row', 'UPDATE', 'ok'], ['set', 'row', { sub: 'balance 90 (committed)' }], ['set', 'b', { sub: 'committed' }]] },
        { cap: 'A reads again, with a brand new snapshot taken at the start of this statement. It now sees B\'s committed change.', do: [['send', 'a', 'row', 'SELECT #2', 'warn'], ['set', 'rc', { state: 'warn', sub: 'reads 90 (changed!)' }], ['var', 'A reads', '100, then 90']] },
        { cap: 'At REPEATABLE READ the same second SELECT still uses the snapshot from A\'s first statement and returns 100 again.', do: [['set', 'rr', { state: 'ok', sub: 'reads 100 (stable)' }], ['focus', 'rr', 'a', 'row']] },
        { cap: 'The price: if A now tried to UPDATE this row, REPEATABLE READ would raise "could not serialize access due to concurrent update". A must retry.', do: [['set', 'rr', { state: 'warn', sub: 'write → error, retry' }], ['send', 'a', 'row', 'UPDATE', 'bad']] }
      ],
      predict: { at: 2, q: 'At READ COMMITTED, A reads again after B committed 90. What does the second read return?', options: ['90: each statement gets a new snapshot', '100: A started its transaction earlier', 'An error', 'It blocks until A commits'], answer: 0, why: 'READ COMMITTED takes a new snapshot for every statement, so it sees everything committed before that statement began. Only REPEATABLE READ and SERIALIZABLE keep the first snapshot.' } },
    { t: 'quiz', q: 'Under READ COMMITTED, a transaction runs the same SELECT twice. Another transaction commits an UPDATE of a matching row in between. What happens?',
      options: ['The second SELECT sees the updated row', 'Both SELECTs return identical results', 'The second SELECT fails with a serialization error', 'The updating transaction waits for the reader to finish'], answer: 0,
      why: 'Each statement takes its own snapshot, so the second SELECT sees everything committed before it started. This is called a non-repeatable read, and it is the default behaviour.',
      whyNot: { 1: 'Identical results across statements are only guaranteed from REPEATABLE READ upwards, where one snapshot covers the transaction.', 2: 'Serialization errors need a write conflict at a higher level. A plain read at READ COMMITTED never fails this way.', 3: 'Writers never wait for readers in PostgreSQL: readers take no locks that conflict with row updates.' } },
    { t: 'play', kind: 'controls', h: 'Try it: run two sessions at each level',
      body: 'Pick a level and a scenario, then press Run. The two sessions really run on the PostgreSQL simulator, statement by statement. Find out which levels protect you, and which one needs you to retry.',
      size: [800, 270],
      init: () => ({ v: { level: 'READ COMMITTED', scen: 'Read the same row twice' }, res: null, sawRC: false, sawRR: false, sawBad: false, sawCaught: false }),
      controls: [
        { id: 'level', type: 'select', label: 'Isolation level', options: PQ1_LEVELS },
        { id: 'scen', type: 'select', label: 'Scenario', options: Object.keys(PQ1_SCEN) },
        { id: 'run', type: 'button', label: 'Run both sessions', run(s, io) {
          const r = PQ1_play(s.v.level, s.v.scen); s.res = r; io.send('a', 'row', 'A'); io.send('b', 'row', 'B', r.failed ? 'bad' : 'ok');
          if (s.v.scen === 'Read the same row twice') { if (s.v.level === 'READ COMMITTED' && r.reads[0] !== r.reads[1]) s.sawRC = true; if (s.v.level === 'REPEATABLE READ' && r.reads[0] === r.reads[1]) s.sawRR = true; }
          if (s.v.scen === 'Two doctors go off call') { if (s.v.level !== 'SERIALIZABLE' && r.last === 0) s.sawBad = true; if (s.v.level === 'SERIALIZABLE' && /could not serialize/.test(r.failed)) s.sawCaught = true; }
        } }
      ],
      update(s) { s.res = null; },
      readout: s => s.res ? [['Result', s.res.result], ['Error', s.res.failed || 'none']].concat(s.res.lines.map((l, i) => [l.who + (i + 1), l.sql.replace(/^BEGIN ISOLATION LEVEL .*/, 'BEGIN ' + s.v.level) + '  →  ' + (l.err ? 'ERROR' : l.out.trim())])) : [['Press', 'Run both sessions']],
      view: s => {
        const r = s.res;
        return { nodes: {
          a: { x: 130, y: 70, label: 'Session A', w: 150, sub: s.v.level, shape: 'pill', kind: 'a' },
          b: { x: 130, y: 190, label: 'Session B', w: 150, sub: s.v.scen === 'Two doctors go off call' ? 'same level' : 'autocommit', shape: 'pill', kind: 'b' },
          row: { x: 420, y: 130, label: s.v.scen === 'Two doctors go off call' ? 'oncall: ann, ben' : 'accounts id 1', w: 200, sub: r ? r.result : 'press Run', shape: 'db', kind: 'c', state: r ? (r.failed ? 'warn' : 'ok') : undefined },
          out: { x: 680, y: 130, label: r ? (r.failed ? 'cancelled' : 'committed') : 'idle', w: 170, sub: r && r.failed ? PQL_cut(r.failed, 24) : '', kind: 'd', state: r ? (r.failed ? 'bad' : 'ok') : 'off' }
        }, edges: [['a', 'row'], ['b', 'row'], ['row', 'out', { dash: !r }]] };
      },
      goals: [
        { text: 'READ COMMITTED, "Read the same row twice": see the value change between A\'s two reads', check: s => s.sawRC, solve: [{ level: 'READ COMMITTED', scen: 'Read the same row twice' }, 'run'] },
        { text: 'REPEATABLE READ, same scenario: A\'s two reads now agree', check: s => s.sawRR, solve: [{ level: 'REPEATABLE READ' }, 'run'] },
        { text: '"Two doctors go off call": first find a level where both commit and nobody is on duty, then the level that cancels one', check: s => s.sawBad && s.sawCaught, solve: [{ scen: 'Two doctors go off call', level: 'REPEATABLE READ' }, 'run', { level: 'SERIALIZABLE' }, 'run'] }
      ],
      hints: ['Leave the scenario on "Read the same row twice", pick READ COMMITTED and press Run. A reads 100 then 90.', 'Switch the level to REPEATABLE READ and run it again: both reads return 100.', 'Choose "Two doctors go off call". At READ COMMITTED and REPEATABLE READ both transactions commit and zero doctors remain on duty (write skew). SERIALIZABLE cancels one.'],
      done: 'You saw the three behaviours: READ COMMITTED moves with the data, REPEATABLE READ holds a photo, SERIALIZABLE additionally refuses outcomes no serial order could produce, by cancelling one transaction. Cancelled transactions must be retried by the application.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** raising the isolation level to "be safe" and never handling the error it causes. At `REPEATABLE READ` and `SERIALIZABLE` PostgreSQL can answer `ERROR: could not serialize access…` (SQLSTATE `40001`). If the application treats that as a crash, the safer level just moves the bug.\n\n**Best practice:** stay on `READ COMMITTED` for ordinary requests, and use `SELECT … FOR UPDATE` where you must read a row and then change it. Choose `REPEATABLE READ` for consistent reports, and `SERIALIZABLE` when the invariant spans several rows (the on-call example). Wrap the whole transaction in a retry loop that handles `40001` and `40P01` (deadlock).',
      points: ['SQLSTATE 40001 = serialization_failure, 40P01 = deadlock_detected: both mean "retry the transaction"', 'Retry the entire transaction, not the single statement', 'Reports: REPEATABLE READ, READ ONLY'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about REPEATABLE READ in PostgreSQL are true?',
      options: ['All statements of the transaction see the snapshot taken by its first query', 'Updating a row that a concurrent, already committed transaction changed raises a serialization error', 'It prevents write skew, like the two doctors example', 'Readers block writers until the transaction ends'], answer: [0, 1],
      why: 'REPEATABLE READ is snapshot isolation: one snapshot per transaction, and first-updater-wins errors on conflicting writes. It does not detect write skew, which needs SERIALIZABLE, and nothing here blocks anybody on reads.',
      whyNot: { 2: 'Write skew is two transactions updating different rows based on a stale read. Snapshot isolation allows it; only SERIALIZABLE tracks the read/write dependencies and cancels one.', 3: 'MVCC readers do not take row locks. REPEATABLE READ changes which snapshot is used, not whether readers block.' } },
    { t: 'quiz', kind: 'fill', q: 'A SERIALIZABLE transaction fails with SQLSTATE 40001 (could not serialize access). What should the application do with the transaction?', pre: 'The application should ', post: ' the whole transaction.', answer: ['retry', 'rerun', 're-run', 'repeat'], placeholder: 'verb',
      why: 'The error means "this transaction was cancelled to keep the result serializable; running it again will normally succeed". The retry must re-run the whole transaction, including its reads.' },
    { t: 'recap', points: ['READ COMMITTED: a fresh [[snapshot]] per statement (default).', 'REPEATABLE READ: one snapshot per transaction; concurrent write conflicts raise an error.', 'SERIALIZABLE also stops write skew, by cancelling one transaction.', 'Errors 40001 and 40P01 mean: retry the whole transaction.'],
      cheat: [['BEGIN ISOLATION LEVEL REPEATABLE READ;', 'start a transaction at one level'], ['SHOW transaction_isolation;', 'current level'], ['SELECT … FOR UPDATE', 'read a row and lock it for your change'], ['SET default_transaction_isolation = \'serializable\';', 'session default'], ['SQLSTATE 40001 / 40P01', 'serialization failure / deadlock: retry']] }
  ]
};

// Real-server replay of the scenarios: every level against every scenario (scripts/postgres-vs-real.mjs).
function PQ1_replay() {
  const out = {};
  for (const L of PQ1_LEVELS) for (const scen of Object.keys(PQ1_SCEN))
    out['iso-' + L.toLowerCase().replace(/\W+/g, '-') + '-' + scen.toLowerCase().replace(/\W+/g, '-')] = PQ1_SETUP_SQL.concat(PQ1_SCEN[scen].map(([who, sql]) => ({ s: who, sql: sql.replace('{L}', L), blocks: false })));
  return out;
}

const PQ1 = { title: 'Rows and versions', desc: 'Stage 1. How a table is stored in pages, why an UPDATE writes a new version, and how snapshots and isolation levels decide what each session sees.', lessons: [PQ1_heap, PQ1_mvcc, PQ1_iso] };

;
// Module 2: storage upkeep. TOAST for big values; the write-ahead log and checkpoints; vacuum, bloat and transaction id wraparound.
// Every top-level name starts with PQ2_.

/* ---------- Lesson 4: TOAST ---------- */
// One row of the docs table as a node: how its text column is stored.
function PQ2_toastView(s) {
  const T = s.tables.docs;
  if (!T || !T.pages.length) return { nodes: { none: { x: 400, y: 100, label: 'No table yet', w: 240, sub: 'CREATE TABLE docs …', kind: 'n', state: 'off' } }, edges: [] };
  const rows = []; for (const l of T.pages[0].lp) if (l.f === 1 && l.t.xmax === 0) rows.push(l.t);
  const nodes = { heap: { x: 150, y: 120, label: 'docs (heap)', w: 150, sub: PQL_kb(T.pages.length * 8192), shape: 'db', kind: 'c' }, toast: { x: 650, y: 120, label: 'TOAST table', w: 160, sub: 'no chunks', shape: 'db', kind: 'd', state: 'off' } }, edges = []; let chunks = 0;
  rows.slice(0, 4).forEach((t, i) => {
    const ti = t.toast && t.toast[1], how = !ti ? 'inline' : ti.ext ? 'out of line' : 'compressed' + (ti.comp ? ' ' + ti.raw + '→' + (ti.comp + 8) : '');
    nodes['r' + i] = { x: 400, y: 30 + i * 70, label: 'id ' + t.v[0], w: 170, sub: how, kind: 'a', state: ti && ti.ext ? 'warn' : 'ok' };
    edges.push(['heap', 'r' + i, { dash: true }]); if (ti && ti.ext) { edges.push(['r' + i, 'toast', { label: Math.ceil(ti.stored / 1996) + ' chunks', tone: 'warn' }]); chunks += Math.ceil(ti.stored / 1996); }
  });
  if (chunks) { nodes.toast.sub = chunks + ' chunks'; nodes.toast.state = 'ok'; }
  return { nodes, edges, vars: { table: PQL_kb(PQ2_size(s, 'docs')) } };
}
function PQ2_size(s, nm) { return PQS_tableSize(s, s.tables[nm]) + PQS_indexesSize(s, s.tables[nm]); }
const PQ2_toast = {
  id: 'pg-toast', title: 'TOAST: how big values fit', mins: 11, needs: 'pg-heap',
  goal: 'explain how a 100 MB value fits in an 8 kB page, and when a column is compressed or moved out of line.',
  cards: [
    { t: 'read', h: 'A page is 8 kB. Your JSON document is 5 MB.',
      body: 'A tuple must fit inside one page, yet a `text` or `jsonb` column can hold up to 1 GB. The trick is [[TOAST]] (The Oversized-Attribute Storage Technique).\n\nWhen a row grows past about 2 kB, Postgres first tries to **compress** its largest columns. If the row is still too big, it moves them **out of line**: it cuts the value into chunks of about 2 kB, stores them in a hidden TOAST table that belongs to your table, and leaves an 18-byte pointer in the row.\n\nA query that never reads the big column never touches the TOAST table. That is why `SELECT id FROM docs` stays fast, and `SELECT *` does not.',
      points: ['Threshold: a row above about 2 kB (2032 bytes on 8 kB pages)', 'Step 1 compress (lz4 here, or pglz), step 2 move out of line', 'Chunks live in pg_toast.pg_toast_<oid>, indexed by value id and chunk number', 'Only variable-length types (text, bytea, jsonb, arrays) are toastable'],
      analogy: 'A filing cabinet drawer that fits one folder per slot. A thick report goes to the archive room in numbered boxes, and the folder in the drawer holds a slip saying which boxes.' },
    { t: 'viz', h: 'Three rows, three fates', body: 'A `docs` table with one text column. Row 1 holds 100 bytes, row 2 holds 100,000 repeated characters, row 3 holds 6,400 characters of random-looking text (md5 hashes).',
      size: [800, 300],
      nodes: {
        heap: { x: 130, y: 150, label: 'docs (heap)', w: 150, sub: '8 kB page', shape: 'db', kind: 'c' },
        r1: { x: 400, y: 50, label: 'row 1: 100 B', w: 190, sub: 'not written yet', kind: 'a', state: 'off' },
        r2: { x: 400, y: 150, label: 'row 2: 100,000 B', w: 190, sub: 'not written yet', kind: 'a', state: 'off' },
        r3: { x: 400, y: 250, label: 'row 3: 6,400 B', w: 190, sub: 'not written yet', kind: 'a', state: 'off' },
        toast: { x: 690, y: 250, label: 'TOAST table', w: 170, sub: 'empty', shape: 'db', kind: 'd', state: 'off' }
      },
      edges: [['heap', 'r1', { dash: true }], ['heap', 'r2', { dash: true }], ['heap', 'r3', { dash: true }]],
      steps: [
        { cap: 'Row 1 is 100 bytes: far below 2 kB. It is stored inline, as is, with a 1-byte length header.', do: [['set', 'r1', { state: 'ok', sub: 'inline · 101 B' }]] },
        { cap: 'Row 2 is 100,000 bytes, over the threshold. Postgres tries lz4 compression on the big column first.', do: [['set', 'r2', { state: 'active', sub: 'compressing…' }]] },
        { cap: 'A run of identical characters compresses extremely well: 100,000 bytes become 411. That fits in the page, so it stays inline.', do: [['set', 'r2', { state: 'ok', sub: 'inline, lz4 · 411 B' }]] },
        { cap: 'Row 3 is 6,400 bytes of hex text. Compression barely helps, so Postgres gives up and stores it uncompressed.', do: [['set', 'r3', { state: 'active', sub: 'compression saves ~0' }]] },
        { cap: 'The value goes out of line: cut into 4 chunks of up to 1,996 bytes in the TOAST table. The heap row keeps only a pointer.', do: [['set', 'r3', { state: 'warn', sub: 'pointer → 4 chunks' }], ['set', 'toast', { state: 'ok', sub: '4 chunks' }], ['link', 'r3', 'toast', { label: 'pointer', tone: 'warn' }]] },
        { cap: 'SELECT id FROM docs reads none of this. SELECT body detoasts: it fetches the 4 chunks, joins them and decompresses.', do: [['focus', 'heap', 'r3', 'toast']] }
      ],
      predict: { at: 2, q: 'Row 2 holds 100,000 identical characters. How big is it in the table after TOAST handled it?', options: ['About 400 bytes, compressed inline', 'Still 100,000 bytes, moved to the TOAST table', '8 kB: one full page', '18 bytes: only a pointer'], answer: 0, why: 'Compression runs first. Repetitive data shrinks so much that it fits in the row, so no TOAST table access is needed at all. Only data that stays too big after compression goes out of line.' } },
    { t: 'quiz', q: 'Why can PostgreSQL store a 50 MB text value in one column when a page is only 8 kB?',
      options: ['Large values are compressed and/or cut into chunks stored in a separate TOAST table, leaving a pointer in the row', 'Pages grow automatically to fit the largest row', 'Rows may span several consecutive pages in the table file', 'Large values are stored in a separate file on the operating system file system, outside the database'], answer: 0,
      why: 'A tuple must fit in one page, so values over about 2 kB are compressed, and if still too big, split into roughly 2 kB chunks in the table\'s TOAST relation. The row only keeps a small pointer.',
      whyNot: { 1: 'Page size is fixed when the cluster is built (8 kB by default). It never changes per row.', 2: 'A heap tuple never crosses a page boundary. That is exactly the problem TOAST solves.', 3: 'The chunks live inside the database in an ordinary (hidden) table, with WAL, MVCC and backups like any other.' } },
    { t: 'cmds', list: ['CREATE TABLE', 'INSERT INTO', 'repeat()', 'SELECT', 'pg_column_size()', 'pg_column_compression()', 'string_agg()', 'md5()', 'generate_series()', 'pg_total_relation_size()', 'ALTER TABLE', '\\d+'] },
    { t: 'play', kind: 'terminal', h: 'Try it: compress it, or push it out of line',
      body: 'Store three kinds of value in a `docs` table and ask Postgres how big each one really is with `pg_column_size`. Then change the storage strategy of the column.',
      size: [800, 330], prompt: 'lab=#',
      welcome: 'psql (19.0). Empty database. default_toast_compression is lz4.',
      init: () => PQL_init('pg-toast'),
      cmds: PQL_cmds(),
      try: ['CREATE TABLE docs (id int PRIMARY KEY, body text);', "INSERT INTO docs VALUES (1, repeat('x', 100));", "INSERT INTO docs VALUES (2, repeat('x', 100000));", 'SELECT id, pg_column_size(body), pg_column_compression(body) FROM docs ORDER BY id;', "SELECT pg_total_relation_size('docs');", '\\d+ docs'],
      view: PQ2_toastView,
      goals: [
        { text: 'Insert a 100-byte and a 100,000-byte value, and show that the big one is stored compressed (lz4, about 411 bytes)', check: s => PQL_sawOk(s, /pg_column_size/, /411\s*\|\s*lz4/),
          solve: ['CREATE TABLE docs (id int PRIMARY KEY, body text);', "INSERT INTO docs VALUES (1, repeat('x', 100));", "INSERT INTO docs VALUES (2, repeat('x', 100000));", 'SELECT id, pg_column_size(body), pg_column_compression(body) FROM docs ORDER BY id;'] },
        { text: 'Insert 6,400 bytes that do not compress, and see that the table now owns a TOAST table (total size 49152)', check: s => PQL_sawOk(s, /pg_total_relation_size/, /49152/) && PQL_saw(s, /^\s*3\s*\|\s*6400\s*\|\s*$/m),
          solve: ["INSERT INTO docs SELECT 3, string_agg(md5(g::text), '') FROM generate_series(1, 200) g;", 'SELECT id, pg_column_size(body), pg_column_compression(body) FROM docs ORDER BY id;', "SELECT pg_total_relation_size('docs');"] },
        { text: 'Switch the column to SET STORAGE EXTERNAL and store 100,000 characters again: now it is out of line and not compressed', check: s => PQL_saw(s, /^\s*4\s*\|\s*100000\s*\|\s*$/m),
          solve: ['ALTER TABLE docs ALTER COLUMN body SET STORAGE EXTERNAL;', "INSERT INTO docs VALUES (4, repeat('y', 100000));", 'SELECT id, pg_column_size(body), pg_column_compression(body) FROM docs ORDER BY id;'] }
      ],
      hints: ['CREATE TABLE docs (id int PRIMARY KEY, body text); then INSERT with repeat(\'x\', 100000).', 'string_agg(md5(g::text), \'\') over generate_series(1, 200) builds 6,400 bytes of hex that lz4 cannot shrink. Then ask pg_total_relation_size(\'docs\').', 'ALTER TABLE docs ALTER COLUMN body SET STORAGE EXTERNAL; affects NEW rows only. Insert again and compare pg_column_size.'],
      done: 'Repetitive data shrank 250 times and stayed inline. Random text went out of line in chunks (the TOAST table and its index appear in the total). With EXTERNAL you skip compression: useful when you slice big values with substr(), because slices of an uncompressed value can be fetched without reading all chunks.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `SELECT *` on a table with big `jsonb` or `text` columns, from an API that only shows three fields. Every row detoasts every big column: extra reads, decompression and network traffic. The same goes for updating such a row: changing a small column of a row with a big out-of-line value does **not** rewrite the TOAST data, but changing the big value itself writes all of it again.\n\n**Best practice:** select only the columns you need, put rarely-read blobs in their own table if you scan the rest often, and keep an eye on `pg_total_relation_size` (heap + TOAST + indexes), not just `pg_relation_size`, which counts only the main heap file.',
      points: ['pg_relation_size = main heap file only; pg_total_relation_size = heap + TOAST + indexes', 'SET STORAGE EXTERNAL = no compression; MAIN = compress, avoid out-of-line; PLAIN = neither', 'The 1 GB limit applies to one value'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about TOAST in PostgreSQL are true?',
      options: ['SELECT id FROM docs does not read the TOAST data of the big column', 'A row above about 2 kB triggers compression and/or moving large values out of line', 'Every column of every type over 100 bytes is moved to the TOAST table', 'A single field value can be at most 1 GB'], answer: [0, 1, 3],
      why: 'TOAST only applies to variable-length types and only when the row exceeds the threshold (about 2 kB). Columns you do not select are never detoasted, and 1 GB is the maximum size of one value.',
      whyNot: { 2: 'Fixed-width columns such as integers are never toasted, and no byte count of 100 triggers anything. The trigger is the whole row exceeding about 2 kB.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the command so the column stores values without compression, but still moves large values to the TOAST table.', pre: 'ALTER TABLE docs ALTER COLUMN body SET STORAGE ', post: ';', answer: ['EXTERNAL'], placeholder: 'strategy',
      why: 'EXTENDED (the default for text) allows compression and out-of-line storage. EXTERNAL allows out-of-line only; MAIN prefers compression and in-line; PLAIN allows neither.' },
    { t: 'recap', points: ['A row above about 2 kB is compressed first, then large values go out of line.', 'Out-of-line values live in chunks (about 2 kB) in a hidden [[TOAST]] table; the row keeps a pointer.', 'Queries that skip the big column never read it.', '`pg_total_relation_size` includes the TOAST table and indexes.'],
      cheat: [["SELECT pg_column_size(body) FROM docs;", 'stored size of a value'], ['SELECT pg_column_compression(body) FROM docs;', 'lz4, pglz, or empty (uncompressed)'], ["SELECT pg_total_relation_size('docs');", 'heap + TOAST + indexes'], ['ALTER TABLE docs ALTER COLUMN body SET STORAGE EXTERNAL;', 'no compression, new rows only'], ['\\d+ docs', 'shows the Storage column']] }
  ]
};

/* ---------- Lesson 5: WAL and checkpoints (controls) ---------- */
// A deliberately simple model. Assumptions are shown to the learner: 2 kB of WAL per commit, replay at 100 MB/s, max_wal_size 1 GB.
const PQ2_CKPT = { '30 s': 30, '5 min': 300, '30 min': 1800 };
function PQ2_wal(v) {
  const rate = v.tps * 2 / 1024;                       // MB of WAL per second
  const timed = PQ2_CKPT[v.ckpt], byVolume = 1024 / 2.9 / Math.max(rate, 0.001); // a checkpoint also starts at about max_wal_size / (2 + 0.9) of WAL
  const cycle = Math.min(timed, byVolume), forced = byVolume < timed;
  const mb = Math.round(rate * cycle);                 // worst case: the plug is pulled just before the next checkpoint
  return { cycle: Math.round(cycle), forced, mb, recover: Math.max(1, Math.round(mb / 100)), lost: v.sync ? 0 : Math.round(v.tps * 0.6) };
}
const PQ2_wal_lesson = {
  id: 'pg-wal', title: 'The write-ahead log and checkpoints', mins: 12, needs: 'pg-heap',
  goal: 'explain why a committed transaction survives a crash, and what synchronous_commit and checkpoints trade.',
  cards: [
    { t: 'read', h: 'COMMIT returned. The power went out. Is the row there?',
      body: 'Data pages are written to the table files lazily, long after `COMMIT`. If that were the only copy, a crash would lose every recent commit. So before anything else, Postgres appends a description of every change to the [[WAL]] (write-ahead log), and flushes it to disk before `COMMIT` returns. Sequential appends are cheap; scattered page writes are not.\n\nAfter a crash, the server starts at the last [[checkpoint]] and replays the WAL: it re-applies every logged change to the pages. A checkpoint is the moment when all dirty pages have been written out, so older WAL is no longer needed.',
      points: ['Rule: WAL reaches disk before the data page and before COMMIT returns', 'Checkpoint = flush all dirty pages, then remember "replay from here"', 'Crash recovery = replay WAL since the last checkpoint', 'The same WAL feeds replicas and point-in-time recovery'],
      analogy: 'A shop keeps a till roll. Every sale is printed on the roll first; the stock ledger is updated later. After a power cut you rebuild the ledger from the last end-of-day balance by re-reading the roll.' },
    { t: 'viz', h: 'COMMIT, crash, recovery', body: 'One transaction updates a row. The data page changes only in memory (shared buffers) until a checkpoint writes it.',
      size: [800, 300],
      nodes: {
        cl: { x: 90, y: 150, label: 'Client', w: 110, shape: 'pill', kind: 'a' },
        buf: { x: 300, y: 60, label: 'Shared buffers', w: 170, sub: 'page v1', shape: 'db', kind: 'c' },
        wal: { x: 300, y: 240, label: 'WAL file', w: 170, sub: 'empty', shape: 'db', kind: 'd' },
        df: { x: 640, y: 60, label: 'Table file', w: 170, sub: 'page v1', shape: 'db', kind: 'n' },
        ck: { x: 640, y: 240, label: 'Checkpoint', w: 170, sub: 'idle', shape: 'pill', kind: 'b', state: 'off' }
      },
      edges: [['cl', 'buf'], ['cl', 'wal'], ['buf', 'df', { dash: true }], ['ck', 'df', { dash: true }]],
      steps: [
        { cap: 'UPDATE: the page in shared buffers becomes v2 (dirty). The change is not in the table file yet.', do: [['send', 'cl', 'buf', 'UPDATE', 'ok'], ['set', 'buf', { sub: 'page v2 (dirty)', state: 'warn' }]] },
        { cap: 'At the same time a WAL record is appended to the log: "page X, row 1: balance 100 → 90".', do: [['send', 'cl', 'wal', 'record', 'ok'], ['set', 'wal', { sub: 'record: update row 1' }]] },
        { cap: 'COMMIT: Postgres appends a commit record and fsyncs the WAL. Only then does COMMIT return to the client.', do: [['set', 'wal', { sub: 'update + COMMIT (fsynced)', state: 'ok' }], ['send', 'wal', 'cl', 'COMMIT ok', 'ok']] },
        { cap: 'The server crashes. Memory is gone: the table file still holds page v1, but the WAL holds the committed change.', do: [['set', 'buf', { sub: 'lost', state: 'bad' }], ['set', 'cl', { state: 'bad' }]] },
        { cap: 'On restart, recovery replays the WAL from the last checkpoint: it re-applies "balance 90" to page v1 and writes v2.', do: [['send', 'wal', 'df', 'replay', 'ok'], ['set', 'df', { sub: 'page v2', state: 'ok' }], ['set', 'buf', { sub: 'page v2', state: 'ok' }]] },
        { cap: 'At each normal checkpoint, dirty pages are flushed, and WAL older than the redo point can be recycled.', do: [['set', 'ck', { sub: 'flush dirty pages', state: 'active' }], ['send', 'ck', 'df', 'write pages', 'ok']] }
      ],
      predict: { at: 4, q: 'After the crash, the table file still holds the OLD page. What happens to the committed update?', options: ['It is re-applied from the WAL during recovery', 'It is lost, because the data page was never written', 'The client must resend it', 'The database refuses to start until an administrator repairs it'], answer: 0, why: 'This is the point of the write-ahead rule. The commit record was flushed to the WAL before COMMIT returned, so recovery can always rebuild the page from the log.' } },
    { t: 'quiz', q: 'A transaction commits, and the server crashes 1 ms later, before any data page reaches the table file. synchronous_commit is on. After restart, the committed row is…',
      options: ['Present: crash recovery replays it from the WAL', 'Lost: the data page was never written', 'Present only if the checkpoint happened first', 'Present only if the client retries the transaction'], answer: 0,
      why: 'With synchronous_commit on, COMMIT does not return until the commit record is flushed to the WAL. Recovery replays the WAL after the last checkpoint, so the change reappears.',
      whyNot: { 1: 'Data pages are written lazily on purpose. Durability comes from the WAL, not from the table file.', 2: 'The checkpoint only limits how far back replay starts. Changes after it are replayed from the WAL.', 3: 'The client received "COMMIT" so the server guarantees the change. Retrying would duplicate it.' } },
    { t: 'play', kind: 'controls', h: 'Try it: pull the plug',
      body: 'A model of a busy server (every commit writes about 2 kB of WAL, recovery replays 100 MB per second, `max_wal_size` is 1 GB). Change the settings, then pull the plug at the worst moment: just before the next checkpoint.',
      size: [800, 270],
      init: () => ({ v: { sync: true, ckpt: '5 min', tps: 200 }, crashed: null, sawKeep: false, sawLost: false, sawForced: false }),
      controls: [
        { id: 'sync', type: 'toggle', label: 'synchronous_commit = on', value: true },
        { id: 'ckpt', type: 'select', label: 'checkpoint_timeout', options: Object.keys(PQ2_CKPT) },
        { id: 'tps', type: 'range', label: 'Commits per second', min: 50, max: 4000, step: 50, value: 200 },
        { id: 'crash', type: 'button', label: 'Pull the plug', tone: 'bad', run(s, io) {
          const r = PQ2_wal(s.v); s.crashed = r; io.send('srv', 'disk', 'WAL replay', r.lost ? 'warn' : 'ok');
          if (s.v.sync && r.lost === 0) s.sawKeep = true; if (!s.v.sync && r.lost > 0) s.sawLost = true;
        } }
      ],
      update(s) { s.crashed = null; const r = PQ2_wal(s.v); if (r.forced) s.sawForced = true; },
      readout: s => { const r = PQ2_wal(s.v); return [['Checkpoint every', r.cycle + ' s' + (r.forced ? ' (cut short by max_wal_size)' : '')], ['WAL between checkpoints', r.mb + ' MB'], ['Commit returns', s.v.sync ? 'after the WAL fsync (about a disk flush)' : 'immediately (flush follows ≤ 3 × wal_writer_delay)']].concat(s.crashed ? [['Recovery time', s.crashed.recover + ' s'], ['Commits lost', s.crashed.lost + (s.crashed.lost ? ' (the last ~0.6 s) · no corruption' : '')]] : [['Press', 'Pull the plug']]); },
      view: s => {
        const r = PQ2_wal(s.v), c = s.crashed;
        return { nodes: {
          app: { x: 100, y: 120, label: 'Clients', w: 130, sub: s.v.tps + ' commits/s', shape: 'pill', kind: 'a' },
          srv: { x: 330, y: 120, label: c ? 'CRASHED' : 'Server', w: 140, sub: c ? 'restarting' : s.v.sync ? 'fsync per commit' : 'async flush', kind: 'b', state: c ? 'bad' : undefined },
          wal: { x: 580, y: 50, label: 'WAL', w: 150, sub: r.mb + ' MB per cycle', shape: 'db', kind: 'd', state: r.forced ? 'warn' : undefined },
          disk: { x: 580, y: 190, label: c ? 'Recovery ' + c.recover + ' s' : 'Table files', w: 160, sub: c ? c.lost + ' commits lost' : 'every ' + r.cycle + ' s', shape: 'db', kind: 'c', state: c ? (c.lost ? 'warn' : 'ok') : undefined }
        }, edges: [['app', 'srv'], ['srv', 'wal', { dash: !s.v.sync }], ['srv', 'disk', { dash: true }]] };
      },
      goals: [
        { text: 'With synchronous_commit on, pull the plug: no committed transaction is lost', check: s => s.sawKeep, solve: ['crash'] },
        { text: 'Turn synchronous_commit off and pull the plug: recent commits vanish, but the database is consistent', check: s => s.sawLost, solve: [{ sync: false }, 'crash'] },
        { text: 'Raise the load until max_wal_size, not the timeout, decides when checkpoints happen', check: s => s.sawForced, solve: [{ sync: true, ckpt: '30 min', tps: 2000 }] }
      ],
      hints: ['The toggle starts on. Just press "Pull the plug".', 'Untick synchronous_commit and press the button again: the last 0.6 seconds of commits are gone.', 'Choose checkpoint_timeout 30 min and push commits per second above about 1,000. WAL volume reaches a third of max_wal_size first.'],
      done: 'WAL is why a commit is durable, and the checkpoint interval is why recovery is bounded. Turning synchronous_commit off trades the last fraction of a second of commits (never consistency) for lower commit latency. Short checkpoint intervals mean faster recovery but more write bursts and more full-page images in the WAL.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** turning off `fsync` or `full_page_writes` to speed up a slow database. Unlike `synchronous_commit = off`, which can lose only the very latest commits, `fsync = off` can leave the whole cluster **corrupted** after a crash, with no repair other than restoring a backup.\n\n**Best practice:** if commits are the bottleneck, use `synchronous_commit = off` for work you can redo (imports, logs), set it per transaction with `SET LOCAL`, batch many statements in one transaction, and give the WAL its own fast disk. Tune `max_wal_size` so that checkpoints are mostly triggered by the timeout, not by WAL volume: in `pg_stat_checkpointer`, `num_requested` should be small next to `num_timed`.',
      points: ['synchronous_commit = off: bounded loss, no corruption', 'fsync = off: unbounded corruption risk. Never in production', 'Watch pg_stat_checkpointer for requested vs timed checkpoints'] },
    { t: 'quiz', kind: 'order', q: 'Order what happens to a change made by UPDATE … ; COMMIT; with default settings.',
      items: ['The page is changed in shared buffers and a WAL record is added to the WAL buffers', 'The WAL is written and fsynced up to the commit record', 'COMMIT returns to the client', 'Later, the checkpointer or background writer writes the dirty page to the table file'],
      why: 'WAL first, commit second, data page last. If the machine dies between any two of these steps, recovery can rebuild everything that was committed from the WAL.' },
    { t: 'quiz', kind: 'fill', q: 'After a crash, PostgreSQL starts replaying the WAL from the point recorded by the last ______.', pre: 'the last ', post: '', answer: ['checkpoint'], placeholder: 'event',
      why: 'A checkpoint flushes every dirty page and records a redo pointer. Recovery starts replaying from there, which bounds the recovery time.' },
    { t: 'recap', points: ['Every change goes to the [[WAL]] first; COMMIT waits for the WAL flush.', 'Data pages are written lazily; a [[checkpoint]] flushes them and bounds recovery.', 'synchronous_commit = off can lose the last fraction of a second, never corrupt.', 'fsync = off can corrupt the whole cluster.'],
      cheat: [['SHOW checkpoint_timeout;', 'time between timed checkpoints (default 5min)'], ['SHOW max_wal_size;', 'soft limit that triggers early checkpoints (1GB)'], ['SET LOCAL synchronous_commit = off;', 'per transaction trade'], ['CHECKPOINT;', 'force one now'], ['SELECT num_timed, num_requested FROM pg_stat_checkpointer;', 'why checkpoints happen']] }
  ]
};

/* ---------- Lesson 6: VACUUM and bloat ---------- */
function PQ2_vacView(s) {
  const T = s.tables.logs;
  if (!T || !T.pages.length) return { nodes: { none: { x: 400, y: 100, label: 'No table yet', w: 240, sub: 'CREATE TABLE logs …', kind: 'n', state: 'off' } }, edges: [] };
  let live = 0, dead = 0; for (const p of T.pages) for (const l of p.lp) if (l.f === 1) { if (l.t.xmax) dead++; else live++; }
  return { nodes: {
    file: { x: 130, y: 110, label: 'logs file', w: 170, sub: PQL_kb(T.pages.length * 8192) + ' · ' + T.pages.length + ' pages', shape: 'db', kind: 'c', state: T.pages.length > 40 ? 'warn' : 'ok' },
    live: { x: 400, y: 60, label: 'live row versions', w: 200, sub: String(live), kind: 'c', state: 'ok' },
    dead: { x: 400, y: 160, label: 'dead row versions', w: 200, sub: String(dead), kind: 'd', state: dead ? 'warn' : 'off' },
    ratio: { x: 670, y: 110, label: dead + live ? Math.round(100 * live / (dead + live)) + '% useful' : '–', w: 170, sub: 'of stored versions', kind: 'n' }
  }, edges: [['file', 'live'], ['file', 'dead']], vars: { 'next xid': s.xid } };
}
const PQ2_vacuum = {
  id: 'pg-vacuum', title: 'VACUUM, bloat and wraparound', mins: 12, needs: 'pg-mvcc',
  goal: 'explain why tables bloat, what VACUUM does and does not give back, and why old transaction ids must be frozen.',
  cards: [
    { t: 'read', h: 'Your 5,000-row table weighs 540 kB',
      body: 'An `UPDATE` leaves the old version behind, and a `DELETE` leaves the deleted one. Once no snapshot can see those versions they are **dead tuples**: they still fill pages, and sequential scans still read them. A table that is mostly dead weight is [[bloat|bloated]].\n\n[[VACUUM]] finds dead tuples that nobody can need any more and marks their space reusable inside the same file. It also updates the visibility map (pages where every row is visible, which lets index-only scans skip the heap) and **freezes** very old rows. [[Autovacuum]] runs it for you in the background.\n\nPlain VACUUM rarely makes the file smaller. It makes the space reusable, so the file stops growing.',
      points: ['Dead tuple = version no live snapshot can see', 'VACUUM: reusable space, visibility map, freezing. No exclusive lock', 'VACUUM FULL / REPACK: rewrite the table into a new, compact file (locks)', 'Autovacuum triggers at 50 + 20% of the rows changed (defaults)'],
      analogy: 'A hotel after checkout. Housekeeping (VACUUM) cleans rooms so they can be reused, but the building does not shrink. Only rebuilding the hotel (VACUUM FULL) makes it smaller, and the guests wait outside meanwhile.' },
    { t: 'viz', h: 'Bloat, then clean-up', body: 'A table in four 8 kB pages. Pages 0–1 hold the first row versions. An UPDATE of every row writes the new versions after them.',
      size: [800, 260],
      nodes: {
        b0: { x: 120, y: 110, label: 'page 0', w: 130, sub: 'live', kind: 'c', state: 'ok' },
        b1: { x: 280, y: 110, label: 'page 1', w: 130, sub: 'live', kind: 'c', state: 'ok' },
        b2: { x: 440, y: 110, label: 'page 2', w: 130, sub: 'empty', kind: 'c', state: 'off' },
        b3: { x: 600, y: 110, label: 'page 3', w: 130, sub: 'empty', kind: 'c', state: 'off' },
        sz: { x: 400, y: 215, label: 'file: 2 pages', w: 190, shape: 'pill', kind: 'n' }
      },
      steps: [
        { cap: 'Start: two full pages of live rows. The file is 16 kB.', do: [['set', 'sz', { label: 'file: 2 pages' }]] },
        { cap: 'UPDATE every row: the new versions need new pages, since the old ones are still needed by older snapshots.', do: [['set', 'b2', { state: 'ok', sub: 'live (new)' }], ['set', 'b3', { state: 'ok', sub: 'live (new)' }], ['set', 'b0', { state: 'warn', sub: 'dead versions' }], ['set', 'b1', { state: 'warn', sub: 'dead versions' }], ['set', 'sz', { label: 'file: 4 pages' }]] },
        { cap: 'The table holds the same rows but is twice as big. A sequential scan now reads 4 pages for 2 pages of data.', do: [['focus', 'b0', 'b1', 'b2', 'b3']] },
        { cap: 'VACUUM: the dead versions on pages 0–1 are removed and their space is marked reusable. The file is still 4 pages.', do: [['set', 'b0', { state: 'off', sub: 'free space' }], ['set', 'b1', { state: 'off', sub: 'free space' }]] },
        { cap: 'New inserts now fill pages 0–1 first, so the file stops growing. That is what plain VACUUM buys you.', do: [['set', 'b0', { state: 'ok', sub: 'new rows' }], ['send', 'b2', 'b0', 'reused space', 'ok']] },
        { cap: 'VACUUM FULL (or REPACK) writes the live rows into a brand-new file: 2 pages. It takes an ACCESS EXCLUSIVE lock while it runs.', do: [['rm', 'b2'], ['rm', 'b3'], ['set', 'b0', { sub: 'live' }], ['set', 'sz', { label: 'file: 2 pages' }]] }
      ],
      predict: { at: 3, q: 'Plain VACUUM has just removed the dead versions from pages 0 and 1. What happens to the table file size?', options: ['It stays the same: the space is reused, not returned to the operating system', 'It shrinks back to 2 pages', 'It doubles again', 'The file is deleted and recreated'], answer: 0, why: 'VACUUM only truncates completely empty pages at the very end of the file (when it can get a brief lock). Free space in the middle is kept for reuse. To give it back to the OS you must rewrite the table.' } },
    { t: 'quiz', q: 'You delete 90% of a large table, then run a plain VACUUM. What happens to the size of the table file?',
      options: ['It mostly stays the same, and the freed space is reused by future inserts', 'It shrinks to about 10% of its size', 'It grows, because VACUUM writes a new copy', 'It stays the same, and no space is reusable until VACUUM FULL'], answer: 0,
      why: 'Plain VACUUM records free space for reuse but can only return empty pages at the end of the file to the OS. If the deleted rows were spread across the table, it stays big. VACUUM FULL or REPACK rewrites it.',
      whyNot: { 1: 'That is what a rewrite (VACUUM FULL, REPACK) does. Plain VACUUM does not move rows to compact the file.', 2: 'Plain VACUUM works in place and does not copy the table.', 3: 'Plain VACUUM does make the space reusable, which is its main job. FULL is only needed to return space to the OS.' } },
    { t: 'cmds', list: ['CREATE TABLE', 'INSERT INTO', 'generate_series()', 'SELECT', 'pg_relation_size()', 'UPDATE', 'pg_stat_user_tables', 'VACUUM', 'age()', 'pg_database', 'current_database()'] },
    { t: 'play', kind: 'terminal', h: 'Try it: grow it, vacuum it, shrink it',
      body: 'Make 5,000 rows, then rewrite every row twice and watch the file grow. Compare what `VACUUM` and `VACUUM (FULL)` do. The lab server has autovacuum switched off in effect (naptime is one hour) so nothing happens behind your back.',
      size: [800, 220], prompt: 'lab=#',
      welcome: 'psql (19.0). Empty database. Run VACUUM yourself; autovacuum will not interrupt.',
      init: () => PQL_init('pg-vacuum'),
      cmds: PQL_cmds(),
      try: ['CREATE TABLE logs (id int PRIMARY KEY, n int);', 'INSERT INTO logs SELECT g, 0 FROM generate_series(1, 5000) g;', "SELECT pg_relation_size('logs');", 'UPDATE logs SET n = n + 1;', "SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'logs';", 'VACUUM logs;', 'VACUUM (FULL) logs;', 'SELECT datname, age(datfrozenxid) FROM pg_database WHERE datname = current_database();'],
      view: PQ2_vacView,
      goals: [
        { text: 'Create logs with 5,000 rows, update every row twice, and watch pg_relation_size grow', check: s => { const T = PQL_T(s, 'logs'); return !!T && T.pages.length >= 60 && PQL_ran(s, /pg_relation_size/); },
          solve: ['CREATE TABLE logs (id int PRIMARY KEY, n int);', 'INSERT INTO logs SELECT g, 0 FROM generate_series(1, 5000) g;', "SELECT pg_relation_size('logs');", 'UPDATE logs SET n = n + 1;', 'UPDATE logs SET n = n + 1;', "SELECT pg_relation_size('logs');"] },
        { text: 'Run VACUUM: dead tuples drop to 0, but the file stays just as big', check: s => { const T = PQL_T(s, 'logs'); return !!T && PQL_ran(s, /^VACUUM logs/) && T.pages.length >= 60 && PQL_sawOk(s, /pg_stat_user_tables/, /\|\s*0\s*$/m); },
          solve: ["SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'logs';", 'VACUUM logs;', "SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'logs';", "SELECT pg_relation_size('logs');"] },
        { text: 'Rewrite it with VACUUM (FULL) and see the file shrink back', check: s => { const T = PQL_T(s, 'logs'); return !!T && PQL_ran(s, /^VACUUM \(FULL\)/) && T.pages.length <= 30; },
          solve: ['VACUUM (FULL) logs;', "SELECT pg_relation_size('logs');"] }
      ],
      hints: ['Run the INSERT with generate_series(1, 5000), then UPDATE logs SET n = n + 1; twice.', 'Query pg_stat_user_tables before and after VACUUM logs; (statistics update about a second later).', 'VACUUM (FULL) logs; then ask pg_relation_size again: it goes back to 188416 bytes.'],
      done: 'The table tripled in size from two updates, VACUUM cleaned the dead tuples without shrinking the file, and VACUUM (FULL) rebuilt it compactly. In production prefer preventing bloat (autovacuum tuning, short transactions) and use REPACK (CONCURRENTLY) when you must shrink a live table.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** switching autovacuum off "to save I/O", or running `VACUUM FULL` on a busy table. Without vacuum, tables bloat and old rows are never **frozen**. Transaction ids are 32-bit and compared in a circle, so after about 2 billion transactions an unfrozen old row would look like it is in the future. Near that limit PostgreSQL refuses new writes.\n\n**Best practice:** keep autovacuum on, tune it for hot tables (`ALTER TABLE t SET (autovacuum_vacuum_scale_factor = 0.02)`), and watch `age(datfrozenxid)`: at 200 million (`autovacuum_freeze_max_age`) an anti-wraparound vacuum starts. To shrink a live table use `REPACK (CONCURRENTLY)` (PostgreSQL 19), not `VACUUM FULL`.',
      points: ['age(datfrozenxid) near 200 million = forced anti-wraparound vacuum', 'A long-open transaction stops vacuum from removing newer dead tuples', 'REPACK (CONCURRENTLY) holds only a brief ACCESS EXCLUSIVE lock (needs a primary key)'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about autovacuum are true with PostgreSQL\'s default settings?',
      options: ['It starts vacuuming a table when dead tuples exceed 50 plus 20% of the table\'s rows', 'It also freezes old rows, protecting against transaction id wraparound', 'It can remove a dead tuple that a long-running transaction can still see', 'It takes an ACCESS EXCLUSIVE lock on the table while it works'], answer: [0, 1],
      why: 'autovacuum_vacuum_threshold (50) plus autovacuum_vacuum_scale_factor (0.2) × rows decides when to start, and freezing is part of its job. It never removes a version some snapshot may still need, and ordinary vacuum takes only a lock that lets reads and writes continue.',
      whyNot: { 2: 'A tuple is only removable when no snapshot can see it. An old open transaction pins them, which is why long transactions cause bloat.', 3: 'Plain (auto)vacuum takes SHARE UPDATE EXCLUSIVE, which does not block reads or writes. Only VACUUM FULL and REPACK (without CONCURRENTLY) take ACCESS EXCLUSIVE.' } },
    { t: 'quiz', q: 'Why does PostgreSQL have to freeze very old rows?',
      options: ['Transaction ids are 32-bit and compared in a circle, so a row older than about 2 billion transactions would start to look like it was created in the future', 'To make old rows read-only so they cannot be updated', 'To compress old rows and save disk space', 'To move old rows to a separate archive table'], answer: 0,
      why: 'A frozen row is treated as visible to everybody, whatever its xmin says. Without freezing, xid wraparound would make old committed rows suddenly invisible, so the server stops accepting writes to protect your data.',
      whyNot: { 1: 'Frozen rows can still be updated; the update just writes a new version as usual.', 2: 'Freezing changes a hint in the tuple header and saves no space.', 3: 'Nothing moves. Freezing marks rows in place.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the command that rewrites the table into a new compact file (it takes an ACCESS EXCLUSIVE lock).', pre: 'VACUUM (', post: ') logs;', answer: ['FULL'], placeholder: 'option',
      why: 'VACUUM (FULL) copies the live rows to a new file and swaps it in. It returns space to the operating system but blocks all access to the table meanwhile. PostgreSQL 19 also has REPACK.' },
    { t: 'recap', points: ['Updates and deletes leave dead tuples; a table full of them is [[bloat|bloated]].', 'Plain [[VACUUM]] makes space reusable but does not shrink the file.', 'VACUUM FULL and REPACK rewrite the table (locks); keep [[autovacuum]] on and tuned.', 'Old rows must be frozen to avoid transaction id [[wraparound]].'],
      cheat: [['VACUUM (VERBOSE, ANALYZE) t;', 'clean and refresh statistics, with a report'], ["SELECT relname, n_dead_tup FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 5;", 'most bloated tables'], ['SELECT datname, age(datfrozenxid) FROM pg_database;', 'distance to wraparound work'], ['REPACK (CONCURRENTLY) t;', 'shrink a live table (PostgreSQL 19)'], ['ALTER TABLE t SET (autovacuum_vacuum_scale_factor = 0.02);', 'vacuum a hot table sooner']] }
  ]
};

const PQ2 = { title: 'Storage upkeep', desc: 'Stage 2. How big values are stored, how the write-ahead log makes commits durable, and how vacuum cleans up after updates.', lessons: [PQ2_toast, PQ2_wal_lesson, PQ2_vacuum] };

;
// Module 3: finding rows fast. Indexes; how the planner estimates and chooses; reading EXPLAIN.
// Every top-level name starts with PQ3_.

/* ---------- shared view: the last EXPLAIN as a tree ---------- */
function PQ3_planView(s, extra) {
  const e = [...(s.log || [])].reverse().find(x => /^EXPLAIN/i.test(x.line) && /\(cost=/.test(x.out));
  const vars = Object.assign({ indexes: Object.keys(s.indexes || {}).length }, extra || {});
  if (!e) return { nodes: { none: { x: 400, y: 100, label: 'No plan yet', w: 260, sub: 'run EXPLAIN SELECT …', kind: 'n', state: 'off' } }, edges: [], vars };
  const nodes = {}, edges = [], stack = []; let i = 0;
  for (const line of e.out.split('\n')) {
    const m = /^(\s*)(?:->\s+)?(.+?)\s+\(cost=[\d.]+\.\.[\d.]+ rows=(\d+) width=\d+\)(?: \(actual time=[\d.]+\.\.[\d.]+ rows=([\d.]+) loops=(\d+)\))?/.exec(line);
    if (!m || i >= 6) continue;
    const depth = m[1].length === 0 ? 0 : Math.round((m[1].length - 2) / 6) + 1, est = Number(m[3]), act = m[4] === undefined ? null : Number(m[4]);
    const bad = act !== null && (act > 4 * Math.max(est, 1) || est > 4 * Math.max(act, 1));
    const id = 'n' + i; nodes[id] = { x: 150 + depth * 140, y: 36 + i * 48, label: PQL_cut(m[2].replace(/ on \w+( \w+)?$/, ' ·' + (/ on (\w+)/.exec(m[2]) || [])[1]), 30), w: 270, h: 40, sub: 'est ' + est + (act === null ? '' : ' · actual ' + act), kind: /Scan/.test(m[2]) ? 'c' : 'b', state: bad ? 'warn' : act !== null ? 'ok' : undefined };
    stack.length = depth; if (stack[depth - 1] !== undefined) edges.push([stack[depth - 1], id]); stack[depth] = id; i++;
  }
  return { nodes, edges, vars };
}

/* ---------- Lesson 7: indexes ---------- */
const PQ3_indexes = {
  id: 'pg-indexes', title: 'Indexes: B-trees and friends', mins: 12, needs: 'pg-heap',
  goal: 'choose between B-tree, partial, covering and multicolumn indexes, and see the planner pick them.',
  cards: [
    { t: 'read', h: 'Ten million orders, one customer\'s order list: 1.2 seconds',
      body: 'Without an index, finding one customer\'s rows means reading the whole table. A [[B-tree]] is a sorted tree of keys; each leaf entry holds a key and the [[ctid]] of its row. A lookup walks 3 or 4 pages, then jumps to one heap page: the same work for ten thousand rows or ten billion.\n\nThe price: every `INSERT` and every non-[[HOT update]] adds entries, and the index takes space. B-tree serves `=`, `<`, `>`, `BETWEEN` and `ORDER BY`. [[GIN]] answers "which rows contain this word, array item or JSON key"; [[BRIN]] is tiny and suits huge, naturally ordered tables.',
      points: ['B-tree: walk root → leaf → heap, 3 to 4 pages for millions of rows', 'Every index slows writes and takes space', 'Partial index = only rows matching a WHERE; covering = extra INCLUDE columns', 'GIN for jsonb/arrays/full text, BRIN for huge ordered tables'],
      analogy: 'The index at the back of a book: sorted words with page numbers. You jump to the page instead of reading every page. The index has to be reprinted whenever the text changes.' },
    { t: 'viz', h: 'One lookup, four pages', body: 'A B-tree with three levels over an orders table. Look up the row with key 42.',
      size: [800, 320],
      nodes: {
        root: { x: 400, y: 40, label: 'root page', w: 200, sub: '100 · 200 · 300', kind: 'a', state: 'off' },
        mid: { x: 260, y: 130, label: 'internal page', w: 200, sub: '40 · 80', kind: 'a', state: 'off' },
        leaf: { x: 260, y: 225, label: 'leaf page', w: 200, sub: '41 · 42 · 43 …', kind: 'a', state: 'off' },
        heap: { x: 600, y: 225, label: 'heap page 3', w: 200, sub: 'tuple (3,7)', kind: 'c', state: 'off' },
        out: { x: 600, y: 125, label: 'row for key 42', w: 200, sub: 'not found yet', shape: 'pill', kind: 'n', state: 'off' }
      },
      edges: [['root', 'mid'], ['mid', 'leaf'], ['leaf', 'heap', { label: 'ctid (3,7)', dash: true }]],
      steps: [
        { cap: 'WHERE id = 42. Postgres starts at the root page and compares 42 with its keys: 42 < 100, so go to the leftmost child.', do: [['set', 'root', { state: 'active' }]] },
        { cap: 'The internal page says 40 ≤ 42 < 80: follow the middle pointer to a leaf page.', do: [['set', 'root', { state: 'ok' }], ['set', 'mid', { state: 'active' }], ['send', 'root', 'mid', '<100', 'ok']] },
        { cap: 'The leaf page holds the sorted keys. It finds 42 and reads its entry: the row lives at ctid (3,7).', do: [['set', 'mid', { state: 'ok' }], ['set', 'leaf', { state: 'active' }], ['send', 'mid', 'leaf', '40–80', 'ok']] },
        { cap: 'Now one heap page is read: page 3. The tuple is checked for visibility (xmin, xmax, snapshot), then returned.', do: [['set', 'leaf', { state: 'ok' }], ['set', 'heap', { state: 'active' }], ['send', 'leaf', 'heap', 'ctid', 'ok']] },
        { cap: 'Total: 3 index pages + 1 heap page, however big the table. An index-only scan would skip the heap page when the visibility map says the page is all-visible.', do: [['set', 'heap', { state: 'ok' }], ['set', 'out', { state: 'ok', sub: 'returned' }], ['send', 'heap', 'out', 'row', 'ok']] }
      ],
      predict: { at: 3, q: 'An index on a table of one million rows has 3 levels. How many pages does an index lookup of one key read, counting the heap page?', options: ['About 4: three index pages and one heap page', 'About 1,000: the square root of the table size', 'All of them: the index is scanned to the end', 'Exactly 1: the index stores the whole row'], answer: 0, why: 'A B-tree is shallow because each page holds hundreds of keys. Depth grows with the logarithm of the table: three levels already cover millions of rows. The heap page is the extra hop (unless an index-only scan applies).' } },
    { t: 'quiz', q: 'A table has one index on (status, customer_id), in that order. Which query can use the index efficiently to find rows?',
      options: ['WHERE status = \'pending\' AND customer_id = 7', 'WHERE customer_id = 7', 'WHERE customer_id = 7 OR total > 10', 'WHERE lower(status) = \'pending\''], answer: 0,
      why: 'A multicolumn B-tree is sorted by its first column, then by the second within each first value. Searches that constrain the leading column(s) are efficient; the first column here is status.',
      whyNot: { 1: 'customer_id is only the second column, so matching rows are scattered across every status value. The planner can at best scan the whole index, which rarely beats the table.', 2: 'An OR with an unindexed column (total) forces a scan of everything: no condition narrows the rows.', 3: 'The index stores status, not lower(status). An expression index on lower(status) would be needed.' } },
    { t: 'cmds', list: ['EXPLAIN', 'SELECT', 'CREATE INDEX', 'DROP INDEX', '\\di+'] },
    { t: 'play', kind: 'terminal', h: 'Try it: index the slow query',
      body: 'The `orders` table has 10,000 rows and is vacuumed and analysed. Each `EXPLAIN` here shows the plan without running the query. Create three kinds of index and watch the plan change.',
      size: [800, 300], prompt: 'lab=#',
      welcome: 'psql (19.0). Tables customers (500 rows) and orders (10,000 rows) exist; orders has only its primary key.',
      init: () => PQL_init('pg-indexes'),
      cmds: PQL_cmds(),
      try: ['EXPLAIN SELECT * FROM orders WHERE customer_id = 7;', 'CREATE INDEX ON orders (customer_id);', '\\di+', 'DROP INDEX orders_cust_total;', "EXPLAIN SELECT * FROM orders ORDER BY customer_id LIMIT 5;"],
      view: s => PQ3_planView(s),
      goals: [
        { text: 'See the plan without an index (Seq Scan), create an index on customer_id, and see the plan change', check: s => PQL_sawOk(s, /^EXPLAIN/i, /Seq Scan on orders/) && PQL_sawOk(s, /^EXPLAIN/i, /Bitmap Index Scan on orders_customer_id_idx/),
          solve: ['EXPLAIN SELECT * FROM orders WHERE customer_id = 7;', 'CREATE INDEX ON orders (customer_id);', 'EXPLAIN SELECT * FROM orders WHERE customer_id = 7;'] },
        { text: 'Make it a covering index with INCLUDE (total) and get an Index Only Scan', check: s => PQL_sawOk(s, /^EXPLAIN/i, /Index Only Scan using orders_cust_total/),
          solve: ['CREATE INDEX orders_cust_total ON orders (customer_id) INCLUDE (total);', 'EXPLAIN SELECT customer_id, total FROM orders WHERE customer_id = 7;'] },
        { text: 'Add a partial index for pending orders only: it is chosen for pending, but not for shipped', check: s => PQL_sawOk(s, /status = 'pending'/, /on orders_pending/) && PQL_sawOk(s, /status = 'shipped'/, /Bitmap Index Scan on orders_cust_total/),
          solve: ["CREATE INDEX orders_pending ON orders (customer_id) WHERE status = 'pending';", "EXPLAIN SELECT * FROM orders WHERE customer_id = 7 AND status = 'pending';", "EXPLAIN SELECT * FROM orders WHERE customer_id = 7 AND status = 'shipped';", '\\di+'] }
      ],
      hints: ['EXPLAIN SELECT * FROM orders WHERE customer_id = 7; shows a Seq Scan. Then CREATE INDEX ON orders (customer_id); and explain again.', 'CREATE INDEX orders_cust_total ON orders (customer_id) INCLUDE (total); The query must select only customer_id and total.', 'Partial index: CREATE INDEX orders_pending ON orders (customer_id) WHERE status = \'pending\'; Then EXPLAIN the same query with status = \'pending\' and then \'shipped\'.'],
      done: 'The plain index turned a table scan into an index lookup. The covering index removed the heap visits (it works because the table was vacuumed, so the visibility map says pages are all-visible). The partial index is a quarter the size (see \\di+) and is used only when the query\'s WHERE implies its condition.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** indexing every column "just in case". Each unused index slows every write, and a B-tree cannot help `WHERE lower(email) = …` or a leading wildcard `LIKE \'%x\'`. On a tiny table the planner is right to ignore your index.\n\n**Best practice:** index queries you can name. Put equality columns first and the range column last, use partial indexes for small hot subsets and `INCLUDE` for index-only scans, and drop indexes whose `idx_scan` in `pg_stat_user_indexes` stays 0. On a live table use `CREATE INDEX CONCURRENTLY`.',
      points: ['Expression index: CREATE INDEX ON users (lower(email))', 'CREATE INDEX CONCURRENTLY does not block writes (and cannot run in a transaction)', 'idx_scan = 0 over a long time → candidate to drop'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about PostgreSQL indexes are true?',
      options: ['An index makes reads faster but adds work to INSERT and non-HOT UPDATE statements', 'A partial index contains only the rows that match its WHERE condition', 'A B-tree index on column a can return rows already sorted by a, for ORDER BY a', 'If an index exists on a column, the planner always uses it for queries on that column'], answer: [0, 1, 2],
      why: 'Indexes are a read/write trade-off. Partial indexes are smaller because they skip rows. A B-tree stores keys in order, so it can avoid a sort. The planner decides by cost, so it may prefer a sequential scan.',
      whyNot: { 3: 'The planner chooses the cheapest plan by estimated cost. If a query returns a large share of the table, reading it sequentially is cheaper than thousands of index lookups.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the statement that adds the total column to the index as payload, without making it a search key, so queries can use an index-only scan.', pre: 'CREATE INDEX orders_cust_total ON orders (customer_id) ', post: ' (total);', answer: ['INCLUDE'], placeholder: 'keyword',
      why: 'INCLUDE stores extra columns in the leaf entries only. They are not used for searching or ordering, but let the index answer the query without visiting the heap.' },
    { t: 'recap', points: ['A [[B-tree]] lookup walks 3 to 4 pages, then fetches one heap page.', 'Indexes speed reads and slow writes; drop unused ones.', 'Partial indexes cover a subset; INCLUDE columns allow index-only scans.', 'Multicolumn order matters: leading columns must be constrained.'],
      cheat: [['CREATE INDEX ON t (col);', 'a B-tree index (name chosen for you)'], ['CREATE INDEX ON t (a, b) INCLUDE (c);', 'covering multicolumn'], ["CREATE INDEX ON t (col) WHERE status = 'x';", 'partial index'], ['CREATE INDEX CONCURRENTLY ON t (col);', 'build without blocking writes'], ['\\di+', 'list indexes with sizes']] }
  ]
};

/* ---------- Lesson 8: the planner (code) ---------- */
// The numbers are real: PostgreSQL 19 defaults, and the orders table of the labs (10,000 rows in 64 pages) with its pg_stats after ANALYZE.
const PQ3_STATS = {
  status: { nullFrac: 0, nDistinct: 3, mcv: ['shipped', 'pending', 'refunded'], freq: [0.75, 0.2, 0.05] },
  customer_id: { nullFrac: 0, nDistinct: 500, mcv: [], freq: [] },
  total: { nullFrac: 0, nDistinct: 1000, mcv: [], freq: [] }
};
const PQ3_SOLVED = 'function seqScanCost(pages, tuples, quals) {\n  return pages * 1.0 + tuples * 0.01 + tuples * 0.0025 * quals;\n}\nfunction estimateRows(tuples, st, value) {\n  const i = st.mcv.indexOf(value);\n  let sel;\n  if (i >= 0) sel = st.freq[i];\n  else {\n    const rest = 1 - st.nullFrac - st.freq.reduce((a, b) => a + b, 0);\n    const others = st.nDistinct - st.mcv.length;\n    sel = others > 1 ? rest / others : rest;\n  }\n  return Math.max(1, Math.round(tuples * sel));\n}\nfunction estimateAnd(tuples, sels) {\n  return Math.max(1, Math.round(tuples * sels.reduce((a, b) => a * b, 1)));\n}\n';
const PQ3_STARTER = '// PostgreSQL 19 defaults: seq_page_cost = 1.0, cpu_tuple_cost = 0.01, cpu_operator_cost = 0.0025\n// 1. Cost of a sequential scan: every page is read, every row is processed, and every filter test costs an operator\nfunction seqScanCost(pages, tuples, quals) {\n  return 0; // TODO\n}\n\n// 2. Rows matching "column = value", from pg_stats: { nullFrac, nDistinct, mcv: [values], freq: [fractions] }\nfunction estimateRows(tuples, st, value) {\n  return 0; // TODO: a most-common value uses its own frequency; any other value shares what is left\n}\n\n// 3. Rows matching several conditions, assuming they are independent: sels is a list of fractions\nfunction estimateAnd(tuples, sels) {\n  return 0; // TODO\n}\n\nconsole.log(seqScanCost(64, 10000, 1)); // PostgreSQL says 189.00\n';
function PQ3_ref() {
  const seq = (pages, tuples, quals) => pages * 1.0 + tuples * 0.01 + tuples * 0.0025 * quals;
  const est = (tuples, st, value) => { const i = st.mcv.indexOf(value); let sel; if (i >= 0) sel = st.freq[i]; else { const rest = 1 - st.nullFrac - st.freq.reduce((a, b) => a + b, 0), others = st.nDistinct - st.mcv.length; sel = others > 1 ? rest / others : rest; } return Math.max(1, Math.round(tuples * sel)); };
  const and = (tuples, sels) => Math.max(1, Math.round(tuples * sels.reduce((a, b) => a * b, 1)));
  return { seq, est, and };
}
const PQ3_CASES = {
  seq: [[64, 10000, 0], [64, 10000, 1], [3, 500, 0], [64, 10000, 2], [1, 1, 1]],
  est: [[10000, PQ3_STATS.status, 'pending'], [10000, PQ3_STATS.status, 'shipped'], [10000, PQ3_STATS.customer_id, 7], [10000, PQ3_STATS.status, 'cancelled'], [500, PQ3_STATS.customer_id, 1], [10000, { nullFrac: 0.1, nDistinct: 11, mcv: ['a'], freq: [0.5] }, 'z']],
  and: [[10000, [0.2, 0.5]], [10000, [0.75, 0.0002]], [10000, [0.05, 0.05, 0.05]], [1000, [1]]]
};
function PQ3_chk(s, name, cases) { const f = s.api && s.api[name], R = PQ3_ref(); const key = name === 'seqScanCost' ? 'seq' : name === 'estimateRows' ? 'est' : 'and'; if (typeof f !== 'function') return false; return cases.every(c => { let r; try { r = f(...JSON.parse(JSON.stringify(c))); } catch (e) { return false; } return typeof r === 'number' && Math.abs(r - R[key](...c)) < 1e-6; }); }
const PQ3_planner = {
  id: 'pg-planner', title: 'The planner: costs and estimates', mins: 12, needs: 'pg-indexes',
  goal: 'compute a sequential scan cost and a row estimate yourself, and explain why stale statistics lead to bad plans.',
  cards: [
    { t: 'read', h: 'Same SQL, different plan, on a different day',
      body: 'SQL says what you want, not how to get it. For each query the [[planner]] generates candidate plans, estimates the **cost** of each, and runs the cheapest.\n\nA cost is a made-up unit anchored to reading one page sequentially (`seq_page_cost = 1.0`). A random page costs 4.0 (`random_page_cost`), a row 0.01, a condition test 0.0025. To apply these it must know **how many rows** each step produces. It estimates that from [[statistics]]: row and page counts in `pg_class`, and per-column facts in `pg_stats` gathered by `ANALYZE`.',
      points: ['cost = page reads + row processing + operator evaluations', 'The row estimate drives everything: scan type, join order, join method', 'Statistics come from ANALYZE (a sample of 30,000 rows by default), run by autovacuum', 'Wrong statistics → wrong estimates → wrong plan'],
      analogy: 'Planning a road trip with only a map: you estimate each route\'s time from distances and speed limits (statistics). If the map is old and a bridge closed, your plan looks cheapest on paper and is terrible in real life.' },
    { t: 'viz', h: 'From a WHERE clause to a plan', body: 'Query: `SELECT * FROM orders WHERE status = \'pending\'`. The planner knows 10,000 rows in 64 pages, and pg_stats for status: shipped 75%, pending 20%, refunded 5%.',
      size: [800, 270],
      nodes: {
        q: { x: 110, y: 60, label: 'status = \'pending\'', w: 190, kind: 'a' },
        st: { x: 110, y: 190, label: 'pg_stats: status', w: 190, sub: 'pending 20%', kind: 'd', state: 'off' },
        sel: { x: 360, y: 125, label: 'selectivity', w: 140, sub: '?', shape: 'pill', kind: 'b', state: 'off' },
        rows: { x: 560, y: 60, label: 'row estimate', w: 160, sub: '?', kind: 'c', state: 'off' },
        cost: { x: 560, y: 190, label: 'seq scan cost', w: 160, sub: '?', kind: 'c', state: 'off' },
        plan: { x: 730, y: 125, label: 'Plan', w: 100, sub: 'cheapest', shape: 'pill', kind: 'b', state: 'off' }
      },
      edges: [['q', 'sel'], ['st', 'sel'], ['sel', 'rows'], ['sel', 'cost'], ['rows', 'plan', { dash: true }], ['cost', 'plan', { dash: true }]],
      steps: [
        { cap: 'The condition is an equality on column status. The planner looks at the column\'s statistics.', do: [['set', 'st', { state: 'active' }]] },
        { cap: '"pending" is in the most-common-values list with frequency 0.20. So the selectivity of the condition is 0.20.', do: [['set', 'sel', { state: 'ok', sub: '0.20' }], ['send', 'st', 'sel', '0.20', 'ok']] },
        { cap: 'Rows = 10,000 × 0.20 = 2,000. That is the number you see as rows=2000 in EXPLAIN.', do: [['set', 'rows', { state: 'ok', sub: '2,000' }], ['send', 'sel', 'rows', '× 10,000', 'ok']] },
        { cap: 'Sequential scan cost: 64 pages × 1.0 + 10,000 rows × 0.01 + 10,000 filter tests × 0.0025 = 189.', do: [['set', 'cost', { state: 'ok', sub: '64 + 100 + 25 = 189' }], ['send', 'sel', 'cost', 'pages, rows', 'ok']] },
        { cap: 'The same is done for every index and join order. The cheapest total wins and becomes the plan.', do: [['set', 'plan', { state: 'ok', sub: 'Seq Scan (189)' }], ['send', 'cost', 'plan', 'lowest', 'ok']] }
      ],
      predict: { at: 3, q: 'Table orders: 64 pages, 10,000 rows, one filter condition. With seq_page_cost 1.0, cpu_tuple_cost 0.01 and cpu_operator_cost 0.0025, what is the sequential scan cost?', options: ['189: 64 + 100 + 25', '64: just the pages', '10,000: one unit per row', '2,000: the estimated matching rows'], answer: 0, why: 'Cost adds I/O (64 pages × 1.0), per-row processing (10,000 × 0.01 = 100) and the filter evaluation (10,000 × 0.0025 = 25). Without a WHERE, the last term would be 0 and the cost 164.' } },
    { t: 'quiz', q: 'A table grew from 1,000 rows to 5,000,000 rows through bulk loading, and ANALYZE has not run since. What is the most likely effect on queries?',
      options: ['The planner works from outdated statistics, so its row estimates can be badly wrong and it may pick a poor plan', 'Queries fail with an error until ANALYZE runs', 'The planner automatically runs ANALYZE before planning each query', 'Nothing: the planner counts the rows in the table each time it plans'], answer: 0,
      why: 'Planning uses stored statistics, not a fresh count. The planner does correct the table size from the file size, but per-column distributions stay old until ANALYZE (or autovacuum\'s auto-analyze) refreshes them.',
      whyNot: { 1: 'PostgreSQL still runs and plans the query. It just plans it with old information.', 2: 'The planner never runs ANALYZE. Autovacuum may do it afterwards, in the background.', 3: 'Counting rows would cost as much as the query itself. The planner uses reltuples/relpages and pg_stats.' } },
    { t: 'play', kind: 'code', h: 'Try it: be the planner',
      body: 'Write the three formulas the planner uses. The checks use the real `orders` table and its real `pg_stats` from the labs, plus edge cases such as a value the statistics have never seen.',
      size: [800, 260],
      starter: PQ3_STARTER, expose: ['seqScanCost', 'estimateRows', 'estimateAnd'],
      view: s => {
        const a = PQ3_chk(s, 'seqScanCost', PQ3_CASES.seq), b = PQ3_chk(s, 'estimateRows', PQ3_CASES.est), c = PQ3_chk(s, 'estimateAnd', PQ3_CASES.and);
        return { nodes: {
          f1: { x: 150, y: 50, label: 'seqScanCost()', w: 190, sub: '64 + 100 + 25 = 189', kind: 'c', state: a ? 'ok' : 'off' },
          f2: { x: 150, y: 130, label: 'estimateRows()', w: 190, sub: 'MCV or what is left', kind: 'c', state: b ? 'ok' : 'off' },
          f3: { x: 150, y: 210, label: 'estimateAnd()', w: 190, sub: 'sel A × sel B', kind: 'c', state: c ? 'ok' : 'off' },
          plan: { x: 560, y: 130, label: 'Planner', w: 200, sub: a && b && c ? 'you can predict EXPLAIN' : 'incomplete', shape: 'pill', kind: 'b', state: a && b && c ? 'ok' : undefined }
        }, edges: [['f1', 'plan', { dash: !a }], ['f2', 'plan', { dash: !b }], ['f3', 'plan', { dash: !c }]] };
      },
      goals: [
        { text: 'seqScanCost(pages, tuples, quals): 64 pages, 10,000 rows, 1 filter → 189', check: s => PQ3_chk(s, 'seqScanCost', PQ3_CASES.seq), solve: [PQ3_SOLVED] },
        { text: 'estimateRows: a most-common value uses its frequency (pending → 2,000); any other value shares what is left (customer 7 → 20)', check: s => PQ3_chk(s, 'estimateRows', PQ3_CASES.est), solve: [PQ3_SOLVED] },
        { text: 'estimateAnd multiplies selectivities, never returns less than 1 row (the planner assumes independent conditions)', check: s => PQ3_chk(s, 'estimateAnd', PQ3_CASES.and), solve: [PQ3_SOLVED] }
      ],
      hints: ['Cost = pages × 1.0 + tuples × 0.01 + tuples × 0.0025 × quals.', 'selectivity = st.freq[i] if the value is in st.mcv, otherwise (1 − nullFrac − sum of freq) ÷ (nDistinct − mcv.length). Rows = round(tuples × selectivity), at least 1.', 'estimateAnd: multiply all fractions, times tuples, round, and keep at least 1.'],
      done: 'You just rebuilt the core of costsize.c and selfuncs.c (simplified). Real PostgreSQL adds histograms for ranges, correlation for index scans, and join selectivity, but the idea is the same: stored statistics → row estimate → cost → cheapest plan. Independence is also why correlated columns fool the planner: country = \'de\' AND city = \'Berlin\' is multiplied as if unrelated.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** forcing the planner with `SET enable_seqscan = off` (or hints copied from other databases) when a query is slow. It hides the symptom in one session; the real cause is almost always a wrong **estimate**: stale statistics, correlated columns, or a skewed value the sample missed.\n\n**Best practice:** compare estimated and actual rows in `EXPLAIN ANALYZE` and fix the estimate. Run `ANALYZE` after bulk loads. Raise the sample for a skewed column with `ALTER TABLE t ALTER COLUMN c SET STATISTICS 500`, add `CREATE STATISTICS` for correlated columns, and on SSD storage lower `random_page_cost` to about 1.1 so index scans are priced fairly.',
      points: ['enable_* settings are for experiments, not for fixes', 'CREATE STATISTICS (dependencies) … teaches the planner that columns are related', 'default_statistics_target = 100 → ~30,000 sampled rows'] },
    { t: 'quiz', kind: 'multi', q: 'Which inputs does the planner use to estimate how many rows match WHERE status = \'pending\'?',
      options: ['pg_class.reltuples and relpages, scaled to the current table size', 'The most common values and frequencies in pg_stats for the status column', 'A count of matching rows taken right now, by scanning the table', 'The row count the same query returned the last time it ran'], answer: [0, 1],
      why: 'Planning is cheap because it relies on stored statistics: table size from pg_class and column distributions from pg_stats. It does not execute the query or remember earlier results.',
      whyNot: { 2: 'Scanning at plan time would cost as much as the query. The planner never does that.', 3: 'PostgreSQL does not keep per-query history in the planner. Each plan is made from current statistics (pg_stat_statements records runs, but the planner ignores it).' } },
    { t: 'quiz', kind: 'fill', q: 'On SSD storage, random page reads cost little more than sequential ones. A common value for random_page_cost (default 4.0) is close to:', pre: 'random_page_cost = ', post: '', answer: ['1.1', '1', '1.0', '1.2', '1.5'], placeholder: 'number',
      why: 'The default of 4.0 models spinning disks. With SSD or cached data, 1.1 to 1.5 is typical, which makes index scans and bitmap scans look as cheap as they really are.' },
    { t: 'recap', points: ['The [[planner]] picks the cheapest plan by estimated cost.', 'Seq scan cost = pages × 1.0 + rows × 0.01 + rows × 0.0025 × conditions.', 'Row estimates come from [[statistics]]: most common values, distinct counts, histograms.', 'Fix bad plans by fixing estimates (ANALYZE, statistics target, CREATE STATISTICS), not by disabling plan types.'],
      cheat: [['ANALYZE t;', 'refresh statistics for a table'], ["SELECT attname, n_distinct, most_common_vals FROM pg_stats WHERE tablename = 't';", 'what the planner knows'], ['SELECT relpages, reltuples FROM pg_class WHERE relname = \'t\';', 'table size in the planner\'s eyes'], ['ALTER TABLE t ALTER COLUMN c SET STATISTICS 500;', 'larger sample for a skewed column'], ['CREATE STATISTICS s (dependencies) ON a, b FROM t;', 'correlated columns']] }
  ]
};

/* ---------- Lesson 9: reading EXPLAIN ---------- */
const PQ3_explain = {
  id: 'pg-explain', title: 'Reading EXPLAIN ANALYZE', mins: 12, needs: 'pg-planner',
  goal: 'read a query plan top to bottom, find where the estimate and the reality differ, and fix it.',
  cards: [
    { t: 'read', h: 'The query is slow. What is it actually doing?',
      body: '`EXPLAIN` prints the plan the planner chose, without running the query. `EXPLAIN ANALYZE` **runs** it and adds what really happened: actual time, actual rows and loops for every node. (Since PostgreSQL 18 it also reports buffer usage by default.)\n\nA plan is a tree. Data flows from the indented leaves (scans) up to the root. Each node shows `cost=startup..total`, `rows` (the estimate) and `width` (bytes per row). With ANALYZE you also see `actual time=first..last`, `rows` (reality) and `loops`.\n\nThe most useful skill: compare **estimated rows** with **actual rows** at every node. A gap of 10× or more is where the plan went wrong.',
      points: ['cost is in planner units, not milliseconds; actual time is milliseconds', 'actual time and rows are per loop: multiply by loops', 'Rows Removed by Filter = work thrown away', 'EXPLAIN ANALYZE really executes INSERT/UPDATE/DELETE: wrap it in BEGIN … ROLLBACK'],
      analogy: 'A GPS route with both the predicted and the real time at every junction. The junction where "predicted 2 min, took 40 min" is the one to fix.' },
    { t: 'viz', h: 'A hash join, step by step', body: 'Orders over 990 joined to their customers. The planner estimates 90 orders and 500 customers, and chooses a hash join.',
      size: [800, 310],
      nodes: {
        j: { x: 400, y: 40, label: 'Hash Join', w: 220, sub: 'rows=90', kind: 'b', state: 'off' },
        o: { x: 190, y: 160, label: 'Seq Scan orders', w: 220, sub: 'filter total > 990', kind: 'c', state: 'off' },
        h: { x: 610, y: 130, label: 'Hash', w: 180, sub: 'build side', kind: 'd', state: 'off' },
        c: { x: 610, y: 240, label: 'Seq Scan customers', w: 220, sub: '500 rows', kind: 'c', state: 'off' }
      },
      edges: [['j', 'o'], ['j', 'h'], ['h', 'c']],
      steps: [
        { cap: 'Two inputs: orders (10,000 rows, of which about 90 pass the filter) and customers (500 rows). One of them will be hashed.', do: [['focus', 'o', 'c']] },
        { cap: 'The planner hashes customers: Seq Scan on customers feeds a Hash node that builds an in-memory table on c.id (Batches: 1 means it fit in work_mem).', do: [['set', 'c', { state: 'ok', sub: '500 rows read' }], ['set', 'h', { state: 'ok', sub: '500 rows in memory' }], ['send', 'c', 'h', '500 rows', 'ok']] },
        { cap: 'Now Seq Scan on orders reads all 10,000 rows and keeps the 90 with total > 990. "Rows Removed by Filter: 9910" is the waste.', do: [['set', 'o', { state: 'active', sub: '10,000 read · 90 kept' }]] },
        { cap: 'Each of the 90 orders probes the hash table. c.id is unique, so each probe finds at most one customer: cheap.', do: [['send', 'o', 'j', '90 probes', 'ok'], ['send', 'h', 'j', 'lookup', 'ok']] },
        { cap: 'Matches are emitted: 90 rows leave the root. Estimated 90, actual 90: the statistics were good.', do: [['set', 'j', { state: 'ok', sub: 'est 90 · actual 90' }], ['set', 'o', { state: 'ok' }]] }
      ],
      predict: { at: 1, q: 'Which input does the planner build the hash table from, and why?', options: ['customers: small, and its key is unique so every probe is cheap', 'orders: only 90 rows survive the filter, so it is the smaller input', 'The table named first in the SQL', 'Always the larger table'], answer: 0, why: 'The hash table goes on the input whose cost works out cheaper overall. Here customers (500 rows, unique key) is hashed and the 90 filtered orders probe it. Hashing the filtered orders looks smaller but its join key repeats, so probes would compare against fuller buckets. The order of tables in the SQL does not matter.' } },
    { t: 'quiz', q: 'In EXPLAIN ANALYZE a node shows: Seq Scan on events (cost=0.00..1200.00 rows=1 width=40) (actual time=0.02..95.3 rows=48000 loops=1). What does this tell you?',
      options: ['The planner estimated 1 row but 48,000 matched: its statistics or assumptions are wrong for this condition', 'The scan returned 1 row in 95 milliseconds', 'The query cost 1,200 milliseconds', 'The scan was run 48,000 times'], answer: 0,
      why: 'rows=1 inside the cost parentheses is the estimate; rows=48000 after "actual" is reality, with loops=1 meaning one execution. A gap this big usually comes from stale statistics, correlated columns or a skewed value, and it leads to bad join and scan choices upstream.',
      whyNot: { 1: 'The first rows= is the planner\'s estimate, not the result. The result is the rows= after "actual".', 2: 'Cost is a unitless planner estimate. Only "actual time" is in milliseconds.', 3: 'loops=1 means the node ran once. A node that runs 48,000 times shows loops=48000.' } },
    { t: 'cmds', list: ['EXPLAIN', 'SELECT', 'UPDATE', 'ANALYZE', 'SET', 'pg_stats'] },
    { t: 'play', kind: 'terminal', h: 'Try it: find the misestimate and fix it',
      body: 'The orders table is analysed and has an index on customer_id. Read two plans with `EXPLAIN (ANALYZE)`, then change most of the data and watch the planner\'s estimate go wrong, until `ANALYZE` repairs it.',
      size: [800, 330], prompt: 'lab=#',
      welcome: 'psql (19.0). customers (500 rows) and orders (10,000 rows) are loaded and analysed.',
      init: () => PQL_init('pg-explain'),
      cmds: PQL_cmds(),
      try: ["EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = 'pending';", 'EXPLAIN SELECT * FROM orders WHERE id = 42;', 'SET enable_hashjoin = off;', "SELECT attname, n_distinct FROM pg_stats WHERE tablename = 'orders';"],
      view: s => PQ3_planView(s),
      goals: [
        { text: 'Run EXPLAIN (ANALYZE) on status = \'pending\' and compare the estimate with the actual rows (both 2,000)', check: s => PQL_sawOk(s, /^EXPLAIN \(ANALYZE\) SELECT \* FROM orders WHERE status/, /rows=2000 width=\d+\) \(actual time=[\d.]+\.\.[\d.]+ rows=2000\.00/),
          solve: ["EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = 'pending';"] },
        { text: 'Join orders to customers for total > 990 and find the Hash Join and the table it hashes', check: s => PQL_sawOk(s, /JOIN customers/, /Hash Join[\s\S]*Seq Scan on orders[\s\S]*->  Hash\b[\s\S]*Seq Scan on customers/),
          solve: ['EXPLAIN (ANALYZE) SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.total > 990;'] },
        { text: 'UPDATE most orders to pending, see the estimate go wrong, run ANALYZE and see it correct itself', check: s => PQL_ran(s, /^ANALYZE orders/) && PQL_saw(s, /rows=3812 width=\d+\) \(actual time=[\d.]+\.\.[\d.]+ rows=9200\.00/) && PQL_saw(s, /rows=9200 width=\d+\) \(actual time=[\d.]+\.\.[\d.]+ rows=9200\.00/),
          solve: ["UPDATE orders SET status = 'pending' WHERE total < 900;", "EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = 'pending';", 'ANALYZE orders;', "EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = 'pending';"] }
      ],
      hints: ['EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = \'pending\'; The first rows= is the estimate, the one after "actual" is the truth.', 'EXPLAIN (ANALYZE) SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.total > 990;', 'Run UPDATE orders SET status = \'pending\' WHERE total < 900; then the same EXPLAIN. The estimate (about 3,800) is far from 9,200. Then ANALYZE orders; and explain again.'],
      done: 'The statistics said "20% pending", so after the UPDATE the planner still believed that, and only partly corrected it from the larger table size. ANALYZE re-sampled the column and the estimate became exact. In a bigger query that gap would have chosen the wrong join method and order.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** reading only the top line (`Execution Time`), comparing `cost` with milliseconds, or running `EXPLAIN ANALYZE` on an `UPDATE` or `DELETE` in production: it really runs it, and commits. Another trap: the time shown on a node inside a nested loop is **per loop**, so `actual time=0.05 loops=20000` is a full second.\n\n**Best practice:** wrap writes in `BEGIN; EXPLAIN ANALYZE …; ROLLBACK;`. Find the node with the largest gap between estimated and actual rows, or the largest `actual time × loops`. Look at `Rows Removed by Filter` (a missing index) and, with `BUFFERS`, `shared read` (disk) against `shared hit` (cache). Fix the cause, then re-run and compare.',
      points: ['Slow = big (actual time × loops), or big estimate error', 'Rows Removed by Filter: 9910 → index candidate', 'BUFFERS: hit = cache, read = disk'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about EXPLAIN ANALYZE are true?',
      options: ['It executes the statement, so an UPDATE really changes data unless you roll back', 'actual time is in milliseconds, and cost is in the planner\'s own units', 'For a node with loops=1000, the shown actual time and rows are averages per loop', 'It estimates the plan only and never reads the table'], answer: [0, 1, 2],
      why: 'ANALYZE means "analyse by running". Costs are abstract units, times are real milliseconds, and per-node figures are per loop, so multiply by loops to get the total.',
      whyNot: { 3: 'That describes plain EXPLAIN (without ANALYZE), which only plans.' } },
    { t: 'quiz', kind: 'order', q: 'Order a sensible way to investigate a slow query.',
      items: ['Run EXPLAIN (ANALYZE, BUFFERS) on the query, inside a transaction you roll back if it writes', 'Find the node with the biggest gap between estimated and actual rows, or the most time', 'Fix the cause: ANALYZE, an index, a rewritten condition, or better statistics', 'Run EXPLAIN (ANALYZE) again and compare the plan and the time'],
      why: 'Measure, locate, change one thing, measure again. Changing several things at once, or skipping the second measurement, makes it impossible to know what helped.' },
    { t: 'recap', points: ['EXPLAIN shows the plan; EXPLAIN ANALYZE also runs it and shows the actual rows, time and loops.', 'Plans execute from the indented leaves up; per-node time is per loop.', 'Compare estimated and actual rows: a 10× gap is the bug.', 'Fix estimates with ANALYZE and better statistics before touching plan settings.'],
      cheat: [['EXPLAIN SELECT …;', 'plan only'], ['EXPLAIN (ANALYZE, BUFFERS) SELECT …;', 'run it, with cache hits and disk reads'], ['BEGIN; EXPLAIN ANALYZE UPDATE …; ROLLBACK;', 'measure a write safely'], ['ANALYZE t;', 'refresh statistics'], ['SET enable_seqscan = off;', 'experiment only, never a fix']] }
  ]
};

const PQ3 = { title: 'Finding rows fast', desc: 'Stage 3. How indexes work, how the planner estimates cost from statistics, and how to read EXPLAIN ANALYZE.', lessons: [PQ3_indexes, PQ3_planner, PQ3_explain] };

;
// Module 4: running it. Locks and deadlocks; connection pooling; watching a production server.
// Every top-level name starts with PQ4_.

/* ---------- Lesson 10: locks ---------- */
function PQ4_lockView(s) {
  const T = s.tables.accounts;
  if (!T) return { nodes: { none: { x: 400, y: 100, label: 'No table yet', w: 240, kind: 'n', state: 'off' } }, edges: [] };
  const other = s.sess[2], idleTx = !!(other && other.xact && !other.dead);
  const mine = s.sess[1], inTx = !!(mine && mine.xact);
  const nodes = {
    me: { x: 120, y: 60, label: 'You (pid ' + mine.pid + ')', w: 190, sub: inTx ? 'in a transaction' : 'idle', shape: 'pill', kind: 'a', state: mine.state === 'idle in transaction (aborted)' ? 'bad' : undefined },
    other: { x: 120, y: 190, label: other ? 'Other session' + (other.dead ? ' (ended)' : '') : 'No other session', w: 190, sub: idleTx ? 'idle in transaction' : other ? 'gone' : '', shape: 'pill', kind: 'b', state: idleTx ? 'warn' : 'off' },
    r1: { x: 470, y: 60, label: 'accounts id 1', w: 190, sub: idleTx ? 'row locked by ' + other.pid : 'unlocked', kind: 'c', state: idleTx ? 'warn' : 'ok' },
    r2: { x: 470, y: 190, label: 'accounts id 2', w: 190, sub: 'unlocked', kind: 'c', state: 'ok' }
  };
  return { nodes, edges: [['other', 'r1', { tone: idleTx ? 'warn' : undefined, dash: !idleTx }], ['me', 'r1', { dash: true }], ['me', 'r2', { dash: true }]], vars: { 'lock_timeout': PQS_setting(s, mine, 'lock_timeout') } };
}
const PQ4_locks = {
  id: 'pg-locks', title: 'Locks, waits and deadlocks', mins: 12, needs: 'pg-isolation',
  goal: 'find out who is blocking whom, fail fast instead of piling up, and avoid deadlocks.',
  cards: [
    { t: 'read', h: 'The deploy hangs. CPU is idle. Everything is waiting.',
      body: 'MVCC lets readers and writers coexist, but two writers of the same row must take turns. An `UPDATE` or `DELETE` takes a **row lock** on each row it changes: the first transaction to touch a row keeps it until `COMMIT` or `ROLLBACK`, and a second writer simply waits.\n\nThe bigger danger is the **table lock**. Every statement takes one: `SELECT` takes `ACCESS SHARE`, writes take `ROW EXCLUSIVE`, and schema changes such as `ALTER TABLE` often need `ACCESS EXCLUSIVE`, which conflicts with everything, even `SELECT`. And locks are granted in queue order: one waiting `ALTER TABLE` makes every later query wait behind it.',
      points: ['Row locks: UPDATE/DELETE/SELECT … FOR UPDATE; held to the end of the transaction', 'Table locks: eight modes; ACCESS EXCLUSIVE blocks even plain SELECT', 'Waiters queue: a waiting ALTER TABLE blocks the queries behind it', 'Deadlock: A waits for B and B waits for A; Postgres cancels one after deadlock_timeout (1 s)'],
      analogy: 'A restaurant kitchen with one chef at a time per pan. A cook who wants the whole stove (ACCESS EXCLUSIVE) waits for everyone to finish, and meanwhile nobody new may start, even those who only want a corner.' },
    { t: 'viz', h: 'One migration stops the whole app', body: 'Session A runs a long report (ACCESS SHARE on `orders`). A deploy runs `ALTER TABLE orders ADD COLUMN …` (ACCESS EXCLUSIVE). The app then sends ordinary SELECTs.',
      size: [800, 280],
      nodes: {
        a: { x: 110, y: 60, label: 'A: long report', w: 190, sub: 'not started', kind: 'a', state: 'off' },
        b: { x: 110, y: 140, label: 'B: ALTER TABLE', w: 190, sub: 'not started', kind: 'b', state: 'off' },
        c: { x: 110, y: 220, label: 'C: app SELECT', w: 190, sub: 'not started', kind: 'a', state: 'off' },
        t: { x: 560, y: 140, label: 'table orders', w: 190, sub: 'no locks', shape: 'db', kind: 'c' },
        q: { x: 560, y: 235, label: 'lock queue', w: 220, sub: 'empty', shape: 'pill', kind: 'd', state: 'off' }
      },
      edges: [['a', 't', { dash: true }], ['b', 't', { dash: true }], ['c', 't', { dash: true }]],
      steps: [
        { cap: 'A starts a long transaction and reads orders. It holds ACCESS SHARE until it commits, which may be minutes.', do: [['set', 'a', { state: 'ok', sub: 'ACCESS SHARE held' }], ['set', 't', { sub: 'A: ACCESS SHARE' }], ['send', 'a', 't', 'SELECT', 'ok']] },
        { cap: 'B (the deploy) asks for ACCESS EXCLUSIVE. That conflicts with A\'s lock, so B must wait in the lock queue.', do: [['set', 'b', { state: 'warn', sub: 'waiting for A' }], ['set', 'q', { state: 'warn', sub: 'B (exclusive)' }], ['send', 'b', 'q', 'ACCESS EXCLUSIVE', 'warn']] },
        { cap: 'C is an ordinary SELECT from the app. ACCESS SHARE would be compatible with A\'s lock, so it could run.', do: [['set', 'c', { state: 'active', sub: 'wants ACCESS SHARE' }], ['send', 'c', 't', 'SELECT?', 'ok']] },
        { cap: 'But B is already queued, and C conflicts with B. Locks are granted in order, so C waits behind B, and so does every new query.', do: [['set', 'c', { state: 'bad', sub: 'blocked behind B' }], ['set', 'q', { sub: 'B, then C, C, C …' }], ['send', 'c', 'q', 'queued', 'bad']] },
        { cap: 'The app stalls although only A is actually running. The fix: SET lock_timeout before DDL, so B gives up quickly and the queue drains.', do: [['set', 'b', { state: 'bad', sub: 'lock_timeout → cancelled' }], ['set', 'c', { state: 'ok', sub: 'runs' }], ['set', 'q', { sub: 'empty' }]] }
      ],
      predict: { at: 3, q: 'A holds ACCESS SHARE. B waits for ACCESS EXCLUSIVE. Now C asks for ACCESS SHARE, which does not conflict with A\'s lock. What happens to C?', options: ['C waits in the queue behind B', 'C runs immediately: it is compatible with A', 'C is rejected with an error', 'B is cancelled so that C can run'], answer: 0, why: 'A lock request is compared with the locks already held and with the requests waiting before it. C conflicts with B\'s pending ACCESS EXCLUSIVE request, so it queues. This is why a single blocked migration can take down an application.' } },
    { t: 'quiz', q: 'Session A has an open transaction that has read table t. Session B runs ALTER TABLE t ADD COLUMN note text, which needs ACCESS EXCLUSIVE, and waits. Session C then runs a plain SELECT on t. What happens to C?',
      options: ['C waits behind B until B gets and releases its lock', 'C runs at once, because SELECT does not conflict with the lock A holds', 'C fails with a deadlock error', 'C runs, and B is cancelled automatically'], answer: 0,
      why: 'C is compatible with A\'s lock but not with B\'s pending request, and the queue is ordered. So C waits until B has acquired and released its lock, which in turn waits for A to finish.',
      whyNot: { 1: 'That would let a steady stream of readers starve B forever, so PostgreSQL queues new requests behind a waiting conflicting request.', 2: 'There is no cycle here: C waits for B, B waits for A, and A waits for nobody. A deadlock needs a cycle.', 3: 'Nothing is cancelled automatically unless lock_timeout, statement_timeout or deadlock detection fires.' } },
    { t: 'cmds', list: ['SET', 'UPDATE', 'SELECT', 'FOR UPDATE', 'pg_stat_activity', 'pg_backend_pid()', 'pg_terminate_backend()'] },
    { t: 'play', kind: 'terminal', h: 'Try it: get unblocked',
      body: 'Another application connection started a transaction, updated ada\'s row (id 1) and went quiet without committing. You must update the same row. Find a way that does not hang forever.',
      size: [800, 300], prompt: 'lab=#',
      welcome: 'psql (19.0). Table accounts has two rows. A second connection is idle in a transaction and holds a row lock on id 1.',
      init: () => PQL_init('pg-locks'),
      cmds: PQL_cmds(),
      try: ['UPDATE accounts SET balance = 0 WHERE id = 1;', "SET lock_timeout = '2s';", 'SELECT * FROM accounts WHERE id = 1 FOR UPDATE NOWAIT;', 'SELECT * FROM accounts FOR UPDATE SKIP LOCKED;', "SELECT pid, state, wait_event_type FROM pg_stat_activity WHERE backend_type = 'client backend' AND pid <> pg_backend_pid();"],
      view: PQ4_lockView,
      goals: [
        { text: 'Set lock_timeout to 2 s and try the UPDATE: it fails instead of hanging', check: s => PQL_ran(s, /^SET lock_timeout/i) && PQL_saw(s, /canceling statement due to lock timeout/),
          solve: ["SET lock_timeout = '2s';", 'UPDATE accounts SET balance = 0 WHERE id = 1;'] },
        { text: 'Read around the lock: FOR UPDATE NOWAIT errors at once, and SKIP LOCKED returns only the unlocked row', check: s => PQL_saw(s, /could not obtain lock on row in relation "accounts"/) && PQL_sawOk(s, /SKIP LOCKED/, /bob/) && !PQL_sawOk(s, /SKIP LOCKED/, /ada/),
          solve: ['SELECT * FROM accounts WHERE id = 1 FOR UPDATE NOWAIT;', 'SELECT * FROM accounts FOR UPDATE SKIP LOCKED;'] },
        { text: 'Find the idle-in-transaction session in pg_stat_activity, terminate it, and update the row', check: s => PQL_ran(s, /pg_terminate_backend/) && PQL_sawOk(s, /^UPDATE accounts SET balance = 0/i, /^UPDATE 1/m),
          solve: ["SELECT pid, state, wait_event_type FROM pg_stat_activity WHERE backend_type = 'client backend' AND pid <> pg_backend_pid();", "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle in transaction';", 'UPDATE accounts SET balance = 0 WHERE id = 1;'] }
      ],
      hints: ['SET lock_timeout = \'2s\'; then the UPDATE. After two seconds it fails with "canceling statement due to lock timeout".', 'SELECT … FOR UPDATE NOWAIT fails immediately; FOR UPDATE SKIP LOCKED silently leaves locked rows out. Job queues use SKIP LOCKED.', 'In pg_stat_activity look for state = \'idle in transaction\'. pg_terminate_backend(pid) ends that connection, which rolls back its transaction and releases the row lock.'],
      done: 'You failed fast, read around the lock, and removed the real cause: a forgotten transaction. In production, find out why it was left open before you terminate it, and set idle_in_transaction_session_timeout so it cannot happen again.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** running DDL on a busy table with default settings, and holding a transaction open across slow work (an HTTP call, a user prompt). Both build long lock queues. Another classic: two code paths updating the same rows in opposite order deadlock under load (`ERROR: deadlock detected`, SQLSTATE `40P01`).\n\n**Best practice:** before a migration run `SET lock_timeout = \'2s\'` and retry on failure. Keep transactions short, touch rows in a consistent order, and use `FOR UPDATE SKIP LOCKED` for job queues. When stuck, find the head of the chain with `pg_stat_activity` (`wait_event_type = \'Lock\'`) and `pg_blocking_pids(pid)`.',
      points: ['pg_blocking_pids(pid) lists the sessions a waiting session is stuck behind', 'log_lock_waits = on logs any wait longer than deadlock_timeout', 'Deadlock error 40P01: retry the transaction'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about locking in PostgreSQL are true?',
      options: ['A plain SELECT does not wait for row locks held by UPDATE statements', 'A row lock taken by UPDATE is held until the transaction commits or rolls back', 'After a deadlock is detected, PostgreSQL cancels one of the transactions involved', 'An UPDATE locks the whole table against all other readers and writers'], answer: [0, 1, 2],
      why: 'MVCC readers do not take row locks, so they never wait for writers. Row locks last to the end of the transaction. On a deadlock one victim gets error 40P01 and the others continue.',
      whyNot: { 3: 'UPDATE takes ROW EXCLUSIVE on the table, which does not conflict with other readers and writers of other rows. Only the changed rows are locked.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the setting that makes a statement give up when it cannot get a lock within the time, so a migration does not queue every other query behind it.', pre: 'SET ', post: " = '2s';", answer: ['lock_timeout'], placeholder: 'setting',
      why: 'lock_timeout aborts a statement that waits longer than the limit for a lock. statement_timeout limits total run time, and idle_in_transaction_session_timeout ends idle transactions.' },
    { t: 'recap', points: ['Row locks serialise writers of one row; readers never wait.', '[[lock|Table locks]] queue in order: a waiting ACCESS EXCLUSIVE blocks everything behind it.', 'SET lock_timeout before DDL; keep transactions short.', 'Deadlocks are cancelled by PostgreSQL (40P01): retry, and lock in a consistent order.'],
      cheat: [["SET lock_timeout = '2s';", 'give up instead of queueing'], ['SELECT … FOR UPDATE NOWAIT;', 'error instead of waiting'], ['SELECT … FOR UPDATE SKIP LOCKED;', 'job-queue pattern'], ['SELECT pid, pg_blocking_pids(pid) FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid)) > 0;', 'who blocks whom'], ['SELECT pg_terminate_backend(pid);', 'end a session (last resort)']] }
  ]
};

/* ---------- Lesson 11: connection pooling (controls) ---------- */
// A deliberately simple model. Assumptions are shown: each backend process costs about 10 MB, throughput peaks near 3 active queries per CPU core.
const PQ4_MODES = ['Direct connections', 'Pool inside the app', 'PgBouncer, transaction mode'];
function PQ4_pool(v) {
  const sweet = v.cores * 3, maxConn = 100;
  let backends, refused = false, note;
  if (v.mode === PQ4_MODES[0]) { backends = Math.min(v.clients, maxConn); refused = v.clients > maxConn; note = refused ? 'too many clients: ' + (v.clients - maxConn) + ' refused' : 'every client holds a backend'; }
  else { backends = Math.min(v.pool, v.clients); note = v.clients > v.pool ? (v.clients - v.pool) + ' clients wait for a free connection' : 'pool not exhausted'; }
  const active = Math.min(backends, v.clients), over = Math.max(0, active - sweet);
  const rel = Math.round(100 * (active <= sweet ? active / sweet : Math.max(0.35, 1 - 0.004 * over)));
  return { backends, refused, rel, mem: backends * 10, note, sweet };
}
const PQ4_pooling = {
  id: 'pg-pooling', title: 'Connection pooling', mins: 11, needs: 'pg-locks',
  goal: 'size a connection pool, and explain what PgBouncer\'s transaction mode gives you and takes away.',
  cards: [
    { t: 'read', h: 'Traffic doubled. The database fell over at 100 connections.',
      body: 'PostgreSQL gives every client connection its own operating-system **process** (a backend), with its own memory, and `max_connections` (default 100) caps them. Hundreds of mostly idle connections waste memory, and thousands of active ones make the CPUs spend their time switching instead of working: throughput **drops** past a point.\n\nA [[connection pool]] sits between the application and the database and shares a small number of real connections between many clients. [[PgBouncer]] is the usual one: in **transaction mode** a server connection is lent to a client only for the length of one transaction.',
      points: ['One backend process per connection; max_connections = 100 by default', 'More active connections than about 2 to 4 per CPU core makes things slower', 'Pooling = many clients, few server connections', 'PgBouncer pool modes: session, transaction (most used), statement'],
      analogy: 'A restaurant with 8 cooks. Letting 500 customers walk into the kitchen makes everything slower. A host seats them and passes orders to the cooks one at a time.' },
    { t: 'viz', h: 'Many clients, few connections', body: 'An application opens 400 client connections. With PgBouncer in transaction mode, the database sees only 20.',
      size: [800, 280],
      nodes: {
        apps: { x: 100, y: 140, label: '400 clients', w: 150, sub: 'app instances', kind: 'a' },
        pb: { x: 400, y: 140, label: 'PgBouncer', w: 170, sub: 'transaction mode', shape: 'pill', kind: 'b' },
        pg: { x: 690, y: 140, label: 'PostgreSQL', w: 160, sub: '0 backends', shape: 'db', kind: 'c' }
      },
      edges: [['apps', 'pb'], ['pb', 'pg']], vars: { 'server connections': 0 },
      steps: [
        { cap: 'Every client connects to PgBouncer, not to Postgres. PgBouncer holds the 400 cheap client connections.', do: [['send', 'apps', 'pb', '400 connects', 'ok'], ['set', 'pb', { sub: '400 clients', state: 'ok' }]] },
        { cap: 'Client 17 sends BEGIN … UPDATE …. PgBouncer borrows one of its 20 server connections for it.', do: [['send', 'pb', 'pg', 'BEGIN … UPDATE', 'ok'], ['set', 'pg', { sub: '1 backend busy', state: 'active' }], ['var', 'server connections', 1]] },
        { cap: 'At COMMIT, the server connection goes straight back to the pool. Client 17 stays connected but holds nothing.', do: [['send', 'pg', 'pb', 'COMMIT', 'ok'], ['set', 'pg', { sub: 'idle' }]] },
        { cap: 'At peak, 20 transactions run at once and 380 clients wait their turn for a free server connection, usually milliseconds.', do: [['set', 'pg', { sub: '20 backends busy', state: 'ok' }], ['set', 'pb', { sub: '20 running · 380 waiting' }], ['var', 'server connections', 20]] },
        { cap: 'The catch: session state does not follow the client. SET, session advisory locks, LISTEN and temporary tables break in transaction mode.', do: [['set', 'pb', { state: 'warn', sub: 'no session state' }], ['focus', 'pb']] }
      ],
      predict: { at: 3, q: 'Up to 400 clients are connected, and the pool has 20 server connections. How many backends does PostgreSQL run?', options: ['At most 20 (plus a few of its own)', '400, one per client', '1, shared by everyone', '20 per client'], answer: 0, why: 'The point of the pool is that the database sees only the pool\'s server connections, however many clients connect to the pooler. Each server connection is one backend process.' } },
    { t: 'quiz', q: 'Which statement about connections in PostgreSQL is correct?',
      options: ['Each client connection is served by its own backend process', 'All client connections share a single worker thread', 'A connection uses no memory while it is idle', 'max_connections only limits connections that are running a query'], answer: 0,
      why: 'PostgreSQL forks one backend process per connection (it is process-per-connection, not thread-per-connection), which is why connection counts matter and why poolers are common.',
      whyNot: { 1: 'There is no shared worker thread; every connection has its own process.', 2: 'An idle backend still holds its process, caches and catalog memory (roughly several MB).', 3: 'max_connections counts every open connection, idle or not.' } },
    { t: 'play', kind: 'controls', h: 'Try it: survive the traffic spike',
      body: 'A model of one database server (default max_connections = 100; each backend costs about 10 MB; throughput peaks near 3 active queries per CPU core). Pick how clients connect, then break it with a traffic spike.',
      size: [800, 270],
      init: () => ({ v: { mode: PQ4_MODES[0], clients: 80, cores: 8, pool: 20 }, sawRefused: false, sawPooled: false, sawOver: false }),
      controls: [
        { id: 'mode', type: 'select', label: 'How clients connect', options: PQ4_MODES },
        { id: 'clients', type: 'range', label: 'Client connections', min: 20, max: 2000, step: 20, value: 80 },
        { id: 'cores', type: 'range', label: 'CPU cores', min: 4, max: 32, step: 4, value: 8 },
        { id: 'pool', type: 'range', label: 'Pool size (server connections)', min: 5, max: 200, step: 5, value: 20 },
        { id: 'spike', type: 'button', label: 'Traffic spike ×5', tone: 'bad', run(s) { s.v.clients = Math.min(2000, s.v.clients * 5); PQ4_seen(s); } }
      ],
      update(s) { PQ4_seen(s); },
      readout: s => { const r = PQ4_pool(s.v); return [['PostgreSQL backends', r.backends + (r.refused ? ' (full: new clients get "too many clients")' : '')], ['Backend memory', '~' + r.mem + ' MB'], ['Relative throughput', r.rel + '% of the peak'], ['Clients', r.note], ['Sweet spot', 'about ' + r.sweet + ' active connections']]; },
      view: s => {
        const r = PQ4_pool(s.v), pooled = s.v.mode !== PQ4_MODES[0];
        return { nodes: {
          apps: { x: 100, y: 130, label: s.v.clients + ' clients', w: 150, kind: 'a', state: r.refused ? 'bad' : undefined },
          pb: { x: 390, y: 130, label: pooled ? (s.v.mode === PQ4_MODES[1] ? 'App pool' : 'PgBouncer') : 'no pool', w: 160, sub: pooled ? s.v.pool + ' server conns' : 'direct', shape: 'pill', kind: 'b', state: pooled ? 'ok' : 'off' },
          pg: { x: 680, y: 130, label: 'PostgreSQL', w: 170, sub: r.backends + ' backends · ' + r.rel + '%', shape: 'db', kind: 'c', state: r.refused ? 'bad' : r.rel < 70 ? 'warn' : 'ok' }
        }, edges: [['apps', 'pb', { dash: !pooled }], ['pb', 'pg']] };
      },
      goals: [
        { text: 'Direct connections, 500 clients: Postgres runs out of connections and refuses clients', check: s => s.sawRefused, solve: [{ mode: PQ4_MODES[0], clients: 500 }] },
        { text: 'Put PgBouncer (transaction mode) in front, with the same 500 clients: nothing is refused, 20 backends serve everyone', check: s => s.sawPooled, solve: [{ mode: PQ4_MODES[2], pool: 20 }] },
        { text: 'Make the pool far too big (150) on 8 cores: more connections, less throughput', check: s => s.sawOver, solve: [{ pool: 150 }] }
      ],
      hints: ['Move "Client connections" to 500 with "Direct connections" selected, or press the traffic spike twice from 80.', 'Choose "PgBouncer, transaction mode" and keep the pool at 20.', 'Set the pool size to 150 with 8 cores: past about 24 active connections, throughput falls.'],
      done: 'Direct connections hit the max_connections wall; a pool of about 2 to 4 server connections per core served everybody; an oversized pool brought the contention back. Size pools from CPU cores and query time, not from the number of clients.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** raising `max_connections` to 2000 to stop "too many clients", or giving each of 20 app instances a pool of 50 (1000 backends). Memory and scheduling costs grow, and a spike still makes everything slower.\n\n**Best practice:** keep `max_connections` modest, put PgBouncer in transaction mode between apps and database, and size the server pool from cores (2 to 4 per core). In transaction mode use `SET LOCAL`, not `SET`; no session advisory locks; no `LISTEN` (use a direct connection). PgBouncer 1.21 and later can also handle protocol-level prepared statements there, with `max_prepared_statements`.',
      points: ['SET LOCAL lasts for one transaction, so it is pool-safe', 'LISTEN/NOTIFY and session advisory locks need session mode or a direct connection', 'Total server connections = pools × instances: add them up'] },
    { t: 'quiz', kind: 'multi', q: 'With PgBouncer in transaction mode, which of these do NOT work reliably, because the server connection changes between transactions?',
      options: ['SET search_path = app; at the start of a session (without LOCAL)', 'LISTEN on a channel to receive notifications', 'A session-level advisory lock (pg_advisory_lock) held across transactions', 'BEGIN; UPDATE …; COMMIT; as one normal transaction'], answer: [0, 1, 2],
      why: 'Session state lives in the server connection, and in transaction mode the client gets a different one for each transaction. A normal transaction uses a single server connection from BEGIN to COMMIT, so it works exactly as usual.',
      whyNot: { 3: 'A transaction keeps its server connection until COMMIT or ROLLBACK, which is precisely the guarantee transaction pooling is built on.' } },
    { t: 'quiz', kind: 'fill', q: 'What is the default value of max_connections in PostgreSQL?', pre: 'max_connections = ', post: '', answer: ['100'], placeholder: 'number',
      why: 'The default is 100 (SHOW max_connections;). It is a restart-required setting, and each connection costs a backend process.' },
    { t: 'recap', points: ['Each connection is a backend [[process]]; throughput peaks near 2 to 4 active queries per core.', 'A [[connection pool]] shares few server connections between many clients.', 'PgBouncer transaction mode lends a connection per transaction: no session state.', 'Size by cores, not by clients; use SET LOCAL.'],
      cheat: [['SHOW max_connections;', 'default 100'], ['SELECT count(*) FROM pg_stat_activity;', 'connections now'], ['SELECT state, count(*) FROM pg_stat_activity GROUP BY state;', 'active vs idle'], ['SET LOCAL statement_timeout = \'5s\';', 'pool-safe setting'], ['SHOW POOLS;  (PgBouncer admin console)', 'clients waiting vs servers']] }
  ]
};
function PQ4_seen(s) {
  const r = PQ4_pool(s.v);
  if (s.v.mode === PQ4_MODES[0] && r.refused) s.sawRefused = true;
  if (s.v.mode === PQ4_MODES[2] && s.v.clients >= 500 && !r.refused && r.backends <= 20) s.sawPooled = true;
  if (s.v.mode !== PQ4_MODES[0] && s.v.pool >= 150 && s.v.clients >= 500 && s.v.cores === 8 && r.rel < 60) s.sawOver = true;
}

/* ---------- Lesson 12: operating it ---------- */
function PQ4_opsView(s) {
  const sess = Object.values(s.sess || {}).filter(x => !x.dead).length, stm = Object.keys(s.stmts || {}).length, T = s.tables.orders;
  return { nodes: {
    act: { x: 130, y: 60, label: 'pg_stat_activity', w: 200, sub: sess + ' session' + (sess === 1 ? '' : 's') + ', right now', kind: 'a', state: 'ok' },
    stm: { x: 130, y: 150, label: 'pg_stat_statements', w: 200, sub: stm + ' normalised statement' + (stm === 1 ? '' : 's'), kind: 'c', state: stm ? 'ok' : 'off' },
    tab: { x: 440, y: 60, label: 'pg_stat_user_tables', w: 200, sub: T ? 'orders: seq ' + (T.cnt.seqScans || 0) + ' · idx ' + (T.cnt.idxScans || 0) : '–', kind: 'd', state: T ? 'ok' : 'off' },
    rep: { x: 440, y: 150, label: 'pg_stat_replication', w: 200, sub: (s.replicas || []).length + ' standbys attached', kind: 'b', state: (s.replicas || []).length ? 'ok' : 'off' },
    wal: { x: 690, y: 105, label: 'WAL position', w: 150, sub: 'wal_level ' + PQS_setting(s, s.sess[1], 'wal_level'), kind: 'n' }
  }, edges: [['act', 'tab', { dash: true }], ['stm', 'tab', { dash: true }], ['tab', 'wal', { dash: true }], ['rep', 'wal', { dash: true }]] };
}
const PQ4_ops = {
  id: 'pg-ops', title: 'Watching a production server', mins: 12, needs: 'pg-explain',
  goal: 'find the sessions, queries and tables that hurt, and read the basics of replication.',
  cards: [
    { t: 'read', h: 'Production is slow. Where do you look?',
      body: 'PostgreSQL publishes what it knows about itself as views. Four answer most questions. `pg_stat_activity`: what is every connection doing **right now**, and is it waiting? `pg_stat_statements`: which statements cost the most **over time**, with constants replaced by `$1`, `$2`. `pg_stat_user_tables` and `pg_stat_user_indexes`: which tables are scanned sequentially, have dead tuples, or have indexes nobody uses. And `pg_locks` for who blocks whom.\n\nFor a second server, the same [[WAL]] stream that gives crash recovery feeds a standby: [[streaming replication]]. `pg_stat_replication` on the primary shows each standby and how far behind it is.',
      points: ['pg_stat_activity = now; pg_stat_statements = history (needs shared_preload_libraries + CREATE EXTENSION)', 'pg_stat_user_tables: seq_scan, idx_scan, n_dead_tup', 'Standby = replays the primary\'s WAL; lag = sent_lsn − replay_lsn', 'A replication slot keeps WAL for a standby: an abandoned slot fills the disk'],
      analogy: 'A car dashboard plus the service history. The dashboard (pg_stat_activity) shows what is happening this second; the service log (pg_stat_statements) shows which trips cost the most fuel.' },
    { t: 'viz', h: 'From symptom to fix', body: 'Users report that "the site is slow". Follow the path an engineer takes with the statistics views.',
      size: [800, 270],
      nodes: {
        sym: { x: 90, y: 135, label: 'Symptom', w: 120, sub: 'slow pages', shape: 'pill', kind: 'n' },
        act: { x: 270, y: 60, label: 'pg_stat_activity', w: 190, sub: 'not looked at yet', kind: 'a', state: 'off' },
        stm: { x: 270, y: 210, label: 'pg_stat_statements', w: 190, sub: 'not looked at yet', kind: 'c', state: 'off' },
        why: { x: 520, y: 135, label: 'EXPLAIN (ANALYZE)', w: 180, sub: 'why is it slow?', kind: 'b', state: 'off' },
        fix: { x: 710, y: 135, label: 'Fix', w: 130, sub: 'index or query', shape: 'pill', kind: 'd', state: 'off' }
      },
      edges: [['sym', 'act'], ['sym', 'stm'], ['act', 'why', { dash: true }], ['stm', 'why', { dash: true }], ['why', 'fix', { dash: true }]],
      steps: [
        { cap: 'Is something slow right now, or has it always been? pg_stat_activity shows each session\'s state, wait event and query.', do: [['set', 'act', { state: 'active', sub: '38 active · 1 idle in transaction' }]] },
        { cap: 'Many sessions waiting with wait_event_type = Lock means one blocker; many active ones means load. Either way, you now have query texts.', do: [['set', 'act', { state: 'ok' }], ['send', 'act', 'why', 'suspect query', 'ok']] },
        { cap: 'For "always slow" look at history: pg_stat_statements totals time per normalised query. One statement owns 60% of total_exec_time.', do: [['set', 'stm', { state: 'active', sub: 'top: WHERE customer_id = $1' }]] },
        { cap: 'EXPLAIN (ANALYZE) on that query shows a sequential scan removing 99.9% of the rows: a missing index.', do: [['set', 'stm', { state: 'ok' }], ['send', 'stm', 'why', 'worst query', 'ok'], ['set', 'why', { state: 'active', sub: 'Seq Scan, 99.9% removed' }]] },
        { cap: 'CREATE INDEX CONCURRENTLY fixes it without blocking writes. Compare the statement\'s mean time before and after.', do: [['set', 'why', { state: 'ok' }], ['set', 'fix', { state: 'ok', sub: 'index added' }], ['send', 'why', 'fix', 'index', 'ok']] }
      ],
      predict: { at: 1, q: 'In pg_stat_activity, 40 sessions show wait_event_type = Lock and none is using CPU. What is the most likely situation?', options: ['One session holds a lock the others wait for: find and fix the blocker', 'The server has run out of CPU', 'The disk is slow', 'Autovacuum is running'], answer: 0, why: 'Waiting on a Lock (not CPU, IO or LWLock) means sessions are queued behind a lock. The head of the chain is the session that does not wait but is blocking others: find it with pg_blocking_pids().' } },
    { t: 'quiz', q: 'You need to find which queries consumed the most total time over the last day. Which view do you use?',
      options: ['pg_stat_statements, ordered by total_exec_time', 'pg_stat_activity, which lists the queries running now', 'pg_locks, which lists current lock holders', 'pg_stat_replication, which lists standby servers'], answer: 0,
      why: 'pg_stat_statements accumulates calls, time and rows per normalised statement since the last reset. It needs the extension to be loaded (shared_preload_libraries) and created in the database.',
      whyNot: { 1: 'pg_stat_activity is a snapshot of right now. A query that finished a second ago is gone.', 2: 'pg_locks describes locks at this moment, not history.', 3: 'pg_stat_replication is about standbys and their replication lag.' } },
    { t: 'cmds', list: ['SELECT', 'pg_stat_statements', 'pg_stat_activity', 'count()', 'pg_stat_user_tables', 'pg_stat_replication', 'pg_replication_slots', 'SHOW', 'left()'] },
    { t: 'play', kind: 'terminal', h: 'Try it: triage a quiet server',
      body: 'The server runs `pg_stat_statements` and has an `orders` table (2,000 rows, no secondary index). Run a little workload, then find the expensive statements, the table that is read by sequential scans, and check replication.',
      size: [800, 330], prompt: 'lab=#',
      welcome: 'psql (19.0). pg_stat_statements is loaded and was just reset. No standby is attached.',
      init: () => PQL_init('pg-ops'),
      cmds: PQL_cmds(),
      try: ['SELECT * FROM orders WHERE customer_id = 7;', "SELECT count(*) FROM orders WHERE status = 'pending';", "SELECT calls, rows, left(query, 52) AS query FROM pg_stat_statements WHERE query LIKE '%FROM orders%' ORDER BY calls DESC, query;", 'SELECT relname, seq_scan, idx_scan, n_live_tup FROM pg_stat_user_tables;', 'SELECT * FROM pg_stat_replication;', 'SHOW wal_level;'],
      view: PQ4_opsView,
      goals: [
        { text: 'Run two lookups by customer_id and one count, then see them in pg_stat_statements: the lookups share one normalised entry with calls = 2', check: s => PQL_sawOk(s, /pg_stat_statements/, /\b2\s*\|\s*\d+\s*\|\s*SELECT \* FROM orders WHERE customer_id = \$1/),
          solve: ['SELECT * FROM orders WHERE customer_id = 7;', 'SELECT * FROM orders WHERE customer_id = 8;', "SELECT count(*) FROM orders WHERE status = 'pending';", "SELECT calls, rows, left(query, 52) AS query FROM pg_stat_statements WHERE query LIKE '%FROM orders%' ORDER BY calls DESC, query;"] },
        { text: 'Ask pg_stat_user_tables how orders is read: sequential scans are high, index scans zero', check: s => PQL_sawOk(s, /pg_stat_user_tables/, /orders\s*\|\s*[1-9]\d*\s*\|\s*0\s*\|/),
          solve: ['SELECT relname, seq_scan, idx_scan, n_live_tup FROM pg_stat_user_tables;'] },
        { text: 'Check connections by state, then replication: no standby is attached and wal_level is replica', check: s => PQL_sawOk(s, /pg_stat_activity/, /active\s*\|\s*1/) && PQL_sawOk(s, /pg_stat_replication/, /\(0 rows\)/) && PQL_sawOk(s, /^SHOW wal_level/i, /replica/),
          solve: ["SELECT state, count(*) FROM pg_stat_activity WHERE backend_type = 'client backend' GROUP BY state;", 'SELECT * FROM pg_stat_replication;', 'SHOW wal_level;', 'SELECT slot_name FROM pg_replication_slots;'] }
      ],
      hints: ['Run SELECT * FROM orders WHERE customer_id = 7; and again with 8. Then query pg_stat_statements: the constants are replaced by $1, so both runs count as one statement.', 'SELECT relname, seq_scan, idx_scan, n_live_tup FROM pg_stat_user_tables; (statistics are flushed about a second after the queries).', 'SELECT * FROM pg_stat_replication; returns zero rows on a server with no standby. SHOW wal_level; prints replica.'],
      done: 'Two statements with different constants became one entry, so you can rank by total time. orders has only sequential scans: an index on customer_id is the first thing to try. A server with no standby shows an empty pg_stat_replication, and wal_level = replica is what allows streaming replication to be added later.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** flying blind: no `pg_stat_statements`, no slow-query log, `log_lock_waits` off, so the first outage is the first time anyone looks. And with replication: removing a standby but not its replication slot. WAL piles up on the primary until the disk fills.\n\n**Best practice:** load `pg_stat_statements` from day one (`shared_preload_libraries`, restart, `CREATE EXTENSION`), set `log_min_duration_statement = 500ms` and `log_lock_waits`. Alert on replication lag, `age(datfrozenxid)`, idle-in-transaction time and slot WAL (`pg_replication_slots`, `max_slot_wal_keep_size`). Test failover and restore before you need them.',
      points: ['pg_stat_statements_reset() clears the statistics', 'Monitor lag and slot WAL, not only "is the standby up"', 'Replication is not a backup: a DROP TABLE replicates too'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about pg_stat_statements are true?',
      options: ['It groups executions of the same statement shape, with constants replaced by $1, $2 …', 'It records calls, total and mean execution time and rows returned per statement', 'It works without any configuration in a default installation', 'It lists the queries running right now, like pg_stat_activity'], answer: [0, 1],
      why: 'pg_stat_statements is the history view: normalised text, call counts and timing totals. It must be added to shared_preload_libraries (needs a restart) and created with CREATE EXTENSION. "Running right now" is pg_stat_activity.',
      whyNot: { 2: 'It needs shared_preload_libraries and CREATE EXTENSION. Without them the view does not exist.', 3: 'That is pg_stat_activity. pg_stat_statements only records a statement after it has finished.' } },
    { t: 'quiz', kind: 'order', q: 'Order a sensible response to the report "the database got slow ten minutes ago".',
      items: ['Look at pg_stat_activity for blocked sessions, long-running queries and idle-in-transaction sessions', 'Find the head of any lock chain with pg_blocking_pids() and decide whether to wait, cancel or terminate it', 'Use pg_stat_statements to see which queries cost the most, then EXPLAIN (ANALYZE) the worst one', 'Apply the fix (index, rewrite, setting) and watch the same views to confirm it worked'],
      why: 'Start with what is happening right now, remove any blocker, then work from history to the cause, and verify with the same views you used to find the problem.' },
    { t: 'recap', points: ['pg_stat_activity shows now; [[pg_stat_statements]] shows history; pg_stat_user_tables shows how tables are read.', 'A standby replays the primary\'s [[WAL]]; pg_stat_replication shows the lag.', 'Abandoned replication slots keep WAL forever.', 'Turn on statistics and logging before you need them.'],
      cheat: [['SELECT pid, state, wait_event_type, query FROM pg_stat_activity;', 'what is running now'], ['SELECT query, calls, total_exec_time FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;', 'most expensive queries'], ['SELECT relname, seq_scan, idx_scan, n_dead_tup FROM pg_stat_user_tables;', 'how tables are read'], ['SELECT * FROM pg_stat_replication;', 'standbys and lag'], ['SELECT slot_name, wal_status FROM pg_replication_slots;', 'slots holding WAL']] }
  ]
};

const PQ4 = { title: 'Running it', desc: 'Stage 4. Locks and deadlocks, connection pooling, and the statistics views and replication basics of a production server.', lessons: [PQ4_locks, PQ4_pooling, PQ4_ops] };

;
// The course's command dictionary: every SQL statement, psql command, function and system view the labs use.
// Facts checked against PostgreSQL 19.0 (docker postgres:latest, \h and the real output) and postgresql.org/docs/19, December 2026.
// Fields: kind, name (a memory hook), what, use, flags [[flag, meaning]], ex [[line, what you see]], trap, also, match (regex source).
// SQL keywords are matched in capitals, like the labs type them; functions and views match by name.
const PQC_W = n => '(^|[\\s|;&(,])' + n + '(?=[\\s;,)(]|$)';   // a name followed by a space, comma, ; or a bracket
const PQC_F = n => '(^|[\\s|;&(,])' + n + '(?=\\()';          // a function call: name(
const COMMANDS = {
  /* ---------------- SQL: tables and rows ---------------- */
  'CREATE TABLE': { kind: 'SQL · DDL',
    name: '"Create the table": a new, empty heap file plus its catalog entries.',
    what: 'Creates a table. Postgres makes the heap file (empty, 0 bytes until the first row), a TOAST table when a column can be large, and one index for each PRIMARY KEY or UNIQUE constraint.',
    use: 'CREATE TABLE [IF NOT EXISTS] name (column type [constraints], …) [WITH (storage_parameter = value)]',
    flags: [['PRIMARY KEY', 'unique, not null, and creates a B-tree index'], ['NOT NULL / DEFAULT expr', 'column constraints'], ['WITH (fillfactor = 90)', 'leave 10% of each page free for same-page updates'], ['UNLOGGED', 'skip the WAL: faster, emptied after a crash']],
    ex: [['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);', 'CREATE TABLE'], ['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);', 'run it a second time: ERROR:  relation "accounts" already exists']],
    trap: 'A table with a PRIMARY KEY already owns an index (accounts_pkey). Use \\d to see it, and do not create a second one on the same column.',
    also: ['INSERT INTO', '\\d'] },
  'INSERT INTO': { kind: 'SQL · DML',
    name: '"Insert into": write new row versions.',
    what: 'Adds rows. Each new tuple gets xmin = your transaction id and xmax = 0. The command tag INSERT 0 n reports how many rows were added (the 0 is a legacy object id).',
    use: 'INSERT INTO table [(columns)] VALUES (…), (…) | SELECT …  [RETURNING expr]',
    flags: [['VALUES (…), (…)', 'one or more literal rows'], ['SELECT …', 'insert the result of a query'], ['RETURNING', 'return the inserted rows, including generated values']],
    ex: [["INSERT INTO accounts VALUES (1, 'ada', 100), (2, 'bob', 50);", 'INSERT 0 2'], ['INSERT INTO t SELECT g, 0 FROM generate_series(1, 5000) g;', 'INSERT 0 5000']],
    trap: 'Inserting a duplicate key stops the whole statement with ERROR: duplicate key value violates unique constraint, and a failed statement inside a transaction aborts the transaction.',
    also: ['CREATE TABLE', 'generate_series()'] },
  'SELECT': { kind: 'SQL · query',
    name: '"Select": read the visible row versions.',
    what: 'Reads rows through your snapshot: only versions whose xmin counts as committed and whose xmax does not. It never blocks on row locks unless you add FOR UPDATE.',
    use: 'SELECT [DISTINCT] expressions FROM table [JOIN …] [WHERE …] [GROUP BY …] [ORDER BY …] [LIMIT n]',
    flags: [['WHERE', 'keep matching rows'], ['ORDER BY col [DESC]', 'sort the result'], ['GROUP BY / count(*)', 'aggregate'], ['LIMIT n', 'return at most n rows'], ['FOR UPDATE', 'lock the rows you read (see FOR UPDATE)']],
    ex: [['SELECT ctid, xmin, xmax, * FROM accounts;', 'the hidden system columns next to the data'], ["SELECT * FROM accounts WHERE id = 1;", 'one row, or (0 rows)']],
    trap: 'SELECT * reads (and detoasts) every column. Name the columns you need, and add an index for the WHERE column when the table is large.',
    also: ['FOR UPDATE', 'EXPLAIN'] },
  'UPDATE': { kind: 'SQL · DML',
    name: '"Update": insert a new version, end the old one.',
    what: 'For every matching row, writes a new tuple (new xmin) and sets xmax and ctid on the old one. The old version stays until VACUUM. If no indexed column changes and the page has room, the new version is a HOT update and the indexes are untouched.',
    use: 'UPDATE table SET column = expr [, …] [WHERE …] [RETURNING …]',
    flags: [['SET col = expr', 'new value, may refer to the old one (n = n + 1)'], ['WHERE', 'without it, EVERY row is rewritten'], ['RETURNING', 'return the new rows']],
    ex: [['UPDATE accounts SET balance = 90 WHERE id = 1;', 'UPDATE 1'], ['UPDATE logs SET n = n + 1;', 'UPDATE 5000 (and the table doubles in size until vacuumed)']],
    trap: 'UPDATE with no WHERE rewrites the whole table and doubles its size until VACUUM. If another transaction holds a lock on a matching row, your UPDATE waits.',
    also: ['SELECT', 'VACUUM', 'xmax'] },
  'CREATE EXTENSION': { kind: 'SQL · DDL',
    name: '"Create extension": switch on an add-on package.',
    what: 'Installs an extension (a bundle of functions, views and types) into the current database. Contrib extensions such as pageinspect and pg_stat_statements ship with the server and only need this one command.',
    use: 'CREATE EXTENSION [IF NOT EXISTS] name',
    flags: [['IF NOT EXISTS', 'do nothing when it is already installed']],
    ex: [['CREATE EXTENSION pageinspect;', 'CREATE EXTENSION'], ['CREATE EXTENSION nope;', 'ERROR:  extension "nope" is not available']],
    trap: 'pg_stat_statements also needs shared_preload_libraries and a restart before CREATE EXTENSION has anything to show. pageinspect needs superuser rights.',
    also: ['heap_page_items()', 'pg_stat_statements'] },
  'ALTER TABLE': { kind: 'SQL · DDL',
    name: '"Alter table": change a table\'s definition or storage settings.',
    what: 'Changes columns, constraints and per-column storage. Most forms take an ACCESS EXCLUSIVE lock, so they wait for (and block) every other session using the table.',
    use: 'ALTER TABLE name ALTER COLUMN col SET STORAGE { PLAIN | EXTERNAL | EXTENDED | MAIN } | ADD COLUMN … | SET (storage_parameter = value)',
    flags: [['SET STORAGE EXTENDED', 'default for text: compress, then move out of line'], ['SET STORAGE EXTERNAL', 'move out of line, never compress'], ['SET STORAGE MAIN', 'compress, avoid out-of-line storage'], ['SET STORAGE PLAIN', 'neither (only for types that cannot be toasted)']],
    ex: [['ALTER TABLE docs ALTER COLUMN body SET STORAGE EXTERNAL;', 'ALTER TABLE (applies to rows written afterwards)']],
    trap: 'SET STORAGE changes only new rows; existing values keep their old form until they are rewritten. And run migrations with SET lock_timeout, or one waiting ALTER TABLE queues every query behind it.',
    also: ['pg_column_size()', 'SET'] },
  'DROP INDEX': { kind: 'SQL · DDL',
    name: '"Drop the index": remove it and its disk space.',
    what: 'Deletes an index. Queries that used it fall back to other plans. It takes an ACCESS EXCLUSIVE lock on the table unless you add CONCURRENTLY.',
    use: 'DROP INDEX [CONCURRENTLY] [IF EXISTS] name',
    flags: [['CONCURRENTLY', 'do not block writes (cannot run inside a transaction)'], ['IF EXISTS', 'no error when the index is missing']],
    ex: [['DROP INDEX orders_cust_total;', 'DROP INDEX'], ['DROP INDEX nope;', 'ERROR:  index "nope" does not exist']],
    trap: 'Dropping the index behind a PRIMARY KEY or UNIQUE constraint is refused: drop the constraint instead.',
    also: ['CREATE INDEX'] },
  'CREATE INDEX': { kind: 'SQL · DDL',
    name: '"Create index": build a sorted lookup structure.',
    what: 'Builds an index (a B-tree unless you say USING gin, brin, gist or hash) by reading the whole table. Without CONCURRENTLY it blocks writes to the table for the duration.',
    use: 'CREATE [UNIQUE] INDEX [CONCURRENTLY] [name] ON table [USING method] (column [, …]) [INCLUDE (column, …)] [WHERE predicate]',
    flags: [['(a, b)', 'multicolumn: sorted by a, then b; only helps when the leading column is constrained'], ['INCLUDE (col)', 'store extra columns in the leaf for index-only scans'], ['WHERE predicate', 'partial index: only rows that match are indexed'], ['USING gin | brin | gist | hash', 'other access methods'], ['CONCURRENTLY', 'build without blocking writes (slower, cannot run in a transaction)']],
    ex: [['CREATE INDEX ON orders (customer_id);', 'CREATE INDEX (named orders_customer_id_idx)'], ["CREATE INDEX orders_pending ON orders (customer_id) WHERE status = 'pending';", 'CREATE INDEX (about a quarter of the size)']],
    trap: 'CREATE INDEX ON a column of the wrong type for the method fails: a GIN index needs a type with a GIN operator class (arrays, jsonb, tsvector). And every new index slows every INSERT and non-HOT UPDATE.',
    also: ['DROP INDEX', 'EXPLAIN', '\\di+'] },
  'VACUUM': { kind: 'SQL · maintenance',
    name: '"Vacuum": sweep up dead row versions.',
    what: 'Removes dead tuples that no snapshot can see, marks their space reusable, updates the free-space and visibility maps, and freezes old rows. Plain VACUUM runs alongside normal reads and writes.',
    use: 'VACUUM [(option, …)] [table]    options: FULL, ANALYZE, VERBOSE, FREEZE …',
    flags: [['(FULL)', 'rewrite the table into a new compact file; takes ACCESS EXCLUSIVE and needs free disk space'], ['(ANALYZE)', 'also refresh statistics'], ['(VERBOSE)', 'print what it did'], ['(FREEZE)', 'freeze all eligible rows now']],
    ex: [['VACUUM logs;', 'VACUUM (file size unchanged, dead tuples gone)'], ['VACUUM (FULL) logs;', 'VACUUM (file rebuilt; size drops)']],
    trap: 'A transaction that has been open for a long time keeps its old snapshot, so VACUUM cannot remove the versions that snapshot might still need, and the table keeps growing. PostgreSQL 19 also offers REPACK for rewrites.',
    also: ['pg_stat_user_tables', 'age()', 'ANALYZE'] },
  'ANALYZE': { kind: 'SQL · maintenance', match: '^ANALYZE(?=[\\s;]|$)',
    name: '"Analyze": collect statistics for the planner.',
    what: 'Samples the table (about 30,000 rows with the default statistics target of 100) and stores per-column facts in pg_stats and the row and page counts in pg_class. Autovacuum runs it automatically after enough changes.',
    use: 'ANALYZE [(VERBOSE)] [table [(column, …)]]',
    flags: [['(VERBOSE)', 'print progress'], ['table (column)', 'only that table or those columns']],
    ex: [['ANALYZE orders;', 'ANALYZE']],
    trap: 'ANALYZE as a statement is different from EXPLAIN ANALYZE, which runs a query. Run it right after bulk loads: otherwise the planner uses old statistics.',
    also: ['pg_stats', 'EXPLAIN', 'VACUUM'] },
  /* ---------------- SQL: settings, plans, locks ---------------- */
  'SET': { kind: 'SQL · settings', match: '^SET(?=\\s)',
    name: '"Set": change a configuration parameter for this session.',
    what: 'Sets a run-time parameter for the current session (SET LOCAL: for the current transaction only). It does not change postgresql.conf, and it is gone when the connection ends.',
    use: "SET [SESSION | LOCAL] name = value",
    flags: [['LOCAL', 'last only until COMMIT or ROLLBACK (safe with connection poolers)'], ["name = '2s'", 'units such as ms, s, min, kB, MB are accepted']],
    ex: [["SET lock_timeout = '2s';", 'SET'], ['SET enable_hashjoin = off;', 'SET (planner experiment)'], ['SET enable_seqscan = maybe;', 'ERROR:  parameter "enable_seqscan" requires a Boolean value']],
    trap: 'Through a transaction-mode pooler a plain SET may end up on a different server connection than your next statement. Use SET LOCAL inside a transaction.',
    also: ['SHOW'] },
  'SHOW': { kind: 'SQL · settings',
    name: '"Show": read a configuration parameter.',
    what: 'Prints the current value of a parameter as this session sees it, including session-level changes.',
    use: 'SHOW name | SHOW ALL',
    flags: [['SHOW ALL', 'every parameter with a description']],
    ex: [['SHOW wal_level;', 'replica'], ['SHOW max_connections;', '100'], ['SHOW nope;', 'ERROR:  unrecognized configuration parameter "nope"']],
    trap: 'SHOW reports this session\'s value. To see where a value comes from, query pg_settings (source, sourcefile).',
    also: ['SET'] },
  'EXPLAIN': { kind: 'SQL · plans',
    name: '"Explain": show the plan the planner chose.',
    what: 'Prints the execution plan with estimated cost, rows and width per node, without running the statement. With ANALYZE it runs the statement and adds actual time, actual rows and loops. Since PostgreSQL 18, ANALYZE also reports buffer usage by default.',
    use: 'EXPLAIN [(ANALYZE, BUFFERS, VERBOSE, FORMAT JSON, …)] statement',
    flags: [['(ANALYZE)', 'run the statement and report real times and row counts (it really executes UPDATE and DELETE!)'], ['(BUFFERS)', 'cache hits and disk reads per node'], ['(VERBOSE)', 'column lists and schema-qualified names'], ['(FORMAT JSON)', 'machine-readable output']],
    ex: [['EXPLAIN SELECT * FROM orders WHERE customer_id = 7;', 'Seq Scan on orders (cost=0.00..189.00 rows=20 width=20)'], ["EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = 'pending';", 'the same line plus (actual time=… rows=2000.00 loops=1)']],
    trap: 'cost is not milliseconds. And EXPLAIN ANALYZE on a write really performs it: use BEGIN; EXPLAIN ANALYZE …; ROLLBACK;',
    also: ['ANALYZE', 'CREATE INDEX', 'pg_stats'] },
  'FOR UPDATE': { kind: 'SQL · locking',
    name: '"For update": read the rows and lock them for my change.',
    what: 'A SELECT clause that takes a row lock on every row returned, so no one else can update or delete them until your transaction ends. Variants: FOR NO KEY UPDATE, FOR SHARE, FOR KEY SHARE.',
    use: 'SELECT … FROM t [WHERE …] FOR UPDATE [OF table] [NOWAIT | SKIP LOCKED]',
    flags: [['NOWAIT', 'raise an error immediately if a row is locked'], ['SKIP LOCKED', 'silently leave out locked rows (job queues)'], ['OF table', 'lock only rows of the named table in a join']],
    ex: [['SELECT * FROM accounts WHERE id = 1 FOR UPDATE NOWAIT;', 'ERROR:  could not obtain lock on row in relation "accounts"'], ['SELECT * FROM accounts FOR UPDATE SKIP LOCKED;', 'only the rows nobody has locked']],
    trap: 'The row lock lasts until COMMIT or ROLLBACK. Reading with FOR UPDATE and then waiting for a user or an HTTP call holds the lock all that time.',
    also: ['SELECT', 'pg_stat_activity'] },
  /* ---------------- psql ---------------- */
  '\\d': { kind: 'psql',
    name: '"Describe": columns, indexes and constraints of one table.',
    what: 'A psql backslash command (handled by psql, not the server). Shows the table\'s columns with types, nullability and defaults, its indexes and constraints. Without a name it lists relations like \\dt.',
    use: '\\d [name]',
    flags: [['\\d+ name', 'adds storage, compression and size columns (see \\d+)'], ['\\dt', 'only tables']],
    ex: [['\\d accounts', 'Table "public.accounts" … Indexes: "accounts_pkey" PRIMARY KEY, btree (id)']],
    trap: 'Backslash commands are not SQL: no semicolon needed, and they only work in psql.',
    also: ['\\dt', '\\d+', '\\di+'] },
  '\\d+': { kind: 'psql',
    name: '"Describe plus": the table with storage details.',
    what: 'Like \\d, with more columns: Storage (plain, main, external, extended), Compression, Stats target and a description. Useful to see how a column is TOASTed.',
    use: '\\d+ name',
    flags: [],
    ex: [['\\d+ docs', 'Column body | text | … | extended | (compression) |']],
    trap: 'The Compression column is empty unless you set a per-column compression method; the server default is default_toast_compression.',
    also: ['\\d', 'ALTER TABLE'] },
  '\\dt': { kind: 'psql',
    name: '"Describe tables": list the tables.',
    what: 'Lists tables of the schemas on the search path with their owner. Add + for sizes.',
    use: '\\dt[+] [pattern]',
    flags: [['\\dt+', 'adds Persistence, Access method, Size and Description']],
    ex: [['\\dt', 'a list of relations: public | accounts | table | postgres']],
    trap: 'The Size column of \\dt+ covers the table and its TOAST data but not its indexes. Use pg_total_relation_size() for everything.',
    also: ['\\d', '\\di+'] },
  '\\di+': { kind: 'psql',
    name: '"Describe indexes, plus": list indexes with their sizes.',
    what: 'Lists every index with its table, access method and size on disk. The quickest way to spot big or duplicate indexes.',
    use: '\\di[+] [pattern]',
    flags: [],
    ex: [['\\di+', 'orders_pending | index | … | btree | 32 kB']],
    trap: 'A big index that idx_scan in pg_stat_user_indexes never touches is pure write overhead.',
    also: ['CREATE INDEX', '\\d'] },
  /* ---------------- system columns and page functions ---------------- */
  'ctid': { kind: 'System column', match: PQC_W('ctid'),
    name: '"Current tuple id": where this row version physically sits.',
    what: 'A hidden column of type tid: (page number, line pointer number). It changes when the row is updated (a new version is written) and when VACUUM FULL rewrites the table.',
    use: 'SELECT ctid, * FROM t',
    flags: [],
    ex: [['SELECT ctid, * FROM accounts;', '(0,1) for the first row; after an UPDATE of row 1 it shows (0,3)']],
    trap: 'ctid is an address, not an identifier. Never store it or join on it across transactions.',
    also: ['xmin', 'xmax'] },
  'xmin': { kind: 'System column', match: PQC_W('xmin'),
    name: '"Transaction min": who created this row version.',
    what: 'A hidden column holding the id of the transaction that inserted this version. Visibility checks compare it with your snapshot.',
    use: 'SELECT xmin, * FROM t',
    flags: [],
    ex: [['SELECT xmin, * FROM accounts;', '749 for rows inserted by transaction 749']],
    trap: 'Not the same as the xmin column of pg_stat_activity or the replication slot xmin, which are horizon markers.',
    also: ['xmax', 'ctid'] },
  'xmax': { kind: 'System column', match: PQC_W('xmax'),
    name: '"Transaction max": who ended or locked this row version.',
    what: 'A hidden column holding the id of the transaction that deleted or updated this version, or locked it (SELECT FOR UPDATE). 0 means nobody. It can be non-zero on a live row when a locker or an aborted writer left its id.',
    use: 'SELECT xmax, * FROM t',
    flags: [],
    ex: [['SELECT xmax, * FROM accounts;', '0 for untouched rows']],
    trap: 'A non-zero xmax on a row you can still see does not mean it is deleted: the ending transaction may not be committed, or was only a row lock.',
    also: ['xmin', 'ctid'] },
  'heap_page_items()': { kind: 'Function · pageinspect', match: PQC_F('heap_page_items'),
    name: '"Heap page items": list every tuple on a page.',
    what: 'Returns one row per line pointer on a page: lp (number), lp_off, lp_flags (0 unused, 1 normal, 2 redirect, 3 dead), lp_len, t_xmin, t_xmax, t_ctid, t_infomask (hint bits) and the raw data. It shows dead versions that SELECT hides.',
    use: 'SELECT * FROM heap_page_items(get_raw_page(\'table\', block))',
    flags: [],
    ex: [["SELECT lp, lp_flags, t_xmin, t_xmax, t_ctid FROM heap_page_items(get_raw_page('accounts', 0));", 'one row per version, including the old one with t_xmax set']],
    trap: 'Needs CREATE EXTENSION pageinspect and superuser rights. Never use it for application logic.',
    also: ['get_raw_page()', 'CREATE EXTENSION'] },
  'get_raw_page()': { kind: 'Function · pageinspect', match: PQC_F('get_raw_page'),
    name: '"Get raw page": the 8 kB of one table block as bytes.',
    what: 'Reads block number n of a relation and returns it as a bytea, to be decoded by heap_page_items(), page_header() and friends.',
    use: "get_raw_page('relation', block_number)",
    flags: [],
    ex: [["get_raw_page('accounts', 0)", 'the first page of accounts']],
    trap: 'A block number past the end of the table raises an error ("block number 5 is out of range").',
    also: ['heap_page_items()'] },
  'pg_relation_size()': { kind: 'Function', match: PQC_F('pg_relation_size'),
    name: '"Relation size": bytes in the table\'s main file.',
    what: 'Returns the size in bytes of the main fork of a table or index (8192 bytes per page). It excludes TOAST, indexes, the free space map and the visibility map.',
    use: "pg_relation_size('name')",
    flags: [],
    ex: [["SELECT pg_relation_size('logs');", '188416 for 23 pages']],
    trap: 'Under-reports a table with big values or indexes. Use pg_total_relation_size() for the real footprint.',
    also: ['pg_total_relation_size()'] },
  'pg_total_relation_size()': { kind: 'Function', match: PQC_F('pg_total_relation_size'),
    name: '"Total relation size": heap, TOAST and all indexes.',
    what: 'Returns the size in bytes of a table including its TOAST table, its indexes and the free space and visibility maps.',
    use: "pg_total_relation_size('name')",
    flags: [],
    ex: [["SELECT pg_total_relation_size('docs');", '49152 for three small rows with a primary key and a TOAST table']],
    trap: 'Even an empty table with a primary key is non-zero: the index metapage and the TOAST index already take a page each.',
    also: ['pg_relation_size()'] },
  'pg_column_size()': { kind: 'Function', match: PQC_F('pg_column_size'),
    name: '"Column size": bytes a value occupies as stored.',
    what: 'Returns the stored size of a value, after compression if it was compressed. For an out-of-line value it reports the stored (not the raw) size.',
    use: 'pg_column_size(expression)',
    flags: [],
    ex: [['SELECT pg_column_size(body) FROM docs;', '101 for 100 characters; 411 for 100,000 repeated characters (lz4)']],
    trap: 'length(body) is the number of characters, pg_column_size(body) the bytes on disk. They are different things.',
    also: ['pg_column_compression()', 'ALTER TABLE'] },
  'pg_column_compression()': { kind: 'Function', match: PQC_F('pg_column_compression'),
    name: '"Column compression": which method squeezed this value.',
    what: 'Returns the compression method of a stored value (pglz or lz4), or NULL when it is not compressed.',
    use: 'pg_column_compression(expression)',
    flags: [],
    ex: [['SELECT pg_column_compression(body) FROM docs;', 'lz4 for the compressed row, empty for the others']],
    trap: 'NULL does not mean small: an incompressible 6 kB value is NULL too.',
    also: ['pg_column_size()'] },
  'repeat()': { kind: 'Function', match: PQC_F('repeat'),
    name: '"Repeat": a string repeated n times.',
    what: 'Builds a string by repeating the first argument n times. Handy for making test data of an exact size.',
    use: 'repeat(text, n)',
    flags: [],
    ex: [["repeat('x', 100000)", 'a 100,000-character string']],
    trap: 'repeat() makes extremely compressible data. Real data (and md5 output) compresses far less.',
    also: ['md5()', 'string_agg()'] },
  'string_agg()': { kind: 'Function · aggregate', match: PQC_F('string_agg'),
    name: '"String aggregate": glue many values into one string.',
    what: 'Aggregate that concatenates the non-null input values, separated by a delimiter.',
    use: 'string_agg(expression, delimiter)',
    flags: [],
    ex: [["SELECT string_agg(md5(g::text), '') FROM generate_series(1, 200) g;", 'one 6,400-character string']],
    trap: 'Without ORDER BY inside the aggregate the order of the pieces is not defined.',
    also: ['md5()', 'generate_series()'] },
  'md5()': { kind: 'Function', match: PQC_F('md5'),
    name: '"MD5": a 32-character hex fingerprint of a string.',
    what: 'Returns the MD5 hash of the text as 32 hexadecimal characters. Here it is a source of random-looking, hard-to-compress text.',
    use: 'md5(text)',
    flags: [],
    ex: [["SELECT md5('a');", '0cc175b9c0f1b6a831c399e269772661']],
    trap: 'MD5 is not suitable for passwords or security: it is broken for those purposes.',
    also: ['string_agg()', 'repeat()'] },
  'generate_series()': { kind: 'Function · set-returning', match: PQC_F('generate_series'),
    name: '"Generate series": a table of consecutive numbers.',
    what: 'Returns one row for each value from start to stop (inclusive), optionally with a step. The standard way to create test rows in SQL.',
    use: 'generate_series(start, stop [, step])',
    flags: [],
    ex: [['INSERT INTO logs SELECT g, 0 FROM generate_series(1, 5000) g;', 'INSERT 0 5000']],
    trap: 'generate_series(1, 0) returns no rows, not an error.',
    also: ['INSERT INTO'] },
  'count()': { kind: 'Function · aggregate', match: PQC_F('count'),
    name: '"Count": how many rows.',
    what: 'count(*) counts rows; count(col) counts rows where col is not NULL. Postgres has no stored row count, so it reads the visible rows (an index-only scan may help).',
    use: 'count(*) | count(expression)',
    flags: [],
    ex: [["SELECT state, count(*) FROM pg_stat_activity GROUP BY state;", 'one row per connection state']],
    trap: 'count(*) on a big table is a full scan. Use an estimate (pg_class.reltuples) when an approximate number is enough.',
    also: ['SELECT'] },
  'left()': { kind: 'Function', match: PQC_F('left'),
    name: '"Left": the first n characters.',
    what: 'Returns the first n characters of a string (a negative n drops that many from the end). Used here to shorten long query texts.',
    use: 'left(text, n)',
    flags: [],
    ex: [["left(query, 52)", 'the first 52 characters of the statement']],
    trap: 'Not a keyword in a JOIN here: LEFT JOIN is separate syntax.',
    also: ['pg_stat_statements'] },
  'current_database()': { kind: 'Function', match: PQC_F('current_database'),
    name: '"Current database": the name of the database you are connected to.',
    what: 'Returns the name of the current database, useful to filter system views that cover the whole cluster.',
    use: 'current_database()',
    flags: [],
    ex: [['SELECT current_database();', 'lab']],
    trap: 'pg_stat_activity shows sessions of every database; filter with datname = current_database().',
    also: ['pg_stat_activity', 'pg_database'] },
  'age()': { kind: 'Function', match: PQC_F('age'),
    name: '"Age": how many transactions old an id is.',
    what: 'age(xid) is the number of transactions between that xid and the current one. age(datfrozenxid) tells how close a database is to needing a wraparound-preventing vacuum (it starts at 200 million by default).',
    use: 'age(xid)',
    flags: [],
    ex: [['SELECT datname, age(datfrozenxid) FROM pg_database;', 'a few hundred in a fresh lab, hundreds of millions in a neglected one']],
    trap: 'There is a separate age(timestamp) that returns an interval. The argument type decides which one you get.',
    also: ['pg_database', 'VACUUM'] },
  'pg_backend_pid()': { kind: 'Function', match: PQC_F('pg_backend_pid'),
    name: '"Backend pid": the process id of my own connection.',
    what: 'Returns the operating-system process id of the backend serving your session. Compare it with pg_stat_activity.pid to find your own row.',
    use: 'pg_backend_pid()',
    flags: [],
    ex: [['… WHERE pid <> pg_backend_pid()', 'exclude your own session']],
    trap: 'With a transaction-mode pooler the pid can differ between transactions.',
    also: ['pg_stat_activity', 'pg_terminate_backend()'] },
  'pg_terminate_backend()': { kind: 'Function', match: PQC_F('pg_terminate_backend'),
    name: '"Terminate backend": end another session.',
    what: 'Sends SIGTERM to a backend: its connection is closed, its open transaction is rolled back and all its locks are released. Returns true when the signal was sent. pg_cancel_backend() cancels only the current query and keeps the connection.',
    use: 'pg_terminate_backend(pid [, timeout])',
    flags: [],
    ex: [["SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle in transaction';", 'one row: t']],
    trap: 'You need to be that role, a member of pg_signal_backend, or a superuser. Find out why the session was idle in transaction before killing it again and again.',
    also: ['pg_stat_activity', 'pg_backend_pid()'] },
  /* ---------------- system views ---------------- */
  'pg_stat_user_tables': { kind: 'System view', match: PQC_W('pg_stat_user_tables'),
    name: '"Stats for user tables": how each table is read and written.',
    what: 'One row per table with counters: seq_scan and idx_scan, rows read and written (n_tup_ins, n_tup_upd, n_tup_hot_upd, n_tup_del), estimated n_live_tup and n_dead_tup, and the last (auto)vacuum and (auto)analyze times.',
    use: 'SELECT relname, seq_scan, idx_scan, n_live_tup, n_dead_tup FROM pg_stat_user_tables;',
    flags: [],
    ex: [["SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'logs';", '5000 | 10000 after two updates, 5000 | 0 after VACUUM']],
    trap: 'Counters are flushed to the shared statistics about once a second and are only estimates (n_live_tup, n_dead_tup). A big seq_scan count on a tiny table is harmless.',
    also: ['VACUUM', 'pg_stat_statements'] },
  'pg_stat_activity': { kind: 'System view', match: PQC_W('pg_stat_activity'),
    name: '"Stats on activity": what every connection is doing right now.',
    what: 'One row per backend: pid, datname, usename, state (active, idle, idle in transaction), wait_event_type and wait_event, query, query_start, xact_start and backend_type.',
    use: "SELECT pid, state, wait_event_type, query FROM pg_stat_activity WHERE backend_type = 'client backend';",
    flags: [],
    ex: [["SELECT pid, state, wait_event_type FROM pg_stat_activity WHERE backend_type = 'client backend' AND pid <> pg_backend_pid();", 'other sessions: idle in transaction | Client']],
    trap: 'The query column of an idle session is its LAST query. An idle in transaction session holds locks and old snapshots, whatever that last query was.',
    also: ['pg_terminate_backend()', 'pg_backend_pid()'] },
  'pg_stat_statements': { kind: 'System view · extension', match: PQC_W('pg_stat_statements'),
    name: '"Stats on statements": cost per kind of query, over time.',
    what: 'Provided by the pg_stat_statements extension: one row per normalised statement (constants become $1, $2 …) with calls, total_exec_time, mean_exec_time, rows and queryid, accumulated since the last reset.',
    use: 'SELECT query, calls, total_exec_time, mean_exec_time, rows FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;',
    flags: [],
    ex: [["SELECT calls, rows, left(query, 52) AS query FROM pg_stat_statements WHERE query LIKE '%FROM orders%' ORDER BY calls DESC, query;", '2 | 40 | SELECT * FROM orders WHERE customer_id = $1']],
    trap: 'Needs shared_preload_libraries = \'pg_stat_statements\' (a restart) and CREATE EXTENSION. Without them the view does not exist.',
    also: ['pg_stat_activity', 'CREATE EXTENSION'] },
  'pg_stat_replication': { kind: 'System view', match: PQC_W('pg_stat_replication'),
    name: '"Stats on replication": the standbys attached to this primary.',
    what: 'One row per WAL sender, so one per connected standby: client_addr, state (streaming), sent_lsn, write_lsn, flush_lsn, replay_lsn, the three lags and sync_state (async, sync, quorum).',
    use: 'SELECT application_name, state, sent_lsn, replay_lsn, replay_lag FROM pg_stat_replication;',
    flags: [],
    ex: [['SELECT * FROM pg_stat_replication;', '(0 rows) on a server that has no standby']],
    trap: 'Empty output on the primary means no standby is connected. Run it on the primary, not on the standby.',
    also: ['pg_replication_slots', 'SHOW'] },
  'pg_replication_slots': { kind: 'System view', match: PQC_W('pg_replication_slots'),
    name: '"Replication slots": bookmarks that make the primary keep WAL.',
    what: 'One row per slot, with slot_name, slot_type (physical or logical), active, restart_lsn and wal_status. A slot guarantees the primary keeps the WAL a consumer still needs.',
    use: 'SELECT slot_name, active, restart_lsn, wal_status FROM pg_replication_slots;',
    flags: [],
    ex: [['SELECT slot_name FROM pg_replication_slots;', '(0 rows) when no slot exists']],
    trap: 'An inactive slot keeps WAL forever and can fill the disk. Cap it with max_slot_wal_keep_size, and drop slots you no longer need.',
    also: ['pg_stat_replication'] },
  'pg_stats': { kind: 'System view', match: PQC_W('pg_stats'),
    name: '"Stats": what the planner knows about each column.',
    what: 'A readable view of the statistics gathered by ANALYZE: null_frac, avg_width, n_distinct (negative = fraction of rows), most_common_vals and most_common_freqs, histogram_bounds and correlation.',
    use: "SELECT attname, n_distinct, most_common_vals FROM pg_stats WHERE tablename = 'orders';",
    flags: [],
    ex: [["SELECT attname, n_distinct FROM pg_stats WHERE tablename = 'orders';", 'id | -1, customer_id | 500, status | 3, total | 1000']],
    trap: 'Empty until the table has been analysed. n_distinct = -1 means "every value is different".',
    also: ['ANALYZE', 'EXPLAIN'] },
  'pg_database': { kind: 'System catalog', match: PQC_W('pg_database'),
    name: '"Databases": one row per database in the cluster.',
    what: 'The catalog of databases. datfrozenxid is the oldest transaction id that might still appear unfrozen in the database; age(datfrozenxid) is how far it has aged.',
    use: 'SELECT datname, age(datfrozenxid) FROM pg_database;',
    flags: [],
    ex: [['SELECT datname, age(datfrozenxid) FROM pg_database WHERE datname = current_database();', 'lab | 90']],
    trap: 'It is cluster-wide: it lists every database, not just the one you are in.',
    also: ['age()', 'VACUUM'] }
};

;
// Assembles the PostgreSQL course. Facts follow PostgreSQL 19.0 (docker postgres:latest) and postgresql.org/docs/19, December 2026.
const COURSE = {
  id: 'postgres',
  title: 'PostgreSQL, inside out',
  short: 'PostgreSQL',
  subtitle: 'From the 8 kB page to the production dashboard',
  tagline: 'See how Postgres really stores, versions, logs, indexes, plans and locks your data, then diagnose a slow or stuck server, on a simulated psql that matches a real PostgreSQL 19 server.',
  level: 'For developers · you write SQL and use Postgres · no internals knowledge needed',
  // Brand mark: a database cylinder.
  icon: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3 M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
  outcomes: [
    'Explain heap pages, tuples, ctid, xmin and xmax, and why an UPDATE writes a new row version',
    'Decide which row version a snapshot sees, and pick an isolation level knowing what it allows',
    'Explain TOAST, the write-ahead log, checkpoints, VACUUM, bloat and transaction id wraparound',
    'Choose B-tree, partial, covering or multicolumn indexes, and read EXPLAIN ANALYZE against the planner\'s estimates',
    'Find who blocks whom, avoid lock queues and deadlocks, and size a connection pool',
    'Triage a production server with pg_stat_activity, pg_stat_statements and the replication views'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [PQ1, PQ2, PQ3, PQ4]
};

export default COURSE;
