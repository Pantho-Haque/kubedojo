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
