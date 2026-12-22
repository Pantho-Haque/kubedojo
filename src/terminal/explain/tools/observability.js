// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// The observability course: promtool 3.17, amtool 0.35, curl against a /metrics page and the Prometheus HTTP API, the config files
// (prometheus.yml, rules.yml, alertmanager.yml) and the OpenTelemetry Collector's config.

const when = s => { const d = new Date(Number(s) * 1000); return isNaN(d) ? String(s) : d.toISOString().replace(/\.000Z$/, 'Z'); };
const num = v => Number(v);

// a metric's name tells what it measures: the suffix is a convention, and only a convention
const NAMES = {
  up: 'The built-in health series: 1 when the last scrape of this target worked, 0 when it failed. Prometheus writes it itself for every target.',
  scrape_duration_seconds: 'How long the last scrape of this target took.',
  scrape_samples_scraped: 'How many samples the last scrape returned.',
  process_resident_memory_bytes: 'The memory the process holds in RAM (resident set size), in bytes.',
  process_cpu_seconds_total: 'CPU time the process has used, in seconds (a counter: take rate() to get cores in use).',
  service_info: 'An info metric: always 1, and its labels carry metadata (team, version …). Join it onto other series with `* on(instance) group_left(team, version) service_info`.',
};
const TYPES = {
  counter: 'a counter: it only goes up (and resets to 0 when the process restarts), so graph `rate()` or `increase()` of it, not the raw value',
  gauge: 'a gauge: a value that goes up and down (memory, queue depth, temperature); read it as it is',
  histogram: 'a histogram: observations counted into buckets (`_bucket`, cumulative), plus `_sum` and `_count`; use `histogram_quantile()` for percentiles',
  summary: 'a summary: quantiles computed in the application (they cannot be averaged across instances)',
  untyped: 'untyped: the exporter did not say what kind of metric this is',
};
const typeOf = (out, name) => {
  const bases = [name, name.replace(/_(?:bucket|sum|count|total|created)$/, '')];
  for (const l of out) { const m = /^# TYPE (\S+) (\w+)\s*$/.exec(l.text); if (m && bases.includes(m[1])) return m[2]; }
  return null;
};

function labelRows(src) {
  const rows = []; const re = /([a-zA-Z_]\w*)\s*(=~|!~|!=|=)\s*"((?:[^"\\]|\\.)*)"/g; let m;
  while ((m = re.exec(src))) rows.push([m[1], m[3], m[2] === '=' ? 'A label of this series (a dimension, such as the instance or the method). Every distinct set of labels is its own time series, so a label with many values (user id, URL) multiplies the storage.' : `A matcher: ${{ '!=': 'not equal to', '=~': 'matches the regular expression', '!~': 'does not match the regular expression' }[m[2]]} this value.`]);
  return rows;
}

