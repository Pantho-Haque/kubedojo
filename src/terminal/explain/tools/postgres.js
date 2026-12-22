// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// psql and SQL (PostgreSQL 19, pgvector 1.0): the postgres, rag and ai-engineering labs type SQL at a `lab=#` / `rag=#` / `app=#` prompt,
// so the tool matches on the prompt as well as on `psql …` command lines.

const ago = { Lock: 'waiting for a heavyweight lock another session holds', Client: 'waiting for the client: an `idle in transaction` session waits for its application', LWLock: 'waiting for a lightweight internal lock', IO: 'waiting for disk I/O', Activity: 'a background process idle, waiting for work', Timeout: 'sleeping on a timer', IPC: 'waiting for another process', BufferPin: 'waiting for a buffer pin (often VACUUM)', Extension: 'waiting in an extension' };
const STATE = { 'active': 'running a statement right now', 'idle': 'connected and waiting for a command', 'idle in transaction': 'inside BEGIN with nothing running: it still holds its locks and snapshot, which blocks VACUUM and other writers. Fix the application, or set `idle_in_transaction_session_timeout`', 'idle in transaction (aborted)': 'a statement failed inside the transaction; it waits for ROLLBACK', 'fastpath function call': 'executing a fast-path function call', 'disabled': 'tracking is off for this backend' };
const LPF = { 0: 'unused slot', 1: 'normal: points at a stored tuple', 2: 'redirect: points at another slot (a HOT chain)', 3: 'dead: the tuple is gone, the slot waits for reuse' };
const LOCKMODE = { AccessShareLock: 'taken by plain SELECT; conflicts only with AccessExclusiveLock', RowShareLock: 'taken by SELECT … FOR UPDATE/SHARE', RowExclusiveLock: 'taken by INSERT, UPDATE and DELETE on the table', ShareUpdateExclusiveLock: 'taken by VACUUM, ANALYZE and CREATE INDEX CONCURRENTLY; blocks other schema changes', ShareLock: 'taken by CREATE INDEX (blocks writes); on a `transactionid` it means "waiting for that transaction to finish"', ShareRowExclusiveLock: 'a rare self-conflicting lock (CREATE TRIGGER)', ExclusiveLock: 'blocks everything except plain reads; a transaction holds an ExclusiveLock on its own `transactionid`', AccessExclusiveLock: 'taken by DROP, TRUNCATE, most ALTER TABLE and VACUUM FULL; blocks every other access, even SELECT' };

const SETTING = {
  wal_level: 'How much information is written to the write-ahead log: `minimal`, `replica` or `logical`. `replica` (the default) supports archiving and physical standbys; `logical` is needed for logical replication and decoding.',
  max_connections: 'The most client connections the server accepts at once (changing it needs a restart). Each connection is a whole process, so use a pooler such as PgBouncer before raising it far.',
  shared_buffers: 'Memory Postgres keeps for cached table and index pages (the OS cache helps beyond it). A common start is about 25% of RAM.',
  work_mem: 'Memory one sort or hash node may use before spilling to disk. It is per node per query, so many concurrent queries multiply it.',
  maintenance_work_mem: 'Memory for VACUUM, CREATE INDEX and similar jobs. Raising it speeds up building an HNSW index.',
  lock_timeout: 'How long a statement waits for a lock before it fails with "canceling statement due to lock timeout". 0 = wait forever.',
  statement_timeout: 'A statement running longer than this is cancelled. 0 = no limit.',
  default_statistics_target: 'How many histogram buckets and common values ANALYZE keeps per column (default 100). More means better row estimates and a slower ANALYZE.',
  random_page_cost: 'The planner\'s cost of a random page read relative to a sequential one (1.0). The default 4.0 assumes spinning disks; 1.1 suits SSDs and makes index scans look cheaper.',
  'hnsw.ef_search': 'pgvector: the candidate-list size of an HNSW query (default 40, range 1 to 1000). Higher raises recall and query time. Without iterative scans, an index scan returns at most this many rows.',
  'hnsw.iterative_scan': 'pgvector: whether an HNSW scan keeps searching deeper when a filter drops rows: `off`, `relaxed_order` or `strict_order` (the default since 1.0). `relaxed_order` may return rows slightly out of distance order.',
  'ivfflat.probes': 'pgvector: how many IVFFlat lists a query scans. More probes give better recall and slower queries; it does nothing for HNSW indexes.',
};

// a column meaning that depends on the value; null (the header line) gets the general text
const G = (general, f) => (v, e) => (v === null ? general : f(v, e));
const num = v => Number(String(v).replace(/,/g, ''));
const view = sql => ((/\bfrom\s+(?:pg_catalog\.)?(pg_\w+|information_schema\.\w+)/i.exec(sql) || [])[1] || '').toLowerCase();
// The SQL that produced this output: the typed line, or the -c "…" of a psql command line.
const sqlOf = cmd => { const m = /\bpsql\b.*?\s-c\s+(?:"([^"]*)"|'([^']*)')/.exec(cmd); return m ? (m[1] || m[2]) : cmd; };

