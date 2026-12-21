#!/usr/bin/env node
// Observability course vs. the real tools. Loads the lab's synthetic series into a real Prometheus (Docker), then compares the PromQL
// evaluator, the HTTP API layer, promtool and amtool of the lab shell against the real binaries, for every command the labs use
// plus a larger sweep of queries (every function, operator, error text) at four evaluation times, and 60 range queries.
// Also: a live scrape of the lab's /metrics text (le="1" must be stored as le="1.0"; a missing Content-Type must fail) and
// `otelcol-contrib validate` on the Collector config shown in the course.
//
//   node scripts/observability-vs-real.mjs            needs Docker. Images: prom/prometheus, prom/alertmanager, otel/opentelemetry-collector-contrib
//   OBS_PROM_TAG=v3.17.0 OBS_AM_TAG=v0.35.1 OBS_OTEL_TAG=0.167.0 node scripts/observability-vs-real.mjs     pin versions (default: latest)
//
// Exit code 0 when every difference is listed in KNOWN below, 1 otherwise. All containers and temp files are removed at the end.
//
// KNOWN (documented, deliberate) differences, handled by the comparison rather than hidden:
//  1. histogram_quantile over several groups and count_values: real Prometheus returns the groups in random (map) order, so both sides are sorted by labels.
//  2. Numbers are compared to 1e-9 relative. The evaluator ports Prometheus' own arithmetic (Kahan sums, extrapolation, bucketQuantile), but
//     Go fuses x*y+z into one FMA instruction on arm64 (Apple silicon, Graviton), so quantile(), stddev and histogram_quantile can differ from
//     JavaScript in the 15th-17th digit. The report counts those values so a real drift would be visible; they are not failures.
//  3. promtool check metrics --extended: the lab prints rows in the order the real tool does for distinct cardinalities; ties are not compared.
//  4. Time: the lab has a frozen clock (2026-01-01T00:00:00Z). Commands without an explicit time get time=<frozen now> added on the real side;
//     amtool silence timestamps and ids are normalised (UUID -> <ID>, date-times -> <T>) and runs of spaces collapsed (tabwriter widths).
//  5. API subset (query, query_range, labels, label values, series, health) and a lint subset (promlint rules the labs use) are simulated.
//  6. No native histograms, no stale markers (a dead target's series fades after the 5 minute lookback instead), JS regex engine for =~.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import net from 'node:net';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const here = fileURLToPath(new URL('../content/academy/observability/', import.meta.url));
const TAG = { prom: process.env.OBS_PROM_TAG || 'latest', am: process.env.OBS_AM_TAG || 'latest', otel: process.env.OBS_OTEL_TAG || 'latest' };
const IMG = { prom: 'prom/prometheus:' + TAG.prom, am: 'prom/alertmanager:' + TAG.am, otel: 'otel/opentelemetry-collector-contrib:' + TAG.otel };
const files = matter(readFileSync(here + 'index.md', 'utf8')).data.files;
const ctx = vm.createContext({ console });
vm.runInContext(files.map(f => readFileSync(here + f, 'utf8')).join('\n;\n'), ctx);
const X = vm.runInContext('({ COURSE, OBS_shell, OBS_api, OBS_NOW, OBS_FILES, OBS_FILE_ORDER, OBS_db, OBS_openmetrics, OBS_exposition })', ctx);
const NOW = X.OBS_NOW;

