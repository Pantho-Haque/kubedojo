// Module 1: vectors and meaning. What an embedding encodes, how closeness is measured, and where to cut documents. Every top-level name starts with RV1_.
// The numbers in every lab come from scripts of this course (sim.js, prefix RVS_): a hashing embedder with a small meaning lexicon, real cosine, dot and L2.
const RV1_r = (x, d = 3) => String(+(+x).toFixed(d));
const RV1_rankOf = (ranked, id) => ranked.findIndex(x => (x.id || x) === id) + 1;
const RV1_QS = ['get my money back', 'I lost my login credentials', 'when will my package get here', 'enable 2FA', 'erase my profile', 'kettle limescale'];
const RV1_gold = q => RVS_GOLD.find(g => g.q === q);
const RV1_target = q => Object.keys(RV1_gold(q).rel)[0];
const RV1_title = id => RVS_DOCS.find(d => d.id === id).title;

/* ---------- Lesson 1: what an embedding encodes ---------- */
// A 2-D picture of meaning: x = how much it is about money, y = how much about the account. Hand-placed, so the cosines below are real arithmetic on these numbers.
const RV1_MAP = [['refund', 'Refund policy', 0.9, 0.33], ['cancel', 'Cancel an order', 0.55, 0.46], ['ship', 'Shipping times', 0.95, 0.08], ['twofa', 'Two-factor sign in', 0.3, 0.8], ['pw', 'Reset password', 0.1, 0.7]];
const RV1_Q = [0.7, 0.25];
const RV1_px = v => Math.round(90 + 620 * v), RV1_py = v => Math.round(330 - 290 * v);
const RV1_mapNodes = () => { const n = {}; for (const [id, label, x, y] of RV1_MAP) { n['p_' + id] = { x: RV1_px(x), y: RV1_py(y), shape: 'circle', w: 16, kind: 'n' }; n['t_' + id] = { x: RV1_px(x), y: RV1_py(y) + 24, shape: 'text', label }; } return n; };
const RV1_cos = Object.fromEntries(RV1_MAP.map(([id, , x, y]) => [id, RVS_cos(RV1_Q, [x, y])]));
const RV1_embeddings = {
  id: 'rag-embeddings', title: 'What an embedding encodes', mins: 9,
  goal: 'explain what an embedding captures, why synonyms land near each other, and what silently breaks a vector index.',
  cards: [
    { t: 'read', h: '"Get my money back" shares no word with "Refunds"',
      body: 'A customer types **get my money back**. Your help center has an article called **Refund policy**. Keyword search finds nothing, because no word matches.\n\nAn [[embedding]] model turns any text into a [[vector]]: a fixed-length list of numbers. Texts with similar meaning get vectors that point the same way, so a database can search by meaning: find the stored vectors nearest to the query vector.',
      analogy: 'A map reference. "Dhaka" and "Chittagong" are far apart in words, but their coordinates tell you how close they are. An embedding gives every text coordinates in a map of meaning with hundreds of axes.',
      points: ['The model, not you, decides what each axis means. You only compare whole vectors.', 'This course builds a tiny **hashing embedder** with a small meaning lexicon, so every number is open to inspection. Real models are learned from huge text collections, but the search math is identical.'] },
    { t: 'viz', h: 'A map of meaning (two axes)', body: 'Real vectors have hundreds of numbers. Here there are two, so you can see them: how much a text is about **money** (x) and about the **account** (y).', size: [800, 380],
      nodes: Object.assign({ ax: { x: 400, y: 362, shape: 'text', label: 'more about money →' }, ay: { x: 62, y: 30, shape: 'text', label: '↑ account' } }, RV1_mapNodes()),
      steps: [
        { cap: 'Every help article is a point. Its coordinates are its embedding: Refund policy is [0.9, 0.33].', do: [['focus', 'p_refund', 't_refund'], ['var', 'Refund policy', '[0.90, 0.33]']] },
        { cap: 'Articles about similar things sit together; unrelated ones are far apart. Nobody wrote a rule for this.', do: [['focus', 'p_pw', 't_pw', 'p_twofa', 't_twofa']] },
        { cap: 'The question "get my money back" is embedded with the same model and lands at [0.70, 0.25], with no shared word.', do: [['add', 'q', { x: RV1_px(RV1_Q[0]), y: RV1_py(RV1_Q[1]), shape: 'circle', w: 20, kind: 'd', state: 'active' }], ['add', 'tq', { x: RV1_px(RV1_Q[0]), y: RV1_py(RV1_Q[1]) - 24, shape: 'text', label: 'get my money back' }], ['var', 'query', '[0.70, 0.25]']] },
        { cap: 'Cosine of the angle between query and Refund policy: ' + RV1_r(RV1_cos.refund) + '. Cancel an order: ' + RV1_r(RV1_cos.cancel) + '. Reset password: ' + RV1_r(RV1_cos.pw) + '.', do: [['send', 'q', 'p_refund', 'cos ' + RV1_r(RV1_cos.refund), 'ok'], ['send', 'q', 'p_cancel', 'cos ' + RV1_r(RV1_cos.cancel)], ['send', 'q', 'p_pw', 'cos ' + RV1_r(RV1_cos.pw)]] },
        { cap: 'The nearest neighbour wins: Refund policy. The search returns it, and the model can now answer.', do: [['set', 'p_refund', { state: 'ok', w: 22 }], ['focus', 'q', 'tq', 'p_refund', 't_refund'], ['var', 'top hit', 'Refund policy']] },
        { cap: 'Real models place text in 768 to 3,072 dimensions. The idea is the same; you cannot draw it, but cosine still works.', do: [['note', 'ax', 'real vectors: 1,536 numbers']] }
      ],
      predict: { at: 4, q: 'The query sits at [0.70, 0.25]. Which article will the search return?', options: ['Refund policy', 'Reset password', 'Two-factor sign in', 'None: no word matches'], answer: 0, why: 'Refund policy points in almost the same direction as the query (cosine ' + RV1_r(RV1_cos.refund) + '). Shared words are not needed, only nearby coordinates.' } },
    { t: 'quiz', q: 'In a semantic search system, a query vector and a document vector are very close in the vector space. What does that most directly indicate?',
      options: ['The embedding model considers the two texts similar in meaning', 'The two texts contain the same words', 'The two texts have the same number of characters', 'The document was written after the query'], answer: 0,
      why: 'Embedding models are trained so that texts with similar meaning get nearby vectors. Closeness is a learned notion of meaning, not a count of shared words.',
      whyNot: { 1: 'Word overlap is what keyword search (BM25) measures. Embeddings can be close with zero shared words, like "money back" and "Refunds".', 2: 'Length is not an input to closeness. Models map text of any length to a vector of the same fixed size.', 3: 'Time plays no role in the vector space.' } },
    { t: 'play', kind: 'controls', h: 'Try it: where does the meaning come from?',
      body: 'A real embedder is a trained model. This one hashes each word into a slot of a short vector, and an optional **meaning lexicon** makes synonyms (refund, money, reimburse) share a slot. The table ranks 19 help articles by cosine.',
      size: [800, 330],
      init: () => ({ v: { q: RV1_QS[0], lex: true, dims: 64 } }),
      controls: [{ id: 'q', type: 'select', label: 'Question', options: RV1_QS }, { id: 'lex', type: 'toggle', label: 'Meaning lexicon (synonyms share a slot)', value: true }, { id: 'dims', type: 'range', label: 'Vector length', min: 4, max: 128, step: 4, value: 64, unit: 'numbers' }],
      update(s) { const r = RV1_rankOf(RVS_vecRank(s.v.q, s.v.dims, s.v.lex), RV1_target(s.v.q)); if (s.v.q === RV1_QS[0] && !s.v.lex && s.v.dims >= 32 && r > 1) s.missed = true; if (s.missed && s.v.q === RV1_QS[0] && s.v.lex && s.v.dims >= 32 && r === 1) s.fixed = true; if (s.fixed && s.v.dims <= 8 && s.v.lex && r > 1) s.broke = true; },
      readout: s => { const r = RVS_vecRank(s.v.q, s.v.dims, s.v.lex), t = RV1_target(s.v.q), rk = RV1_rankOf(r, t); return [['Right article', RV1_title(t) + ' is rank ' + rk + ' of 19'], ['Its cosine', RV1_r(r[rk - 1].score)], ['Hash collisions possible', s.v.dims < 32 ? 'many (vector too short)' : 'few']]; },
      view: s => { const r = RVS_vecRank(s.v.q, s.v.dims, s.v.lex), t = RV1_target(s.v.q), nodes = { q: { x: 110, y: 160, label: s.v.q, w: 190, sub: 'query', kind: 'd' } }, edges = [];
        r.slice(0, 4).forEach((x, i) => { nodes['r' + i] = { x: 520, y: 34 + i * 62, label: RV1_title(x.id), w: 230, sub: 'cos ' + RV1_r(x.score), kind: 'a', state: x.id === t ? 'ok' : undefined }; edges.push(['q', 'r' + i, { arrow: false, tone: x.id === t ? 'ok' : undefined }]); });
        const rk = RV1_rankOf(r, t); if (rk > 4) { nodes.miss = { x: 520, y: 292, label: RV1_title(t), w: 230, sub: 'rank ' + rk + ': not in the top 4', kind: 'a', state: 'bad' }; edges.push(['q', 'miss', { dash: true, tone: 'bad', arrow: false }]); }
        return { nodes, edges, vars: { dims: s.v.dims, lexicon: s.v.lex ? 'on' : 'off' } }; },
      goals: [
        { text: 'With the question "get my money back", switch the **lexicon off**: the Refund policy article drops below rank 1', check: s => !!s.missed, solve: [{ lex: false }] },
        { text: 'Switch the lexicon back **on**: synonyms share a slot and the right article is rank 1 again', check: s => !!s.fixed, solve: [{ lex: true }] },
        { text: 'Break it: with the lexicon on, shrink the vector to 8 numbers or fewer. Different words collide in the same slot and the answer slips', check: s => !!s.broke, solve: [{ dims: 8 }] }
      ],
      hints: ['The toggle is the second control.', 'With the lexicon off, "money back" and "refund" are different slots, so nothing links them.', 'Drag "Vector length" down to 8: with so few slots, unrelated words share one.'],
      done: 'Meaning comes from the model, and a vector too short to keep ideas apart loses it. Real models fix both: they learn synonyms from data and use hundreds of numbers.' },
    { t: 'read', h: 'Common mistake: treating the embedding model as a detail',
      body: '**Mistake:** embed the documents with one model and the query with another, or switch the model "later" and keep the old vectors. The two models draw different maps. Their coordinates cannot be compared, and nothing errors: search just returns plausible nonsense.\n\n**Best practice:** one index = one model, one version, one vector length. Store the model name next to every vector. A model change means re-embedding everything into a new index and switching over.',
      code: '-- one table per embedding model and length, and the model is recorded\nCREATE TABLE chunks (\n  id bigserial PRIMARY KEY,\n  body text NOT NULL,\n  embed_model text NOT NULL,        -- e.g. the name and version you called\n  embedding vector(1536) NOT NULL    -- length is part of the type\n);', lang: 'SQL (pgvector)' },
    { t: 'read', h: 'The model landscape (changes every few months)',
      body: '**Volatile facts, December 2026.** Hosted APIs (OpenAI text-embedding-3, Google Gemini embeddings, Cohere Embed, Voyage) and open-weight models (Qwen3-Embedding, BGE, E5, Jina and others) are all in use. Leaderboards such as MTEB disagree with each other and with your own data, so rank by a golden set of your questions, not by a headline score.\n\nTwo features matter more than the rank: the **vector length** (it sets your storage and index cost) and **Matryoshka** training, which lets you cut a vector to its first N numbers with a small quality loss. OpenAI\'s text-embedding-3 models accept a `dimensions` parameter for exactly this.',
      points: ['Cost grows with length: 3,072 floats is 12 KB per chunk, 1,536 is 6 KB.', 'Some models want a prefix such as "query:" or "passage:". Read the model card.', 'Long inputs are cut at the model\'s token limit. Chunk first (lesson 3), then embed.'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these statements about text embeddings used for retrieval are true? Select all that apply.',
      options: ['Queries and documents must be embedded with the same model to be comparable', 'Replacing the embedding model requires re-embedding the stored documents', 'A longer vector always retrieves better than a shorter one', 'Two texts with no words in common can still have similar embeddings'], answer: [0, 1, 3],
      why: 'Each model defines its own space, so mixing models makes distances meaningless and a model change means a full re-embed. And meaning, not spelling, drives closeness.',
      whyNot: { 2: 'More dimensions can capture more detail, but gains flatten and cost grows with length. Matryoshka-trained models keep most quality when shortened.' } },
    { t: 'quiz', q: 'A team re-embeds only the newest 10% of their documents with a newer embedding model and queries with the newer model, leaving the old vectors in the same index. What is the most likely result?',
      options: ['Old documents are ranked poorly or randomly, with no error raised', 'The database raises a dimension mismatch error for every query', 'Nothing changes, because all embedding models share one vector space', 'Old documents are re-embedded automatically at query time'], answer: 0,
      why: 'If the length matches, the database cannot tell that the numbers came from different models. Distances between spaces are meaningless, so old documents rank badly with no warning.',
      whyNot: { 1: 'A mismatch error only appears when the lengths differ. Same length, different model, no error.', 2: 'Each model learns its own space. There is no shared one.', 3: 'No database re-embeds data by itself. You must run the model on every document.' } },
    { t: 'recap', points: ['An [[embedding]] turns text into a [[vector]]; similar meaning means nearby vectors, even with no shared word.', 'The model decides the axes. Same model, same length for queries and documents, always.', 'A model change means re-embedding everything into a new index.', 'Choose a model with your own golden set; public leaderboards are a start, and they change often.'],
      cheat: [['embed(text) → [0.12, -0.03, …]', 'one fixed-length vector per text'], ['vector(1536)', 'pgvector column type with its length'], ['cos(a, b) near 1', 'same direction, similar meaning']] }
  ]
};

/* ---------- Lesson 2: cosine, dot product, L2 and normalisation ---------- */
// One query and three chunks: A points the same way but is long, B is short and a little off, C points the same way and is tiny.
const RV1_QV = [2, 1], RV1_CH = { A: [5, 2.5], B: [1, 1], C: [0.4, 0.2] };
const RV1_M = { cos: m => RVS_cos(RV1_QV, m), dot: m => RVS_dot(RV1_QV, m), l2: m => RVS_l2(RV1_QV, m) };
const RV1_rank = (metric, chunks) => Object.entries(chunks).map(([id, v], i) => ({ id, i, v, score: RVS_sim(metric, RV1_QV, v) })).sort((a, b) => b.score - a.score || a.i - b.i);
const RV1_order = (metric, chunks) => RV1_rank(metric, chunks).map(x => x.id).join(' > ');
const RV1_unit = Object.fromEntries(Object.entries(RV1_CH).map(([k, v]) => [k, RVS_normalize(v)]));
const RV1_ux = v => Math.round(90 + 70 * v), RV1_uy = v => Math.round(340 - 70 * v);
const RV1_metricNodes = () => { const n = { q: { x: RV1_ux(2), y: RV1_uy(1), shape: 'circle', w: 18, kind: 'd', state: 'active' }, tq: { x: RV1_ux(2), y: RV1_uy(1) - 26, shape: 'text', label: 'query [2, 1]' } };
  for (const [k, v] of Object.entries(RV1_CH)) { n['p' + k] = { x: RV1_ux(v[0]), y: RV1_uy(v[1]), shape: 'circle', w: 16, kind: 'n' }; n['t' + k] = { x: RV1_ux(v[0]), y: RV1_uy(v[1]) + 22, shape: 'text', label: k + ' [' + v.join(', ') + ']' }; } return n; };
const RV1_COS_SOLVED = 'function cosine(a, b) {\n  if (a.length !== b.length) throw new Error("dimension mismatch: " + a.length + " vs " + b.length);\n  let dot = 0, na = 0, nb = 0;\n  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }\n  if (na === 0 || nb === 0) return 0;\n  return dot / (Math.sqrt(na) * Math.sqrt(nb));\n}\n\nconsole.log(cosine([1, 2, 3], [2, 4, 6]));';
const RV1_metrics = {
  id: 'rag-metrics', title: 'Cosine, dot product, L2 and normalisation', mins: 10, needs: 'rag-embeddings',
  goal: 'choose between cosine, dot product and L2, explain why normalised vectors make them agree, and write cosine yourself.',
  cards: [
    { t: 'read', h: 'Switch the metric and the ranking changes',
      body: 'Your search ranks chunks by cosine. A teammate switches to the dot product "because it is cheaper", and the top result changes. Nothing is broken: the metrics measure different things.\n\n\\( \\cos(a,b) = \\frac{a \\cdot b}{\\lVert a \\rVert \\, \\lVert b \\rVert} \\) looks only at **direction**. The [[dot product]] \\( a \\cdot b \\) also rewards **length**. [[L2 distance]] \\( \\lVert a - b \\rVert \\) is the straight-line gap and punishes any difference.',
      analogy: 'Two arrows on a map. Cosine asks "do they point the same way?". The dot product asks "same way, and how hard are they pulling?". L2 asks "how far apart are the arrow tips?".',
      points: ['pgvector names them as **distances**, where smaller is closer: `<=>` cosine distance (1 − cosine), `<->` L2, `<#>` negative inner product.', 'If every vector has length 1 ([[normalisation]]), the three give the same ranking. Most text embedding models return unit vectors, or document that you should normalise.'] },
    { t: 'viz', h: 'Three metrics, three rankings', body: 'One query and three chunks. A points the same way as the query but is long. B is short and slightly off. C points the same way and is tiny.', size: [800, 380],
      nodes: RV1_metricNodes(),
      steps: [
        { cap: 'Query q = [2, 1]. A = [5, 2.5] has the same direction and 2.5× the length. B = [1, 1]. C = [0.4, 0.2] has the same direction but is tiny.', do: [['var', 'unit', 'none are length 1']] },
        { cap: 'Cosine ignores length: A ' + RV1_r(RV1_M.cos(RV1_CH.A)) + ', C ' + RV1_r(RV1_M.cos(RV1_CH.C)) + ', B ' + RV1_r(RV1_M.cos(RV1_CH.B)) + '. Order: ' + RV1_order('cosine', RV1_CH) + '.', do: [['focus', 'q', 'pA', 'tA', 'pC', 'tC'], ['var', 'cosine order', RV1_order('cosine', RV1_CH)]] },
        { cap: 'Dot product rewards length: A ' + RV1_r(RV1_M.dot(RV1_CH.A), 1) + ', B ' + RV1_r(RV1_M.dot(RV1_CH.B), 1) + ', C ' + RV1_r(RV1_M.dot(RV1_CH.C), 1) + '. Tiny C is now last.', do: [['set', 'pA', { state: 'ok', w: 24 }], ['var', 'dot order', RV1_order('dot', RV1_CH)]] },
        { cap: 'L2 punishes the gap: B ' + RV1_r(RV1_M.l2(RV1_CH.B)) + ', C ' + RV1_r(RV1_M.l2(RV1_CH.C)) + ', A ' + RV1_r(RV1_M.l2(RV1_CH.A)) + '. The long, perfectly aligned A is last.', do: [['set', 'pA', { state: 'bad', w: 16 }], ['set', 'pB', { state: 'ok', w: 24 }], ['var', 'L2 order', RV1_order('l2', RV1_CH)]] },
        { cap: 'Normalise: divide each vector by its length. Now all points sit on the unit circle and only direction is left.', do: [['set', 'pA', { state: undefined }], ['set', 'pB', { state: undefined }], ['var', 'unit', 'all length 1']] },
        { cap: 'On unit vectors the dot product equals cosine, and L2² = 2 − 2·cos. So all three give one order: ' + RV1_order('cosine', RV1_unit) + ' for cosine, ' + RV1_order('dot', RV1_unit) + ' for dot, ' + RV1_order('l2', RV1_unit) + ' for L2.', do: [['var', 'all three', RV1_order('dot', RV1_unit)]] }
      ],
      predict: { at: 2, q: 'Plain dot product, no normalising. Which chunk ranks first?', options: ['A, the longest vector', 'B, the shortest angle to the query', 'C, which has exactly the query direction', 'They tie'], answer: 0, why: 'The dot product is |a|·|b|·cos. A has cosine 1 and the largest length, so its product is largest: ' + RV1_r(RV1_M.dot(RV1_CH.A), 1) + '.' } },
    { t: 'quiz', q: 'All stored vectors and the query are normalised to length 1. Which statement about ranking nearest neighbours is correct?',
      options: ['Cosine similarity, dot product and L2 distance all produce the same ranking', 'Cosine and dot product agree, but L2 distance ranks differently', 'Only cosine similarity is meaningful; the dot product is wrong for unit vectors', 'Normalising removes the information about direction'], answer: 0,
      why: 'For unit vectors the dot product equals cosine, and squared L2 distance is 2 − 2·cosine. Each is a monotonic function of the others, so the order cannot change.',
      whyNot: { 1: 'L2² = 2 − 2·cos on unit vectors, a strictly decreasing function of cosine. The order is identical.', 2: 'For unit vectors the dot product is exactly the cosine, so it is correct and cheaper (no divisions).', 3: 'Normalising keeps direction and discards only length. Direction is what carries meaning here.' } },
    { t: 'play', kind: 'controls', h: 'Try it: the length trap',
      body: 'The query and chunks A, B and C are from the diagram. Pick a metric, stretch chunk B along its own direction, and normalise. Then add a vector of all zeros.',
      size: [800, 300],
      init: () => ({ v: { metric: 'dot product', scaleB: 1, norm: false }, zero: false }),
      controls: [{ id: 'metric', type: 'select', label: 'Metric', options: ['cosine', 'dot product', 'L2 distance'], value: 'dot product' }, { id: 'scaleB', type: 'range', label: 'Stretch chunk B (same direction)', min: 0.5, max: 6, step: 0.5, value: 1, unit: '×' }, { id: 'norm', type: 'toggle', label: 'Normalise everything to length 1 first' },
        { id: 'zero', type: 'button', label: 'Add a chunk with an all-zero vector', tone: 'bad', run: s => { s.zero = true; } }],
      presets: [{ label: 'Dot product', v: { metric: 'dot product' } }, { label: 'L2', v: { metric: 'L2 distance' } }],
      update(s) { const r = RV1_play(s); if (r[0].id === 'B' && s.v.metric === 'dot product' && !s.v.norm) s.g1 = true; if (s.g1 && s.v.norm && s.v.metric === 'dot product' && s.v.scaleB >= 4.5 && r[0].id !== 'B') s.g2 = true; },
      readout: s => { const r = RV1_play(s); return [['Ranking', r.map(x => x.id).join(' > ')], ['Scores', r.map(x => x.id + ' ' + RV1_r(Math.abs(x.score))).join(' · ')]]; },
      view: s => { const r = RV1_play(s), nodes = {}, edges = []; r.forEach((x, i) => { nodes['r' + i] = { x: 130 + i * 180, y: 130, label: (i + 1) + '. ' + x.id, w: 150, sub: x.id === 'Z' ? 'all zeros' : 'score ' + RV1_r(x.score), kind: x.id === 'Z' ? 'e' : 'a', state: i === 0 ? 'ok' : x.id === 'Z' ? 'warn' : undefined }; if (i) edges.push(['r' + (i - 1), 'r' + i, { arrow: true }]); }); return { nodes, edges, vars: { metric: s.v.metric, normalised: s.v.norm ? 'yes' : 'no' } }; },
      goals: [
        { text: 'With the dot product and no normalising, stretch B until it ranks **first** even though its direction did not change', check: s => !!s.g1, solve: [{ metric: 'dot product', scaleB: 4.5 }] },
        { text: 'Now tick "Normalise": the long vector no longer wins by length and B drops out of first place', check: s => !!s.g2, solve: [{ norm: true }] },
        { text: 'Break it: add the all-zero vector and use **L2 distance**. The empty chunk ranks above a real one', check: s => s.zero && s.v.metric === 'L2 distance' && !s.v.norm && RV1_play(s).findIndex(x => x.id === 'Z') < RV1_play(s).findIndex(x => x.id === 'A'), solve: ['zero', { norm: false, metric: 'L2 distance' }] }
      ],
      hints: ['Choose "dot product" and drag the stretch slider right. B = 3 × stretch against A = 12.5.', 'Normalising divides by length, so only direction is left and the stretch has no effect.', 'The zero vector is at distance |q| = 2.24 from the query. Real chunk A is 3.35 away.'],
      done: 'Dot product and L2 both react to length, and an empty vector can look "close" to L2. Cosine, or normalised vectors with a dot product, ranks by meaning only.' },
    { t: 'play', kind: 'code', h: 'Try it: write cosine similarity',
      body: 'Write `cosine(a, b)` for two arrays of numbers. Zero vectors have no direction (return 0), and different lengths are a bug (throw). Run it to check the answers.',
      size: [800, 200],
      starter: 'function cosine(a, b) {\n  // a and b are arrays of numbers.\n  // 1. throw an Error if they have different lengths\n  // 2. dot product / (length of a * length of b)\n  // 3. if either length is 0, return 0\n  return 0;\n}\n\nconsole.log(cosine([1, 2, 3], [2, 4, 6]));   // expect 1',
      expose: ['cosine'],
      view: s => { const a = RV1_cosOk(s), b = RV1_cosEdge(s), c = RV1_cosRank(s); return { nodes: { fn: { x: 110, y: 90, label: 'cosine(a, b)', w: 150, shape: 'pill', kind: 'b', state: a && b && c ? 'ok' : undefined }, t1: { x: 540, y: 40, label: 'angles: 1, 0, -1, 0.96', w: 250, kind: 'c', state: a ? 'ok' : 'off' }, t2: { x: 540, y: 100, label: 'zero vector → 0, lengths differ → throws', w: 370, kind: 'c', state: b ? 'ok' : 'off' }, t3: { x: 540, y: 160, label: 'A ties C, B is lower; stretch changes nothing', w: 390, kind: 'c', state: c ? 'ok' : 'off' } }, edges: [['fn', 't1', { dash: !a }], ['fn', 't2', { dash: !b }], ['fn', 't3', { dash: !c }]] }; },
      goals: [
        { text: 'Basic angles are right: parallel gives 1, perpendicular 0, opposite -1, and [3,4] vs [4,3] gives 0.96', check: RV1_cosOk, solve: [RV1_COS_SOLVED] },
        { text: 'Edge cases: a zero vector returns 0 (not NaN) and vectors of different length throw an Error', check: RV1_cosEdge, solve: [RV1_COS_SOLVED] },
        { text: 'Ranking the lesson\'s chunks against q = [2, 1]: A and C tie at 1, B is below, and stretching a vector never changes its cosine', check: RV1_cosRank, solve: [RV1_COS_SOLVED] }
      ],
      hints: ['dot = sum of a[i] * b[i]. The length of a is Math.sqrt(dot(a, a)).', 'Divide only after checking that both lengths are above 0, otherwise you get 0/0 = NaN.', 'Compare a.length and b.length first and `throw new Error("dimension mismatch")`.'],
      done: 'That is the whole function behind `<=>`: a real database computes 1 − this value. pgvector returns NaN for a zero vector rather than 0, so filter out empty embeddings at ingestion.' },
    { t: 'read', h: 'Common mistake: the operator and the index disagree',
      body: '**Mistake 1:** rank by dot product but forget the vectors are not normalised. Long chunks win for being long. **Mistake 2:** build the index with one operator class and query with another operator. The index is skipped and Postgres scans every row.\n\n**Best practice:** check whether your model returns unit vectors. Pick **one** metric, create the index with the matching operator class (`vector_cosine_ops` for `<=>`, `vector_l2_ops` for `<->`, `vector_ip_ops` for `<#>`), and use that operator in every query. `<#>` returns the **negative** inner product, so multiply by -1 to show a score.',
      code: '-- cosine distance: 0 means same direction; similarity = 1 - distance\nSELECT id, 1 - (embedding <=> $1) AS similarity FROM chunks ORDER BY embedding <=> $1 LIMIT 5;\n\n-- negative inner product: ORDER BY works ascending, multiply by -1 to display it\nSELECT id, (embedding <#> $1) * -1 AS inner_product FROM chunks ORDER BY embedding <#> $1 LIMIT 5;\n\n-- an all-zero vector has no direction: cosine distance is NaN, which sorts last\nSELECT \'[0,0,0]\'::vector <=> \'[1,2,3]\'::vector;   -- NaN', lang: 'SQL (pgvector)' },
    { t: 'quiz', q: 'In pgvector, a query using the `<#>` operator returns -15 for one row. What is the inner product of that row\'s vector with the query vector?',
      options: ['15', '-15', '1/15', '0.15'], answer: 0,
      why: '`<#>` returns the **negative** inner product, because Postgres index scans only return rows in ascending order and a larger inner product means closer. The real inner product is 15.',
      whyNot: { 1: 'The operator already flipped the sign. -15 is the value you see, not the inner product.', 2: 'The inner product is not inverted, only negated.', 3: 'Nothing is divided or scaled by the operator.' } },
    { t: 'quiz', kind: 'fill', q: 'Cosine similarity can be computed from pgvector\'s cosine distance operator. Fill in the missing operator: `SELECT 1 - (embedding ___ $1) AS similarity FROM chunks;`', pre: 'SELECT 1 - (embedding ', post: ' $1) AS similarity FROM chunks;', answer: ['<=>'], placeholder: 'operator',
      why: '`<=>` is cosine distance, which equals 1 minus the cosine similarity. `<->` is L2 and `<#>` is the negative inner product.', hints: ['Three characters: a less-than, an equals sign and a greater-than.'] },
    { t: 'recap', points: ['[[cosine similarity]] compares direction, the [[dot product]] adds length, [[L2 distance]] measures the gap.', 'On unit-length vectors ([[normalisation]]) all three give the same ranking.', 'pgvector: `<=>` cosine distance, `<->` L2, `<#>` negative inner product. Index and query must use the same one.', 'Zero vectors have no direction: cosine distance is NaN. Reject empty embeddings.'],
      cheat: [['cos(a,b) = a·b / (|a| |b|)', 'cosine similarity'], ['1 - (a <=> b)', 'cosine similarity in pgvector'], ['(a <#> b) * -1', 'inner product in pgvector'], ['l2_normalize(v)', 'pgvector: scale to length 1']] }
  ]
};
const RV1_play = s => { const ch = { A: RV1_CH.A.slice(), B: RV1_CH.B.map(x => x * s.v.scaleB), C: RV1_CH.C.slice() }; if (s.zero) ch.Z = [0, 0]; const q = s.v.norm ? RVS_normalize(RV1_QV) : RV1_QV, m = s.v.metric === 'cosine' ? 'cosine' : s.v.metric === 'dot product' ? 'dot' : 'l2';
  return Object.entries(ch).map(([id, v], i) => ({ id, i, score: RVS_sim(m, q, s.v.norm ? RVS_normalize(v) : v) })).sort((a, b) => b.score - a.score || a.i - b.i); };
const RV1_near = (a, b) => Math.abs(a - b) < 1e-9;
function RV1_cosOk(s) { try { const c = s.api && s.api.cosine; return !!c && RV1_near(c([1, 2, 3], [2, 4, 6]), 1) && RV1_near(c([1, 0], [0, 1]), 0) && RV1_near(c([1, 0], [-1, 0]), -1) && RV1_near(c([3, 4], [4, 3]), 0.96); } catch (e) { return false; } }
function RV1_cosEdge(s) { try { const c = s.api && s.api.cosine; if (!c) return false; let threw = false; try { c([1, 2], [1, 2, 3]); } catch (e) { threw = true; } return threw && c([0, 0], [1, 2]) === 0 && c([1, 2], [0, 0]) === 0 && c([0, 0], [0, 0]) === 0 && RV1_near(c([1, 1], [1, 1]), 1); } catch (e) { return false; } }
function RV1_cosRank(s) { try { const c = s.api && s.api.cosine; if (!c) return false; const q = RV1_QV, a = c(q, RV1_CH.A), b = c(q, RV1_CH.B), cc = c(q, RV1_CH.C); return RV1_near(a, 1) && RV1_near(cc, 1) && b < a && RV1_near(c([1, 1], [100, 100]), 1) && RV1_near(c([1, 0], [1, 1]), Math.SQRT1_2); } catch (e) { return false; } }

/* ---------- Lesson 3: chunking ---------- */
const RV1_FACT_AT = RVS_FACTS.map(f => RVS_GUIDE.indexOf(f));
const RV1_HEADS = [...RVS_GUIDE.matchAll(/^## .*$/gm)].map(m => m.index);
const RV1_spans = v => { const t = RVS_GUIDE; let sp = v.strat === 'fixed' ? RVS_chunkFixed(t, v.size, Math.min(v.overlap, v.size - 1)) : v.strat === 'sentences' ? RVS_chunkSentences(t, v.size) : v.strat === 'recursive' ? RVS_chunkRecursive(t, v.size) : v.strat === 'headings' ? RVS_chunkHeadings(t, v.size) : RVS_chunkSemantic(t, v.size, 0.05);
  if (v.strat !== 'fixed' && v.overlap) sp = RVS_withOverlap(t, sp, v.overlap); return sp; };
// Facts kept whole, chunks that cut a fact in two, chunks that run across a section heading, and storage relative to the document.
const RV1_stats = v => { const sp = RV1_spans(v), t = RVS_GUIDE;
  const whole = RVS_FACTS.map((f, i) => sp.some(x => x.s <= RV1_FACT_AT[i] && x.e >= RV1_FACT_AT[i] + f.length));
  const info = sp.map(x => { const w = RVS_FACTS.filter((f, i) => x.s <= RV1_FACT_AT[i] && x.e >= RV1_FACT_AT[i] + f.length).length; const cut = RVS_FACTS.some((f, i) => x.s < RV1_FACT_AT[i] + f.length && x.e > RV1_FACT_AT[i] && !(x.s <= RV1_FACT_AT[i] && x.e >= RV1_FACT_AT[i] + f.length)); const mix = RV1_HEADS.some(h => x.s + 30 <= h && h + 30 <= x.e); return { x, w, cut, mix, n: x.e - x.s }; });
  return { sp, info, facts: whole.filter(Boolean).length, mixed: info.filter(i => i.mix).length, cuts: info.filter(i => i.cut).length, storage: sp.reduce((a, x) => a + x.e - x.s, 0) / t.length, avg: sp.length ? Math.round(sp.reduce((a, x) => a + x.e - x.s, 0) / sp.length) : 0, parentAvg: sp.length ? Math.round(sp.reduce((a, x) => { const p = RVS_parentOf(t, x); return a + p.e - p.s; }, 0) / sp.length) : 0 }; };
const RV1_F100 = RV1_stats({ strat: 'fixed', size: 100, overlap: 0 }), RV1_F100o = RV1_stats({ strat: 'fixed', size: 100, overlap: 40 }), RV1_R200 = RV1_stats({ strat: 'recursive', size: 200, overlap: 0 });
const RV1_cut = RV1_F100.sp.map((x, i, a) => i + 1 < a.length ? RVS_GUIDE.slice(Math.max(x.s, x.e - 14), x.e).replace(/\n/g, ' ') + ' | ' + RVS_GUIDE.slice(a[i + 1].s, a[i + 1].s + 14).replace(/\n/g, ' ') : '').filter(Boolean);
const RV1_chunkViewNodes = st => { const n = {}; st.info.slice(0, 12).forEach((c, i) => { n['c' + i] = { x: 100 + (i % 4) * 200, y: 50 + Math.floor(i / 4) * 100, w: 170, label: '#' + (i + 1) + ' · ' + c.n + ' chars', sub: c.cut && !c.w ? 'cuts a fact' : c.w + (c.w === 1 ? ' fact whole' : ' facts whole') + (c.mix ? ' · mixed' : ''), kind: c.mix ? 'd' : 'a', state: c.cut && !c.w ? 'warn' : c.w ? 'ok' : undefined }; });
  if (st.info.length > 12) n.more = { x: 700, y: 250, shape: 'text', label: '+ ' + (st.info.length - 12) + ' more chunks' }; return n; };
const RV1_CHUNK_SOLVED = 'function chunkFixed(text, size, overlap = 0) {\n  if (!(size > 0)) throw new RangeError("size must be positive");\n  if (overlap < 0 || overlap >= size) throw new RangeError("overlap must be from 0 to size - 1");\n  const out = [];\n  for (let start = 0; start < text.length; start += size - overlap) {\n    out.push(text.slice(start, start + size));\n    if (start + size >= text.length) break;   // the last chunk reached the end\n  }\n  return out;\n}\n\nconsole.log(chunkFixed("0123456789abcdefghij", 8, 3));';
const RV1_chunking = {
  id: 'rag-chunking', title: 'Chunking: where to cut, and how it fails', mins: 11, needs: 'rag-metrics',
  goal: 'compare fixed, sentence, recursive, heading-based and semantic chunking, explain overlap and parent-child retrieval, and write a fixed-size chunker.',
  cards: [
    { t: 'read', h: '"It does not cover limescale damage"',
      body: 'A warranty page says: "The kettle has a 2 year warranty. It covers the heating element. **It does not cover limescale damage.**" Imagine a fixed-size cutter that happens to split the page after "…the heating element. It does not cover limes" and the rest starts the next chunk. Neither chunk can answer "is limescale covered?".\n\n[[Chunking]] means cutting documents into pieces that are each embedded and retrieved on their own. A chunk must be **small enough to match one idea** and **big enough to stand alone**. Every strategy trades one for the other.',
      points: ['**Fixed size:** simple, predictable, cuts mid-sentence.', '**Recursive:** try the biggest separator first (blank line, line, sentence, word), so cuts fall on natural boundaries.', '**Heading-based:** one chunk per section of a Markdown or HTML document.', '**Semantic:** cut where the topic changes, judged by embedding similarity of neighbouring sentences.'] },
    { t: 'viz', h: 'The same guide, cut four ways', body: 'A 533-character kettle guide has four sections and five facts a customer might ask about (setup, warranty, what the warranty excludes, descaling, returns).', size: [800, 330],
      nodes: { doc: { x: 400, y: 50, label: 'Aero kettle guide', w: 360, sub: '533 characters · 4 sections · 5 facts', kind: 'n' }, cut: { x: 130, y: 170, label: 'chunker', w: 160, sub: 'not chosen yet', kind: 'b' }, out: { x: 470, y: 170, label: 'chunks', w: 260, sub: '', kind: 'a' }, ask: { x: 400, y: 285, label: 'Is limescale damage covered?', w: 290, kind: 'd', state: 'off' } },
      edges: [['doc', 'cut'], ['cut', 'out'], ['out', 'ask', { dash: true }]],
      steps: [
        { cap: 'Fixed size, 100 characters, no overlap: ' + RV1_F100.sp.length + ' chunks. The cut falls at "' + RV1_cut[1] + '".', do: [['set', 'cut', { sub: 'fixed 100', state: 'active' }], ['set', 'out', { sub: RV1_F100.sp.length + ' chunks' }], ['var', 'facts whole', RV1_F100.facts + ' of 5']] },
        { cap: 'The warranty fact is split between two chunks, so a question about it has no chunk with the full answer. Only ' + RV1_F100.facts + ' of 5 facts survive.', do: [['set', 'out', { state: 'warn' }], ['focus', 'out', 'ask'], ['note', 'out', 'half a fact each']] },
        { cap: 'Overlap of 40 characters repeats the end of each chunk at the start of the next. Facts whole: ' + RV1_F100o.facts + ' of 5, but you store ' + RV1_r(RV1_F100o.storage, 2) + '× the text.', do: [['set', 'cut', { sub: 'fixed 100 + overlap 40' }], ['set', 'out', { sub: RV1_F100o.sp.length + ' chunks', state: undefined }], ['var', 'facts whole', RV1_F100o.facts + ' of 5'], ['var', 'storage', RV1_r(RV1_F100o.storage, 2) + '×']] },
        { cap: 'Recursive splitting (blank line, line, sentence, word) at size 200 cuts at the section boundaries: ' + RV1_R200.sp.length + ' chunks, ' + RV1_R200.facts + ' of 5 facts whole, no overlap needed.', do: [['set', 'cut', { sub: 'recursive 200' }], ['set', 'out', { sub: RV1_R200.sp.length + ' chunks', state: 'ok' }], ['var', 'facts whole', RV1_R200.facts + ' of 5'], ['var', 'storage', RV1_r(RV1_R200.storage, 2) + '×']] },
        { cap: 'Parent-child: embed small child chunks to match precisely, but return the whole parent section to the model, so the answer comes with its context.', do: [['set', 'cut', { sub: 'children → parent' }], ['set', 'out', { sub: 'match child, send section' }], ['send', 'ask', 'out', 'match a child'], ['send', 'out', 'ask', 'return the section']] },
        { cap: 'Two newer tricks keep context: contextual retrieval prepends a short LLM-written note to each chunk; late chunking embeds the whole document first.', do: [['note', 'doc', 'context travels with the chunk']] }
      ],
      predict: { at: 1, q: 'Fixed 100-character chunks with no overlap are cut from this guide. How many of the five facts survive whole inside a single chunk?', options: ['0', String(RV1_F100.facts), '5', 'It depends on the embedding model'], answer: 1, why: 'Chunking happens before any model sees the text, so the model does not matter. The cuts fall at fixed positions, and ' + RV1_F100.facts + ' of 5 facts happen to fit inside one chunk; the others straddle a cut.' } },
    { t: 'quiz', q: 'A RAG system cuts documents into fixed 500-character chunks with no overlap. Users report answers that stop mid-sentence because the key sentence is split across two chunks. Which change addresses the root cause?',
      options: ['Split on natural boundaries (paragraphs, then sentences) instead of fixed positions', 'Retrieve more chunks per query', 'Switch to an embedding model with more dimensions', 'Lower the language model\'s temperature'], answer: 0,
      why: 'The damage is done when the cut lands mid-sentence. Boundary-aware splitting (recursive, sentence or heading-based) keeps ideas intact. Overlap also helps, but at a storage cost.',
      whyNot: { 1: 'More chunks may include both halves, but each half still embeds badly and you spend context on fragments.', 2: 'A bigger vector cannot restore a sentence that is cut in two before embedding.', 3: 'Temperature affects generation randomness, not what was retrieved.' } },
    { t: 'play', kind: 'controls', h: 'Try it: chunk the kettle guide',
      body: 'Choose a strategy, a maximum chunk size and an overlap. Each box is a real chunk of the guide. Green chunks hold at least one whole fact, amber ones cut a fact in half, violet ones run across a section heading.',
      size: [800, 330],
      init: () => ({ v: { strat: 'fixed', size: 100, overlap: 0, parent: false }, sawCut: false, sawStruct: false, sawBig: false }),
      controls: [{ id: 'strat', type: 'select', label: 'Strategy', options: ['fixed', 'sentences', 'recursive', 'headings', 'semantic'] }, { id: 'size', type: 'range', label: 'Maximum chunk size', min: 40, max: 400, step: 20, value: 100, unit: 'chars' }, { id: 'overlap', type: 'range', label: 'Overlap', min: 0, max: 80, step: 10, value: 0, unit: 'chars' }, { id: 'parent', type: 'toggle', label: 'Parent-child (send the whole section)' }],
      update(s) { const st = RV1_stats(s.v); if (s.v.strat === 'fixed' && s.v.overlap === 0 && s.v.size <= 80 && st.facts <= 1) s.sawCut = true; if (s.v.strat !== 'fixed' && st.facts === 5) s.sawStruct = true; if (s.v.strat === 'recursive' && s.v.size >= 300 && st.facts === 5 && st.mixed >= 1) s.sawBig = true; },
      readout: s => { const st = RV1_stats(s.v); return [['Chunks', st.sp.length + ' (average ' + st.avg + ' chars)'], ['Facts kept whole', st.facts + ' of 5'], ['Chunks cutting a fact', st.cuts], ['Chunks mixing sections', st.mixed], ['Storage vs the text', RV1_r(st.storage, 2) + '×'], ['Sent to the model per hit', (s.v.parent ? st.parentAvg : st.avg) + ' chars']]; },
      view: s => ({ nodes: RV1_chunkViewNodes(RV1_stats(s.v)), vars: { strategy: s.v.strat } }),
      goals: [
        { text: 'Choose **fixed** with no overlap and a size of 80 or less: at most one fact survives intact', check: s => !!s.sawCut, solve: [{ strat: 'fixed', overlap: 0, size: 60 }] },
        { text: 'Switch to **recursive**, **sentences** or **headings** with a size that keeps all five facts whole', check: s => !!s.sawStruct, solve: [{ strat: 'recursive', size: 200 }] },
        { text: 'Break it: use **recursive** with size 300 or more. All facts survive, but chunks now run across sections and mix topics', check: s => !!s.sawBig, solve: [{ size: 340 }] }
      ],
      hints: ['The strategy menu is the first control. Start with fixed and drag the size down.', 'Recursive and headings follow the blank lines and headings of the guide, so facts stay together at 140 characters and up.', 'Raise the size until each chunk is bigger than a section: two sections become one chunk.'],
      done: 'Small chunks match sharply but lose context. Big chunks keep context but mix topics and dilute the vector. Parent-child tries to have both: match small, send big.' },
    { t: 'play', kind: 'code', h: 'Try it: write a fixed-size chunker',
      body: 'Write `chunkFixed(text, size, overlap)` returning an array of strings. Each chunk starts `size - overlap` characters after the previous one. Bad parameters must throw, because `overlap >= size` would loop forever.',
      size: [800, 200],
      starter: 'function chunkFixed(text, size, overlap = 0) {\n  // return an array of strings of at most `size` characters;\n  // each chunk starts (size - overlap) characters after the previous one.\n  // throw a RangeError if size <= 0 or overlap < 0 or overlap >= size.\n  return [text];\n}\n\nconsole.log(chunkFixed("0123456789abcdefghij", 8, 3));',
      expose: ['chunkFixed'],
      view: s => { const a = RV1_ckOk(s), b = RV1_ckOverlap(s), c = RV1_ckEdge(s); return { nodes: { fn: { x: 110, y: 90, label: 'chunkFixed()', w: 150, shape: 'pill', kind: 'b', state: a && b && c ? 'ok' : undefined }, t1: { x: 530, y: 40, label: 'no overlap: 3 chunks', w: 250, kind: 'c', state: a ? 'ok' : 'off' }, t2: { x: 530, y: 100, label: 'overlap 3: 4 chunks that repeat 3 chars', w: 350, kind: 'c', state: b ? 'ok' : 'off' }, t3: { x: 530, y: 160, label: '"" → [], short text → 1, bad size throws', w: 340, kind: 'c', state: c ? 'ok' : 'off' } }, edges: [['fn', 't1', { dash: !a }], ['fn', 't2', { dash: !b }], ['fn', 't3', { dash: !c }]] }; },
      goals: [
        { text: 'Without overlap, 20 characters with size 8 give "01234567", "89abcdef" and "ghij"', check: RV1_ckOk, solve: [RV1_CHUNK_SOLVED] },
        { text: 'With overlap 3, chunks start 5 apart: the last 3 characters of one chunk begin the next', check: RV1_ckOverlap, solve: [RV1_CHUNK_SOLVED] },
        { text: 'Edge cases: empty text gives an empty list, text shorter than `size` gives one chunk, and size <= 0 or overlap >= size throws', check: RV1_ckEdge, solve: [RV1_CHUNK_SOLVED] }
      ],
      hints: ['Loop `start` from 0 in steps of `size - overlap` and push `text.slice(start, start + size)`.', 'Stop after the chunk that reaches the end, or you emit a useless tail made only of overlap.', 'Check the parameters first and `throw new RangeError(...)`; an empty text means the loop never starts, so the list stays empty.'],
      done: 'Real splitters (LangChain\'s RecursiveCharacterTextSplitter, LlamaIndex\'s node parsers) count tokens or characters the same way, but try paragraph and sentence separators first.' },
    { t: 'read', h: 'Common mistake: pick a size once and never look at the chunks',
      body: '**Mistake:** copy a "best chunk size" from a blog post, index everything, and never read a chunk. Tables, code and lists get shredded; every chunk starts with "It" or "This" and lost its subject.\n\n**Best practice:** print ten random chunks and read them. Keep the document title and section heading with each chunk (embed "Warranty: It does not cover…"). Store source, section and version as metadata so you can cite and filter. Treat size and overlap as settings to tune against a golden set (lesson 11). A common starting range is a few hundred tokens with roughly 10 to 20 percent overlap, but your questions decide.',
      points: ['Embedding models have a token limit; chunks must fit.', 'Overlap costs storage and creates near-duplicate hits: dedupe or merge adjacent hits before prompting.', 'Re-chunking changes ids: keep a stable id from (document, position) so updates replace the right rows.'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about overlap between neighbouring chunks are true? Select all that apply.',
      options: ['It can keep a sentence that straddles a cut whole in at least one chunk', 'It increases storage and the number of vectors in the index', 'It can return near-duplicate chunks for one query', 'It makes the embedding model understand context better'], answer: [0, 1, 2],
      why: 'Overlap repeats text at the edges, so a split idea survives in one chunk, at the price of more vectors and near-duplicate hits.',
      whyNot: { 3: 'Overlap changes which text is in a chunk. It does not change how the model reads it; context-carrying tricks like contextual headers do that.' } },
    { t: 'quiz', kind: 'order', q: 'A recursive text splitter tries separators from the largest unit to the smallest, moving down only when a piece is still too big. Put the separators in the order it tries them.', items: ['Blank line between paragraphs', 'Single line break', 'End of a sentence', 'Space between words'],
      why: 'It prefers to cut between paragraphs, then lines, then sentences, then words, and only cuts inside a word as a last resort. That keeps the largest meaningful unit intact.' },
    { t: 'recap', points: ['[[Chunking]] decides what a chunk can answer: small matches sharply, big keeps context.', 'Fixed cuts land mid-sentence; recursive and heading-based splitting respect structure; semantic splitting follows topic shifts.', '[[Overlap]] rescues split ideas but costs storage and near-duplicates. [[Parent-child retrieval]] matches small and returns big.', 'Read your chunks, keep headings with them, and tune size on a golden set.'],
      cheat: [['chunkFixed(text, size, overlap)', 'start += size - overlap'], ['overlap < size', 'otherwise the loop never advances'], ['separators: "\\n\\n", "\\n", ". ", " "', 'recursive order']] }
  ]
};
function RV1_ckOk(s) { try { const f = s.api && s.api.chunkFixed; if (!f) return false; return JSON.stringify(f('0123456789abcdefghij', 8)) === JSON.stringify(['01234567', '89abcdef', 'ghij']) && JSON.stringify(f('abcdef', 3)) === JSON.stringify(['abc', 'def']); } catch (e) { return false; } }
function RV1_ckOverlap(s) { try { const f = s.api && s.api.chunkFixed; if (!f) return false; return JSON.stringify(f('0123456789abcdefghij', 8, 3)) === JSON.stringify(['01234567', '56789abc', 'abcdefgh', 'fghij']); } catch (e) { return false; } }
function RV1_ckEdge(s) { try { const f = s.api && s.api.chunkFixed; if (!f) return false; const thr = (...a) => { try { f(...a); return false; } catch (e) { return true; } }; return f('', 5).length === 0 && JSON.stringify(f('abc', 10)) === '["abc"]' && thr('abc', 0) && thr('abc', 3, 3) && thr('abc', 3, 5) && thr('abc', 3, -1); } catch (e) { return false; } }

const RV1 = { title: 'Vectors and meaning', desc: 'Stage 1. What an embedding encodes, how closeness is measured with cosine, dot product and L2, and how chunking decides what a search can ever find.', lessons: [RV1_embeddings, RV1_metrics, RV1_chunking] };
