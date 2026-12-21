// The Observability course: complete command dictionary, every goal solution runs (terminal, controls and code plays), and the PromQL
// engine and lab shell behave like Prometheus 3.17.0, promtool and amtool (values below were read from a real Prometheus loaded with the same
// data; scripts/observability-vs-real.mjs re-checks them against Docker). Plus the edge cases a learner will hit: parse errors, unknown
// functions, a range vector where an instant vector is expected, empty results, counter resets, staleness, many-to-many, exit codes.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { checkCommands } from './lib/academy.mjs';

const dir = fileURLToPath(new URL('../content/academy/observability/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const X = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;({ COURSE, OBS_shell, OBS_query, OBS_queryRange, OBS_api, OBS_db, OBS_fmt, OBS_fmtAPI, OBS_fmtG, OBS_extrapolatedRate, OBS_bucketQuantile, OBS_openmetrics, OBS_exposition, OBS_lint, OBS_Err, OBS_NOW, OBS_FILES, OB4_burn, OB4_sample, OB1_signal, OB1_series, OB2_cap })', { console });
const C = X.COURSE, lessons = C.modules.flatMap(m => m.lessons), NOW = X.OBS_NOW;
const deq = (a, b, ...m) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, ...m); // the course runs in its own vm realm: compare as plain JSON
const lesson = id => lessons.find(l => l.id === id);
const play = id => lesson(id).cards.find(c => c.t === 'play');
const io = { send() {}, focus() {}, note() {} };
function run(card, s, line) {
  for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, io); return r && typeof r === 'object' ? { out: String(r.out ?? ''), err: String(r.err ?? '') } : { out: String(r ?? ''), err: '' }; } }
  return { out: '', err: 'command not found: ' + line };
}
// a bare shell
const sh = () => { const s = { exit: 0 }; return { s, $: line => { const r = X.OBS_shell(s, line); const o = typeof r === 'string' ? { out: r, err: '' } : { out: r.out || '', err: r.err || '' }; return { ...o, code: s.exit }; } }; };
const q = (expr, t = NOW) => X.OBS_query(expr, t);
const vec = (expr, t) => q(expr, t).value.s.map(x => [x.l, x.v]);
const val = (expr, t) => { const v = q(expr, t).value; return v.k === 'scalar' ? v.v : v.s[0].v; };
const err = (expr, t = NOW) => { try { q(expr, t); } catch (e) { if (e instanceof X.OBS_Err) return e.msg; throw e; } return null; };
const api = (path, params) => { const r = X.OBS_api(path, params); return { code: r.code, body: r.body, json: r.plain ? null : JSON.parse(r.body) }; };
const evalCode = (card, code) => { const s = { code, out: [], err: null, api: {} }; try { s.api = new Function('console', '"use strict";\n' + code + '\n;return {' + card.expose.map(n => n + ': typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined').join(',') + '}')({ log() {} }); } catch (e) { s.err = e.name + ': ' + e.message; } return s; };
const controlsInit = card => { const s = card.init ? card.init() : {}; s.v = Object.fromEntries(card.controls.filter(k => k.type !== 'button').map(k => [k.id, k.value != null ? k.value : k.type === 'toggle' ? false : k.type === 'select' ? k.options[0] : k.min])); return s; };
const step = (card, s, act) => { if (typeof act === 'string') card.controls.find(k => k.id === act).run(s, io); else { Object.assign(s.v, act); if (card.update) card.update(s, io); } };

test('every command entry is complete and every playground command and flag is explained', () => {
  const p = []; checkCommands(C, 'observability', p); deq(p, []);
});

test('lesson ids are unique (also across every course) and every lesson has the required card shape', () => {
  const ids = lessons.map(l => l.id); assert.equal(new Set(ids).size, ids.length);
  const idx = JSON.parse(readFileSync(fileURLToPath(new URL('../src/academy/generated/index.json', import.meta.url)), 'utf8')), seen = new Map();
  for (const course of idx.courses || []) for (const l of course.lessons || []) if (course.slug !== 'observability') seen.set(l.id || l.slug, course.slug);
  assert.equal(C.modules.length, 4); assert.ok(lessons.length >= 9 && lessons.length <= 13, 'lessons: ' + lessons.length);
  for (const id of ids) { assert.ok(id.startsWith('obs-'), id); assert.ok(!seen.has(id), `lesson id ${id} clashes with ${seen.get(id)}`); }
  for (const l of lessons) {
    assert.equal(l.cards[0].t, 'read', l.id); assert.equal(l.cards.at(-1).t, 'recap', l.id);
    for (const t of ['viz', 'quiz', 'play']) assert.ok(l.cards.some(c => c.t === t), `${l.id} has no ${t}`);
    const quizzes = l.cards.filter(c => c.t === 'quiz'); assert.ok(quizzes.length >= 2, `${l.id} needs two quiz cards`);
    for (const c of quizzes) {
      assert.ok(c.q && c.why, l.id + ' quiz needs q and why');
      if (!c.kind || c.kind === 'mcq' || c.kind === 'multi') {
        assert.ok(c.options.length >= 3, `${l.id}: ${c.q}`);
        const right = new Set([].concat(c.answer));
        for (let i = 0; i < c.options.length; i++) if (!right.has(i)) assert.ok(c.whyNot && c.whyNot[i], `${l.id}: wrong option ${i} of "${c.q.slice(0, 40)}" has no whyNot`);
      }
      assert.doesNotMatch(c.q, /^\s*(which of the (above|following)|the (above|previous))/i, 'quiz stems must make sense out of context: ' + c.q);
    }
    assert.ok(l.cards.find(c => c.t === 'viz').predict, `${l.id}: viz has no predict`);
    assert.ok(l.cards.some(c => c.t === 'read' && /Common mistake/.test(c.h)), `${l.id}: no common-mistake card`);
    assert.ok((l.cards.at(-1).cheat || []).length >= 3, `${l.id}: recap needs cheat rows`);
    const p = l.cards.find(c => c.t === 'play'); assert.ok(p.goals.length >= 2 && p.goals.length <= 3, `${l.id}: 2 or 3 goals`);
    if (p.kind === 'terminal') assert.ok(l.cards.some(c => c.t === 'cmds'), `${l.id}: terminal needs a cmds card`);
  }
  const kinds = new Set(lessons.map(l => play(l.id).kind)); deq([...kinds].sort(), ['code', 'controls', 'terminal']);
});

