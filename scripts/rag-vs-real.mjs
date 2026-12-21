// Replays the RAG course's psql lab lines in the simulator and in a real pgvector server, and prints every difference.
// Also runs every SQL snippet shown in the lessons against the real server (they must execute without an error).
// Run after changing content/academy/rag/m4.js (the RV4_* engine) or any SQL in the lessons:
//   node scripts/rag-vs-real.mjs        (needs docker; uses the container "rag-pgv" or starts pgvector/pgvector:pg19-trixie
//                                        for the run and removes it afterwards; exits 1 on an unexpected difference)
// KNOWN simplifications, compared after masking (the lab is a teaching model, not a planner):
//   - EXPLAIN cost/rows/width numbers and the dash rule under a table header are masked; trailing spaces are ignored.
//   - The lab plans only `ORDER BY embedding <op> const [LIMIT n]` on one table; any other plan shape is not modelled.
//   - Each lab line is one statement; multi-line input and several statements on one line are not supported.
//   - Before the extension's library is loaded in a session, real Postgres treats hnsw.* / ivfflat.* names as unknown
//     placeholders. The harness loads the library first (see below), so that behaviour is not compared.
//   - Anything outside the lab's grammar answers "this lab does not understand ..." and is not part of the case lists.
import vm from 'node:vm'; import { readFileSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import matter from 'gray-matter';

const dir = fileURLToPath(new URL('../content/academy/rag/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const X = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8').replace(/^export default COURSE;$/m, '')).join('\n;\n') + '\n;({ COURSE, RV4_sql, RV4_init })', { console });
const NAME = process.env.RAG_PGV || 'rag-pgv', IMAGE = 'pgvector/pgvector:pg19-trixie';
const sh = (args, input) => spawnSync('docker', args, { input, encoding: 'utf8' });
let started = false;
if (sh(['inspect', '-f', '{{.State.Running}}', NAME]).stdout.trim() !== 'true') {
  sh(['rm', '-f', NAME]);
  const r = sh(['run', '-d', '--name', NAME, '-e', 'POSTGRES_PASSWORD=lab', IMAGE]); if (r.status) { console.error('cannot start ' + IMAGE + ': ' + r.stderr); process.exit(2); }
  started = true; for (let i = 0; i < 60 && sh(['exec', NAME, 'pg_isready', '-U', 'postgres']).status; i++) spawnSync('sleep', ['1']);
  for (let i = 0; i < 30 && sh(['exec', NAME, 'psql', '-U', 'postgres', '-tAc', 'select 1']).status; i++) spawnSync('sleep', ['1']);
}
const psql = (db, input, ...extra) => sh(['exec', '-i', NAME, 'psql', '-U', 'postgres', '-d', db, '-X', ...extra], input);
const mkdb = db => psql('postgres', `DROP DATABASE IF EXISTS ${db};\nCREATE DATABASE ${db};\n`);
const norm = t => t.replace(/-{20,}/g, '---').replace(/\(cost=[\d.]+\.\.[\d.]+ rows=\d+ width=\d+\)/g, '(cost=… rows=… width=…)').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').trim();
// the lines the course itself teaches: every goal solution and every Try chip of the terminal lab, in lesson order
const lab = X.COURSE.modules.flatMap(m => m.lessons).flatMap(l => l.cards).find(c => c.t === 'play' && c.kind === 'terminal');
const own = [...lab.goals.flatMap(g => g.solve), ...(lab.try || [])];
const cases = {
 "basic": [
  "SHOW hnsw.ef_search;",
  "CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));",
  "CREATE EXTENSION vector;",
  "CREATE EXTENSION vector;",
  "CREATE EXTENSION IF NOT EXISTS vector;",
  "CREATE EXTENSION nope;",
  "SHOW hnsw.ef_search;",
  "CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));",
  "CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));",
  "\\d chunks",
  "INSERT INTO chunks (body, embedding) VALUES ('refund policy', '[9,1,0]'), ('return a damaged item', '[8,2,1]'), ('reset password', '[0,9,1]'), ('two-factor sign in', '[1,8,2]'), ('shipping times', '[0,1,9]'), ('cancel an order', '[2,0,8]');",
  "INSERT INTO chunks (body, embedding) VALUES ('bad', '[1,2]');",
  "INSERT INTO chunks (body, embedding) VALUES ('bad', '[1,2,x]');",
  "INSERT INTO chunks (body, embedding) VALUES ('bad', '1,2,3');",
  "INSERT INTO chunks (body, embedding) VALUES ('bad', '[]');",
  "INSERT INTO chunks (nope) VALUES ('x');",
  "SELECT id, body FROM chunks ORDER BY embedding <=> '[3,1,0]' LIMIT 2;",
  "SELECT id, embedding <=> '[3,1,0]' AS distance FROM chunks ORDER BY distance LIMIT 3;",
  "SELECT id, embedding <-> '[3,1,0]' AS distance FROM chunks ORDER BY distance LIMIT 3;",
  "SELECT id, embedding <#> '[3,1,0]' AS distance FROM chunks ORDER BY distance LIMIT 3;",
  "SELECT id, (embedding <#> '[3,1,0]') * -1 AS inner_product FROM chunks ORDER BY inner_product DESC LIMIT 2;",
  "SELECT id, 1 - (embedding <=> '[3,1,0]') AS similarity FROM chunks ORDER BY similarity DESC LIMIT 2;",
  "SELECT embedding <=> '[1,2]' FROM chunks LIMIT 1;",
  "SELECT * FROM chunks LIMIT 2;",
  "SELECT count(*) FROM chunks;",
  "SELECT * FROM nothing;",
  "SELEC 1;",
  "SELECT id FROM chunks ORDER BY nope LIMIT 1;",
  "INSERT INTO chunks (body, embedding) VALUES ('empty', '[0,0,0]');",
  "SELECT id, embedding <=> '[3,1,0]' AS distance FROM chunks ORDER BY distance;",
  "DELETE FROM chunks WHERE id = 7;",
  "DELETE FROM chunks WHERE id = 99;"
 ],
 "plans": [
  "CREATE EXTENSION vector;",
  "CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));",
  "INSERT INTO chunks (body, embedding) VALUES ('refund policy', '[9,1,0]'), ('return a damaged item', '[8,2,1]'), ('reset password', '[0,9,1]'), ('two-factor sign in', '[1,8,2]'), ('shipping times', '[0,1,9]'), ('cancel an order', '[2,0,8]');",
  "EXPLAIN SELECT id FROM chunks ORDER BY embedding <=> '[3,1,0]' LIMIT 2;",
  "CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);",
  "EXPLAIN SELECT id FROM chunks ORDER BY embedding <=> '[3,1,0]' LIMIT 2;",
  "SET enable_seqscan = off;",
  "EXPLAIN SELECT id FROM chunks ORDER BY embedding <=> '[3,1,0]' LIMIT 2;",
  "EXPLAIN SELECT id FROM chunks ORDER BY embedding <-> '[3,1,0]' LIMIT 2;",
  "EXPLAIN SELECT id FROM chunks ORDER BY embedding <=> '[3,1,0]';",
  "EXPLAIN SELECT id FROM chunks ORDER BY embedding <=> '[ 3 , 1.5 , 0 ]' LIMIT 5;",
  "SET hnsw.iterative_scan = off;",
  "SET hnsw.ef_search = 2;",
  "SELECT id FROM chunks ORDER BY embedding <=> '[3,1,0]' LIMIT 5;",
  "SET hnsw.ef_search = 0;",
  "SET hnsw.ef_search = 1001;",
  "SET hnsw.ef_search = abc;",
  "SHOW hnsw.ef_search;",
  "SHOW hnsw.iterative_scan;",
  "SET hnsw.iterative_scan = foo;",
  "SET hnsw.nope = 1;",
  "SHOW hnsw.nope;",
  "RESET hnsw.ef_search;",
  "SHOW hnsw.ef_search;",
  "SHOW enable_seqscan;",
  "SET enable_seqscan = maybe;",
  "SET ivfflat.probes = 0;",
  "SET ivfflat.probes = -2;",
  "SET ivfflat.probes = 10;",
  "SHOW ivfflat.probes;",
  "SET ivfflat.iterative_scan = strict_order;",
  "SHOW maintenance_work_mem;",
  "SHOW max_parallel_maintenance_workers;",
  "SET foo = 1;",
  "\\d chunks"
 ],
 "indexes": [
  "CREATE EXTENSION vector;",
  "CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));",
  "INSERT INTO chunks (body, embedding) VALUES ('refund policy', '[9,1,0]'), ('return a damaged item', '[8,2,1]'), ('reset password', '[0,9,1]'), ('two-factor sign in', '[1,8,2]'), ('shipping times', '[0,1,9]'), ('cancel an order', '[2,0,8]');",
  "CREATE INDEX ON chunks USING hnsw (embedding);",
  "CREATE INDEX ON chunks USING hnsw (embedding vector_foo_ops);",
  "CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 10);",
  "CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops) WITH (m = 1);",
  "CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops) WITH (ef_construction = 3);",
  "CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops) WITH (foo = 3);",
  "CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);",
  "CREATE INDEX ON chunks USING ivfflat (embedding vector_l2_ops) WITH (lists = 100);",
  "CREATE INDEX ON chunks USING ivfflat (embedding vector_ip_ops) WITH (lists = 6);",
  "CREATE INDEX ON chunks USING ivfflat (embedding vector_l2_ops) WITH (lists = 0);",
  "CREATE INDEX ON chunks USING ivfflat (embedding vector_l1_ops);",
  "CREATE INDEX named ON chunks USING hnsw (embedding vector_ip_ops);",
  "CREATE INDEX named ON chunks USING hnsw (embedding vector_ip_ops);",
  "\\d chunks",
  "DROP INDEX nope;",
  "DROP INDEX IF EXISTS nope;",
  "DROP INDEX chunks_pkey;",
  "DROP INDEX chunks_embedding_idx;",
  "DROP INDEX named;",
  "\\d chunks",
  "\\d nothing",
  "DROP TABLE chunks;",
  "DROP TABLE chunks;"
 ],
 "badvec": [
  "CREATE EXTENSION vector;",
  "CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '1,2,3');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[1,2,3');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[1,2,3]x');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', 'abc');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[1,,3]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[1,2,3,]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[NaN,1,2]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[Infinity,1,2]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[1e50,1,2]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[ 1 , 2 , 3 ]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[1,2');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[1.5.5,2,3]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[1 2 3]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[a,b,c]');",
  "INSERT INTO chunks (body, embedding) VALUES ('a', '[0.1,0.25,1e-3]');",
  "INSERT INTO chunks (body, embedding) VALUES ('bad', '1,2,3');",
  "SELECT * FROM chunks;",
  "SELECT embedding <=> '[1,2,3]' AS d, embedding <-> '[0.1,0.2,0.3]' AS e, embedding <#> '[1,1,1]' AS f FROM chunks ORDER BY d;"
 ]
};
cases.course_lab = own;
const KNOWN = new Set([]);   // 'case: line'
let diffs = 0, n = 0;
for (const [name, lines] of Object.entries(cases)) {
  const db = 'rv_' + name.replace(/\W/g, '_'); mkdb(db);
  const s = X.RV4_init(), ok = [];
  for (const line of lines) {
    n++;
    const r = X.RV4_sql(s, line), sim = norm(r.err ?? r.out);
    // session settings accepted so far are replayed (DDL and rows persist in the database); output of the replay is discarded,
    // and the extension library is loaded first so hnsw.* names are real settings and not placeholders
    const input = "\\o /dev/null\nSET client_min_messages = warning;\nDO $$ BEGIN PERFORM vector_dims('[1]'::vector); EXCEPTION WHEN OTHERS THEN NULL; END $$;\n" + ok.join('\n') + '\nSET client_min_messages = notice;\n\\o\n' + line + '\n';
    const p = psql(db, input), isSet = /^(set|reset)\b/i.test(line);
    const real = norm((p.stderr || '') + (p.stdout || '')).replace(isSet ? /^SET\n/ : /^(SET\n)+/, '');
    if (real !== sim && !KNOWN.has(name + ': ' + line)) { diffs++; console.log(`--- ${name}: ${line.slice(0, 110)}\nSIM:\n${sim}\nREAL:\n${real}\n`); }
    if (!/ERROR/.test(p.stderr || '') && isSet) ok.push(line);
  }
}
console.log(n + ' lab lines compared');

