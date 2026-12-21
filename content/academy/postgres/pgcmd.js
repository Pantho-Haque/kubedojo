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
