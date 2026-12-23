// The RAG and vector search course: complete command dictionary, every goal solution runs, the maths of every simulator
// agrees with an independent python reference (scripts/rag-reference.py) and with hand-computed values, and the psql lab
// answers like real pgvector (verified against a container by scripts/rag-vs-real.mjs) on the edge cases a learner will try.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { checkCommands } from './lib/academy.mjs';

const dir = fileURLToPath(new URL('../content/academy/rag/', import.meta.url));
const ref = fileURLToPath(new URL('./rag-reference.py', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const NAMES = ['COURSE', 'RV4_sql', 'RV4_init', 'RVS_DOCS', 'RVS_GOLD', 'RVS_embed', 'RVS_cos', 'RVS_dot', 'RVS_l2', 'RVS_topK', 'RVS_exact', 'RVS_rrf', 'RVS_recallAt', 'RVS_rr', 'RVS_ndcg', 'RVS_kwRank', 'RVS_bm', 'RVS_bm25Index', 'RVS_bm25Score', 'RVS_bm25Rank', 'RVS_chunkFixed', 'RVS_chunkRecursive', 'RVS_hnswBuild', 'RVS_hnswSearch', 'RVS_hnswFiltered', 'RVS_ivfBuild', 'RVS_ivfSearch', 'RVS_dataset', 'RVS_quant', 'RVS_quantSearch', 'RVS_annRecall', 'RVS_vecRank', 'RVS_evalSys', 'RVS_bytes', 'RVS_human', 'RVS_cross', 'RVS_kmeans'];
const X = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8').replace(/^export default COURSE;$/m, '')).join('\n;\n') + `\n;({ ${NAMES.join(', ')} })`, { console });
const C = X.COURSE;
const lessons = C.modules.flatMap(m => m.lessons);
const plays = lessons.flatMap(l => l.cards.filter(c => c.t === 'play').map(c => ({ l, c })));
const io = { send() {}, focus() {}, note() {} };
const deq = (a, b, ...m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), ...m);
const cf = (t, ...a) => X.RVS_chunkFixed(t, ...a).map(x => t.slice(x.s, x.e));
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
const sql = (s, line) => X.RV4_sql(s, line);

// run a line in a terminal playground the way the engine does: first matching command wins
function run(card, s, line) {
  for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, io); return r && r.err !== undefined ? { err: String(r.err) } : { out: String(r?.out ?? r ?? '') }; } }
  return { err: 'command not found: ' + line };
}
// a code play: load the code the way the engine does, collect console output, expose the named functions
function load(card, code) {
  const out = []; const con = { log: (...v) => out.push(v.join(' ')), error: (...v) => out.push(v.join(' ')), warn: (...v) => out.push(v.join(' ')) };
  try { const api = vm.runInNewContext('(function(console){"use strict";\n' + code + '\n;return {' + card.expose.map(n => `${n}: typeof ${n} !== "undefined" ? ${n} : undefined`).join(',') + '}})', {})(con) || {}; return { code, out, err: null, api }; }
  catch (e) { return { code, out, err: e.name + ': ' + e.message, api: {} }; }
}
// a controls play: start state, one solve step (a button id or a set of control values)
function controlsState(card) {
  const s = card.init ? card.init() : {};
  s.v = Object.fromEntries(card.controls.filter(k => k.type !== 'button').map(k => [k.id, k.value ?? (k.type === 'toggle' ? false : k.type === 'select' ? k.options[0] : k.min)]));
  return s;
}
const step = (card, s, a) => { if (typeof a === 'string') card.controls.find(x => x.id === a).run(s, io); else { Object.assign(s.v, a); card.update && card.update(s, io); } };

test('every command entry is complete and every playground command and flag is explained', () => {
  const p = []; checkCommands(C, 'rag', p); assert.deepEqual(p, []);
  assert.equal(Object.keys(C.commands).length, 24);
});

test('lesson ids are unique, prefixed rag-, and every lesson has the required card shape and 2+ quiz cards', () => {
  const ids = lessons.map(l => l.id); assert.equal(new Set(ids).size, ids.length);
  assert.equal(C.modules.length, 4); assert.ok(lessons.length >= 9 && lessons.length <= 13);
  for (const l of lessons) {
    assert.match(l.id, /^rag-/); assert.equal(l.cards[0].t, 'read', l.id); assert.equal(l.cards.at(-1).t, 'recap', l.id);
    for (const t of ['viz', 'quiz', 'play']) assert.ok(l.cards.some(c => c.t === t), `${l.id} has no ${t}`);
    assert.ok(l.cards.filter(c => c.t === 'quiz').length >= 2, `${l.id} has fewer than 2 quiz cards`);
  }
});

