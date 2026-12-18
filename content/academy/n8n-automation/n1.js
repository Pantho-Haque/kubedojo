// Module 1: workflows, items and expressions. Every top-level name starts with N1_.

/* ---------- shared: a tiny, safe n8n expression evaluator (no eval) ---------- */
const N1_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const N1_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const N1_pad = (n, w) => String(n).padStart(w || 2, '0');
// A small Luxon-like DateTime (UTC), enough for toFormat / toISO / plus / minus.
function N1_dt(ms) {
  const d = new Date(ms);
  return {
    __dt: true, ms,
    toISO: () => d.toISOString().replace('Z', '+00:00').replace('.000', '.000'),
    toFormat: f => String(f).replace(/yyyy|LLL|LL|dd|d|HH|mm|ss|cccc|ccc/g, t => ({ yyyy: d.getUTCFullYear(), LLL: N1_MON[d.getUTCMonth()], LL: N1_pad(d.getUTCMonth() + 1), dd: N1_pad(d.getUTCDate()), d: d.getUTCDate(), HH: N1_pad(d.getUTCHours()), mm: N1_pad(d.getUTCMinutes()), ss: N1_pad(d.getUTCSeconds()), cccc: N1_DAYS[d.getUTCDay()], ccc: N1_DAYS[d.getUTCDay()].slice(0, 3) })[t]),
    plus: o => N1_dt(ms + N1_dur(o)), minus: o => N1_dt(ms - N1_dur(o)),
    weekdayLong: N1_DAYS[d.getUTCDay()], year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours()
  };
}
const N1_dur = o => { o = o || {}; return ((o.days || 0) * 86400 + (o.hours || 0) * 3600 + (o.minutes || 0) * 60) * 1000 + (o.weeks || 0) * 604800000; };
const N1_STR = {
  toUpperCase: s => s.toUpperCase(), toLowerCase: s => s.toLowerCase(), trim: s => s.trim(), split: (s, a) => s.split(a),
  includes: (s, a) => s.includes(a), startsWith: (s, a) => s.startsWith(a), endsWith: (s, a) => s.endsWith(a), slice: (s, a, b) => s.slice(a, b),
  replace: (s, a, b) => s.replace(a, b), replaceAll: (s, a, b) => s.split(a).join(b),
  toTitleCase: s => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()),
  isEmpty: s => s.length === 0, isEmail: s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s),
  extractDomain: s => { const m = /@([\w.-]+)/.exec(s) || /^(?:https?:\/\/)?([\w.-]+)/.exec(s); return m ? m[1].toLowerCase() : undefined; },
  toDateTime: s => { const t = Date.parse(s); if (isNaN(t)) throw new Error('Invalid DateTime: ' + s); return N1_dt(t); },
  toNumber: s => Number(s)
};
const N1_ARR = { join: (a, x) => a.join(x === undefined ? ',' : x), includes: (a, x) => a.includes(x), first: a => a[0], last: a => a[a.length - 1], slice: (a, x, y) => a.slice(x, y), isEmpty: a => a.length === 0 };
const N1_NUM = { toFixed: (n, d) => n.toFixed(d), round: (n, d) => { const p = 10 ** (d || 0); return Math.round(n * p) / p; } };
const N1_BAD = /^(__proto__|constructor|prototype)$/;
function N1_tok(src) {
  const out = [], re = /\s*(?:(\d+(?:\.\d+)?)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(\$?[A-Za-z_]\w*|\$)|(\?\?|\?\.|\|\||&&|===|!==|==|!=|>=|<=|[.[\](),{}:+\-*/<>?!]))/y;
  let i = 0;
  while (i < src.length) {
    if (/^\s*$/.test(src.slice(i))) break;
    re.lastIndex = i; const m = re.exec(src);
    if (!m) throw new SyntaxError('Unexpected "' + src.slice(i).trim()[0] + '"');
    i = re.lastIndex;
    if (m[1]) out.push({ t: 'num', v: +m[1] }); else if (m[2]) out.push({ t: 'str', v: m[2].slice(1, -1).replace(/\\(.)/g, '$1') }); else if (m[3]) out.push({ t: 'id', v: m[3] }); else out.push({ t: 'op', v: m[4] });
  }
  return out;
}
// ctx: { json, nodes: {name: [items]}, input: [items], now: ms }. Returns { v, used: [node names] }.
function N1_evalExpr(src, ctx) {
  const tk = N1_tok(src); let p = 0; const used = [];
  const peek = v => tk[p] && tk[p].t === 'op' && tk[p].v === v, eat = v => { if (!peek(v)) throw new SyntaxError('Expected "' + v + '"'); p++; };
  const nodeRef = name => {
    if (!ctx.nodes[name]) throw new Error('Referenced node doesn\'t exist: "' + name + '"');
    if (!used.includes(name)) used.push(name);
    const its = ctx.nodes[name];
    return { __node: true, item: its[ctx.index || 0] || its[0], first: () => its[0], last: () => its[its.length - 1], all: () => its, isExecuted: true };
  };
  const roots = {
    $json: () => ctx.json, $input: () => ({ __node: true, item: ctx.input[ctx.index || 0], first: () => ctx.input[0], last: () => ctx.input[ctx.input.length - 1], all: () => ctx.input }),
    $now: () => N1_dt(ctx.now), $today: () => N1_dt(Math.floor(ctx.now / 86400000) * 86400000),
    $execution: () => ({ id: '4127', mode: 'manual' }), $workflow: () => ({ id: 'wf_8Kd2', name: 'New lead to Slack', active: false }),
    $itemIndex: () => ctx.index || 0, $: () => nodeRef, true: () => true, false: () => false, null: () => null, undefined: () => undefined
  };
  const readProp = (o, k, opt) => {
    if (o === undefined || o === null) { if (opt) return undefined; throw new TypeError('Cannot read properties of ' + o + ' (reading \'' + k + '\')'); }
    if (N1_BAD.test(String(k))) throw new Error('Access to "' + k + '" is blocked');
    if (k === 'length' && (typeof o === 'string' || Array.isArray(o))) return o.length;
    if (typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k)) return o[k];
    return undefined;
  };
  const callMethod = (o, k, args, opt) => {
    if ((o === undefined || o === null) && opt) return undefined;
    if (o === undefined || o === null) throw new TypeError('Cannot read properties of ' + o + ' (reading \'' + k + '\')');
    const table = typeof o === 'string' ? N1_STR : Array.isArray(o) ? N1_ARR : typeof o === 'number' ? N1_NUM : null;
    if (table && table[k]) return table[k](o, ...args);
    if (typeof o === 'object' && typeof o[k] === 'function' && !N1_BAD.test(k)) return o[k](...args);
    throw new TypeError(k + ' is not a function');
  };
  function primary() {
    const t = tk[p++]; if (!t) throw new SyntaxError('Expression ends too early');
    if (t.t === 'num' || t.t === 'str') return t.v;
    if (t.t === 'op' && t.v === '(') { const v = expr(); eat(')'); return v; }
    if (t.t === 'op' && t.v === '-') return -postfix();
    if (t.t === 'op' && t.v === '!') return !postfix();
    if (t.t === 'op' && t.v === '{') {
      const o = {};
      while (!peek('}')) { const k = tk[p++]; if (!k || (k.t !== 'id' && k.t !== 'str')) throw new SyntaxError('Bad object key'); eat(':'); o[k.v] = expr(); if (peek(',')) p++; }
      p++; return o;
    }
    if (t.t === 'id') {
      if (t.v === '$' && peek('(')) { p++; const name = expr(); eat(')'); return nodeRef(name); }
      if (roots[t.v]) return roots[t.v]();
      throw new ReferenceError(t.v + ' is not defined');
    }
    throw new SyntaxError('Unexpected "' + t.v + '"');
  }
  function args() { const a = []; eat('('); while (!peek(')')) { a.push(expr()); if (peek(',')) p++; else break; } eat(')'); return a; }
  function postfix() {
    let v = primary();
    for (;;) {
      if (peek('.') || peek('?.')) {
        const opt = tk[p].v === '?.'; p++; const k = tk[p++]; if (!k || k.t !== 'id') throw new SyntaxError('Expected a name after "."');
        if (peek('(')) v = callMethod(v, k.v, args(), opt); else v = readProp(v, k.v, opt);
      } else if (peek('[')) { p++; const k = expr(); eat(']'); v = readProp(v, k); }
      else return v;
    }
  }
  function mul() { let v = postfix(); while (peek('*') || peek('/')) { const o = tk[p++].v, r = postfix(); v = o === '*' ? v * r : v / r; } return v; }
  function add() { let v = mul(); while (peek('+') || peek('-')) { const o = tk[p++].v, r = mul(); v = o === '+' ? v + r : v - r; } return v; }
  function cmp() { let v = add(); while (['===', '!==', '==', '!=', '>', '<', '>=', '<='].some(peek)) { const o = tk[p++].v, r = add(); v = { '===': v === r, '!==': v !== r, '==': v == r, '!=': v != r, '>': v > r, '<': v < r, '>=': v >= r, '<=': v <= r }[o]; } return v; }
  function and() { let v = cmp(); while (peek('&&')) { p++; const r = cmp(); v = v && r; } return v; }
  function or() { let v = and(); while (peek('||') || peek('??')) { const o = tk[p++].v, r = and(); v = o === '||' ? (v || r) : (v ?? r); } return v; }
  function expr() { const c = or(); if (peek('?')) { p++; const a = expr(); eat(':'); const b = expr(); return c ? a : b; } return c; }
  const v = expr(); if (p < tk.length) throw new SyntaxError('Unexpected "' + tk[p].v + '"');
  return { v, used };
}
const N1_show = v => v === undefined ? 'undefined' : v && v.__dt ? v.toISO() : v && v.__node ? '[Object: node "' + (v.item ? 'items' : '') + '"]' : typeof v === 'object' ? JSON.stringify(v) : String(v);
// Resolve a whole parameter: plain text with any number of {{ }} parts, like a node field in "Expression" mode.
function N1_param(text, ctx) {
  const used = []; let err = null;
  const parts = []; const re = /\{\{([\s\S]*?)\}\}/g; let last = 0, m, only = null, count = 0;
  while ((m = re.exec(text))) {
    count++; parts.push(text.slice(last, m.index)); last = re.lastIndex;
    try { const r = N1_evalExpr(m[1], ctx); r.used.forEach(u => used.includes(u) || used.push(u)); only = r.v; parts.push(r.v && r.v.__dt ? r.v.toISO() : typeof r.v === 'object' && r.v !== null ? JSON.stringify(r.v) : r.v === undefined || r.v === null ? '' : String(r.v)); }
    catch (e) { err = e; break; }
  }
  parts.push(text.slice(last));
  if (err) return { err, used };
  const whole = count === 1 && text.trim().startsWith('{{') && text.trim().endsWith('}}');
  return { v: whole ? only : parts.join(''), text: parts.join(''), used, whole };
}

