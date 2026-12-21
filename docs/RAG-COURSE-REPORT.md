# RAG and vector search course and test report (December 2026)

## What was added

A new AI & ML course, **RAG and vector search** (`/academy/rag`, `content/academy/rag/`, order 6, category `ai`, studio engine): 4 modules, 13 lessons, 111 cards (110 plus one "Meet the commands" card), 39 quiz cards (21 mcq, 12 multi, 3 order, 3 fill), 24 glossary terms, 24 command entries.

It goes deeper than the basic RAG lessons in `ai-engineering` (toy embeddings, chunk size and overlap, a first pgvector terminal, the pipeline): it opens the index and measures it.

| Module | Lessons | Playground |
|---|---|---|
| 1. Vectors and meaning | Embeddings, models and dimensions · Distance metrics and a cosine function · Chunking | embedding controls; **code**: write `cosine()`; **code**: write `chunkFixed()` with overlap, chunk size and overlap controls |
| 2. Retrieval internals | Exact vs approximate and IVF · HNSW · Quantisation · Filtering and freshness | lists/probes controls with a real IVF index; a real HNSW build and search (M, ef_construction, ef_search, "distances computed"); float32/float16/int8/binary/PQ with rerank; filtered search with post-filter, iterative scan and filter-first |
| 3. The retrieval pipeline | Hybrid search (BM25 + vectors) · Reranking · Query rewriting, HyDE, multi-query | keyword weight and RRF `k`; **code**: write `rrf()`; cross-encoder rerank top-n; a follow-up question rewritten into a standalone one |
| 4. Evaluate, run and ship | Evaluating retrieval and answers · pgvector in psql · Production | golden set, recall@k, MRR, nDCG with a "drop the questions it gets wrong" break-it button; **code**: write `recallAtK()`; a **psql terminal** (extension, table, rows, three operators, EXPLAIN, HNSW and IVFFlat indexes, `SET hnsw.ef_search`, `\d`); a cost calculator and an "attack day" (prompt injection, ACL leak, hidden text) |

Lessons with a terminal play: `rag-pgvector`. Lessons with a code play: `rag-metrics` (cosine), `rag-chunking` (chunkFixed), `rag-hybrid` (rrf), `rag-eval` (recallAtK). The other 12 plays are controls plays; every play has 3 goals (do it, see the consequence, break it).

Every lab runs a real algorithm on deterministic data (`sim.js`): a hashing embedder with a small meaning lexicon, a 19-chunk toy help center and a 14-question golden set, k-means + IVF, a real HNSW build and greedy layered search with visited counts, quantisers, BM25, RRF with weights, recall/MRR/nDCG, a toy cross-encoder. Numbers quoted in the lessons are computed from those, not typed in.

## Sources and versions (checked December 2026)

| Source | What it settled |
|---|---|
| pgvector **1.0.0** (released 2026-12-08), README and CHANGELOG; 0.8.7 (2026-10-01), 0.8.6 (2026-07-29) | `hnsw.iterative_scan` default is now `strict_order` (it was `off`), `ivfflat.probes` default -1 scales with sqrt(lists); operators `<=> <-> <#> <+> <~> <%>`; opclasses; option ranges; NOTICE texts |
| Real server: `pgvector/pgvector:pg19-trixie` (PostgreSQL 19.0, extension 1.0.0) | every error, NOTICE, plan line, `\d` layout and setting range in the psql lab (see vs-real below) |
| Malkov and Yashunin, HNSW, arXiv 1603.09320 (IEEE TPAMI) | mL = 1/ln(M), Mmax0 = 2M, greedy layered search |
| Cormack, Clarke and Buettcher, SIGIR 2009 | RRF: 1-based ranks, k = 60 |
| Lucene / Elasticsearch BM25 defaults | k1 = 1.2, b = 0.75, idf = ln(1 + (N - n + 0.5) / (n + 0.5)) |
| Embedding model landscape (OpenAI text-embedding-3 with `dimensions`, Gemini, Cohere, Voyage, Qwen3-Embedding, BGE, MTEB) | named only as examples and marked volatile in the lessons: leaderboards disagree and change monthly |
| HyDE (Gao et al. 2022), "lost in the middle" (Liu et al. 2023) | query rewriting and context-order lessons |

The version and month are recorded at the top of `glossary.js` and `commands.js`.

## Tests added

| File | What it checks |
|---|---|
| `scripts/rag-commands.test.mjs` (19 tests) | dictionary complete and every lab command explained; unique `rag-` lesson ids and card shape; at least 2 quiz cards per lesson and a `whyNot` on every wrong option; every goal's solution runs in order and reaches its goal, no goal starts done, 2 to 3 goals per play; every Try chip matches a command; code plays reject the starter, half-done, throwing, empty and syntax-error code and accept the solutions; cosine/dot/L2 edge cases (zero vectors, dimension mismatch, ties, unnormalised vectors with dot product, k above the corpus, k = 0, empty corpus, duplicates); retrieval edge cases (empty query, no match, repeated ids, k = 0, no relevant ids); HNSW/IVF on empty, one-vector and tiny inputs; recall rises and cost rises with ef and with probes; quantisation sizes; documented baselines on the toy set (vector MRR 0.869, BM25 0.679, hybrid 0.929); psql lab edge cases; state survives `structuredClone` |
| same file, reference test | BM25 (three k1/b settings, 19 chunks, 19 queries), RRF (with weights, duplicates, empty lists), recall, MRR, nDCG (graded gains) and exact kNN (L2, cosine, dot) compared with `scripts/rag-reference.py`, an independent python stdlib implementation. Skipped, with a message, if python3 is missing |
| `scripts/rag-reference.py` | the independent reference. Reads JSON on stdin, writes JSON on stdout; no numpy |
| `scripts/rag-vs-real.mjs` | replays 139 lab lines (4 hand-written case lists plus every goal solution and Try chip of the terminal) in the lab and in a real pgvector server, compares the text, and runs every SQL block shown in a lesson (7 blocks) against the server. Starts the container if it is not running and removes it afterwards. Result: **139 lines, 0 unexpected differences, 7 of 7 snippets execute** |

