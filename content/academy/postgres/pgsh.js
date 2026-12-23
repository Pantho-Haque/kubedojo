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
