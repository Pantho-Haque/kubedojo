# Observability course and test report (December 2026)

## What was added

A new DevOps course, **Observability: Prometheus, PromQL and OpenTelemetry** (`/academy/observability`, `order: 10`, category `devops`): 4 modules, 13 lessons, 108 cards, 35 quiz cards (21 single choice, 6 multi, 4 fill-in, 4 ordering; every lesson has 2 or 3), 13 dictionary commands.

| Module | Lessons | Playground |
|---|---|---|
| 1. The three signals and the data model | `obs-signals` · `obs-model` · `obs-types` | pick the signal for a question and see its cost (controls); label combinations and cardinality (controls); `curl :8080/metrics`, `promtool check metrics` (terminal) |
| 2. Collecting data | `obs-scrape` · `obs-tsdb` | `cat`, `promtool check config`, `up` queries (terminal); disk, retention and the rate window (controls) |
| 3. PromQL | `obs-selectors` · `obs-rate` · `obs-aggregate` · `obs-histogram` | `promtool query instant/range` and the HTTP API, lookback (terminal); **write `rate()` with extrapolation and counter resets (code)**; error ratio, many-to-one error, `group_left` (terminal); **write `histogram_quantile` (code)** |
| 4. Operating it | `obs-alerts` · `obs-slo` · `obs-otel` · `obs-collector` | `promtool check rules`, `amtool config routes test`, silences (terminal); multiwindow burn rates (controls); **write `parseTraceparent` and `childTraceparent` (code)**; head vs tail sampling, split Collectors (controls) |

Plays by kind: terminal `obs-types`, `obs-scrape`, `obs-selectors`, `obs-aggregate`, `obs-alerts`; code `obs-rate`, `obs-histogram`, `obs-otel`; controls `obs-signals`, `obs-model`, `obs-tsdb`, `obs-slo`, `obs-collector`. Every play has 2 or 3 goals.

The lab is a **deterministic synthetic shop** (2026-01-01T00:00:00Z, 2 hours of history, 15 s steps, 65 series): three `api` instances and one `worker`. `api-3` dies 15 minutes before "now" (its series end and `up` drops to 0), `api-2` leaks memory, then its error rate and latency rise 30 minutes before "now", and the `emails` job counter resets 20 minutes ago. Everything is pure JavaScript with state in `s`, so it is cloneable for Undo.

What is simulated, in `content/academy/observability/`:

- `obsprom.js`: a PromQL engine (lexer, parser with Prometheus' type checks and `1:5: parse error` texts, evaluator). It ports `extrapolatedRate`, Kahan sums, `bucketQuantile`, `linearRegression`, the vector-matching errors, the Go heap that decides `topk` ties, and the info/warning annotations.
- `obscmd.js`: the lab shell with `curl` (exit codes, `-s`, `-d` decoding `+` as a space, `--data-urlencode`, `-G`, `-f`), the Prometheus HTTP API (`query`, `query_range`, `labels`, `label/<n>/values`, `series`, health), `promtool` (`query instant/range`, `check config/rules/metrics`) and `amtool` (`check-config`, `config routes show/test`, `silence add/query/expire`), plus `cat`, `ls`, `echo $?`, `head`, `grep`, `wc` and pipes.
- `obsfiles.js`: the files the labs read (a good `prometheus.yml`, four broken variants, `rules.yml` and four broken ones, `alertmanager.yml` and two broken ones, a bad `/metrics` file) and the text each target serves.

## Sources and versions

Researched on 2026-12-20 on prometheus.io, opentelemetry.io, the GitHub release pages and `--help`/real output of the tools, not from memory.

| Component | Version |
|---|---|
| Prometheus, promtool | 3.17.0 (released 10 December 2026) |
| Alertmanager, amtool | 0.35.1 |
| OpenTelemetry Collector (contrib) | 0.167.0 (core 1.73.0) |
| OpenTelemetry specification | 1.64.0, OTLP 1.12.0, semantic conventions 1.46.0 |
| W3C Trace Context | Level 1 |

Prometheus 3 behaviours the course teaches, each confirmed on the real binary: range selectors and the 5-minute lookback are **left-open** (a sample exactly 5 minutes old is excluded); a classic histogram's `le="1"` is stored as `le="1.0"` after a real scrape (shown with a live scrape in the vs-real script); a scrape with a blank Content-Type fails ("non-compliant scrape target sending blank Content-Type and no fallback_scrape_protocol specified"); `rate()` of a name that does not end in `_total`, `_sum`, `_count` or `_bucket` adds an info annotation; `sort()` in a range query adds a warning; the API prints vector samples with exponents (`1e+21`) but scalars in plain notation.

## Tests added

- `scripts/observability-commands.test.mjs` (24 tests, all passing; run with `node --test scripts/observability-commands.test.mjs`):
  - dictionary completeness via `checkCommands` (every command and flag in a goal solution or Try chip is explained, and in the lesson's cmds card);
  - card shape for every lesson: 2+ quiz cards, `whyNot` on each wrong option, a prediction on every figure, a "Common mistake" card, 3+ cheat rows, 2 or 3 goals, unique `obs-` lesson ids that do not clash with the generated index;
  - every goal of every play: none starts done, the solutions reach the goal in order, views and readouts print no `undefined` or `NaN`, state survives `structuredClone`; code plays reject the starter, a half-done and a throwing solution and accept the solved code;
  - every Try chip;
  - evaluator edge cases: about 40 parse errors with `line:col`, unknown functions, a range vector where an instant vector is expected, empty results, counter resets (`increase`, `resets`, extrapolation stopping at zero), staleness and the left-open lookback, `offset`/`@`/subquery alignment, one-to-one, `on`, `ignoring`, `group_left`, `group_right`, many-to-many and many-to-one errors, `topk` ties, warnings and infos, about 45 odd inputs that must never throw a raw JavaScript error;
  - the HTTP API's exact JSON and status codes, curl/promtool/amtool exit codes, `echo $?`, silences with a frozen clock, number formats, and the lab models (cardinality, TSDB capacity, burn rate, sampling).
- `scripts/observability-vs-real.mjs` (needs Docker): loads the same synthetic data into a real Prometheus with `promtool tsdb create-blocks-from openmetrics` and compares the lab with the real tools. Containers and temp files are removed at the end.
  - 363 queries at 4 evaluation times (every selector form, function, operator, aggregation, matching mode and error text), compared through the lab's own API layer;
  - 88 range queries, 24 API calls (error JSON, `labels`, `series`, time formats);
  - every command line of every terminal lab, replayed in order, against real `promtool` and real `amtool` (stdout, stderr and exit code separately), plus 98 extra command lines and all fixtures (config, rules and metrics errors, routes, flag errors, silences);
  - a live scrape of the lab's `/metrics` text by a real Prometheus (`le="1.0"`, `+Inf`, `scrape_samples_scraped`, blank Content-Type);
  - `otelcol-contrib validate` on the Collector config shown in the course, and on a bad pipeline that must be rejected.

## Bugs found and fixed

All in the lab's own code, found by the vs-real comparison and by the validator. None is in the engine.

| # | Where | Bug | Fix |
|---|---|---|---|
| 1 | `promtool check metrics` | The lint problems went to stdout. The real tool prints them to stderr (the `--extended` table stays on stdout) | problems to stderr, exit 3 as before |
| 2 | `amtool check-config` | Left out ` - global config`, which the real tool always prints; with no file name it reports a usage error, the real tool reads stdin | always printed; reads stdin; the empty-config error is "no route provided in config" |
| 3 | `promtool check config/rules` with a missing file | Printed `Checking x` and `FAILED: open x: no such file`. The real tool refuses the path before any output: `promtool: error: path 'x' does not exist, try --help` | same text and exit code |
| 4 | `promtool check rules` with no file | Failed. The real tool reads stdin and prints `SUCCESS: 0 rules found` | reads stdin |
| 5 | `promtool check rules`, `for` on a recording rule | Reported the position of the `for` value (6:14); the real tool reports the `record` value (4:17) | position fixed |
| 6 | promtool and amtool usage errors | `promtool check frob` said `unexpected "frob"`; amtool added `, try --help` (kingpin prints it for promtool only) | texts match, and `amtool config routes` without `--config.file` says "You have to specify one of --config.file or --alertmanager.url flags." |
| 7 | `amtool config routes test --verify.receivers` | Printed the mismatch warning on stderr; the real tool prints it on stdout | stdout, exit 1 |
| 8 | `amtool silence query/add/expire` | Listed silences in creation order (the real tool sorts by end time), accepted any `--alertmanager.url` (an unreachable one must fail with the Go dial error), and the 404 text for an unknown id was invented (real: `deleteSilence (status 422): {}`) | all three |
| 9 | `promtool query instant` | Printed the API's exponent string (`1e+21`); the real tool prints plain digits | formatted from the float |
| 10 | `promtool query range` | Required `--start`, `--end` and `--step`. The real defaults are end = now, start = end - 5m, step = 1s (also for `--step=0`); start not before end is `start time is not before end time`; a bad step is `time: invalid duration "zz"`; bad times are `error parsing start time: …` | defaults and all four texts |
| 11 | HTTP API | `time=yesterday` was worded `invalid time value for "time"`; the real text is `invalid time value for 'time': cannot parse …` on `/query` only, and `cannot parse "x" to a valid timestamp` on `/query_range` | per-endpoint wording |
| 12 | HTTP API | A scalar result was printed with exponents (`1e+21`); real Prometheus prints scalars in plain notation, vector samples with exponents | scalar uses plain format |
| 13 | PromQL range queries | `sort()` and `sort_desc()` gave no warning; real Prometheus adds "sort is ineffective for range queries since results are always ordered by labels (1:5)" | warning added |
| 14 | Number formatting | `-0` printed as `0` (the check for `'-0'` could never match, because `String(-0)` is `"0"`) | `Object.is` |
| 15 | Course content (validator) | `obs-selectors`, `obs-histogram` and `obs-collector` had no "Common mistake" card | three cards added |

Fixed earlier in the same work (the evaluator was brought to 0 unexpected differences): `:` inside brackets was lexed as an identifier; the column of an unexpected `)`; the `}` wording in label-matching errors; subquery parsing; instant results were wrongly re-sorted; `predict_linear` picked the wrong argument; `atan2`'s token description; the `up[1.5h]` message; the rate and histogram_quantile annotations; the Go heap order for `topk`/`bottomk`; the API's float format.

## Known simplifications (documented, not hidden)

1. No native histograms: the native-histogram functions return empty; the lesson says so and the lab data is classic only.
2. No stale markers: a dead target's series fades after the 5-minute lookback instead of disappearing at the next scrape.
3. Regular expressions use the JavaScript engine, not RE2.
4. The HTTP API is a subset (query, query_range, labels, label values, series, health); `promtool check metrics` is a subset of promlint (the rules the labs use); Alertmanager is simulated (silences only).
5. The clock is frozen at 2026-01-01T00:00:00Z. Commands without a time use it, and the vs-real script adds the same `--time` on the real side. amtool's default author is the OS user, so it is normalised.
6. Real Prometheus returns `histogram_quantile` groups and `count_values` rows in random order; the comparison sorts both sides. Rows of the `--extended` table with equal cardinality are also in map order in the real tool.
7. Go fuses `x*y+z` into one instruction on arm64, so `quantile()`, `stddev` and `histogram_quantile` differ from JavaScript in the 15th to 17th digit on Apple silicon. The vs-real script compares to 1e-9 relative and prints how many values differ in the last digits (479 numbers, 9 distinct queries, all of those three functions).

## Results

- `node --test scripts/observability-commands.test.mjs`: **24 tests, 24 pass**.
- `node scripts/observability-vs-real.mjs` (Prometheus 3.17.0, Alertmanager 0.35.1, otelcol-contrib 0.167.0, Docker on arm64): **1732 checks identical, 0 differences**, four runs in a row after the last fix (the two flaky results in earlier runs were `count_values` order, now handled).
- learn-studio validator on the course files: 13 lessons, 108 cards, **0 warnings**.
- `scripts/build-academy.mjs` filtered to the observability course: no problems. The full run currently stops on the postgres course (its `glossary.js` does not exist yet), which is not part of this work.
- `npm run lint`: no problems in the observability files (the one error in `scripts/postgres-vs-real.mjs` belongs to another course). `npm run typecheck`: passes.

## Browser tests

Run by the coordinator on 20 December 2026, against the production build in headless Chrome.

| Suite | Result |
|---|---|
| `e2e-course observability` (first run) | 579 checks, 25 failed, all false alarms |
| `e2e-course observability` (re-check of obs-histogram after the harness fix) | 51 checks, 0 failed |
| `e2e-edge` (whole app, now including the observability terminal and code lessons) | 4962 checks, 0 failed |
| `qa` | 238/239; the one failure is the known "[stress] mass delete … no ghosts" timing false alarm |

The 25 failures were correct text that the suite's "no undefined/NaN" check flagged: the histogram goal "Return NaN with no +Inf bucket" (that is what `histogram_quantile` returns) and amtool's real error `undefined receiver "nobody" used in route`. `scripts/e2e-course.mjs` now allows both. No course or engine bug was found.

## Engine issues and open questions

- No engine bug found. The studio validator reads the default of a select as `options[0]` when `value` is unset; the course sets `value` explicitly where that matters (the SLO select).
- No existing course has a lesson with two play cards, so each lesson here has one.
- `academy.test.mjs` course counts are off while the postgres, rag and observability courses are being added.