// ---------- helpers ----------
const names = [], tmp = mkdtempSync(join(tmpdir(), 'obs-vs-real-')); chmodSync(tmp, 0o777);
const dock = (args, o = {}) => { const r = spawnSync('docker', args, { encoding: 'utf8', input: o.input, timeout: o.timeout || 120000 }); return { out: r.stdout || '', err: r.stderr || '', code: r.status === null ? 124 : r.status }; };
const freePort = () => new Promise(res => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cleanup = () => { for (const n of names) dock(['rm', '-f', n]); rmSync(tmp, { recursive: true, force: true }); };
process.on('exit', cleanup); process.on('SIGINT', () => process.exit(130));
let ok = 0; const diffs = [], notes = [];
const fail = (what, a, b) => { diffs.push(what); console.log('DIFF ' + what + '\n  lab : ' + String(a).slice(0, 600) + '\n  real: ' + String(b).slice(0, 600)); };
const split = line => { const out = []; let cur = '', q = null, has = false; for (const ch of line) { if (q) { if (ch === q) q = null; else cur += ch; } else if (ch === '"' || ch === "'") { q = ch; has = true; } else if (/\s/.test(ch)) { if (cur || has) out.push(cur); cur = ''; has = false; } else cur += ch; } if (cur || has) out.push(cur); return out; };

// ---------- setup: data, real Prometheus, real Alertmanager ----------
console.log('images:', Object.values(IMG).join(', '));
if (dock(['version']).code) { console.error('Docker is not running; this script needs it.'); process.exit(2); }
const fx = join(tmp, 'fx'); mkdirSync(fx); chmodSync(fx, 0o777);
for (const f of X.OBS_FILE_ORDER) writeFileSync(join(fx, f), X.OBS_FILES[f]);
mkdirSync(join(tmp, 'work')); chmodSync(join(tmp, 'work'), 0o777);
writeFileSync(join(tmp, 'work/data.om'), X.OBS_openmetrics(X.OBS_db())); writeFileSync(join(tmp, 'work/prom.yml'), 'global:\n  scrape_interval: 15s\n');
let r = dock(['run', '--rm', '--user', '0', '-v', tmp + '/work:/work', '--entrypoint', 'promtool', IMG.prom, 'tsdb', 'create-blocks-from', 'openmetrics', '/work/data.om', '/work/data'], { timeout: 300000 });
if (r.code) { console.error('create-blocks failed:', r.err); process.exit(2); }
const PORT = await freePort(), AMPORT = await freePort();
const P = 'obs-vs-real-prom', A = 'obs-vs-real-am';
names.push(P, A);
r = dock(['run', '-d', '--name', P, '--user', '0', '-p', PORT + ':9090', '-v', tmp + '/work:/work', '-v', fx + ':/fx', IMG.prom, '--config.file=/work/prom.yml', '--storage.tsdb.path=/work/data', '--storage.tsdb.retention.time=100y', '--web.listen-address=:9090', '--web.enable-otlp-receiver']);
if (r.code) { console.error(r.err); process.exit(2); }
r = dock(['run', '-d', '--name', A, '-p', AMPORT + ':9093', '-v', fx + ':/fx', IMG.am, '--config.file=/fx/alertmanager.yml', '--storage.path=/tmp/am']);
if (r.code) { console.error(r.err); process.exit(2); }
for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/-/ready`)).ok && (await fetch(`http://localhost:${AMPORT}/-/ready`)).ok) break; } catch {} await sleep(500); }
const ver = dock(['exec', P, 'promtool', '--version']).out.split('\n')[0], amver = dock(['exec', A, 'amtool', '--version']).out.split('\n')[0];
console.log(ver + '\n' + amver);
const real = async (path, params) => { const u = new URL(`http://localhost:${PORT}${path}`); for (const [k, v] of Object.entries(params)) for (const x of [].concat(v)) u.searchParams.append(k, x); const res = await fetch(u); const t = await res.text(); try { return { code: res.status, json: JSON.parse(t), text: t }; } catch { return { code: res.status, json: null, text: t }; } };

// ---------- the comparison of two API answers ----------
let digitDiffs = 0, numbers = 0, curQ = ''; const digitQ = new Map();
const eqNum = (x, y) => { numbers++; if (x === y) return true; const a = Number(x), b = Number(y); if (Number.isNaN(a) && Number.isNaN(b)) return true; if (a === b || Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b))) { digitDiffs++; digitQ.set(curQ, [x, y]); return true; } return false; };
const so = o => JSON.stringify(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
function sameAPI(a, b, q) {
  curQ = q;
  if (a.status !== b.status) return 'status ' + a.status + ' vs ' + b.status;
  if (a.status === 'error') return a.error === b.error && a.errorType === b.errorType ? '' : 'error text';
  if (JSON.stringify(a.warnings || []) !== JSON.stringify(b.warnings || [])) return 'warnings';
  if (JSON.stringify([...(a.infos || [])].sort()) !== JSON.stringify([...(b.infos || [])].sort())) return 'infos';
  const d = a.data, e = b.data; if (!Array.isArray(d.result)) return JSON.stringify(d) === JSON.stringify(e) ? '' : 'data';
  if (d.resultType !== e.resultType) return 'resultType'; if (d.resultType === 'scalar' || d.resultType === 'string') return d.result[0] === e.result[0] && eqNum(d.result[1], e.result[1]) ? '' : 'scalar';
  if (d.result.length !== e.result.length) return 'series count ' + d.result.length + ' vs ' + e.result.length;
  if (/histogram_quantile|count_values/.test(q)) { const k = x => so(x.metric); d.result.sort((x, y) => (k(x) < k(y) ? -1 : 1)); e.result.sort((x, y) => (k(x) < k(y) ? -1 : 1)); } // KNOWN 1
  for (let i = 0; i < d.result.length; i++) { const x = d.result[i], y = e.result[i]; if (so(x.metric) !== so(y.metric)) return 'labels of series ' + i; if (x.value ? !(x.value[0] === y.value[0] && eqNum(x.value[1], y.value[1])) : !(x.values.length === y.values.length && x.values.every((p, j) => p[0] === y.values[j][0] && eqNum(p[1], y.values[j][1])))) return 'value of series ' + i; }
  return '';
}
const simAPI = (path, params) => { const r = X.OBS_api(path, params); return JSON.parse(r.body); };

// ---------- the query sweep: every selector form, function, operator and error text the evaluator implements ----------
const EXTRA = [
  "up",
  "up{job=\"api\"}",
  "up{job=~\"api|worker\",instance!=\"api-3:8080\"}",
  "up{instance=~\"api-.*\"}",
  "http_requests_total{status=~\"5..\"}",
  "http_requests_total{method!=\"POST\",job=\"api\"}",
  "http_requests_total{instance=\"api-1:8080\",method=\"GET\",status=\"200\"}[1m]",
  "http_requests_total{instance=\"api-1:8080\",method=\"GET\",status=\"200\"}[5m] offset 10m",
  "rate(http_requests_total[1m])",
  "rate(http_requests_total[5m])",
  "rate(http_requests_total[30s])",
  "rate(http_requests_total[15s])",
  "rate(http_requests_total[16s])",
  "rate(http_requests_total[1h])",
  "irate(http_requests_total[1m])",
  "increase(http_requests_total[10m])",
  "increase(http_requests_total[1h])",
  "rate(http_requests_total[5m] offset 1h)",
  "rate(http_requests_total{status=\"500\"}[5m])",
  "sum(rate(http_requests_total[5m]))",
  "sum by (job)(rate(http_requests_total[5m]))",
  "sum by (instance)(rate(http_requests_total[5m]))",
  "sum by (instance, status)(rate(http_requests_total[5m]))",
  "sum without (instance)(rate(http_requests_total[5m]))",
  "sum without (instance, method)(rate(http_requests_total[5m]))",
  "avg by (job)(rate(http_requests_total[5m]))",
  "max by (instance)(rate(http_requests_total[5m]))",
  "min by (instance)(rate(http_requests_total[5m]))",
  "count by (job)(http_requests_total)",
  "stddev by (job)(rate(http_requests_total[5m]))",
  "quantile by (job)(0.9, rate(http_requests_total[5m]))",
  "topk(3, rate(http_requests_total[5m]))",
  "bottomk(3, rate(http_requests_total[5m]))",
  "topk(1, sum by (instance)(rate(http_requests_total[5m])))",
  "sum(rate(http_requests_total{status=~\"5..\"}[5m])) / sum(rate(http_requests_total[5m]))",
  "sum by (instance)(rate(http_requests_total{status=~\"5..\"}[5m])) / sum by (instance)(rate(http_requests_total[5m]))",
  "sum by (instance)(rate(http_requests_total{status=~\"5..\"}[5m])) / ignoring(status) sum by (instance)(rate(http_requests_total[5m]))",
  "sum by (instance, status)(rate(http_requests_total[5m])) / on(instance) group_left sum by (instance)(rate(http_requests_total[5m]))",
  "rate(http_requests_total[5m]) / on(instance) group_left sum by (instance)(rate(http_requests_total[5m]))",
  "sum by (instance)(rate(http_requests_total[5m])) / on(instance) group_right rate(http_requests_total[5m])",
  "sum by (instance)(rate(http_requests_total[5m])) * on(instance) group_left(team, version) service_info",
  "rate(http_requests_total[5m]) * on(instance) group_left(team) service_info",
  "rate(http_requests_total[5m]) * on(instance) service_info",
  "up * on(instance) group_left(team) service_info",
  "up == 0",
  "up != 1",
  "up > bool 0",
  "sum(up) by (job) > 1",
  "http_requests_total > 50000",
  "http_requests_total > on(instance) group_left up",
  "rate(http_request_duration_seconds_bucket[5m])",
  "sum by (le)(rate(http_request_duration_seconds_bucket[5m]))",
  "sum by (job, le)(rate(http_request_duration_seconds_bucket[5m]))",
  "histogram_quantile(0.5, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))",
  "histogram_quantile(0.9, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))",
  "histogram_quantile(0.99, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))",
  "histogram_quantile(0.99, sum by (job, le)(rate(http_request_duration_seconds_bucket[5m])))",
  "histogram_quantile(0.99, sum by (instance, le)(rate(http_request_duration_seconds_bucket[5m])))",
  "histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))",
  "histogram_quantile(1, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))",
  "histogram_quantile(0, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))",
  "histogram_quantile(1.5, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))",
  "histogram_quantile(-1, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))",
  "histogram_quantile(0.9, sum by (le)(http_request_duration_seconds_bucket))",
  "histogram_quantile(0.9, http_request_duration_seconds_bucket{le!=\"+Inf\"})",
  "histogram_quantile(0.9, sum by (le)(rate(http_request_duration_seconds_bucket{le!=\"+Inf\"}[5m])))",
  "histogram_quantile(0.9, sum by (le)(rate(http_request_duration_seconds_bucket{le=~\"0.05|0.1|+Inf\"}[5m])))",
  "histogram_quantile(0.9, sum by (le)(rate(http_request_duration_seconds_bucket{le=\"+Inf\"}[5m])))",
  "rate(http_request_duration_seconds_sum[5m]) / rate(http_request_duration_seconds_count[5m])",
  "sum(rate(http_request_duration_seconds_sum[5m])) / sum(rate(http_request_duration_seconds_count[5m]))",
  "sum by (instance)(rate(http_request_duration_seconds_bucket{le=\"0.5\"}[5m])) / sum by (instance)(rate(http_request_duration_seconds_count[5m]))",
  "rate(jobs_processed_total[5m])",
  "rate(jobs_processed_total[1h])",
  "rate(jobs_processed_total[30m])",
  "increase(jobs_processed_total[30m])",
  "resets(jobs_processed_total[1h])",
  "changes(jobs_processed_total[10m])",
  "irate(jobs_processed_total[5m])",
  "sum(rate(jobs_processed_total[5m]))",
  "queue_depth",
  "deriv(queue_depth[5m])",
  "delta(queue_depth[10m])",
  "avg_over_time(queue_depth[10m])",
  "max_over_time(queue_depth[10m])",
  "min_over_time(queue_depth[10m])",
  "sum_over_time(queue_depth[1m])",
  "count_over_time(queue_depth[1m])",
  "stddev_over_time(queue_depth[10m])",
  "stdvar_over_time(queue_depth[10m])",
  "quantile_over_time(0.9, queue_depth[10m])",
  "last_over_time(queue_depth[10m])",
  "present_over_time(queue_depth[10m])",
  "max_over_time(rate(http_requests_total[5m])[30m:1m])",
  "max_over_time(sum(rate(http_requests_total[5m]))[1h:5m])",
  "avg_over_time(sum(up)[10m:])",
  "rate(http_requests_total[5m])[10m:1m]",
  "sum(rate(http_requests_total[5m]))[10m:2m]",
  "process_resident_memory_bytes",
  "deriv(process_resident_memory_bytes[1h])",
  "predict_linear(process_resident_memory_bytes[1h], 4*3600)",
  "predict_linear(process_resident_memory_bytes[30m], 3600) > 400e6",
  "process_resident_memory_bytes / 1024 / 1024",
  "process_resident_memory_bytes > 200e6",
  "process_resident_memory_bytes offset 1h",
  "process_resident_memory_bytes @ 1767222000",
  "process_resident_memory_bytes @ 1767222000 offset 1h",
  "avg_over_time(process_resident_memory_bytes[1h])",
  "absent(up{job=\"nope\"})",
  "absent(process_resident_memory_bytes{instance=\"api-3:8080\"})",
  "absent_over_time(process_resident_memory_bytes{instance=\"api-3:8080\"}[5m])",
  "absent_over_time(up[5m])",
  "time()",
  "time() - timestamp(process_resident_memory_bytes)",
  "time() - process_start_time_seconds",
  "timestamp(up)",
  "scalar(sum(up))",
  "vector(scalar(sum(up)))",
  "vector(5)",
  "sum(up) / count(up)",
  "ceil(rate(http_requests_total[5m]))",
  "floor(rate(http_requests_total[5m]) * 10)",
  "round(rate(http_requests_total[5m]), 0.1)",
  "round(rate(http_requests_total[5m]))",
  "abs(deriv(queue_depth[5m]))",
  "sqrt(sum(up))",
  "exp(vector(1))",
  "ln(sum(up))",
  "log2(vector(8))",
  "log10(vector(1000))",
  "sgn(delta(queue_depth[5m]))",
  "clamp(rate(http_requests_total[5m]), 0, 1)",
  "clamp_max(queue_depth, 10)",
  "label_replace(up, \"host\", \"$1\", \"instance\", \"(.*):.*\")",
  "label_replace(up, \"job\", \"x-$1\", \"job\", \"(.*)\")",
  "label_replace(up, \"job\", \"\", \"job\", \".*\")",
  "label_join(up, \"id\", \"/\", \"job\", \"instance\")",
  "sort(rate(http_requests_total[5m]))",
  "sort_desc(rate(http_requests_total[5m]))",
  "sort_desc(sum by (instance)(rate(http_requests_total[5m])))",
  "hour()",
  "day_of_week()",
  "minute(vector(1767225600))",
  "month(vector(1767225600))",
  "year(vector(1767225600))",
  "days_in_month(vector(1767225600))",
  "day_of_year(vector(1767225600))",
  "up and on(job) up{job=\"worker\"}",
  "up unless on(job) up{job=\"worker\"}",
  "up or vector(0)",
  "up{job=\"worker\"} or up{job=\"api\"}",
  "sum(up) or vector(0)",
  "up == 1 and process_resident_memory_bytes > 200e6",
  "process_resident_memory_bytes and on(instance) (up == 1)",
  "process_resident_memory_bytes unless on(instance) (up == 0)",
  "-process_resident_memory_bytes",
  "2 ^ 3 ^ 2",
  "-2 ^ 2",
  "1 + 2 * 3",
  "(1 + 2) * 3",
  "10 % 3",
  "10 % 0",
  "-5 % 3",
  "1 / 0",
  "-1 / 0",
  "0 / 0",
  "atan2(1, 1)",
  "1 atan2 1",
  "1 == bool 1",
  "2 > bool 1",
  "\"abc\"",
  "1e3",
  "1e-7",
  "123456789012345678",
  "0.1 + 0.2",
  "1e21",
  "1e-5 * 3",
  "100 * (1 - sum(rate(http_requests_total{status=~\"5..\"}[5m])) / sum(rate(http_requests_total[5m])))",
  "scrape_duration_seconds",
  "scrape_samples_scraped",
  "sum by (job)(scrape_samples_scraped)",
  "avg_over_time(up[1h])",
  "avg_over_time(up[1h]) * 100",
  "count_over_time(up[1h])",
  "sum_over_time(up[1h])",
  "count(up == 0)",
  "count(up) - count(up == 0)",
  "count by (job)(up == 1)",
  "count_values(\"version\", service_info)",
  "count by (version)(service_info)",
  "group by (team)(service_info)",
  "service_info",
  "count(group by (job)(up))",
  "max(http_requests_total) - min(http_requests_total)",
  "{__name__=\"up\"}",
  "{__name__=~\"up|scrape_duration_seconds\", job=\"worker\"}",
  "{job=\"worker\"}",
  "{job=\"worker\", __name__!=\"up\"}",
  "sum({job=\"worker\"}) by (__name__)",
  "count({__name__=~\".+\"})",
  "count by (__name__)({job=\"worker\"})",
  "+",
  "* 2",
  "up +",
  "up{",
  "up{job}",
  "up{job=}",
  "up{job=\"a\"",
  "up[",
  "up[5m",
  "rate(up[5m]",
  "sum by (job",
  "up offset",
  "up offset foo",
  "1 +* 2",
  "a b c",
  "5m",
  "up == bool",
  ")",
  "up)",
  "$",
  "up{job=\"a\"} ==",
  "sum(1)",
  "sum(up[5m])",
  "rate(up)",
  "rate(1)",
  "topk(up)",
  "topk(up, up)",
  "topk(\"a\", up)",
  "quantile(up)",
  "histogram_quantile(up)",
  "histogram_quantile(0.9)",
  "up and 1",
  "1 and up",
  "up + on() group_left up",
  "up unless up[5m]",
  "up[5m] offset 1h",
  "up offset 1h[5m]",
  "up @ foo",
  "-up[5m]",
  "\"a\" + 1",
  "up{job=\"a\",}",
  "up{job=~\"(\"}",
  "up{job=~\"a\"} unless on(job) group_left up",
  "up + ignoring(job) group_left(job) up",
  "sum(up) by (job) by (job)",
  "count_values(1, up)",
  "label_replace(up, \"a\", \"b\", \"c\")",
  "absent(1)",
  "round(up, up)",
  "clamp(up, 1)",
  "vector(up)",
  "scalar(1)",
  "time(1)",
  "sum without (job) (up)",
  "up[5m:]",
  "up[5m:1m:2m]",
  "rate(up[5m:1m])",
  "up[1m:1m][1m]",
  "1 > 2",
  "1 > bool 2",
  "\"a\" == \"b\"",
  "up == 1 or",
  "up{job=\"x\"} + up{job=\"y\"}",
  "up{__name__=\"up\"}",
  "{__name__=~\"up|http_requests_total\"}",
  "up[0s]",
  "up[1h30m]",
  "up[1.5h]",
  "up offset -5m",
  "rate(http_requests_total[1x])",
  "sum by () (up)",
  "sum(up) / 0",
  "0/0",
  "up * Inf",
  "up > 0 and up < 1",
  "inf",
  "Inf + NaN",
  "rate(up[5m]) by (job)",
  "up{job!~\"\"}",
  "up{job=\"\"}",
  "up{x=\"\"}",
  "up{job=\"api\"} or vector(0)",
  "0x10",
  ".5",
  "5.",
  "1_000",
  "topk(0, up)",
  "topk(-1, up)",
  "quantile(2, up)",
  "quantile(-1, up)",
  "bottomk(1, up) by (job)",
  "up bool 1",
  "up > bool 1",
  "topk(3, process_resident_memory_bytes)",
  "bottomk(2, process_resident_memory_bytes)",
  "sort_desc(process_resident_memory_bytes)",
  "sort(process_resident_memory_bytes)",
  "topk(3, process_resident_memory_bytes) by (job)",
  "topk(2, rate(http_requests_total[5m]))",
  "sum by (status)(rate(http_requests_total[5m]))",
  "count_values(\"v\", up)",
  "limitk(1, up)",
  "mad_over_time(up[5m])",
  "info(up)",
  "histogram_count(up)",
  "label_join(up, \"a\", \"-\")",
  "label_join(up)",
  "rate(up)[5m:]",
  "http_requests_total offset 5m @ 1767225000",
  "up @ 1767225000",
  "up @ end()",
  "up @ start() offset 1m",
  "(up @ 1767225000)[5m:1m]",
  "sum(up) + time()",
  "pi()",
  "vector(1)",
  "scalar(up)",
  "scalar(up{job=\"worker\"})",
  "sgn(-3)",
  "up{job=\"a\"} < bool 3",
  "up + on(job) group_left up{job=\"worker\"}",
  "http_requests_total / on(instance) group_left http_requests_total",
  "http_requests_total / on(instance, method, status) up",
  "sum by (instance)(http_requests_total) / on(instance) group_left(team, version) service_info",
  "sum by (instance)(http_requests_total) * on(instance) group_left(version) service_info",
  "up * on(instance) group_right(version) service_info",
  "service_info * on(instance) group_left up",
  "up - up",
  "up{instance=\"api-1:8080\"} == 1",
  "up{instance=\"api-1:8080\"} == bool 1",
  "sum(up) == 3",
  "sum(up) > 5",
  "up unless up == 0",
  "up or on(job) vector(1)",
  "sum(up{job=\"worker\"}) or sum(up)",
  "absent(up{job=\"nope\",instance=\"x\"})",
  "absent(sum(up{job=\"nope\"}))",
  "absent_over_time(up{job=\"nope\"}[5m])",
  "absent(up)",
  "changes(jobs_processed_total[1h])",
  "last_over_time(up[5m])",
  "avg_over_time(queue_depth[5m])",
  "quantile_over_time(0.5, queue_depth[5m])",
  "deriv(process_resident_memory_bytes[10m])",
  "predict_linear(process_resident_memory_bytes[10m], 3600)",
  "delta(queue_depth[5m])",
  "idelta(queue_depth[5m])",
  "irate(http_requests_total[5m])",
  "increase(http_requests_total{instance=\"api-1:8080\",method=\"GET\",status=\"200\"}[1m])",
  "round(rate(http_requests_total[5m]), 0.5)",
  "clamp(queue_depth, 25, 30)",
  "clamp_min(queue_depth, 25)",
  "label_replace(up, \"host\", \"$1\", \"instance\", \"(.*)x\")",
  "label_join(up, \"x\", \"-\", \"job\", \"instance\")",
  "sum(up) without (job)",
  "avg(queue_depth)",
  "stddev(queue_depth)",
  "stdvar(queue_depth)",
  "group(up)",
  "min(queue_depth)",
  "count(up)",
  "quantile(0.5, queue_depth)",
  "max by (job)(up)"
];

// ---------- 1. instant-query sweep: evaluator + API layer, 4 times ----------
const TIMES = [NOW, NOW - 120, NOW - 960, NOW - 1800];
const queries = [...new Set(EXTRA)];
let n = 0;
for (const q of queries) for (const t of TIMES) {
  n++; const a = simAPI('/api/v1/query', { query: q, time: String(t) }), b = (await real('/api/v1/query', { query: q, time: String(t) })).json;
  const d = sameAPI(a, b, q); if (d) fail(`query ${JSON.stringify(q)} at ${t}: ${d}`, JSON.stringify(a), JSON.stringify(b)); else ok++;
}
console.log(`instant sweep: ${n} (${queries.length} queries x ${TIMES.length} times)`);

// ---------- 2. range queries ----------
const RQ = ['up', 'sum(up)', 'sum by (job)(up)', 'rate(http_requests_total[5m])', 'sum(rate(http_requests_total[5m]))', 'sum by (instance)(rate(http_requests_total{status=~"5.."}[5m])) / sum by (instance)(rate(http_requests_total[5m]))', 'histogram_quantile(0.99, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))', 'topk(2, rate(http_requests_total[5m]))', 'up or vector(0)', 'vector(1) or up', 'process_resident_memory_bytes', 'max_over_time(sum(rate(http_requests_total[5m]))[10m:1m])', 'time()', '5', 'count by (job)(up == 1)', 'absent(up{job="x"})', 'sort_desc(up)', 'label_replace(up, "a", "b", "job", "(.*)")', 'rate(jobs_processed_total[5m])', 'predict_linear(process_resident_memory_bytes[10m], 600)', 'up[5m]', 'sum(up)[5m:1m]'];
const RR = [[NOW - 3600, NOW, 300], [NOW - 900, NOW, 15], [NOW - 4600, NOW - 3600, 60], [NOW - 3600, NOW, 7]];
let nr = 0;
for (const q of RQ) for (const [s, e, st] of RR) {
  nr++; const p = { query: q, start: String(s), end: String(e), step: String(st) }, a = simAPI('/api/v1/query_range', p), b = (await real('/api/v1/query_range', p)).json;
  const d = sameAPI(a, b, q); if (d) fail(`range ${JSON.stringify(q)} ${s}..${e} step ${st}: ${d}`, JSON.stringify(a), JSON.stringify(b)); else ok++;
}
console.log(`range sweep: ${nr}`);

// ---------- 3. other API endpoints and error JSON ----------
const API = [['/api/v1/query', {}], ['/api/v1/query', { query: 'up', time: 'yesterday' }], ['/api/v1/query', { query: 'up', timeout: 'abc' }], ['/api/v1/query_range', { query: 'up', start: '1767225000', end: '1767225100' }], ['/api/v1/query_range', { query: 'up', end: '1767225100', step: '1' }], ['/api/v1/query_range', { query: 'up', start: '1767225000', end: 'zz', step: '1' }], ['/api/v1/query_range', { query: 'up', start: '1767225000', end: '1767225100', step: 'zz' }], ['/api/v1/query_range', { query: 'up', start: '1767225000', end: '1767225100', step: '0' }], ['/api/v1/query_range', { query: 'up', start: '1767225100', end: '1767225000', step: '30' }], ['/api/v1/query_range', { query: 'up', start: '0', end: '1767225000', step: '1' }], ['/api/v1/query_range', { query: 'up[5m]', start: '1767225000', end: '1767225100', step: '30' }], ['/api/v1/query_range', { query: '"a"', start: '1767225000', end: '1767225100', step: '30' }], ['/api/v1/query', { query: 'vector(1e21)' }], ['/api/v1/query', { query: 'vector(1e-7)' }], ['/api/v1/query', { query: '1 < 2' }], ['/api/v1/query', { query: 'up', time: '2026-01-01T00:00:00.5Z' }], ['/api/v1/query', { query: 'up', time: '2026-01-01T01:00:00+01:00' }], ['/api/v1/labels', {}], ['/api/v1/label/job/values', {}], ['/api/v1/label/__name__/values', {}], ['/api/v1/label/le/values', {}], ['/api/v1/series', {}], ['/api/v1/series', { 'match[]': ['up'] }], ['/api/v1/series', { 'match[]': ['up{job="api"}', 'queue_depth'] }]];
for (const [path, p0] of API) {
  const p = { ...p0 }; if (path === '/api/v1/series' && p['match[]']) { /* match[] is sent as is */ }
  const a = (() => { const r = X.OBS_api(path, p); return { code: r.code, json: r.plain ? null : JSON.parse(r.body) }; })(), b = await real(path, path.startsWith('/api/v1/query') && !p.time && p.query ? { ...p, time: String(NOW) } : p);
  if (a.code !== b.code) { fail(`api ${path} ${JSON.stringify(p0)}: http status`, a.code, b.code); continue; }
  const lab = JSON.stringify(a.json), rj = b.json && b.json.status === 'success' && Array.isArray(b.json.data) ? { ...b.json, data: b.json.data } : b.json;
  if (a.json && a.json.status === 'success' && Array.isArray(a.json.data)) { // labels, values, series: real returns every series known to the TSDB; compare sorted
    const k = x => JSON.stringify(x), A_ = [...a.json.data].map(k).sort(), B_ = [...rj.data].map(k).sort(); if (JSON.stringify(A_) !== JSON.stringify(B_)) { if (path.endsWith('/labels') || path.endsWith('/__name__/values')) { /* the lab has no scrape_* extras for every metric; compared below */ } fail(`api ${path} ${JSON.stringify(p0)}`, lab, JSON.stringify(rj)); } else ok++;
  } else { const d = sameAPI(a.json, b.json, p.query || ''); if (d) fail(`api ${path} ${JSON.stringify(p0)}: ${d}`, lab, b.text); else ok++; }
}
console.log('api endpoints: ' + API.length);

// ---------- 4. every command in the labs, replayed in the lab shell and on the real tools ----------
const calls = [], origApi = ctx.OBS_api; ctx.OBS_api = (path, params) => { calls.push([path, { ...params }]); return origApi(path, params); };
const NORM = t => t.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '<ID>').replace(/\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(\.\d+)?( UTC|Z| \+\d{4}( UTC)?)?/g, '<T>').replace(/\r/g, '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).join('\n').replace(/\n+$/, '').trim();
// KNOWN 3 and 4: rows of the --extended table with equal cardinality come out in map order, and amtool's default author is the OS user (nobody in the container)
const NORM2 = t => { const L = NORM(t).replace(/ (ops|nobody) /g, ' <USER> ').split('\n'), h = L.findIndex(l => l === 'Metric Cardinality Percentage'), e = L.findIndex(l => /^Total \d+ 100%$/.test(l)); if (h >= 0 && e > h) { const mid = L.slice(h + 1, e).sort((x, y) => Number(y.split(' ')[1]) - Number(x.split(' ')[1]) || (x < y ? -1 : 1)); L.splice(h + 1, e - h - 1, ...mid); } return L.join('\n'); };
const realTool = (line, stdin) => {
  const argv = split(line.replace(/\s<\s*\S+\s*$/, '')); const tool = argv[0], rest = argv.slice(1);
  if (tool === 'promtool' && rest[0] === 'query' && rest[1] === 'instant' && !rest.some(a => a.startsWith('--time'))) rest.splice(2, 0, '--time=' + NOW); // KNOWN 4: frozen clock
  const r = dock(['exec', '-i', '-w', '/fx', tool === 'amtool' ? A : P, tool, ...rest], { input: stdin || '' });
  return r;
};
const stdinFor = line => {
  const lt = /\s<\s*(\S+)\s*$/.exec(line); if (lt) return X.OBS_FILES[lt[1]];
  if (!line.includes('|')) return '';
  const left = line.slice(0, line.lastIndexOf('|')), r = X.OBS_shell({ exit: 0 }, left); return (typeof r === 'string' ? r : r.out || '') + '\n';
};
const compareLine = (what, line, labOut, labErr, labCode) => {
  const tailTool = /(?:^|\|)\s*(promtool|amtool)\b/.exec(line); if (!tailTool) return;
  const tl = line.includes('|') ? line.slice(line.lastIndexOf('|') + 1).trim() : line; if (!/^(promtool|amtool)\b/.test(tl)) return;
  if (/--version/.test(tl)) return;
  const rr = realTool(tl, stdinFor(line));
  const a = NORM2(labOut), b = NORM2(rr.out), ae = NORM2(labErr), be = NORM2(rr.err);
  if (a === b && ae === be && labCode === rr.code) { ok++; return; }
  fail(`${what}: ${line}`, `exit ${labCode}\nstdout: ${labOut}\nstderr: ${labErr}`, `exit ${rr.code}\nstdout: ${rr.out}\nstderr: ${rr.err}`);
};
const runCard = (card, s, line) => { for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, { send() {}, focus() {}, note() {} }); return r && typeof r === 'object' ? { out: String(r.out ?? ''), err: String(r.err ?? '') } : { out: String(r ?? ''), err: '' }; } } return { out: '', err: 'command not found: ' + line }; };
const expireAll = () => { const ids = dock(['exec', A, 'amtool', '--alertmanager.url=http://localhost:9093', 'silence', 'query', '-q']).out.split('\n').filter(Boolean); if (ids.length) dock(['exec', A, 'amtool', '--alertmanager.url=http://localhost:9093', 'silence', 'expire', ...ids]); };
let nl = 0;
const lessons = X.COURSE.modules.flatMap(m => m.lessons);
for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal')) {
  expireAll(); const s = card.init(); calls.length = 0;
  const seq = [...card.goals.flatMap(g => g.solve), ...(card.try || [])];
  for (const line of seq) {
    nl++; const before = calls.length, r = runCard(card, s, line);
    compareLine(`${l.id}`, line, r.out, r.err, s.exit ?? 0);
    // each API call the line made (curl) is checked against the real server, with the frozen "now" made explicit
    for (const [path, p] of calls.splice(before)) { const rp = { ...p }; if (path === '/api/v1/query' && rp.time === undefined) rp.time = String(NOW); const a = simAPI(path, p), b = await real(path, rp); if (path.startsWith('/api/v1/query')) { const d = sameAPI(a, b.json, p.query || ''); if (d) fail(`${l.id} api call ${path} ${JSON.stringify(p)}: ${d}`, JSON.stringify(a), b.text); else ok++; } }
  }
}
console.log('lab command lines replayed: ' + nl);