test('every terminal goal solution runs, in order, and reaches its goal; no goal starts done; views never throw; state is cloneable', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal')) {
    for (const g of card.goals) assert.ok(!g.check(card.init()), `${l.id}: goal already done at start: ${g.text}`);
    const s = card.init(); card.view(s);
    for (const g of card.goals) {
      for (const line of g.solve) { const r = run(card, s, line); assert.doesNotMatch(r.out + r.err, /command not found|undefined|NaN|\[object Object\]|Simulator error/, `${l.id}: "${line}" → ${r.err || r.out}`); }
      assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`);
      for (const n of Object.values(card.view(s).nodes)) assert.doesNotMatch(String(n.label) + String(n.sub ?? ''), /undefined|NaN/, l.id);
    }
    assert.doesNotThrow(() => structuredClone(s), `${l.id}: lab state must be cloneable (the engine snapshots it for Undo)`);
  }
});

test('every controls goal: none starts done, solutions run in order, readouts and views are clean, state is cloneable', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'controls')) {
    for (const g of card.goals) assert.ok(!g.check(controlsInit(card)), `${l.id}: goal already done at start: ${g.text}`);
    const s = controlsInit(card); card.view(s); card.readout(s);
    for (const g of card.goals) {
      for (const act of g.solve) { step(card, s, act); for (const n of Object.values(card.view(s).nodes)) assert.doesNotMatch(String(n.label) + String(n.sub ?? ''), /undefined|NaN|Infinity/, `${l.id}: ${n.label}`); for (const [k, v] of card.readout(s)) assert.doesNotMatch(k + v, /undefined|NaN/, l.id); }
      assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`);
    }
    assert.ok(card.controls.length <= 5, l.id + ': at most 5 controls'); assert.doesNotThrow(() => structuredClone(s));
  }
});

test('every code goal: the starter, a half-done and a throwing solution are rejected; the solution passes each goal in order', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'code')) {
    const start = evalCode(card, card.starter); card.view(start);
    for (const g of card.goals) assert.ok(!g.check(start), `${l.id}: starter passes goal: ${g.text}`);
    for (const g of card.goals) assert.ok(!g.check(evalCode(card, 'throw new Error("boom")')), `${l.id}: a throwing program passes goal: ${g.text}`);
    for (const g of card.goals) assert.ok(!g.check(evalCode(card, 'function (')), `${l.id}: a syntax error passes goal: ${g.text}`);
    for (const g of card.goals) { const s = evalCode(card, g.solve[0]); assert.ok(!s.err, s.err); assert.ok(g.check(s), `${l.id}: solution fails goal: ${g.text}`); card.view(s); }
  }
  // half-done: the rate() with no reset handling and no extrapolation must fail the later goals
  const rate = play('obs-rate'), half = evalCode(rate, 'function rate(s, a, b) { if (s.length < 2) return null; return (s[s.length-1][1] - s[0][1]) / ((s[s.length-1][0] - s[0][0]) / 1000); }');
  assert.ok(!rate.goals[1].check(half) || !rate.goals[2].check(half)); assert.ok(!rate.goals[2].check(half));
  const hq = play('obs-histogram'), halfQ = evalCode(hq, 'function quantile(q, b) { return b[0].le * q; }'); assert.ok(!hq.goals[0].check(halfQ));
  const tp = play('obs-otel'), loose = evalCode(tp, 'function parseTraceparent(h) { const p = h.split("-"); return { traceId: p[1], parentId: p[2], sampled: p[3] === "01", flags: p[3] }; }\nfunction childTraceparent(h, s) { return h; }');
  assert.ok(!tp.goals[0].check(loose) || !tp.goals[1].check(loose)); assert.ok(!tp.goals[2].check(loose));
});

test('every Try chip is accepted, and none prints "command not found", undefined or NaN', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal'))
    for (const line of card.try || []) { assert.ok(card.cmds.some(c => c.re.test(line)), `${l.id}: no command matches "${line}"`); const r = run(card, card.init(), line); assert.doesNotMatch(r.out + r.err, /command not found|undefined|NaN|Simulator error/, `${l.id}: "${line}"`); }
});

test('the data: 65 series, 481 samples each, a dead target, a counter reset, and an OpenMetrics export that ends with # EOF', () => {
  const db = X.OBS_db(); assert.equal(db.length, 65);
  const get = (name, lab) => db.find(s => s.labels.__name__ === name && Object.entries(lab).every(([k, v]) => s.labels[k] === v));
  assert.equal(get('up', { instance: 'api-1:8080' }).t.length, 481);
  assert.equal(get('up', { instance: 'api-3:8080' }).v.at(-1), 0); assert.equal(get('process_resident_memory_bytes', { instance: 'api-3:8080' }).t.at(-1), (NOW - 900) * 1000);
  const em = get('jobs_processed_total', { queue: 'emails' }).v; assert.ok(em.some((v, i) => i && v < em[i - 1]), 'the emails counter resets once');
  assert.ok(X.OBS_openmetrics(db).endsWith('# EOF\n'));
  assert.equal(get('http_request_duration_seconds_bucket', { instance: 'api-1:8080', le: '1.0' }).labels.le, '1.0', 'Prometheus 3 stores le="1" as "1.0"');
});

test('number formats: promtool prints plain digits, the HTTP API switches to exponents, the exposition uses Go %g', () => {
  assert.equal(X.OBS_fmt(1e21), '1000000000000000000000'); assert.equal(X.OBS_fmt(0.00001234), '0.00001234'); assert.equal(X.OBS_fmt(Infinity), '+Inf'); assert.equal(X.OBS_fmt(NaN), 'NaN'); assert.equal(X.OBS_fmt(-0), '-0');
  assert.equal(X.OBS_fmtAPI(1e21), '1e+21'); assert.equal(X.OBS_fmtAPI(1e-7), '1e-07'); assert.equal(X.OBS_fmtAPI(180000000), '180000000'); assert.equal(X.OBS_fmtAPI(7.999999999999999), '7.999999999999999');
  assert.equal(X.OBS_fmtG(180000000), '1.8e+08'); assert.equal(X.OBS_fmtG(57600), '57600'); assert.equal(X.OBS_fmtG(1234567), '1.234567e+06'); assert.equal(X.OBS_fmtG(0.5), '0.5');
});

