// Module 1: rows and versions. Heap pages and tuple headers; MVCC visibility; isolation levels.
// Every top-level name starts with PQ1_. The simulator (PQS_) lives in pgsql.js … pgsh.js, the lab plumbing (PQL_) in pglab.js.

/* ---------- shared view: one heap page ---------- */
// The first four line pointers of page 0 of a table, with xmin/xmax, and the ctid chain from old version to new.
function PQ1_page(s, table, title) {
  const T = s.tables[table];
  if (!T || !T.pages.length) return { nodes: { none: { x: 400, y: 100, label: 'No rows stored yet', w: 240, sub: 'CREATE TABLE, then INSERT', kind: 'n', state: 'off' } }, edges: [] };
  const nodes = { page: { x: 400, y: 100, w: 770, h: 150, shape: 'group', label: title || table + ', heap page 0 (8 kB)', kind: 'n' } }, edges = [];
  const lps = T.pages[0].lp.slice(0, 4);
  lps.forEach((l, i) => {
    const id = 'lp' + i, x = 125 + i * 183;
    if (l.f !== 1) { nodes[id] = { x, y: 105, label: '(0,' + (i + 1) + ')', w: 160, sub: l.f === 3 ? 'dead line pointer' : l.f === 2 ? 'redirect' : 'unused', kind: 'n', state: 'off' }; return; }
    const t = l.t, v = t.v.map(x => x === null ? 'NULL' : String(x)).filter((x, j) => j > 0).join(' · ');
    nodes[id] = { x, y: 105, label: '(0,' + (i + 1) + ') ' + PQL_cut(v, 9), w: 160, sub: 'xmin ' + t.xmin + ' · xmax ' + t.xmax, kind: 'c', state: t.xmax ? 'warn' : 'ok' };
    if (t.c && t.xmax && t.c[0] === 0 && t.c[1] !== i && lps[t.c[1]]) edges.push([id, 'lp' + t.c[1], { label: 'ctid', tone: 'acc' }]);
  });
  return { nodes, edges, vars: { tuples: T.pages[0].lp.filter(l => l.f === 1).length, 'next xid': s.xid } };
}

