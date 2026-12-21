/* eslint-disable */
// Generated from content/academy/observability/ (glossary.js, obsdata.js, obsprom.js, obsfiles.js, obscmd.js, m1.js, m2.js, m3.js, m4.js, commands.js, course.js) by scripts/build-academy.mjs. Do not edit.
// Shared glossary for every Observability lesson file. Link terms in text with [[term]] or [[term|shown text]].
// Facts checked against Prometheus 3.17.0 (released 2026-12-10), Alertmanager and amtool 0.35.1, the OpenTelemetry specification 1.64.0 (OTLP 1.12),
// semantic conventions 1.46.0, OpenTelemetry Collector 0.167.0 and the W3C Trace Context Level 1 Recommendation. December 2026.
const GLOSSARY = {
  'telemetry': 'Data a running system sends about itself so people can understand it from the outside: metrics, logs, traces (and, newer, profiles).',
  'signal': 'OpenTelemetry\'s word for a kind of telemetry: traces, metrics or logs. Each signal has its own API, SDK and OTLP endpoint.',
  'metrics': 'Numbers measured over time, such as requests per second or memory in use. Small and cheap to keep; they tell you that something is wrong and how badly.',
  'logs': 'One line of text (or a structured record) per event, with the detail: what happened, to whom, with which error. Cost grows with traffic.',
  'traces': 'The signal that follows single requests through many services, as trees of timed spans. It shows where the time went.',
  'trace': 'The record of one request across services: a tree of spans that all share one 16-byte trace_id.',
  'span': 'One timed step inside a trace, such as an HTTP call or a database query. It has a name, a start, a duration, a parent span and attributes.',
  'series': 'One list of timestamped values, identified by a metric name plus an exact set of labels. Prometheus stores and queries series.',
  'sample': 'One point of a series: a millisecond timestamp and a 64-bit float value.',
  'label': 'A key-value pair on a series, like method="GET". The metric name itself is stored as the label __name__. Every distinct label set is a new series.',
  'cardinality': 'The number of distinct series (or distinct values of a label). It is the main driver of Prometheus memory use and query cost.',
  'exposition format': 'The text a target serves on /metrics: # HELP and # TYPE lines and one "name{labels} value" line per sample. Prometheus text format 0.0.4; OpenMetrics is the stricter successor.',
  'openmetrics': 'A standard built on the Prometheus text format. It ends with # EOF and adds units, _created timestamps and exemplars, and allows UTF-8 names.',
  'counter': 'A metric that only goes up (and resets to 0 when the process restarts). Read it with rate() or increase(), never raw.',
  'gauge': 'A metric that can go up and down, such as memory in use or a queue depth. Read it directly.',
  'histogram': 'A metric that counts observations into cumulative buckets (_bucket{le="…"}) plus _sum and _count. Quantiles are estimated from the buckets with histogram_quantile().',
  'summary': 'A metric whose quantiles (such as 0.99) are computed inside the application. They are exact for that one process but cannot be added or averaged across instances.',
  'target': 'One endpoint Prometheus scrapes, such as api-1:8080. Each target gets an up series and the labels job and instance.',
  'scrape config': 'One job in prometheus.yml: a job_name, the targets (static or from service discovery), and optional relabeling. It decides how often and where to scrape.',
  'instant vector': 'The result of a selector at one moment: one sample per series. It is what you graph and compare.',
  'range vector': 'A selector with a duration, such as up[5m]: for each series, all samples inside that window. Functions like rate() turn it into an instant vector.',
  'tsdb': 'Prometheus\' own time series database: an in-memory head block with a write-ahead log, and immutable two-hour blocks on disk that are compacted and expire by retention.',
  'head block': 'The newest data in the TSDB, about two hours, kept in memory and protected by the WAL. It is cut into a block on disk about every two hours.',
  'wal': 'Write-ahead log: every sample is appended here before it is acknowledged, so the head can be rebuilt after a crash. Stored in wal/ in 128 MB segments.',
  'chunk': 'A compressed run of about 120 samples of one series. Chunks cost roughly 1 to 2 bytes per sample.',
  'recording rule': 'A rule that evaluates an expression at every interval and stores the result as a new series, such as job:http_errors:ratio_rate5m.',
  'alerting rule': 'A rule with an expr, an optional for, labels and annotations. Every series its expression returns is an active alert: pending, then firing.',
  'alertmanager': 'The service that receives firing alerts from Prometheus and groups, routes, inhibits and silences them before sending notifications. It does not evaluate PromQL.',
  'slo': 'Service level objective: a target for how good the service should be, such as 99.9% of requests succeed over 30 days.',
  'sli': 'Service level indicator: the measured quality, usually good events divided by all events.',
  'error budget': 'The unreliability an SLO allows: 1 minus the target (0.1% for 99.9%). The burn rate says how fast you spend it.',
  'opentelemetry': 'The vendor-neutral standard for producing and sending telemetry: an API, SDKs, the OTLP protocol, semantic conventions and a Collector.',
  'resource': 'The entity that produced telemetry, described by attributes such as service.name, service.version and host.name. Every span and metric carries it.',
  'traceparent': 'The W3C header that carries trace context between services: 00-<32 hex trace-id>-<16 hex parent-id>-<2 hex flags>. Bit 0 of the flags means sampled.',
  'otlp': 'The OpenTelemetry protocol: protobuf (or JSON) over gRPC on port 4317 or HTTP on 4318, with paths /v1/traces, /v1/metrics and /v1/logs.',
  'collector': 'A standalone OpenTelemetry process with pipelines of receivers, processors and exporters. It receives, filters, samples and forwards telemetry.',
  'exemplar': 'One example observation attached to a metric sample, usually the trace_id of a request. It lets you jump from a graph point to a trace.'
};

;
// The synthetic "shop" the whole Observability course queries: three API servers, one worker, scraped every 15 s for two hours.
// Deterministic (no randomness): the same numbers can be loaded into a real Prometheus with `promtool tsdb create-blocks-from
// openmetrics` (scripts/observability-vs-real.mjs does exactly that), so every answer the simulator prints is checked against it.
// Facts follow Prometheus 3.17.0 (released 2026-12-10), December 2026. Every top-level name in this course's simulator starts with OBS_.
// Prometheus 3 stores a whole-number `le` or `quantile` as "1.0" even though the target exposes "1"; the data below holds the stored form.
const OBS_NOW = 1767225600;            // the fixed "current time" of every lab (2026-01-01T00:00:00Z)
const OBS_SPAN = 7200, OBS_STEP = 15;  // two hours of history, one scrape every 15 seconds
const OBS_T0 = OBS_NOW - OBS_SPAN;
const OBS_LES = [0.05, 0.1, 0.25, 0.5, 1, 2.5, Infinity];

// A piecewise rate: [[secondsBeforeNow, perSecond], ...] oldest first; each piece lasts until the next one starts. Counter value at time t.
function OBS_ramp(pieces, t) {
  let v = 0;
  pieces.forEach(([off, r], i) => { const a = OBS_NOW - off, b = i + 1 < pieces.length ? OBS_NOW - pieces[i + 1][0] : OBS_NOW; v += r * Math.max(0, Math.min(t, b) - a); });
  return v;
}
// Go's strconv.FormatFloat(v, 'f', -1, 64): the shortest digits that round-trip, never in exponent form (what the HTTP API prints).
function OBS_fmt(v) {
  if (Number.isNaN(v)) return 'NaN';
  if (v === Infinity) return '+Inf';
  if (v === -Infinity) return '-Inf';
  if (Object.is(v, -0)) return '-0';
  let s = String(v);
  if (!/e/.test(s)) return s;
  const m = /^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(s), sign = m[1], digits = m[2] + (m[3] || ''), e = +m[4];
  if (e >= 0) return sign + (digits.length - 1 <= e ? digits + '0'.repeat(e - digits.length + 1) : digits.slice(0, e + 1) + '.' + digits.slice(e + 1));
  return sign + '0.' + '0'.repeat(-e - 1) + digits;
}
// What the HTTP API prints: plain digits, but exponent form below 1e-6 and from 1e21 (e.g. 1e-07, 1e+21).
function OBS_fmtAPI(v) {
  if (!Number.isFinite(v) || v === 0 || (Math.abs(v) >= 1e-6 && Math.abs(v) < 1e21)) return OBS_fmt(v);
  const m = /^(-?[\d.]+)e([+-])(\d+)$/.exec(v.toExponential());
  return m[1] + 'e' + m[2] + m[3].padStart(2, '0');
}
// What a Go client prints in the text exposition format: strconv 'g' with the shortest digits, so exponent form from 1e6 (1.8e+08).
function OBS_fmtG(v) {
  if (!Number.isFinite(v) || v === 0) return OBS_fmt(v);
  const m = /^(-?[\d.]+)e([+-])(\d+)$/.exec(v.toExponential()), exp = Number(m[2] + m[3]);
  return exp < -4 || exp >= 6 ? m[1] + 'e' + m[2] + m[3].padStart(2, '0') : OBS_fmt(v);
}
const OBS_leLabel = le => (le === Infinity ? '+Inf' : Number.isInteger(le) ? le + '.0' : String(le)); // as stored by Prometheus 3
const OBS_times = (from, to) => { const out = []; for (let t = Math.max(OBS_T0, from); t <= to; t += OBS_STEP) out.push(t); return out; };

// Build every series: { labels, t: [ms], v: [float] }. `end` stops a series early (a target that died).
function OBS_build() {
  const S = [];
  const add = (labels, fn, o = {}) => {
    const ts = OBS_times(o.from || OBS_T0, o.end === undefined ? OBS_NOW : o.end), t = [], v = [];
    for (const x of ts) { t.push(x * 1000); v.push(fn(x)); }
    S.push({ labels, t, v });
  };
  const api = [
    { i: 'api-1:8080', ver: '1.4.2', team: 'payments', end: OBS_NOW, rps: [[7200, 8], [0, 8]], err: [[7200, 0.2]], post: 2, perr: 0.1, mem: 180e6, leak: 0, slow: 0 },
    { i: 'api-2:8080', ver: '1.4.2', team: 'payments', end: OBS_NOW, rps: [[7200, 10]], err: [[7200, 0.1], [1800, 2]], post: 3, perr: 0.05, mem: 210e6, leak: 4000, slow: 1 },
    { i: 'api-3:8080', ver: '1.3.9', team: 'search', end: OBS_NOW - 900, rps: [[7200, 6]], err: [[7200, 0.4]], post: 1.5, perr: 0.2, mem: 150e6, leak: 0, slow: 0 }
  ];
  for (const a of api) {
    const L = (name, extra) => Object.assign({ __name__: name, instance: a.i, job: 'api' }, extra || {});
    add(L('up'), x => (x > a.end ? 0 : 1), { end: OBS_NOW });
    const e = a.end;
    const combos = [['GET', '200', a.rps], ['GET', '500', a.err], ['POST', '200', [[7200, a.post]]], ['POST', '500', [[7200, a.perr]]]];
    for (const [method, status, pieces] of combos) add(L('http_requests_total', { method, status }), x => Math.floor(OBS_ramp(pieces, x)), { end: e });
    // latency histogram: share of each bucket per second; api-2 slows down 30 minutes ago
    const obsRate = a.rps[0][1] + 2;
    const shares = (t) => (a.slow && t > OBS_NOW - 1800 ? [0.1, 0.2, 0.3, 0.2, 0.12, 0.06, 0.02] : [0.4, 0.3, 0.2, 0.07, 0.02, 0.009, 0.001]);
    const acc = OBS_times(OBS_T0, e).map(() => 0);
    const cum = [], times = OBS_times(OBS_T0, e);
    let state = OBS_LES.map(() => 0), sum = 0;
    const mids = [0.03, 0.075, 0.17, 0.37, 0.75, 1.75, 4];
    times.forEach((x, k) => { if (k) { const dt = x - times[k - 1], sh = shares(x); state = state.map((p, j) => p + obsRate * dt * sh[j]); sum += obsRate * dt * sh.reduce((q, s, j) => q + s * mids[j], 0); } cum.push({ b: state.slice(), sum }); });
    OBS_LES.forEach((le, j) => add(L('http_request_duration_seconds_bucket', { le: OBS_leLabel(le) }), x => Math.floor(cum[(x - OBS_T0) / OBS_STEP].b.slice(0, j + 1).reduce((p, q) => p + q, 0)), { end: e }));
    add(L('http_request_duration_seconds_sum'), x => Math.round(cum[(x - OBS_T0) / OBS_STEP].sum * 1000) / 1000, { end: e });
    add(L('http_request_duration_seconds_count'), x => Math.floor(cum[(x - OBS_T0) / OBS_STEP].b.reduce((p, q) => p + q, 0)), { end: e });
    add(L('process_resident_memory_bytes'), x => a.mem + a.leak * (x - OBS_T0), { end: e });
    add(L('service_info', { team: a.team, version: a.ver }), () => 1, { end: OBS_NOW });
    // the per-target series Prometheus writes itself on every scrape (a dead target still gets them, with no samples)
    add(L('scrape_duration_seconds'), x => (x > a.end ? 0.001 : 0.002 + (((x - OBS_T0) / OBS_STEP) % 5) / 1000), { end: OBS_NOW });
    add(L('scrape_samples_scraped'), x => (x > a.end ? 0 : 15), { end: OBS_NOW });
    add(L('scrape_samples_post_metric_relabeling'), x => (x > a.end ? 0 : 15), { end: OBS_NOW });
  }
  const w = i => ({ __name__: i, instance: 'worker-1:9200', job: 'worker' });
  add(w('up'), () => 1);
  add(w('scrape_duration_seconds'), x => 0.001 + (((x - OBS_T0) / OBS_STEP) % 3) / 1000);
  add(w('scrape_samples_scraped'), () => 4);
  add(w('scrape_samples_post_metric_relabeling'), () => 4);
  // emails: 2 jobs/s, the worker restarts 20 minutes ago (counter resets to 0); invoices: 0.5 jobs/s, no restart (it is a different process in real life, kept simple)
  add(Object.assign(w('jobs_processed_total'), { queue: 'emails' }), x => Math.floor(x < OBS_NOW - 1200 ? 2 * (x - OBS_T0) : 2 * (x - (OBS_NOW - 1200))));
  add(Object.assign(w('jobs_processed_total'), { queue: 'invoices' }), x => Math.floor(0.5 * (x - OBS_T0)));
  add(Object.assign(w('queue_depth'), { queue: 'emails' }), x => 20 + ((x - OBS_T0) / 15 % 40));
  add(Object.assign(w('queue_depth'), { queue: 'invoices' }), x => 5);
  S.forEach(s => { s.key = OBS_key(s.labels); });
  S.sort((a, b) => OBS_cmpLabels(a.labels, b.labels));
  return S;
}
const OBS_key = l => '{' + Object.keys(l).sort().map(k => k + '=' + JSON.stringify(l[k])).join(',') + '}';
// Prometheus orders label sets pair by pair: by name, then by value (labels are kept sorted by name).
function OBS_cmpLabels(a, b) {
  const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
  for (let i = 0; i < Math.min(ka.length, kb.length); i++) {
    if (ka[i] !== kb[i]) return ka[i] < kb[i] ? -1 : 1;
    if (a[ka[i]] !== b[kb[i]]) return a[ka[i]] < b[kb[i]] ? -1 : 1;
  }
  return ka.length - kb.length;
}
let OBS__db = null;
const OBS_db = () => OBS__db || (OBS__db = OBS_build());

// OpenMetrics text with timestamps, one metric family at a time, for `promtool tsdb create-blocks-from openmetrics`.
function OBS_openmetrics(series) {
  const fam = {};
  for (const s of series) (fam[s.labels.__name__] = fam[s.labels.__name__] || []).push(s);
  let out = '';
  for (const name of Object.keys(fam).sort()) {
    out += '# TYPE ' + name + ' gauge\n';
    for (const s of fam[name]) {
      const lbl = Object.keys(s.labels).filter(k => k !== '__name__').sort().map(k => k + '="' + s.labels[k] + '"').join(',');
      for (let i = 0; i < s.t.length; i++) out += name + '{' + lbl + '} ' + OBS_fmt(s.v[i]) + ' ' + (s.t[i] / 1000) + '\n';
    }
  }
  return out + '# EOF\n';
}

;
// A PromQL engine over the synthetic series in obsdata.js: lexer, parser with type checking, evaluator (instant, range, subqueries).
// Pure: no DOM, no clock (the lab's "now" is OBS_NOW), deterministic. It follows Prometheus 3.17 (December 2026): left-open range
// selectors and lookback, 5 minute lookback delta, rate() extrapolation, counter resets, Kahan sums, vector matching rules and the
// error texts of the HTTP API. scripts/observability-vs-real.mjs checks it against a real Prometheus. KNOWN simplifications:
//   - no native histograms (histogram_count() and friends return nothing), no experimental functions, no anchored/smoothed modifiers
//   - no stale markers (the loaded data has none, so a dead target's series fade out after the lookback delta instead of at once)
//   - regular expressions use the JavaScript engine (RE2 differs on exotic patterns); regexp error texts cover the common cases
const OBS_LOOKBACK_MS = 300000, OBS_SUBQ_STEP_MS = 60000; // --query.lookback-delta (5m); default subquery step = global evaluation_interval (1m)

function OBS_Err(type, msg) { this.type = type; this.msg = msg; }
const OBS_KEYWORDS = new Set(['and', 'or', 'unless', 'by', 'without', 'on', 'ignoring', 'group_left', 'group_right', 'offset', 'bool', 'atan2']);
const OBS_AGGS = new Set(['sum', 'min', 'max', 'avg', 'group', 'stddev', 'stdvar', 'count', 'count_values', 'bottomk', 'topk', 'quantile']);
const OBS_EXP_AGGS = new Set(['limitk', 'limit_ratio']);
const OBS_EXP_FUNCS = new Set(['mad_over_time', 'ts_of_min_over_time', 'ts_of_max_over_time', 'ts_of_last_over_time', 'ts_of_first_over_time', 'sort_by_label', 'sort_by_label_desc', 'info', 'double_exponential_smoothing', 'integral', 'histogram_quantiles', 'max_of', 'min_of']);
const OBS_NATIVE = new Set(['histogram_count', 'histogram_sum', 'histogram_avg', 'histogram_fraction', 'histogram_stddev', 'histogram_stdvar']);
const OBS_UNIT_MS = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000, y: 31536000000 };
const OBS_TYPE_NAME = { scalar: 'scalar', string: 'string', vector: 'instant vector', matrix: 'range vector' };

// name -> [argument types, result type, extra]. 'vector?' marks an optional trailing argument.
const OBS_FN = (() => {
  const F = {}, def = (names, args, ret, o = {}) => names.split(' ').forEach(n => { F[n] = { args, ret, ...o }; });
  def('abs ceil floor exp sqrt ln log2 log10 sgn sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh deg rad', ['vector'], 'vector');
  def('round', ['vector', 'scalar?'], 'vector'); def('clamp', ['vector', 'scalar', 'scalar'], 'vector'); def('clamp_min clamp_max', ['vector', 'scalar'], 'vector');
  def('rate irate increase delta idelta deriv resets changes', ['matrix'], 'vector'); def('predict_linear', ['matrix', 'scalar'], 'vector');
  def('avg_over_time min_over_time max_over_time sum_over_time count_over_time stddev_over_time stdvar_over_time last_over_time first_over_time present_over_time', ['matrix'], 'vector');
  def('quantile_over_time', ['scalar', 'matrix'], 'vector'); def('histogram_quantile', ['scalar', 'vector'], 'vector');
  def('absent', ['vector'], 'vector'); def('absent_over_time', ['matrix'], 'vector'); def('scalar', ['vector'], 'scalar'); def('vector', ['scalar'], 'vector');
  def('time', [], 'scalar'); def('pi', [], 'scalar'); def('timestamp', ['vector'], 'vector');
  def('label_replace', ['vector', 'string', 'string', 'string', 'string'], 'vector'); def('label_join', ['vector', 'string', 'string', 'string...'], 'vector');
  def('sort sort_desc', ['vector'], 'vector'); def('day_of_month day_of_week day_of_year days_in_month hour minute month year', ['vector?'], 'vector');
  def('histogram_count histogram_sum histogram_avg histogram_stddev histogram_stdvar', ['vector'], 'vector'); def('histogram_fraction', ['scalar', 'scalar', 'vector'], 'vector');
  return F;
})();

/* ---------- lexer ---------- */
function OBS_lex(src) {
  const T = []; let i = 0, depth = 0, brace = 0, bracket = 0; const n = src.length;
  const err = (pos, msg) => { throw new OBS_Err('parse', { pos, msg }); };
  const push = (t, v, pos, end) => T.push({ t, v, pos, end });
  while (i < n) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1, s = '';
      while (j < n && src[j] !== c) {
        if (src[j] === '\\' && c !== '`') { const e = src[j + 1]; const map = { n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'", a: '\x07', b: '\b', f: '\f', v: '\v' }; if (e in map) { s += map[e]; j += 2; continue; } err(j, 'unknown escape sequence ' + (e === undefined ? 'U+FFFFFFFFFFFFFFFF' : JSON.stringify(e).replace(/"/g, "'"))); }
        s += src[j++];
      }
      if (j >= n) err(n, 'unterminated quoted string');
      push('str', s, i, j + 1); i = j + 1; continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const m = /^(0[xX][0-9a-fA-F]+|[0-9_]*\.?[0-9_]*(?:[eE][+-]?[0-9]+)?)/.exec(src.slice(i))[0];
      let j = i + m.length;
      if (/[a-zA-Z]/.test(src[j] || '') && !/^0[xX]/.test(m)) { // a duration such as 5m or 1h30m
        const d = /^(?:[0-9]+(?:ms|s|m|h|d|w|y))+/.exec(src.slice(i));
        if (d && !/[a-zA-Z0-9_]/.test(src[i + d[0].length] || '')) { push('dur', d[0], i, i + d[0].length); i += d[0].length; continue; }
        if (m.includes('.')) err(i, 'unknown unit "." in duration ' + JSON.stringify(/^[0-9.]+[a-zA-Z]+/.exec(src.slice(i))[0]));
        err(i, 'bad number or duration syntax: ' + JSON.stringify(m));
      }
      push('num', Number(m.replace(/_/g, '')), i, j); i = j; continue;
    }
    if (c === ':' && bracket > 0) { push(':', c, i, i + 1); i++; continue; }
    if (/[A-Za-z_:]/.test(c)) {
      const m = /^[A-Za-z_:][A-Za-z0-9_:]*/.exec(src.slice(i))[0], low = m.toLowerCase();
      if (low === 'inf' || low === 'nan') push('num', low === 'inf' ? Infinity : NaN, i, i + m.length);
      else if (OBS_KEYWORDS.has(low)) push('kw', low, i, i + m.length);
      else push('id', m, i, i + m.length);
      i += m.length; continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '=~', '!~'].includes(two)) { push('op', two, i, i + 2); i += 2; continue; }
    if ('+-*/%^=<>'.includes(c)) { push('op', c, i, i + 1); i++; continue; }
    if (c === '(') { depth++; push('(', c, i, i + 1); i++; continue; }
    if (c === ')') { if (depth === 0) err(i + 1, "unexpected right parenthesis ')'"); depth--; push(')', c, i, i + 1); i++; continue; }
    if (c === '{') { brace++; push('{', c, i, i + 1); i++; continue; }
    if (c === '}') { if (brace === 0) err(i, "unexpected right brace '}'"); brace--; push('}', c, i, i + 1); i++; continue; }
    if (c === '[') bracket++; if (c === ']') bracket = Math.max(0, bracket - 1);
    if (c === '[' || c === ']' || c === ',' || c === '@' || c === ':') { push(c, c, i, i + 1); i++; continue; }
    err(i, "unexpected character: " + JSON.stringify(c).replace(/^"|"$/g, "'"));
  }
  T.eofDepth = depth; T.eofBrace = brace;
  push('eof', '', n, n);
  return T;
}
const OBS_dur = s => { let ms = 0; for (const m of s.matchAll(/([0-9]+)(ms|s|m|h|d|w|y)/g)) ms += Number(m[1]) * OBS_UNIT_MS[m[2]]; return ms; };