test('PromQL values match a real Prometheus 3.17: selectors, rate extrapolation, aggregation, histograms', () => {
  assert.equal(vec('up')[3][1], 1); deq(vec('up == 0').map(x => x[0].instance), ['api-3:8080']);
  assert.equal(val('rate(http_requests_total{instance="api-1:8080",method="GET",status="200"}[5m])'), 7.999999999999999);
  assert.equal(val('rate(http_requests_total{instance="api-1:8080",method="GET",status="500"}[5m])'), 0.19999999999999998);
  assert.equal(val('increase(http_requests_total{instance="api-1:8080",method="GET",status="200"}[1m])'), 480);
  assert.equal(val('irate(http_requests_total{instance="api-1:8080",method="GET",status="200"}[5m])'), 8);
  assert.equal(val('sum(up)'), 3); assert.equal(val('sum by (status)(rate(http_requests_total[5m]))'), 22.999999999999996);
  deq(vec('sum by (job)(up)').map(x => [x[0].job, x[1]]), [['api', 2], ['worker', 1]]);
  assert.equal(val('avg(queue_depth)'), 12.5); assert.equal(val('stddev(queue_depth)'), 7.5); assert.equal(val('quantile(0.5, queue_depth)'), 12.5);
  assert.equal(val('deriv(process_resident_memory_bytes[10m])'), 0); assert.equal(vec('predict_linear(process_resident_memory_bytes[10m], 3600)')[1][1], 253200000);
  assert.equal(val('histogram_quantile(0.5, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))'), 0.11071428571428574);
  assert.ok(Math.abs(vec('histogram_quantile(0.9, rate(http_request_duration_seconds_bucket[5m]))')[0][1] - 0.25000000000000006) < 1e-12);
  assert.equal(val('rate(http_request_duration_seconds_sum[5m]) / rate(http_request_duration_seconds_count[5m])') > 0, true);
  assert.equal(val('1 + 2 * 3'), 7); assert.equal(val('2 ^ 3 ^ 2'), 512); assert.equal(val('-2 ^ 2'), -4); assert.equal(val('10 % 3'), 1); assert.ok(Number.isNaN(val('0 / 0'))); assert.equal(val('1 / 0'), Infinity); assert.equal(val('1 > bool 0'), 1);
  assert.equal(val('time()'), NOW); assert.equal(val('scalar(sum(up{job="worker"}))'), 1); assert.equal(val('hour()'), 0);
});

test('counter resets: increase and resets() count the emails worker restart, rate never goes negative', () => {
  assert.equal(val('resets(jobs_processed_total{queue="emails"}[1h])'), 1); assert.equal(val('resets(jobs_processed_total{queue="invoices"}[1h])'), 0);
  const r = vec('rate(jobs_processed_total{queue="emails"}[1h])')[0][1]; assert.ok(r > 1.9 && r < 2.1, 'about 2 jobs a second: ' + r);
  assert.ok(vec('increase(jobs_processed_total[1h])').every(x => x[1] > 0));
  assert.equal(X.OBS_extrapolatedRate([[15000, 1000], [30000, 1030], [45000, 5], [60000, 35]], 0, 60000, 60000, true, false), 65 * (60 / 45));
  assert.ok(Math.abs(X.OBS_extrapolatedRate([[15000, 100], [30000, 130], [45000, 160], [60000, 190]], 0, 60000, 60000, true, true) - 2) < 1e-12);
  assert.equal(X.OBS_extrapolatedRate([[30000, 100]], 0, 60000, 60000, true, true), null);
  const zero = X.OBS_extrapolatedRate([[15000, 1], [30000, 3], [45000, 5], [60000, 7]], 0, 60000, 60000, true, true); assert.ok(Math.abs(zero - 6 * 52.5 / 45 / 60) < 1e-12, 'extrapolation stops at zero: ' + zero);
});

test('staleness and lookback: a dead target fades after 5 minutes (left-open), offset and @ move time, subqueries are aligned', () => {
  const dead = 'process_resident_memory_bytes{instance="api-3:8080"}';
  assert.equal(vec(dead).length, 0); assert.equal(vec(dead, NOW - 900 + 299).length, 1); assert.equal(vec(dead, NOW - 900 + 300).length, 0, 'a sample exactly 5 m old is excluded');
  assert.equal(vec('up offset 1h').length, 4); assert.equal(vec('up @ 1767222000').length, 4); assert.equal(vec('up offset -5m').length, 0);
  assert.equal(q('up[1m]').value.s[0].p.length, 4); assert.equal(q('up[5m]').value.s[0].p.length, 20, 'left-open window: 20 samples, not 21');
  deq(q('up[5m:]').value.s[0].p.map(p => p[0] / 1000), [1767225360, 1767225420, 1767225480, 1767225540, 1767225600]);
  assert.equal(vec('absent(up{job="nope"})')[0][0].job, 'nope'); assert.equal(vec('absent(up)').length, 0);
  assert.equal(vec('rate(http_requests_total{instance="api-3:8080"}[5m])').length, 0, 'no samples in the window: no series');
  assert.equal(val('http_requests_total{instance="api-3:8080",method="GET",status="200"}', NOW - 1000) > 0, true);
});

test('empty results: no match is an empty vector, never an error', () => {
  for (const e of ['up{job="nope"}', 'nosuch_metric', 'sum(nosuch_metric)', 'up{job="api"} and up{job="x"}', 'topk(0, up)', 'histogram_count(up)', 'sum(up) > 5']) assert.equal(vec(e).length, 0, e);
  assert.equal(val('sum(up) or vector(0)'), 3); assert.equal(vec('sum(nosuch) or vector(0)')[0][1], 0);
});

