// Shared, pure simulators for the RAG course (prefix RVS_): a hashing embedder with a tiny meaning lexicon, the three distance
// metrics, chunkers, k-means and IVF, a real HNSW build and greedy search, quantizers, BM25, reciprocal rank fusion and the
// retrieval metrics. No DOM, no clock, no Math.random: every run gives the same numbers, and scripts/rag-reference.py recomputes
// BM25, RRF, the metrics and exact nearest neighbours independently to check them.
const RVS_rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const RVS_gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/* ---------- the toy help center (19 chunks), its questions and the answers that count ---------- */
const RVS_DOCS = [
  { id: 'd1', title: 'Refund policy', text: 'Refunds are issued to the original payment method within 5 business days. Open the order and choose Request refund.' },
  { id: 'd2', title: 'Return a damaged item', text: 'If an item arrives damaged, request a return within 30 days. We email a prepaid label and refund the item when it reaches our warehouse.' },
  { id: 'd3', title: 'Reset your password', text: 'Forgot your password? Choose Reset password on the sign in page. We email a link that expires in 15 minutes.' },
  { id: 'd4', title: 'Two-factor sign in', text: 'Turn on two-factor authentication in Security settings. Sign in with your password and a code from your authenticator app.' },
  { id: 'd5', title: 'Shipping times', text: 'Standard delivery takes 3 to 5 business days. Express delivery arrives in 1 to 2 business days. Tracking links are emailed when the parcel ships.' },
  { id: 'd6', title: 'Warranty for SKU-4471', text: 'The Aero kettle SKU-4471 has a 2 year warranty. Register the product to activate it.' },
  { id: 'd7', title: 'Error E-4471', text: 'Error E-4471 means the payment gateway timed out. Retry after 60 seconds. If it persists, contact support.' },
  { id: 'd8', title: 'Cancel an order', text: 'You can cancel an order until it ships. Open Orders, choose Cancel order, and the payment is released within 3 days.' },
  { id: 'd9', title: 'Invoices and receipts', text: 'Download invoices from Billing. Each receipt lists the VAT number and the payment method.' },
  { id: 'd10', title: 'Change your email', text: 'Update the email address in Account settings. We send a confirmation code to the new address.' },
  { id: 'd11', title: 'Delete your account', text: 'Deleting your account removes your orders and saved cards after 30 days. This cannot be undone.' },
  { id: 'd12', title: 'Gift cards', text: 'Gift cards never expire and cannot be refunded for cash. Enter the code at checkout.' },
  { id: 'd13', title: 'Payment methods', text: 'We accept cards, bank transfer and wallet payments. Cards are charged when the order ships.' },
  { id: 'd14', title: 'Contact support', text: 'Chat with support from 9 to 18 on weekdays. Include your order number so we can find your purchase fast.' },
  { id: 'd15', title: 'Kettle care', text: 'Descale the Aero kettle every 3 months with citric acid. Never immerse the base in water.' },
  { id: 'd16', title: 'Loyalty points', text: 'Earn 1 point per dollar. 100 points are worth 1 dollar off. Points expire after 12 months.' },
  { id: 'd17', title: 'Warranty for SKU-4417', text: 'The Aero toaster SKU-4417 has a 1 year warranty. Register the product to activate it.' },
  { id: 'd18', title: 'Error E-4412', text: 'Error E-4412 means the card was declined. Try another card or contact your bank.' },
  { id: 'd19', title: 'Warranty for SKU-4412', text: 'The Aero blender SKU-4412 has a 3 year warranty. Register the product to activate it.' }
];
// The golden set: a question and the chunks that answer it (grade 2 = answers it, 1 = helps).
const RVS_GOLD = [
  { q: 'get my money back', rel: { d1: 2, d2: 1 }, hyde: 'To get your money back, ask for a refund. The refund usually returns to the card you paid with in a few days.', alts: ['refund my order', 'how to be reimbursed for a purchase'] },
  { q: 'I lost my login credentials', rel: { d3: 2 }, hyde: 'If you cannot sign in, reset your password. You will get an email with a link to choose a new one.', alts: ['recover my account password', 'cannot sign in anymore'] },
  { q: 'when will my package get here', rel: { d5: 2 }, hyde: 'Your parcel arrives within a few days of dispatch. Delivery depends on the shipping option you chose.', alts: ['delivery time for my order', 'how long does shipping take'] },
  { q: 'SKU-4471', rel: { d6: 2 }, hyde: 'SKU-4471 is a product code. Products come with a manufacturer warranty that you can register online.', alts: ['product SKU-4471 details', 'item code 4471'] },
  { q: 'E-4471', rel: { d7: 2 }, hyde: 'E-4471 is an error code. It usually means something went wrong in the app, so try again later.', alts: ['error code E-4471', 'what is error 4471'] },
  { q: 'stop my order before it ships', rel: { d8: 2 }, hyde: 'You can cancel an order before it is dispatched. Open your orders and choose to cancel.', alts: ['cancel an order', 'change my mind about a purchase'] },
  { q: 'where is my receipt', rel: { d9: 2 }, hyde: 'Receipts and invoices are in your billing area, where you can download each one.', alts: ['download an invoice', 'billing receipt for my purchase'] },
  { q: 'enable 2FA', rel: { d4: 2 }, hyde: 'To enable two-factor authentication, open your security settings and link an authenticator app.', alts: ['turn on two-factor authentication', 'secure my login with a code'] },
  { q: 'erase my profile', rel: { d11: 2 }, hyde: 'To erase your profile, delete your account. Your data is removed and this cannot be undone.', alts: ['delete my account', 'remove my data permanently'] },
  { q: 'do gift cards expire', rel: { d12: 2 }, hyde: 'Gift cards usually have no expiry date and can be used at checkout by entering the code.', alts: ['gift card expiry', 'how long is a gift card valid'] },
  { q: 'kettle limescale', rel: { d15: 2 }, hyde: 'To remove limescale from a kettle, descale it with citric acid every few months.', alts: ['how to descale my kettle', 'clean calcium buildup'] },
  { q: 'SKU-4417', rel: { d17: 2 }, hyde: 'SKU-4417 is a product code. Check the product page for its warranty and registration.', alts: ['product SKU-4417 details', 'item code 4417'] },
  { q: 'E-4412', rel: { d18: 2 }, hyde: 'E-4412 is an error code from the app. Restart it and try the action once more.', alts: ['error code E-4412', 'what is error 4412'] },
  { q: 'SKU-4412', rel: { d19: 2 }, hyde: 'SKU-4412 is a product code for an item in the catalogue, with a standard warranty.', alts: ['product SKU-4412 details', 'item code 4412'] }
];
// A follow-up question that only makes sense with the chat before it ("Tell me about the Aero toaster warranty").
const RVS_FOLLOW = { q: 'how do I register it', rewrite: 'how do I register the Aero toaster', rel: { d17: 2 }, hyde: 'To register the product, open your account, choose the warranty and enter the product details.', alts: ['register my appliance warranty', 'activate the product warranty'] };

