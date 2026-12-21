// Module 3: finding rows fast. Indexes; how the planner estimates and chooses; reading EXPLAIN.
// Every top-level name starts with PQ3_.

/* ---------- shared view: the last EXPLAIN as a tree ---------- */
function PQ3_planView(s, extra) {
  const e = [...(s.log || [])].reverse().find(x => /^EXPLAIN/i.test(x.line) && /\(cost=/.test(x.out));
  const vars = Object.assign({ indexes: Object.keys(s.indexes || {}).length }, extra || {});
  if (!e) return { nodes: { none: { x: 400, y: 100, label: 'No plan yet', w: 260, sub: 'run EXPLAIN SELECT …', kind: 'n', state: 'off' } }, edges: [], vars };
  const nodes = {}, edges = [], stack = []; let i = 0;
  for (const line of e.out.split('\n')) {
    const m = /^(\s*)(?:->\s+)?(.+?)\s+\(cost=[\d.]+\.\.[\d.]+ rows=(\d+) width=\d+\)(?: \(actual time=[\d.]+\.\.[\d.]+ rows=([\d.]+) loops=(\d+)\))?/.exec(line);
    if (!m || i >= 6) continue;
    const depth = m[1].length === 0 ? 0 : Math.round((m[1].length - 2) / 6) + 1, est = Number(m[3]), act = m[4] === undefined ? null : Number(m[4]);
    const bad = act !== null && (act > 4 * Math.max(est, 1) || est > 4 * Math.max(act, 1));
    const id = 'n' + i; nodes[id] = { x: 150 + depth * 140, y: 36 + i * 48, label: PQL_cut(m[2].replace(/ on \w+( \w+)?$/, ' ·' + (/ on (\w+)/.exec(m[2]) || [])[1]), 30), w: 270, h: 40, sub: 'est ' + est + (act === null ? '' : ' · actual ' + act), kind: /Scan/.test(m[2]) ? 'c' : 'b', state: bad ? 'warn' : act !== null ? 'ok' : undefined };
    stack.length = depth; if (stack[depth - 1] !== undefined) edges.push([stack[depth - 1], id]); stack[depth] = id; i++;
  }
  return { nodes, edges, vars };
}

/* ---------- Lesson 7: indexes ---------- */
const PQ3_indexes = {
  id: 'pg-indexes', title: 'Indexes: B-trees and friends', mins: 12, needs: 'pg-heap',
  goal: 'choose between B-tree, partial, covering and multicolumn indexes, and see the planner pick them.',
  cards: [
    { t: 'read', h: 'Ten million orders, one customer\'s order list: 1.2 seconds',
      body: 'Without an index, finding one customer\'s rows means reading the whole table. A [[B-tree]] is a sorted tree of keys; each leaf entry holds a key and the [[ctid]] of its row. A lookup walks 3 or 4 pages, then jumps to one heap page: the same work for ten thousand rows or ten billion.\n\nThe price: every `INSERT` and every non-[[HOT update]] adds entries, and the index takes space. B-tree serves `=`, `<`, `>`, `BETWEEN` and `ORDER BY`. [[GIN]] answers "which rows contain this word, array item or JSON key"; [[BRIN]] is tiny and suits huge, naturally ordered tables.',
      points: ['B-tree: walk root → leaf → heap, 3 to 4 pages for millions of rows', 'Every index slows writes and takes space', 'Partial index = only rows matching a WHERE; covering = extra INCLUDE columns', 'GIN for jsonb/arrays/full text, BRIN for huge ordered tables'],
      analogy: 'The index at the back of a book: sorted words with page numbers. You jump to the page instead of reading every page. The index has to be reprinted whenever the text changes.' },
    { t: 'viz', h: 'One lookup, four pages', body: 'A B-tree with three levels over an orders table. Look up the row with key 42.',
      size: [800, 320],
      nodes: {
        root: { x: 400, y: 40, label: 'root page', w: 200, sub: '100 · 200 · 300', kind: 'a', state: 'off' },
        mid: { x: 260, y: 130, label: 'internal page', w: 200, sub: '40 · 80', kind: 'a', state: 'off' },
        leaf: { x: 260, y: 225, label: 'leaf page', w: 200, sub: '41 · 42 · 43 …', kind: 'a', state: 'off' },
        heap: { x: 600, y: 225, label: 'heap page 3', w: 200, sub: 'tuple (3,7)', kind: 'c', state: 'off' },
        out: { x: 600, y: 125, label: 'row for key 42', w: 200, sub: 'not found yet', shape: 'pill', kind: 'n', state: 'off' }
      },
      edges: [['root', 'mid'], ['mid', 'leaf'], ['leaf', 'heap', { label: 'ctid (3,7)', dash: true }]],
      steps: [
        { cap: 'WHERE id = 42. Postgres starts at the root page and compares 42 with its keys: 42 < 100, so go to the leftmost child.', do: [['set', 'root', { state: 'active' }]] },
        { cap: 'The internal page says 40 ≤ 42 < 80: follow the middle pointer to a leaf page.', do: [['set', 'root', { state: 'ok' }], ['set', 'mid', { state: 'active' }], ['send', 'root', 'mid', '<100', 'ok']] },
        { cap: 'The leaf page holds the sorted keys. It finds 42 and reads its entry: the row lives at ctid (3,7).', do: [['set', 'mid', { state: 'ok' }], ['set', 'leaf', { state: 'active' }], ['send', 'mid', 'leaf', '40–80', 'ok']] },
        { cap: 'Now one heap page is read: page 3. The tuple is checked for visibility (xmin, xmax, snapshot), then returned.', do: [['set', 'leaf', { state: 'ok' }], ['set', 'heap', { state: 'active' }], ['send', 'leaf', 'heap', 'ctid', 'ok']] },
        { cap: 'Total: 3 index pages + 1 heap page, however big the table. An index-only scan would skip the heap page when the visibility map says the page is all-visible.', do: [['set', 'heap', { state: 'ok' }], ['set', 'out', { state: 'ok', sub: 'returned' }], ['send', 'heap', 'out', 'row', 'ok']] }
      ],
      predict: { at: 3, q: 'An index on a table of one million rows has 3 levels. How many pages does an index lookup of one key read, counting the heap page?', options: ['About 4: three index pages and one heap page', 'About 1,000: the square root of the table size', 'All of them: the index is scanned to the end', 'Exactly 1: the index stores the whole row'], answer: 0, why: 'A B-tree is shallow because each page holds hundreds of keys. Depth grows with the logarithm of the table: three levels already cover millions of rows. The heap page is the extra hop (unless an index-only scan applies).' } },
    { t: 'quiz', q: 'A table has one index on (status, customer_id), in that order. Which query can use the index efficiently to find rows?',
      options: ['WHERE status = \'pending\' AND customer_id = 7', 'WHERE customer_id = 7', 'WHERE customer_id = 7 OR total > 10', 'WHERE lower(status) = \'pending\''], answer: 0,
      why: 'A multicolumn B-tree is sorted by its first column, then by the second within each first value. Searches that constrain the leading column(s) are efficient; the first column here is status.',
      whyNot: { 1: 'customer_id is only the second column, so matching rows are scattered across every status value. The planner can at best scan the whole index, which rarely beats the table.', 2: 'An OR with an unindexed column (total) forces a scan of everything: no condition narrows the rows.', 3: 'The index stores status, not lower(status). An expression index on lower(status) would be needed.' } },
    { t: 'cmds', list: ['EXPLAIN', 'SELECT', 'CREATE INDEX', 'DROP INDEX', '\\di+'] },
    { t: 'play', kind: 'terminal', h: 'Try it: index the slow query',
      body: 'The `orders` table has 10,000 rows and is vacuumed and analysed. Each `EXPLAIN` here shows the plan without running the query. Create three kinds of index and watch the plan change.',
      size: [800, 300], prompt: 'lab=#',
      welcome: 'psql (19.0). Tables customers (500 rows) and orders (10,000 rows) exist; orders has only its primary key.',
      init: () => PQL_init('pg-indexes'),
      cmds: PQL_cmds(),
      try: ['EXPLAIN SELECT * FROM orders WHERE customer_id = 7;', 'CREATE INDEX ON orders (customer_id);', '\\di+', 'DROP INDEX orders_cust_total;', "EXPLAIN SELECT * FROM orders ORDER BY customer_id LIMIT 5;"],
      view: s => PQ3_planView(s),
      goals: [
        { text: 'See the plan without an index (Seq Scan), create an index on customer_id, and see the plan change', check: s => PQL_sawOk(s, /^EXPLAIN/i, /Seq Scan on orders/) && PQL_sawOk(s, /^EXPLAIN/i, /Bitmap Index Scan on orders_customer_id_idx/),
          solve: ['EXPLAIN SELECT * FROM orders WHERE customer_id = 7;', 'CREATE INDEX ON orders (customer_id);', 'EXPLAIN SELECT * FROM orders WHERE customer_id = 7;'] },
        { text: 'Make it a covering index with INCLUDE (total) and get an Index Only Scan', check: s => PQL_sawOk(s, /^EXPLAIN/i, /Index Only Scan using orders_cust_total/),
          solve: ['CREATE INDEX orders_cust_total ON orders (customer_id) INCLUDE (total);', 'EXPLAIN SELECT customer_id, total FROM orders WHERE customer_id = 7;'] },
        { text: 'Add a partial index for pending orders only: it is chosen for pending, but not for shipped', check: s => PQL_sawOk(s, /status = 'pending'/, /on orders_pending/) && PQL_sawOk(s, /status = 'shipped'/, /Bitmap Index Scan on orders_cust_total/),
          solve: ["CREATE INDEX orders_pending ON orders (customer_id) WHERE status = 'pending';", "EXPLAIN SELECT * FROM orders WHERE customer_id = 7 AND status = 'pending';", "EXPLAIN SELECT * FROM orders WHERE customer_id = 7 AND status = 'shipped';", '\\di+'] }
      ],
      hints: ['EXPLAIN SELECT * FROM orders WHERE customer_id = 7; shows a Seq Scan. Then CREATE INDEX ON orders (customer_id); and explain again.', 'CREATE INDEX orders_cust_total ON orders (customer_id) INCLUDE (total); The query must select only customer_id and total.', 'Partial index: CREATE INDEX orders_pending ON orders (customer_id) WHERE status = \'pending\'; Then EXPLAIN the same query with status = \'pending\' and then \'shipped\'.'],
      done: 'The plain index turned a table scan into an index lookup. The covering index removed the heap visits (it works because the table was vacuumed, so the visibility map says pages are all-visible). The partial index is a quarter the size (see \\di+) and is used only when the query\'s WHERE implies its condition.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** indexing every column "just in case". Each unused index slows every write, and a B-tree cannot help `WHERE lower(email) = …` or a leading wildcard `LIKE \'%x\'`. On a tiny table the planner is right to ignore your index.\n\n**Best practice:** index queries you can name. Put equality columns first and the range column last, use partial indexes for small hot subsets and `INCLUDE` for index-only scans, and drop indexes whose `idx_scan` in `pg_stat_user_indexes` stays 0. On a live table use `CREATE INDEX CONCURRENTLY`.',
      points: ['Expression index: CREATE INDEX ON users (lower(email))', 'CREATE INDEX CONCURRENTLY does not block writes (and cannot run in a transaction)', 'idx_scan = 0 over a long time → candidate to drop'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about PostgreSQL indexes are true?',
      options: ['An index makes reads faster but adds work to INSERT and non-HOT UPDATE statements', 'A partial index contains only the rows that match its WHERE condition', 'A B-tree index on column a can return rows already sorted by a, for ORDER BY a', 'If an index exists on a column, the planner always uses it for queries on that column'], answer: [0, 1, 2],
      why: 'Indexes are a read/write trade-off. Partial indexes are smaller because they skip rows. A B-tree stores keys in order, so it can avoid a sort. The planner decides by cost, so it may prefer a sequential scan.',
      whyNot: { 3: 'The planner chooses the cheapest plan by estimated cost. If a query returns a large share of the table, reading it sequentially is cheaper than thousands of index lookups.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the statement that adds the total column to the index as payload, without making it a search key, so queries can use an index-only scan.', pre: 'CREATE INDEX orders_cust_total ON orders (customer_id) ', post: ' (total);', answer: ['INCLUDE'], placeholder: 'keyword',
      why: 'INCLUDE stores extra columns in the leaf entries only. They are not used for searching or ordering, but let the index answer the query without visiting the heap.' },
    { t: 'recap', points: ['A [[B-tree]] lookup walks 3 to 4 pages, then fetches one heap page.', 'Indexes speed reads and slow writes; drop unused ones.', 'Partial indexes cover a subset; INCLUDE columns allow index-only scans.', 'Multicolumn order matters: leading columns must be constrained.'],
      cheat: [['CREATE INDEX ON t (col);', 'a B-tree index (name chosen for you)'], ['CREATE INDEX ON t (a, b) INCLUDE (c);', 'covering multicolumn'], ["CREATE INDEX ON t (col) WHERE status = 'x';", 'partial index'], ['CREATE INDEX CONCURRENTLY ON t (col);', 'build without blocking writes'], ['\\di+', 'list indexes with sizes']] }
  ]
};

/* ---------- Lesson 8: the planner (code) ---------- */
// The numbers are real: PostgreSQL 19 defaults, and the orders table of the labs (10,000 rows in 64 pages) with its pg_stats after ANALYZE.
const PQ3_STATS = {
  status: { nullFrac: 0, nDistinct: 3, mcv: ['shipped', 'pending', 'refunded'], freq: [0.75, 0.2, 0.05] },
  customer_id: { nullFrac: 0, nDistinct: 500, mcv: [], freq: [] },
  total: { nullFrac: 0, nDistinct: 1000, mcv: [], freq: [] }
};
const PQ3_SOLVED = 'function seqScanCost(pages, tuples, quals) {\n  return pages * 1.0 + tuples * 0.01 + tuples * 0.0025 * quals;\n}\nfunction estimateRows(tuples, st, value) {\n  const i = st.mcv.indexOf(value);\n  let sel;\n  if (i >= 0) sel = st.freq[i];\n  else {\n    const rest = 1 - st.nullFrac - st.freq.reduce((a, b) => a + b, 0);\n    const others = st.nDistinct - st.mcv.length;\n    sel = others > 1 ? rest / others : rest;\n  }\n  return Math.max(1, Math.round(tuples * sel));\n}\nfunction estimateAnd(tuples, sels) {\n  return Math.max(1, Math.round(tuples * sels.reduce((a, b) => a * b, 1)));\n}\n';
const PQ3_STARTER = '// PostgreSQL 19 defaults: seq_page_cost = 1.0, cpu_tuple_cost = 0.01, cpu_operator_cost = 0.0025\n// 1. Cost of a sequential scan: every page is read, every row is processed, and every filter test costs an operator\nfunction seqScanCost(pages, tuples, quals) {\n  return 0; // TODO\n}\n\n// 2. Rows matching "column = value", from pg_stats: { nullFrac, nDistinct, mcv: [values], freq: [fractions] }\nfunction estimateRows(tuples, st, value) {\n  return 0; // TODO: a most-common value uses its own frequency; any other value shares what is left\n}\n\n// 3. Rows matching several conditions, assuming they are independent: sels is a list of fractions\nfunction estimateAnd(tuples, sels) {\n  return 0; // TODO\n}\n\nconsole.log(seqScanCost(64, 10000, 1)); // PostgreSQL says 189.00\n';
function PQ3_ref() {
  const seq = (pages, tuples, quals) => pages * 1.0 + tuples * 0.01 + tuples * 0.0025 * quals;
  const est = (tuples, st, value) => { const i = st.mcv.indexOf(value); let sel; if (i >= 0) sel = st.freq[i]; else { const rest = 1 - st.nullFrac - st.freq.reduce((a, b) => a + b, 0), others = st.nDistinct - st.mcv.length; sel = others > 1 ? rest / others : rest; } return Math.max(1, Math.round(tuples * sel)); };
  const and = (tuples, sels) => Math.max(1, Math.round(tuples * sels.reduce((a, b) => a * b, 1)));
  return { seq, est, and };
}
const PQ3_CASES = {
  seq: [[64, 10000, 0], [64, 10000, 1], [3, 500, 0], [64, 10000, 2], [1, 1, 1]],
  est: [[10000, PQ3_STATS.status, 'pending'], [10000, PQ3_STATS.status, 'shipped'], [10000, PQ3_STATS.customer_id, 7], [10000, PQ3_STATS.status, 'cancelled'], [500, PQ3_STATS.customer_id, 1], [10000, { nullFrac: 0.1, nDistinct: 11, mcv: ['a'], freq: [0.5] }, 'z']],
  and: [[10000, [0.2, 0.5]], [10000, [0.75, 0.0002]], [10000, [0.05, 0.05, 0.05]], [1000, [1]]]
};
function PQ3_chk(s, name, cases) { const f = s.api && s.api[name], R = PQ3_ref(); const key = name === 'seqScanCost' ? 'seq' : name === 'estimateRows' ? 'est' : 'and'; if (typeof f !== 'function') return false; return cases.every(c => { let r; try { r = f(...JSON.parse(JSON.stringify(c))); } catch (e) { return false; } return typeof r === 'number' && Math.abs(r - R[key](...c)) < 1e-6; }); }
const PQ3_planner = {
  id: 'pg-planner', title: 'The planner: costs and estimates', mins: 12, needs: 'pg-indexes',
  goal: 'compute a sequential scan cost and a row estimate yourself, and explain why stale statistics lead to bad plans.',
  cards: [
    { t: 'read', h: 'Same SQL, different plan, on a different day',
      body: 'SQL says what you want, not how to get it. For each query the [[planner]] generates candidate plans, estimates the **cost** of each, and runs the cheapest.\n\nA cost is a made-up unit anchored to reading one page sequentially (`seq_page_cost = 1.0`). A random page costs 4.0 (`random_page_cost`), a row 0.01, a condition test 0.0025. To apply these it must know **how many rows** each step produces. It estimates that from [[statistics]]: row and page counts in `pg_class`, and per-column facts in `pg_stats` gathered by `ANALYZE`.',
      points: ['cost = page reads + row processing + operator evaluations', 'The row estimate drives everything: scan type, join order, join method', 'Statistics come from ANALYZE (a sample of 30,000 rows by default), run by autovacuum', 'Wrong statistics → wrong estimates → wrong plan'],
      analogy: 'Planning a road trip with only a map: you estimate each route\'s time from distances and speed limits (statistics). If the map is old and a bridge closed, your plan looks cheapest on paper and is terrible in real life.' },
    { t: 'viz', h: 'From a WHERE clause to a plan', body: 'Query: `SELECT * FROM orders WHERE status = \'pending\'`. The planner knows 10,000 rows in 64 pages, and pg_stats for status: shipped 75%, pending 20%, refunded 5%.',
      size: [800, 270],
      nodes: {
        q: { x: 110, y: 60, label: 'status = \'pending\'', w: 190, kind: 'a' },
        st: { x: 110, y: 190, label: 'pg_stats: status', w: 190, sub: 'pending 20%', kind: 'd', state: 'off' },
        sel: { x: 360, y: 125, label: 'selectivity', w: 140, sub: '?', shape: 'pill', kind: 'b', state: 'off' },
        rows: { x: 560, y: 60, label: 'row estimate', w: 160, sub: '?', kind: 'c', state: 'off' },
        cost: { x: 560, y: 190, label: 'seq scan cost', w: 160, sub: '?', kind: 'c', state: 'off' },
        plan: { x: 730, y: 125, label: 'Plan', w: 100, sub: 'cheapest', shape: 'pill', kind: 'b', state: 'off' }
      },
      edges: [['q', 'sel'], ['st', 'sel'], ['sel', 'rows'], ['sel', 'cost'], ['rows', 'plan', { dash: true }], ['cost', 'plan', { dash: true }]],
      steps: [
        { cap: 'The condition is an equality on column status. The planner looks at the column\'s statistics.', do: [['set', 'st', { state: 'active' }]] },
        { cap: '"pending" is in the most-common-values list with frequency 0.20. So the selectivity of the condition is 0.20.', do: [['set', 'sel', { state: 'ok', sub: '0.20' }], ['send', 'st', 'sel', '0.20', 'ok']] },
        { cap: 'Rows = 10,000 × 0.20 = 2,000. That is the number you see as rows=2000 in EXPLAIN.', do: [['set', 'rows', { state: 'ok', sub: '2,000' }], ['send', 'sel', 'rows', '× 10,000', 'ok']] },
        { cap: 'Sequential scan cost: 64 pages × 1.0 + 10,000 rows × 0.01 + 10,000 filter tests × 0.0025 = 189.', do: [['set', 'cost', { state: 'ok', sub: '64 + 100 + 25 = 189' }], ['send', 'sel', 'cost', 'pages, rows', 'ok']] },
        { cap: 'The same is done for every index and join order. The cheapest total wins and becomes the plan.', do: [['set', 'plan', { state: 'ok', sub: 'Seq Scan (189)' }], ['send', 'cost', 'plan', 'lowest', 'ok']] }
      ],
      predict: { at: 3, q: 'Table orders: 64 pages, 10,000 rows, one filter condition. With seq_page_cost 1.0, cpu_tuple_cost 0.01 and cpu_operator_cost 0.0025, what is the sequential scan cost?', options: ['189: 64 + 100 + 25', '64: just the pages', '10,000: one unit per row', '2,000: the estimated matching rows'], answer: 0, why: 'Cost adds I/O (64 pages × 1.0), per-row processing (10,000 × 0.01 = 100) and the filter evaluation (10,000 × 0.0025 = 25). Without a WHERE, the last term would be 0 and the cost 164.' } },
    { t: 'quiz', q: 'A table grew from 1,000 rows to 5,000,000 rows through bulk loading, and ANALYZE has not run since. What is the most likely effect on queries?',
      options: ['The planner works from outdated statistics, so its row estimates can be badly wrong and it may pick a poor plan', 'Queries fail with an error until ANALYZE runs', 'The planner automatically runs ANALYZE before planning each query', 'Nothing: the planner counts the rows in the table each time it plans'], answer: 0,
      why: 'Planning uses stored statistics, not a fresh count. The planner does correct the table size from the file size, but per-column distributions stay old until ANALYZE (or autovacuum\'s auto-analyze) refreshes them.',
      whyNot: { 1: 'PostgreSQL still runs and plans the query. It just plans it with old information.', 2: 'The planner never runs ANALYZE. Autovacuum may do it afterwards, in the background.', 3: 'Counting rows would cost as much as the query itself. The planner uses reltuples/relpages and pg_stats.' } },
    { t: 'play', kind: 'code', h: 'Try it: be the planner',
      body: 'Write the three formulas the planner uses. The checks use the real `orders` table and its real `pg_stats` from the labs, plus edge cases such as a value the statistics have never seen.',
      size: [800, 260],
      starter: PQ3_STARTER, expose: ['seqScanCost', 'estimateRows', 'estimateAnd'],
      view: s => {
        const a = PQ3_chk(s, 'seqScanCost', PQ3_CASES.seq), b = PQ3_chk(s, 'estimateRows', PQ3_CASES.est), c = PQ3_chk(s, 'estimateAnd', PQ3_CASES.and);
        return { nodes: {
          f1: { x: 150, y: 50, label: 'seqScanCost()', w: 190, sub: '64 + 100 + 25 = 189', kind: 'c', state: a ? 'ok' : 'off' },
          f2: { x: 150, y: 130, label: 'estimateRows()', w: 190, sub: 'MCV or what is left', kind: 'c', state: b ? 'ok' : 'off' },
          f3: { x: 150, y: 210, label: 'estimateAnd()', w: 190, sub: 'sel A × sel B', kind: 'c', state: c ? 'ok' : 'off' },
          plan: { x: 560, y: 130, label: 'Planner', w: 200, sub: a && b && c ? 'you can predict EXPLAIN' : 'incomplete', shape: 'pill', kind: 'b', state: a && b && c ? 'ok' : undefined }
        }, edges: [['f1', 'plan', { dash: !a }], ['f2', 'plan', { dash: !b }], ['f3', 'plan', { dash: !c }]] };
      },
      goals: [
        { text: 'seqScanCost(pages, tuples, quals): 64 pages, 10,000 rows, 1 filter → 189', check: s => PQ3_chk(s, 'seqScanCost', PQ3_CASES.seq), solve: [PQ3_SOLVED] },
        { text: 'estimateRows: a most-common value uses its frequency (pending → 2,000); any other value shares what is left (customer 7 → 20)', check: s => PQ3_chk(s, 'estimateRows', PQ3_CASES.est), solve: [PQ3_SOLVED] },
        { text: 'estimateAnd multiplies selectivities, never returns less than 1 row (the planner assumes independent conditions)', check: s => PQ3_chk(s, 'estimateAnd', PQ3_CASES.and), solve: [PQ3_SOLVED] }
      ],
      hints: ['Cost = pages × 1.0 + tuples × 0.01 + tuples × 0.0025 × quals.', 'selectivity = st.freq[i] if the value is in st.mcv, otherwise (1 − nullFrac − sum of freq) ÷ (nDistinct − mcv.length). Rows = round(tuples × selectivity), at least 1.', 'estimateAnd: multiply all fractions, times tuples, round, and keep at least 1.'],
      done: 'You just rebuilt the core of costsize.c and selfuncs.c (simplified). Real PostgreSQL adds histograms for ranges, correlation for index scans, and join selectivity, but the idea is the same: stored statistics → row estimate → cost → cheapest plan. Independence is also why correlated columns fool the planner: country = \'de\' AND city = \'Berlin\' is multiplied as if unrelated.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** forcing the planner with `SET enable_seqscan = off` (or hints copied from other databases) when a query is slow. It hides the symptom in one session; the real cause is almost always a wrong **estimate**: stale statistics, correlated columns, or a skewed value the sample missed.\n\n**Best practice:** compare estimated and actual rows in `EXPLAIN ANALYZE` and fix the estimate. Run `ANALYZE` after bulk loads. Raise the sample for a skewed column with `ALTER TABLE t ALTER COLUMN c SET STATISTICS 500`, add `CREATE STATISTICS` for correlated columns, and on SSD storage lower `random_page_cost` to about 1.1 so index scans are priced fairly.',
      points: ['enable_* settings are for experiments, not for fixes', 'CREATE STATISTICS (dependencies) … teaches the planner that columns are related', 'default_statistics_target = 100 → ~30,000 sampled rows'] },
    { t: 'quiz', kind: 'multi', q: 'Which inputs does the planner use to estimate how many rows match WHERE status = \'pending\'?',
      options: ['pg_class.reltuples and relpages, scaled to the current table size', 'The most common values and frequencies in pg_stats for the status column', 'A count of matching rows taken right now, by scanning the table', 'The row count the same query returned the last time it ran'], answer: [0, 1],
      why: 'Planning is cheap because it relies on stored statistics: table size from pg_class and column distributions from pg_stats. It does not execute the query or remember earlier results.',
      whyNot: { 2: 'Scanning at plan time would cost as much as the query. The planner never does that.', 3: 'PostgreSQL does not keep per-query history in the planner. Each plan is made from current statistics (pg_stat_statements records runs, but the planner ignores it).' } },
    { t: 'quiz', kind: 'fill', q: 'On SSD storage, random page reads cost little more than sequential ones. A common value for random_page_cost (default 4.0) is close to:', pre: 'random_page_cost = ', post: '', answer: ['1.1', '1', '1.0', '1.2', '1.5'], placeholder: 'number',
      why: 'The default of 4.0 models spinning disks. With SSD or cached data, 1.1 to 1.5 is typical, which makes index scans and bitmap scans look as cheap as they really are.' },
    { t: 'recap', points: ['The [[planner]] picks the cheapest plan by estimated cost.', 'Seq scan cost = pages × 1.0 + rows × 0.01 + rows × 0.0025 × conditions.', 'Row estimates come from [[statistics]]: most common values, distinct counts, histograms.', 'Fix bad plans by fixing estimates (ANALYZE, statistics target, CREATE STATISTICS), not by disabling plan types.'],
      cheat: [['ANALYZE t;', 'refresh statistics for a table'], ["SELECT attname, n_distinct, most_common_vals FROM pg_stats WHERE tablename = 't';", 'what the planner knows'], ['SELECT relpages, reltuples FROM pg_class WHERE relname = \'t\';', 'table size in the planner\'s eyes'], ['ALTER TABLE t ALTER COLUMN c SET STATISTICS 500;', 'larger sample for a skewed column'], ['CREATE STATISTICS s (dependencies) ON a, b FROM t;', 'correlated columns']] }
  ]
};

/* ---------- Lesson 9: reading EXPLAIN ---------- */
const PQ3_explain = {
  id: 'pg-explain', title: 'Reading EXPLAIN ANALYZE', mins: 12, needs: 'pg-planner',
  goal: 'read a query plan top to bottom, find where the estimate and the reality differ, and fix it.',
  cards: [
    { t: 'read', h: 'The query is slow. What is it actually doing?',
      body: '`EXPLAIN` prints the plan the planner chose, without running the query. `EXPLAIN ANALYZE` **runs** it and adds what really happened: actual time, actual rows and loops for every node. (Since PostgreSQL 18 it also reports buffer usage by default.)\n\nA plan is a tree. Data flows from the indented leaves (scans) up to the root. Each node shows `cost=startup..total`, `rows` (the estimate) and `width` (bytes per row). With ANALYZE you also see `actual time=first..last`, `rows` (reality) and `loops`.\n\nThe most useful skill: compare **estimated rows** with **actual rows** at every node. A gap of 10× or more is where the plan went wrong.',
      points: ['cost is in planner units, not milliseconds; actual time is milliseconds', 'actual time and rows are per loop: multiply by loops', 'Rows Removed by Filter = work thrown away', 'EXPLAIN ANALYZE really executes INSERT/UPDATE/DELETE: wrap it in BEGIN … ROLLBACK'],
      analogy: 'A GPS route with both the predicted and the real time at every junction. The junction where "predicted 2 min, took 40 min" is the one to fix.' },
    { t: 'viz', h: 'A hash join, step by step', body: 'Orders over 990 joined to their customers. The planner estimates 90 orders and 500 customers, and chooses a hash join.',
      size: [800, 310],
      nodes: {
        j: { x: 400, y: 40, label: 'Hash Join', w: 220, sub: 'rows=90', kind: 'b', state: 'off' },
        o: { x: 190, y: 160, label: 'Seq Scan orders', w: 220, sub: 'filter total > 990', kind: 'c', state: 'off' },
        h: { x: 610, y: 130, label: 'Hash', w: 180, sub: 'build side', kind: 'd', state: 'off' },
        c: { x: 610, y: 240, label: 'Seq Scan customers', w: 220, sub: '500 rows', kind: 'c', state: 'off' }
      },
      edges: [['j', 'o'], ['j', 'h'], ['h', 'c']],
      steps: [
        { cap: 'Two inputs: orders (10,000 rows, of which about 90 pass the filter) and customers (500 rows). One of them will be hashed.', do: [['focus', 'o', 'c']] },
        { cap: 'The planner hashes customers: Seq Scan on customers feeds a Hash node that builds an in-memory table on c.id (Batches: 1 means it fit in work_mem).', do: [['set', 'c', { state: 'ok', sub: '500 rows read' }], ['set', 'h', { state: 'ok', sub: '500 rows in memory' }], ['send', 'c', 'h', '500 rows', 'ok']] },
        { cap: 'Now Seq Scan on orders reads all 10,000 rows and keeps the 90 with total > 990. "Rows Removed by Filter: 9910" is the waste.', do: [['set', 'o', { state: 'active', sub: '10,000 read · 90 kept' }]] },
        { cap: 'Each of the 90 orders probes the hash table. c.id is unique, so each probe finds at most one customer: cheap.', do: [['send', 'o', 'j', '90 probes', 'ok'], ['send', 'h', 'j', 'lookup', 'ok']] },
        { cap: 'Matches are emitted: 90 rows leave the root. Estimated 90, actual 90: the statistics were good.', do: [['set', 'j', { state: 'ok', sub: 'est 90 · actual 90' }], ['set', 'o', { state: 'ok' }]] }
      ],
      predict: { at: 1, q: 'Which input does the planner build the hash table from, and why?', options: ['customers: small, and its key is unique so every probe is cheap', 'orders: only 90 rows survive the filter, so it is the smaller input', 'The table named first in the SQL', 'Always the larger table'], answer: 0, why: 'The hash table goes on the input whose cost works out cheaper overall. Here customers (500 rows, unique key) is hashed and the 90 filtered orders probe it. Hashing the filtered orders looks smaller but its join key repeats, so probes would compare against fuller buckets. The order of tables in the SQL does not matter.' } },
    { t: 'quiz', q: 'In EXPLAIN ANALYZE a node shows: Seq Scan on events (cost=0.00..1200.00 rows=1 width=40) (actual time=0.02..95.3 rows=48000 loops=1). What does this tell you?',
      options: ['The planner estimated 1 row but 48,000 matched: its statistics or assumptions are wrong for this condition', 'The scan returned 1 row in 95 milliseconds', 'The query cost 1,200 milliseconds', 'The scan was run 48,000 times'], answer: 0,
      why: 'rows=1 inside the cost parentheses is the estimate; rows=48000 after "actual" is reality, with loops=1 meaning one execution. A gap this big usually comes from stale statistics, correlated columns or a skewed value, and it leads to bad join and scan choices upstream.',
      whyNot: { 1: 'The first rows= is the planner\'s estimate, not the result. The result is the rows= after "actual".', 2: 'Cost is a unitless planner estimate. Only "actual time" is in milliseconds.', 3: 'loops=1 means the node ran once. A node that runs 48,000 times shows loops=48000.' } },
    { t: 'cmds', list: ['EXPLAIN', 'SELECT', 'UPDATE', 'ANALYZE', 'SET', 'pg_stats'] },
    { t: 'play', kind: 'terminal', h: 'Try it: find the misestimate and fix it',
      body: 'The orders table is analysed and has an index on customer_id. Read two plans with `EXPLAIN (ANALYZE)`, then change most of the data and watch the planner\'s estimate go wrong, until `ANALYZE` repairs it.',
      size: [800, 330], prompt: 'lab=#',
      welcome: 'psql (19.0). customers (500 rows) and orders (10,000 rows) are loaded and analysed.',
      init: () => PQL_init('pg-explain'),
      cmds: PQL_cmds(),
      try: ["EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = 'pending';", 'EXPLAIN SELECT * FROM orders WHERE id = 42;', 'SET enable_hashjoin = off;', "SELECT attname, n_distinct FROM pg_stats WHERE tablename = 'orders';"],
      view: s => PQ3_planView(s),
      goals: [
        { text: 'Run EXPLAIN (ANALYZE) on status = \'pending\' and compare the estimate with the actual rows (both 2,000)', check: s => PQL_sawOk(s, /^EXPLAIN \(ANALYZE\) SELECT \* FROM orders WHERE status/, /rows=2000 width=\d+\) \(actual time=[\d.]+\.\.[\d.]+ rows=2000\.00/),
          solve: ["EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = 'pending';"] },
        { text: 'Join orders to customers for total > 990 and find the Hash Join and the table it hashes', check: s => PQL_sawOk(s, /JOIN customers/, /Hash Join[\s\S]*Seq Scan on orders[\s\S]*->  Hash\b[\s\S]*Seq Scan on customers/),
          solve: ['EXPLAIN (ANALYZE) SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.total > 990;'] },
        { text: 'UPDATE most orders to pending, see the estimate go wrong, run ANALYZE and see it correct itself', check: s => PQL_ran(s, /^ANALYZE orders/) && PQL_saw(s, /rows=3812 width=\d+\) \(actual time=[\d.]+\.\.[\d.]+ rows=9200\.00/) && PQL_saw(s, /rows=9200 width=\d+\) \(actual time=[\d.]+\.\.[\d.]+ rows=9200\.00/),
          solve: ["UPDATE orders SET status = 'pending' WHERE total < 900;", "EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = 'pending';", 'ANALYZE orders;', "EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = 'pending';"] }
      ],
      hints: ['EXPLAIN (ANALYZE) SELECT * FROM orders WHERE status = \'pending\'; The first rows= is the estimate, the one after "actual" is the truth.', 'EXPLAIN (ANALYZE) SELECT o.id, c.name FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.total > 990;', 'Run UPDATE orders SET status = \'pending\' WHERE total < 900; then the same EXPLAIN. The estimate (about 3,800) is far from 9,200. Then ANALYZE orders; and explain again.'],
      done: 'The statistics said "20% pending", so after the UPDATE the planner still believed that, and only partly corrected it from the larger table size. ANALYZE re-sampled the column and the estimate became exact. In a bigger query that gap would have chosen the wrong join method and order.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** reading only the top line (`Execution Time`), comparing `cost` with milliseconds, or running `EXPLAIN ANALYZE` on an `UPDATE` or `DELETE` in production: it really runs it, and commits. Another trap: the time shown on a node inside a nested loop is **per loop**, so `actual time=0.05 loops=20000` is a full second.\n\n**Best practice:** wrap writes in `BEGIN; EXPLAIN ANALYZE …; ROLLBACK;`. Find the node with the largest gap between estimated and actual rows, or the largest `actual time × loops`. Look at `Rows Removed by Filter` (a missing index) and, with `BUFFERS`, `shared read` (disk) against `shared hit` (cache). Fix the cause, then re-run and compare.',
      points: ['Slow = big (actual time × loops), or big estimate error', 'Rows Removed by Filter: 9910 → index candidate', 'BUFFERS: hit = cache, read = disk'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about EXPLAIN ANALYZE are true?',
      options: ['It executes the statement, so an UPDATE really changes data unless you roll back', 'actual time is in milliseconds, and cost is in the planner\'s own units', 'For a node with loops=1000, the shown actual time and rows are averages per loop', 'It estimates the plan only and never reads the table'], answer: [0, 1, 2],
      why: 'ANALYZE means "analyse by running". Costs are abstract units, times are real milliseconds, and per-node figures are per loop, so multiply by loops to get the total.',
      whyNot: { 3: 'That describes plain EXPLAIN (without ANALYZE), which only plans.' } },
    { t: 'quiz', kind: 'order', q: 'Order a sensible way to investigate a slow query.',
      items: ['Run EXPLAIN (ANALYZE, BUFFERS) on the query, inside a transaction you roll back if it writes', 'Find the node with the biggest gap between estimated and actual rows, or the most time', 'Fix the cause: ANALYZE, an index, a rewritten condition, or better statistics', 'Run EXPLAIN (ANALYZE) again and compare the plan and the time'],
      why: 'Measure, locate, change one thing, measure again. Changing several things at once, or skipping the second measurement, makes it impossible to know what helped.' },
    { t: 'recap', points: ['EXPLAIN shows the plan; EXPLAIN ANALYZE also runs it and shows the actual rows, time and loops.', 'Plans execute from the indented leaves up; per-node time is per loop.', 'Compare estimated and actual rows: a 10× gap is the bug.', 'Fix estimates with ANALYZE and better statistics before touching plan settings.'],
      cheat: [['EXPLAIN SELECT …;', 'plan only'], ['EXPLAIN (ANALYZE, BUFFERS) SELECT …;', 'run it, with cache hits and disk reads'], ['BEGIN; EXPLAIN ANALYZE UPDATE …; ROLLBACK;', 'measure a write safely'], ['ANALYZE t;', 'refresh statistics'], ['SET enable_seqscan = off;', 'experiment only, never a fix']] }
  ]
};

const PQ3 = { title: 'Finding rows fast', desc: 'Stage 3. How indexes work, how the planner estimates cost from statistics, and how to read EXPLAIN ANALYZE.', lessons: [PQ3_indexes, PQ3_planner, PQ3_explain] };