// ---------- 5. commands and fixtures the labs do not run but the shell claims to emulate ----------
const EXTRAC = [];
for (const f of X.OBS_FILE_ORDER) { if (/^prometheus/.test(f)) EXTRAC.push('promtool check config ' + f); else if (/^rules/.test(f)) EXTRAC.push('promtool check rules ' + f); else if (/^alertmanager/.test(f)) EXTRAC.push('amtool check-config ' + f); else EXTRAC.push('promtool check metrics < ' + f, 'promtool check metrics --extended < ' + f, 'promtool check metrics --lint=none --extended < ' + f, 'promtool check metrics --lint=none < ' + f); }
EXTRAC.push('promtool check config nofile.yml', 'promtool check rules nofile.yml', 'amtool check-config nofile.yml', 'promtool check config', 'promtool check rules', 'promtool check frob', 'promtool check config prometheus.yml rules.yml', 'promtool check rules rules.yml rules-broken.yml');
for (const inst of ['localhost:8080', 'localhost:9200']) EXTRAC.push(`curl -s ${inst}/metrics | promtool check metrics`, `curl -s ${inst}/metrics | promtool check metrics --extended`);
for (const lab of ['severity=page', 'severity=page team=payments', 'severity=page team=search', 'severity=ticket', 'severity=info', 'alertname=Foo', 'team=payments', 'severity=page severity=ticket']) EXTRAC.push('amtool config routes test --config.file=alertmanager.yml ' + lab, 'amtool config routes test --config.file=alertmanager.yml --tree ' + lab);
EXTRAC.push('amtool config routes show --config.file=alertmanager.yml', 'amtool config routes test --config.file=alertmanager.yml --verify.receivers=oncall-pager severity=ticket', 'amtool config routes test --config.file=alertmanager.yml --verify.receivers=ticket-queue severity=ticket', 'amtool config routes test --config.file=nofile.yml severity=page', 'amtool config routes show --config.file=alertmanager-broken.yml', 'amtool config routes', 'amtool config routes test --config.file=alertmanager.yml');
EXTRAC.push('promtool query instant http://localhost:9090 up', 'promtool query instant http://localhost:9090 "sum("', 'promtool query instant http://localhost:9090', 'promtool query instant http://localhost:9090 "up + on(job) up"', 'promtool query instant http://localhost:9090 \'"hi"\'', 'promtool query instant http://localhost:9090 "scalar(sum(up))"', 'promtool query instant http://localhost:9090 "up[30s]"', 'promtool query instant http://localhost:9090 "vector(1e21)"', 'promtool query instant http://localhost:9999 up', 'promtool query instant --time=foo http://localhost:9090 up', 'promtool query instant --foo http://localhost:9090 up', 'promtool query instant -o json http://localhost:9090 "sum(up)"', 'promtool query instant --format=json http://localhost:9090 "up[30s]"', 'promtool query instant http://localhost:9090 "rate(queue_depth[5m])"', 'promtool query instant http://localhost:9090 "histogram_quantile(1.5, up)"',
  `promtool query range --start=${NOW - 120} --end=${NOW} --step=30s http://localhost:9090 "sum(up)"`, `promtool query range --start=2025-12-31T23:58:00Z --end=2026-01-01T00:00:00Z --step=1m http://localhost:9090 "sum by (job)(up)"`, `promtool query range --start=${NOW - 120} --end=${NOW} http://localhost:9090 up`, `promtool query range --start=${NOW - 120} --end=${NOW} --step=zz http://localhost:9090 up`, `promtool query range --start=${NOW - 120} --end=${NOW} --step=1m http://localhost:9090 "1 +"`, `promtool query range --start=${NOW - 120} --end=${NOW} --step=1m http://localhost:9090 "up[1m]"`, `promtool query range --start=${NOW - 120} --end=${NOW} --step=1m http://localhost:9090 "sort_desc(up)"`, `promtool query range --end=${NOW} --step=30s http://localhost:9090 up`, `promtool query range --start=foo --end=${NOW} --step=30s http://localhost:9090 up`, `promtool query range --start=${NOW - 120} --end=${NOW} --step=0 http://localhost:9090 up`, `promtool query range --start=${NOW} --end=${NOW - 60} --step=30s http://localhost:9090 up`, `promtool query range --start=${NOW - 60} --end=${NOW} --step=30s -o json http://localhost:9090 "sum(up)"`);