/* ---------- Lesson 1: first workflow ---------- */
const N1_trigSub = t => t === 'Schedule Trigger' ? 'every hour' : t === 'Webhook' ? 'POST /signup' : 'runs on click';

const N1_first = {
  id: 'first-workflow', title: 'Your first workflow', mins: 7,
  goal: 'build a trigger → action workflow, test it in the editor, and publish it so it runs on its own.',
  cards: [
    { t: 'read', h: 'Ten minutes every Monday, forever',
      body: 'Every Monday you copy new sign-ups from a sheet into Slack. It takes ten minutes, and you forget it twice a month.\n\n[[n8n]] turns that chore into a [[workflow]]: a [[trigger node]] that starts it, then [[node|nodes]] that each do one job, joined by arrows. Every run is saved as an [[execution]] you can open and inspect.\n\nYou build it on a canvas in the browser. No code is needed for most of it, but code is there when you want it.',
      analogy: 'A workflow is a conveyor belt. The trigger switches the belt on. Each node is a station that does one thing to every box that passes.',
      points: ['Trigger: when to start (a schedule, a webhook call, a new email, a click).', 'Nodes: what to do, one job each.', 'Connections: where the data goes next.'] },
    { t: 'viz', h: 'One execution, node by node', body: 'Step through a Monday run. Watch how many items each node passes on.',
      nodes: {
        trig: { x: 95, y: 130, label: 'Schedule Trigger', w: 150, sub: 'Mon 09:00', kind: 'd' },
        sheet: { x: 300, y: 130, label: 'Google Sheets', w: 140, sub: 'get rows', kind: 'c' },
        filt: { x: 500, y: 130, label: 'Filter', sub: 'this week only', kind: 'b' },
        slack: { x: 700, y: 130, label: 'Slack', sub: 'post message', kind: 'e' }
      },
      edges: [['trig', 'sheet'], ['sheet', 'filt'], ['filt', 'slack']],
      steps: [
        { cap: 'The [[workflow]] is drawn left to right. Saved, it is just JSON: a list of nodes and a map of connections. Nothing runs yet.', do: [['var', 'status', 'idle']] },
        { cap: 'Monday 09:00. The Schedule Trigger fires and starts one [[execution]]. It outputs 1 [[item]]: the time it fired.', do: [['set', 'trig', { state: 'active' }], ['send', 'trig', 'sheet', '1 item'], ['var', 'status', 'running']] },
        { cap: 'Google Sheets returns 40 rows. In n8n each row becomes one item, so 40 items move on.', do: [['set', 'sheet', { state: 'ok', sub: '40 items out' }], ['send', 'sheet', 'filt', '40 items']] },
        { cap: 'Filter keeps the 6 rows from this week. Slack then runs **once per item**: 6 messages. Most nodes loop over items for you.', do: [['set', 'filt', { state: 'ok', sub: '6 items out' }], ['send', 'filt', 'slack', '6 items'], ['set', 'slack', { state: 'ok', sub: '6 messages' }]] },
        { cap: 'The execution is saved with every node\'s input and output. Open it from the Executions list to debug a bad run.', do: [['add', 'exec', { x: 400, y: 300, shape: 'db', w: 140, label: 'Executions', sub: '#4127 Success', kind: 'n', state: 'ok' }], ['var', 'status', 'success']] },
        { cap: 'Next week nobody signs up. Filter outputs 0 items, so Slack does not run at all. The execution still ends as Success.', do: [['set', 'filt', { sub: '0 items out' }], ['set', 'slack', { state: 'off', sub: 'did not run' }], ['set', 'exec', { sub: '#4128 Success' }]] }
      ],
      predict: { at: 3, q: 'Filter keeps 6 of the 40 rows. How many Slack messages get posted?', options: ['6, one per item', '1, with all 6 rows inside', '40, one per row from the sheet', 'None until you add a loop node'], answer: 0, why: 'Nodes run once per incoming item by default. 6 items in means 6 messages. To send one message you first combine the items (the Aggregate node).' } },
    { t: 'quiz', q: 'It is Friday. Your workflow starts with a Schedule Trigger set to Monday 09:00. You click **Execute workflow** in the editor. What happens?',
      options: ['It runs right now, once, as a test execution', 'Nothing until Monday 09:00', 'It publishes the workflow so it runs every Monday', 'It fails because the schedule is not due'], answer: 0,
      why: 'Execute workflow always runs the workflow immediately, from the editor, so you can test it. The schedule only matters once the workflow is published.',
      whyNot: { 1: 'The schedule only fires for the published version. The button runs it now.', 2: 'Testing and publishing are separate. Only Publish makes it live.', 3: 'A manual test ignores the schedule time. The trigger just outputs one item.' } },
    { t: 'cmds', list: ['get.n8n.io', 'docker volume create', 'docker run', 'Schedule Trigger'] },
    { t: 'play', kind: 'controls', h: 'Try it: test, then publish',
      body: 'A simulated editor. The clock starts at 09:00. **Execute workflow** tests now; **Publish** makes the draft live; **Wait 1 hour** moves the clock.',
      size: [800, 330],
      init: () => ({ v: { trigger: 'Schedule Trigger' }, pub: null, tests: 0, prod: 0, clock: 9, draftRun: false, msg: 'Nothing has run yet.', manualTry: false }),
      controls: [
        { id: 'trigger', type: 'select', label: 'Trigger (draft)', options: ['Schedule Trigger', 'Manual Trigger', 'Webhook'] },
        { id: 'run', type: 'button', label: 'Execute workflow', run(s, io) { s.tests++; s.msg = 'Test run #' + s.tests + ' ran now, from the editor.'; io.send('trig', 'http', '1 item'); io.send('http', 'slack', '3 items'); } },
        { id: 'publish', type: 'button', label: 'Publish', run(s) {
          if (s.v.trigger === 'Manual Trigger') { s.manualTry = true; s.msg = 'Cannot publish: a Manual Trigger only runs on click.'; return; }
          s.pub = s.v.trigger; s.msg = 'Published. The live version uses ' + s.pub + '.'; } },
        { id: 'hour', type: 'button', label: 'Wait 1 hour', run(s, io) {
          s.clock++;
          if (s.pub === 'Schedule Trigger') { s.prod++; if (s.v.trigger !== s.pub) s.draftRun = true; s.msg = s.clock + ':00 the live schedule ran (production #' + s.prod + ').'; io.send('trig', 'http', '1 item'); io.send('http', 'slack', '3 items'); }
          else if (s.pub === 'Webhook') s.msg = s.clock + ':00 nothing ran: no app called the webhook.';
          else s.msg = s.clock + ':00 nothing ran: nothing is published.'; } }
      ],
      update(s) { if (s.pub && s.v.trigger !== s.pub) s.msg = 'Draft changed. The live version still uses ' + s.pub + '.'; },
      readout: s => [['Clock', N1_pad(s.clock) + ':00'], ['Live version', s.pub || 'not published'], ['Executions', 'test ' + s.tests + ' · production ' + s.prod], ['Last event', s.msg]],
      view: s => ({
        nodes: {
          trig: { x: 110, y: 90, label: s.v.trigger, w: 160, sub: N1_trigSub(s.v.trigger), kind: 'd', state: s.v.trigger === 'Manual Trigger' && s.manualTry ? 'warn' : undefined },
          http: { x: 360, y: 90, label: 'HTTP Request', w: 140, sub: 'GET /signups', kind: 'c' },
          slack: { x: 610, y: 90, label: 'Slack', w: 140, sub: 'post message', kind: 'e', state: s.tests + s.prod ? 'ok' : undefined },
          draft: { x: 110, y: 250, shape: 'pill', w: 170, label: 'Draft', sub: s.v.trigger, kind: 'n' },
          live: { x: 360, y: 250, shape: 'pill', w: 170, label: s.pub ? 'Live' : 'Not published', sub: s.pub || 'no triggers run', kind: s.pub ? 'c' : 'n', state: s.pub ? 'ok' : 'off' },
          execs: { x: 610, y: 250, shape: 'db', w: 160, label: 'Executions', sub: 'test ' + s.tests + ' · prod ' + s.prod, kind: 'n', state: s.prod ? 'ok' : undefined }
        },
        edges: [['trig', 'http'], ['http', 'slack'], ['draft', 'live', s.pub && s.pub !== s.v.trigger ? { label: 'differs', tone: 'warn', dash: true } : { dash: true }]]
      }),
      goals: [
        { text: 'Run a test execution from the editor', check: s => s.tests >= 1, solve: ['run'] },
        { text: 'Publish, then wait an hour so the schedule runs a production execution', check: s => s.prod >= 1, solve: ['publish', 'hour'] },
        { text: 'Change the draft trigger to Webhook and wait again: the live version still runs', check: s => s.draftRun, solve: [{ trigger: 'Webhook' }, 'hour'] }
      ],
      hints: ['Production runs only happen after Publish. Testing does not count.', 'Publish with the Schedule Trigger selected, then press Wait 1 hour.', 'Edits only touch the draft. Pick Webhook, then Wait 1 hour, and watch which version runs.'],
      done: 'That is n8n since 2.0: edits autosave to a draft, and only Publish changes what runs live. Try publishing a Manual Trigger too, and read why it refuses.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** editing a live workflow and thinking your change is live. Since n8n 2.0 your edits only change the [[draft]]. The old version keeps running until you [[publish]] again.\n\n**Best practice:** build with **Execute workflow** and [[pinned data]], so tests do not hit real services each time. Then Publish, and check the Executions list for the first production run.',
      code: '{\n  "name": "Signups to Slack",\n  "nodes": [\n    { "name": "Schedule Trigger", "type": "n8n-nodes-base.scheduleTrigger",\n      "parameters": { "rule": { "interval": [{ "field": "weeks", "triggerAtDay": [1], "triggerAtHour": 9 }] } } },\n    { "name": "Slack", "type": "n8n-nodes-base.slack", "parameters": { "text": "={{ $json.name }} signed up" } }\n  ],\n  "connections": { "Schedule Trigger": { "main": [[{ "node": "Slack", "type": "main", "index": 0 }]] } }\n}', lang: 'JSON' },
    { t: 'quiz', kind: 'order', q: 'Put the steps for shipping a new workflow in order.',
      items: ['Add a trigger node', 'Add action nodes and connect them', 'Click Execute workflow to test', 'Check each node\'s output, then pin good test data', 'Publish the workflow', 'Watch the Executions list for production runs'],
      why: 'Trigger first, then the nodes. Test and inspect before you go live. After Publish, the Executions list tells you whether real runs succeed.' },
    { t: 'check', h: 'Make it real: run n8n on your machine',
      body: 'Start n8n locally (Docker or Node 22+), then build the Monday workflow for real.',
      code: 'docker volume create n8n_data\ndocker run -it --rm --name n8n -p 5678:5678 \\\n  -e GENERIC_TIMEZONE=Europe/Berlin -e TZ=Europe/Berlin \\\n  -v n8n_data:/home/node/.n8n \\\n  docker.n8n.io/n8nio/n8n\n\n# or the official installer (writes ./n8n/compose.yml and .env):\ncurl -fsSL https://get.n8n.io | sh', lang: 'bash',
      items: ['n8n opens at http://localhost:5678 and you created the owner account', 'A Schedule Trigger → any action node workflow runs with Execute workflow', 'You opened a node and saw its input and output items', 'You published it and saw a production run in Executions'] },
    { t: 'recap', points: ['A [[workflow]] is a trigger plus nodes, saved as JSON.', 'Each run is an [[execution]], saved with every node\'s data.', 'Most nodes run once per [[item]]. 0 items in means the node does not run.', 'Execute workflow tests now. Publish makes the draft live.'],
      cheat: [['Execute workflow', 'run once now, from the editor'], ['Publish / Unpublish', 'make the draft live / stop triggers'], ['Pin data', 'freeze a node\'s output for testing'], ['docker run … n8nio/n8n', 'start n8n locally on :5678 (Docker is the supported way)']] }
  ]
};

