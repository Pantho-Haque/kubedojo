// Module 1: the protocol. Why MCP, JSON-RPC on the wire, discovery and versions. Every top-level name starts with MC1_.

/* ---------- shared: a small, honest MCP server simulator (JSON-RPC 2.0 over stdio) ---------- */
const MC1_V = '2026-07-28', MC1_OLD = '2025-11-25';
const MC1_TOOLS = [
  { name: 'get_weather', title: 'Current weather', description: 'Current weather for a city. Use for any question about weather right now.',
    inputSchema: { type: 'object', properties: { city: { type: 'string', description: 'City name, e.g. Dhaka' } }, required: ['city'] },
    annotations: { readOnlyHint: true, openWorldHint: true } }
];
const MC1_WX = { dhaka: { temp: 24, sky: 'haze' }, london: { temp: 6, sky: 'rain' }, tokyo: { temp: 9, sky: 'clear' } };
const MC1_j = o => JSON.stringify(o);
const MC1_err = (id, code, message, data) => ({ jsonrpc: '2.0', id: id === undefined ? null : id, error: data ? { code, message, data } : { code, message } });
const MC1_ok = (id, result) => ({ jsonrpc: '2.0', id, result: Object.assign({ resultType: 'complete' }, result) });

// One message in, at most one message out. srv = 'modern' (2026-07-28) or 'legacy' (2025-11-25 only, needs initialize).
function MC1_handle(srv, text, s) {
  let msg;
  try { msg = JSON.parse(text); } catch (e) { s.codes.push(-32700); return MC1_err(null, -32700, 'Parse error'); }
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) { s.codes.push(-32600); return MC1_err(null, -32600, 'Invalid Request', Array.isArray(msg) ? 'JSON-RPC batches are not supported' : undefined); }
  if (msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') { s.codes.push(-32600); return MC1_err(msg.id, -32600, 'Invalid Request', msg.jsonrpc !== '2.0' ? 'jsonrpc must be "2.0"' : 'method is missing'); }
  const isNote = !('id' in msg);
  if (isNote) { s.notes.push(msg.method); if (srv === 'legacy' && msg.method === 'notifications/initialized' && s.legacyInit) s.legacyReady = true; return null; }
  if (msg.id === null) { s.codes.push(-32600); return MC1_err(null, -32600, 'Invalid Request', 'id must be a string or a number'); }
  const p = msg.params || {}, meta = p._meta || {}, id = msg.id;
  if (srv === 'legacy') {
    if (msg.method === 'initialize') {
      s.legacyInit = true;
      return { jsonrpc: '2.0', id, result: { protocolVersion: MC1_OLD, capabilities: { tools: { listChanged: true } }, serverInfo: { name: 'old-notes', version: '0.9.4' } } };
    }
    if (!s.legacyInit) { s.codes.push(-32600); return MC1_err(id, -32600, 'Server not initialized'); }
    if (msg.method === 'tools/list') { if (s.legacyReady) s.legacyListed = true; return { jsonrpc: '2.0', id, result: { tools: [{ name: 'search_notes', description: 'Full-text search over your notes', inputSchema: { type: 'object', properties: { q: { type: 'string' } }, required: ['q'] } }] } }; }
    s.codes.push(-32601); return MC1_err(id, -32601, 'Method not found');
  }
  const want = meta['io.modelcontextprotocol/protocolVersion'];
  if (want !== undefined && want !== MC1_V && want !== MC1_OLD) { s.codes.push(-32022); return MC1_err(id, -32022, 'Unsupported protocol version', { supported: [MC1_V, MC1_OLD], requested: want }); }
  if (msg.method === 'server/discover') {
    s.discovered = true;
    return MC1_ok(id, { supportedVersions: [MC1_V, MC1_OLD], capabilities: { tools: { listChanged: true } }, _meta: { 'io.modelcontextprotocol/serverInfo': { name: 'weather', version: '2.1.0' } }, instructions: 'Weather lookups. Call get_weather with a city name.', ttlMs: 3600000, cacheScope: 'public' });
  }
  if (msg.method === 'tools/list') { s.listed = true; return MC1_ok(id, { tools: MC1_TOOLS, ttlMs: 300000, cacheScope: 'public' }); }
  if (msg.method === 'tools/call') {
    if (p.name !== 'get_weather') { s.codes.push(-32602); return MC1_err(id, -32602, 'Unknown tool: ' + p.name); }
    const city = p.arguments && p.arguments.city;
    if (typeof city !== 'string' || !city.trim()) return MC1_ok(id, { content: [{ type: 'text', text: 'Missing required argument "city". Example: {"city": "Dhaka"}' }], isError: true });
    const w = MC1_WX[city.trim().toLowerCase()];
    if (!w) return MC1_ok(id, { content: [{ type: 'text', text: 'No weather station for "' + city + '". Try Dhaka, London or Tokyo.' }], isError: true });
    s.called = true;
    return MC1_ok(id, { content: [{ type: 'text', text: city + ': ' + w.temp + '°C, ' + w.sky }], structuredContent: { city, tempC: w.temp, sky: w.sky } });
  }
  if (msg.method === 'initialize') { s.codes.push(-32601); return MC1_err(id, -32601, 'Method not found', 'initialize was removed in ' + MC1_V + '; this server also speaks ' + MC1_OLD + ' over the legacy handshake only when you ask for that version'); }
  s.codes.push(-32601); return MC1_err(id, -32601, 'Method not found');
}
// The terminal side: show what went down the pipe and what came back on stdout.
function MC1_send(srv) {
  return (m, s, io) => {
    const text = m[1].trim().replace(/^'([\s\S]*)'$/, '$1');
    io.send('cl', 'sv', 'stdin');
    const r = MC1_handle(srv, text, s);
    if (!r) return '(no reply: a notification has no id, so the server must not answer)';
    io.send('sv', 'cl', r.error ? 'error ' + r.error.code : 'result', r.error ? 'bad' : 'ok');
    s.last = r;
    return { [r.error ? 'err' : 'out']: 'stdout ← ' + MC1_j(r) };
  };
}