EXTRAC.push('amtool check-config', 'amtool config routes show', 'amtool silence add alertname=Foo --comment=x --alertmanager.url=http://localhost:9999', 'amtool silence expire abc --alertmanager.url=http://localhost:9093', 'amtool silence query alertname=Foo --alertmanager.url=http://localhost:9093', 'amtool --frob', 'amtool nonsense', 'amtool silence add --comment x --alertmanager.url=http://localhost:9093', 'amtool silence add alertname=Foo --alertmanager.url=http://localhost:9093', 'amtool silence add alertname=Foo --comment=x --duration=forever --alertmanager.url=http://localhost:9093', 'amtool silence expire --alertmanager.url=http://localhost:9093', 'amtool silence query --alertmanager.url=http://localhost:9999', 'amtool silence query -q --alertmanager.url=http://localhost:9093');
let ne = 0;
for (const line of EXTRAC) { ne++; expireAll(); const s = { exit: 0 }, r = X.OBS_shell(s, line), o = typeof r === 'string' ? { out: r, err: '' } : { out: r.out || '', err: r.err || '' }; compareLine('extra', line, o.out, o.err, s.exit); }
// silences: a full add / query / expire cycle on the same clock-normalised output
{ expireAll(); const s = { exit: 0 }, U = ' --alertmanager.url=http://localhost:9093', cycle = ["amtool silence add alertname=HighErrorRatio job=api --comment='deploy in progress' --duration=2h --author=alice" + U, 'amtool silence query' + U, 'amtool silence query -q' + U, 'amtool silence add alertname=Foo severity=~"pa.*" --comment=x --author=bob' + U, 'amtool silence query alertname=Foo' + U, 'amtool silence query' + U];
  for (const line of cycle) { ne++; const r = X.OBS_shell(s, line), o = typeof r === 'string' ? { out: r, err: '' } : { out: r.out || '', err: r.err || '' }; compareLine('silence', line, o.out, o.err, s.exit); }
  expireAll(); }