// every SQL block in the lessons runs on the real server ($1 is a 1536-number vector, $2 a search phrase)
const lit = "'[" + Array.from({ length: 1536 }, (_, i) => ((i * 37) % 11) / 10 + 0.1).join(',') + "]'::vector(1536)";
const code = (id, pick) => X.COURSE.modules.flatMap(m => m.lessons).find(l => l.id === id).cards.find(c => c.code && pick.test(c.code)).code;
const base = "CREATE EXTENSION vector;\nCREATE TABLE chunks (id bigserial PRIMARY KEY, doc_id int, pos int, body text, embed_model text DEFAULT 'm', embedding vector(1536), fts tsvector);\nINSERT INTO chunks (doc_id, pos, body, embedding, fts) SELECT i % 50, i, 'refund policy ' || i, " + lit + ", to_tsvector('english', 'refund policy ' || i) FROM generate_series(1, 200) i;\n";
const snippets = [
  ['embeddings', 'CREATE EXTENSION vector;\n' + code('rag-embeddings', /CREATE TABLE chunks/)],
  ['metrics', base + code('rag-metrics', /<#>/)],
  ['ivfflat', base + code('rag-ann', /ivfflat/)],
  ['hnsw', base + code('rag-hnsw', /maintenance_work_mem/)],
  ['quant', base + code('rag-quant', /halfvec/)],
  ['filter', base + 'CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);\n' + code('rag-filter', /REINDEX/).replace("'…'", "'new text'").replace("'[…]'", lit)],
  ['hybrid', base + code('rag-hybrid', /WITH semantic/)]
];
let bad = 0;
for (const [name, sqlText] of snippets) {
  const db = 'rv_snip_' + name; mkdb(db);
  const sqlRun = sqlText.replace(/\$1/g, lit).replace(/\$2/g, "'refund'");
  const p = psql(db, sqlRun, '-v', 'ON_ERROR_STOP=1', '-o', '/dev/null'), err = (p.stderr || '').split('\n').filter(l => /ERROR|FATAL/.test(l));
  console.log((err.length ? 'FAIL ' : 'ok   ') + 'lesson snippet: ' + name + (err.length ? '\n  ' + err.join('\n  ') : '')); if (err.length) bad++;
}
if (started) sh(['rm', '-f', NAME]);
console.log(diffs + ' unexpected difference(s), ' + bad + ' failing snippet(s)'); process.exit(diffs || bad ? 1 : 0);