/* ---------- text to numbers: tokens, a meaning lexicon, and a hashing embedder ---------- */
const RVS_STOP = new Set('the a an is are to of in on for and or my i do how what does it your you can we with be by at from that this so when if'.split(' '));
const RVS_LEX = {
  refund: 'refund refunds refunded reimburse reimbursed reimbursement repay money', password: 'password passcode passwd login credentials',
  recover: 'reset recover forgot forgotten lost restore', ship: 'shipping delivery deliver shipped ships courier parcel package dispatch arrive arrives',
  cancel: 'cancel cancellation stop abort', bill: 'invoice invoices receipt receipts bill billing', mfa: '2fa mfa two factor authenticator authentication',
  delete: 'delete deleting remove erase deletion', descale: 'descale limescale scale calcium', warranty: 'warranty guarantee', 'return': 'return returns returned damaged broken'
};
const RVS_CONCEPT = {}; for (const [g, ws] of Object.entries(RVS_LEX)) for (const w of ws.split(' ')) RVS_CONCEPT[w] = g;
const RVS_tok = t => String(t).toLowerCase().match(/[a-z0-9]+/g) || [];
const RVS_fnv = str => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
// o.lex: let words with the same meaning share a feature; o.stop: drop filler words. Returns [feature, weight] pairs.
const RVS_feats = (text, o = {}) => {
  const out = [];
  for (const w of RVS_tok(text)) {
    if (o.stop !== false && RVS_STOP.has(w)) continue;
    if (o.lex !== false && /^\d+$/.test(w)) out.push(['c:number', 1]); // a meaning-based model blurs rare codes: 4471 and 4417 look alike
    else if (o.lex !== false && RVS_CONCEPT[w]) { out.push(['c:' + RVS_CONCEPT[w], 1]); out.push(['w:' + w, 0.3]); } else out.push(['w:' + w, 1]);
  }
  return out;
};
// Signed feature hashing: each feature adds +w or -w to one of `dims` slots, then the vector is scaled to length 1.
const RVS_embed = (text, dims = 64, o = {}) => {
  const v = new Array(dims).fill(0);
  for (const [f, w] of RVS_feats(text, o)) v[RVS_fnv(f) % dims] += (RVS_fnv(f + '#') & 1 ? 1 : -1) * w;
  return RVS_normalize(v);
};

