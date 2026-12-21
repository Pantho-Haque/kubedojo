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