/* ---------- parser ---------- */
function OBS_parse(src) {
  if (!src.trim()) throw new OBS_Err('parse', { pos: -1, msg: 'no expression found in input' });
  const T = OBS_lex(src); let p = 0;
  const E = (pos, msg) => { throw new OBS_Err('parse', { pos, msg }); };
  const peek = () => T[p], next = () => T[p++];
  const desc = t => t.t === 'eof' ? 'end of input' : t.t === 'id' ? 'identifier ' + JSON.stringify(t.v) : t.t === 'kw' ? (t.v === 'atan2' ? '<op:atan2>' : '<' + t.v + '>') : t.t === 'op' ? '<op:' + t.v + '>' : t.t === 'num' ? 'number ' + JSON.stringify(src.slice(t.pos, t.end)) : t.t === 'dur' ? 'duration ' + JSON.stringify(t.v) : t.t === 'str' ? 'string ' + JSON.stringify(t.v) : { '(': "left parenthesis '('", ')': "right parenthesis ')'", '[': "left bracket '['", ']': "right bracket ']'", '{': "left brace '{'", '}': "right brace '}'", ',': "comma ','", '@': '<op:@>', ':': "colon ':'" }[t.t];
  const unexpected = (t, ctx) => { if (t.t === 'eof') { if (T.eofDepth > 0 && !ctx) E(src.length, 'unclosed left parenthesis'); } E(t.pos, 'unexpected ' + desc(t) + (ctx ? ' ' + ctx : '')); };
  const eofCheck = () => { if (peek().t === 'eof') { if (T.eofDepth > 0) E(src.length, 'unclosed left parenthesis'); } };
  const expect = (t, ctx) => { eofCheck(); const k = peek(); if (k.t !== t) unexpected(k, ctx); return next(); };
  const PREC = { or: 1, and: 2, unless: 2, '==': 3, '!=': 3, '<': 3, '>': 3, '<=': 3, '>=': 3, '+': 4, '-': 4, '*': 5, '/': 5, '%': 5, atan2: 5, '^': 6 };
  const binOp = t => (t.t === 'op' || t.t === 'kw') && PREC[t.v] ? t.v : null;
  const isCmp = o => ['==', '!=', '<', '>', '<=', '>='].includes(o), isSet = o => ['and', 'or', 'unless'].includes(o);

  function parseExpr(minPrec) {
    let lhs = parseUnary();
    for (;;) {
      const t = peek(), op = binOp(t); if (!op || PREC[op] < minPrec) break;
      next();
      let bool = false, matching = { card: 'one-to-one', on: false, labels: [], include: [] };
      if (peek().t === 'kw' && peek().v === 'bool') { next(); bool = true; }
      if (peek().t === 'kw' && (peek().v === 'on' || peek().v === 'ignoring')) { matching.on = next().v === 'on'; matching.labels = parseLabelList(); matching.hasMatch = true;
        if (peek().t === 'kw' && (peek().v === 'group_left' || peek().v === 'group_right')) { matching.card = next().v === 'group_left' ? 'many-to-one' : 'one-to-many'; matching.include = peek().t === '(' ? parseLabelList() : []; } }
      else if (peek().t === 'kw' && (peek().v === 'group_left' || peek().v === 'group_right')) { matching.card = next().v === 'group_left' ? 'many-to-one' : 'one-to-many'; matching.include = peek().t === '(' ? parseLabelList() : []; }
      eofCheck(); if (peek().t === 'eof') unexpected(peek());
      const rhs = parseExpr(op === '^' ? PREC[op] : PREC[op] + 1);
      lhs = checkBinary({ k: 'bin', op, bool, matching, lhs, rhs, pos: lhs.pos, opPos: t.pos, end: rhs.end });
    }
    return lhs;
  }
  function checkBinary(n) {
    const lt = n.lhs.type, rt = n.rhs.type;
    if (lt !== 'scalar' && lt !== 'vector') E(n.lhs.pos, 'binary expression must contain only scalar and instant vector types');
    if (rt !== 'scalar' && rt !== 'vector') E(n.rhs.pos, 'binary expression must contain only scalar and instant vector types');
    if ((lt !== 'vector' || rt !== 'vector') && n.matching.hasMatch) E(n.pos, 'vector matching only allowed between instant vectors');
    if (lt === 'vector' && rt === 'vector') {
      if (isSet(n.op)) { if (n.matching.card !== 'one-to-one') E(n.pos, 'no grouping allowed for "' + n.op + '" operation'); }
      if (n.matching.card !== 'one-to-one') for (const l of n.matching.include) if (n.matching.on && n.matching.labels.includes(l)) E(n.pos, 'label "' + l + '" must not occur in ON and GROUP clause at once');
    }
    if ((lt === 'scalar' || rt === 'scalar') && isSet(n.op)) E(n.pos, 'set operator "' + n.op + '" not allowed in binary scalar expression');
    if (lt === 'scalar' && rt === 'scalar' && isCmp(n.op) && !n.bool) E(n.opPos, 'comparisons between scalars must use BOOL modifier');
    if (n.bool && !isCmp(n.op)) E(n.pos, 'bool modifier can only be used on comparison operators');
    n.type = lt === 'scalar' && rt === 'scalar' ? 'scalar' : 'vector';
    return n;
  }
  function parseLabelList() {
    expect('(', 'in grouping opts, expected "("'); const out = [];
    for (;;) {
      eofCheck(); const t = peek();
      if (t.t === ')') { next(); break; }
      if (t.t === 'id' || t.t === 'str') { next(); out.push(t.v); } else unexpected(t, 'in grouping opts, expected label');
      eofCheck(); if (peek().t === ',') next(); else if (peek().t !== ')') unexpected(peek(), 'in grouping opts, expected "," or ")"');
    }
    return out;
  }
  function parseUnary() {
    const t = peek();
    if (t.t === 'op' && (t.v === '-' || t.v === '+')) {
      next(); const e = parseExpr(PREC['^']);
      if (e.type !== 'scalar' && e.type !== 'vector') E(t.pos, 'unary expression only allowed on expressions of type scalar or instant vector, got "' + OBS_TYPE_NAME[e.type] + '"');
      return { k: 'unary', op: t.v, e, type: e.type, pos: t.pos, end: e.end };
    }
    return parsePostfix(parsePrimary());
  }
  function parseMatchers() {
    const ms = []; expect('{');
    for (;;) {
      if (peek().t === 'eof') E(src.length, 'unexpected end of input inside braces');
      if (peek().t === '}') { next(); break; }
      const l = next(); if (l.t !== 'id' && l.t !== 'str') E(l.pos, 'unexpected ' + (l.t === '}' ? '"}"' : desc(l)) + ' in label matching, expected identifier or "}"');
      const o = peek(); if (!(o.t === 'op' && ['=', '!=', '=~', '!~'].includes(o.v))) { if (o.t === 'eof') E(src.length, 'unexpected end of input inside braces'); E(o.pos, 'unexpected ' + (o.t === '}' ? '"}"' : desc(o)) + ' in label matching, expected label matching operator'); } next();
      const v = peek(); if (v.t !== 'str') { if (v.t === 'eof') E(src.length, 'unexpected end of input inside braces'); E(v.pos, 'unexpected ' + (v.t === '}' ? '"}"' : desc(v)) + ' in label matching, expected string'); } next();
      if (o.v === '=~' || o.v === '!~') OBS_checkRegex(v.v, l.pos, E);
      ms.push({ name: l.v, op: o.v, value: v.v });
      if (peek().t === ',') next(); else if (peek().t !== '}') { if (peek().t === 'eof') E(src.length, 'unexpected end of input inside braces'); unexpected(peek(), 'in label matching, expected "," or "}"'); }
    }
    return ms;
  }
  function parsePrimary() {
    const t = peek();
    if (t.t === 'eof') unexpected(t);
    if (t.t === 'num') { next(); return { k: 'num', v: t.v, type: 'scalar', pos: t.pos, end: t.end }; }
    if (t.t === 'dur') { next(); return { k: 'num', v: OBS_dur(t.v) / 1000, type: 'scalar', pos: t.pos, end: t.end }; }
    if (t.t === 'str') { next(); return { k: 'str', v: t.v, type: 'string', pos: t.pos, end: t.end }; }
    if (t.t === '(') { next(); const e = parseExpr(1); const c = expect(')'); return { k: 'paren', e, type: e.type, pos: t.pos, end: c.end }; }
    if (t.t === '{') { const ms = parseMatchers(); return vecSel(null, ms, t.pos, T[p - 1].end); }
    if (t.t === 'id') {
      const low = t.v.toLowerCase();
      if (OBS_AGGS.has(low)) return parseAgg(low);
      if (OBS_EXP_AGGS.has(low)) E(t.pos, low + '() is experimental and must be enabled with --enable-feature=promql-experimental-functions');
      if (T[p + 1].t === '(') return parseCall();
      next(); let ms = []; let end = t.end;
      if (peek().t === '{') { ms = parseMatchers(); end = T[p - 1].end; }
      return vecSel(t.v, ms, t.pos, end);
    }
    unexpected(t);
  }
  function vecSel(name, ms, pos, end) {
    if (name !== null && ms.some(m => m.name === '__name__')) E(pos, 'metric name must not be set twice: ' + JSON.stringify(name) + ' or ' + JSON.stringify(ms.find(m => m.name === '__name__').value));
    if (!ms.some(m => !OBS_matchEmpty(m)) && !name) E(pos, 'vector selector must contain at least one non-empty matcher');
    const all = name === null ? ms : [{ name: '__name__', op: '=', value: name }, ...ms];
    return { k: 'sel', name, matchers: all, offset: 0, at: null, type: 'vector', pos, end };
  }
  function parseCall() {
    const t = next(), name = t.v, f = OBS_FN[name]; next(); // name, '('
    if (!f) { if (OBS_EXP_FUNCS.has(name)) E(t.pos, 'function ' + JSON.stringify(name) + ' is not enabled'); E(t.pos, 'unknown function with name ' + JSON.stringify(name)); }
    const args = [];
    eofCheck();
    if (peek().t !== ')') for (;;) { args.push(parseExpr(1)); eofCheck(); if (peek().t === ',') { next(); eofCheck(); continue; } break; }
    const close = expect(')');
    const spec = f.args, last = spec[spec.length - 1] || '', variadic = last.endsWith('...'), optional = last.endsWith('?'), min = spec.length - (variadic || optional ? 1 : 0), max = variadic ? Infinity : spec.length;
    if (args.length < min || args.length > max) E(t.pos, (variadic ? 'expected at least ' + (min + (variadic ? 0 : 0)) : 'expected ' + (optional ? 'at most ' + max : min)) + ' argument(s) in call to ' + JSON.stringify(name) + ', got ' + args.length);
    args.forEach((a, i) => { const want = (spec[Math.min(i, spec.length - 1)] || '').replace(/[?]|\.\.\./g, ''); if (a.type !== want) E(a.pos, 'expected type ' + OBS_TYPE_NAME[want] + ' in call to function ' + JSON.stringify(name) + ', got ' + OBS_TYPE_NAME[a.type]); });
    return { k: 'call', name, args, type: f.ret, pos: t.pos, end: close.end };
  }
  function parseAgg(op) {
    const t = next(); let by = null, without = false;
    const group = () => { const w = next(); without = w.v === 'without'; by = parseLabelList(); };
    if (peek().t === 'kw' && (peek().v === 'by' || peek().v === 'without')) group();
    if (peek().t !== '(') { if (peek().t === 'eof') E(src.length, 'unexpected end of input in grouping opts, expected "("'); unexpected(peek(), 'in aggregation, expected "("'); }
    next(); const args = [];
    eofCheck();
    for (;;) { args.push(parseExpr(1)); eofCheck(); if (peek().t === ',') { next(); continue; } break; }
    const close = expect(')');
    if (by === null && peek().t === 'kw' && (peek().v === 'by' || peek().v === 'without')) group();
    const needs = ['topk', 'bottomk', 'quantile', 'count_values'].includes(op) ? 2 : 1;
    if (args.length !== needs) E(t.pos, 'wrong number of arguments for aggregate expression provided, expected ' + needs + ', got ' + args.length);
    const expr = args[needs - 1], param = needs === 2 ? args[0] : null;
    if (expr.type !== 'vector') E(expr.pos, 'expected type instant vector in aggregation expression, got ' + OBS_TYPE_NAME[expr.type]);
    if (param) { const want = op === 'count_values' ? 'string' : 'scalar'; if (param.type !== want) E(param.pos, 'expected type ' + want + ' in aggregation parameter, got ' + OBS_TYPE_NAME[param.type]); }
    return { k: 'agg', op, param, e: expr, by: by || [], hasBy: by !== null, without, type: 'vector', pos: t.pos, end: close.end };
  }
  function parsePostfix(n) {
    let sawOffset = false;
    for (;;) {
      const t = peek();
      if (t.t === '[') {
        if (sawOffset && n.k === 'sel') E(t.pos, 'no offset modifiers allowed before range');
        if (n.type === 'matrix') E(t.pos, 'ranges only allowed for vector selectors');
        next(); eofCheck();
        const d = peek(); if (d.t === 'eof') E(src.length, 'unexpected end of input in duration expression');
        if (d.t !== 'dur' && d.t !== 'num') unexpected(d, 'in duration expression');
        next(); const range = d.t === 'dur' ? OBS_dur(d.v) : d.v * 1000; if (range <= 0) E(d.pos, 'duration must be greater than 0');
        if (peek().t === ':') {
          next(); let step = 0; if (peek().t === 'dur' || peek().t === 'num') { const s = next(); step = s.t === 'dur' ? OBS_dur(s.v) : s.v * 1000; if (step <= 0) E(s.pos, 'duration must be greater than 0'); }
          if (peek().t === 'eof') E(src.length, 'unclosed left bracket'); if (peek().t !== ']') unexpected(peek());
          const c = next(); if (n.type !== 'vector' && n.type !== 'scalar') E(n.pos, 'subquery is only allowed on instant vector, got ' + OBS_TYPE_NAME[n.type] + ' instead');
          n = { k: 'sub', e: n, range, step, offset: 0, at: null, type: 'matrix', pos: n.pos, end: c.end }; continue;
        }
        if (peek().t === 'eof') E(src.length, 'unclosed left bracket'); if (peek().t !== ']') unexpected(peek(), 'in duration expression');
        const c = next(); if (n.k !== 'sel') E(n.pos, 'ranges only allowed for vector selectors');
        n = { k: 'msel', sel: n, range, type: 'matrix', pos: n.pos, end: c.end }; continue;
      }
      if (t.t === 'kw' && t.v === 'offset') {
        const target = n.k === 'msel' ? n.sel : n; if (target.k !== 'sel' && target.k !== 'sub') E(t.pos, 'offset modifier must be preceded by an instant vector selector or range vector selector or a subquery');
        if (target.offsetSet) E(t.pos, 'offset may not be set multiple times'); next(); eofCheck();
        let neg = false; if (peek().t === 'op' && peek().v === '-') { next(); neg = true; }
        const d = peek(); if (d.t === 'eof') E(src.length, 'unexpected end of input in offset, expected number, duration, step(), or range()');
        if (d.t !== 'dur' && d.t !== 'num') E(d.pos, 'unexpected ' + desc(d) + ' in offset, expected number, duration, step(), or range()');
        next(); target.offset = (d.t === 'dur' ? OBS_dur(d.v) : d.v * 1000) * (neg ? -1 : 1); target.offsetSet = true; if (n.k === 'sel') sawOffset = true; n.end = d.end; continue;
      }
      if (t.t === '@') {
        const target = n.k === 'msel' ? n.sel : n; if (target.k !== 'sel' && target.k !== 'sub') E(t.pos, '@ modifier must be preceded by an instant vector selector or range vector selector or a subquery');
        if (target.at !== null) E(t.pos, '@ <timestamp> may not be set multiple times'); next(); eofCheck();
        let neg = false; if (peek().t === 'op' && peek().v === '-') { next(); neg = true; }
        const a = peek();
        if (a.t === 'num') { next(); target.at = { ts: a.v * (neg ? -1 : 1) }; }
        else if (a.t === 'id' && (a.v === 'start' || a.v === 'end') && T[p + 1].t === '(' && T[p + 2].t === ')') { next(); next(); next(); target.at = { fn: a.v }; }
        else if (a.t === 'eof') E(src.length, 'unexpected end of input in @, expected timestamp');
        else E(a.pos, 'unexpected ' + desc(a) + ' in @, expected timestamp');
        if (n.k === 'sel') sawOffset = sawOffset || false; continue;
      }
      break;
    }
    return n;
  }
  const root = parseExpr(1);
  if (peek().t !== 'eof') unexpected(peek());
  return root;
}
function OBS_matchEmpty(m) { try { return OBS_matcherTest(m, ''); } catch (e) { return false; } }
function OBS_re(v) { return new RegExp('^(?:' + v + ')$', 's'); }
function OBS_matcherTest(m, val) {
  switch (m.op) { case '=': return val === m.value; case '!=': return val !== m.value; case '=~': return (m.re || (m.re = OBS_re(m.value))).test(val); default: return !(m.re || (m.re = OBS_re(m.value))).test(val); }
}
// RE2-style texts for the mistakes people make; anything else gets a generic message.
function OBS_checkRegex(v, pos, E) {
  let depth = 0, cls = false;
  for (let i = 0; i < v.length; i++) { const c = v[i]; if (c === '\\') { i++; continue; } if (cls) { if (c === ']') cls = false; continue; } if (c === '[') cls = true; else if (c === '(') depth++; else if (c === ')') { if (--depth < 0) E(pos, 'error parsing regexp: unexpected ): `' + v + '`'); } }
  if (cls) E(pos, 'error parsing regexp: missing closing ]: `' + v.slice(v.lastIndexOf('[')) + '`');
  if (depth > 0) E(pos, 'error parsing regexp: missing closing ): `' + v + '`');
  if (/^[*+?]|\(\s*[*+?]|\|[*+?]/.test(v)) E(pos, 'error parsing regexp: missing argument to repetition operator: `' + (/[*+?]/.exec(v) || ['*'])[0] + '`');
  try { OBS_re(v); } catch (e) { E(pos, 'error parsing regexp: invalid or unsupported Perl syntax: `' + v + '`'); }
}

/* ---------- label helpers ---------- */
const OBS_q = s => JSON.stringify(s);
const OBS_lstr = l => '{' + Object.keys(l).sort().map(k => k + '=' + OBS_q(l[k])).join(', ') + '}'; // as Prometheus prints a label set in errors
const OBS_mstr = l => { const n = l.__name__ || '', r = Object.keys(l).filter(k => k !== '__name__').sort().map(k => k + '=' + OBS_q(l[k])).join(', '); return n + (r || !n ? '{' + r + '}' : ''); }; // promtool style
const OBS_nameless = l => { const o = Object.assign({}, l); delete o.__name__; return o; };
const OBS_lkey = l => Object.keys(l).sort().map(k => k + '\u0000' + l[k]).join('\u0001');
const OBS_pick = (l, names) => { const o = {}; for (const k of names) if (l[k] !== undefined && l[k] !== '') o[k] = l[k]; return o; };

/* ---------- evaluator ---------- */
function OBS_kahan(inc, sum, c) { const t = sum + inc; if (!Number.isFinite(t) && Math.abs(t) === Infinity) c = 0; else if (Math.abs(sum) >= Math.abs(inc)) c += (sum - t) + inc; else c += (inc - t) + sum; return [t, c]; }
function OBS_quantile(q, vals) {
  if (!vals.length || Number.isNaN(q)) return NaN; if (q < 0) return -Infinity; if (q > 1) return Infinity;
  const v = vals.slice().sort((a, b) => (Number.isNaN(a) ? -1 : Number.isNaN(b) ? 1 : a - b)), n = v.length, rank = q * (n - 1), lo = Math.max(0, Math.floor(rank)), hi = Math.min(n - 1, lo + 1), w = rank - Math.floor(rank);
  return v[lo] * (1 - w) + v[hi] * w;
}
// histogram_quantile over classic buckets: [{ub, count}] (port of bucketQuantile)
function OBS_bucketQuantile(q, buckets) {
  if (Number.isNaN(q)) return NaN; if (q < 0) return -Infinity; if (q > 1) return Infinity;
  buckets = buckets.slice().sort((a, b) => a.ub - b.ub);
  if (!buckets.length || buckets[buckets.length - 1].ub !== Infinity) return NaN;
  const co = []; for (const b of buckets) { if (co.length && co[co.length - 1].ub === b.ub) co[co.length - 1].count += b.count; else co.push({ ub: b.ub, count: b.count }); }
  buckets = co;
  let prev = 0; for (let i = 0; i < buckets.length; i++) { const c = buckets[i].count; if (c < prev) { if (Math.abs(c - prev) <= 1e-12 * (c + prev)) buckets[i].count = prev; else buckets[i].count = prev; } prev = buckets[i].count; }
  if (buckets.length < 2) return NaN;
  const obs = buckets[buckets.length - 1].count; if (obs === 0) return NaN;
  let rank = q * obs, b = 0; while (b < buckets.length - 1 && !(buckets[b].count >= rank)) b++;
  if (b === buckets.length - 1) return buckets[buckets.length - 2].ub;
  if (b === 0 && buckets[0].ub <= 0) return buckets[0].ub;
  let start = 0, end = buckets[b].ub, count = buckets[b].count;
  if (b > 0) { start = buckets[b - 1].ub; count -= buckets[b - 1].count; rank -= buckets[b - 1].count; }
  return start + (end - start) * (rank / count);
}
// rate(), increase() and delta(): the extrapolation of Prometheus' extrapolatedRate. pts: [[ms, value]], range in ms.
function OBS_extrapolatedRate(pts, rangeStart, rangeEnd, rangeMs, isCounter, isRate) {
  if (pts.length < 2) return null;
  let result = pts[pts.length - 1][1] - pts[0][1];
  if (isCounter) { let prev = pts[0][1]; for (let i = 1; i < pts.length; i++) { if (pts[i][1] < prev) result += prev; prev = pts[i][1]; } }
  let toStart = (pts[0][0] - rangeStart) / 1000; const toEnd0 = (rangeEnd - pts[pts.length - 1][0]) / 1000;
  const sampled = (pts[pts.length - 1][0] - pts[0][0]) / 1000, avg = sampled / (pts.length - 1), thr = avg * 1.1;
  let toEnd = toEnd0, ext = sampled;
  if (toStart >= thr) toStart = avg / 2;
  if (isCounter && result > 0 && pts[0][1] >= 0) { const toZero = sampled * (pts[0][1] / result); if (toZero < toStart) toStart = toZero; }
  ext += toStart;
  if (toEnd >= thr) toEnd = avg / 2;
  ext += toEnd;
  let factor = ext / sampled; if (isRate) factor /= rangeMs / 1000;
  return result * factor;
}
function OBS_linreg(pts, at) {
  let n = 0, sx = 0, cx = 0, sy = 0, cy = 0, sxy = 0, cxy = 0, sx2 = 0, cx2 = 0, constY = true; const y0 = pts[0][1];
  pts.forEach(([t, y], i) => { if (constY && i > 0 && y !== y0) constY = false; n++; const x = (t - at) / 1e3; [sx, cx] = OBS_kahan(x, sx, cx); [sy, cy] = OBS_kahan(y, sy, cy); [sxy, cxy] = OBS_kahan(x * y, sxy, cxy); [sx2, cx2] = OBS_kahan(x * x, sx2, cx2); });
  if (constY) return Math.abs(y0) === Infinity ? [NaN, NaN] : [0, y0];
  sx += cx; sy += cy; sxy += cxy; sx2 += cx2;
  const cov = sxy - sx * sy / n, vx = sx2 - sx * sx / n, slope = cov / vx;
  return [slope, sy / n - slope * sx / n];
}

function OBS_seriesFor(ev, matchers) {
  const key = JSON.stringify(matchers.map(m => [m.name, m.op, m.value])); ev.cache = ev.cache || {};
  return ev.cache[key] || (ev.cache[key] = ev.db.filter(s => matchers.every(m => OBS_matcherTest(m, s.labels[m.name] === undefined ? '' : s.labels[m.name]))));
}
function OBS_evalTime(ev, node, ts) { // the timestamp a selector reads at: @ replaces the query time, offset moves it back
  let t = ts;
  if (node.at) t = node.at.fn ? (node.at.fn === 'start' ? ev.start : ev.end) : Math.round(node.at.ts * 1000);
  return t - node.offset;
}
// index of the last sample with time <= t (or -1)
function OBS_upto(arr, t) { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] <= t) lo = m + 1; else hi = m; } return lo - 1; }

function OBS_eval(ev, n, ts) {
  switch (n.k) {
    case 'num': return { k: 'scalar', v: n.v };
    case 'str': return { k: 'string', v: n.v };
    case 'paren': return OBS_eval(ev, n.e, ts);
    case 'unary': { const v = OBS_eval(ev, n.e, ts); if (n.op === '+') return v; return v.k === 'scalar' ? { k: 'scalar', v: -v.v } : { k: 'vector', s: v.s.map(x => ({ l: OBS_nameless(x.l), v: -x.v })) }; }
    case 'sel': {
      const t = OBS_evalTime(ev, n, ts), out = [];
      for (const s of OBS_seriesFor(ev, n.matchers)) { const i = OBS_upto(s.t, t); if (i >= 0 && s.t[i] > t - OBS_LOOKBACK_MS) out.push({ l: s.labels, v: s.v[i] }); }
      return { k: 'vector', s: out };
    }
    case 'msel': case 'sub': return { k: 'matrix', s: OBS_window(ev, n, ts).map(w => ({ l: w.l, p: w.p })) };
    case 'agg': return OBS_agg(ev, n, ts);
    case 'bin': return OBS_bin(ev, n, ts);
    case 'call': return OBS_call(ev, n, ts);
  }
  throw new OBS_Err('execution', 'unsupported expression');
}
// the points a range vector holds at ts: [{l, p: [[ms, v]], rs, re, range}]
function OBS_window(ev, n, ts) {
  const inner = n.k === 'msel' ? n.sel : n, re = OBS_evalTime(ev, inner, ts), rs = re - (n.range), out = [];
  if (n.k === 'msel') {
    for (const s of OBS_seriesFor(ev, n.sel.matchers)) { const hi = OBS_upto(s.t, re), p = []; for (let i = hi; i >= 0 && s.t[i] > rs; i--) p.unshift([s.t[i], s.v[i]]); if (p.length) out.push({ l: s.labels, p, rs, re, range: n.range }); }
    return out;
  }
  const step = n.step || OBS_SUBQ_STEP_MS; let first = Math.floor(rs / step) * step; if (first <= rs) first += step;
  const by = new Map();
  for (let t = first; t <= re; t += step) {
    const v = OBS_eval(ev, n.e, t), items = v.k === 'scalar' ? [{ l: {}, v: v.v }] : v.s;
    for (const x of items) { const k = OBS_lkey(x.l); if (!by.has(k)) by.set(k, { l: x.l, p: [] }); by.get(k).p.push([t, x.v]); }
  }
  for (const w of by.values()) out.push({ ...w, rs, re, range: n.range });
  return out;
}
function OBS_warn(ev, n, msg, kind) { const p = OBS_posStr(ev.src, n.pos), m = (kind === 'info' ? 'PromQL info: ' : 'PromQL warning: ') + msg + ' (' + p + ')', list = kind === 'info' ? ev.infos : ev.warnings; if (!list.includes(m)) list.push(m); }
function OBS_posStr(src, pos) { const before = src.slice(0, pos), line = before.split('\n').length, col = pos - (before.lastIndexOf('\n') + 1) + 1; return line + ':' + col; }

function OBS_groupKey(l, n) { return OBS_lkey(n.without ? Object.fromEntries(Object.entries(l).filter(([k]) => k !== '__name__' && !n.by.includes(k))) : OBS_pick(l, n.by)); }
function OBS_groupLabels(l, n) { return n.without ? Object.fromEntries(Object.entries(l).filter(([k]) => k !== '__name__' && !n.by.includes(k))) : OBS_pick(l, n.by); }
function OBS_agg(ev, n, ts) {
  const v = OBS_eval(ev, n.e, ts), groups = new Map();
  let param = null; if (n.param) { const pv = OBS_eval(ev, n.param, ts); param = pv.v; }
  for (const x of v.s) { const k = OBS_groupKey(x.l, n); if (!groups.has(k)) groups.set(k, { l: OBS_groupLabels(x.l, n), items: [] }); groups.get(k).items.push(x); }
  const out = [];
  if (n.op === 'topk' || n.op === 'bottomk') {
    if (Number.isNaN(param)) throw new OBS_Err('execution', 'Parameter value is NaN');
    const k = Math.trunc(param), top = n.op === 'topk';
    // a port of Prometheus' heap: it decides the order of equal values, so ties come out as they do in the real thing
    const less = top ? (a, b) => (Number.isNaN(a.v) ? true : a.v < b.v) : (a, b) => (Number.isNaN(a.v) ? true : a.v > b.v);
    const up = (h, j) => { for (;;) { const i = Math.trunc((j - 1) / 2); if (i === j || !less(h[j], h[i])) break; [h[i], h[j]] = [h[j], h[i]]; j = i; } };
    const down = (h, i0) => { let i = i0; const n = h.length; for (;;) { const j1 = 2 * i + 1; if (j1 >= n) break; let j = j1; if (j1 + 1 < n && less(h[j1 + 1], h[j1])) j = j1 + 1; if (!less(h[j], h[i])) break; [h[i], h[j]] = [h[j], h[i]]; i = j; } return i > i0; };
    for (const g of groups.values()) {
      if (k < 1) continue;
      const heap = [];
      for (const x of g.items) {
        if (heap.length < k) { heap.push(x); up(heap, heap.length - 1); }
        else if (top ? (heap[0].v < x.v || (Number.isNaN(heap[0].v) && !Number.isNaN(x.v))) : (heap[0].v > x.v || (Number.isNaN(heap[0].v) && !Number.isNaN(x.v)))) { heap[0] = x; if (k > 1) down(heap, 0); }
      }
      for (let a = 1; a < heap.length; a++) for (let b = a; b > 0 && less(heap[b - 1], heap[b]); b--) [heap[b], heap[b - 1]] = [heap[b - 1], heap[b]]; // sort.Sort(sort.Reverse(heap)): insertion sort
      out.push(...heap.map(h => ({ l: h.l, v: h.v })));
    }
    return { k: 'vector', s: out, ordered: true };
  }
  if (n.op === 'count_values') {
    const by = new Map();
    for (const g of groups.values()) for (const x of g.items) { const s = OBS_fmt(x.v), l = Object.assign({}, g.l, { [param]: s }), key = OBS_lkey(l); if (!by.has(key)) by.set(key, { l, v: 0 }); by.get(key).v++; }
    return { k: 'vector', s: [...by.values()] };
  }
  for (const g of groups.values()) {
    const vals = g.items.map(x => x.v); let r;
    switch (n.op) {
      case 'sum': { let s = 0, c = 0; for (const x of vals) [s, c] = OBS_kahan(x, s, c); r = Number.isFinite(s) ? s + c : s; break; }
      case 'avg': { let mean = 0, c = 0, cnt = 0, inf = false; for (const x of vals) { cnt++; if (!Number.isFinite(mean) && !Number.isNaN(mean)) { if (Number.isFinite(x) || Number.isNaN(x) || Math.sign(x) !== Math.sign(mean)) { /* keep */ } continue; } const q = (cnt - 1) / cnt; [mean, c] = OBS_kahan(x / cnt, q * mean, q * c); } r = Number.isFinite(mean) ? mean + c : mean; break; }
      case 'count': r = vals.length; break;
      case 'group': r = 1; break;
      case 'min': r = vals.reduce((a, b) => (Number.isNaN(a) || b < a ? b : a)); break;
      case 'max': r = vals.reduce((a, b) => (Number.isNaN(a) || b > a ? b : a)); break;
      case 'stddev': case 'stdvar': { let cnt = 0, mean = 0, c = 0, m2 = 0, cm = 0; for (const x of vals) { cnt++; const d = x - (mean + c); [mean, c] = OBS_kahan(d / cnt, mean, c); [m2, cm] = OBS_kahan(d * (x - (mean + c)), m2, cm); } const sv = (m2 + cm) / cnt; r = n.op === 'stdvar' ? sv : Math.sqrt(sv); break; }
      case 'quantile': r = OBS_quantile(param, vals); if (g === [...groups.values()][0] && (param < 0 || param > 1)) OBS_warn(ev, n.param, 'quantile value should be between 0 and 1, got ' + OBS_fmt(param)); break;
    }
    out.push({ l: g.l, v: r });
  }
  return { k: 'vector', s: out };
}

