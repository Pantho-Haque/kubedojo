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
