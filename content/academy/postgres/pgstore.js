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
