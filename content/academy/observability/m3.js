// Module 3: PromQL. Selectors and time; rate and counter resets; aggregation and vector matching; histograms and histogram_quantile.
// Every top-level name starts with OB3_. Helpers from m1.js (OB1_) and the evaluator (OBS_) are reused.
const OB3_PROM = 'http://localhost:9090';

/* ---------- Lesson 6: selectors, instant and range vectors ---------- */
const OB3_selectors = {
  id: 'obs-selectors', title: 'Selectors, instant and range vectors, and time', mins: 12,
  goal: 'write selectors with matchers, tell instant from range vectors, and explain lookback, offset, @ and subqueries.',
  cards: [
    { t: 'read', h: 'What does `up{job="api"}` return, exactly?',
      body: 'PromQL is a query language over series. Its building block is the **selector**: a metric name and matchers in braces. `=` and `!=` compare exactly, `=~` and `!~` take a regular expression that must match the whole value.\n\nA selector gives you one of two shapes. An [[instant vector]] has one sample per series, the latest one at the evaluation time. A [[range vector]], written with a duration (`up{job="api"}[1m]`), has all the samples of each series in that window. Functions such as `rate()` need a range vector. Graphs and comparisons need an instant vector.\n\nA selector must contain at least one matcher that cannot match the empty string. `{job=~".*"}` is rejected.',
      points: ['`{job="api"}`, `{job!="api"}`, `{job=~"a.*"}`, `{job!~"a.*"}`', 'A missing label equals the empty string', 'Durations: ms s m h d w y, and 1h30m (longest first)', 'Comments start with #'] },
    { t: 'viz', h: 'Lookback: which sample does an instant query use?', body: 'The query time is "now" on the right. The window to its left is the lookback delta, 5 minutes by default.', size: [800, 300],
      nodes: {
        win: { x: 470, y: 110, label: 'lookback delta: 5 m', w: 440, h: 120, shape: 'group', kind: 'c' },
        s0: { x: 120, y: 150, label: '−6m', shape: 'circle', w: 56, kind: 'n', state: 'off' },
        s1: { x: 330, y: 150, label: '−4m', shape: 'circle', w: 56, kind: 'n', state: 'off' },
        s2: { x: 520, y: 150, label: '−1m', shape: 'circle', w: 56, kind: 'n', state: 'off' },
        now: { x: 710, y: 150, label: 'now', shape: 'circle', w: 56, kind: 'a' },
        res: { x: 400, y: 260, label: 'result', w: 220, kind: 'n', state: 'off' }
      },
      steps: [
        { cap: 'An instant query at "now" asks for the latest sample of each series at or before that time.', do: [['set', 's1', { state: 'ok' }], ['set', 's2', { state: 'ok' }], ['var', 'query', 'up']] },
        { cap: 'Only a sample newer than now minus 5 m counts. A sample exactly 5 m old is excluded in Prometheus 3 (the window is left-open).', do: [['set', 's2', { state: 'active' }], ['set', 'res', { state: 'ok', label: 'value of the −1m sample' }]] },
        { cap: 'A series whose last sample is 6 minutes old has nothing inside the window. It is absent, not zero.', do: [['set', 's2', { state: 'off' }], ['set', 's1', { state: 'off' }], ['set', 's0', { state: 'bad' }], ['set', 'res', { state: 'bad', label: 'series not returned' }]] },
        { cap: 'That is how a dead target\'s series fade out. (Real Prometheus also writes a stale marker at once; this lab\'s data has none.)', do: [['note', 's0', 'last sample']] },
        { cap: 'A range vector `up[5m]` returns every sample in (now − 5 m, now] for each series: a list, not one value.', do: [['set', 's1', { state: 'active' }], ['set', 's2', { state: 'active' }], ['set', 'res', { state: 'ok', label: '2 samples per series' }], ['var', 'query', 'up[5m]']] }
      ],
      predict: { at: 2, q: 'A series was last scraped 6 minutes ago. You run `up` now with the default 5-minute lookback. What do you get for that series?', options: ['Nothing: the series is absent', 'The old value, 1', '0', 'An error'], answer: 0, why: 'There is no sample inside the lookback window, so the series does not appear in the result at all. That is also why absent() exists.' } },
    { t: 'quiz', q: 'Which selector is rejected by Prometheus with "vector selector must contain at least one non-empty matcher"?',
      options: ['`{job=~".*"}`', '`up{job=~".*"}`', '`{job="api"}`', '`{__name__=~"up|scrape_.+"}`'], answer: 0,
      why: 'Without a metric name, at least one matcher must exclude the empty string. `.*` matches everything including "", so a selector made only of it would read every series.',
      whyNot: { 1: 'It has the metric name `up`, which is a non-empty matcher, so the selector is accepted.', 2: '`job="api"` cannot match an empty value, so it is a valid non-empty matcher.', 3: '`up|scrape_.+` cannot match the empty string (the branch `scrape_.+` needs characters, and `up` is a literal), so it is accepted.' } },
    { t: 'cmds', list: ['promtool query instant', 'promtool query range', 'curl'] },
    { t: 'play', kind: 'terminal', h: 'Try it: select, look at ranges, and see lookback',
      body: 'Query the lab Prometheus. The HTTP API takes the expression in `query=` and an optional `time=` (a Unix timestamp). The lab clock is 1767225600 (2026-01-01T00:00:00Z). The api-3 server died 15 minutes earlier, at 1767224700.',
      size: [800, 230], prompt: '$', welcome: OB1_WELCOME,
      init: OB1_init,
      cmds: OB1_cmds(),
      try: ["promtool query instant http://localhost:9090 'up{job=\"api\"}'", "promtool query instant http://localhost:9090 'http_requests_total{status=~\"5..\", instance=\"api-1:8080\"}'", "curl -s localhost:9090/api/v1/query --data-urlencode 'query=http_requests_total{instance=\"api-1:8080\",method=\"GET\",status=\"200\"}[1m]'", "curl -s localhost:9090/api/v1/query --data-urlencode 'query=process_resident_memory_bytes{instance=\"api-3:8080\"}'", "curl -s localhost:9090/api/v1/query --data-urlencode 'query=process_resident_memory_bytes{instance=\"api-3:8080\"}' --data-urlencode 'time=1767224800'", "promtool query instant http://localhost:9090 'up offset 1h'", "promtool query range --start=2026-01-01T00:00:00Z --end=2026-01-01T00:01:00Z --step=30s http://localhost:9090 'sum(up)'", "promtool query instant http://localhost:9090 '{job=~\".*\"}'"],
      view: s => {
        const range = OB1_sawLine(s, /\[1m\]/, /"values":\[\[/), gone = OB1_sawLine(s, /process_resident_memory_bytes\{instance="api-3:8080"\}'\s*$/, /"result":\[\]/), there = OB1_sawLine(s, /time=1767224800/, /"value":\[1767224800/);
        return { nodes: {
          q: { x: 110, y: 90, label: 'instant selector', sub: 'one value per series', w: 190, kind: 'a', state: OB1_ran(s, /query instant/) ? 'ok' : undefined },
          r: { x: 400, y: 90, label: 'range vector', sub: 'a list of samples', w: 190, kind: 'b', state: range ? 'ok' : 'off' },
          l: { x: 690, y: 90, label: 'lookback', sub: there && gone ? 'seen at both times' : 'api-3 fades after 5 m', w: 200, kind: 'c', state: there && gone ? 'ok' : 'off' }
        }, edges: [['q', 'r', { dash: !range }], ['r', 'l', { dash: !(there && gone) }]] };
      },
      goals: [
        { text: 'Select only the api job\'s `up` series and read their values', check: s => OB1_sawLine(s, /query instant.*up\{job="api"\}/, /api-1:8080.*=> 1/) , solve: ["promtool query instant http://localhost:9090 'up{job=\"api\"}'"] },
        { text: 'Ask for a range vector: the last minute of one counter, with 4 samples', check: s => OB1_sawLine(s, /\[1m\]/, /"values":\[\[\d+,"\d+"\],\[\d+,"\d+"\],\[\d+,"\d+"\],\[\d+,"\d+"\]\]/), solve: ["curl -s localhost:9090/api/v1/query --data-urlencode 'query=http_requests_total{instance=\"api-1:8080\",method=\"GET\",status=\"200\"}[1m]'"] },
        { text: 'See lookback at work: api-3\'s memory series is gone now, but present at time=1767224800', check: s => OB1_sawLine(s, /process_resident_memory_bytes\{instance="api-3:8080"\}'\s*$/, /"result":\[\]/) && OB1_sawLine(s, /time=1767224800/, /"value":\[1767224800/), solve: ["curl -s localhost:9090/api/v1/query --data-urlencode 'query=process_resident_memory_bytes{instance=\"api-3:8080\"}'", "curl -s localhost:9090/api/v1/query --data-urlencode 'query=process_resident_memory_bytes{instance=\"api-3:8080\"}' --data-urlencode 'time=1767224800'"] }
      ],
      hints: ['promtool query instant http://localhost:9090 \'up{job="api"}\' (quote the expression).', 'Put [1m] after the selector inside query=. A 15 s scrape interval means 4 samples in a minute.', 'Run the same selector twice: once with no time (now) and once with --data-urlencode time=1767224800.'],
      done: 'An instant query shows the newest sample inside the lookback window, so a dead target\'s series disappears a few minutes after its last scrape.' },
    { t: 'read', h: 'Moving through time: offset, @ and subqueries',
      body: '`offset 1h` evaluates a selector as it was an hour ago: `http_requests_total offset 1h`. `@ 1767222000` pins it to one moment. Both go right after the selector, and `[5m]` comes before them: `rate(x[5m] offset 1h)`.\n\nA **subquery** runs an instant expression at many steps and returns a range vector: `max_over_time(rate(x[5m])[30m:1m])` means "the highest 5-minute rate seen in the last 30 minutes, sampled every minute". The step after the colon is optional (it defaults to the evaluation interval).',
      code: '# a day ago\nhttp_requests_total offset 1d\n# pinned to a moment\nup @ 1767222000\n# rate now, over the same hour yesterday\nrate(http_requests_total[5m] offset 1d)\n# peak 5m rate in the last 30 minutes, every 1m\nmax_over_time(rate(http_requests_total[5m])[30m:1m])', lang: 'PromQL' },
    { t: 'quiz', q: 'You want the request rate as it was exactly one day ago. Which expression is valid PromQL?',
      options: ['`rate(http_requests_total[5m] offset 1d)`', '`rate(http_requests_total offset 1d [5m])`', '`rate(http_requests_total[5m]) offset 1d`', '`offset(rate(http_requests_total[5m]), 1d)`'], answer: 0,
      why: '`offset` is a modifier of a selector and must follow the selector, after the range: `x[5m] offset 1d`.',
      whyNot: { 1: 'Writing offset before the range is a parse error: "no offset modifiers allowed before range".', 2: 'offset cannot be applied to the result of a function. It only follows a selector or a subquery.', 3: 'There is no offset() function in PromQL. It is a keyword placed after a selector.' } },
    { t: 'quiz', kind: 'multi', q: 'Which of these are range vectors? Pick all that apply.',
      options: ['`up[5m]`', '`max_over_time(up[5m])`', '`rate(http_requests_total[1m])[10m:1m]`', '`up offset 5m`'], answer: [0, 2],
      why: '`up[5m]` is a range selector, and a subquery `[10m:1m]` also gives a range vector. The other two are instant vectors: a function over a range returns one value per series, and `offset` only shifts time.',
      whyNot: { 1: '`max_over_time` collapses the window to one value per series, so its result is an instant vector.', 3: '`offset 5m` moves the evaluation time but still returns one sample per series.' } },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `up{job=~"ap"}` returns nothing: a regex matcher is anchored, so it must match the whole value. `{job!="api"}` also matches series that have no `job` label at all, and a selector made only of matchers that accept the empty string, like `{job=~".*"}`, is rejected.\n\n**Best practice:** write the full value or `job=~"api.*"`, always give the metric name, and run the query without the matcher first to see which label values exist (`/api/v1/label/job/values`).',
      points: ['Regex matchers are anchored: `=~"ap"` matches only the value `ap`', '`!=` and `!~` also match series that lack the label', 'At least one matcher must not match the empty string', 'Use the labels API to see real values'] },
    { t: 'recap', points: ['A selector is a metric name plus matchers (`=`, `!=`, `=~`, `!~`); regexes match the whole value.', 'An [[instant vector]] has one sample per series; a [[range vector]] has a window of samples.', 'Instant queries use the newest sample inside the 5-minute lookback; older series are absent.', '`offset`, `@` and subqueries move or repeat evaluation through time.'],
      cheat: [['up{job="api"}', 'instant selector with a matcher'], ['http_requests_total[5m]', 'range vector: 5 minutes of samples'], ['x offset 1h', 'the value an hour ago'], ['max_over_time(f(x[5m])[30m:1m])', 'subquery']] }
  ]
};

/* ---------- Lesson 7: rate, counter resets and extrapolation (code) ---------- */
const OB3_RATE_CASES = {
  steady: { s: [[15000, 100], [30000, 130], [45000, 160], [60000, 190]], rs: 0, re: 60000 },
  reset: { s: [[15000, 1000], [30000, 1030], [45000, 5], [60000, 35]], rs: 0, re: 60000 },
  zero: { s: [[15000, 1], [30000, 3], [45000, 5], [60000, 7]], rs: 0, re: 60000 },
  far: { s: [[30000, 100], [45000, 115]], rs: 0, re: 60000 },
  one: { s: [[30000, 100]], rs: 0, re: 60000 },
  none: { s: [], rs: 0, re: 60000 }
};
function OB3_rateRun(s, name) { // what the learner's rate() returns for a named case, next to the real one
  const c = OB3_RATE_CASES[name], want = OBS_extrapolatedRate(c.s, c.rs, c.re, c.re - c.rs, true, true);
  let got; try { got = s.api && s.api.rate ? s.api.rate(c.s.map(p => p.slice()), c.rs, c.re) : undefined; } catch (e) { got = 'throws'; }
  const ok = want === null ? got === null : typeof got === 'number' && Math.abs(got - want) <= 1e-9 * Math.max(1, Math.abs(want));
  return { want, got, ok };
}
const OB3_rateOk = (s, names) => !s.err && names.every(n => OB3_rateRun(s, n).ok);
const OB3_RATE_SOLVED = `function rate(samples, rangeStart, rangeEnd) {
  if (samples.length < 2) return null;
  const first = samples[0], last = samples[samples.length - 1];
  let result = last[1] - first[1];
  for (let i = 1; i < samples.length; i++) if (samples[i][1] < samples[i - 1][1]) result += samples[i - 1][1];
  const sampled = (last[0] - first[0]) / 1000, avg = sampled / (samples.length - 1), threshold = avg * 1.1;
  let toStart = (first[0] - rangeStart) / 1000, toEnd = (rangeEnd - last[0]) / 1000;
  if (toStart >= threshold) toStart = avg / 2;
  if (result > 0 && first[1] >= 0) toStart = Math.min(toStart, sampled * (first[1] / result));
  if (toEnd >= threshold) toEnd = avg / 2;
  return result * ((sampled + toStart + toEnd) / sampled) / ((rangeEnd - rangeStart) / 1000);
}`;
const OB3_rate = {
  id: 'obs-rate', title: 'rate(): counters, resets and extrapolation', mins: 12,
  goal: 'compute a per-second rate from a counter the way Prometheus does, including resets and extrapolation.',
  cards: [
    { t: 'read', h: 'The counter says 57,600. Is that a lot?',
      body: 'A [[counter]] only tells you the total since the process started, and it resets to 0 on every restart. What you want is how fast it grows: **requests per second**.\n\n`rate(x[5m])` gives the per-second average over the last 5 minutes. `increase(x[5m])` is the same thing multiplied by 300 (the total increase in the window). `irate(x[5m])` uses only the last two samples, so it reacts fast but is jumpy: use it for graphs, not alerts.\n\nTwo details matter. If a sample is lower than the one before, Prometheus assumes a counter reset and adds the old value. And because samples rarely land exactly on the window edges, `rate` **extrapolates** to the edges, so results are slightly fractional.',
      points: ['Always take rate() first, then sum: `sum(rate(x[5m]))`', 'Never take rate() of a gauge (use deriv or delta)', 'The window must hold at least 2 samples: 4× the scrape interval is safe', 'irate() for graphs, rate() for alerts and recording rules'] },
    { t: 'viz', h: 'How rate() is computed', body: 'Four samples of a counter, 15 s apart, in a 60-second window. Values 100, 130, 160, 190.', size: [800, 330],
      nodes: {
        win: { x: 400, y: 130, label: 'window (0 s, 60 s]', w: 700, h: 140, shape: 'group', kind: 'c' },
        p1: { x: 140, y: 150, label: '100', shape: 'circle', w: 56, kind: 'a', state: 'off' },
        p2: { x: 290, y: 150, label: '130', shape: 'circle', w: 56, kind: 'a', state: 'off' },
        p3: { x: 440, y: 150, label: '160', shape: 'circle', w: 56, kind: 'a', state: 'off' },
        p4: { x: 590, y: 150, label: '190', shape: 'circle', w: 56, kind: 'a', state: 'off' },
        out: { x: 400, y: 285, label: 'rate', w: 240, kind: 'n', state: 'off' }
      },
      steps: [
        { cap: 'Samples at 15, 30, 45 and 60 s. The first sample is 15 s after the window start; the last sits on the end.', do: [['set', 'p1', { state: 'ok' }], ['set', 'p2', { state: 'ok' }], ['set', 'p3', { state: 'ok' }], ['set', 'p4', { state: 'ok' }]] },
        { cap: 'Raw increase = last − first = 190 − 100 = 90, over the 45 s the samples span.', do: [['set', 'out', { state: 'active', label: '90 over 45 s' }], ['var', 'increase', 90]] },
        { cap: 'The window is 60 s but the samples span 45 s. The gap to the start (15 s) is under 1.1 × the average spacing, so extrapolate to it.', do: [['note', 'p1', 'gap 15 s ≤ 16.5']] },
        { cap: 'Extrapolated increase = 90 × 60 / 45 = 120. Divided by the 60 s window: rate = 2 per second.', do: [['set', 'out', { state: 'ok', label: 'rate = 2 / s' }], ['var', 'rate', 2]] },
        { cap: 'Now the process restarts: the 3rd sample is 5, lower than 1030. Prometheus adds the old value back (a counter reset).', do: [['set', 'p1', { label: '1000' }], ['set', 'p2', { label: '1030' }], ['set', 'p3', { state: 'warn', label: '5' }], ['set', 'p4', { label: '35' }], ['note', 'p3', 'reset']] },
        { cap: 'Increase = (35 − 1000) + 1030 = 65: the drop is not counted as negative growth. This is why you rate() before you sum().', do: [['set', 'out', { label: 'increase 65' }], ['var', 'increase', 65]] }
      ],
      predict: { at: 3, q: 'Samples 100, 130, 160, 190 at 15, 30, 45 and 60 s in a window of (0, 60 s]. What is rate()?', options: ['2 per second', '1.5 per second', '3 per second', '90 per second'], answer: 0, why: 'The raw increase is 90 over the 45 s the samples span. Extrapolated to the full 60 s window it is 120, and 120 / 60 s = 2 per second.' } },
    { t: 'quiz', q: 'A counter has samples 1000, 1030, 5, 35 (the process restarted before the third). With a counter-reset adjustment, what is the total increase across the four samples?',
      options: ['65', '−965', '35', '0'], answer: 0,
      why: 'Prometheus treats a drop as a reset to zero and adds the previous value: (35 − 1000) + 1030 = 65. That is 30 before the restart and 30 after, plus the 5 the new process counted straight away.',
      whyNot: { 1: 'This is last minus first with no reset handling. rate() and increase() never return a negative number for a counter.', 2: 'This ignores everything before the restart. The increase before the restart (30) also counts.', 3: 'The counter did grow, both before and after the restart. Nothing cancels out.' } },
    { t: 'play', kind: 'code', h: 'Write rate() with extrapolation',
      body: 'Write `rate(samples, rangeStart, rangeEnd)`. `samples` is `[[timeMs, value], …]` oldest first, and the window is `(rangeStart, rangeEnd]` in milliseconds. Return the per-second rate, or `null` if there are fewer than 2 samples. Press Run; each check uses real cases.',
      size: [800, 260],
      starter: '// samples: [[timeMs, value], ...] oldest first. The window is (rangeStart, rangeEnd] in ms.\nfunction rate(samples, rangeStart, rangeEnd) {\n  // 1. fewer than 2 samples: return null\n  // 2. increase = last - first; add the previous value whenever a sample is lower than the one before (counter reset)\n  // 3. extrapolate to the window edges (see the steps above), then divide by the window length in seconds\n  return null;\n}\n\nconsole.log(rate([[15000, 100], [30000, 130], [45000, 160], [60000, 190]], 0, 60000));',
      expose: ['rate'],
      view: s => {
        const row = (name, label) => ({ ok: OB3_rateOk(s, [name]), label });
        const rows = [row('steady', 'steady counter: 2 / s'), row('none', 'no samples: null'), row('reset', 'counter reset'), row('zero', 'near zero'), row('far', 'far from the edge')], nodes = {};
        rows.forEach((r, i) => { nodes['t' + i] = { x: 120 + i * 140, y: 70, label: ['steady', 'empty', 'reset', 'zero', 'far'][i], w: 110, sub: r.ok ? 'passes' : 'fails', kind: r.ok ? 'c' : 'n', state: r.ok ? 'ok' : 'off' }; });
        nodes.fn = { x: 400, y: 190, label: 'rate(samples, start, end)', w: 270, shape: 'pill', kind: 'b', state: rows.every(r => r.ok) ? 'ok' : undefined };
        return { nodes, edges: rows.map((_, i) => ['fn', 't' + i, { dash: !rows[i].ok }]) };
      },
      goals: [
        { text: 'Return null with fewer than 2 samples, and 2 per second for the steady counter', check: s => OB3_rateOk(s, ['none', 'one', 'steady']), solve: [OB3_RATE_SOLVED] },
        { text: 'Handle a counter reset: add the previous value when a sample drops', check: s => OB3_rateOk(s, ['none', 'one', 'steady', 'reset']), solve: [OB3_RATE_SOLVED] },
        { text: 'Extrapolate like Prometheus: not below zero, and only half a gap when the first sample is far from the edge', check: s => OB3_rateOk(s, ['none', 'one', 'steady', 'reset', 'zero', 'far']), solve: [OB3_RATE_SOLVED] }
      ],
      hints: ['Fewer than 2 samples: return null. The raw increase is last[1] − first[1].', 'In a loop, when samples[i][1] < samples[i-1][1], add samples[i-1][1] to the increase. Then scale: increase × (sampled + toStart + toEnd) / sampled / windowSeconds.', 'If toStart or toEnd is at least 1.1 × the average spacing, use half the spacing instead. Also, toStart can be at most sampled × first value / increase (a counter cannot go below 0).'],
      done: 'That is the real algorithm behind rate(), increase() and delta(). The numbers are fractional because of extrapolation, so do not be surprised by 7.999999999999999 for a steady 8 per second.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `rate(x[1m])` with a 60 s scrape interval (one sample, no result), `irate` in an alert (one jittery pair of samples decides), or `rate(sum(x)[5m:])` hiding a reset: summing first mixes counters, so a reset in one instance looks like a dip in the total.\n\n**Best practice:** take `rate()` of each series first, then aggregate: `sum by (job)(rate(x[5m]))`. Use a window of at least four scrape intervals. Use `increase()` when you want a count ("how many in the last hour"), and remember it is also extrapolated, so it need not be a whole number.',
      points: ['rate = per second; increase = total in the window', 'delta() and deriv() are for gauges', 'resets() counts counter resets in a window', 'rate() of a name that does not end in _total gets an info note in Prometheus 3'] },
    { t: 'quiz', kind: 'fill', q: 'Complete the query for the number of requests per second over the last 5 minutes, summed across all series.', pre: 'sum(', post: '(http_requests_total[5m]))', answer: ['rate'], placeholder: 'function',
      why: 'rate() works on each series first, and sum() then adds the rates up. Taking rate(sum(...)) would be a parse error, and sum of the raw counters would hide resets.' },
    { t: 'recap', points: ['`rate()` is the per-second average of a [[counter]]; `increase()` is the total; `irate()` uses the last two samples.', 'A sample lower than its predecessor is a counter reset: Prometheus adds the old value back.', 'rate() extrapolates to the window edges, but never below zero, and only half a gap if the edge is far.', 'Take rate() first, then sum; make the window at least four scrape intervals.'],
      cheat: [['rate(x[5m])', 'per-second rate over 5 minutes'], ['increase(x[1h])', 'total growth in an hour'], ['irate(x[5m])', 'rate from the last two samples'], ['sum by (job)(rate(x[5m]))', 'rate first, then aggregate'], ['resets(x[1h])', 'how many counter resets']] }
  ]
};

/* ---------- Lesson 8: aggregation and vector matching ---------- */
const OB3_Q = q => "promtool query instant " + OB3_PROM + " '" + q + "'";
const OB3_RATIO = 'sum by (instance)(rate(http_requests_total{status=~"5.."}[5m])) / sum by (instance)(rate(http_requests_total[5m]))';
const OB3_SHARE = 'rate(http_requests_total[5m]) / on(instance) group_left sum by (instance)(rate(http_requests_total[5m]))';
const OB3_aggregate = {
  id: 'obs-aggregate', title: 'Aggregation and vector matching', mins: 12,
  goal: 'aggregate with by and without, divide two vectors with on, ignoring and group_left, and read the matching errors.',
  cards: [
    { t: 'read', h: 'Error ratio per server: how do you divide two sets of series?',
      body: 'A rate gives one series per label combination. To see the shop, you aggregate: `sum by (job)(rate(x[5m]))` keeps only `job`, and `sum without (instance)(…)` drops only `instance` and keeps the rest. The other aggregators are `avg`, `min`, `max`, `count`, `topk`, `quantile`, and more.\n\nTo divide errors by total, PromQL needs to know which series on the left pairs with which on the right. By default two series match when **all labels** are equal (except the metric name). `on(a, b)` matches only on those labels; `ignoring(c)` matches on all except `c`. One match per series is required.',
      points: ['`by (l)` keeps only l; `without (l)` removes only l', 'Arithmetic drops the metric name', 'Comparison without `bool` filters; with `bool` it returns 0 or 1', 'and / or / unless are set operators: match on labels, ignore values'] },
    { t: 'viz', h: 'Matching two vectors', body: 'Left: requests per instance and status. Right: the total per instance. One right-hand series matches many left-hand ones.', size: [800, 330],
      nodes: {
        l1: { x: 120, y: 60, label: 'api-1 · 200', sub: '8.0', w: 150, kind: 'a' },
        l2: { x: 120, y: 140, label: 'api-1 · 500', sub: '0.2', w: 150, kind: 'a' },
        l3: { x: 120, y: 220, label: 'api-2 · 200', sub: '10', w: 150, kind: 'a' },
        l4: { x: 120, y: 290, label: 'api-2 · 500', sub: '2', w: 150, kind: 'a' },
        r1: { x: 470, y: 100, label: 'api-1 total', sub: '8.2', w: 150, kind: 'b' },
        r2: { x: 470, y: 255, label: 'api-2 total', sub: '12', w: 150, kind: 'b' },
        out: { x: 700, y: 175, label: 'share', sub: 'result', w: 110, kind: 'c', state: 'off' }
      },
      edges: [],
      steps: [
        { cap: 'On the left four series (instance, status). On the right two series (instance only): the sums per instance.', do: [['var', 'op', 'left / right']] },
        { cap: 'A plain `/` pairs series with identical label sets. The left has `status`, the right has not, so nothing matches.', do: [['set', 'out', { state: 'bad', label: 'empty' }]] },
        { cap: '`/ on(instance)` matches on instance only. Now two left series claim the same right one: many-to-one.', do: [['link', 'l1', 'r1', { tone: 'warn' }], ['link', 'l2', 'r1', { tone: 'warn' }], ['link', 'l3', 'r2', { tone: 'warn' }], ['link', 'l4', 'r2', { tone: 'warn' }], ['set', 'out', { state: 'bad', label: 'error' }], ['var', 'error', 'many-to-one needs group_left']] },
        { cap: 'Prometheus refuses a guess. You say which side is the many side: `group_left` (left has more series).', do: [['set', 'out', { state: 'ok', label: 'api-1·200 = 0.98' }], ['var', 'error', 'none']] },
        { cap: 'The result keeps the left labels (instance, status), one value per left series: each status\'s share of its instance.', do: [['send', 'r1', 'out', '÷ 8.2', 'ok'], ['send', 'r2', 'out', '÷ 12', 'ok']] },
        { cap: '`group_left(team)` would also copy a `team` label from the right side. That is how you attach service_info.', do: [['note', 'r1', 'one side']] }
      ],
      predict: { at: 2, q: 'You write `rate(http_requests_total[5m]) / on(instance) sum by (instance)(rate(http_requests_total[5m]))`. Each instance has 4 series on the left and one on the right. What happens?', options: ['An error: many-to-one matching must be explicit', 'It works and divides each series by its instance total', 'It returns an empty result', 'It silently picks the first left series'], answer: 0, why: 'With on(instance), several left series share one match group. PromQL will not guess: you must add group_left (or group_right) to say which side has many.' } },
    { t: 'quiz', q: 'Which statement about `by` and `without` in a PromQL aggregation such as `sum by (job)(up)` is correct?',
      options: ['`by (job)` keeps only the job label, while `without (job)` keeps every label except job', '`by (job)` removes the job label', '`without (job)` keeps only the job label', '`by` and `without` produce the same result when the metric has one label'], answer: 0,
      why: '`by` lists labels to keep; `without` lists labels to remove. Both drop the metric name. They differ whenever other labels exist.',
      whyNot: { 1: 'That is `without`. `by (job)` is the keep-list: the result has only a job label.', 2: 'That is `by`. `without (job)` keeps all other labels and removes job.', 3: 'With a metric that has exactly one label they are inverses: `by (l)` keeps it and `without (l)` drops it, so the results differ.' } },
    { t: 'cmds', list: ['promtool query instant'] },
    { t: 'play', kind: 'terminal', h: 'Try it: error ratio, then a many-to-one match',
      body: 'Compute the error ratio per instance. Then divide each series by its instance total, see Prometheus refuse, and fix it with `group_left`. The lab clock is 2026-01-01T00:00:00Z.',
      size: [800, 230], prompt: '$', welcome: OB1_WELCOME,
      init: OB1_init,
      cmds: OB1_cmds(),
      try: [OB3_Q('sum by (job)(rate(http_requests_total[5m]))'), OB3_Q(OB3_RATIO), OB3_Q('rate(http_requests_total[5m]) / on(instance) sum by (instance)(rate(http_requests_total[5m]))'), OB3_Q(OB3_SHARE), OB3_Q('sum by (instance)(rate(http_requests_total[5m])) * on(instance) group_left(team, version) service_info'), OB3_Q('up + on(job) up')],
      view: s => {
        const ratio = OB1_sawLine(s, /status=~"5\.\."/, /instance="api-2:8080".*=> 0\.1/), err = OB1_saw(s, /many-to-one matching must be explicit/), fix = OB1_sawLine(s, /group_left/, /status="200"\}\s*=>/);
        return { nodes: {
          a: { x: 120, y: 90, label: 'errors per instance', w: 190, kind: 'a', state: ratio ? 'ok' : undefined },
          b: { x: 400, y: 90, label: 'match on(instance)', w: 190, sub: err ? 'many-to-one error' : fix ? 'group_left works' : 'not tried', kind: 'b', state: fix ? 'ok' : err ? 'bad' : 'off' },
          c: { x: 680, y: 90, label: 'share per series', w: 190, kind: 'c', state: fix ? 'ok' : 'off' }
        }, edges: [['a', 'b'], ['b', 'c', { dash: !fix }]] };
      },
      goals: [
        { text: 'Compute the error ratio per instance: errors divided by all requests', check: s => OB1_sawLine(s, /status=~"5\.\."/, /instance="api-2:8080".*=> 0\.1/), solve: [OB3_Q(OB3_RATIO)] },
        { text: 'Break it: divide each series by its instance total with on(instance) only, and read the error', check: s => OB1_saw(s, /many-to-one matching must be explicit \(group_left\/group_right\)/), solve: [OB3_Q('rate(http_requests_total[5m]) / on(instance) sum by (instance)(rate(http_requests_total[5m]))')] },
        { text: 'Fix it with group_left, so every series gets its share of the instance total', check: s => OB1_sawLine(s, /group_left/, /status="200"\}\s*=>/), solve: [OB3_Q(OB3_SHARE)] }
      ],
      hints: ['Both sides must be sum by (instance)(rate(…[5m])). The numerator has status=~"5.." inside the selector.', 'Use / on(instance) between the per-series rate and the per-instance sum, without group_left.', 'Put group_left right after on(instance): … / on(instance) group_left sum by (instance)(…).'],
      done: 'group_left means "the left side has many series per match". Without it, Prometheus errors instead of guessing, which is exactly what you want in an alert.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** adding `group_left` until the error disappears. If you guess the wrong side, or the "one" side really has duplicates, you get a different error (`found duplicate series for the match group … many-to-many matching not allowed`) or silently wrong numbers.\n\n**Best practice:** aggregate both sides to the same labels first (`sum by (instance)(…)` on each), so a plain `/` works. Use group_left only to attach labels from an info metric (`service_info`, always 1), and name the labels you want copied: `group_left(team, version)`.',
      points: ['`up + on(job) up` is many-to-many: an error', '`group_left` keeps the left labels; `group_right` the right', 'Info metrics (value 1) are joined with `* on(…) group_left(label)`', 'Set operators `and`, `or`, `unless` never error on duplicates'] },
    { t: 'quiz', q: 'You run `up + on(job) up`. The api job has three instances. What does Prometheus return?',
      options: ['An error: found duplicate series for the match group {job="api"} … many-to-many matching not allowed', 'Each instance doubled: values 2, 2, 0', 'A single series per job with the values summed', 'An empty result, because the labels differ'], answer: 0,
      why: 'on(job) makes every api series fall in the same match group, on both sides. A group with several series on each side is many-to-many, which PromQL never allows for arithmetic.',
      whyNot: { 1: 'That would need a one-to-one match on instance too, for example `up + up` with the default matching.', 2: 'Arithmetic does not aggregate. Use sum by (job)(up) if you want one value per job.', 3: 'The job labels are equal, so the series do match. The problem is that they match many-to-many.' } },
    { t: 'quiz', kind: 'order', q: 'Order the steps to get "5xx error ratio per instance" right.',
      items: ['Select the 5xx series and take rate() of each: rate(http_requests_total{status=~"5.."}[5m])', 'Aggregate it: sum by (instance)(…)', 'Do the same for all requests: sum by (instance)(rate(http_requests_total[5m]))', 'Divide the two vectors with /: the labels already match', 'Wrap it in a recording rule or alert threshold'],
      why: 'Rate each series first, aggregate both sides to the same labels, divide, and only then alert. Doing sum() before rate() hides counter resets.' },
    { t: 'recap', points: ['`sum by (l)` keeps l; `sum without (l)` removes l; the metric name is dropped.', 'Vectors pair by equal labels; `on(…)` and `ignoring(…)` change which labels count.', 'Many-to-one needs `group_left` (or `group_right`); many-to-many is always an error.', 'Aggregate both sides to the same labels first and the matching errors go away.'],
      cheat: [['sum by (job)(rate(x[5m]))', 'total rate per job'], ['a / on(l) group_left b', 'many-to-one division'], ['a * on(instance) group_left(team) info', 'copy a label from an info metric'], ['topk(3, sum by (route)(rate(x[5m])))', 'the 3 busiest routes']] }
  ]
};

/* ---------- Lesson 9: histograms and histogram_quantile (code) ---------- */
const OB3_HIST = {
  mid: [{ le: 0.05, count: 40 }, { le: 0.1, count: 70 }, { le: 0.25, count: 85 }, { le: 0.5, count: 97 }, { le: 1, count: 99 }, { le: Infinity, count: 100 }],
  top: [{ le: 0.1, count: 10 }, { le: 1, count: 20 }, { le: Infinity, count: 100 }],
  first: [{ le: 0.1, count: 50 }, { le: 0.5, count: 80 }, { le: Infinity, count: 100 }],
  noinf: [{ le: 0.1, count: 50 }, { le: 0.5, count: 80 }],
  empty: [{ le: 0.1, count: 0 }, { le: 0.5, count: 0 }, { le: Infinity, count: 0 }]
};
// The learner's quantile(q, buckets) against OBS_bucketQuantile on the same input. NaN === NaN counts as equal here.
function OB3_histRun(s, name, q) {
  const b = OB3_HIST[name], want = OBS_bucketQuantile(q, b.map(x => ({ ub: x.le, count: x.count })));
  let got; try { got = s.api && s.api.quantile ? s.api.quantile(q, b.map(x => ({ le: x.le, count: x.count }))) : undefined; } catch (e) { got = 'throws'; }
  const same = typeof got === 'number' && (Number.isNaN(want) ? Number.isNaN(got) : got === want || Math.abs(got - want) <= 1e-9 * Math.max(1, Math.abs(want)));
  return same;
}
const OB3_histOk = (s, list) => !s.err && list.every(([n, q]) => OB3_histRun(s, n, q));
const OB3_HIST_SOLVED = `function quantile(q, buckets) {
  if (Number.isNaN(q)) return NaN;
  if (q < 0) return -Infinity;
  if (q > 1) return Infinity;
  if (buckets.length < 2 || buckets[buckets.length - 1].le !== Infinity) return NaN;
  const total = buckets[buckets.length - 1].count;
  if (total === 0) return NaN;
  const rank = q * total;
  let i = 0;
  while (i < buckets.length - 1 && buckets[i].count < rank) i++;
  if (i === buckets.length - 1) return buckets[buckets.length - 2].le;
  if (i === 0 && buckets[0].le <= 0) return buckets[0].le;
  const start = i === 0 ? 0 : buckets[i - 1].le, before = i === 0 ? 0 : buckets[i - 1].count;
  return start + (buckets[i].le - start) * ((rank - before) / (buckets[i].count - before));
}`;
const OB3_histogram = {
  id: 'obs-histogram', title: 'Histograms and histogram_quantile', mins: 12,
  goal: 'estimate a percentile from histogram buckets, know its limits, and write the interpolation yourself.',
  cards: [
    { t: 'read', h: 'How do you get p99 latency out of a counter?',
      body: 'A [[histogram]] counts observations in cumulative buckets: `_bucket{le="0.5"}` is how many requests took 0.5 s **or less**. The last bucket, `le="+Inf"`, equals the total count. Because they are counters, you take `rate()` of them, add them across instances with `sum by (le)(…)`, and ask `histogram_quantile(0.99, …)`.\n\nThe answer is an **estimate**. Prometheus knows how many requests fell in each bucket, not where inside it, so it assumes they are spread evenly and interpolates. Narrow buckets near your target make it accurate.',
      points: ['`histogram_quantile(0.99, sum by (le)(rate(x_bucket[5m])))`', 'Keep `le` in the `by` list, or the quantile cannot be computed', 'Mean latency: `rate(x_sum[5m]) / rate(x_count[5m])`', 'A [[summary]]\'s quantiles cannot be averaged across instances'] },
    { t: 'viz', h: 'From buckets to a percentile', body: 'Cumulative counts of 100 requests. We want the 90th percentile (q = 0.9).', size: [800, 320],
      nodes: {
        b1: { x: 70, y: 80, label: '≤ 0.05', sub: '40', w: 100, kind: 'a' },
        b2: { x: 200, y: 80, label: '≤ 0.1', sub: '70', w: 100, kind: 'a' },
        b3: { x: 330, y: 80, label: '≤ 0.25', sub: '85', w: 100, kind: 'a' },
        b4: { x: 460, y: 80, label: '≤ 0.5', sub: '97', w: 100, kind: 'a' },
        b5: { x: 590, y: 80, label: '≤ 1', sub: '99', w: 100, kind: 'a' },
        b6: { x: 720, y: 80, label: '+Inf', sub: '100', w: 100, kind: 'b' },
        rank: { x: 200, y: 230, label: 'rank', sub: '', w: 150, kind: 'n', state: 'off' },
        est: { x: 500, y: 230, label: 'estimate', sub: '', w: 240, kind: 'n', state: 'off' }
      },
      steps: [
        { cap: 'Buckets are cumulative: 85 requests took ≤ 0.25 s, 97 took ≤ 0.5 s. The +Inf bucket is the total, 100.', do: [['set', 'b6', { state: 'ok' }]] },
        { cap: 'q = 0.9 means "the value 90% of requests stay under". The rank is 0.9 × 100 = 90 observations.', do: [['set', 'rank', { state: 'active', sub: '0.9 × 100 = 90' }]] },
        { cap: 'The first bucket whose cumulative count reaches 90 is ≤ 0.5 (97). So the answer lies between 0.25 and 0.5.', do: [['set', 'b3', { state: 'ok' }], ['set', 'b4', { state: 'active' }], ['note', 'b4', '97 ≥ 90']] },
        { cap: 'In that bucket 12 requests fall (97 − 85), and the rank sits 5 in (90 − 85). Interpolate: 0.25 + 0.25 × 5/12 = 0.354 s.', do: [['set', 'est', { state: 'ok', sub: '0.25 + 0.25 × 5/12', label: '≈ 0.354 s' }]] },
        { cap: 'The real 90th percentile could be anywhere from 0.25 to 0.5. The error is limited by the bucket width.', do: [['note', 'est', 'a bucket-wide error']] },
        { cap: 'If the rank falls in +Inf (say q = 0.999), Prometheus returns the top finite bound, 1 s, no matter how slow the tail is.', do: [['set', 'b6', { state: 'warn' }], ['set', 'rank', { sub: '0.999 × 100 = 99.9' }], ['set', 'est', { state: 'warn', label: 'returns 1 s' }]] }
      ],
      predict: { at: 3, q: 'Cumulative buckets: ≤0.25 → 85, ≤0.5 → 97, +Inf → 100. For q = 0.9, rank = 90 falls in the (0.25, 0.5] bucket. What does Prometheus estimate?', options: ['About 0.354 s', 'Exactly 0.5 s', 'Exactly 0.25 s', 'About 0.9 s'], answer: 0, why: 'It interpolates linearly: 0.25 + (0.5 − 0.25) × (90 − 85) / (97 − 85) = 0.354. It never reports the bucket edge unless the rank lands exactly on it.' } },
    { t: 'quiz', q: 'Your largest finite histogram bucket is `le="10"` seconds, and some requests take 40 s. You compute `histogram_quantile(0.999, …)` and see exactly 10. Why?',
      options: ['The rank falls in the +Inf bucket, so Prometheus returns the highest finite bound', 'The slowest request really took 10 s', 'histogram_quantile caps every result at 10', 'The le label is parsed as a string'], answer: 0,
      why: 'Past the last finite bucket Prometheus has no upper limit to interpolate towards, so it reports the top finite bound. Add buckets that cover your real tail (for example 30 and 60 s).',
      whyNot: { 1: 'The data shows requests up to 40 s. The 10 is a reporting limit, not a measurement.', 2: 'There is no cap in the function. The result depends on your bucket layout.', 3: 'le is parsed as a float. A malformed value is dropped with a warning, not turned into 10.' } },
    { t: 'play', kind: 'code', h: 'Write histogram_quantile',
      body: 'Write `quantile(q, buckets)`. `buckets` is `[{ le, count }, …]` sorted by `le`, counts cumulative, the last `le` is `Infinity`. Return the estimated value, using the rules from the steps above. Checks run real bucket sets.',
      size: [800, 260],
      starter: '// buckets: [{ le: 0.05, count: 40 }, ..., { le: Infinity, count: 100 }]; counts are cumulative\nfunction quantile(q, buckets) {\n  // 1. q < 0 gives -Infinity, q > 1 gives +Infinity, NaN gives NaN\n  // 2. no +Inf bucket, fewer than 2 buckets, or 0 observations: NaN\n  // 3. rank = q * total; find the first bucket with count >= rank\n  // 4. in +Inf: return the previous bucket\'s le; else interpolate inside the bucket\n  return NaN;\n}\n\nconsole.log(quantile(0.9, [{ le: 0.25, count: 85 }, { le: 0.5, count: 97 }, { le: Infinity, count: 100 }]));',
      expose: ['quantile'],
      view: s => {
        const t = (list, label, i) => { const ok = OB3_histOk(s, list); return [`t${i}`, { x: 130 + i * 190, y: 70, label, w: 150, sub: ok ? 'passes' : 'fails', kind: ok ? 'c' : 'n', state: ok ? 'ok' : 'off' }]; };
        const g = [t([['mid', 0.5], ['mid', 0.9], ['first', 0.25]], 'interpolate', 0), t([['top', 0.99], ['mid', 0.999]], 'in +Inf', 1), t([['noinf', 0.5], ['empty', 0.5], ['mid', -1], ['mid', 2], ['mid', NaN]], 'edge cases', 2)];
        const nodes = Object.fromEntries(g); nodes.fn = { x: 400, y: 190, label: 'quantile(q, buckets)', w: 250, shape: 'pill', kind: 'b' };
        return { nodes, edges: g.map(([id, n]) => ['fn', id, { dash: n.state !== 'ok' }]) };
      },
      goals: [
        { text: 'Interpolate inside a bucket: 0.9 of the 100 requests gives 0.354 (and 0.5 gives 0.0667)', check: s => OB3_histOk(s, [['mid', 0.5], ['mid', 0.9], ['first', 0.25]]), solve: [OB3_HIST_SOLVED] },
        { text: 'When the rank falls in the +Inf bucket, return the highest finite bound', check: s => OB3_histOk(s, [['mid', 0.5], ['mid', 0.9], ['first', 0.25], ['top', 0.99], ['mid', 0.999]]), solve: [OB3_HIST_SOLVED] },
        { text: 'Return NaN with no +Inf bucket or no observations, and ±Infinity for q outside 0..1', check: s => OB3_histOk(s, [['mid', 0.5], ['mid', 0.9], ['first', 0.25], ['top', 0.99], ['mid', 0.999], ['noinf', 0.5], ['empty', 0.5], ['mid', -1], ['mid', 2], ['mid', NaN]]), solve: [OB3_HIST_SOLVED] }
      ],
      hints: ['rank = q × the last bucket\'s count. Loop until buckets[i].count >= rank.', 'Between the edges: start + (end − start) × (rank − countBefore) / (count − countBefore). The first bucket starts at 0.', 'Check the edge cases first: q < 0, q > 1, a last le that is not Infinity, and a total of 0.'],
      done: 'That is the whole of histogram_quantile for classic histograms. Native histograms estimate the same way but inside exponential buckets, so the error is a fixed percentage.' },
    { t: 'read', h: 'Native histograms, in one minute',
      body: 'A classic histogram needs one series per bucket and a bucket layout you choose up front. A **native histogram** is one series whose samples are whole sparse histograms with exponentially sized buckets (a schema sets the growth, about 9% per bucket at schema 3). The bucket layout is automatic and dense near the data, and a quantile is accurate to a few percent.\n\nIn Prometheus 3 you opt in per scrape job with `scrape_native_histograms: true`, and the target must offer the protobuf format. The same PromQL works (`histogram_quantile`, `rate`), plus `histogram_count` and `histogram_fraction`. Support has shifted between 3.x releases, so check the release notes of your version.',
      points: ['One series per histogram instead of one per bucket', 'No `le` label and no `sum by (le)`: `histogram_quantile(0.99, sum(rate(x[5m])))`', 'Needs protobuf scraping, or OTLP exponential histograms', 'This lab\'s data uses classic histograms only'] },
    { t: 'quiz', q: 'You want the average request duration over 5 minutes from a classic histogram `http_request_duration_seconds`. Which query is right?',
      options: ['`rate(http_request_duration_seconds_sum[5m]) / rate(http_request_duration_seconds_count[5m])`', '`avg(http_request_duration_seconds_bucket)`', '`histogram_quantile(0.5, rate(http_request_duration_seconds_bucket[5m]))`', '`rate(http_request_duration_seconds_count[5m])`'], answer: 0,
      why: 'The _sum series counts total seconds and _count counts observations. Their rates divide to the mean duration in the window.',
      whyNot: { 1: 'avg() of cumulative bucket counters has no meaning as a duration.', 2: 'That is the median (and it lacks `sum by (le)`), not the mean. The mean and the median differ for skewed latencies.', 3: 'That is the request rate, not the duration.' } },
    { t: 'quiz', kind: 'multi', q: 'Which choices make histogram_quantile estimates more accurate? Pick all that apply.',
      options: ['Place bucket boundaries close together around your latency target (the SLO)', 'Aggregate with `sum by (le)(rate(…))` so all instances\' buckets are combined', 'Use more observations in the window by lengthening it a little', 'Average each instance\'s own 0.99 quantile instead of merging buckets'], answer: [0, 1, 2],
      why: 'Accuracy is limited by bucket width, so put edges near the value you care about. Adding the buckets across instances before the quantile is correct. A longer window smooths noise. Averaging per-instance quantiles is mathematically wrong.',
      whyNot: { 3: 'The average of percentiles is not the percentile of the merged data. Always merge buckets first, then take the quantile.' } },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** averaging percentiles. `avg(histogram_quantile(0.99, rate(x_bucket[5m])))` gives the mean of each server\'s p99, which is not the p99 of all requests. The opposite slip, dropping `le` from `sum by (...)`, leaves the function without buckets and it returns nothing useful.\n\n**Best practice:** add the bucket rates first, keep `le`, and take the quantile last: `histogram_quantile(0.99, sum by (le)(rate(x_bucket[5m])))`. Add `job` or another label to `by` only when you want one percentile per group. The answer is only as precise as your bucket edges.',
      points: ['Aggregate buckets, never quantiles', '`le` must survive the `sum by`', 'The result is an estimate inside a bucket', 'Choose bucket edges near your SLO threshold'] },
    { t: 'recap', points: ['A [[histogram]] is cumulative `le` buckets plus `_sum` and `_count`; `+Inf` equals `_count`.', '`histogram_quantile(q, sum by (le)(rate(x_bucket[5m])))` interpolates linearly inside one bucket.', 'The estimate is only as precise as the bucket width, and it caps at the highest finite bound.', 'Mean latency is `rate(_sum) / rate(_count)`; native histograms store the same idea in one series.'],
      cheat: [['histogram_quantile(0.99, sum by (le)(rate(x_bucket[5m])))', 'p99 across all instances'], ['rate(x_sum[5m]) / rate(x_count[5m])', 'mean duration'], ['sum by (job, le)(rate(x_bucket[5m]))', 'per-job buckets, keep le'], ['x_bucket{le="+Inf"}', 'total observations']] }
  ]
};

const OB3 = { title: 'PromQL', desc: 'Stage 3. Selectors and time, counters and rate, aggregation and vector matching, and histogram quantiles.', lessons: [OB3_selectors, OB3_rate, OB3_aggregate, OB3_histogram] };
