// Module 3: the retrieval pipeline. Hybrid search, reranking, query rewriting. Every top-level name starts with RV3_.
const RV3_ids = a => a.map(x => x.id || x);
const RV3_QS = RVS_GOLD.map(g => g.q);
const RV3_short = id => { const t = RV1_title(id), m = t.match(/(SKU-\d+|E-\d+)/); return id + ' ' + (m ? m[1] : t.slice(0, 11)); };
const RV3_vec = q => RV3_ids(RVS_vecRank(q));
const RV3_kw = (q, k1 = 1.2, b = 0.75) => RV3_ids(RVS_kwRank(q, k1, b));
const RV3_rankIn = (list, id) => { const i = list.indexOf(id); return i < 0 ? 0 : i + 1; };
const RV3_rk = n => n ? String(n) : 'not found';
// Hybrid: weight w (0..100) is the keyword share; 50 means equal weights.
const RV3_hybrid = (q, w = 50, k = 60, k1 = 1.2, b = 0.75) => RVS_rrf([RV3_vec(q), RV3_kw(q, k1, b)], k, [(100 - w) / 50, w / 50]).map(x => x.id);

/* ---------- Lesson 8: hybrid search ---------- */
const RV3_HQ = 'SKU-4471';
const RV3_hv = RV3_vec(RV3_HQ), RV3_hk = RV3_kw(RV3_HQ), RV3_hf = RVS_rrf([RV3_hv, RV3_hk]), RV3_hT = Object.keys(RV1_gold(RV3_HQ).rel)[0];
const RV3_sc = id => RV1_r(RV3_hf.find(x => x.id === id).score, 4);
const RV3_colNodes = (p, ids, x, kind) => Object.fromEntries(ids.slice(0, 4).map((id, i) => [p + i, { x, y: 90 + i * 64, w: 150, h: 40, label: RV3_short(id), sub: '', kind, state: id === RV3_hT ? 'ok' : undefined }]));
const RV3_RRF_SOLVED = 'function rrf(lists, k = 60) {\n  const score = new Map();                       // id -> fused score, in first-seen order\n  for (const list of lists) {\n    [...new Set(list)].forEach((id, i) => {      // a repeated id counts once\n      score.set(id, (score.get(id) || 0) + 1 / (k + i + 1));   // rank = i + 1\n    });\n  }\n  return [...score].sort((a, b) => b[1] - a[1]).map(([id]) => id);   // sort is stable: ties keep first-seen order\n}\n\nconsole.log(rrf([["a", "b", "c"], ["b", "a", "d"]]));';
const RV3_hybrid1 = {
  id: 'rag-hybrid', title: 'Hybrid search: BM25 plus vectors', mins: 12, needs: 'rag-filter',
  goal: 'explain what BM25 and vector search are each good at, fuse their rankings with reciprocal rank fusion, and write the fusion function.',
  cards: [
    { t: 'read', h: 'Vectors blur the one thing you typed exactly',
      body: 'A user pastes **SKU-4471**. A vector model sees "a product code" and happily returns the neighbouring SKU-4412: to an embedding the digits are almost noise. Keyword search does the opposite: it is brilliant at rare exact tokens like codes, names and error ids, and helpless when the question shares no words with the answer.\n\n[[BM25]] ranks by how often the query words appear in a chunk (saturating), how rare each word is across the corpus (idf), and how long the chunk is. [[Hybrid search]] runs both searches and merges the two ranked lists.',
      points: ['\\( \\text{BM25}(q,d) = \\sum_{t \\in q} \\text{idf}(t) \\cdot \\frac{f(t,d)\\,(k_1+1)}{f(t,d) + k_1 \\,(1 - b + b\\,|d| / \\text{avgdl})} \\), with defaults k1 = 1.2 and b = 0.75 in Lucene and Elasticsearch. Lucene (since 8.0) leaves out the constant (k1 + 1), which does not change a ranking.', 'idf = ln(1 + (N − n + 0.5) / (n + 0.5)) where N is the number of chunks and n the number containing the word.', 'Postgres full-text ranking (`ts_rank`, `ts_rank_cd`) is **not** BM25. BM25 in Postgres comes from an extension such as ParadeDB\'s pg_search.'] },
    { t: 'viz', h: 'Reciprocal rank fusion, with real numbers', body: 'Query **' + RV3_HQ + '**. Two real rankings of the 19 help-center chunks, fused with [[reciprocal rank fusion]]: each list gives every chunk 1 / (60 + rank).', size: [800, 380],
      nodes: Object.assign({ hv: { x: 130, y: 40, shape: 'text', label: 'Vector search' }, hk: { x: 400, y: 40, shape: 'text', label: 'BM25' }, hf: { x: 670, y: 40, shape: 'text', label: 'RRF, k = 60' } }, RV3_colNodes('v', RV3_hv, 130, 'a'), RV3_colNodes('k', RV3_hk, 400, 'd'), Object.fromEntries([0, 1, 2, 3].map(i => ['f' + i, { x: 670, y: 90 + i * 64, w: 150, h: 40, label: '?', sub: '', kind: 'c', state: 'off' }]))),
      steps: [
        { cap: 'Vector search puts ' + RV3_short(RV3_hv[0]) + ' first. The embedding blurs the digits, so close product codes look alike. The right chunk is rank ' + RV3_rankIn(RV3_hv, RV3_hT) + '.', do: [['focus', ...[0, 1, 2, 3].map(i => 'v' + i), 'hv']] },
        { cap: 'BM25 ranks the chunk that contains the exact token 4471 first: ' + RV3_short(RV3_hk[0]) + '. It has no idea what the query means, only which words are rare.', do: [['focus', ...[0, 1, 2, 3].map(i => 'k' + i), 'hk']] },
        { cap: 'Fusion: ' + RV3_short(RV3_hT) + ' scores 1/(60+' + RV3_rankIn(RV3_hv, RV3_hT) + ') + 1/(60+' + RV3_rankIn(RV3_hk, RV3_hT) + ') = ' + RV3_sc(RV3_hT) + '. Only ranks are used, so BM25 and cosine scores never have to be compared.', do: RV3_hf.slice(0, 4).map((x, i) => ['set', 'f' + i, { label: RV3_short(x.id), sub: RV1_r(x.score, 4), state: x.id === RV3_hT ? 'ok' : undefined }]) },
        { cap: 'A chunk near the top of both lists beats a chunk that is first in only one. The right answer wins: ' + RV3_short(RV3_hf[0].id) + ' is rank 1.', do: [['focus', 'f0', 'hf', 'v' + RV3_hv.indexOf(RV3_hT), 'k' + RV3_hk.indexOf(RV3_hT)], ['send', 'v' + RV3_hv.indexOf(RV3_hT), 'f0', ''], ['send', 'k' + RV3_hk.indexOf(RV3_hT), 'f0', '']] },
        { cap: 'The constant k = 60 (Cormack et al., 2009) flattens the gap between ranks 1 and 2, so one list cannot dominate. A smaller k rewards top ranks more.', do: [['note', 'hf', 'k = 60 is a default, not a law']] }
      ],
      predict: { at: 3, q: 'The vector list has the right chunk at rank ' + RV3_rankIn(RV3_hv, RV3_hT) + ' and the BM25 list at rank ' + RV3_rankIn(RV3_hk, RV3_hT) + '. Where does it land after reciprocal rank fusion?', options: ['Rank 1', 'Rank 2', 'Rank 3', 'It disappears, because the lists disagree'], answer: 0, why: 'Its fused score ' + RV3_sc(RV3_hT) + ' beats every chunk that appears high in only one list. Appearing in both lists is rewarded.' } },
    { t: 'quiz', q: 'In reciprocal rank fusion with k = 60 (ranks start at 1), a document is ranked 1st in a keyword list and 3rd in a vector list. What is its fused score?',
      options: ['1/61 + 1/63 ≈ 0.0323', '1/60 + 1/62 ≈ 0.0328', '1 + 1/3 ≈ 1.33', '(1 + 3) / 2 = 2'], answer: 0,
      why: 'RRF adds 1 / (k + rank) for each list, with 1-based ranks: 1/(60+1) + 1/(60+3).',
      whyNot: { 1: 'That uses 0-based ranks (rank 0 and 2). The original method uses 1-based ranks, so the best possible single-list score is 1/61.', 2: 'That would add 1/rank with no k. It lets the first rank dominate; k = 60 exists to soften that.', 3: 'The average rank is not RRF, and a lower number would be better in an average-rank system, the opposite of a score.' } },
    { t: 'play', kind: 'controls', h: 'Try it: vectors, keywords, and the mix',
      body: 'The 19-chunk help center and 14 real questions: paraphrases, product codes and error codes. Choose a question, and tune how much the keyword list counts. **MRR** (mean reciprocal rank) over all 14 questions shows which system is best overall.',
      size: [800, 330],
      init: () => ({ v: { q: RV3_QS[0], kw: 50, k: 60, k1: 1.2, b: 0.75 }, g1: false, g2: false, g3: false }),
      controls: [{ id: 'q', type: 'select', label: 'Question', options: RV3_QS, value: RV3_QS[0] }, { id: 'kw', type: 'range', label: 'Keyword weight (50 = equal)', min: 0, max: 100, step: 25, value: 50, unit: '%' }, { id: 'k', type: 'range', label: 'RRF k', min: 1, max: 100, step: 1, value: 60 }, { id: 'k1', type: 'range', label: 'BM25 k1', min: 0.5, max: 3, step: 0.1, value: 1.2 }, { id: 'b', type: 'range', label: 'BM25 b', min: 0, max: 1, step: 0.05, value: 0.75 }],
      update(s) { const r = RV3_hRun(s.v); if (s.v.q === 'SKU-4417' && r.rv >= 2 && r.rk === 1) s.g1 = true; if (s.v.q === 'erase my profile' && r.rk === 0 && r.rf === 1) s.g2 = true; if (s.v.kw === 75 && r.mrrH >= 0.95) s.g3 = true; },
      readout: s => { const r = RV3_hRun(s.v); return [['Right chunk: vector / BM25 / hybrid', RV3_rk(r.rv) + ' / ' + RV3_rk(r.rk) + ' / ' + RV3_rk(r.rf)], ['MRR over 14 questions: vector', RV1_r(r.mrrV, 3)], ['MRR: BM25 alone', RV1_r(r.mrrK, 3)], ['MRR: hybrid', RV1_r(r.mrrH, 3)]]; },
      view: s => { const q = s.v.q, t = Object.keys(RV1_gold(q).rel)[0], cols = [['v', RV3_vec(q), 130, 'a', 'Vector'], ['k', RV3_kw(q, s.v.k1, s.v.b), 400, 'd', 'BM25'], ['f', RV3_hybrid(q, s.v.kw, s.v.k, s.v.k1, s.v.b), 670, 'c', 'Hybrid']], nodes = {};
        cols.forEach(([p, list, x, kind, title]) => { nodes[p + 'h'] = { x, y: 24, shape: 'text', label: title }; list.slice(0, 3).forEach((id, i) => { nodes[p + i] = { x, y: 80 + i * 66, w: 150, h: 40, label: RV3_short(id), kind, state: id === t ? 'ok' : undefined }; }); if (!list.length) nodes[p + '0'] = { x, y: 80, w: 150, h: 40, label: 'no match', kind: 'n', state: 'off' }; }); return { nodes }; },
      goals: [
        { text: 'Pick **SKU-4417**: the vector search ranks the right chunk below 1, while BM25 puts it first (the fusion lands at rank 2: a tie)', check: s => !!s.g1, solve: [{ q: 'SKU-4417' }] },
        { text: 'Pick **erase my profile**: BM25 finds nothing (no shared word), yet the hybrid still ranks the right chunk first', check: s => !!s.g2, solve: [{ q: 'erase my profile' }] },
        { text: 'Weight the keyword list at **75%**: the hybrid MRR over all 14 questions reaches 0.95 or more', check: s => !!s.g3, solve: [{ kw: 75 }] }
      ],
      hints: ['The question menu is first. Codes are the ones starting with SKU or E-.', 'BM25 only returns chunks that share a word with the question, so a pure paraphrase gets an empty list.', 'The keyword weight slider steps by 25. Move it one notch above the middle.'],
      done: 'Each system rescues the other\'s blind spot. Be careful with the last number: a weight tuned on 14 questions is an overfit. Tune on a larger golden set (lesson 11) and keep a hold-out.' },
    { t: 'play', kind: 'code', h: 'Try it: write reciprocal rank fusion',
      body: 'Write `rrf(lists, k = 60)`. `lists` is an array of rankings (arrays of ids, best first). Return the ids ordered by fused score. A chunk missing from a list gets nothing from it, and ties keep first-seen order.',
      size: [800, 200],
      starter: 'function rrf(lists, k = 60) {\n  // lists: [["a", "b", "c"], ["b", "a", "d"]]  (best first)\n  // each list adds 1 / (k + rank) to every id in it, ranks start at 1.\n  // return the ids sorted by total score, highest first.\n  return lists[0] || [];\n}\n\nconsole.log(rrf([["a", "b", "c"], ["b", "a", "d"]]));',
      expose: ['rrf'],
      view: s => { const a = RV3_rrfOk(s), b = RV3_rrfBoost(s), c = RV3_rrfEdge(s); return { nodes: { fn: { x: 110, y: 90, label: 'rrf(lists, k)', w: 150, shape: 'pill', kind: 'b', state: a && b && c ? 'ok' : undefined }, t1: { x: 540, y: 40, label: 'a b c + b a d → a b c d', w: 270, kind: 'c', state: a ? 'ok' : 'off' }, t2: { x: 540, y: 100, label: 'in both lists beats first in one', w: 310, kind: 'c', state: b ? 'ok' : 'off' }, t3: { x: 540, y: 160, label: 'empty, one list, duplicates, k', w: 290, kind: 'c', state: c ? 'ok' : 'off' } }, edges: [['fn', 't1', { dash: !a }], ['fn', 't2', { dash: !b }], ['fn', 't3', { dash: !c }]] }; },
      goals: [
        { text: 'Two lists ["a","b","c"] and ["b","a","d"]: a and b tie, so a comes first; c and d tie behind them, c first', check: RV3_rrfOk, solve: [RV3_RRF_SOLVED] },
        { text: 'A chunk in both lists beats one that is first in only one: for ["x","y"] and ["y"], y wins', check: RV3_rrfBoost, solve: [RV3_RRF_SOLVED] },
        { text: 'Edge cases: no lists gives [], one list keeps its order, a repeated id in one list counts once, and `k` changes the scores', check: RV3_rrfEdge, solve: [RV3_RRF_SOLVED] }
      ],
      hints: ['Keep a Map from id to score. For each list, add 1 / (k + i + 1) for the id at index i.', 'Array.prototype.sort is stable: sort a copy of the Map entries by score, descending, and equal scores keep their first-seen order.', 'Remove repeats first with [...new Set(list)] so an id cannot score twice in one list.'],
      done: 'That is the whole algorithm. Vector databases ship it as a built-in (for example Elasticsearch\'s RRF retriever), but in Postgres you write it in SQL, as below.' },
    { t: 'read', h: 'Common mistake: adding raw scores',
      body: '**Mistake:** `score = bm25 + cosine`. BM25 scores are unbounded (often 5 to 20) and cosine is between -1 and 1, so one list silently drowns the other, and the balance shifts with every corpus change.\n\n**Best practice:** fuse **ranks** (RRF), or normalise each score first and weight them on purpose. Take 50 to 100 candidates from each system so a chunk in the middle of one list can still win. Always evaluate the hybrid on a golden set: it is not automatically better.',
      code: "-- hybrid search in Postgres: RRF over a vector list and a full-text list\nWITH semantic AS (\n  SELECT id, row_number() OVER (ORDER BY embedding <=> $1) AS rank\n  FROM chunks ORDER BY embedding <=> $1 LIMIT 50\n), keyword AS (\n  SELECT id, row_number() OVER (ORDER BY ts_rank_cd(fts, query) DESC) AS rank\n  FROM chunks, plainto_tsquery('english', $2) query\n  WHERE fts @@ query ORDER BY ts_rank_cd(fts, query) DESC LIMIT 50\n)\nSELECT COALESCE(s.id, k.id) AS id,\n       COALESCE(1.0 / (60 + s.rank), 0) + COALESCE(1.0 / (60 + k.rank), 0) AS score\nFROM semantic s FULL OUTER JOIN keyword k ON s.id = k.id\nORDER BY score DESC LIMIT 10;", lang: 'SQL (pgvector + full-text)' },
    { t: 'quiz', kind: 'multi', q: 'Why is reciprocal rank fusion a popular way to combine a vector ranking and a BM25 ranking? Select all that apply.',
      options: ['It uses only ranks, so the two incompatible score scales never have to be compared', 'A chunk that appears near the top of both lists is rewarded', 'It needs no training data or tuning of score weights to work reasonably', 'It guarantees the hybrid result is better than either list alone'], answer: [0, 1, 2],
      why: 'RRF is simple and robust because it ignores raw scores and rewards agreement between systems. But it is only a heuristic.',
      whyNot: { 3: 'No fusion guarantees that. In this lesson\'s lab a tie between two chunks can push the right one to rank 2. Measure on your own queries.' } },
    { t: 'quiz', q: 'Which query is the strongest reason to add keyword (BM25) search next to vector search in a support-bot RAG system?',
      options: ['Users paste exact error codes and product SKUs', 'Users describe the same problem in many different words', 'Users ask very long questions', 'Users write in several languages'], answer: 0,
      why: 'Embeddings blur rare exact tokens such as codes, so a keyword index rescues them. Paraphrases are where vectors already shine.',
      whyNot: { 1: 'Many different wordings for one idea is the case embeddings were built for; BM25 would miss most of them.', 2: 'Length does not favour BM25. Very long queries are, if anything, worse for exact matching.', 3: 'Multilingual questions need a multilingual embedding model; word overlap across languages is close to zero for BM25.' } },
    { t: 'recap', points: ['Vectors catch paraphrases and blur exact tokens; [[BM25]] catches exact rare words and misses paraphrases.', '[[Reciprocal rank fusion]]: score = Σ 1 / (k + rank), k = 60, ranks from 1; fuse ranks, never raw scores.', 'Take a generous candidate list (50 to 100) from each system before fusing.', 'Hybrid is a hypothesis: measure it. Ties and weights can move the right chunk.'],
      cheat: [['RRF(d) = Σ 1 / (60 + rank_i(d))', 'reciprocal rank fusion'], ['idf = ln(1 + (N - n + 0.5) / (n + 0.5))', 'BM25 inverse document frequency'], ['k1 = 1.2, b = 0.75', 'BM25 defaults in Lucene and Elasticsearch'], ['fts @@ plainto_tsquery(\'english\', $1)', 'Postgres full-text match']] }
  ]
};
const RV3_hRun = v => { const q = v.q, t = Object.keys(RV1_gold(q).rel)[0], vl = RV3_vec(q), kl = RV3_kw(q, v.k1, v.b), fl = RV3_hybrid(q, v.kw, v.k, v.k1, v.b);
  const mrr = fn => RVS_mean(RVS_GOLD.map(g => RVS_rr(fn(g.q), g.rel)));
  return { rv: RV3_rankIn(vl, t), rk: RV3_rankIn(kl, t), rf: RV3_rankIn(fl, t), mrrV: mrr(RV3_vec), mrrK: mrr(x => RV3_kw(x, v.k1, v.b)), mrrH: mrr(x => RV3_hybrid(x, v.kw, v.k, v.k1, v.b)) }; };