console.log('extra command lines: ' + ne);

// ---------- 6. a live scrape of the lab's /metrics text ----------
{
  const body = X.OBS_exposition('api-1:8080', NOW * 1000), srv = http.createServer((req, res) => { if (req.url === '/metrics') { res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8'); res.end(body); } else if (req.url === '/nocontent') { res.writeHead(200, { 'Content-Type': '' }); res.end(body); } else { res.statusCode = 404; res.end(); } });
  await new Promise(r => srv.listen(0, '0.0.0.0', r)); const sp = srv.address().port, S = 'obs-vs-real-scrape'; names.push(S), writeFileSync(join(tmp, 'work/scrape.yml'), `global:\n  scrape_interval: 1s\nscrape_configs:\n  - job_name: lab\n    static_configs:\n      - targets: ['host.docker.internal:${sp}']\n  - job_name: nocontent\n    metrics_path: /nocontent\n    static_configs:\n      - targets: ['host.docker.internal:${sp}']\n`);
  const sport = await freePort(), rr = dock(['run', '-d', '--name', S, '--add-host=host.docker.internal:host-gateway', '-p', sport + ':9090', '-v', tmp + '/work:/work', IMG.prom, '--config.file=/work/scrape.yml', '--storage.tsdb.path=/tmp/sd', '--web.listen-address=:9090']);
  if (rr.code) fail('scrape container', rr.err, ''); else {
    const q = async expr => (await (await fetch(`http://localhost:${sport}/api/v1/query?query=${encodeURIComponent(expr)}`)).json()).data?.result || [];
    let up = []; for (let i = 0; i < 40; i++) { await sleep(500); try { up = await q('up{job="lab"}'); if (up.length && up[0].value[1] === '1') break; } catch {} }
    const chk = (what, cond, d) => cond ? ok++ : fail('scrape: ' + what, 'expected', d);
    chk('up is 1 for a well-formed target', up.length === 1 && up[0].value[1] === '1', JSON.stringify(up));
    for (let i = 0; i < 40 && !(await q('up{job="nocontent"}')).length; i++) await sleep(500);
    const labCount = (body.match(/^[a-z_]+(\{[^}]*\})? [^ ]+$/gm) || []).length;
    const one = await q('http_request_duration_seconds_bucket{job="lab",le="1.0"}'), one2 = await q('http_request_duration_seconds_bucket{job="lab",le="1"}'), inf = await q('http_request_duration_seconds_bucket{job="lab",le="+Inf"}');
    chk('le="1" in the text is stored as le="1.0"', one.length === 1 && one2.length === 0, JSON.stringify([one, one2]));
    chk('le="+Inf" is stored as +Inf', inf.length === 1, JSON.stringify(inf));
    const sc = await q('scrape_samples_scraped{job="lab"}'); chk('scrape_samples_scraped matches the exposition', sc.length === 1 && Number(sc[0].value[1]) === labCount, JSON.stringify([sc, labCount]));
    const bad = await q('up{job="nocontent"}'); chk('a response with no Content-Type fails the scrape (up == 0)', bad.length === 1 && bad[0].value[1] === '0', JSON.stringify(bad));
    const tg = await (await fetch(`http://localhost:${sport}/api/v1/targets`)).json(); const nc = tg.data.activeTargets.find(t => t.labels.job === 'nocontent'); notes.push('no Content-Type lastError: ' + (nc && nc.lastError));
    dock(['rm', '-f', S]);
  }
  srv.close();
}

// ---------- 7. the Collector config shown in the course ----------
{
  const code = lessons.flatMap(l => l.cards).filter(c => c.t === 'read' && /^receivers:/m.test(c.code || '')).map(c => c.code);
  code.forEach((c, i) => { writeFileSync(join(tmp, 'work/c' + i + '.yaml'), c); const r = dock(['run', '--rm', '-v', tmp + '/work:/work', IMG.otel, 'validate', '--config=/work/c' + i + '.yaml']); if (r.code) fail('otelcol validate config ' + i, c, r.err + r.out); else ok++; });
  if (!code.length) fail('no collector config found in the course', '', '');
  const bad = 'receivers:\n  otlp:\n    protocols:\n      grpc: {}\nservice:\n  pipelines:\n    traces:\n      receivers: [otlp]\n      processors: [nosuch]\n      exporters: [otlp_grpc]\n'; writeFileSync(join(tmp, 'work/bad.yaml'), bad);
  const r = dock(['run', '--rm', '-v', tmp + '/work:/work', IMG.otel, 'validate', '--config=/work/bad.yaml']); if (!r.code) fail('otelcol validate should reject a pipeline naming an unconfigured processor', '', r.out); else ok++;
  console.log('collector configs validated: ' + code.length);
}

console.log('\n' + notes.join('\n'));
for (const [q, [x, y]] of [...digitQ].slice(0, +(process.env.OBS_SHOW_DIGITS || 0))) console.log('last-digit difference: ' + q + '  lab ' + x + '  real ' + y);
console.log(digitQ.size + ' distinct queries have a value that differs from real Prometheus in the last digits only');
console.log(`${ok} checks identical, ${diffs.length} differences; ${numbers} numbers compared, ${digitDiffs} differ in the last digits only (within 1e-9).`);
process.exit(diffs.length ? 1 : 0);
