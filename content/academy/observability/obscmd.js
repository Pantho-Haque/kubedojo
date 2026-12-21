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