function RV3_rrfOk(s) { try { const f = s.api && s.api.rrf; return !!f && JSON.stringify(f([['a', 'b', 'c'], ['b', 'a', 'd']])) === '["a","b","c","d"]'; } catch (e) { return false; } }
function RV3_rrfBoost(s) { try { const f = s.api && s.api.rrf; return !!f && JSON.stringify(f([['x', 'y'], ['y']])) === '["y","x"]' && JSON.stringify(f([['p', 'q', 'r'], ['q']])) === '["q","p","r"]'; } catch (e) { return false; } }
function RV3_rrfEdge(s) { try { const f = s.api && s.api.rrf; if (!f) return false; return JSON.stringify(f([])) === '[]' && JSON.stringify(f([['a', 'b']])) === '["a","b"]' && JSON.stringify(f([['a', 'a', 'b'], ['b']])) === '["b","a"]' && JSON.stringify(f([['a'], ['b', 'a']], 1)) === '["a","b"]' && JSON.stringify(f([[], ['z']])) === '["z"]'; } catch (e) { return false; } }

/* ---------- Lesson 9: reranking ---------- */
const RV3_doc = id => RVS_DOCS.find(d => d.id === id);
const RV3_cx = (q, id) => RVS_cross(q, RV3_doc(id));
const RV3_STAGES = ['vector', 'BM25', 'hybrid (RRF)'];
const RV3_stage = (q, st) => st === 'vector' ? RV3_vec(q) : st === 'BM25' ? RV3_kw(q) : RV3_hybrid(q);
const RV3_rerank = (q, list, n) => { const top = list.slice(0, n).map((id, i) => ({ id, i, s: RV3_cx(q, id) })).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.id); return top.concat(list.slice(n)); };
const RV3_RQ = 'SKU-4417', RV3_RT = 'd17', RV3_r1 = RV3_vec(RV3_RQ).slice(0, 4), RV3_r2 = RV3_rerank(RV3_RQ, RV3_r1, 4);
const RV3_rerank1 = {
  id: 'rag-rerank', title: 'Reranking with a cross-encoder', mins: 10, needs: 'rag-hybrid',
  goal: 'explain bi-encoders versus cross-encoders, add a rerank stage to a retrieval pipeline, and say what it can and cannot fix.',
  cards: [
    { t: 'read', h: 'The right chunk is in the top 10, at rank 7',
      body: 'Your retrieval puts the answer third or seventh, not first. The LLM sees them all, but long prompts hurt: models use the middle of a long context worse than its start and end ("lost in the middle", Liu et al., 2023), and every extra chunk costs tokens.\n\nAn embedding model is a **bi-encoder**: it reads the query and each chunk **separately**, so chunk vectors can be computed once and searched fast. A [[cross-encoder]] reads the query and a chunk **together** and outputs one relevance score. It sees how the words interact, so it is much more accurate, but nothing can be precomputed: one model call per (query, chunk) pair.',
      analogy: 'The embedding search is a quick skim of every CV for keywords. The cross-encoder is the interviewer who reads the ten shortlisted CVs next to the job description.',
      points: ['The standard recipe: retrieve 50 to 100 candidates cheaply (hybrid), **rerank** them, send the best 3 to 8 to the LLM.', 'Rerankers are offered as hosted APIs (Cohere, Voyage and Jina among them) and as open-weight models (BGE and Qwen3 rerankers among them). The list changes fast; benchmark on your own questions.'] },
    { t: 'viz', h: 'Rescue the right chunk from rank 3', body: 'Query **' + RV3_RQ + '**. The first stage is plain vector search, which blurs product codes. The cross-encoder here is a toy that reads query and chunk together: exact words, word pairs and a title match all count.', size: [800, 380],
      nodes: Object.assign({ h1: { x: 130, y: 40, shape: 'text', label: 'First stage: top 4' }, h2: { x: 670, y: 40, shape: 'text', label: 'After reranking' }, ce: { x: 400, y: 190, label: 'cross-encoder', w: 160, sub: 'query + chunk together', kind: 'b', state: 'off' } },
        Object.fromEntries(RV3_r1.map((id, i) => ['a' + i, { x: 130, y: 100 + i * 70, w: 160, h: 40, label: RV3_short(id), kind: 'a', state: id === RV3_RT ? 'ok' : undefined }])),
        Object.fromEntries([0, 1, 2, 3].map(i => ['b' + i, { x: 670, y: 100 + i * 70, w: 160, h: 40, label: '?', sub: '', kind: 'c', state: 'off' }]))),
      steps: [
        { cap: 'The fast first stage returns ' + RV3_r1.length + ' candidates (real systems keep 50 to 100). The right chunk, ' + RV3_short(RV3_RT) + ', is third.', do: [['focus', ...RV3_r1.map((_, i) => 'a' + i)], ['var', 'right chunk at rank', RV3_rankIn(RV3_r1, RV3_RT)]] },
        { cap: 'The cross-encoder takes the query with each candidate, one pair at a time: ' + RV3_r1.length + ' model calls, nothing precomputed.', do: [['set', 'ce', { state: 'active' }], ...RV3_r1.map((_, i) => ['send', 'a' + i, 'ce', 'pair'])].slice(0, 5), },
        { cap: 'Scores: ' + RV3_r1.map(id => RV3_short(id).split(' ')[1] + ' ' + RV1_r(RV3_cx(RV3_RQ, id), 2)).join(', ') + '. It reads "SKU-4417" and the title side by side.', do: RV3_r2.map((id, i) => ['set', 'b' + i, { label: RV3_short(id), sub: 'score ' + RV1_r(RV3_cx(RV3_RQ, id), 2), state: id === RV3_RT ? 'ok' : undefined }]) },
        { cap: 'Reordered: the right chunk is now first. Only these ' + RV3_r1.length + ' were scored; each extra candidate adds one more model call of latency.', do: [['focus', 'b0', 'h2', 'ce'], ['set', 'ce', { state: 'ok' }], ['var', 'right chunk at rank', 1], ['var', 'pairs scored', RV3_r1.length]] },
        { cap: 'A reranker only reorders what it is given. If the right chunk was not in the candidates, no score can bring it back.', do: [['note', 'h1', 'recall is set by the first stage']] }
      ],
      predict: { at: 2, q: 'The cross-encoder reads the query "' + RV3_RQ + '" with each candidate. Which chunk scores highest?', options: [RV3_short(RV3_r1[0]), RV3_short(RV3_r1[1]), RV3_short(RV3_RT), RV3_short(RV3_r1[3])], answer: 2, why: 'Only the Warranty for SKU-4417 chunk contains the exact code in its title and text. A model that sees both texts together notices it; the vector search compared two blurry summaries.' } },
    { t: 'quiz', q: 'Why is a cross-encoder used to rerank 50 retrieved candidates instead of searching the whole corpus of 10 million chunks?',
      options: ['It must read each query and chunk pair together, so nothing can be precomputed and cost grows with every chunk scored', 'Cross-encoders are less accurate than embeddings, so they are only fit for small lists', 'Cross-encoders need the vectors stored in a vector database index', 'Cross-encoders can only read one word at a time'], answer: 0,
      why: 'A bi-encoder embeds chunks offline, so search is a cheap nearest-neighbour lookup. A cross-encoder needs a forward pass per (query, chunk) pair at query time, so scoring millions of chunks per query is far too slow.',
      whyNot: { 1: 'They are usually more accurate than bi-encoders; that is the reason to pay for them.', 2: 'They produce a score, not a reusable vector, so there is nothing to index.', 3: 'They read the full query and chunk together, which is precisely their strength.' } },
    { t: 'play', kind: 'controls', h: 'Try it: how many candidates to rerank',
      body: 'Choose a first stage and how many of its top results the toy cross-encoder rescored. The 14 questions give MRR before and after. The latency line is an assumption: 8 ms per scored pair, batched.',
      size: [800, 330],
      init: () => ({ v: { q: RV3_QS[0], stage: 'vector', n: 0 }, g1: false, g2: false, g3: false }),
      controls: [{ id: 'q', type: 'select', label: 'Question', options: RV3_QS, value: RV3_QS[0] }, { id: 'stage', type: 'select', label: 'First stage', options: RV3_STAGES, value: 'vector' }, { id: 'n', type: 'range', label: 'Rerank the top', min: 0, max: 19, step: 1, value: 0, unit: 'candidates' }],
      update(s) { const r = RV3_rrRun(s.v); if (s.v.q === 'SKU-4417' && s.v.stage === 'vector' && s.v.n === 0 && r.before >= 2) s.g1 = true; if (s.v.q === 'SKU-4417' && s.v.stage === 'vector' && s.v.n >= 3 && r.after === 1) s.g2 = true; if (s.v.q === 'SKU-4417' && s.v.stage === 'vector' && s.v.n === 2 && r.after >= 2) s.g3 = true; },
      readout: s => { const r = RV3_rrRun(s.v); return [['Right chunk: before / after', RV3_rk(r.before) + ' / ' + RV3_rk(r.after)], ['MRR over 14 questions: before / after', RV1_r(r.mrrB, 3) + ' / ' + RV1_r(r.mrrA, 3)], ['Pairs scored per query', s.v.n], ['Added latency (8 ms per pair, assumed)', s.v.n * 8 + ' ms']]; },
      view: s => { const q = s.v.q, t = Object.keys(RV1_gold(q).rel)[0], b = RV3_stage(q, s.v.stage), a = RV3_rerank(q, b, s.v.n), nodes = {};
        [['b', b, 140, 'a', 'Before'], ['a', a, 450, 'c', 'After rerank']].forEach(([p, list, x, kind, title]) => { nodes[p + 'h'] = { x, y: 24, shape: 'text', label: title }; list.slice(0, 3).forEach((id, i) => { nodes[p + i] = { x, y: 80 + i * 66, w: 170, h: 40, label: RV3_short(id), kind, state: id === t ? 'ok' : undefined }; }); if (!list.length) nodes[p + '0'] = { x, y: 80, w: 170, h: 40, label: 'no match', kind: 'n', state: 'off' }; });
        nodes.ce = { x: 690, y: 146, label: s.v.n + ' pairs', w: 150, sub: 'cross-encoder', kind: 'b', state: s.v.n ? 'active' : 'off' }; return { nodes }; },
      goals: [
        { text: 'Pick **SKU-4417** with the vector first stage and no reranking: the right chunk is below rank 1', check: s => !!s.g1, solve: [{ q: 'SKU-4417', stage: 'vector', n: 0 }] },
        { text: 'Rerank the top **10**: the cross-encoder lifts it to rank 1', check: s => !!s.g2, solve: [{ n: 10 }] },
        { text: 'Break it: rerank only the top **2**. The right chunk was third, so it never reaches the reranker and stays below rank 1', check: s => !!s.g3, solve: [{ n: 2 }] }
      ],
      hints: ['Start with the question menu and the vector first stage.', 'Drag the slider to about 10: more than the rank of the right chunk.', 'The reranker only reorders the first n. A chunk beyond n keeps its place.'],
      done: 'Reranking raises precision inside the candidate list. Recall of the candidate list is what you pay the first stage for: widen it before you blame the reranker.' },
    { t: 'read', h: 'Common mistake: reranking a pool that is too small, or too big',
      body: '**Mistake:** rerank only the top 5, which are the chunks the first stage already likes. Or the opposite: score 500 candidates per query and wonder why answers take seconds.\n\n**Best practice:** pick the pool from your recall curve: find the k where recall@k of the first stage flattens (often 20 to 100) and rerank that many. Send only the top 3 to 8 reranked chunks to the model, and put the strongest first. Cache scores for repeated (query, chunk) pairs, and keep the reranker\'s latency in your budget (lesson 13).',
      points: ['A reranker does not make the first stage better at finding chunks, only at ordering them.', 'Most hosted rerankers cap the number of documents and tokens per request; check the limits of the one you pick.'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about cross-encoder reranking are true? Select all that apply.',
      options: ['It can reorder the candidates it is given but cannot add chunks the first stage missed', 'Scoring more candidates usually adds latency', 'It reads the query and the chunk together to produce one relevance score', 'It replaces the need for an embedding index'], answer: [0, 1, 2],
      why: 'A reranker works on a short list: it is the second stage. It costs one model call per candidate pair and sees the query and chunk jointly.',
      whyNot: { 3: 'Without the cheap first stage you would have to score every chunk for every query. The index is what makes the candidate list possible.' } },
    { t: 'quiz', kind: 'order', q: 'Put the stages of a typical RAG request with a reranker in order.', items: ['Embed the query', 'Retrieve about 100 candidates with vector and keyword search and fuse them', 'Rerank the candidates with a cross-encoder and keep the top 5', 'Put the 5 chunks into the prompt with the question', 'The LLM writes the answer from those chunks'],
      why: 'Cheap and wide first, accurate and narrow second, then generation. Each stage cuts the number of chunks the next one must handle.' },
    { t: 'recap', points: ['A bi-encoder embeds query and chunk separately (fast, precomputed). A [[cross-encoder]] reads them together (accurate, one call per pair).', 'Recipe: retrieve 50 to 100, rerank, keep the best 3 to 8.', 'A reranker cannot fix recall: the right chunk must be in the pool.', 'Latency grows with the pool; choose it from your recall curve.'],
      cheat: [['pool = first-stage top 50..100', 'what the reranker sees'], ['final k = 3..8', 'what the LLM sees'], ['latency ≈ pairs × time per pair ÷ batch', 'rerank cost model']] }
  ]
};
const RV3_rrRun = v => { const q = v.q, t = Object.keys(RV1_gold(q).rel)[0], b = RV3_stage(q, v.stage), a = RV3_rerank(q, b, v.n), mrr = fn => RVS_mean(RVS_GOLD.map(g => RVS_rr(fn(g.q), g.rel)));
  return { before: RV3_rankIn(b, t), after: RV3_rankIn(a, t), mrrB: mrr(x => RV3_stage(x, v.stage)), mrrA: mrr(x => RV3_rerank(x, RV3_stage(x, v.stage), v.n)) }; };

/* ---------- Lesson 10: query rewriting, HyDE and multi-query ---------- */
const RV3_FQ = 'follow-up: "how do I register it?"', RV3_F = RVS_FOLLOW, RV3_FT = 'd17';
const RV3_MODES = ['raw query', 'rewrite (standalone question)', 'HyDE (embed a pretend answer)', 'multi-query + RRF'];
const RV3_QSF = [RV3_FQ].concat(RV3_QS);
// A "misreading" LLM: it writes about the next question in the list instead.
const RV3_wrong = i => RVS_GOLD[(i + 1) % RVS_GOLD.length].hyde;
const RV3_item = q => q === RV3_FQ ? { q: RV3_F.q, rewrite: RV3_F.rewrite, rel: RV3_F.rel, hyde: RV3_F.hyde, alts: RV3_F.alts, i: 3 } : (() => { const i = RVS_GOLD.findIndex(g => g.q === q), g = RVS_GOLD[i]; return { q: g.q, rewrite: g.q, rel: g.rel, hyde: g.hyde, alts: g.alts, i }; })();
const RV3_qlist = (q, mode, bad) => { const it = RV3_item(q), w = RV3_wrong(it.i);
  if (mode === RV3_MODES[0]) return RV3_vec(it.q);
  if (mode === RV3_MODES[1]) return RV3_vec(bad ? w : it.rewrite);
  if (mode === RV3_MODES[2]) return RV3_vec(bad ? w : it.hyde);
  return RVS_rrf([RV3_vec(it.q), RV3_vec(it.alts[0]), RV3_vec(bad ? w : it.alts[1])]).map(x => x.id); };
const RV3_qRun = v => { const it = RV3_item(v.q), t = Object.keys(it.rel)[0], mrr = RVS_mean(RVS_GOLD.map(g => RVS_rr(RV3_qlist(g.q, v.mode, v.bad), g.rel)));
  return { rank: RV3_rankIn(RV3_qlist(v.q, v.mode, v.bad), t), raw: RV3_rankIn(RV3_vec(it.q), t), mrr, calls: v.mode === RV3_MODES[0] ? 0 : v.mode === RV3_MODES[3] ? 2 : 1 }; };
const RV3_f0 = RV3_rankIn(RV3_vec(RV3_F.q), RV3_FT), RV3_f1 = RV3_rankIn(RV3_vec(RV3_F.rewrite), RV3_FT);
const RV3_query = {
  id: 'rag-query', title: 'Query rewriting, HyDE and multi-query', mins: 10, needs: 'rag-rerank',
  goal: 'fix weak questions before they reach the index with rewriting, HyDE and multi-query, and name the cost and risk of each.',
  cards: [
    { t: 'read', h: '"How do I register it?" means nothing on its own',
      body: 'Chats are full of questions that only make sense with the turns before them: "and the toaster?", "how do I register it?". Embedded as they stand, they match whatever "register" is nearest to. Real users also type two words, misspell, or ask in the vocabulary of a different department.\n\nThe cheapest fix sits **before** the search: let an LLM reshape the question.',
      points: ['**Rewrite** (condense): turn the question and chat history into one standalone question.', '**[[HyDE]]** (hypothetical document embeddings, Gao et al., 2022): have the LLM write a short pretend answer, then embed that. A fake answer sounds like documents, so it lands nearer to documents than a question does.', '**Multi-query**: ask for 2 or 3 paraphrases, run each search, and fuse the lists with RRF.', '**Step-back** and **decomposition**: ask a broader question, or split a compound one into parts.'] },
    { t: 'viz', h: 'A follow-up question, with and without a rewrite', body: 'The chat so far was about the Aero toaster\'s warranty. The user now types a short follow-up. Ranks are real: vector search over the 19 help-center chunks.', size: [800, 360],
      nodes: { hist: { x: 130, y: 60, label: 'Chat so far', w: 190, sub: 'toaster warranty', kind: 'n' }, user: { x: 130, y: 190, label: 'New question', w: 190, sub: '"how do I register it?"', kind: 'e' }, llm: { x: 400, y: 125, label: 'LLM rewrite', w: 160, sub: 'standalone question', kind: 'b', state: 'off' }, idx: { x: 660, y: 125, label: 'Vector search', w: 160, sub: '19 chunks', kind: 'a' }, res: { x: 660, y: 270, label: 'Right chunk: ?', w: 190, sub: '', kind: 'c', state: 'off' } },
      edges: [['hist', 'llm', { dash: true }], ['user', 'llm', { dash: true }], ['llm', 'idx'], ['user', 'idx', { dash: true, bend: 40 }]],
      steps: [
        { cap: 'The follow-up "how do I register it?" has no subject. Only the chat says what "it" is.', do: [['focus', 'hist', 'user']] },
        { cap: 'Raw retrieval embeds the sentence as typed. The toaster chunk comes in at rank ' + RV3_f0 + ', behind chunks about other things.', do: [['send', 'user', 'idx', 'as typed'], ['set', 'res', { label: 'Right chunk: rank ' + RV3_f0, state: 'bad' }]] },
        { cap: 'A rewrite step gives the LLM the history and the question and asks for a standalone one: "' + RV3_F.rewrite + '".', do: [['set', 'llm', { state: 'active' }], ['send', 'hist', 'llm', 'history'], ['send', 'user', 'llm', 'question'], ['note', 'llm', RV3_F.rewrite]] },
        { cap: 'Searching with the rewritten question puts the right chunk at rank ' + RV3_f1 + '. One extra LLM call fixed it.', do: [['send', 'llm', 'idx', 'standalone'], ['set', 'res', { label: 'Right chunk: rank ' + RV3_f1, state: 'ok' }], ['set', 'llm', { state: 'ok' }], ['var', 'extra LLM calls', 1]] },
        { cap: 'HyDE and multi-query reshape a question without any chat. They add LLM calls, and a wrong rewrite sends the search somewhere else entirely.', do: [['note', 'idx', 'garbage in, garbage out']] }
      ],
      predict: { at: 3, q: 'After the follow-up is rewritten into a standalone question, where do you expect the right chunk to rank in the vector search?', options: ['Rank ' + RV3_f1, 'Rank ' + RV3_f0 + ', the same as before', 'Last of 19', 'Not found'], answer: 0, why: 'The rewrite puts the product name into the question, so its embedding now points at the toaster warranty chunk.' } },
    { t: 'quiz', q: 'A chat user first asks about the Aero toaster\'s warranty, then asks "how do I register it?". The search ranks the right chunk low. What fixes this before the search?',
      options: ['Rewrite the follow-up with the chat history into a standalone question', 'Increase the number of chunks sent to the LLM', 'Lower the temperature of the answering model', 'Switch from cosine distance to L2 distance'], answer: 0,
      why: 'The retrieval query has lost its subject. Condensing the history and question into one standalone question restores it.',
      whyNot: { 1: 'More chunks after the search do not repair a query that searched for the wrong thing.', 2: 'Temperature changes answer wording, not what is retrieved.', 3: 'On unit vectors L2 and cosine give the same ranking, so nothing changes.' } },
    { t: 'play', kind: 'controls', h: 'Try it: reshape the question',
      body: 'Pick a question and a technique. The "LLM" outputs are fixed texts, so every run is repeatable. MRR is measured over the 14 single-turn questions with the chosen technique. Tick **LLM misreads** to see what a bad rewrite does.',
      size: [800, 320],
      init: () => ({ v: { q: RV3_QSF[1], mode: RV3_MODES[0], bad: false }, g1: false, g2: false, g3: false }),
      controls: [{ id: 'q', type: 'select', label: 'Question', options: RV3_QSF, value: RV3_QSF[1] }, { id: 'mode', type: 'select', label: 'Technique', options: RV3_MODES, value: RV3_MODES[0] }, { id: 'bad', type: 'toggle', label: 'The LLM misreads the question' }],
      update(s) { const r = RV3_qRun(s.v); if (s.v.q === RV3_FQ && s.v.mode === RV3_MODES[0] && !s.v.bad && r.rank >= 2) s.g1 = true; if (s.v.q === RV3_FQ && s.v.mode === RV3_MODES[1] && !s.v.bad && r.rank === 1) s.g2 = true; if (s.v.q === RV3_QS[0] && s.v.mode === RV3_MODES[2] && s.v.bad && r.rank >= 2) s.g3 = true; },
      readout: s => { const r = RV3_qRun(s.v); return [['Right chunk: raw → with technique', RV3_rk(r.raw) + ' → ' + RV3_rk(r.rank)], ['MRR over 14 questions', RV1_r(r.mrr, 3)], ['Extra LLM calls per question', r.calls]]; },
      view: s => { const it = RV3_item(s.v.q), list = RV3_qlist(s.v.q, s.v.mode, s.v.bad), t = Object.keys(it.rel)[0], r = RV3_qRun(s.v), text = s.v.mode === RV3_MODES[0] ? it.q : s.v.mode === RV3_MODES[1] ? (s.v.bad ? RV3_wrong(it.i) : it.rewrite) : s.v.mode === RV3_MODES[2] ? (s.v.bad ? RV3_wrong(it.i) : it.hyde) : it.alts[0] + ' | ' + it.alts[1];
        const nodes = { q: { x: 130, y: 70, label: 'question', w: 180, sub: it.q.slice(0, 26), kind: 'e' }, t: { x: 400, y: 70, label: s.v.mode.split(' (')[0], w: 230, sub: (text.length > 26 ? text.slice(0, 24) + '…' : text), kind: s.v.bad && s.v.mode !== RV3_MODES[0] ? 'd' : 'b', state: s.v.bad && s.v.mode !== RV3_MODES[0] ? 'warn' : undefined }, s: { x: 660, y: 70, label: 'vector search', w: 160, kind: 'a' }, res: { x: 660, y: 200, label: 'right chunk: ' + RV3_rk(r.rank), w: 190, sub: 'top hit ' + RV3_short(list[0] || 'd1'), kind: 'c', state: r.rank === 1 ? 'ok' : 'bad' } };
        return { nodes, edges: [['q', 't'], ['t', 's'], ['s', 'res']] }; },
      goals: [
        { text: 'Pick the **follow-up** question with the raw technique: the right chunk is not first', check: s => !!s.g1, solve: [{ q: RV3_FQ, mode: RV3_MODES[0] }] },
        { text: 'Switch to **rewrite**: the standalone question puts it at rank 1', check: s => !!s.g2, solve: [{ mode: RV3_MODES[1] }] },
        { text: 'Break it: pick "get my money back", use **HyDE**, and tick **misreads**. The pretend answer is about something else and the right chunk drops', check: s => !!s.g3, solve: [{ q: RV3_QS[0], mode: RV3_MODES[2] }, { bad: true }] }
      ],
      hints: ['The first entry of the question menu is the follow-up.', 'The technique menu starts at "raw query". Choose "rewrite".', 'Pick any clear question, then HyDE, then the toggle: HyDE embeds whatever the LLM wrote.'],
      done: 'Rewriting is cheap insurance for chat; HyDE and multi-query help vague or short questions. All of them add LLM latency and trust an LLM with your search: log the rewritten query next to the original so you can debug it.' },
    { t: 'read', h: 'Common mistake: letting the LLM rewrite everything, blindly',
      body: '**Mistake:** run HyDE on every query. For an exact code like SKU-4471 the model cannot know what it is, so the pretend answer is generic and can pull the search toward the wrong chunks. In this course\'s lab, HyDE helps some codes and hurts others.\n\n**Best practice:** rewrite only when there is chat history. Use HyDE or multi-query for short or vague questions, and keep the original query in the mix: fuse the raw search and the rewritten search with RRF so a bad rewrite cannot erase the original. Log both, and measure with a golden set that includes follow-ups.',
      points: ['Each technique costs an LLM call: latency and money before retrieval even starts.', 'Rewrites can leak into answers ("the Aero toaster" appears although the user never said it). Show the rewritten question to the user in the UI when it matters.'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about HyDE (hypothetical document embeddings) are true? Select all that apply.',
      options: ['An LLM writes a short pretend answer and that text is embedded and searched', 'It costs at least one extra LLM call per query', 'A wrong or generic pretend answer can pull the search to the wrong chunks', 'It always improves retrieval for exact product codes'], answer: [0, 1, 2],
      why: 'HyDE swaps the question for a hypothetical answer, which sounds more like the documents. It adds latency and trusts the LLM, and for codes the model cannot know, the pretend answer is generic.',
      whyNot: { 3: 'For identifiers the model has never seen, the hypothetical text contains nothing useful, and in this course\'s lab HyDE hurts some of the code queries.' } },
    { t: 'quiz', q: 'A team applies a multi-query technique: the LLM writes three phrasings of the user\'s question, each one is searched, and the three result lists are merged. Which method is the standard way to merge ranked lists without comparing scores?',
      options: ['Reciprocal rank fusion', 'Adding the raw cosine scores of each list', 'Keeping only the first list and ignoring the others', 'Sorting all chunk texts alphabetically'], answer: 0,
      why: 'Each phrasing produces a ranking. RRF rewards chunks that appear high in several of them without needing comparable scores.',
      whyNot: { 1: 'Cosine scores are comparable within one embedding model, but chunks missing from a list get no score at all, so the sum favours chunks that happen to appear in all lists and is hard to tune.', 2: 'That would throw away the point of asking three times.', 3: 'Alphabetical order has nothing to do with relevance.' } },
    { t: 'recap', points: ['Fix the question before the search: rewrite follow-ups, [[HyDE]] for vague questions, multi-query for coverage.', 'Each technique adds LLM latency and trust; a misread question sends retrieval elsewhere.', 'Keep the original query in the mix and fuse with RRF; log the rewritten query.', 'Measure on a golden set that includes chat follow-ups.'],
      cheat: [['standalone = LLM(history, question)', 'condense a follow-up'], ['embed(LLM("write a short answer to: " + q))', 'HyDE'], ['rrf([search(q), search(q1), search(q2)])', 'multi-query fusion']] }
  ]
};

const RV3 = { title: 'The retrieval pipeline', desc: 'Stage 3. Keyword and vector search together, rerank what they return, and repair weak questions before they reach the index.', lessons: [RV3_hybrid1, RV3_rerank1, RV3_query] };
