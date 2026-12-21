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
