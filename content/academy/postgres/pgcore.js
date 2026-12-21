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