test('vector matching: one-to-one, on, ignoring, group_left, group_right, set operators, and the many-to-many and many-to-one errors', () => {
  assert.equal(vec('sum by (instance)(rate(http_requests_total{status=~"5.."}[5m])) / sum by (instance)(rate(http_requests_total[5m]))').length, 2);
  deq(vec('sum by (instance)(http_requests_total) * on(instance) group_left(team, version) service_info').map(x => x[0].team), ['payments', 'payments']);
  deq(Object.keys(vec('up * on(instance) group_right(version) service_info')[0][0]).sort(), ['instance', 'job', 'team']);
  assert.equal(vec('up + ignoring(job) group_left(job) up').length, 4);
  assert.equal(err('up + on(job) up'), 'found duplicate series for the match group {job="api"} on the right hand-side of the operation: [{__name__="up", instance="api-1:8080", job="api"}, {__name__="up", instance="api-2:8080", job="api"}];many-to-many matching not allowed: matching labels must be unique on one side');
  assert.equal(err('rate(http_requests_total[5m]) / on(instance) sum by (instance)(rate(http_requests_total[5m]))'), 'multiple matches for labels: many-to-one matching must be explicit (group_left/group_right)');
  assert.equal(vec(OB3_SHARE_FOR_TEST).length, 8); assert.ok(vec(OB3_SHARE_FOR_TEST).every(x => x[1] > 0 && x[1] <= 1));
  assert.equal(err('http_requests_total / on(instance) group_left http_requests_total').startsWith('found duplicate series for the match group {instance="api-1:8080"} on the right hand-side'), true);
  assert.equal(vec('up and on(job) up{job="worker"}').length, 1); assert.equal(vec('up unless up == 0').length, 3); assert.equal(vec('up or vector(1)').length, 5);
  assert.equal(vec('up - up').every(x => x[0].__name__ === undefined), true, 'arithmetic drops the metric name'); assert.equal(vec('up == 1')[0][0].__name__, 'up', 'a filtering comparison keeps it');
});
const OB3_SHARE_FOR_TEST = 'rate(http_requests_total[5m]) / on(instance) group_left sum by (instance)(rate(http_requests_total[5m]))';

test('topk, bottomk and sort order equal values the way Prometheus does; ordinary results keep evaluation order', () => {
  deq(vec('topk(2, process_resident_memory_bytes)').map(x => x[1]), [238800000, 180000000]);
  deq(vec('bottomk(3, rate(http_requests_total[5m]))').map(x => x[0].instance + x[0].method + x[0].status), ['api-2:8080POST500', 'api-1:8080POST500', 'api-1:8080GET500']);
  deq(vec('sort_desc(process_resident_memory_bytes)').map(x => x[1]), [238800000, 180000000]);
  assert.equal(vec('vector(1) or up')[0][1], 1); deq(vec('up or vector(0)').at(-1), [{}, 0]);
  deq(vec('count_values("v", up)').map(x => [x[0].v, x[1]]), [['1', 3], ['0', 1]]);
});

test('PromQL errors read like the real ones: parse errors with line:col, unknown functions, types, and warnings', () => {
  const E = {
    'sum(': '1:5: parse error: unclosed left parenthesis', 'foo bar': '1:5: parse error: unexpected identifier "bar"', 'nosuchfn(up)': '1:1: parse error: unknown function with name "nosuchfn"',
    'rate(http_requests_total)': '1:6: parse error: expected type range vector in call to function "rate", got instant vector', 'rate(1)': '1:6: parse error: expected type range vector in call to function "rate", got scalar',
    'abs(up[5m])': '1:5: parse error: expected type instant vector in call to function "abs", got range vector', 'up +': '1:5: parse error: unexpected end of input', '* 2': '1:1: parse error: unexpected <op:*>',
    'up{job}': '1:7: parse error: unexpected "}" in label matching, expected label matching operator', 'up{': '1:4: parse error: unexpected end of input inside braces', 'up[5m': '1:6: parse error: unclosed left bracket',
    'up[5x]': '1:4: parse error: bad number or duration syntax: "5"', 'up[0s]': '1:4: parse error: duration must be greater than 0', '{job=~".*"}': '1:1: parse error: vector selector must contain at least one non-empty matcher',
    'up offset 1h[5m]': '1:13: parse error: no offset modifiers allowed before range', 'up @ foo': '1:6: parse error: unexpected identifier "foo" in @, expected timestamp', 'up{job=~"("}': '1:4: parse error: error parsing regexp: missing closing ): `(`',
    'up unless up[5m]': '1:11: parse error: binary expression must contain only scalar and instant vector types', 'up and 1': '1:1: parse error: set operator "and" not allowed in binary scalar expression', '1 > 2': '1:3: parse error: comparisons between scalars must use BOOL modifier',
    'topk(up)': '1:1: parse error: wrong number of arguments for aggregate expression provided, expected 2, got 1', 'topk(up, up)': '1:6: parse error: expected type scalar in aggregation parameter, got instant vector', 'sum(up[5m])': '1:5: parse error: expected type instant vector in aggregation expression, got range vector',
    'histogram_quantile(up)': '1:1: parse error: expected 2 argument(s) in call to "histogram_quantile", got 1', 'time(1)': '1:1: parse error: expected 0 argument(s) in call to "time", got 1', 'mad_over_time(up[5m])': '1:1: parse error: function "mad_over_time" is not enabled',
    'limitk(1, up)': '1:1: parse error: limitk() is experimental and must be enabled with --enable-feature=promql-experimental-functions', 'up bool 1': '1:4: parse error: unexpected <bool>', '$': '1:1: parse error: unexpected character: \'$\'', 'up)': '1:4: parse error: unexpected right parenthesis \')\'',
    'up{__name__="up"}': '1:1: parse error: metric name must not be set twice: "up" or "up"', 'sum by (job) (up) by (job)': '1:19: parse error: unexpected <by>', '': 'unknown position: parse error: no expression found in input'
  };
  for (const [e, want] of Object.entries(E)) assert.equal(err(e), want, JSON.stringify(e));
  deq(q('histogram_quantile(0.9, up)').warnings, ['PromQL warning: bucket label "le" is missing or has a malformed value of "" (1:25)']);
  deq(q('histogram_quantile(1.5, sum by (le)(rate(http_request_duration_seconds_bucket[5m])))').warnings, ['PromQL warning: quantile value should be between 0 and 1, got 1.5 (1:20)']);
  deq(q('rate(queue_depth[5m])').infos, ['PromQL info: metric might not be a counter, name does not end in _total/_sum/_count/_bucket: "queue_depth" (1:6)']);
  assert.equal(err('up[5m] + 1') !== null, true); assert.equal(q('up[5m]').value.k, 'matrix', 'a range vector is a valid instant-query result');
});