// one line of the text exposition format that /metrics serves (also cat of a .prom file)
function exposition(t, ctx) {
  let m = /^# HELP (\S+) (.*)$/.exec(t);
  if (m) return { title: 'HELP line', body: `The description of the metric \`${m[1]}\`: what it measures and in which unit. Prometheus shows it in the UI and \`promtool check metrics\` warns when it is missing.` };
  if ((m = /^# TYPE (\S+) (\w+)\s*$/.exec(t))) return { title: 'TYPE line', body: `The metric \`${m[1]}\` is ${TYPES[m[2]] || m[2]}.` };
  if ((m = /^# UNIT (\S+) (\S+)$/.exec(t))) return { title: 'UNIT line', body: `The unit of \`${m[1]}\`: ${m[2]} (OpenMetrics only).` };
  m = /^([a-zA-Z_:][\w:]*)(\{.*\})?\s+([-+]?(?:\d[\d.]*(?:[eE][-+]?\d+)?|Inf|NaN))(?:\s+(-?\d+))?$/.exec(t);
  if (!m) return null;
  const [, name, lab, val, ts] = m, kind = typeOf(ctx.out, name), rows = [['metric', name, 'The metric name: what is measured.'], ...labelRows(lab || ''), ['value', val, 'The value at the moment of this scrape.']];
  const sfx = (/_(bucket|sum|count|total)$/.exec(name) || [])[1];
  let body;
  if (sfx === 'bucket') {
    const le = /le="([^"]+)"/.exec(lab || '');
    const inf = ctx.out.map(l => new RegExp('^' + name + '\\{[^}]*le="\\+Inf"[^}]*\\}\\s+(\\S+)').exec(l.text)).find(Boolean);
    body = `A histogram bucket: ${val} observations were at most ${le ? le[1] : '…'} (in the metric's unit). Buckets are cumulative, so each one includes all the smaller ones.` + (inf && le && le[1] !== '+Inf' && num(inf[1]) ? ` That is ${(num(val) / num(inf[1]) * 100).toFixed(1)}% of all ${inf[1]} observations.` : le && le[1] === '+Inf' ? ' `+Inf` holds every observation, so it equals `_count`.' : '') + ' `histogram_quantile(0.95, sum by (le) (rate(' + name + '[5m])))` turns buckets into a percentile.';
    rows.push(['le', le ? le[1] : '', 'Upper bound of the bucket: "less than or equal". +Inf is the last, catch-all bucket.']);
  } else if (sfx === 'sum') body = 'The total of all observed values (a counter). `_sum / _count` is the average.';
  else if (sfx === 'count') body = 'How many observations were made (a counter): the number of requests for a latency histogram.';
  else body = NAMES[name] || (kind ? `One sample of ${TYPES[kind] || kind}.` : sfx ? 'A counter by its `_total` name: it only grows, so use `rate()` on it.' : 'One sample: a metric name, its labels and its current value.');
  if (ts) rows.push(['timestamp', ts, 'The sample\'s time in milliseconds since 1970; most exporters leave it out and Prometheus uses the scrape time.']);
  return { title: 'One sample', body, rows };
}

// promtool query output: `series => value @[unix time]`
function promtoolQuery(t) {
  let m = /^(.*?)\s*=>\s*(\S+)\s+@\[(\d+(?:\.\d+)?)\]$/.exec(t);
  if (m) {
    const name = /^([a-zA-Z_:][\w:]*)/.exec(m[1]);
    const rows = [['series', m[1] || '{}', name ? 'The metric name and the labels that identify this series.' : 'No metric name: aggregations, rate() and arithmetic drop it, leaving only the labels you grouped by.'], ['value', m[2], 'The value of the expression for this series at that time.'], ['time', when(m[3]), `The evaluation time (Unix ${m[3]}).`]];
    let body = 'One series of the result: its labels, then the value of your expression and the moment it was evaluated.';
    if (name && NAMES[name[1]]) body += ' ' + NAMES[name[1]] + (name[1] === 'up' ? ` Here ${m[2] === '1' ? 'the target is up' : m[2] === '0' ? 'the target is DOWN: its last scrape failed' : m[2]}.` : '');
    return { title: 'Instant vector sample', body, rows };
  }
  if (/^(?:\{.*\}|[a-zA-Z_:][\w:]*(?:\{.*\})?)\s*=>$/.test(t)) return { title: 'A series of the range result', body: 'The labels of one series (`{}` when it has none, like `sum(up)`). The lines below it are its samples, one per step.' };
  if ((m = /^(-?[\d.eE+]+|NaN|[+-]Inf) @\[(\d+(?:\.\d+)?)\]$/.exec(t))) return { title: 'Range sample', body: `One sample of the series: value ${m[1]} at ${when(m[2])} (Unix ${m[2]}). A range query returns one such line per \`--step\`.` };
  if ((m = /^scalar: (\S+) @\[(\d+)\]$/.exec(t))) return { title: 'Scalar result', body: `The expression is a plain number: ${m[1]}, evaluated at ${when(m[2])}. A scalar has no labels.` };
  return null;
}

// the Prometheus HTTP API's JSON envelope
const ERR = { bad_data: 'HTTP 400: the request itself is wrong, such as a PromQL parse error or a bad parameter', execution: 'HTTP 422: the expression is valid but could not be evaluated', timeout: 'HTTP 503: the query ran past its timeout', canceled: 'the query was canceled', internal: 'HTTP 500: a server fault', unavailable: 'the server could not serve the request', not_found: 'HTTP 404: no such resource' };
function apiJson(t) {
  let j; try { j = JSON.parse(t); } catch { return null; }
  if (!j || typeof j !== 'object' || (j.status !== 'success' && j.status !== 'error')) return null;
  if (j.status === 'error') return { title: 'API error', body: `The query failed: \`${j.errorType}\` is ${ERR[j.errorType] || 'an error class'}.${/parse error/.test(j.error || '') ? ' Fix the PromQL where the parse error points.' : ''}`, rows: [['status', 'error', 'The call failed; there is no `data`.'], ['errorType', j.errorType, ERR[j.errorType] || 'The class of the error.'], ['error', String(j.error), 'The human-readable reason.']] };
  const d = j.data, rows = [['status', 'success', 'The call worked. Even an empty result is a success.']];
  let body = 'A successful reply from the Prometheus HTTP API.';
  if (d && d.resultType) {
    const n = d.result.length;
    rows.push(['resultType', d.resultType, { vector: 'One sample per series at one instant: the result of an instant query.', matrix: 'A list of samples per series over a time range: a range selector like `[1m]` or a query_range call.', scalar: 'A single number.', string: 'A string.' }[d.resultType] || 'The shape of the result.']);
    rows.push(['result', d.resultType === 'scalar' || d.resultType === 'string' ? String(d.result[1]) : n + ' series', 'The data. In a vector each entry has `metric` (the labels) and `value: [unix time, "value"]`; in a matrix `values` is a list of such pairs. The value is a string so that NaN and Inf survive.']);
    if (d.resultType === 'vector') for (const x of d.result.slice(0, 3)) rows.push([JSON.stringify(x.metric).replace(/"([^"]+)":/g, '$1=').slice(0, 60), x.value[1], `One series: the value ${x.value[1]} at ${when(x.value[0])}.`]);
    body = d.resultType === 'vector' ? (n ? `An instant query returned ${n} series; each one is {metric labels, value: [time, "number"]}.` : 'An instant query returned nothing: no series matched at that time (a down target has no sample, and a typo in the selector looks the same). A success with an empty `result`.') : d.resultType === 'matrix' ? `A range result: ${n} series, each with \`values\` as [time, "number"] pairs, here covering the range you asked for.` : 'A single value.';
  } else if (Array.isArray(d)) { rows.push(['data', d.length + ' items', 'The list the endpoint returns (label names, series, targets).']); body = `The endpoint returned a list of ${d.length} items.`; }
  if (j.warnings) rows.push(['warnings', j.warnings.join('; '), 'Non-fatal problems with the query.']);
  return { title: 'API response', body, rows };
}

// the YAML files: the enclosing keys decide what a key means
const path = (out, i) => {
  const ind = l => /^(\s*(?:- )?)/.exec(l)[1].length; const chain = []; let cur = ind(out[i].text);
  for (let j = i - 1; j >= 0 && cur > 0; j--) { const m = /^(\s*(?:- )?)([A-Za-z_][\w.]*):/.exec(out[j].text); if (m && m[1].length < cur) { chain.unshift(m[2]); cur = m[1].length; } }
  return chain;
};
const inAny = (p, ...k) => k.some(x => p.includes(x));
const KEY = {
  global: () => 'Settings that apply to every scrape job and rule group unless the job sets its own.',
  scrape_interval: (v, p) => `How often ${inAny(p, 'global') ? 'Prometheus scrapes every target' : 'this job is scraped'}: ${v}. Shorter gives finer data and more load; a \`rate()\` window should span at least four of them.`,
  evaluation_interval: v => `How often the rule groups (recording and alerting rules) are evaluated: ${v}.`,
  scrape_timeout: v => `How long a scrape may take before it counts as failed: ${v}. It must not be longer than the scrape interval, or \`promtool check config\` rejects the file.`,
  external_labels: () => 'Labels added to every series and alert that leaves this Prometheus (federation, remote write, Alertmanager).',
  rule_files: () => 'The rule files to load (globs allowed). Prometheus re-reads them on reload.',
  alerting: () => 'Where firing alerts are sent.',
  alertmanagers: () => 'The Alertmanager instances Prometheus sends firing alerts to. It does not group or route them itself.',
  scrape_configs: () => 'The scrape jobs: what to collect metrics from.',
  job_name: v => `The job's name: it becomes the \`job\` label of every series scraped here (\`job="${v}"\`).`,
  static_configs: () => 'A fixed list of targets. Dynamic ones come from service discovery (Kubernetes, DNS, Consul …).',
  targets: (v, p) => inAny(p, 'alertmanagers') ? 'The host:port of each Alertmanager that receives the alerts.' : 'The host:port endpoints to scrape, each at `/metrics` by default. Every target gets an `instance` label and its own `up` series.',
  metrics_path: v => `The URL path scraped on each target (default /metrics): ${v}.`,
  metric_relabel_configs: () => 'Rules that rewrite or drop scraped series before they are stored: the tool to cut high-cardinality metrics.',
  relabel_configs: () => 'Rules that rewrite a target\'s labels before the scrape: choose targets and set labels.',
  source_labels: () => 'The labels whose values the rule reads (joined by `;`).',
  regex: v => `The regular expression applied to those values (anchored): ${v}.`,
  action: v => (['replace', 'keep', 'drop', 'labelmap', 'labeldrop', 'labelkeep', 'hashmod', 'lowercase', 'uppercase', 'keepequal', 'dropequal'].includes(v) ? `What the rule does with a match: \`${v}\`.` : `\`${v}\` is not a relabel action, and \`promtool check config\` fails on it (valid: replace, keep, drop, labelmap, labeldrop, labelkeep, hashmod, lowercase, uppercase, keepequal, dropequal).`),
  groups: () => 'The rule groups. Rules in a group are evaluated in order, so a rule can use the result of one above it.',
  name: (v, p) => inAny(p, 'receivers') ? `A receiver called \`${v}\`. With no \`*_configs\` (webhook, slack, pagerduty …) it delivers nowhere: a placeholder.` : `The rule group's name (\`${v}\`), unique in its file.`,
  rules: () => 'The rules of this group.',
  record: v => `A recording rule: it computes \`expr\` every evaluation and stores the result as a new series named \`${v}\`. The name convention is level:metric:operations. It makes dashboards and alerts cheap.`,
  alert: v => `An alerting rule \`${v}\`: it fires for every series its \`expr\` returns.`,
  expr: () => 'The PromQL expression. A recording rule stores its result; for an alerting rule, every series it returns is an active alert (use a comparison like `> 0.05` to filter).',
  for: v => `The condition must hold continuously for ${v} before the alert goes from pending to firing: it filters out short blips. Without \`for\` it fires at once.`,
  keep_firing_for: v => `The alert stays firing for ${v} after the condition clears, so it does not flap.`,
  labels: (v, p) => (inAny(p, 'rules') ? 'Labels added to the alert (or recorded series). Alertmanager routes on them.' : 'Labels.'),
  annotations: () => 'Free-text details of the alert, such as a summary and a runbook link. They may use templates: `$labels` and `$value`. They are not used for routing.',
  summary: () => 'A short text for the notification. `{{ $labels.job }}` and `{{ $value }}` are filled in when the alert fires; `humanizePercentage` formats a ratio as a percentage.',
  route: () => 'The routing tree: every alert enters here and is matched against the child routes.',
  receiver: v => `The receiver an alert goes to when this route is the match: \`${v}\`. It must exist under \`receivers\`.`,
  group_by: v => `Alerts with the same values for ${v} are batched into one notification instead of one message each.`,
  group_wait: v => `How long to wait for more alerts of the same group before the first notification: ${v}.`,
  group_interval: v => `How long to wait before notifying about new alerts added to a group already notified: ${v}.`,
  repeat_interval: v => `How often an alert that is still firing is sent again: ${v}.`,
  routes: () => 'Child routes, tried in order; the first match wins unless `continue: true`. A child inherits what it does not set.',
  matchers: () => 'The label conditions an alert must meet to take this route.',
  inhibit_rules: () => 'Rules that mute some alerts while another (more fundamental) alert is firing.',
  source_matchers: () => 'The alert that does the muting: when one matching these is firing …',
  target_matchers: () => '… alerts matching these are muted …',
  equal: v => `… but only when they have the same values for ${v} (so TargetDown for one job mutes only that job's alerts).`,
  webhook_configs: () => 'Deliver notifications by an HTTP POST to a URL.',
  slack_configs: () => 'Deliver notifications to Slack.',
  pagerduty_configs: () => 'Deliver notifications to PagerDuty.',
  // OpenTelemetry Collector
  extensions: () => 'Collector features that are not in the data path (health check, zPages).',
  receivers: (v, p, ctx) => (ctx.out.some(l => /^service:/.test(l.text)) ? 'How data gets IN to the Collector (OTLP, Prometheus scrape, files …). Defining one does not enable it: a pipeline must list it.' : 'The notification targets (Slack, PagerDuty, a webhook, email) that routes refer to by name.'),
  processors: () => 'Steps between receive and export: batching, memory limits, attribute edits, sampling. They run in the order the pipeline lists them.',
  exporters: () => 'Where data goes OUT (OTLP to a backend, Prometheus remote write, debug output). A pipeline must list an exporter for it to run.',
  service: () => 'The part that switches things on: the pipelines, the extensions and the Collector\'s own telemetry.',
  pipelines: () => 'Named data paths per signal (traces, metrics, logs): receivers → processors → exporters. A component outside every pipeline is configured but inactive.',
  protocols: () => 'The wire protocols the OTLP receiver listens on.',
  grpc: () => 'OTLP over gRPC (default port 4317).', http: () => 'OTLP over HTTP (default port 4318).',
  endpoint: v => `The address to listen on or send to: ${v}.`,
  otlp: () => 'The OpenTelemetry protocol receiver or exporter.',
  batch: () => 'Groups telemetry into batches before export: fewer, bigger requests.',
  memory_limiter: () => 'Refuses data when the Collector nears its memory limit, so it is not killed. Put it first in the processors list.',
  debug: () => 'Prints telemetry to the Collector\'s own log: for testing a pipeline.',
};
function yaml(t, ctx) {
  let m = /^(\s*)- (\w+)\s*(=~|!~|!=|=)\s*(.+)$/.exec(t);
  if (m && inAny(path(ctx.out, ctx.i), 'matchers', 'source_matchers', 'target_matchers')) return { title: 'A matcher', body: `Matches alerts whose label \`${m[2]}\` ${{ '=': 'equals', '!=': 'does not equal', '=~': 'matches the regular expression', '!~': 'does not match the regular expression' }[m[3]]} ${m[4]}. Several matchers in the list must all match.` };
  if ((m = /^(\s*)- (\S+\.ya?ml)$/.exec(t)) && inAny(path(ctx.out, ctx.i), 'rule_files')) return { title: 'A rule file', body: `Prometheus loads the rules in \`${m[2]}\`. Check them with \`promtool check rules ${m[2]}\`.` };
  m = /^(\s*(?:- )?)([A-Za-z_][\w.]*):\s*(.*?)\s*$/.exec(t);
  if (!m) return null;
  const p = path(ctx.out, ctx.i), last = p[p.length - 1];
  if (m[3] && (last === 'labels' || last === 'external_labels')) return { title: 'A label', body: `The label \`${m[2]}\` = \`${m[3].replace(/^["']|["']$/g, '')}\`. ` + (last === 'labels' ? 'It is attached to every alert this rule fires, and Alertmanager routes on it (a `severity` label is the usual switch between paging and a ticket).' : 'It is added to everything this Prometheus sends out.') };
  if (m[3] && last === 'annotations') return { title: 'An annotation', body: `The annotation \`${m[2]}\`: free text shown in notifications, not used for routing. Templates like \`{{ $labels.job }}\` and \`{{ $value }}\` are filled in when the alert fires.` };
  if (!KEY[m[2]]) return null;
  const v = m[3].replace(/^["']|["']$/g, '');
  const meaning = KEY[m[2]](v, p, ctx);
  if (!meaning) return null;
  return { title: m[2], body: meaning };
}

export default {
  id: 'observability',
  cmd: /\b(?:promtool|amtool|otelcol(?:-contrib)?)\b|^prometheus\b|^curl\b.*(?::9090|:9093|:8080|:9200|:4317|:4318|:13133|\/metrics|\/api\/v1)|^cat\s+\S*(?:prometheus|rules|alertmanager|otel|collector)\S*\.ya?ml\b|^cat\s+\S+\.prom\b/,
  tables: [
    { head: ['Metric', 'Cardinality', 'Percentage'], title: 'One metric\'s cardinality', cmd: /promtool/, cols: { Metric: 'The metric name.', Cardinality: 'How many distinct time series (label combinations) this metric has. A metric with a big number here costs memory and disk; the cardinality of a metric is what you control with its labels.', Percentage: 'Its share of all series in this scrape: the metrics at the top are the ones to look at first.' } },
    { head: ['ID', 'Matchers', 'Ends At', 'Created By', 'Comment'], title: 'A silence', cmd: /amtool/, cols: { ID: 'The silence\'s ID. `amtool silence expire <ID>` ends it early.', Matchers: 'The label matchers: alerts with all of these labels are muted while the silence lasts.', 'Ends At': 'When the silence expires by itself (UTC). A silence mutes notifications only; the alert still fires in Prometheus.', 'Created By': 'Who created it (`--author`, by default your user name).', Comment: 'Why: the `--comment` text, which Alertmanager requires.' } },
  ],
  explain(ctx) {
    const t = ctx.out[ctx.i].text;
    if (/\bpromtool\s+query\b/.test(ctx.cmd)) { const r = promtoolQuery(t.trim()); if (r) return r; }
    const j = /^\{"status":/.test(t) ? apiJson(t) : null; if (j) return j;
    if (/\bamtool\b/.test(ctx.cmd)) {
      if (/config routes test/.test(ctx.cmd) && /^[\w.-]+(?:,[\w.-]+)*$/.test(t.trim())) return { title: 'Receivers', body: `An alert with those labels would be delivered to: ${t.trim().split(',').join(', ')}. This is the \`receiver\` of the matching route; with \`continue: true\` routes several can match.` };
      if (/silence add/.test(ctx.cmd) && /^[0-9a-f]{8}-[0-9a-f-]{27}$/.test(t.trim())) return { title: 'Silence ID', body: 'The ID of the new silence. Alerts matching it stay quiet until it expires; `amtool silence expire ' + t.trim() + '` ends it now. List silences with `amtool silence query`.' };
    }
    if (!/\bpromtool\s+(?:check|query|test)\b|\bamtool\b/.test(ctx.cmd)) { const e = exposition(t, ctx) || yaml(t, ctx); if (e) return e; }
    return null;
  },
  lines: [
    // promtool check metrics: the linter's findings, one per line
    [/^(\S+) no help text$/, 'The linter: metric `$1` has no `# HELP` line. Add a description so people know what it measures and in which unit.'],
    [/^(\S+) counter metrics should have "_total" suffix$/, 'The linter: `$1` is a counter, and counters are named with `_total` by convention (`$1_total`). Tools and people rely on it to tell counters from gauges.'],
    [/^(\S+) non-counter metrics should not have "_total" suffix$/, 'The linter: `$1` ends in `_total` but is not a counter (it can go down). Rename it, or make it a real counter.'],
    [/^(\S+) metric names should be written in 'snake_case' not 'camelCase'$/, 'The linter: `$1` is written in camelCase. Prometheus names use lower_snake_case: `memory_usage_bytes`.'],
    [/^(\S+) metric names should not contain abbreviated units$/, 'The linter: `$1` has an abbreviated unit (`_ms`). Spell out the base unit, `_seconds`, and let the dashboard convert.'],
    [/^(\S+) use base unit "(\w+)" instead of "(\w+)"$/, 'The linter: `$1` uses `$3`. Prometheus names use the base unit `$2` (seconds, bytes, meters), and convert only when showing.'],
    [/^(\S+) (?:histogram|summary) metrics should not have/, 'The linter: a histogram or summary should not carry a name suffix that clashes with `_bucket`, `_sum` or `_count`.'],
    // promtool check config / rules
    [/^Checking (\S+)$/, 'promtool starts checking the file `$1`. The result lines below say SUCCESS or FAILED; the exit code is 0 only when every file passed.'],
    [/^Checking standard input$/, 'promtool reads the rules from the pipe instead of a file and checks them.'],
    [/^\s*SUCCESS: (\d+) rule files? found$/, 'The config lists $1 rule file(s) under `rule_files`, and they exist; promtool checks each of them next.'],
    [/^\s*SUCCESS: (\S+) is valid prometheus config file syntax$/, '`$1` parsed and its values are valid: Prometheus would start with it. It does not prove the targets are reachable.'],
    [/^\s*SUCCESS: (\d+) rules? found$/, 'All $1 rule(s) of the file parse, with valid PromQL. It does not run them: it cannot tell whether they return data.'],
    [/^\s*FAILED:$/, 'The check failed; the lines below give the file, the position and the reason. The exit code is 1.'],
    [/^\s*FAILED: parsing YAML file (\S+): global scrape timeout greater than scrape interval$/, 'The global `scrape_timeout` is larger than `scrape_interval`. A scrape must end before the next one starts: lower the timeout or raise the interval.'],
    [/^\s*FAILED: parsing YAML file (\S+): yaml: unmarshal errors:$/, '`$1` is valid YAML but contains keys Prometheus does not know. The lines below name each key and its line, usually a typo. The exit code is 1.'],
    [/^\s*line (\d+): field (\S+) not found in type (\S+)$/, 'Line $1 has the key `$2`, which `$3` does not have: a typo (`scrape_intervall`) or a key in the wrong place. Prometheus refuses to start with it.'],
    [/^\s*FAILED: parsing YAML file (\S+): (.+)$/, 'promtool could not load `$1`: $2. Prometheus would refuse to start with this file. The exit code is 1.'],
    [/^(\S+): (\d+):(\d+): group "(.+)", rule (\d+), "(.+)": could not parse expression: (.+)$/, 'File `$1`, line $2, column $3: in group `$4`, rule $5 (`$6`), the PromQL cannot be parsed: $7. Fix the expression where the position points.'],
    [/^\s*FAILED: (.+)$/, 'The check failed: $1. The exit code is 1.'],
    // promtool query errors
    [/^query error: bad_data: invalid parameter "query": .*vector selector must contain at least one non-empty matcher$/, 'A selector like `{job=~".*"}` can match the empty string, so it could select every series in the database. PromQL requires at least one matcher that cannot match the empty string (for example the metric name).'],
    [/^query error: bad_data: invalid parameter "query": (.+)$/, 'The PromQL did not parse (`bad_data`, HTTP 400): $1. The position `1:n` is line:column in your expression.'],
    [/^query error: execution: multiple matches for labels: many-to-one matching must be explicit \(group_left\/group_right\)$/, 'Several series on one side matched the same series on the other. If that is intended, say which side has many with `group_left` (many on the left) or `group_right`; otherwise add the missing labels to `on(…)`.'],
    [/^query error: execution: found duplicate series for the match group (.+)$/, 'Both sides have more than one series per matching label set, so the operation would be many-to-many, which PromQL does not allow. Group each side down (`sum by (…)`) or match on more labels.'],
    [/^query error: execution: (.+)$/, 'The expression is valid but could not be evaluated (`execution`, HTTP 422): $1.'],
    [/^query error: Post "(.+)": dial tcp .*connection refused$/, 'Nothing listens at that address: the Prometheus server is not running there, or it is on another port (it uses 9090).'],
    [/^query error: Post "(.+)": dial tcp: lookup (\S+): no such host$/, 'The host name `$2` does not resolve. Use the right server address, for example `http://localhost:9090`.'],
    [/^query error: (.+)$/, 'promtool could not run the query: $1.'],
    [/^start time is not before end time$/, 'For a range query `--start` must be earlier than `--end`.'],
    [/^promtool: error: (.+)$/, 'promtool rejected the command line: $1. `promtool --help` lists the commands.'],
    // amtool
    [/^Checking '(.+)'\s+SUCCESS$/, 'amtool parsed `$1`: the routing tree, receivers and inhibit rules are valid. The lines below count what it found.'],
    [/^Checking '(.+)'\s+FAILED: (.+)$/, 'amtool rejected `$1`: $2. Alertmanager would refuse to load it.'],
    [/^Found:$/, 'What amtool found in the file.'],
    [/^ - global config$/, 'The `global` section exists (defaults such as SMTP or the Slack URL).'],
    [/^ - route$/, 'The root `route` exists: every alert starts there.'],
    [/^ - (\d+) inhibit rules?$/, '$1 inhibit rule(s): they mute some alerts while a more basic one is firing.'],
    [/^ - (\d+) receivers?$/, '$1 receiver(s): the named notification targets that routes can refer to.'],
    [/^ - (\d+) templates?$/, '$1 notification template file(s) loaded.'],
    [/^amtool: error: failed to validate (\d+) file\(s\)$/, 'At least one file failed validation, so amtool exits with 1: use it as a CI gate.'],
    [/^amtool: error: (.+)$/, 'amtool could not complete the command: $1.'],
    [/^Routing tree:$/, 'The routing tree of the config. An alert enters at the root and goes to the first child route whose matchers fit; deeper children are more specific.'],
    [/^Matching routes:$/, 'The route the test alert would follow, drawn from the root down; only the matching branch is shown.'],
    [/^\.$/, 'The root of the routing tree: the top-level `route`, which every alert enters.'],
    [/^[\s│]*[├└]── default-route\s+receiver: (\S+)$/, 'The root route, reached by every alert: the catch-all. Alerts that no child route claims go to the receiver `$1`.'],
    [/^[\s│]*[├└]── (default-route)$/, 'The root route that every alert enters.'],
    [/^[\s│]*[├└]── (\{.+\})\s+receiver: (\S+)$/, 'A child route: alerts matching $1 go to receiver `$2` (and are checked against this route\'s own children first). Its parent\'s grouping settings apply unless it sets its own.'],
    [/^[\s│]*[├└]── (\{.+\})$/, 'A matching child route: $1.'],
  ],
};
