// Module 2: what servers offer. Tools; resources and prompts; build your own server. Every top-level name starts with MC2_.

/* ---------- shared: the MCP Inspector CLI, simulated (flags and exit codes from modelcontextprotocol.io, 2026-07-28 docs) ---------- */
// Split a command line like a shell does: quotes group words and are removed.
function MC2_argv(line) {
  const out = []; let cur = '', q = null, any = false;
  for (const ch of line) {
    if (q) { if (ch === q) q = null; else cur += ch; continue; }
    if (ch === '"' || ch === '\'') { q = ch; any = true; continue; }
    if (/\s/.test(ch)) { if (cur || any) out.push(cur); cur = ''; any = false; continue; }
    cur += ch;
  }
  if (cur || any) out.push(cur);
  return out;
}
const MC2_VALUE_FLAGS = ['--method', '--tool-name', '--tool-arg', '--tool-args-json', '--uri', '--prompt-name', '--prompt-args', '--format', '--transport', '--server-url', '--header', '-e', '--output', '--cwd'];
const MC2_BOOL_FLAGS = ['--cli', '-q', '--quiet', '--strict'];
const MC2_METHODS = ['initialize', 'tools/list', 'tools/call', 'resources/list', 'resources/read', 'resources/templates/list', 'prompts/list', 'prompts/get'];

// Parse the Inspector's argv. Returns { err } or { o: options, target: ['node', 'file.js'] }.
function MC2_parse(args) {
  const o = { toolArgs: [], promptArgs: [], headers: [] }, target = [];
  for (let i = 0; i < args.length; i++) {
    let a = args[i], val = null;
    const eq = a.indexOf('=');
    if (/^--[a-z-]+=/.test(a)) { val = a.slice(eq + 1); a = a.slice(0, eq); }
    if (MC2_BOOL_FLAGS.includes(a)) { o[a.replace(/^-+/, '')] = true; continue; }
    if (MC2_VALUE_FLAGS.includes(a)) {
      if (val === null) { val = args[++i]; if (val === undefined) return { err: 'error: option \'' + a + ' <value>\' argument missing' }; }
      if (a === '--tool-arg') o.toolArgs.push(val);
      else if (a === '--prompt-args') o.promptArgs.push(val);
      else if (a === '--header') o.headers.push(val);
      else o[a.replace(/^-+/, '')] = val;
      continue;
    }
    if (/^-/.test(a)) return { err: 'error: unknown option \'' + a + '\'\n(Did you mean one of --method, --tool-name, --tool-arg, --tool-args-json, --uri, --prompt-name, --prompt-args, --format?)' };
    target.push(a);
  }
  return { o, target };
}
// "k=v" → [k, typed v]; values parse as JSON when they can (so 3 → number, true → boolean).
const MC2_kv = s => { const i = s.indexOf('='); if (i < 1) return null; const k = s.slice(0, i), raw = s.slice(i + 1); let v = raw; try { v = JSON.parse(raw); } catch (e) { v = raw; } return [k, v]; };
const MC2_fail = (s, code, err, extra) => { s.exit = code; return { err: MC1_j({ error: Object.assign({ code: err.code, message: err.message }, extra || {}) }) }; };
const MC2_print = (s, obj, o) => { s.exit = 0; return o.format === 'json' ? MC1_j(obj) : JSON.stringify(obj, null, 2); };