const OBS_ARITH = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => (b === 0 || Math.abs(a) === Infinity ? NaN : a % b), '^': (a, b) => Math.pow(a, b), atan2: (a, b) => Math.atan2(a, b) };
const OBS_CMP = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b };
function OBS_bin(ev, n, ts) {
  const L = OBS_eval(ev, n.lhs, ts), R = OBS_eval(ev, n.rhs, ts), op = n.op, cmp = !!OBS_CMP[op];
  const apply = (a, b) => { if (cmp) { const t = OBS_CMP[op](a, b); return n.bool ? [true, t ? 1 : 0] : [t, a]; } return [true, OBS_ARITH[op](a, b)]; };
  if (L.k === 'scalar' && R.k === 'scalar') return { k: 'scalar', v: apply(L.v, R.v)[1] };
  if (L.k === 'scalar' || R.k === 'scalar') {
    const sc = L.k === 'scalar' ? L.v : R.v, vec = L.k === 'scalar' ? R : L, out = [];
    for (const x of vec.s) { const [keep, val] = L.k === 'scalar' ? (cmp && !n.bool ? [OBS_CMP[op](sc, x.v), x.v] : apply(sc, x.v)) : apply(x.v, sc); if (!keep) continue; out.push({ l: !cmp || n.bool ? OBS_nameless(x.l) : x.l, v: val }); }
    return { k: 'vector', s: out };
  }
  const m = n.matching, sig = l => (m.on ? OBS_lkey(OBS_pick(l, m.labels)) : OBS_lkey(Object.fromEntries(Object.entries(l).filter(([k]) => k !== '__name__' && !m.labels.includes(k)))));
  if (op === 'and' || op === 'unless') { const set = new Set(R.s.map(x => sig(x.l))); return { k: 'vector', s: L.s.filter(x => set.has(sig(x.l)) === (op === 'and')) }; }
  if (op === 'or') { const set = new Set(L.s.map(x => sig(x.l))); return { k: 'vector', s: [...L.s, ...R.s.filter(x => !set.has(sig(x.l)))] }; }
  let lhs = L.s, rhs = R.s, card = m.card; if (card === 'one-to-many') { lhs = R.s; rhs = L.s; card = 'many-to-one'; }
  const right = new Map(), matched = new Map(), out = [], matchedLabels = l => (m.on ? OBS_pick(l, m.labels) : Object.fromEntries(Object.entries(l).filter(([k]) => k !== '__name__' && !m.labels.includes(k))));
  for (const rs of rhs) { const s = sig(rs.l); if (right.has(s)) throw new OBS_Err('execution', 'found duplicate series for the match group ' + OBS_lstr(matchedLabels(rs.l)) + ' on the ' + (m.card === 'one-to-many' ? 'left' : 'right') + ' hand-side of the operation: [' + OBS_lstr(right.get(s).l) + ', ' + OBS_lstr(rs.l) + '];many-to-many matching not allowed: matching labels must be unique on one side'); right.set(s, rs); }
  for (const ls of lhs) {
    const s = sig(ls.l), rs = right.get(s); if (!rs) continue;
    let fl = ls.v, fr = rs.v; if (m.card === 'one-to-many') [fl, fr] = [fr, fl];
    const [keep, val] = apply(fl, fr); if (!keep) continue;
    let l = Object.assign({}, ls.l);
    if (!cmp || n.bool) delete l.__name__;
    if (card === 'one-to-one') l = m.on ? OBS_pick(l, m.labels.concat(m.on && m.labels.includes('__name__') ? ['__name__'] : [])) : Object.fromEntries(Object.entries(l).filter(([k]) => !m.labels.includes(k)));
    for (const k of m.include) { if (rs.l[k] !== undefined && rs.l[k] !== '') l[k] = rs.l[k]; else delete l[k]; }
    const lk = OBS_lkey(l);
    if (card === 'one-to-one') { if (matched.has(s)) throw new OBS_Err('execution', 'multiple matches for labels: many-to-one matching must be explicit (group_left/group_right)'); matched.set(s, null); }
    else { if (!matched.has(s)) matched.set(s, new Set()); if (matched.get(s).has(lk)) throw new OBS_Err('execution', 'multiple matches for labels: grouping labels must ensure unique matches'); matched.get(s).add(lk); }
    out.push({ l, v: val });
  }
  return { k: 'vector', s: out };
}

function OBS_call(ev, n, ts) {
  const f = n.name, A = n.args;
  const vec = i => OBS_eval(ev, A[i], ts), num = i => OBS_eval(ev, A[i], ts).v;
  const map1 = fn => ({ k: 'vector', s: vec(0).s.map(x => ({ l: OBS_nameless(x.l), v: fn(x.v) })) });
  const math = { abs: Math.abs, ceil: Math.ceil, floor: Math.floor, exp: Math.exp, sqrt: Math.sqrt, ln: Math.log, log2: Math.log2, log10: Math.log10, sgn: v => (Number.isNaN(v) ? v : v > 0 ? 1 : v < 0 ? -1 : 0), sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh, deg: v => v * 180 / Math.PI, rad: v => v * Math.PI / 180 };
  if (math[f]) return map1(math[f]);
  switch (f) {
    case 'time': return { k: 'scalar', v: ts / 1000 };
    case 'pi': return { k: 'scalar', v: Math.PI };
    case 'vector': return { k: 'vector', s: [{ l: {}, v: num(0) }] };
    case 'scalar': { const s = vec(0).s; return { k: 'scalar', v: s.length === 1 ? s[0].v : NaN }; }
    case 'round': { const to = A[1] ? num(1) : 1, inv = 1 / to; return map1(v => Math.floor(v * inv + 0.5) / inv); }
    case 'clamp': { const lo = num(1), hi = num(2); if (lo > hi) return { k: 'vector', s: [] }; return map1(v => Math.max(lo, Math.min(hi, v))); }
    case 'clamp_min': { const lo = num(1); return map1(v => (v < lo ? lo : v)); }
    case 'clamp_max': { const hi = num(1); return map1(v => (v > hi ? hi : v)); }
    case 'timestamp': { const sel = A[0].k === 'sel' ? A[0] : null; if (sel) { const t = OBS_evalTime(ev, sel, ts), out = []; for (const s of OBS_seriesFor(ev, sel.matchers)) { const i = OBS_upto(s.t, t); if (i >= 0 && s.t[i] > t - OBS_LOOKBACK_MS) out.push({ l: OBS_nameless(s.labels), v: s.t[i] / 1000 }); } return { k: 'vector', s: out }; } return map1(() => ts / 1000); }
    case 'sort': case 'sort_desc': { const s = vec(0).s.slice().sort((a, b) => (f === 'sort' ? a.v - b.v : b.v - a.v)); return { k: 'vector', s, ordered: true }; }
    case 'absent': { const v = vec(0); if (v.s.length) return { k: 'vector', s: [] }; return { k: 'vector', s: [{ l: OBS_absentLabels(A[0]), v: 1 }] }; }
    case 'label_replace': { const dst = OBS_eval(ev, A[1], ts).v, rep = OBS_eval(ev, A[2], ts).v, src = OBS_eval(ev, A[3], ts).v, re = OBS_eval(ev, A[4], ts).v; let rx; try { rx = new RegExp('^(?:' + re + ')$', 's'); } catch (e) { throw new OBS_Err('execution', 'invalid regular expression in label_replace(): ' + re); }
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(dst)) throw new OBS_Err('execution', 'invalid destination label name in label_replace(): ' + dst);
      return { k: 'vector', s: vec(0).s.map(x => { const m = rx.exec(x.l[src] === undefined ? '' : x.l[src]); if (!m) return x; const val = rep.replace(/\$(?:\{(\w+)\}|(\w+))/g, (_, a, b) => { const g = a || b; return /^\d+$/.test(g) ? (m[Number(g)] === undefined ? '' : m[Number(g)]) : (m.groups && m.groups[g]) || ''; }); const l = Object.assign({}, x.l); if (val === '') delete l[dst]; else l[dst] = val; return { l, v: x.v }; }) }; }
    case 'label_join': { const dst = OBS_eval(ev, A[1], ts).v, sep = OBS_eval(ev, A[2], ts).v, srcs = A.slice(3).map((_, i) => OBS_eval(ev, A[3 + i], ts).v);
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(dst)) throw new OBS_Err('execution', 'invalid destination label name in label_join(): ' + dst);
      return { k: 'vector', s: vec(0).s.map(x => { const val = srcs.map(s => (x.l[s] === undefined ? '' : x.l[s])).join(sep), l = Object.assign({}, x.l); if (val === '') delete l[dst]; else l[dst] = val; return { l, v: x.v }; }) }; }
    case 'day_of_month': case 'day_of_week': case 'day_of_year': case 'days_in_month': case 'hour': case 'minute': case 'month': case 'year': {
      const src = A[0] ? vec(0).s : [{ l: {}, v: ts / 1000 }];
      const fn = v => { const d = new Date(v * 1000); if (Number.isNaN(d.getTime())) return NaN; switch (f) { case 'day_of_month': return d.getUTCDate(); case 'day_of_week': return d.getUTCDay(); case 'day_of_year': return Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000); case 'days_in_month': return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); case 'hour': return d.getUTCHours(); case 'minute': return d.getUTCMinutes(); case 'month': return d.getUTCMonth() + 1; default: return d.getUTCFullYear(); } };
      return { k: 'vector', s: src.map(x => ({ l: OBS_nameless(x.l), v: fn(x.v) })) }; }
    case 'histogram_quantile': {
      const q = num(0), groups = new Map(); if (q < 0 || q > 1) OBS_warn(ev, A[0], 'quantile value should be between 0 and 1, got ' + OBS_fmt(q));
      for (const x of vec(1).s) {
        const le = x.l.le, ub = le === undefined ? NaN : /^[+-]?inf$/i.test(le) ? (le[0] === '-' ? -Infinity : Infinity) : (le.trim() === '' ? NaN : Number(le));
        if (Number.isNaN(ub)) { OBS_warn(ev, A[1], 'bucket label "le" is missing or has a malformed value of ' + OBS_q(le === undefined ? '' : le)); continue; }
        const l = OBS_nameless(x.l); delete l.le; const k = OBS_lkey(l); if (!groups.has(k)) groups.set(k, { l, b: [] }); groups.get(k).b.push({ ub, count: x.v });
      }
      return { k: 'vector', s: [...groups.values()].map(g => ({ l: g.l, v: OBS_bucketQuantile(q, g.b) })) };
    }
    case 'absent_over_time': { const w = OBS_window(ev, A[0].k === 'paren' ? A[0].e : A[0], ts); if (w.length) return { k: 'vector', s: [] }; return { k: 'vector', s: [{ l: OBS_absentLabels(A[0].k === 'msel' ? A[0].sel : A[0]), v: 1 }] }; }
    case 'histogram_count': case 'histogram_sum': case 'histogram_avg': case 'histogram_stddev': case 'histogram_stdvar': case 'histogram_fraction': return { k: 'vector', s: [] };
  }
  // functions over a range vector
  const arg = A.find(a => a.type === 'matrix'), win = OBS_window(ev, arg.k === 'paren' ? arg.e : arg, ts), out = [];
  const keepName = f === 'last_over_time' || f === 'first_over_time';
  if ((f === 'rate' || f === 'increase') && win !== null) { const a = arg.k === 'paren' ? arg.e : arg, sel = a.k === 'msel' ? a.sel : a.k === 'sub' && a.e.k === 'sel' ? a.e : null; if (sel && sel.name && !/(_total|_sum|_count|_bucket)$/.test(sel.name)) OBS_warn(ev, a.k === 'sub' ? { pos: 0 } : sel, 'metric might not be a counter, name does not end in _total/_sum/_count/_bucket: ' + OBS_q(sel.name), 'info'); }
  for (const w of win) {
    const p = w.p, v = p.map(x => x[1]); let r = null;
    switch (f) {
      case 'rate': r = OBS_extrapolatedRate(p, w.rs, w.re, w.range, true, true); break;
      case 'increase': r = OBS_extrapolatedRate(p, w.rs, w.re, w.range, true, false); break;
      case 'delta': r = OBS_extrapolatedRate(p, w.rs, w.re, w.range, false, false); break;
      case 'irate': case 'idelta': { if (p.length < 2) break; const a = p[p.length - 2], b = p[p.length - 1], dt = b[0] - a[0]; if (dt === 0) break; r = f === 'irate' && b[1] < a[1] ? b[1] : b[1] - a[1]; if (f === 'irate') r /= dt / 1000; break; }
      case 'deriv': if (p.length >= 2) r = OBS_linreg(p, p[0][0])[0]; break;
      case 'predict_linear': if (p.length >= 2) { const [sl, ic] = OBS_linreg(p, w.re); r = sl * OBS_eval(ev, A[1], ts).v + ic; } break;
      case 'resets': { r = 0; for (let i = 1; i < v.length; i++) if (v[i] < v[i - 1]) r++; break; }
      case 'changes': { r = 0; for (let i = 1; i < v.length; i++) if (v[i] !== v[i - 1] && !(Number.isNaN(v[i]) && Number.isNaN(v[i - 1]))) r++; break; }
      case 'avg_over_time': { let s = 0, c = 0; for (const x of v) [s, c] = OBS_kahan(x, s, c); r = (Number.isFinite(s) ? s + c : s) / v.length; break; }
      case 'sum_over_time': { let s = 0, c = 0; for (const x of v) [s, c] = OBS_kahan(x, s, c); r = Number.isFinite(s) ? s + c : s; break; }
      case 'count_over_time': r = v.length; break;
      case 'present_over_time': r = 1; break;
      case 'min_over_time': r = v.reduce((a, b) => (Number.isNaN(a) || b < a ? b : a)); break;
      case 'max_over_time': r = v.reduce((a, b) => (Number.isNaN(a) || b > a ? b : a)); break;
      case 'last_over_time': r = v[v.length - 1]; break;
      case 'first_over_time': r = v[0]; break;
      case 'stddev_over_time': case 'stdvar_over_time': { let cnt = 0, mean = 0, c = 0, m2 = 0, cm = 0; for (const x of v) { cnt++; const d = x - (mean + c); [mean, c] = OBS_kahan(d / cnt, mean, c); [m2, cm] = OBS_kahan(d * (x - (mean + c)), m2, cm); } const sv = (m2 + cm) / cnt; r = f === 'stdvar_over_time' ? sv : Math.sqrt(sv); break; }
      case 'quantile_over_time': r = OBS_quantile(OBS_eval(ev, A[0], ts).v, v); break;
    }
    if (r !== null && r !== undefined) out.push({ l: keepName ? w.l : OBS_nameless(w.l), v: r });
  }
  return { k: 'vector', s: out };
}
function OBS_absentLabels(node) {
  while (node.k === 'paren') node = node.e; if (node.k === 'msel') node = node.sel;
  const l = {}; if (node.k !== 'sel') return l; const seen = {};
  for (const m of node.matchers) { if (m.name === '__name__') continue; seen[m.name] = (seen[m.name] || 0) + 1; }
  for (const m of node.matchers) if (m.op === '=' && m.name !== '__name__' && seen[m.name] === 1) l[m.name] = m.value;
  return l;
}

/* ---------- entry points ---------- */
function OBS_cmpOut(a, b) { return OBS_cmpLabels(a.l, b.l); }
const OBS_finish = v => v; // Prometheus does not re-sort an instant result: it keeps the order the operators produced
// Instant query at tSec (a number, seconds). Returns { value, warnings } or throws OBS_Err.
function OBS_query(expr, tSec, db) {
  let ast; try { ast = OBS_parse(expr); } catch (e) { throw OBS_wrap(e, expr); }
  const ev = { db: db || OBS_db(), start: Math.round(tSec * 1000), end: Math.round(tSec * 1000), warnings: [], infos: [], src: expr };
  let v; try { v = OBS_eval(ev, ast, ev.start); } catch (e) { throw OBS_wrap(e, expr); }
  return { value: OBS_finish(v, ast), warnings: ev.warnings, infos: ev.infos, ts: ev.start };
}
function OBS_wrap(e, src) {
  if (!(e instanceof OBS_Err)) throw e;
  if (e.type === 'parse' && typeof e.msg === 'object') return new OBS_Err('parse', e.msg.pos < 0 ? 'unknown position: parse error: ' + e.msg.msg : OBS_posStr(src, e.msg.pos) + ': parse error: ' + e.msg.msg);
  return e;
}
// Range query: evaluates the expression at every step and joins the points into series.
function OBS_queryRange(expr, startSec, endSec, stepSec, db) {
  let ast; try { ast = OBS_parse(expr); } catch (e) { throw OBS_wrap(e, expr); }
  if (ast.type === 'matrix' || ast.type === 'string') throw new OBS_Err('range-type', OBS_TYPE_NAME[ast.type]);
  const ev = { db: db || OBS_db(), start: Math.round(startSec * 1000), end: Math.round(endSec * 1000), warnings: [], infos: [], src: expr }, by = new Map(), step = Math.round(stepSec * 1000);
  const walk = n => { if (!n || typeof n !== 'object') return; if (n.k === 'call' && /^sort(_desc)?$/.test(n.name)) OBS_warn(ev, n, 'sort is ineffective for range queries since results are always ordered by labels'); for (const v of Object.values(n)) if (v && typeof v === 'object') (Array.isArray(v) ? v : [v]).forEach(walk); };
  walk(ast); // sort() and sort_desc() do nothing in a range query: Prometheus says so
  try {
    for (let t = ev.start; t <= ev.end; t += step) {
      const v = OBS_eval(ev, ast, t), items = v.k === 'scalar' ? [{ l: {}, v: v.v }] : v.s;
      for (const x of items) { const k = OBS_lkey(x.l); if (!by.has(k)) by.set(k, { l: x.l, p: [] }); by.get(k).p.push([t, x.v]); }
    }
  } catch (e) { throw OBS_wrap(e, expr); }
  return { value: { k: 'matrix', s: [...by.values()].sort(OBS_cmpOut) }, warnings: ev.warnings, infos: ev.infos };
}

;
// The files on the lab machine, and what the shop's /metrics pages say. Every name starts with OBS_.
// Config texts follow Prometheus 3.17.0 and Alertmanager 0.35.1 (December 2026). scripts/observability-vs-real.mjs feeds these exact
// files to the real promtool and amtool and compares what they print.
const OBS_FILES = {
  'prometheus.yml': `global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - rules.yml

alerting:
  alertmanagers:
    - static_configs:
        - targets: ['alertmanager:9093']

scrape_configs:
  - job_name: api
    static_configs:
      - targets: ['api-1:8080', 'api-2:8080', 'api-3:8080']
  - job_name: worker
    static_configs:
      - targets: ['worker-1:9200']
`,
  'prometheus-typo.yml': `global:
  scrape_intervall: 15s
scrape_configs:
  - job_name: api
    static_configs:
      - targets: ['api-1:8080']
`,
  'prometheus-timeout.yml': `global:
  scrape_interval: 5s
  scrape_timeout: 10s
scrape_configs:
  - job_name: api
    static_configs:
      - targets: ['api-1:8080']
`,
  'prometheus-relabel.yml': `scrape_configs:
  - job_name: api
    static_configs:
      - targets: ['api-1:8080']
    metric_relabel_configs:
      - source_labels: [__name__]
        regex: 'go_.*'
        action: dropp
`,
  'prometheus-url.yml': `scrape_configs:
  - job_name: api
    static_configs:
      - targets: ['http://api-1:8080/metrics']
`,
  'rules.yml': `groups:
  - name: api.rules
    rules:
      - record: job:http_requests:rate5m
        expr: sum by (job) (rate(http_requests_total[5m]))
      - record: job:http_errors:ratio_rate5m
        expr: sum by (job) (rate(http_requests_total{status=~"5.."}[5m])) / sum by (job) (rate(http_requests_total[5m]))
      - alert: HighErrorRatio
        expr: job:http_errors:ratio_rate5m > 0.05
        for: 10m
        labels:
          severity: page
        annotations:
          summary: "{{ $labels.job }} error ratio is {{ $value | humanizePercentage }}"
      - alert: TargetDown
        expr: up == 0
        for: 5m
        labels:
          severity: ticket
`,
  'rules-broken.yml': `groups:
  - name: api.rules
    rules:
      - alert: HighErrorRatio
        expr: sum(rate(http_requests_total{status=~"5.."}[5m]) / sum(rate(http_requests_total[5m])) > 0.05
        for: 10m
`,
  'rules-rate.yml': `groups:
  - name: g
    rules:
      - alert: A
        expr: rate(up)
`,
  'rules-noexpr.yml': `groups:
  - name: api.rules
    rules:
      - alert: NoExpr
        for: 5m
`,
  'rules-recfor.yml': `groups:
  - name: g
    rules:
      - record: job:up:sum
        expr: sum(up)
        for: 5m
`,
  'alertmanager.yml': `route:
  receiver: team-chat
  group_by: [alertname, job]
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  routes:
    - matchers:
        - severity = page
      receiver: oncall-pager
      group_wait: 10s
      routes:
        - matchers:
            - team = payments
          receiver: payments-pager
    - matchers:
        - severity = ticket
      receiver: ticket-queue

inhibit_rules:
  - source_matchers:
      - alertname = TargetDown
    target_matchers:
      - severity =~ "page|ticket"
    equal: [job]

receivers:
  - name: team-chat
  - name: oncall-pager
  - name: payments-pager
  - name: ticket-queue
`,
  'alertmanager-broken.yml': `route:
  receiver: nobody
  routes:
    - matchers:
        - severity = page
      receiver: oncall-pager
receivers:
  - name: oncall-pager
`,
  'alertmanager-typo.yml': `route:
  receiver: team-chat
  group_by: [alertname]
  group_wiat: 30s
receivers:
  - name: team-chat
`,
  'metrics-bad.prom': `# TYPE http_requests counter
http_requests{method="get"} 12
# HELP request_latency_ms Request latency in milliseconds.
# TYPE request_latency_ms histogram
request_latency_ms_bucket{le="100"} 3
request_latency_ms_bucket{le="+Inf"} 4
request_latency_ms_sum 250
request_latency_ms_count 4
# HELP queue_depth_total Jobs waiting.
# TYPE queue_depth_total gauge
queue_depth_total 7
# HELP memoryUsage Memory in use.
# TYPE memoryUsage gauge
memoryUsage 1024
`
};
const OBS_FILE_ORDER = Object.keys(OBS_FILES);

// ---- /metrics: what a target prints (text exposition format 0.0.4, as a Go client library writes it) ----
const OBS_HELP = {
  http_requests_total: ['counter', 'Total HTTP requests handled, by method and status code.'],
  http_request_duration_seconds: ['histogram', 'HTTP request latency in seconds.'],
  process_resident_memory_bytes: ['gauge', 'Resident memory size in bytes.'],
  service_info: ['gauge', 'Build information about this service (always 1).'],
  jobs_processed_total: ['counter', 'Jobs the worker has finished, by queue.'],
  queue_depth: ['gauge', 'Jobs waiting in each queue.']
};
const OBS_TARGETS = { 'localhost:8080': 'api-1:8080', 'api-1:8080': 'api-1:8080', 'api-2:8080': 'api-2:8080', 'localhost:9200': 'worker-1:9200', 'worker-1:9200': 'worker-1:9200' };
const OBS_expoEsc = v => String(v).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/"/g, '\\"');
function OBS_exposition(instance, tMs) {
  const db = OBS_db().filter(s => s.labels.instance === instance && OBS_HELP[s.labels.__name__.replace(/_(bucket|sum|count)$/, '')] && !/^(up|scrape_)/.test(s.labels.__name__));
  const at = s => { let i = s.t.length - 1; while (i > 0 && s.t[i] > tMs) i--; return s.v[i]; };
  const fam = {}; for (const s of db) { const f = s.labels.__name__.replace(/_(bucket|sum|count)$/, ''); const base = OBS_HELP[f] ? f : s.labels.__name__; (fam[base] = fam[base] || []).push(s); }
  const lab = (l, le) => { const k = Object.keys(l).filter(x => !['__name__', 'job', 'instance', 'le'].includes(x)).sort().map(x => x + '="' + OBS_expoEsc(l[x]) + '"'); if (le !== undefined) k.push('le="' + le + '"'); return k.length ? '{' + k.join(',') + '}' : ''; };
  let out = '';
  for (const name of Object.keys(OBS_HELP).filter(n => fam[n])) {
    const [type, help] = OBS_HELP[name]; out += '# HELP ' + name + ' ' + help + '\n# TYPE ' + name + ' ' + type + '\n';
    const ss = fam[name];
    if (type === 'histogram') {
      const b = ss.filter(s => s.labels.__name__ === name + '_bucket').sort((p, q) => Number(p.labels.le === '+Inf' ? Infinity : p.labels.le) - Number(q.labels.le === '+Inf' ? Infinity : q.labels.le));
      for (const s of b) out += name + '_bucket' + lab(s.labels, s.labels.le === '+Inf' ? '+Inf' : OBS_fmt(Number(s.labels.le))) + ' ' + OBS_fmtG(at(s)) + '\n';
      for (const sfx of ['sum', 'count']) for (const s of ss.filter(x => x.labels.__name__ === name + '_' + sfx)) out += name + '_' + sfx + lab(s.labels) + ' ' + OBS_fmtG(at(s)) + '\n';
    } else for (const s of ss) out += name + lab(s.labels) + ' ' + OBS_fmtG(at(s)) + '\n';
  }
  return out;
}

;
// The lab's terminal: curl against the shop and Prometheus, promtool, amtool, and a few shell helpers, with the exit codes and messages of the
// real tools (promtool 3.17.0, amtool 0.35.1, curl 8). State lives in `s` ({ exit, log, sil }); nothing here touches the DOM or the clock.
// KNOWN simplifications (see scripts/observability-vs-real.mjs): the HTTP API answers only /api/v1/query, query_range, labels,
// label/<name>/values, series and /-/healthy|ready; promtool lints a subset of the real rules; amtool needs --alertmanager.url for silences
// but talks to a simulated Alertmanager; the clock is frozen at OBS_NOW whenever a command is given no time.