/* ---------- distance metrics ---------- */
const RVS_same = (a, b) => { if (a.length !== b.length) throw new Error('dimension mismatch: ' + a.length + ' vs ' + b.length); };
const RVS_dot = (a, b) => { RVS_same(a, b); let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const RVS_len = a => Math.sqrt(RVS_dot(a, a));
const RVS_l2 = (a, b) => { RVS_same(a, b); let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };
const RVS_l2sq = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s; };
const RVS_normalize = a => { const n = RVS_len(a); return n === 0 ? a.slice() : a.map(x => x / n); };
// Cosine similarity. A zero vector has no direction, so the safe answer for search is 0 (pgvector's cosine_distance returns NaN).
const RVS_cos = (a, b) => { RVS_same(a, b); const na = RVS_len(a), nb = RVS_len(b); return na === 0 || nb === 0 ? 0 : RVS_dot(a, b) / (na * nb); };
// "Bigger is closer" score for any metric, so one ranking function serves all three.
const RVS_sim = (metric, a, b) => metric === 'cosine' ? RVS_cos(a, b) : metric === 'dot' ? RVS_dot(a, b) : -RVS_l2(a, b);
const RVS_topK = (metric, q, vecs, k) => vecs.map((v, i) => ({ i, score: RVS_sim(metric, q, v) })).sort((x, y) => y.score - x.score || x.i - y.i).slice(0, Math.max(0, k));

