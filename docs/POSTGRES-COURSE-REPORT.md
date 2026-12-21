# PostgreSQL course report (December 2026)

## What was added
`content/academy/postgres/` ("PostgreSQL, inside out", category `data`, order 1): 4 modules, 12 lessons, 104 cards (97 after the build strips `cmds` cards for the validator), 37 in-lesson quiz cards, 44 dictionary entries, 12 glossary-linked lessons with prefixes `PQ1_`..`PQ4_` and a psql simulator (`PQS_`, `PQL_`).

| Module | Lessons (id, play kind) |
|---|---|
| 1 Rows and versions | `pg-heap` (terminal), `pg-mvcc` (code: write `isVisible`), `pg-isolation` (controls: two real simulated sessions at each level) |
| 2 Storage upkeep | `pg-toast` (terminal), `pg-wal` (controls: pull the plug), `pg-vacuum` (terminal) |
| 3 Finding rows fast | `pg-indexes` (terminal), `pg-planner` (code: seq-scan cost, row estimate, AND selectivity), `pg-explain` (terminal) |
| 4 Running it | `pg-locks` (terminal, with a second connection holding a lock), `pg-pooling` (controls), `pg-ops` (terminal) |

Plus `content/quiz/postgres.json`: 48 arena questions (4 per lesson: mcq, multi, order, fill, every wrong option has a `whyNot`).

Simulator files (pure, structuredClone-able state): `pgsql.js` lexer/parser, `pgcore.js` types and expressions, `pgstore.js` heap pages, tuples, hint bits, HOT, pruning, xids, snapshots, row/table locks, TOAST (LZ4 model), `pgplan.js` statistics (MCV, histogram, n_distinct, correlation) and the cost model, `pgquery.js` joins and plans, `pgcmd.js` psql output and EXPLAIN, `pgcat.js` catalog views and functions, `pgsh.js` transactions, SSI, VACUUM, REPACK, `pglab.js` lab setup.

## Sources and version
- PostgreSQL 19.0 (released 2026-11-19); ground truth is a real server, docker `postgres:latest` = 19.0, run with `autovacuum_naptime=1h`, `max_parallel_workers_per_gather=0`, `shared_preload_libraries=pg_stat_statements` (described to learners as the lab server).
- postgresql.org/docs/19 (release notes, REPACK, routine vacuuming, EXPLAIN, monitoring statistics). PG 18/19 facts used: `EXPLAIN ANALYZE` reports BUFFERS by default, fractional `rows=N.00`, `Index Searches`, `Disabled: true`, REPACK and `REPACK (CONCURRENTLY)`, `pg_stat_checkpointer`.
- PgBouncer statements (transaction mode, prepared statements from 1.21 with `max_prepared_statements`) come from secondary sources and were not run; treat as the least verified claim in the course.
- Version and month are recorded at the top of `glossary.js`, `commands.js` and `course.js`.

## Tests
- `node --test scripts/postgres-commands.test.mjs`: 17 tests (dictionary check, unique ids across courses, card shape, every goal solution in order, Try chips, code plays reject starter/half-done/wrong/throwing code, controls plays, isolation results, TOAST/VACUUM/planner numbers from the real server, error text, aborted transactions, lock waits, lock_timeout, NOWAIT, deadlock, exit codes). `quiz-bank.test.mjs` 5 tests pass with the new bank. `npm test`: all test files pass (130 tests in the last full run); `npm run lint` 0 errors; `npm run typecheck` clean; `node scripts/build-academy.mjs` no problems; learn-studio validator: 12 lessons, 0 warnings.
- `node scripts/postgres-vs-real.mjs`: starts a real PostgreSQL 19 container (`pgsim-vs`, removed afterwards) and replays 447 statements against both: cases heap, errors, vacuum, plans, indexes, locks (two sessions), isolation, toast, ops, every terminal lab (setup plus each goal's `solve` lines) and all 9 isolation level/scenario pairs. Result: **0 known, 0 unexpected differences**. Normalised on both sides: `Time:` lines, EXPLAIN costs/times/Memory/Buckets/Buffers lines and header width, Planning block, oids, LSNs, timestamps, backend pids (the simulator takes the real session's pid), and the xid counter (the simulator starts at the real server's next xid). The `KNOWN` map is empty. Known limits that lab queries avoid: histogram-edge estimates for `id < 4`, Memoize nodes, `7/2.0` numeric scale, unsupported types and subqueries (clear "this lab simulator does not support ..." errors).

## Bugs found and fixed while matching real PostgreSQL
| Area | Bug | Fix |
|---|---|---|
| Heap | one row per page (offset set after the flag) | compute offset before marking used |
| Xids | DDL consumed no xid, so xmin/xmax numbers drifted | DDL assigns an xid like real |
| Errors | missing LINE/caret, HINT/DETAIL text, runtime errors had a caret | matched per statement class |
| Locks | xid not assigned before a lock wait; aborted xact kept locks | assign first; release on error |
| Planner | histogram `<` off by one in bin 0; hash-join cost; `rint` rounding of scaled reltuples; index choice on equal cost | formulas fitted to real plans |
| TOAST | no compression; sizes wrong | LZ4 model, TOAST/fsm sizing |
| Stats | `n_dead_tup` wrong after updates; index build did not count a seq scan | counters added |
| Lab | partial-index closure broke `structuredClone` (Undo) | non-enumerable property |
| Lab | meta-command errors had no `errParts` (crash in `PQS_shell`) | added |

## Browser tests
Run by the coordinator on 20 December 2026, against the production build in headless Chrome.

| Suite | Result |
|---|---|
| `e2e-course postgres` | 552 checks, 0 failed |
| `e2e-edge` (whole app, now including the nine postgres terminal and code lessons) | 4962 checks, 0 failed |
| `qa` | 238/239; the one failure is the known "[stress] mass delete … no ghosts" timing false alarm |

The course counts in `scripts/academy.test.mjs`, the README and the `e2e-edge.mjs` extras list have been updated.

## Open points (outside this lane)
- `scripts/academy.test.mjs` course counts and README course lists need the new course.
- `scripts/e2e-edge.mjs` extra list may need the `postgres` course; `ACADEMY_HINTS` untouched.
- Engine: the Undo snapshot uses `structuredClone`, so any course state must hold no functions; worth documenting in the learn-studio schema. No engine bug found otherwise.
- The terminal prompt is a static string (`lab=#`), so it cannot show `lab=*#` inside a transaction like real psql.
