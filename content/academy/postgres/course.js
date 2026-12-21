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