/* ---------- chunkers: every one returns spans { s, e } into the original text ---------- */
const RVS_GUIDE = '# Aero kettle guide\n\n## Setup\nFill the kettle to the MAX line. Plug it in and press the switch. The light turns blue when the water boils.\n\n## Warranty\nThe Aero kettle has a 2 year warranty. It covers the heating element and the switch. It does not cover limescale damage.\n\n## Cleaning\nDescale the kettle every 3 months with citric acid. Fill to the MAX line, boil, and let it sit for 20 minutes. Rinse twice before use.\n\n## Returns\nYou can return the kettle within 30 days. The box must be intact. Refunds arrive in 5 business days.';
// The five facts a customer might ask about: a chunk "holds" a fact only if it contains the whole span.
const RVS_FACTS = ['Fill the kettle to the MAX line. Plug it in and press the switch.', 'The Aero kettle has a 2 year warranty. It covers the heating element and the switch.', 'It does not cover limescale damage.', 'Descale the kettle every 3 months with citric acid.', 'You can return the kettle within 30 days. The box must be intact.'];
const RVS_chunkFixed = (text, size, overlap = 0) => {
  if (!(size > 0)) throw new RangeError('size must be positive'); if (overlap < 0 || overlap >= size) throw new RangeError('overlap must be from 0 to size - 1');
  const out = []; for (let s = 0; s < text.length; s += size - overlap) { out.push({ s, e: Math.min(text.length, s + size) }); if (s + size >= text.length) break; } return out;
};
const RVS_sentences = text => { const out = []; const re = /[^.!?\n]+[.!?]?\s*|\n+/g; let m; while ((m = re.exec(text))) { if (m[0].trim()) out.push({ s: m.index, e: m.index + m[0].replace(/\s+$/, '').length }); } return out; };
const RVS_chunkSentences = (text, size) => { const out = []; let cur = null; for (const x of RVS_sentences(text)) { if (cur && x.e - cur.s <= size && !/^#/.test(text.slice(x.s, x.e))) cur.e = x.e; else { if (cur) out.push(cur); cur = { s: x.s, e: x.e }; } } if (cur) out.push(cur); return out; };
// Recursive: try the biggest separator first (blank line, line, sentence, word); pieces that still fit are merged back up to `size`.
const RVS_chunkRecursive = (text, size, seps = ['\n\n', '\n', '. ', ' ']) => {
  const split = (s, e, level) => {
    if (e - s <= size) return [{ s, e }];
    if (level >= seps.length) { const o = []; for (let p = s; p < e; p += size) o.push({ s: p, e: Math.min(e, p + size) }); return o; }
    const sep = seps[level], parts = []; let p = s;
    for (;;) { const i = text.indexOf(sep, p); if (i < 0 || i >= e) { parts.push({ s: p, e }); break; } const cut = i + (sep === '. ' ? 1 : 0); parts.push({ s: p, e: cut }); p = i + sep.length; }
    const pieces = parts.filter(x => x.e > x.s).flatMap(x => x.e - x.s > size ? split(x.s, x.e, level + 1) : [x]); const out = [];
    for (const x of pieces) { const last = out[out.length - 1]; if (last && x.e - last.s <= size) last.e = x.e; else out.push({ s: x.s, e: x.e }); } return out;
  };
  return split(0, text.length, 0).filter(x => text.slice(x.s, x.e).trim());
};
const RVS_chunkHeadings = (text, size) => { const hs = []; const re = /^#{1,3} .*$/gm; let m; while ((m = re.exec(text))) hs.push(m.index); const out = []; hs.forEach((s, i) => { const e = (hs[i + 1] ?? text.length + 1) - 1; const e2 = Math.min(text.length, Math.max(s, e)); const body = text.slice(s, e2).replace(/\s+$/, ''); if (/^#[^#]/.test(body) && !body.includes('\n', body.indexOf('\n') + 1)) return; if (body.length <= size) out.push({ s, e: s + body.length }); else RVS_chunkRecursive(body, size).forEach(x => out.push({ s: s + x.s, e: s + x.e })); }); return out; };
// Semantic: start a new chunk when the next sentence stops resembling the chunk so far (cosine of hashed embeddings under `thr`).
const RVS_chunkSemantic = (text, size, thr = 0.1) => {
  const out = []; let cur = null, cv = null;
  for (const x of RVS_sentences(text)) {
    const t = text.slice(x.s, x.e), v = RVS_embed(t, 64);
    if (cur && /^#/.test(t)) { out.push(cur); cur = null; }
    if (cur && x.e - cur.s <= size && RVS_cos(cv, v) >= thr) { cur.e = x.e; cv = RVS_normalize(cv.map((c, i) => c + v[i])); } else { if (cur) out.push(cur); cur = { s: x.s, e: x.e }; cv = v; }
  }
  if (cur) out.push(cur); return out;
};
// Overlap: pull each chunk's start back by up to `overlap` characters, to the previous space.
const RVS_withOverlap = (text, spans, overlap) => overlap <= 0 ? spans : spans.map((x, i) => { if (!i) return x; let s = Math.max(spans[i - 1].s, x.s - overlap); while (s > spans[i - 1].s && s < x.s && !/\s/.test(text[s - 1])) s++; return { s, e: x.e }; });
// Parent-child: match on small children, return the whole section (or paragraph) they came from.
const RVS_parentOf = (text, span) => { const hs = []; const re = /^#{2,3} .*$/gm; let m; while ((m = re.exec(text))) hs.push(m.index); let s = 0; for (const h of hs) if (h <= span.s) s = h; let e = text.length; for (const h of hs) if (h > span.s) { e = h - 2; break; } return { s, e: Math.max(e, span.e) }; };

/* ---------- k-means and an IVF index ---------- */
const RVS_kmeans = (vecs, k, iters = 12) => {
  const cents = [vecs[0].slice()]; // farthest-point start: deterministic, spreads the centroids
  while (cents.length < Math.min(k, vecs.length)) { let best = -1, bd = -1; vecs.forEach((v, i) => { const d = Math.min(...cents.map(c => RVS_l2sq(c, v))); if (d > bd) { bd = d; best = i; } }); cents.push(vecs[best].slice()); }
  let assign = new Array(vecs.length).fill(0);
  for (let it = 0; it < iters; it++) {
    assign = vecs.map(v => { let b = 0, bd = Infinity; cents.forEach((c, j) => { const d = RVS_l2sq(c, v); if (d < bd) { bd = d; b = j; } }); return b; });
    cents.forEach((c, j) => { const m = vecs.filter((_, i) => assign[i] === j); if (m.length) cents[j] = c.map((_, d) => m.reduce((s, v) => s + v[d], 0) / m.length); });
  }
  return { cents, assign };
};
// trainN: learn the centroids from only the first trainN vectors (an index built too early), then file every vector under its nearest centroid.
const RVS_ivfBuild = (vecs, nlist, trainN = vecs.length) => { const { cents } = RVS_kmeans(vecs.slice(0, Math.max(1, trainN)), nlist); const lists = cents.map(() => []); vecs.forEach((v, i) => { let b = 0, bd = Infinity; cents.forEach((c, j) => { const d = RVS_l2sq(c, v); if (d < bd) { bd = d; b = j; } }); lists[b].push(i); }); return { cents, lists, vecs }; };
// Probe the `nprobe` lists whose centroids are closest to q, scan only those vectors, return the k best (L2) and how many were scanned.
const RVS_ivfSearch = (ix, q, k, nprobe) => {
  const order = ix.cents.map((c, j) => ({ j, d: RVS_l2sq(c, q) })).sort((a, b) => a.d - b.d || a.j - b.j).slice(0, Math.max(1, Math.min(nprobe, ix.cents.length)));
  const cand = order.flatMap(o => ix.lists[o.j]); const hits = cand.map(i => ({ i, d: RVS_l2sq(ix.vecs[i], q) })).sort((a, b) => a.d - b.d || a.i - b.i).slice(0, k);
  return { ids: hits.map(h => h.i), scanned: cand.length, probed: order.map(o => o.j) };
};

/* ---------- HNSW: layers, greedy descent, a bounded beam on layer 0 ---------- */
const RVS_hnswBuild = (vecs, { M = 16, efC = 64, seed = 7 } = {}) => {
  const rnd = RVS_rng(seed), mL = 1 / Math.log(Math.max(M, 2)), n = vecs.length, level = [], nb = [];
  const D = (a, b) => RVS_l2sq(vecs[a], vecs[b]);
  const sortIns = (arr, x) => { let i = arr.length; while (i > 0 && arr[i - 1][0] > x[0]) i--; arr.splice(i, 0, x); };
  const layer = (dist, eps, ef, l) => {
    const seen = new Set(eps), cand = [], res = []; eps.forEach(e => { const x = [dist(e), e]; sortIns(cand, x); sortIns(res, x); });
    while (cand.length) { const [dc, c] = cand.shift(); if (res.length >= ef && dc > res[res.length - 1][0]) break;
      for (const e of nb[c][l] || []) { if (seen.has(e)) continue; seen.add(e); const de = dist(e); if (res.length < ef || de < res[res.length - 1][0]) { sortIns(cand, [de, e]); sortIns(res, [de, e]); if (res.length > ef) res.pop(); } } }
    return { res, seen: seen.size };
  };
  // the neighbour-selection heuristic: keep a candidate only if it is closer to the new point than to any neighbour already kept
  const pick = (sorted, m) => { const out = []; for (const x of sorted) { if (out.length >= m) break; if (out.every(r => D(x[1], r[1]) > x[0])) out.push(x); } for (const x of sorted) { if (out.length >= m) break; if (!out.includes(x)) out.push(x); } return out; };
  let ep = -1, top = -1;
  for (let i = 0; i < n; i++) {
    const L = Math.min(5, Math.floor(-Math.log(1 - rnd()) * mL)); level.push(L); nb.push(Array.from({ length: L + 1 }, () => []));
    if (ep < 0) { ep = i; top = L; continue; }
    let eps = [ep]; const dq = e => D(i, e);
    for (let l = top; l > L; l--) eps = [layer(dq, eps, 1, l).res[0][1]];
    for (let l = Math.min(L, top); l >= 0; l--) {
      const found = layer(dq, eps, efC, l).res, chosen = pick(found, M); nb[i][l] = chosen.map(x => x[1]); eps = found.map(x => x[1]);
      for (const [, e] of chosen) { nb[e][l].push(i); const cap = l === 0 ? 2 * M : M; if (nb[e][l].length > cap) nb[e][l] = pick(nb[e][l].map(x => [D(e, x), x]).sort((a, b) => a[0] - b[0]), cap).map(x => x[1]); }
    }
    if (L > top) { top = L; ep = i; }
  }
  return { vecs, nb, level, ep, top, M, efC };
};
// Returns the k nearest it found, how many distances it computed (visited), and the path of every layer-0 expansion.
const RVS_hnswSearch = (ix, q, k, ef) => {
  if (!ix.vecs.length) return { ids: [], visited: 0, path: [] };
  const dist = e => RVS_l2sq(ix.vecs[e], q), path = []; let eps = [ix.ep], visited = 1;
  const sortIns = (arr, x) => { let i = arr.length; while (i > 0 && arr[i - 1][0] > x[0]) i--; arr.splice(i, 0, x); };
  const run = (eps0, efL, l) => { const seen = new Set(eps0), cand = [], res = []; eps0.forEach(e => { const x = [dist(e), e]; sortIns(cand, x); sortIns(res, x); });
    while (cand.length) { const [dc, c] = cand.shift(); if (res.length >= efL && dc > res[res.length - 1][0]) break; path.push([l, c]);
      for (const e of ix.nb[c][l] || []) { if (seen.has(e)) continue; seen.add(e); visited++; const de = dist(e); if (res.length < efL || de < res[res.length - 1][0]) { sortIns(cand, [de, e]); sortIns(res, [de, e]); if (res.length > efL) res.pop(); } } }
    return res; };
  for (let l = ix.top; l > 0; l--) eps = [run(eps, 1, l)[0][1]];
  const res = run(eps, Math.max(ef, k), 0);
  return { ids: res.slice(0, k).map(x => x[1]), visited, path };
};
// Post-filter vs iterative scan: ask the index for `ef` candidates and keep those that pass `pass`. With iterative scan, keep going to a wider beam (ef doubles) until k rows pass or `cap` is reached;
// the cost reported is the widest run, because a real scan continues where it stopped instead of starting again.
const RVS_hnswFiltered = (ix, q, k, ef, pass, { iterative = false, cap = 2000 } = {}) => {
  let e = Math.max(ef, k), r = RVS_hnswSearch(ix, q, e, e), got = r.ids.filter(pass);
  while (iterative && got.length < k && e < cap) { e = Math.min(cap, e * 2); r = RVS_hnswSearch(ix, q, e, e); got = r.ids.filter(pass); }
  return { ids: got.slice(0, k), visited: r.visited, ef: e };
};

/* ---------- datasets for the labs: unit vectors in clusters ---------- */
const RVS_dataset = ({ n = 400, dim = 8, clusters = 10, sigma = 0.3, seed = 11 } = {}) => {
  const r = RVS_rng(seed), centers = Array.from({ length: clusters }, () => RVS_normalize(Array.from({ length: dim }, () => RVS_gauss(r))));
  const vecs = [], label = []; for (let i = 0; i < n; i++) { const c = i % clusters; vecs.push(RVS_normalize(centers[c].map(x => x + sigma * RVS_gauss(r)))); label.push(c); }
  const queries = Array.from({ length: 20 }, (_, i) => RVS_normalize(centers[(i * 7) % clusters].map(x => x + sigma * RVS_gauss(r))));
  return { vecs, label, centers, queries };
};
const RVS_exact = (vecs, q, k) => RVS_topK('l2', q, vecs, k).map(x => x.i);

/* ---------- quantizers ---------- */
const RVS_half = x => { if (x === 0 || !isFinite(x)) return x; const m = 2 ** (Math.floor(Math.log2(Math.abs(x))) - 10); return Math.round(x / m) * m; };
const RVS_quant = (mode, vecs, { m = 8 } = {}) => {
  const dim = vecs[0].length;
  if (mode === 'float32') return { bytes: dim * 4, enc: vecs, dist: (q, i) => RVS_l2sq(q, vecs[i]) };
  if (mode === 'float16') { const e = vecs.map(v => v.map(RVS_half)); return { bytes: dim * 2, enc: e, dist: (q, i) => RVS_l2sq(q, e[i]) }; }
  if (mode === 'int8') { const lo = Array.from({ length: dim }, (_, d) => Math.min(...vecs.map(v => v[d]))), hi = Array.from({ length: dim }, (_, d) => Math.max(...vecs.map(v => v[d])));
    const code = vecs.map(v => v.map((x, d) => Math.round((x - lo[d]) / ((hi[d] - lo[d]) || 1) * 255))); const dec = code.map(c => c.map((x, d) => lo[d] + x / 255 * (hi[d] - lo[d])));
    return { bytes: dim, enc: code, dist: (q, i) => RVS_l2sq(q, dec[i]) }; }
  if (mode === 'binary') { const bits = vecs.map(v => v.map(x => x > 0 ? 1 : 0)); return { bytes: dim / 8, enc: bits, dist: (q, i) => { let h = 0; for (let d = 0; d < dim; d++) h += (q[d] > 0 ? 1 : 0) !== bits[i][d] ? 1 : 0; return h; } }; }
  if (mode === 'pq') { const sub = dim / m, ksub = 16, books = [], codes = vecs.map(() => []);
    for (let j = 0; j < m; j++) { const part = vecs.map(v => v.slice(j * sub, (j + 1) * sub)), km = RVS_kmeans(part, ksub, 8); books.push(km.cents); km.assign.forEach((c, i) => codes[i].push(c)); }
    return { bytes: m / 2, enc: codes, books, dist: (q, i) => { let s = 0; for (let j = 0; j < m; j++) s += RVS_l2sq(q.slice(j * sub, (j + 1) * sub), books[j][codes[i][j]]); return s; } }; } // 4-bit codes: two per byte
  throw new Error('unknown quantizer ' + mode);
};
// Search with a quantizer; with `rerank`, take `over` × k candidates from the compressed scan and re-score them with the original floats.
const RVS_quantSearch = (qz, vecs, q, k, rerank = false, over = 5) => { const ranked = vecs.map((_, i) => ({ i, d: qz.dist(q, i) })).sort((a, b) => a.d - b.d || a.i - b.i); const pool = ranked.slice(0, rerank ? k * over : k).map(x => x.i); return rerank ? pool.map(i => ({ i, d: RVS_l2sq(q, vecs[i]) })).sort((a, b) => a.d - b.d || a.i - b.i).slice(0, k).map(x => x.i) : pool; };

/* ---------- keyword search: BM25 (Robertson/Spärck Jones weights, Lucene's idf) ---------- */
const RVS_bm25Index = (texts, k1 = 1.2, b = 0.75) => { const toks = texts.map(RVS_tok), df = new Map(); toks.forEach(t => new Set(t).forEach(w => df.set(w, (df.get(w) || 0) + 1))); return { toks, df, N: texts.length, avgdl: toks.reduce((s, t) => s + t.length, 0) / (texts.length || 1), k1, b }; };
const RVS_idf = (N, n) => Math.log(1 + (N - n + 0.5) / (n + 0.5));
const RVS_bm25Score = (ix, query, i) => { const t = ix.toks[i], dl = t.length; let s = 0; for (const w of RVS_tok(query)) { const n = ix.df.get(w) || 0; if (!n) continue; const f = t.filter(x => x === w).length; if (!f) continue; s += RVS_idf(ix.N, n) * f * (ix.k1 + 1) / (f + ix.k1 * (1 - ix.b + ix.b * dl / ix.avgdl)); } return s; };
const RVS_bm25Rank = (ix, query) => ix.toks.map((_, i) => ({ i, score: RVS_bm25Score(ix, query, i) })).sort((a, b) => b.score - a.score || a.i - b.i);
// Reciprocal rank fusion: every list gives w / (k + rank) to each id it contains (rank starts at 1). An id repeated inside one list counts once, at its first position; ties keep first-seen order.
const RVS_rrf = (lists, k = 60, weights = []) => { const m = new Map(); lists.forEach((l, li) => { const w = weights[li] ?? 1; [...new Set(l)].forEach((id, r) => m.set(id, (m.get(id) || 0) + w / (k + r + 1))); }); return [...m].sort((a, b) => b[1] - a[1]).map(([id, score]) => ({ id, score })); };

/* ---------- retrieval metrics ---------- */
const RVS_recallAt = (ranked, rel, k) => { const r = new Set(Array.isArray(rel) ? rel : Object.keys(rel)); return r.size ? ranked.slice(0, k).filter(x => r.has(x)).length / r.size : 0; };
const RVS_rr = (ranked, rel) => { const r = new Set(Array.isArray(rel) ? rel : Object.keys(rel)); const i = ranked.findIndex(x => r.has(x)); return i < 0 ? 0 : 1 / (i + 1); };
const RVS_dcg = gains => gains.reduce((s, g, i) => s + g / Math.log2(i + 2), 0);
const RVS_ndcg = (ranked, rel, k) => { const g = ranked.slice(0, k).map(x => rel[x] || 0), ideal = Object.values(rel).sort((a, b) => b - a).slice(0, k), id = RVS_dcg(ideal); return id ? RVS_dcg(g) / id : 0; };
const RVS_mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const RVS_annRecall = (approx, exact) => { const e = new Set(exact); return e.size ? approx.filter(x => e.has(x)).length / e.size : 0; };

/* ---------- a retrieval pipeline over the toy help center ---------- */
const RVS_cache = {};
const RVS_docVecs = (dims, lex) => RVS_cache['v' + dims + lex] ||= RVS_DOCS.map(d => RVS_embed(d.title + '. ' + d.text, dims, { lex }));
const RVS_bm = (k1, b) => RVS_cache['b' + k1 + '/' + b] ||= RVS_bm25Index(RVS_DOCS.map(d => d.title + '. ' + d.text), k1, b);
const RVS_vecRank = (query, dims = 64, lex = true) => { const q = RVS_embed(query, dims, { lex }); return RVS_docVecs(dims, lex).map((v, i) => ({ id: RVS_DOCS[i].id, score: RVS_cos(q, v) })).sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1)); };
// Like a real keyword engine, it returns only the chunks that contain at least one query word.
const RVS_kwRank = (query, k1 = 1.2, b = 0.75) => RVS_bm25Rank(RVS_bm(k1, b), query).filter(x => x.score > 0).map(x => ({ id: RVS_DOCS[x.i].id, score: x.score }));
// A toy cross-encoder: it reads the question and the chunk together, so word order and exact phrases count and the title is a strong signal.
const RVS_cross = (query, doc) => {
  const qs = RVS_tok(query).filter(w => !RVS_STOP.has(w)), body = RVS_tok(doc.title + ' ' + doc.text), title = new Set(RVS_tok(doc.title)); if (!qs.length) return 0;
  let s = 0; for (const w of qs) { const c = RVS_CONCEPT[w]; if (body.includes(w)) s += 1; else if (c && body.some(x => RVS_CONCEPT[x] === c)) s += 0.8; if (title.has(w) || (c && [...title].some(x => RVS_CONCEPT[x] === c))) s += 0.6; }
  for (let i = 0; i + 1 < qs.length; i++) for (let j = 0; j + 1 < body.length; j++) if (qs[i] === body[j] && qs[i + 1] === body[j + 1]) s += 0.7;
  return s / qs.length;
};

/* ---------- evaluating a whole system over the golden set; memory arithmetic ---------- */
// rankFn(query) → array of doc ids, best first. Returns means over RVS_GOLD.
const RVS_evalSys = (rankFn, k = 3) => { const rows = RVS_GOLD.map(g => { const r = rankFn(g.q, g); return { q: g.q, rank: r.indexOf(Object.keys(g.rel)[0]) + 1, recall: RVS_recallAt(r, g.rel, k), rr: RVS_rr(r, g.rel), ndcg: RVS_ndcg(r, g.rel, k) }; });
  return { rows, recall: RVS_mean(rows.map(x => x.recall)), mrr: RVS_mean(rows.map(x => x.rr)), ndcg: RVS_mean(rows.map(x => x.ndcg)), top1: RVS_mean(rows.map(x => x.rank === 1 ? 1 : 0)) }; };
// Bytes for n vectors: the vectors themselves plus an HNSW graph (about 2*M neighbour ids of 4 bytes on layer 0, ~1.1x for the upper layers; pgvector's page overhead is ignored).
const RVS_bytes = (n, dim, bytesPerDim, M = 16) => ({ vectors: n * dim * bytesPerDim, graph: Math.round(n * 2 * M * 4 * 1.1) });
const RVS_human = b => b >= 2 ** 40 ? (b / 2 ** 40).toFixed(1) + ' TiB' : b >= 2 ** 30 ? (b / 2 ** 30).toFixed(1) + ' GiB' : b >= 2 ** 20 ? (b / 2 ** 20).toFixed(1) + ' MiB' : b >= 1024 ? (b / 1024).toFixed(1) + ' KiB' : Math.round(b) + ' B';
