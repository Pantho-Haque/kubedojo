// Module 2: storage upkeep. TOAST for big values; the write-ahead log and checkpoints; vacuum, bloat and transaction id wraparound.
// Every top-level name starts with PQ2_.

/* ---------- Lesson 4: TOAST ---------- */
// One row of the docs table as a node: how its text column is stored.
function PQ2_toastView(s) {
  const T = s.tables.docs;
  if (!T || !T.pages.length) return { nodes: { none: { x: 400, y: 100, label: 'No table yet', w: 240, sub: 'CREATE TABLE docs …', kind: 'n', state: 'off' } }, edges: [] };
  const rows = []; for (const l of T.pages[0].lp) if (l.f === 1 && l.t.xmax === 0) rows.push(l.t);
  const nodes = { heap: { x: 150, y: 120, label: 'docs (heap)', w: 150, sub: PQL_kb(T.pages.length * 8192), shape: 'db', kind: 'c' }, toast: { x: 650, y: 120, label: 'TOAST table', w: 160, sub: 'no chunks', shape: 'db', kind: 'd', state: 'off' } }, edges = []; let chunks = 0;
  rows.slice(0, 4).forEach((t, i) => {
    const ti = t.toast && t.toast[1], how = !ti ? 'inline' : ti.ext ? 'out of line' : 'compressed' + (ti.comp ? ' ' + ti.raw + '→' + (ti.comp + 8) : '');
    nodes['r' + i] = { x: 400, y: 30 + i * 70, label: 'id ' + t.v[0], w: 170, sub: how, kind: 'a', state: ti && ti.ext ? 'warn' : 'ok' };
    edges.push(['heap', 'r' + i, { dash: true }]); if (ti && ti.ext) { edges.push(['r' + i, 'toast', { label: Math.ceil(ti.stored / 1996) + ' chunks', tone: 'warn' }]); chunks += Math.ceil(ti.stored / 1996); }
  });
  if (chunks) { nodes.toast.sub = chunks + ' chunks'; nodes.toast.state = 'ok'; }
  return { nodes, edges, vars: { table: PQL_kb(PQ2_size(s, 'docs')) } };
}
function PQ2_size(s, nm) { return PQS_tableSize(s, s.tables[nm]) + PQS_indexesSize(s, s.tables[nm]); }
const PQ2_toast = {
  id: 'pg-toast', title: 'TOAST: how big values fit', mins: 11, needs: 'pg-heap',
  goal: 'explain how a 100 MB value fits in an 8 kB page, and when a column is compressed or moved out of line.',
  cards: [
    { t: 'read', h: 'A page is 8 kB. Your JSON document is 5 MB.',
      body: 'A tuple must fit inside one page, yet a `text` or `jsonb` column can hold up to 1 GB. The trick is [[TOAST]] (The Oversized-Attribute Storage Technique).\n\nWhen a row grows past about 2 kB, Postgres first tries to **compress** its largest columns. If the row is still too big, it moves them **out of line**: it cuts the value into chunks of about 2 kB, stores them in a hidden TOAST table that belongs to your table, and leaves an 18-byte pointer in the row.\n\nA query that never reads the big column never touches the TOAST table. That is why `SELECT id FROM docs` stays fast, and `SELECT *` does not.',
      points: ['Threshold: a row above about 2 kB (2032 bytes on 8 kB pages)', 'Step 1 compress (lz4 here, or pglz), step 2 move out of line', 'Chunks live in pg_toast.pg_toast_<oid>, indexed by value id and chunk number', 'Only variable-length types (text, bytea, jsonb, arrays) are toastable'],
      analogy: 'A filing cabinet drawer that fits one folder per slot. A thick report goes to the archive room in numbered boxes, and the folder in the drawer holds a slip saying which boxes.' },
    { t: 'viz', h: 'Three rows, three fates', body: 'A `docs` table with one text column. Row 1 holds 100 bytes, row 2 holds 100,000 repeated characters, row 3 holds 6,400 characters of random-looking text (md5 hashes).',
      size: [800, 300],
      nodes: {
        heap: { x: 130, y: 150, label: 'docs (heap)', w: 150, sub: '8 kB page', shape: 'db', kind: 'c' },
        r1: { x: 400, y: 50, label: 'row 1: 100 B', w: 190, sub: 'not written yet', kind: 'a', state: 'off' },
        r2: { x: 400, y: 150, label: 'row 2: 100,000 B', w: 190, sub: 'not written yet', kind: 'a', state: 'off' },
        r3: { x: 400, y: 250, label: 'row 3: 6,400 B', w: 190, sub: 'not written yet', kind: 'a', state: 'off' },
        toast: { x: 690, y: 250, label: 'TOAST table', w: 170, sub: 'empty', shape: 'db', kind: 'd', state: 'off' }
      },
      edges: [['heap', 'r1', { dash: true }], ['heap', 'r2', { dash: true }], ['heap', 'r3', { dash: true }]],
      steps: [
        { cap: 'Row 1 is 100 bytes: far below 2 kB. It is stored inline, as is, with a 1-byte length header.', do: [['set', 'r1', { state: 'ok', sub: 'inline · 101 B' }]] },
        { cap: 'Row 2 is 100,000 bytes, over the threshold. Postgres tries lz4 compression on the big column first.', do: [['set', 'r2', { state: 'active', sub: 'compressing…' }]] },
        { cap: 'A run of identical characters compresses extremely well: 100,000 bytes become 411. That fits in the page, so it stays inline.', do: [['set', 'r2', { state: 'ok', sub: 'inline, lz4 · 411 B' }]] },
        { cap: 'Row 3 is 6,400 bytes of hex text. Compression barely helps, so Postgres gives up and stores it uncompressed.', do: [['set', 'r3', { state: 'active', sub: 'compression saves ~0' }]] },
        { cap: 'The value goes out of line: cut into 4 chunks of up to 1,996 bytes in the TOAST table. The heap row keeps only a pointer.', do: [['set', 'r3', { state: 'warn', sub: 'pointer → 4 chunks' }], ['set', 'toast', { state: 'ok', sub: '4 chunks' }], ['link', 'r3', 'toast', { label: 'pointer', tone: 'warn' }]] },
        { cap: 'SELECT id FROM docs reads none of this. SELECT body detoasts: it fetches the 4 chunks, joins them and decompresses.', do: [['focus', 'heap', 'r3', 'toast']] }
      ],
      predict: { at: 2, q: 'Row 2 holds 100,000 identical characters. How big is it in the table after TOAST handled it?', options: ['About 400 bytes, compressed inline', 'Still 100,000 bytes, moved to the TOAST table', '8 kB: one full page', '18 bytes: only a pointer'], answer: 0, why: 'Compression runs first. Repetitive data shrinks so much that it fits in the row, so no TOAST table access is needed at all. Only data that stays too big after compression goes out of line.' } },
    { t: 'quiz', q: 'Why can PostgreSQL store a 50 MB text value in one column when a page is only 8 kB?',
      options: ['Large values are compressed and/or cut into chunks stored in a separate TOAST table, leaving a pointer in the row', 'Pages grow automatically to fit the largest row', 'Rows may span several consecutive pages in the table file', 'Large values are stored in a separate file on the operating system file system, outside the database'], answer: 0,
      why: 'A tuple must fit in one page, so values over about 2 kB are compressed, and if still too big, split into roughly 2 kB chunks in the table\'s TOAST relation. The row only keeps a small pointer.',
      whyNot: { 1: 'Page size is fixed when the cluster is built (8 kB by default). It never changes per row.', 2: 'A heap tuple never crosses a page boundary. That is exactly the problem TOAST solves.', 3: 'The chunks live inside the database in an ordinary (hidden) table, with WAL, MVCC and backups like any other.' } },
    { t: 'cmds', list: ['CREATE TABLE', 'INSERT INTO', 'repeat()', 'SELECT', 'pg_column_size()', 'pg_column_compression()', 'string_agg()', 'md5()', 'generate_series()', 'pg_total_relation_size()', 'ALTER TABLE', '\\d+'] },
    { t: 'play', kind: 'terminal', h: 'Try it: compress it, or push it out of line',
      body: 'Store three kinds of value in a `docs` table and ask Postgres how big each one really is with `pg_column_size`. Then change the storage strategy of the column.',
      size: [800, 330], prompt: 'lab=#',
      welcome: 'psql (19.0). Empty database. default_toast_compression is lz4.',
      init: () => PQL_init('pg-toast'),
      cmds: PQL_cmds(),
      try: ['CREATE TABLE docs (id int PRIMARY KEY, body text);', "INSERT INTO docs VALUES (1, repeat('x', 100));", "INSERT INTO docs VALUES (2, repeat('x', 100000));", 'SELECT id, pg_column_size(body), pg_column_compression(body) FROM docs ORDER BY id;', "SELECT pg_total_relation_size('docs');", '\\d+ docs'],
      view: PQ2_toastView,
      goals: [
        { text: 'Insert a 100-byte and a 100,000-byte value, and show that the big one is stored compressed (lz4, about 411 bytes)', check: s => PQL_sawOk(s, /pg_column_size/, /411\s*\|\s*lz4/),
          solve: ['CREATE TABLE docs (id int PRIMARY KEY, body text);', "INSERT INTO docs VALUES (1, repeat('x', 100));", "INSERT INTO docs VALUES (2, repeat('x', 100000));", 'SELECT id, pg_column_size(body), pg_column_compression(body) FROM docs ORDER BY id;'] },
        { text: 'Insert 6,400 bytes that do not compress, and see that the table now owns a TOAST table (total size 49152)', check: s => PQL_sawOk(s, /pg_total_relation_size/, /49152/) && PQL_saw(s, /^\s*3\s*\|\s*6400\s*\|\s*$/m),
          solve: ["INSERT INTO docs SELECT 3, string_agg(md5(g::text), '') FROM generate_series(1, 200) g;", 'SELECT id, pg_column_size(body), pg_column_compression(body) FROM docs ORDER BY id;', "SELECT pg_total_relation_size('docs');"] },
        { text: 'Switch the column to SET STORAGE EXTERNAL and store 100,000 characters again: now it is out of line and not compressed', check: s => PQL_saw(s, /^\s*4\s*\|\s*100000\s*\|\s*$/m),
          solve: ['ALTER TABLE docs ALTER COLUMN body SET STORAGE EXTERNAL;', "INSERT INTO docs VALUES (4, repeat('y', 100000));", 'SELECT id, pg_column_size(body), pg_column_compression(body) FROM docs ORDER BY id;'] }
      ],
      hints: ['CREATE TABLE docs (id int PRIMARY KEY, body text); then INSERT with repeat(\'x\', 100000).', 'string_agg(md5(g::text), \'\') over generate_series(1, 200) builds 6,400 bytes of hex that lz4 cannot shrink. Then ask pg_total_relation_size(\'docs\').', 'ALTER TABLE docs ALTER COLUMN body SET STORAGE EXTERNAL; affects NEW rows only. Insert again and compare pg_column_size.'],
      done: 'Repetitive data shrank 250 times and stayed inline. Random text went out of line in chunks (the TOAST table and its index appear in the total). With EXTERNAL you skip compression: useful when you slice big values with substr(), because slices of an uncompressed value can be fetched without reading all chunks.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `SELECT *` on a table with big `jsonb` or `text` columns, from an API that only shows three fields. Every row detoasts every big column: extra reads, decompression and network traffic. The same goes for updating such a row: changing a small column of a row with a big out-of-line value does **not** rewrite the TOAST data, but changing the big value itself writes all of it again.\n\n**Best practice:** select only the columns you need, put rarely-read blobs in their own table if you scan the rest often, and keep an eye on `pg_total_relation_size` (heap + TOAST + indexes), not just `pg_relation_size`, which counts only the main heap file.',
      points: ['pg_relation_size = main heap file only; pg_total_relation_size = heap + TOAST + indexes', 'SET STORAGE EXTERNAL = no compression; MAIN = compress, avoid out-of-line; PLAIN = neither', 'The 1 GB limit applies to one value'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about TOAST in PostgreSQL are true?',
      options: ['SELECT id FROM docs does not read the TOAST data of the big column', 'A row above about 2 kB triggers compression and/or moving large values out of line', 'Every column of every type over 100 bytes is moved to the TOAST table', 'A single field value can be at most 1 GB'], answer: [0, 1, 3],
      why: 'TOAST only applies to variable-length types and only when the row exceeds the threshold (about 2 kB). Columns you do not select are never detoasted, and 1 GB is the maximum size of one value.',
      whyNot: { 2: 'Fixed-width columns such as integers are never toasted, and no byte count of 100 triggers anything. The trigger is the whole row exceeding about 2 kB.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the command so the column stores values without compression, but still moves large values to the TOAST table.', pre: 'ALTER TABLE docs ALTER COLUMN body SET STORAGE ', post: ';', answer: ['EXTERNAL'], placeholder: 'strategy',
      why: 'EXTENDED (the default for text) allows compression and out-of-line storage. EXTERNAL allows out-of-line only; MAIN prefers compression and in-line; PLAIN allows neither.' },
    { t: 'recap', points: ['A row above about 2 kB is compressed first, then large values go out of line.', 'Out-of-line values live in chunks (about 2 kB) in a hidden [[TOAST]] table; the row keeps a pointer.', 'Queries that skip the big column never read it.', '`pg_total_relation_size` includes the TOAST table and indexes.'],
      cheat: [["SELECT pg_column_size(body) FROM docs;", 'stored size of a value'], ['SELECT pg_column_compression(body) FROM docs;', 'lz4, pglz, or empty (uncompressed)'], ["SELECT pg_total_relation_size('docs');", 'heap + TOAST + indexes'], ['ALTER TABLE docs ALTER COLUMN body SET STORAGE EXTERNAL;', 'no compression, new rows only'], ['\\d+ docs', 'shows the Storage column']] }
  ]
};

/* ---------- Lesson 5: WAL and checkpoints (controls) ---------- */
// A deliberately simple model. Assumptions are shown to the learner: 2 kB of WAL per commit, replay at 100 MB/s, max_wal_size 1 GB.
const PQ2_CKPT = { '30 s': 30, '5 min': 300, '30 min': 1800 };
function PQ2_wal(v) {
  const rate = v.tps * 2 / 1024;                       // MB of WAL per second
  const timed = PQ2_CKPT[v.ckpt], byVolume = 1024 / 2.9 / Math.max(rate, 0.001); // a checkpoint also starts at about max_wal_size / (2 + 0.9) of WAL
  const cycle = Math.min(timed, byVolume), forced = byVolume < timed;
  const mb = Math.round(rate * cycle);                 // worst case: the plug is pulled just before the next checkpoint
  return { cycle: Math.round(cycle), forced, mb, recover: Math.max(1, Math.round(mb / 100)), lost: v.sync ? 0 : Math.round(v.tps * 0.6) };
}
const PQ2_wal_lesson = {
  id: 'pg-wal', title: 'The write-ahead log and checkpoints', mins: 12, needs: 'pg-heap',
  goal: 'explain why a committed transaction survives a crash, and what synchronous_commit and checkpoints trade.',
  cards: [
    { t: 'read', h: 'COMMIT returned. The power went out. Is the row there?',
      body: 'Data pages are written to the table files lazily, long after `COMMIT`. If that were the only copy, a crash would lose every recent commit. So before anything else, Postgres appends a description of every change to the [[WAL]] (write-ahead log), and flushes it to disk before `COMMIT` returns. Sequential appends are cheap; scattered page writes are not.\n\nAfter a crash, the server starts at the last [[checkpoint]] and replays the WAL: it re-applies every logged change to the pages. A checkpoint is the moment when all dirty pages have been written out, so older WAL is no longer needed.',
      points: ['Rule: WAL reaches disk before the data page and before COMMIT returns', 'Checkpoint = flush all dirty pages, then remember "replay from here"', 'Crash recovery = replay WAL since the last checkpoint', 'The same WAL feeds replicas and point-in-time recovery'],
      analogy: 'A shop keeps a till roll. Every sale is printed on the roll first; the stock ledger is updated later. After a power cut you rebuild the ledger from the last end-of-day balance by re-reading the roll.' },
    { t: 'viz', h: 'COMMIT, crash, recovery', body: 'One transaction updates a row. The data page changes only in memory (shared buffers) until a checkpoint writes it.',
      size: [800, 300],
      nodes: {
        cl: { x: 90, y: 150, label: 'Client', w: 110, shape: 'pill', kind: 'a' },
        buf: { x: 300, y: 60, label: 'Shared buffers', w: 170, sub: 'page v1', shape: 'db', kind: 'c' },
        wal: { x: 300, y: 240, label: 'WAL file', w: 170, sub: 'empty', shape: 'db', kind: 'd' },
        df: { x: 640, y: 60, label: 'Table file', w: 170, sub: 'page v1', shape: 'db', kind: 'n' },
        ck: { x: 640, y: 240, label: 'Checkpoint', w: 170, sub: 'idle', shape: 'pill', kind: 'b', state: 'off' }
      },
      edges: [['cl', 'buf'], ['cl', 'wal'], ['buf', 'df', { dash: true }], ['ck', 'df', { dash: true }]],
      steps: [
        { cap: 'UPDATE: the page in shared buffers becomes v2 (dirty). The change is not in the table file yet.', do: [['send', 'cl', 'buf', 'UPDATE', 'ok'], ['set', 'buf', { sub: 'page v2 (dirty)', state: 'warn' }]] },
        { cap: 'At the same time a WAL record is appended to the log: "page X, row 1: balance 100 → 90".', do: [['send', 'cl', 'wal', 'record', 'ok'], ['set', 'wal', { sub: 'record: update row 1' }]] },
        { cap: 'COMMIT: Postgres appends a commit record and fsyncs the WAL. Only then does COMMIT return to the client.', do: [['set', 'wal', { sub: 'update + COMMIT (fsynced)', state: 'ok' }], ['send', 'wal', 'cl', 'COMMIT ok', 'ok']] },
        { cap: 'The server crashes. Memory is gone: the table file still holds page v1, but the WAL holds the committed change.', do: [['set', 'buf', { sub: 'lost', state: 'bad' }], ['set', 'cl', { state: 'bad' }]] },
        { cap: 'On restart, recovery replays the WAL from the last checkpoint: it re-applies "balance 90" to page v1 and writes v2.', do: [['send', 'wal', 'df', 'replay', 'ok'], ['set', 'df', { sub: 'page v2', state: 'ok' }], ['set', 'buf', { sub: 'page v2', state: 'ok' }]] },
        { cap: 'At each normal checkpoint, dirty pages are flushed, and WAL older than the redo point can be recycled.', do: [['set', 'ck', { sub: 'flush dirty pages', state: 'active' }], ['send', 'ck', 'df', 'write pages', 'ok']] }
      ],
      predict: { at: 4, q: 'After the crash, the table file still holds the OLD page. What happens to the committed update?', options: ['It is re-applied from the WAL during recovery', 'It is lost, because the data page was never written', 'The client must resend it', 'The database refuses to start until an administrator repairs it'], answer: 0, why: 'This is the point of the write-ahead rule. The commit record was flushed to the WAL before COMMIT returned, so recovery can always rebuild the page from the log.' } },
    { t: 'quiz', q: 'A transaction commits, and the server crashes 1 ms later, before any data page reaches the table file. synchronous_commit is on. After restart, the committed row is…',
      options: ['Present: crash recovery replays it from the WAL', 'Lost: the data page was never written', 'Present only if the checkpoint happened first', 'Present only if the client retries the transaction'], answer: 0,
      why: 'With synchronous_commit on, COMMIT does not return until the commit record is flushed to the WAL. Recovery replays the WAL after the last checkpoint, so the change reappears.',
      whyNot: { 1: 'Data pages are written lazily on purpose. Durability comes from the WAL, not from the table file.', 2: 'The checkpoint only limits how far back replay starts. Changes after it are replayed from the WAL.', 3: 'The client received "COMMIT" so the server guarantees the change. Retrying would duplicate it.' } },
    { t: 'play', kind: 'controls', h: 'Try it: pull the plug',
      body: 'A model of a busy server (every commit writes about 2 kB of WAL, recovery replays 100 MB per second, `max_wal_size` is 1 GB). Change the settings, then pull the plug at the worst moment: just before the next checkpoint.',
      size: [800, 270],
      init: () => ({ v: { sync: true, ckpt: '5 min', tps: 200 }, crashed: null, sawKeep: false, sawLost: false, sawForced: false }),
      controls: [
        { id: 'sync', type: 'toggle', label: 'synchronous_commit = on', value: true },
        { id: 'ckpt', type: 'select', label: 'checkpoint_timeout', options: Object.keys(PQ2_CKPT) },
        { id: 'tps', type: 'range', label: 'Commits per second', min: 50, max: 4000, step: 50, value: 200 },
        { id: 'crash', type: 'button', label: 'Pull the plug', tone: 'bad', run(s, io) {
          const r = PQ2_wal(s.v); s.crashed = r; io.send('srv', 'disk', 'WAL replay', r.lost ? 'warn' : 'ok');
          if (s.v.sync && r.lost === 0) s.sawKeep = true; if (!s.v.sync && r.lost > 0) s.sawLost = true;
        } }
      ],
      update(s) { s.crashed = null; const r = PQ2_wal(s.v); if (r.forced) s.sawForced = true; },
      readout: s => { const r = PQ2_wal(s.v); return [['Checkpoint every', r.cycle + ' s' + (r.forced ? ' (cut short by max_wal_size)' : '')], ['WAL between checkpoints', r.mb + ' MB'], ['Commit returns', s.v.sync ? 'after the WAL fsync (about a disk flush)' : 'immediately (flush follows ≤ 3 × wal_writer_delay)']].concat(s.crashed ? [['Recovery time', s.crashed.recover + ' s'], ['Commits lost', s.crashed.lost + (s.crashed.lost ? ' (the last ~0.6 s) · no corruption' : '')]] : [['Press', 'Pull the plug']]); },
      view: s => {
        const r = PQ2_wal(s.v), c = s.crashed;
        return { nodes: {
          app: { x: 100, y: 120, label: 'Clients', w: 130, sub: s.v.tps + ' commits/s', shape: 'pill', kind: 'a' },
          srv: { x: 330, y: 120, label: c ? 'CRASHED' : 'Server', w: 140, sub: c ? 'restarting' : s.v.sync ? 'fsync per commit' : 'async flush', kind: 'b', state: c ? 'bad' : undefined },
          wal: { x: 580, y: 50, label: 'WAL', w: 150, sub: r.mb + ' MB per cycle', shape: 'db', kind: 'd', state: r.forced ? 'warn' : undefined },
          disk: { x: 580, y: 190, label: c ? 'Recovery ' + c.recover + ' s' : 'Table files', w: 160, sub: c ? c.lost + ' commits lost' : 'every ' + r.cycle + ' s', shape: 'db', kind: 'c', state: c ? (c.lost ? 'warn' : 'ok') : undefined }
        }, edges: [['app', 'srv'], ['srv', 'wal', { dash: !s.v.sync }], ['srv', 'disk', { dash: true }]] };
      },
      goals: [
        { text: 'With synchronous_commit on, pull the plug: no committed transaction is lost', check: s => s.sawKeep, solve: ['crash'] },
        { text: 'Turn synchronous_commit off and pull the plug: recent commits vanish, but the database is consistent', check: s => s.sawLost, solve: [{ sync: false }, 'crash'] },
        { text: 'Raise the load until max_wal_size, not the timeout, decides when checkpoints happen', check: s => s.sawForced, solve: [{ sync: true, ckpt: '30 min', tps: 2000 }] }
      ],
      hints: ['The toggle starts on. Just press "Pull the plug".', 'Untick synchronous_commit and press the button again: the last 0.6 seconds of commits are gone.', 'Choose checkpoint_timeout 30 min and push commits per second above about 1,000. WAL volume reaches a third of max_wal_size first.'],
      done: 'WAL is why a commit is durable, and the checkpoint interval is why recovery is bounded. Turning synchronous_commit off trades the last fraction of a second of commits (never consistency) for lower commit latency. Short checkpoint intervals mean faster recovery but more write bursts and more full-page images in the WAL.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** turning off `fsync` or `full_page_writes` to speed up a slow database. Unlike `synchronous_commit = off`, which can lose only the very latest commits, `fsync = off` can leave the whole cluster **corrupted** after a crash, with no repair other than restoring a backup.\n\n**Best practice:** if commits are the bottleneck, use `synchronous_commit = off` for work you can redo (imports, logs), set it per transaction with `SET LOCAL`, batch many statements in one transaction, and give the WAL its own fast disk. Tune `max_wal_size` so that checkpoints are mostly triggered by the timeout, not by WAL volume: in `pg_stat_checkpointer`, `num_requested` should be small next to `num_timed`.',
      points: ['synchronous_commit = off: bounded loss, no corruption', 'fsync = off: unbounded corruption risk. Never in production', 'Watch pg_stat_checkpointer for requested vs timed checkpoints'] },
    { t: 'quiz', kind: 'order', q: 'Order what happens to a change made by UPDATE … ; COMMIT; with default settings.',
      items: ['The page is changed in shared buffers and a WAL record is added to the WAL buffers', 'The WAL is written and fsynced up to the commit record', 'COMMIT returns to the client', 'Later, the checkpointer or background writer writes the dirty page to the table file'],
      why: 'WAL first, commit second, data page last. If the machine dies between any two of these steps, recovery can rebuild everything that was committed from the WAL.' },
    { t: 'quiz', kind: 'fill', q: 'After a crash, PostgreSQL starts replaying the WAL from the point recorded by the last ______.', pre: 'the last ', post: '', answer: ['checkpoint'], placeholder: 'event',
      why: 'A checkpoint flushes every dirty page and records a redo pointer. Recovery starts replaying from there, which bounds the recovery time.' },
    { t: 'recap', points: ['Every change goes to the [[WAL]] first; COMMIT waits for the WAL flush.', 'Data pages are written lazily; a [[checkpoint]] flushes them and bounds recovery.', 'synchronous_commit = off can lose the last fraction of a second, never corrupt.', 'fsync = off can corrupt the whole cluster.'],
      cheat: [['SHOW checkpoint_timeout;', 'time between timed checkpoints (default 5min)'], ['SHOW max_wal_size;', 'soft limit that triggers early checkpoints (1GB)'], ['SET LOCAL synchronous_commit = off;', 'per transaction trade'], ['CHECKPOINT;', 'force one now'], ['SELECT num_timed, num_requested FROM pg_stat_checkpointer;', 'why checkpoints happen']] }
  ]
};

/* ---------- Lesson 6: VACUUM and bloat ---------- */
function PQ2_vacView(s) {
  const T = s.tables.logs;
  if (!T || !T.pages.length) return { nodes: { none: { x: 400, y: 100, label: 'No table yet', w: 240, sub: 'CREATE TABLE logs …', kind: 'n', state: 'off' } }, edges: [] };
  let live = 0, dead = 0; for (const p of T.pages) for (const l of p.lp) if (l.f === 1) { if (l.t.xmax) dead++; else live++; }
  return { nodes: {
    file: { x: 130, y: 110, label: 'logs file', w: 170, sub: PQL_kb(T.pages.length * 8192) + ' · ' + T.pages.length + ' pages', shape: 'db', kind: 'c', state: T.pages.length > 40 ? 'warn' : 'ok' },
    live: { x: 400, y: 60, label: 'live row versions', w: 200, sub: String(live), kind: 'c', state: 'ok' },
    dead: { x: 400, y: 160, label: 'dead row versions', w: 200, sub: String(dead), kind: 'd', state: dead ? 'warn' : 'off' },
    ratio: { x: 670, y: 110, label: dead + live ? Math.round(100 * live / (dead + live)) + '% useful' : '–', w: 170, sub: 'of stored versions', kind: 'n' }
  }, edges: [['file', 'live'], ['file', 'dead']], vars: { 'next xid': s.xid } };
}
const PQ2_vacuum = {
  id: 'pg-vacuum', title: 'VACUUM, bloat and wraparound', mins: 12, needs: 'pg-mvcc',
  goal: 'explain why tables bloat, what VACUUM does and does not give back, and why old transaction ids must be frozen.',
  cards: [
    { t: 'read', h: 'Your 5,000-row table weighs 540 kB',
      body: 'An `UPDATE` leaves the old version behind, and a `DELETE` leaves the deleted one. Once no snapshot can see those versions they are **dead tuples**: they still fill pages, and sequential scans still read them. A table that is mostly dead weight is [[bloat|bloated]].\n\n[[VACUUM]] finds dead tuples that nobody can need any more and marks their space reusable inside the same file. It also updates the visibility map (pages where every row is visible, which lets index-only scans skip the heap) and **freezes** very old rows. [[Autovacuum]] runs it for you in the background.\n\nPlain VACUUM rarely makes the file smaller. It makes the space reusable, so the file stops growing.',
      points: ['Dead tuple = version no live snapshot can see', 'VACUUM: reusable space, visibility map, freezing. No exclusive lock', 'VACUUM FULL / REPACK: rewrite the table into a new, compact file (locks)', 'Autovacuum triggers at 50 + 20% of the rows changed (defaults)'],
      analogy: 'A hotel after checkout. Housekeeping (VACUUM) cleans rooms so they can be reused, but the building does not shrink. Only rebuilding the hotel (VACUUM FULL) makes it smaller, and the guests wait outside meanwhile.' },
    { t: 'viz', h: 'Bloat, then clean-up', body: 'A table in four 8 kB pages. Pages 0–1 hold the first row versions. An UPDATE of every row writes the new versions after them.',
      size: [800, 260],
      nodes: {
        b0: { x: 120, y: 110, label: 'page 0', w: 130, sub: 'live', kind: 'c', state: 'ok' },
        b1: { x: 280, y: 110, label: 'page 1', w: 130, sub: 'live', kind: 'c', state: 'ok' },
        b2: { x: 440, y: 110, label: 'page 2', w: 130, sub: 'empty', kind: 'c', state: 'off' },
        b3: { x: 600, y: 110, label: 'page 3', w: 130, sub: 'empty', kind: 'c', state: 'off' },
        sz: { x: 400, y: 215, label: 'file: 2 pages', w: 190, shape: 'pill', kind: 'n' }
      },
      steps: [
        { cap: 'Start: two full pages of live rows. The file is 16 kB.', do: [['set', 'sz', { label: 'file: 2 pages' }]] },
        { cap: 'UPDATE every row: the new versions need new pages, since the old ones are still needed by older snapshots.', do: [['set', 'b2', { state: 'ok', sub: 'live (new)' }], ['set', 'b3', { state: 'ok', sub: 'live (new)' }], ['set', 'b0', { state: 'warn', sub: 'dead versions' }], ['set', 'b1', { state: 'warn', sub: 'dead versions' }], ['set', 'sz', { label: 'file: 4 pages' }]] },
        { cap: 'The table holds the same rows but is twice as big. A sequential scan now reads 4 pages for 2 pages of data.', do: [['focus', 'b0', 'b1', 'b2', 'b3']] },
        { cap: 'VACUUM: the dead versions on pages 0–1 are removed and their space is marked reusable. The file is still 4 pages.', do: [['set', 'b0', { state: 'off', sub: 'free space' }], ['set', 'b1', { state: 'off', sub: 'free space' }]] },
        { cap: 'New inserts now fill pages 0–1 first, so the file stops growing. That is what plain VACUUM buys you.', do: [['set', 'b0', { state: 'ok', sub: 'new rows' }], ['send', 'b2', 'b0', 'reused space', 'ok']] },
        { cap: 'VACUUM FULL (or REPACK) writes the live rows into a brand-new file: 2 pages. It takes an ACCESS EXCLUSIVE lock while it runs.', do: [['rm', 'b2'], ['rm', 'b3'], ['set', 'b0', { sub: 'live' }], ['set', 'sz', { label: 'file: 2 pages' }]] }
      ],
      predict: { at: 3, q: 'Plain VACUUM has just removed the dead versions from pages 0 and 1. What happens to the table file size?', options: ['It stays the same: the space is reused, not returned to the operating system', 'It shrinks back to 2 pages', 'It doubles again', 'The file is deleted and recreated'], answer: 0, why: 'VACUUM only truncates completely empty pages at the very end of the file (when it can get a brief lock). Free space in the middle is kept for reuse. To give it back to the OS you must rewrite the table.' } },
    { t: 'quiz', q: 'You delete 90% of a large table, then run a plain VACUUM. What happens to the size of the table file?',
      options: ['It mostly stays the same, and the freed space is reused by future inserts', 'It shrinks to about 10% of its size', 'It grows, because VACUUM writes a new copy', 'It stays the same, and no space is reusable until VACUUM FULL'], answer: 0,
      why: 'Plain VACUUM records free space for reuse but can only return empty pages at the end of the file to the OS. If the deleted rows were spread across the table, it stays big. VACUUM FULL or REPACK rewrites it.',
      whyNot: { 1: 'That is what a rewrite (VACUUM FULL, REPACK) does. Plain VACUUM does not move rows to compact the file.', 2: 'Plain VACUUM works in place and does not copy the table.', 3: 'Plain VACUUM does make the space reusable, which is its main job. FULL is only needed to return space to the OS.' } },
    { t: 'cmds', list: ['CREATE TABLE', 'INSERT INTO', 'generate_series()', 'SELECT', 'pg_relation_size()', 'UPDATE', 'pg_stat_user_tables', 'VACUUM', 'age()', 'pg_database', 'current_database()'] },
    { t: 'play', kind: 'terminal', h: 'Try it: grow it, vacuum it, shrink it',
      body: 'Make 5,000 rows, then rewrite every row twice and watch the file grow. Compare what `VACUUM` and `VACUUM (FULL)` do. The lab server has autovacuum switched off in effect (naptime is one hour) so nothing happens behind your back.',
      size: [800, 220], prompt: 'lab=#',
      welcome: 'psql (19.0). Empty database. Run VACUUM yourself; autovacuum will not interrupt.',
      init: () => PQL_init('pg-vacuum'),
      cmds: PQL_cmds(),
      try: ['CREATE TABLE logs (id int PRIMARY KEY, n int);', 'INSERT INTO logs SELECT g, 0 FROM generate_series(1, 5000) g;', "SELECT pg_relation_size('logs');", 'UPDATE logs SET n = n + 1;', "SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'logs';", 'VACUUM logs;', 'VACUUM (FULL) logs;', 'SELECT datname, age(datfrozenxid) FROM pg_database WHERE datname = current_database();'],
      view: PQ2_vacView,
      goals: [
        { text: 'Create logs with 5,000 rows, update every row twice, and watch pg_relation_size grow', check: s => { const T = PQL_T(s, 'logs'); return !!T && T.pages.length >= 60 && PQL_ran(s, /pg_relation_size/); },
          solve: ['CREATE TABLE logs (id int PRIMARY KEY, n int);', 'INSERT INTO logs SELECT g, 0 FROM generate_series(1, 5000) g;', "SELECT pg_relation_size('logs');", 'UPDATE logs SET n = n + 1;', 'UPDATE logs SET n = n + 1;', "SELECT pg_relation_size('logs');"] },
        { text: 'Run VACUUM: dead tuples drop to 0, but the file stays just as big', check: s => { const T = PQL_T(s, 'logs'); return !!T && PQL_ran(s, /^VACUUM logs/) && T.pages.length >= 60 && PQL_sawOk(s, /pg_stat_user_tables/, /\|\s*0\s*$/m); },
          solve: ["SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'logs';", 'VACUUM logs;', "SELECT n_live_tup, n_dead_tup FROM pg_stat_user_tables WHERE relname = 'logs';", "SELECT pg_relation_size('logs');"] },
        { text: 'Rewrite it with VACUUM (FULL) and see the file shrink back', check: s => { const T = PQL_T(s, 'logs'); return !!T && PQL_ran(s, /^VACUUM \(FULL\)/) && T.pages.length <= 30; },
          solve: ['VACUUM (FULL) logs;', "SELECT pg_relation_size('logs');"] }
      ],
      hints: ['Run the INSERT with generate_series(1, 5000), then UPDATE logs SET n = n + 1; twice.', 'Query pg_stat_user_tables before and after VACUUM logs; (statistics update about a second later).', 'VACUUM (FULL) logs; then ask pg_relation_size again: it goes back to 188416 bytes.'],
      done: 'The table tripled in size from two updates, VACUUM cleaned the dead tuples without shrinking the file, and VACUUM (FULL) rebuilt it compactly. In production prefer preventing bloat (autovacuum tuning, short transactions) and use REPACK (CONCURRENTLY) when you must shrink a live table.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** switching autovacuum off "to save I/O", or running `VACUUM FULL` on a busy table. Without vacuum, tables bloat and old rows are never **frozen**. Transaction ids are 32-bit and compared in a circle, so after about 2 billion transactions an unfrozen old row would look like it is in the future. Near that limit PostgreSQL refuses new writes.\n\n**Best practice:** keep autovacuum on, tune it for hot tables (`ALTER TABLE t SET (autovacuum_vacuum_scale_factor = 0.02)`), and watch `age(datfrozenxid)`: at 200 million (`autovacuum_freeze_max_age`) an anti-wraparound vacuum starts. To shrink a live table use `REPACK (CONCURRENTLY)` (PostgreSQL 19), not `VACUUM FULL`.',
      points: ['age(datfrozenxid) near 200 million = forced anti-wraparound vacuum', 'A long-open transaction stops vacuum from removing newer dead tuples', 'REPACK (CONCURRENTLY) holds only a brief ACCESS EXCLUSIVE lock (needs a primary key)'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about autovacuum are true with PostgreSQL\'s default settings?',
      options: ['It starts vacuuming a table when dead tuples exceed 50 plus 20% of the table\'s rows', 'It also freezes old rows, protecting against transaction id wraparound', 'It can remove a dead tuple that a long-running transaction can still see', 'It takes an ACCESS EXCLUSIVE lock on the table while it works'], answer: [0, 1],
      why: 'autovacuum_vacuum_threshold (50) plus autovacuum_vacuum_scale_factor (0.2) × rows decides when to start, and freezing is part of its job. It never removes a version some snapshot may still need, and ordinary vacuum takes only a lock that lets reads and writes continue.',
      whyNot: { 2: 'A tuple is only removable when no snapshot can see it. An old open transaction pins them, which is why long transactions cause bloat.', 3: 'Plain (auto)vacuum takes SHARE UPDATE EXCLUSIVE, which does not block reads or writes. Only VACUUM FULL and REPACK (without CONCURRENTLY) take ACCESS EXCLUSIVE.' } },
    { t: 'quiz', q: 'Why does PostgreSQL have to freeze very old rows?',
      options: ['Transaction ids are 32-bit and compared in a circle, so a row older than about 2 billion transactions would start to look like it was created in the future', 'To make old rows read-only so they cannot be updated', 'To compress old rows and save disk space', 'To move old rows to a separate archive table'], answer: 0,
      why: 'A frozen row is treated as visible to everybody, whatever its xmin says. Without freezing, xid wraparound would make old committed rows suddenly invisible, so the server stops accepting writes to protect your data.',
      whyNot: { 1: 'Frozen rows can still be updated; the update just writes a new version as usual.', 2: 'Freezing changes a hint in the tuple header and saves no space.', 3: 'Nothing moves. Freezing marks rows in place.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the command that rewrites the table into a new compact file (it takes an ACCESS EXCLUSIVE lock).', pre: 'VACUUM (', post: ') logs;', answer: ['FULL'], placeholder: 'option',
      why: 'VACUUM (FULL) copies the live rows to a new file and swaps it in. It returns space to the operating system but blocks all access to the table meanwhile. PostgreSQL 19 also has REPACK.' },
    { t: 'recap', points: ['Updates and deletes leave dead tuples; a table full of them is [[bloat|bloated]].', 'Plain [[VACUUM]] makes space reusable but does not shrink the file.', 'VACUUM FULL and REPACK rewrite the table (locks); keep [[autovacuum]] on and tuned.', 'Old rows must be frozen to avoid transaction id [[wraparound]].'],
      cheat: [['VACUUM (VERBOSE, ANALYZE) t;', 'clean and refresh statistics, with a report'], ["SELECT relname, n_dead_tup FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 5;", 'most bloated tables'], ['SELECT datname, age(datfrozenxid) FROM pg_database;', 'distance to wraparound work'], ['REPACK (CONCURRENTLY) t;', 'shrink a live table (PostgreSQL 19)'], ['ALTER TABLE t SET (autovacuum_vacuum_scale_factor = 0.02);', 'vacuum a hot table sooner']] }
  ]
};

const PQ2 = { title: 'Storage upkeep', desc: 'Stage 2. How big values are stored, how the write-ahead log makes commits durable, and how vacuum cleans up after updates.', lessons: [PQ2_toast, PQ2_wal_lesson, PQ2_vacuum] };