// srvs: { 'file.js': { info, tools: [{def, run(args) → result}], resources, templates, read(uri), prompts, getPrompt(name, args) } }
function MC2_inspect(srvs) {
  return (m, s, io) => {
    const args = MC2_argv(m[1]);
    while (args.length && /^(npx|-y|@modelcontextprotocol\/inspector|mcp-inspector)$/.test(args[0])) args.shift(); // the Inspector itself, not the server
    if (!args.includes('--cli')) { s.exit = 0; return 'MCP Inspector UI is starting on http://localhost:6274 …\n(This lab has no browser. Add --cli to use the command-line mode.)'; }
    const p = MC2_parse(args); if (p.err) { s.exit = 1; return { err: p.err }; }
    const o = p.o, t = p.target;
    if (!t.length && !o['server-url']) { s.exit = 1; return { err: 'error: no server. Give a command such as "node weather.js", or --server-url <url>.' }; }
    if (t.length && t[0] !== 'node') { s.exit = 14; return { err: MC1_j({ error: { code: 'server_exited', message: 'spawn ' + t[0] + ' ENOENT. Start a stdio server with: node <file>' } }) }; }
    const file = t[1], S = srvs[file];
    if (!S) { s.exit = 14; return { err: MC1_j({ error: { code: 'server_exited', message: 'Cannot find module \'' + file + '\'. Servers here: ' + Object.keys(srvs).join(', ') } }) }; }
    if (S.broken && S.broken(s)) { const b = S.broken(s); s.exit = b.exit; return { err: b.text }; }
    const meth = o.method;
    if (!meth) { s.exit = 1; return { err: 'error: --method is required in CLI mode. One of: ' + MC2_METHODS.join(', ') }; }
    if (!MC2_METHODS.includes(meth)) { s.exit = 1; return { err: 'error: unsupported method \'' + meth + '\'' }; }
    io.send('cl', 'sv', meth);
    s.log.push(meth);
    if (meth === 'initialize') return MC2_print(s, { serverInfo: S.info, protocolVersion: MC1_V, capabilities: S.caps, instructions: S.instructions }, o);
    if (meth === 'tools/list') { s.listedTools = true; io.send('sv', 'cl', S.tools.length + ' tools', 'ok'); return MC2_print(s, { tools: S.tools.map(x => x.def) }, o); }
    if (meth === 'tools/call') {
      if (!o['tool-name']) { s.exit = 1; return { err: 'error: --tool-name is required for tools/call' }; }
      if (o['tool-args-json'] !== undefined && o.toolArgs.length) { s.exit = 1; return { err: 'error: --tool-args-json and --tool-arg cannot be used together' }; }
      let a = {};
      if (o['tool-args-json'] !== undefined) { try { a = JSON.parse(o['tool-args-json']); } catch (e) { s.exit = 1; return { err: 'error: --tool-args-json is not valid JSON: ' + e.message }; } }
      for (const kv of o.toolArgs) { const r = MC2_kv(kv); if (!r) { s.exit = 1; return { err: 'error: --tool-arg expects key=value, got \'' + kv + '\'' }; } a[r[0]] = r[1]; }
      const tool = S.tools.find(x => x.def.name === o['tool-name']);
      if (!tool) { io.send('sv', 'cl', '-32602', 'bad'); return MC2_fail(s, 5, { code: 'tool_not_found', message: 'Unknown tool: ' + o['tool-name'] }, { jsonRpcCode: -32602 }); }
      const res = Object.assign({ resultType: 'complete' }, tool.run(a, s));
      io.send('sv', 'cl', res.isError ? 'isError' : 'result', res.isError ? 'warn' : 'ok');
      const out = MC2_print(s, res, o);
      if (res.isError) { s.exit = 5; s.sawIsError = true; return { err: out + '\n' + MC1_j({ error: { code: 'tool_is_error', message: 'tools/call returned isError: true' } }) }; }
      return out;
    }
    if (meth === 'resources/list') { s.listedRes = true; return MC2_print(s, { resources: S.resources || [], ttlMs: 60000, cacheScope: 'private' }, o); }
    if (meth === 'resources/templates/list') { s.listedTpl = true; return MC2_print(s, { resourceTemplates: S.templates || [] }, o); }
    if (meth === 'resources/read') {
      if (!o.uri) { s.exit = 1; return { err: 'error: --uri is required for resources/read' }; }
      const r = S.read && S.read(o.uri, s);
      if (!r) { io.send('sv', 'cl', '-32602', 'bad'); return MC2_fail(s, 5, { code: 'server_error', message: 'Resource not found' }, { jsonRpcCode: -32602, jsonRpcData: { uri: o.uri } }); }
      io.send('sv', 'cl', 'contents', 'ok');
      return MC2_print(s, { contents: [r], ttlMs: 60000, cacheScope: 'private' }, o);
    }
    if (meth === 'prompts/list') { s.listedPrompts = true; return MC2_print(s, { prompts: S.prompts || [] }, o); }
    if (meth === 'prompts/get') {
      if (!o['prompt-name']) { s.exit = 1; return { err: 'error: --prompt-name is required for prompts/get' }; }
      const a = {}; for (const kv of o.promptArgs) for (const part of kv.split(/\s+/)) { const i = part.indexOf('='); if (i > 0) a[part.slice(0, i)] = part.slice(i + 1); }
      const r = S.getPrompt && S.getPrompt(o['prompt-name'], a, s);
      if (!r || r.error) { io.send('sv', 'cl', '-32602', 'bad'); return MC2_fail(s, 5, { code: 'server_error', message: r ? r.error : 'Unknown prompt: ' + o['prompt-name'] }, { jsonRpcCode: -32602 }); }
      io.send('sv', 'cl', 'messages', 'ok');
      return MC2_print(s, r, o);
    }
    s.exit = 1; return { err: 'error: unsupported method' };
  };
}
const MC2_echo = { re: /^echo\s+(\$\?|.*)$/i, help: 'echo $?', desc: 'print the last command\'s exit code', run(m, s) { if (m[1] === '$?') { s.echoed = s.echoed || []; s.echoed.push(s.exit); return String(s.exit); } return m[1].replace(/^["']|["']$/g, ''); } };
const MC2_INS = 'npx @modelcontextprotocol/inspector --cli ';
const MC2_insRe = /^((?:npx\s+(?:-y\s+)?)?(?:@modelcontextprotocol\/inspector|mcp-inspector)(?:\s+[\s\S]*)?)$/i;

/* ---------- Lesson 4: tools ---------- */
const MC2_CITIES = { dhaka: [24, 26, 25, 23, 24, 27, 26], london: [6, 5, 7, 8, 6, 4, 5], tokyo: [9, 11, 10, 8, 12, 11, 9] };
const MC2_forecast = {
  info: { name: 'forecast', version: '1.4.0' }, caps: { tools: { listChanged: true } }, instructions: 'Use get_forecast for weather questions.',
  tools: [
    { def: { name: 'get_forecast', title: 'Daily forecast', description: 'Daily high temperatures for a city, 1 to 7 days ahead.',
        inputSchema: { type: 'object', properties: { city: { type: 'string', description: 'City name, e.g. Dhaka' }, days: { type: 'integer', minimum: 1, maximum: 7, default: 3 } }, required: ['city'] },
        outputSchema: { type: 'object', properties: { city: { type: 'string' }, highsC: { type: 'array', items: { type: 'number' } } }, required: ['city', 'highsC'] },
        annotations: { readOnlyHint: true, openWorldHint: true } },
      run(a, s) {
        if (typeof a.city !== 'string') return { isError: true, content: [{ type: 'text', text: 'Input validation error: "city" is required and must be a string.' }] };
        const d = a.days === undefined ? 3 : a.days;
        if (!Number.isInteger(d) || d < 1 || d > 7) return { isError: true, content: [{ type: 'text', text: 'Input validation error: "days" must be an integer from 1 to 7 (got ' + JSON.stringify(d) + ').' }] };
        const c = MC2_CITIES[a.city.toLowerCase()];
        if (!c) return { isError: true, content: [{ type: 'text', text: 'Unknown city "' + a.city + '". Known: Dhaka, London, Tokyo.' }] };
        const highs = c.slice(0, d);
        if (a.city.toLowerCase() === 'dhaka' && d === 3) s.forecast3 = true;
        return { content: [{ type: 'text', text: a.city + ', next ' + d + ' days: ' + highs.join(', ') + ' °C' }], structuredContent: { city: a.city, highsC: highs } };
      } },
    { def: { name: 'set_alert', title: 'Set a rain alert', description: 'Turn on a rain alert for a city. Calling it twice does nothing new.',
        inputSchema: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] },
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
      run(a, s) { if (typeof a.city !== 'string') return { isError: true, content: [{ type: 'text', text: 'Input validation error: "city" is required.' }] }; s.alerts = s.alerts || []; if (!s.alerts.includes(a.city)) s.alerts.push(a.city); return { content: [{ type: 'text', text: 'Rain alert on for ' + a.city + '.' }] }; } },
    { def: { name: 'clear_alerts', title: 'Delete all alerts', description: 'Delete every rain alert. Cannot be undone.',
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false } },
      run(a, s) { const n = (s.alerts || []).length; s.alerts = []; return { content: [{ type: 'text', text: 'Deleted ' + n + ' alerts.' }] }; } }
  ]
};
const MC2_insView = (file, label) => s => ({
  nodes: {
    cl: { x: 120, y: 90, label: 'Inspector CLI', w: 160, sub: 'exit ' + (s.exit === undefined ? '–' : s.exit), kind: 'a', state: s.exit ? 'warn' : s.exit === 0 ? 'ok' : undefined },
    sv: { x: 560, y: 90, label: file, w: 160, sub: label, kind: 'd' },
    last: { x: 560, y: 210, label: s.log.length ? s.log[s.log.length - 1] : 'no calls yet', w: 220, kind: 'n', state: s.log.length ? undefined : 'off' }
  },
  edges: [['cl', 'sv', { label: 'stdio', bi: true }], ['sv', 'last', { dash: true, arrow: false }]],
  vars: { calls: s.log.length }
});
const MC2_tools = {
  id: 'mcp-tools', title: 'Tools: names, schemas, results and annotations', mins: 11, needs: 'discover',
  goal: 'read a tool definition, call it with typed arguments, and tell isError results from protocol errors.',
  cards: [
    { t: 'read', h: 'A model picks tools by reading them',
      body: 'The model never sees your code. It sees each [[tool]]\'s `name`, `title`, `description` and `inputSchema` (a [[JSON Schema]]), and decides from that text alone.\n\nA result has `content`: a list of [[content block|content blocks]] the model reads (text, image, audio, resource links). With an `outputSchema`, the tool also returns [[structuredContent]], typed JSON that code can trust.\n\n[[tool annotations|Annotations]] such as `readOnlyHint` and `destructiveHint` tell the host when to ask you first. They are hints from the server, so a host must not trust them from a server it does not trust.',
      code: '{\n  "name": "get_forecast",\n  "title": "Daily forecast",\n  "description": "Daily high temperatures for a city, 1 to 7 days ahead.",\n  "inputSchema": {\n    "type": "object",\n    "properties": {\n      "city": { "type": "string", "description": "City name, e.g. Dhaka" },\n      "days": { "type": "integer", "minimum": 1, "maximum": 7, "default": 3 }\n    },\n    "required": ["city"]\n  },\n  "annotations": { "readOnlyHint": true, "openWorldHint": true }\n}', lang: 'JSON' },
    { t: 'viz', h: 'A call, a tool error, and a retry', body: 'The model asks for a 30-day forecast. The tool allows at most 7.',
      nodes: {
        llm: { x: 100, y: 190, label: 'Model', w: 120, kind: 'b' },
        host: { x: 320, y: 190, label: 'Host + client', w: 160, kind: 'a' },
        sv: { x: 560, y: 190, label: 'get_forecast', w: 150, sub: 'days 1–7', kind: 'd' },
        res: { x: 560, y: 320, label: 'result', w: 200, kind: 'n', state: 'off' }
      },
      edges: [['llm', 'host', { bi: true }], ['host', 'sv', { bi: true }]],
      steps: [
        { cap: 'The model asks for `get_forecast({city: "Tokyo", days: 30})`. The host checks the annotations: read-only, so no approval needed.', do: [['send', 'llm', 'host', 'days: 30'], ['var', 'readOnlyHint', 'true']] },
        { cap: 'The client sends `tools/call`. The server validates the arguments against `inputSchema`.', do: [['send', 'host', 'sv', 'tools/call'], ['set', 'sv', { state: 'active' }]] },
        { cap: '30 > 7. The server returns a **result** with [[isError]] `true` and a clear message, not a JSON-RPC error.', do: [['set', 'sv', { state: 'warn' }], ['set', 'res', { state: 'warn', label: 'isError: days ≤ 7' }], ['send', 'sv', 'host', 'isError', 'warn']] },
        { cap: 'The host passes that text to the model, because it is a result. The model reads "must be 1 to 7".', do: [['send', 'host', 'llm', 'error text']] },
        { cap: 'The model fixes its own call: `days: 7`. This self-repair works only because the error was a readable result.', do: [['send', 'llm', 'host', 'days: 7'], ['send', 'host', 'sv', 'tools/call'], ['set', 'sv', { state: 'ok' }], ['set', 'res', { state: 'ok', label: '7 highs + structuredContent' }], ['send', 'sv', 'host', 'result', 'ok']] }
      ],
      predict: { at: 3, q: 'The tool returned isError: true. Does the model see the message?', options: ['Yes: it is a normal result, so the model can read it and retry', 'No: errors stop the conversation', 'Only if the user approves', 'Only the error code -32602'], answer: 0, why: 'Tool errors are results on purpose, so the model can correct itself. A JSON-RPC error (like an unknown tool) is handled by the host and usually not shown to the model.' } },
    { t: 'quiz', q: 'Your agent keeps calling `search` when it should call `search_orders`. What do you fix first?',
      options: ['The tool names and descriptions', 'The server\'s transport', 'The tool\'s outputSchema', 'Add readOnlyHint to both'], answer: 0,
      why: 'Names and descriptions are all the model reads when choosing. Say what the tool is for, when to use it, and give an example of the input.',
      whyNot: { 1: 'The transport moves bytes. It does not change which tool the model picks.', 2: 'outputSchema describes the result. The choice happens before the call.', 3: 'Annotations guide the host\'s approval, not the model\'s choice.' } },
    { t: 'cmds', list: ['mcp-inspector', 'tools/list', 'tools/call', 'echo'], body: 'The official [[Inspector]] has a command-line mode for scripts and CI. Every flag below is real; this lab runs a simulated server.' },
    { t: 'play', kind: 'terminal', h: 'Try it: inspect and call a server',
      body: '`forecast.js` has three tools. List them, read their annotations, call one, and check the exit code the CLI gives a script.',
      size: [800, 250], prompt: '$',
      welcome: 'Project: ~/forecast-mcp · forecast.js is a stdio MCP server. Tip: "man mcp-inspector" explains every flag.',
      init: () => ({ log: [], exit: undefined, listedTools: false, forecast3: false, sawIsError: false, echoed: [] }),
      cmds: [{ re: MC2_insRe, help: 'npx @modelcontextprotocol/inspector --cli node forecast.js --method <method> …', desc: 'run the MCP Inspector against a server', run: MC2_inspect({ 'forecast.js': MC2_forecast }) }, MC2_echo],
      try: [MC2_INS + 'node forecast.js --method tools/list', MC2_INS + 'node forecast.js --method tools/call --tool-name get_forecast --tool-arg city=Dhaka --tool-arg days=3', MC2_INS + 'node forecast.js --method tools/call --tool-name get_forecast --tool-args-json \'{"city":"Tokyo","days":30}\'', 'echo $?', MC2_INS + 'node forecast.js --method tools/call --tool-name forecast --tool-arg city=Dhaka'],
      view: MC2_insView('forecast.js', '3 tools'),
      goals: [
        { text: 'List the tools. Which one has `destructiveHint: true`?', check: s => s.listedTools, solve: [MC2_INS + 'node forecast.js --method tools/list'] },
        { text: 'Get a 3-day forecast for Dhaka with two `--tool-arg` flags', check: s => s.forecast3, solve: [MC2_INS + 'node forecast.js --method tools/call --tool-name get_forecast --tool-arg city=Dhaka --tool-arg days=3'] },
        { text: 'Break it: ask for 30 days, then show the exit code a CI script would see (5)', check: s => s.sawIsError && s.echoed.includes(5), solve: [MC2_INS + 'node forecast.js --method tools/call --tool-name get_forecast --tool-args-json \'{"city":"Tokyo","days":30}\'', 'echo $?'] }
      ],
      hints: ['Start with `--method tools/list`. clear_alerts is the destructive one.', '`--tool-arg key=value`, once per argument. `days=3` is sent as the number 3.', 'Use `days=30` (or `--tool-args-json`), then `echo $?`. A tool error exits with 5.'],
      done: 'The same command in CI: `--method tools/call … --format json | jq .structuredContent`. Exit code 5 fails the build when a tool errors or is missing.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** forty tools in one server; names like `run` or `do_thing`; throwing an exception for "not found" (the model sees nothing useful); trusting annotations from an unknown server.\n\n**Best practice:** a few focused tools named verb_noun. Descriptions that say when to use the tool, with an example. Tight schemas with `enum`, `minimum` and `maximum`. Errors as [[isError]] results that tell the model how to fix the call. Mark anything that writes as non-read-only, and anything that deletes as `destructiveHint: true`.',
      points: ['`readOnlyHint`: does not change anything', '`destructiveHint`: may delete or overwrite (only meaningful when not read-only)', '`idempotentHint`: calling twice = calling once', '`openWorldHint`: talks to the outside world (web, APIs)'] },
    { t: 'quiz', kind: 'multi', q: 'Which situations should return a result with `isError: true` rather than a JSON-RPC error?',
      options: ['The upstream API returned 404 for that order', 'The model passed days: 30 where the max is 7', 'The client called a tool name that does not exist', 'The request JSON could not be parsed'], answer: [0, 1],
      why: 'Failures the model can understand and fix belong in the result. Requests that are broken at the protocol level get JSON-RPC errors.',
      whyNot: { 2: 'An unknown tool is a protocol error: -32602, and the Inspector exits with tool_not_found.', 3: 'Unparseable JSON is -32700. There is no tool call to report on.' } },
    { t: 'recap', points: ['The model chooses tools from name, title, description and `inputSchema` only.', 'Results carry `content` for the model and [[structuredContent]] for code.', 'Failures the model can fix are results with [[isError]]; broken requests are JSON-RPC errors.', '[[tool annotations|Annotations]] guide approval prompts but are untrusted hints.'],
      cheat: [['--method tools/list', 'list tools with schemas and annotations'], ['--method tools/call --tool-name t --tool-arg k=v', 'call a tool; values are JSON-typed'], ['--tool-args-json \'{"k":1}\'', 'pass the whole argument object'], ['echo $?', '0 ok · 1 usage · 5 tool error or not found · 14 server did not start']] }
  ]
};

/* ---------- Lesson 5: resources and prompts ---------- */
const MC2_NOTES = {
  todo: '# Todo\n- [ ] Ship the MCP server\n- [x] Write tests',
  ideas: '# Ideas\n- An MCP server for the office coffee machine #fun\n- Cache tools/list with ttlMs #mcp',
  tags: { mcp: ['Cache tools/list with ttlMs', 'Ship the MCP server'], fun: ['An MCP server for the office coffee machine'] }
};
const MC2_notesSrv = {
  info: { name: 'notes', version: '2.0.1' }, caps: { resources: { listChanged: true }, prompts: {}, tools: {} }, instructions: 'Notes as resources. Use the summarize_notes prompt for summaries.',
  tools: [],
  resources: [
    { uri: 'notes://todo', name: 'todo', title: 'Todo list', mimeType: 'text/markdown', size: 58 },
    { uri: 'notes://ideas', name: 'ideas', title: 'Ideas', mimeType: 'text/markdown', size: 96 }
  ],
  templates: [{ uriTemplate: 'notes://by-tag/{tag}', name: 'by-tag', title: 'Notes with a tag', mimeType: 'application/json' }],
  read(uri, s) {
    if (uri === 'notes://todo') { s.readTodo = true; return { uri, mimeType: 'text/markdown', text: MC2_NOTES.todo }; }
    if (uri === 'notes://ideas') return { uri, mimeType: 'text/markdown', text: MC2_NOTES.ideas };
    const m = /^notes:\/\/by-tag\/([\w-]+)$/.exec(uri);
    if (m && MC2_NOTES.tags[m[1]]) { s.readTpl = true; return { uri, mimeType: 'application/json', text: MC1_j(MC2_NOTES.tags[m[1]]) }; }
    return null;
  },
  prompts: [{ name: 'summarize_notes', title: 'Summarize my notes', description: 'Summarize notes, optionally only one tag.', arguments: [{ name: 'style', description: 'bullets or paragraph', required: true }, { name: 'tag', description: 'only notes with this tag', required: false }] }],
  getPrompt(name, a, s) {
    if (name !== 'summarize_notes') return null;
    if (!a.style) return { error: 'Missing required argument: style' };
    if (a.style !== 'bullets' && a.style !== 'paragraph') return { error: 'style must be "bullets" or "paragraph"' };
    s.gotPrompt = true;
    const uri = a.tag ? 'notes://by-tag/' + a.tag : 'notes://todo';
    return { description: 'Summarize notes as ' + a.style, messages: [{ role: 'user', content: { type: 'text', text: 'Summarize these notes as ' + (a.style === 'bullets' ? 'at most 5 bullets' : 'one short paragraph') + '.' } }, { role: 'user', content: { type: 'resource', resource: Object.assign({ uri }, MC2_notesSrv.read(uri, {}) || { text: '[]' }) } }] };
  }
};
const MC2_resp = {
  id: 'resources-prompts', title: 'Resources and prompts: context and workflows', mins: 10, needs: 'mcp-tools',
  goal: 'list and read resources and resource templates, and fetch a filled-in prompt with arguments.',
  cards: [
    { t: 'read', h: 'Not everything should be a tool call',
      body: 'Your notes app could offer a `read_note` tool. But a note is data, not an action. The user wants to attach it to the chat, the way you attach a file.\n\nThat is a [[resource]]: read-only data at a [[URI]], such as `notes://todo`. The host decides what to attach; the model does not call it. A [[resource template]] like `notes://by-tag/{tag}` covers data you cannot list one by one.\n\nA [[prompt]] is a ready-made instruction with arguments, picked by the user, often as a slash command like `/summarize_notes`. Its result is a list of messages, which can embed resources.',
      points: ['Tools → the **model** decides', 'Resources → the **application** (or user) decides', 'Prompts → the **user** decides'] },
    { t: 'viz', h: 'A slash command that pulls in a resource', body: 'You type `/summarize_notes style=bullets tag=mcp` in your host.',
      nodes: {
        user: { x: 90, y: 80, label: 'You', w: 110, kind: 'n' },
        host: { x: 330, y: 80, label: 'Host', w: 130, kind: 'a' },
        sv: { x: 620, y: 80, label: 'notes server', w: 160, kind: 'd' },
        llm: { x: 330, y: 300, label: 'Model', w: 120, kind: 'b' },
        res: { x: 620, y: 300, label: 'notes://by-tag/mcp', w: 200, kind: 'c', state: 'off' }
      },
      edges: [['user', 'host'], ['host', 'sv', { bi: true, dash: true }], ['host', 'llm'], ['sv', 'res', { dash: true }]],
      steps: [
        { cap: 'The host listed the server\'s prompts at start-up and shows them as slash commands. You pick one and fill its arguments.', do: [['send', 'user', 'host', '/summarize_notes'], ['var', 'style', 'bullets'], ['var', 'tag', 'mcp']] },
        { cap: '`prompts/get` with the arguments. The server builds the messages.', do: [['send', 'host', 'sv', 'prompts/get'], ['set', 'sv', { state: 'active' }]] },
        { cap: 'The server fills the [[resource template]] with `tag=mcp` and embeds that resource in the messages.', do: [['set', 'res', { state: 'ok' }], ['send', 'res', 'sv', 'contents']] },
        { cap: 'The host gets ready-made messages: an instruction plus the notes. Nothing was guessed by the model.', do: [['send', 'sv', 'host', '2 messages'], ['set', 'sv', { state: 'ok' }]] },
        { cap: 'The host sends them to the model like a message you typed. The model writes the summary.', do: [['send', 'host', 'llm', 'messages'], ['send', 'llm', 'host', '2 bullets'], ['send', 'host', 'user', 'summary']] }
      ],
      predict: { at: 2, q: 'Who chose to read notes://by-tag/mcp?', options: ['The server, while building the prompt you picked', 'The model, with a tool call', 'The host, on a timer', 'Nobody: resources are pushed'], answer: 0, why: 'You picked the prompt; the server decided what context it needs and embedded it. The model never had to discover the resource.' } },
    { t: 'quiz', q: 'Your server can show the database schema. The user wants it in the chat before asking questions. Best primitive?',
      options: ['A resource, like `postgres://shop/schema`', 'A tool `get_schema`', 'A prompt with no arguments', 'Server instructions'], answer: 0,
      why: 'Read-only context the user or app chooses to attach is exactly what resources are for. Hosts show them in an attach menu.',
      whyNot: { 1: 'A tool works, but the model must think to call it and spend a turn on it. Use tools for actions and model-driven lookups.', 2: 'A prompt is an instruction template. It may embed the schema, but the schema itself is a resource.', 3: 'Instructions are short guidance, not data. A schema would bloat every request.' } },
    { t: 'cmds', list: ['mcp-inspector', 'resources/list', 'resources/templates/list', 'resources/read', 'prompts/list', 'prompts/get'] },
    { t: 'play', kind: 'terminal', h: 'Try it: read resources and fetch a prompt',
      body: '`notes.js` serves notes as resources, a template by tag, and one prompt.',
      size: [800, 250], prompt: '$',
      welcome: 'Project: ~/notes-mcp · notes.js is a stdio MCP server.',
      init: () => ({ log: [], exit: undefined, listedRes: false, readTodo: false, readTpl: false, gotPrompt: false, echoed: [] }),
      cmds: [{ re: MC2_insRe, help: 'npx @modelcontextprotocol/inspector --cli node notes.js --method <method> …', desc: 'run the MCP Inspector against a server', run: MC2_inspect({ 'notes.js': MC2_notesSrv }) }, MC2_echo],
      try: [MC2_INS + 'node notes.js --method resources/list', MC2_INS + 'node notes.js --method resources/read --uri notes://todo', MC2_INS + 'node notes.js --method resources/templates/list', MC2_INS + 'node notes.js --method resources/read --uri notes://by-tag/mcp', MC2_INS + 'node notes.js --method prompts/list', MC2_INS + 'node notes.js --method prompts/get --prompt-name summarize_notes --prompt-args style=bullets tag=mcp'],
      view: MC2_insView('notes.js', '2 resources · 1 prompt'),
      goals: [
        { text: 'List the resources and read `notes://todo`', check: s => s.readTodo, solve: [MC2_INS + 'node notes.js --method resources/list', MC2_INS + 'node notes.js --method resources/read --uri notes://todo'] },
        { text: 'Find the template and read the notes tagged `mcp`', check: s => s.readTpl, solve: [MC2_INS + 'node notes.js --method resources/templates/list', MC2_INS + 'node notes.js --method resources/read --uri notes://by-tag/mcp'] },
        { text: 'Get the `summarize_notes` prompt as bullets for tag `mcp`', check: s => s.gotPrompt, solve: [MC2_INS + 'node notes.js --method prompts/get --prompt-name summarize_notes --prompt-args style=bullets tag=mcp'] }
      ],
      hints: ['`--method resources/list` shows the URIs; pass one to `--uri`.', '`resources/templates/list` shows `notes://by-tag/{tag}`. Replace `{tag}` with `mcp`.', '`--prompt-args style=bullets tag=mcp`. Without `style` you get an error: it is required.'],
      done: 'Try `--uri notes://nope`: the server answers -32602. Since 2026-07-28 "resource not found" uses -32602 (it was -32002 before).' },
    { t: 'read', h: 'Resources that change',
      body: 'Resources can change while you work: a log grows, a file is saved. A client that cares opens one `subscriptions/listen` stream ([[subscription|subscriptions]], new in `2026-07-28`) and picks what to hear about: `resourcesListChanged`, `toolsListChanged`, `promptsListChanged`, or updates to specific URIs.\n\nList and read results also carry [[ttlMs]] and `cacheScope`, so a client knows how long it may reuse them without asking again.\n\nBinary data, like a PNG, is sent as `blob` (base64) instead of `text`, with its `mimeType`.',
      code: '{"jsonrpc":"2.0","id":9,"method":"resources/read","params":{"uri":"notes://todo"}}\n← {"result":{"resultType":"complete","contents":[{"uri":"notes://todo","mimeType":"text/markdown","text":"# Todo …"}],\n            "ttlMs":60000,"cacheScope":"private"}}', lang: 'JSON-RPC' },
    { t: 'quiz', kind: 'fill', q: 'Fill in the template call: to read notes tagged `work` from `notes://by-tag/{tag}`, pass `--uri` …', answer: ['notes://by-tag/work'], placeholder: 'notes://…', why: 'A [[resource template]] is filled in by the client: replace `{tag}` with the value, then read it like any resource.' },
    { t: 'recap', points: ['[[resource|Resources]] are read-only data at a [[URI]]; the app or user attaches them.', '[[resource template|Templates]] like `notes://by-tag/{tag}` cover data you cannot list.', '[[prompt|Prompts]] are user-picked templates with arguments; they return messages and can embed resources.', 'Changes arrive on a `subscriptions/listen` stream; [[ttlMs]] says how long a result stays fresh.'],
      cheat: [['--method resources/list', 'what can be attached'], ['--method resources/read --uri <uri>', 'fetch one resource'], ['--method resources/templates/list', 'URI patterns'], ['--method prompts/get --prompt-name p --prompt-args k=v', 'a filled-in prompt']] }
  ]
};

/* ---------- Lesson 6: build a server ---------- */
const MC2_T_LIST = { jsonrpc: '2.0', id: 1, method: 'tools/list' };
const MC2_T_CALL = { jsonrpc: '2.0', id: 'call-7', method: 'tools/call', params: { name: 'add', arguments: { a: 2, b: 3 } } };
const MC2_safe = (s, msg) => { try { return s.api.handle ? s.api.handle(JSON.parse(JSON.stringify(msg))) : undefined; } catch (e) { return { thrown: String(e && e.message || e) }; } };
const MC2_okList = s => { const r = MC2_safe(s, MC2_T_LIST); return !!r && r.id === 1 && !!r.result && Array.isArray(r.result.tools) && r.result.tools.some(t => t && t.name === 'add' && t.inputSchema && t.inputSchema.type === 'object'); };
const MC2_okCall = s => { const r = MC2_safe(s, MC2_T_CALL); const r2 = MC2_safe(s, { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'add', arguments: { a: 10, b: -4 } } }); return !!r && r.id === 'call-7' && !!r.result && r.result.structuredContent && r.result.structuredContent.sum === 5 && Array.isArray(r.result.content) && !!r.result.content[0] && r.result.content[0].text === '5' && !!r2 && !!r2.result && r2.result.structuredContent && r2.result.structuredContent.sum === 6; };
const MC2_okErr = s => { const r = MC2_safe(s, { jsonrpc: '2.0', id: 3, method: 'weather/now' }); const n = MC2_safe(s, { jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 1 } }); return !!r && r.id === 3 && !!r.error && r.error.code === -32601 && (n === null || n === undefined); };
const MC2_SOLVED = 'function handle(msg) {\n  if (!("id" in msg)) return null; // a notification: never reply\n  if (msg.method === "tools/list") {\n    return { jsonrpc: "2.0", id: msg.id, result: { tools: [{\n      name: "add", description: "Add two numbers",\n      inputSchema: { type: "object", properties: { a: { type: "number" }, b: { type: "number" } }, required: ["a", "b"] }\n    }] } };\n  }\n  if (msg.method === "tools/call") {\n    const { a, b } = msg.params.arguments;\n    const sum = a + b;\n    return { jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text: String(sum) }], structuredContent: { sum } } };\n  }\n  return { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "Method not found" } };\n}';
const MC2_build = {
  id: 'build-server', title: 'Build a server: the dispatcher and the SDK', mins: 12, needs: 'resources-prompts',
  goal: 'write the request dispatcher at the heart of every MCP server, then map it onto the TypeScript and Python SDKs.',
  cards: [
    { t: 'read', h: 'Every server is a switch on `method`',
      body: 'Under the [[SDK]], a server is a loop: read a message, look at `method`, run the right handler, write the reply with the same `id`. [[notification|Notifications]] get no reply. Unknown methods get -32601.\n\nThe SDK adds the rest: transports, schema validation, discovery, version checks and capability bookkeeping. You write handlers.\n\nYou will write that loop\'s heart now, in plain JavaScript, so the SDK never feels like magic.' },
    { t: 'viz', h: 'Inside a server: from line to handler', body: 'One `tools/call` line arrives on stdin.',
      nodes: {
        inp: { x: 100, y: 80, label: 'stdin line', w: 140, kind: 'a' },
        parse: { x: 320, y: 80, label: 'JSON.parse', w: 140, kind: 'n' },
        disp: { x: 540, y: 80, label: 'switch method', w: 160, kind: 'b' },
        h1: { x: 440, y: 260, label: 'tools/list', w: 130, kind: 'c', state: 'off' },
        h2: { x: 640, y: 260, label: 'tools/call', w: 130, kind: 'c', state: 'off' },
        out: { x: 100, y: 260, label: 'stdout line', w: 140, kind: 'a', state: 'off' }
      },
      edges: [['inp', 'parse'], ['parse', 'disp'], ['disp', 'h1', { dash: true }], ['disp', 'h2', { dash: true }]],
      steps: [
        { cap: 'A line arrives. Bad JSON stops here with -32700.', do: [['send', 'inp', 'parse', 'text'], ['set', 'parse', { state: 'ok' }]] },
        { cap: 'No `id`? It is a notification: handle it (or ignore it) and write nothing.', do: [['send', 'parse', 'disp', 'object'], ['note', 'disp', 'has id: 7']] },
        { cap: 'The method is `tools/call`. The dispatcher picks that handler; the SDK validates `arguments` first.', do: [['set', 'h2', { state: 'active' }], ['send', 'disp', 'h2', 'arguments']] },
        { cap: 'Your handler returns `content` and `structuredContent`. Throwing here would become an [[isError]] result in the SDK.', do: [['set', 'h2', { state: 'ok' }], ['send', 'h2', 'disp', 'result']] },
        { cap: 'The reply gets the same id and goes to stdout as one line. Logs went to [[stderr]], so stdout stays clean.', do: [['link', 'disp', 'out'], ['set', 'out', { state: 'ok' }], ['send', 'disp', 'out', 'id 7 result']] }
      ] },
    { t: 'quiz', q: 'Your stdio server prints `console.log("Server started")` at start-up. What happens?',
      options: ['The client fails to parse it as JSON-RPC and may drop the connection', 'Nothing: clients ignore extra lines', 'The text appears in the chat', 'The server crashes'], answer: 0,
      why: 'Over [[stdio]], stdout is the protocol channel. Any stray line is a parse error for the client. Log with `console.error` (stderr) instead.',
      whyNot: { 1: 'Some clients skip bad lines, many do not. Never rely on it.', 2: 'The host never shows raw stdout to the user.', 3: 'The server keeps running. The client is the side that breaks.' } },
    { t: 'play', kind: 'code', h: 'Try it: write the dispatcher',
      body: 'Write `handle(msg)`: take one parsed JSON-RPC message, return the reply object, or `null` for a notification. The checks run real messages through it.',
      size: [800, 230],
      starter: 'function handle(msg) {\n  // msg is a parsed JSON-RPC message, e.g. { jsonrpc: "2.0", id: 1, method: "tools/list" }\n  if (msg.method === "tools/list") {\n    return { jsonrpc: "2.0", id: msg.id, result: { tools: [] } }; // TODO: add the "add" tool\n  }\n  // TODO: tools/call, unknown methods (-32601), notifications (no id → return null)\n}\n\nconsole.log(JSON.stringify(handle({ jsonrpc: "2.0", id: 1, method: "tools/list" })));',
      expose: ['handle'],
      view: s => {
        const a = MC2_okList(s), b = MC2_okCall(s), c = MC2_okErr(s);
        return {
          nodes: {
            fn: { x: 110, y: 110, label: 'handle(msg)', w: 150, shape: 'pill', kind: 'b', state: a && b && c ? 'ok' : undefined },
            t1: { x: 520, y: 40, label: 'tools/list → add', w: 220, kind: 'c', state: a ? 'ok' : 'off' },
            t2: { x: 520, y: 110, label: 'tools/call → sum 5', w: 220, kind: 'c', state: b ? 'ok' : 'off' },
            t3: { x: 520, y: 180, label: '-32601 · notification → null', w: 260, kind: 'c', state: c ? 'ok' : 'off' }
          },
          edges: [['fn', 't1', { dash: !a }], ['fn', 't2', { dash: !b }], ['fn', 't3', { dash: !c }]]
        };
      },
      goals: [
        { text: '`tools/list` returns a tool named `add` with an object `inputSchema`', check: MC2_okList, solve: [MC2_SOLVED] },
        { text: '`tools/call` for add(2, 3) returns text "5" and `structuredContent: { sum: 5 }`, with the request\'s id', check: MC2_okCall, solve: [MC2_SOLVED] },
        { text: 'Unknown methods get error -32601, and notifications get `null`', check: MC2_okErr, solve: [MC2_SOLVED] }
      ],
      hints: ['A tool needs `name`, `description` and `inputSchema: { type: "object", properties: {…}, required: [...] }`.', 'Read `msg.params.arguments.a` and `.b`. Put `String(sum)` in a text content block.', 'Check `"id" in msg` first. Otherwise return `{ jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "Method not found" } }`.'],
      done: 'That is a working MCP core. Real servers also answer server/discover and check `_meta` versions; the SDK does that for you.' },
    { t: 'read', h: 'The same server with the SDKs',
      body: 'The TypeScript [[SDK]] (`@modelcontextprotocol/sdk`) gives you `McpServer`. `registerTool` takes a name, a config with [[zod]] schemas, and a handler. The Python SDK\'s FastMCP builds the schema from type hints and the docstring.\n\nBoth validate arguments, turn thrown errors into [[isError]] results, answer discovery and pick the version. Check the README of the SDK version you install: method names have changed between major versions.',
      code: '// server.ts (TypeScript SDK 1.x)\nimport { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";\nimport { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";\nimport { z } from "zod";\n\nconst server = new McpServer({ name: "calc", version: "1.0.0" });\nserver.registerTool("add", {\n  title: "Add", description: "Add two numbers",\n  inputSchema: { a: z.number(), b: z.number() },\n  outputSchema: { sum: z.number() }\n}, async ({ a, b }) => ({\n  content: [{ type: "text", text: String(a + b) }],\n  structuredContent: { sum: a + b }\n}));\nconsole.error("calc ready");            // stderr, never stdout\nawait server.connect(new StdioServerTransport());\n\n# server.py (Python SDK, FastMCP)\nfrom mcp.server.fastmcp import FastMCP\nmcp = FastMCP("calc")\n\n@mcp.tool()\ndef add(a: float, b: float) -> float:\n    """Add two numbers."""\n    return a + b\n\nif __name__ == "__main__":\n    mcp.run()          # stdio by default', lang: 'TypeScript / Python' },
    { t: 'quiz', kind: 'order', q: 'Order the steps to ship a first stdio server.',
      items: ['Install the SDK: npm i @modelcontextprotocol/sdk zod', 'Register tools with schemas and handlers', 'Connect a StdioServerTransport', 'Test it with the Inspector CLI: --method tools/list', 'Add it to a host, e.g. claude mcp add calc -- node server.js'],
      why: 'Build, connect, test with the Inspector before any host, then install. Testing with the Inspector first separates server bugs from host config bugs.' },
    { t: 'recap', points: ['A server is a dispatcher: `method` → handler, reply with the same `id`.', 'Notifications get no reply; unknown methods get -32601.', 'On stdio, stdout is protocol only: log with `console.error`.', 'SDKs add validation, discovery, versions and transports; you write handlers.'],
      cheat: [['npm i @modelcontextprotocol/sdk zod', 'TypeScript SDK'], ['pip install "mcp[cli]"', 'Python SDK with FastMCP'], ['server.registerTool(name, {inputSchema}, handler)', 'add a tool (TS SDK 1.x)'], ['@mcp.tool()', 'add a tool (Python FastMCP)']] }
  ]
};

const MC2 = { title: 'Building servers', desc: 'Stage 2. Tools with schemas and annotations; resources, templates and prompts; then write a server\'s dispatcher and map it to the SDKs.', lessons: [MC2_tools, MC2_resp, MC2_build] };
