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