/* ---------- Lesson 1: why MCP ---------- */
const MC1_why = {
  id: 'why-mcp', title: 'Why MCP: one plug for every AI app', mins: 8,
  goal: 'explain hosts, clients and servers, and why one protocol beats N×M integrations.',
  cards: [
    { t: 'read', h: 'Five AI apps, ten tools, fifty pieces of glue',
      body: 'Your team uses Claude Code, an IDE assistant and a home-made agent. Each needs GitHub, Postgres and your ticket system. Without a standard, every app writes its own glue for every tool: the [[N×M problem]].\n\n[[MCP]] (Model Context Protocol) is that standard. A tool is wrapped once as an MCP [[server]]. Every app that speaks MCP can use it.\n\nThree roles: the [[host]] is the AI app. Inside it, one [[client]] per server holds the connection. The [[server]] exposes what it can do.',
      analogy: 'MCP is USB-C for AI apps. The laptop (host) has ports (clients). A drive or a screen (server) works in any laptop, because both sides follow one spec.',
      points: ['[[tool|Tools]]: functions the model may call (model-controlled)', '[[resource|Resources]]: read-only context by URI (app-controlled)', '[[prompt|Prompts]]: templates the user picks (user-controlled)'] },
    { t: 'viz', h: 'One question, through host, client and server', body: 'You ask Claude Code: "Is it raining in London?" A weather server is configured.',
      nodes: {
        user: { x: 90, y: 70, label: 'You', w: 110, sub: 'question', kind: 'n' },
        host: { x: 310, y: 70, label: 'Host', w: 150, sub: 'Claude Code', kind: 'a' },
        llm: { x: 310, y: 300, label: 'Model', w: 120, sub: 'LLM', kind: 'b' },
        cl: { x: 530, y: 70, label: 'MCP client', w: 140, sub: '1 per server', kind: 'c' },
        sv: { x: 530, y: 300, label: 'weather server', w: 160, sub: 'stdio', kind: 'd', state: 'off' }
      },
      edges: [['user', 'host'], ['host', 'llm', { dash: true }], ['host', 'cl'], ['cl', 'sv', { dash: true, bi: true }]],
      steps: [
        { cap: 'At start-up the host launches the server and gives it one [[client]]. The client asks what the server can do.', do: [['set', 'sv', { state: 'active', sub: 'starting' }], ['send', 'cl', 'sv', 'server/discover'], ['send', 'sv', 'cl', 'capabilities: tools']] },
        { cap: 'The client fetches the tool list: names, descriptions and a [[JSON Schema]] for each tool\'s arguments.', do: [['send', 'cl', 'sv', 'tools/list'], ['send', 'sv', 'cl', 'get_weather'], ['set', 'sv', { state: 'ok', sub: '1 tool' }], ['var', 'tools', 'get_weather']] },
        { cap: 'You ask. The host sends the model your question plus every tool description.', do: [['send', 'user', 'host', 'raining?'], ['send', 'host', 'llm', 'question + tools']] },
        { cap: 'The model cannot call anything itself. It answers with a tool-call request: `get_weather({city: "London"})`.', do: [['send', 'llm', 'host', 'tool call'], ['set', 'llm', { state: 'active' }]] },
        { cap: 'The host may ask you to approve. Then the client sends `tools/call` and gets the result back.', do: [['send', 'host', 'cl', 'approved'], ['send', 'cl', 'sv', 'tools/call'], ['send', 'sv', 'cl', '6°C, rain'], ['var', 'result', '6°C, rain']] },
        { cap: 'The model reads the result and writes the answer. The server never saw your conversation, only one call.', do: [['send', 'host', 'llm', 'tool result'], ['send', 'llm', 'host', 'answer'], ['send', 'host', 'user', 'Yes, 6°C'], ['set', 'llm', { state: 'ok' }]] }
      ],
      predict: { at: 3, q: 'The model has your question and the tool list. What does it send back first?', options: ['A request to call get_weather with "London"', 'An HTTP request straight to the weather API', 'The answer, from memory', 'A tools/list request to the server'], answer: 0, why: 'Models only produce text. The host turns a tool-call request into a real `tools/call` through the client. The model never touches the server.' } },
    { t: 'quiz', q: 'Which part decides **when** a tool is called?',
      options: ['The model, through the host', 'The server', 'The client, on a timer', 'The user, by picking it from a menu'], answer: 0,
      why: 'Tools are model-controlled: the model asks for a call, and the host runs it (often after you approve). Resources are app-controlled and prompts are user-controlled.',
      whyNot: { 1: 'A server only answers requests. It never decides to run a tool by itself.', 2: 'The client is plumbing. It forwards what the host asks for.', 3: 'Picking from a menu is how prompts work, not tools.' } },
    { t: 'play', kind: 'controls', h: 'Try it: count the glue',
      body: 'Set how many AI apps and tools your company has. Compare custom integrations with MCP, where each app builds one client and each tool one server.',
      size: [800, 260],
      init: () => ({ v: { apps: 2, tools: 3, mcp: false }, saw50: false, saw15: false, grew: false }),
      controls: [
        { id: 'apps', type: 'range', label: 'AI apps (hosts)', min: 1, max: 10, value: 2 },
        { id: 'tools', type: 'range', label: 'Tools and data sources', min: 1, max: 20, value: 3 },
        { id: 'mcp', type: 'toggle', label: 'Everyone speaks MCP' }
      ],
      update(s) {
        const v = s.v;
        if (!v.mcp && v.apps === 5 && v.tools === 10) s.saw50 = true;
        if (v.mcp && v.apps === 5 && v.tools === 10) s.saw15 = true;
        if (s.saw15 && v.mcp && v.apps === 5 && v.tools === 11) s.grew = true;
      },
      readout: s => { const a = s.v.apps, t = s.v.tools; return [['Integrations to build', s.v.mcp ? (a + t) + ' (' + a + ' clients + ' + t + ' servers)' : (a * t) + ' (' + a + ' × ' + t + ')'], ['Adding one more tool costs', s.v.mcp ? '1 server' : a + ' integrations']]; },
      view: s => {
        const a = Math.min(s.v.apps, 5), t = Math.min(s.v.tools, 5), nodes = {}, edges = [];
        for (let i = 0; i < a; i++) nodes['a' + i] = { x: 90, y: 30 + i * 48, label: 'App ' + (i + 1), w: 100, h: 36, kind: 'a' };
        for (let j = 0; j < t; j++) nodes['t' + j] = { x: 710, y: 30 + j * 48, label: 'Tool ' + (j + 1), w: 100, h: 36, kind: 'd' };
        if (s.v.mcp) {
          nodes.mcp = { x: 400, y: 125, label: 'MCP', w: 120, sub: (s.v.apps + s.v.tools) + ' links', shape: 'pill', kind: 'b', state: 'ok' };
          for (let i = 0; i < a; i++) edges.push(['a' + i, 'mcp', { arrow: false }]);
          for (let j = 0; j < t; j++) edges.push(['mcp', 't' + j, { arrow: false }]);
        } else for (let i = 0; i < a; i++) for (let j = 0; j < t; j++) edges.push(['a' + i, 't' + j, { arrow: false, tone: a * t > 20 ? 'warn' : undefined }]);
        return { nodes, edges, vars: { glue: s.v.mcp ? s.v.apps + s.v.tools : s.v.apps * s.v.tools } };
      },
      goals: [
        { text: 'Without MCP, set 5 apps and 10 tools: how many integrations?', check: s => s.saw50, solve: [{ apps: 5, tools: 10 }] },
        { text: 'Switch on MCP with the same 5 apps and 10 tools', check: s => s.saw15, solve: [{ mcp: true }] },
        { text: 'Add an 11th tool. It costs one server, not five integrations', check: s => s.grew, solve: [{ tools: 11 }] }
      ],
      hints: ['Leave MCP off and drag the sliders to 5 and 10. That is 5 × 10.', 'With MCP each app needs one client and each tool one server: 5 + 10.', 'Move the tools slider to 11 and read the second line.'],
      done: 'N×M became N+M. That is the whole business case: build a server once, and it works in Claude, IDEs, agents and whatever ships next year.' },
    { t: 'read', h: 'What MCP is not',
      body: '**Not a model or an agent framework.** MCP only moves requests and results. The host still runs the model, the loop and the approvals.\n\n**Not a REST replacement.** A server often wraps an existing API. MCP adds what a model needs: discovery, descriptions and schemas.\n\n**Not just tools.** [[resource|Resources]] and [[prompt|prompts]] carry context and workflows. Since spec `2026-07-28` the protocol is [[stateless]], so a remote server scales like any web service.',
      points: ['Spec versions are dates. Current: `2026-07-28`. Previous: `2025-11-25`.', 'Official [[SDK|SDKs]]: TypeScript, Python, Go, Java, Kotlin, C#, Ruby, Rust, Swift, PHP.', 'Find servers in the official MCP [[registry]].'] },
    { t: 'quiz', kind: 'multi', q: 'Which statements about hosts, clients and servers are true?',
      options: ['A host runs one client per connected server', 'One server can serve many different hosts', 'The server receives your whole chat history', 'The client and the server talk JSON-RPC'], answer: [0, 1, 3],
      why: 'Each client holds one server connection. Any MCP host can use a server. Messages are [[JSON-RPC]] 2.0. The server only sees the calls the host makes.',
      whyNot: { 2: 'The server sees only the requests sent to it, such as one `tools/call` with its arguments. That is part of what makes MCP safer than handing over the chat.' } },
    { t: 'recap', points: ['[[MCP]] turns N×M custom integrations into N+M.', 'The [[host]] runs one [[client]] per [[server]].', 'Servers offer three [[primitive|primitives]]: [[tool|tools]] (model-controlled), [[resource|resources]] (app-controlled) and [[prompt|prompts]] (user-controlled).', 'The model only asks; the host makes the call, often after you approve.'],
      cheat: [['host → client → server', 'one client per server connection'], ['tools/list, tools/call', 'find and run tools'], ['resources/read', 'fetch context by URI'], ['prompts/get', 'fetch a filled-in template']] }
  ]
};