/* ---------- a small YAML reader: block maps and lists, flow lists, quoted scalars. Nodes carry line and column. ---------- */
function OBS_yaml(text) {
  const raw = text.split('\n').map((r, i) => ({ r, line: i + 1 })), L = [];
  for (const { r, line } of raw) {
    if (!r.trim() || r.trim().startsWith('#')) continue;
    let c = r, q = null; for (let i = 0; i < c.length; i++) { const ch = c[i]; if (q) { if (ch === q) q = null; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '#' && (i === 0 || /\s/.test(c[i - 1]))) { c = c.slice(0, i); break; } }
    const ind = c.length - c.trimStart().length; L.push({ ind, s: c.trim(), line, col: ind + 1 });
  }
  let p = 0;
  const scalar = (t, line, col) => {
    t = t.trim();
    if (t.startsWith('[') && t.endsWith(']')) { const inner = t.slice(1, -1), items = []; let cur = '', q = null; for (const ch of inner + ',') { if (q) { cur += ch; if (ch === q) q = null; } else if (ch === '"' || ch === "'") { cur += ch; q = ch; } else if (ch === ',') { if (cur.trim()) items.push(scalar(cur, line, col)); cur = ''; } else cur += ch; } return { t: 'seq', items, line, col }; }
    if (t.startsWith('{') && t.endsWith('}')) { const m = /^\{\s*([\w.-]+)\s*:\s*(.*?)\s*\}$/.exec(t); return { t: 'map', keys: m ? [{ k: m[1], node: scalar(m[2], line, col), line, col }] : [], line, col }; }
    if ((t.startsWith('"') && t.endsWith('"') && t.length > 1) || (t.startsWith("'") && t.endsWith("'") && t.length > 1)) return { t: 'scalar', v: t.slice(1, -1), quoted: true, line, col };
    return { t: 'scalar', v: t, line, col };
  };
  function block(ind) {
    const first = L[p]; if (!first) return { t: 'scalar', v: '', line: 0, col: 0 };
    if (first.s === '-' || first.s.startsWith('- ')) {
      const items = [];
      while (L[p] && L[p].ind === ind && (L[p].s === '-' || L[p].s.startsWith('- '))) {
        const l = L[p], rest = l.s.slice(1).trimStart();
        if (!rest) { p++; items.push(L[p] && L[p].ind > ind ? block(L[p].ind) : { t: 'scalar', v: '', line: l.line, col: l.col }); continue; }
        const off = l.s.length - rest.length; L[p] = { ind: ind + off, s: rest, line: l.line, col: l.col + off };
        if (/^[\w.\-"']+\s*:(\s|$)/.test(rest) && !rest.startsWith('[') && !rest.startsWith('{')) items.push(block(ind + off)); else { p++; items.push(scalar(rest, l.line, l.col + off)); }
      }
      return { t: 'seq', items, line: first.line, col: first.col };
    }
    const keys = [];
    while (L[p] && L[p].ind === ind && !L[p].s.startsWith('- ') && L[p].s !== '-') {
      const l = L[p], m = /^("[^"]*"|'[^']*'|[^:\s][^:]*?)\s*:(?:\s+(.*))?$/.exec(l.s);
      if (!m) { p++; continue; }
      const k = m[1].replace(/^["']|["']$/g, ''), rest = m[2]; p++;
      if (rest === undefined || rest === '') keys.push({ k, line: l.line, col: l.col, node: L[p] && (L[p].ind > ind || (L[p].ind === ind && (L[p].s.startsWith('- ') || L[p].s === '-'))) ? block(L[p].ind) : { t: 'scalar', v: '', line: l.line, col: l.col + l.s.length } });
      else keys.push({ k, line: l.line, col: l.col, node: scalar(rest, l.line, l.col + l.s.length - rest.length) });
    }
    return { t: 'map', keys, line: first.line, col: first.col };
  }
  return block(L[0] ? L[0].ind : 0);
}
const OBS_get = (n, k) => { const e = n && n.t === 'map' ? n.keys.find(x => x.k === k) : null; return e ? e.node : undefined; };
const OBS_val = n => (n === undefined ? undefined : n.t === 'scalar' ? n.v : n.t === 'seq' ? n.items.map(OBS_val) : Object.fromEntries(n.keys.map(e => [e.k, OBS_val(e.node)])));
// Go's model.ParseDuration for the forms the labs use; null when invalid
function OBS_goDuration(s) {
  if (!/^(\d+(ms|s|m|h|d|w|y))+$/.test(s)) return null;
  return OBS_dur(s) / 1000;
}
function OBS_durError(s) {
  if (/^\d+$/.test(s) && s !== '0') return 'not a valid duration string: ' + OBS_q(s);
  const m = /^(\d+)(.*)$/.exec(s); if (!m) return 'not a valid duration string: ' + OBS_q(s);
  return 'unknown unit ' + OBS_q(m[2]) + ' in duration ' + OBS_q(s);
}

/* ---------- promtool check config / check rules ---------- */
const OBS_GLOBAL_KEYS = ['scrape_interval', 'scrape_timeout', 'scrape_protocols', 'evaluation_interval', 'rule_query_offset', 'external_labels', 'query_log_file', 'scrape_failure_log_file', 'body_size_limit', 'sample_limit', 'label_limit', 'label_name_length_limit', 'label_value_length_limit', 'target_limit', 'keep_dropped_targets', 'metric_name_validation_scheme', 'metric_name_escaping_scheme', 'always_scrape_classic_histograms', 'convert_classic_histograms_to_nhcb', 'scrape_native_histograms'];
const OBS_TOP_KEYS = ['global', 'runtime', 'rule_files', 'scrape_config_files', 'scrape_configs', 'alerting', 'remote_write', 'remote_read', 'storage', 'tracing', 'otlp'];
const OBS_SCRAPE_KEYS = ['job_name', 'honor_labels', 'honor_timestamps', 'track_timestamps_staleness', 'params', 'scrape_interval', 'scrape_timeout', 'scrape_protocols', 'fallback_scrape_protocol', 'metrics_path', 'scheme', 'body_size_limit', 'sample_limit', 'label_limit', 'target_limit', 'static_configs', 'file_sd_configs', 'dns_sd_configs', 'kubernetes_sd_configs', 'consul_sd_configs', 'relabel_configs', 'metric_relabel_configs', 'basic_auth', 'authorization', 'tls_config', 'proxy_url', 'follow_redirects', 'enable_http2', 'scrape_native_histograms', 'always_scrape_classic_histograms', 'convert_classic_histograms_to_nhcb', 'metric_name_validation_scheme', 'keep_dropped_targets', 'http_sd_configs', 'ec2_sd_configs', 'gce_sd_configs', 'azure_sd_configs', 'docker_sd_configs'];
const OBS_RELABEL_ACTIONS = ['replace', 'lowercase', 'uppercase', 'keep', 'drop', 'keepequal', 'dropequal', 'hashmod', 'labelmap', 'labeldrop', 'labelkeep'];
const OBS_STATIC_TYPE = 'struct { Targets []string "yaml:\\"targets\\""; Labels model.LabelSet "yaml:\\"labels\\"" }';
function OBS_cfgCheck(file, text, files) {
  const fail = m => ({ ok: false, msg: m }), yfail = m => fail('parsing YAML file ' + file + ': ' + m);
  const unknown = (n, allowed, type) => { const bad = n.keys.filter(e => !allowed.includes(e.k)); return bad.length ? yfail('yaml: unmarshal errors:\n  ' + bad.map(e => 'line ' + e.line + ': field ' + e.k + ' not found in type ' + type).join('\n  ')) : null; };
  let y; try { y = OBS_yaml(text); } catch (e) { return yfail('yaml: ' + e.message); }
  if (y.t !== 'map') return yfail('yaml: unmarshal errors');
  let bad = unknown(y, OBS_TOP_KEYS, 'config.plain'); if (bad) return bad;
  const g = OBS_get(y, 'global'); let gi = 60, gt = null;
  if (g && g.t === 'map') {
    if ((bad = unknown(g, OBS_GLOBAL_KEYS, 'config.plain'))) return bad;
    for (const k of ['scrape_interval', 'scrape_timeout', 'evaluation_interval']) { const n = OBS_get(g, k); if (n && OBS_goDuration(n.v) === null) return yfail(OBS_durError(n.v)); }
    if (OBS_get(g, 'scrape_interval')) gi = OBS_goDuration(OBS_get(g, 'scrape_interval').v);
    if (OBS_get(g, 'scrape_timeout')) gt = OBS_goDuration(OBS_get(g, 'scrape_timeout').v);
    if (gt !== null && gt > gi) return yfail('global scrape timeout greater than scrape interval');
  }
  const sc = OBS_get(y, 'scrape_configs'), seen = new Set();
  for (const j of sc && sc.t === 'seq' ? sc.items : []) {
    if (j.t !== 'map') continue;
    if ((bad = unknown(j, OBS_SCRAPE_KEYS, 'config.ScrapeConfig'))) return bad;
    const name = OBS_get(j, 'job_name'); if (!name || !name.v) return yfail('job_name is empty');
    if (seen.has(name.v)) return yfail('found multiple scrape configs with job name ' + OBS_q(name.v)); seen.add(name.v);
    for (const k of ['scrape_interval', 'scrape_timeout']) { const n = OBS_get(j, k); if (n && OBS_goDuration(n.v) === null) return yfail(OBS_durError(n.v)); }
    const ji = OBS_get(j, 'scrape_interval') ? OBS_goDuration(OBS_get(j, 'scrape_interval').v) : gi, jt = OBS_get(j, 'scrape_timeout') ? OBS_goDuration(OBS_get(j, 'scrape_timeout').v) : null;
    if (jt !== null && jt > ji) return yfail('scrape timeout greater than scrape interval for scrape config with job name ' + OBS_q(name.v));
    const st = OBS_get(j, 'static_configs');
    for (const e of st && st.t === 'seq' ? st.items : []) {
      if (e.t !== 'map') continue; const badk = e.keys.filter(x => !['targets', 'labels'].includes(x.k));
      if (badk.length) return yfail('yaml: unmarshal errors:\n  ' + badk.map(x => 'line ' + x.line + ': field ' + x.k + ' not found in type ' + OBS_STATIC_TYPE).join('\n  '));
      const t = OBS_get(e, 'targets'); for (const x of t && t.t === 'seq' ? t.items : []) if (/\//.test(x.v)) return yfail(OBS_q(x.v) + ' is not a valid hostname');
    }
    for (const rk of ['relabel_configs', 'metric_relabel_configs']) {
      const r = OBS_get(j, rk);
      for (const e of r && r.t === 'seq' ? r.items : []) { const act = OBS_get(e, 'action'), a = act ? act.v : 'replace'; if (!OBS_RELABEL_ACTIONS.includes(a)) return yfail('unknown relabel action ' + OBS_q(a)); if (a === 'replace' && !OBS_get(e, 'target_label')) return yfail("relabel configuration for replace action requires 'target_label' value"); }
    }
  }
  const rf = OBS_get(y, 'rule_files'), rules = [];
  for (const f of rf && rf.t === 'seq' ? rf.items : []) { if (!files[f.v]) return fail(OBS_q(f.v) + ' does not point to an existing file'); rules.push(f.v); }
  return { ok: true, rules };
}
// promtool check rules: returns { ok, count } or { ok: false, lines: [...] }
function OBS_rulesCheck(file, text) {
  let y; try { y = OBS_yaml(text); } catch (e) { return { ok: false, lines: [file + ': yaml: ' + e.message] }; }
  const groups = OBS_get(y, 'groups'), names = new Set(); let count = 0;
  const RULE_KEYS = ['record', 'alert', 'expr', 'for', 'keep_firing_for', 'labels', 'annotations'];
  for (const g of groups && groups.t === 'seq' ? groups.items : []) {
    const gn = OBS_get(g, 'name');
    if (!gn || !gn.v) return { ok: false, lines: [file + ': 0:0: Groupname must not be empty'] };
    if (names.has(gn.v)) return { ok: false, lines: [file + ': 0:0: groupname: ' + OBS_q(gn.v) + ' is repeated in the same file'] }; names.add(gn.v);
    const rs = OBS_get(g, 'rules'); let i = 0;
    for (const r of rs && rs.t === 'seq' ? rs.items : []) {
      i++; count++;
      const badk = r.keys.filter(e => !RULE_KEYS.includes(e.k)); if (badk.length) return { ok: false, lines: [file + ': yaml: unmarshal errors:\n  ' + badk.map(e => 'line ' + e.line + ': field ' + e.k + ' not found in type rulefmt.Rule').join('\n  ')] };
      const rec = OBS_get(r, 'record'), al = OBS_get(r, 'alert'), ex = OBS_get(r, 'expr'), nm = al ? al.v : rec ? rec.v : '';
      const at = 'group ' + OBS_q(gn.v) + ', rule ' + i + ', ' + OBS_q(nm) + ': ';
      if (rec && al) return { ok: false, lines: [file + ': ' + al.line + ':' + al.col + ': ' + rec.line + ':' + rec.col + ': ' + at + "only one of 'record' and 'alert' must be set"] };
      if (!ex || !ex.v) return { ok: false, lines: [file + ': 0:0: ' + at + "field 'expr' must be set in rule"] };
      if (rec && OBS_get(r, 'for')) { return { ok: false, lines: [file + ': ' + rec.line + ':' + rec.col + ': ' + at + "invalid field 'for' in recording rule"] }; }
      for (const k of ['for', 'keep_firing_for']) { const d = OBS_get(r, k); if (d && OBS_goDuration(d.v) === null) { const m = file + ': ' + OBS_durError(d.v); return { ok: false, lines: [m, m] }; } }
      try { OBS_parse(ex.v); } catch (e) { const w = OBS_wrap(e, ex.v); return { ok: false, lines: [file + ': ' + ex.line + ':' + ex.col + ': ' + at + 'could not parse expression: ' + w.msg] }; }
    }
  }
  return { ok: true, count };
}

/* ---------- promtool check metrics: a subset of promlint ---------- */
const OBS_BASE_UNITS = { milliseconds: 'seconds', microseconds: 'seconds', nanoseconds: 'seconds', minutes: 'seconds', hours: 'seconds', days: 'seconds', kilobytes: 'bytes', megabytes: 'bytes', gigabytes: 'bytes', terabytes: 'bytes', petabytes: 'bytes', kilometers: 'meters', millimeters: 'meters', centimeters: 'meters' };
const OBS_ABBR = ['s', 'ms', 'us', 'ns', 'sec', 'b', 'kb', 'mb', 'gb', 'tb', 'pb', 'm', 'h', 'd'];
function OBS_lint(text) {
  const help = new Set(), type = {}, order = []; const seen = new Set(), card = {};
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim(); if (!l) continue;
    let m = /^# HELP (\S+)/.exec(l); if (m) { help.add(m[1]); if (!seen.has(m[1])) { seen.add(m[1]); order.push(m[1]); } continue; }
    m = /^# TYPE (\S+) (\S+)/.exec(l); if (m) { type[m[1]] = m[2]; if (!seen.has(m[1])) { seen.add(m[1]); order.push(m[1]); } continue; }
    if (l.startsWith('#')) continue;
    m = /^([A-Za-z_:][\w:]*)(\{[^}]*\})?\s+\S+/.exec(l);
    if (!m || (m[2] === undefined && /\{/.test(l))) return { error: 'text format parsing error in line ' + (i + 1) + ': unexpected end of label value ' + OBS_q((/\{[^=]*="([^"]*)"/.exec(l) || [0, ''])[1]) };
    const base = m[1].replace(/_(bucket|sum|count)$/, ''), fam = type[base] === 'histogram' || type[base] === 'summary' ? base : m[1];
    if (!seen.has(fam)) { seen.add(fam); order.push(fam); }
    card[fam] = (card[fam] || 0) + 1;
  }
  const problems = [];
  for (const n of order) {
    const t = type[n] || 'untyped';
    if (!help.has(n)) problems.push([n, 'no help text']);
    if (t === 'counter' && !/_total$/.test(n)) problems.push([n, 'counter metrics should have "_total" suffix']);
    if (t !== 'counter' && /_total$/.test(n)) problems.push([n, 'non-counter metrics should not have "_total" suffix']);
    if (/[a-z][A-Z]/.test(n)) problems.push([n, "metric names should be written in 'snake_case' not 'camelCase'"]);
    const parts = n.split('_'); if (parts.some(p => OBS_ABBR.includes(p))) problems.push([n, 'metric names should not contain abbreviated units']);
    for (const p of parts) if (OBS_BASE_UNITS[p]) problems.push([n, 'use base unit ' + OBS_q(OBS_BASE_UNITS[p]) + ' instead of ' + OBS_q(p)]);
  }
  problems.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1));
  return { problems: problems.map(p => p[0] + ' ' + p[1]), card };
}

/* ---------- amtool: config checks, route tree, silences ---------- */
function OBS_amMatcher(str) {
  const m = /^\s*\{?\s*([A-Za-z_][\w.]*)\s*(=~|!~|!=|=)\s*("(?:[^"\\]|\\.)*"|[^,}\s]*)\s*\}?\s*$/.exec(str);
  if (!m) return null;
  const v = m[3].startsWith('"') ? m[3].slice(1, -1) : m[3];
  return { name: m[1], op: m[2], value: v };
}
const OBS_amTest = (m, labels) => { const v = labels[m.name] === undefined ? '' : labels[m.name]; return m.op === '=' ? v === m.value : m.op === '!=' ? v !== m.value : m.op === '=~' ? new RegExp('^(?:' + m.value + ')$').test(v) : !new RegExp('^(?:' + m.value + ')$').test(v); };
const OBS_amStr = m => m.name + m.op + (m.op.includes('~') || true ? OBS_q(m.value) : m.value);
function OBS_amRoute(n, parent) {
  const r = { receiver: OBS_get(n, 'receiver') ? OBS_get(n, 'receiver').v : parent && parent.receiver, matchers: [], cont: !!(OBS_get(n, 'continue') && OBS_get(n, 'continue').v === 'true'), routes: [], line: n.line };
  const ms = OBS_get(n, 'matchers'); for (const x of ms && ms.t === 'seq' ? ms.items : []) { const m = OBS_amMatcher(x.v); if (m) r.matchers.push(m); }
  const sub = OBS_get(n, 'routes'); for (const c of sub && sub.t === 'seq' ? sub.items : []) r.routes.push(OBS_amRoute(c, r));
  return r;
}
function OBS_amCheck(file, text) {
  let y; try { y = OBS_yaml(text); } catch (e) { return { err: 'yaml: ' + e.message }; }
  if (!y || !y.keys) return { err: 'no route provided in config' };
  const AM_TOP = ['global', 'route', 'inhibit_rules', 'receivers', 'templates', 'mute_time_intervals', 'time_intervals'], AM_ROUTE = ['receiver', 'group_by', 'group_wait', 'group_interval', 'repeat_interval', 'matchers', 'match', 'match_re', 'continue', 'routes', 'mute_time_intervals', 'active_time_intervals', 'labels'];
  const badTop = y.keys.filter(e => !AM_TOP.includes(e.k)); if (badTop.length) return { err: 'yaml: unmarshal errors:\n  ' + badTop.map(e => 'line ' + e.line + ': field ' + e.k + ' not found in type config.plain').join('\n  ') + '\n' };
  const route = OBS_get(y, 'route'); if (!route) return { err: 'no route provided in config' };
  const bad = route.keys.filter(e => !AM_ROUTE.includes(e.k)); if (bad.length) return { err: 'yaml: unmarshal errors:\n  ' + bad.map(e => 'line ' + e.line + ': field ' + e.k + ' not found in type config.plain').join('\n  ') + '\n' };
  const recv = OBS_get(y, 'receivers'), names = (recv && recv.t === 'seq' ? recv.items : []).map(r => OBS_get(r, 'name').v);
  const tree = OBS_amRoute(route, null);
  const walk = r => { if (r.receiver && !names.includes(r.receiver)) throw new Error('undefined receiver ' + OBS_q(r.receiver) + ' used in route'); r.routes.forEach(walk); };
  try { if (!tree.receiver) return { err: 'root route must specify a default receiver' }; walk(tree); } catch (e) { return { err: e.message }; }
  const inh = OBS_get(y, 'inhibit_rules'), tpl = OBS_get(y, 'templates');
  return { tree, receivers: names.length, inhibit: inh && inh.t === 'seq' ? inh.items.length : 0, templates: tpl && tpl.t === 'seq' ? tpl.items.length : 0, hasGlobal: !!OBS_get(y, 'global') };
}
function OBS_amMatch(tree, labels) { // the routes an alert follows: [{route, path}]
  const out = [];
  const go = (r, path) => {
    const here = path.concat([r]); let matchedChild = false;
    for (const c of r.routes) if (c.matchers.every(m => OBS_amTest(m, labels))) { matchedChild = true; go(c, here); if (!c.cont) break; }
    if (!matchedChild) out.push({ route: r, path: here });
  };
  go(tree, []); return out;
}
function OBS_amTreeLines(tree, onlyPath) {
  const lines = ['.']; const label = (r, root) => (root ? 'default-route' : '{' + r.matchers.map(m => m.name + m.op + OBS_q(m.value)).join(', ') + '}');
  const go = (r, prefix, root, last) => {
    if (onlyPath && !onlyPath.includes(r)) return;
    const branch = root ? '└── ' : last ? '└── ' : '├── ';
    const cn = onlyPath ? r.routes.filter(c => onlyPath.includes(c)) : r.routes;
    lines.push(prefix + branch + label(r, root) + (!onlyPath || !cn.length ? '  receiver: ' + r.receiver : ''));
    const np = prefix + (root ? '    ' : last ? '    ' : '│   ');
    cn.forEach((c, i) => go(c, np, false, i === cn.length - 1));
  };
  go(tree, '', true, true); return lines;
}
function OBS_tabular(rows) { // text/tabwriter with padding 2: every cell, the last one too, is padded to the column width + 2
  const w = []; rows.forEach(r => r.forEach((c, i) => { w[i] = Math.max(w[i] || 0, c.length); }));
  return rows.map(r => r.map((c, i) => c.padEnd(w[i] + 2)).join('')).join('\n');
}
const OBS_UUIDS = ['b4c1f1d0-6a5e-4d38-9c1e-7f3a2e9d5a10', '0e8d27c4-91b3-4f6a-8d52-c4a7b61e3f28', '7a39e5b2-c0d4-4e17-b8f6-2d1c9a40e357', '5d62a8f1-3b7c-49e0-a1d4-8e0f6c2b9734'];
const OBS_utc = ms => { const d = new Date(ms); const p = n => String(n).padStart(2, '0'); return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds()) + ' UTC'; };

/* ---------- HTTP API ---------- */
const OBS_jsonEsc = t => t.replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
const OBS_sortKeys = l => Object.fromEntries(Object.entries(l).sort(([a], [b]) => (a < b ? -1 : 1)));
function OBS_parseTime(v, name, dflt) {
  if (v === undefined) return dflt; if (v === '') return dflt;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(\.\d+)?(Z|[+-]\d\d:\d\d)$/.exec(v);
  if (m) { const base = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) / 1000, off = m[8] === 'Z' ? 0 : (m[8][0] === '-' ? -1 : 1) * (Number(m[8].slice(1, 3)) * 3600 + Number(m[8].slice(4)) * 60); return base - off + (m[7] ? Number(m[7]) : 0); }
  const bare = 'cannot parse ' + OBS_q(v) + ' to a valid timestamp', e = new OBS_Err('param', 'invalid parameter ' + OBS_q(name) + ': ' + (name === 'time' ? "invalid time value for 'time': " : '') + bare); e.bare = bare; e.name = name; throw e; // /query words it differently from /query_range
}
function OBS_parseStep(v) {
  if (v === undefined || v === '') throw new OBS_Err('param', 'invalid parameter "step": cannot parse "" to a valid duration');
  if (/^\d+(\.\d+)?$/.test(v)) return Number(v);
  const d = OBS_goDuration(v); if (d === null) throw new OBS_Err('param', 'invalid parameter "step": cannot parse ' + OBS_q(v) + ' to a valid duration');
  return d;
}
// params: object of name -> string (or list for match[]). Returns { code, body } (body is the exact JSON text).
function OBS_api(path, params) {
  const ok = (data, extra) => ({ code: 200, body: OBS_jsonEsc(JSON.stringify(Object.assign({ status: 'success', data }, extra || {}))) });
  const bad = (type, msg, code) => ({ code: code || 400, body: OBS_jsonEsc(JSON.stringify({ status: 'error', errorType: type, error: msg })) });
  const side = r => { const o = {}; if (r.warnings && r.warnings.length) o.warnings = r.warnings; if (r.infos && r.infos.length) o.infos = r.infos; return o; };
  const f = OBS_fmtAPI;
  try {
    if (path === '/api/v1/query') {
      const t = OBS_parseTime(params.time, 'time', OBS_NOW);
      if (params.timeout !== undefined && params.timeout !== '' && OBS_goDuration(params.timeout) === null && !/^\d+(\.\d+)?$/.test(params.timeout)) return bad('bad_data', 'invalid parameter "timeout": cannot parse ' + OBS_q(params.timeout) + ' to a valid duration');
      let r; try { r = OBS_query(params.query || '', t); } catch (e) { if (e instanceof OBS_Err) return e.type === 'parse' ? bad('bad_data', 'invalid parameter "query": ' + e.msg) : bad('execution', e.msg, 422); throw e; }
      const v = r.value, ts = v.k === 'scalar' || v.k === 'string' ? t : t;
      const data = v.k === 'scalar' ? { resultType: 'scalar', result: [ts, OBS_fmt(v.v)] } /* a scalar is printed with plain 'f' formatting, vector samples with exponents */ : v.k === 'string' ? { resultType: 'string', result: [ts, v.v] }
        : v.k === 'vector' ? { resultType: 'vector', result: v.s.map(x => ({ metric: OBS_sortKeys(x.l), value: [ts, f(x.v)] })) }
        : { resultType: 'matrix', result: v.s.map(x => ({ metric: OBS_sortKeys(x.l), values: x.p.map(([ms, y]) => [ms / 1000, f(y)]) })) };
      return ok(data, side(r));
    }
    if (path === '/api/v1/query_range') {
      const start = OBS_parseTime(params.start, 'start', null), end = OBS_parseTime(params.end, 'end', null);
      if (start === null) return bad('bad_data', 'invalid parameter "start": cannot parse "" to a valid timestamp');
      if (end === null) return bad('bad_data', 'invalid parameter "end": cannot parse "" to a valid timestamp');
      const step = OBS_parseStep(params.step);
      if (step <= 0) return bad('bad_data', 'invalid parameter "step": zero or negative query resolution step widths are not accepted. Try a positive integer');
      if (end < start) return bad('bad_data', 'invalid parameter "end": end timestamp must not be before start time');
      if ((end - start) / step > 11000) return bad('bad_data', 'exceeded maximum resolution of 11,000 points per timeseries. Try decreasing the query resolution (?step=XX)');
      let r; try { r = OBS_queryRange(params.query || '', start, end, step); } catch (e) { if (e instanceof OBS_Err) return e.type === 'parse' ? bad('bad_data', 'invalid parameter "query": ' + e.msg) : e.type === 'range-type' ? bad('bad_data', 'invalid parameter "query": invalid expression type ' + OBS_q(e.msg) + ' for range query, must be Scalar or instant Vector') : bad('execution', e.msg, 422); throw e; }
      return ok({ resultType: 'matrix', result: r.value.s.map(x => ({ metric: OBS_sortKeys(x.l), values: x.p.map(([ms, y]) => [ms / 1000, f(y)]) })) }, side(r));
    }
    let m = /^\/api\/v1\/label\/([^/]+)\/values$/.exec(path);
    if (m) { const set = new Set(); for (const s of OBS_db()) if (s.labels[m[1]] !== undefined) set.add(s.labels[m[1]]); return ok([...set].sort()); }
    if (path === '/api/v1/labels') { const set = new Set(); for (const s of OBS_db()) Object.keys(s.labels).forEach(k => set.add(k)); return ok([...set].sort()); }
    if (path === '/api/v1/series') {
      const ms = [].concat(params['match[]'] || []); if (!ms.length) return bad('bad_data', 'no match[] parameter provided');
      const out = [], seen = new Set();
      for (const q of ms) { let r; try { r = OBS_query(q, OBS_NOW); } catch (e) { return bad('bad_data', 'invalid parameter "match[]": ' + e.msg); } for (const s of OBS_db()) { if (r.value.k === 'vector' && r.value.s.some(x => x.l === s.labels) || false) { const k = OBS_lkey(s.labels); if (!seen.has(k)) { seen.add(k); out.push(OBS_sortKeys(s.labels)); } } } }
      return ok(out);
    }
    if (path === '/-/healthy') return { code: 200, body: 'Prometheus Server is Healthy.\n', plain: true };
    if (path === '/-/ready') return { code: 200, body: 'Prometheus Server is Ready.\n', plain: true };
    return { code: 404, body: '404 page not found\n', plain: true };
  } catch (e) { if (e instanceof OBS_Err && e.type === 'param') return bad('bad_data', e.msg); throw e; }
}
function OBS_formParse(s) { // application/x-www-form-urlencoded: '+' is a space, %XX is a byte
  const o = {};
  for (const pair of s.split('&')) { if (!pair) continue; const i = pair.indexOf('='), k = pair.slice(0, i < 0 ? undefined : i), v = i < 0 ? '' : pair.slice(i + 1); const d = x => { try { return decodeURIComponent(x.replace(/\+/g, ' ')); } catch (e) { return x; } }; const key = d(k); if (key.endsWith('[]')) (o[key] = o[key] || []).push(d(v)); else o[key] = d(v); }
  return o;
}

/* ---------- the shell ---------- */
function OBS_argv(line) { // quote-aware split; '|' outside quotes separates pipeline stages; '<' reads a file
  const stages = [[]]; let cur = '', has = false, q = null;
  const flush = () => { if (has) stages[stages.length - 1].push(cur); cur = ''; has = false; };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === q) q = null; else if (c === '\\' && q === '"' && /["\\$]/.test(line[i + 1] || '')) cur += line[++i]; else cur += c; continue; }
    if (c === '"' || c === "'") { q = c; has = true; continue; }
    if (c === '\\' && i + 1 < line.length) { cur += line[++i]; has = true; continue; }
    if (/\s/.test(c)) { flush(); continue; }
    if (c === '|') { flush(); stages.push([]); continue; }
    cur += c; has = true;
  }
  if (q) return null; flush(); return stages;
}
function OBS_flagSplit(args, spec) { // spec: { long: {name: takesValue}, short: {c: long} }; returns { flags, pos } or { error }
  const flags = {}, pos = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { pos.push(...args.slice(i + 1)); break; }
    if (a.startsWith('--')) {
      const eq = a.indexOf('='), name = a.slice(2, eq < 0 ? undefined : eq), neg = /^no-/.test(name) && spec.long[name.slice(3)] === false;
      if (!(name in spec.long) && !neg) return { error: "unknown long flag '--" + name + "'" };
      const takes = neg ? false : spec.long[name];
      if (takes) { let v = eq >= 0 ? a.slice(eq + 1) : args[++i]; if (v === undefined) return { error: 'expected argument for flag \'--' + name + '\'' }; (flags[name] = flags[name] || []).push(v); } else flags[neg ? name.slice(3) : name] = [neg ? 'false' : 'true'];
    } else if (a.length > 1 && a[0] === '-' && !/^-\d/.test(a)) {
      for (let j = 1; j < a.length; j++) {
        const long = spec.short && spec.short[a[j]]; if (!long) return { error: "unknown short flag '-" + a[j] + "'" };
        if (spec.long[long]) { const v = a.length > j + 1 ? a.slice(j + 1) : args[++i]; if (v === undefined) return { error: "expected argument for flag '-" + a[j] + "'" }; (flags[long] = flags[long] || []).push(v); break; } else flags[long] = ['true'];
      }
    } else pos.push(a);
  }
  return { flags, pos };
}
const OBS_goDur = v => { if (/^\d+(\.\d+)?$/.test(v) && Number(v) === 0) return 0; const d = OBS_goDuration(v); if (d === null) throw new OBS_Err('flag', 'time: invalid duration ' + OBS_q(v)); return d; }; // kingpin parses --step with time.ParseDuration
const OBS_goFlagErr = (name, msg) => ({ out: '', err: name + ': error: ' + msg + ', try --help', code: 1 });
function OBS_goTime(v, what) { // promtool's --time / --start / --end: RFC3339 or Unix timestamp
  const t = OBS_parseTime(v, what, null); return t;
}
function OBS_promVec(l, v) { return OBS_mstr(l) + ' => ' + OBS_fmt(v); }

function OBS_curl(s, args, stdin) {
  const sp = OBS_flagSplit(args, { long: { silent: false, 'show-error': false, get: false, data: true, 'data-urlencode': true, fail: false, request: true, header: true, 'no-progress-meter': false }, short: { s: 'silent', S: 'show-error', G: 'get', d: 'data', f: 'fail', X: 'request', H: 'header' } });
  if (sp.error) { const m = /'(--?\w[\w-]*)'/.exec(sp.error); return { out: '', err: 'curl: option ' + (m ? m[1] : '') + ': is unknown\ncurl: try \'curl --help\' or \'curl --manual\' for more information', code: 2 }; }
  const F = sp.flags; if (!sp.pos.length) return { out: '', err: "curl: no URL specified\ncurl: try 'curl --help' or 'curl --manual' for more information", code: 2 };
  const silent = !!F.silent && !F['show-error'], url = sp.pos[0], um = /^(?:https?:\/\/)?([^/?#]+)(\/[^?#]*)?(?:\?([^#]*))?/.exec(url);
  if (!um) return { out: '', err: 'curl: (3) URL rejected: Malformed input to a URL function', code: 3 };
  const host = um[1], path = um[2] || '/', qs = um[3] || '';
  const refuse = () => ({ out: '', err: silent ? '' : 'curl: (7) Failed to connect to ' + host.replace(/:(\d+)$/, ' port $1') + ' after 0 ms: Couldn\'t connect to server', code: 7 });
  const form = [].concat(F.data || []).join('&'), enc = [].concat(F['data-urlencode'] || []).map(x => { const i = x.indexOf('='); return i < 0 ? encodeURIComponent(x) : x.slice(0, i) + '=' + encodeURIComponent(x.slice(i + 1)); }).join('&');
  const body = [form, enc].filter(Boolean).join('&'), post = body && !F.get;
  const query = [qs, F.get ? body : ''].filter(Boolean).join('&'), params = OBS_formParse(post ? [query, body].filter(Boolean).join('&') : query);
  const tgt = OBS_TARGETS[host];
  if (host === 'localhost:9090' || host === 'prometheus:9090') {
    if (/^\/api\/v1\/(query|query_range|series)$/.test(path) && !post && !F.get && !qs && path === '/api/v1/query' && false) return { out: '', err: '', code: 0 };
    const r = OBS_api(path, params);
    if (F.fail && r.code >= 400) return { out: '', err: silent ? '' : 'curl: (22) The requested URL returned error: ' + r.code, code: 22 };
    return { out: r.plain ? r.body.replace(/\n$/, '') : r.body, err: '', code: 0 };
  }
  if (host === 'localhost:9093' || host === 'alertmanager:9093') return path === '/-/healthy' || path === '/-/ready' ? { out: 'OK', err: '', code: 0 } : { out: '404 page not found', err: '', code: 0 };
  if (tgt) { if (path !== '/metrics') return { out: '404 page not found', err: '', code: 0 }; return { out: OBS_expositionFor(tgt).replace(/\n$/, ''), err: '', code: 0 }; }
  return refuse();
}
function OBS_expositionFor(inst) {
  if (inst.startsWith('worker')) { // the worker's page: counters and gauges
    const db = OBS_db().filter(x => x.labels.instance === inst && /^(jobs_processed_total|queue_depth)$/.test(x.labels.__name__)); let out = '';
    for (const name of ['jobs_processed_total', 'queue_depth']) { out += '# HELP ' + name + ' ' + OBS_HELP[name][1] + '\n# TYPE ' + name + ' ' + OBS_HELP[name][0] + '\n'; for (const x of db.filter(y => y.labels.__name__ === name)) out += name + '{queue="' + x.labels.queue + '"} ' + OBS_fmtG(x.v[x.v.length - 1]) + '\n'; }
    return out;
  }
  return OBS_exposition(inst, OBS_NOW * 1000);
}

function OBS_promtool(s, args, stdin, files) {
  const sp0 = OBS_flagSplit(args, { long: { help: false, version: false, experimental: false, 'enable-feature': true, format: true, time: true, start: true, end: true, step: true, extended: false, lint: true, 'lint-fatal': false, 'ignore-unknown-fields': false, 'query.lookback-delta': true, 'http.config.file': true, header: true, agent: false }, short: { h: 'help', o: 'format' } });
  const cmd = []; let i = 0; while (i < args.length && !args[i].startsWith('-') && cmd.length < 2 && ['query', 'check', 'instant', 'range', 'config', 'rules', 'metrics', 'labels', 'series'].includes(args[i])) { cmd.push(args[i]); i++; }
  if (!args.length) return { out: '', err: 'usage: promtool [<flags>] <command> [<args> ...]\n\nTooling for the Prometheus monitoring system.', code: 1 };
  if (sp0.error) return OBS_goFlagErr('promtool', sp0.error);
  const F = sp0.flags, pos = sp0.pos;
  if (F.version) return { out: 'promtool, version 3.17.0 (branch: HEAD, revision: 09044a3c117f4690a75518ae0ef591a9c7181939)', err: '', code: 0 };
  const sub = pos.slice(0, 2).join(' '), rest = pos.slice(2);
  if (pos[0] === 'query' && (pos[1] === 'instant' || pos[1] === 'range')) {
    if (rest.length < 1) return OBS_goFlagErr('promtool', "required argument 'server' not provided"); if (rest.length < 2) return OBS_goFlagErr('promtool', "required argument 'expr' not provided");
    const server = rest[0].replace(/\/$/, ''), expr = rest[1], m = /^https?:\/\/(localhost|prometheus):(\d+)$/.exec(server);
    if (!m) return { out: '', err: 'query error: Post ' + OBS_q(server + '/api/v1/query' + (pos[1] === 'range' ? '_range' : '')) + ': dial tcp: lookup ' + server.replace(/^https?:\/\//, '').replace(/:\d+$/, '') + ': no such host', code: 1 };
    if (m[2] !== '9090') return { out: '', err: 'query error: Post ' + OBS_q(server + '/api/v1/query' + (pos[1] === 'range' ? '_range' : '')) + ': dial tcp [::1]:' + m[2] + ': connect: connection refused', code: 1 };
    let r;
    try {
      if (pos[1] === 'instant') { const t = OBS_goTime(F.time && F.time[0], 'time'); r = OBS_api('/api/v1/query', { query: expr, ...(t !== null && t !== undefined && F.time ? { time: String(t) } : {}) }); }
      else { // promtool defaults: end = now (the lab's frozen clock), start = end - 5m, step = 1s (also for --step=0)
        const end = F.end ? OBS_goTime(F.end[0], 'end') : OBS_NOW, start = F.start ? OBS_goTime(F.start[0], 'start') : end - 300, st = F.step ? OBS_goDur(F.step[0]) : 0;
        if (start >= end) return { out: '', err: 'start time is not before end time', code: 1 };
        r = OBS_api('/api/v1/query_range', { query: expr, start: String(start), end: String(end), step: String(st > 0 ? st : 1) }); }
    } catch (e) { if (e instanceof OBS_Err && e.type === 'flag') return OBS_goFlagErr('promtool', e.msg); if (e instanceof OBS_Err && e.type === 'param') return { out: '', err: 'error parsing ' + ({ time: 'evaluation time', start: 'start time', end: 'end time' }[e.name] || 'time') + ': ' + (e.bare || e.msg), code: 1 }; throw e; }
    const j = JSON.parse(r.body); if (j.status === 'error') return { out: '', err: 'query error: ' + j.errorType + ': ' + j.error, code: 1 };
    const d = j.data, ts = v => (Number.isInteger(v) ? String(v) : OBS_fmt(v));
    const fmtJ = (F.format && F.format[0]) === 'json';
    if (fmtJ) return { out: JSON.stringify(d.resultType === 'vector' ? d.result : d.result), err: '', code: 0 };
    const num = v => (/^[-+]?(\d|\.)/.test(v) ? OBS_fmt(Number(v)) : v); // promtool prints the float itself, not the API's string
    if (d.resultType === 'scalar') return { out: 'scalar: ' + num(d.result[1]) + ' @[' + ts(d.result[0]) + ']', err: '', code: 0 };
    if (d.resultType === 'string') return { out: '', err: 'query error: bad_response: unexpected value type "string"', code: 1 };
    if (d.resultType === 'vector') return { out: d.result.map(x => OBS_mstr(x.metric) + ' => ' + num(x.value[1]) + ' @[' + ts(x.value[0]) + ']').join('\n'), err: '', code: 0 };
    return { out: d.result.map(x => OBS_mstr(x.metric) + ' =>\n' + x.values.map(p => num(p[1]) + ' @[' + ts(p[0]) + ']').join('\n')).join('\n'), err: '', code: 0 };
  }
  if (pos[0] === 'check' && pos[1] === 'metrics') {
    if (F.lint && F.lint[0] === 'none' && !F.extended) return { out: '', err: 'error: at least one of --extended or linting must be enabled\nUse --extended for cardinality analysis, or remove --lint=none to enable linting', code: 1 };
    const r = OBS_lint(stdin === null ? '' : stdin); if (r.error) return { out: '', err: 'error while linting: ' + r.error, code: 1 };
    let out = [], bad = []; const lint = !(F.lint && F.lint[0] === 'none');
    if (lint) bad.push(...r.problems); // the problems go to stderr, the cardinality table to stdout
    if (F.extended) {
      const names = Object.keys(r.card).sort((a, b) => r.card[b] - r.card[a] || (a < b ? -1 : 1)), total = names.reduce((t, n) => t + r.card[n], 0);
      out.push(OBS_tabular([['Metric', 'Cardinality', 'Percentage'], ...names.map(n => [n, String(r.card[n]), (r.card[n] * 100 / total).toFixed(2) + '%']), ['Total', String(total), '100%']]));
    }
    const code = lint && r.problems.length ? 3 : 0; return { out: out.join('\n'), err: bad.join('\n'), code };
  }
  if (pos[0] === 'check' && pos[1] === 'config') {
    if (!rest.length) return OBS_goFlagErr('promtool', "required argument 'config-files' not provided");
    let out = [], err = [], code = 0;
    for (const f of rest) {
      out.push('Checking ' + f);
      if (!files[f]) return { out: '', err: "promtool: error: path '" + f + "' does not exist, try --help", code: 1 };
      const r = OBS_cfgCheck(f, files[f], files);
      if (!r.ok) { err.push('  FAILED: ' + r.msg); code = 1; continue; }
      if (r.rules.length) out.push('  SUCCESS: ' + r.rules.length + ' rule files found');
      out.push(' SUCCESS: ' + f + ' is valid prometheus config file syntax', '');
      for (const rf of r.rules) { out.push('Checking ' + rf); const rr = OBS_rulesCheck(rf, files[rf]); if (rr.ok) out.push('  SUCCESS: ' + rr.count + ' rules found', ''); else { err.push('  FAILED:\n' + rr.lines.join('\n')); code = 1; } }
    }
    return { out: out.join('\n'), err: err.join('\n'), code };
  }
  if (pos[0] === 'check' && pos[1] === 'rules') {
    const list = rest;
    if (!list.length) { // no file names: promtool reads the rules from stdin
      if (stdin === null || !/\S/.test(stdin)) return { out: 'Checking standard input\n  SUCCESS: 0 rules found\n', err: '', code: 0 };
      const r = OBS_rulesCheck('standard input', stdin); return r.ok ? { out: 'Checking standard input\n  SUCCESS: ' + r.count + ' rules found\n', err: '', code: 0 } : { out: 'Checking standard input', err: '  FAILED:\n' + r.lines.join('\n'), code: 1 };
    }
    let out = [], err = [], code = 0;
    for (const f of list) {
      out.push('Checking ' + f);
      if (!files[f]) return { out: '', err: "promtool: error: path '" + f + "' does not exist, try --help", code: 1 };
      const r = OBS_rulesCheck(f, files[f]);
      if (r.ok) out.push('  SUCCESS: ' + r.count + ' rules found', ''); else { err.push('  FAILED:\n' + r.lines.join('\n')); code = 1; }
    }
    return { out: out.join('\n'), err: err.join('\n'), code };
  }
  if (pos[0] === 'check' || pos[0] === 'query') return OBS_goFlagErr('promtool', pos[1] ? 'expected command but got ' + OBS_q(pos[1]) : 'expected command but got ' + OBS_q(pos[0]));
  return OBS_goFlagErr('promtool', 'expected command but got ' + OBS_q(pos[0]));
}

function OBS_amtool(s, args, stdin, files) {
  const sp = OBS_flagSplit(args, { long: { 'alertmanager.url': true, 'config.file': true, 'verify.receivers': true, tree: false, duration: true, comment: true, author: true, 'output': true, quiet: false, expired: false, version: false, help: false }, short: { o: 'output', q: 'quiet', d: 'duration', c: 'comment', a: 'author' } });
  if (sp.error) return { out: '', err: 'amtool: error: ' + sp.error, code: 1 };
  const F = sp.flags, pos = sp.pos;
  if (F.version) return { out: 'amtool, version 0.35.1 (branch: HEAD, revision: cc2a702d3833dcdb115465827b2820cdef8a0a38)', err: '', code: 0 };
  const cfgFile = F['config.file'] && F['config.file'][0];
  const load = f => (files[f] === undefined ? null : files[f]);
  if (pos[0] === 'check-config') {
    let out = '', err = '', bad = 0;
    for (const f of pos.length < 2 ? ['/dev/stdin'] : pos.slice(1)) { // with no file name amtool reads stdin
      const t = f === '/dev/stdin' ? (stdin || '') : load(f); if (t === null) { return { out: '', err: "amtool: error: path '" + f + "' does not exist\n", code: 1 }; }
      const r = OBS_amCheck(f, t);
      if (r.err) { out += "Checking '" + f + "'  FAILED: " + r.err + '\n'; bad++; } else out += "Checking '" + f + "'  SUCCESS\nFound:\n" + ' - global config\n' + ' - route\n - ' + r.inhibit + ' inhibit rules\n - ' + r.receivers + ' receivers\n - ' + r.templates + ' templates\n\n';
    }
    return { out: out.replace(/\n+$/, ''), err: bad ? 'amtool: error: failed to validate ' + bad + ' file(s)\n' : '', code: bad ? 1 : 0 };
  }
  if (pos[0] === 'config' && pos[1] === 'routes') {
    if (!cfgFile) return { out: '', err: 'amtool: error: You have to specify one of --config.file or --alertmanager.url flags.', code: 1 };
    const t = load(cfgFile); if (t === null) return { out: '', err: "amtool: error: path '" + cfgFile + "' does not exist\n", code: 1 };
    const r = OBS_amCheck(cfgFile, t); if (r.err) return { out: '', err: 'amtool: error: ' + r.err, code: 1 };
    if (pos[2] === 'show' || pos.length === 2) return { out: 'Routing tree:\n' + OBS_amTreeLines(r.tree).join('\n') + '\n', err: '', code: 0 };
    if (pos[2] === 'test') {
      const labels = {}; for (const a of pos.slice(3)) { const m = OBS_amMatcher(a); if (!m || m.op !== '=') return { out: '', err: 'amtool: error: invalid label ' + OBS_q(a), code: 1 }; labels[m.name] = m.value; }
      const hits = OBS_amMatch(r.tree, labels), recv = hits.map(h => h.route.receiver);
      let out = ''; if (F.tree) out += 'Matching routes:\n' + OBS_amTreeLines(r.tree, [].concat(...hits.map(h => h.path))).join('\n') + '\n\n\n';
      out += recv.join(',');
      if (F['verify.receivers']) { const want = F['verify.receivers'][0].split(','); if (JSON.stringify(want) !== JSON.stringify(recv)) return { out: out + '\nWARNING: Expected receivers did not match resolved receivers.', err: '', code: 1 }; }
      return { out, err: '', code: 0 };
    }
  }
  if (pos[0] === 'silence') {
    const url = F['alertmanager.url'] && F['alertmanager.url'][0];
    const um = url && /^https?:\/\/(localhost|alertmanager):(\d+)$/.exec(url.replace(/\/$/, ''));
    if (!um || um[2] !== '9093') { const u = (url || 'http://localhost:9093').replace(/\/$/, ''); return { out: '', err: 'amtool: error: ' + (pos[1] === 'add' ? 'Post' : 'Get') + ' ' + OBS_q(u + '/api/v2/silences') + ': dial tcp [::1]:' + ((/:(\d+)$/.exec(u) || [])[1] || '9093') + ': connect: connection refused', code: 1 }; }
    s.sil = s.sil || [];
    if (pos[1] === 'add') {
      const ms = pos.slice(2).map(a => { const m = OBS_amMatcher(a); return m; }); if (!pos.slice(2).length) return { out: '', err: 'amtool: error: no matchers specified', code: 1 };
      if (ms.some(m => !m)) return { out: '', err: 'amtool: error: bad matcher format', code: 1 };
      const c = F.comment && F.comment[0]; if (!c) return { out: '', err: 'amtool: error: comment required by config\n', code: 1 };
      const durS = F.duration ? OBS_goDuration(F.duration[0]) : 3600; if (durS === null) return { out: '', err: 'amtool: error: not a valid duration string: ' + OBS_q(F.duration[0]), code: 1 };
      const id = OBS_UUIDS[s.sil.length % OBS_UUIDS.length]; s.sil.push({ id, matchers: ms, ends: OBS_NOW * 1000 + durS * 1000, by: F.author ? F.author[0] : 'ops', comment: c, expired: false });
      return { out: id, err: '', code: 0 };
    }
    if (pos[1] === 'query') {
      const want = pos.slice(2).map(OBS_amMatcher).filter(Boolean), list = s.sil.filter(x => (F.expired ? x.expired : !x.expired) && want.every(w => x.matchers.some(m => m.name === w.name && m.op === w.op && m.value === w.value))).sort((a, b) => a.ends - b.ends); // amtool lists silences by end time
      if (F.quiet) return { out: list.map(x => x.id).join('\n'), err: '', code: 0 };
      return { out: OBS_tabular([['ID', 'Matchers', 'Ends At', 'Created By', 'Comment'], ...list.map(x => [x.id, x.matchers.map(m => m.name + m.op + OBS_q(m.value)).join(' '), OBS_utc(x.ends), x.by, x.comment])]), err: '', code: 0 };
    }
    if (pos[1] === 'expire') {
      if (pos.length < 3) return { out: '', err: 'amtool: error: no silence IDs specified', code: 1 };
      for (const id of pos.slice(2)) { const x = s.sil.find(y => y.id === id); if (!x) return { out: '', err: 'amtool: error: [DELETE /silence/{silenceID}] deleteSilence (status 422): {}', code: 1 }; x.expired = true; x.ends = OBS_NOW * 1000; }
      return { out: '', err: '', code: 0 };
    }
  }
  if (!pos.length) return { out: '', err: 'usage: amtool [<flags>] <command> [<args> ...]', code: 1 };
  return { out: '', err: 'amtool: error: expected command but got ' + OBS_q(pos[0]), code: 1 };
}

function OBS_stage(s, argv, stdin, files) {
  const [cmd, ...a] = argv;
  switch (cmd) {
    case 'curl': return OBS_curl(s, a, stdin);
    case 'promtool': return OBS_promtool(s, a, stdin, files);
    case 'amtool': return OBS_amtool(s, a, stdin, files);
    case 'cat': { if (!a.length) return { out: stdin === null ? '' : stdin.replace(/\n$/, ''), err: '', code: 0 }; let out = [], err = [], code = 0; for (const f of a) { if (files[f] === undefined) { err.push('cat: ' + f + ': No such file or directory'); code = 1; } else out.push(files[f].replace(/\n$/, '')); } return { out: out.join('\n'), err: err.join('\n'), code }; }
    case 'ls': return { out: OBS_FILE_ORDER.slice().sort().join('\n'), err: '', code: 0 };
    case 'echo': return { out: a.map(x => (x === '$?' ? String(s.prev) : x)).join(' '), err: '', code: 0 };
    case 'head': { const n = a[0] === '-n' ? Number(a[1]) : /^-\d+$/.test(a[0] || '') ? -Number(a[0]) : 10; if (!Number.isInteger(n) || n < 0) return { out: '', err: 'head: invalid number of lines: ' + OBS_q(a[1] || a[0]), code: 1 }; return { out: (stdin || '').split('\n').filter((l, i, arr) => !(i === arr.length - 1 && l === '')).slice(0, n).join('\n'), err: '', code: 0 }; }
    case 'grep': {
      const flags = a.filter(x => /^-[vcEi]+$/.test(x)).join(''), pat = a.filter(x => !/^-[vcEi]+$/.test(x))[0];
      if (pat === undefined) return { out: '', err: 'usage: grep [-abcdDEFGHhIiJLlMmnOopqRSsUVvwXxZz] [-A num] [-B num] [-C[num]]', code: 2 };
      let re; try { re = new RegExp(pat, flags.includes('i') ? 'i' : ''); } catch (e) { return { out: '', err: 'grep: ' + pat + ': invalid regular expression', code: 2 }; }
      const lines = (stdin || '').split('\n').filter((l, i, arr) => !(i === arr.length - 1 && l === '')), hit = lines.filter(l => re.test(l) !== flags.includes('v'));
      return { out: flags.includes('c') ? String(hit.length) : hit.join('\n'), err: '', code: hit.length ? 0 : 1 };
    }
    case 'wc': { if (a[0] !== '-l') return { out: '', err: 'usage: wc [-clmw] [file ...]', code: 1 }; return { out: String((stdin || '').split('\n').filter(Boolean).length).padStart(8, ' '), err: '', code: 0 }; }
    default: return { out: '', err: 'command not found: ' + cmd, code: 127 };
  }
}
// One line the way the terminal engine hands it over. Returns a string, or { out, err } when something went to stderr.
function OBS_shell(s, line) {
  s.prev = s.exit || 0; s.exit = 0;
  if (!/\S/.test(line)) return '';
  const stages = OBS_argv(line); if (!stages) { s.exit = 2; return { err: 'unexpected EOF while looking for matching quote' }; }
  const files = Object.assign({}, OBS_FILES);
  let data = null, last = null;
  for (let i = 0; i < stages.length; i++) {
    let argv = stages[i]; if (!argv.length) { s.exit = 2; return { err: "syntax error near unexpected token '|'" }; }
    const li = argv.indexOf('<'); if (li >= 0) { const f = argv[li + 1]; if (files[f] === undefined) { s.exit = 1; return { err: 'no such file or directory: ' + f }; } data = files[f]; argv = argv.slice(0, li).concat(argv.slice(li + 2)); }
    last = OBS_stage(s, argv, data, files); s.exit = last.code;
    data = last.out === '' ? '' : last.out + '\n';
    if (i < stages.length - 1 && last.err) { /* stderr of a middle stage goes to the screen */ }
  }
  const out = last.out, err = last.err ? last.err.replace(/\n+$/, '') : '';
  if (err) return out ? { out, err } : { err };
  return out;
}

;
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

;
// Module 2: scraping and storage. Targets, jobs, up and relabeling; the TSDB: head, WAL, blocks, compaction and retention.
// Every top-level name starts with OB2_. Helpers from m1.js (OB1_) are reused.

/* ---------- Lesson 4: scraping ---------- */
const OB2_scrape = {
  id: 'obs-scrape', title: 'Scraping: targets, jobs, up and relabeling', mins: 12,
  goal: 'read a scrape config, find a dead target with `up`, and say which relabeling stage can drop what.',
  cards: [
    { t: 'read', h: 'A target dies at 23:45. How does anyone find out?',
      body: 'Prometheus **pulls**. Every `scrape_interval` (15 s here) it makes an HTTP request to each [[target]] and stores what it gets. The list of targets comes from a [[scrape config|job]]: `static_configs` for fixed hosts, or service discovery (Kubernetes, Consul, DNS, files) for hosts that come and go.\n\nEvery scrape produces one extra series for free: `up`. It is `1` if the scrape worked and `0` if not (a timeout, a refused connection, a bad status or content type). Prometheus also attaches two labels to every series: `job` (the job name) and `instance` (the target\'s host:port).\n\nThat is why a dead target is easy to see: its `up` drops to 0 even when the app cannot say anything.',
      points: ['`up` is written by Prometheus, not by your app', '`scrape_timeout` must not be longer than `scrape_interval`', 'It also writes scrape_duration_seconds and scrape_samples_scraped for every target', 'Targets come from static_configs or service discovery'] },
    { t: 'viz', h: 'From a target address to a stored sample', body: 'The path of one target through a scrape config. The lower row shows its labels at each stage.', size: [800, 330],
      nodes: {
        d: { x: 80, y: 70, label: 'discover', sub: 'static or SD', w: 130, kind: 'a' },
        r: { x: 240, y: 70, label: 'relabel', sub: 'relabel_configs', w: 130, kind: 'b', state: 'off' },
        sc: { x: 400, y: 70, label: 'scrape', sub: 'GET /metrics', w: 130, kind: 'c', state: 'off' },
        m: { x: 560, y: 70, label: 'metric relabel', sub: 'per sample', w: 130, kind: 'b', state: 'off' },
        db: { x: 720, y: 70, label: 'TSDB', sub: 'head block', w: 130, kind: 'd', state: 'off' },
        tgt: { x: 400, y: 230, label: 'api-3:8080', sub: 'the target', w: 160, kind: 'n', state: 'off' }
      },
      edges: [['d', 'r'], ['r', 'sc'], ['sc', 'm'], ['m', 'db']],
      steps: [
        { cap: 'Discovery produces a target with raw labels: `__address__="api-1:8080"` and `job="api"`.', do: [['set', 'd', { state: 'active' }], ['var', 'labels', '__address__, job']] },
        { cap: 'relabel_configs run on the target before any request. They can keep or drop targets and rewrite labels.', do: [['set', 'd', { state: 'ok' }], ['set', 'r', { state: 'active' }], ['send', 'd', 'r', 'target']] },
        { cap: 'Labels starting with __ are removed afterwards. `instance` defaults to the address, so it is now api-1:8080.', do: [['set', 'r', { state: 'ok' }], ['var', 'labels', 'job, instance']] },
        { cap: 'Prometheus requests /metrics. A reply with a valid Content-Type within the timeout means up = 1.', do: [['set', 'sc', { state: 'active' }], ['send', 'r', 'sc', 'GET'], ['link', 'sc', 'tgt', { dash: true }], ['var', 'up', 1]] },
        { cap: 'metric_relabel_configs run on each sample after the scrape. This is where you drop a metric by name or a label.', do: [['set', 'sc', { state: 'ok' }], ['set', 'm', { state: 'active' }], ['send', 'sc', 'm', 'samples']] },
        { cap: 'Surviving samples are appended to the head block with the scrape time. Prometheus also writes up and scrape_*.', do: [['set', 'm', { state: 'ok' }], ['set', 'db', { state: 'active' }], ['send', 'm', 'db', 'append', 'ok']] },
        { cap: 'api-3 stops answering. The scrape fails, up becomes 0, and its old series are marked stale.', do: [['set', 'tgt', { state: 'bad' }], ['set', 'sc', { state: 'bad' }], ['var', 'up', 0], ['note', 'tgt', 'connection refused']] }
      ],
      predict: { at: 4, q: 'You want to stop storing every metric whose name starts with go_ from a target. Which stage can do that?', options: ['relabel_configs', 'metric_relabel_configs', 'scrape_timeout', 'the up series'], answer: 1, why: 'Metric names exist only after the scrape. metric_relabel_configs see every sample and can drop it by __name__. relabel_configs only see the target\'s labels.' } },
    { t: 'quiz', q: 'api-1 shows `up == 1`, yet users get errors from it. What does `up == 1` actually tell you?',
      options: ['The last scrape of /metrics succeeded', 'The application is healthy and serving users', 'The target has no alerts firing', 'All metrics from the target are being stored'], answer: 0,
      why: '`up` only says Prometheus could fetch and parse the metrics page. A broken checkout can still serve /metrics. Alert on error ratio and latency too, not only on `up`.',
      whyNot: { 1: 'The metrics endpoint can work while the app fails. `up` says nothing about user requests.', 2: 'Alerts are evaluated from rules. `up` does not know about them.', 3: 'Metric relabeling or a sample limit can still drop samples. `up` says the scrape itself worked.' } },
    { t: 'cmds', list: ['cat', 'promtool check config', 'promtool query instant', 'curl', 'head', 'echo'] },
    { t: 'play', kind: 'terminal', h: 'Try it: read the config, find the dead target',
      body: 'The files are in ~/shop-monitoring. Check the scrape config, ask Prometheus which target is down, and then see why a config can be rejected. Exit codes tell scripts what happened: `echo $?` shows the last one.',
      size: [800, 230], prompt: '$', welcome: OB1_WELCOME,
      init: OB1_init,
      cmds: OB1_cmds(),
      try: ['cat prometheus.yml', 'promtool check config prometheus.yml', "promtool query instant http://localhost:9090 'up == 0'", 'curl -s api-3:8080/metrics', 'echo $?', 'promtool check config prometheus-timeout.yml', 'promtool check config prometheus-typo.yml', 'curl -s localhost:8080/metrics | head -n 3'],
      view: s => {
        const ok = OB1_ran(s, /check config prometheus\.yml/), down = OB1_saw(s, /instance="api-3:8080".*=> 0/), bad = (s.log || []).some(e => /check config/.test(e.line) && e.code === 1);
        return { nodes: {
          cfg: { x: 110, y: 90, label: 'prometheus.yml', sub: bad ? 'rejected' : ok ? 'valid' : 'not checked', w: 170, kind: 'a', state: bad ? 'bad' : ok ? 'ok' : undefined },
          p: { x: 400, y: 90, label: 'Prometheus', sub: '15 s scrapes', kind: 'b' },
          t: { x: 680, y: 90, label: 'api-3:8080', sub: down ? 'up = 0, refused' : 'up = ?', w: 170, kind: 'c', state: down ? 'bad' : undefined }
        }, edges: [['cfg', 'p', { tone: ok ? 'ok' : bad ? 'bad' : undefined }], ['p', 't', { tone: down ? 'bad' : undefined, dash: down }]] };
      },
      goals: [
        { text: 'Check prometheus.yml: it is valid (and so are the rules it loads)', check: s => OB1_ran(s, /^promtool check config prometheus\.yml\s*$/), solve: ['cat prometheus.yml', 'promtool check config prometheus.yml'] },
        { text: 'Find the target that is down with `up == 0`, then confirm with curl that it refuses the connection (exit 7)', check: s => OB1_saw(s, /instance="api-3:8080".*=> 0/) && (s.log || []).some(e => /^curl .*api-3:8080/.test(e.line) && e.code === 7), solve: ["promtool query instant http://localhost:9090 'up == 0'", 'curl -s api-3:8080/metrics', 'echo $?'] },
        { text: 'Break it: check prometheus-timeout.yml and read why Prometheus rejects it', check: s => OB1_sawLine(s, /check config prometheus-timeout\.yml/, /global scrape timeout greater than scrape interval/), solve: ['promtool check config prometheus-timeout.yml'] }
      ],
      hints: ['cat prometheus.yml shows the config. promtool check config prometheus.yml validates it.', 'up == 0 keeps only the series whose value is 0. The instance label names the dead target.', 'prometheus-timeout.yml sets a scrape_timeout of 10s with a scrape_interval of 5s. Run promtool check config on it.'],
      done: 'You found the dead target from `up` and saw how a bad config is caught before it reaches the server. Always run promtool check config in CI.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** reloading a config you have not checked, or dropping labels with `relabel_configs` when you meant `metric_relabel_configs`. A bad config makes the reload fail and Prometheus keeps the old one, so the change silently does not happen.\n\n**Best practice:** run `promtool check config` in CI, and reload with `POST /-/reload` (or SIGHUP) only after it passes. Use relabel_configs to choose targets and set target labels, and metric_relabel_configs to drop noisy metrics.',
      points: ['relabel_configs: before the scrape, on target labels', 'metric_relabel_configs: after the scrape, on each sample (not on up)', 'action: keep / drop / replace / labelmap / labeldrop / labelkeep', 'A failed reload keeps the old config and logs the error'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these will make `up` 0 for a target? Pick all that apply.',
      options: ['The connection is refused', 'The scrape takes longer than scrape_timeout', 'The response has no valid Content-Type (Prometheus 3)', 'The app has a bug that returns 500 on the checkout page'], answer: [0, 1, 2],
      why: 'up is 0 whenever the scrape of /metrics fails: a refused connection, a timeout, a bad status or an invalid content type. A bug on another URL does not affect /metrics.',
      whyNot: { 3: 'Prometheus only requests /metrics. A failing checkout page does not change that scrape, which is why you also alert on error ratio.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the command that checks the config file before you reload Prometheus.', pre: 'promtool check ', post: ' prometheus.yml', answer: ['config'], placeholder: 'subcommand',
      why: '`promtool check config` validates the config and the rule files it lists. `check rules` validates only rule files.' },
    { t: 'recap', points: ['Prometheus pulls `/metrics` from each [[target]] every `scrape_interval`.', '`up` is written by Prometheus: 1 for a good scrape, 0 for a failed one. `job` and `instance` are added to every series.', '`relabel_configs` choose targets and labels before the scrape; `metric_relabel_configs` drop samples after it.', 'Validate with `promtool check config` before every reload.'],
      cheat: [['promtool check config prometheus.yml', 'validate the config and its rule files'], ["promtool query instant http://localhost:9090 'up == 0'", 'list targets that are down'], ['curl -s <target>/metrics', 'fetch a target page by hand'], ['echo $?', 'exit code of the last command']] }
  ]
};

/* ---------- Lesson 5: the TSDB ---------- */
// Capacity maths from the Prometheus storage docs: needed_disk_space = retention_seconds * samples_per_second * bytes_per_sample (about 1 to 2 bytes).
function OB2_cap(v, missed) {
  const sps = v.series / v.interval, bytes = v.days * 86400 * sps * 1.5, inWin = Math.max(0, Math.floor(v.window / v.interval) - (missed || 0));
  return { sps, gb: bytes / 1e9, inWin, rateOk: inWin >= 2, solid: inWin >= 4 };
}
const OB2_tsdb = {
  id: 'obs-tsdb', title: 'Inside the TSDB: head, WAL, blocks and retention', mins: 12,
  goal: 'follow a sample from the scrape to a block on disk, and size disk and rate() windows from the scrape interval.',
  cards: [
    { t: 'read', h: 'Where does a sample go after the scrape?',
      body: 'Prometheus keeps its data in its own time series database (the [[TSDB]]). New samples go to the [[head block]]: the last ~2 hours, in memory. Every write is also appended to the [[WAL]] (write-ahead log) on disk, so a crash loses nothing. When the process restarts it replays the WAL to rebuild the head.\n\nSamples of one series are packed into [[chunk|chunks]] of about 120 samples, using delta and XOR compression: roughly 1 to 2 bytes per sample. About every 2 hours the head is written out as an immutable **block** (a directory with `chunks/`, `index`, `meta.json` and `tombstones`). Background compaction merges small blocks into bigger ones.',
      points: ['Head = recent data in memory, protected by the WAL', 'Block = 2 hours of data, immutable, on disk', 'Compaction merges blocks, up to 10% of retention or 31 days', 'Retention deletes whole blocks: default 15 days'] },
    { t: 'viz', h: 'The life of a sample', body: 'From the scrape, through memory and the WAL, to blocks and retention.', size: [800, 330],
      nodes: {
        sc: { x: 80, y: 70, label: 'scrape', sub: 'every 15 s', w: 120, kind: 'a' },
        head: { x: 290, y: 70, label: 'head', sub: 'RAM, ~2 h', w: 130, kind: 'b', state: 'off' },
        wal: { x: 290, y: 200, label: 'wal/', sub: '128 MB segments', w: 140, kind: 'd', state: 'off' },
        mm: { x: 500, y: 70, label: 'chunks_head/', sub: 'mmap, ~120 each', w: 150, kind: 'c', state: 'off' },
        blk: { x: 710, y: 70, label: 'block 2 h', sub: 'chunks + index', w: 140, kind: 'a', state: 'off' },
        cmp: { x: 500, y: 200, label: 'compaction', sub: 'merge blocks', w: 140, kind: 'e', state: 'off' },
        ret: { x: 710, y: 200, label: 'retention', sub: 'drop old blocks', w: 140, kind: 'n', state: 'off' }
      },
      edges: [['sc', 'head'], ['head', 'wal', { dash: true }], ['head', 'mm'], ['mm', 'blk', { dash: true }], ['blk', 'cmp', { dash: true }], ['cmp', 'ret', { dash: true }]],
      steps: [
        { cap: 'Each scrape appends one sample per series to the head, in memory. This is the only place new data can go.', do: [['set', 'head', { state: 'active' }], ['send', 'sc', 'head', 'samples']] },
        { cap: 'At the same time the write goes to the WAL, so it survives a crash.', do: [['set', 'wal', { state: 'ok' }], ['send', 'head', 'wal', 'append', 'ok']] },
        { cap: 'When a series has about 120 samples, that chunk is written to chunks_head/ and memory-mapped, freeing RAM.', do: [['set', 'mm', { state: 'ok' }], ['send', 'head', 'mm', 'full chunk']] },
        { cap: 'Prometheus restarts. It replays the WAL and the mapped chunks to rebuild the head. Nothing is lost.', do: [['set', 'head', { state: 'warn' }], ['send', 'wal', 'head', 'replay', 'ok'], ['note', 'head', 'rebuilt']] },
        { cap: 'Every ~2 hours the oldest head data is cut into an immutable block on disk, and the WAL for it is truncated.', do: [['set', 'head', { state: 'ok' }], ['set', 'blk', { state: 'ok' }], ['send', 'mm', 'blk', 'cut block', 'ok']] },
        { cap: 'Compaction merges neighbouring blocks into bigger ones, so queries open fewer files.', do: [['set', 'cmp', { state: 'active' }], ['send', 'blk', 'cmp', 'merge']] },
        { cap: 'Retention drops whole blocks older than --storage.tsdb.retention.time (default 15d) or over retention.size.', do: [['set', 'cmp', { state: 'ok' }], ['set', 'ret', { state: 'active' }], ['send', 'cmp', 'ret', 'old blocks', 'warn']] }
      ],
      predict: { at: 3, q: 'Prometheus is killed and restarted. The last 30 minutes of samples were only in the head. What happens to them?', options: ['They are rebuilt from the WAL', 'They are lost', 'They are re-scraped from the targets', 'They are read from the last block'], answer: 0, why: 'Every write is in the WAL before it is acknowledged. On start Prometheus replays the WAL to rebuild the head. Only a corrupted or deleted WAL loses data.' } },
    { t: 'quiz', q: 'You set `--storage.tsdb.retention.time=30d` and keep the default for everything else. What is deleted, and when?',
      options: ['Whole blocks whose newest sample is older than 30 days, during background cleanup', 'Single samples older than 30 days, as they expire', 'Everything in the head block at the 30 day mark', 'Nothing: retention only applies to the WAL'], answer: 0,
      why: 'Retention works on blocks, not on samples. A block is removed when all of its data is past the limit, so disk use can briefly exceed the limit.',
      whyNot: { 1: 'Blocks are immutable. Prometheus never rewrites them to remove single samples (deletes use tombstones through the admin API).', 2: 'The head only holds about 2 hours. It is not affected by a multi-day retention.', 3: 'Retention is about blocks. The WAL is truncated when the head is cut into a block.' } },
    { t: 'play', kind: 'controls', h: 'Try it: size the disk and the rate() window',
      body: 'Disk need = retention seconds × samples per second × bytes per sample (the docs say about 1 to 2; this lab uses 1.5). A `rate()` window must hold at least two samples, and about four is the usual rule of thumb. Change the numbers and press the button to simulate a missed scrape.',
      size: [800, 220],
      init: () => ({ missed: 0, hadFour: false, emptied: false }),
      controls: [
        { id: 'series', type: 'range', label: 'Active series', min: 100000, max: 2000000, step: 100000, value: 1000000 },
        { id: 'interval', type: 'range', label: 'Scrape interval', min: 5, max: 60, step: 5, value: 15, unit: 's' },
        { id: 'days', type: 'range', label: 'Retention', min: 1, max: 90, step: 1, value: 30, unit: 'days' },
        { id: 'window', type: 'range', label: 'rate() window', min: 15, max: 600, step: 15, value: 30, unit: 's' },
        { id: 'miss', type: 'button', label: 'A scrape fails (miss one)', tone: 'bad', run: s => { s.missed++; const c = OB2_cap(s.v, s.missed); if (s.hadFour && !c.rateOk) s.emptied = true; } }
      ],
      update: s => { const c = OB2_cap(s.v, s.missed); if (c.solid) s.hadFour = true; },
      view: s => {
        const c = OB2_cap(s.v, s.missed);
        return { nodes: {
          sc: { x: 110, y: 90, label: 'scrape', sub: 'every ' + s.v.interval + ' s', kind: 'a' },
          d: { x: 400, y: 90, label: c.gb.toFixed(c.gb < 10 ? 1 : 0) + ' GB on disk', sub: OB1_comma(Math.round(c.sps)) + ' samples/s', w: 210, kind: 'd', state: c.gb > 100 ? 'warn' : 'ok' },
          w: { x: 680, y: 90, label: 'rate() window ' + s.v.window + ' s', sub: c.inWin + ' samples · ' + (c.rateOk ? (c.solid ? 'ok' : 'thin') : 'no data'), w: 220, kind: 'b', state: c.rateOk ? (c.solid ? 'ok' : 'warn') : 'bad' }
        }, edges: [['sc', 'd'], ['d', 'w', { dash: true }]] };
      },
      readout: s => { const c = OB2_cap(s.v, s.missed); return [['Samples per second', OB1_comma(Math.round(c.sps))], ['Disk for retention', c.gb.toFixed(1) + ' GB'], ['Samples in the window', c.inWin + (s.missed ? ' (after ' + s.missed + ' missed)' : '')], ['rate() result', c.rateOk ? 'a value' : 'empty (needs 2+ samples)']]; },
      goals: [
        { text: 'Get the disk estimate under 100 GB without changing the number of series', check: s => s.v.series === 1000000 && OB2_cap(s.v).gb < 100, solve: [{ interval: 30 }, { days: 15 }] },
        { text: 'Set the rate() window so it holds at least 4 samples (the rule of thumb)', check: s => OB2_cap(s.v).solid && s.hadFour, solve: [{ window: 120 }] },
        { text: 'Break it: miss scrapes until the window has fewer than 2 samples and rate() goes empty', check: s => s.emptied, solve: ['miss', 'miss', 'miss'] }
      ],
      hints: ['Disk grows with retention and shrinks with a longer interval. Try 30 s and 15 days.', 'Samples in the window = window ÷ interval. You want at least 4.', 'Each press removes one sample from the window. With 4 samples, 3 presses leave 1.'],
      done: 'Rule of thumb: make the rate() window at least four times the scrape interval, so one or two failed scrapes do not blank the graph.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `rate(x[1m])` with a 60 s scrape interval. The window holds one sample, so rate returns nothing, and a single slow scrape makes the graph flicker.\n\n**Best practice:** use a window of at least four scrape intervals (`[1m]` for 15 s, `[5m]` for 1 min). Size disk from the formula, keep 20% free, and cap with `--storage.tsdb.retention.size`. For long retention or several servers, send data to long-term storage with remote write.',
      points: ['--storage.tsdb.retention.time default 15d; --storage.tsdb.retention.size is off by default', 'Aim for retention.size at 80–85% of the disk', 'WAL compression is on by default', 'Back up with snapshots, not by copying a live directory'] },
    { t: 'quiz', kind: 'order', q: 'Order what happens to one sample, from first to last.',
      items: ['The scrape appends it to the head block in memory and to the WAL', 'Its chunk fills up and is memory-mapped from chunks_head/', 'About two hours later the head is cut into an immutable block', 'Compaction merges the block with its neighbours', 'Retention deletes the block once it is older than the limit'],
      why: 'Data enters through the head and the WAL, is cut into a 2-hour block, is merged by compaction, and finally disappears with its whole block when retention says so.' },
    { t: 'quiz', q: 'A server ingests 100,000 samples per second and you keep 15 days at about 1.5 bytes per sample. Roughly how much disk do you need?',
      options: ['About 190 GB', 'About 19 GB', 'About 1.9 TB', 'About 1.9 GB'], answer: 0,
      why: '15 days = 1,296,000 s. 1,296,000 × 100,000 × 1.5 bytes = 194 GB, so about 190 GB, before free space.',
      whyNot: { 1: 'That is ten times too small. Multiply the three numbers: seconds × samples per second × bytes.', 2: 'That is ten times too large. A sample costs 1 to 2 bytes, not 15.', 3: 'That is a hundred times too small. 1.3 million seconds at 100,000 per second is 130 billion samples.' } },
    { t: 'recap', points: ['New samples go to the [[head block]] in memory and to the [[WAL]]; a restart replays the WAL.', 'About every 2 hours the head becomes an immutable block; compaction merges blocks.', 'Retention deletes whole blocks: 15 days by default, or by size.', 'Disk ≈ retention seconds × samples per second × 1 to 2 bytes. A rate() window should hold about four samples.'],
      cheat: [['--storage.tsdb.retention.time=30d', 'keep 30 days'], ['--storage.tsdb.retention.size=200GB', 'cap block disk use'], ['disk = seconds × samples/s × 1.5', 'capacity estimate'], ['rate(x[4 × interval])', 'safe window rule of thumb']] }
  ]
};

const OB2 = { title: 'Scraping and storage', desc: 'Stage 2. How Prometheus pulls data from targets, and how the TSDB stores, compacts and expires it.', lessons: [OB2_scrape, OB2_tsdb] };

;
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

;
// Module 4: operating. Recording and alerting rules, Alertmanager, SLOs and burn rates; OpenTelemetry, the Collector, sampling and exemplars.
// Every top-level name starts with OB4_. Helpers from m1.js (OB1_) are reused.

/* ---------- Lesson 10: rules and Alertmanager ---------- */
const OB4_AM = ' --alertmanager.url=http://localhost:9093';
const OB4_SIL = "amtool silence add alertname=HighErrorRatio job=api --comment='deploy in progress' --duration=2h" + OB4_AM;
const OB4_alerts = {
  id: 'obs-alerts', title: 'Recording rules, alerts and Alertmanager', mins: 12,
  goal: 'write and check a recording rule and an alerting rule, and trace an alert through Alertmanager routing, inhibition and silences.',
  cards: [
    { t: 'read', h: 'An alert must not page you for a blip, and must not page ten people for one outage',
      body: 'Prometheus evaluates **rules** every `evaluation_interval`. A [[recording rule]] saves the result of an expression as a new series (`job:http_errors:ratio_rate5m`), so dashboards and alerts do not recompute it. An [[alerting rule]] has an `expr`: every series it returns is an active alert.\n\nWith `for: 10m` an alert is *pending* until the expression has returned that series on every evaluation for ten minutes, and only then *firing*. Prometheus sends firing alerts to [[Alertmanager]], which does not evaluate anything. It **groups** alerts, **routes** them to receivers (pager, chat, ticket), **inhibits** noise and honours **silences**.',
      points: ['Naming: `level:metric:operations`, e.g. job:http_requests:rate5m', '`for` avoids paging for a blip; `keep_firing_for` avoids flapping', 'Labels route the alert; annotations (summary, runbook) describe it', 'Alertmanager groups by `group_by`, waits `group_wait` 30 s, then repeats every `repeat_interval` 4 h'] },
    { t: 'viz', h: 'An alert\'s journey', body: 'The error ratio rule from rules.yml, from the first bad sample to a page.', size: [800, 330],
      nodes: {
        rule: { x: 100, y: 70, label: 'rule', sub: 'expr + for: 10m', w: 140, kind: 'a' },
        pend: { x: 280, y: 70, label: 'pending', sub: 'true, waiting', w: 130, kind: 'd', state: 'off' },
        fire: { x: 450, y: 70, label: 'firing', sub: 'sent every eval', w: 130, kind: 'e', state: 'off' },
        am: { x: 630, y: 70, label: 'Alertmanager', sub: 'group + route', w: 150, kind: 'b', state: 'off' },
        pager: { x: 630, y: 230, label: 'oncall-pager', sub: 'severity=page', w: 150, kind: 'c', state: 'off' },
        chat: { x: 280, y: 230, label: 'team-chat', sub: 'default route', w: 140, kind: 'n', state: 'off' },
        inh: { x: 450, y: 230, label: 'inhibited', sub: 'TargetDown firing', w: 140, kind: 'n', state: 'off' }
      },
      edges: [['rule', 'pend'], ['pend', 'fire'], ['fire', 'am'], ['am', 'pager', { dash: true }], ['am', 'chat', { dash: true }]],
      steps: [
        { cap: 'The expression `job:http_errors:ratio_rate5m > 0.05` returns api for the first time. The alert is pending.', do: [['set', 'pend', { state: 'active' }], ['var', 'for', '0 of 10 min']] },
        { cap: 'It stays pending while the expression keeps returning the series. If it stops for one evaluation, the alert resets.', do: [['var', 'for', '6 of 10 min'], ['note', 'pend', 'still true']] },
        { cap: 'After 10 minutes it fires. Prometheus now sends it to Alertmanager on every evaluation.', do: [['set', 'pend', { state: 'ok' }], ['set', 'fire', { state: 'active' }], ['send', 'pend', 'fire', '10 min', 'ok'], ['var', 'for', '10 of 10 min']] },
        { cap: 'Alertmanager groups it with other alerts that share alertname and job, and waits group_wait before the first notification.', do: [['set', 'fire', { state: 'ok' }], ['set', 'am', { state: 'active' }], ['send', 'fire', 'am', 'alert']] },
        { cap: 'The route tree picks a receiver: severity=page goes to oncall-pager. First matching child wins unless `continue: true`.', do: [['set', 'pager', { state: 'ok' }], ['send', 'am', 'pager', 'page', 'ok']] },
        { cap: 'If TargetDown is also firing for the same job, an inhibit rule mutes this alert: the dead target is the cause, not the symptom.', do: [['set', 'pager', { state: 'off' }], ['set', 'inh', { state: 'warn' }], ['note', 'inh', 'muted']] }
      ],
      predict: { at: 2, q: 'The rule has `for: 10m`. The condition is true for 4 minutes, then false for one evaluation, then true again. What state is the alert in right after it becomes true again?', options: ['Pending, with the 10 minutes starting over', 'Firing immediately', 'Pending, with 4 minutes already counted', 'Resolved'], answer: 0, why: '`for` needs the expression to be true on every evaluation for the whole duration. One false evaluation resets the pending timer to zero.' } },
    { t: 'quiz', q: 'Three alerts fire: HighErrorRatio for api, TargetDown for api, and HighLatency for api. An inhibit rule has source alertname=TargetDown, target severity=~"page|ticket", equal [job]. What reaches the receivers?',
      options: ['Only TargetDown, if the other two have severity page or ticket and the same job', 'All three alerts', 'Only the first alert that fired', 'Nothing, because inhibition silences the source too'], answer: 0,
      why: 'Inhibition mutes target alerts while a source alert is firing and the `equal` labels match. The source (TargetDown) is still delivered. Alerts without severity page or ticket would not be muted.',
      whyNot: { 1: 'The inhibit rule exists to stop this: the symptom alerts are muted while the cause is firing.', 2: 'Alertmanager does not pick by time. It uses matchers and the route tree.', 3: 'The source alert is never inhibited by its own rule. You want to hear about the cause.' } },
    { t: 'cmds', list: ['cat', 'promtool check rules', 'amtool check-config', 'amtool config routes', 'amtool silence'] },
    { t: 'play', kind: 'terminal', h: 'Try it: check rules, test a route, add a silence',
      body: 'Check the rule files, ask Alertmanager\'s config where an alert would go, and silence an alert during a deploy. The silence commands talk to Alertmanager at localhost:9093.',
      size: [800, 230], prompt: '$', welcome: OB1_WELCOME,
      init: OB1_init,
      cmds: OB1_cmds(),
      try: ['cat rules.yml', 'promtool check rules rules.yml', 'promtool check rules rules-broken.yml', 'amtool check-config alertmanager.yml', 'amtool config routes show --config.file=alertmanager.yml', 'amtool config routes test --config.file=alertmanager.yml severity=page team=payments', 'amtool config routes test --config.file=alertmanager.yml --tree severity=ticket', OB4_SIL, 'amtool silence query' + OB4_AM],
      view: s => {
        const good = OB1_ran(s, /check rules rules\.yml/), bad = OB1_saw(s, /could not parse expression/), routed = OB1_saw(s, /^payments-pager$/m), sil = OB1_ran(s, /silence add/);
        return { nodes: {
          r: { x: 110, y: 90, label: 'rules.yml', sub: bad ? 'broken file rejected' : good ? '4 rules ok' : 'unchecked', w: 170, kind: 'a', state: good ? 'ok' : bad ? 'bad' : undefined },
          a: { x: 400, y: 90, label: 'route tree', sub: routed ? 'page + payments → payments-pager' : 'untested', w: 230, kind: 'b', state: routed ? 'ok' : 'off' },
          s: { x: 690, y: 90, label: 'silence', sub: sil ? 'muted for 2 h' : 'none', w: 200, kind: 'c', state: sil ? 'ok' : 'off' }
        }, edges: [['r', 'a', { dash: !routed }], ['a', 's', { dash: !sil }]] };
      },
      goals: [
        { text: 'Check rules.yml (4 rules found), then check rules-broken.yml and read the parse error', check: s => OB1_sawLine(s, /check rules rules\.yml/, /4 rules found/) && OB1_sawLine(s, /check rules rules-broken\.yml/, /unclosed left parenthesis/), solve: ['promtool check rules rules.yml', 'promtool check rules rules-broken.yml'] },
        { text: 'Ask which receiver gets severity=page, team=payments (the most specific child route)', check: s => OB1_sawLine(s, /routes test/, /^payments-pager$/m), solve: ['amtool config routes test --config.file=alertmanager.yml severity=page team=payments'] },
        { text: 'Silence HighErrorRatio for the api job for 2 hours, then list the silences', check: s => OB1_ran(s, /silence add/) && OB1_sawLine(s, /silence query/, /alertname="HighErrorRatio" job="api"/), solve: [OB4_SIL, 'amtool silence query' + OB4_AM] }
      ],
      hints: ['promtool check rules rules.yml prints "4 rules found". The broken file has an unbalanced bracket.', 'amtool config routes test --config.file=alertmanager.yml severity=page team=payments', 'amtool silence add needs matchers, --comment and --duration; add --alertmanager.url=http://localhost:9093 at the end. Then run amtool silence query with the same url.'],
      done: 'Rules are checked offline with promtool, routes can be tested offline with amtool, and a silence is a temporary matcher you add while you work. Always give it a comment and an end.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** alerting on causes ("CPU > 80%") and paging on every one. Or `for: 0m`, so a single failed scrape pages someone at night.\n\n**Best practice:** page on symptoms users feel (error ratio, latency, saturation), and ticket the causes. Put the expression in a recording rule, add `for`, give each alert `severity` and `team` labels for routing and a `runbook_url` annotation. Test rules offline with `promtool test rules`, and routing with `amtool config routes test`.',
      points: ['Every alert needs an owner label and a runbook link', '`group_by` decides which alerts share one notification', 'Silences expire; inhibition is permanent and rule-based', 'Add a Watchdog alert that always fires to prove the pipeline works'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these are things Alertmanager does, as opposed to Prometheus? Pick all that apply.',
      options: ['Group alerts into one notification', 'Route an alert to a receiver by its labels', 'Evaluate the PromQL expression of an alerting rule', 'Silence matching alerts for a period'], answer: [0, 1, 3],
      why: 'Prometheus evaluates rules and decides whether an alert is firing. Alertmanager receives firing alerts and handles grouping, routing, inhibition, silencing and notification.',
      whyNot: { 2: 'Rules are evaluated by Prometheus (or Thanos Ruler and similar). Alertmanager has no PromQL engine.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the rule field that makes an alert wait until the condition has held for ten minutes before it fires.', pre: 'expr: job:http_errors:ratio_rate5m > 0.05\n', post: ': 10m', answer: ['for'], placeholder: 'field',
      why: '`for` holds an alert in the pending state. `keep_firing_for` is the opposite: it keeps a firing alert firing for a while after the condition stops.' },
    { t: 'recap', points: ['A [[recording rule]] stores an expression as a series; an [[alerting rule]] turns series into alerts, with `for` for patience.', 'Prometheus sends firing alerts to [[Alertmanager]], which groups, routes, inhibits and silences.', 'Route matching: first matching child wins unless `continue: true`; `matchers` replace the old `match`.', 'Check offline: `promtool check rules`, `amtool check-config`, `amtool config routes test`.'],
      cheat: [['promtool check rules rules.yml', 'validate rule files'], ['amtool check-config alertmanager.yml', 'validate Alertmanager config'], ['amtool config routes test --config.file=alertmanager.yml severity=page', 'which receiver gets it'], ['amtool silence add alertname=Foo --comment=why --duration=2h', 'silence for 2 hours']] }
  ]
};

/* ---------- Lesson 11: SLOs and burn-rate alerts ---------- */
const OB4_SLOS = ['99%', '99.5%', '99.9%', '99.99%'];
function OB4_burn(v) {
  const budget = 1 - parseFloat(v.slo) / 100, spike = v.spike / 100;
  const avg = w => { const overlap = Math.max(0, Math.min(w, v.ago + v.dur) - v.ago); return spike * overlap / w; }; // mean error ratio over the last w minutes
  const long = avg(60) / budget, short = avg(5) / budget, fires = long >= 14.4 && (!v.short || short >= 14.4);
  return { budget, long, short, fires, hours: long > 0 ? 720 / long : Infinity };
}
const OB4_slo = {
  id: 'obs-slo', title: 'SLOs, error budgets and burn-rate alerts', mins: 12,
  goal: 'turn an SLO into an error budget, compute a burn rate, and say why alerts use a long and a short window.',
  cards: [
    { t: 'read', h: 'Is 99.9% a lot of errors or a few?',
      body: 'An [[SLO]] (service level objective) says how good the service should be: "99.9% of requests succeed over 30 days". The measured value is the [[SLI]] (service level indicator): good requests divided by all requests. The gap, 0.1%, is the [[error budget]]: the unreliability you may spend.\n\nThe **burn rate** is how fast you spend it: error ratio ÷ budget. Burn rate 1 uses the whole budget in exactly 30 days. Burn rate 14.4 uses 2% of a 30-day budget in one hour, and at that pace it is gone in 50 hours (720 ÷ 14.4).\n\nSo you alert on burn rate, not on a fixed error percentage: the same 1% errors is a disaster for a 99.99% SLO and fine for a 99% one.',
      points: ['Budget = 1 − SLO', 'Burn rate = error ratio ÷ budget', 'Time to exhaust = SLO window ÷ burn rate', 'SRE workbook: 14.4× over 1 h, 6× over 6 h (page); 1× over 3 d (ticket)'] },
    { t: 'viz', h: 'Multi-window, multi-burn-rate alerts', body: 'Two windows must both be over the threshold: the long one proves it matters, the short one proves it is still happening.', size: [800, 320],
      nodes: {
        sli: { x: 110, y: 70, label: 'SLI', sub: '1 − error ratio', w: 140, kind: 'a' },
        l: { x: 330, y: 70, label: '1 h window', sub: 'burn ≥ 14.4', w: 140, kind: 'b', state: 'off' },
        sh: { x: 330, y: 200, label: '5 m window', sub: 'burn ≥ 14.4', w: 140, kind: 'b', state: 'off' },
        and: { x: 530, y: 135, label: 'AND', shape: 'circle', w: 64, kind: 'n', state: 'off' },
        page: { x: 700, y: 135, label: 'page', sub: '2% of budget/h', w: 140, kind: 'e', state: 'off' }
      },
      edges: [['sli', 'l'], ['sli', 'sh'], ['l', 'and'], ['sh', 'and'], ['and', 'page']],
      steps: [
        { cap: 'The SLO is 99.9%, so the budget is 0.1%. The alert threshold is a burn rate of 14.4: an error ratio of 1.44%.', do: [['var', 'budget', '0.1%'], ['var', 'threshold', '1.44%']] },
        { cap: 'An outage starts: 2% of requests fail. The 5-minute window crosses the threshold first, within minutes.', do: [['set', 'sh', { state: 'active' }], ['send', 'sli', 'sh', '2%', 'warn']] },
        { cap: 'The 1-hour average is still low. The AND keeps a short spike from paging anyone.', do: [['set', 'and', { state: 'off' }], ['note', 'l', 'only 8% of an hour']] },
        { cap: 'After about 45 minutes of 2% errors the hour window also passes 1.44%. Both are true, so the alert fires.', do: [['set', 'l', { state: 'active' }], ['set', 'and', { state: 'ok' }], ['set', 'page', { state: 'active' }], ['send', 'and', 'page', 'fires', 'ok']] },
        { cap: 'The fix ships. The 5-minute window drops at once. The 1-hour window stays high for ~40 more minutes.', do: [['set', 'sh', { state: 'ok' }], ['note', 'l', 'still averages high']] },
        { cap: 'Because both must be true, the page resolves within minutes of the fix instead of waiting for the hour window to cool.', do: [['set', 'and', { state: 'off' }], ['set', 'page', { state: 'ok' }]] }
      ],
      predict: { at: 4, q: 'The incident is fixed. Only the 1-hour window alert is configured (no short window). How long does the alert keep firing after the errors stop?', options: ['Until the hour average falls below the threshold, tens of minutes', 'It resolves immediately', 'Exactly 5 minutes', 'It never resolves'], answer: 0, why: 'A one-hour average includes the bad minutes for up to an hour. Adding the 5-minute window makes the alert stop when the errors stop.' } },
    { t: 'quiz', q: 'An SLO is 99.9% over 30 days. The error ratio is 1.44% and stays there. About how long until the whole error budget is spent?',
      options: ['About 50 hours', 'About 30 days', 'About 14 days', 'About 1 hour'], answer: 0,
      why: 'Budget 0.1%; error ratio 1.44% is a burn rate of 14.4. Thirty days is 720 hours, and 720 ÷ 14.4 = 50 hours.',
      whyNot: { 1: 'That is the time at burn rate 1, an error ratio of exactly 0.1%.', 2: 'That would be a burn rate of about 2. At 14.4 the budget lasts about two days.', 3: 'An hour at burn rate 14.4 spends only 2% of the budget, which is why the alert is a page rather than an emergency stop.' } },
    { t: 'play', kind: 'controls', h: 'Try it: when does the burn-rate alert fire?',
      body: 'An error spike hits for some minutes and ended `ago` minutes ago. The alert is "burn rate ≥ 14.4 over 1 hour". Switch the 5-minute window on and see how it changes. Windows are averages of the error ratio.',
      size: [800, 220],
      controls: [
        { id: 'slo', type: 'select', label: 'SLO', options: OB4_SLOS, value: '99.9%' },
        { id: 'spike', type: 'range', label: 'Error ratio during the spike', min: 0.1, max: 20, step: 0.1, value: 2, unit: '%' },
        { id: 'dur', type: 'range', label: 'Spike lasted', min: 1, max: 120, step: 1, value: 30, unit: 'min' },
        { id: 'ago', type: 'range', label: 'Spike ended', min: 0, max: 120, step: 5, value: 0, unit: 'min ago' },
        { id: 'short', type: 'toggle', label: 'Also require the 5-minute window' }
      ],
      view: s => {
        const b = OB4_burn(s.v), f = n => (n < 10 ? n.toFixed(1) : Math.round(n)) + '×';
        return { nodes: {
          l: { x: 130, y: 90, label: '1 h burn ' + f(b.long), sub: b.long >= 14.4 ? 'over 14.4' : 'under 14.4', w: 190, kind: 'b', state: b.long >= 14.4 ? 'warn' : 'ok' },
          sh: { x: 400, y: 90, label: '5 m burn ' + f(b.short), sub: s.v.short ? (b.short >= 14.4 ? 'over 14.4' : 'under 14.4') : 'not required', w: 190, kind: 'b', state: !s.v.short ? 'off' : b.short >= 14.4 ? 'warn' : 'ok' },
          p: { x: 670, y: 90, label: b.fires ? 'PAGE' : 'quiet', sub: b.long > 0 ? 'budget gone in ' + (b.hours < 100 ? b.hours.toFixed(0) + ' h' : '> 4 days') : 'no burn', w: 170, kind: 'e', state: b.fires ? 'bad' : 'ok' }
        }, edges: [['l', 'sh', { dash: true }], ['sh', 'p', { tone: b.fires ? 'bad' : undefined }]] };
      },
      readout: s => { const b = OB4_burn(s.v); return [['Error budget', (b.budget * 100).toFixed(2) + '%'], ['Burn rate, 1 h window', b.long.toFixed(1) + '×'], ['Burn rate, 5 m window', b.short.toFixed(1) + '×'], ['Alert', b.fires ? 'firing' : 'not firing']]; },
      goals: [
        { text: 'Make a 1-hour outage at 2% errors page you (SLO 99.9%, spike still going)', check: s => OB4_burn(s.v).fires && s.v.ago === 0 && s.v.dur >= 60, solve: [{ dur: 60 }] },
        { text: 'See the false alarm: the errors ended 10 minutes ago, but with the 1-hour window alone it still fires', check: s => !s.v.short && s.v.ago >= 10 && OB4_burn(s.v).fires, solve: [{ ago: 10 }] },
        { text: 'Fix it: require the 5-minute window too, and the alert stops', check: s => s.v.short && s.v.ago >= 10 && !OB4_burn(s.v).fires, solve: [{ short: true }] }
      ],
      hints: ['At 2% errors against a 0.1% budget the burn rate is 20×. A 30-minute spike only fills half the hour window, so lengthen it.', 'Set "Spike ended" to 10 or more minutes ago, with the short window switched off.', 'Turn on "Also require the 5-minute window": it sees no errors for the last 5 minutes.'],
      done: 'Multi-window alerts page fast when it is real (the short window) and resolve fast when it is over (the short window again), while the long window filters blips.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `error_ratio > 0.01` for every service. It pages a 99% service at its normal limit, and misses a slow bleed on a 99.99% service. And a single long window that keeps paging long after the fix.\n\n**Best practice:** record the error ratio over several windows with recording rules (`job:http_errors:ratio_rate5m`, `…_rate1h`, `…_rate6h`), then alert on burn rate with two windows: 14.4× over 1 h and 5 m (page), 6× over 6 h and 30 m (page), 1× over 3 d and 6 h (ticket).',
      code: '- alert: ErrorBudgetFastBurn\n  expr: |\n    job:http_errors:ratio_rate1h  > (14.4 * 0.001)\n    and\n    job:http_errors:ratio_rate5m  > (14.4 * 0.001)\n  labels: { severity: page }\n  annotations:\n    summary: "{{ $labels.job }} burns its 30-day budget 14.4x too fast"', lang: 'YAML' },
    { t: 'quiz', q: 'A service has a 99.5% SLO over 30 days. Its error ratio is 0.5% all month. What is true?',
      options: ['The burn rate is 1, so the budget is used up exactly at the end of the 30 days', 'The service is far outside its SLO', 'The burn rate is 5', 'The error budget is 5%'], answer: 0,
      why: 'The budget is 1 − 0.995 = 0.5%. An error ratio of 0.5% divided by a budget of 0.5% is a burn rate of 1.',
      whyNot: { 1: 'It is exactly at the limit, not far over it. Any more errors would break the SLO.', 2: 'You may have divided by 0.1%, which is the budget of a 99.9% SLO. This SLO has a budget of 0.5%.', 3: 'The budget is the allowed error fraction, 0.5%, not 5%.' } },
    { t: 'recap', points: ['An [[SLO]] defines the [[error budget]]: 1 − target. Burn rate = error ratio ÷ budget.', 'Time to exhaust the budget = SLO window ÷ burn rate (14.4× over 30 days lasts 50 hours).', 'Page on fast burns (14.4× over 1 h, 6× over 6 h) and ticket slow ones (1× over 3 d).', 'Require a long and a short window together, so alerts are quick to fire and quick to resolve.'],
      cheat: [['budget = 1 − SLO', '0.1% for 99.9%'], ['burn = error_ratio / budget', 'how fast you spend it'], ['hours = 720 / burn', 'budget life over 30 days'], ['ratio_rate1h > 14.4 * 0.001 and ratio_rate5m > 14.4 * 0.001', 'fast-burn page']] }
  ]
};

/* ---------- Lesson 12: OpenTelemetry, traces and traceparent (code) ---------- */
// The reference: a W3C traceparent, version 00: 00-<32 hex trace id>-<16 hex parent id>-<2 hex flags>, lowercase, ids not all zero.
function OB4_tp(h) {
  if (typeof h !== 'string') return null;
  const m = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/.exec(h);
  if (!m || m[1] !== '00' || /^0+$/.test(m[2]) || /^0+$/.test(m[3])) return null;
  return { traceId: m[2], parentId: m[3], sampled: (parseInt(m[4], 16) & 1) === 1, flags: m[4] };
}
const OB4_TP_CASES = {
  ok1: ['00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'],
  ok0: ['00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-00'],
  ok3: ['00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-03'],
  ok2: ['00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-02'],
  upper: ['00-4BF92F3577B34DA6A3CE929D0E0E4736-00f067aa0ba902b7-01'],
  zeroT: ['00-00000000000000000000000000000000-00f067aa0ba902b7-01'],
  zeroP: ['00-4bf92f3577b34da6a3ce929d0e0e4736-0000000000000000-01'],
  short: ['00-4bf92f3577b34da6a3ce929d0e0e47-00f067aa0ba902b7-01'],
  ver: ['ff-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'],
  parts: ['00-4bf92f3577b34da6a3ce929d0e0e4736-01'],
  junk: ['hello']
};
function OB4_tpGot(s, name) { try { return s.api && s.api.parseTraceparent ? s.api.parseTraceparent(OB4_TP_CASES[name][0]) : undefined; } catch (e) { return 'throws'; } }
const OB4_tpValid = (s, name) => { const w = OB4_tp(OB4_TP_CASES[name][0]), g = OB4_tpGot(s, name); return !!g && typeof g === 'object' && g.traceId === w.traceId && g.parentId === w.parentId && g.sampled === w.sampled; };
const OB4_tpReject = (s, name) => OB4_tpGot(s, name) === null;
function OB4_childGot(s, h, span) { try { return s.api && s.api.childTraceparent ? s.api.childTraceparent(h, span) : undefined; } catch (e) { return 'throws'; } }
const OB4_childOk = s => {
  const p = OB4_TP_CASES.ok1[0], a = OB4_childGot(s, p, 'b7ad6b7169203331'), b = OB4_childGot(s, OB4_TP_CASES.ok3[0], '1111111111111111');
  return a === '00-4bf92f3577b34da6a3ce929d0e0e4736-b7ad6b7169203331-01' && b === '00-4bf92f3577b34da6a3ce929d0e0e4736-1111111111111111-03' && OB4_childGot(s, 'hello', 'b7ad6b7169203331') === null && OB4_childGot(s, p, 'XYZ') === null && OB4_childGot(s, p, '0000000000000000') === null;
};
const OB4_TP_SOLVED = `function parseTraceparent(header) {
  const m = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/.exec(header);
  if (!m || m[1] !== "00") return null;
  if (/^0+$/.test(m[2]) || /^0+$/.test(m[3])) return null;
  return { traceId: m[2], parentId: m[3], sampled: (parseInt(m[4], 16) & 1) === 1, flags: m[4] };
}
function childTraceparent(header, spanId) {
  const p = parseTraceparent(header);
  if (!p || !/^[0-9a-f]{16}$/.test(spanId) || /^0+$/.test(spanId)) return null;
  return "00-" + p.traceId + "-" + spanId + "-" + p.flags;
}`;
const OB4_otel = {
  id: 'obs-otel', title: 'OpenTelemetry: API, SDK, spans and traceparent', mins: 12,
  goal: 'explain the API/SDK split, a span and its context, resource attributes, and how traceparent carries a trace between services.',
  cards: [
    { t: 'read', h: 'Your request crossed four services. How does one trace stay one trace?',
      body: '[[OpenTelemetry]] (OTel) is the vendor-neutral standard for producing telemetry. Its **API** is what your code calls (`tracer.startSpan`, `counter.add`); with no SDK installed it does nothing, so libraries can use it safely. The **SDK** is the implementation you install in the app: it samples, batches and exports. Swapping backends never touches code that uses the API.\n\nA [[trace]] is a tree of [[span|spans]]. Each span has a name, start, duration, a parent, and attributes. Every span carries the same 16-byte `trace_id` and its own 8-byte `span_id`. To join services, the caller sends its ids in an HTTP header: the W3C [[traceparent]].',
      points: ['API = what you call; SDK = what runs; Collector = a separate process', 'A [[resource]] describes the producer: service.name, service.version, host', 'Semantic conventions fix attribute names, e.g. http.request.method, http.response.status_code', 'Spec 1.64 and semantic conventions 1.46 are current (December 2026)'] },
    { t: 'viz', h: 'A trace across services', body: 'The checkout request calls payments, which calls its database. The header travels with each call.', size: [800, 330],
      nodes: {
        web: { x: 100, y: 70, label: 'web', sub: 'span a1', w: 130, kind: 'a' },
        api: { x: 300, y: 70, label: 'checkout', sub: 'span b2', w: 130, kind: 'b', state: 'off' },
        pay: { x: 500, y: 70, label: 'payments', sub: 'span c3', w: 130, kind: 'c', state: 'off' },
        db: { x: 700, y: 70, label: 'payments-db', sub: 'span d4', w: 130, kind: 'd', state: 'off' },
        hdr: { x: 400, y: 230, label: 'traceparent', sub: '00-4bf9…-a1-01', w: 280, kind: 'e', state: 'off' }
      },
      edges: [['web', 'api'], ['api', 'pay'], ['pay', 'db']],
      steps: [
        { cap: 'The web tier starts the trace: a new trace_id and a root span. No parent exists, so it makes the ids.', do: [['set', 'web', { state: 'active' }], ['var', 'trace_id', '4bf92f35…']] },
        { cap: 'It calls checkout and injects a traceparent header: version, trace_id, its own span id as parent-id, and flags (01 = sampled).', do: [['set', 'hdr', { state: 'ok' }], ['send', 'web', 'api', 'traceparent', 'ok']] },
        { cap: 'Checkout extracts the header, starts a child span with the same trace_id, a new span id, and the caller as parent.', do: [['set', 'api', { state: 'active' }], ['set', 'hdr', { sub: '00-4bf9…-b2-01' }]] },
        { cap: 'The same happens at payments, then at the database. Every span shares one trace_id, so a backend can assemble the tree.', do: [['set', 'pay', { state: 'active' }], ['send', 'api', 'pay', 'traceparent', 'ok'], ['set', 'db', { state: 'active' }], ['send', 'pay', 'db', 'traceparent', 'ok']] },
        { cap: 'The sampled flag decides for the whole trace: if web said 01, everyone records; if 00, they record nothing (ParentBased sampler).', do: [['note', 'hdr', 'flags 01 = keep']] },
        { cap: 'If a service drops the header, the trace breaks into two. That is the most common reason a trace looks incomplete.', do: [['unlink', 'pay', 'db'], ['set', 'db', { state: 'bad' }], ['note', 'db', 'new trace_id']] }
      ],
      predict: { at: 2, q: 'checkout receives `traceparent: 00-4bf9…-a1-01` and starts its own span. Which ids does that span get?', options: ['The same trace_id, a new span_id, and parent a1', 'A new trace_id and a new span_id', 'The same trace_id and the same span_id a1', 'A new trace_id, with a1 as parent'], answer: 0, why: 'The trace_id stays constant for the whole trace. Every span gets its own span_id, and records the caller\'s span as its parent.' } },
    { t: 'quiz', q: 'A library you ship uses the OpenTelemetry API to create spans. A user runs it in an app with no OpenTelemetry SDK installed. What happens?',
      options: ['The calls are no-ops: nothing is recorded or exported, and nothing breaks', 'It crashes because no exporter is configured', 'It exports spans to the default OTLP endpoint on port 4317', 'It records spans in memory until the app runs out of memory'], answer: 0,
      why: 'The API ships a no-op implementation. That is why libraries can instrument themselves: the application decides whether and where telemetry goes by installing an SDK.',
      whyNot: { 1: 'The API must never throw when there is no SDK. That is a design rule of the specification.', 2: 'Exporting is the SDK\'s job. Without the SDK nothing is sent, even to the default port.', 3: 'No-op spans are not stored, so there is nothing to accumulate.' } },
    { t: 'play', kind: 'code', h: 'Write the traceparent parser',
      body: 'Write `parseTraceparent(header)` and `childTraceparent(header, spanId)`. Format: `version-traceid-parentid-flags`, lowercase hex, 2-32-16-2 characters, version `00`, ids not all zeros. `sampled` is the lowest bit of the flags. Invalid input returns `null`.',
      size: [800, 260],
      starter: '// 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01\n//  ^version  ^trace-id (32 hex)            ^parent-id (16 hex) ^flags (2 hex)\nfunction parseTraceparent(header) {\n  // return { traceId, parentId, sampled, flags } or null if the header is invalid\n  return null;\n}\n\nfunction childTraceparent(header, spanId) {\n  // same trace id and flags, with spanId as the new parent-id; null if header or spanId is invalid\n  return null;\n}\n\nconsole.log(parseTraceparent("00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"));',
      expose: ['parseTraceparent', 'childTraceparent'],
      view: s => {
        const a = ['ok1', 'ok0', 'ok3', 'ok2'].every(n => OB4_tpValid(s, n)) && OB4_tpGot(s, 'ok3').sampled === true && OB4_tpGot(s, 'ok2').sampled === false;
        const b = ['upper', 'zeroT', 'zeroP', 'short', 'ver', 'parts', 'junk'].every(n => OB4_tpReject(s, n)), c = OB4_childOk(s);
        const t = (ok, label, x, sub) => ({ x, y: 80, label, w: 160, sub: ok ? 'passes' : sub, kind: ok ? 'c' : 'n', state: ok ? 'ok' : 'off' });
        return { nodes: { a: t(a, 'parse valid', 120, 'fails'), b: t(b, 'reject invalid', 400, 'fails'), c: t(c, 'child header', 680, 'fails'), fn: { x: 400, y: 200, label: 'traceparent', w: 220, shape: 'pill', kind: 'b' } }, edges: [['fn', 'a', { dash: !a }], ['fn', 'b', { dash: !b }], ['fn', 'c', { dash: !c }]] };
      },
      goals: [
        { text: 'Parse valid headers, and read the sampled flag from the lowest bit (03 is sampled, 02 is not)', check: s => !s.err && ['ok1', 'ok0', 'ok3', 'ok2'].every(n => OB4_tpValid(s, n)) && OB4_tpGot(s, 'ok3').sampled === true && OB4_tpGot(s, 'ok2').sampled === false, solve: [OB4_TP_SOLVED] },
        { text: 'Reject invalid headers: wrong lengths, uppercase hex, all-zero ids, version ff, missing parts', check: s => !s.err && ['ok1', 'ok3'].every(n => OB4_tpValid(s, n)) && ['upper', 'zeroT', 'zeroP', 'short', 'ver', 'parts', 'junk'].every(n => OB4_tpReject(s, n)), solve: [OB4_TP_SOLVED] },
        { text: 'Build the child header: same trace id and flags, new span id, and null for bad input', check: s => !s.err && OB4_childOk(s) && OB4_tpValid(s, 'ok1'), solve: [OB4_TP_SOLVED] }
      ],
      hints: ['One regex does most of it: /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/. Lowercase only.', 'Reject version other than "00", and trace or parent ids made only of zeros. sampled = (parseInt(flags, 16) & 1) === 1.', 'childTraceparent: parse first, check spanId with /^[0-9a-f]{16}$/ and not all zeros, then join "00", traceId, spanId and the original flags.'],
      done: 'Every OpenTelemetry SDK does exactly this in its propagator: extract on the way in, inject on the way out. Test flags with a bitmask, because bits other than the lowest are reserved.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** forgetting propagation on one hop (a queue, a thread pool, a custom HTTP client), or naming attributes by hand (`http.status`, `statusCode`). The trace splits, and dashboards cannot group by the attribute.\n\n**Best practice:** use the instrumentation libraries for your framework, which inject and extract context for you. Set a resource with `service.name` (the one attribute you must set), and use the semantic-convention names: `http.request.method`, `http.response.status_code`, `url.full`, `db.system.name`.',
      points: ['Set OTEL_SERVICE_NAME, or the service shows up as unknown_service', 'tracestate carries vendor data next to traceparent', 'Prefer the OTLP exporter (4317 gRPC, 4318 HTTP)', 'Context also propagates logs: put trace_id into every log line'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these are valid reasons a trace could be split into two separate traces? Pick all that apply.',
      options: ['A service calls the next one through a queue and does not put the context in the message', 'A proxy strips the traceparent header from the request', 'The sampled flag in traceparent is 00', 'The trace_id is all zeros, so the receiver starts a new trace'], answer: [0, 1, 3],
      why: 'Without the ids on a hop (dropped header, a message without context, or an invalid all-zero id that must be ignored) the next service has nothing to continue. A flag of 00 still continues the trace; it only tells everyone not to record it.',
      whyNot: { 2: 'The flag 00 means "not sampled". The trace id still propagates, and downstream services keep the same trace_id.' } },
    { t: 'recap', points: ['The OTel [[OpenTelemetry|API]] is what you call; the SDK samples, batches and exports; with no SDK the API does nothing.', 'A [[trace]] is a tree of [[span|spans]] sharing one trace_id; a [[resource]] says who produced them.', 'The W3C [[traceparent]] header is `00-<trace-id>-<parent-id>-<flags>`; bit 0 of the flags is "sampled".', 'Break the header chain and the trace splits; always extract on the way in and inject on the way out.'],
      cheat: [['traceparent: 00-<32 hex>-<16 hex>-01', 'the propagation header'], ['OTEL_SERVICE_NAME=checkout', 'name the service'], ['OTEL_EXPORTER_OTLP_ENDPOINT=http://collector:4318', 'where to send'], ['OTEL_TRACES_SAMPLER=parentbased_traceidratio', 'sampler by env var']] }
  ]
};

/* ---------- Lesson 13: OTLP, the Collector and sampling ---------- */
const OB4_MODES = ['Head sampling', 'Tail sampling'];
function OB4_sample(v) {
  const N = 10e6, err = v.err / 100, p = v.ratio / 100, tail = v.mode === OB4_MODES[1];
  const errKept = tail ? (v.split ? 0.5 : 1) : p, kept = tail ? N * err * errKept + N * (1 - err) * p : N * p;
  return { kept, errKept, mem: tail ? Math.round(N / 86400 * 10) : 0 }; // traces buffered while the collector waits decision_wait = 10 s
}
const OB4_collector = {
  id: 'obs-collector', title: 'OTLP, the Collector, sampling and exemplars', mins: 12,
  goal: 'read a Collector pipeline, choose between head and tail sampling, and link a metric to a trace with an exemplar.',
  cards: [
    { t: 'read', h: 'Where should telemetry go before it reaches the backend?',
      body: 'Apps send telemetry over [[OTLP]], the OpenTelemetry protocol: gRPC on port **4317** or HTTP on **4318** (`/v1/traces`, `/v1/metrics`, `/v1/logs`), as protobuf or JSON. Instead of sending straight to every backend, run a [[Collector]]: a process with a **pipeline** of receivers (take data in), processors (change it) and exporters (send it on).\n\nDefining a component is not enough. It runs only if a pipeline under `service.pipelines` lists it. Prometheus can receive OTLP metrics itself when started with `--web.enable-otlp-receiver`, at `/api/v1/otlp/v1/metrics`.',
      code: 'receivers:\n  otlp:\n    protocols:\n      grpc: { endpoint: 0.0.0.0:4317 }\n      http: { endpoint: 0.0.0.0:4318 }\nprocessors:\n  memory_limiter: { check_interval: 1s, limit_mib: 400 }\n  tail_sampling:\n    decision_wait: 10s\n    policies:\n      - { name: errors, type: status_code, status_code: { status_codes: [ERROR] } }\n      - { name: slow, type: latency, latency: { threshold_ms: 1000 } }\n      - { name: baseline, type: probabilistic, probabilistic: { sampling_percentage: 1 } }\n  batch: {}\nexporters:\n  otlp_grpc/traces: { endpoint: "tempo:4317", tls: { insecure: true } }\n  otlp_http/prom: { endpoint: "http://prometheus:9090/api/v1/otlp" }\nservice:\n  pipelines:\n    traces:  { receivers: [otlp], processors: [memory_limiter, tail_sampling, batch], exporters: [otlp_grpc/traces] }\n    metrics: { receivers: [otlp], processors: [memory_limiter, batch], exporters: [otlp_http/prom] }', lang: 'YAML' },
    { t: 'viz', h: 'Receivers, processors, exporters', body: 'Order matters: processors run in the order the pipeline lists them.', size: [800, 330],
      nodes: {
        app: { x: 80, y: 70, label: 'apps', sub: 'OTel SDK', w: 110, kind: 'a' },
        rec: { x: 250, y: 70, label: 'otlp', sub: 'receiver', w: 110, kind: 'b', state: 'off' },
        ml: { x: 400, y: 70, label: 'memory_limiter', sub: 'processor', w: 150, kind: 'c', state: 'off' },
        ts: { x: 560, y: 70, label: 'tail_sampling', sub: 'processor', w: 130, kind: 'c', state: 'off' },
        ex: { x: 720, y: 70, label: 'otlp_grpc', sub: 'exporter', w: 110, kind: 'd', state: 'off' },
        be: { x: 720, y: 230, label: 'backend', sub: 'traces store', w: 130, kind: 'n', state: 'off' },
        pr: { x: 400, y: 230, label: 'Prometheus', sub: 'OTLP receiver', w: 150, kind: 'e', state: 'off' }
      },
      edges: [['app', 'rec'], ['rec', 'ml'], ['ml', 'ts'], ['ts', 'ex'], ['ex', 'be', { dash: true }]],
      steps: [
        { cap: 'The SDK in each app exports spans over OTLP to the Collector, not to the backend.', do: [['set', 'app', { state: 'active' }], ['send', 'app', 'rec', 'OTLP :4317']] },
        { cap: 'The otlp receiver listens on 4317 (gRPC) and 4318 (HTTP). Decoded data enters the traces pipeline.', do: [['set', 'rec', { state: 'ok' }]] },
        { cap: 'memory_limiter goes first: when memory is near its limit it refuses data, so the Collector does not crash.', do: [['set', 'ml', { state: 'ok' }], ['send', 'rec', 'ml', 'spans']] },
        { cap: 'tail_sampling holds each trace for decision_wait, then keeps errors, slow traces and 1% of the rest.', do: [['set', 'ts', { state: 'active' }], ['send', 'ml', 'ts', 'spans'], ['note', 'ts', 'decides per trace']] },
        { cap: 'The exporter sends the survivors to the backend. Metrics follow a second pipeline to Prometheus.', do: [['set', 'ts', { state: 'ok' }], ['set', 'ex', { state: 'ok' }], ['send', 'ts', 'ex', 'kept', 'ok'], ['link', 'ex', 'be', { tone: 'ok' }]] },
        { cap: 'Metrics take their own pipeline: the OTLP HTTP exporter posts to Prometheus\'s OTLP endpoint.', do: [['set', 'pr', { state: 'ok' }], ['send', 'rec', 'pr', 'metrics', 'ok']] }
      ],
      predict: { at: 2, q: 'You list memory_limiter after batch in the traces pipeline. What is wrong?', options: ['It runs too late to protect memory; it should be the first processor', 'Nothing: processor order does not matter', 'The pipeline will not start', 'It will drop all spans'], answer: 0, why: 'Processors run in the listed order. The limiter must come first so it can refuse data before other processors buffer it.' } },
    { t: 'quiz', q: 'You define a `tail_sampling` processor in the `processors:` section of a Collector config, but do not name it in any pipeline. What happens?',
      options: ['It is defined but never runs: only components listed in a service pipeline are enabled', 'The Collector refuses to start', 'It runs in every pipeline automatically', 'It runs only on the traces pipeline'], answer: 0,
      why: 'Defining a component only configures it. A component is enabled when a pipeline under service.pipelines references it. `otelcol validate --config=…` catches references to components that are not configured, not definitions nobody uses.',
      whyNot: { 1: 'An unused definition is allowed. (A pipeline that references an undefined component is an error.)', 2: 'Nothing is applied implicitly. Each pipeline lists its own processors.', 3: 'The processor does not know signals. It is used only where you list it.' } },
    { t: 'play', kind: 'controls', h: 'Try it: head versus tail sampling',
      body: '10 million traces a day, some of them errors. **Head** sampling decides when a trace starts, so it keeps the same share of errors as of everything else. **Tail** sampling decides after the whole trace has arrived, so it can keep every error, but all spans of a trace must reach the same Collector.',
      size: [800, 220],
      init: () => ({ broke: false }),
      controls: [
        { id: 'mode', type: 'select', label: 'Sampling', options: OB4_MODES },
        { id: 'ratio', type: 'range', label: 'Keep (baseline)', min: 1, max: 100, step: 1, value: 100, unit: '%' },
        { id: 'err', type: 'range', label: 'Error traces', min: 0.1, max: 5, step: 0.1, value: 1, unit: '%' },
        { id: 'split', type: 'toggle', label: 'Spans of a trace go to different Collectors' }
      ],
      update: s => { if (s.v.mode === OB4_MODES[1] && s.v.split) s.broke = true; },
      view: s => {
        const r = OB4_sample(s.v), tail = s.v.mode === OB4_MODES[1];
        return { nodes: {
          a: { x: 120, y: 90, label: '10 M traces/day', sub: s.v.err + '% errors', w: 190, kind: 'a' },
          m: { x: 400, y: 90, label: s.v.mode, sub: tail ? 'keeps errors + ' + s.v.ratio + '% rest' : 'keeps ' + s.v.ratio + '% of all', w: 210, kind: 'b', state: tail && s.v.split ? 'warn' : undefined },
          k: { x: 680, y: 90, label: (r.kept / 1e6).toFixed(2) + ' M kept', sub: Math.round(r.errKept * 100) + '% of errors kept', w: 190, kind: 'n', state: r.errKept >= 0.99 ? 'ok' : r.errKept >= 0.5 ? 'warn' : 'bad' }
        }, edges: [['a', 'm'], ['m', 'k', { tone: r.errKept >= 0.99 ? 'ok' : 'warn' }]] };
      },
      readout: s => { const r = OB4_sample(s.v); return [['Traces stored per day', OB1_comma(Math.round(r.kept))], ['Error traces kept', Math.round(r.errKept * 100) + '%'], ['Traces buffered at once', r.mem ? OB1_comma(r.mem) + ' (decision_wait 10 s)' : 'none']]; },
      goals: [
        { text: 'Head-sample at 1% and see how few error traces survive', check: s => s.v.mode === OB4_MODES[0] && s.v.ratio <= 1, solve: [{ ratio: 1 }] },
        { text: 'Switch to tail sampling at a 1% baseline: every error trace is kept', check: s => s.v.mode === OB4_MODES[1] && s.v.ratio <= 1 && OB4_sample(s.v).errKept === 1, solve: [{ mode: OB4_MODES[1] }] },
        { text: 'Break it: split a trace\'s spans across two Collectors, then fix it', check: s => s.broke && s.v.mode === OB4_MODES[1] && !s.v.split, solve: [{ split: true }, { split: false }] }
      ],
      hints: ['Move "Keep" to 1% with head sampling selected. Look at "Error traces kept".', 'Tail sampling decides on the whole trace, so errors are kept by rule and only the rest is sampled.', 'Switch the split toggle on and read "Error traces kept", then switch it off again (route by trace id in practice).'],
      done: 'Head sampling is cheap and simple but blind to errors. Tail sampling keeps the interesting traces, at the cost of memory and the rule that one Collector must see the whole trace (route by trace id).' },
    { t: 'read', h: 'Exemplars: from a metric to a trace',
      body: 'A latency histogram tells you p99 is 2 s. An [[exemplar]] attaches one example to a bucket: the `trace_id` of a request that landed in it. In the OpenMetrics format it is written after the sample: `http_request_duration_seconds_bucket{le="2.5"} 71928 # {trace_id="4bf92f3577b34da6a3ce929d0e0e4736"} 1.84 1767225590`.\n\nPrometheus stores exemplars when started with `--enable-feature=exemplar-storage`, and they can be read from `/api/v1/query_exemplars`. Grafana shows them as dots on the graph: click one to open the trace. OTel SDKs can add exemplars to histograms and counters when a sampled span is active.',
      points: ['Exemplars are experimental in Prometheus: they need a feature flag', 'Only OpenMetrics (and protobuf) carry them, not the classic text format', 'The exemplar label set is limited to 128 characters', 'Metric → exemplar → trace → log is the full path'] },
    { t: 'quiz', q: 'Your service handles 50 requests a second and you need to be sure every request that ends in an error is kept as a trace. Which approach does that?',
      options: ['Tail sampling with a rule that keeps traces with an error status', 'Head sampling at 10%', 'Head sampling at 1% with ParentBased', 'Lowering the metrics scrape interval'], answer: 0,
      why: 'Only a decision made after the trace is complete can see that it ended in an error. Head samplers decide at the first span, before the outcome is known.',
      whyNot: { 1: 'Head sampling at 10% keeps about 10% of the error traces, as it keeps 10% of everything.', 2: 'ParentBased only makes children follow the root\'s decision. The root still samples 1% blindly.', 3: 'The scrape interval affects metrics, not which traces are stored.' } },
    { t: 'quiz', kind: 'order', q: 'Order the path of one slow request from the user to a stored, queryable trace.',
      items: ['The SDK in the app records spans and exports them over OTLP', 'The Collector\'s otlp receiver accepts the batch on port 4317 or 4318', 'Processors run in pipeline order: memory_limiter, tail_sampling, batch', 'The exporter sends the kept traces to the trace backend', 'You open the trace from an exemplar dot on a latency graph'],
      why: 'Telemetry flows app → SDK exporter → Collector receiver → processors → exporter → backend. The exemplar is the link back from a metric graph to the stored trace.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** running several Collectors behind a plain load balancer and sampling by outcome in each one. The spans of one trace land on different Collectors, so no Collector sees the whole trace and the "keep errors" policy misses most of them.\n\n**Best practice:** put `memory_limiter` first and `batch` last in a pipeline, and when you need tail sampling, route by trace ID (the `loadbalancing` exporter) to a tier of Collectors that sample. Otherwise sample at the head with a ratio and accept that errors are kept at the same rate as everything else.',
      points: ['Tail sampling needs all spans of a trace in one Collector', 'Route by trace ID with the loadbalancing exporter', '`memory_limiter` first, `batch` last', 'Head sampling is cheap but blind to errors'] },
    { t: 'recap', points: ['[[OTLP]] is the wire protocol: gRPC 4317, HTTP 4318 (`/v1/traces`, `/v1/metrics`, `/v1/logs`).', 'A [[Collector]] pipeline is receivers → processors (in order) → exporters, and a component runs only if a pipeline lists it.', 'Head sampling is cheap but blind to outcomes; tail sampling keeps errors and slow traces but needs the whole trace in one Collector.', '[[Exemplar|Exemplars]] put a trace_id on a histogram bucket, linking metrics to traces.'],
      cheat: [['otelcol validate --config=config.yaml', 'check a Collector config'], ['--web.enable-otlp-receiver', 'Prometheus accepts OTLP metrics'], ['--enable-feature=exemplar-storage', 'store exemplars'], ['sampling_percentage: 1', 'probabilistic sampler policy']] }
  ]
};

const OB4 = { title: 'Alerting, SLOs and OpenTelemetry', desc: 'Stage 4. Rules and Alertmanager, SLO burn-rate alerts, and OpenTelemetry from spans to Collector pipelines and sampling.', lessons: [OB4_alerts, OB4_slo, OB4_otel, OB4_collector] };

;
// The course's command dictionary: every command and flag the labs use.
// Facts checked against promtool 3.17.0 and amtool 0.35.1 (--help and real command output in Docker), curl 8, and prometheus.io/docs, December 2026.
// Fields: kind, name (where the name comes from: a memory hook), what, use, flags [[flag, meaning]], ex [[line, what you see]], trap, also, match (regex source).
const COMMANDS = {
  'curl': { kind: 'shell · HTTP',
    name: '"Client URL": fetch a URL from the command line.',
    what: 'Sends an HTTP request and prints the body. Here it reads a target\'s /metrics page and calls the Prometheus HTTP API (/api/v1/query, /api/v1/query_range). With --data-urlencode it sends form fields such as query=…, correctly escaped.',
    use: 'curl [-s] <url> [--data-urlencode name=value …]',
    flags: [['-s, --silent', 'hide the progress meter and error messages (the exit code still tells you: 7 = could not connect)'], ['-S, --show-error', 'with -s, still print errors'], ['-G, --get', 'send the --data fields in the URL (GET) instead of the body (POST)'], ['-d, --data <data>', 'send form data as is (a + becomes a space!)'], ['--data-urlencode <name=value>', 'send a form field with the value percent-encoded'], ['-f, --fail', 'exit 22 on an HTTP error instead of printing the error body']],
    ex: [['curl -s localhost:8080/metrics | head -n 12', 'the first lines of the shop\'s metrics page'], ["curl -s localhost:9090/api/v1/query --data-urlencode 'query=sum(up)'", '{"status":"success","data":{"resultType":"vector","result":[{"metric":{},"value":[1767225600,"3"]}]}}'], ['curl -s api-3:8080/metrics', 'prints nothing: the connection is refused, exit code 7']],
    trap: 'With -d, a + in the expression is decoded as a space, so `query=1+1` is parsed as `1 1` and fails. Use --data-urlencode, or write %2B.',
    also: ['promtool query instant', 'head', 'grep', 'echo'] },
  'head': { kind: 'shell',
    name: 'The "head" of a file: its first lines.',
    what: 'Prints the first lines of its input, 10 by default. Handy to look at the top of a long /metrics page.',
    use: '… | head [-n <lines>]',
    flags: [['-n <lines>', 'how many lines to print']],
    ex: [['curl -s localhost:8080/metrics | head -n 3', 'the HELP, TYPE and first sample line of http_requests_total']],
    trap: 'head stops reading after its lines, so a long pipeline may end early. That is fine for reading, but it can hide a command\'s error at the end.',
    also: ['curl', 'grep'] },
  'grep': { kind: 'shell',
    name: '"Global regular expression print": print the lines that match a pattern.',
    what: 'Keeps only the lines of its input that contain a match. Use it to pick one metric out of a /metrics page.',
    use: '… | grep [-v] [-c] <pattern>',
    flags: [['-v', 'invert: print the lines that do not match'], ['-c', 'print only how many lines matched']],
    ex: [['curl -s localhost:8080/metrics | grep _bucket', 'the 7 histogram bucket lines']],
    trap: 'grep matches text, not metrics: `grep http_requests` also matches the # HELP and # TYPE lines. Anchor with ^http_requests_total{ when you need samples only.',
    also: ['curl', 'head'] },
  'cat': { kind: 'shell',
    name: '"Concatenate": print a file (or several) to the screen.',
    what: 'Prints a file. In these labs it shows the config files in ~/shop-monitoring: prometheus.yml, rules.yml, alertmanager.yml and metrics-bad.prom. Its output can be piped into promtool check metrics.',
    use: 'cat <file> …',
    ex: [['cat prometheus.yml', 'global: scrape_interval: 15s … scrape_configs: - job_name: api …'], ['cat metrics-bad.prom | promtool check metrics', 'same as promtool check metrics < metrics-bad.prom']],
    trap: 'cat prints the file from disk, not what the running server uses. After editing a config, reload Prometheus (POST /-/reload) and check the result.',
    also: ['echo', 'promtool check metrics'] },
  'echo': { kind: 'shell',
    name: 'Echo back what you give it.',
    what: 'Prints its arguments. `echo $?` prints the exit code of the previous command: 0 means success, anything else a failure. Scripts and CI use this code.',
    use: 'echo <text> | echo $?',
    ex: [['echo $?', '0 after a good check, 1 after a failed one, 3 after promtool lint problems, 7 after curl cannot connect']],
    trap: '$? is overwritten by every command, even echo itself. Read it right after the command you care about, or save it: rc=$?.',
    also: ['curl', 'promtool check metrics'] },
  'promtool query instant': { kind: 'promtool · query',
    name: '"Prometheus tool", subcommand query instant: run one PromQL query at one moment.',
    what: 'Sends the expression to a Prometheus server (here http://localhost:9090) and prints each series as `labels => value @[timestamp]`. A range vector prints its samples under the series. Errors print `query error: <type>: <message>` and exit 1.',
    use: "promtool query instant [--time=<time>] <server> '<expr>'",
    flags: [['--time <time>', 'evaluation time, RFC 3339 or a Unix timestamp (default: now; this lab\'s clock is 2026-01-01T00:00:00Z)'], ['-o, --format <fmt>', 'output format: promql (default) or json']],
    ex: [["promtool query instant http://localhost:9090 'up == 0'", 'up{instance="api-3:8080", job="api"} => 0 @[1767225600]'], ["promtool query instant http://localhost:9090 'sum by (job)(up)'", '{job="api"} => 2 @[1767225600]\n{job="worker"} => 1 @[1767225600]']],
    trap: 'Always quote the expression: braces, brackets and spaces mean something to the shell. Use single quotes outside and double quotes inside.',
    also: ['curl', 'promtool query range'] },
  'promtool query range': { kind: 'promtool · query',
    name: '"Prometheus tool", subcommand query range: run a query at many steps.',
    what: 'Evaluates the expression at every step between --start and --end and prints each series with its values over time. Only scalar and instant-vector expressions are allowed.',
    use: "promtool query range --start=<time> --end=<time> --step=<duration> <server> '<expr>'",
    flags: [['--start <time>', 'first evaluation time'], ['--end <time>', 'last evaluation time'], ['--step <duration>', 'distance between evaluations, e.g. 30s']],
    ex: [["promtool query range --start=2026-01-01T00:00:00Z --end=2026-01-01T00:01:00Z --step=30s http://localhost:9090 'sum(up)'", '{} =>\n3 @[1767225600]\n3 @[1767225630]\n3 @[1767225660]']],
    trap: 'A step much smaller than the scrape interval just repeats the same sample, and more than 11,000 points per series is refused.',
    also: ['promtool query instant', 'curl'] },
  'promtool check config': { kind: 'promtool · check',
    name: '"Prometheus tool", subcommand check config: validate prometheus.yml.',
    what: 'Parses the config file, checks field names, durations and relabel actions, makes sure every rule file exists, and checks those rule files too. Exits 0 when everything is valid, 1 when not.',
    use: 'promtool check config <file> …',
    flags: [['--ignore-unknown-fields', 'accept extra fields in the rule files the config loads'], ['--lint <list>', 'which lint checks to apply to rules (default duplicate-rules)']],
    ex: [['promtool check config prometheus.yml', 'SUCCESS: 1 rule files found … SUCCESS: prometheus.yml is valid prometheus config file syntax'], ['promtool check config prometheus-timeout.yml', 'FAILED: parsing YAML file prometheus-timeout.yml: global scrape timeout greater than scrape interval']],
    trap: 'A config that passes can still be wrong for your system (a wrong target port is valid YAML). Passing means "Prometheus will load it", not "it scrapes what you meant".',
    also: ['promtool check rules', 'cat'] },
  'promtool check rules': { kind: 'promtool · check',
    name: '"Prometheus tool", subcommand check rules: validate recording and alerting rule files.',
    what: 'Parses the YAML groups, checks every rule\'s fields, and parses each expr as PromQL. Prints how many rules it found, or the file, line:column and the problem. Exits 0 or 1.',
    use: 'promtool check rules <file> …',
    flags: [['--lint <list>', 'lint checks to apply: all, duplicate-rules or none'], ['--ignore-unknown-fields', 'accept extra fields in the rule groups']],
    ex: [['promtool check rules rules.yml', 'SUCCESS: 4 rules found'], ['promtool check rules rules-broken.yml', 'FAILED: rules-broken.yml: 5:15: group "api.rules", rule 1, "HighErrorRatio": could not parse expression: 1:93: parse error: unclosed left parenthesis']],
    trap: 'It checks syntax, not meaning: a rule on a metric that does not exist passes. Test behaviour with promtool test rules, which feeds fake series to the rules.',
    also: ['promtool check config', 'promtool check metrics'] },
  'promtool check metrics': { kind: 'promtool · check',
    name: '"Prometheus tool", subcommand check metrics: lint a /metrics page.',
    what: 'Reads an exposition page from standard input and prints naming and format problems, one per line: a missing HELP text, a counter without _total, camelCase names, abbreviated or non-base units. Exits 3 when it printed problems, 0 when clean.',
    use: 'curl -s <url> | promtool check metrics [--extended]',
    flags: [['--extended', 'also print a cardinality table: series per metric and their share of the page'], ['--lint <list>', 'lint rules to apply: all (default) or none (needs --extended)']],
    ex: [['curl -s localhost:8080/metrics | promtool check metrics', '(no output, exit 0)'], ['promtool check metrics < metrics-bad.prom', 'http_requests counter metrics should have "_total" suffix\nhttp_requests no help text\n…']],
    trap: 'Lint is advice about naming, not a validity test: exit code 3 is "style problems", while a page that cannot be parsed fails with exit 1 and a "text format parsing error".',
    also: ['curl', 'cat', 'echo'] },
  'amtool check-config': { kind: 'amtool',
    name: '"Alertmanager tool", subcommand check-config: validate alertmanager.yml.',
    what: 'Parses the Alertmanager config, checks every route\'s receiver exists, and prints what it found: global config, route, inhibit rules, receivers and templates. Exits 1 when it fails.',
    use: 'amtool check-config <file> …',
    ex: [['amtool check-config alertmanager.yml', "Checking 'alertmanager.yml'  SUCCESS\nFound: - route - 1 inhibit rules - 4 receivers - 0 templates"], ['amtool check-config alertmanager-broken.yml', 'FAILED: undefined receiver "nobody" used in route']],
    trap: 'It does not know whether your receivers can actually reach Slack or PagerDuty. A valid config can still deliver nothing, so also send a test alert.',
    also: ['amtool config routes', 'cat'] },
  'amtool config routes': { kind: 'amtool',
    name: '"Alertmanager tool": show or test the routing tree of a config file.',
    what: '`routes show` prints the tree of routes. `routes test` takes alert labels (name=value pairs) and prints the receivers that alert would reach, with no Alertmanager running.',
    use: 'amtool config routes (show | test) --config.file=<file> [labels …]',
    flags: [['--config.file <file>', 'the Alertmanager config to read'], ['--verify.receivers <list>', 'comma-separated receivers you expect; exit 1 with a warning if the result differs'], ['--tree', 'with test: also print the matching part of the tree']],
    ex: [['amtool config routes show --config.file=alertmanager.yml', 'Routing tree: . └── default-route receiver: team-chat …'], ['amtool config routes test --config.file=alertmanager.yml severity=page team=payments', 'payments-pager']],
    trap: 'Give each label as its own argument (severity=page team=payments). One quoted string is treated as a single matcher and silently falls back to the default route.',
    also: ['amtool check-config', 'amtool silence'] },
  'amtool silence': { kind: 'amtool',
    name: '"Alertmanager tool", subcommand silence: mute alerts for a while.',
    what: '`silence add` creates a silence for alerts matching the given labels and prints its id. `silence query` lists active silences, `silence expire <id>` ends one. These commands talk to a running Alertmanager.',
    use: 'amtool silence (add <matchers> | query | expire <id>) --alertmanager.url=<url>',
    flags: [['--alertmanager.url <url>', 'the Alertmanager to talk to, e.g. http://localhost:9093'], ['--comment <text>', 'why the silence exists (required by default)'], ['--duration <d>', 'how long it lasts, e.g. 2h (default 1h)'], ['--author <name>', 'who created it']],
    ex: [["amtool silence add alertname=HighErrorRatio job=api --comment='deploy in progress' --duration=2h --alertmanager.url=http://localhost:9093", 'b4c1f1d0-6a5e-4d38-9c1e-7f3a2e9d5a10'], ['amtool silence query --alertmanager.url=http://localhost:9093', 'ID Matchers Ends At Created By Comment']],
    trap: 'A silence matches by labels, so alertname=HighErrorRatio silences it for every job. Add job=api to keep the rest alive, and always set a short duration.',
    also: ['amtool config routes', 'amtool check-config'] }
};

;
// Assembles the Observability course. Facts follow Prometheus 3.17.0, Alertmanager/amtool 0.35.1, OpenTelemetry spec 1.64.0 and Collector 0.167.0, December 2026.
const COURSE = {
  id: 'observability',
  title: 'Observability: Prometheus, PromQL and OpenTelemetry',
  short: 'Observability',
  subtitle: 'From /metrics pages to burn-rate alerts and traces',
  tagline: 'Understand the three signals, then store, query, alert on and trace a real service, on a PromQL engine that returns the same numbers as a real Prometheus.',
  level: 'For developers and operators · you can read a little YAML · no monitoring experience needed',
  // Brand mark: a pulse line over a baseline.
  icon: 'M2 12h4l3-8 4 16 3-8h6',
  outcomes: [
    'Choose between metrics, logs and traces, and say what each costs',
    'Read a /metrics page, count series, and spot a cardinality explosion',
    'Explain scraping, up, relabeling, the head block, the WAL and retention',
    'Write PromQL: rate with counter resets, aggregation, vector matching and histogram_quantile',
    'Write recording and alerting rules, route alerts, and compute SLO burn rates',
    'Explain spans, traceparent, OTLP, Collector pipelines, sampling and exemplars'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [OB1, OB2, OB3, OB4]
};

export default COURSE;
