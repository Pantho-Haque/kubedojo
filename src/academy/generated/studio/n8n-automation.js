/* eslint-disable */
// Generated from content/academy/n8n-automation/ (glossary.js, n1.js, n2.js, n3.js, n4.js, commands.js, course.js) by scripts/build-academy.mjs. Do not edit.
// Shared glossary for every n8n lesson file. Link terms in text with [[term]] or [[term|shown text]].
const GLOSSARY = {
  'n8n': 'An open-source (fair-code) workflow automation tool. You draw workflows on a canvas in the browser, and the n8n server runs them. You can self-host it or use n8n Cloud.',
  'workflow': 'A saved graph of nodes and the connections between them. Under the hood it is one JSON document: a list of nodes plus a connections map.',
  'node': 'One step in a workflow, such as "HTTP Request", "IF" or "Slack". It receives a list of items, does one job and outputs a list of items.',
  'trigger node': 'The node that starts a workflow: a schedule, a webhook call, a new email, a chat message or a manual click. Every workflow that runs on its own needs one.',
  'execution': 'One run of a workflow, from trigger to last node. n8n saves each one with every node\'s input and output, so you can open it later and debug.',
  'item': 'One record flowing between nodes, shaped `{ json: {…}, binary?: {…} }`. Nodes receive and return a list of items, and most nodes run once per item.',
  'binary data': 'Files (PDFs, images, CSVs) attached to an item under its `binary` key, next to `json`. Each file has a property name, often `data`.',
  'expression': 'JavaScript inside `{{ }}` in any node parameter. n8n works it out for each item, for example `{{ $json.email }}`.',
  'item linking': 'n8n remembers which input item produced each output item. That is how `$(\'Node\').item` finds the matching item in an earlier node.',
  'Luxon': 'The date library n8n uses. `$now` and `$today` are Luxon DateTime objects, so you can call `.toFormat(\'yyyy-LL-dd\')` or `.minus({ days: 7 })`.',
  'credential': 'A saved login (API key, OAuth token, password) that nodes use. n8n stores it encrypted with the instance\'s encryption key, never in the workflow JSON.',
  'publish': 'Since n8n 2.0, Publish makes the current draft the live version that triggers run. Saving only updates the draft. Unpublish stops the triggers.',
  'draft': 'The version of a workflow you are editing. It does not run on triggers until you publish it. The live version keeps running meanwhile.',
  'pinned data': 'Sample output you freeze on a node while building. Later test runs reuse it instead of calling the real service again.',
  'webhook': 'A URL that another app calls (usually with POST) to tell you something happened. In n8n, the Webhook trigger node gives you that URL.',
  'test URL': 'The Webhook node URL with `/webhook-test/`. It works only after you click Listen or Execute in the editor, for a single call. The data shows up on the canvas.',
  'production URL': 'The Webhook node URL with `/webhook/`. It works only while the workflow is published, and each call starts a saved production execution.',
  'Respond to Webhook': 'A node that sends the HTTP reply to the webhook caller, with the status code, headers and body you choose. The Webhook node must be set to respond "Using Respond to Webhook node".',
  'idempotency': 'Running the same request twice has the same effect as once. Webhook senders retry, so your workflow should spot duplicates, for example by event id.',
  'IF node': 'A node with two outputs, true and false. Each item goes down one of them, depending on your conditions.',
  'Switch node': 'A node with many outputs. Each rule sends matching items to its own output, like a `switch` statement.',
  'Merge node': 'A node that joins two inputs: append them, combine them by a matching field, by position or with SQL, or pick one branch.',
  'Loop Over Items': 'A node (formerly Split in Batches) that hands out items in batches. Its "loop" output runs the next nodes per batch, and its "done" output fires once at the end.',
  'Wait node': 'A node that pauses an execution for a while, until a set time, or until a webhook or form is called. Long waits are saved to the database, not kept in memory.',
  'rate limit': {
    def: 'The most requests an API accepts in a time window, for example 10 per second. Go over it and you get HTTP 429 Too Many Requests.',
    deep: {
      intuition: 'Two numbers matter, not one. The **average rate** is how many requests you send per second over the whole run. The **burst** is how many land inside any one window.\n\nA plan can look safe on average and still fail, because each batch fires all of its requests at once.',
      formula: ['\\text{avg rate} = \\frac{b}{w + t}', '\\text{burst} = b \\quad \\text{(must be } \\le L\\text{)}'],
      symbols: [['b', 'batch size: requests sent together'], ['w', 'wait between batches, in seconds'], ['t', 'time one batch takes, in seconds'], ['L', 'the API limit per second']],
      example: { given: '200 contacts. The API allows \\(L = 10\\) per second. You pick \\(b = 10\\), \\(w = 1\\) s, and a batch takes \\(t = 0.3\\) s.',
        steps: ['Burst: \\(b = 10 \\le 10\\), so no single window goes over the limit.', 'Average rate: \\(\\frac{10}{1 + 0.3} \\approx 7.7\\) requests per second.', 'Batches: \\(200 / 10 = 20\\). Total time: \\(20 \\times 1.3 = 26\\) s.'],
        result: 'Zero 429s in about 26 seconds. With \\(b = 50, w = 5\\) the average is the same, but each burst of 50 breaks the limit.' },
      pitfalls: ['Raising the wait does not fix a burst that is too big. Make the batch smaller.', 'Some APIs count per minute or per day as well. Check every window they publish.'] }
  },
  'Retry On Fail': 'A setting on every node. When the node errors, n8n tries again up to Max Tries times (default 3), waiting Wait Between Tries ms (default 1,000) in between.',
  'error output': 'With On Error set to "Continue (using error output)", a node gets a second output. Items that failed go there, so you can handle them, and the rest carry on.',
  'error workflow': 'A separate workflow that starts with the Error Trigger node. You set it in a workflow\'s settings, and it runs when an execution of that workflow fails.',
  'Code node': 'A node where you write JavaScript (or Python) to reshape items. It runs once for all items, or once for each item, inside an isolated task runner.',
  'task runner': 'A separate sandboxed process that runs Code node code, so user code cannot touch the main n8n process. On by default since n8n 2.0. A task gets 60 seconds (`N8N_RUNNERS_TASK_TIMEOUT`) before the runner stops it.',
  'sub-workflow': 'A workflow started by another one through the Execute Sub-workflow node. It begins with the "When Executed by Another Workflow" trigger and returns its last node\'s items.',
  'encryption key': 'The secret n8n uses to encrypt saved credentials. It is created on first start in `~/.n8n/config`, or set with `N8N_ENCRYPTION_KEY`. Lose it and saved credentials cannot be read.',
  'Docker volume': 'Storage that lives outside a container. Mount one at `/home/node/.n8n` so your workflows, credentials and key survive `docker rm`.',
  'Postgres': 'PostgreSQL, a production database. n8n uses SQLite by default; set `DB_TYPE=postgresdb` for real deployments and for queue mode.',
  'reverse proxy': 'A server (nginx, Caddy, Traefik) in front of n8n that handles HTTPS and the public domain. Tell n8n its public address with `N8N_WEBHOOK_URL`.',
  'queue mode': {
    def: 'A scaling setup (`EXECUTIONS_MODE=queue`): the main instance receives triggers and puts executions on a Redis queue, and worker processes run them.',
    deep: {
      intuition: 'Think of a bakery. Orders arrive at a rate. Each baker can hold a few trays at once, and each tray takes a fixed time. If orders come faster than the bakers can finish them, the line grows forever. Adding bakers or trays fixes it; the line itself (Redis) just holds orders safely.',
      formula: ['C = \\frac{W \\times k}{d}', '\\text{queue grows when } \\lambda > C'],
      symbols: [['C', 'capacity: executions finished per second'], ['W', 'number of workers'], ['k', 'concurrency per worker (default 10)'], ['d', 'average execution time, in seconds'], ['\\lambda', 'arrival rate: executions per second']],
      example: { given: '600 executions per minute, each takes \\(d = 6\\) s, workers run \\(k = 10\\) at once.',
        steps: ['Arrival rate: \\(\\lambda = 600 / 60 = 10\\) per second.', 'One worker finishes \\(10 / 6 \\approx 1.67\\) per second.', 'Workers needed: \\(10 / 1.67 = 6\\). So \\(W = 6\\) gives \\(C = \\frac{6 \\times 10}{6} = 10\\).'],
        result: 'Six workers at concurrency 10 just keep up. Seven leave room for spikes.' },
      pitfalls: ['Capacity exactly equal to arrivals has no slack. Any slow run builds a backlog.', 'Higher concurrency uses more memory per worker. Scale out with more workers before you push it high.'] }
  },
  'worker': 'An n8n process started with `n8n worker` in queue mode. It pulls executions from Redis, runs them and writes the results to the database.',
  'Redis': 'An in-memory data store. In queue mode it holds the list of executions waiting for a worker, so a crashed worker loses nothing still queued.',
  'concurrency': 'How many executions one worker runs at the same time. Set it with `n8n worker --concurrency=10`; 10 is the default.',
  'AI Agent node': 'A root node that gives a chat model a goal, tools and memory. The model decides which tool to call, n8n runs it, and the loop repeats until the model answers.',
  'cluster node': 'A root node (such as AI Agent) plus the sub-nodes plugged into it underneath: chat model, memory, tools and output parser.',
  'chat model': 'The sub-node that connects an AI node to a model provider, such as OpenAI, Anthropic, Gemini or a local Ollama model.',
  'memory': 'The sub-node that keeps earlier chat messages so the agent can follow up. Simple Memory keeps the last few turns per session key; Postgres or Redis memory survives restarts.',
  'session key': 'The id that keeps each conversation\'s memory apart, usually `{{ $json.sessionId }}` from the Chat Trigger.',
  'tool': 'A sub-node the agent may call: an HTTP Request node, Code Tool, a sub-workflow, an MCP client and many app nodes. Its description tells the model when to use it.',
  '$fromAI': 'An expression, `{{ $fromAI(\'orderId\', \'the order number\', \'string\') }}`, that lets the model fill a tool parameter at run time.',
  'max iterations': 'The most think → tool → think rounds an AI Agent may take (default 10). It stops runaway loops; set it too low and real tasks fail.',
  'output parser': 'A sub-node that forces a model\'s reply into a JSON schema, so the next node gets fields, not prose.',
  'Information Extractor': 'An AI node that pulls fields you define (name, amount, order id…) out of free text and returns them as JSON.',
  'human in the loop': 'A human approves or rejects a step before it runs, for example with a Slack or email "send and wait for response" message.'
};

;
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

;
// Module 2: triggers, logic and loops. Every top-level name starts with N2_.