/* ---------- Lesson 1: heap pages and tuples ---------- */
const PQ1_heap = {
  id: 'pg-heap', title: 'Where a row actually lives', mins: 12,
  goal: 'see how Postgres stores rows in 8 kB pages, and why an UPDATE writes a new row version instead of changing the old one.',
  cards: [
    { t: 'read', h: 'You update one row. How many rows exist now?',
      body: 'Run `UPDATE accounts SET balance = 90 WHERE id = 1` on a table with two rows. A `SELECT` still shows two rows. The file on disk holds three.\n\nPostgres never edits a row in place. A table is a [[heap]]: a file cut into 8 kB [[page|pages]], and each page holds [[tuple|tuples]], the stored versions of rows. An `UPDATE` writes a **new** version and marks the old one as ended. A `DELETE` only marks the old one as ended.\n\nEvery version carries two hidden numbers, [[xmin]] and [[xmax]]: the transaction that created it and the one that ended it. Those two numbers are the foundation of everything in this course.',
      points: ['A table is a pile of 8 kB pages; a row is addressed by `ctid = (page, line pointer)`', 'UPDATE = insert a new version + set xmax on the old one', 'Old versions stay until VACUUM removes them', 'Readers never wait for writers, because each sees one specific version'],
      analogy: 'A ledger written in pen. You never erase a line: you cross it out and write the corrected line below. The crossed-out line stays until a clerk (VACUUM) tidies the page.' },
    { t: 'viz', h: 'One UPDATE, seen on the page', body: 'A fresh table `accounts` with an empty page. Transaction 749 inserts two rows, then transaction 750 updates one.',
      size: [800, 260],
      nodes: {
        page: { x: 400, y: 120, w: 770, h: 190, shape: 'group', label: 'accounts: heap page 0 (8 kB)', kind: 'n' },
        t1: { x: 150, y: 130, label: '(0,1) ada 100', w: 200, sub: 'not written yet', kind: 'c', state: 'off' },
        t2: { x: 400, y: 130, label: '(0,2) bob 50', w: 200, sub: 'not written yet', kind: 'c', state: 'off' },
        t3: { x: 650, y: 130, label: '(0,3) ada 90', w: 200, sub: 'not written yet', kind: 'c', state: 'off' },
        rd: { x: 150, y: 235, label: 'Reader', w: 130, shape: 'pill', kind: 'a', state: 'off' }
      },
      vars: { xid: 748 },
      steps: [
        { cap: 'An empty page: a 24-byte header, free space, and nothing else. Row versions will be placed from the back, line pointers from the front.', do: [['var', 'xid', 748]] },
        { cap: 'Transaction 749 inserts two rows. Each tuple gets xmin = 749, xmax = 0 and an address (page, slot): (0,1) and (0,2).', do: [['set', 't1', { state: 'ok', sub: 'xmin 749 · xmax 0' }], ['set', 't2', { state: 'ok', sub: 'xmin 749 · xmax 0' }], ['var', 'xid', 749]] },
        { cap: 'A reader asks for ada and gets 100. It simply reads the only version. Nothing is locked.', do: [['set', 'rd', { state: 'active', sub: 'reads (0,1)' }], ['send', 'rd', 't1', 'balance?', 'ok']] },
        { cap: 'Transaction 750 runs UPDATE … SET balance = 90. Postgres writes a brand new tuple at (0,3), with xmin = 750.', do: [['set', 't3', { state: 'active', sub: 'xmin 750 · xmax 0' }], ['var', 'xid', 750]] },
        { cap: 'The old tuple (0,1) is not erased: its xmax becomes 750 and its own ctid now points on to (0,3).', do: [['set', 't1', { state: 'warn', sub: 'xmin 749 · xmax 750' }], ['link', 't1', 't3', { label: 'ctid', tone: 'acc' }], ['set', 't3', { state: 'ok' }]] },
        { cap: 'The page now holds three tuples for two rows. (0,1) is a dead version once nobody can need it; only VACUUM reclaims it.', do: [['set', 'rd', { sub: 'next read → (0,3)' }], ['send', 'rd', 't3', 'balance?', 'ok'], ['focus', 't1', 't3']] }
      ],
      predict: { at: 3, q: 'Transaction 750 updates ada\'s balance. How many tuples does the page hold afterwards?', options: ['Two: the row is changed in place', 'Three: a new version is added and the old one stays', 'One: the old row is deleted first', 'Two: the old version moves to a separate history table'], answer: 1, why: 'There is no in-place edit and no history table. The page keeps the old version (with xmax set) and gets a new one. That is why a table of two rows can occupy space for three.' } },
    { t: 'quiz', q: 'In PostgreSQL, a row shows `ctid = (0,3)`. What does that tell you?',
      options: ['The row version sits on page 0 of the table file, at line pointer 3', 'The row\'s primary key is 3', 'The row has been updated 3 times', 'The row is the third row of the table, permanently'], answer: 0,
      why: '`ctid` is a physical address: (page number, line pointer number). It changes whenever the row is updated or moved by VACUUM FULL, so it is not an identifier.',
      whyNot: { 1: 'The primary key is a normal column. ctid is a storage address and has no relation to it.', 2: 'ctid does not count updates. After an update the new version simply gets a new address, here (0,3).', 3: 'Not permanent: the next UPDATE of this row creates a new version at a new ctid, and VACUUM FULL renumbers everything.' } },
    { t: 'cmds', list: ['CREATE TABLE', 'INSERT INTO', 'SELECT', 'ctid', 'xmin', 'xmax', 'UPDATE', 'CREATE EXTENSION', 'heap_page_items()', 'get_raw_page()', '\\d', '\\dt', 'pg_relation_size()'] },
    { t: 'play', kind: 'terminal', h: 'Try it: watch a row get a new version',
      body: 'You are connected to an empty PostgreSQL 19 database as a superuser. Create a table, then look at the hidden columns before and after an UPDATE. Finally open the page itself with the `pageinspect` extension.',
      size: [800, 220], prompt: 'lab=#',
      welcome: 'psql (19.0). Type SQL ending in a semicolon, or a backslash command such as \\dt. The database is empty.',
      init: () => PQL_init('pg-heap'),
      cmds: PQL_cmds(),
      try: ["CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);", "INSERT INTO accounts VALUES (1, 'ada', 100), (2, 'bob', 50);", 'SELECT ctid, xmin, xmax, * FROM accounts;', 'UPDATE accounts SET balance = 90 WHERE id = 1;', '\\d accounts', '\\dt', "SELECT pg_relation_size('accounts');"],
      view: s => PQ1_page(s, 'accounts'),
      goals: [
        { text: 'Create accounts with two rows, then SELECT ctid, xmin and xmax next to the data', check: s => PQL_sawOk(s, /^SELECT ctid, xmin, xmax/i, /\(0,2\)/),
          solve: ['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);', "INSERT INTO accounts VALUES (1, 'ada', 100), (2, 'bob', 50);", 'SELECT ctid, xmin, xmax, * FROM accounts;'] },
        { text: 'UPDATE ada\'s balance and see that her row moved to a new ctid with a new xmin', check: s => PQL_ran(s, /^UPDATE accounts/i) && PQL_saw(s, /\(0,3\)\s*\|\s*\d+\s*\|\s*0\s*\|\s*1\s*\|\s*ada/),
          solve: ['UPDATE accounts SET balance = 90 WHERE id = 1;', 'SELECT ctid, xmin, xmax, * FROM accounts;'] },
        { text: 'Open the page with heap_page_items and find the old version, now carrying an xmax', check: s => PQL_sawOk(s, /heap_page_items/, /\|\s*\d{3,}\s*\|\s*\(0,3\)/),
          solve: ['CREATE EXTENSION pageinspect;', "SELECT lp, lp_flags, t_xmin, t_xmax, t_ctid FROM heap_page_items(get_raw_page('accounts', 0));"] }
      ],
      hints: ['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int); then INSERT two rows, then SELECT ctid, xmin, xmax, * FROM accounts;', 'UPDATE accounts SET balance = 90 WHERE id = 1; then run the same SELECT again. Ada is now at (0,3).', 'CREATE EXTENSION pageinspect; then SELECT lp, lp_flags, t_xmin, t_xmax, t_ctid FROM heap_page_items(get_raw_page(\'accounts\', 0));'],
      done: 'You saw all three versions on the page: the two inserted rows and the update. The first row\'s old tuple (0,1) is still there with t_xmax set and t_ctid pointing to (0,3). That chain of versions is what MVCC is made of.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** treating an `UPDATE` as cheap because "it only changes one number". Every update writes a whole new tuple (plus new index entries unless it qualifies as a [[HOT update]]), and the old one becomes garbage. A hot counter updated 1000 times a second makes 1000 dead tuples a second.\n\n**Best practice:** update only what changed, keep rows narrow, and leave free space in each page for same-page updates (`fillfactor`, for example 90 on update-heavy tables). Never use `ctid` as an identifier: use a primary key. And expect `count(*)` on a big table to read it all, because only the page and the tuple headers can say which versions you may see.',
      points: ['A HOT update needs no changed indexed column and free room in the same page', '`SELECT count(*)` scans: there is no stored row count', 'ctid changes on UPDATE and on VACUUM FULL'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these statements write a NEW tuple version into the table\'s heap?',
      options: ['UPDATE accounts SET balance = 90 WHERE id = 1', 'INSERT INTO accounts VALUES (3, \'cy\', 10)', 'DELETE FROM accounts WHERE id = 2', 'SELECT * FROM accounts WHERE id = 1 FOR UPDATE'], answer: [0, 1],
      why: 'INSERT writes a first version and UPDATE writes a replacement version. DELETE and SELECT … FOR UPDATE only stamp an existing tuple (xmax) and write nothing new.',
      whyNot: { 2: 'A DELETE only sets xmax on the existing tuple. The row stays on the page, invisible to later snapshots, until VACUUM.', 3: 'A row lock is recorded in the existing tuple\'s xmax (and its infomask). No new version is created.' } },
    { t: 'quiz', kind: 'order', q: 'Order what Postgres does for UPDATE accounts SET balance = 90 WHERE id = 1.',
      items: ['Find the current version of the row and take a row lock on it', 'Write a new tuple with the new values and xmin = the updating transaction', 'Set xmax on the old tuple and point its ctid to the new one', 'On COMMIT, mark the transaction committed (the old version dies later, by VACUUM)'],
      why: 'Lock, then insert the new version, then stamp the old one, then commit. Nothing is deleted at any step: removing the old version is VACUUM\'s job once no snapshot can see it.' },
    { t: 'recap', points: ['A table is a [[heap]] of 8 kB [[page|pages]]; a row version is a [[tuple]] addressed by [[ctid]].', 'Each tuple has [[xmin]] (creator) and [[xmax]] (ender).', 'UPDATE writes a new version and marks the old one; DELETE only marks.', 'Old versions are dead weight until [[vacuum]] cleans them.'],
      cheat: [['SELECT ctid, xmin, xmax, * FROM t;', 'show the hidden columns'], ['CREATE EXTENSION pageinspect;', 'enable page-level views'], ["SELECT * FROM heap_page_items(get_raw_page('t', 0));", 'every version on page 0'], ['\\d t', 'columns and indexes'], ["SELECT pg_relation_size('t');", 'bytes in the table file']] }
  ]
};

/* ---------- Lesson 2: MVCC visibility (code) ---------- */
// The rule PostgreSQL applies, simplified to what this lesson teaches: a version is visible if its creator is visible and its ender is not.
const PQ1_SOLVED = 'function isVisible(tuple, snapshot, clog) {\n  const sees = x => clog[x] === "committed" && x < snapshot.xmax && !snapshot.xip.includes(x);\n  if (!sees(tuple.xmin)) return false;\n  return tuple.xmax === 0 || !sees(tuple.xmax);\n}\n';
const PQ1_STARTER = '// tuple    = { xmin, xmax }            xmax 0 means "nobody ended this version"\n// snapshot = { xmax, xip }             xids >= xmax started after the snapshot; xids in xip were still running\n// clog     = { 100: "committed", 101: "aborted" }   an xid that is not listed is still in progress\nfunction isVisible(tuple, snapshot, clog) {\n  // TODO: return true if this snapshot may see this row version\n  return false;\n}\n\nconsole.log(isVisible({ xmin: 100, xmax: 0 }, { xmax: 105, xip: [] }, { 100: "committed" }));\n';
function PQ1_ref(tuple, snapshot, clog) {
  const sees = x => clog[x] === 'committed' && x < snapshot.xmax && !snapshot.xip.includes(x);
  return sees(tuple.xmin) && (tuple.xmax === 0 || !sees(tuple.xmax));
}
const PQ1_SNAP = { xmax: 105, xip: [103] };
const PQ1_CLOG = { 100: 'committed', 101: 'aborted', 102: 'committed', 103: 'committed', 104: 'committed' };
// each case: [tuple, snapshot, clog]
const PQ1_CASES1 = [[{ xmin: 100, xmax: 0 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 101, xmax: 0 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 105, xmax: 0 }, PQ1_SNAP, Object.assign({ 105: 'committed' }, PQ1_CLOG)], [{ xmin: 106, xmax: 0 }, PQ1_SNAP, Object.assign({ 106: 'committed' }, PQ1_CLOG)], [{ xmin: 107, xmax: 0 }, PQ1_SNAP, PQ1_CLOG]];
const PQ1_CASES2 = [[{ xmin: 100, xmax: 102 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 100, xmax: 101 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 100, xmax: 107 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 100, xmax: 103 }, PQ1_SNAP, PQ1_CLOG], [{ xmin: 100, xmax: 106 }, PQ1_SNAP, Object.assign({ 106: 'committed' }, PQ1_CLOG)]];
// An UPDATE by transaction U leaves two versions of one row. Whatever the snapshot, a reader must see exactly one of them.
const PQ1_CHAIN = [];
for (const u of [102, 103, 104, 105]) for (const xmax of [104, 105, 106, 110]) for (const xip of [[], [103], [104]]) for (const st of ['committed', 'aborted', 'running']) {
  const clog = Object.assign({ 100: 'committed' }, st === 'running' ? {} : { [u]: st });
  PQ1_CHAIN.push({ u, snap: { xmax, xip }, clog, old: { xmin: 100, xmax: u }, nw: { xmin: u, xmax: 0 } });
}
function PQ1_try(f) { try { return f(); } catch (e) { return undefined; } }
function PQ1_all(s, cases) { const f = s.api && s.api.isVisible; return typeof f === 'function' && cases.every(c => PQ1_try(() => f(...c.map(x => JSON.parse(JSON.stringify(x))))) === PQ1_ref(...c)); }
function PQ1_chainOk(s) {
  const f = s.api && s.api.isVisible; if (typeof f !== 'function') return false;
  return PQ1_CHAIN.every(c => { const a = PQ1_try(() => f(c.old, c.snap, c.clog)), b = PQ1_try(() => f(c.nw, c.snap, c.clog)); return (a === true) + (b === true) === 1 && a === PQ1_ref(c.old, c.snap, c.clog) && b === PQ1_ref(c.nw, c.snap, c.clog); });
}
const PQ1_mvcc = {
  id: 'pg-mvcc', title: 'MVCC: which version do I see?', mins: 12, needs: 'pg-heap',
  goal: 'decide, from xmin, xmax and a snapshot, which version of a row a query may see.',
  cards: [
    { t: 'read', h: 'Two sessions, one row, no waiting',
      body: 'Session A runs a 10-minute report over `accounts`. Session B updates a balance, and commits, while the report is running. B does not wait for A, and A does not see B\'s change halfway through. How?\n\nBecause the table holds several versions of the row, and every query carries a [[snapshot]]: a note of which transactions had committed when it started. For each version the query asks one question: "Was the transaction that created you committed in my snapshot, and the one that ended you not?" That is [[MVCC]], multi-version concurrency control.',
      points: ['A snapshot = the xids that count as already committed', 'A version is visible if its creator counts and its ender does not', 'Readers take no row locks; writers do not wait for readers', 'The price: dead versions must be cleaned up later'],
      analogy: 'A library that keeps every edition of a book. When you walk in you note the date. For the whole visit you are handed the newest edition printed before that date, whatever the publisher releases meanwhile.' },
    { t: 'viz', h: 'The same page, two snapshots', body: 'A row\'s old version (xmin 100, xmax 105) and new version (xmin 105). Transaction 105 is the UPDATE. Snapshot S1 was taken before 105 committed; snapshot S2 after.',
      size: [800, 300],
      nodes: {
        old: { x: 190, y: 90, label: 'old: ada 100', w: 220, sub: 'xmin 100 · xmax 105', kind: 'c', state: 'ok' },
        nw: { x: 190, y: 230, label: 'new: ada 90', w: 220, sub: 'xmin 105 · xmax 0', kind: 'c', state: 'off' },
        s1: { x: 580, y: 60, label: 'Snapshot S1', w: 200, sub: 'taken before 105 committed', kind: 'a', state: 'off' },
        s2: { x: 580, y: 250, label: 'Snapshot S2', w: 200, sub: 'taken after', kind: 'a', state: 'off' }
      },
      edges: [['old', 'nw', { label: 'ctid', tone: 'acc' }]], vars: { clog: '105 running' },
      steps: [
        { cap: 'Transaction 105 has run the UPDATE but not committed. The commit log (clog) says "105: in progress".', do: [['set', 'nw', { state: 'active' }]] },
        { cap: 'Snapshot S1 is taken now. Both versions are on the page, but 105 has not committed, so for S1 it does not exist.', do: [['set', 's1', { state: 'active', sub: 'xmax 106 · xip [105]' }], ['send', 's1', 'old', 'sees', 'ok']] },
        { cap: 'S1 checks the new version first: xmin 105 is in its xip list, so the creator does not count. Not visible.', do: [['send', 's1', 'nw', 'xmin 105?', 'bad'], ['set', 'nw', { state: 'off', sub: 'hidden from S1' }]] },
        { cap: 'Transaction 105 commits. The clog now says "105: committed". The page itself has not changed at all.', do: [['var', 'clog', '105 committed'], ['set', 'nw', { state: 'ok', sub: 'xmin 105 · xmax 0' }]] },
        { cap: 'Snapshot S2 is taken afterwards. For S2, 105 counts as committed: the new version is visible and the old one is ended.', do: [['set', 's2', { state: 'active', sub: 'xmax 107 · xip []' }], ['send', 's2', 'nw', 'sees', 'ok'], ['set', 'old', { state: 'off', sub: 'ended for S2' }]] },
        { cap: 'S1 keeps seeing the old version for as long as it lives, even though 105 committed. Same page, two correct answers.', do: [['send', 's1', 'old', 'still sees', 'ok'], ['focus', 's1', 'old']] }
      ],
      predict: { at: 3, q: 'Transaction 105 commits while snapshot S1 is still in use. What changes on the heap page?', options: ['Nothing: only the commit log changes, and S1 still ignores 105', 'The old version is deleted', 'The new version is copied over the old one', 'S1 is cancelled'], answer: 0, why: 'Commit does not rewrite tuples. It only flips the transaction\'s state in the commit log. Visibility is computed on read from xmin, xmax, the snapshot and the commit log.' } },
    { t: 'quiz', q: 'Transaction 200 deleted a row (xmax = 200) but has not committed. Transaction 201 now runs a SELECT. What does 201 get?',
      options: ['The row: 200 is not committed, so for 201 the delete has not happened', 'No row: the row is marked deleted', 'It waits until 200 commits or rolls back', 'An error, because the row is locked'], answer: 0,
      why: 'A deletion only counts for snapshots in which the deleting transaction is committed. Readers never wait for writers in PostgreSQL.',
      whyNot: { 1: 'The mark is only a candidate: if 200 later rolls back, the row was never deleted. Until 200 commits, other snapshots ignore its xmax.', 2: 'Plain SELECT never waits for a write lock. Only another writer (UPDATE, DELETE, SELECT FOR UPDATE) would wait on that row.', 3: 'Row locks do not stop reads. A SELECT without FOR UPDATE ignores them.' } },
    { t: 'play', kind: 'code', h: 'Try it: write the visibility test',
      body: 'Write `isVisible(tuple, snapshot, clog)`: true if this snapshot may see this row version. The checks run your function on real combinations of xmin, xmax, snapshots and commit states.',
      size: [800, 240],
      starter: PQ1_STARTER, expose: ['isVisible'],
      view: s => {
        const a = PQ1_all(s, PQ1_CASES1), b = PQ1_all(s, PQ1_CASES2), c = PQ1_chainOk(s);
        return { nodes: {
          fn: { x: 130, y: 110, label: 'isVisible()', w: 160, shape: 'pill', kind: 'b', state: a && b && c ? 'ok' : undefined },
          c1: { x: 520, y: 40, label: 'creator must count', w: 250, sub: 'committed, before snapshot', kind: 'c', state: a ? 'ok' : 'off' },
          c2: { x: 520, y: 110, label: 'ender must not count', w: 250, sub: 'not committed = still visible', kind: 'c', state: b ? 'ok' : 'off' },
          c3: { x: 520, y: 180, label: 'exactly one version', w: 250, sub: 'old XOR new, any snapshot', kind: 'c', state: c ? 'ok' : 'off' }
        }, edges: [['fn', 'c1', { dash: !a }], ['fn', 'c2', { dash: !b }], ['fn', 'c3', { dash: !c }]] };
      },
      goals: [
        { text: 'Rows created by a committed transaction visible to the snapshot are visible; aborted, running and later-started creators are not', check: s => PQ1_all(s, PQ1_CASES1), solve: [PQ1_SOLVED] },
        { text: 'A row whose xmax counts as committed in the snapshot disappears; with xmax running, aborted, later or in xip, it stays visible', check: s => PQ1_all(s, PQ1_CASES2), solve: [PQ1_SOLVED] },
        { text: 'After an UPDATE, every snapshot sees exactly one of the two versions of the row, whatever the updater\'s state', check: PQ1_chainOk, solve: [PQ1_SOLVED] }
      ],
      hints: ['Write a helper `sees(x)`: true when clog[x] === "committed", x < snapshot.xmax, and x is not in snapshot.xip.', 'The creator must count: if (!sees(tuple.xmin)) return false.', 'The ender must not count: return tuple.xmax === 0 || !sees(tuple.xmax).'],
      done: 'That is the heart of PostgreSQL\'s visibility check (real code: HeapTupleSatisfiesMVCC). The real one also handles your own transaction\'s changes, command ids, hint bits and multixacts, but the rule is the one you just wrote.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** leaving a transaction open "just in case": a forgotten `BEGIN` in a script, an idle connection in a pool with `idle in transaction` status, a long report on the primary. Its snapshot pins the oldest [[xmin]] horizon, so VACUUM cannot remove any version newer than it, and the tables grow.\n\n**Best practice:** keep transactions short, set `idle_in_transaction_session_timeout` (for example `5min`), and run long reports on a replica or in a `REPEATABLE READ READ ONLY` transaction you commit when done. Look for the culprits with `pg_stat_activity` (`state = \'idle in transaction\'`, `xact_start`).',
      points: ['Old snapshots keep old versions alive', 'One idle-in-transaction session can bloat every table', 'idle_in_transaction_session_timeout ends them automatically'] },
    { t: 'quiz', kind: 'multi', q: 'A snapshot was taken with xmax = 105 and xip = [103]. Transactions 100, 102, 103 and 106 all commit afterwards, 100 and 102 before the snapshot, 103 and 106 after. Whose newly inserted rows can this snapshot see?',
      options: ['Rows inserted by transaction 100', 'Rows inserted by transaction 102', 'Rows inserted by transaction 103', 'Rows inserted by transaction 106'], answer: [0, 1],
      why: 'A transaction counts only if it committed before the snapshot: its xid is below xmax and not in xip. 103 was still running when the snapshot was taken (it is in xip) and 106 started later (106 ≥ xmax). Neither can ever become visible to this snapshot, even after they commit.',
      whyNot: { 2: '103 is in xip: it was running at snapshot time. Committing later does not change what this snapshot sees.', 3: '106 ≥ xmax means it started after the snapshot. Everything at or above xmax is invisible, committed or not.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the rule: a row version is visible to a snapshot when its ______ transaction is committed in the snapshot and its ______ transaction is not.', pre: 'creating (', post: '), ending (xmax).', answer: ['xmin'], placeholder: 'column',
      why: 'xmin is the creating transaction, xmax the ending one. A version is visible when xmin counts for the snapshot and xmax does not (or is 0).' },
    { t: 'recap', points: ['Every tuple version has an [[xmin]] and an [[xmax]]; a [[snapshot]] decides which transactions count.', 'Visible = creator counts, ender does not.', 'Commit only flips the commit log; page contents are untouched.', 'Long-open transactions hold old versions alive.'],
      cheat: [['SELECT txid_current();', 'your transaction id'], ['SELECT pg_current_snapshot();', 'xmin:xmax:xip of your snapshot'], ["SELECT pid, state, xact_start FROM pg_stat_activity WHERE state = 'idle in transaction';", 'find forgotten transactions'], ['SET idle_in_transaction_session_timeout = \'5min\';', 'end idle transactions'], ['BEGIN ISOLATION LEVEL REPEATABLE READ;', 'one snapshot for the whole transaction']] }
  ]
};

/* ---------- Lesson 3: isolation levels (controls, run on the simulator) ---------- */
const PQ1_LEVELS = ['READ COMMITTED', 'REPEATABLE READ', 'SERIALIZABLE'];
const PQ1_SETUP_SQL = ['CREATE TABLE accounts (id int PRIMARY KEY, owner text, balance int);', "INSERT INTO accounts VALUES (1, 'ada', 100), (2, 'bob', 50);", 'CREATE TABLE oncall (doc text PRIMARY KEY, on_duty bool);', "INSERT INTO oncall VALUES ('ann', true), ('ben', true);"];
// Scripted two-session scenarios. [session, sql]; {L} is the isolation level.
const PQ1_SCEN = {
  'Read the same row twice': [['a', 'BEGIN ISOLATION LEVEL {L};'], ['a', 'SELECT balance FROM accounts WHERE id = 1;'], ['b', 'UPDATE accounts SET balance = 90 WHERE id = 1;'], ['a', 'SELECT balance FROM accounts WHERE id = 1;'], ['a', 'COMMIT;']],
  'Two writers, one row': [['a', 'BEGIN ISOLATION LEVEL {L};'], ['a', 'SELECT balance FROM accounts WHERE id = 1;'], ['b', 'UPDATE accounts SET balance = balance - 10 WHERE id = 1;'], ['a', 'UPDATE accounts SET balance = balance + 5 WHERE id = 1;'], ['a', 'COMMIT;'], ['b', 'SELECT balance FROM accounts WHERE id = 1;']],
  'Two doctors go off call': [['a', 'BEGIN ISOLATION LEVEL {L};'], ['b', 'BEGIN ISOLATION LEVEL {L};'], ['a', 'SELECT count(*) FROM oncall WHERE on_duty;'], ['b', 'SELECT count(*) FROM oncall WHERE on_duty;'], ['a', "UPDATE oncall SET on_duty = false WHERE doc = 'ann';"], ['b', "UPDATE oncall SET on_duty = false WHERE doc = 'ben';"], ['a', 'COMMIT;'], ['b', 'COMMIT;'], ['a', 'SELECT count(*) FROM oncall WHERE on_duty;']]
};
const PQ1_num = t => { const m = /\n\s*(-?\d+)\s*\n\(1 row\)/.exec('\n' + t); return m ? Number(m[1]) : null; };
// Run a scenario on a fresh simulated server; returns the transcript and the facts the goals look at.
function PQ1_play(level, scen) {
  const s = PQS_new({ xid: 748, db: 'lab', auto: 'wait' }); const b = PQS_connect(s, { auto: 'wait' });
  for (const q of PQ1_SETUP_SQL) PQS_run(s, q, 1);
  const sid = { a: 1, b: b.id }, lines = [], reads = [];
  for (const [who, sql0] of PQ1_SCEN[scen]) {
    const sql = sql0.replace('{L}', level), r = PQS_run(s, sql, sid[who]);
    const text = r.out === undefined ? '' : String(r.out), rows = text.split('\n').filter(l => l.trim());
    lines.push({ who: who.toUpperCase(), sql, out: r.err ? (rows.find(l => /^ERROR:/.test(l)) || rows[0] || '') : (/^\(\d+ rows?\)$/.test(rows[rows.length - 1] || '') && rows.length > 3 ? rows[rows.length - 2].trim() : rows[rows.length - 1] || ''), err: !!r.err });
    if (/^SELECT/.test(sql)) reads.push(PQ1_num(text));
  }
  const errs = lines.filter(l => l.err), last = reads[reads.length - 1];
  return { lines, reads, failed: errs.length ? errs[0].out.replace(/^ERROR:\s*/, '') : '', last,
    result: scen === 'Read the same row twice' ? 'A read ' + reads[0] + ', then ' + reads[1] : scen === 'Two writers, one row' ? (errs.length ? 'A was cancelled; final balance ' + last : 'both applied; final balance ' + last) : (errs.length ? 'B was cancelled; ' + last + ' on duty' : last + ' doctors on duty') };
}
const PQ1_iso = {
  id: 'pg-isolation', title: 'Isolation levels: what can go wrong', mins: 12, needs: 'pg-mvcc',
  goal: 'choose between READ COMMITTED, REPEATABLE READ and SERIALIZABLE by predicting what two concurrent sessions see.',
  cards: [
    { t: 'read', h: 'Your report adds up to a different total than the page',
      body: 'A report runs two queries inside one transaction: the sum of all balances, then the list of accounts. A payment commits between them. The list no longer adds up to the total.\n\nWhether that can happen is decided by the [[isolation level]]. PostgreSQL has three real ones: `READ COMMITTED` (the default: every **statement** gets a fresh snapshot), `REPEATABLE READ` (one snapshot for the whole **transaction**) and `SERIALIZABLE` (the result must be as if the transactions ran one after another). The SQL standard\'s fourth level, `READ UNCOMMITTED`, behaves exactly like `READ COMMITTED` here.',
      points: ['READ COMMITTED: new snapshot per statement (default)', 'REPEATABLE READ: one snapshot per transaction; conflicting writes raise an error', 'SERIALIZABLE: detects dangerous read/write patterns and cancels one transaction', 'Higher levels can fail: the application must retry'],
      analogy: 'Two clerks counting the same cash drawer. At READ COMMITTED each re-count sees whatever is in the drawer now. At REPEATABLE READ you count from a photo taken when you began.' },
    { t: 'viz', h: 'Same two sessions, different level', body: 'Session A reads ada\'s balance twice inside one transaction. Between the reads, session B updates it to 90 and commits.',
      size: [800, 280],
      nodes: {
        a: { x: 130, y: 70, label: 'Session A', w: 150, sub: 'BEGIN', shape: 'pill', kind: 'a' },
        b: { x: 130, y: 210, label: 'Session B', w: 150, sub: 'idle', shape: 'pill', kind: 'b' },
        row: { x: 420, y: 140, label: 'accounts id 1', w: 200, sub: 'balance 100', shape: 'db', kind: 'c' },
        rc: { x: 690, y: 60, label: 'READ COMMITTED', w: 190, sub: 'waiting', kind: 'd', state: 'off' },
        rr: { x: 690, y: 215, label: 'REPEATABLE READ', w: 190, sub: 'waiting', kind: 'd', state: 'off' }
      },
      edges: [['a', 'row', { dash: true }], ['b', 'row', { dash: true }]], vars: { 'A reads': '–' },
      steps: [
        { cap: 'A begins and reads balance = 100 (first read). At READ COMMITTED this snapshot ends with the statement; at REPEATABLE READ it lasts.', do: [['send', 'a', 'row', 'SELECT', 'ok'], ['set', 'a', { sub: 'read 100' }], ['var', 'A reads', '100']] },
        { cap: 'B runs UPDATE … balance = 90 and commits. This is a normal autocommit statement: B does not wait for A.', do: [['send', 'b', 'row', 'UPDATE', 'ok'], ['set', 'row', { sub: 'balance 90 (committed)' }], ['set', 'b', { sub: 'committed' }]] },
        { cap: 'A reads again, with a brand new snapshot taken at the start of this statement. It now sees B\'s committed change.', do: [['send', 'a', 'row', 'SELECT #2', 'warn'], ['set', 'rc', { state: 'warn', sub: 'reads 90 (changed!)' }], ['var', 'A reads', '100, then 90']] },
        { cap: 'At REPEATABLE READ the same second SELECT still uses the snapshot from A\'s first statement and returns 100 again.', do: [['set', 'rr', { state: 'ok', sub: 'reads 100 (stable)' }], ['focus', 'rr', 'a', 'row']] },
        { cap: 'The price: if A now tried to UPDATE this row, REPEATABLE READ would raise "could not serialize access due to concurrent update". A must retry.', do: [['set', 'rr', { state: 'warn', sub: 'write → error, retry' }], ['send', 'a', 'row', 'UPDATE', 'bad']] }
      ],
      predict: { at: 2, q: 'At READ COMMITTED, A reads again after B committed 90. What does the second read return?', options: ['90: each statement gets a new snapshot', '100: A started its transaction earlier', 'An error', 'It blocks until A commits'], answer: 0, why: 'READ COMMITTED takes a new snapshot for every statement, so it sees everything committed before that statement began. Only REPEATABLE READ and SERIALIZABLE keep the first snapshot.' } },
    { t: 'quiz', q: 'Under READ COMMITTED, a transaction runs the same SELECT twice. Another transaction commits an UPDATE of a matching row in between. What happens?',
      options: ['The second SELECT sees the updated row', 'Both SELECTs return identical results', 'The second SELECT fails with a serialization error', 'The updating transaction waits for the reader to finish'], answer: 0,
      why: 'Each statement takes its own snapshot, so the second SELECT sees everything committed before it started. This is called a non-repeatable read, and it is the default behaviour.',
      whyNot: { 1: 'Identical results across statements are only guaranteed from REPEATABLE READ upwards, where one snapshot covers the transaction.', 2: 'Serialization errors need a write conflict at a higher level. A plain read at READ COMMITTED never fails this way.', 3: 'Writers never wait for readers in PostgreSQL: readers take no locks that conflict with row updates.' } },
    { t: 'play', kind: 'controls', h: 'Try it: run two sessions at each level',
      body: 'Pick a level and a scenario, then press Run. The two sessions really run on the PostgreSQL simulator, statement by statement. Find out which levels protect you, and which one needs you to retry.',
      size: [800, 270],
      init: () => ({ v: { level: 'READ COMMITTED', scen: 'Read the same row twice' }, res: null, sawRC: false, sawRR: false, sawBad: false, sawCaught: false }),
      controls: [
        { id: 'level', type: 'select', label: 'Isolation level', options: PQ1_LEVELS },
        { id: 'scen', type: 'select', label: 'Scenario', options: Object.keys(PQ1_SCEN) },
        { id: 'run', type: 'button', label: 'Run both sessions', run(s, io) {
          const r = PQ1_play(s.v.level, s.v.scen); s.res = r; io.send('a', 'row', 'A'); io.send('b', 'row', 'B', r.failed ? 'bad' : 'ok');
          if (s.v.scen === 'Read the same row twice') { if (s.v.level === 'READ COMMITTED' && r.reads[0] !== r.reads[1]) s.sawRC = true; if (s.v.level === 'REPEATABLE READ' && r.reads[0] === r.reads[1]) s.sawRR = true; }
          if (s.v.scen === 'Two doctors go off call') { if (s.v.level !== 'SERIALIZABLE' && r.last === 0) s.sawBad = true; if (s.v.level === 'SERIALIZABLE' && /could not serialize/.test(r.failed)) s.sawCaught = true; }
        } }
      ],
      update(s) { s.res = null; },
      readout: s => s.res ? [['Result', s.res.result], ['Error', s.res.failed || 'none']].concat(s.res.lines.map((l, i) => [l.who + (i + 1), l.sql.replace(/^BEGIN ISOLATION LEVEL .*/, 'BEGIN ' + s.v.level) + '  →  ' + (l.err ? 'ERROR' : l.out.trim())])) : [['Press', 'Run both sessions']],
      view: s => {
        const r = s.res;
        return { nodes: {
          a: { x: 130, y: 70, label: 'Session A', w: 150, sub: s.v.level, shape: 'pill', kind: 'a' },
          b: { x: 130, y: 190, label: 'Session B', w: 150, sub: s.v.scen === 'Two doctors go off call' ? 'same level' : 'autocommit', shape: 'pill', kind: 'b' },
          row: { x: 420, y: 130, label: s.v.scen === 'Two doctors go off call' ? 'oncall: ann, ben' : 'accounts id 1', w: 200, sub: r ? r.result : 'press Run', shape: 'db', kind: 'c', state: r ? (r.failed ? 'warn' : 'ok') : undefined },
          out: { x: 680, y: 130, label: r ? (r.failed ? 'cancelled' : 'committed') : 'idle', w: 170, sub: r && r.failed ? PQL_cut(r.failed, 24) : '', kind: 'd', state: r ? (r.failed ? 'bad' : 'ok') : 'off' }
        }, edges: [['a', 'row'], ['b', 'row'], ['row', 'out', { dash: !r }]] };
      },
      goals: [
        { text: 'READ COMMITTED, "Read the same row twice": see the value change between A\'s two reads', check: s => s.sawRC, solve: [{ level: 'READ COMMITTED', scen: 'Read the same row twice' }, 'run'] },
        { text: 'REPEATABLE READ, same scenario: A\'s two reads now agree', check: s => s.sawRR, solve: [{ level: 'REPEATABLE READ' }, 'run'] },
        { text: '"Two doctors go off call": first find a level where both commit and nobody is on duty, then the level that cancels one', check: s => s.sawBad && s.sawCaught, solve: [{ scen: 'Two doctors go off call', level: 'REPEATABLE READ' }, 'run', { level: 'SERIALIZABLE' }, 'run'] }
      ],
      hints: ['Leave the scenario on "Read the same row twice", pick READ COMMITTED and press Run. A reads 100 then 90.', 'Switch the level to REPEATABLE READ and run it again: both reads return 100.', 'Choose "Two doctors go off call". At READ COMMITTED and REPEATABLE READ both transactions commit and zero doctors remain on duty (write skew). SERIALIZABLE cancels one.'],
      done: 'You saw the three behaviours: READ COMMITTED moves with the data, REPEATABLE READ holds a photo, SERIALIZABLE additionally refuses outcomes no serial order could produce, by cancelling one transaction. Cancelled transactions must be retried by the application.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** raising the isolation level to "be safe" and never handling the error it causes. At `REPEATABLE READ` and `SERIALIZABLE` PostgreSQL can answer `ERROR: could not serialize access…` (SQLSTATE `40001`). If the application treats that as a crash, the safer level just moves the bug.\n\n**Best practice:** stay on `READ COMMITTED` for ordinary requests, and use `SELECT … FOR UPDATE` where you must read a row and then change it. Choose `REPEATABLE READ` for consistent reports, and `SERIALIZABLE` when the invariant spans several rows (the on-call example). Wrap the whole transaction in a retry loop that handles `40001` and `40P01` (deadlock).',
      points: ['SQLSTATE 40001 = serialization_failure, 40P01 = deadlock_detected: both mean "retry the transaction"', 'Retry the entire transaction, not the single statement', 'Reports: REPEATABLE READ, READ ONLY'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about REPEATABLE READ in PostgreSQL are true?',
      options: ['All statements of the transaction see the snapshot taken by its first query', 'Updating a row that a concurrent, already committed transaction changed raises a serialization error', 'It prevents write skew, like the two doctors example', 'Readers block writers until the transaction ends'], answer: [0, 1],
      why: 'REPEATABLE READ is snapshot isolation: one snapshot per transaction, and first-updater-wins errors on conflicting writes. It does not detect write skew, which needs SERIALIZABLE, and nothing here blocks anybody on reads.',
      whyNot: { 2: 'Write skew is two transactions updating different rows based on a stale read. Snapshot isolation allows it; only SERIALIZABLE tracks the read/write dependencies and cancels one.', 3: 'MVCC readers do not take row locks. REPEATABLE READ changes which snapshot is used, not whether readers block.' } },
    { t: 'quiz', kind: 'fill', q: 'A SERIALIZABLE transaction fails with SQLSTATE 40001 (could not serialize access). What should the application do with the transaction?', pre: 'The application should ', post: ' the whole transaction.', answer: ['retry', 'rerun', 're-run', 'repeat'], placeholder: 'verb',
      why: 'The error means "this transaction was cancelled to keep the result serializable; running it again will normally succeed". The retry must re-run the whole transaction, including its reads.' },
    { t: 'recap', points: ['READ COMMITTED: a fresh [[snapshot]] per statement (default).', 'REPEATABLE READ: one snapshot per transaction; concurrent write conflicts raise an error.', 'SERIALIZABLE also stops write skew, by cancelling one transaction.', 'Errors 40001 and 40P01 mean: retry the whole transaction.'],
      cheat: [['BEGIN ISOLATION LEVEL REPEATABLE READ;', 'start a transaction at one level'], ['SHOW transaction_isolation;', 'current level'], ['SELECT … FOR UPDATE', 'read a row and lock it for your change'], ['SET default_transaction_isolation = \'serializable\';', 'session default'], ['SQLSTATE 40001 / 40P01', 'serialization failure / deadlock: retry']] }
  ]
};

// Real-server replay of the scenarios: every level against every scenario (scripts/postgres-vs-real.mjs).
function PQ1_replay() {
  const out = {};
  for (const L of PQ1_LEVELS) for (const scen of Object.keys(PQ1_SCEN))
    out['iso-' + L.toLowerCase().replace(/\W+/g, '-') + '-' + scen.toLowerCase().replace(/\W+/g, '-')] = PQ1_SETUP_SQL.concat(PQ1_SCEN[scen].map(([who, sql]) => ({ s: who, sql: sql.replace('{L}', L), blocks: false })));
  return out;
}

const PQ1 = { title: 'Rows and versions', desc: 'Stage 1. How a table is stored in pages, why an UPDATE writes a new version, and how snapshots and isolation levels decide what each session sees.', lessons: [PQ1_heap, PQ1_mvcc, PQ1_iso] };