// pgvector: what a column called `distance` / `similarity` / `inner_product` holds, read from the SELECT that made it
function vecCol(name, sql) {
  const m = new RegExp('([^,]*?)\\s+AS\\s+' + name.replace(/\W/g, '') + '\\b', 'i').exec(sql); if (!m) return null;
  const e = m[1];
  if (/<=>/.test(e)) return /^\s*1\s*-/.test(e) ? 'Cosine similarity: 1 minus the cosine distance. 1 means the same direction, 0 unrelated, -1 opposite. Bigger is more similar.' : 'Cosine distance (`<=>`): 0 means the same direction, 1 perpendicular, 2 opposite. It ignores vector length. Smaller is more similar.';
  if (/<->/.test(e)) return 'L2 (straight-line, Euclidean) distance (`<->`) between the row\'s vector and your query vector. 0 means identical; it grows with the gap and reacts to vector length as well as direction. Smaller is closer.';
  if (/<#>/.test(e)) return /\*\s*-1|-\s*\(/.test(e) ? 'The inner (dot) product, after multiplying pgvector\'s negative `<#>` by -1. Bigger is more similar; on unit-length vectors it equals the cosine similarity.' : 'The NEGATIVE inner product (`<#>`): pgvector negates it so that an ascending ORDER BY (and an index scan) returns the largest inner products first. Smaller (more negative) is more similar.';
  if (/<\+>/.test(e)) return 'L1 (taxicab) distance (`<+>`): the sum of the absolute differences of the coordinates. Smaller is closer.';
  if (/<~>/.test(e)) return 'Hamming distance (`<~>`): the number of bits that differ. Smaller is closer.';
  if (/<%>/.test(e)) return 'Jaccard distance (`<%>`) between two bit vectors: 1 minus the share of set bits they have in common. Smaller is closer.';
  return null;
}

// Column meanings of query results. A string, or (value, env) → string.
const COL = {
  // system columns
  ctid: 'The physical address of this row version: (page number, slot in the page). Every UPDATE writes a new version at a new ctid, so it is not a stable row identifier.',
  xmin: (v, e) => (e.view === 'pg_replication_slots' ? 'The oldest transaction ID this slot forces the server to keep rows for: it holds back VACUUM.' : 'The ID of the transaction that created this row version (the INSERT, or the UPDATE that wrote it). Other sessions see the row only after that transaction committed.'),
  xmax: G('The ID of the transaction that deleted, updated or locked this row version; 0 means none, i.e. the row is live.', v => (v === '0' ? 'Nothing has deleted or locked this version: it is live.' : `Transaction ${v} deleted or updated this version, or holds a row lock on it (SELECT … FOR UPDATE). If ${v} committed, the version is dead and VACUUM can reclaim it once no snapshot needs it; if it rolled back, the row stays live.`)),
  cmin: 'The command number, inside the inserting transaction, that created this version. It shares storage with cmax and means something only in the same transaction.',
  cmax: 'The command number, inside the deleting transaction, that removed this version. Shares storage with cmin.',
  tableoid: 'The OID of the table this row lives in; `tableoid::regclass` shows its name (useful with inheritance and partitions).',
  // pageinspect: heap_page_items and page_header
  lp: 'The line pointer number: the 1-based slot of this tuple in the page. It is the second number of the row\'s ctid.',
  lp_off: 'Byte offset in the page where this tuple starts.',
  lp_flags: G('The state of the line pointer: 0 unused, 1 normal, 2 redirect, 3 dead.', v => 'The state of the line pointer: 0 unused, 1 normal, 2 redirect, 3 dead.' + (LPF[v] ? ` Here ${v}: ${LPF[v]}.` : '')),
  lp_len: 'The tuple\'s length in bytes, header included.',
  t_xmin: 'xmin from the tuple header: the transaction that inserted this version.',
  t_xmax: G('xmax from the tuple header: the transaction that deleted, updated or locked this version; 0 means none.', v => 'xmax from the tuple header: the transaction that deleted, updated or locked this version; 0 means none.' + (v !== '0' ? ` Here transaction ${v} replaced or removed it.` : '')),
  t_field3: 'The command id (cid) inside the transaction, or the old VACUUM FULL transaction id.',
  t_ctid: (v, e) => {
    const lp = e.cell('lp'), s = /^\(\d+,(\d+)\)$/.exec(v);
    if (!s || lp === undefined) return 'Points at the newest version of this row (this version\'s own address when it is the latest).';
    return s[1] === String(lp).trim() ? 'The tuple points at itself: this is the latest version of the row.' : `This version was updated: the newer version is at slot ${s[1]}, so readers follow the chain from here.`;
  },
  t_infomask: 'Bit flags of the tuple: whether xmin and xmax are known committed or aborted (hint bits), whether it has nulls or variable-width values. `heap_tuple_infomask_flags()` decodes them.',
  t_infomask2: 'More flag bits, plus the number of columns in the low bits.',
  t_hoff: 'Offset in bytes from the tuple start to the user data (the header with its null bitmap).',
  t_bits: 'The null bitmap: one bit per column, 1 meaning "not null".',
  t_oid: 'The row OID, only on very old tables created WITH OIDS; empty otherwise.',
  t_data: 'The raw bytes of the column values, in hex.',
  lsn: 'The WAL position of the last change to this page.',
  checksum: 'The page checksum (0 when data checksums are off).',
  flags: 'Page flag bits (has free line pointers, all tuples visible, …).',
  lower: 'Offset of the end of the line-pointer array: the start of the page\'s free space.',
  upper: 'Offset where tuple data begins: the end of the free space. `upper - lower` is the free bytes.',
  special: 'Offset of the special area (index pages use it; heap pages have none, so it equals the page size).',
  pagesize: 'The page size in bytes: 8192, i.e. 8 kB.',
  version: (v, e) => (/version\(\)/i.test(e.sql) ? 'The server\'s version string.' : 'The page layout version.'),
  prune_xid: 'The oldest transaction that might let this page be pruned of dead tuples; 0 means nothing to prune.',
  // sizes and storage
  pg_relation_size: G("The size in bytes of the table's (or index's) main file only; indexes and TOAST are not counted (use `pg_total_relation_size`). A table grows in 8 kB pages.", v => 'The size in bytes of the table\'s (or index\'s) main file only; indexes and TOAST are not counted (use `pg_total_relation_size`).' + (num(v) ? ` ${v} bytes = ${num(v) / 8192} page${num(v) === 8192 ? '' : 's'} of 8 kB.` : '')),
  pg_total_relation_size: 'The table plus all its indexes and its TOAST data, in bytes.',
  pg_table_size: 'The table and its TOAST data, without indexes, in bytes.',
  pg_indexes_size: 'All indexes of the table, in bytes.',
  pg_column_size: 'How many bytes this value takes in the row: after compression, or just the pointer when it is stored out of line. Compare it with `length(col)` to see the saving.',
  pg_column_compression: G('The compression method that compressed this value (pglz or lz4); empty means it is stored uncompressed.', v => (v ? `The method that compressed this value: \`${v}\` (pglz or lz4).` : 'Empty (NULL): this value is stored uncompressed (small, or the column is set to EXTERNAL/PLAIN).')),
  age: 'How many transactions old the oldest unfrozen transaction ID of this database is. Autovacuum forces a freezing VACUUM at `autovacuum_freeze_max_age` (200 million); near 2 billion the server stops accepting writes (wraparound protection).',
  datname: 'The database name.',
  datfrozenxid: 'Every row older than this transaction ID in the database is frozen; it only moves forward when VACUUM freezes old rows.',
  datminmxid: 'The multixact-ID counterpart of datfrozenxid.',
  datconnlimit: 'The connection limit of the database; -1 means none.',
  oid: 'The object\'s ID in the system catalogs.',
  relname: 'The name of the table or index.',
  relnamespace: 'The OID of the schema holding the relation.',
  relpages: 'Size of the relation in 8 kB pages, as the planner last saw it (updated by VACUUM, ANALYZE and CREATE INDEX).',
  reltuples: 'Estimated number of live rows (-1 before the first VACUUM or ANALYZE). The planner\'s row counts start here.',
  relallvisible: 'Pages whose rows are all visible to everyone. It is what makes Index Only Scans skip the table.',
  relallfrozen: 'Pages whose rows are all frozen.',
  relkind: G('What the relation is: r table, i index, S sequence, v view, m materialized view, t TOAST table, p partitioned table.', v => 'What the relation is: r table, i index, S sequence, v view, m materialized view, t TOAST table, p partitioned table.' + ({ r: ' Here: an ordinary table.', i: ' Here: an index.', S: ' Here: a sequence.', v: ' Here: a view.', m: ' Here: a materialized view.', t: ' Here: a TOAST table.', p: ' Here: a partitioned table.' }[v] || '')),
  relnatts: 'The number of user columns.',
  relfrozenxid: 'Every transaction ID in this table older than this is frozen.',
  reltoastrelid: 'The OID of the table\'s TOAST table (where oversized values live); 0 if it has none.',
  relhasindex: 't if the table has (or had) indexes.',
  // views and listings
  schemaname: 'The schema the object lives in (`public` unless you created another).',
  tablename: 'The table name.',
  tableowner: 'The role that owns the table.',
  tablespace: 'The tablespace; empty means the database default.',
  hasindexes: 'Whether the table has any index.', hasrules: 'Whether the table has rewrite rules.', hastriggers: 'Whether the table has triggers.', rowsecurity: 'Whether row-level security is enabled.',
  indexname: 'The index name.',
  indexdef: 'The CREATE INDEX statement that would rebuild this index.',
  extname: 'The extension name.', extversion: 'The installed version of the extension.',
  // pg_stat_user_tables and indexes
  relid: 'The OID of the table.',
  seq_scan: 'How many sequential (whole-table) scans were started on this table. A big number on a large table points at a missing index.',
  last_seq_scan: 'When the last sequential scan started.',
  seq_tup_read: 'Live rows read by sequential scans.',
  idx_scan: 'How many index scans were started on this table\'s indexes (or on this index). An index that stays at 0 for a long time costs writes and gives nothing: a candidate to drop.',
  last_idx_scan: 'When the last index scan started.',
  idx_tup_fetch: 'Live table rows fetched by index scans.',
  idx_tup_read: 'Index entries returned by scans of this index.',
  indexrelid: 'The OID of the index.', indexrelname: 'The index name.',
  n_tup_ins: 'Rows inserted since statistics were last reset.', n_tup_upd: 'Rows updated (each writes a new version).', n_tup_del: 'Rows deleted.',
  n_tup_hot_upd: 'Updates done as HOT: the new version stayed on the same page and no index had to change. A high share is healthy.',
  n_tup_newpage_upd: 'Updates whose new version had to go on a different page (no room left): lower `fillfactor` can help.',
  n_live_tup: 'Estimated number of live rows.',
  n_dead_tup: 'Estimated dead row versions left by UPDATE and DELETE. They take space until VACUUM makes it reusable; a large number next to n_live_tup means VACUUM is behind.',
  n_mod_since_analyze: 'Rows changed since the last ANALYZE. Autovacuum re-analyzes when it passes a threshold.',
  n_ins_since_vacuum: 'Rows inserted since the last vacuum.',
  last_vacuum: 'When a manual VACUUM last finished (empty if never).', last_autovacuum: 'When autovacuum last vacuumed this table.',
  last_analyze: 'When a manual ANALYZE last ran.', last_autoanalyze: 'When autovacuum last analyzed this table.',
  vacuum_count: 'Manual VACUUMs done.', autovacuum_count: 'Autovacuum runs done.', analyze_count: 'Manual ANALYZEs done.', autoanalyze_count: 'Autovacuum ANALYZEs done.',
  // pg_stat_activity
  datid: 'The OID of the database.',
  pid: 'The operating-system process ID of the backend. `pg_cancel_backend(pid)` stops its query; `pg_terminate_backend(pid)` ends the connection.',
  leader_pid: 'The leader\'s PID when this is a parallel worker; empty otherwise.',
  usesysid: 'The OID of the role.', usename: 'The role (user) name.',
  application_name: 'The name the client gave itself (set with the `application_name` parameter): handy for telling services apart.',
  client_addr: 'The client\'s IP address; empty for a local socket or a background process.', client_hostname: 'The client\'s host name (only with log_hostname on).', client_port: 'The client\'s TCP port.',
  backend_start: 'When this process started, i.e. when the client connected.',
  xact_start: 'When the current transaction began. An old value is a long-running transaction that holds back VACUUM.',
  query_start: 'When the current (or last) statement started.',
  state_change: 'When `state` last changed.',
  wait_event_type: G('What kind of thing the backend waits for (Lock, Client, IO, LWLock, Activity …); empty if it is running.', v => 'What kind of thing the backend waits for, empty if it is running.' + (ago[v] ? ` ${v}: ${ago[v]}.` : '')),
  wait_event: G('The exact event the backend waits on, such as ClientRead or transactionid.', v => 'The exact event the backend waits on.' + ({ ClientRead: ' ClientRead: waiting for the client to send its next command.', relation: ' relation: waiting for a table lock.', transactionid: ' transactionid: waiting for another transaction to commit or abort (a row it wants is locked).', tuple: ' tuple: waiting for a row lock.' }[v] || '')),
  state: G('What the backend is doing: active, idle, idle in transaction …', (v, e) => (e.view === 'pg_stat_replication' ? 'The standby\'s state: startup, catchup, streaming (in sync with the primary), backup or stopping.' : 'What the backend is doing.' + (STATE[v] !== undefined ? ` ${v || 'empty'}: ${STATE[v]}.` : ''))),
  backend_xid: 'The transaction ID this session was assigned (it has written something); empty if it has only read.',
  backend_xmin: 'The oldest snapshot this session holds. Rows deleted after it cannot be vacuumed, so an old value bloats tables.',
  query_id: 'The identifier of the normalized query, the same as in pg_stat_statements.',
  query: (v, e) => (e.view === 'pg_stat_statements' ? 'The normalized statement text: constants are replaced by $1, $2, so every call with other values is counted together.' : 'The text of the current (or last) statement of the session.'),
  backend_type: G('What kind of process this is: `client backend` is an ordinary connection, the rest are background processes.', v => 'What kind of process this is.' + (v === 'client backend' ? ' `client backend` is an ordinary connection.' : v ? ` \`${v}\` is a background process, not a connection.` : '')),
  // pg_locks
  locktype: 'What is locked: `relation` (a table or index), `tuple` (a row), `transactionid` (waiting on a transaction), `virtualxid` (a transaction\'s own slot), `advisory`, `page`, `extend`.',
  database: 'The database: its OID in pg_locks, its name in pg_replication_slots and pg_prepared_xacts.',
  relation: 'The OID of the locked table or index: `relation::regclass` shows its name.',
  page: 'The page number inside the relation (tuple locks).', tuple: 'The slot number inside the page (tuple locks).',
  virtualxid: 'The virtual transaction ID (backend/counter) every transaction has before it gets a real one.',
  transactionid: 'The ID of the locked transaction. Waiting for a ShareLock on it means "waiting until that transaction ends".',
  classid: 'OID of the catalog holding the locked object (non-relation locks).', objid: 'The OID of the locked object.', objsubid: 'The column number, or 0.',
  virtualtransaction: 'The virtual transaction ID of the session holding or wanting the lock.',
  mode: G('The lock mode, from AccessShareLock (plain SELECT) up to AccessExclusiveLock (DROP, most ALTER TABLE).', v => 'The lock mode.' + (LOCKMODE[v] ? ` ${v}: ${LOCKMODE[v]}.` : '')),
  granted: G('Whether the lock is held (t) or still waited for (f).', v => (v === 't' ? 't: the lock is held.' : v === 'f' ? 'f: this session WAITS for the lock: it is blocked. `pg_blocking_pids(pid)` names who blocks it.' : 'Whether the lock is held (t) or still waited for (f).')),
  fastpath: 'Whether the lock was taken through the cheap per-backend fast path (weak table locks) rather than the shared lock table.',
  waitstart: 'When the session started waiting for the lock.',
  waits: 'How many times a session had to wait for a lock of this type.', wait_time: 'Total milliseconds spent waiting.', fastpath_exceeded: 'Times the fast-path slots ran out and the shared lock table was used.',
  // pg_stat_statements
  userid: 'The role that ran the statement.', dbid: 'The database it ran in.', toplevel: 'Whether it ran at top level (t) or inside a function.',
  queryid: 'The hash that identifies the normalized statement.',
  plans: 'How many times it was planned.', total_plan_time: 'Total planning time in ms.',
  calls: 'How many times the statement ran.',
  total_exec_time: 'Total execution time over all calls, in ms: sort by it to find what costs most.',
  min_exec_time: 'The fastest run, in ms.', max_exec_time: 'The slowest run, in ms.', mean_exec_time: 'The average run time, in ms.', stddev_exec_time: 'The standard deviation of run time; large means very uneven.',
  rows: (v, e) => (e.view === 'pg_stat_statements' ? 'The total rows returned or affected over all calls.' : 'A row count.'),
  shared_blks_hit: 'Pages found in shared_buffers (cache hits).', shared_blks_read: 'Pages read from outside shared_buffers (disk or OS cache).', shared_blks_dirtied: 'Pages the statement changed.', shared_blks_written: 'Dirty pages the statement had to write out itself.',
  // pg_stats
  attname: 'The column name.',
  inherited: 'Whether the statistics include child tables.',
  null_frac: 'The fraction of rows where this column is NULL.',
  avg_width: 'The average width of the column\'s values in bytes.',
  n_distinct: G("The planner's estimate of distinct values: positive is a count, negative is a fraction of the row count (-1 = all different).", v => 'The planner\'s estimate of distinct values.' + (/^-?\d/.test(v) ? (num(v) < 0 ? ` ${v}: a negative number is a fraction of the row count (-1 = every value is different, like a key).` : ` ${v}: about that many different values.`) : '')),
  most_common_vals: 'The most frequent values, which the planner uses to estimate `col = value`.', most_common_freqs: 'How common each of those values is, as a fraction of rows.',
  histogram_bounds: 'Bucket edges that split the other values into groups of equal size, used for range conditions.',
  correlation: 'How well the physical row order follows the column order: 1 or -1 is perfectly ordered (cheap range index scans), near 0 is random.',
  most_common_elems: 'The most frequent elements, for array columns.',
  // replication
  sent_lsn: 'The last WAL position sent to this standby.', write_lsn: 'The last position the standby wrote to its OS.', flush_lsn: 'The last position the standby flushed to disk.', replay_lsn: 'The last position the standby has applied: queries on it see data up to here.',
  write_lag: 'How long WAL took to be written on the standby.', flush_lag: 'How long until it was flushed there.', replay_lag: 'How long until it was applied: the delay readers of the standby see.',
  sync_priority: 'The priority of this standby for synchronous replication (0 = not a candidate).', sync_state: 'async, sync, quorum or potential.', reply_time: 'When the standby last replied.',
  slot_name: 'The name of the replication slot.', plugin: 'The logical decoding plugin (empty for physical slots).', slot_type: 'physical or logical.',
  active: 'Whether a connection is using the slot now. An inactive slot still holds back WAL, which can fill the disk.',
  restart_lsn: 'The oldest WAL position this slot still needs: the server keeps all WAL from here.', wal_status: 'reserved (WAL kept), extended, unreserved or lost (the slot fell behind and is broken).', safe_wal_size: 'How many more bytes of WAL can be written before the slot is lost.',
  // pg_stat_database, wal, checkpointer
  numbackends: 'The current connections to this database.', xact_commit: 'Committed transactions.', xact_rollback: 'Rolled-back transactions.', blks_read: 'Pages read from disk.', blks_hit: 'Pages found in shared_buffers.', deadlocks: 'Deadlocks detected.',
  wal_records: 'WAL records generated.', wal_fpi: 'Full-page images written to WAL (the first change to a page after a checkpoint).', wal_bytes: 'Total WAL generated, in bytes.', wal_fpi_bytes: 'Bytes of those full-page images.', wal_buffers_full: 'Times WAL was written because the WAL buffers were full.', stats_reset: 'When these counters were last reset.',
  num_timed: 'Checkpoints started by the checkpoint_timeout timer.', num_requested: 'Checkpoints requested, for example because max_wal_size was reached.', num_done: 'Checkpoints that finished.', write_time: 'Milliseconds spent writing files in checkpoints.', sync_time: 'Milliseconds spent syncing files to disk.', buffers_written: 'Buffers written by checkpoints.',
  // settings
  name: 'The setting\'s name.', setting: 'Its current value (in the unit shown).', unit: 'The unit of the value, e.g. 8kB or ms.', context: 'When it can change: `user` (any session), `superuser`, `sighup` (reload), `postmaster` (restart).', source: 'Where the current value came from (default, configuration file, session…).',
  transaction: 'The transaction ID of the prepared transaction.', gid: 'The global identifier given to PREPARE TRANSACTION.', prepared: 'When it was prepared.', owner: 'The owning role.',
  // functions, aggregates and helpers
  count: 'The number of rows counted (`count(*)` counts every row, `count(col)` only non-null values).',
  md5: 'The MD5 hash of the text as 32 hex characters: fine as a checksum or fingerprint, not for passwords.',
  string_agg: 'All the values joined into one long text. A value this size is compressed or moved out of line (TOAST) when stored.',
  current_database: 'The database this session is connected to.',
  pg_backend_pid: 'The PID of your own backend.',
  pg_terminate_backend: 'Whether the termination signal was sent: `t` means the backend was told to end its connection (its open transaction rolls back), `f` that it could not be signalled.',
  pg_cancel_backend: 'Whether the cancel signal was sent: the target\'s running query is cancelled but the connection stays.',
  pg_blocking_pids: 'The PIDs of the sessions that block this one (hold a lock it wants).',
  generate_series: 'One row per value of the series.',
  now: 'The start time of the current transaction.',
  pg_current_wal_lsn: 'The current WAL write position (a log sequence number). The difference between two values is the WAL written between them.',
};

// psql's own listings (\d, \dt, \di+, \dx, \l)
const BS = {
  column: 'The column name.',
  type: (v, e) => (e.has('column') ? 'The column\'s data type.' : 'What kind of object it is: table, index, view, sequence…'),
  collation: 'The sort/compare rules of a text column; empty means the database default.',
  nullable: G('`not null` rejects NULL; empty allows it.', v => (v === 'not null' ? '`not null`: the column rejects NULL.' : 'Empty: NULL is allowed.')),
  default: 'The default value expression used when an INSERT leaves the column out; `nextval(…)` marks a serial or identity column.',
  storage: G('How a value is stored: plain, main, external or extended.', v => 'How a value is stored: `plain` inline and uncompressed, `main` inline and compressible, `external` out of line (TOAST) without compression, `extended` compressed then out of line.' + ({ plain: ' Here plain.', main: ' Here main.', external: ' Here external: it skips compression, so substring reads are cheap.', extended: ' Here extended: the default for text.' }[v] || '')),
  compression: 'The compression method set on the column (pglz or lz4); empty uses `default_toast_compression`.',
  'stats target': 'The per-column ANALYZE detail level; empty uses `default_statistics_target`.',
  description: 'The object\'s comment (COMMENT ON …); usually empty.',
  schema: 'The schema the object lives in.',
  name: 'The object\'s name.',
  owner: 'The role that owns it.',
  table: 'The table this index is on.',
  persistence: 'permanent, unlogged (not crash-safe) or temporary.',
  'access method': 'The storage or index method: heap for tables; btree, hash, gin, gist, brin, hnsw, ivfflat… for indexes.',
  size: 'The size on disk (`\\di+`, `\\dt+`).',
  version: 'The installed version.',
  encoding: 'The character encoding.', collate: 'The sort order locale.', ctype: 'The character classification locale.', 'access privileges': 'Who may do what (GRANTs).',
};
const BS_LIST = /^\\(?:d|dt|di|dv|ds|dx|l|du|dn|dT|df|dp|db)[+S]*\b/;

// the generic column names of any other query: your own columns
const own = (name, sql) => { const t = /\bFROM\s+([a-z_]\w*)/i.exec(sql); return `Your own data: the value of \`${name}\` in this row` + (t && /^\w+$/.test(name) ? ` (a column of \`${t[1]}\`, or an expression in the SELECT list).` : '.'); };

// plan nodes
const NODE = {
  'Seq Scan': 'Reads the whole table from start to end and checks every row. Fine for small tables or when most rows are needed; when a Filter throws most rows away, an index on that column would help.',
  'Parallel Seq Scan': 'A sequential scan whose pages are split between several workers.',
  'Index Scan': 'Walks the index to the matching entries, then fetches each row from the table. It also returns rows in index order, which can replace a Sort.',
  'Index Only Scan': 'Answers from the index alone, without visiting the table, as long as the pages are marked all-visible (`Heap Fetches` counts the ones that were not: VACUUM fixes it).',
  'Bitmap Index Scan': 'Reads the index and builds a bitmap of the table pages that hold matches. It never returns rows itself: its parent Bitmap Heap Scan visits those pages.',
  'Bitmap Heap Scan': 'Visits the pages the bitmap marked, in physical order, and returns the matching rows. It beats an Index Scan when many scattered rows match.',
  'Tid Scan': 'Fetches rows directly by their ctid address.',
  'Function Scan': 'Reads the rows a set-returning function produces, such as generate_series.',
  'Values Scan': 'Reads the rows of a VALUES list.',
  'CTE Scan': 'Reads the rows of a WITH query.',
  'Subquery Scan': 'Reads the output of a subquery in FROM.',
  'Nested Loop': 'For every row of the outer (first) input it looks up matches in the inner input. Cheap when the outer side is small and the inner side has an index; slow when both are large.',
  'Hash Join': 'Builds an in-memory hash table from one input (the Hash child), then probes it with each row of the other. A good general-purpose join for equality conditions.',
  'Merge Join': 'Walks two inputs that are both sorted on the join key and merges them. Efficient on big inputs that already come sorted (from an index or a Sort).',
  'Hash': 'The build side of a Hash Join: it loads its input into a hash table in memory.',
  'Sort': 'Sorts its input. Sorting is blocking: nothing comes out until all rows are in. An index that matches the ORDER BY can remove it.',
  'Incremental Sort': 'Sorts in groups when its input is already sorted on the first few keys.',
  'Limit': 'Stops after the requested number of rows, so its input does not need to run to the end. Its cost is only the share it uses.',
  'Aggregate': 'Computes an aggregate (count, sum, avg …) over all its input rows into one row.',
  'HashAggregate': 'Groups rows with a hash table (GROUP BY or DISTINCT) and aggregates each group.',
  'GroupAggregate': 'Aggregates groups from input that is already sorted on the GROUP BY key.',
  'WindowAgg': 'Computes window functions (OVER …).',
  'Unique': 'Removes duplicates from sorted input.',
  'Append': 'Concatenates the results of several inputs (UNION ALL, partitions).',
  'Merge Append': 'Merges several sorted inputs into one sorted stream.',
  'Gather': 'Collects the rows from parallel workers into the leader.',
  'Gather Merge': 'Collects sorted rows from parallel workers, keeping the order.',
  'Materialize': 'Stores its input in memory so a parent can read it more than once without recomputing it.',
  'Memoize': 'Caches the inner side\'s result per lookup key, so repeated keys in a Nested Loop are not recomputed.',
  'Result': 'Produces a row without reading a table: a constant expression, or a filter that does not depend on a table.',
  'ProjectSet': 'Expands set-returning functions in the SELECT list.',
  'LockRows': 'Locks the rows it returns (SELECT … FOR UPDATE / SHARE).',
  'Insert': 'Writes rows into a table.', 'Update': 'Writes the new row versions of an UPDATE.', 'Delete': 'Marks rows deleted.',
};
const JOIN = /(?: (Left|Right|Full|Semi|Anti))+(?= Join)/;
const NODE_RE = new RegExp('^\\s*(?:->\\s+)?(' + [...Object.keys(NODE), '(?:Hash|Merge|Nested Loop)(?: (?:Left|Right|Full|Semi|Anti))+ Join'].sort((a, b) => b.length - a.length).join('|') + ')(?: Backward)?(\\s+(?:using|on)\\s.*|\\s+\\(.*|\\s*)$');

function planNode(t) {
  const m = NODE_RE.exec(t); if (!m) return null;
  const word = m[1], name = word.replace(JOIN, ''), rest = m[2] || '', base = NODE[name]; if (!base) return null;
  const idx = /\susing (\S+)/.exec(rest), tbl = /\son (\S+)/.exec(rest);
  const c = /cost=([\d.]+)\.\.([\d.]+) rows=(\d+) width=(\d+)/.exec(rest), a = /actual time=([\d.]+)\.\.([\d.]+) rows=([\d.]+) loops=(\d+)/.exec(rest), r = !c && !a && /rows=(\d+) loops=(\d+)/.exec(rest);
  const rows = [];
  if (idx) rows.push(['index', idx[1], 'The index this node searches.']);
  if (tbl) rows.push(['table', tbl[1], 'The table (with its alias after it) the node reads.']);
  if (c) rows.push(['cost', c[1] + '..' + c[2], `The planner's estimate in arbitrary units (about one sequential page read = 1.0), not milliseconds: ${c[1]} before the first row can come out, ${c[2]} for all rows. A parent node's cost includes its children's.`], ['rows', c[3], 'The estimated number of rows this node returns. Compare it with the actual rows: a big gap means stale statistics, so run ANALYZE.'], ['width', c[4], 'The estimated average row width in bytes.']);
  if (a) rows.push(['actual time', a[1] + '..' + a[2], `Measured by EXPLAIN ANALYZE, in milliseconds per loop: ${a[1]} until the first row, ${a[2]} until the last.`], ['actual rows', a[3], 'Rows really returned, as an average per loop.'], ['loops', a[4], 'How many times this node ran. Multiply time and rows by it for the totals; a node under a Nested Loop runs once per outer row.']);
  if (r) rows.push(['rows', r[1], 'The rows this node handled.'], ['loops', r[2], 'How many times this node ran.']);
  const kind = JOIN.exec(word);
  return { title: 'Plan node: ' + word + (/Backward/.test(t) && !kind ? ' (backward)' : ''), body: base + (kind ? ` The ${kind[1].toLowerCase()} variant keeps ${{ Left: 'every row of the left input even without a match', Right: 'every row of the right input even without a match', Full: 'unmatched rows of both inputs', Semi: 'each left row once if any match exists (EXISTS / IN)', Anti: 'only left rows with no match (NOT EXISTS)' }[kind[1]]}.` : ''), rows: rows.length ? rows : undefined };
}

// aligned tables: psql's `a | b` with a rule line under the header, one-column tables included
const RULE = /^-+(?:\+-+)*$/;
function grid(out, i) {
  const isRule = k => k >= 1 && out[k] && out[k].text.trim().length >= 3 && RULE.test(out[k].text.trim()) && out[k - 1].text.trim();
  const split = k => out[k].text.split('|').map(s => s.trim());
  if (/^\(\d+ rows?\)$/.test(out[i].text.trim())) return null;
  if (isRule(i + 1)) return { names: split(i), kind: 'header' };
  for (let j = i; j >= 1; j--) {
    if (j < i && /^\(\d+ rows?\)$/.test(out[j].text.trim())) return null;
    if (!isRule(j)) continue;
    const names = split(j - 1);
    if (j === i) return { names, kind: 'rule' };
    const cells = out[i].text.split('|'); if (cells.length !== names.length) return null;
    return { names, kind: 'row', cells: cells.map(s => s.trim()) };
  }
  return null;
}

const SYS_COL = new Set(['ctid', 'xmin', 'xmax', 'cmin', 'cmax', 'tableoid']);
function tableExplain(ctx, sql, g) {
  const v = view(sql), bs = BS_LIST.test(sql.trim());
  const env = { view: v, sql, has: n => g.names.some(x => x.toLowerCase() === n), cell: n => { const k = g.names.findIndex(x => x.toLowerCase() === n); return k < 0 || !g.cells ? undefined : g.cells[k]; } };
  const show = /^\s*SHOW\s+([\w.]+)/i.exec(sql);
  // A plain column of the user's own table (SELECT *, or listed bare) is their data, not a catalog column with the same name (owner, name, state …).
  const sel = (/^\s*SELECT\s+(.*?)\s+FROM\b/is.exec(sql) || [])[1] || '';
  const userCol = key => !v && !bs && !SYS_COL.has(key) && /\bFROM\s+(?!pg_|information_schema\b)[a-z_]/i.test(sql)
    && (/(^|,)\s*(\w+\.)?\*\s*(,|$)/.test(sel) || new RegExp(`(^|,)\\s*(\\w+\\.)?${key}\\s*(,|$)`, 'i').test(sel));
  const mean = (name, val) => {
    const key = name.toLowerCase();
    let d;
    if (show && key === show[1].toLowerCase() && SETTING[key]) d = SETTING[key]; // SHOW name: the column is called like the setting
    else if (bs && BS[key] !== undefined) d = BS[key];
    else if (COL[key] !== undefined && !userCol(key)) d = COL[key];
    if (typeof d === 'function') d = d(val, env);
    if (d) return d;
    return vecCol(name, sql) || own(name, sql);
  };
  const shown = s => (s.length > 60 ? s.slice(0, 57) + '…' : s);
  const selList = (/^\s*SELECT\s+(.*?)\s+FROM\b/is.exec(sql) || [])[1] || '';
  const what = /\w\s*\(/.test(selList) || /\bGROUP BY\b/i.test(sql) ? undefined : { pg_stat_activity: 'One server process: a client connection or a background worker', pg_stat_user_tables: 'The activity counters of one table', pg_stat_user_indexes: 'The usage counters of one index', pg_stat_statements: 'One normalized statement with its totals', pg_locks: 'One lock, held or waited for', pg_stats: 'The planner statistics of one column', pg_stat_replication: 'One standby connected for replication', pg_replication_slots: 'One replication slot', pg_settings: 'One configuration setting', pg_class: 'One table, index or other relation', pg_database: 'One database', pg_stat_database: 'The statistics of one database', pg_indexes: 'One index', pg_tables: 'One table' }[v];
  if (g.kind === 'header') return { title: 'The column names', body: 'These are the columns of the result' + (what ? ` (${what.charAt(0).toLowerCase() + what.slice(1)} per row)` : '') + '. Click a row below to see what its values mean.', rows: g.names.map(n => [n, null, mean(n, null)]) };
  if (g.kind === 'rule') return { title: 'The line under the column names', body: 'Only a rule that separates the column names from the rows.' };
  const rows = g.names.map((n, k) => [n, shown(g.cells[k]), mean(n, g.cells[k])]);
  const at = ctx.col >= 0 ? Math.min(ctx.out[ctx.i].text.slice(0, ctx.col).split('|').length - 1, g.names.length - 1) : -1;
  const extra = [];
  const x = k => (g.names.findIndex(n => n.toLowerCase() === k));
  if (x('xmax') >= 0 && g.cells[x('xmax')] !== '0') extra.push(`xmax is set: transaction ${g.cells[x('xmax')]} deleted or updated this version, or locked it.`);
  if (/ORDER BY[^;]*(?:<=>|<->|<#>|<\+>)/i.test(sql)) extra.push('The query orders by a pgvector distance, so rows come back nearest first: the first row is the nearest neighbour, and LIMIT k keeps the k nearest.');
  if (x('t_ctid') >= 0 && x('lp') >= 0 && !(RegExp('^\\(\\d+,' + g.cells[x('lp')] + '\\)$').test(g.cells[x('t_ctid')]))) extra.push('t_ctid points elsewhere: a newer version of this row exists.');
  if (x('n_dead_tup') >= 0 && num(g.cells[x('n_dead_tup')]) > 0 && num(g.cells[x('n_dead_tup')]) >= num(g.cells[x('n_live_tup')] || 'Infinity')) extra.push('As many dead versions as live rows: run VACUUM, or check why autovacuum is not keeping up.');
  return { title: 'One row', body: (what ? what + '. ' : 'One row of the result. ') + (extra.length ? extra.join(' ') : 'Each column below says what its value means.'), rows, focus: at };
}

const TAG = {
  'CREATE TABLE': 'The table was created (empty, no rows yet).',
  'CREATE INDEX': 'The index was built. It speeds up reads that match it, and every INSERT and UPDATE now also maintains it.',
  'CREATE EXTENSION': 'The extension was installed into this database: its types, functions and operators now exist here.',
  'CREATE SEQUENCE': 'The sequence was created.', 'CREATE VIEW': 'The view was created.', 'CREATE SCHEMA': 'The schema was created.', 'CREATE DATABASE': 'The database was created.', 'CREATE ROLE': 'The role was created.',
  'DROP TABLE': 'The table and its indexes were removed.', 'DROP INDEX': 'The index was removed; the table\'s data is untouched.', 'DROP EXTENSION': 'The extension and the objects it created were removed.', 'DROP VIEW': 'The view was removed.', 'DROP SCHEMA': 'The schema was removed.', 'DROP DATABASE': 'The database was removed.',
  'ALTER TABLE': 'The table definition was changed.', 'ALTER INDEX': 'The index was changed.', 'ALTER SYSTEM': 'The setting was written to postgresql.auto.conf; reload the server (`SELECT pg_reload_conf()`) or restart for it to apply.', 'ALTER ROLE': 'The role was changed.', 'ALTER DATABASE': 'The database was changed.',
  VACUUM: 'VACUUM finished: dead row versions were made reusable (VACUUM FULL also rewrites the table to shrink the file).',
  ANALYZE: 'ANALYZE finished: the planner\'s statistics (pg_statistic, pg_stats) were refreshed from a sample of the table.',
  REINDEX: 'The index was rebuilt.', CLUSTER: 'The table was rewritten in index order.', TRUNCATE: 'All rows were removed at once (the file is emptied, no per-row dead versions).', 'TRUNCATE TABLE': 'All rows were removed at once (the file is emptied, no per-row dead versions).',
  CHECKPOINT: 'A checkpoint ran: all dirty pages were flushed to disk.',
  BEGIN: 'A transaction started: nothing is visible to others until COMMIT.', COMMIT: 'The transaction was committed: its changes are durable and visible to others.', ROLLBACK: 'The transaction was rolled back: all its changes were discarded.', SAVEPOINT: 'A savepoint was set inside the transaction.', 'RELEASE SAVEPOINT': 'The savepoint was released.',
  SET: 'The setting was changed for this session only (it reverts on disconnect; `SET LOCAL` lasts one transaction).', RESET: 'The setting went back to its default.', 'DISCARD ALL': 'Session state (settings, temp tables, prepared statements) was reset.',
  LOCK: 'The table lock was taken for the rest of the transaction.', 'LOCK TABLE': 'The table lock was taken for the rest of the transaction.', PREPARE: 'The statement was prepared.', DEALLOCATE: 'The prepared statement was dropped.',
  GRANT: 'The privilege was granted.', REVOKE: 'The privilege was revoked.', 'COMMENT': 'The comment was stored.', 'DO': 'The anonymous code block ran.',
  'CREATE TABLE AS': 'The table was created from the query result.',
};

export default {
  id: 'postgres',
  cmd: /^(?:psql|pg_\w+|pgbench)\b|\bpsql\b/,
  prompt: /^[\w-]+=[#>]\s*$/,
  tables: [],
  explain(ctx) {
    const t = ctx.out[ctx.i].text, sql = sqlOf(ctx.cmd), s = t.trim();
    if (!s) return null;
    if (TAG[s] && !grid(ctx.out, ctx.i)) return { title: 'The command tag', body: 'psql prints the tag of the statement that just succeeded. ' + TAG[s] };
    // EXPLAIN: the plan is a one-column table of text lines
    if (/^\s*EXPLAIN\b/i.test(sql)) {
      if (s === 'QUERY PLAN') return { title: 'The column name', body: 'EXPLAIN returns its plan as a one-column table of text. Read it from the most indented node outward: the deepest node runs first and hands its rows to its parent.' };
      if (RULE.test(s) && s.length > 4) return { title: 'The line under the column name', body: 'Only a rule that separates the column name from the plan lines.' };
      const n = planNode(t); if (n) return n;
      return null;
    }
    const g = grid(ctx.out, ctx.i);
    if (g) return tableExplain(ctx, sql, g);
    return null;
  },
  lines: [
    // psql and the lab
    [/^\((\d+) rows?\)$/, 'psql\'s footer: the result has $1 row(s). It is not part of the data. `(0 rows)` is a valid, empty result: the query ran and nothing matched.'],
    [/^Time: ([\d.]+) ms(?: \(.+\))?$/, '`\\timing` is on: psql measured $1 ms of wall-clock time for the statement, including the round trip to the server.'],
    [/^Timing is (on|off)\.$/, '`\\timing` toggled: with it on, psql prints the elapsed time after every statement.'],
    [/^Simulator error: (.+)$/, 'The lab\'s SQL simulator could not run the statement: $1. A real server would print its own `ERROR:` for the same mistake. Real SQL has no `…` in it: that is a placeholder from the lesson text.'],
    [/^\(psql waits for more input until the statement ends with a semicolon: add ; \)$/, 'The lab\'s note: psql keeps reading lines until the statement ends with `;` (or is a backslash command). A real psql shows the continuation prompt `lab-#` instead of running it.'],
    [/^Type "help" for help\.$/, 'psql\'s start-up hint. `\\?` lists the backslash commands and `\\h` the SQL syntax.'],
    // command tags with numbers
    [/^INSERT 0 (\d+)$/, 'psql prints the command tag: `INSERT 0 $1` means $1 row(s) were inserted. The 0 is a legacy OID field that is always 0 now.'],
    [/^UPDATE (\d+)$/, '$1 row(s) were updated. Each one got a new row version (the old one stays as a dead tuple until VACUUM). `UPDATE 0` means the WHERE matched nothing, and no error is raised.'],
    [/^DELETE (\d+)$/, '$1 row(s) were deleted. Their space is reused only after VACUUM. `DELETE 0` means nothing matched.'],
    [/^COPY (\d+)$/, '`COPY` / `\\copy` loaded or wrote $1 row(s). A bulk load like this is far faster than the same number of INSERTs.'],
    [/^SELECT (\d+)$/, 'The statement (`SELECT … INTO` or `CREATE TABLE … AS`) wrote $1 row(s).'],
    [/^MERGE (\d+)$/, 'MERGE inserted, updated or deleted $1 row(s) in total.'],
    // notices
    [/^NOTICE: {2}extension "(.+)" already exists, skipping$/, 'Not an error: `IF NOT EXISTS` saw that extension `$1` is already installed and did nothing.'],
    [/^NOTICE: {2}ivfflat index created with little data$/, 'pgvector warns that the IVFFlat index was built on too few rows. Its clusters (lists) are learned from the rows present at build time, so a build on a near-empty table gives poor results.'],
    [/^NOTICE: {2}(.+)$/, 'A notice from the server: information, not an error. The statement went on to succeed.'],
    [/^WARNING: {2}there is no transaction in progress$/, 'You sent COMMIT or ROLLBACK outside a transaction: it did nothing. Start one with BEGIN first.'],
    [/^WARNING: {2}(.+)$/, 'A warning from the server: the statement ran, but something is off.'],
    [/^DETAIL: {2}This will cause low recall\.$/, 'Recall is the share of the true nearest neighbours that the approximate index finds. With too little data the lists are poor, so results get lost.'],
    [/^HINT: {2}Drop the index until the table has more data\.$/, 'pgvector\'s advice: drop the IVFFlat index now, load the data, then build it again.'],
    [/^HINT: {2}The extension must first be installed on the system where PostgreSQL is running\.$/, 'The extension\'s files are not on the server (CREATE EXTENSION only enables what is installed). Install its package or use an image that ships it; `SELECT * FROM pg_available_extensions` lists what is available.'],
    [/^HINT: {2}Available values: (.+)\.$/, 'The server lists the values this setting accepts: $1.'],
    [/^HINT: {2}(.+)$/, 'A suggestion from the server for fixing the error above.'],
    [/^DETAIL: {2}Valid values are between "(\d+)" and "(\d+)"\.$/, 'The allowed range of this index option: $1 to $2.'],
    [/^DETAIL: {2}(.+)$/, 'Extra detail about the error or notice above.'],
    [/^CONTEXT: {2}waiting for (\w+) on transaction (\d+)$/, 'Where it happened: this statement waited for transaction $2 to finish (a `$1` on its transaction ID) because that transaction holds the row lock this one needs, until it hit the timeout.'],
    [/^while (updating|deleting|locking) tuple \((\d+),(\d+)\) in relation "(.+)"$/, 'The row it was $1: slot $3 of page $2 (the ctid) in table `$4`.'],
    [/^CONTEXT: {2}(.+)$/, 'Where in the code or statement the error happened.'],
    [/^STATEMENT: {2}(.+)$/, 'The statement that caused the error above (the server log repeats it).'],
    [/^LINE (\d+): (.*)$/, 'The error is in line $1 of your statement: psql shows that line, and the `^` under it marks the exact spot.'],
    [/^\s+\^$/, 'The caret marks the character where the server stopped: the problem starts here, or just before.'],
    // errors
    [/^ERROR: {2}relation "(.+)" does not exist$/, 'No table, view or index called `$1` is visible to you. Check the spelling and the schema (`\\dt`), and whether an earlier CREATE TABLE failed or ran in another database or session.'],
    [/^ERROR: {2}relation "(.+)" already exists$/, '`$1` already exists, so CREATE would clash. Use `IF NOT EXISTS`, pick another name, or drop the old one.'],
    [/^ERROR: {2}index "(.+)" does not exist$/, 'No index named `$1` exists. `\\di` lists indexes; an auto-named one is `table_column_idx`.'],
    [/^ERROR: {2}syntax error at or near "(.*)"$/, 'The parser stopped at `$1`: the SQL is malformed there (a missing comma or keyword, a typo or a stray symbol). The `LINE` and `^` below point at the spot; the mistake is often just before it.'],
    [/^ERROR: {2}syntax error at end of input$/, 'The statement ended too early: something is missing at the end, like a closing parenthesis or an expression.'],
    [/^ERROR: {2}extension "(.+)" is not available$/, 'The extension `$1` is not installed on the server, so CREATE EXTENSION has nothing to enable.'],
    [/^ERROR: {2}extension "(.+)" already exists$/, 'The extension `$1` is already enabled in this database. `CREATE EXTENSION IF NOT EXISTS` turns this error into a notice.'],
    [/^ERROR: {2}type "vector" does not exist$/, 'pgvector is not enabled in this database yet: run `CREATE EXTENSION vector;` first.'],
    [/^ERROR: {2}expected (\d+) dimensions, not (\d+)$/, 'The `vector($1)` column only accepts vectors of exactly $1 numbers, and you gave $2. Use the dimension your embedding model returns.'],
    [/^ERROR: {2}invalid input syntax for type vector: (.+)$/, 'pgvector could not read $1 as a vector: it must look like `[1,2,3]`, with numbers only.'],
    [/^ERROR: {2}data type vector has no default operator class for access method "(.+)"$/, 'An `$1` index on a vector column must name an operator class matching your distance: `vector_cosine_ops` (<=>), `vector_l2_ops` (<->) or `vector_ip_ops` (<#>).'],
    [/^ERROR: {2}operator class "(.+)" does not exist for access method "(.+)"$/, '`$1` is not an operator class of the `$2` index method. The valid pgvector ones are `vector_cosine_ops`, `vector_l2_ops` and `vector_ip_ops`.'],
    [/^ERROR: {2}ef_construction must be greater than or equal to 2 \* m$/, 'HNSW needs `ef_construction` (the build candidate list) to be at least twice `m` (links per node). Raise `ef_construction` or lower `m`.'],
    [/^ERROR: {2}value (\d+) out of bounds for option "(.+)"$/, 'The index option `$2` does not accept $1; the DETAIL line gives the valid range.'],
    [/^ERROR: {2}parameter "(.+)" requires a Boolean value$/, '`$1` is an on/off setting: use on, off, true, false, 1 or 0.'],
    [/^ERROR: {2}unrecognized configuration parameter "(.+)"$/, 'There is no setting named `$1`. Check the spelling; an extension\'s settings (such as `hnsw.ef_search`) exist only once its library is loaded in the session.'],
    [/^ERROR: {2}(\S+) is outside the valid range for parameter "(.+)" \((.+)\)$/, '`$2` accepts only values from $3, and you gave $1.'],
    [/^ERROR: {2}invalid value for parameter "(.+)": (.+)$/, '`$2` is not a legal value for `$1`; the HINT, if shown, lists the accepted ones.'],
    [/^ERROR: {2}canceling statement due to lock timeout$/, 'The statement waited for a lock longer than `lock_timeout` and was cancelled. Someone holds a conflicting lock: look in `pg_locks` and `pg_stat_activity`, or end the blocking session.'],
    [/^ERROR: {2}canceling statement due to statement timeout$/, 'The statement ran longer than `statement_timeout` and was cancelled. Add an index, narrow the query, or raise the limit for this job.'],
    [/^ERROR: {2}could not obtain lock on row in relation "(.+)"$/, '`NOWAIT` was used and the row in `$1` is locked by another transaction, so the statement failed immediately instead of waiting. Retry later, or use `SKIP LOCKED` to skip such rows.'],
    [/^ERROR: {2}deadlock detected$/, 'Two transactions each waited for a lock the other held. Postgres aborted this one so the other can finish; retry it, and take locks in the same order everywhere.'],
    [/^ERROR: {2}duplicate key value violates unique constraint "(.+)"$/, 'The row would repeat a value that must be unique (constraint or index `$1`).'],
    [/^ERROR: {2}null value in column "(.+)" (?:of relation "(.+)" )?violates not-null constraint$/, 'Column `$1` is declared NOT NULL and the row has no value for it.'],
    [/^ERROR: {2}column "(.+)" does not exist$/, 'No column called `$1` in the tables of this query. Check the spelling with `\\d table`; a double-quoted name is case-sensitive.'],
    [/^ERROR: {2}current transaction is aborted, commands ignored until end of transaction block$/, 'An earlier statement failed inside this transaction, so Postgres ignores everything until you end it with ROLLBACK (or COMMIT, which then rolls back).'],
    [/^ERROR: {2}could not serialize access due to concurrent update$/, 'Another transaction changed the row after your snapshot began (REPEATABLE READ or SERIALIZABLE). Roll back and retry the whole transaction.'],
    [/^ERROR: {2}permission denied for (.+)$/, 'Your role lacks the privilege for $1. Ask the owner for a GRANT.'],
    [/^ERROR: {2}division by zero$/, 'The query divided by zero. Guard the divisor with `NULLIF(x, 0)`.'],
    [/^ERROR: {2}cannot drop index (.+) because constraint (.+) on table (.+) requires it$/, 'The index `$1` enforces the constraint `$2`, so it cannot be dropped alone: drop the constraint instead.'],
    [/^ERROR: {2}(.+)$/, 'The statement failed and had no effect, so nothing was changed by it (inside a BEGIN block the whole transaction is now aborted until ROLLBACK). The text after ERROR says why.'],
    [/^FATAL: {2}(.+)$/, 'A fatal error: the server ended this session (a bad login, a terminated backend or a shutdown). psql must reconnect.'],
    // \d and friends
    [/^\s*Table "(.+)"$/, 'The title of `\\d`: the table `$1` (schema.table) being described, with its columns below.'],
    [/^\s*Index "(.+)"$/, 'The title of `\\d` for an index: the index `$1` and the columns it covers.'],
    [/^\s*List of (.+)$/, 'The title of the listing: $1, as printed by a backslash command such as `\\dt`, `\\di`, `\\dx` or `\\l`.'],
    [/^Indexes:$/, 'The indexes on this table, one per line: name, kind, then the method (btree, hnsw …) and its columns.'],
    [/^\s+"(\S+)" PRIMARY KEY, (\w+) \((.+)\)$/, 'Index `$1` backs the primary key: a $2 index on ($3). It enforces uniqueness and NOT NULL and makes lookups by it fast.'],
    [/^\s+"(\S+)" UNIQUE CONSTRAINT, (\w+) \((.+)\)$/, 'Index `$1` enforces a UNIQUE constraint: a $2 index on ($3).'],
    [/^\s+"(\S+)" UNIQUE, (\w+) \((.+)\)(?: WHERE (.+))?$/, 'Index `$1` is a UNIQUE $2 index on ($3): no two rows may share these values.'],
    [/^\s+"(\S+)" (hnsw|ivfflat) \((.+?)\)(?: WITH \((.+)\))?$/, 'Index `$1` is a pgvector $2 index (approximate nearest-neighbour search) on ($3). The word after the column is the operator class: only a query using the matching distance operator can use it. Its build options: $4.'],
    [/^\s+"(\S+)" (btree|hash|gin|gist|brin|spgist) \((.+?)\)(?: INCLUDE \((.+)\))?(?: WHERE (.+))?$/, 'Index `$1`: a $2 index on ($3). An INCLUDE list stores extra columns for index-only scans, and a WHERE makes it a partial index that covers only those rows.'],
    [/^Not-null constraints:$/, 'The named NOT NULL constraints of the table (PostgreSQL 18 and later store each one as a constraint of its own).'],
    [/^\s+"(\S+)" NOT NULL "(.+)"$/, 'The constraint `$1`: column `$2` may not be NULL.'],
    [/^Check constraints:$/, 'CHECK constraints: conditions every row must satisfy.'],
    [/^Foreign-key constraints:$/, 'Foreign keys: columns that must match a row in another table.'],
    [/^Referenced by:$/, 'Foreign keys in other tables that point at this one.'],
    [/^Triggers:$/, 'Triggers that fire on changes to this table.'],
    [/^Access method: (\w+)$/, 'The table storage method: `$1` (heap is the standard one that stores row versions in 8 kB pages).'],
    [/^Options: (.+)$/, 'Storage options set on the table or index ($1), for example `fillfactor`.'],
    [/^Tablespace: "(.+)"$/, 'The tablespace holding it: $1.'],
    [/^Partition key: (.+)$/, 'The partitioned table splits its rows by $1.'],
    // EXPLAIN properties
    [/^\s*Filter: (.+)$/, 'Rows are fetched first, then tested against $1; rows that fail are thrown away (counted in `Rows Removed by Filter`). If that count is large, an index on this condition would skip them.'],
    [/^\s*Index Cond: (.+)$/, 'The condition the index itself searches with: only entries matching $1 are visited, which is cheaper than reading and filtering.'],
    [/^\s*Recheck Cond: (.+)$/, 'The condition $1 is checked again on the table rows a Bitmap scan fetched: needed when the bitmap is lossy (it kept whole pages) or rows changed. Normal for a Bitmap Heap Scan.'],
    [/^\s*Hash Cond: (.+)$/, 'The join condition $1 that the hash table is built and probed with.'],
    [/^\s*Merge Cond: (.+)$/, 'The sorted-join condition $1 the two inputs are merged on.'],
    [/^\s*Join Filter: (.+)$/, 'An extra condition $1 tested on each joined pair, after the join matched them.'],
    [/^\s*Order By: (.+)$/, 'The index returns rows already in the order of $1 (nearest first), so no Sort node is needed. pgvector HNSW and IVFFlat scans work this way; the ORDER BY operator must match the index\'s operator class.'],
    [/^\s*Sort Key: (.+)$/, 'The expression the Sort node orders by: $1. With pgvector, an approximate index only replaces this when the operator matches its operator class (`<=>` with `vector_cosine_ops`, `<->` with `vector_l2_ops`, `<#>` with `vector_ip_ops`).'],
    [/^\s*Group Key: (.+)$/, 'The grouping expression: rows with equal $1 are aggregated together.'],
    [/^\s*Sort Method: (\S+(?: \S+)*?)\s+(Memory|Disk): (\S+)$/, 'How the sort ran: $1, using $3 of $2. `Disk` (an external merge) means the sort did not fit in `work_mem`; raise it or add an index that returns the rows sorted.'],
    [/^\s*Rows Removed by Filter: (\d+)$/, '$1 rows were read and then discarded by the Filter. Compare it with the rows returned: a large number means most of the work was wasted, and an index on the filtered column would help.'],
    [/^\s*Rows Removed by Index Recheck: (\d+)$/, '$1 rows came back from a lossy bitmap page but failed the recheck. A lot of them means the bitmap exceeded `work_mem`.'],
    [/^\s*Heap Fetches: (\d+)$/, 'How many times an Index Only Scan had to visit the table because the page was not marked all-visible. $1 here; running VACUUM brings it towards 0.'],
    [/^\s*Heap Blocks: (.+)$/, 'Table pages the Bitmap Heap Scan read ($1). `exact` pages track single rows; `lossy` pages track the whole page and need a recheck.'],
    [/^\s*Index Searches: (\d+)$/, 'How many separate descents of the index this scan did ($1). More than one happens with `IN (…)` lists or skip scans.'],
    [/^\s*Buffers: (.+)$/, 'The 8 kB pages this node touched: `shared hit` were found in shared_buffers, `read` came from the OS or disk, `dirtied` and `written` were changed or written out. Reads are what make a query slow when the cache is cold.'],
    [/^\s*Planning Time: ([\d.]+) ms$/, 'How long the planner took to choose this plan, in milliseconds.'],
    [/^\s*Execution Time: ([\d.]+) ms$/, 'How long the query really ran, in milliseconds (measured because of ANALYZE). The planner\'s `cost` is not milliseconds; this is.'],
    [/^\s*Planning:$/, 'Planning details (with BUFFERS): pages touched while planning.'],
    [/^\s*Buckets: (\d+)\s+Batches: (\d+)\s+Memory Usage: (\S+)$/, 'The hash table: $1 buckets, using $3. `Batches: 1` means it fit in memory; more batches mean it spilled to disk in pieces (raise `work_mem`).'],
    [/^\s*Disabled: true$/, 'This plan node type was switched off (for example `enable_seqscan = off`) but the planner had no other way to answer, so it runs anyway. Postgres 18+ marks it and prefers any plan without disabled nodes.'],
    [/^\s*Output: (.+)$/, 'The columns this node passes up to its parent: $1.'],
    [/^\s*Workers (Planned|Launched): (\d+)$/, 'Parallel query: $2 worker process(es) were $1 besides the leader.'],
    [/^\s*Settings: (.+)$/, 'Settings changed from their defaults that affect this plan: $1.'],
    [/^\s*(InitPlan|SubPlan) (\d+)/, 'A subquery the planner runs separately: an `InitPlan` runs once and its result is reused; a `SubPlan` may run once per outer row.'],
    [/^\s*JIT:$/, 'Just-in-time compilation was used for this query: it pays off only for long, CPU-heavy queries.'],
  ],
};