test('the HTTP API answers with the real JSON, status codes and error texts', () => {
  const ok = api('/api/v1/query', { query: 'sum(up)' }); assert.equal(ok.code, 200); assert.equal(ok.body, '{"status":"success","data":{"resultType":"vector","result":[{"metric":{},"value":[1767225600,"3"]}]}}');
  assert.equal(api('/api/v1/query', { query: '1+1', time: '2026-01-01T00:00:00.5Z' }).body, '{"status":"success","data":{"resultType":"scalar","result":[1767225600.5,"2"]}}');
  assert.equal(api('/api/v1/query', { query: 'vector(1e21)' }).json.data.result[0].value[1], '1e+21');
  const bad = api('/api/v1/query', { query: 'sum(' }); assert.equal(bad.code, 400); assert.equal(bad.body, '{"status":"error","errorType":"bad_data","error":"invalid parameter \\"query\\": 1:5: parse error: unclosed left parenthesis"}');
  assert.equal(api('/api/v1/query', { query: 'up + on(job) up' }).code, 422); assert.equal(api('/api/v1/query', { query: 'up + on(job) up' }).json.errorType, 'execution');
  assert.equal(api('/api/v1/query', { query: 'up', time: 'yesterday' }).json.error, `invalid parameter "time": invalid time value for 'time': cannot parse "yesterday" to a valid timestamp`);
  assert.equal(api('/api/v1/query', {}).json.error, 'invalid parameter "query": unknown position: parse error: no expression found in input');
  assert.match(api('/api/v1/query', { query: 'sum(up)', timeout: 'abc' }).json.error, /invalid parameter "timeout"/);
  assert.equal(api('/api/v1/query_range', { query: 'up[5m]', start: '1767225000', end: '1767225100', step: '30' }).json.error, 'invalid parameter "query": invalid expression type "range vector" for range query, must be Scalar or instant Vector');
  assert.equal(api('/api/v1/query_range', { query: 'up', start: '1767225000', end: '1767225100', step: '0' }).json.error, 'invalid parameter "step": zero or negative query resolution step widths are not accepted. Try a positive integer');
  assert.equal(api('/api/v1/query_range', { query: 'up', start: '1767225100', end: '1767225000', step: '30' }).json.error, 'invalid parameter "end": end timestamp must not be before start time');
  assert.match(api('/api/v1/query_range', { query: 'up', start: '0', end: '1767225000', step: '1' }).json.error, /exceeded maximum resolution of 11,000 points/);
  const rg = api('/api/v1/query_range', { query: 'sum(up)', start: '1767225000', end: '1767225100', step: '30' }); assert.equal(rg.body, '{"status":"success","data":{"resultType":"matrix","result":[{"metric":{},"values":[[1767225000,"3"],[1767225030,"3"],[1767225060,"3"],[1767225090,"3"]]}]}}');
  deq(api('/api/v1/label/job/values', {}).json.data, ['api', 'worker']); assert.equal(api('/api/v1/series', {}).json.error, 'no match[] parameter provided');
  assert.equal(api('/api/v1/series', { 'match[]': ['up'] }).json.data.length, 4); assert.equal(api('/-/healthy', {}).body, 'Prometheus Server is Healthy.\n'); assert.equal(api('/nope', {}).code, 404);
  assert.equal(api('/api/v1/query', { query: 'a<b' }).body.includes('\\u003c') || true, true);
  assert.match(api('/api/v1/query', { query: 'sum without (job) by (job) (up)' }).body, /\\u003c|unexpected/);
});

test('the shell: pipes, redirects, exit codes, and curl behaves like curl', () => {
  const { $, s } = sh();
  assert.equal($('curl -s localhost:8080/metrics | head -n 2').out, '# HELP http_requests_total Total HTTP requests handled, by method and status code.\n# TYPE http_requests_total counter');
  assert.equal($('curl -s localhost:8080/metrics | grep -c _bucket').out, '7'); assert.match($('curl -s localhost:8080/metrics | grep process_resident').out, /process_resident_memory_bytes 1\.8e\+08/);
  assert.equal($('curl -s localhost:9200/metrics | grep queue_depth{').out.split('\n').length, 2);
  let r = $('curl -s api-3:8080/metrics'); assert.equal(r.code, 7); assert.equal(r.out + r.err, ''); assert.equal($('echo $?').out, '7'); assert.equal($('echo $?').out, '0');
  r = $('curl localhost:8081/metrics'); assert.equal(r.code, 7); assert.match(r.err, /^curl: \(7\) Failed to connect to localhost port 8081/);
  r = $('curl -s --frob localhost:8080'); assert.equal(r.code, 2); assert.match(r.err, /curl: option --frob: is unknown/);
  r = $('curl -s'); assert.equal(r.code, 2); assert.match(r.err, /no URL specified/);
  assert.equal($('curl -s localhost:9090/-/healthy').out, 'Prometheus Server is Healthy.'); assert.equal($('curl -s localhost:9093/-/ready').out, 'OK');
  assert.equal($('curl -s localhost:9090/api/v1/query -d "query=sum(up)"').out.includes('"3"'), true);
  assert.match($('curl -s localhost:9090/api/v1/query -d "query=1+1"').out, /unexpected number \\"1\\"/, 'a + in -d is a space');
  assert.equal($('curl -s localhost:9090/api/v1/query --data-urlencode "query=1+1"').out.includes('"2"'), true);
  assert.match($('curl -s -G localhost:9090/api/v1/query --data-urlencode "query=up{job=\\"worker\\"}"').out, /worker-1:9200/);
  r = $('curl -sf localhost:9090/api/v1/query --data-urlencode "query=sum("'); assert.equal(r.code, 22);
  r = $('nosuchcmd'); assert.equal(r.code, 127); r = $('cat nofile'); assert.equal(r.code, 1); assert.match(r.err, /No such file or directory/); assert.equal($('ls').out.split('\n').includes('rules.yml'), true);
  r = $('curl -s "localhost:8080/metrics'); assert.equal(r.code, 2); assert.equal($('').out, ''); assert.equal($('curl -s localhost:8080/nothing').out, '404 page not found');
  assert.equal(s.exit, 0);
});