/* ---------- Lesson 2: items ---------- */
const N1_ORDERS = [{ id: 101, total: 40, status: 'paid' }, { id: 102, total: 15, status: 'refunded' }, { id: 103, total: 99, status: 'paid' }, { id: 104, total: 62.5, status: 'paid' }];
const N1_IN = () => [{ json: { shop: 'acme-store', orders: N1_ORDERS.map(o => Object.assign({}, o)) } }];
// Run the learner's Code node on fresh input and normalise the result the way n8n does.
function N1_runCode(s) {
  if (!s.api || typeof s.api.codeNode !== 'function') return { err: s.err || 'Press Run' };
  let r; try { r = s.api.codeNode(N1_IN()); } catch (e) { return { err: e.name + ': ' + e.message }; }
  if (!Array.isArray(r)) return { err: 'Code doesn\'t return items properly: return an array' };
  const items = [];
  for (const it of r) {
    if (!it || typeof it !== 'object' || Array.isArray(it)) return { err: 'Each item must be an object, got ' + JSON.stringify(it) };
    items.push(it.json && typeof it.json === 'object' ? it : { json: it, wrapped: true });
  }
  return { items };
}
const N1_S1 = 'const $input = { all: () => [{ json: { shop: "acme-store", orders: [\n  { id: 101, total: 40, status: "paid" }, { id: 102, total: 15, status: "refunded" },\n  { id: 103, total: 99, status: "paid" }, { id: 104, total: 62.5, status: "paid" } ] } }] };\n\nfunction codeNode(items) {\n  const orders = items[0].json.orders;\n  return orders.map(o => ({ json: o }));\n}\n\nconsole.log(JSON.stringify(codeNode($input.all())));';
const N1_S2 = N1_S1.replace('return orders.map(o => ({ json: o }));', 'return orders.filter(o => o.status === "paid").map(o => ({ json: o }));');
const N1_S3 = N1_S1.replace('return orders.map(o => ({ json: o }));', 'const paid = orders.filter(o => o.status === "paid");\n  const revenue = paid.reduce((sum, o) => sum + o.total, 0);\n  return [{ json: { paidCount: paid.length, revenue } }];');

