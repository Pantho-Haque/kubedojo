// Module 4: running it. Locks and deadlocks; connection pooling; watching a production server.
// Every top-level name starts with PQ4_.

/* ---------- Lesson 10: locks ---------- */
function PQ4_lockView(s) {
  const T = s.tables.accounts;
  if (!T) return { nodes: { none: { x: 400, y: 100, label: 'No table yet', w: 240, kind: 'n', state: 'off' } }, edges: [] };
  const other = s.sess[2], idleTx = !!(other && other.xact && !other.dead);
  const mine = s.sess[1], inTx = !!(mine && mine.xact);
  const nodes = {
    me: { x: 120, y: 60, label: 'You (pid ' + mine.pid + ')', w: 190, sub: inTx ? 'in a transaction' : 'idle', shape: 'pill', kind: 'a', state: mine.state === 'idle in transaction (aborted)' ? 'bad' : undefined },
    other: { x: 120, y: 190, label: other ? 'Other session' + (other.dead ? ' (ended)' : '') : 'No other session', w: 190, sub: idleTx ? 'idle in transaction' : other ? 'gone' : '', shape: 'pill', kind: 'b', state: idleTx ? 'warn' : 'off' },
    r1: { x: 470, y: 60, label: 'accounts id 1', w: 190, sub: idleTx ? 'row locked by ' + other.pid : 'unlocked', kind: 'c', state: idleTx ? 'warn' : 'ok' },
    r2: { x: 470, y: 190, label: 'accounts id 2', w: 190, sub: 'unlocked', kind: 'c', state: 'ok' }
  };
  return { nodes, edges: [['other', 'r1', { tone: idleTx ? 'warn' : undefined, dash: !idleTx }], ['me', 'r1', { dash: true }], ['me', 'r2', { dash: true }]], vars: { 'lock_timeout': PQS_setting(s, mine, 'lock_timeout') } };
}
const PQ4_locks = {
  id: 'pg-locks', title: 'Locks, waits and deadlocks', mins: 12, needs: 'pg-isolation',
  goal: 'find out who is blocking whom, fail fast instead of piling up, and avoid deadlocks.',
  cards: [
    { t: 'read', h: 'The deploy hangs. CPU is idle. Everything is waiting.',
      body: 'MVCC lets readers and writers coexist, but two writers of the same row must take turns. An `UPDATE` or `DELETE` takes a **row lock** on each row it changes: the first transaction to touch a row keeps it until `COMMIT` or `ROLLBACK`, and a second writer simply waits.\n\nThe bigger danger is the **table lock**. Every statement takes one: `SELECT` takes `ACCESS SHARE`, writes take `ROW EXCLUSIVE`, and schema changes such as `ALTER TABLE` often need `ACCESS EXCLUSIVE`, which conflicts with everything, even `SELECT`. And locks are granted in queue order: one waiting `ALTER TABLE` makes every later query wait behind it.',
      points: ['Row locks: UPDATE/DELETE/SELECT … FOR UPDATE; held to the end of the transaction', 'Table locks: eight modes; ACCESS EXCLUSIVE blocks even plain SELECT', 'Waiters queue: a waiting ALTER TABLE blocks the queries behind it', 'Deadlock: A waits for B and B waits for A; Postgres cancels one after deadlock_timeout (1 s)'],
      analogy: 'A restaurant kitchen with one chef at a time per pan. A cook who wants the whole stove (ACCESS EXCLUSIVE) waits for everyone to finish, and meanwhile nobody new may start, even those who only want a corner.' },
    { t: 'viz', h: 'One migration stops the whole app', body: 'Session A runs a long report (ACCESS SHARE on `orders`). A deploy runs `ALTER TABLE orders ADD COLUMN …` (ACCESS EXCLUSIVE). The app then sends ordinary SELECTs.',
      size: [800, 280],
      nodes: {
        a: { x: 110, y: 60, label: 'A: long report', w: 190, sub: 'not started', kind: 'a', state: 'off' },
        b: { x: 110, y: 140, label: 'B: ALTER TABLE', w: 190, sub: 'not started', kind: 'b', state: 'off' },
        c: { x: 110, y: 220, label: 'C: app SELECT', w: 190, sub: 'not started', kind: 'a', state: 'off' },
        t: { x: 560, y: 140, label: 'table orders', w: 190, sub: 'no locks', shape: 'db', kind: 'c' },
        q: { x: 560, y: 235, label: 'lock queue', w: 220, sub: 'empty', shape: 'pill', kind: 'd', state: 'off' }
      },
      edges: [['a', 't', { dash: true }], ['b', 't', { dash: true }], ['c', 't', { dash: true }]],
      steps: [
        { cap: 'A starts a long transaction and reads orders. It holds ACCESS SHARE until it commits, which may be minutes.', do: [['set', 'a', { state: 'ok', sub: 'ACCESS SHARE held' }], ['set', 't', { sub: 'A: ACCESS SHARE' }], ['send', 'a', 't', 'SELECT', 'ok']] },
        { cap: 'B (the deploy) asks for ACCESS EXCLUSIVE. That conflicts with A\'s lock, so B must wait in the lock queue.', do: [['set', 'b', { state: 'warn', sub: 'waiting for A' }], ['set', 'q', { state: 'warn', sub: 'B (exclusive)' }], ['send', 'b', 'q', 'ACCESS EXCLUSIVE', 'warn']] },
        { cap: 'C is an ordinary SELECT from the app. ACCESS SHARE would be compatible with A\'s lock, so it could run.', do: [['set', 'c', { state: 'active', sub: 'wants ACCESS SHARE' }], ['send', 'c', 't', 'SELECT?', 'ok']] },
        { cap: 'But B is already queued, and C conflicts with B. Locks are granted in order, so C waits behind B, and so does every new query.', do: [['set', 'c', { state: 'bad', sub: 'blocked behind B' }], ['set', 'q', { sub: 'B, then C, C, C …' }], ['send', 'c', 'q', 'queued', 'bad']] },
        { cap: 'The app stalls although only A is actually running. The fix: SET lock_timeout before DDL, so B gives up quickly and the queue drains.', do: [['set', 'b', { state: 'bad', sub: 'lock_timeout → cancelled' }], ['set', 'c', { state: 'ok', sub: 'runs' }], ['set', 'q', { sub: 'empty' }]] }
      ],
      predict: { at: 3, q: 'A holds ACCESS SHARE. B waits for ACCESS EXCLUSIVE. Now C asks for ACCESS SHARE, which does not conflict with A\'s lock. What happens to C?', options: ['C waits in the queue behind B', 'C runs immediately: it is compatible with A', 'C is rejected with an error', 'B is cancelled so that C can run'], answer: 0, why: 'A lock request is compared with the locks already held and with the requests waiting before it. C conflicts with B\'s pending ACCESS EXCLUSIVE request, so it queues. This is why a single blocked migration can take down an application.' } },
    { t: 'quiz', q: 'Session A has an open transaction that has read table t. Session B runs ALTER TABLE t ADD COLUMN note text, which needs ACCESS EXCLUSIVE, and waits. Session C then runs a plain SELECT on t. What happens to C?',
      options: ['C waits behind B until B gets and releases its lock', 'C runs at once, because SELECT does not conflict with the lock A holds', 'C fails with a deadlock error', 'C runs, and B is cancelled automatically'], answer: 0,
      why: 'C is compatible with A\'s lock but not with B\'s pending request, and the queue is ordered. So C waits until B has acquired and released its lock, which in turn waits for A to finish.',
      whyNot: { 1: 'That would let a steady stream of readers starve B forever, so PostgreSQL queues new requests behind a waiting conflicting request.', 2: 'There is no cycle here: C waits for B, B waits for A, and A waits for nobody. A deadlock needs a cycle.', 3: 'Nothing is cancelled automatically unless lock_timeout, statement_timeout or deadlock detection fires.' } },
    { t: 'cmds', list: ['SET', 'UPDATE', 'SELECT', 'FOR UPDATE', 'pg_stat_activity', 'pg_backend_pid()', 'pg_terminate_backend()'] },
    { t: 'play', kind: 'terminal', h: 'Try it: get unblocked',
      body: 'Another application connection started a transaction, updated ada\'s row (id 1) and went quiet without committing. You must update the same row. Find a way that does not hang forever.',
      size: [800, 300], prompt: 'lab=#',
      welcome: 'psql (19.0). Table accounts has two rows. A second connection is idle in a transaction and holds a row lock on id 1.',
      init: () => PQL_init('pg-locks'),
      cmds: PQL_cmds(),
      try: ['UPDATE accounts SET balance = 0 WHERE id = 1;', "SET lock_timeout = '2s';", 'SELECT * FROM accounts WHERE id = 1 FOR UPDATE NOWAIT;', 'SELECT * FROM accounts FOR UPDATE SKIP LOCKED;', "SELECT pid, state, wait_event_type FROM pg_stat_activity WHERE backend_type = 'client backend' AND pid <> pg_backend_pid();"],
      view: PQ4_lockView,
      goals: [
        { text: 'Set lock_timeout to 2 s and try the UPDATE: it fails instead of hanging', check: s => PQL_ran(s, /^SET lock_timeout/i) && PQL_saw(s, /canceling statement due to lock timeout/),
          solve: ["SET lock_timeout = '2s';", 'UPDATE accounts SET balance = 0 WHERE id = 1;'] },
        { text: 'Read around the lock: FOR UPDATE NOWAIT errors at once, and SKIP LOCKED returns only the unlocked row', check: s => PQL_saw(s, /could not obtain lock on row in relation "accounts"/) && PQL_sawOk(s, /SKIP LOCKED/, /bob/) && !PQL_sawOk(s, /SKIP LOCKED/, /ada/),
          solve: ['SELECT * FROM accounts WHERE id = 1 FOR UPDATE NOWAIT;', 'SELECT * FROM accounts FOR UPDATE SKIP LOCKED;'] },
        { text: 'Find the idle-in-transaction session in pg_stat_activity, terminate it, and update the row', check: s => PQL_ran(s, /pg_terminate_backend/) && PQL_sawOk(s, /^UPDATE accounts SET balance = 0/i, /^UPDATE 1/m),
          solve: ["SELECT pid, state, wait_event_type FROM pg_stat_activity WHERE backend_type = 'client backend' AND pid <> pg_backend_pid();", "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle in transaction';", 'UPDATE accounts SET balance = 0 WHERE id = 1;'] }
      ],
      hints: ['SET lock_timeout = \'2s\'; then the UPDATE. After two seconds it fails with "canceling statement due to lock timeout".', 'SELECT … FOR UPDATE NOWAIT fails immediately; FOR UPDATE SKIP LOCKED silently leaves locked rows out. Job queues use SKIP LOCKED.', 'In pg_stat_activity look for state = \'idle in transaction\'. pg_terminate_backend(pid) ends that connection, which rolls back its transaction and releases the row lock.'],
      done: 'You failed fast, read around the lock, and removed the real cause: a forgotten transaction. In production, find out why it was left open before you terminate it, and set idle_in_transaction_session_timeout so it cannot happen again.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** running DDL on a busy table with default settings, and holding a transaction open across slow work (an HTTP call, a user prompt). Both build long lock queues. Another classic: two code paths updating the same rows in opposite order deadlock under load (`ERROR: deadlock detected`, SQLSTATE `40P01`).\n\n**Best practice:** before a migration run `SET lock_timeout = \'2s\'` and retry on failure. Keep transactions short, touch rows in a consistent order, and use `FOR UPDATE SKIP LOCKED` for job queues. When stuck, find the head of the chain with `pg_stat_activity` (`wait_event_type = \'Lock\'`) and `pg_blocking_pids(pid)`.',
      points: ['pg_blocking_pids(pid) lists the sessions a waiting session is stuck behind', 'log_lock_waits = on logs any wait longer than deadlock_timeout', 'Deadlock error 40P01: retry the transaction'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about locking in PostgreSQL are true?',
      options: ['A plain SELECT does not wait for row locks held by UPDATE statements', 'A row lock taken by UPDATE is held until the transaction commits or rolls back', 'After a deadlock is detected, PostgreSQL cancels one of the transactions involved', 'An UPDATE locks the whole table against all other readers and writers'], answer: [0, 1, 2],
      why: 'MVCC readers do not take row locks, so they never wait for writers. Row locks last to the end of the transaction. On a deadlock one victim gets error 40P01 and the others continue.',
      whyNot: { 3: 'UPDATE takes ROW EXCLUSIVE on the table, which does not conflict with other readers and writers of other rows. Only the changed rows are locked.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the setting that makes a statement give up when it cannot get a lock within the time, so a migration does not queue every other query behind it.', pre: 'SET ', post: " = '2s';", answer: ['lock_timeout'], placeholder: 'setting',
      why: 'lock_timeout aborts a statement that waits longer than the limit for a lock. statement_timeout limits total run time, and idle_in_transaction_session_timeout ends idle transactions.' },
    { t: 'recap', points: ['Row locks serialise writers of one row; readers never wait.', '[[lock|Table locks]] queue in order: a waiting ACCESS EXCLUSIVE blocks everything behind it.', 'SET lock_timeout before DDL; keep transactions short.', 'Deadlocks are cancelled by PostgreSQL (40P01): retry, and lock in a consistent order.'],
      cheat: [["SET lock_timeout = '2s';", 'give up instead of queueing'], ['SELECT … FOR UPDATE NOWAIT;', 'error instead of waiting'], ['SELECT … FOR UPDATE SKIP LOCKED;', 'job-queue pattern'], ['SELECT pid, pg_blocking_pids(pid) FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid)) > 0;', 'who blocks whom'], ['SELECT pg_terminate_backend(pid);', 'end a session (last resort)']] }
  ]
};

/* ---------- Lesson 11: connection pooling (controls) ---------- */
// A deliberately simple model. Assumptions are shown: each backend process costs about 10 MB, throughput peaks near 3 active queries per CPU core.
const PQ4_MODES = ['Direct connections', 'Pool inside the app', 'PgBouncer, transaction mode'];
function PQ4_pool(v) {
  const sweet = v.cores * 3, maxConn = 100;
  let backends, refused = false, note;
  if (v.mode === PQ4_MODES[0]) { backends = Math.min(v.clients, maxConn); refused = v.clients > maxConn; note = refused ? 'too many clients: ' + (v.clients - maxConn) + ' refused' : 'every client holds a backend'; }
  else { backends = Math.min(v.pool, v.clients); note = v.clients > v.pool ? (v.clients - v.pool) + ' clients wait for a free connection' : 'pool not exhausted'; }
  const active = Math.min(backends, v.clients), over = Math.max(0, active - sweet);
  const rel = Math.round(100 * (active <= sweet ? active / sweet : Math.max(0.35, 1 - 0.004 * over)));
  return { backends, refused, rel, mem: backends * 10, note, sweet };
}
const PQ4_pooling = {
  id: 'pg-pooling', title: 'Connection pooling', mins: 11, needs: 'pg-locks',
  goal: 'size a connection pool, and explain what PgBouncer\'s transaction mode gives you and takes away.',
  cards: [
    { t: 'read', h: 'Traffic doubled. The database fell over at 100 connections.',
      body: 'PostgreSQL gives every client connection its own operating-system **process** (a backend), with its own memory, and `max_connections` (default 100) caps them. Hundreds of mostly idle connections waste memory, and thousands of active ones make the CPUs spend their time switching instead of working: throughput **drops** past a point.\n\nA [[connection pool]] sits between the application and the database and shares a small number of real connections between many clients. [[PgBouncer]] is the usual one: in **transaction mode** a server connection is lent to a client only for the length of one transaction.',
      points: ['One backend process per connection; max_connections = 100 by default', 'More active connections than about 2 to 4 per CPU core makes things slower', 'Pooling = many clients, few server connections', 'PgBouncer pool modes: session, transaction (most used), statement'],
      analogy: 'A restaurant with 8 cooks. Letting 500 customers walk into the kitchen makes everything slower. A host seats them and passes orders to the cooks one at a time.' },
    { t: 'viz', h: 'Many clients, few connections', body: 'An application opens 400 client connections. With PgBouncer in transaction mode, the database sees only 20.',
      size: [800, 280],
      nodes: {
        apps: { x: 100, y: 140, label: '400 clients', w: 150, sub: 'app instances', kind: 'a' },
        pb: { x: 400, y: 140, label: 'PgBouncer', w: 170, sub: 'transaction mode', shape: 'pill', kind: 'b' },
        pg: { x: 690, y: 140, label: 'PostgreSQL', w: 160, sub: '0 backends', shape: 'db', kind: 'c' }
      },
      edges: [['apps', 'pb'], ['pb', 'pg']], vars: { 'server connections': 0 },
      steps: [
        { cap: 'Every client connects to PgBouncer, not to Postgres. PgBouncer holds the 400 cheap client connections.', do: [['send', 'apps', 'pb', '400 connects', 'ok'], ['set', 'pb', { sub: '400 clients', state: 'ok' }]] },
        { cap: 'Client 17 sends BEGIN … UPDATE …. PgBouncer borrows one of its 20 server connections for it.', do: [['send', 'pb', 'pg', 'BEGIN … UPDATE', 'ok'], ['set', 'pg', { sub: '1 backend busy', state: 'active' }], ['var', 'server connections', 1]] },
        { cap: 'At COMMIT, the server connection goes straight back to the pool. Client 17 stays connected but holds nothing.', do: [['send', 'pg', 'pb', 'COMMIT', 'ok'], ['set', 'pg', { sub: 'idle' }]] },
        { cap: 'At peak, 20 transactions run at once and 380 clients wait their turn for a free server connection, usually milliseconds.', do: [['set', 'pg', { sub: '20 backends busy', state: 'ok' }], ['set', 'pb', { sub: '20 running · 380 waiting' }], ['var', 'server connections', 20]] },
        { cap: 'The catch: session state does not follow the client. SET, session advisory locks, LISTEN and temporary tables break in transaction mode.', do: [['set', 'pb', { state: 'warn', sub: 'no session state' }], ['focus', 'pb']] }
      ],
      predict: { at: 3, q: 'Up to 400 clients are connected, and the pool has 20 server connections. How many backends does PostgreSQL run?', options: ['At most 20 (plus a few of its own)', '400, one per client', '1, shared by everyone', '20 per client'], answer: 0, why: 'The point of the pool is that the database sees only the pool\'s server connections, however many clients connect to the pooler. Each server connection is one backend process.' } },
    { t: 'quiz', q: 'Which statement about connections in PostgreSQL is correct?',
      options: ['Each client connection is served by its own backend process', 'All client connections share a single worker thread', 'A connection uses no memory while it is idle', 'max_connections only limits connections that are running a query'], answer: 0,
      why: 'PostgreSQL forks one backend process per connection (it is process-per-connection, not thread-per-connection), which is why connection counts matter and why poolers are common.',
      whyNot: { 1: 'There is no shared worker thread; every connection has its own process.', 2: 'An idle backend still holds its process, caches and catalog memory (roughly several MB).', 3: 'max_connections counts every open connection, idle or not.' } },
    { t: 'play', kind: 'controls', h: 'Try it: survive the traffic spike',
      body: 'A model of one database server (default max_connections = 100; each backend costs about 10 MB; throughput peaks near 3 active queries per CPU core). Pick how clients connect, then break it with a traffic spike.',
      size: [800, 270],
      init: () => ({ v: { mode: PQ4_MODES[0], clients: 80, cores: 8, pool: 20 }, sawRefused: false, sawPooled: false, sawOver: false }),
      controls: [
        { id: 'mode', type: 'select', label: 'How clients connect', options: PQ4_MODES },
        { id: 'clients', type: 'range', label: 'Client connections', min: 20, max: 2000, step: 20, value: 80 },
        { id: 'cores', type: 'range', label: 'CPU cores', min: 4, max: 32, step: 4, value: 8 },
        { id: 'pool', type: 'range', label: 'Pool size (server connections)', min: 5, max: 200, step: 5, value: 20 },
        { id: 'spike', type: 'button', label: 'Traffic spike ×5', tone: 'bad', run(s) { s.v.clients = Math.min(2000, s.v.clients * 5); PQ4_seen(s); } }
      ],
      update(s) { PQ4_seen(s); },
      readout: s => { const r = PQ4_pool(s.v); return [['PostgreSQL backends', r.backends + (r.refused ? ' (full: new clients get "too many clients")' : '')], ['Backend memory', '~' + r.mem + ' MB'], ['Relative throughput', r.rel + '% of the peak'], ['Clients', r.note], ['Sweet spot', 'about ' + r.sweet + ' active connections']]; },
      view: s => {
        const r = PQ4_pool(s.v), pooled = s.v.mode !== PQ4_MODES[0];
        return { nodes: {
          apps: { x: 100, y: 130, label: s.v.clients + ' clients', w: 150, kind: 'a', state: r.refused ? 'bad' : undefined },
          pb: { x: 390, y: 130, label: pooled ? (s.v.mode === PQ4_MODES[1] ? 'App pool' : 'PgBouncer') : 'no pool', w: 160, sub: pooled ? s.v.pool + ' server conns' : 'direct', shape: 'pill', kind: 'b', state: pooled ? 'ok' : 'off' },
          pg: { x: 680, y: 130, label: 'PostgreSQL', w: 170, sub: r.backends + ' backends · ' + r.rel + '%', shape: 'db', kind: 'c', state: r.refused ? 'bad' : r.rel < 70 ? 'warn' : 'ok' }
        }, edges: [['apps', 'pb', { dash: !pooled }], ['pb', 'pg']] };
      },
      goals: [
        { text: 'Direct connections, 500 clients: Postgres runs out of connections and refuses clients', check: s => s.sawRefused, solve: [{ mode: PQ4_MODES[0], clients: 500 }] },
        { text: 'Put PgBouncer (transaction mode) in front, with the same 500 clients: nothing is refused, 20 backends serve everyone', check: s => s.sawPooled, solve: [{ mode: PQ4_MODES[2], pool: 20 }] },
        { text: 'Make the pool far too big (150) on 8 cores: more connections, less throughput', check: s => s.sawOver, solve: [{ pool: 150 }] }
      ],
      hints: ['Move "Client connections" to 500 with "Direct connections" selected, or press the traffic spike twice from 80.', 'Choose "PgBouncer, transaction mode" and keep the pool at 20.', 'Set the pool size to 150 with 8 cores: past about 24 active connections, throughput falls.'],
      done: 'Direct connections hit the max_connections wall; a pool of about 2 to 4 server connections per core served everybody; an oversized pool brought the contention back. Size pools from CPU cores and query time, not from the number of clients.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** raising `max_connections` to 2000 to stop "too many clients", or giving each of 20 app instances a pool of 50 (1000 backends). Memory and scheduling costs grow, and a spike still makes everything slower.\n\n**Best practice:** keep `max_connections` modest, put PgBouncer in transaction mode between apps and database, and size the server pool from cores (2 to 4 per core). In transaction mode use `SET LOCAL`, not `SET`; no session advisory locks; no `LISTEN` (use a direct connection). PgBouncer 1.21 and later can also handle protocol-level prepared statements there, with `max_prepared_statements`.',
      points: ['SET LOCAL lasts for one transaction, so it is pool-safe', 'LISTEN/NOTIFY and session advisory locks need session mode or a direct connection', 'Total server connections = pools × instances: add them up'] },
    { t: 'quiz', kind: 'multi', q: 'With PgBouncer in transaction mode, which of these do NOT work reliably, because the server connection changes between transactions?',
      options: ['SET search_path = app; at the start of a session (without LOCAL)', 'LISTEN on a channel to receive notifications', 'A session-level advisory lock (pg_advisory_lock) held across transactions', 'BEGIN; UPDATE …; COMMIT; as one normal transaction'], answer: [0, 1, 2],
      why: 'Session state lives in the server connection, and in transaction mode the client gets a different one for each transaction. A normal transaction uses a single server connection from BEGIN to COMMIT, so it works exactly as usual.',
      whyNot: { 3: 'A transaction keeps its server connection until COMMIT or ROLLBACK, which is precisely the guarantee transaction pooling is built on.' } },
    { t: 'quiz', kind: 'fill', q: 'What is the default value of max_connections in PostgreSQL?', pre: 'max_connections = ', post: '', answer: ['100'], placeholder: 'number',
      why: 'The default is 100 (SHOW max_connections;). It is a restart-required setting, and each connection costs a backend process.' },
    { t: 'recap', points: ['Each connection is a backend [[process]]; throughput peaks near 2 to 4 active queries per core.', 'A [[connection pool]] shares few server connections between many clients.', 'PgBouncer transaction mode lends a connection per transaction: no session state.', 'Size by cores, not by clients; use SET LOCAL.'],
      cheat: [['SHOW max_connections;', 'default 100'], ['SELECT count(*) FROM pg_stat_activity;', 'connections now'], ['SELECT state, count(*) FROM pg_stat_activity GROUP BY state;', 'active vs idle'], ['SET LOCAL statement_timeout = \'5s\';', 'pool-safe setting'], ['SHOW POOLS;  (PgBouncer admin console)', 'clients waiting vs servers']] }
  ]
};
function PQ4_seen(s) {
  const r = PQ4_pool(s.v);
  if (s.v.mode === PQ4_MODES[0] && r.refused) s.sawRefused = true;
  if (s.v.mode === PQ4_MODES[2] && s.v.clients >= 500 && !r.refused && r.backends <= 20) s.sawPooled = true;
  if (s.v.mode !== PQ4_MODES[0] && s.v.pool >= 150 && s.v.clients >= 500 && s.v.cores === 8 && r.rel < 60) s.sawOver = true;
}

/* ---------- Lesson 12: operating it ---------- */
function PQ4_opsView(s) {
  const sess = Object.values(s.sess || {}).filter(x => !x.dead).length, stm = Object.keys(s.stmts || {}).length, T = s.tables.orders;
  return { nodes: {
    act: { x: 130, y: 60, label: 'pg_stat_activity', w: 200, sub: sess + ' session' + (sess === 1 ? '' : 's') + ', right now', kind: 'a', state: 'ok' },
    stm: { x: 130, y: 150, label: 'pg_stat_statements', w: 200, sub: stm + ' normalised statement' + (stm === 1 ? '' : 's'), kind: 'c', state: stm ? 'ok' : 'off' },
    tab: { x: 440, y: 60, label: 'pg_stat_user_tables', w: 200, sub: T ? 'orders: seq ' + (T.cnt.seqScans || 0) + ' · idx ' + (T.cnt.idxScans || 0) : '–', kind: 'd', state: T ? 'ok' : 'off' },
    rep: { x: 440, y: 150, label: 'pg_stat_replication', w: 200, sub: (s.replicas || []).length + ' standbys attached', kind: 'b', state: (s.replicas || []).length ? 'ok' : 'off' },
    wal: { x: 690, y: 105, label: 'WAL position', w: 150, sub: 'wal_level ' + PQS_setting(s, s.sess[1], 'wal_level'), kind: 'n' }
  }, edges: [['act', 'tab', { dash: true }], ['stm', 'tab', { dash: true }], ['tab', 'wal', { dash: true }], ['rep', 'wal', { dash: true }]] };
}
const PQ4_ops = {
  id: 'pg-ops', title: 'Watching a production server', mins: 12, needs: 'pg-explain',
  goal: 'find the sessions, queries and tables that hurt, and read the basics of replication.',
  cards: [
    { t: 'read', h: 'Production is slow. Where do you look?',
      body: 'PostgreSQL publishes what it knows about itself as views. Four answer most questions. `pg_stat_activity`: what is every connection doing **right now**, and is it waiting? `pg_stat_statements`: which statements cost the most **over time**, with constants replaced by `$1`, `$2`. `pg_stat_user_tables` and `pg_stat_user_indexes`: which tables are scanned sequentially, have dead tuples, or have indexes nobody uses. And `pg_locks` for who blocks whom.\n\nFor a second server, the same [[WAL]] stream that gives crash recovery feeds a standby: [[streaming replication]]. `pg_stat_replication` on the primary shows each standby and how far behind it is.',
      points: ['pg_stat_activity = now; pg_stat_statements = history (needs shared_preload_libraries + CREATE EXTENSION)', 'pg_stat_user_tables: seq_scan, idx_scan, n_dead_tup', 'Standby = replays the primary\'s WAL; lag = sent_lsn − replay_lsn', 'A replication slot keeps WAL for a standby: an abandoned slot fills the disk'],
      analogy: 'A car dashboard plus the service history. The dashboard (pg_stat_activity) shows what is happening this second; the service log (pg_stat_statements) shows which trips cost the most fuel.' },
    { t: 'viz', h: 'From symptom to fix', body: 'Users report that "the site is slow". Follow the path an engineer takes with the statistics views.',
      size: [800, 270],
      nodes: {
        sym: { x: 90, y: 135, label: 'Symptom', w: 120, sub: 'slow pages', shape: 'pill', kind: 'n' },
        act: { x: 270, y: 60, label: 'pg_stat_activity', w: 190, sub: 'not looked at yet', kind: 'a', state: 'off' },
        stm: { x: 270, y: 210, label: 'pg_stat_statements', w: 190, sub: 'not looked at yet', kind: 'c', state: 'off' },
        why: { x: 520, y: 135, label: 'EXPLAIN (ANALYZE)', w: 180, sub: 'why is it slow?', kind: 'b', state: 'off' },
        fix: { x: 710, y: 135, label: 'Fix', w: 130, sub: 'index or query', shape: 'pill', kind: 'd', state: 'off' }
      },
      edges: [['sym', 'act'], ['sym', 'stm'], ['act', 'why', { dash: true }], ['stm', 'why', { dash: true }], ['why', 'fix', { dash: true }]],
      steps: [
        { cap: 'Is something slow right now, or has it always been? pg_stat_activity shows each session\'s state, wait event and query.', do: [['set', 'act', { state: 'active', sub: '38 active · 1 idle in transaction' }]] },
        { cap: 'Many sessions waiting with wait_event_type = Lock means one blocker; many active ones means load. Either way, you now have query texts.', do: [['set', 'act', { state: 'ok' }], ['send', 'act', 'why', 'suspect query', 'ok']] },
        { cap: 'For "always slow" look at history: pg_stat_statements totals time per normalised query. One statement owns 60% of total_exec_time.', do: [['set', 'stm', { state: 'active', sub: 'top: WHERE customer_id = $1' }]] },
        { cap: 'EXPLAIN (ANALYZE) on that query shows a sequential scan removing 99.9% of the rows: a missing index.', do: [['set', 'stm', { state: 'ok' }], ['send', 'stm', 'why', 'worst query', 'ok'], ['set', 'why', { state: 'active', sub: 'Seq Scan, 99.9% removed' }]] },
        { cap: 'CREATE INDEX CONCURRENTLY fixes it without blocking writes. Compare the statement\'s mean time before and after.', do: [['set', 'why', { state: 'ok' }], ['set', 'fix', { state: 'ok', sub: 'index added' }], ['send', 'why', 'fix', 'index', 'ok']] }
      ],
      predict: { at: 1, q: 'In pg_stat_activity, 40 sessions show wait_event_type = Lock and none is using CPU. What is the most likely situation?', options: ['One session holds a lock the others wait for: find and fix the blocker', 'The server has run out of CPU', 'The disk is slow', 'Autovacuum is running'], answer: 0, why: 'Waiting on a Lock (not CPU, IO or LWLock) means sessions are queued behind a lock. The head of the chain is the session that does not wait but is blocking others: find it with pg_blocking_pids().' } },
    { t: 'quiz', q: 'You need to find which queries consumed the most total time over the last day. Which view do you use?',
      options: ['pg_stat_statements, ordered by total_exec_time', 'pg_stat_activity, which lists the queries running now', 'pg_locks, which lists current lock holders', 'pg_stat_replication, which lists standby servers'], answer: 0,
      why: 'pg_stat_statements accumulates calls, time and rows per normalised statement since the last reset. It needs the extension to be loaded (shared_preload_libraries) and created in the database.',
      whyNot: { 1: 'pg_stat_activity is a snapshot of right now. A query that finished a second ago is gone.', 2: 'pg_locks describes locks at this moment, not history.', 3: 'pg_stat_replication is about standbys and their replication lag.' } },
    { t: 'cmds', list: ['SELECT', 'pg_stat_statements', 'pg_stat_activity', 'count()', 'pg_stat_user_tables', 'pg_stat_replication', 'pg_replication_slots', 'SHOW', 'left()'] },
    { t: 'play', kind: 'terminal', h: 'Try it: triage a quiet server',
      body: 'The server runs `pg_stat_statements` and has an `orders` table (2,000 rows, no secondary index). Run a little workload, then find the expensive statements, the table that is read by sequential scans, and check replication.',
      size: [800, 330], prompt: 'lab=#',
      welcome: 'psql (19.0). pg_stat_statements is loaded and was just reset. No standby is attached.',
      init: () => PQL_init('pg-ops'),
      cmds: PQL_cmds(),
      try: ['SELECT * FROM orders WHERE customer_id = 7;', "SELECT count(*) FROM orders WHERE status = 'pending';", "SELECT calls, rows, left(query, 52) AS query FROM pg_stat_statements WHERE query LIKE '%FROM orders%' ORDER BY calls DESC, query;", 'SELECT relname, seq_scan, idx_scan, n_live_tup FROM pg_stat_user_tables;', 'SELECT * FROM pg_stat_replication;', 'SHOW wal_level;'],
      view: PQ4_opsView,
      goals: [
        { text: 'Run two lookups by customer_id and one count, then see them in pg_stat_statements: the lookups share one normalised entry with calls = 2', check: s => PQL_sawOk(s, /pg_stat_statements/, /\b2\s*\|\s*\d+\s*\|\s*SELECT \* FROM orders WHERE customer_id = \$1/),
          solve: ['SELECT * FROM orders WHERE customer_id = 7;', 'SELECT * FROM orders WHERE customer_id = 8;', "SELECT count(*) FROM orders WHERE status = 'pending';", "SELECT calls, rows, left(query, 52) AS query FROM pg_stat_statements WHERE query LIKE '%FROM orders%' ORDER BY calls DESC, query;"] },
        { text: 'Ask pg_stat_user_tables how orders is read: sequential scans are high, index scans zero', check: s => PQL_sawOk(s, /pg_stat_user_tables/, /orders\s*\|\s*[1-9]\d*\s*\|\s*0\s*\|/),
          solve: ['SELECT relname, seq_scan, idx_scan, n_live_tup FROM pg_stat_user_tables;'] },
        { text: 'Check connections by state, then replication: no standby is attached and wal_level is replica', check: s => PQL_sawOk(s, /pg_stat_activity/, /active\s*\|\s*1/) && PQL_sawOk(s, /pg_stat_replication/, /\(0 rows\)/) && PQL_sawOk(s, /^SHOW wal_level/i, /replica/),
          solve: ["SELECT state, count(*) FROM pg_stat_activity WHERE backend_type = 'client backend' GROUP BY state;", 'SELECT * FROM pg_stat_replication;', 'SHOW wal_level;', 'SELECT slot_name FROM pg_replication_slots;'] }
      ],
      hints: ['Run SELECT * FROM orders WHERE customer_id = 7; and again with 8. Then query pg_stat_statements: the constants are replaced by $1, so both runs count as one statement.', 'SELECT relname, seq_scan, idx_scan, n_live_tup FROM pg_stat_user_tables; (statistics are flushed about a second after the queries).', 'SELECT * FROM pg_stat_replication; returns zero rows on a server with no standby. SHOW wal_level; prints replica.'],
      done: 'Two statements with different constants became one entry, so you can rank by total time. orders has only sequential scans: an index on customer_id is the first thing to try. A server with no standby shows an empty pg_stat_replication, and wal_level = replica is what allows streaming replication to be added later.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** flying blind: no `pg_stat_statements`, no slow-query log, `log_lock_waits` off, so the first outage is the first time anyone looks. And with replication: removing a standby but not its replication slot. WAL piles up on the primary until the disk fills.\n\n**Best practice:** load `pg_stat_statements` from day one (`shared_preload_libraries`, restart, `CREATE EXTENSION`), set `log_min_duration_statement = 500ms` and `log_lock_waits`. Alert on replication lag, `age(datfrozenxid)`, idle-in-transaction time and slot WAL (`pg_replication_slots`, `max_slot_wal_keep_size`). Test failover and restore before you need them.',
      points: ['pg_stat_statements_reset() clears the statistics', 'Monitor lag and slot WAL, not only "is the standby up"', 'Replication is not a backup: a DROP TABLE replicates too'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about pg_stat_statements are true?',
      options: ['It groups executions of the same statement shape, with constants replaced by $1, $2 …', 'It records calls, total and mean execution time and rows returned per statement', 'It works without any configuration in a default installation', 'It lists the queries running right now, like pg_stat_activity'], answer: [0, 1],
      why: 'pg_stat_statements is the history view: normalised text, call counts and timing totals. It must be added to shared_preload_libraries (needs a restart) and created with CREATE EXTENSION. "Running right now" is pg_stat_activity.',
      whyNot: { 2: 'It needs shared_preload_libraries and CREATE EXTENSION. Without them the view does not exist.', 3: 'That is pg_stat_activity. pg_stat_statements only records a statement after it has finished.' } },
    { t: 'quiz', kind: 'order', q: 'Order a sensible response to the report "the database got slow ten minutes ago".',
      items: ['Look at pg_stat_activity for blocked sessions, long-running queries and idle-in-transaction sessions', 'Find the head of any lock chain with pg_blocking_pids() and decide whether to wait, cancel or terminate it', 'Use pg_stat_statements to see which queries cost the most, then EXPLAIN (ANALYZE) the worst one', 'Apply the fix (index, rewrite, setting) and watch the same views to confirm it worked'],
      why: 'Start with what is happening right now, remove any blocker, then work from history to the cause, and verify with the same views you used to find the problem.' },
    { t: 'recap', points: ['pg_stat_activity shows now; [[pg_stat_statements]] shows history; pg_stat_user_tables shows how tables are read.', 'A standby replays the primary\'s [[WAL]]; pg_stat_replication shows the lag.', 'Abandoned replication slots keep WAL forever.', 'Turn on statistics and logging before you need them.'],
      cheat: [['SELECT pid, state, wait_event_type, query FROM pg_stat_activity;', 'what is running now'], ['SELECT query, calls, total_exec_time FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;', 'most expensive queries'], ['SELECT relname, seq_scan, idx_scan, n_dead_tup FROM pg_stat_user_tables;', 'how tables are read'], ['SELECT * FROM pg_stat_replication;', 'standbys and lag'], ['SELECT slot_name, wal_status FROM pg_replication_slots;', 'slots holding WAL']] }
  ]
};

const PQ4 = { title: 'Running it', desc: 'Stage 4. Locks and deadlocks, connection pooling, and the statistics views and replication basics of a production server.', lessons: [PQ4_locks, PQ4_pooling, PQ4_ops] };