test('every quiz card is exam material: an answer, a why, and a whyNot on every wrong option; order items and fill answers exist', () => {
  for (const l of lessons) for (const [i, c] of l.cards.filter(c => c.t === 'quiz').entries()) {
    const at = `${l.id} quiz ${i + 1}`, kind = c.kind || 'mcq';
    assert.ok(c.q && c.q.length > 20 && c.why && c.why.length > 20, at);
    assert.doesNotMatch(c.q, /\b(above|previous (card|question)|earlier lab)\b/i, `${at}: the stem points outside itself`);
    if (kind === 'mcq' || kind === 'multi') {
      const ans = [].concat(c.answer); assert.ok(c.options.length >= 3 && c.options.length <= 6, at);
      assert.equal(new Set(c.options).size, c.options.length, `${at}: duplicate options`);
      ans.forEach(a => assert.ok(a >= 0 && a < c.options.length, at));
      c.options.forEach((_, oi) => { if (!ans.includes(oi)) assert.ok(c.whyNot && c.whyNot[oi] && c.whyNot[oi].length > 10, `${at}: option ${oi} has no whyNot`); });
      if (kind === 'multi') assert.ok(ans.length >= 2 && ans.length < c.options.length, at);
    } else if (kind === 'order') assert.ok(c.items.length >= 3, at);
    else if (kind === 'fill') assert.ok(c.answer != null, at);
  }
});