const N1_items = {
  id: 'items', title: 'Items: how data flows', mins: 7, needs: 'first-workflow',
  goal: 'read and reshape the list of items that every node receives and returns.',
  cards: [
    { t: 'read', h: 'Why did my node run only once?',
      body: 'Your HTTP Request gets one JSON reply with 50 users inside. You add a Slack node after it, expecting 50 messages. You get one.\n\nThe reason is the [[item]]. Every node receives a **list of items** and returns a list of items. One HTTP reply is one item, however big its array is.\n\nEach item is `{ json: {…} }`, with an optional `binary` key for files ([[binary data]]). Learn this shape and most n8n puzzles go away.',
      code: '[\n  { "json": { "id": 101, "total": 40 } },\n  { "json": { "id": 102, "total": 15 } },\n  { "json": { "name": "invoice.pdf" },\n    "binary": { "data": { "mimeType": "application/pdf", "fileName": "invoice.pdf" } } }\n]', lang: 'JSON' },
    { t: 'viz', h: 'Turning one item into many, and back', body: 'One API reply holds three users in an array. Watch the item count change.',
      nodes: {
        http: { x: 95, y: 120, label: 'HTTP Request', w: 140, sub: '1 item out', kind: 'c' },
        split: { x: 300, y: 120, label: 'Split Out', sub: 'field: users', kind: 'b' },
        set: { x: 500, y: 120, label: 'Edit Fields', w: 130, sub: 'name, email', kind: 'b' },
        agg: { x: 700, y: 120, label: 'Aggregate', sub: 'field: name', kind: 'b', state: 'off' }
      },
      edges: [['http', 'split'], ['split', 'set'], ['set', 'agg']],
      steps: [
        { cap: 'The API answers with one JSON body: `{ "users": [3 users] }`. That is **1 item**, so a node after it runs once.', do: [['set', 'http', { state: 'ok' }], ['var', 'items', 1]] },
        { cap: 'Split Out takes the `users` array and makes one item per element. 1 item in, 3 items out.', do: [['send', 'http', 'split', '1 item'], ['set', 'split', { state: 'ok', sub: '3 items out' }], ['var', 'items', 3]] },
        { cap: 'Edit Fields runs once per item. It keeps only `name` and `email` on each of the 3 items.', do: [['send', 'split', 'set', '3 items'], ['set', 'set', { state: 'ok', sub: '3 items out' }]] },
        { cap: 'Aggregate does the opposite of Split Out. It collects a field from every item into one list on **one** item.', do: [['send', 'set', 'agg', '3 items'], ['set', 'agg', { state: 'ok', sub: '1 item out' }], ['var', 'items', 1]] },
        { cap: 'Files ride next to the JSON, under `binary`. A PDF attachment is `binary.data`, not a field inside `json`.', do: [['add', 'bin', { x: 400, y: 290, w: 300, label: 'item: { json, binary }', sub: 'binary.data = invoice.pdf', kind: 'd' }], ['focus', 'bin']] }
      ],
      predict: { at: 3, q: 'Edit Fields outputs 3 items. Aggregate collects the `name` field. How many items leave Aggregate?', options: ['1 item, with a list of 3 names', '3 items, each with one name', '0 items, the names are dropped', '6 items, names and emails'], answer: 0, why: 'Aggregate is the reverse of Split Out. Many items go in, one item comes out, holding the collected values. That is how you post one Slack message instead of three.' } },
    { t: 'quiz', q: 'Which value is a correct return from a Code node?',
      options: ['`[{ json: { id: 1 } }, { json: { id: 2 } }]`', '`{ json: [{ id: 1 }, { id: 2 }] }`', '`[1, 2]`', '`"id: 1, id: 2"`'], answer: 0,
      why: 'n8n expects a list of items, and each item has a `json` object. (n8n wraps plain objects in `json` for you, but it still needs an array of objects.)',
      whyNot: { 1: 'That is one object, not a list, and its `json` is an array. `json` must be an object.', 2: 'Numbers are not items. Each element must be an object, like `{ json: { id: 1 } }`.', 3: 'A string is not a list of items. Other nodes could not read fields from it.' } },
    { t: 'cmds', list: ['Split Out', 'Aggregate', 'Edit Fields (Set)', 'Filter', '$input'] },
    { t: 'play', kind: 'code', h: 'Try it: write a Code node',
      body: 'The shop sends **1 item** holding 4 orders. Write `codeNode(items)` and return a list of items. Press Run to see the output panel.',
      size: [800, 330],
      starter: [
        '// n8n gives you $input. Here is a stand-in with the same data.',
        'const $input = { all: () => [{ json: { shop: "acme-store", orders: [',
        '  { id: 101, total: 40, status: "paid" }, { id: 102, total: 15, status: "refunded" },',
        '  { id: 103, total: 99, status: "paid" }, { id: 104, total: 62.5, status: "paid" } ] } }] };',
        '',
        '// Code node, mode: Run Once for All Items',
        'function codeNode(items) {',
        '  return items; // still 1 item. Reshape it!',
        '}',
        '',
        'console.log(JSON.stringify(codeNode($input.all())));'
      ].join('\n'),
      expose: ['codeNode'],
      view: s => {
        const r = N1_runCode(s);
        const nodes = {
          src: { x: 100, y: 165, label: 'Shopify', sub: '1 item · 4 orders', w: 140, kind: 'c' },
          code: { x: 330, y: 165, label: 'Code', w: 140, sub: r.err ? 'error' : r.items.length + ' item' + (r.items.length === 1 ? '' : 's') + ' out', kind: 'b', state: r.err ? (s.api ? 'bad' : undefined) : 'ok' }
        };
        const edges = [['src', 'code']];
        if (r.err) nodes.out0 = { x: 620, y: 165, w: 280, label: 'Output', sub: String(r.err).slice(0, 40), kind: 'n', state: s.api ? 'bad' : 'off' };
        else r.items.slice(0, 4).forEach((it, i) => {
          const j = it.json, txt = j.orders ? 'orders: [4]' : Object.keys(j).slice(0, 3).map(k => k + ': ' + JSON.stringify(j[k])).join(', ');
          nodes['out' + i] = { x: 620, y: 45 + i * 80, w: 280, h: 46, label: 'item ' + i + (it.wrapped ? ' (auto-wrapped)' : ''), sub: txt.slice(0, 40), kind: 'n', state: 'ok' };
          edges.push(['code', 'out' + i]);
        });
        return { nodes, edges, vars: { 'items out': r.err ? '–' : r.items.length } };
      },
      goals: [
        { text: 'Split the orders: return 4 items, one per order', check: s => { const r = N1_runCode(s); return !!r.items && r.items.length === 4 && r.items.every(i => typeof i.json.id === 'number'); }, solve: [N1_S1] },
        { text: 'Keep only paid orders: 3 items out', check: s => { const r = N1_runCode(s); return !!r.items && r.items.length === 3 && r.items.every(i => i.json.status === 'paid'); }, solve: [N1_S2] },
        { text: 'Summarise: return 1 item with `paidCount: 3` and `revenue: 201.5`', check: s => { const r = N1_runCode(s); return !!r.items && r.items.length === 1 && r.items[0].json.paidCount === 3 && r.items[0].json.revenue === 201.5; }, solve: [N1_S3] }
      ],
      hints: ['The orders live at `items[0].json.orders`.', 'Map each order to an item: `orders.map(o => ({ json: o }))`. Add `.filter(o => o.status === "paid")` first for goal 2.', 'For the summary, return a list with one item: `[{ json: { paidCount, revenue } }]`. Sum with `reduce`.'],
      done: 'In real workflows, built-in nodes do these three jobs: Split Out, Filter and Aggregate (or Summarize). Use Code when no node fits.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** putting an HTTP Request after a node that outputs 500 items, then wondering why the API got 500 calls.\n\n**Best practice:** read the item count on every node\'s output panel before you add the next node. If a node must run only once, open its **Settings** and turn on **Execute Once**: it then uses only the first item. To combine items into one, use Aggregate.',
      points: ['1 → many: Split Out', 'many → 1: Aggregate, Summarize', 'fewer: Filter, Limit, Remove Duplicates', 'same count, new shape: Edit Fields (Set)'] },
    { t: 'quiz', kind: 'multi', q: 'Which nodes usually **change the number of items** that pass through?',
      options: ['Split Out', 'Aggregate', 'Filter', 'Edit Fields (Set)'], answer: [0, 1, 2],
      why: 'Split Out makes more items, Aggregate makes one, Filter drops some. Edit Fields changes the fields on each item but keeps the count.',
      whyNot: { 3: 'Edit Fields reshapes every item but returns the same number it received.' } },
    { t: 'recap', points: ['Nodes pass a **list of items**; each item is `{ json, binary? }`.', 'One API reply is one item until you split it.', 'Most nodes run once per item. Execute Once runs a node a single time.', 'Split Out, Aggregate and Filter change the item count.'],
      cheat: [['[{ json: {…} }]', 'what every node returns'], ['Split Out', '1 item with an array → many items'], ['Aggregate', 'many items → 1 item with lists'], ['Settings → Execute Once', 'run the node for the first item only']] }
  ]
};

