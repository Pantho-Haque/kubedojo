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