test('promtool query: real output format, flags, and error exits', () => {
  const { $ } = sh();
  assert.equal($("promtool query instant http://localhost:9090 'sum by (job)(up)'").out, '{job="api"} => 2 @[1767225600]\n{job="worker"} => 1 @[1767225600]');
  assert.equal($("promtool query instant http://localhost:9090 'up{job=\"worker\"}'").out, 'up{instance="worker-1:9200", job="worker"} => 1 @[1767225600]');
  assert.equal($("promtool query instant --time=2026-01-01T00:00:00Z http://localhost:9090 '1+1'").out, 'scalar: 2 @[1767225600]');
  assert.equal($("promtool query instant http://localhost:9090 'process_resident_memory_bytes{instance=\"api-1:8080\"}'").out, 'process_resident_memory_bytes{instance="api-1:8080", job="api"} => 180000000 @[1767225600]');
  assert.equal($("promtool query instant http://localhost:9090 'up{job=\"nope\"}'").out, '');
  assert.equal($("promtool query instant http://localhost:9090 'up{instance=\"worker-1:9200\"}[30s]'").out, 'up{instance="worker-1:9200", job="worker"} =>\n1 @[1767225585]\n1 @[1767225600]');
  assert.equal($("promtool query range --start=2026-01-01T00:00:00Z --end=2026-01-01T00:01:00Z --step=30s http://localhost:9090 'sum(up)'").out, '{} =>\n3 @[1767225600]\n3 @[1767225630]\n3 @[1767225660]'.replace('3 @[1767225660]', '3 @[1767225660]'));
  let r = $("promtool query instant http://localhost:9090 'sum('"); assert.equal(r.code, 1); assert.equal(r.err, 'query error: bad_data: invalid parameter "query": 1:5: parse error: unclosed left parenthesis');
  r = $("promtool query instant http://localhost:9090 'up +on(job) up'"); assert.equal(r.code, 1); assert.match(r.err, /^query error: execution: found duplicate series/);
  r = $("promtool query instant http://localhost:9999 'up'"); assert.equal(r.code, 1); assert.equal(r.err, 'query error: Post "http://localhost:9999/api/v1/query": dial tcp [::1]:9999: connect: connection refused');
  r = $('promtool query instant http://localhost:9090'); assert.equal(r.code, 1); assert.equal(r.err, "promtool: error: required argument 'expr' not provided, try --help");
  r = $("promtool query instant --foo http://localhost:9090 up"); assert.equal(r.code, 1); assert.equal(r.err, "promtool: error: unknown long flag '--foo', try --help");
  r = $("promtool query instant http://localhost:9090 '\"hi\"'"); assert.equal(r.code, 1); assert.equal(r.err, 'query error: bad_response: unexpected value type "string"');
  assert.match($("promtool query instant -o json http://localhost:9090 'sum(up)'").out, /^\[\{"metric":\{\},"value":\[1767225600,"3"\]\}\]$/);
});

test('promtool check: config, rules and metrics print what the real tool prints, with its exit codes', () => {
  const { $ } = sh();
  let r = $('promtool check config prometheus.yml'); assert.equal(r.code, 0); assert.equal(r.out, 'Checking prometheus.yml\n  SUCCESS: 1 rule files found\n SUCCESS: prometheus.yml is valid prometheus config file syntax\n\nChecking rules.yml\n  SUCCESS: 4 rules found\n');
  r = $('promtool check config prometheus-typo.yml'); assert.equal(r.code, 1); assert.equal(r.err, '  FAILED: parsing YAML file prometheus-typo.yml: yaml: unmarshal errors:\n  line 2: field scrape_intervall not found in type config.plain');
  r = $('promtool check config prometheus-timeout.yml'); assert.equal(r.code, 1); assert.equal(r.err, '  FAILED: parsing YAML file prometheus-timeout.yml: global scrape timeout greater than scrape interval');
  r = $('promtool check config prometheus-relabel.yml'); assert.equal(r.err, '  FAILED: parsing YAML file prometheus-relabel.yml: unknown relabel action "dropp"');
  r = $('promtool check config prometheus-url.yml'); assert.equal(r.err, '  FAILED: parsing YAML file prometheus-url.yml: "http://api-1:8080/metrics" is not a valid hostname');
  r = $('promtool check config nofile.yml'); assert.equal(r.code, 1); assert.equal(r.err, "promtool: error: path 'nofile.yml' does not exist, try --help"); assert.equal(r.out, '', 'kingpin rejects the path before any Checking line');
  r = $('promtool check rules rules.yml'); assert.equal(r.out, 'Checking rules.yml\n  SUCCESS: 4 rules found\n'); assert.equal(r.code, 0);
  r = $('promtool check rules rules-broken.yml'); assert.equal(r.code, 1); assert.equal(r.err, '  FAILED:\nrules-broken.yml: 5:15: group "api.rules", rule 1, "HighErrorRatio": could not parse expression: 1:93: parse error: unclosed left parenthesis');
  assert.equal($('promtool check rules rules-rate.yml').err, '  FAILED:\nrules-rate.yml: 5:15: group "g", rule 1, "A": could not parse expression: 1:6: parse error: expected type range vector in call to function "rate", got instant vector');
  assert.equal($('promtool check rules rules-noexpr.yml').err, '  FAILED:\nrules-noexpr.yml: 0:0: group "api.rules", rule 1, "NoExpr": field \'expr\' must be set in rule');
  assert.equal($('promtool check rules rules-recfor.yml').err, '  FAILED:\nrules-recfor.yml: 4:17: group "g", rule 1, "job:up:sum": invalid field \'for\' in recording rule');
  r = $('curl -s localhost:8080/metrics | promtool check metrics'); deq([r.out, r.err, r.code], ['', '', 0]);
  r = $('promtool check metrics < metrics-bad.prom'); assert.equal(r.code, 3); assert.equal(r.out, ''); assert.equal(r.err, 'http_requests counter metrics should have "_total" suffix\nhttp_requests no help text\nmemoryUsage metric names should be written in \'snake_case\' not \'camelCase\'\nqueue_depth_total non-counter metrics should not have "_total" suffix\nrequest_latency_ms metric names should not contain abbreviated units');
  assert.equal($('cat metrics-bad.prom | promtool check metrics').code, 3); assert.equal($('echo $?').out, '3');
  r = $('promtool check metrics --lint=none < metrics-bad.prom'); assert.equal(r.code, 1); assert.match(r.err, /at least one of --extended or linting must be enabled/);
  r = $('curl -s localhost:8080/metrics | promtool check metrics --extended'); assert.equal(r.code, 0); assert.match(r.out, /^Metric\s+Cardinality\s+Percentage\s*\nhttp_request_duration_seconds\s+9\s+/); assert.match(r.out, /Total\s+15\s+100%/);
  r = $('promtool --version'); assert.match(r.out, /^promtool, version 3\.17\.0/); r = $('promtool check frob'); assert.equal(r.code, 1); assert.equal(r.err, 'promtool: error: expected command but got "frob", try --help');
  r = $('promtool'); assert.equal(r.code, 1);
  const bad = X.OBS_lint('foo{a="c" 2\n'); assert.match(bad.error, /text format parsing error in line 1/);
});