/* ---------- Lesson 3: expressions ---------- */
const N1_CTX = () => {
  const webhook = [{ json: { headers: { host: 'localhost:5678', 'content-type': 'application/json' }, params: {}, query: { source: 'landing' }, body: { name: 'ada lovelace', email: '  ADA@Acme.io ', plan: null, signedUpAt: '2026-12-14T09:30:00.000Z' } } }];
  const http = [{ json: { domain: 'acme.io', company: { name: 'Acme', employees: 120, industry: 'Robotics' } } }];
  return { json: http[0].json, input: http, nodes: { 'Webhook': webhook, 'HTTP Request': http }, now: Date.UTC(2026, 11, 18, 10, 0, 0), index: 0 };
};
const N1_DATA = 'Current node: Slack. It can read:\n\n$json  (input from "HTTP Request")\n' + JSON.stringify({ domain: 'acme.io', company: { name: 'Acme', employees: 120, industry: 'Robotics' } }, null, 2) +
  '\n\n$(\'Webhook\').item.json\n' + JSON.stringify({ headers: { host: 'localhost:5678' }, query: { source: 'landing' }, body: { name: 'ada lovelace', email: '  ADA@Acme.io ', plan: null, signedUpAt: '2026-12-14T09:30:00.000Z' } }, null, 2) + '\n\n$now  = 2026-12-18T10:00:00 (UTC)';