Results on 2026-12-20: `node --test scripts/rag-commands.test.mjs` 19 of 19 pass; learn-studio validator on the full course (cards of the command kind stripped as the skill requires) 13 lessons, 0 warnings; `checkCommands` and the quiz bank build with no problems for the course; `npm run lint` has no problem in any rag file; `npm run typecheck` passes.

### Known simplifications of the psql lab (documented in `rag-vs-real.mjs`)

- EXPLAIN cost, rows and width numbers and the dash rule under table headers are masked; the lab plans only `ORDER BY embedding <op> const [LIMIT n]` on one table.
- One statement per line; multi-line input is not supported. Anything outside the grammar answers "this lab does not understand ...".
- Before the extension library is loaded in a real session, `hnsw.*` names are placeholders; the harness loads the library first, so that quirk is not compared.

## Bugs found and fixed

| # | Where | Bug | Fix |
|---|---|---|---|
| 1 | psql lab | Commands were registered with prefix regexes (`^create\s+extension`), and the engine passes the match `m` to `run`, so `m[0]` was only the first words and every goal failed in the validator | The command table now matches the whole line |
| 2 | psql lab, error context | `LINE 1:` excerpts were not cut like psql cuts long lines (60 columns, `...` markers, caret position) | Reproduced psql's algorithm; confirmed against the container |
| 3 | psql lab, vector literals | Missing DETAIL lines (`Vector contents must start with "[".`, `Junk after closing right brace.`), NaN/Infinity/out-of-range messages, `different vector dimensions 3 and 2` in operators | Texts copied from real pgvector |
| 4 | psql lab, EXPLAIN | Index Scan was only shown with a LIMIT; real Postgres also uses it without one | Fixed |
| 5 | Lab data | Toy corpus was too easy: every method scored 1.0 | Redesigned the golden set, added look-alike ID chunks (SKU-4417, E-4412, SKU-4412), BM25 returns only matching chunks, RRF dedupes and takes weights |
| 6 | `RVS_hnswSearch` | Threw on an empty index | Returns no ids |
| 7 | rag-ann, rag-hnsw controls | The first goal was satisfied by touching any control (the defaults already met it) | The defaults now start at probes 4 and ef_search 20, so the learner has to move the slider |
| 8 | Quiz, glossary, viz | Overflowing node text, captions over 140 characters, read bodies over 700 characters, a lesson declared at 14 minutes | Shortened or widened; lesson set to 12 minutes |
| 9 | `commands.js` | A trap text for `vector_cosine_ops` read as a question to itself | Rewritten |
| 10 | RRF unit test | Hand-written expectation was wrong (`r` outranks `q` mathematically) | Test case replaced |

## Engine observations (not fixed; outside the lane)

- The validator's dry run and the engine only evaluate goals after a user action, so a goal whose condition is already true in the starting state ticks on the first touch. The course avoids this by starting controls away from the goal; a check that `check(init())` is false is in the unit test, but `update()` is not run before it, as in the engine.
- Select controls default to `options[0]` unless `value` is given. The course sets `value` wherever the default differs.
- HNSW and IVF builds in the controls plays run on the main thread: 0.1 to 1.5 seconds on a laptop for the 2,000-vector case. Results are cached per setting. Code plays also run on the main thread.
- `scripts/academy.test.mjs` course counts, the README course count and the `e2e-edge.mjs` `extra` list (named in `.claude/skills/new-tutorial/SKILL.md`) were left alone because they are outside this course's folder. `node scripts/build-academy.mjs` currently fails only because `content/academy/postgres/glossary.js` does not exist yet (another course in progress), and generates nothing until that passes.

## Browser tests

Run by the coordinator on 20 December 2026, against the production build in headless Chrome.

| Suite | Result |
|---|---|
| `e2e-course rag` (first run) | 626 checks, 41 failed |
| `e2e-course rag` (re-check of rag-prod, rag-metrics, rag-eval and rag-pgvector after the fixes) | 213 checks, 0 failed |
| `e2e-edge` (whole app, now including the RAG terminal and code lessons) | 4962 checks, 0 failed |
| `qa` | 238/239; the one failure is the known "[stress] mass delete … no ghosts" timing false alarm |

| Where | Bug | Fix |
|---|---|---|
| `src/academy/studio/engine.js` | A `controls` play replaced `s.v` with the control defaults, dropping values `init()` set that have no control (`m` and `price` in the rag-prod sizing play), so the figure read "NaN B RAM" and "$NaN" | `s.v = { ...s.v, ...ctrlDefaults() }` keeps the init-only values |
| `scripts/e2e-course.mjs` | 40 false alarms on correct prose: "cosine distance is NaN", "returns 0 (not NaN)" | The NaN check skips NaN after "is", "not", "never", "of", "return(s)" and "gives" |