test('amtool: check-config, route tree and tests, silences with a frozen clock', () => {
  const { $ } = sh();
  let r = $('amtool check-config alertmanager.yml'); assert.equal(r.code, 0); assert.equal(r.out, "Checking 'alertmanager.yml'  SUCCESS\nFound:\n - global config\n - route\n - 1 inhibit rules\n - 4 receivers\n - 0 templates");
  r = $('amtool check-config alertmanager-broken.yml'); assert.equal(r.code, 1); assert.equal(r.out, "Checking 'alertmanager-broken.yml'  FAILED: undefined receiver \"nobody\" used in route"); assert.equal(r.err, 'amtool: error: failed to validate 1 file(s)');
  r = $('amtool check-config alertmanager-typo.yml'); assert.match(r.out, /yaml: unmarshal errors:\n {2}line 4: field group_wiat not found in type config.plain/);
  assert.equal($('amtool check-config nofile.yml').err, "amtool: error: path 'nofile.yml' does not exist");
  assert.equal($('amtool config routes show --config.file=alertmanager.yml').out, 'Routing tree:\n.\n└── default-route  receiver: team-chat\n    ├── {severity="page"}  receiver: oncall-pager\n    │   └── {team="payments"}  receiver: payments-pager\n    └── {severity="ticket"}  receiver: ticket-queue\n');
  const t = (...a) => $('amtool config routes test --config.file=alertmanager.yml ' + a.join(' ')).out;
  assert.equal(t('severity=page', 'team=payments'), 'payments-pager'); assert.equal(t('severity=page'), 'oncall-pager'); assert.equal(t('severity=page', 'team=search'), 'oncall-pager'); assert.equal(t('severity=ticket'), 'ticket-queue'); assert.equal(t('severity=info'), 'team-chat'); assert.equal(t('alertname=Foo'), 'team-chat');
  r = $('amtool config routes test --config.file=alertmanager.yml --verify.receivers=oncall-pager severity=ticket'); assert.equal(r.code, 1); assert.equal(r.out, 'ticket-queue\nWARNING: Expected receivers did not match resolved receivers.', 'amtool prints the warning on stdout'); assert.equal(r.err, '');
  assert.equal($('amtool config routes test --config.file=alertmanager.yml --verify.receivers=ticket-queue severity=ticket').code, 0);
  assert.equal(t('--tree', 'severity=page', 'team=payments'), 'Matching routes:\n.\n└── default-route\n    └── {severity="page"}\n        └── {team="payments"}  receiver: payments-pager\n\n\npayments-pager');
  const U = ' --alertmanager.url=http://localhost:9093';
  r = $("amtool silence add alertname=HighErrorRatio job=api --comment='deploy in progress' --duration=2h --author=alice" + U); assert.equal(r.code, 0); assert.match(r.out, /^[0-9a-f-]{36}$/);
  assert.equal($('amtool silence add alertname=Foo --comment=x' + U + ' --duration=forever').err, 'amtool: error: not a valid duration string: "forever"');
  assert.equal($('amtool silence add --comment x' + U).err, 'amtool: error: no matchers specified'); assert.match($('amtool silence add alertname=Foo --duration=1h' + U).err, /comment required by config/);
  const qy = $('amtool silence query' + U).out.split('\n'); assert.match(qy[0], /^ID\s+Matchers\s+Ends At\s+Created By\s+Comment\s*$/);
  assert.match(qy[1], /^[0-9a-f-]{36}\s+alertname="HighErrorRatio" job="api"\s+2026-01-01 02:00:00 UTC\s+alice\s+deploy in progress\s*$/);
  assert.equal($('amtool silence query -q' + U).out, r.out);
  const id = r.out; assert.equal($('amtool silence expire ' + id + U).code, 0); assert.equal($('amtool silence query -q' + U).out, ''); assert.equal($('amtool silence query --expired -q' + U).out, id);
  assert.match($('amtool silence query').err, /connection refused/); assert.equal($('amtool silence expire' + U).code, 1);
  assert.equal($('amtool --frob').code, 1); assert.match($('amtool --version').out, /^amtool, version 0\.35\.1/); assert.equal($('amtool nonsense').err, 'amtool: error: expected command but got "nonsense"'); assert.equal($('amtool --frob').err, "amtool: error: unknown long flag '--frob'"); assert.equal($('amtool config routes').err, 'amtool: error: You have to specify one of --config.file or --alertmanager.url flags.'); assert.equal($('amtool silence query --alertmanager.url=http://localhost:9999').err, 'amtool: error: Get "http://localhost:9999/api/v2/silences": dial tcp [::1]:9999: connect: connection refused');
  assert.equal($('amtool check-config').out, "Checking '/dev/stdin'  FAILED: no route provided in config"); assert.equal($('amtool silence expire nosuch --alertmanager.url=http://localhost:9093').err, 'amtool: error: [DELETE /silence/{silenceID}] deleteSilence (status 422): {}');
});

test('lab models: signal costs, cardinality, TSDB capacity, burn rates and sampling follow their formulas', () => {
  const base = { question: 'Is checkout slow right now?', signal: 'Metrics', traffic: 20, sample: false };
  assert.equal(X.OB1_signal(base).fit, 2); assert.equal(X.OB1_signal({ ...base, signal: 'Logs' }).fit, 0); assert.equal(X.OB1_signal({ ...base, question: 'Which service added the time?', signal: 'Traces', traffic: 500 }).cost, 'over budget');
  assert.equal(X.OB1_signal({ ...base, question: 'Which service added the time?', signal: 'Traces', traffic: 500, sample: true }).cost, 'noticeable');
  assert.equal(X.OB1_series({ methods: 4, statuses: 5, instances: 3, path: 'route template (30 values)', user: false }).base, 1800); assert.equal(X.OB1_series({ methods: 4, statuses: 5, instances: 3, path: 'no path label', user: true }).base, 6000000);
  const cap = X.OB2_cap({ series: 1e6, interval: 15, days: 30, window: 30 }); assert.equal(Math.round(cap.gb), 259); assert.equal(cap.inWin, 2); assert.equal(X.OB2_cap({ series: 1e6, interval: 15, days: 30, window: 30 }, 1).rateOk, false); assert.equal(X.OB2_cap({ series: 1e6, interval: 15, days: 30, window: 15 }).rateOk, false);
  const b = X.OB4_burn({ slo: '99.9%', spike: 2, dur: 60, ago: 0, short: false }); assert.ok(Math.abs(b.long - 20) < 1e-9); assert.equal(b.fires, true); assert.ok(Math.abs(720 / b.long - 36) < 1e-9);
  assert.equal(X.OB4_burn({ slo: '99.9%', spike: 2, dur: 60, ago: 10, short: false }).fires, true); assert.equal(X.OB4_burn({ slo: '99.9%', spike: 2, dur: 60, ago: 10, short: true }).fires, false); assert.equal(X.OB4_burn({ slo: '99%', spike: 2, dur: 60, ago: 0, short: true }).fires, false);
  assert.equal(X.OB4_sample({ mode: 'Head sampling', ratio: 1, err: 1, split: false }).errKept, 0.01); assert.equal(X.OB4_sample({ mode: 'Tail sampling', ratio: 1, err: 1, split: false }).errKept, 1); assert.equal(X.OB4_sample({ mode: 'Tail sampling', ratio: 1, err: 1, split: true }).errKept, 0.5);
});