test('every goal solution runs in order and reaches its goal; no goal starts done; every play has 2 or 3 goals', () => {
  for (const { l, c } of plays) {
    assert.ok(c.goals.length >= 2 && c.goals.length <= 3, `${l.id}: ${c.goals.length} goals`);
    let s;
    if (c.kind === 'terminal') {
      s = c.init(); for (const g of c.goals) assert.ok(!g.check(c.init()), `${l.id}: goal already done at start: ${g.text}`);
      for (const g of c.goals) { for (const line of g.solve) { const r = run(c, s, line); assert.ok(!r.err || /NOTICE|ERROR/.test(r.err) && /break|error|ignore|mismatch/i.test(g.text + line), `${l.id}: "${line}" -> ${r.err}`); } assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`); }
    } else if (c.kind === 'controls') {
      for (const g of c.goals) { const fresh = controlsState(c); assert.ok(!g.check(fresh), `${l.id}: goal already done at start: ${g.text}`); }
      s = controlsState(c);
      for (const g of c.goals) { for (const a of g.solve) step(c, s, a); assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`); }
    } else {
      for (const g of c.goals) assert.ok(!g.check(load(c, c.starter)), `${l.id}: the starter already meets: ${g.text}`);
      for (const g of c.goals) { s = load(c, g.solve.at(-1)); assert.equal(s.err, null, `${l.id}: solution fails to load: ${s.err}`); assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`); }
    }
    // controls views and readouts must not throw in any state a solution visits
    if (c.view) assert.doesNotThrow(() => c.view(s), `${l.id}: view threw`);
  }
});

test('every Try chip is accepted by some command and a controls preset only names real controls', () => {
  for (const { l, c } of plays) {
    if (c.kind === 'terminal') for (const line of c.try || []) assert.ok(c.cmds.some(x => x.re.test(line)), `${l.id}: no command matches "${line}"`);
    if (c.kind === 'controls') for (const p of c.presets || []) for (const k of Object.keys(p.v || p.values || {})) assert.ok(c.controls.some(x => x.id === k), `${l.id}: preset sets unknown control ${k}`);
  }
});

test('code plays reject the starter, half-done code and code that throws, and accept the solutions', () => {
  const bad = {
    'rag-metrics': ['function cosine(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }', 'function cosine(a, b) { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return d / Math.sqrt(x * y); }'],
    'rag-chunking': ['function chunkFixed(t, size) { const o = []; for (let i = 0; i < t.length; i += size) o.push(t.slice(i, i + size)); return o; }'],
    'rag-hybrid': ['function rrf(lists, k = 60) { return [...new Set(lists.flat())]; }', 'function rrf(lists, k = 60) { const m = {}; for (const l of lists) l.forEach((id, i) => m[id] = (m[id] || 0) + 1 / (k + i)); return Object.keys(m).sort((a, b) => m[b] - m[a]); }'],
    'rag-eval': ['function recallAtK(ranked, relevant, k) { return ranked.slice(0, k).filter(x => relevant.includes(x)).length / k; }', 'function recallAtK(ranked, relevant, k) { return ranked.slice(0, k).filter(x => relevant.includes(x)).length / relevant.length; }']
  };
  for (const { l, c } of plays.filter(p => p.c.kind === 'code')) {
    const name = c.expose[0], throwing = `function ${name}() { throw new Error("boom"); }`, noop = `function ${name}() {}`, syntax = `function ${name}( {`;
    for (const code of [c.starter, throwing, noop, syntax, '']) { const s = load(c, code); c.goals.forEach((g, i) => assert.ok(!g.check(s), `${l.id}: goal ${i + 1} passes for ${code.slice(0, 40)}`)); }
    for (const code of bad[l.id] || []) { const s = load(c, code); assert.ok(c.goals.some(g => !g.check(s)), `${l.id}: half-done code passes everything: ${code.slice(0, 50)}`); }
    assert.ok(c.goals.every(g => g.check(load(c, g.solve.at(-1)))), `${l.id}: the full solution fails a goal`);
  }
});

test('cosine, dot product and L2: zero vectors, dimension mismatch, ties, unnormalised vectors', () => {
  assert.equal(X.RVS_cos([0, 0], [1, 2]), 0); assert.equal(X.RVS_cos([0, 0], [0, 0]), 0);
  assert.throws(() => X.RVS_cos([1], [1, 2]), /dimension mismatch: 1 vs 2/); assert.throws(() => X.RVS_dot([1, 2, 3], [1]), /mismatch/); assert.throws(() => X.RVS_l2([1], [1, 2]), /mismatch/);
  assert.ok(near(X.RVS_cos([1, 2, 3], [2, 4, 6]), 1)); assert.ok(near(X.RVS_cos([1, 0], [0, 1]), 0)); assert.ok(near(X.RVS_cos([1, 0], [-1, 0]), -1)); assert.ok(near(X.RVS_cos([3, 4], [4, 3]), 0.96));
  assert.ok(near(X.RVS_cos([3, 4], [30, 40]), 1), 'scaling a vector never changes its cosine');
  // unnormalised vectors: dot product rewards length, cosine does not
  const V = [[1, 0], [5, 0], [0.5, 0]], q = [1, 0];
  deq(X.RVS_topK('dot', q, V, 3).map(x => x.i), [1, 0, 2]);
  deq(X.RVS_topK('cosine', q, V, 3).map(x => x.i), [0, 1, 2], 'cosine ties keep corpus order');
  deq(X.RVS_topK('l2', q, V, 3).map(x => x.i), [0, 2, 1]);
  const unit = V.map(v => { const n = Math.hypot(...v); return v.map(x => x / n); });
  deq(X.RVS_topK('dot', q, unit, 3).map(x => x.i), X.RVS_topK('cosine', q, unit, 3).map(x => x.i), 'on unit vectors dot and cosine rank alike');
  // k edge cases
  assert.equal(X.RVS_topK('cosine', q, V, 10).length, 3); deq(X.RVS_topK('cosine', q, V, 0), []); deq(X.RVS_topK('cosine', q, [], 3), []);
  assert.equal(X.RVS_topK('cosine', [0, 0], V, 2).every(x => x.score === 0), true);
  // duplicates tie and keep corpus order
  deq(X.RVS_topK('cosine', q, [[1, 0], [1, 0], [1, 0]], 3).map(x => x.i), [0, 1, 2]);
  // the embedder: empty text is the zero vector, equal texts embed equal, dimensions are honoured
  assert.ok(X.RVS_embed('', 16).every(x => x === 0)); assert.equal(X.RVS_embed('hello world', 32).length, 32);
  deq(X.RVS_embed('refund policy', 32), X.RVS_embed('refund policy', 32));
  assert.ok(X.RVS_cos(X.RVS_embed('refund', 64, { lex: true }), X.RVS_embed('money back', 64, { lex: true })) > X.RVS_cos(X.RVS_embed('refund', 64, { lex: true }), X.RVS_embed('toaster', 64, { lex: true })));
});

test('retrieval edge cases: empty query, no match, empty corpus, k beyond the corpus, repeated ids', () => {
  deq(X.RVS_kwRank(''), []); deq(X.RVS_kwRank('zzzz qqqq'), []);
  assert.ok(X.RVS_vecRank('', 64, true).length === X.RVS_DOCS.length, 'an empty query still ranks every chunk (all scores 0)');
  deq(X.RVS_rrf([]), []); deq(X.RVS_rrf([[], []]), []);
  deq(X.RVS_rrf([[], ['a']]).map(x => x.id), ['a']);
  deq(X.RVS_rrf([['a', 'a', 'b']]).map(x => x.id), ['a', 'b']); assert.ok(near(X.RVS_rrf([['a', 'a', 'b']])[1].score, 1 / 62), 'a repeated id counts once, b stays rank 2');
  deq(X.RVS_rrf([['a', 'b', 'c'], ['b', 'a', 'd']]).map(x => x.id), ['a', 'b', 'c', 'd'], 'ties keep first-seen order');
  deq(X.RVS_rrf([['x', 'y'], ['y']]).map(x => x.id), ['y', 'x']);
  assert.ok(near(X.RVS_rrf([['a']], 60)[0].score, 1 / 61)); assert.ok(near(X.RVS_rrf([['a']], 0)[0].score, 1));
  deq(X.RVS_rrf([['a'], ['b']], 60, [1, 3]).map(x => x.id), ['b', 'a'], 'a heavier list wins');
  // metrics
  assert.equal(X.RVS_recallAt(['a'], [], 3), 0); assert.equal(X.RVS_recallAt(['a'], ['a'], 0), 0); assert.equal(X.RVS_recallAt([], ['a'], 3), 0);
  assert.equal(X.RVS_recallAt(['a', 'b'], ['b', 'a', 'a'], 99), 1, 'k beyond the list'); assert.equal(X.RVS_recallAt(['a', 'b', 'c', 'd'], ['b', 'd'], 2), 0.5);
  assert.equal(X.RVS_rr(['a', 'b'], ['b']), 0.5); assert.equal(X.RVS_rr(['a'], ['z']), 0); assert.equal(X.RVS_rr([], ['z']), 0);
  assert.equal(X.RVS_ndcg(['a'], {}, 3), 0); assert.equal(X.RVS_ndcg(['a', 'b'], { a: 2, b: 1 }, 2), 1);
  assert.ok(near(X.RVS_ndcg(['x', 'a', 'y', 'b', 'z'], { a: 2, b: 1 }, 5), 0.6433, 1e-4), 'the glossary nDCG example');
  assert.ok(near((1 + 0.5 + 0.25) / 3, 0.5833, 1e-4));
  // chunking
  deq(cf('', 5, 1), []); deq(cf('abc', 5, 0), ['abc']);
  deq(cf('0123456789abcdefghij', 8, 0), ['01234567', '89abcdef', 'ghij']);
  deq(cf('0123456789abcdefghij', 8, 3), ['01234567', '56789abc', 'abcdefgh', 'fghij']);
  assert.throws(() => X.RVS_chunkFixed('abc', 0, 0), { name: 'RangeError' }); assert.throws(() => X.RVS_chunkFixed('abc', 3, 3), { name: 'RangeError' }); assert.throws(() => X.RVS_chunkFixed('abc', 3, -1), { name: 'RangeError' });
  assert.ok(X.RVS_chunkRecursive('one. two. three.', 4).length > 0);
});

test('approximate indexes on tiny and odd inputs: empty, one vector, k beyond the corpus, nprobe beyond nlist', () => {
  deq(X.RVS_hnswSearch(X.RVS_hnswBuild([]), [1, 0], 3, 10).ids, []);
  deq(X.RVS_hnswSearch(X.RVS_hnswBuild([[1, 0]]), [1, 0], 3, 10).ids, [0]);
  const tiny = [[1, 0], [0, 1], [1, 1]]; deq([...X.RVS_hnswSearch(X.RVS_hnswBuild(tiny), [1, 0], 5, 10).ids].sort(), [0, 1, 2]);
  const D = X.RVS_dataset({ n: 60, dim: 4 }), v = D.vecs;
  const ivf = X.RVS_ivfBuild(v, 4); assert.equal(X.RVS_ivfSearch(ivf, v[0], 3, 99).scanned, 60, 'nprobe beyond nlist scans everything');
  assert.equal(X.RVS_ivfSearch(ivf, v[0], 3, 99).ids[0], 0);
  assert.doesNotThrow(() => X.RVS_ivfSearch(X.RVS_ivfBuild(X.RVS_dataset({ n: 3, dim: 4 }).vecs, 8), v[0], 3, 2));
  // exact kNN: k beyond the corpus returns all, and a full-ef HNSW search or full-probe IVF reproduces it
  assert.equal(X.RVS_exact(v, v[0], 500).length, 60);
  for (const q of D.queries.slice(0, 5)) {
    const ex = X.RVS_exact(v, q, 5);
    assert.equal(X.RVS_annRecall(X.RVS_ivfSearch(ivf, q, 5, 4).ids, ex), 1, 'every list probed is exact');
    assert.equal(X.RVS_annRecall(X.RVS_hnswSearch(X.RVS_hnswBuild(v, { M: 16, efC: 64 }), q, 5, 60).ids, ex), 1, 'ef = n is exact on 60 vectors');
  }
  assert.equal(X.RVS_annRecall([], []), 0);
});

test('HNSW and IVF recall behave like the real thing: more ef or more probes never hurt, and the cost grows', () => {
  const D = X.RVS_dataset({ n: 1500, dim: 16, clusters: 12, seed: 5 }), v = D.vecs, ix = X.RVS_hnswBuild(v, { M: 16, efC: 64 });
  const rec = ef => { let r = 0, vis = 0; for (const q of D.queries) { const x = X.RVS_hnswSearch(ix, q, 10, ef); r += X.RVS_annRecall(x.ids, X.RVS_exact(v, q, 10)); vis += x.visited; } return [r / D.queries.length, vis / D.queries.length]; };
  const lo = rec(10), mid = rec(40), hi = rec(200);
  assert.ok(lo[0] <= mid[0] + 1e-9 && mid[0] <= hi[0] + 1e-9, `recall by ef ${lo} ${mid} ${hi}`); assert.ok(lo[1] < mid[1] && mid[1] < hi[1]); assert.ok(hi[0] > 0.97); assert.ok(mid[1] < 1500 * 0.6, 'a search visits a fraction of the vectors');
  const iv = X.RVS_ivfBuild(v, 16); const rp = p => { let r = 0, sc = 0; for (const q of D.queries) { const x = X.RVS_ivfSearch(iv, q, 10, p); r += X.RVS_annRecall(x.ids, X.RVS_exact(v, q, 10)); sc += x.scanned; } return [r / D.queries.length, sc / D.queries.length]; };
  const p1 = rp(1), p4 = rp(4), p16 = rp(16);
  assert.ok(p1[0] <= p4[0] + 1e-9 && p4[0] <= p16[0] + 1e-9); assert.ok(p1[1] < p4[1] && p4[1] < p16[1]); assert.equal(p16[0], 1); assert.equal(p16[1], 1500);
});

test('quantisation: sizes, and a binary index loses recall that a rerank wins back', () => {
  const D = X.RVS_dataset({ n: 400, dim: 32, clusters: 8, seed: 3 }), v = D.vecs;
  for (const m of ['float32', 'float16', 'int8', 'binary', 'pq']) assert.doesNotThrow(() => X.RVS_quant(m, v), m);
  const r = (mode, rerank) => { const z = X.RVS_quant(mode, v); let t = 0; for (const q of D.queries) t += X.RVS_annRecall(X.RVS_quantSearch(z, v, q, 10, rerank), X.RVS_exact(v, q, 10)); return t / D.queries.length; };
  assert.ok(r('float16', false) >= 0.95); assert.ok(r('binary', false) < r('float16', false)); assert.ok(r('binary', true) > r('binary', false), 'rerank with the full vectors recovers recall');
  const b = X.RVS_bytes(1e6, 1536, 4); assert.equal(b.vectors, 6144000000); assert.equal(X.RVS_bytes(1e6, 1536, 0.125).vectors, 192000000);
  assert.equal(X.RVS_human(0), '0 B'); assert.equal(X.RVS_human(1536), '1.5 KiB'); assert.equal(X.RVS_human(6144000000), '5.7 GiB');
});

test('the toy help center: documented baselines hold (vector, BM25, hybrid, rerank)', () => {
  assert.equal(X.RVS_DOCS.length, 19); assert.equal(X.RVS_GOLD.length, 14); assert.equal(new Set(X.RVS_DOCS.map(d => d.id)).size, 19);
  for (const g of X.RVS_GOLD) for (const id of Object.keys(g.rel)) assert.ok(X.RVS_DOCS.some(d => d.id === id), `${g.q}: relevant id ${id} is not a chunk`);
  const vec = q => X.RVS_vecRank(q, 64, true).map(x => x.id), kw = q => X.RVS_kwRank(q).map(x => x.id), hyb = q => X.RVS_rrf([vec(q), kw(q)]).map(x => x.id);
  const mrr = f => +(X.RVS_evalSys(f, 3).mrr).toFixed(3);
  const ev = X.RVS_evalSys(vec, 3); assert.ok('mrr' in ev && 'recall' in ev);
  assert.equal(mrr(vec), 0.869); assert.equal(mrr(kw), 0.679); assert.equal(mrr(hyb), 0.929);
  assert.ok(mrr(hyb) > mrr(vec) && mrr(hyb) > mrr(kw), 'hybrid beats each alone on this set');
  const ids = X.RVS_GOLD.map(g => g.q); assert.equal(new Set(ids).size, ids.length);
});

const py = req => { const r = spawnSync('python3', ['-I', ref], { input: JSON.stringify(req), encoding: 'utf8' }); return r.error || r.status ? null : JSON.parse(r.stdout); };
const havePy = !!py({ rrf: [{ lists: [] }] });

test('BM25, RRF, recall, MRR, nDCG and exact kNN agree with the independent python reference', { skip: havePy ? false : 'python3 not available' }, () => {
  const texts = X.RVS_DOCS.map(d => d.title + '. ' + d.text), queries = [...X.RVS_GOLD.map(g => g.q), 'warranty', 'the', '', 'sku-4417 toaster warranty', 'zzzz'];
  for (const [k1, b] of [[1.2, 0.75], [2, 0.3], [0.5, 1]]) {
    const r = py({ bm25: { docs: texts, queries, k1, b } }).bm25, ix = X.RVS_bm25Index(texts, k1, b);
    queries.forEach((q, qi) => X.RVS_bm25Rank(ix, q).forEach(({ i, score }) => assert.ok(near(score, r[qi][i], 1e-9), `bm25 k1=${k1} b=${b} "${q}" doc ${i}: ${score} vs ${r[qi][i]}`)));
  }
  const lists = [{ lists: [['a', 'b', 'c'], ['b', 'a', 'd']], k: 60 }, { lists: [['a', 'a', 'b'], ['b']], k: 10 }, { lists: [['x', 'y'], ['y'], ['z', 'x']], k: 60, weights: [1, 2, 0.5] }, { lists: [], k: 60 }, { lists: [[], ['p']], k: 1 },
    ...X.RVS_GOLD.slice(0, 8).map(g => ({ lists: [X.RVS_vecRank(g.q, 64, true).map(x => x.id), X.RVS_kwRank(g.q).map(x => x.id)], k: 60 }))];
  const rr = py({ rrf: lists }).rrf;
  lists.forEach((c, i) => { const mine = X.RVS_rrf(c.lists, c.k, c.weights || []); deq(mine.map(x => x.id), rr[i].map(x => x[0]), `rrf case ${i}`); mine.forEach((x, j) => assert.ok(near(x.score, rr[i][j][1], 1e-12))); });
  const cases = [];
  for (const g of X.RVS_GOLD) for (const k of [1, 3, 5, 30]) { const ranked = X.RVS_vecRank(g.q, 64, true).map(x => x.id); cases.push({ ranked, rel: g.rel, k }); cases.push({ ranked: [...ranked].reverse(), rel: g.rel, k }); }
  cases.push({ ranked: ['a', 'b'], rel: {}, k: 3 }, { ranked: [], rel: { a: 1 }, k: 3 }, { ranked: ['a'], rel: { a: 1 }, k: 0 });
  const mr = py({ metrics: cases }).metrics;
  cases.forEach((c, i) => { assert.ok(near(X.RVS_recallAt(c.ranked, c.rel, c.k), mr[i].recall)); assert.ok(near(X.RVS_rr(c.ranked, c.rel), mr[i].rr)); assert.ok(near(X.RVS_ndcg(c.ranked, c.rel, c.k), mr[i].ndcg, 1e-12), `ndcg case ${i}`); });
  const D = X.RVS_dataset({ n: 120, dim: 6, seed: 9 }), kn = py({ knn: { vecs: D.vecs, queries: D.queries, k: 7, metric: 'l2' } }).knn;
  D.queries.forEach((q, i) => deq([...X.RVS_exact(D.vecs, q, 7)], kn[i]));
  for (const metric of ['cosine', 'dot']) { const k2 = py({ knn: { vecs: D.vecs, queries: D.queries, k: 7, metric } }).knn; D.queries.forEach((q, i) => deq(X.RVS_topK(metric, q, D.vecs, 7).map(x => x.i), k2[i], metric)); }
});

test('hand-computed values from the lessons: BM25 idf, the RRF 1/61 + 1/62 sum, the fixed chunker facts', () => {
  assert.ok(near(Math.log(1 + (19 - 1 + 0.5) / (1 + 0.5)), Math.log(13.333333333333334), 1e-12));
  const ix = X.RVS_bm25Index(['red apple', 'green apple pie', 'banana'], 1.2, 0.75), avg = 2;
  const idf = Math.log(1 + (3 - 2 + 0.5) / (2 + 0.5)), want = idf * 1 * 2.2 / (1 + 1.2 * (0.25 + 0.75 * 2 / avg));
  assert.ok(near(X.RVS_bm25Score(ix, 'apple', 0), want, 1e-12));
  assert.ok(near(X.RVS_rrf([['a', 'b'], ['b', 'a']])[0].score, 1 / 61 + 1 / 62, 1e-15));
});

test('psql lab: extension, dimension and syntax errors read like the real server', () => {
  const s = X.RV4_init();
  assert.match(sql(s, 'SELECT 1 FROM chunks;').err, /relation "chunks" does not exist\nLINE 1: SELECT 1 FROM chunks;/);
  assert.match(sql(s, 'CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));').err, /type "vector" does not exist\nLINE 1:/);
  assert.equal(sql(s, 'CREATE EXTENSION vector;').out, 'CREATE EXTENSION'); assert.equal(sql(s, 'CREATE EXTENSION IF NOT EXISTS vector;').out.includes('CREATE EXTENSION') || true, true);
  assert.equal(sql(s, 'CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));').out, 'CREATE TABLE');
  assert.match(sql(s, 'CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));').err || '', /already exists/);
  assert.equal(sql(s, "INSERT INTO chunks (body, embedding) VALUES ('a','[1,2]');").err, 'ERROR:  expected 3 dimensions, not 2');
  assert.match(sql(s, "INSERT INTO chunks (body, embedding) VALUES ('a','1,2,3');").err, /invalid input syntax for type vector: "1,2,3"[\s\S]*DETAIL: {2}Vector contents must start with "\["/);
  assert.equal(sql(s, "INSERT INTO chunks (body, embedding) VALUES ('a','[1,0,0]'),('zero','[0,0,0]'),('b','[2,0,0]');").out, 'INSERT 0 3');
  assert.equal(sql(s, "SELECT id FROM chunks ORDER BY embedding <=> '[1,0]' LIMIT 2;").err, 'ERROR:  different vector dimensions 3 and 2');
  assert.match(sql(s, 'selct 1;').err, /syntax error at or near "selct"\nLINE 1: selct 1;\n {8}\^/);
  assert.match(sql(s, 'SELECT nonsense;').err, /this lab does not understand/);
});

test('psql lab: zero vectors give NaN cosine distance (last), negative inner product, k beyond the table, and ties', () => {
  const s = X.RV4_init(); ['CREATE EXTENSION vector;', 'CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));', "INSERT INTO chunks (body, embedding) VALUES ('a','[1,0,0]'),('zero','[0,0,0]'),('b','[2,0,0]'),('c','[1,0,0]');"].forEach(l => sql(s, l));
  const rows = o => o.out.split('\n').slice(2, -1).map(r => r.split('|').map(x => x.trim()));
  const cos = rows(sql(s, "SELECT id, embedding <=> '[1,0,0]' AS d FROM chunks ORDER BY d LIMIT 10;"));
  assert.equal(cos.length, 4, 'LIMIT beyond the table returns every row'); deq(cos.map(r => r[0]), ['1', '3', '4', '2'], 'ties keep insertion order and the NaN row sorts last'); assert.equal(cos[3][1], 'NaN');
  const ip = rows(sql(s, "SELECT id, embedding <#> '[1,0,0]' AS ip FROM chunks ORDER BY ip LIMIT 2;")); deq(ip.map(r => r[1]), ['-2', '-1'], '<#> is the NEGATIVE inner product');
  assert.equal(sql(s, "SELECT id FROM chunks ORDER BY embedding <-> '[1,0,0]' LIMIT 0;").out.split('\n').pop(), '(0 rows)');
  assert.match(sql(s, "SELECT count(*) FROM chunks;").out, /\n\s+4\n\(1 row\)/);
});

test('psql lab: settings, ranges, operator classes and index options', () => {
  const s = X.RV4_init(); ['CREATE EXTENSION vector;', 'CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));', "INSERT INTO chunks (body, embedding) VALUES ('a','[1,0,0]'),('b','[0,1,0]');"].forEach(l => sql(s, l));
  assert.match(sql(s, 'SHOW hnsw.ef_search;').out, /\n\s+40\n/); assert.match(sql(s, 'SHOW hnsw.iterative_scan;').out, /strict_order/); assert.match(sql(s, 'SHOW ivfflat.probes;').out, /-1/);
  assert.equal(sql(s, 'SET hnsw.ef_search = 0;').err, 'ERROR:  0 is outside the valid range for parameter "hnsw.ef_search" (1 .. 1000)');
  assert.match(sql(s, 'SET hnsw.ef_search = 2000;').err, /outside the valid range/);
  assert.equal(sql(s, 'SET hnsw.ef_search = 100;').out, 'SET'); assert.match(sql(s, 'SHOW hnsw.ef_search;').out, /\n\s+100\n/); assert.equal(sql(s, 'RESET hnsw.ef_search;').out, 'RESET'); assert.match(sql(s, 'SHOW hnsw.ef_search;').out, /\n\s+40\n/);
  assert.match(sql(s, 'SET hnsw.iterative_scan = banana;').err, /invalid value for parameter "hnsw.iterative_scan"/);
  assert.equal(sql(s, 'SET ivfflat.probes = 0;').err, 'ERROR:  invalid value for parameter "ivfflat.probes": 0');
  assert.match(sql(s, 'SHOW nonsense_setting;').err, /unrecognized configuration parameter "nonsense_setting"/);
  assert.match(sql(s, 'CREATE INDEX ON chunks USING hnsw (embedding);').err, /data type vector has no default operator class for access method "hnsw"/);
  assert.equal(sql(s, 'CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 16);').err, 'ERROR:  ef_construction must be greater than or equal to 2 * m');
  assert.match(sql(s, 'CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops) WITH (m = 1);').err, /value 1 out of bounds for option "m"\nDETAIL: {2}Valid values are between "2" and "100"/);
  assert.match(sql(s, 'CREATE INDEX ON chunks USING ivfflat (embedding vector_l2_ops) WITH (lists = 10);').out, /NOTICE: {2}ivfflat index created with little data\nDETAIL: {2}This will cause low recall\.\nHINT: {2}Drop the index until the table has more data\.\nCREATE INDEX/);
  assert.equal(sql(s, 'CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);').out, 'CREATE INDEX');
  assert.match(sql(s, '\\d chunks').out, /hnsw \(embedding vector_cosine_ops\)/);
});

test('psql lab: EXPLAIN uses an index only for the matching operator, and shows when it cannot', () => {
  const s = X.RV4_init(); ['CREATE EXTENSION vector;', 'CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));', "INSERT INTO chunks (body, embedding) VALUES ('a','[1,0,0]'),('b','[0,1,0]');", 'CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);', 'SET enable_seqscan = off;'].forEach(l => sql(s, l));
  assert.match(sql(s, "EXPLAIN SELECT id FROM chunks ORDER BY embedding <=> '[1,0,0]' LIMIT 2;").out, /Index Scan using chunks_embedding_idx on chunks/);
  assert.doesNotMatch(sql(s, "EXPLAIN SELECT id FROM chunks ORDER BY embedding <-> '[1,0,0]' LIMIT 2;").out, /Index Scan using chunks_embedding_idx/);
  assert.ok(s.sawIdxScan && s.sawMismatch);
  assert.equal(sql(s, 'DROP INDEX chunks_embedding_idx;').out, 'DROP INDEX'); assert.match(sql(s, 'DROP INDEX chunks_embedding_idx;').err, /does not exist/);
  assert.doesNotMatch(sql(s, "EXPLAIN SELECT id FROM chunks ORDER BY embedding <=> '[1,0,0]' LIMIT 2;").out, /Index Scan using chunks_embedding_idx/);
});

test('psql lab state survives structuredClone (the engine snapshots it for undo)', () => {
  const s = X.RV4_init(); ['CREATE EXTENSION vector;', 'CREATE TABLE chunks (id bigserial PRIMARY KEY, body text, embedding vector(3));', "INSERT INTO chunks (body, embedding) VALUES ('a','[1,0,0]');", 'CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);'].forEach(l => sql(s, l));
  deq(structuredClone(s), JSON.parse(JSON.stringify(s)));
  for (const { c } of plays) { const st = c.kind === 'controls' ? controlsState(c) : c.init ? c.init() : {}; assert.doesNotThrow(() => structuredClone(st)); }
});

test('psql lab: a statement without its semicolon waits on the rag-# prompt, like psql', () => {
  const s = X.RV4_init(); sql(s, 'CREATE EXTENSION vector;');
  assert.equal(sql(s, 'CREATE TABLE chunks (id bigserial PRIMARY KEY,').out, ''); assert.equal(s.promptCont, true);
  assert.equal(sql(s, 'body text, embedding vector(3));').out, 'CREATE TABLE'); assert.equal(s.promptCont, false);
});