/* ---------- Lesson 2: JSON-RPC on the wire ---------- */
const MC1_TRY_LIST = '{"jsonrpc":"2.0","id":1,"method":"tools/list"}';
const MC1_TRY_CALL = '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"get_weather","arguments":{"city":"Dhaka"}}}';
const MC1_wireView = s => ({
  nodes: {
    cl: { x: 130, y: 110, label: 'Client', w: 140, sub: 'you type here', kind: 'a' },
    pipe: { x: 400, y: 110, label: 'stdin / stdout', w: 160, sub: 'one JSON per line', shape: 'pill', kind: 'n' },
    sv: { x: 670, y: 110, label: 'weather server', w: 170, sub: s.called ? 'answered a call' : s.listed ? 'listed tools' : 'waiting', kind: 'd', state: s.last && s.last.error ? 'warn' : s.called ? 'ok' : undefined },
    log: { x: 670, y: 225, label: 'stderr', w: 140, sub: 'logs only', kind: 'n', state: 'off' }
  },
  edges: [['cl', 'pipe', { arrow: false }], ['pipe', 'sv', { arrow: false }], ['sv', 'log', { dash: true }]],
  vars: { errors: s.codes.length ? [...new Set(s.codes)].join(' ') : 'none', notifications: s.notes.length }
});
const MC1_wire = {
  id: 'json-rpc', title: 'JSON-RPC: the messages on the wire', mins: 9, needs: 'why-mcp',
  goal: 'write MCP requests, notifications and responses by hand, and read every standard error code.',
  cards: [
    { t: 'read', h: 'Under every MCP call: one line of JSON',
      body: 'Strip away the SDKs and MCP is just [[JSON-RPC]] 2.0 messages. A request has an [[request id|id]], a `method` and `params`. The reply has the same `id` and either a `result` or an `error`.\n\nA [[notification]] has no `id`. It says "this happened" and gets no reply, ever.\n\nOver [[stdio]], each message is one line on the server\'s stdin, and each reply one line on its stdout. Nothing else may go to stdout.',
      code: '→ {"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"get_weather","arguments":{"city":"Tokyo"}}}\n← {"jsonrpc":"2.0","id":7,"result":{"resultType":"complete","content":[{"type":"text","text":"Tokyo: 9°C, clear"}]}}\n→ {"jsonrpc":"2.0","method":"notifications/cancelled","params":{"requestId":7}}', lang: 'JSON-RPC' },
    { t: 'viz', h: 'Ids keep answers straight', body: 'The client sends two requests at once, then a notification.',
      nodes: {
        cl: { x: 120, y: 190, label: 'Client', w: 130, kind: 'a' },
        sv: { x: 680, y: 190, label: 'Server', w: 130, kind: 'd' },
        q1: { x: 400, y: 70, label: 'id 1: tools/list', w: 190, kind: 'n', state: 'off' },
        q2: { x: 400, y: 190, label: 'id 2: tools/call', w: 190, kind: 'n', state: 'off' },
        q3: { x: 400, y: 310, label: 'no id: progress', w: 190, kind: 'n', state: 'off' }
      },
      edges: [['cl', 'sv', { bi: true, dash: true }]],
      steps: [
        { cap: 'Request id 1 asks for the tool list. The client remembers: "1 is waiting".', do: [['set', 'q1', { state: 'active' }], ['send', 'cl', 'sv', 'id 1'], ['var', 'waiting', '1']] },
        { cap: 'Without waiting, request id 2 calls a slow tool. Two requests are now in flight.', do: [['set', 'q2', { state: 'active' }], ['send', 'cl', 'sv', 'id 2'], ['var', 'waiting', '1, 2']] },
        { cap: 'The server answers id 2 first: it happened to finish first. Order does not matter, the id does.', do: [['send', 'sv', 'cl', 'id 2 result'], ['set', 'q2', { state: 'ok' }], ['var', 'waiting', '1']] },
        { cap: 'Then id 1. The client matches each reply to its request by id.', do: [['send', 'sv', 'cl', 'id 1 result'], ['set', 'q1', { state: 'ok' }], ['var', 'waiting', 'none']] },
        { cap: 'A [[notification]] has no id, so nobody waits for it and the server must not reply.', do: [['set', 'q3', { state: 'active' }], ['send', 'cl', 'sv', 'no id'], ['note', 'sv', 'no reply']] },
        { cap: 'A broken message gets an error with an [[error code]]: -32700 means the JSON did not even parse.', do: [['send', 'cl', 'sv', '{"jsonrpc":'], ['send', 'sv', 'cl', '-32700', 'bad'], ['set', 'q3', { state: 'off' }]] }
      ],
      predict: { at: 2, q: 'Request 1 was sent before request 2. Must the server answer 1 first?', options: ['No, it can answer in any order; the id matches them up', 'Yes, JSON-RPC is first in, first out', 'Yes, otherwise the client hangs', 'It must send both in one batch'], answer: 0, why: 'That is the point of ids: many requests can be in flight and complete in any order. (MCP removed JSON-RPC batches in 2025-06-18.)' } },
    { t: 'quiz', q: 'A server gets `{"jsonrpc":"2.0","method":"notifications/progress","params":{…}}`. What does it reply?',
      options: ['Nothing', '{"jsonrpc":"2.0","id":null,"result":{}}', 'An error, because the id is missing', 'An acknowledgement with the same method'], answer: 0,
      why: 'No `id` makes it a notification. Notifications never get a reply, not even an error.',
      whyNot: { 1: 'There is no id to echo, and an empty reply would confuse the client.', 2: 'A missing id is not an error. It is what makes the message a notification.', 3: 'JSON-RPC has no acknowledgements for notifications.' } },
    { t: 'cmds', list: ['send', 'tools/list', 'tools/call', 'notifications/cancelled'], body: 'In this lab, `send` writes one line to the server\'s stdin, exactly what a host does. On a real machine you would pipe it: `echo \'{…}\' | node weather.js`.' },
    { t: 'play', kind: 'terminal', h: 'Try it: talk JSON-RPC to a server',
      body: 'A weather server runs over stdio. Type messages as a client would. The lab adds the protocol version to `_meta` for you, to save typing.',
      size: [800, 260], prompt: 'stdin›',
      welcome: 'weather server v2.1.0 started (stdio, protocol ' + MC1_V + '). Each line you send goes to its stdin.',
      init: () => ({ codes: [], notes: [], listed: false, called: false, last: null, discovered: false }),
      cmds: [{ re: /^send\s+([\s\S]+)$/i, help: 'send <json>', desc: 'write one JSON-RPC message to the server\'s stdin', run: MC1_send('modern') }],
      try: ['send ' + MC1_TRY_LIST, 'send ' + MC1_TRY_CALL, 'send {"jsonrpc":"2.0","id":3,"method":"weather/now"}', 'send {"jsonrpc":"2.0","id":4,"method":"tools/list"', 'send {"jsonrpc":"2.0","method":"notifications/cancelled","params":{"requestId":2}}'],
      view: MC1_wireView,
      goals: [
        { text: 'List the server\'s tools with a `tools/list` request', check: s => s.listed, solve: ['send ' + MC1_TRY_LIST] },
        { text: 'Call `get_weather` for Dhaka and read `structuredContent`', check: s => s.called, solve: ['send ' + MC1_TRY_CALL] },
        { text: 'Make the server reply with -32601 (method not found) and -32700 (parse error)', check: s => s.codes.includes(-32601) && s.codes.includes(-32700), solve: ['send {"jsonrpc":"2.0","id":3,"method":"weather/now"}', 'send {"jsonrpc":"2.0","id":4,"method":"tools/list"'] }
      ],
      hints: ['Click the first Try chip. Note the `id` in the reply.', 'tools/call needs `params.name` and `params.arguments`.', 'Ask for a method that does not exist, then send JSON with a missing `}`.'],
      done: 'Try a call with `"city":"Paris"` too: the server answers with `isError: true`, a tool failure the model can read and fix, not a protocol error.' },
    { t: 'read', h: 'Protocol errors versus tool errors',
      body: 'Two kinds of failure look alike but mean different things.\n\nA **protocol error** is a JSON-RPC `error`: the request itself was wrong. -32700 bad JSON, -32600 not a valid request, -32601 unknown method, -32602 bad params such as an unknown tool, -32603 server bug. The model usually never sees these.\n\nA **tool error** is a normal `result` with [[isError]] `true`: the tool ran and failed, such as "no station for Paris". The model sees the text and can retry with better arguments.',
      code: '// protocol error: the request is wrong\n{"jsonrpc":"2.0","id":3,"error":{"code":-32602,"message":"Unknown tool: get_wether"}}\n\n// tool error: the call was fine, the tool failed\n{"jsonrpc":"2.0","id":4,"result":{"resultType":"complete","isError":true,\n  "content":[{"type":"text","text":"No weather station for \\"Paris\\". Try Dhaka, London or Tokyo."}]}}', lang: 'JSON-RPC' },
    { t: 'quiz', kind: 'fill', q: 'Your server got a request for `resources/watch`, a method it does not have. Which error code does it return?', answer: ['-32601'], placeholder: '-32…', why: '-32601 is "Method not found". Use -32602 when the method exists but its params are wrong.' },
    { t: 'recap', points: ['Every MCP message is a [[JSON-RPC]] 2.0 object: requests have an `id`, [[notification|notifications]] do not.', 'Replies echo the `id` with `result` or `error`, in any order.', 'Over [[stdio]]: one message per line; stdout is protocol only, logs go to [[stderr]].', 'Protocol errors use [[error code|codes]]; tool failures are results with [[isError]].'],
      cheat: [['{"jsonrpc":"2.0","id":1,"method":"tools/list"}', 'a request'], ['{"jsonrpc":"2.0","method":"notifications/cancelled","params":{"requestId":1}}', 'a notification (no id)'], ['-32700 / -32600 / -32601 / -32602 / -32603', 'parse / invalid request / no such method / bad params / internal'], ['echo \'{…}\' | node server.js', 'poke a stdio server by hand']] }
  ]
};