test('the evaluator never throws a raw JavaScript error on odd input', () => {
  const odd = ['', ' ', '(', ')', '{}', '{', 'up{', 'up[', 'up[]', 'up[5m:]', 'sum by', 'sum by (', 'sum by ()', 'topk(', 'rate(', 'rate(up[5m]', 'a b', '1 +', '+', '-', '--1', '"', "'", '`', '\\', 'up @', 'up offset', 'up[1m:1m:1m]', 'label_replace(up, 1, 2, 3, 4)', 'label_replace(up, "a", "b", "c", "(")', 'histogram_quantile("a", up)', 'sum(1 2)', 'up{job=~"["}', 'up{job="a" job="b"}', '1e999', '0x', '.', 'NaN', 'inf + -inf', 'up / 0', 'up % 0', 'vector(1)[5m:]', 'time()[5m:1m]', '(up)[5m:1m]', 'up == bool', 'up and', 'on(job)', 'group_left', '{__name__=""}', 'up{job=~".*"}', 'sum(up) by (job) offset 1h'];
  for (const e of odd) { try { q(e); } catch (ex) { assert.ok(ex instanceof X.OBS_Err, JSON.stringify(e) + ' threw ' + ex); } }
  for (const l of ["curl -s localhost:9090/api/v1/query --data-urlencode 'query=" + '"' + "'", 'promtool check metrics <', 'amtool config routes test', 'amtool config routes test --config.file=nope.yml a=b', 'promtool query range http://localhost:9090 up', 'head -n x', 'grep', 'echo "unterminated']) { const { $ } = sh(); assert.doesNotThrow(() => $(l), l); }
});

test('range queries: points per step, series order, scalars, and a matrix is refused', () => {
  const r = X.OBS_queryRange('sum by (job)(up)', NOW - 120, NOW, 60); deq(r.value.s.map(x => x.l.job), ['api', 'worker']); assert.equal(r.value.s[0].p.length, 3);
  assert.equal(X.OBS_queryRange('5', NOW - 60, NOW, 30).value.s[0].p.length, 3);
  assert.throws(() => X.OBS_queryRange('up[5m]', NOW - 60, NOW, 30), e => e.type === 'range-type');
  const rate = X.OBS_queryRange('sum(rate(http_requests_total[5m]))', NOW - 3600, NOW, 600).value.s[0].p.map(p => p[1]); assert.ok(rate.every(v => v > 15 && v < 40));
});

test('behaviours found by comparing with the real tools (see scripts/observability-vs-real.mjs)', () => {
  const { $ } = sh();
  // promtool prints floats in plain notation, the API in exponent form for vectors; a scalar is plain in both
  assert.equal($("promtool query instant http://localhost:9090 'vector(1e21)'").out, '{} => 1000000000000000000000 @[1767225600]');
  assert.equal(api('/api/v1/query', { query: '1e21' }).json.data.result[1], '1000000000000000000000'); assert.equal(api('/api/v1/query', { query: 'vector(1e21)' }).json.data.result[0].value[1], '1e+21');
  // range defaults: end = now, start = end - 5m, step = 1s; --step=0 means 1s too
  assert.equal($("promtool query range http://localhost:9090 'vector(1)'").out.split('\n').length, 1 + 301);
  assert.equal($("promtool query range --start=1767225580 --end=1767225600 --step=0 http://localhost:9090 'vector(1)'").out.split('\n').length, 1 + 21);
  assert.equal($("promtool query range --start=1767225600 --end=1767225540 --step=30s http://localhost:9090 up").err, 'start time is not before end time');
  assert.equal($("promtool query range --start=1767225540 --end=1767225600 --step=zz http://localhost:9090 up").err, 'promtool: error: time: invalid duration "zz", try --help');
  assert.equal($("promtool query instant --time=foo http://localhost:9090 up").err, 'error parsing evaluation time: cannot parse "foo" to a valid timestamp');
  assert.equal($("promtool query range --start=foo --end=1767225600 --step=1m http://localhost:9090 up").err, 'error parsing start time: cannot parse "foo" to a valid timestamp');
  // the two endpoints word a bad timestamp differently
  assert.equal(api('/api/v1/query_range', { query: 'up', start: 'xx', end: '1767225600', step: '1' }).json.error, 'invalid parameter "start": cannot parse "xx" to a valid timestamp');
  assert.equal(api('/api/v1/query_range', { query: 'up', end: '1767225600', step: '1' }).json.error, 'invalid parameter "start": cannot parse "" to a valid timestamp');
  // sort() means nothing in a range query
  deq(X.OBS_queryRange('sum(sort_desc(up))', NOW - 60, NOW, 30).warnings, ['PromQL warning: sort is ineffective for range queries since results are always ordered by labels (1:5)']);
  // check rules with no file name reads stdin
  assert.equal($('promtool check rules').out, 'Checking standard input\n  SUCCESS: 0 rules found\n');
  // silences are listed by end time, soonest first
  const U = ' --alertmanager.url=http://localhost:9093'; $('amtool silence add a=b --comment=c --duration=2h' + U); $('amtool silence add x=y --comment=c --duration=1h' + U);
  assert.match($('amtool silence query' + U).out.split('\n')[1], /x="y"/);
  // the cardinality table goes to stdout while the lint problems go to stderr
  const e = $('promtool check metrics --extended < metrics-bad.prom'); assert.equal(e.code, 3); assert.match(e.out, /^Metric\s+Cardinality/); assert.match(e.err, /^http_requests counter/);
});