function N1_try(m, s, io) {
  const text = m[1].trim(), wrapped = /\{\{/.test(text) ? text : '{{ ' + text + ' }}';
  const r = N1_param(wrapped, N1_CTX());
  s.used = r.used || [];
  if (r.err) { s.last = 'error'; return { err: 'ERROR: ' + r.err.message + (/undefined/.test(r.err.message) ? '\nHint: $json is the input of THIS node. Earlier nodes need $(\'Node name\').' : '') }; }
  const shown = r.whole ? N1_show(r.v) : r.text;
  s.last = shown; s.results.push({ src: wrapped, v: r.whole ? r.v : r.text, used: r.used });
  if (r.used.includes('Webhook')) io.send('wh', 'slack', 'item link');
  return '→ ' + shown + (r.whole && r.v === undefined ? '   (no such field on this item)' : '');
}
const N1_has = (s, f) => s.results.some(f);

const N1_expr = {
  id: 'expressions', title: 'Expressions: {{ }} everywhere', mins: 8, needs: 'items',
  goal: 'write expressions that read the current item, earlier nodes and dates.',
  cards: [
    { t: 'read', h: '"New lead: Ada from Acme", not a fixed string',
      body: 'Your Slack message should name the person and the company. Those values change with every run, so a fixed text box will not do.\n\nIn any node field you can switch to an [[expression]]: JavaScript inside `{{ }}`. n8n works it out separately for each item. `$json` is the current item. `$(\'Node name\')` reaches back to any earlier node.\n\nDates use [[Luxon]]: `{{ $now.toFormat(\'yyyy-LL-dd\') }}`.',
      code: 'New lead: {{ $(\'Webhook\').item.json.body.name }} from {{ $json.company.name }}\nSigned up: {{ $(\'Webhook\').item.json.body.signedUpAt.toDateTime().toFormat(\'cccc\') }}\nPlan: {{ $(\'Webhook\').item.json.body.plan ?? \'free\' }}', lang: 'n8n expression' },
    { t: 'viz', h: '$json means "my input", not "the trigger"', body: 'Three nodes. Slack needs the name from the Webhook, two steps back.',
      nodes: {
        wh: { x: 110, y: 120, label: 'Webhook', w: 140, sub: 'body.name, email', kind: 'd' },
        http: { x: 390, y: 120, label: 'HTTP Request', w: 150, sub: 'enrich company', kind: 'c' },
        slack: { x: 670, y: 120, label: 'Slack', w: 140, sub: 'text: ?', kind: 'e' }
      },
      edges: [['wh', 'http'], ['http', 'slack']],
      steps: [
        { cap: 'The Webhook outputs the form data. Its fields sit under `body`: `{ body: { name: "ada lovelace" } }`.', do: [['set', 'wh', { state: 'ok' }], ['var', '$json in HTTP', 'Webhook output']] },
        { cap: 'HTTP Request looks up the company. Its output is **only** the API reply: `{ domain, company }`. The form data is not in it.', do: [['send', 'wh', 'http'], ['set', 'http', { state: 'ok', sub: 'domain, company' }]] },
        { cap: 'In Slack, `$json` is the HTTP Request output, because that is this node\'s input. We try `{{ $json.body.name }}`.', do: [['send', 'http', 'slack'], ['var', '$json in Slack', 'HTTP output'], ['focus', 'http', 'slack']] },
        { cap: 'It fails. This item has no `body`, so reading `.name` of undefined is an expression error. The name sits on the Webhook item.', do: [['set', 'slack', { state: 'bad', sub: 'expression error' }], ['note', 'slack', 'reading \'name\' of undefined']] },
        { cap: 'Use `$(\'Webhook\').item.json.body.name`. [[item linking|Item linking]] finds the Webhook item this one came from.', do: [['link', 'slack', 'wh', { label: '.item', bend: 70, dash: true, tone: 'acc' }], ['set', 'slack', { state: 'ok', sub: 'text: ada lovelace' }]] },
        { cap: 'Rename a node and n8n updates the `$(\'…\')` references for you. Mix both sources freely in one text field.', do: [['set', 'slack', { sub: 'Ada from Acme' }]] }
      ],
      predict: { at: 3, q: 'In the Slack node, what does `{{ $json.body.name }}` give?', options: ['An error: this item has no `body`', '"ada lovelace", from the Webhook', 'An empty string, and the run carries on', '"Acme", the company name'], answer: 0, why: '`$json` is the current node\'s input: the HTTP Request output. It has `domain` and `company`, no `body`. So `$json.body` is undefined, and `.name` of undefined throws. Use `$json.body?.name` if a field may be missing.' } },
    { t: 'quiz', kind: 'fill', q: 'A form POSTs `{"email":"a@b.io"}` to a Webhook node. Complete the expression in the very next node:',
      pre: '{{ $json.', post: '.email }}', answer: ['body'], placeholder: 'field',
      why: 'The Webhook node outputs the whole HTTP request: `headers`, `params`, `query` and `body`. The posted JSON lives under `body`.' },
    { t: 'cmds', list: ['{{ }}', '$json', '$()', '$now', '.toTitleCase()', '??', '$execution', 'data'] },
    { t: 'play', kind: 'terminal', h: 'Try it: the expression tester',
      body: 'You are editing the **Slack** node. Type an expression and see what n8n would resolve. Type `data` to see what it can read.',
      size: [800, 230], prompt: 'expr›',
      welcome: 'Expression editor for node "Slack". Type data to see the available items.',
      init: () => ({ results: [], used: [], last: '' }),
      cmds: [
        { re: /^data$/i, help: 'data', desc: 'show the items this node can read', run: () => N1_DATA },
        { re: /^([\s\S]*\{\{[\s\S]*\}\}[\s\S]*)$/, help: '{{ $json.company.name }}', desc: 'resolve an expression, or text with expressions in it', run: N1_try },
        { re: /^(\$[\s\S]*)$/, help: '$json.domain', desc: 'resolve a bare expression', run: N1_try }
      ],
      try: ['{{ $json.company.name }}', '{{ $json.body.name }}', '{{ $(\'Webhook\').item.json.body.name.toTitleCase() }}', '{{ $(\'Webhook\').item.json.body.email.trim().toLowerCase() }}', '{{ $(\'Webhook\').item.json.body.signedUpAt.toDateTime().toFormat(\'cccc d LLL\') }}', '{{ $now.minus({ days: 7 }).toFormat(\'yyyy-LL-dd\') }}'],
      view: s => ({
        nodes: {
          wh: { x: 110, y: 80, label: 'Webhook', w: 140, sub: 'body: name, email…', kind: 'd', state: s.used.includes('Webhook') ? 'active' : undefined },
          http: { x: 390, y: 80, label: 'HTTP Request', w: 150, sub: 'domain, company', kind: 'c', state: s.used.includes('HTTP Request') ? 'active' : undefined },
          slack: { x: 670, y: 80, label: 'Slack', w: 140, sub: 'editing text', kind: 'e', state: s.last === 'error' ? 'bad' : s.results.length ? 'ok' : undefined },
          res: { x: 400, y: 185, w: 620, h: 44, label: 'Result', sub: s.last ? String(s.last).slice(0, 80) : 'type an expression', kind: 'n', state: s.last === 'error' ? 'bad' : undefined }
        },
        edges: [['wh', 'http'], ['http', 'slack', '$json']]
      }),
      goals: [
        { text: 'Show the lead\'s name from the Webhook node, in title case: `Ada Lovelace`', check: s => N1_has(s, r => r.v === 'Ada Lovelace' && r.used.includes('Webhook')), solve: ['{{ $(\'Webhook\').item.json.body.name.toTitleCase() }}'] },
        { text: 'Build the whole message: `New lead: Ada Lovelace from Acme`', check: s => N1_has(s, r => r.v === 'New lead: Ada Lovelace from Acme'), solve: ['New lead: {{ $(\'Webhook\').item.json.body.name.toTitleCase() }} from {{ $json.company.name }}'] },
        { text: 'The `plan` field is null. Show `free` instead', check: s => N1_has(s, r => r.v === 'free' && /plan/.test(r.src)), solve: ['{{ $(\'Webhook\').item.json.body.plan ?? \'free\' }}'] }
      ],
      hints: ['`$json` here is the HTTP Request output. Reach the Webhook with `$(\'Webhook\').item.json`.', 'Text and expressions mix: `New lead: {{ … }} from {{ … }}`. Strings have `.toTitleCase()`.', 'For a fallback, use `??`: `{{ $(\'Webhook\').item.json.body.plan ?? \'free\' }}`.'],
      done: 'Those are the expressions you will write most: reach back to a node, clean a string, format a date, add a fallback.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `.first()` inside a loop. `$(\'Webhook\').first()` always returns the first item, so all 5 messages get the first lead\'s name.\n\n**Best practice:** use `.item` to get the item linked to the current one. Use `.first()`, `.last()` or `.all()` only on purpose. Inside the Code node, prefer `$input.all()` and plain JavaScript.',
      points: ['`$json.field`: current item', '`$(\'Node\').item.json`: the linked item in an earlier node', '`$(\'Node\').all()`: every item of that node', '`$now`, `$today`: Luxon dates', '`$execution.id`, `$workflow.name`: run metadata'] },
    { t: 'quiz', q: 'A workflow handles 5 leads. Slack uses `{{ $(\'Webhook\').first().json.body.name }}`. What gets posted?',
      options: ['5 messages, all with the first lead\'s name', '5 messages, each with its own lead\'s name', '1 message with all 5 names', 'An error, because first() is not allowed here'], answer: 0,
      why: '`.first()` ignores which item is running. It always returns item 0. `.item` follows the link to the matching item.',
      whyNot: { 1: 'That is what `.item` does. `.first()` always returns item 0.', 2: 'Slack still runs once per item. Combining needs an Aggregate node.', 3: '`.first()` is allowed anywhere. It just gives the same item every time.' } },
    { t: 'recap', points: ['`{{ }}` makes any field an [[expression]], worked out per item.', '`$json` is this node\'s input. Use `$(\'Node\').item.json` for earlier nodes.', 'n8n adds helpers: `.toTitleCase()`, `.extractDomain()`, `.toDateTime()`.', '`??` gives a default when a field is null or missing.'],
      cheat: [['{{ $json.email }}', 'a field of the current item'], ['{{ $(\'Webhook\').item.json.body.name }}', 'linked item from an earlier node'], ['{{ $now.toFormat(\'yyyy-LL-dd\') }}', 'today as 2026-12-18'], ['{{ $json.plan ?? \'free\' }}', 'fallback for null or missing']] }
  ]
};

const N1 = { title: 'Workflows, items and expressions', desc: 'Stage 1. Build and publish a workflow, learn the item list every node passes on, and write {{ }} expressions.', lessons: [N1_first, N1_items, N1_expr] };
