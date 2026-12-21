// Module 1: signals, series and the wire format. The three signals; names, labels and cardinality; metric types and the /metrics page.
// Every top-level name starts with OB1_. The simulator (OBS_) lives in obsdata.js, obsprom.js, obsfiles.js and obscmd.js.

/* ---------- shared terminal helpers (later modules reuse them) ---------- */
// Run one line through the lab shell and remember it, so goals can ask "did they run X, and what did it print?".
function OB1_run(m, s) {
  const line = m[0].trim(), r = OBS_shell(s, line), out = typeof r === 'string' ? r : [r.out, r.err].filter(Boolean).join('\n');
  s.log = (s.log || []).concat([{ line, code: s.exit, out }]);
  return r;
}
const OB1_ran = (s, re) => (s.log || []).some(e => e.code === 0 && re.test(e.line));
const OB1_saw = (s, re) => (s.log || []).some(e => re.test(e.out));
const OB1_sawLine = (s, lineRe, outRe) => (s.log || []).some(e => lineRe.test(e.line) && outRe.test(e.out));
// The commands every lab accepts; labs add their own through extra.
const OB1_cmds = (extra = []) => [
  { re: /^curl(\s[\s\S]*)?$/, help: 'curl [-s] <url> [--data-urlencode k=v]', desc: 'fetch a URL: /metrics pages and the Prometheus HTTP API', run: OB1_run },
  { re: /^promtool(\s[\s\S]*)?$/, help: 'promtool <command> …', desc: 'Prometheus\' own command-line tool: query, check config, rules and metrics', run: OB1_run },
  { re: /^amtool(\s[\s\S]*)?$/, help: 'amtool <command> …', desc: 'the Alertmanager command-line tool', run: OB1_run },
  { re: /^cat(\s[\s\S]*)?$/, help: 'cat <file>', desc: 'print a file from ~/shop-monitoring', run: OB1_run },
  { re: /^echo(\s[\s\S]*)?$/, help: 'echo $?', desc: 'print the exit code of the last command', run: OB1_run },
  { re: /^(head|grep|wc)(\s[\s\S]*)?$/, help: '… | head -n 8 | grep text', desc: 'cut or filter what a command printed', run: OB1_run },
  { re: /^ls\s*$/, help: 'ls', desc: 'list the files in ~/shop-monitoring', run: OB1_run }
].concat(extra);
const OB1_WELCOME = 'You are in ~/shop-monitoring. The shop API runs on localhost:8080, the worker on :9200 and Prometheus on :9090. The lab clock is frozen at 2026-01-01T00:00:00Z.';
// the state every terminal lab starts from
const OB1_init = () => ({ exit: 0, prev: 0, log: [], sil: [] });
const OB1_comma = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/* ---------- Lesson 1: the three signals ---------- */
// What each (question, signal) pair costs and answers. Numbers are rules of thumb for the lesson, not measurements.
const OB1_QS = ['Is checkout slow right now?', 'Which service added the time?', 'What exact error did one user hit?'];
const OB1_SIGS = ['Metrics', 'Logs', 'Traces'];
function OB1_signal(v) {
  const q = OB1_QS.indexOf(v.question), g = OB1_SIGS.indexOf(v.signal), req = v.traffic * 1e6;
  // answer quality: 2 = yes, 1 = partly, 0 = no
  const fit = [[2, 0, 0], [1, 1, 2], [0, 2, 1]][q][g];
  const perReq = [0, 400, v.sample ? 80 : 4000][g]; // bytes stored per request: metrics are aggregated (a fixed ~40 MB a day), logs ~400 B a line, traces ~4 KB, ~1% of that when sampled
  const bytes = g === 0 ? 40e6 : req * perReq;
  const gb = bytes / 1e9;
  return { fit, gb, cost: gb > 50 ? 'over budget' : gb > 5 ? 'noticeable' : 'cheap', verdict: ['No', 'Partly', 'Yes'][fit] };
}
const OB1_signals = {
  id: 'obs-signals', title: 'Three signals: metrics, logs and traces', mins: 9,
  goal: 'choose between metrics, logs and traces for a question, and say what each one costs.',
  cards: [
    { t: 'read', h: 'Checkout is slow. Which tool do you open first?',
      body: 'It is 02:14. The pager says checkout errors are up. You have three kinds of [[telemetry]] (data a running system sends about itself), and each answers a different question.\n\n**[[Metrics]]** are numbers over time: requests per second, error ratio, memory. They are small and cheap, so you can keep them for months. **[[Logs]]** are one line of text per event, with all the detail. **[[Traces]]** follow one request through many services and time every step.\n\nOpenTelemetry calls these the three [[signal|signals]]. This course goes deep on metrics (Prometheus) and then shows how traces fit with them (OpenTelemetry).',
      points: ['Metrics: "is it broken, and how badly?"', 'Traces: "where did the time go?"', 'Logs: "what exactly happened?"', 'A shared trace_id links all three'],
      analogy: 'A hospital: the monitor at the bed is the metric (pulse, now and over time), the patient record is the log (what happened, in words), and a trace is the route one patient took through the wards.' },
    { t: 'viz', h: 'One incident, three signals', body: 'Follow the 02:14 page from the alert down to the root cause.', size: [800, 330],
      nodes: {
        m: { x: 130, y: 70, label: 'Metrics', w: 170, sub: 'error ratio 6%', kind: 'a' },
        t: { x: 400, y: 70, label: 'Traces', w: 170, sub: 'one slow request', kind: 'b', state: 'off' },
        l: { x: 670, y: 70, label: 'Logs', w: 170, sub: 'the error text', kind: 'c', state: 'off' },
        q1: { x: 130, y: 220, label: 'Is it broken?', w: 170, kind: 'n', state: 'off' },
        q2: { x: 400, y: 220, label: 'Where is the time?', w: 170, kind: 'n', state: 'off' },
        q3: { x: 670, y: 220, label: 'What failed?', w: 170, kind: 'n', state: 'off' }
      },
      edges: [['m', 'q1', { dash: true }], ['t', 'q2', { dash: true }], ['l', 'q3', { dash: true }]],
      steps: [
        { cap: 'An alert fires: the checkout error ratio is 6%. This number comes from a metric, scraped every 15 seconds.', do: [['set', 'm', { state: 'active' }], ['set', 'q1', { state: 'ok' }], ['var', 'alert', 'error ratio 6%']] },
        { cap: 'The metric tells you how bad and since when. It cannot tell you which request failed or why.', do: [['note', 'q1', 'yes, since 02:09']] },
        { cap: 'Open a trace of one failed request. A trace is a tree of spans; each span has a start and a duration.', do: [['set', 't', { state: 'active' }], ['send', 'm', 't', 'exemplar: trace_id', 'ok']] },
        { cap: 'The slowest span is payments-db at 4.2 s. Only a trace shows which service added the time.', do: [['set', 'q2', { state: 'ok' }], ['note', 't', 'payments-db: 4.2 s']] },
        { cap: 'The same trace_id is in the log line, so you jump from the trace to the exact error text.', do: [['set', 'l', { state: 'active' }], ['send', 't', 'l', 'trace_id', 'ok']] },
        { cap: 'Error: "connection pool exhausted". Metric → trace → log took three clicks, not an hour of grepping.', do: [['set', 'q3', { state: 'ok' }], ['note', 'l', 'pool exhausted']] }
      ],
      predict: { at: 3, q: 'The metric says checkout is slow. Which signal shows which service added the time?', options: ['Metrics', 'Traces', 'Logs'], answer: 1, why: 'A trace times every span of one request, so you see the slow step. A metric is an aggregate over many requests, and a log line only knows its own service.' } },
    { t: 'quiz', q: 'Your dashboard shows p99 latency doubled at 14:00 for the whole shop. Which signal gave you that number?',
      options: ['A metric (a histogram of request durations)', 'A log line from each request', 'A trace of one request', 'A stack trace from a crash'], answer: 0,
      why: 'Latency percentiles over all requests are an aggregate. Metrics store aggregates cheaply, so they answer "how much and since when". You then use traces and logs to look at single requests.',
      whyNot: { 1: 'You could compute it from logs, but you would have to store and scan every request line. A metric keeps the answer in a few numbers per minute.', 2: 'A trace is one request. It can explain why one request was slow, not tell you the 99th percentile of all of them.', 3: 'A stack trace is part of an error log. It shows where code failed, not how latency moved across the shop.' } },
    { t: 'play', kind: 'controls', h: 'Try it: pick the signal for the question',
      body: 'Choose the question and the signal. See whether the signal answers it, and how much it stores per day. Storage numbers are rough rules of thumb: a log line about 400 bytes, a full trace about 4 KB, sampled traces 1% of that, metrics a fixed ~40 MB a day.',
      size: [800, 200],
      init: () => ({ saw: {}, over: false }),
      controls: [
        { id: 'question', type: 'select', label: 'Question', options: OB1_QS },
        { id: 'signal', type: 'select', label: 'Signal', options: OB1_SIGS },
        { id: 'traffic', type: 'range', label: 'Traffic', min: 1, max: 500, step: 1, value: 20, unit: 'M requests/day' },
        { id: 'sample', type: 'toggle', label: 'Sample traces (keep 1%)' }
      ],
      update: s => { const r = OB1_signal(s.v); s.saw[s.v.question + '|' + s.v.signal] = r.fit; if (r.cost === 'over budget' && r.fit === 2) s.over = true; },
      view: s => {
        const r = OB1_signal(s.v), tone = r.fit === 2 ? 'ok' : r.fit === 1 ? 'warn' : 'bad';
        return { nodes: {
          q: { x: 130, y: 90, label: ['Slow right now?', 'Which service?', 'Exact error?'][OB1_QS.indexOf(s.v.question)], w: 200, kind: 'n' },
          sg: { x: 400, y: 90, label: s.v.signal, kind: s.v.signal === 'Metrics' ? 'a' : s.v.signal === 'Logs' ? 'c' : 'b' },
          a: { x: 660, y: 90, label: r.verdict + ' answers it', w: 190, sub: r.gb.toFixed(1) + ' GB/day · ' + r.cost, kind: 'n', state: r.fit === 2 ? 'ok' : r.fit === 1 ? 'warn' : 'bad' }
        }, edges: [['q', 'sg', { tone }], ['sg', 'a', { tone }]] };
      },
      readout: s => { const r = OB1_signal(s.v); return [['Answers the question?', r.verdict], ['Storage per day', r.gb.toFixed(2) + ' GB'], ['Cost', r.cost]]; },
      goals: [
        { text: 'Answer "Is checkout slow right now?" with the signal that answers it fully', check: s => s.saw['Is checkout slow right now?|Metrics'] === 2, solve: [{ question: 'Is checkout slow right now?', signal: 'Metrics' }] },
        { text: 'Answer "Which service added the time?" with the signal that shows it', check: s => s.saw['Which service added the time?|Traces'] === 2, solve: [{ question: 'Which service added the time?', signal: 'Traces' }] },
        { text: 'Break it: store every trace at 500 M requests a day, then fix it by sampling', check: s => s.over && s.v.sample && OB1_signal(s.v).cost !== 'over budget', solve: [{ traffic: 500 }, { sample: true }] }
      ],
      hints: ['Metrics are the cheap, aggregated signal. Pick the question, then pick the signal.', 'Only traces break one request down into per-service spans.', 'Full traces at 500 M requests a day are about 2 TB. Turn on sampling to keep 1%.'],
      done: 'You matched each question to a signal. The rule: metrics to notice, traces to locate, logs to explain, and sample the expensive one.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** logging everything and computing numbers from the logs ("count the lines with status=500 each minute"). It works at first. Then storage grows with traffic, queries get slow, and nobody can alert fast.\n\n**Best practice:** keep the right signal for each job. Count and time things with metrics, keep the path of a request in traces, and keep the detail in logs. Put the same `trace_id` in all three so you can jump between them.',
      points: ['Metric cost grows with the number of series, not with traffic', 'Log and trace cost grows with every request', 'Sample traces; never sample the metrics you alert on', 'Profiles are a fourth signal that OpenTelemetry is adding'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about the three signals are true? Pick all that apply.',
      options: ['Metrics cost does not grow with traffic, only with the number of series', 'A trace follows one request across several services', 'Logs are the cheapest signal to keep for a year', 'A shared trace_id lets you jump from a trace to its log lines'], answer: [0, 1, 3],
      why: 'A counter stays one series however many requests it counts. A trace spans services, and the trace_id ties traces and logs together. Logs are usually the most expensive to keep, because every event is a line of text.',
      whyNot: { 2: 'Logs grow with traffic: every event is stored as text. They are often the biggest bill, which is why teams keep fewer days of them.' } },
    { t: 'recap', points: ['[[Metrics]] are cheap numbers over time: they tell you something is wrong.', '[[Traces]] show where one request spent its time; [[Logs]] hold the detail.', 'Metric cost follows the number of series. Log and trace cost follows traffic, so sample traces.', 'Put one trace_id in all three signals so you can move between them.'],
      cheat: [['rate(http_requests_total[5m])', 'metrics: how many requests per second'], ['trace_id', 'the shared key across signals'], ['sampling', 'keep a fraction of traces to control cost']] }
  ]
};

/* ---------- Lesson 2: the data model and cardinality ---------- */
const OB1_PATHS = ['no path label', 'route template (30 values)', 'raw URL (50,000 values)'];
function OB1_series(v) {
  const path = [1, 30, 50000][OB1_PATHS.indexOf(v.path)], user = v.user ? 100000 : 1;
  const base = v.methods * v.statuses * v.instances * path * user;
  return { base, hist: base / v.statuses * 9, mem: base * 3e3 }; // a histogram of 7 buckets + _sum + _count has 9 series per label set (and carries no status label here)
}
const OB1_model = {
  id: 'obs-model', title: 'Series, labels and cardinality: the Prometheus data model', mins: 11,
  goal: 'read a series name with labels, count how many series a label creates, and spot a cardinality explosion.',
  cards: [
    { t: 'read', h: 'What is the thing Prometheus stores?',
      body: 'Not "a metric", but a [[series]]: one list of samples for one exact set of labels. The line `http_requests_total{method="GET", status="200"}` is one series. Change `status` to `"500"` and it is a different series.\n\nA series is named by a metric name plus its [[label|labels]] (key-value pairs). The name is stored as the special label `__name__`. A [[sample]] is a pair: a millisecond timestamp and a 64-bit float value.\n\nEvery new combination of label values creates a new series. That is why the number of series, the [[cardinality]], is what costs memory.',
      points: ['Series = metric name + label set', 'Sample = (timestamp in ms, float64)', 'Label names starting with __ are reserved (like __name__)', 'A label with an empty value is the same as no label'],
      analogy: 'A spreadsheet where each column is one exact combination of labels and each row is a moment in time. Adding a label value adds a column.' },
    { t: 'viz', h: 'Labels multiply series', body: 'One counter, `http_requests_total`, with two labels. Watch the series count.', size: [800, 360],
      nodes: {
        name: { x: 130, y: 60, label: 'http_requests_total', w: 210, kind: 'a' },
        mth: { x: 130, y: 170, label: 'method', sub: 'GET, POST', w: 150, kind: 'b', state: 'off' },
        sta: { x: 130, y: 280, label: 'status', sub: '200, 500', w: 150, kind: 'b', state: 'off' },
        s1: { x: 470, y: 60, label: 'GET · 200', w: 130, kind: 'c', state: 'off' },
        s2: { x: 470, y: 130, label: 'GET · 500', w: 130, kind: 'c', state: 'off' },
        s3: { x: 470, y: 200, label: 'POST · 200', w: 130, kind: 'c', state: 'off' },
        s4: { x: 470, y: 270, label: 'POST · 500', w: 130, kind: 'c', state: 'off' },
        usr: { x: 690, y: 200, label: 'user_id', sub: '100,000', w: 140, kind: 'e', state: 'off' }
      },
      edges: [['name', 'mth', { dash: true }], ['name', 'sta', { dash: true }]],
      steps: [
        { cap: 'A counter with no labels is one series. It costs the same however many requests it counts.', do: [['var', 'series', 1]] },
        { cap: 'Add a method label with 2 values. Now there are 2 series: one per value.', do: [['set', 'mth', { state: 'ok' }], ['var', 'series', 2]] },
        { cap: 'Add a status label with 2 values. Labels multiply: 2 × 2 = 4 series.', do: [['set', 'sta', { state: 'ok' }], ['set', 's1', { state: 'ok' }], ['set', 's2', { state: 'ok' }], ['set', 's3', { state: 'ok' }], ['set', 's4', { state: 'ok' }], ['var', 'series', 4]] },
        { cap: 'Now someone adds a user_id label to see "who is slow". There are 100,000 users.', do: [['set', 'usr', { state: 'warn' }], ['link', 'name', 'usr', { dash: true, tone: 'warn' }]] },
        { cap: '4 × 100,000 = 400,000 series from one metric. Memory, scrape time and query time all grow with that.', do: [['set', 'usr', { state: 'bad' }], ['var', 'series', '400,000'], ['note', 'usr', 'cardinality explosion']] },
        { cap: 'The fix: user_id is an unbounded value, so it belongs in logs or traces, not in a metric label.', do: [['unlink', 'name', 'usr'], ['set', 'usr', { state: 'off' }], ['var', 'series', 4]] }
      ],
      predict: { at: 4, q: 'A counter has 4 series. You add a label with 100,000 distinct values. How many series now?', options: ['100,004', '400,000', '25,000', '4'], answer: 1, why: 'Labels multiply. Each of the 4 existing combinations now exists once per value, so 4 × 100,000 = 400,000.' } },
    { t: 'quiz', q: 'Which two samples belong to the same series?',
      options: ['up{job="api", instance="a:80"} at 10:00 and at 10:01', 'up{job="api"} and up{job="worker"}', 'http_requests_total{status="200"} and http_requests_total{status="500"}', 'http_requests_total{method="GET"} and http_responses_total{method="GET"}'], answer: 0,
      why: 'A series is one exact name plus label set over time. Two samples of the same labels at different times are two points of one series.',
      whyNot: { 1: 'A different job label value makes a different label set, so a different series.', 2: 'The status label differs, so these are two series of the same metric.', 3: 'The metric names differ (the name is the __name__ label), so these are different series.' } },
    { t: 'play', kind: 'controls', h: 'Try it: count the series, then break it',
      body: 'A shop API exports `http_requests_total` with method, status and instance labels. Add labels and watch the series count and the head memory. Memory assumes about 3 KB per active series (a rule of thumb; real numbers vary).',
      size: [800, 220],
      init: () => ({ broke: false }),
      controls: [
        { id: 'methods', type: 'range', label: 'Methods', min: 1, max: 8, step: 1, value: 4 },
        { id: 'statuses', type: 'range', label: 'Status codes', min: 1, max: 10, step: 1, value: 5 },
        { id: 'instances', type: 'range', label: 'Instances', min: 1, max: 20, step: 1, value: 3 },
        { id: 'path', type: 'select', label: 'Path label', options: OB1_PATHS },
        { id: 'user', type: 'toggle', label: 'user_id label (100,000 users)' }
      ],
      update: s => { if (OB1_series(s.v).base > 1e6) s.broke = true; },
      view: s => {
        const r = OB1_series(s.v), bad = r.base > 100000, warn = r.base > 10000;
        return { nodes: {
          m: { x: 130, y: 90, label: 'http_requests_total', w: 210, sub: s.v.methods + ' × ' + s.v.statuses + ' × ' + s.v.instances, kind: 'a' },
          x: { x: 400, y: 90, label: 'path: ' + OB1_PATHS[OB1_PATHS.indexOf(s.v.path)].replace(/ \(.*/, ''), w: 190, sub: s.v.user ? '+ user_id' : 'no user_id', kind: 'b' },
          r: { x: 670, y: 90, label: OB1_comma(r.base) + ' series', w: 190, sub: (r.mem / 1e6 >= 1 ? (r.mem / 1e6).toFixed(r.mem / 1e6 >= 100 ? 0 : 1) + ' MB' : '< 1 MB') + ' in memory', kind: 'n', state: bad ? 'bad' : warn ? 'warn' : 'ok' }
        }, edges: [['m', 'x'], ['x', 'r', { tone: bad ? 'bad' : warn ? 'warn' : 'ok' }]] };
      },
      readout: s => { const r = OB1_series(s.v); return [['Series (counter)', OB1_comma(r.base)], ['Series if it were a histogram', OB1_comma(r.hist)], ['Head memory (≈3 KB each)', r.mem < 1e6 ? '< 1 MB' : (r.mem / 1e6).toFixed(0) + ' MB']]; },
      goals: [
        { text: 'Add a route-template path label (30 values) and reach 1,800 series', check: s => s.v.path === OB1_PATHS[1] && OB1_series(s.v).base >= 1800, solve: [{ path: OB1_PATHS[1] }] },
        { text: 'Break it: use the raw URL as the path label and cross 1 million series', check: s => s.broke, solve: [{ path: OB1_PATHS[2] }] },
        { text: 'Fix it: go back to the route template and get under 10,000 series', check: s => s.broke && OB1_series(s.v).base < 10000, solve: [{ path: OB1_PATHS[1] }, { instances: 1 }, { methods: 2 }, { statuses: 3 }] }
      ],
      hints: ['Series = methods × status codes × instances × path values. The route-template option has 30 values.', 'A raw URL contains ids and query strings, so it has tens of thousands of distinct values.', 'Choose "route template" and reduce the other sliders until the total is below 10,000.'],
      done: 'A label with unbounded values (URL, user id, request id) is the classic cause of an out-of-memory Prometheus. Use a route template, and keep ids in logs or traces.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** putting an unbounded value (user id, email, full URL, request id, timestamp) in a label. Each new value creates a new series that Prometheus must keep in memory.\n\n**Best practice:** a label should have a small, known set of values. Use the route template (`/orders/{id}`), not the URL. Keep per-user detail in logs and traces. You can see the biggest offenders with `promtool check metrics --extended` on a `/metrics` page, or `count by (__name__)` in PromQL.',
      points: ['Aim for labels with tens of values, not thousands', 'Prometheus 3 allows UTF-8 in names: write them quoted, `{"http.requests"}`', 'The legacy name rule is [a-zA-Z_:][a-zA-Z0-9_:]*', 'Check cardinality before you ship a new label'] },
    { t: 'quiz', kind: 'fill', q: 'Complete the sentence: the metric name is stored as a label called ____.', pre: 'The metric name is stored in the label ', post: '.', answer: ['__name__', '`__name__`'], placeholder: 'label name',
      why: 'That is why `up` and `{__name__="up"}` select the same series, and why aggregation drops it unless you keep it.' },
    { t: 'quiz', q: 'A team adds `customer_email` as a label on a counter. After a week Prometheus runs out of memory. What is the best fix?',
      options: ['Remove the label from the metric and log the email, or trace it, instead', 'Double the memory of the server', 'Shorten the scrape interval', 'Add a second Prometheus server that scrapes the same targets'], answer: 0,
      why: 'The email has one value per customer, so the series count grows without limit. Unbounded values belong in logs or traces.',
      whyNot: { 1: 'More memory only delays the next crash. The series count keeps growing with every new customer.', 2: 'A shorter interval stores more samples per series and makes things worse. The number of series is the problem.', 3: 'A second server scrapes the same labels and has the same problem, twice.' } },
    { t: 'recap', points: ['A [[series]] is a metric name plus an exact set of [[label|labels]]; a [[sample]] is a timestamp and a float.', 'Labels multiply: the total series count is the product of the label value counts.', 'High [[cardinality]] (user ids, raw URLs) uses memory and slows queries. Keep labels small and bounded.', 'The name itself is the label `__name__`.'],
      cheat: [['http_requests_total{method="GET"}', 'a selector: one metric, one label filter'], ['count by (__name__)({__name__=~".+"})', 'series count per metric name'], ['promtool check metrics --extended', 'cardinality table for a /metrics page']] }
  ]
};

/* ---------- Lesson 3: metric types and the exposition format ---------- */
const OB1_types = {
  id: 'obs-types', title: 'Metric types and the /metrics page', mins: 12,
  goal: 'read a /metrics page, choose between counter, gauge, histogram and summary, and lint a page with promtool.',
  cards: [
    { t: 'read', h: 'You curl a service and get a wall of text. What is in it?',
      body: 'Prometheus does not push or poll an API. It fetches a plain-text page, usually `/metrics`, from every [[target]]. This is the [[exposition format]]. A `# HELP` line is a one-line description, a `# TYPE` line names the type, and each other line is one sample: `name{labels} value`.\n\nThe four types are conventions for how to read a number. A [[counter]] only goes up (and resets to 0 on restart). A [[gauge]] goes up and down. A [[histogram]] counts observations into buckets. A [[summary]] reports quantiles computed inside the app.\n\n[[OpenMetrics]] is a stricter version of the same format. It ends with `# EOF` and adds units, `_created` times and exemplars.',
      points: ['Counter name ends in _total; histogram adds _bucket, _sum, _count', 'The TYPE line must come before the first sample of that name', 'Prometheus 3 fails the scrape if Content-Type is missing or unknown', 'Native histograms are the newer, sparse way to send histograms'] },
    { t: 'viz', h: 'Four types, one request', body: 'The same service reports requests four ways. Watch what each number does.', size: [800, 370],
      nodes: {
        c: { x: 130, y: 70, label: 'counter', sub: 'requests_total: 1,204', w: 190, kind: 'a' },
        g: { x: 400, y: 70, label: 'gauge', sub: 'in_flight: 7', w: 190, kind: 'b', state: 'off' },
        h: { x: 670, y: 70, label: 'histogram', sub: 'duration buckets', w: 190, kind: 'c', state: 'off' },
        sm: { x: 400, y: 230, label: 'summary', sub: 'quantile 0.99: 0.8', w: 190, kind: 'd', state: 'off' },
        b1: { x: 600, y: 230, label: 'le=0.1: 90', w: 120, kind: 'n', state: 'off' },
        b2: { x: 600, y: 300, label: 'le=1: 98', w: 120, kind: 'n', state: 'off' },
        b3: { x: 740, y: 265, label: 'le=+Inf: 100', w: 110, kind: 'n', state: 'off' }
      },
      steps: [
        { cap: 'A counter counts events. It only goes up. You never read its value, you take its rate.', do: [['set', 'c', { state: 'active' }], ['var', 'type', 'counter']] },
        { cap: 'The process restarts: the counter goes back to 0. PromQL\'s rate() notices the drop and treats it as a reset.', do: [['set', 'c', { sub: 'requests_total: 0', state: 'warn' }], ['note', 'c', 'reset']] },
        { cap: 'A gauge is a value that can rise and fall: in-flight requests, memory, queue depth. Read it directly.', do: [['set', 'c', { state: 'ok' }], ['set', 'g', { state: 'active', sub: 'in_flight: 3' }], ['var', 'type', 'gauge']] },
        { cap: 'A histogram counts each observation into cumulative buckets: "100 requests, 90 took ≤ 0.1 s".', do: [['set', 'g', { state: 'ok' }], ['set', 'h', { state: 'active' }], ['set', 'b1', { state: 'ok' }], ['set', 'b2', { state: 'ok' }], ['set', 'b3', { state: 'ok' }], ['var', 'type', 'histogram']] },
        { cap: 'Buckets are cumulative (≤), so each is at least the one before, and +Inf equals the _count.', do: [['link', 'h', 'b1'], ['link', 'h', 'b2'], ['link', 'h', 'b3'], ['note', 'b3', '= _count']] },
        { cap: 'A summary computes quantiles inside the app. They are exact for that app but cannot be added across instances.', do: [['set', 'h', { state: 'ok' }], ['set', 'sm', { state: 'warn' }], ['var', 'type', 'summary']] }
      ],
      predict: { at: 4, q: 'A histogram has 7 buckets, including +Inf. For one label set, how many series does it create?', options: ['7', '8', '9', '2'], answer: 2, why: '7 _bucket series, plus one _sum and one _count, makes 9. That is why histograms cost more than gauges.' } },
    { t: 'quiz', q: 'You want to graph the number of jobs waiting in a queue, which goes up and down. Which type fits?',
      options: ['Gauge', 'Counter', 'Histogram', 'Summary'], answer: 0,
      why: 'A gauge is a current value that can rise and fall. A queue depth is exactly that.',
      whyNot: { 1: 'A counter can only go up. A falling queue would look like a counter reset and produce wrong rates.', 2: 'A histogram is for the distribution of observations such as durations, not for a current level.', 3: 'A summary also describes observations. It is not meant for a level you read directly.' } },
    { t: 'cmds', list: ['curl', 'head', 'grep', 'cat', 'echo', 'promtool check metrics'] },
    { t: 'play', kind: 'terminal', h: 'Try it: read, filter and lint a /metrics page',
      body: 'The shop API serves its metrics on localhost:8080. Fetch the page, find the histogram buckets, and then lint a page with promtool. `echo $?` prints the exit code of the last command.',
      size: [800, 230], prompt: '$', welcome: OB1_WELCOME,
      init: OB1_init,
      cmds: OB1_cmds(),
      try: ['curl -s localhost:8080/metrics | head -n 12', 'curl -s localhost:8080/metrics | grep _bucket', 'curl -s localhost:8080/metrics | promtool check metrics', 'promtool check metrics < metrics-bad.prom', 'curl -s localhost:8080/metrics | promtool check metrics --extended', 'echo $?'],
      view: s => {
        const lint = (s.log || []).some(e => /promtool check metrics/.test(e.line) && e.code === 3), seen = OB1_saw(s, /_bucket\{/);
        return { nodes: {
          t: { x: 110, y: 90, label: 'api :8080', sub: '/metrics', kind: 'a', state: seen ? 'ok' : undefined },
          pt: { x: 400, y: 90, label: 'promtool check metrics', w: 220, kind: 'b', state: lint ? 'warn' : OB1_ran(s, /check metrics/) ? 'ok' : 'off' },
          r: { x: 680, y: 90, label: lint ? 'problems found: exit 3' : 'no problems: exit 0', w: 210, kind: 'n', state: lint ? 'bad' : OB1_ran(s, /check metrics/) ? 'ok' : 'off' }
        }, edges: [['t', 'pt', { tone: seen ? 'ok' : undefined }], ['pt', 'r']] };
      },
      goals: [
        { text: 'Fetch the page and show only its histogram bucket lines', check: s => OB1_sawLine(s, /^curl .*localhost:8080\/metrics/, /http_request_duration_seconds_bucket\{le="0.05"\}/) && OB1_ran(s, /grep .*_bucket/), solve: ['curl -s localhost:8080/metrics | grep _bucket'] },
        { text: 'Lint the real page: no output means no problems, and the exit code is 0', check: s => OB1_ran(s, /^curl .*\| promtool check metrics\s*$/) && (s.log || []).some(e => /check metrics/.test(e.line) && e.code === 0 && e.out === ''), solve: ['curl -s localhost:8080/metrics | promtool check metrics'] },
        { text: 'Lint metrics-bad.prom and read the five problems it reports (exit code 3)', check: s => (s.log || []).some(e => /metrics-bad\.prom/.test(e.line) && /promtool check metrics/.test(e.line) && e.code === 3 && /counter metrics should have "_total" suffix/.test(e.out)), solve: ['promtool check metrics < metrics-bad.prom', 'echo $?'] }
      ],
      hints: ['curl -s localhost:8080/metrics prints the page. Add | grep _bucket to keep the bucket lines.', 'Pipe the page into promtool: curl -s localhost:8080/metrics | promtool check metrics', 'promtool reads stdin. Try: promtool check metrics < metrics-bad.prom'],
      done: 'You read a real exposition page and linted it. Lint is advice, not a parser error: it exits with 3 when it has complaints, so CI can fail on it.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** using a gauge for something that only ever counts up, or averaging a summary\'s quantiles across instances. Both give wrong numbers that look right.\n\n**Best practice:** count events with a counter named `*_total`, measure levels with a gauge, and measure durations and sizes with a histogram so you can add buckets across instances and compute quantiles later. Use a base unit (seconds, bytes) in the name.',
      points: ['Counters: take rate() or increase(), never the raw value', 'Histograms aggregate across instances; summary quantiles do not', 'Name units in the metric: _seconds, _bytes, _ratio', 'In Prometheus 3, le="1" is stored as le="1.0": whole numbers gain ".0"'] },
    { t: 'quiz', kind: 'order', q: 'Put the lines of one histogram on a /metrics page in the order a client library writes them.',
      items: ['# HELP http_request_duration_seconds HTTP request latency in seconds.', '# TYPE http_request_duration_seconds histogram', 'http_request_duration_seconds_bucket{le="0.1"} 90', 'http_request_duration_seconds_bucket{le="+Inf"} 100', 'http_request_duration_seconds_sum 12.4', 'http_request_duration_seconds_count 100'],
      why: 'HELP and TYPE come first, then the cumulative buckets from small to large ending in +Inf, then _sum and _count. The +Inf bucket must equal _count.' },
    { t: 'quiz', q: 'A target answers /metrics with HTTP 200 but no Content-Type header. What does Prometheus 3 do?',
      options: ['Fails the scrape, so `up` is 0 for that target', 'Parses it as the text format, as Prometheus 2 did', 'Scrapes it but marks every series stale', 'Retries with the OpenMetrics parser'], answer: 0,
      why: 'Prometheus 3 insists on a valid Content-Type. A missing or unknown one fails the scrape, unless you set `fallback_scrape_protocol` for that job.',
      whyNot: { 1: 'That was the Prometheus 2 behaviour. It guessed text format. Version 3 does not.', 2: 'Stale markers are written when a target or series disappears, not for a content-type problem.', 3: 'Prometheus does not try other parsers once the content type is invalid.' } },
    { t: 'recap', points: ['A /metrics page is text: `# HELP`, `# TYPE`, then `name{labels} value` lines.', 'Counters only rise (use rate), gauges move both ways, histograms count into cumulative buckets.', '[[OpenMetrics]] adds `# EOF`, units and exemplars; Prometheus 3 needs a valid Content-Type.', '`promtool check metrics` lints a page and exits 3 when it finds problems.'],
      cheat: [['curl -s localhost:8080/metrics', 'fetch a target\'s metrics page'], ['promtool check metrics', 'lint a page read from stdin'], ['promtool check metrics --extended', 'add a cardinality table'], ['echo $?', 'exit code of the last command']] }
  ]
};

const OB1 = { title: 'Signals, series and the wire format', desc: 'Stage 1. The three signals, how Prometheus names and counts series, and what a /metrics page looks like.', lessons: [OB1_signals, OB1_model, OB1_types] };