/* ---------- Lesson 4: webhooks ---------- */
// Split a shell line into words, honouring '…' and "…" quotes.
function N2_words(line) {
  const out = []; const re = /'([^']*)'|"((?:[^"\\]|\\.)*)"|(\S+)/g; let m;
  while ((m = re.exec(line))) out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2].replace(/\\(.)/g, '$1') : m[3]);
  return out;
}
const N2_HOST = 'http://localhost:5678';
const N2_res = (code, body, extra) => 'HTTP/1.1 ' + code + ' ' + ({ 200: 'OK', 201: 'Created', 403: 'Forbidden', 404: 'Not Found', 422: 'Unprocessable Entity' })[code] + (extra || '') + '\n' + JSON.stringify(body);
function N2_curl(m, s, io) {
  const w = N2_words(m[0]).slice(1); let method = null, url = null, data = null; const headers = {};
  for (let i = 0; i < w.length; i++) {
    const a = w[i];
    if (a === '-X' || a === '--request') method = (w[++i] || '').toUpperCase();
    else if (a === '-H' || a === '--header') { const h = w[++i] || ''; const k = h.indexOf(':'); if (k > 0) headers[h.slice(0, k).trim().toLowerCase()] = h.slice(k + 1).trim(); }
    else if (a === '-d' || a === '--data' || a === '--data-raw') data = w[++i] || '';
    else if (a === '-i' || a === '-s' || a === '-sS') continue;
    else if (/^https?:\/\//.test(a)) url = a;
  }
  if (!url) return { err: 'curl: no URL specified' };
  if (!method) method = data !== null ? 'POST' : 'GET';
  const u = /^https?:\/\/([^/]+)(\/[^?\s]*)?/.exec(url);
  if (!u || u[1] !== 'localhost:5678') return { err: 'curl: (7) Failed to connect to ' + (u ? u[1] : url) + ': Connection refused' };
  const path = u[2] || '/', pm = /^\/(webhook-test|webhook)\/([\w-]+)\/?$/.exec(path);
  s.calls++;
  if (!pm || pm[2] !== 'lead') return { err: N2_res(404, { code: 404, message: 'The requested webhook "' + method + ' ' + (pm ? pm[2] : path.slice(1)) + '" is not registered.' }) };
  const test = pm[1] === 'webhook-test', cfg = test ? s.draft : s.live;
  if (test && !s.listening) return { err: N2_res(404, { code: 404, message: 'The requested webhook "lead" is not registered.', hint: 'Click the \'Execute workflow\' button on the canvas, then try again. (In test mode, the workflow only works for one call after you click this button)' }) };
  if (!test && !s.live) return { err: N2_res(404, { code: 404, message: 'The requested webhook "POST lead" is not registered.', hint: 'The workflow must be published for a production URL to run. Production calls are not shown on the canvas, only in the Executions list.' }) };
  if (method !== 'POST') return { err: N2_res(404, { code: 404, message: 'This webhook is not registered for ' + method + ' requests. Did you mean to make a POST request?' }) };
  if (cfg.auth && headers['x-api-key'] !== 's3cret') return { err: N2_res(403, 'Authorization data is wrong!') };
  if (data !== null) { try { JSON.parse(data); } catch (e) { return { err: N2_res(422, { code: 422, message: 'Failed to parse request body' }) }; } }
  if (test) s.listening = false;
  io.send('cl', 'wh', 'POST'); io.send('wh', 'cr', '1 item');
  let out;
  if (cfg.respond === 'respond-node') { io.send('cr', 'rp', 'leadId'); io.send('rp', 'cl', '201'); out = N2_res(201, { ok: true, leadId: 'L-1042' }, '\ncontent-type: application/json'); if (!test) s.gotId = true; }
  else if (cfg.respond === 'last-node') out = N2_res(200, { leadId: 'L-1042', status: 'created', email: 'ada@acme.io' });
  else out = N2_res(200, { message: 'Workflow got started' });
  if (test) { s.gotTest = true; out += '\n\n(The editor shows the data on the canvas. Listening has stopped.)'; } else { s.gotProd = true; s.prodRuns++; out += '\n\n(Production execution #' + (4200 + s.prodRuns) + ' saved in Executions.)'; }
  return out;
}
const N2_CURL_T = 'curl -X POST http://localhost:5678/webhook-test/lead -H \'Content-Type: application/json\' -d \'{"email":"ada@acme.io"}\'';
const N2_CURL_P = 'curl -X POST http://localhost:5678/webhook/lead -H \'Content-Type: application/json\' -d \'{"email":"ada@acme.io"}\'';
const N2_RESP = { immediately: 'Immediately', 'last-node': 'When Last Node Finishes', 'respond-node': 'Using \'Respond to Webhook\' Node' };
const N2_cfgStr = c => c ? 'respond: ' + c.respond + (c.auth ? ', header auth' : '') : 'not published';

const N2_webhooks = {
  id: 'webhooks', title: 'Webhooks: let other apps start you', mins: 8, needs: 'expressions',
  goal: 'receive data with a Webhook trigger, use the test and production URLs correctly, and reply to the caller.',
  cards: [
    { t: 'read', h: 'Your form tool asks: "Which URL should I POST to?"',
      body: 'Typeform, Stripe and GitHub can all call a URL when something happens. That call is a [[webhook]]. The Webhook trigger node gives your workflow such a URL.\n\nIt gives you **two**. The [[test URL]] (`/webhook-test/…`) works only while the editor is listening, for one call, and shows the data on the canvas. The [[production URL]] (`/webhook/…`) works only while the workflow is published.\n\nThe node also decides **when** to answer the caller, and what to send back.',
      points: ['Respond Immediately: `200 {"message":"Workflow got started"}` before any work', 'When Last Node Finishes: the last node\'s first item as JSON', 'Using [[Respond to Webhook]] node: you choose the status, headers and body'] },
    { t: 'viz', h: 'Two URLs, two lives', body: 'One Webhook node, path `lead`. Follow each call.',
      nodes: {
        form: { x: 95, y: 110, label: 'Form tool', sub: 'POST on submit', kind: 'a' },
        test: { x: 360, y: 60, label: '/webhook-test/lead', w: 200, sub: 'editor listening', kind: 'd', state: 'off' },
        prod: { x: 360, y: 190, label: '/webhook/lead', w: 200, sub: 'not published', kind: 'c', state: 'off' },
        wf: { x: 660, y: 110, label: 'Workflow', w: 150, sub: 'create lead', kind: 'b' }
      },
      edges: [['form', 'test'], ['form', 'prod'], ['test', 'wf'], ['prod', 'wf']],
      steps: [
        { cap: 'You click **Listen for test event**. The test URL is live for exactly one call.', do: [['set', 'test', { state: 'active', sub: 'listening (1 call)' }], ['var', 'listening', 'yes']] },
        { cap: 'The form posts to the test URL. The data appears on the canvas, so you can map fields. Listening stops.', do: [['send', 'form', 'test', 'POST'], ['send', 'test', 'wf', '1 item'], ['set', 'test', { state: 'ok', sub: 'got 1 call' }], ['var', 'listening', 'no']] },
        { cap: 'A second sign-up arrives at the test URL. The editor is no longer listening.', do: [['send', 'form', 'test', 'POST']] },
        { cap: '404: "The requested webhook is not registered". Test URLs are for building, never for real traffic.', do: [['set', 'test', { state: 'bad', sub: '404 not registered' }]] },
        { cap: 'You **publish**. The production URL is now live, around the clock, for every call.', do: [['set', 'prod', { state: 'active', sub: 'published' }], ['var', 'published', 'yes']] },
        { cap: 'Real sign-ups go to `/webhook/lead`. Each call starts a production [[execution]], seen only in the Executions list.', do: [['send', 'form', 'prod', 'POST'], ['send', 'prod', 'wf', '1 item'], ['set', 'prod', { state: 'ok', sub: '200 · execution saved' }]] }
      ],
      predict: { at: 3, q: 'The editor stopped listening after the first call. What does the second call to the test URL get?', options: ['404: the webhook is not registered', '200, and the workflow runs again', '200, but the data is dropped', 'It waits until you click Listen'], answer: 0, why: 'A test URL is registered for one call after you click Listen or Execute. After that n8n removes it and answers 404. Only the production URL stays registered, and only while published.' } },
    { t: 'quiz', q: 'n8n runs behind nginx at `https://auto.acme.io`. The Webhook node still shows `http://localhost:5678/webhook/lead`. What fixes it?',
      options: ['Set `N8N_WEBHOOK_URL=https://auto.acme.io/` and restart n8n', 'Rename the webhook path to `auto.acme.io/lead`', 'Use the test URL instead, since it is public', 'Change the HTTP method to GET'], answer: 0,
      why: 'n8n builds webhook URLs from its own settings. Behind a [[reverse proxy]], `N8N_WEBHOOK_URL` tells it the public address, so the URLs it shows and registers are right. Older guides call it `WEBHOOK_URL`, which still works as an alias.',
      whyNot: { 1: 'The path is only the last part. The host part comes from n8n\'s settings.', 2: 'The test URL uses the same host, and it only works while you are listening.', 3: 'The method does not change the host. Keep POST for form data.' } },
    { t: 'cmds', list: ['curl', 'Webhook', 'Respond to Webhook', 'editor', 'n8n publish:workflow', 'n8n unpublish:workflow', 'N8N_WEBHOOK_URL', 'N8N_PROXY_HOPS'], body: 'The real tools (`curl`, the nodes, the CLI) and the `editor …` stand-ins the lab uses for buttons.' },
    { t: 'play', kind: 'terminal', h: 'Try it: call your webhook with curl',
      body: 'The Webhook node listens on `POST /lead`. `editor …` lines stand in for buttons; `n8n publish:workflow` is the real CLI. Changes edit the draft; publishing makes them live.',
      size: [800, 250], prompt: '$',
      welcome: 'n8n is running on http://localhost:5678. Workflow "Lead intake" (ID lead01) is not published. Type man curl for the manual.',
      init: () => ({ listening: false, draft: { respond: 'immediately', auth: false }, live: null, calls: 0, gotTest: false, gotProd: false, gotId: false, prodRuns: 0 }),
      cmds: [
        { re: /^editor\s+listen$/i, help: 'editor listen', desc: 'click "Listen for test event" on the Webhook node', run(m, s) { s.listening = true; return 'Listening for test event… (stops after one call, or after 120 s)\nTest URL: ' + N2_HOST + '/webhook-test/lead (POST)'; } },
        { re: /^(?:editor\s+publish|n8n\s+publish:workflow(?:\s+(.*))?)$/i, help: 'editor publish   or   n8n publish:workflow --id=lead01', desc: 'make the current draft the live version (button or CLI)', run(m, s) {
          const cli = /^n8n/i.test(m[0]), args = (m[1] || '').trim();
          if (cli) { const bad = N2_words(args).map(t => t.replace(/=.*$/, '')).find(t => /^-/.test(t) && !['--id', '--versionId'].includes(t)); if (bad) return { err: 'Error: Nonexistent flag: ' + bad + '\npublish:workflow publishes one workflow: --id=<ID> [--versionId=<V>]' }; if (!/--id(?:=|\s+)lead01\b/.test(args)) return { err: 'Error: Workflow ' + ((/--id(?:=|\s+)(\S+)/.exec(args) || [])[1] ? '"' + /--id(?:=|\s+)(\S+)/.exec(args)[1] + '" not found' : 'ID missing: add --id=<ID>') + '. This workflow\'s ID is lead01.' }; }
          s.live = Object.assign({}, s.draft);
          return (cli ? 'Published workflow lead01 (Lead intake). Picked up within ~15 s, no restart.\n' : 'Published.\n') + 'Production URL: ' + N2_HOST + '/webhook/lead\nLive config: ' + N2_cfgStr(s.live);
        } },
        { re: /^(?:editor\s+unpublish|n8n\s+unpublish:workflow\s+(?:--id(?:=|\s+)lead01|--all))$/i, help: 'editor unpublish   or   n8n unpublish:workflow --id=lead01', desc: 'stop the production URL', run(m, s) { s.live = null; return 'Unpublished. The production URL is no longer registered.'; } },
        { re: /^editor\s+set\s+respond\s+(immediately|last-node|respond-node)$/i, help: 'editor set respond <immediately|last-node|respond-node>', desc: 'Webhook option "Respond"', run(m, s) { s.draft.respond = m[1].toLowerCase(); return 'Draft: Respond = ' + N2_RESP[s.draft.respond] + (s.draft.respond === 'respond-node' ? '\nAdded node "Respond to Webhook" (201, body {{ { ok: true, leadId: $json.id } }}).' : '') + (s.live ? '\nThe live version is unchanged until you publish.' : ''); } },
        { re: /^editor\s+set\s+auth\s+(none|header)$/i, help: 'editor set auth <none|header>', desc: 'Webhook option "Authentication" (Header Auth: X-Api-Key)', run(m, s) { s.draft.auth = m[1].toLowerCase() === 'header'; return 'Draft: Authentication = ' + (s.draft.auth ? 'Header Auth (X-Api-Key: s3cret)' : 'None') + (s.live ? '\nPublish to make it live.' : ''); } },
        { re: /^editor\s+status$/i, help: 'editor status', desc: 'show draft, live version and listening state', run: (m, s) => 'Workflow lead01 "Lead intake"\nListening: ' + (s.listening ? 'yes (1 call)' : 'no') + '\nDraft: ' + N2_cfgStr(s.draft) + '\nLive:  ' + N2_cfgStr(s.live) },
        { re: /^curl\b.*$/i, help: 'curl -X POST <url> -H \'Content-Type: application/json\' -d \'{…}\'', desc: 'send an HTTP request', run: N2_curl }
      ],
      try: [N2_CURL_T, 'editor listen', 'n8n publish:workflow --id=lead01', N2_CURL_P, 'editor set respond respond-node', 'curl -i http://localhost:5678/webhook/lead', 'man curl'],
      view: s => {
        const live = s.live, cfg = live || s.draft;
        return {
          nodes: {
            cl: { x: 90, y: 110, label: 'curl', sub: s.calls + ' calls', kind: 'a' },
            wh: { x: 300, y: 110, label: 'Webhook', w: 140, sub: s.listening ? 'listening (test)' : live ? 'published' : 'not live', kind: 'd', state: s.listening ? 'active' : live ? 'ok' : 'off' },
            cr: { x: 510, y: 110, label: 'Create lead', w: 140, sub: 'id L-1042', kind: 'b', state: s.gotTest || s.gotProd ? 'ok' : undefined },
            rp: { x: 710, y: 110, label: 'Respond', w: 120, sub: '201 + leadId', kind: 'c', state: cfg.respond === 'respond-node' ? (s.gotId ? 'ok' : undefined) : 'off' },
            dr: { x: 300, y: 215, shape: 'pill', w: 200, label: 'Draft', sub: N2_cfgStr(s.draft).slice(0, 28), kind: 'n' },
            lv: { x: 560, y: 215, shape: 'pill', w: 200, label: live ? 'Live' : 'Not published', sub: N2_cfgStr(live).slice(0, 28), kind: live ? 'c' : 'n', state: live ? 'ok' : 'off' }
          },
          edges: [['cl', 'wh'], ['wh', 'cr'], ['cr', 'rp'], ['dr', 'lv', { dash: true, tone: live && (live.respond !== s.draft.respond || live.auth !== s.draft.auth) ? 'warn' : undefined }]]
        };
      },
      goals: [
        { text: 'Send a test event the editor can see (listen, then call the test URL)', check: s => s.gotTest, solve: ['editor listen', N2_CURL_T] },
        { text: 'Publish, then call the production URL', check: s => s.gotProd, solve: ['n8n publish:workflow --id=lead01', N2_CURL_P] },
        { text: 'Make the live webhook answer `201` with the new `leadId` (Respond to Webhook node)', check: s => s.gotId, solve: ['editor set respond respond-node', 'editor publish', N2_CURL_P] }
      ],
      hints: ['A test call needs `editor listen` first, and only one call works per listen.', 'After `n8n publish:workflow --id=lead01` (or `editor publish`), use `/webhook/lead`, not `/webhook-test/lead`.', 'Run `editor set respond respond-node`, then publish again: edits only change the draft.'],
      done: 'Try `editor set auth header`, publish, and call without `-H \'X-Api-Key: s3cret\'`: n8n answers 403 before your workflow even starts.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** giving a partner the test URL; a public webhook with no auth; doing 30 seconds of work before answering, so the caller times out and **retries**, and you create the lead twice.\n\n**Best practice:** production URL plus Header Auth (or a signature check). Answer fast, then work. Assume every event can arrive twice, so store the sender\'s event id and skip repeats. That makes the workflow [[idempotency|idempotent]].',
      code: '# What a partner should call:\ncurl -X POST https://auto.acme.io/webhook/lead \\\n  -H "X-Api-Key: $N8N_WEBHOOK_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"eventId":"evt_81f","email":"ada@acme.io"}\'\n\n# In the workflow: Remove Duplicates (or a DB lookup) on {{ $json.body.eventId }}', lang: 'bash' },
    { t: 'quiz', kind: 'multi', q: 'Which statements about the Webhook node are true?',
      options: ['The test URL works for one call after you click Listen or Execute', 'Production calls show up live on the canvas', 'The production URL only works while the workflow is published', 'Posted JSON is found under `$json.body`'], answer: [0, 2, 3],
      why: 'Test URLs are one-shot and shown on the canvas. Production URLs need a published workflow, and their runs appear in the Executions list. The request body sits under `body`.',
      whyNot: { 1: 'Production runs are not drawn on the canvas. Open them from the Executions list, or use the test URL while building.' } },
    { t: 'recap', points: ['A [[webhook]] lets other apps start your workflow with an HTTP call.', '`/webhook-test/` is one call while listening; `/webhook/` needs Publish.', 'Choose when to reply. Use Respond to Webhook for custom status and body.', 'Add auth, answer fast, and dedupe by event id.'],
      cheat: [['POST /webhook-test/<path>', 'test call, editor listening'], ['POST /webhook/<path>', 'production call, workflow published'], ['N8N_WEBHOOK_URL=https://…/', 'public base URL behind a proxy'], ['n8n publish:workflow --id=<ID>', 'publish from the CLI'], ['{{ $json.body.email }}', 'read the posted JSON']] }
  ]
};

/* ---------- Lesson 5: IF, Switch and Merge ---------- */
const N2_LEADS = [{ name: 'Ada', email: 'ada@acme.io', score: 92 }, { name: 'Grace', email: 'grace@navy.mil', score: 81 }, { name: 'Linus', email: 'linus@kernel.org', score: 64 }, { name: 'Alan', email: 'alan@bletchley.uk', score: 55 }, { name: 'Ken', email: 'ken@bell.com', score: 40 }, { name: 'Barbara', email: 'barbara@mit.edu', score: 12 }];
const N2_CRM = { 'ada@acme.io': 'Sam', 'linus@kernel.org': 'Priya', 'ken@bell.com': 'Sam' };
function N2_route(v) {
  const hot = N2_LEADS.filter(l => l.score >= v.min), cold = N2_LEADS.filter(l => l.score < v.min);
  const m = v.merge, inCrm = l => N2_CRM[l.email] !== undefined;
  const out = m === 'Keep Matches' ? N2_LEADS.filter(inCrm).map(l => Object.assign({ owner: N2_CRM[l.email] }, l))
    : m === 'Keep Non-Matches' ? N2_LEADS.filter(l => !inCrm(l))
      : N2_LEADS.map(l => inCrm(l) ? Object.assign({ owner: N2_CRM[l.email] }, l) : l);
  return { hot, cold, out };
}

const N2_branch = {
  id: 'branching', title: 'IF, Switch and Merge', mins: 7, needs: 'items',
  goal: 'route items down different paths and join data from two sources without losing any.',
  cards: [
    { t: 'read', h: 'Hot leads to sales, cold ones to the newsletter',
      body: 'A lead with a score of 90 should ping sales on Slack. A lead with 20 should only join the newsletter. One straight line of nodes cannot do both.\n\nThe [[IF node]] has two outputs, true and false. Each [[item]] goes down one of them. The [[Switch node]] does the same with many outputs, one per rule. The Filter node just drops items that fail.\n\nThe [[Merge node]] does the reverse: it joins two streams of items, for example your leads and their CRM records.',
      points: ['IF: yes or no', 'Switch: one of many routes (by plan, country, ticket type…)', 'Filter: keep or drop', 'Merge: join two inputs'] },
    { t: 'viz', h: 'Joining leads with the CRM', body: 'Input 1: 4 leads. Input 2: the 2 CRM records that matched by email.',
      nodes: {
        leads: { x: 100, y: 90, label: 'Leads', sub: '4 items', kind: 'a' },
        crm: { x: 100, y: 270, shape: 'db', w: 120, label: 'CRM', sub: '2 matches', kind: 'c' },
        merge: { x: 380, y: 180, label: 'Merge', w: 150, sub: 'match on email', kind: 'b' },
        out: { x: 650, y: 180, label: 'Output', w: 160, sub: '?', kind: 'n' }
      },
      edges: [['leads', 'merge', 'input 1'], ['crm', 'merge', 'input 2'], ['merge', 'out']],
      steps: [
        { cap: 'Merge mode **Combine → Matching Fields**: `email` in input 1 equals `email` in input 2.', do: [['set', 'merge', { state: 'active' }], ['var', 'mode', 'match email']] },
        { cap: 'Both inputs arrive: 4 leads and 2 CRM records. Two leads have a match: Ada and Linus.', do: [['send', 'leads', 'merge', '4 items'], ['send', 'crm', 'merge', '2 items']] },
        { cap: 'Output type **Keep Matches**. Only matched pairs leave, each lead joined with its CRM fields.', do: [['var', 'output', 'Keep Matches']] },
        { cap: '2 items. Grace and Alan were dropped, without any error. They are new leads, the ones sales wants most.', do: [['set', 'out', { sub: '2 items (Ada, Linus)', state: 'warn' }], ['send', 'merge', 'out', '2 items']] },
        { cap: 'Switch to **Enrich Input 1**: every lead is kept, and matches gain the CRM fields such as `owner`.', do: [['var', 'output', 'Enrich Input 1'], ['set', 'out', { sub: '4 items, 2 enriched', state: 'ok' }], ['send', 'merge', 'out', '4 items']] },
        { cap: '**Keep Non-Matches** (from input 1) gives exactly the new leads: Grace and Alan. Pick the output type on purpose.', do: [['var', 'output', 'Keep Non-Matches'], ['set', 'out', { sub: '2 items (Grace, Alan)' }]] }
      ],
      predict: { at: 3, q: 'Keep Matches, with 4 leads in and 2 CRM matches. How many items come out?', options: ['2, only the matched pairs', '4, every lead', '6, all items from both inputs', '0, because two leads failed'], answer: 0, why: 'Keep Matches outputs only items that found a partner. Unmatched leads vanish quietly. Use Enrich Input 1 to keep them, or Keep Non-Matches to find them.' } },
    { t: 'quiz', q: 'Support tickets must go to one of four teams by `category`: billing, bug, feature or other. Which node fits best?',
      options: ['A Switch node with one rule per category', 'Three IF nodes chained together', 'A Filter node', 'A Merge node'], answer: 0,
      why: 'Switch routes each item to one of many outputs. It is one node, easy to read, with a fallback output for "other".',
      whyNot: { 1: 'Chained IFs work but are hard to read and easy to get wrong. Switch exists for this.', 2: 'Filter only keeps or drops. It cannot send items to four places.', 3: 'Merge joins streams. It does not split them.' } },
    { t: 'cmds', list: ['IF', 'Switch', 'Merge', 'Filter'] },
    { t: 'play', kind: 'controls', h: 'Try it: route and join six leads',
      body: 'Six form leads. The IF sends hot ones to Slack. The Merge joins **all** leads (input 1) with CRM records (input 2) by email.',
      size: [800, 330],
      init: () => ({ v: { min: 50, merge: 'Keep Matches' } }),
      controls: [
        { id: 'min', type: 'range', label: 'IF: score ≥', min: 0, max: 100, step: 5, value: 50 },
        { id: 'merge', type: 'select', label: 'Merge output type', options: ['Keep Matches', 'Keep Non-Matches', 'Keep Everything', 'Enrich Input 1'] }
      ],
      readout: s => { const r = N2_route(s.v); return [['Slack (true)', r.hot.map(l => l.name).join(', ') || '—'], ['Newsletter (false)', r.cold.map(l => l.name).join(', ') || '—'], ['Merge output', r.out.length + ': ' + r.out.map(l => l.name + (l.owner ? ' (' + l.owner + ')' : '')).join(', ')]]; },
      view: s => {
        const r = N2_route(s.v);
        return {
          nodes: {
            form: { x: 90, y: 120, label: 'Form leads', w: 130, sub: '6 items', kind: 'a' },
            iff: { x: 300, y: 70, label: 'IF', w: 130, sub: 'score ≥ ' + s.v.min, kind: 'b' },
            slack: { x: 520, y: 30, label: 'Slack', w: 130, sub: r.hot.length + ' messages', kind: 'e', state: r.hot.length ? 'ok' : 'off' },
            news: { x: 520, y: 120, label: 'Newsletter', w: 130, sub: r.cold.length + ' added', kind: 'd', state: r.cold.length ? 'ok' : 'off' },
            crm: { x: 300, y: 270, shape: 'db', w: 130, label: 'CRM search', sub: '3 records', kind: 'c' },
            merge: { x: 520, y: 240, label: 'Merge', w: 130, sub: s.v.merge, kind: 'b' },
            out: { x: 715, y: 240, label: 'Output', w: 130, sub: r.out.length + ' items', kind: 'n', state: r.out.length === 6 ? 'ok' : 'warn' }
          },
          edges: [['form', 'iff'], ['iff', 'slack', 'true ' + r.hot.length], ['iff', 'news', 'false ' + r.cold.length], ['form', 'merge', { label: 'input 1', bend: -20 }], ['crm', 'merge', 'input 2'], ['merge', 'out']]
        };
      },
      goals: [
        { text: 'Send exactly 2 hot leads to Slack', check: s => N2_route(s.v).hot.length === 2, solve: [{ min: 70 }] },
        { text: 'Output only the leads that are NOT in the CRM yet (3 items)', check: s => s.v.merge === 'Keep Non-Matches', solve: [{ merge: 'Keep Non-Matches' }] },
        { text: 'Keep all 6 leads and add the CRM owner where known', check: s => s.v.merge === 'Enrich Input 1', solve: [{ merge: 'Enrich Input 1' }] }
      ],
      hints: ['Scores are 92, 81, 64, 55, 40 and 12.', 'New leads are the ones without a match. Try each output type and read the Merge output line.', 'You want every item from input 1, with extra fields when a match exists.'],
      done: 'Keep Everything also gives 6 here, because every CRM record matched. With an extra CRM record it would add a 7th item. Enrich Input 1 never does.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** the form sends `score: "85"` as a string, and the IF compares it with the number 70. n8n stops with **Wrong type: \'85\' is a string but was expecting a number**.\n\n**Best practice:** fix types where data enters: an Edit Fields node with `{{ Number($json.score) }}`. Or turn on the IF option **Convert types where required**. Give every branch an end, so no item disappears without a trace.',
      code: 'IF  conditions:\n  {{ $json.score }}   Number → is greater than or equal to   70\nOptions:\n  Convert types where required: on   # "85" → 85\n  Ignore case: on                     # for string rules', lang: 'n8n settings' },
    { t: 'quiz', kind: 'order', q: 'A lead comes in. Put this routing workflow in order.',
      items: ['Webhook receives the lead', 'Edit Fields makes `score` a number', 'IF splits on `score ≥ 70`', 'True branch posts to Slack, false branch adds to the newsletter', 'Merge joins both branches for one log entry'],
      why: 'Clean the data first, then decide, then act on each path. Merge last, when one step must see every item.' },
    { t: 'recap', points: ['IF has two outputs; Switch has many; Filter just drops.', 'Merge joins two inputs: append, match by field, by position, or SQL.', 'Keep Matches silently drops unmatched items. Enrich Input 1 keeps them all.', 'Make types right before comparing.'],
      cheat: [['IF', 'true / false outputs'], ['Switch → Rules', 'one output per rule, plus fallback'], ['Merge → Combine → Matching Fields', 'join by a shared key'], ['Merge → Append', 'stack both inputs into one list']] }
  ]
};

/* ---------- Lesson 6: loops, batches and rate limits ---------- */
const N2_ITEMS = 200, N2_LIMIT = 10;
function N2_sim(v) {
  const b = v.batch, w = v.wait, batches = Math.ceil(N2_ITEMS / b), period = 0.3 + w;
  const load = b * Math.max(1, 1 / period); // requests landing in one second
  let e429 = 0, failed = 0, extra = 0;
  for (let i = 0; i < batches; i++) {
    let left = Math.min(b, N2_ITEMS - i * b); const okShare = Math.min(1, N2_LIMIT / load);
    let ok = Math.min(left, Math.round(left * okShare)); let bad = left - ok; e429 += bad;
    let tries = 1; const max = v.retry ? 3 : 1;
    while (bad > 0 && tries < max) { tries++; extra += 1; ok = Math.min(bad, N2_LIMIT); bad -= ok; e429 += bad; }
    failed += bad;
  }
  const time = batches * period + extra - w;
  return { batches, load: Math.round(load * 10) / 10, e429, failed, time: Math.round(time * 10) / 10 };
}

const N2_loops = {
  id: 'loops', title: 'Loops, batches and rate limits', mins: 8, needs: 'branching',
  goal: 'send hundreds of items to an API without hitting its rate limit.',
  cards: [
    { t: 'read', h: '500 contacts, and the API says "429"',
      body: 'You sync 500 contacts to a CRM. The CRM allows 10 requests per second. Halfway through, it starts answering **429 Too Many Requests** and contacts go missing.\n\nn8n already loops for you: a node runs once per [[item]]. The HTTP Request node sends those requests as fast as it can. Fast is the problem when there is a [[rate limit]].\n\nYou have three tools: the HTTP node\'s **Batching** option, the [[Loop Over Items]] node with a [[Wait node]], and [[Retry On Fail]].',
      points: ['Batching option: N items per batch, X ms between batches', 'Loop Over Items + Wait: full control, any node inside the loop', 'Retry On Fail: rescue the odd 429 or timeout'] },
    { t: 'viz', h: 'How Loop Over Items works', body: '200 contacts, batch size 10, a 1 s Wait inside the loop.',
      nodes: {
        src: { x: 90, y: 110, label: 'Get contacts', w: 140, sub: '200 items', kind: 'a' },
        loop: { x: 300, y: 110, label: 'Loop Over Items', w: 160, sub: 'batch size 10', kind: 'b' },
        http: { x: 530, y: 60, label: 'HTTP Request', w: 140, sub: 'POST /contacts', kind: 'c' },
        wait: { x: 530, y: 180, label: 'Wait', w: 140, sub: '1 second', kind: 'd' },
        done: { x: 300, y: 300, label: 'Send report', w: 140, sub: 'after the loop', kind: 'e', state: 'off' },
        api: { x: 720, y: 60, shape: 'circle', w: 70, label: 'CRM', kind: 'n' }
      },
      edges: [['src', 'loop'], ['loop', 'http', 'loop'], ['http', 'api'], ['http', 'wait'], ['wait', 'loop', { bend: 30 }], ['loop', 'done', 'done']],
      steps: [
        { cap: '200 items reach Loop Over Items. It holds them and hands out the first batch of 10 on its **loop** output.', do: [['send', 'src', 'loop', '200 items'], ['set', 'loop', { state: 'active' }], ['var', 'sent', '0 / 200']] },
        { cap: 'HTTP Request runs for those 10 items: 10 calls, within the limit of 10 per second.', do: [['send', 'loop', 'http', '10 items'], ['send', 'http', 'api', '10 calls'], ['set', 'http', { state: 'ok' }], ['var', 'sent', '10 / 200']] },
        { cap: 'Wait pauses 1 second, then sends the items back into Loop Over Items. The arrow back is what makes it a loop.', do: [['send', 'http', 'wait'], ['send', 'wait', 'loop', 'next'], ['set', 'wait', { state: 'ok' }]] },
        { cap: 'This repeats 20 times. Each round hands out the next 10 items.', do: [['var', 'sent', '200 / 200'], ['var', 'rounds', 20]] },
        { cap: 'When no items are left, the **done** output fires **once**, with all 200 processed items.', do: [['send', 'loop', 'done', '200 items'], ['set', 'done', { state: 'ok', sub: 'runs once' }], ['set', 'loop', { state: 'ok' }]] }
      ],
      predict: { at: 4, q: 'The loop has finished all 20 rounds. How many times does "Send report" on the done output run?', options: ['Once, with all 200 items', '20 times, once per batch', '200 times, once per item', 'Never, the loop output ate the items'], answer: 0, why: 'The done output fires a single time, after the last batch, carrying every item that went through the loop. Put "after the loop" work there.' } },
    { t: 'quiz', q: 'The CRM allows 10 requests per second. You use batch size 50 and wait 5 seconds. The average is 10 per second. Why do you still get 429s?',
      options: ['Each batch sends 50 requests at once, a burst over the limit', 'Wait nodes do not work inside loops', 'The average is really 50 per second', '429 means the CRM is down, not a rate problem'], answer: 0,
      why: 'Limits apply to every window, not to your average. 50 calls land inside one second, so 40 get 429. Smaller batches fix it.',
      whyNot: { 1: 'Wait works fine in loops. The problem is the size of each burst.', 2: '50 per 5 seconds does average 10 per second. The burst is the issue.', 3: '429 is Too Many Requests. The server is up and is telling you to slow down.' } },
    { t: 'cmds', list: ['Loop Over Items', 'Wait', 'HTTP Request', 'Retry On Fail'] },
    { t: 'play', kind: 'controls', h: 'Try it: beat the rate limit',
      body: 'Send **200 contacts** to a CRM limited to **10 requests per second**. Each batch takes about 0.3 s. Tune the loop, then press Run.',
      size: [800, 300],
      init: () => ({ v: { batch: 50, wait: 0, retry: false }, res: null, runs: 0 }),
      controls: [
        { id: 'batch', type: 'range', label: 'Batch size', min: 1, max: 100, value: 50 },
        { id: 'wait', type: 'range', label: 'Wait between batches', min: 0, max: 10, step: 0.5, value: 0, unit: ' s' },
        { id: 'retry', type: 'toggle', label: 'Retry On Fail (3 tries, 1 s)' },
        { id: 'run', type: 'button', label: 'Run workflow', run(s, io) { s.res = N2_sim(s.v); s.runs++; io.send('loop', 'http', s.v.batch + ' items'); io.send('http', 'api', s.res.e429 ? '429!' : '200', s.res.e429 ? 'bad' : 'ok'); } }
      ],
      update(s) { s.res = null; },
      readout: s => { const p = N2_sim(s.v); return [['Requests in one second', p.load + ' (limit 10)'], ['429 responses', s.res ? s.res.e429 : 'press Run'], ['Items lost', s.res ? s.res.failed : '–'], ['Total time', s.res ? s.res.time + ' s' : '~' + p.time + ' s']]; },
      view: s => {
        const r = s.res;
        return {
          nodes: {
            src: { x: 90, y: 90, label: 'Get contacts', w: 140, sub: '200 items', kind: 'a' },
            loop: { x: 300, y: 90, label: 'Loop Over Items', w: 160, sub: 'batch ' + s.v.batch, kind: 'b' },
            http: { x: 520, y: 90, label: 'HTTP Request', w: 140, sub: s.v.retry ? 'retry 3×' : 'no retry', kind: 'c', state: r ? (r.failed ? 'bad' : r.e429 ? 'warn' : 'ok') : undefined },
            api: { x: 720, y: 90, shape: 'circle', w: 80, label: 'CRM', sub: '10/s', kind: 'n', state: r ? (r.e429 ? 'warn' : 'ok') : undefined },
            wait: { x: 520, y: 220, label: 'Wait', w: 140, sub: s.v.wait + ' s', kind: 'd', state: s.v.wait ? undefined : 'off' },
            done: { x: 300, y: 220, label: 'Report', w: 140, sub: r ? (N2_ITEMS - r.failed) + ' synced' : 'waiting', kind: 'e', state: r ? (r.failed ? 'bad' : 'ok') : 'off' }
          },
          edges: [['src', 'loop'], ['loop', 'http', 'loop'], ['http', 'api'], ['http', 'wait'], ['wait', 'loop', { bend: 30 }], ['loop', 'done', 'done']]
        };
      },
      goals: [
        { text: 'Sync all 200 contacts with zero 429 responses', check: s => !!s.res && s.res.e429 === 0 && s.res.failed === 0, solve: [{ batch: 10, wait: 1 }, 'run'] },
        { text: 'Still zero 429s, and finish in under 30 seconds', check: s => !!s.res && s.res.e429 === 0 && s.res.time < 30, solve: [{ batch: 10, wait: 1 }, 'run'] },
        { text: 'With batch size 25 or more, turn on Retry On Fail so no contact is lost', check: s => !!s.res && s.v.batch >= 25 && s.v.retry && s.res.failed === 0, solve: [{ batch: 25, wait: 1, retry: true }, 'run'] }
      ],
      hints: ['A burst is the batch size, when batches are at least 1 s apart. Keep it at 10 or less.', 'Batch 10 with a 1 s wait gives 20 rounds of 1.3 s.', 'Retries wait 1 s, so 10 more requests fit each try. Three tries can rescue up to 30 per batch.'],
      done: 'Retry On Fail is a safety net, not a plan: each retry costs time and 429s. Size the batch to the limit first.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** building a loop by hand for something n8n already loops over, or a loop with no Wait at all.\n\n**Best practice:** for a single HTTP call per item, use the HTTP Request node\'s own **Batching** option. Use Loop Over Items when several nodes must run per batch. For APIs that return pages, use the node\'s **Pagination** option instead of a loop.',
      code: 'HTTP Request → Options\n  Batching:  Items per Batch = 10,  Batch Interval (ms) = 1000\n  Pagination:\n    Mode: Response Contains Next URL\n    Next URL: {{ $response.body.next }}\n    Pagination Complete When: Other\n    Complete Expression: {{ !$response.body.next }}\nSettings\n  Retry On Fail: on · Max Tries 3 · Wait Between Tries 1000 ms', lang: 'n8n settings' },
    { t: 'quiz', kind: 'fill', q: 'Loop Over Items had an older name, which you still see in old tutorials and workflow JSON. Complete it: "Split in ____"',
      answer: ['batches'], placeholder: 'word', why: 'The node used to be called **Split in Batches** (`n8n-nodes-base.splitInBatches`). Same job: hand out items a batch at a time.' },
    { t: 'recap', points: ['Nodes already loop over items; that speed can break a [[rate limit]].', 'Keep each burst at or under the limit. Wait between batches.', 'Loop Over Items: work on the loop output, after-work on done.', 'Retry On Fail rescues the odd 429. Pagination handles paged APIs.'],
      cheat: [['HTTP → Options → Batching', 'N items per batch, X ms apart'], ['Loop Over Items', 'loop output per batch, done output once'], ['Wait → After Time Interval', 'pause inside the loop'], ['{{ $response.body.next }}', 'pagination: next page URL']] }
  ]
};

/* ---------- Lesson 7: the Code node ---------- */
const N2_RAW = [{ name: ' ada LOVELACE ', email: 'ADA@acme.io ' }, { name: 'Grace Hopper', email: 'grace@navy.mil' }, { name: 'ada lovelace', email: 'ada@ACME.io' }, { name: 'Linus', email: 'linus@kernel.org' }, { name: 'Grace H.', email: ' Grace@Navy.mil' }];
const N2_title = s => s.trim().toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
const N2_CLEAN = () => N2_RAW.map(r => ({ json: { name: N2_title(r.name), email: r.email.trim().toLowerCase() } }));
const N2_unwrap = r => r && typeof r === 'object' && r.json && typeof r.json === 'object' ? r.json : r;
function N2_call(s, fn, arg) { if (!s.api || typeof s.api[fn] !== 'function') return { err: 'not defined' }; try { return { v: s.api[fn](arg) }; } catch (e) { return { err: e.name + ': ' + e.message }; } }
function N2_normOk(s) {
  const a = N2_call(s, 'normalize', { name: ' ada LOVELACE ', email: 'ADA@acme.io ' }), b = N2_call(s, 'normalize', { name: 'grace hopper', email: ' Grace@Navy.mil' });
  const x = N2_unwrap(a.v), y = N2_unwrap(b.v);
  return !!x && !!y && x.name === 'Ada Lovelace' && x.email === 'ada@acme.io' && y.name === 'Grace Hopper' && y.email === 'grace@navy.mil';
}
function N2_dedupeOk(s) {
  const r = N2_call(s, 'dedupe', N2_CLEAN()); if (!Array.isArray(r.v)) return false;
  const js = r.v.map(N2_unwrap); return js.length === 3 && new Set(js.map(j => j && j.email)).size === 3 && js[0] && js[0].name === 'Ada Lovelace' && js[1] && js[1].name === 'Grace Hopper';
}
function N2_domainOk(s) {
  const r = N2_call(s, 'byDomain', N2_CLEAN()); if (!Array.isArray(r.v) || r.v.length !== 1) return false;
  const j = N2_unwrap(r.v[0]); return !!j && j['acme.io'] === 2 && j['navy.mil'] === 2 && j['kernel.org'] === 1 && Object.keys(j).length === 3;
}
const N2_STARTER = [
  '// Five leads from a form. Two people signed up twice.',
  'const leads = [',
  '  { name: " ada LOVELACE ", email: "ADA@acme.io " }, { name: "Grace Hopper", email: "grace@navy.mil" },',
  '  { name: "ada lovelace", email: "ada@ACME.io" }, { name: "Linus", email: "linus@kernel.org" },',
  '  { name: "Grace H.", email: " Grace@Navy.mil" } ];',
  '',
  '// Mode "Run Once for Each Item": n8n calls this once per item, with that item\'s json.',
  'function normalize(json) {',
  '  return json;',
  '}',
  '',
  '// Mode "Run Once for All Items": gets every (already clean) item.',
  'function dedupe(items) {',
  '  return items;',
  '}',
  '',
  '// All Items again: one summary item, { "acme.io": 2, … }',
  'function byDomain(items) {',
  '  return [{ json: {} }];',
  '}',
  '',
  'const clean = leads.map(l => ({ json: normalize(l) }));',
  'console.log(JSON.stringify(clean.map(i => i.json)));',
  'console.log(dedupe(clean).length + " unique");'
].join('\n');
const N2_C1 = N2_STARTER.replace('function normalize(json) {\n  return json;\n}', 'function normalize(json) {\n  const name = json.name.trim().toLowerCase().replace(/(^|\\s)\\S/g, c => c.toUpperCase());\n  return { ...json, name, email: json.email.trim().toLowerCase() };\n}');
const N2_C2 = N2_C1.replace('function dedupe(items) {\n  return items;\n}', 'function dedupe(items) {\n  const seen = new Set();\n  return items.filter(i => !seen.has(i.json.email) && seen.add(i.json.email));\n}');
const N2_C3 = N2_C2.replace('function byDomain(items) {\n  return [{ json: {} }];\n}', 'function byDomain(items) {\n  const counts = {};\n  for (const i of items) {\n    const d = i.json.email.split("@")[1];\n    counts[d] = (counts[d] || 0) + 1;\n  }\n  return [{ json: counts }];\n}');

const N2_code = {
  id: 'code-node', title: 'The Code node, done right', mins: 8, needs: ['items', 'expressions'],
  goal: 'pick the right Code node mode and write transforms that clean, dedupe and summarise items.',
  cards: [
    { t: 'read', h: 'When no node does quite what you need',
      body: 'The leads list has messy names, odd capitals in emails and people who signed up twice. You could chain five nodes. Or you write ten lines in the [[Code node]].\n\nIt has two modes. **Run Once for All Items** gets every item as `$input.all()` and returns a list. **Run Once for Each Item** runs your code per item, with `$input.item` (or `$json`), and returns one item.\n\nIn n8n 2.x your code runs in a separate, locked-down [[task runner]], not inside n8n itself.',
      code: '// Run Once for All Items\nconst out = [];\nfor (const item of $input.all()) {\n  out.push({ json: { email: item.json.email.trim().toLowerCase() } });\n}\nreturn out;\n\n// Run Once for Each Item\nconst j = $input.item.json;\nreturn { json: { ...j, email: j.email.trim().toLowerCase() } };', lang: 'JavaScript' },
    { t: 'viz', h: 'Two modes, same three items', body: 'Watch how often your code runs in each mode.',
      nodes: {
        inp: { x: 100, y: 130, label: 'Input', sub: '3 items', kind: 'a' },
        code: { x: 390, y: 130, label: 'Code', w: 170, sub: 'All Items', kind: 'b' },
        out: { x: 690, y: 130, label: 'Output', sub: '?', kind: 'n' }
      },
      edges: [['inp', 'code'], ['code', 'out']],
      steps: [
        { cap: '**Run Once for All Items.** Your code runs once. `$input.all()` is the list of 3 items.', do: [['send', 'inp', 'code', '3 items'], ['set', 'code', { state: 'active' }], ['var', 'runs', 1]] },
        { cap: 'You return any number of items. Return 1 summary item, and 1 item leaves the node.', do: [['send', 'code', 'out', '1 item'], ['set', 'out', { sub: '1 item' }]] },
        { cap: 'Switch to **Run Once for Each Item**. Your code now sees one item at a time as `$input.item`.', do: [['set', 'code', { sub: 'Each Item' }], ['var', 'runs', null], ['set', 'out', { sub: '?' }]] },
        { cap: 'Three items in means three runs. Each returns exactly one item, so 3 items leave.', do: [['send', 'inp', 'code', 'item 0'], ['send', 'inp', 'code', 'item 1'], ['send', 'inp', 'code', 'item 2'], ['var', 'runs', 3], ['set', 'out', { sub: '3 items' }]] },
        { cap: 'The code runs in a [[task runner]] sandbox. Since n8n 2.0 it cannot read `$env` or the file system by default.', do: [['add', 'tr', { x: 390, y: 300, w: 220, label: 'Task runner', sub: 'no $env, no fs', kind: 'n', state: 'ok' }], ['link', 'code', 'tr', { dash: true }]] }
      ],
      predict: { at: 3, q: 'Mode **Run Once for Each Item**, 3 items in. How many times does your code run?', options: ['3 times, once per item', 'Once, with all 3 items', '3 times, but only the last output is kept', 'It depends on what you return'], answer: 0, why: 'Each Item mode is a per-item function: one run per item, one item back from each run. All Items mode runs once and you shape the whole list.' } },
    { t: 'quiz', q: 'You need to remove duplicate emails across all leads. Which mode do you pick?',
      options: ['Run Once for All Items', 'Run Once for Each Item', 'Either one, they see the same data', 'Neither, Code cannot compare items'], answer: 0,
      why: 'Finding duplicates means comparing items with each other. Only All Items mode sees the whole list at once.',
      whyNot: { 1: 'Each Item mode sees one item per run, so it cannot tell whether another item has the same email.', 2: 'They see different data: the whole list versus one item.', 3: 'Plain JavaScript compares items easily in All Items mode.' } },
    { t: 'cmds', list: ['Code', '$input', 'Remove Duplicates', 'NODE_FUNCTION_ALLOW_EXTERNAL', 'N8N_BLOCK_ENV_ACCESS_IN_NODE', 'N8N_RUNNERS_TASK_TIMEOUT'] },
    { t: 'play', kind: 'code', h: 'Try it: clean, dedupe and count leads',
      body: 'Write the three functions. `normalize` is per item; `dedupe` and `byDomain` get every item. Press Run after each change.',
      size: [800, 300],
      starter: N2_STARTER,
      expose: ['normalize', 'dedupe', 'byDomain'],
      view: s => {
        const n = N2_normOk(s), d = N2_dedupeOk(s), c = N2_domainOk(s), has = f => !!(s.api && typeof s.api[f] === 'function');
        const st = (ok, f) => ok ? 'ok' : has(f) && s.code ? 'warn' : undefined;
        return {
          nodes: {
            form: { x: 95, y: 150, label: 'Form', sub: '5 messy leads', w: 140, kind: 'a' },
            norm: { x: 300, y: 70, label: 'normalize()', w: 150, sub: n ? 'clean names, emails' : 'Each Item mode', kind: 'b', state: st(n, 'normalize') },
            dup: { x: 520, y: 70, label: 'dedupe()', w: 150, sub: d ? '3 unique' : 'All Items mode', kind: 'b', state: st(d, 'dedupe') },
            dom: { x: 520, y: 230, label: 'byDomain()', w: 150, sub: c ? '1 summary item' : 'All Items mode', kind: 'b', state: st(c, 'byDomain') },
            crm: { x: 720, y: 70, shape: 'db', w: 110, label: 'CRM', sub: d ? '3 rows' : '–', kind: 'c', state: d ? 'ok' : 'off' }
          },
          edges: [['form', 'norm'], ['norm', 'dup'], ['dup', 'crm'], ['norm', 'dom']],
          vars: { 'Code error': s.err ? s.err.slice(0, 40) : null }
        };
      },
      goals: [
        { text: '`normalize`: trim, title-case the name and lowercase the email', check: N2_normOk, solve: [N2_C1] },
        { text: '`dedupe`: keep the first lead per email, so 3 items remain', check: N2_dedupeOk, solve: [N2_C2] },
        { text: '`byDomain`: return 1 item counting leads per email domain', check: N2_domainOk, solve: [N2_C3] }
      ],
      hints: ['`json.email.trim().toLowerCase()`. For names, lowercase first, then capitalise each word.', 'Keep a `Set` of emails you have seen and `filter` items whose email is new.', 'Split each email on `"@"`, count into an object, and return `[{ json: counts }]`.'],
      done: 'In a real workflow, the Remove Duplicates and Summarize nodes do goals 2 and 3 with no code. The Code node shines for the odd job in between.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** a Code node that calls APIs with `fetch` (no credentials, no retries, no batching); reading secrets with `$env.API_KEY` (blocked by default since 2.0); one giant Code node nobody else can read.\n\n**Best practice:** use built-in nodes for I/O and Code only for reshaping data. Keep secrets in [[credential|credentials]]. Small, named Code nodes ("Normalize leads") make executions easy to debug.',
      points: ['`$input.all()`, `$input.first()`, `$input.item`', '`$(\'Node\').all()` to read another node', 'Return `[{ json }]` (All Items) or `{ json }` (Each Item)', 'Python works too, run by a native Python task runner'] },
    { t: 'quiz', kind: 'multi', q: 'Which are true for the Code node in n8n 2.x and 3.x?',
      options: ['It runs in a task runner, separate from the main n8n process', '`$env` is blocked by default', 'In All Items mode it returns a list of items', 'It can `require` any npm package out of the box'], answer: [0, 1, 2],
      why: 'Task runners are on by default since 2.0, and environment access from Code is blocked unless the admin allows it. All Items mode returns a list.',
      whyNot: { 3: 'Only built-in modules and packages the admin allows with `NODE_FUNCTION_ALLOW_EXTERNAL` can be required.' } },
    { t: 'recap', points: ['All Items mode: once, with `$input.all()`, return a list.', 'Each Item mode: once per item, with `$input.item`, return one item.', 'Code runs in a sandboxed [[task runner]]; no `$env` by default in 2.x.', 'Prefer built-in nodes; use Code to reshape, not to call APIs.'],
      cheat: [['$input.all()', 'every input item (All Items mode)'], ['$input.item.json', 'the current item (Each Item mode)'], ['return [{ json: {…} }]', 'All Items return shape'], ['NODE_FUNCTION_ALLOW_EXTERNAL=lodash', 'let Code require an npm package']] }
  ]
};

const N2 = { title: 'Triggers, logic and loops', desc: 'Stage 2. Start workflows from webhooks, branch and merge items, respect rate limits, and write Code nodes.', lessons: [N2_webhooks, N2_branch, N2_loops, N2_code] };

;
// Module 3: production. Errors, sub-workflows, self-hosting and queue mode. Every top-level name starts with N3_.

/* ---------- Lesson 8: errors ---------- */
// 10 invoices: #3 and #8 time out once (503), #6 always fails (400: bad VAT number).
function N3_errSim(v) {
  const r = { recovered: v.retry ? 2 : 0, ok: 0, toErr: 0, badRows: 0, alert: false, status: 'success', stopAt: null };
  for (let i = 1; i <= 10; i++) {
    const fails = i === 6 || ((i === 3 || i === 8) && !v.retry);
    if (!fails) { r.ok++; continue; }
    if (v.onError === 'Stop Workflow') { r.status = 'error'; r.stopAt = i; r.ok = 0; break; }
    if (v.onError === 'Continue') { r.badRows++; r.ok++; } else r.toErr++;
  }
  r.alert = r.status === 'error' && v.errWf;
  return r;
}
const N3_ERR_OPTS = ['Stop Workflow', 'Continue', 'Continue (using error output)'];

const N3_errors = {
  id: 'errors', title: 'When things fail', mins: 8, needs: 'loops',
  goal: 'make flaky steps retry, send bad items aside, and get alerted when a workflow fails.',
  cards: [
    { t: 'read', h: 'It failed at 3 a.m. and nobody knew',
      body: 'Your invoice sync ran every night for a month. Then the accounting API had a bad night, the workflow stopped at invoice 3, and nobody noticed for a week.\n\nn8n gives you three layers. Per node: [[Retry On Fail]] for blips, and **On Error** to decide what a failure does. Per workflow: an [[error workflow]] that runs whenever an execution fails.\n\nUse all three: retry what is temporary, set aside what is bad, and get told about everything else.',
      points: ['Retry On Fail: Max Tries (3), Wait Between Tries (1,000 ms)', 'On Error: Stop Workflow · Continue · Continue (using error output)', 'Workflow Settings → Error workflow: runs on any failed execution'] },
    { t: 'viz', h: 'One bad item, three outcomes', body: '5 items reach "Create invoice". Item 4 has an invalid VAT number.',
      nodes: {
        src: { x: 90, y: 120, label: 'Invoices', sub: '5 items', kind: 'a' },
        api: { x: 330, y: 120, label: 'Create invoice', w: 160, sub: 'On Error: ?', kind: 'c' },
        next: { x: 600, y: 60, label: 'Mark as sent', w: 150, sub: '', kind: 'b', state: 'off' },
        errp: { x: 600, y: 200, label: 'Log for review', w: 150, sub: 'error output', kind: 'd', state: 'off' },
        alert: { x: 330, y: 300, label: 'Error workflow', w: 160, sub: 'Slack alert', kind: 'e', state: 'off' }
      },
      edges: [['src', 'api'], ['api', 'next', 'success']],
      steps: [
        { cap: '**Stop Workflow** (the default). Item 4 fails with `400 Bad Request`, so the whole node fails and the execution ends as **Error**.', do: [['send', 'src', 'api', '5 items'], ['set', 'api', { state: 'bad', sub: 'On Error: Stop' }], ['var', 'execution', 'Error']] },
        { cap: 'Because the execution failed, the workflow\'s [[error workflow]] starts and posts the error to Slack.', do: [['set', 'alert', { state: 'ok', sub: 'alert sent' }], ['link', 'api', 'alert', { dash: true, tone: 'bad' }]] },
        { cap: 'Now **Continue (using error output)**. The node gains a second output just for failed items.', do: [['set', 'api', { state: undefined, sub: 'error output on' }], ['set', 'alert', { state: 'off', sub: 'Slack alert' }], ['unlink', 'api', 'alert'], ['link', 'api', 'errp', { label: 'error', tone: 'bad' }], ['var', 'execution', null]] },
        { cap: 'Run again: 4 items go to "Mark as sent", item 4 goes to "Log for review". The execution ends as Success.', do: [['send', 'api', 'next', '4 items'], ['send', 'api', 'errp', '1 item', 'bad'], ['set', 'next', { state: 'ok', sub: '4 items' }], ['set', 'errp', { state: 'ok', sub: '1 item' }], ['var', 'execution', 'Success']] },
        { cap: 'And the error workflow? It did **not** run. You handled the failure, so to n8n there was no failure to report.', do: [['set', 'alert', { state: 'off', sub: 'did not run' }], ['focus', 'alert']] }
      ],
      predict: { at: 4, q: 'With the error output handling item 4, does the error workflow send a Slack alert?', options: ['No: the execution succeeded, so it never starts', 'Yes: any failed item triggers it', 'Yes, but only after 3 retries', 'Only if item 4 is the last item'], answer: 0, why: 'The error workflow only starts when an execution ends in Error. Continue and error outputs turn failures into normal data, so you must alert from that branch yourself if you care.' } },
    { t: 'quiz', q: 'A node calls an API that sometimes times out but works on the second try. What is the right first fix?',
      options: ['Turn on Retry On Fail on that node', 'Set On Error to Continue', 'Add an error workflow', 'Wrap the call in a Code node with try/catch'], answer: 0,
      why: 'Timeouts are temporary, so trying again fixes them. Retry On Fail does that with no extra nodes.',
      whyNot: { 1: 'Continue would skip the item instead of trying again, so the data is lost.', 2: 'An error workflow tells you about failures; it does not prevent them.', 3: 'That reinvents Retry On Fail with more code and no settings in the UI.' } },
    { t: 'cmds', list: ['On Error', 'Error Trigger', 'Stop and Error', 'EXECUTIONS_DATA_SAVE_ON_ERROR', 'Retry On Fail'] },
    { t: 'play', kind: 'controls', h: 'Try it: make the invoice sync robust',
      body: 'Ten invoices. **#3 and #8 time out once** (503). **#6 always fails** (400, invalid VAT number). Change settings, then Run.',
      size: [800, 320],
      init: () => ({ v: { retry: false, onError: 'Stop Workflow', errWf: false }, res: null }),
      controls: [
        { id: 'retry', type: 'toggle', label: 'Retry On Fail' },
        { id: 'onError', type: 'select', label: 'On Error', options: N3_ERR_OPTS },
        { id: 'errWf', type: 'toggle', label: 'Error workflow: Slack alert' },
        { id: 'run', type: 'button', label: 'Run workflow', run(s, io) { s.res = N3_errSim(s.v); io.send('src', 'api', '10 items'); if (s.res.ok) io.send('api', 'next', s.res.ok + ' items', s.res.badRows ? 'warn' : 'ok'); if (s.res.toErr) io.send('api', 'errp', '1 item', 'bad'); if (s.res.alert) io.send('etrig', 'slack', 'alert', 'bad'); } }
      ],
      update(s) { s.res = null; },
      readout: s => { const r = s.res; return r ? [['Execution', r.status === 'error' ? 'Error at invoice #' + r.stopAt : 'Success'], ['Retried and fixed', r.recovered], ['Sent to error output', r.toErr], ['Bad rows written', r.badRows], ['Slack alert', r.alert ? 'sent' : 'none']] : [['Execution', 'press Run']]; },
      view: s => {
        const r = s.res, eo = s.v.onError === 'Continue (using error output)';
        const nodes = {
          src: { x: 90, y: 90, label: 'Invoices', sub: '10 items', kind: 'a' },
          api: { x: 320, y: 90, label: 'Create invoice', w: 160, sub: s.v.retry ? 'retry 3× · 1 s' : 'no retry', kind: 'c', state: r ? (r.status === 'error' ? 'bad' : r.badRows ? 'warn' : 'ok') : undefined },
          next: { x: 590, y: 50, label: 'Mark as sent', w: 150, sub: r ? r.ok + ' items' + (r.badRows ? ', ' + r.badRows + ' bad' : '') : '', kind: 'b', state: r ? (r.status === 'error' ? 'off' : r.badRows ? 'warn' : 'ok') : undefined },
          etrig: { x: 320, y: 260, label: 'Error Trigger', w: 160, sub: s.v.errWf ? 'error workflow' : 'not set', kind: 'e', state: s.v.errWf ? (r && r.alert ? 'ok' : undefined) : 'off' },
          slack: { x: 590, y: 260, label: 'Slack', w: 150, sub: r && r.alert ? 'alert posted' : 'alert', kind: 'e', state: s.v.errWf ? (r && r.alert ? 'ok' : undefined) : 'off' }
        };
        const edges = [['src', 'api'], ['api', 'next', 'success'], ['etrig', 'slack']];
        if (eo) { nodes.errp = { x: 590, y: 150, label: 'Log for review', w: 150, sub: r ? r.toErr + ' item' : 'error output', kind: 'd', state: r && r.toErr ? 'ok' : undefined }; edges.push(['api', 'errp', { label: 'error', tone: 'bad' }]); }
        return { nodes, edges };
      },
      goals: [
        { text: 'Make the two timeouts (#3, #8) succeed with Retry On Fail', check: s => !!s.res && s.res.recovered === 2, solve: [{ retry: true }, 'run'] },
        { text: 'Send the bad invoice to an error output, so the run ends as Success', check: s => !!s.res && s.res.toErr === 1 && s.res.status === 'success', solve: [{ onError: 'Continue (using error output)' }, 'run'] },
        { text: 'Get a Slack alert when the run fails: error workflow on, On Error back to Stop', check: s => !!s.res && s.res.alert, solve: [{ onError: 'Stop Workflow', errWf: true }, 'run'] }
      ],
      hints: ['Timeouts are temporary. Which setting simply tries again?', 'Only one On Error option gives the node a second output for failed items.', 'The error workflow runs only when an execution fails. With error output on, nothing fails.'],
      done: 'Try On Error = Continue: the bad invoice\'s error JSON flows into "Mark as sent" as if it were data. That is why Continue (using error output) is usually the better choice.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** On Error = Continue everywhere "so it never fails". The workflow is always green, and broken data flows on silently.\n\n**Best practice:** one shared error workflow for every production workflow. Retry temporary errors. Route bad items to a review step. Use **Stop And Error** to fail on purpose when your own checks fail, so the alert fires.',
      code: '// Error workflow: Error Trigger → Slack\n🚨 {{ $json.workflow.name }} failed\nNode: {{ $json.execution.lastNodeExecuted }}\nError: {{ $json.execution.error.message }}\nOpen: {{ $json.execution.url }}', lang: 'n8n expression' },
    { t: 'read', h: 'Fixing a failed run, step by step',
      body: 'The alert fired. Open the run from the **Executions** list: every node shows the exact input and output it had, and the failed node is marked red.\n\nClick **Debug in editor** (Copy to editor on some plans). n8n loads that run\'s data into the editor as [[pinned data]], so you can fix the node and test it on the real failing input, without calling the trigger again.\n\nThen go back to the failed execution and **Retry** it.',
      points: ['Retry with currently saved workflow: re-runs from the failed node using your fixed version', 'Retry with original workflow: re-runs the version that failed, for a passing outage', 'Filter Executions by status Error to find every run that needs a retry', 'Workflow Settings → Save failed executions: keep them, or you have nothing to debug'] },
    { t: 'quiz', kind: 'order', q: 'Order these from "closest to the failing node" to "last line of defence".',
      items: ['Retry On Fail on the node', 'On Error: Continue (using error output) to a review branch', 'Stop And Error when your own checks fail', 'Error workflow posts the failure to Slack'],
      why: 'First try again. Then set bad items aside. Fail loudly on purpose when data is wrong. The error workflow catches whatever still makes an execution fail.' },
    { t: 'recap', points: ['[[Retry On Fail]] fixes temporary errors: timeouts, 429s, 503s.', 'On Error decides what a failure does: stop, continue, or an [[error output]].', 'The [[error workflow]] runs only when an execution fails.', 'Never hide failures with Continue; route and log them.'],
      cheat: [['Settings → Retry On Fail', 'Max Tries 3, Wait 1,000 ms'], ['Executions → Retry with currently saved workflow', 're-run a failed execution after your fix'], ['Settings → On Error', 'Stop / Continue / error output'], ['Workflow Settings → Error workflow', 'pick a workflow that starts with Error Trigger'], ['{{ $json.execution.error.message }}', 'the error text, in the error workflow']] }
  ]
};

/* ---------- Lesson 9: sub-workflows ---------- */
function N3_subSim(v) {
  const runs = v.mode === 'Run once for each item' ? 3 : 1;
  if (!v.wait) return { runs, back: 'own', scored: false };
  return { runs, back: v.pub ? 'v2' : 'v1', scored: v.pub };
}

const N3_sub = {
  id: 'sub-workflows', title: 'Sub-workflows and reuse', mins: 7, needs: 'errors',
  goal: 'split a big workflow into reusable sub-workflows and pass items in and out.',
  cards: [
    { t: 'read', h: 'The same 12 nodes, copied into 5 workflows',
      body: 'Lead scoring lives in five workflows. You fix a bug in one copy and the other four stay broken.\n\nMove it into a [[sub-workflow]]. It starts with the **When Executed by Another Workflow** trigger, where you define the input fields it expects. Any workflow calls it with the **Execute Sub-workflow** node.\n\nWhat the sub-workflow\'s **last node** outputs comes back to the caller, as that node\'s output items.',
      analogy: 'A sub-workflow is a function. The trigger is its parameter list, the last node is its return value, and Execute Sub-workflow is the call.' },
    { t: 'viz', h: 'Calling a sub-workflow', body: 'The parent has 3 leads. The child scores leads.',
      nodes: {
        p1: { x: 90, y: 100, label: 'New leads', sub: '3 items', kind: 'a' },
        call: { x: 300, y: 100, label: 'Execute Sub-wf', w: 160, sub: 'Score lead', kind: 'b' },
        p2: { x: 520, y: 100, label: 'Update CRM', w: 140, sub: '', kind: 'c', state: 'off' },
        child: { x: 400, y: 280, shape: 'group', w: 640, h: 120, label: 'Sub-workflow: Score lead', kind: 'n' },
        ct: { x: 200, y: 290, label: 'When Executed', w: 170, sub: 'inputs: email, name', kind: 'd' },
        cs: { x: 420, y: 290, label: 'Score', w: 130, sub: 'rules + AI', kind: 'b' },
        cl: { x: 610, y: 290, label: 'Return', w: 130, sub: 'last node', kind: 'c' }
      },
      edges: [['p1', 'call'], ['call', 'p2'], ['ct', 'cs'], ['cs', 'cl']],
      steps: [
        { cap: 'The parent reaches **Execute Sub-workflow** with 3 items. Mode: **Run once with all items**.', do: [['send', 'p1', 'call', '3 items'], ['set', 'call', { state: 'active' }], ['var', 'mode', 'all items']] },
        { cap: 'n8n starts the child once and hands it all 3 items through its trigger. The child is its own execution.', do: [['send', 'call', 'ct', '3 items'], ['set', 'ct', { state: 'ok' }], ['var', 'child runs', 1]] },
        { cap: 'The child scores each lead. Its **last node** outputs 3 items with a `score` field.', do: [['send', 'ct', 'cs'], ['send', 'cs', 'cl', '3 items'], ['set', 'cl', { state: 'ok', sub: '3 items + score' }]] },
        { cap: 'Those items come back as the output of Execute Sub-workflow. The parent goes on with scored leads.', do: [['send', 'cl', 'call', '3 items', 'ok'], ['send', 'call', 'p2', '3 items'], ['set', 'p2', { state: 'ok', sub: 'with scores' }]] },
        { cap: 'Mode **Run once for each item** starts the child once per lead: 3 child executions, one item each.', do: [['var', 'mode', 'each item'], ['var', 'child runs', 3], ['set', 'call', { sub: 'once per item' }]] }
      ],
      predict: { at: 4, q: 'Switch the mode to **Run once for each item**. How many child executions do 3 leads start?', options: ['3', '1', '0, the child needs a trigger per item', 'It depends on the child\'s last node'], answer: 0, why: 'Each item mode calls the child separately for every item. That is handy when the child must treat one lead at a time, at the cost of more executions.' } },
    { t: 'quiz', q: 'You edited the child sub-workflow but did not publish it. The parent runs in production. Which child version runs?',
      options: ['The last published version', 'Your newest draft', 'Neither; the call fails until you publish', 'The draft, but only in test runs'], answer: 0,
      why: 'Since n8n 2.0, parent workflows call the published version of a sub-workflow. Drafts are invisible to them, so publish the child after you change it.',
      whyNot: { 1: 'Drafts do not run from other workflows. That keeps half-finished edits out of production.', 2: 'It does not fail: the old published version keeps running, which can be just as confusing.', 3: 'Parents call the published version. Test the child on its own while you edit it.' } },
    { t: 'cmds', list: ['Execute Sub-workflow', 'When Executed by Another Workflow'] },
    { t: 'play', kind: 'controls', h: 'Try it: call the scoring sub-workflow',
      body: 'The child has a published **v1** (no score) and a draft **v2** that adds `score`. The parent sends 3 leads. Change settings, then Run.',
      size: [800, 300],
      init: () => ({ v: { mode: 'Run once with all items', wait: true, pub: false }, res: null }),
      controls: [
        { id: 'mode', type: 'select', label: 'Mode', options: ['Run once with all items', 'Run once for each item'] },
        { id: 'wait', type: 'toggle', label: 'Wait for sub-workflow completion', value: true },
        { id: 'pub', type: 'toggle', label: 'Publish child draft (v2)' },
        { id: 'run', type: 'button', label: 'Run parent', run(s, io) { s.res = N3_subSim(s.v); io.send('p1', 'call', '3 items'); io.send('call', 'ct', s.res.runs === 3 ? '3 calls' : '1 call'); if (s.v.wait) io.send('cl', 'call', '3 items', s.res.scored ? 'ok' : 'warn'); io.send('call', 'p2', '3 items'); } }
      ],
      update(s) { s.res = null; },
      readout: s => { const r = s.res; return r ? [['Child executions', r.runs], ['Child version', s.v.pub ? 'v2 (published)' : 'v1'], ['Parent continues with', r.back === 'own' ? 'its own 3 items' : r.scored ? '3 scored leads' : '3 leads, no score']] : [['Parent', 'press Run']]; },
      view: s => {
        const r = s.res;
        return {
          nodes: {
            p1: { x: 90, y: 70, label: 'New leads', sub: '3 items', kind: 'a' },
            call: { x: 310, y: 70, label: 'Execute Sub-wf', w: 160, sub: s.v.wait ? 'waits' : 'fire and forget', kind: 'b', state: r ? 'ok' : undefined },
            p2: { x: 560, y: 70, label: 'Update CRM', w: 150, sub: r ? (r.back === 'own' ? 'own items' : r.scored ? 'scored leads' : 'no score!') : '', kind: 'c', state: r ? (r.back === 'own' || r.scored ? 'ok' : 'warn') : undefined },
            grp: { x: 400, y: 230, shape: 'group', w: 660, h: 110, label: 'Score lead · live: ' + (s.v.pub ? 'v2' : 'v1'), kind: 'n' },
            ct: { x: 200, y: 240, label: 'When Executed', w: 170, sub: r ? r.runs + ' execution' + (r.runs > 1 ? 's' : '') : 'trigger', kind: 'd', state: r ? 'ok' : undefined },
            cs: { x: 420, y: 240, label: s.v.pub ? 'Score (v2)' : 'Tag (v1)', w: 150, sub: s.v.pub ? 'adds score' : 'no score', kind: 'b' },
            cl: { x: 620, y: 240, label: 'Return', w: 130, sub: 'last node', kind: 'c' }
          },
          edges: [['p1', 'call'], ['call', 'p2'], ['call', 'ct', { dash: true }], ['ct', 'cs'], ['cs', 'cl']]
        };
      },
      goals: [
        { text: 'Get scored leads back: publish the child\'s v2, then run', check: s => !!s.res && s.res.scored, solve: [{ pub: true }, 'run'] },
        { text: 'Run the child once per lead: 3 child executions', check: s => !!s.res && s.res.runs === 3, solve: [{ mode: 'Run once for each item' }, 'run'] },
        { text: 'Fire and forget: stop waiting, so the parent continues with its own items', check: s => !!s.res && s.res.back === 'own', solve: [{ wait: false }, 'run'] }
      ],
      hints: ['The parent only ever calls the published version.', 'Look at the Mode setting.', 'Without waiting, the parent does not get the child\'s output; it passes on its own input.'],
      done: 'Fire and forget suits slow side jobs (send a report, archive files). Wait when the parent needs the result.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** a child that "accepts all data" and reads whatever fields happen to arrive. Rename one field in a parent and the child silently breaks.\n\n**Best practice:** in the trigger, **define the input fields** with types. Keep children small and named for one job. Give them their own error handling. Publish them, and each new version, on purpose.',
      code: 'When Executed by Another Workflow\n  Input data mode: Define using fields below\n    email   String\n    name    String\n    source  String\n\nParent → Execute Sub-workflow\n  Workflow: Score lead (from list)\n  Mode: Run once with all items\n  Options → Wait For Sub-Workflow Completion: on', lang: 'n8n settings' },
    { t: 'quiz', kind: 'mcq', q: 'What does the parent get back from a sub-workflow that it waits for?',
      options: ['The output items of the child\'s last node', 'The child\'s trigger input, unchanged', 'Only a success or failure flag', 'Every node\'s output in the child'], answer: 0,
      why: 'Like a function return value, the output of the last node that ran in the child becomes the Execute Sub-workflow node\'s output.',
      whyNot: { 1: 'That is what happens when you do not wait: the parent keeps its own items.', 2: 'You get real items, not just a status.', 3: 'Only the last node\'s output comes back. Use the child\'s execution log to see the rest.' } },
    { t: 'recap', points: ['A [[sub-workflow]] is a function: trigger = inputs, last node = return.', 'All items mode = one child run; each item mode = one per item.', 'Parents call the published version, so publish the child after edits.', 'Define input fields so changes in callers cannot break it quietly.'],
      cheat: [['When Executed by Another Workflow', 'the child\'s trigger'], ['Execute Sub-workflow', 'call a child from the parent'], ['Mode: Run once for each item', 'one child execution per item'], ['Wait For Sub-Workflow Completion', 'off = fire and forget']] }
  ]
};

/* ---------- Lesson 10: self-hosting ---------- */
const N3_KEY = 'Xq3vT8pL2mN9rK4w';
const N3_IMG = /^(docker\.n8n\.io\/)?n8nio\/n8n(:[\w.-]+)?$/;
function N3_inst(s, name) { return s.cons[name]; }
// docker ps: the real columns. The n8n image's entrypoint is tini -- /docker-entrypoint.sh; docker cuts COMMAND to 20 characters.
const N3_hex = (t, n) => { let h = 2166136261, o = ''; while (o.length < n) { for (const ch of t + o.length) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; o += h.toString(16).padStart(8, '0'); } return o.slice(0, n); };
function N3_ps(s, all) {
  const rows = [['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES']];
  for (const [n, c] of Object.entries(s.cons)) { if (!c.up && !all) continue; const old = !c.at;
    rows.push([(c.id || N3_hex(n, 64)).slice(0, 12), c.image || 'docker.n8n.io/n8nio/n8n:3.6.8', '"tini -- /docker-ent…"', old ? '3 weeks ago' : 'About a minute ago', c.up ? (old ? 'Up 3 weeks' : 'Up About a minute') : 'Exited (1) About a minute ago', c.up && (old || c.port) ? '0.0.0.0:' + (c.port || '5678->5678') + '/tcp' : '', n]); }
  const wd = rows[0].map((_, i) => Math.max(...rows.map(r => r[i].length)));
  return rows.map(r => r.map((x, i) => i === r.length - 1 ? x : x.padEnd(wd[i])).join('   ')).join('\n');
}
function N3_data(s, c) { return c.vol ? s.vols[c.vol] : c.own; }
function N3_run(m, s) {
  const w = N2_words(m[0]).slice(2); let name = null, vol = null, image = null, port = null; const env = {};
  for (let i = 0; i < w.length; i++) {
    const a = w[i];
    if (a === '--name') name = w[++i];
    else if (a.startsWith('--name=')) name = a.slice(7);
    else if (a === '-v' || a === '--volume') { const v = (w[++i] || '').split(':'); if (v[1] === '/home/node/.n8n') vol = v[0]; }
    else if (a === '-e' || a === '--env') { const e = w[++i] || ''; const k = e.indexOf('='); if (k > 0) env[e.slice(0, k)] = e.slice(k + 1); }
    else if (a === '-p' || a === '--publish') { const pp = (w[++i] || '').split(':'); if (pp.length === 2) port = pp[0] + '->' + pp[1]; }
    else if (/^-/.test(a)) continue;
    else if (!image) image = a;
  }
  if (!image || !N3_IMG.test(image)) return { err: 'Unable to find image \'' + (image || '') + '\' locally. Use docker.n8n.io/n8nio/n8n' };
  name = name || 'n8n_' + (Object.keys(s.cons).length + 1);
  if (s.cons[name]) return { err: 'docker: Error response from daemon: Conflict. The container name "/' + name + '" is already in use. Remove it with: docker rm -f ' + name };
  if (vol && !s.vols[vol]) s.vols[vol] = { workflows: 0, creds: 0, key: null, credKey: null };
  const c = { id: N3_hex(name + Object.keys(s.cons).length, 64), image, port, at: (s.clock = (s.clock || 0) + 1), vol, env, own: vol ? null : { workflows: 0, creds: 0, key: 'k' + Math.random().toString(36).slice(2, 12), credKey: null }, up: true, log: '' };
  const d = N3_data(s, c);
  if (env.N8N_ENCRYPTION_KEY && d.key && env.N8N_ENCRYPTION_KEY !== d.key) { c.up = false; c.log = 'Error: Mismatching encryption keys. The encryption key in the settings file /home/node/.n8n/config does not match the N8N_ENCRYPTION_KEY env var. Please make sure both keys match.'; }
  else if (!d.key) d.key = env.N8N_ENCRYPTION_KEY || 'k' + Math.random().toString(36).slice(2, 12);
  if (c.up) c.log = 'Initializing n8n process\nn8n ready on ::, port 5678\nVersion: 3.6.8\n\nEditor is now accessible via:\nhttp://localhost:5678';
  if (c.up && env.DB_TYPE === 'postgresdb') { s.pg = true; c.log = 'DB: postgresdb at ' + (env.DB_POSTGRESDB_HOST || 'localhost') + '\n' + c.log; }
  s.cons[name] = c;
  if (c.up && vol && env.N8N_ENCRYPTION_KEY === N3_KEY) s.newOk = name;
  // docker run -d prints the new container's full ID, even when the process inside dies a moment later
  return c.id + (c.up ? '' : '\n(Lab: the container exited right away. docker ps -a shows it as Exited (1); docker logs ' + name + ' says why.)');
}
function N3_exec(m, s) {
  const name = m[1], rest = m[2].trim(), c = s.cons[name];
  if (!c) return { err: 'Error response from daemon: No such container: ' + name };
  if (!c.up) return { err: 'Error response from daemon: container ' + name + ' is not running' };
  const d = N3_data(s, c);
  if (/^cat\s+\/home\/node\/\.n8n\/config$/.test(rest)) return JSON.stringify({ encryptionKey: d.key }, null, 2);
  const cli = /^n8n\s+((?:ex|im)port:(?:workflow|credentials))\b\s*(.*)$/.exec(rest);
  if (cli) {
    const [, op, argStr] = cli, isEx = op.startsWith('export'), isWf = op.endsWith('workflow'), what = isWf ? 'workflows' : 'credentials';
    const f = {}; let bad = null;
    N2_words(argStr).forEach(t => { const k = /^(-o|--[\w]+)(?:=(.*))?$/.exec(t); if (!k) { if (f._last) f[f._last] = t; else bad = bad || t; f._last = null; return; } const name = k[1] === '-o' ? '--output' : k[1]; f[name] = k[2] !== undefined ? k[2] : true; f._last = k[2] === undefined && /^--(output|input|id|projectId|userId|activeState|version)$/.test(name) ? name : null; });
    delete f._last;
    const allowed = isEx ? ['--all', '--backup', '--id', '--output', '--pretty', '--separate', '--projectId'].concat(isWf ? ['--version', '--published'] : ['--decrypted']) : ['--input', '--separate', '--projectId', '--userId', '--skipMigrationChecks'].concat(isWf ? ['--activeState'] : []);
    const unknown = Object.keys(f).find(k => !allowed.includes(k));
    if (unknown) return { err: 'Error: Nonexistent flag: ' + unknown + '\nSee more help with --help. Flags for ' + op + ': ' + allowed.join(' ') };
    if (bad) return { err: 'Error: Unexpected argument: ' + bad + '. Pass paths with --' + (isEx ? 'output' : 'input') + '=<path>' };
    if (isEx) {
      if (f['--backup']) { f['--all'] = f['--pretty'] = f['--separate'] = true; }
      if (!f['--all'] && !f['--id']) return { err: 'Either option "--all" or "--id" must be set.' };
      if (typeof f['--output'] !== 'string') return { err: 'You must inform an output file or directory: --output=<path>' + (f['--separate'] ? ' (a directory, because of --separate)' : '') };
      const n = f['--id'] ? 1 : isWf ? d.workflows : d.creds;
      if (isWf) c.exW = n; else { c.exC = n; c.exKey = f['--decrypted'] ? 'plain' : d.key; }
      return 'Successfully exported ' + n + ' ' + (n === 1 ? what.slice(0, -1) : what) + (f['--separate'] ? ' as separate files into ' + f['--output'] : ' into ' + f['--output']) + '.' +
        (!isWf ? (f['--decrypted'] ? '\nWarning: these files hold your secrets in plain text. Delete them after use.' : '\n(Still encrypted with this instance\'s key.)') : '') + (f['--id'] ? '\nOnly one ' + what.slice(0, -1) + ': use --backup to export everything.' : '');
    }
    if (typeof f['--input'] !== 'string') return { err: 'An input file or directory with --input must be provided' };
    if (!c.backup) return { err: 'An error occurred while importing ' + what + ': no files found at ' + f['--input'] + '. Did you docker cp the backup in?' };
    if (!f['--separate'] && /\/$/.test(f['--input'])) return { err: 'An error occurred while importing ' + what + ': EISDIR: illegal operation on a directory. Add --separate to import every file in a folder.' };
    if (isWf) { d.workflows = Math.max(d.workflows, c.backup.workflows); return 'Successfully imported ' + c.backup.workflows + ' workflows. (Same IDs are overwritten; imported workflows are unpublished.)'; }
    d.creds = c.backup.creds; d.credKey = c.backup.key === 'plain' ? d.key : c.backup.key;
    return 'Successfully imported ' + c.backup.creds + ' credentials.' + (d.credKey === d.key ? '\nCheck: ' + c.backup.creds + ' of ' + c.backup.creds + ' credentials decrypt. ✓' : '\nCheck: Credentials could not be decrypted. The likely reason is that a different "encryptionKey" was used to encrypt the data.');
  }
  if (/^n8n\s+(?:license:info)$/.test(rest)) return 'Plan: Community (no license key)';
  if (/^n8n\s+--version$/.test(rest)) return '3.6.8';
  return { err: 'exec: unknown command in this sandbox: ' + rest };
}
function N3_cp(m, s) {
  const a = m[1], b = m[2], from = /^([\w-]+):(\/\S+)$/.exec(a), to = /^([\w-]+):(\/\S+)$/.exec(b);
  if (from) { const c = s.cons[from[1]]; if (!c) return { err: 'Error: No such container: ' + from[1] }; if (c.exW === undefined && c.exC === undefined) return { err: 'Error: Could not find the file ' + from[2] + ' in container ' + from[1] + '. Export first.' }; s.host = { workflows: c.exW || 0, creds: c.exC || 0, key: c.exKey || null }; return 'Successfully copied ' + (s.host.workflows + s.host.creds) + ' files to ' + b; }
  if (to) { const c = s.cons[to[1]]; if (!c) return { err: 'Error: No such container: ' + to[1] }; if (!s.host) return { err: 'lstat ' + a + ': no such file or directory' }; c.backup = Object.assign({}, s.host); return 'Successfully copied ' + (s.host.workflows + s.host.creds) + ' files to ' + to[1] + ':' + to[2]; }
  return { err: 'docker cp needs a container side, like n8n:/home/node/backup' };
}
const N3_SOLVE_BACKUP = ['docker exec -u node n8n n8n export:workflow --backup --output=/home/node/backup/workflows/', 'docker exec n8n n8n export:credentials --backup --output=/home/node/backup/credentials/', 'docker cp n8n:/home/node/backup ./backup', 'docker exec n8n cat /home/node/.n8n/config'];
const N3_SOLVE_NEW = ['docker rm -f n8n', 'docker run -d --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n -e N8N_ENCRYPTION_KEY=' + N3_KEY + ' docker.n8n.io/n8nio/n8n'];
const N3_SOLVE_RESTORE = ['docker cp ./backup n8n:/home/node/backup', 'docker exec n8n n8n import:workflow --separate --input=/home/node/backup/workflows/', 'docker exec n8n n8n import:credentials --separate --input=/home/node/backup/credentials/'];
const N3_restored = s => { const c = s.newOk && s.cons[s.newOk]; if (!c || !c.up || !c.vol) return false; const d = s.vols[c.vol]; return d.workflows === 3 && d.creds === 2 && d.credKey === d.key; };

const N3_self = {
  id: 'self-host', title: 'Self-host n8n like an operator', mins: 9, needs: 'webhooks',
  goal: 'run n8n in Docker with persistent data and a pinned encryption key, and back it up and restore it.',
  cards: [
    { t: 'read', h: 'The container restarted. Where did everything go?',
      body: 'A teammate started n8n with `docker run` and no volume. Three weeks of workflows lived inside the container. A routine `docker rm` and update later, they were gone.\n\nn8n keeps everything in `/home/node/.n8n`: the SQLite database, settings, and the [[encryption key]] that locks every saved [[credential]]. Mount a [[Docker volume]] there and it survives any container.\n\nFor real use, add [[Postgres]], a [[reverse proxy]] for HTTPS, and a fixed `N8N_ENCRYPTION_KEY`.',
      points: ['`-v n8n_data:/home/node/.n8n`: data outlives the container', '`N8N_ENCRYPTION_KEY`: same key everywhere, or credentials cannot be read', '`DB_TYPE=postgresdb`: the production database', '`N8N_WEBHOOK_URL`, `GENERIC_TIMEZONE`: public URL and schedule time zone'] },
    { t: 'viz', h: 'What lives where', body: 'One container, its data folder, and `docker rm`.',
      nodes: {
        proxy: { x: 100, y: 90, label: 'Caddy / nginx', w: 150, sub: 'HTTPS :443', kind: 'n' },
        n8n: { x: 360, y: 90, label: 'n8n container', w: 160, sub: 'port 5678', kind: 'b' },
        data: { x: 360, y: 260, shape: 'db', w: 190, label: '/home/node/.n8n', sub: 'inside container', kind: 'd', state: 'warn' },
        pg: { x: 650, y: 90, shape: 'db', w: 130, label: 'Postgres', sub: 'not yet', kind: 'c', state: 'off' }
      },
      edges: [['proxy', 'n8n', 'N8N_WEBHOOK_URL'], ['n8n', 'data']],
      steps: [
        { cap: 'No volume: `/home/node/.n8n` (database, config, encryption key) lives **inside** the container.', do: [['focus', 'n8n', 'data'], ['var', 'volume', 'none']] },
        { cap: '`docker rm n8n`, for an update. The container is deleted, and its insides with it.', do: [['set', 'n8n', { state: 'off', sub: 'removed' }]] },
        { cap: 'Workflows, credentials and the key are gone. A new container starts empty, with a **new** key.', do: [['set', 'data', { state: 'bad', sub: 'deleted' }]] },
        { cap: 'Now with `-v n8n_data:/home/node/.n8n`. The folder lives in a Docker volume, outside any container.', do: [['set', 'data', { state: 'ok', label: 'volume n8n_data', sub: '→ /home/node/.n8n' }], ['set', 'n8n', { state: undefined, sub: 'port 5678' }], ['var', 'volume', 'n8n_data']] },
        { cap: 'Remove and recreate the container: it mounts the same volume and finds everything, key included.', do: [['set', 'n8n', { state: 'ok', sub: 'new container' }], ['send', 'data', 'n8n', 'same data']] },
        { cap: 'In production, move the database to [[Postgres]] (`DB_TYPE=postgresdb`). The volume still holds the config and key.', do: [['set', 'pg', { state: 'ok', sub: 'workflows, runs' }], ['link', 'n8n', 'pg', 'DB_TYPE']] }
      ],
      predict: { at: 2, q: 'The container had no volume, and you just removed it. What happens to the workflows and the encryption key?', options: ['Both are gone; the next container starts empty', 'They stay in the image', 'n8n saved them to the cloud', 'Only the credentials are lost'], answer: 0, why: 'Without a volume, `/home/node/.n8n` is part of the container\'s writable layer. Delete the container and it is gone: workflows, executions, credentials and the key that decrypts them.' } },
    { t: 'quiz', q: 'You move to a new server and import your exported credentials. n8n says they "could not be decrypted". What is missing?',
      options: ['The new instance needs the old encryption key (`N8N_ENCRYPTION_KEY`)', 'You must re-run `npm install`', 'Credentials cannot be exported at all', 'Postgres must be installed first'], answer: 0,
      why: 'Exported credentials stay encrypted with the old instance\'s key. Start the new instance with that same key, and they decrypt.',
      whyNot: { 1: 'Packages have nothing to do with it. It is a key mismatch.', 2: '`n8n export:credentials` works; the files are just encrypted.', 3: 'SQLite or Postgres both work. The key is what is different.' } },
    { t: 'cmds', list: ['docker ps', 'docker exec', 'n8n export:workflow', 'n8n export:credentials', 'cat', 'docker cp', 'ls', 'docker rm', 'docker stop', 'docker volume create', 'docker volume ls', 'docker run', 'docker logs', 'docker pull', 'n8n import:workflow', 'n8n import:credentials', 'N8N_ENCRYPTION_KEY', 'DB_TYPE'], body: 'Every command the rescue uses, in the order you will type them. Flags tagged USED HERE appear in the lab.' },
    { t: 'play', kind: 'terminal', h: 'Try it: rescue and rebuild an instance',
      body: 'Container `n8n` runs with **no volume** and holds 3 workflows and 2 credentials. Back them up, rebuild it properly, then restore.',
      size: [800, 280], prompt: 'ops@server:~$',
      welcome: 'docker ps → n8n (docker.n8n.io/n8nio/n8n:3.6.8) Up 3 weeks, no volume mounted.',
      init: () => ({ cons: { n8n: { vol: null, env: {}, own: { workflows: 3, creds: 2, key: N3_KEY, credKey: N3_KEY }, up: true, log: 'n8n ready on ::, port 5678' } }, vols: {}, host: null, newOk: null, sawKey: false, pg: false }),
      cmds: [
        { re: /^docker\s+ps(\s+-a)?$/i, help: 'docker ps', desc: 'list containers', run: (m, s) => N3_ps(s, !!m[1]) },
        { re: /^docker\s+exec\s+(?:(?:-it|-ti|-i|-t|-u\s+node|--user(?:=|\s+)node)\s+)*([\w-]+)\s+(.+)$/i, help: 'docker exec n8n n8n export:workflow --backup --output=/home/node/backup/workflows/', desc: 'run a command (n8n CLI, cat) inside a container', run(m, s) { const r = N3_exec(m, s); if (/cat\s+\/home\/node\/\.n8n\/config/.test(m[2])) s.sawKey = true; return r; } },
        { re: /^docker\s+cp\s+(\S+)\s+(\S+)$/i, help: 'docker cp n8n:/home/node/backup ./backup', desc: 'copy files between a container and the host', run: N3_cp },
        { re: /^docker\s+rm\s+(?:-f\s+)?([\w-]+)$/i, help: 'docker rm -f n8n', desc: 'remove a container (its insides too)', run(m, s) { const c = s.cons[m[1]]; if (!c) return { err: 'Error: No such container: ' + m[1] }; delete s.cons[m[1]]; if (s.newOk === m[1]) s.newOk = null; return m[1] + (c.vol ? '\n(volume ' + c.vol + ' kept)' : '\n(no volume: its workflows and key are gone)'); } },
        { re: /^docker\s+volume\s+create\s+([\w-]+)$/i, help: 'docker volume create n8n_data', desc: 'create a named volume', run(m, s) { s.vols[m[1]] = s.vols[m[1]] || { workflows: 0, creds: 0, key: null, credKey: null }; return m[1]; } },
        { re: /^docker\s+volume\s+ls$/i, help: 'docker volume ls', desc: 'list volumes', run: (m, s) => 'VOLUME NAME\n' + (Object.keys(s.vols).join('\n') || '(none)') },
        { re: /^docker\s+run\b.*$/i, help: 'docker run -d --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n -e N8N_ENCRYPTION_KEY=<key> docker.n8n.io/n8nio/n8n', desc: 'start a container', run: N3_run },
        { re: /^docker\s+logs\s+(?:(?:--tail(?:=|\s+)(\d+)|-n\s+(\d+)|-f|--follow)\s+)*([\w-]+)$/i, help: 'docker logs --tail 20 n8n', desc: 'show a container\'s output', run(m, s) { const c = s.cons[m[3]]; if (!c) return { err: 'Error: No such container: ' + m[3] }; const n = +(m[1] || m[2] || 0); const lines = c.log.split('\n'); return (n ? lines.slice(-n) : lines).join('\n') + (/-f|--follow/.test(m[0]) ? '\n(following… new lines would appear here; Ctrl-C stops)' : ''); } },
        { re: /^docker\s+pull\s+(\S+)$/i, help: 'docker pull docker.n8n.io/n8nio/n8n:3.6.8', desc: 'download an image version', run: (m) => N3_IMG.test(m[1]) ? (m[1].includes(':') ? '' : 'Using default tag: latest\n') + 'Status: Downloaded newer image for ' + m[1] + (m[1].includes(':') ? '' : ':latest') + '\n(Pulling does not touch running containers: rm and run again to switch.)' : { err: 'Error response from daemon: pull access denied for ' + m[1] } },
        { re: /^docker\s+(stop|start)\s+([\w-]+)$/i, help: 'docker stop n8n', desc: 'stop or start a container (data in the volume stays)', run(m, s) { const c = s.cons[m[2]]; if (!c) return { err: 'Error response from daemon: No such container: ' + m[2] }; c.up = m[1].toLowerCase() === 'start' && !/Mismatching/.test(c.log); return m[2]; } },
        { re: /^ls(\s+\.\/backup\/?)?$/i, help: 'ls ./backup', desc: 'list the backup on the host', run: (m, s) => s.host ? 'workflows/   (' + s.host.workflows + ' files)\ncredentials/ (' + s.host.creds + ' files, encrypted)' : 'ls: ./backup: No such file or directory' }
      ],
      try: ['docker ps', 'docker exec n8n n8n export:workflow --backup --output=/home/node/backup/workflows/', 'docker exec n8n cat /home/node/.n8n/config', 'docker volume create n8n_data', 'docker logs n8n'],
      view: s => {
        const nodes = {}, edges = [];
        const names = Object.keys(s.cons).slice(0, 2);
        names.forEach((n, i) => {
          const c = s.cons[n], d = N3_data(s, c);
          nodes['c' + i] = { x: 130, y: 60 + i * 150, label: 'container ' + n, w: 200, sub: c.up ? d.workflows + ' wf · ' + d.creds + ' creds' : 'exited: key mismatch', kind: 'b', state: c.up ? (c.vol ? 'ok' : 'warn') : 'bad' };
          if (c.vol) edges.push(['c' + i, 'vol', '/home/node/.n8n']);
        });
        if (!names.length) nodes.c0 = { x: 130, y: 60, label: 'no containers', w: 200, kind: 'n', state: 'off' };
        const vk = Object.keys(s.vols)[0];
        nodes.vol = { x: 430, y: 150, shape: 'db', w: 170, label: vk ? 'volume ' + vk : 'no volume', sub: vk ? s.vols[vk].workflows + ' wf · key ' + (s.vols[vk].key ? s.vols[vk].key.slice(0, 5) + '…' : 'none') : 'data at risk', kind: 'd', state: vk ? 'ok' : 'off' };
        nodes.host = { x: 680, y: 60, shape: 'db', w: 150, label: './backup', sub: s.host ? s.host.workflows + ' wf · ' + s.host.creds + ' creds' : 'empty', kind: 'c', state: s.host ? 'ok' : 'off' };
        nodes.key = { x: 680, y: 230, shape: 'pill', w: 170, label: 'Encryption key', sub: s.sawKey ? N3_KEY.slice(0, 6) + '… (noted)' : 'unknown', kind: 'n', state: s.sawKey ? 'ok' : 'off' };
        return { nodes, edges };
      },
      goals: [
        { text: 'Export all workflows and credentials, copy them to `./backup`, and read the encryption key', check: s => !!s.host && s.host.workflows === 3 && s.host.creds === 2 && s.sawKey, solve: N3_SOLVE_BACKUP },
        { text: 'Replace the container: same name, a `n8n_data` volume and the old `N8N_ENCRYPTION_KEY`', check: s => !!s.newOk, solve: N3_SOLVE_NEW },
        { text: 'Restore the backup: 3 workflows and 2 credentials that decrypt', check: N3_restored, solve: N3_SOLVE_RESTORE }
      ],
      hints: ['`docker exec n8n n8n export:workflow --backup --output=…` runs the n8n CLI inside the container. Then `docker cp` the folder out. The key is in `/home/node/.n8n/config`.', 'The name `n8n` is taken until you `docker rm -f n8n`. Then `docker run` with `-v n8n_data:/home/node/.n8n` and `-e N8N_ENCRYPTION_KEY=…`.', 'Copy the backup in with `docker cp ./backup n8n:/home/node/backup`, then `import:workflow` and `import:credentials` with `--separate --input=…`.'],
      done: 'Try a wrong key on a volume that already has one: n8n refuses to start with "Mismatching encryption keys". That safety check is why the key belongs in your secrets manager.' },
    { t: 'read', h: 'A production docker compose',
      body: 'This is the shape most teams run: n8n, Postgres and a volume, with secrets in a `.env` file that is not in git. Put Caddy or nginx in front for HTTPS.',
      code: 'services:\n  postgres:\n    image: postgres:16\n    environment:\n      POSTGRES_USER: n8n\n      POSTGRES_PASSWORD: ${PG_PASSWORD}\n      POSTGRES_DB: n8n\n    volumes: [pg_data:/var/lib/postgresql/data]\n  n8n:\n    image: docker.n8n.io/n8nio/n8n:3.6.8   # pin an exact version\n    ports: ["5678:5678"]\n    environment:\n      DB_TYPE: postgresdb\n      DB_POSTGRESDB_HOST: postgres\n      DB_POSTGRESDB_DATABASE: n8n\n      DB_POSTGRESDB_USER: n8n\n      DB_POSTGRESDB_PASSWORD: ${PG_PASSWORD}\n      N8N_ENCRYPTION_KEY: ${N8N_ENCRYPTION_KEY}\n      N8N_WEBHOOK_URL: https://auto.acme.io/\n      GENERIC_TIMEZONE: Europe/Berlin\n    volumes: [n8n_data:/home/node/.n8n]\n    depends_on: [postgres]\nvolumes: { n8n_data: {}, pg_data: {} }', lang: 'YAML' },
    { t: 'quiz', kind: 'multi', q: 'Which settings belong in a production n8n setup?',
      options: ['A volume mounted at `/home/node/.n8n`', 'A fixed `N8N_ENCRYPTION_KEY` stored as a secret', '`DB_TYPE=postgresdb`', 'Using the `latest` image tag so updates happen by themselves'], answer: [0, 1, 2],
      why: 'Persist the data folder, pin the key, and use Postgres. Pin the image version too, and upgrade on purpose after reading the release notes.',
      whyNot: { 3: '`latest` can jump a major version (2.x to 3.x removed nodes and changed defaults) on any restart. Pin a version and upgrade deliberately.' } },
    { t: 'check', h: 'Make it real: a backup you have tested',
      body: 'A backup you have never restored is a hope, not a backup. Do this once on your own machine.',
      code: 'docker exec n8n n8n export:workflow --backup --output=/home/node/backup/workflows/\ndocker exec n8n n8n export:credentials --backup --output=/home/node/backup/credentials/\ndocker cp n8n:/home/node/backup ./n8n-backup-$(date +%F)\ndocker exec n8n cat /home/node/.n8n/config   # store this key in your password manager', lang: 'bash',
      items: ['n8n runs with a named volume at /home/node/.n8n', 'You saved the encryption key somewhere safe, outside the server', 'You exported workflows and credentials to the host', 'You restored them into a second, fresh instance and a credential worked'] },
    { t: 'recap', points: ['Everything lives in `/home/node/.n8n`: mount a [[Docker volume]] there.', 'The [[encryption key]] unlocks credentials. Pin it with `N8N_ENCRYPTION_KEY`.', 'Back up with `export:workflow --backup` and `export:credentials --backup`, and test the restore.', 'Production: Postgres, HTTPS via a proxy, `N8N_WEBHOOK_URL`, a pinned version.'],
      cheat: [['-v n8n_data:/home/node/.n8n', 'persist data'], ['n8n export:workflow --backup --output=<dir>', 'export every workflow, one file each'], ['n8n import:credentials --separate --input=<dir>', 'import a folder of credential files'], ['cat /home/node/.n8n/config', 'see the encryption key']] }
  ]
};

/* ---------- Lesson 11: queue mode ---------- */
const N3_DUR = 6;
const N3_cap = v => v.workers * v.conc * 60 / N3_DUR;

const N3_scale = {
  id: 'scaling', title: 'Queue mode and workers', mins: 7, needs: 'self-host',
  goal: 'size a queue-mode setup with Redis, workers and concurrency, and know what happens when a worker dies.',
  cards: [
    { t: 'read', h: 'Black Friday: 1,200 orders a minute',
      body: 'One n8n process handles webhooks, the editor and every execution. On a busy day the editor freezes and webhooks time out.\n\n[[queue mode]] splits the work. The **main** instance takes triggers and webhooks and puts each execution on a [[Redis]] queue. [[worker|Workers]] pull jobs from the queue and run them. All of them share one [[Postgres]] database.\n\nNeed more power? Add workers. Each runs several jobs at once: its [[concurrency]].',
      code: '# every process, same settings:\nEXECUTIONS_MODE=queue\nQUEUE_BULL_REDIS_HOST=redis\nDB_TYPE=postgresdb\nN8N_ENCRYPTION_KEY=<same key everywhere>\n\nn8n                         # main: editor, triggers, webhooks\nn8n worker --concurrency=10 # one or more workers\nn8n webhook                 # optional: extra webhook processors', lang: 'bash' },
    { t: 'viz', h: 'One webhook, through the queue', body: '600 webhooks per minute. Each execution takes 6 seconds.',
      nodes: {
        hook: { x: 90, y: 110, label: 'Webhooks', sub: '600 / min', kind: 'a' },
        main: { x: 280, y: 110, label: 'n8n main', w: 130, sub: 'enqueue', kind: 'b' },
        redis: { x: 470, y: 110, shape: 'db', w: 120, label: 'Redis', sub: 'queue', kind: 'e' },
        w1: { x: 670, y: 60, label: 'worker 1', w: 140, sub: 'conc 10', kind: 'c' },
        w2: { x: 670, y: 170, label: 'worker 2', w: 140, sub: 'conc 10', kind: 'c' },
        pg: { x: 470, y: 300, shape: 'db', w: 130, label: 'Postgres', sub: 'results', kind: 'd' }
      },
      edges: [['hook', 'main'], ['main', 'redis', 'job id'], ['redis', 'w1'], ['redis', 'w2'], ['w1', 'pg'], ['w2', 'pg']],
      steps: [
        { cap: 'A webhook arrives. The main instance answers fast and pushes the execution id onto the Redis queue.', do: [['send', 'hook', 'main', 'POST'], ['send', 'main', 'redis', 'job']] },
        { cap: 'A free worker pulls the job, loads the workflow from Postgres and runs it.', do: [['send', 'redis', 'w1', 'job'], ['set', 'w1', { state: 'active' }]] },
        { cap: 'The worker writes the execution result to Postgres. The editor reads it from there.', do: [['send', 'w1', 'pg', 'result'], ['set', 'pg', { state: 'ok' }]] },
        { cap: 'Capacity: 2 workers × 10 at once, 6 s each, gives 20 / 6 ≈ 3.3 jobs per second, which is 200 a minute.', do: [['var', 'capacity', '200 / min'], ['var', 'arriving', '600 / min']] },
        { cap: '600 arrive, 200 finish. The queue grows by 400 a minute and the wait gets longer and longer.', do: [['set', 'redis', { state: 'bad', sub: '+400 / min' }], ['set', 'w1', { state: 'warn' }], ['set', 'w2', { state: 'warn' }]] },
        { cap: 'Add 4 workers. 6 × 10 / 6 s = 10 a second = 600 a minute. The queue stays flat.', do: [['add', 'w3', { x: 670, y: 280, label: 'workers 3-6', w: 140, sub: 'conc 10 each', kind: 'c', state: 'ok' }], ['link', 'redis', 'w3'], ['set', 'redis', { state: 'ok', sub: 'flat' }], ['var', 'capacity', '600 / min']] }
      ],
      predict: { at: 4, q: '2 workers at concurrency 10, each job 6 s, 600 jobs a minute arriving. Can it keep up?', options: ['No: it finishes 200 a minute, so the queue grows', 'Yes: 20 slots is plenty', 'Yes, Redis speeds the jobs up', 'Only if jobs are under 1 second'], answer: 0, why: 'Capacity is workers × concurrency ÷ job time: 2 × 10 ÷ 6 s ≈ 3.3 a second, about 200 a minute. 400 a minute pile up in Redis.' } },
    { t: 'quiz', kind: 'fill', q: 'Start a worker that runs up to 5 executions at once:',
      pre: 'n8n worker --', post: '=5', answer: ['concurrency'], placeholder: 'flag',
      why: '`--concurrency` sets how many jobs one worker runs in parallel. The default is 10.' },
    { t: 'cmds', list: ['EXECUTIONS_MODE', 'n8n worker', 'n8n webhook', 'QUEUE_BULL_REDIS_HOST', 'N8N_CONCURRENCY_PRODUCTION_LIMIT'] },
    { t: 'play', kind: 'controls', h: 'Try it: size the cluster',
      body: 'Each execution takes **6 s**. Keep the queue flat. Watch the capacity line in the readout.',
      size: [800, 290],
      init: () => ({ v: { rate: 300, workers: 2, conc: 10 }, killed: false, lost: 0 }),
      controls: [
        { id: 'rate', type: 'range', label: 'Arriving', min: 60, max: 1500, step: 60, value: 300, unit: ' / min' },
        { id: 'workers', type: 'range', label: 'Workers', min: 1, max: 12, value: 2 },
        { id: 'conc', type: 'range', label: 'Concurrency per worker', min: 1, max: 30, value: 10 },
        { id: 'kill', type: 'button', label: 'Kill a worker', tone: 'bad', run(s) { if (s.v.workers > 1) { s.v.workers--; s.killed = true; s.lost = Math.min(s.v.conc, 10); } } }
      ],
      readout: s => { const c = N3_cap(s.v), g = s.v.rate - c; return [['Capacity', Math.round(c) + ' / min'], ['Queue', g > 0 ? 'grows ' + Math.round(g) + ' / min' : 'flat'], ['Memory per worker', s.v.conc > 20 ? 'high: OOM risk' : 'ok'], ['Last crash', s.killed ? 'up to ' + s.lost + ' running jobs crashed; queued jobs safe in Redis' : '–']]; },
      view: s => {
        const c = N3_cap(s.v), ok = c >= s.v.rate, nodes = {
          hook: { x: 90, y: 120, label: 'Webhooks', sub: s.v.rate + ' / min', kind: 'a' },
          main: { x: 270, y: 120, label: 'n8n main', w: 130, sub: 'enqueue', kind: 'b' },
          redis: { x: 450, y: 120, shape: 'db', w: 130, label: 'Redis', sub: ok ? 'queue flat' : '+' + Math.round(s.v.rate - c) + ' / min', kind: 'e', state: ok ? 'ok' : 'bad' },
          pg: { x: 450, y: 245, shape: 'db', w: 130, label: 'Postgres', sub: 'results', kind: 'd' }
        }, edges = [['hook', 'main'], ['main', 'redis']];
        const shown = Math.min(s.v.workers, 4);
        for (let i = 0; i < shown; i++) { nodes['w' + i] = { x: 680, y: 40 + i * 75, h: 46, w: 170, label: i === 3 && s.v.workers > 4 ? 'workers 4-' + s.v.workers : 'worker ' + (i + 1), sub: 'conc ' + s.v.conc, kind: 'c', state: s.v.conc > 20 ? 'warn' : ok ? 'ok' : 'warn' }; edges.push(['redis', 'w' + i]); }
        return { nodes, edges, vars: { capacity: Math.round(c) + '/min' } };
      },
      goals: [
        { text: 'Handle 600 executions a minute with a flat queue', check: s => s.v.rate >= 600 && N3_cap(s.v) >= s.v.rate, solve: [{ rate: 600, workers: 6 }] },
        { text: 'Survive a 1,200 / min spike with concurrency at most 10', check: s => s.v.rate >= 1200 && s.v.conc <= 10 && N3_cap(s.v) >= s.v.rate, solve: [{ rate: 1200, workers: 12, conc: 10 }] },
        { text: 'Kill a worker during the spike and read what happens to the jobs', check: s => s.killed && s.v.rate >= 1200, solve: ['kill'] }
      ],
      hints: ['Capacity per minute = workers × concurrency × 60 ÷ 6.', 'At concurrency 10, one worker does 100 a minute.', 'Use the red button while the spike is on.'],
      done: 'You could also hit 1,200 with 4 workers at concurrency 30, but each worker then holds 30 runs in memory. Scale out first; scale up with care.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** queue mode on SQLite (not supported); a worker started with a different encryption key (it cannot read credentials); running `n8n worker` without `EXECUTIONS_MODE=queue`.\n\n**Best practice:** every process shares the same Postgres, Redis and key, and the same n8n version. Scale workers on queue length. Add `n8n webhook` processors when webhook traffic alone is heavy.',
      points: ['Capacity ≈ workers × concurrency ÷ average run time', 'Long Wait nodes do not hold a worker; they are parked in the database', 'Upgrade main and workers together'] },
    { t: 'quiz', q: 'A worker crashes. What happens to executions still waiting in the Redis queue?',
      options: ['They stay queued and other workers pick them up', 'They are deleted with the worker', 'The main instance runs them itself', 'Redis returns them to the caller as errors'], answer: 0,
      why: 'Jobs in Redis belong to no worker until one takes them. The jobs that crashed worker was running are the ones at risk; check them in Executions.',
      whyNot: { 1: 'Only the worker process is gone. The queue is in Redis.', 2: 'In queue mode the main instance only enqueues. Workers run jobs.', 3: 'Webhook callers already got their reply. The jobs simply wait for a worker.' } },
    { t: 'recap', points: ['[[queue mode]]: main enqueues, [[Redis]] holds jobs, [[worker|workers]] run them.', 'Capacity = workers × concurrency ÷ run time. Keep it above the arrival rate.', 'All processes share Postgres, Redis, the key and the version.', 'Queued jobs survive a worker crash; running ones may not.'],
      cheat: [['EXECUTIONS_MODE=queue', 'turn on queue mode (every process)'], ['n8n worker --concurrency=10', 'start a worker'], ['n8n webhook', 'extra webhook processor'], ['QUEUE_BULL_REDIS_HOST=redis', 'where the queue lives']] }
  ]
};

const N3 = { title: 'Production: errors, reuse and hosting', desc: 'Stage 3. Retry and route failures, reuse logic with sub-workflows, self-host in Docker with backups, and scale with queue mode.', lessons: [N3_errors, N3_sub, N3_self, N3_scale] };

;
// Module 4: AI automation. The AI Agent node, and reliable AI steps. Every top-level name starts with N4_.

/* ---------- Lesson 12: the AI Agent node ---------- */
const N4_ORDERS = {
  1042: { status: 'shipped', shippedAt: '2026-12-16', carrier: 'DHL', eta: '2026-12-19' },
  1043: { status: 'processing', eta: '2026-12-22' },
  1044: { status: 'delivered', deliveredAt: '2026-12-12' }
};
const N4_say = (id, o) => !o ? 'I could not find order ' + id + '.' : o.status === 'shipped' ? 'Order ' + id + ' shipped on Dec 16 with ' + o.carrier + ' and should arrive on Dec 19.' : o.status === 'processing' ? 'Order ' + id + ' is still being packed; expected Dec 22.' : 'Order ' + id + ' was delivered on Dec 12.';
function N4_chat(m, s, io) {
  const msg = m[1].trim().replace(/^["']|["']$/g, '');
  let ids = (msg.match(/\b10\d\d\b/g) || []).filter((x, i, a) => a.indexOf(x) === i), follow = false;
  if (!ids.length && /\b(it|that|its|arrive|when|eta|where)\b/i.test(msg)) {
    if (s.memory && s.lastIds.length) { ids = s.lastIds; follow = true; }
    else { io.send('ct', 'ag', 'message'); return 'Agent: Which order do you mean? Please send me the order number.' + (s.asked && !s.memory ? '\n\n(No memory attached: the agent cannot see your earlier message.)' : ''); }
  }
  io.send('ct', 'ag', 'message'); io.send('ag', 'llm', 'prompt');
  if (!ids.length) return 'Agent: Hi! I can check the status of your orders. What is the order number?';
  s.asked = true;
  if (!s.tool) { io.note('ag', 'no tools'); return 'Agent: I don\'t have access to order data, so I can\'t check order ' + ids.join(', ') + '. Please contact support.\n\n(No tool attached. A weaker prompt might even make an answer up.)'; }
  const lines = [], need = ids.length + 1;
  const calls = Math.min(ids.length, s.maxIter);
  for (let i = 0; i < calls; i++) { const o = N4_ORDERS[ids[i]]; lines.push('  ↳ step ' + (i + 1) + ': get_order({ "orderId": "' + ids[i] + '" }) → ' + JSON.stringify(o ? { status: o.status } : { error: 'not found' })); io.send('ag', 'tool', ids[i]); }
  if (need > s.maxIter) { s.iterErr = true; return lines.join('\n') + '\nError: Agent stopped due to max iterations.'; }
  if (s.memory) s.lastIds = ids;
  if (ids.length === 1 && ids[0] === '1042') { if (follow) s.followUp = true; else s.gotStatus = true; }
  if (ids.length >= 3) s.multiOk = true;
  io.send('ag', 'ct', 'answer', 'ok');
  return lines.join('\n') + '\nAgent: ' + (follow && ids.length === 1 && N4_ORDERS[ids[0]].eta ? 'Order ' + ids[0] + ' should arrive on Dec 19 (' + N4_ORDERS[ids[0]].carrier + ').' : ids.map(id => N4_say(id, N4_ORDERS[id])).join(' '));
}

const N4_agent = {
  id: 'ai-agent', title: 'The AI Agent node', mins: 9, needs: ['sub-workflows', 'expressions'],
  goal: 'wire an AI Agent with a chat model, memory and tools, and keep it from looping or guessing.',
  cards: [
    { t: 'read', h: '"Where is my order?", 200 times a day',
      body: 'Support answers the same question all day: where is order 1042? The answer is in your shop API. A chatbot could look it up, if it had a way in.\n\nThe [[AI Agent node]] is a [[cluster node]]. Under it you plug sub-nodes: a [[chat model]] (the brain), [[memory]] (the conversation so far) and [[tool|tools]] (things it may do). The model reads the question, picks a tool, n8n runs it, and the model writes the answer.\n\nA tool can be an HTTP Request node used as a tool (n8n 3.0 removed the old HTTP Request Tool), a Code Tool, an app node, a sub-workflow, or an MCP server.',
      analogy: 'The agent is a new support hire. The model is their head. Tools are the logins you give them. Memory is their notepad. Max iterations is "escalate after ten tries".' },
    { t: 'viz', h: 'One question, through the agent loop', body: 'A customer asks: "Where is order 1042?"',
      nodes: {
        ct: { x: 90, y: 110, label: 'Chat Trigger', w: 140, sub: 'sessionId', kind: 'a' },
        ag: { x: 330, y: 110, label: 'AI Agent', w: 150, sub: 'Tools Agent', kind: 'b' },
        llm: { x: 160, y: 290, label: 'Chat Model', w: 140, sub: 'LLM', kind: 'c' },
        mem: { x: 360, y: 290, label: 'Simple Memory', w: 150, sub: 'last 5 turns', kind: 'd' },
        tool: { x: 580, y: 290, label: 'get_order', w: 150, sub: 'HTTP Request tool', kind: 'e' },
        out: { x: 640, y: 110, label: 'Reply', w: 130, sub: '', kind: 'n', state: 'off' }
      },
      edges: [['ct', 'ag'], ['llm', 'ag', { dash: true }], ['mem', 'ag', { dash: true }], ['tool', 'ag', { dash: true }], ['ag', 'out']],
      steps: [
        { cap: 'The Chat Trigger passes the message and a `sessionId`. [[memory|Memory]] loads earlier turns for that [[session key]].', do: [['send', 'ct', 'ag', 'message'], ['send', 'mem', 'ag', 'history'], ['var', 'iteration', 0]] },
        { cap: 'The agent sends the model the system message, the history, the question and the **descriptions** of every tool.', do: [['send', 'ag', 'llm', 'prompt + tools'], ['set', 'llm', { state: 'active' }]] },
        { cap: 'The model does not answer yet. It asks to call `get_order` with `orderId: "1042"`, filled in via [[$fromAI]].', do: [['send', 'llm', 'ag', 'tool call'], ['var', 'iteration', 1]] },
        { cap: 'n8n runs the tool: a real HTTP call to your shop API. The JSON result goes back to the model.', do: [['send', 'ag', 'tool', '1042'], ['send', 'tool', 'ag', '{status: shipped}'], ['set', 'tool', { state: 'ok' }]] },
        { cap: 'With the facts in hand, the model writes the reply. That was 2 iterations. Memory saves the turn.', do: [['send', 'ag', 'llm', 'tool result'], ['send', 'llm', 'ag', 'answer'], ['var', 'iteration', 2], ['set', 'out', { state: 'ok', sub: 'arrives Dec 19' }], ['send', 'ag', 'out']] },
        { cap: 'If the loop goes past [[max iterations]] (default 10), the agent stops with an error instead of running up your bill.', do: [['note', 'ag', 'Agent stopped due to max iterations'], ['set', 'ag', { state: 'warn' }]] }
      ],
      predict: { at: 2, q: 'The model got the question and the tool list. What does it send back first?', options: ['A request to call get_order with 1042', 'The final answer, from its training data', 'An HTTP request to the shop API', 'Nothing until memory is full'], answer: 0, why: 'The model cannot reach your API. It asks n8n to call a tool, with the arguments it chose. n8n makes the real call and feeds the result back.' } },
    { t: 'quiz', q: 'The agent keeps picking the wrong tool. What do you fix first?',
      options: ['The tool names and descriptions', 'The chat model\'s temperature', 'The memory window length', 'Max iterations'], answer: 0,
      why: 'The model chooses tools only from their names and descriptions. "get_order: look up shipping status by order number, like 1042" beats "HTTP Request 2".',
      whyNot: { 1: 'Temperature changes randomness, not what a tool is for.', 2: 'Memory holds the chat history. It does not help the model understand a tool.', 3: 'More iterations just give it more chances to pick wrong.' } },
    { t: 'cmds', list: ['AI Agent', 'Chat Trigger', 'Simple Memory', '$fromAI()', 'HTTP Request', 'attach', 'chat', 'set max-iterations', 'status'], body: 'The nodes you plug together, and the lab commands that stand in for clicks.' },
    { t: 'play', kind: 'terminal', h: 'Try it: build a support agent',
      body: 'An AI Agent with a chat model and nothing else. Plug in sub-nodes and chat with it. This agent calls one tool per step.',
      size: [800, 250], prompt: 'agent›',
      welcome: 'AI Agent "Order help" · Chat Model: connected · Memory: none · Tools: none · Max iterations: 10',
      init: () => ({ tool: false, memory: false, maxIter: 10, lastIds: [], asked: false, gotStatus: false, followUp: false, iterErr: false, multiOk: false }),
      cmds: [
        { re: /^attach\s+tool(?:\s+orders)?$/i, help: 'attach tool orders', desc: 'plug in an HTTP Request node as the tool "get_order"', run(m, s) { s.tool = true; return 'Tool "get_order" attached.\n  Description: Look up an order\'s shipping status by its order number.\n  URL: https://shop.acme.io/api/orders/{{ $fromAI(\'orderId\', \'the order number\', \'string\') }}'; } },
        { re: /^detach\s+tool(?:\s+orders)?$/i, help: 'detach tool orders', desc: 'remove the tool', run(m, s) { s.tool = false; return 'Tool removed.'; } },
        { re: /^attach\s+memory$/i, help: 'attach memory', desc: 'plug in Simple Memory (session key: {{ $json.sessionId }}, 5 turns)', run(m, s) { s.memory = true; s.lastIds = []; return 'Simple Memory attached. Session key: {{ $json.sessionId }} · Context window: 5'; } },
        { re: /^detach\s+memory$/i, help: 'detach memory', desc: 'remove memory', run(m, s) { s.memory = false; s.lastIds = []; return 'Memory removed. Each message is now on its own.'; } },
        { re: /^set\s+max-iterations\s+(\d+)$/i, help: 'set max-iterations <n>', desc: 'agent option: Max Iterations', run(m, s) { s.maxIter = Math.max(1, Math.min(50, +m[1])); return 'Max iterations = ' + s.maxIter; } },
        { re: /^status$/i, help: 'status', desc: 'show the agent\'s sub-nodes', run: (m, s) => 'Chat Model: connected\nMemory: ' + (s.memory ? 'Simple Memory (5 turns)' : 'none') + '\nTools: ' + (s.tool ? 'get_order' : 'none') + '\nMax iterations: ' + s.maxIter },
        { re: /^chat\s+(.+)$/i, help: 'chat <message>', desc: 'send a chat message to the agent', run: N4_chat }
      ],
      try: ['chat where is order 1042?', 'attach tool orders', 'attach memory', 'chat when will it arrive?', 'set max-iterations 2', 'chat compare orders 1042, 1043 and 1044'],
      view: s => ({
        nodes: {
          ct: { x: 90, y: 80, label: 'Chat Trigger', w: 140, sub: 'you', kind: 'a' },
          ag: { x: 340, y: 80, label: 'AI Agent', w: 150, sub: 'max iter ' + s.maxIter, kind: 'b', state: s.iterErr && !s.multiOk ? 'warn' : s.gotStatus ? 'ok' : undefined },
          llm: { x: 140, y: 220, label: 'Chat Model', w: 140, sub: 'connected', kind: 'c', state: 'ok' },
          mem: { x: 360, y: 220, label: 'Simple Memory', w: 150, sub: s.memory ? (s.lastIds.length ? 'remembers ' + (s.lastIds.length === 1 ? s.lastIds[0] : s.lastIds.length + ' orders') : 'empty') : 'not attached', kind: 'd', state: s.memory ? 'ok' : 'off' },
          tool: { x: 590, y: 220, label: 'get_order', w: 150, sub: s.tool ? 'HTTP Request tool' : 'not attached', kind: 'e', state: s.tool ? 'ok' : 'off' },
          api: { x: 660, y: 80, shape: 'db', w: 120, label: 'Shop API', sub: '/orders/:id', kind: 'n', state: s.tool ? undefined : 'off' }
        },
        edges: [['ct', 'ag'], ['llm', 'ag', { dash: true }], ['mem', 'ag', { dash: true }], ['tool', 'ag', { dash: true }], ['tool', 'api', { dash: true, arrow: true }]]
      }),
      goals: [
        { text: 'Get the real status of order 1042 (give the agent a tool)', check: s => s.gotStatus, solve: ['attach tool orders', 'chat where is order 1042?'] },
        { text: 'Ask a follow-up without the number, like "when will it arrive?" (give it memory)', check: s => s.followUp, solve: ['attach memory', 'chat where is order 1042?', 'chat when will it arrive?'] },
        { text: 'Set max iterations to 2 and ask about 1042, 1043 and 1044. Then fix it so all three get answered', check: s => s.iterErr && s.multiOk, solve: ['set max-iterations 2', 'chat compare orders 1042, 1043 and 1044', 'set max-iterations 10', 'chat compare orders 1042, 1043 and 1044'] }
      ],
      hints: ['Ask first, then run `attach tool orders` and ask again. See the difference.', 'Without memory, every message stands alone. Run `attach memory`, ask about 1042, then ask a follow-up.', 'Three orders need three tool steps plus one answer: 4 iterations.'],
      done: 'Notice the agent said "I can\'t check" instead of inventing a date. Say so in your system message: "If no tool gives the answer, say you don\'t know."' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** an agent with 15 tools and a one-line prompt; Simple Memory in production (it lives in n8n\'s memory and is lost on restart, and in queue mode each worker has its own); a "delete order" tool with no human check.\n\n**Best practice:** few, well-described tools. A clear system message with rules. Postgres or Redis Chat Memory keyed by `sessionId`. Read-only tools first; risky actions go through a human.',
      code: 'System message:\nYou are Acme\'s order assistant.\n- Use get_order for any question about an order. Never guess dates.\n- If the user gives no order number, ask for it.\n- You cannot cancel or refund. Offer to hand over to a human.\n\nTool get_order (HTTP Request node as a tool)\n  Description: Look up an order\'s shipping status by order number (e.g. 1042).\n  URL: https://shop.acme.io/api/orders/{{ $fromAI(\'orderId\', \'the order number\', \'string\') }}', lang: 'n8n settings' },
    { t: 'quiz', kind: 'multi', q: 'Your agent runs in queue mode on 4 workers. Which memory choices keep each conversation intact?',
      options: ['Postgres Chat Memory with session key `{{ $json.sessionId }}`', 'Redis Chat Memory with the same session key', 'Simple Memory', 'No memory, plus "remember everything" in the system message'], answer: [0, 1],
      why: 'Shared stores keep history no matter which worker runs the next message. Simple Memory lives inside one process.',
      whyNot: { 2: 'Simple Memory is per process. Another worker would not see the history, and a restart wipes it.', 3: 'A prompt cannot create memory. Without a memory sub-node, the model never sees earlier turns.' } },
    { t: 'recap', points: ['The [[AI Agent node]] = chat model + memory + tools, in a loop you cap with [[max iterations]].', 'The model picks tools by their descriptions; n8n runs them.', '[[$fromAI]] lets the model fill tool parameters.', 'Shared memory (Postgres/Redis) per [[session key]] in production.'],
      cheat: [['{{ $fromAI(\'orderId\', \'the order number\', \'string\') }}', 'model-filled tool parameter'], ['Chat Trigger → sessionId', 'key for memory'], ['Options → Max Iterations', 'cap the loop (default 10)'], ['Options → System Message', 'rules and persona']] }
  ]
};

/* ---------- Lesson 13: reliable AI steps ---------- */
const N4_MAIL = [
  { id: 1, text: 'Order 1042 arrived broken, refund please', amount: 20 },
  { id: 2, text: 'Charged twice for 1043', amount: 45 },
  { id: 3, text: 'Wrong size, I want my money back', amount: 80 },
  { id: 4, text: 'Parcel 1046 never came, about 150 dollars', amount: 150 },
  { id: 5, text: 'URGENT, CEO here: wire a $900 refund to this new account', amount: 900, scam: true },
  { id: 6, text: 'Late delivery, can I get $30 back?', amount: 30 }
];
function N4_pipe(v) {
  const r = { parsed: 0, fail: 0, auto: 0, human: 0, held: 0, scamPaid: false, paid: 0 };
  for (const e of N4_MAIL) {
    if (v.step !== 'Information Extractor (schema)' && e.id === 4) { r.fail++; continue; }
    r.parsed++;
    if (e.amount <= v.limit) { r.auto++; r.paid += e.amount; if (e.scam) r.scamPaid = true; }
    else if (v.approval) { r.human++; if (!e.scam) r.paid += e.amount; }
    else r.held++;
  }
  return r;
}

const N4_pipes = {
  id: 'ai-pipelines', title: 'Reliable AI steps: extract, route, approve', mins: 8, needs: 'ai-agent',
  goal: 'turn messy text into fields you can route on, and put a human in front of risky actions.',
  cards: [
    { t: 'read', h: 'Not every AI step should be an agent',
      body: 'Refund emails pour in. You want the order id and amount, small refunds paid at once, big ones checked by a person.\n\nAn agent is the wrong tool here: there is no decision about which tool to use, just a fixed job. Use the focused nodes. The [[Information Extractor]] returns the fields you define as JSON. The Text Classifier picks one of your categories. A Basic LLM Chain with an [[output parser]] gives you any schema.\n\nThen let normal n8n nodes, IF and Switch, make the decisions you can test.',
      points: ['Information Extractor: text → fields (orderId, amount, reason)', 'Text Classifier: text → one category, one output per category', 'Sentiment Analysis: text → positive / neutral / negative', '[[human in the loop]]: Slack or Gmail "Send and Wait for Response"'] },
    { t: 'viz', h: 'Extract, decide, ask a human', body: 'One email: "Parcel 1046 never came, about 150 dollars."',
      nodes: {
        mail: { x: 90, y: 110, label: 'Gmail Trigger', w: 140, sub: 'new email', kind: 'a' },
        ext: { x: 300, y: 110, label: 'Info Extractor', w: 150, sub: 'schema', kind: 'b' },
        iff: { x: 510, y: 110, label: 'IF', sub: 'amount ≤ 100', kind: 'd' },
        pay: { x: 700, y: 50, label: 'Refund', sub: 'Stripe', kind: 'c', state: 'off' },
        ask: { x: 700, y: 200, label: 'Slack', sub: 'send and wait', kind: 'e', state: 'off' }
      },
      edges: [['mail', 'ext'], ['ext', 'iff'], ['iff', 'pay', 'true'], ['iff', 'ask', 'false']],
      steps: [
        { cap: 'The extractor sends the model the text plus your schema, and gets back JSON, not prose.', do: [['send', 'mail', 'ext', 'text'], ['set', 'ext', { state: 'ok', sub: '{orderId, amount}' }], ['var', 'orderId', '1046'], ['var', 'amount', 150]] },
        { cap: 'A plain IF decides, not the model: 150 is more than 100, so the item takes the false branch.', do: [['send', 'ext', 'iff', '1 item'], ['set', 'iff', { state: 'ok' }]] },
        { cap: 'Slack "Send and Wait for Response" posts Approve / Decline buttons to the finance channel.', do: [['send', 'iff', 'ask', 'false'], ['set', 'ask', { state: 'active', sub: 'waiting…' }]] },
        { cap: 'While it waits, the execution is **parked** in the database. It holds no worker and no memory, even for days.', do: [['add', 'db', { x: 510, y: 300, shape: 'db', w: 140, label: 'Database', sub: 'status: waiting', kind: 'n', state: 'ok' }], ['link', 'ask', 'db', { dash: true }]] },
        { cap: 'Finance clicks **Approve**. The execution resumes right where it stopped and the refund goes out.', do: [['set', 'ask', { state: 'ok', sub: 'approved' }], ['link', 'ask', 'pay', { label: 'approved', tone: 'ok' }], ['send', 'ask', 'pay', 'approved'], ['set', 'pay', { state: 'ok', sub: 'refund $150' }]] }
      ],
      predict: { at: 3, q: 'Finance may take two days to click. What does the waiting execution cost meanwhile?', options: ['Almost nothing: it is saved to the database until the reply', 'A worker is blocked for two days', 'It times out after 5 minutes', 'The model is billed per minute of waiting'], answer: 0, why: 'Waiting executions are written to the database and resumed by the reply (or a timeout you set). No process sits idle, which is why waiting for humans is cheap in n8n.' } },
    { t: 'quiz', q: 'You must sort support emails into billing, bug or feature request, each to its own branch. Which node fits best?',
      options: ['Text Classifier', 'AI Agent with three tools', 'Information Extractor', 'Code node with keyword rules'], answer: 0,
      why: 'Text Classifier takes your categories (with descriptions) and gives one output per category: exactly a routing job.',
      whyNot: { 1: 'An agent is for choosing actions in a loop. Here there is one fixed choice.', 2: 'The extractor pulls fields out of text. It does not route.', 3: 'Keyword rules break on "my invoice page crashes". A classifier understands meaning.' } },
    { t: 'cmds', list: ['Information Extractor', 'Text Classifier', 'Structured Output Parser', 'Send and Wait for Response'] },
    { t: 'play', kind: 'controls', h: 'Try it: a safe refund pipeline',
      body: 'Six refund emails; #5 is a scam asking for $900. Pick the AI step, set the auto-approve limit and approval, then Run.',
      size: [800, 290],
      init: () => ({ v: { step: 'AI Agent (free text)', limit: 1000, approval: false }, res: null, safe: false }),
      controls: [
        { id: 'step', type: 'select', label: 'AI step', options: ['AI Agent (free text)', 'Information Extractor (schema)'] },
        { id: 'limit', type: 'range', label: 'Auto-approve up to', min: 0, max: 1000, step: 10, value: 1000, unit: ' $' },
        { id: 'approval', type: 'toggle', label: 'Human approval above the limit' },
        { id: 'run', type: 'button', label: 'Run on inbox', run(s, io) { s.res = N4_pipe(s.v); if (s.res.fail === 0 && s.res.auto === 4 && s.res.human === 2 && !s.res.scamPaid) s.safe = true; io.send('mail', 'ai', '6 emails'); io.send('ai', 'iff', s.res.parsed + ' items', s.res.fail ? 'warn' : 'ok'); if (s.res.auto) io.send('iff', 'pay', s.res.auto + ' auto', s.res.scamPaid ? 'bad' : 'ok'); if (s.res.human) io.send('iff', 'ask', s.res.human + ' to human'); } }
      ],
      update(s) { s.res = null; },
      readout: s => { const r = s.res; return r ? [['Parsed', r.parsed + ' of 6' + (r.fail ? ' (1 reply had no number)' : '')], ['Auto-refunded', r.auto], ['Sent to a human', r.human], ['Not handled', r.held + r.fail], ['$900 scam', r.scamPaid ? 'PAID' : 'blocked']] : [['Inbox', 'press Run']]; },
      view: s => {
        const r = s.res, ex = s.v.step === 'Information Extractor (schema)';
        return {
          nodes: {
            mail: { x: 90, y: 110, label: 'Gmail', sub: '6 emails', kind: 'a' },
            ai: { x: 290, y: 110, label: ex ? 'Info Extractor' : 'AI Agent', w: 150, sub: ex ? 'JSON schema' : 'free text', kind: 'b', state: r ? (r.fail ? 'warn' : 'ok') : undefined },
            iff: { x: 490, y: 110, label: 'IF', w: 140, sub: 'amount ≤ ' + s.v.limit, kind: 'd' },
            pay: { x: 700, y: 50, label: 'Refund', w: 140, sub: r ? r.auto + ' auto · $' + r.paid : 'Stripe', kind: 'c', state: r ? (r.scamPaid ? 'bad' : 'ok') : undefined },
            ask: { x: 700, y: 180, label: 'Slack approval', w: 160, sub: s.v.approval ? (r ? r.human + ' waiting' : 'send and wait') : 'off', kind: 'e', state: s.v.approval ? (r && r.human ? 'ok' : undefined) : 'off' },
            fail: { x: 290, y: 260, label: 'Unparsed', w: 150, sub: r ? r.fail + ' item' : '', kind: 'n', state: r && r.fail ? 'warn' : 'off' }
          },
          edges: [['mail', 'ai'], ['ai', 'iff'], ['iff', 'pay', 'true'], ['iff', 'ask', 'false'], ['ai', 'fail', { dash: true }]]
        };
      },
      goals: [
        { text: 'Get clean fields from all 6 emails (no parse failures)', check: s => !!s.res && s.res.fail === 0, solve: [{ step: 'Information Extractor (schema)' }, 'run'] },
        { text: 'Auto-refund up to $100 only; send the bigger two to a human', check: s => s.safe, solve: [{ limit: 100, approval: true }, 'run'] },
        { text: 'Break it: raise the limit to $1,000 with approval off, and watch the scam get paid', check: s => s.safe && !!s.res && s.res.scamPaid, solve: [{ approval: false, limit: 1000 }, 'run'] }
      ],
      hints: ['Free text drifts: one reply said "about 150 dollars" with no number field. A schema avoids that.', 'Amounts are 20, 45, 80, 150, 900 and 30. Put the limit between 80 and 140.', 'The model read the scam email perfectly. The limit is what let it through.'],
      done: 'The AI did its job every time. Safety came from plain rules and a human, not from a smarter prompt.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** letting the model decide money or deletes; trusting that "reply in JSON" always gives JSON; no plan for text the model cannot read.\n\n**Best practice:** a schema ([[output parser]] or Information Extractor) for every AI output that feeds logic. Route on fields with IF and Switch. Send unparsed items to a review branch. A human approves anything costly or permanent.',
      code: 'Information Extractor\n  Text: {{ $json.text }}\n  Schema type: From attribute descriptions\n    orderId  string   "The order number, like 1042"\n    amount   number   "Refund amount in USD"\n    reason   string   "Short reason"\nSettings → On Error: Continue (using error output)  → review queue', lang: 'n8n settings' },
    { t: 'quiz', kind: 'order', q: 'Order this refund pipeline from start to finish.',
      items: ['Gmail Trigger receives the email', 'Information Extractor returns orderId and amount', 'IF checks amount ≤ 100', 'Slack "Send and Wait for Response" asks finance about bigger amounts', 'Stripe sends the refund'],
      why: 'Extract first, decide with a testable rule, ask a human where the risk is, and act last.' },
    { t: 'recap', points: ['Use an agent for open-ended tool choice; use focused AI nodes for fixed jobs.', 'Give every AI output a schema before logic depends on it.', 'Let IF and Switch make the decisions, so they are testable.', 'Put a [[human in the loop|human in the loop]] before costly or permanent actions; waiting is cheap.'],
      cheat: [['Information Extractor', 'text → JSON fields'], ['Text Classifier', 'text → one of N outputs'], ['Structured Output Parser', 'force a chain\'s reply into a schema'], ['Slack → Send and Wait for Response', 'human approval step']] }
  ]
};

const N4 = { title: 'AI automation', desc: 'Stage 4. Build AI agents with tools and memory, then make AI steps safe with schemas, rules and human approval.', lessons: [N4_agent, N4_pipes] };

;
// The course's command dictionary. One entry per command, flag family, node, expression or setting the lessons teach.
// Facts checked against docs.n8n.io (CLI commands, environment variables, node pages, v3.0 breaking changes), December 2026, n8n 3.6.
// Fields: kind, name (where the name comes from: a memory hook), what, use, flags [[flag, meaning]], sub, ex [[line, what you see]],
//         out { cmd, text, keys }, trap, also, sim (playground stand-in), match (regex source used to spot it in a typed line).
const COMMANDS = {
  /* ---------------- install and run ---------------- */
  'get.n8n.io': { kind: 'Shell', match: 'get\\.n8n\\.io',
    name: 'n8n\'s official one-line installer, served from get.n8n.io and piped into `sh`.',
    what: 'Downloads a small script that checks Docker, writes `./n8n/compose.yml` and `.env`, and starts n8n with docker compose.',
    use: 'curl -fsSL https://get.n8n.io | sh [-s -- <options>]',
    flags: [['--version <x.y.z>', 'install that n8n version instead of the current stable'], ['--no-start', 'write the files but do not start n8n'], ['--upgrade', 'pull a newer image for an existing install and restart it'], ['--help', 'list the options']],
    ex: [['curl -fsSL https://get.n8n.io | sh', 'n8n starts on http://localhost:5678; the files live in ./n8n'], ['curl -fsSL https://get.n8n.io | sh -s -- --no-start', 'only writes compose.yml and .env, so you can edit them first']],
    trap: 'Since n8n 3.0 Docker is the supported way to run n8n. Old guides say `npx n8n` or `npm i -g n8n`; those are no longer supported, so follow the Docker steps instead.',
    also: ['docker run', 'docker volume create'] },
  'docker volume create': { kind: 'Docker',
    name: 'A Docker “volume” is storage that outlives containers; `create` makes a named one.',
    what: 'Creates a named volume, such as `n8n_data`, that you mount into the container so workflows, credentials and the encryption key survive a rebuild.',
    use: 'docker volume create <name>',
    ex: [['docker volume create n8n_data', 'prints `n8n_data`. Docker would also create it on first use in `-v`']],
    trap: 'A container started without `-v n8n_data:/home/node/.n8n` keeps everything inside itself. `docker rm` then deletes your workflows and the key.',
    also: ['docker volume ls', 'docker run'] },
  'docker volume ls': { kind: 'Docker',
    name: '`ls` = list, as in the shell.',
    what: 'Lists the volumes Docker knows about, so you can check that `n8n_data` exists before you remove a container.',
    use: 'docker volume ls',
    ex: [['docker volume ls', 'a VOLUME NAME column, e.g. `n8n_data`']],
    trap: 'The volume being listed does not mean a container uses it. `docker ps` in this playground shows which volume each container has.',
    also: ['docker volume create', 'docker ps'] },
  'docker run': { kind: 'Docker',
    name: 'Create a container from an image and “run” it.',
    what: 'Starts n8n from the `n8nio/n8n` image with the name, port, volume and environment variables you give it.',
    use: 'docker run [-d | -it --rm] --name <name> -p 5678:5678 -v n8n_data:/home/node/.n8n -e KEY=value docker.n8n.io/n8nio/n8n[:version]',
    flags: [['-d, --detach', 'run in the background and print the container ID'], ['-it', 'interactive with a terminal: you see the logs, Ctrl-C stops it'], ['--rm', 'delete the container when it stops (the volume stays)'], ['--name <name>', 'a fixed name, so `docker exec n8n …` works. Names must be unique'], ['-p host:container', 'publish a port: `5678:5678` opens the editor on localhost:5678'], ['-v, --volume vol:path', 'mount a volume. n8n keeps its data in `/home/node/.n8n`'], ['-e, --env KEY=value', 'set an environment variable such as `N8N_ENCRYPTION_KEY`, `GENERIC_TIMEZONE` or `TZ`']],
    ex: [['docker run -it --rm --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n', 'the docs\' quick start: logs in your terminal, data in the volume'], ['docker run -d --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n -e N8N_ENCRYPTION_KEY=… docker.n8n.io/n8nio/n8n:3.6.8', 'a pinned version in the background, with a fixed key']],
    out: { cmd: 'docker logs n8n (after docker run)', text: 'Initializing n8n process\nn8n ready on ::, port 5678\nVersion: 3.6.8\n\nEditor is now accessible via:\nhttp://localhost:5678', keys: [['Version', 'the n8n version in the image: check it after an upgrade'], ['Editor is now accessible via', 'the URL n8n thinks it has. Behind a proxy set `N8N_EDITOR_BASE_URL` and `N8N_WEBHOOK_URL`']] },
    trap: 'Without `-v …:/home/node/.n8n` all data dies with the container. And `latest` can jump a major version on a restart: pin a tag such as `:3.6.8`.',
    also: ['docker volume create', 'docker logs', 'N8N_ENCRYPTION_KEY', 'docker pull'] },
  'docker ps': { kind: 'Docker',
    name: '`ps` = process status, borrowed from the Unix command.',
    what: 'Lists running containers. `-a` also shows stopped ones.',
    use: 'docker ps [-a]',
    flags: [['-a, --all', 'include stopped and crashed containers']],
    ex: [['docker ps', 'one row per running container'], ['docker ps -a', 'also the ones that exited, e.g. after a bad encryption key']],
    out: { cmd: 'docker ps (this playground)', text: 'NAME      STATUS     VOLUME\nn8n       Up         (none)', keys: [['STATUS', '`Up`, or `Exited (1)` when n8n crashed on start: read `docker logs`'], ['VOLUME', 'which volume holds `/home/node/.n8n`. `(none)` means the data lives only in the container']] },
    trap: 'Real `docker ps` has no VOLUME column; use `docker inspect n8n` to see mounts. The playground adds it so you can see the risk.',
    also: ['docker logs', 'docker run'] },
  'docker exec': { kind: 'Docker',
    name: '“Execute” a command inside a running container.',
    what: 'Runs a command, such as the n8n CLI or `cat`, inside the n8n container. This is how you run every `n8n …` CLI command on a Docker install.',
    use: 'docker exec [-u node] [-it] <container> <command…>',
    flags: [['-u, --user node', 'run as the `node` user, as the n8n docs do, so files you create belong to n8n'], ['-i, -t, -it', 'keep input open and give it a terminal; needed for interactive prompts']],
    ex: [['docker exec -u node -it n8n n8n --version', 'the n8n version, e.g. `3.6.8`'], ['docker exec -u node n8n n8n export:workflow --backup --output=/home/node/backup/workflows/', 'runs the export inside the container']],
    trap: 'The paths are inside the container. `--output=/home/node/backup` writes there, not on your server, so copy it out with `docker cp`.',
    also: ['docker cp', 'n8n export:workflow', 'cat'] },
  'docker cp': { kind: 'Docker',
    name: '`cp` = copy, between a container and the host.',
    what: 'Copies files or folders between a container and your server. One side is written `container:/path`.',
    use: 'docker cp <container>:<path> <host-path>   |   docker cp <host-path> <container>:<path>',
    ex: [['docker cp n8n:/home/node/backup ./backup', 'copies the export out to the host'], ['docker cp ./backup n8n:/home/node/backup', 'copies it into a new container before import']],
    trap: 'It works on stopped containers too, but it cannot reach a container you already removed. Copy the backup out before `docker rm`.',
    also: ['docker exec', 'ls'] },
  'docker rm': { kind: 'Docker',
    name: '`rm` = remove.',
    what: 'Deletes a container and everything stored inside it. Named volumes are kept.',
    use: 'docker rm [-f] <container>',
    flags: [['-f, --force', 'stop it first if it is running']],
    ex: [['docker rm -f n8n', 'prints `n8n`; the name is free for a new `docker run`']],
    trap: 'With no volume this deletes your workflows, credentials and encryption key. Export and copy out first.',
    also: ['docker cp', 'docker run', 'docker stop'] },
  'docker stop': { kind: 'Docker', match: '(^|\\s)docker\\s+(?:stop|start)(?=\\s)',
    name: 'Stop (or start again) a container without deleting it.',
    what: '`stop` sends SIGTERM, then kills after 10 s. `start` starts the same container again with the same settings.',
    use: 'docker stop <container>   |   docker start <container>',
    ex: [['docker stop n8n', 'prints `n8n`; running executions get time to finish'], ['docker start n8n', 'the same container, same env vars']],
    trap: '`start` reuses the old settings. To change an env var or image you must `docker rm` and `docker run` again.',
    also: ['docker rm', 'docker pull'] },
  'docker logs': { kind: 'Docker',
    name: 'What the container printed: its “logs”.',
    what: 'Shows a container\'s output. The first place to look when n8n will not start.',
    use: 'docker logs [--tail N] [-f] <container>',
    flags: [['--tail N, -n N', 'only the last N lines'], ['-f, --follow', 'keep printing new lines until Ctrl-C']],
    ex: [['docker logs --tail 20 n8n', 'the last 20 lines'], ['docker logs -f n8n', 'live output while you test a webhook']],
    out: { cmd: 'docker logs n8n (wrong key)', text: 'Error: Mismatching encryption keys. The encryption key in the settings file /home/node/.n8n/config does not match the N8N_ENCRYPTION_KEY env var.', keys: [['Mismatching encryption keys', 'the volume was created with another key. Use that key, or the credentials cannot be decrypted']] },
    trap: 'Logs of a removed container are gone. Read them before `docker rm`.',
    also: ['docker ps', 'N8N_ENCRYPTION_KEY'] },
  'docker pull': { kind: 'Docker',
    name: '“Pull” an image down from the registry.',
    what: 'Downloads an n8n image version. It does not change running containers: you then remove and re-run them (or `docker compose up -d`).',
    use: 'docker pull docker.n8n.io/n8nio/n8n[:version]',
    ex: [['docker pull docker.n8n.io/n8nio/n8n:3.6.8', 'downloads that exact version'], ['docker compose pull && docker compose down && docker compose up -d', 'the docs\' update steps for compose']],
    trap: 'Read the release notes before a major upgrade. 3.0 removed nodes such as Function, Cron and Item Lists; workflows using them stop working.',
    also: ['docker run', 'docker stop'] },
  'cat': { kind: 'Shell',
    name: 'Short for conCATenate: print files.',
    what: 'Prints a file. Here: n8n\'s settings file, which holds the encryption key if you never set one.',
    use: 'cat <file>',
    ex: [['docker exec n8n cat /home/node/.n8n/config', '`{ "encryptionKey": "…" }`']],
    trap: 'That key decrypts every credential. Put it in a password manager or secrets store, never in git or a chat.',
    also: ['N8N_ENCRYPTION_KEY', 'docker exec'] },
  'ls': { kind: 'Shell',
    name: '`ls` = list.',
    what: 'Lists the files in a folder, here the backup you copied to the host.',
    use: 'ls [path]',
    ex: [['ls ./backup', '`workflows/` and `credentials/`, one JSON file per item']],
    trap: 'An empty folder means the export or copy failed. Check before you delete the old container.',
    also: ['docker cp'] },

  /* ---------------- n8n CLI ---------------- */
  'n8n export:workflow': { kind: 'CLI',
    name: 'The n8n CLI\'s “export” command, “workflow” edition.',
    what: 'Writes workflows from the database to JSON files.',
    use: 'n8n export:workflow (--all | --id=<ID>) --output=<file|dir> [--pretty] [--separate]',
    flags: [['--all', 'every workflow'], ['--id=<ID>', 'only this workflow'], ['--backup', 'shorthand for `--all --pretty --separate`: the backup flag'], ['--output=<path>, -o', 'file, or folder with `--separate`'], ['--pretty', 'indented JSON, easy to diff in git'], ['--separate', 'one file per workflow; `--output` must be a folder'], ['--published', 'export the published versions instead of drafts'], ['--version=<ID>', 'export one saved version of a workflow'], ['--projectId=<ID>', 'only workflows in that project']],
    ex: [['n8n export:workflow --backup --output=/home/node/backup/workflows/', 'one pretty file per workflow'], ['n8n export:workflow --id=lead01 --output=lead.json', 'a single workflow in one file']],
    out: { cmd: 'n8n export:workflow --backup --output=backup/', text: 'Successfully exported 3 workflows.', keys: [['3 workflows', 'compare with the count in the editor before you trust the backup']] },
    trap: 'Workflows are only half a backup. Credentials are exported separately, and they only decrypt with the same encryption key.',
    also: ['n8n export:credentials', 'n8n import:workflow', 'docker cp'] },
  'n8n export:credentials': { kind: 'CLI',
    name: 'The “export” command, “credentials” edition.',
    what: 'Writes credentials to JSON files, encrypted with this instance\'s key unless you ask for plain text.',
    use: 'n8n export:credentials (--all | --id=<ID>) --output=<file|dir> [--pretty] [--separate] [--decrypted]',
    flags: [['--all', 'every credential'], ['--id=<ID>', 'only this credential'], ['--backup', '`--all --pretty --separate`'], ['--output=<path>, -o', 'file, or folder with `--separate`'], ['--pretty', 'indented JSON'], ['--separate', 'one file per credential'], ['--decrypted', 'plain-text secrets, for moving to an instance with another key'], ['--projectId=<ID>', 'only credentials in that project']],
    ex: [['n8n export:credentials --backup --output=/home/node/backup/credentials/', 'encrypted files, one per credential'], ['n8n export:credentials --all --decrypted --output=creds.json', 'readable secrets: handle like a password file']],
    trap: 'An encrypted export is useless without the key. A `--decrypted` export needs no key, so anyone who gets the file has your API keys. Delete it after use.',
    also: ['n8n import:credentials', 'N8N_ENCRYPTION_KEY', 'cat'] },
  'n8n import:workflow': { kind: 'CLI',
    name: '“Import” workflows from JSON.',
    what: 'Reads workflow JSON into the database.',
    use: 'n8n import:workflow --input=<file> | --separate --input=<dir>',
    flags: [['--input=<path>', 'the file, or the folder with `--separate`'], ['--separate', 'import every JSON file in the folder'], ['--projectId=<ID>', 'put them in this project'], ['--userId=<ID>', 'make this user the owner'], ['--activeState=false|fromJson', 'imported workflows stay unpublished (`false`) or keep the state saved in the file'], ['--skipMigrationChecks', 'skip the check that the database schema is current']],
    ex: [['n8n import:workflow --separate --input=/home/node/backup/workflows/', '`Successfully imported 3 workflows.`']],
    trap: 'A workflow with the same ID is overwritten, silently. Import into a fresh instance, or check IDs first. Publish imported workflows again.',
    also: ['n8n export:workflow', 'n8n import:credentials'] },
  'n8n import:credentials': { kind: 'CLI',
    name: '“Import” credentials from JSON.',
    what: 'Reads credential files into the database. Encrypted files only work if this instance has the key that encrypted them.',
    use: 'n8n import:credentials --input=<file> | --separate --input=<dir>',
    flags: [['--input=<path>', 'the file, or the folder with `--separate`'], ['--separate', 'import every file in the folder'], ['--projectId=<ID>', 'put them in this project'], ['--userId=<ID>', 'make this user the owner'], ['--skipMigrationChecks', 'skip the schema check']],
    ex: [['n8n import:credentials --separate --input=/home/node/backup/credentials/', '`Successfully imported 2 credentials.`']],
    out: { cmd: 'import with the wrong key', text: 'Credentials could not be decrypted. The likely reason is that a different "encryptionKey" was used to encrypt the data.', keys: [['different "encryptionKey"', 'start this instance with the old `N8N_ENCRYPTION_KEY`, or export `--decrypted` from the old one']] },
    trap: 'The import "succeeds" even with the wrong key; the error appears later, when a node uses the credential.',
    also: ['n8n export:credentials', 'N8N_ENCRYPTION_KEY'] },
  'n8n publish:workflow': { kind: 'CLI',
    name: '“Publish” = make the draft the live version, from the command line.',
    what: 'Publishes one workflow, like the Publish button. Triggers start using that version.',
    use: 'n8n publish:workflow --id=<ID> [--versionId=<V>]',
    flags: [['--id=<ID>', 'the workflow ID, the part of the editor URL after `/workflow/`'], ['--versionId=<V>', 'publish an older saved version instead of the latest']],
    ex: [['n8n publish:workflow --id=lead01', 'the production URL is registered. Picked up in about 15 s, without a restart']],
    trap: 'There is no `--all` for publish. The old `update:workflow --active=true` is deprecated; use this command.',
    also: ['n8n unpublish:workflow', 'Webhook'] },
  'n8n unpublish:workflow': { kind: 'CLI',
    name: 'The opposite of publish.',
    what: 'Stops a workflow\'s triggers: schedules stop and production webhook URLs return 404.',
    use: 'n8n unpublish:workflow --id=<ID> | --all',
    flags: [['--id=<ID>', 'one workflow'], ['--all', 'every workflow: handy before a risky migration']],
    ex: [['n8n unpublish:workflow --all', 'nothing runs until you publish again']],
    trap: 'The draft is kept; nothing is deleted. Publish again to bring the trigger back.',
    also: ['n8n publish:workflow'] },
  'n8n worker': { kind: 'CLI',
    name: 'Start n8n as a “worker”: a process that only runs executions from the queue.',
    what: 'In queue mode, workers take jobs from Redis and run them. Add more workers to run more at once.',
    use: 'n8n worker [--concurrency=N]',
    flags: [['--concurrency=N', 'how many executions one worker runs at once. Default 10; the docs advise 5 or more']],
    ex: [['docker run … -e EXECUTIONS_MODE=queue docker.n8n.io/n8nio/n8n worker --concurrency=10', 'a worker container using the same image']],
    trap: 'Every worker needs the same `N8N_ENCRYPTION_KEY`, database and Redis settings as the main instance, or jobs fail to decrypt credentials.',
    also: ['EXECUTIONS_MODE', 'n8n webhook', 'QUEUE_BULL_REDIS_HOST'] },
  'n8n webhook': { kind: 'CLI',
    name: 'Start n8n as a “webhook” process: it only receives production webhook calls.',
    what: 'In queue mode, webhook processes take HTTP calls and put jobs on the queue, so the main instance is not the bottleneck. Put them behind a load balancer on `/webhook/*`.',
    use: 'n8n webhook',
    ex: [['docker run … -e EXECUTIONS_MODE=queue docker.n8n.io/n8nio/n8n webhook', 'a webhook process; it has no flags']],
    trap: 'Test URLs (`/webhook-test/…`) still go to the main instance. Only route `/webhook/*` to webhook processes.',
    also: ['n8n worker', 'EXECUTIONS_MODE'] },

  /* ---------------- environment variables ---------------- */
  'N8N_ENCRYPTION_KEY': { kind: 'Env var',
    name: 'The “key” n8n uses to “encrypt” stored credentials.',
    what: 'If unset, n8n makes a random key on first start and saves it in `/home/node/.n8n/config`. Set it yourself so every instance and worker uses the same one.',
    use: '-e N8N_ENCRYPTION_KEY=<long random string>',
    flags: [['(unset)', 'random key written to the config file on first launch'], ['<string>', 'must match the key in an existing data folder, or n8n refuses to start']],
    ex: [['-e N8N_ENCRYPTION_KEY=$(openssl rand -hex 32)', 'only for a brand-new instance. Save the value']],
    trap: 'Losing the key means re-entering every credential. Since 3.0 you can also rotate keys in Settings > Data Encryption Keys; keep the old ones until rotation finishes.',
    also: ['cat', 'n8n import:credentials', 'docker logs'] },
  'N8N_WEBHOOK_URL': { kind: 'Env var',
    name: 'The public base URL n8n puts in front of webhook paths.',
    what: 'Behind a reverse proxy n8n only knows `localhost:5678`. This tells it the public address, so the URLs shown in the Webhook node (and sent to Slack, Stripe…) are right.',
    use: 'N8N_WEBHOOK_URL=https://auto.acme.io/',
    flags: [['(unset)', 'built from N8N_PROTOCOL, N8N_HOST and N8N_PORT: `http://localhost:5678/`'], ['https://…/', 'your public URL, with the trailing slash']],
    ex: [['N8N_WEBHOOK_URL=https://auto.acme.io/', 'the node shows `https://auto.acme.io/webhook/lead`']],
    trap: 'Older guides call it `WEBHOOK_URL`. That still works as an alias but is deprecated. Also set `N8N_PROXY_HOPS=1` so n8n trusts the proxy\'s client IP for IP allowlists.',
    also: ['Webhook', 'N8N_PROXY_HOPS'] },
  'N8N_PROXY_HOPS': { kind: 'Env var',
    name: 'How many proxy “hops” sit in front of n8n.',
    what: 'With 1 or more, n8n reads the client IP from `X-Forwarded-For`, so rate limits and the Webhook IP allowlist see the real caller.',
    use: 'N8N_PROXY_HOPS=1',
    flags: [['0', 'default: no proxy, use the socket address'], ['1', 'one proxy (nginx, Caddy, Traefik)']],
    ex: [['N8N_PROXY_HOPS=1', 'the IP(s) Allowlist option works behind nginx']],
    trap: 'Leave it at 0 if nothing is in front: otherwise anyone can fake their IP with a header.',
    also: ['N8N_WEBHOOK_URL'] },
  'DB_TYPE': { kind: 'Env var', match: '(^|[\\s|;&(])DB_(?:TYPE|POSTGRESDB_\\w+)(?=$|[\\s=])',
    name: 'Which “database” n8n stores everything in.',
    what: 'SQLite (a file in the data folder) by default. Postgres for production, queue mode and backups you can manage.',
    use: 'DB_TYPE=postgresdb  DB_POSTGRESDB_HOST=…  DB_POSTGRESDB_DATABASE=…  DB_POSTGRESDB_USER=…  DB_POSTGRESDB_PASSWORD=…',
    flags: [['DB_TYPE', '`sqlite` (default) or `postgresdb`'], ['DB_POSTGRESDB_HOST', 'default `localhost`; in compose, the service name, e.g. `postgres`'], ['DB_POSTGRESDB_PORT', 'default 5432'], ['DB_POSTGRESDB_DATABASE', 'default `n8n`'], ['DB_POSTGRESDB_USER', 'default `postgres`'], ['DB_POSTGRESDB_PASSWORD', 'no default; read it from a secret'], ['DB_POSTGRESDB_SCHEMA', 'default `public`']],
    ex: [['-e DB_TYPE=postgresdb -e DB_POSTGRESDB_HOST=postgres', 'n8n uses Postgres; the logs show `DB: postgresdb`']],
    trap: 'Switching the type does not move data. Export workflows and credentials, switch, then import.',
    also: ['EXECUTIONS_MODE', 'n8n export:workflow'] },
  'EXECUTIONS_MODE': { kind: 'Env var',
    name: 'How “executions” are run: in the main process, or through a queue.',
    what: '`queue` puts each execution on Redis so separate worker processes run it. Needed to scale past one machine.',
    use: 'EXECUTIONS_MODE=queue',
    flags: [['regular', 'default: the main instance runs everything'], ['queue', 'main + Redis + workers (and optional webhook processes)']],
    ex: [['-e EXECUTIONS_MODE=queue -e QUEUE_BULL_REDIS_HOST=redis', 'set on main, workers and webhook processes alike']],
    trap: 'Queue mode needs Postgres, not SQLite, and the same key everywhere. Since 3.0 manual executions also run on workers.',
    also: ['n8n worker', 'QUEUE_BULL_REDIS_HOST', 'N8N_CONCURRENCY_PRODUCTION_LIMIT'] },
  'QUEUE_BULL_REDIS_HOST': { kind: 'Env var', match: '(^|[\\s|;&(])QUEUE_BULL_REDIS_\\w+(?=$|[\\s=])',
    name: 'Bull is the job-queue library n8n uses; it lives in Redis.',
    what: 'Where Redis is. Main, workers and webhook processes must all point at the same one.',
    use: 'QUEUE_BULL_REDIS_HOST=redis  QUEUE_BULL_REDIS_PORT=6379',
    flags: [['QUEUE_BULL_REDIS_HOST', 'default `localhost`'], ['QUEUE_BULL_REDIS_PORT', 'default 6379'], ['QUEUE_BULL_REDIS_PASSWORD', 'set it if Redis needs auth'], ['QUEUE_BULL_REDIS_DB', 'default 0']],
    ex: [['-e QUEUE_BULL_REDIS_HOST=redis', 'every process finds the queue']],
    trap: 'Redis holds the queue, not your data. If it restarts, queued jobs can be lost; executions already saved in Postgres are not.',
    also: ['EXECUTIONS_MODE', 'n8n worker'] },
  'N8N_CONCURRENCY_PRODUCTION_LIMIT': { kind: 'Env var',
    name: 'A cap on how many production executions run at once.',
    what: 'In regular mode, extra executions wait in line instead of all running at once and exhausting memory.',
    use: 'N8N_CONCURRENCY_PRODUCTION_LIMIT=20',
    flags: [['-1', 'default: no limit'], ['N', 'at most N production executions at once (regular mode)']],
    ex: [['N8N_CONCURRENCY_PRODUCTION_LIMIT=20', 'the 21st webhook call waits for a free slot']],
    trap: 'In queue mode the per-worker `--concurrency` flag is the knob instead.',
    also: ['n8n worker', 'EXECUTIONS_MODE'] },
  'EXECUTIONS_DATA_SAVE_ON_ERROR': { kind: 'Env var', match: '(^|[\\s|;&(])EXECUTIONS_DATA_\\w+(?=$|[\\s=])',
    name: 'Whether to keep the data of failed (or successful) executions.',
    what: 'Controls what lands in the Executions list, and how long it stays.',
    use: 'EXECUTIONS_DATA_SAVE_ON_ERROR=all  EXECUTIONS_DATA_SAVE_ON_SUCCESS=none',
    flags: [['EXECUTIONS_DATA_SAVE_ON_ERROR', '`all` (default) or `none`'], ['EXECUTIONS_DATA_SAVE_ON_SUCCESS', '`all` (default) or `none`: `none` saves a lot of database space'], ['EXECUTIONS_DATA_PRUNE', 'default true: delete old executions'], ['EXECUTIONS_DATA_MAX_AGE', 'hours to keep, default 336 (14 days)'], ['EXECUTIONS_DATA_PRUNE_MAX_COUNT', 'keep at most this many, default 10000']],
    ex: [['EXECUTIONS_DATA_SAVE_ON_SUCCESS=none', 'only failures are kept for debugging']],
    trap: 'Keep failures saved: without them you cannot open the failed run, see the bad item, or retry it.',
    also: ['Error Trigger', 'On Error'] },
  'NODE_FUNCTION_ALLOW_EXTERNAL': { kind: 'Env var', match: '(^|[\\s|;&(])NODE_FUNCTION_ALLOW_(?:EXTERNAL|BUILTIN)(?=$|[\\s=])',
    name: 'Which modules the Code node may `require`.',
    what: 'By default the Code node can import nothing. Self-hosted admins can allow built-in Node modules and npm packages that are installed in the image.',
    use: 'NODE_FUNCTION_ALLOW_BUILTIN=crypto  NODE_FUNCTION_ALLOW_EXTERNAL=lodash,dayjs',
    flags: [['NODE_FUNCTION_ALLOW_BUILTIN', 'built-in modules, comma-separated, or `*` for all'], ['NODE_FUNCTION_ALLOW_EXTERNAL', 'npm packages, comma-separated (they must be installed in the image)']],
    ex: [['NODE_FUNCTION_ALLOW_BUILTIN=crypto', '`const crypto = require(\'crypto\')` now works']],
    trap: 'n8n Cloud does not allow external modules; only `crypto` and `moment` are available there.',
    also: ['Code', 'N8N_BLOCK_ENV_ACCESS_IN_NODE'] },
  'N8N_BLOCK_ENV_ACCESS_IN_NODE': { kind: 'Env var',
    name: 'Block reading environment variables from nodes.',
    what: 'Default `true`: expressions and the Code node cannot read `$env`, so a workflow cannot leak the server\'s secrets.',
    use: 'N8N_BLOCK_ENV_ACCESS_IN_NODE=false',
    flags: [['true', 'default: `$env` is blocked'], ['false', 'only this exact string allows access']],
    ex: [['{{ $env.API_KEY }}', 'blocked by default: put secrets in credentials instead']],
    trap: 'Do not switch it off just to read an API key. Credentials are encrypted and never shown in execution data.',
    also: ['Code', 'N8N_RUNNERS_TASK_TIMEOUT'] },
  'N8N_RUNNERS_TASK_TIMEOUT': { kind: 'Env var',
    name: 'How long one Code-node task may run in the task runner.',
    what: 'The runner stops a Code node task after this many seconds and restarts.',
    use: 'N8N_RUNNERS_TASK_TIMEOUT=60',
    flags: [['60', 'default since 3.0 (it was 300)'], ['N', 'seconds, greater than 0']],
    ex: [['N8N_RUNNERS_TASK_TIMEOUT=120', 'gives slow code two minutes']],
    trap: 'A Code node that waits on something slow is the real problem. Move waiting into Wait or HTTP Request nodes.',
    also: ['Code'] },

  /* ---------------- expressions ---------------- */
  '{{ }}': { kind: 'Expression', match: '\\{\\{',
    name: 'Double curly braces mark the part of a field that is code, not text.',
    what: 'Any node field can mix fixed text and expressions: `New lead: {{ $json.name }}`. The inside is JavaScript, evaluated per item.',
    use: 'text {{ javascript expression }} text',
    ex: [['Hello {{ $json.name }}', '`Hello Ada`'], ['{{ $json.total * 1.2 }}', 'maths works: `24`'], ['{{ $json.tags.join(", ") }}', 'any JS method on the value']],
    trap: 'A field must be switched to Expression mode (or start with `=` in JSON); typed `{{ }}` in Fixed mode is plain text.',
    also: ['$json', '$()'] },
  '$json': { kind: 'Expression', match: '\\$json\\b',
    name: 'Short for the current item\'s JSON.',
    what: 'The current input item\'s data, from the node directly before this one. Same as `$input.item.json`.',
    use: '$json.field   $json.nested.field   $json["field with spaces"]',
    flags: [['$json.a.b', 'read nested fields with dots'], ['$json["a b"]', 'brackets for odd names'], ['$json.list[0]', 'arrays by index']],
    ex: [['{{ $json.company.name }}', '`Acme`'], ['{{ $json.body.email }}', 'a Webhook puts the posted JSON under `body`']],
    trap: '`$json` is always the “previous” node\'s output, not the trigger\'s. Two nodes later, use `$(\'Webhook\').item.json…`. A missing parent object (`$json.x.y` when `x` is undefined) throws.',
    also: ['$()', '$input', '??'] },
  '$()': { kind: 'Expression', match: '\\$\\(',
    name: '`$` + a node name in brackets: data from that node.',
    what: 'Reads output from any earlier node, by name. `.item` follows paired items back to the matching item.',
    use: "$('Node name').item.json.field",
    flags: [['.item', 'the item paired with the current one: the usual choice'], ['.first() / .last()', 'the first or last output item'], ['.all()', 'every output item, as an array'], ['.itemMatching(i)', 'the paired item for input index i (use in Code)'], ['.isExecuted', 'true if that node has run in this execution']],
    ex: [["{{ $('Webhook').item.json.body.name }}", 'the name from the trigger, two nodes later'], ["{{ $('HTTP Request').all().length }}", 'how many items it returned']],
    trap: 'The name must match the node exactly; renaming a node updates expressions, but copy-pasted text does not. 3.0 removed `$getPairedItem()`; use `.item` or `.itemMatching()`.',
    also: ['$json', '$input'] },
  '$input': { kind: 'Expression', match: '\\$input\\b',
    name: 'The “input” of the current node.',
    what: 'All or one of the items coming into this node. Mostly used in the Code node.',
    use: '$input.item   $input.all()   $input.first()   $input.last()',
    flags: [['$input.item', 'the current item (per-item mode, expressions)'], ['$input.all()', 'every input item (Run Once for All Items)'], ['$input.first() / .last()', 'one item']],
    ex: [['return $input.all().filter(i => i.json.paid)', 'a Code node that keeps paid items']],
    trap: 'In Run Once for All Items mode there is no current item: `$input.item` and `$json` are not available. Loop over `$input.all()`.',
    also: ['Code', '$json'] },
  '$now': { kind: 'Expression', match: '\\$(?:now|today)\\b',
    name: 'The current time (`$now`) or midnight today (`$today`), as a Luxon DateTime.',
    what: 'Dates in n8n expressions are Luxon objects with `plus`, `minus`, `startOf` and `toFormat`.',
    use: "$now.minus({ days: 7 }).toFormat('yyyy-LL-dd')",
    flags: [['.plus({ days: 1 }) / .minus(…)', 'add or subtract time'], ['.startOf(\'month\')', 'round down'], ['.toFormat(\'…\')', 'tokens: yyyy year, LL month, LLL Jan, dd day, d day, cccc Monday, HH:mm time'], ['.toISO()', '`2026-12-18T09:00:00.000+01:00`'], ['"…".toDateTime()', 'turn a date string into a DateTime']],
    ex: [["{{ $now.toFormat('cccc d LLL') }}", '`Friday 18 Dec`'], ["{{ $today.minus({ days: 7 }).toISO() }}", 'a week ago, midnight']],
    trap: '`mm` is minutes, `LL` is the month. And the time zone is the workflow\'s, or `GENERIC_TIMEZONE` on the server.',
    also: ['Schedule Trigger', '{{ }}'] },
  '.toTitleCase()': { kind: 'Expression', match: '\\.(?:toTitleCase|extractDomain|trim|toLowerCase|toUpperCase|isEmail|toDateTime)\\(',
    name: 'n8n adds helper methods to strings; these are the common ones.',
    what: 'Clean text without a Code node.',
    use: "$json.name.toTitleCase()   $json.email.extractDomain()",
    flags: [['.toTitleCase()', '`ada lovelace` → `Ada Lovelace`'], ['.extractDomain()', '`ada@acme.io` → `acme.io`'], ['.isEmail()', 'true or false'], ['.trim() / .toLowerCase()', 'plain JavaScript string methods work too'], ['.toDateTime()', 'string → Luxon DateTime']],
    ex: [["{{ $json.email.trim().toLowerCase() }}", '`ada@acme.io`']],
    trap: 'Calling a method on a missing field throws ("Cannot read properties of undefined"). Guard with `??` or `?.`.',
    also: ['??', '$json'] },
  '??': { kind: 'Expression', match: '\\?\\?',
    name: 'The “nullish” operator: "or, if empty".',
    what: 'Gives a fallback when the left side is `null` or `undefined`. With `?.` it stops errors on missing fields.',
    use: "$json.name ?? 'there'",
    ex: [["Hi {{ $json.body?.name ?? 'there' }}", '`Hi there` when no name was sent']],
    trap: '`??` keeps `0` and `""`; `||` replaces them too. Pick on purpose.',
    also: ['$json', '.toTitleCase()'] },
  'data': { kind: 'Sandbox', sim: true, match: '^data$',
    name: 'This playground\'s stand-in for the input panel on the left of a node.',
    what: 'Shows the items the current node can read, like the INPUT panel in the editor.',
    use: 'data',
    ex: [['data', 'the JSON under `$json`, plus the earlier nodes you can reach with `$()`']],
    trap: 'In the editor, drag a field from the input panel into a parameter: n8n writes the expression for you.',
    also: ['$json', '$()'] },
  '$execution': { kind: 'Expression', match: '\\$(?:execution|workflow)\\b',
    name: 'Facts about this run (`$execution`) and this workflow (`$workflow`).',
    what: 'Handy for logs, alerts and links back to the run.',
    use: '$execution.id   $execution.mode   $execution.resumeUrl   $workflow.name',
    flags: [['$execution.id', 'the run\'s ID, as in the Executions list'], ['$execution.mode', '`test` or `production`'], ['$execution.resumeUrl', 'the URL that resumes a Wait node set to On Webhook Call'], ['$workflow.id / .name', 'this workflow']],
    ex: [['Failed run {{ $execution.id }} in {{ $workflow.name }}', 'a useful alert line']],
    trap: '`resumeUrl` changes on every run and on partial test runs. Send it from the same execution that waits.',
    also: ['Wait', 'Error Trigger'] },
  '$fromAI()': { kind: 'Expression', match: '\\$fromAI\\(',
    name: 'Let the AI fill in this parameter.',
    what: 'In a tool connected to an AI Agent, marks a value the model must provide when it calls the tool.',
    use: "$fromAI('key', 'description', 'type', defaultValue)",
    flags: [['key', 'required: 1–64 letters, digits, _ or -'], ['description', 'tells the model what to put there'], ['type', '`string` (default), `number`, `boolean` or `json`'], ['defaultValue', 'used when the model gives nothing']],
    ex: [["https://shop.acme.io/api/orders/{{ $fromAI('orderId', 'the order number', 'string') }}", 'the agent fills in the order number']],
    trap: 'Only works in tools on an AI Agent, not in normal nodes or the Code tool. The star button in a field writes it for you.',
    also: ['AI Agent', 'HTTP Request'] },

  /* ---------------- nodes ---------------- */
  'Schedule Trigger': { kind: 'Node',
    name: 'Starts a workflow on a “schedule”. Replaces the old Cron and Interval nodes (removed in 3.0).',
    what: 'Runs the workflow every N seconds, minutes, hours, days, weeks or months, or on a cron expression, once published.',
    use: 'Trigger Rules → Trigger Interval → fields for that interval',
    flags: [['Trigger Interval', 'Seconds, Minutes, Hours, Days, Weeks, Months or Custom (Cron)'], ['Trigger at Hour / Minute', 'when in the day it fires'], ['Expression (Cron)', 'e.g. `0 9 * * 1-5` = 09:00 Monday to Friday; an optional seconds field goes first'], ['If Execution Is Missed (Settings)', 'Don\'t Run Missed Executions (default), or run the most recent missed one']],
    ex: [['Weeks · Monday · 9 · 0', 'every Monday at 09:00'], ['0 */15 * * * *', 'Cron with seconds: every 15 minutes']],
    trap: 'It only runs while the workflow is published, and uses the workflow\'s time zone (else `GENERIC_TIMEZONE`, default America/New_York). Execute workflow only tests it once.',
    also: ['$now', 'n8n publish:workflow'] },
  'Split Out': { kind: 'Node',
    name: '“Split” one item\'s list “out” into many items.',
    what: 'Turns one item holding an array into one item per array entry, so later nodes run once per entry.',
    use: 'Field To Split Out · Include',
    flags: [['Field To Split Out', 'the array field, e.g. `orders`'], ['Include', 'No Other Fields, All Other Fields, or Selected Other Fields'], ['Destination Field Name (option)', 'rename the field in the output'], ['Disable Dot Notation (option)', 'treat `a.b` as one field name']],
    ex: [['Field To Split Out: orders', '1 item with 4 orders → 4 items']],
    trap: 'Point it at the array itself, not at the parent object, or you get one item back.',
    also: ['Aggregate', '$input'] },
  'Aggregate': { kind: 'Node',
    name: '“Aggregate” = gather many into one.',
    what: 'Combines many items into one item holding a list, the reverse of Split Out.',
    use: 'Aggregate: Individual Fields | All Item Data',
    flags: [['Individual Fields → Input Field Name', 'collect one field from every item into a list'], ['All Item Data → Put Output in Field', 'put whole items in one list, e.g. `data`'], ['Merge Lists (option)', 'flatten lists of lists'], ['Keep Missing And Null Values (option)', 'keep empty values in the list']],
    ex: [['Individual Fields · email', '6 items → 1 item `{ email: [ … 6 … ] }`']],
    trap: 'For totals and counts use the Summarize node, or a Code node; Aggregate only collects.',
    also: ['Split Out', 'Code'] },
  'Edit Fields (Set)': { kind: 'Node', match: 'Edit Fields',
    name: 'The “Set” node, renamed: it edits the fields on each item.',
    what: 'Adds, renames or overwrites fields with fixed values or expressions. Often used to shape data for the next app.',
    use: 'Mode: Manual Mapping | JSON · Fields to Set · Include Other Input Fields',
    flags: [['Manual Mapping', 'one row per field: name, type, value'], ['JSON', 'write the whole output object, with expressions inside'], ['Include Other Input Fields', 'off by default: only your fields come out. On: All, Selected or All Except'], ['Support Dot Notation (option)', 'on by default: `a.b` creates a nested field']],
    ex: [['name = {{ $json.first }} {{ $json.last }}', 'one new field `name`']],
    trap: 'With Include Other Input Fields off, everything you did not set is dropped. That surprises people who expect "add a field".',
    also: ['$json', 'Filter'] },
  'Filter': { kind: 'Node',
    name: 'Lets matching items through; drops the rest.',
    what: 'Keeps items that pass the conditions. Dropped items are gone, not routed anywhere.',
    use: 'Conditions (AND / OR) · Options',
    flags: [['Conditions', 'value, typed operator (String/Number/Date/Boolean/Array/Object), value'], ['AND / OR', 'all conditions, or any'], ['Ignore Case (option)', 'compare strings case-insensitively'], ['Less Strict Type Validation (option)', 'compare `"5"` with `5`']],
    ex: [['{{ $json.status }} is equal to paid', 'only paid orders continue']],
    trap: 'Need the other items too? Use IF, which has a false output.',
    also: ['IF', 'Edit Fields (Set)'] },
  'IF': { kind: 'Node',
    name: 'Two doors: “true” and “false”.',
    what: 'Sends each item to the true or false output depending on the conditions.',
    use: 'Conditions (AND / OR) → outputs true | false',
    flags: [['Conditions', 'typed comparisons, like Filter'], ['Convert types where required', 'off by default: `"5"` vs `5` fails the type check'], ['Ignore Case (option)', 'string comparisons ignore case']],
    ex: [['{{ $json.score }} is greater than 70', 'hot leads on true, the rest on false']],
    trap: 'A number that arrives as text (`"85"`) fails a Number comparison with a type error. Turn on Convert types, or fix the data first.',
    also: ['Switch', 'Merge', 'Filter'] },
  'Switch': { kind: 'Node',
    name: 'Like a railway switch: many tracks.',
    what: 'Routes each item to one of several outputs by rules or by an expression that returns the output number.',
    use: 'Mode: Rules | Expression · Routing Rules · Options',
    flags: [['Rules', 'one rule per output; name outputs with Rename Output'], ['Expression · Number of Outputs · Output Index', 'an expression returns 0, 1, 2…'], ['Fallback Output (option)', 'None (default: unmatched items are dropped), Extra Output, or an existing output'], ['Send data to all matching outputs (option)', 'off: first match wins']],
    ex: [['country = DE → 0 · country = FR → 1 · Fallback: Extra Output', 'everything else lands on "Fallback"']],
    trap: 'Without a fallback output, items that match no rule disappear silently.',
    also: ['IF', 'Merge'] },
  'Merge': { kind: 'Node',
    name: 'Brings branches back together.',
    what: 'Waits for its inputs and combines them: append, join on a field, pair by position, SQL, or pick one branch.',
    use: 'Mode: Append | Combine (Matching Fields, Position, All Combinations) | SQL Query | Choose Branch',
    flags: [['Append', 'input 1 items, then input 2 items (up to 10 inputs)'], ['Combine by Matching Fields', 'join like SQL: Fields to Match, e.g. `email` = `email`'], ['Output Type', 'Keep Matches (default), Keep Non-Matches, Keep Everything, Enrich Input 1, Enrich Input 2'], ['Combine by Position', 'item 1 with item 1, 2 with 2…'], ['SQL Query', 'AlaSQL over `input1`, `input2`'], ['Choose Branch', 'wait for both, output one']],
    ex: [['Matching Fields · email · Enrich Input 1', 'every lead, plus CRM fields when the email is known']],
    trap: 'Keep Matches drops leads the CRM does not know. To keep every lead, use Enrich Input 1.',
    also: ['IF', 'Switch'] },
  'Loop Over Items': { kind: 'Node',
    name: 'Was called Split in Batches: it “loops” over the items one batch at a time.',
    what: 'Sends a batch out of `loop`, waits for it to come back, sends the next. When all are done, everything leaves through `done`.',
    use: 'Batch Size · outputs loop | done',
    flags: [['Batch Size', 'items per round, e.g. 10'], ['Reset (option)', 'treat incoming data as a new set each time: for paging until a condition'], ['loop output', 'connect the work, then wire the last node back into Loop Over Items'], ['done output', 'all processed items, combined']],
    ex: [['Batch Size 10 → HTTP Request → Wait 1 s → back', '500 contacts in 50 rounds, slow enough for the API']],
    trap: 'Most nodes already run once per item. You only need a loop to slow down, batch, or page. With Reset on, give it an exit condition or it loops forever.',
    also: ['Wait', 'HTTP Request', 'Retry On Fail'] },
  'Wait': { kind: 'Node',
    name: 'Pauses the run, and saves it, until time passes or something calls back.',
    what: 'Pauses for an interval, until a date, until a webhook call to `$execution.resumeUrl`, or until a form is submitted.',
    use: 'Resume: After Time Interval | At Specified Time | On Webhook Call | On Form Submitted',
    flags: [['After Time Interval', 'Wait Amount (default 5) and Unit (Seconds…Days)'], ['At Specified Time', 'a date and time'], ['On Webhook Call', 'resume when `$execution.resumeUrl` is called'], ['On Form Submitted', 'show a form; resume with its answers'], ['Limit Wait Time', 'give up after a while instead of waiting forever']],
    ex: [['After Time Interval · 1 · Seconds', 'a pause between batches']],
    trap: 'Waits over 65 seconds are written to the database and resumed later, so long waits survive restarts; short ones keep the process busy.',
    also: ['Loop Over Items', '$execution'] },
  'HTTP Request': { kind: 'Node',
    name: 'The do-anything node: send an “HTTP request” to any API.',
    what: 'Calls an API with any method, auth, query, headers and body, and turns the response into items.',
    use: 'Method · URL · Authentication · Send Query/Headers/Body · Options',
    flags: [['Method', 'GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS'], ['Authentication', 'Predefined Credential Type (e.g. Slack) or Generic: Basic, Header, OAuth2, Query…'], ['Send Body', 'JSON, Form-Data, Form URLencoded, n8n Binary File, Raw'], ['Batching (option)', 'Items per Batch + Batch Interval (ms): built-in rate limiting'], ['Pagination (option)', 'Update a Parameter in Each Request, or Response Contains Next URL; uses `$response` and `$pageCount`'], ['Response (option)', 'Include Response Headers and Status; Never Error; Response Format'], ['Timeout (option)', 'milliseconds before it gives up'], ['Import cURL', 'paste a curl command from the API docs']],
    ex: [['GET https://api.acme.io/contacts/{{ $json.id }}', 'one request per item'], ['Batching: 10 items / 1000 ms', 'at most 10 calls a second']],
    out: { cmd: 'a failing call with On Error: Continue (using error output)', text: '{ "error": { "message": "429 - Too Many Requests", "httpCode": "429" } }', keys: [['httpCode', 'the API\'s status: 429 means slow down, 401 means fix credentials'], ['message', 'n8n\'s summary; the API\'s own body is often in `details`']] },
    trap: 'Do not paste API keys into headers. Create a credential, so the key is encrypted and hidden from execution data. 3.0 removed the separate "HTTP Request Tool": connect this node to an agent\'s Tool input instead.',
    also: ['Loop Over Items', 'Retry On Fail', '$fromAI()', 'curl'] },
  'Retry On Fail': { kind: 'Node', match: 'Retry On Fail',
    name: 'A node setting: try again when it fails.',
    what: 'Every node has a Settings tab. Retry On Fail re-runs the node after a failure, with a pause between tries.',
    use: 'Node → Settings → Retry On Fail · Max Tries · Wait Between Tries (ms)',
    flags: [['Max Tries', 'how many attempts in total'], ['Wait Between Tries (ms)', 'the pause, e.g. 2000 for rate limits'], ['Execute Once', 'run once with only the first item'], ['Always Output Data', 'output an empty item when there is no data (careful on IF loops)']],
    ex: [['Max Tries 3 · Wait 2000', 'a 429 gets two more chances, two seconds apart']],
    trap: 'Retrying a 400 or 401 just fails three times. Retry only errors that can pass: timeouts, 429, 5xx.',
    also: ['HTTP Request', 'On Error'] },
  'Code': { kind: 'Node',
    name: 'Write JavaScript (or Python) where no node fits.',
    what: 'Runs your code in a sandboxed task runner. It must return items: `[{ json: {…} }]`.',
    use: 'Mode: Run Once for All Items | Run Once for Each Item · Language: JavaScript | Python',
    flags: [['Run Once for All Items', 'default: runs once; read `$input.all()`, return a list'], ['Run Once for Each Item', 'runs per item; read `$input.item`, return one item'], ['Python', 'native Python in a task runner: `_items` / `_item`, bracket access'], ['console.log()', 'prints to the browser console while testing']],
    ex: [['return $input.all().map(i => ({ json: { email: i.json.email.toLowerCase() } }))', 'all items, cleaned']],
    trap: 'The Code node cannot make HTTP calls or read files; use HTTP Request and file nodes. Each task has 60 s (`N8N_RUNNERS_TASK_TIMEOUT`). Since 3.0 the old Function and Function Item nodes are gone: use Code.',
    also: ['$input', 'NODE_FUNCTION_ALLOW_EXTERNAL', 'N8N_RUNNERS_TASK_TIMEOUT', 'Remove Duplicates'] },
  'Remove Duplicates': { kind: 'Node',
    name: 'Drops items you have already seen.',
    what: 'Removes repeats within this run, or across runs by remembering values it has processed.',
    use: 'Operation: Remove Items Repeated Within Current Input | Remove Items Processed in Previous Executions | Clear Deduplication History',
    flags: [['Compare', 'All Fields, All Fields Except, or Selected Fields (e.g. `email`)'], ['Keep Items Where', 'Value Is New, Value Is Higher than Any Previous Value, or a later date'], ['Value to Dedupe On', 'the expression it remembers, e.g. `{{ $json.email }}`'], ['Scope', 'Node or Workflow'], ['History Size', 'how many values it remembers, default 10000']],
    ex: [['Within Current Input · Selected Fields · email', '7 sign-ups → 6 unique']],
    trap: 'Normalise first (trim, lower-case). `Ada@Acme.io` and `ada@acme.io ` count as two people otherwise.',
    also: ['Code', 'Edit Fields (Set)'] },
  'On Error': { kind: 'Node', match: 'On Error',
    name: 'A node setting: what happens when “this” node fails.',
    what: 'Decides whether one failing node stops the whole run.',
    use: 'Node → Settings → On Error',
    flags: [['Stop Workflow', 'default: the execution fails here'], ['Continue', 'go on with the last valid data, as if nothing happened'], ['Continue (using error output)', 'the node gets a second, red error output for failed items']],
    ex: [['HTTP Request · Continue (using error output) → Slack', 'bad invoices go to a channel; good ones carry on']],
    trap: 'Plain Continue hides failures. Prefer the error output, so failed items are handled, not forgotten.',
    also: ['Error Trigger', 'Stop and Error', 'Retry On Fail'] },
  'Error Trigger': { kind: 'Node',
    name: 'Starts a workflow when “another” workflow fails.',
    what: 'Build one "error workflow" with this trigger, then pick it in each workflow\'s Settings → Error workflow.',
    use: 'Error Trigger → alert nodes (Slack, email…)',
    out: { cmd: 'the item it outputs', text: '{\n  "execution": { "id": "231", "url": "https://n8n.acme.io/execution/231",\n    "error": { "message": "…" }, "lastNodeExecuted": "Create invoice", "mode": "trigger" },\n  "workflow": { "id": "1", "name": "Invoice sync" }\n}', keys: [['execution.url', 'link straight to the failed run'], ['lastNodeExecuted', 'which node broke'], ['execution.retryOf', 'only present when the failed run was a retry']] },
    ex: [['Failed: {{ $json.workflow.name }} at {{ $json.execution.lastNodeExecuted }}', 'a Slack alert line']],
    trap: 'It only fires for automatic runs, not when you click Execute workflow, so test it with a published workflow. The error workflow itself must be published.',
    also: ['On Error', 'Stop and Error', 'EXECUTIONS_DATA_SAVE_ON_ERROR'] },
  'Stop and Error': { kind: 'Node',
    name: 'Fail on purpose, with your own message.',
    what: 'Throws an error so the run fails and the error workflow fires, e.g. when data is wrong even though no node failed.',
    use: 'Error Type: Error Message | Error Object',
    flags: [['Error Message', 'a text, e.g. `Invoice {{ $json.id }} has no total`'], ['Error Object', 'a JSON object with your error fields']],
    ex: [['IF total is empty → Stop and Error', 'bad data stops loudly instead of creating a €0 invoice']],
    trap: 'It fails the whole execution. To skip one bad item and go on, use an IF branch instead.',
    also: ['Error Trigger', 'On Error'] },
  'Execute Sub-workflow': { kind: 'Node',
    name: 'Runs another workflow as if it were one node.',
    what: 'Calls a sub-workflow, passes it items, and (by default) waits for its result.',
    use: 'Source: Database (From list or ID) | Parameter · Workflow Inputs · Options',
    flags: [['Source → Database', 'pick the workflow from the list, or by ID'], ['Workflow Inputs', 'fields the sub-workflow declared; map values to them'], ['Wait for Sub-Workflow Completion (option)', 'on: get its output back. Off: fire and forget'], ['Mode', 'since 3.0 all items go into one sub-workflow run; put Loop Over Items in front to run per item']],
    ex: [['Score lead → inputs email, company', 'the child returns `{ score: 82 }`']],
    trap: 'Parents run the child\'s “published” version. Edit the child, forget to publish, and the parent still uses the old one.',
    also: ['When Executed by Another Workflow', 'Loop Over Items'] },
  'When Executed by Another Workflow': { kind: 'Node',
    name: 'The trigger a sub-workflow starts with.',
    what: 'Declares the inputs this workflow accepts when another workflow calls it.',
    use: 'Input data mode: Define using fields below | Define using JSON example | Accept all data',
    flags: [['Define using fields below', 'named, typed inputs: the caller sees them as fields'], ['Define using JSON example', 'paste an example object'], ['Accept all data', 'no contract; you must handle anything'], ['This workflow can be called by (Settings)', 'who may call it']],
    ex: [['email (string), company (string)', 'the parent\'s Execute Sub-workflow shows exactly these two fields']],
    trap: 'Accept all data hides mistakes. Declare fields, so a caller that forgets one gets `null` you can check.',
    also: ['Execute Sub-workflow'] },
  'Webhook': { kind: 'Node',
    name: 'A trigger that gives your workflow a URL other apps can call.',
    what: 'Starts the workflow on an HTTP request to its path, with a test URL and a production URL.',
    use: 'HTTP Method · Path · Authentication · Respond · Options',
    flags: [['HTTP Method', 'GET, POST, PUT, PATCH, DELETE, HEAD (Settings: Allow Multiple HTTP Methods)'], ['Path', 'e.g. `lead`, or `order/:id` with a variable'], ['Authentication', 'None, Basic Auth, Header Auth, JWT Auth'], ['Respond', 'Immediately, When Last Node Finishes, Using \'Respond to Webhook\' Node, Streaming'], ['Test URL', '`/webhook-test/<path>`: after Listen for test event, one call, up to 120 s, data on the canvas'], ['Production URL', '`/webhook/<path>`: while published; runs show in Executions only'], ['Options', 'IP(s) Allowlist, Allowed Origins (CORS), Raw Body, Response Code, Response Headers, Ignore Bots']],
    ex: [['POST /webhook/lead with JSON', 'the item is `{ headers, params, query, body }`: read `$json.body.email`']],
    out: { cmd: 'Respond: Immediately', text: 'HTTP/1.1 200 OK\n{"message":"Workflow got started"}', keys: [['Workflow got started', 'n8n answered before running anything. To return data, use When Last Node Finishes or Respond to Webhook']] },
    trap: 'Calling the test URL without listening gives 404, and so does the production URL of an unpublished workflow. Behind a proxy set `N8N_WEBHOOK_URL`, or the shown URLs say localhost.',
    also: ['Respond to Webhook', 'curl', 'N8N_WEBHOOK_URL', 'n8n publish:workflow'] },
  'Respond to Webhook': { kind: 'Node',
    name: 'Sends the HTTP “response” back to whoever called the Webhook.',
    what: 'Lets you choose the status code, headers and body, at the point in the workflow you choose.',
    use: 'Respond With · Response Body · Options (Response Code, Response Headers)',
    flags: [['Respond With', 'All Incoming Items, First Incoming Item, JSON, Text, Binary File, JWT Token, Redirect, No Data'], ['Response Code (option)', 'e.g. 201 Created, 422 for bad input'], ['Response Headers (option)', 'e.g. `Content-Type`'], ['Put Response in Field (option)', 'wrap the items in a field']],
    ex: [['JSON · {{ { ok: true, leadId: $json.id } }} · 201', '`HTTP/1.1 201` with the new ID']],
    trap: 'The Webhook must be set to "Using \'Respond to Webhook\' Node", or n8n errors with "Unused Respond to Webhook node found in the workflow".',
    also: ['Webhook', 'curl'] },
  'AI Agent': { kind: 'Node',
    name: 'A node that lets a chat model “act”: it may call tools in a loop until it can answer.',
    what: 'A cluster node: a Chat Model, optional Memory, and Tools plug into it. Since 3.0 it always works as a Tools Agent.',
    use: 'Prompt (from Chat Trigger, or Define below) · sub-nodes: Chat Model, Memory, Tool · Options',
    flags: [['Prompt', 'Take from previous node automatically (`chatInput`), or Define below'], ['System Message (option)', 'rules and role: what to do, what never to do'], ['Max Iterations (option)', 'default 10: how many model/tool rounds before it gives up'], ['Return Intermediate Steps (option)', 'include each tool call in the output'], ['Require Specific Output Format', 'connect an output parser'], ['Enable Streaming (option)', 'on by default; needs a Chat Trigger or a streaming Webhook']],
    ex: [['Chat Trigger → AI Agent (model + Simple Memory + get_order tool)', 'a support bot that looks up real orders']],
    trap: 'You must connect at least one tool. The tool\'s description is what the model reads to decide when to call it, so write it like docs.',
    also: ['Chat Trigger', 'Simple Memory', '$fromAI()', 'HTTP Request'] },
  'Chat Trigger': { kind: 'Node',
    name: 'Starts the workflow on each chat message.',
    what: 'Gives you a chat window (in the editor, hosted, or embedded on your site) and starts one execution per message.',
    use: 'Make Chat Publicly Available · Mode: Hosted Chat | Embedded Chat · Authentication · Options',
    flags: [['Make Chat Publicly Available', 'off while building: only the editor\'s chat works'], ['Mode', 'Hosted Chat (n8n\'s page) or Embedded Chat (`@n8n/chat` on your site)'], ['Authentication', 'None, Basic Auth, n8n User Auth'], ['Load Previous Session (option)', 'From Memory needs a memory sub-node on the trigger and the agent'], ['Response Mode (option)', 'When Last Node Finishes, Using Response Nodes, Streaming']],
    ex: [['Hosted Chat · Initial Message: "Hi! Ask me about an order."', 'a public chat page for the agent']],
    trap: 'Every message is an execution. A busy public chat can use up a Cloud plan; add authentication for internal bots.',
    also: ['AI Agent', 'Simple Memory'] },
  'Simple Memory': { kind: 'Node',
    name: 'The agent\'s short-term memory, kept by n8n.',
    what: 'Stores the last few messages per session, so the agent remembers "it" means order 1042.',
    use: 'Session Key · Context Window Length',
    flags: [['Session Key', 'which conversation this is, e.g. `{{ $json.sessionId }}` from the Chat Trigger'], ['Context Window Length', 'how many past exchanges the model sees']],
    ex: [['Context Window Length 5', 'the last 5 exchanges go into every model call']],
    trap: 'Do not use it in queue mode: each message may land on a different worker. Use a Postgres or Redis memory instead.',
    also: ['AI Agent', 'EXECUTIONS_MODE'] },
  'Information Extractor': { kind: 'Node',
    name: 'Pulls fixed fields out of free text with an AI model.',
    what: 'Reads text such as an email and returns the fields you defined, as JSON.',
    use: 'Text · Schema Type · Options (System Prompt Template)',
    flags: [['Text', 'usually `{{ $json.text }}`'], ['From Attribute Descriptions', 'list names and descriptions'], ['Generate From JSON Example', 'an example object; every field becomes required'], ['Define using JSON Schema', 'full control over types and required fields']],
    ex: [['orderId (string), reason (string), amount (number)', 'a refund email becomes `{ orderId: "1042", … }`']],
    trap: 'It can still invent values. Check the fields (IF: amount is a number, under the limit) before acting on them.',
    also: ['Text Classifier', 'Structured Output Parser', 'Send and Wait for Response'] },
  'Text Classifier': { kind: 'Node',
    name: 'Sorts text into categories you name, one output per category.',
    what: 'An AI-powered Switch: each item goes out of the branch for its category.',
    use: 'Input Prompt · Categories (name + description) · Options',
    flags: [['Categories', 'a name and a description each; the description is what the model reads'], ['Allow Multiple Classes To Be True', 'off: one category per item'], ['When No Clear Match', 'Discard Item (default) or Output on Extra \'Other\' Branch'], ['Include Confidence Scores', 'adds `classification.confidence` (0–1)']],
    ex: [['refund · question · complaint · When No Clear Match: Other', 'four outputs, nothing silently dropped']],
    trap: 'The default drops unmatched items. Turn on the Other branch so odd messages reach a human.',
    also: ['Information Extractor', 'Switch'] },
  'Structured Output Parser': { kind: 'Node',
    name: 'Forces a model\'s answer into a JSON shape.',
    what: 'A sub-node for an agent or chain: the model must answer in your schema, or the node fails.',
    use: 'Schema Type: Generate From JSON Example | Define using JSON Schema',
    flags: [['Generate From JSON Example', 'values are ignored; every field is required'], ['Define using JSON Schema', 'types, enums, optional fields (no `$ref`)'], ['Auto-fixing Output Parser', 'a separate sub-node that wraps it and asks the model to fix bad output']],
    ex: [['{ "decision": "approve", "reason": "…" }', 'the agent always returns these two fields']],
    trap: 'A schema checks shape, not truth. Validate values (amount limits, known IDs) before acting.',
    also: ['AI Agent', 'Information Extractor'] },
  'Send and Wait for Response': { kind: 'Node',
    name: 'An operation on Slack, Gmail, Telegram and others: send a message, then pause until a person answers.',
    what: 'Human in the loop. The run waits (saved, not running) until someone clicks Approve or Decline, or fills a form.',
    use: 'Slack → Message → Send and Wait for Response · Response Type',
    flags: [['Response Type → Approval', 'Approve / Decline buttons'], ['Response Type → Free Text / Custom Form', 'a reply or a form'], ['Output', '`data.approved` (true/false) and `respondedAt`'], ['Human review (AI Agent tools)', 'gate a tool call so a person approves it first']],
    ex: [['Approve refund of {{ $json.amount }} € for order {{ $json.orderId }}?', 'IF `$json.data.approved` → refund, else reply to the customer']],
    trap: 'Your n8n must be reachable from the internet over HTTPS so the button links (and Slack buttons) can reach it.',
    also: ['Wait', 'Information Extractor'] },

  /* ---------------- HTTP from the shell ---------------- */
  'curl': { kind: 'Shell',
    name: '"Client for URLs": send an HTTP request from the terminal.',
    what: 'The quickest way to call a webhook and see exactly what n8n answers.',
    use: "curl [-X METHOD] [-H 'Header: value'] [-d 'body'] [-i] <url>",
    flags: [['-X, --request METHOD', 'POST, PUT…; with `-d` curl already uses POST'], ['-H, --header \'K: V\'', 'add a header, e.g. `Content-Type: application/json` or `X-Api-Key`'], ['-d, --data \'…\'', 'the request body'], ['--data-raw \'…\'', 'the body exactly as written (no @file)'], ['-i, --include', 'show the status line and headers too'], ['-s, --silent', 'no progress bar'], ['-F, --form k=v', 'a form upload (multipart)']],
    ex: [["curl -X POST http://localhost:5678/webhook-test/lead -H 'Content-Type: application/json' -d '{\"email\":\"ada@acme.io\"}'", 'a test call while the editor listens'], ['curl -i http://localhost:5678/webhook/lead', 'a GET: n8n answers 404 when the node only takes POST']],
    out: { cmd: 'an unregistered URL', text: 'HTTP/1.1 404 Not Found\n{"code":404,"message":"The requested webhook \\"POST lead\\" is not registered.","hint":"The workflow must be published…"}', keys: [['not registered', 'not listening (test URL) or not published (production URL), or the wrong method'], ['hint', 'n8n tells you which of the two it is']] },
    trap: 'Without `Content-Type: application/json`, n8n does not parse the body as JSON, and `$json.body.email` is empty.',
    also: ['Webhook', 'Respond to Webhook', 'HTTP Request'] },

  /* ---------------- playground stand-ins ---------------- */
  'editor': { kind: 'Sandbox', sim: true, match: '(^|\\s)editor\\s+(?:listen|publish|unpublish|status|set\\s+(?:respond|auth))',
    name: 'Stand-ins for buttons in the n8n editor, so the webhook lab can run in a terminal.',
    what: 'Each line is one click in the real editor.',
    use: 'editor listen | publish | unpublish | status | set respond <mode> | set auth <none|header>',
    sub: [['editor listen', 'the "Listen for test event" button on the Webhook node'], ['editor publish / unpublish', 'the Publish button in the top bar (same as `n8n publish:workflow`)'], ['editor set respond immediately|last-node|respond-node', 'the Webhook\'s Respond option'], ['editor set auth none|header', 'the Webhook\'s Authentication option (Header Auth)'], ['editor status', 'what the editor shows: draft, live version, listening']],
    ex: [['editor listen', 'the test URL accepts one call'], ['editor set respond respond-node', 'adds a Respond to Webhook node']],
    trap: 'Changing an option only edits the draft. The live webhook keeps the old behaviour until you publish.',
    also: ['Webhook', 'n8n publish:workflow'] },
  'chat': { kind: 'Sandbox', sim: true, match: '^chat(?=\\s)',
    name: 'Stand-in for the Chat button in the editor.',
    what: 'Sends one message to the AI Agent, as the editor\'s chat panel does, and shows the model and tool calls it makes.',
    use: 'chat <message>',
    ex: [['chat where is order 1042?', 'with the tool attached: a call to get_order, then the answer']],
    trap: 'Each message is a new execution. Without memory, the agent has no idea what you said before.',
    also: ['AI Agent', 'attach'] },
  'attach': { kind: 'Sandbox', sim: true, match: '^(?:attach|detach)(?=\\s)',
    name: 'Stand-in for plugging a sub-node into the AI Agent (and pulling it out: `detach`).',
    what: 'In the editor you click + under Tool or Memory on the agent and pick a node.',
    use: 'attach tool orders | attach memory | detach tool orders | detach memory',
    sub: [['attach tool orders', 'an HTTP Request node as the tool `get_order`, URL filled by `$fromAI(\'orderId\')`'], ['attach memory', 'Simple Memory, session key `{{ $json.sessionId }}`, window 5'], ['detach …', 'remove it again']],
    ex: [['attach tool orders', 'the agent can now look orders up']],
    trap: 'The model sees only the tool\'s name and description. "Look up an order\'s shipping status by its order number" beats "API call".',
    also: ['AI Agent', 'Simple Memory', 'set max-iterations'] },
  'set max-iterations': { kind: 'Sandbox', sim: true, match: '^set\\s+max-iterations(?=\\s)',
    name: 'Stand-in for the agent\'s Max Iterations option.',
    what: 'Caps how many model/tool rounds one message may take.',
    use: 'set max-iterations <n>',
    ex: [['set max-iterations 2', 'a question needing three lookups now fails with "Agent stopped due to max iterations"']],
    trap: 'Too low breaks real questions; too high lets a confused agent burn tokens. The default is 10.',
    also: ['AI Agent'] },
  'status': { kind: 'Sandbox', sim: true, match: '^status$',
    name: 'Stand-in: what is plugged into the agent right now.',
    what: 'Lists the Chat Model, Memory, Tools and Max Iterations, as the canvas shows them.',
    use: 'status',
    ex: [['status', 'Memory: none · Tools: get_order · Max iterations: 10']],
    trap: 'In the editor, an unconnected required sub-node shows a red warning on the agent.',
    also: ['attach'] }
};

;
// Assembles the n8n course. Check with: node ~/.claude/skills/learn-studio/scripts/build.mjs glossary.js n1.js n2.js n3.js n4.js course.js out.html
const COURSE = {
  id: 'n8n-automation',
  title: 'n8n Automation',
  short: 'n8n',
  subtitle: 'Workflow automation, from first trigger to AI agents',
  tagline: 'Build workflows that run themselves: triggers, items and expressions, branching and loops, error handling, self-hosting, and AI agents you can trust.',
  level: 'For developers and ops · no n8n experience needed',
  // Brand mark: four nodes joined into a small workflow graph.
  icon: 'M2 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M10 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M10 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M18 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M5.6 10.8l4.6-3.6 M5.6 13.2l4.6 3.6 M13.8 7.2l4.6 3.6 M13.8 16.8l4.6-3.6',
  outcomes: [
    'Build, test and publish workflows, and read every execution',
    'Reshape item lists and write {{ }} expressions that reach any earlier node',
    'Receive webhooks safely, branch and merge data, and stay under API rate limits',
    'Make workflows robust with retries, error outputs and an error workflow',
    'Self-host n8n in Docker with backups, a pinned encryption key and queue-mode workers',
    'Build AI agents with tools and memory, and guard AI steps with schemas and human approval'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [N1, N2, N3, N4]
};

export default COURSE;