/* ---------- Lesson 3: discovery and versions ---------- */
const MC1_DISC = '{"jsonrpc":"2.0","id":1,"method":"server/discover","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientInfo":{"name":"lab","version":"1.0"}}}}';
const MC1_OLDV = '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2025-03-26"}}}';
const MC1_INIT = '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"lab","version":"1.0"}}}';
const MC1_INITED = '{"jsonrpc":"2.0","method":"notifications/initialized"}';
const MC1_LLIST = '{"jsonrpc":"2.0","id":2,"method":"tools/list"}';
const MC1_disc = {
  id: 'discover', title: 'Discovery, versions and the legacy handshake', mins: 10, needs: 'json-rpc',
  goal: 'discover what a server supports, negotiate a protocol version, and still talk to servers from the old initialize era.',
  cards: [
    { t: 'read', h: 'Before you call a tool: what does this server speak?',
      body: 'A client meets servers written last week and two years ago. It must learn which [[protocol version|versions]] and [[capability|capabilities]] each one has.\n\nIn the current spec, `2026-07-28`, MCP is [[stateless]]. Every request carries its version and capabilities in [[_meta]]. A client may first call [[server/discover]], which returns the versions, capabilities, name and instructions.\n\nServers from the `2025-11-25` era need the old three-step [[initialize]] handshake first. A good client handles both.',
      points: ['Modern: optional `server/discover`, then any request, each with `_meta`', 'Legacy: `initialize` → result → `notifications/initialized`, then requests', 'No version in common: error -32022 lists what the server supports'] },
    { t: 'viz', h: 'Two eras, one client', body: 'The client tries the modern way first and falls back when the server is old.',
      nodes: {
        cl: { x: 110, y: 190, label: 'Client', w: 130, sub: 'dual-era', kind: 'a' },
        nw: { x: 640, y: 80, label: 'weather', w: 150, sub: '2026-07-28', kind: 'd' },
        od: { x: 640, y: 300, label: 'old-notes', w: 150, sub: '2025-11-25', kind: 'e' }
      },
      edges: [['cl', 'nw', { dash: true }], ['cl', 'od', { dash: true }]],
      steps: [
        { cap: '`server/discover` to the modern server. It lists `supportedVersions` and `capabilities`, with a [[ttlMs]] cache hint.', do: [['send', 'cl', 'nw', 'server/discover'], ['send', 'nw', 'cl', 'versions + caps'], ['set', 'nw', { state: 'ok' }], ['var', 'weather', '2026-07-28']] },
        { cap: 'From now on every request carries `_meta.protocolVersion`. No [[session]]: any instance behind a load balancer can answer.', do: [['send', 'cl', 'nw', 'tools/list + _meta'], ['send', 'nw', 'cl', 'tools']] },
        { cap: 'The same probe to the old server fails: it has no `server/discover` method.', do: [['send', 'cl', 'od', 'server/discover'], ['send', 'od', 'cl', '-32601', 'bad'], ['set', 'od', { state: 'warn' }]] },
        { cap: 'So the client falls back to [[initialize]], offering `2025-11-25`. The server answers with its version and capabilities.', do: [['send', 'cl', 'od', 'initialize'], ['send', 'od', 'cl', 'protocolVersion']] },
        { cap: 'The client confirms with `notifications/initialized`. Only now may it send normal requests.', do: [['send', 'cl', 'od', 'initialized'], ['set', 'od', { state: 'ok' }], ['var', 'old-notes', '2025-11-25']] },
        { cap: 'Asking for a version nobody speaks gets -32022 with `supported` and `requested`, so the client can pick again.', do: [['send', 'cl', 'nw', 'version 2024-01-01'], ['send', 'nw', 'cl', '-32022', 'bad'], ['note', 'nw', 'supported: 2026-07-28, 2025-11-25']] }
      ],
      predict: { at: 2, q: 'What does a 2025-era server answer to server/discover?', options: ['Method not found (-32601)', 'Its capabilities, in the old format', 'Nothing: it hangs', 'An initialize result'], answer: 0, why: 'The method did not exist in 2025. A dual-era client treats that error as "old server" and falls back to initialize.' } },
    { t: 'quiz', q: 'Why could MCP remove sessions in 2026-07-28?',
      options: ['Each request now carries its own version and capabilities', 'Servers stopped supporting more than one client', 'HTTP/2 keeps the connection open anyway', 'Tools no longer have state'], answer: 0,
      why: 'With the version and capabilities in every request\'s `_meta`, no handshake state is needed. Any server instance can serve any request, which makes remote servers easy to scale.',
      whyNot: { 1: 'Stateless servers serve more clients, not fewer.', 2: 'The transport keeping a connection has nothing to do with protocol state.', 3: 'Tools can still have state. Servers pass their own handles, such as a cart id, as tool arguments.' } },
    { t: 'cmds', list: ['send', 'use', 'server/discover', 'initialize', 'notifications/initialized', 'tools/list'], body: 'Two servers run in this lab. `use` picks which one your `send` lines go to.' },
    { t: 'play', kind: 'terminal', h: 'Try it: talk to both eras',
      body: 'The weather server speaks `2026-07-28` and `2025-11-25`. old-notes only knows the 2025 handshake. Switch with `use`.',
      size: [800, 250], prompt: 'stdin›',
      welcome: 'Servers: weather (modern, selected) · old-notes (legacy). Type "use old-notes" to switch.',
      init: () => ({ codes: [], notes: [], listed: false, called: false, last: null, discovered: false, srv: 'modern', legacyInit: false, legacyReady: false, legacyListed: false, err22: false }),
      cmds: [
        { re: /^use\s+(weather|old-notes)$/i, help: 'use weather|old-notes', desc: 'send the next messages to this server', run(m, s) { s.srv = /old/i.test(m[1]) ? 'legacy' : 'modern'; s.last = null; return 'Now talking to ' + m[1] + (s.srv === 'legacy' ? ' (spec 2025-11-25).' : ' (spec 2026-07-28).'); } },
        { re: /^send\s+([\s\S]+)$/i, help: 'send <json>', desc: 'write one JSON-RPC message to the selected server', run(m, s, io) { const r = MC1_send(s.srv)(m, s, io); if (s.last && s.last.error && s.last.error.code === -32022) s.err22 = true; return r; } }
      ],
      try: ['send ' + MC1_DISC, 'send ' + MC1_OLDV, 'use old-notes', 'send ' + MC1_DISC, 'send ' + MC1_INIT, 'send ' + MC1_INITED, 'send ' + MC1_LLIST],
      view: s => ({
        nodes: {
          cl: { x: 120, y: 120, label: 'Client', w: 130, sub: 'you', kind: 'a' },
          nw: { x: 600, y: 55, label: 'weather', w: 150, sub: s.discovered ? 'discovered' : '2026-07-28', kind: 'd', state: s.srv === 'modern' ? (s.err22 ? 'warn' : s.discovered ? 'ok' : 'active') : 'off' },
          od: { x: 600, y: 190, label: 'old-notes', w: 150, sub: s.legacyListed ? 'listed tools' : s.legacyReady ? 'initialized' : s.legacyInit ? 'needs initialized' : '2025-11-25', kind: 'e', state: s.srv === 'legacy' ? (s.legacyListed ? 'ok' : 'active') : 'off' }
        },
        edges: [['cl', s.srv === 'modern' ? 'nw' : 'od', { bi: true }]],
        vars: { talking: s.srv === 'modern' ? 'weather' : 'old-notes', errors: s.codes.length ? [...new Set(s.codes)].join(' ') : 'none' }
      }),
      goals: [
        { text: 'Discover the weather server: which versions does it support?', check: s => s.discovered, solve: ['send ' + MC1_DISC] },
        { text: 'Ask it for `2025-03-26` and read the -32022 error', check: s => s.err22, solve: ['send ' + MC1_OLDV] },
        { text: 'List old-notes\' tools the legacy way: initialize, initialized, tools/list', check: s => s.legacyListed, solve: ['use old-notes', 'send ' + MC1_INIT, 'send ' + MC1_INITED, 'send ' + MC1_LLIST] }
      ],
      hints: ['The first Try chip is a full server/discover request.', 'Change only the `protocolVersion` inside `_meta`.', 'On old-notes, server/discover fails. Run initialize, then the initialized notification, then tools/list.'],
      done: 'You just did by hand what every SDK client does on connect. The `2026-07-28` SDKs probe with server/discover and fall back to initialize automatically.' },
    { t: 'read', h: 'Capabilities: only use what was offered',
      body: 'Capabilities are a contract. If a server\'s capabilities have no `resources`, the client must not call `resources/list`. If the client did not declare `elicitation`, the server must not ask it questions.\n\nCommon server capabilities: `tools`, `resources`, `prompts`, `completions`, each with options like `listChanged`. Optional [[extension|extensions]], such as [[task|tasks]], go under `capabilities.extensions`.\n\nThe `instructions` string is advice for the model about how to use this server. Keep it short; hosts may show or trim it.',
      code: '"capabilities": {\n  "tools": { "listChanged": true },\n  "resources": { "listChanged": true },\n  "prompts": {},\n  "extensions": { "io.modelcontextprotocol/tasks": {} }\n}', lang: 'JSON' },
    { t: 'quiz', kind: 'order', q: 'Put a legacy (2025-11-25) connection in order.',
      items: ['Client sends initialize with its protocolVersion and capabilities', 'Server replies with its protocolVersion, capabilities and serverInfo', 'Client sends notifications/initialized', 'Client sends tools/list'],
      why: 'Initialize, answer, confirm, then work. In the modern spec this whole dance is replaced by `_meta` on every request (and an optional server/discover).' },
    { t: 'recap', points: ['Spec `2026-07-28` is [[stateless]]: every request carries `_meta` with the version and capabilities.', '[[server/discover]] returns versions, capabilities, identity and instructions.', 'Legacy servers need [[initialize]] → result → `notifications/initialized`.', 'A version mismatch returns -32022 with the supported list.'],
      cheat: [['server/discover', 'versions, capabilities, serverInfo, instructions'], ['_meta["io.modelcontextprotocol/protocolVersion"]', 'version on every modern request'], ['initialize → notifications/initialized', 'the legacy handshake'], ['-32022', 'unsupported protocol version']] }
  ]
};

const MC1 = { title: 'The protocol', desc: 'Stage 1. Hosts, clients and servers; the JSON-RPC messages on the wire; discovery, versions and the legacy handshake.', lessons: [MC1_why, MC1_wire, MC1_disc] };
