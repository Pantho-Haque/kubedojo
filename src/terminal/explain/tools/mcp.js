// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// The MCP course: JSON-RPC 2.0 messages of the MCP specification 2026-07-28 (2025-11-25 for the legacy server), the Inspector CLI,
// Streamable HTTP with curl, `claude mcp …` and .mcp.json. Facts follow content/academy/mcp/commands.js and glossary.js.

const METHOD = {
  'tools/list': 'Ask the server which tools it offers. The result carries each tool\'s name, description and JSON Schema, plus `ttlMs` and `cacheScope` since 2026-07-28.',
  'tools/call': 'Run one tool: `params.name` picks it and `params.arguments` must fit its `inputSchema`.',
  'server/discover': 'The 2026-07-28 opening call: which protocol versions, capabilities, identity and instructions does the server have? It replaced the `initialize` handshake.',
  initialize: 'The legacy (2025-11-25 and earlier) handshake: the client offers a protocol version and its capabilities; the server answers with the version it will use.',
  'notifications/initialized': 'Legacy: the client tells the server the handshake is done and normal requests may flow. It has no id, so it gets no reply.',
  'notifications/cancelled': 'A notification: "I no longer need the answer to request `requestId`". It gets no reply; the server stops that work if it still can.',
  'notifications/progress': 'A progress update for a running request, matched by `progressToken`: `progress` out of the optional `total`, with a `message`.',
  'resources/list': 'List the concrete resources the server offers: uri, name, title, mimeType, size.',
  'resources/templates/list': 'List the URI templates (RFC 6570) the server understands, such as `notes://by-tag/{tag}`.',
  'resources/read': 'Read one resource by its `uri`.',
  'prompts/list': 'List the prompt templates the server offers, with their arguments.',
  'prompts/get': 'Fill in a prompt template: the arguments (all strings) come back as ready-made `messages`.',
  'tasks/get': 'Poll a long-running task by `taskId` (the Tasks extension): its status, a message, and the result once it is completed.',
  'elicitation/create': 'The server asks the user for input. Since 2026-07-28 it travels inside an `input_required` result, not as a call from server to client.',
  'subscriptions/listen': 'Open the one stream a client listens to for change events (2026-07-28), such as `toolsListChanged`.',
  ping: 'A liveness check: the receiver answers with an empty result.',
  'completion/complete': 'Ask the server for completion suggestions for a prompt or resource-template argument.',
};
const CODE = {
  '-32700': 'Parse error: the text is not valid JSON, so the server could not even read the `id` (hence `id: null`). Typical cause: a missing `}` or a quote.',
  '-32600': 'Invalid Request: it is JSON, but not a valid JSON-RPC request (for instance `jsonrpc` or `method` is missing).',
  '-32601': 'Method not found: the server does not implement that method (a typo, a method of another protocol version, or a capability it never advertised).',
  '-32602': 'Invalid params: the method exists but its parameters are wrong: an unknown tool name, a missing required argument, or (since 2026-07-28) a resource that does not exist (it was -32002 before).',
  '-32603': 'Internal error: the server failed while handling a valid request.',
  '-32020': 'MCP: a required HTTP header is missing or does not match the body (`Mcp-Method`, `Mcp-Name`). It was -32001 before 2026-07-28. Sent with HTTP 400.',
  '-32022': 'MCP: unsupported protocol version. The `data` lists the versions the server `supported` and the one `requested`. It was -32004 before 2026-07-28.',
};
const when = ms => { const m = Math.round(ms / 1000); return m >= 60 ? (m % 60 ? m + ' s' : m / 60 + ' min') : m + ' s'; };
const short = v => { const s = typeof v === 'string' ? v : JSON.stringify(v); return s.length > 60 ? s.slice(0, 57) + '…' : s; };
const parentKey = anc => { for (let k = anc.length - 1; k >= 0; k--) if (anc[k] !== '#') return anc[k]; return ''; };
const itemOf = (anc, key) => anc.length >= 2 && anc[anc.length - 1] === '#' && anc[anc.length - 2] === key;

// What a JSON key means; (value, ancestors) → text. The same key can mean different things in different places.
const KEY = {
  jsonrpc: () => 'The JSON-RPC version, always "2.0".',
  id: v => v === 'null' ? '`null`: the server could not read the request, so it has no id to repeat (a parse error).' : `The request id (${v}): the response repeats it, so replies can arrive in any order. A message without an id is a notification and gets no reply.`,
  method: v => `The operation being asked for. ${METHOD[v] || ''}`.trim(),
  params: () => 'The arguments of the method.',
  result: () => 'The success value of the request. A response has either `result` or `error`, never both.',
  error: () => 'The request failed at the protocol level. A tool that merely failed is not an error here: it comes back as a result with `isError: true`.',
  code: (v, a) => (parentKey(a) === 'error' ? (CODE[v] || (/^-320[2-9]\d$/.test(v) ? 'A code in the range -32020 to -32099, which MCP reserves for its own errors.' : 'The error code.')) : 'A code.'),
  message: (v, a) => (parentKey(a) === 'error' ? 'A short human-readable description of the error.' : parentKey(a) === 'params' ? 'A status text for the progress update.' : 'The text to show the user.'),
  data: (v, a) => (parentKey(a) === 'error' ? 'Extra details about the error: for an unsupported version, the `supported` and `requested` versions.' : 'Data.'),
  supported: () => 'The protocol versions this server speaks.', requested: () => 'The version the request asked for.',
  resultType: v => ({ complete: '`complete`: this is the final answer.', input_required: '`input_required`: not finished. The server needs more from the user first: see `inputRequests`, then retry the call with `inputResponses` and the same `requestState`. It is neither an error nor a result.' }[v] || 'Whether the result is final (`complete`) or the server needs input first (`input_required`). New in 2026-07-28.'),
  tools: () => 'The tools the server offers. Each has a name, a description and a JSON Schema for its arguments.',
  content: (v, a) => (parentKey(a) === 'messages' ? 'The content of the message: a block of type text, image, audio or resource.' : 'The result blocks the model reads: `text`, `image`, `audio`, `resource_link` or an embedded `resource`.'),
  structuredContent: () => 'The same result as typed JSON, matching the tool\'s `outputSchema`, so code (not only the model) can use it.',
  isError: v => (v === 'true' ? '`true`: the tool ran but failed (for example, invalid input). It is a normal result, so the model reads the message in `content` and can fix its call. It is NOT a JSON-RPC error; the Inspector exits with code 5.' : '`false`: the tool succeeded.'),
  ttlMs: v => `How long this answer stays fresh: ${v} ms (${when(Number(v))}). A client may reuse it until then instead of asking again. New in 2026-07-28.`,
  cacheScope: v => ({ public: '`public`: the answer is the same for every user, so a shared cache or gateway may keep it.', private: '`private`: the answer depends on the user, so only this user\'s own client may cache it.' }[v] || 'Who may cache the answer: `public` or `private`.'),
  supportedVersions: () => 'The protocol versions the server speaks, newest first. The client picks one and sends it in every request.',
  capabilities: () => 'The features this side supports (tools, resources, prompts, extensions …). Neither side may use a feature the other did not advertise.',
  listChanged: () => 'The server will signal when its list changes, so a client can cache it and refresh only then.',
  instructions: () => 'A hint from the server on how to use it, which the host may add to the model\'s context.',
  protocolVersion: () => 'The protocol version: a date string such as 2026-07-28.',
  serverInfo: () => 'The server\'s self-reported name and version. Never base security decisions on it.',
  clientInfo: () => 'The client\'s name and version.',
  _meta: () => 'Reserved space for protocol data: `io.modelcontextprotocol/protocolVersion`, `clientInfo`, `serverInfo`, `progressToken` …',
  'io.modelcontextprotocol/protocolVersion': v => `The protocol version of this request (${v}). Every request carries it, because the protocol has no session: any server instance can answer any request.`,
  'io.modelcontextprotocol/clientInfo': () => 'The client\'s name and version, sent with every request.',
  'io.modelcontextprotocol/serverInfo': () => 'The server\'s self-reported name and version.',
  progressToken: () => 'A token you choose: the server tags its `notifications/progress` with it.',
  progress: () => 'How far along it is.', total: () => 'The amount that means done (optional).',
  requestId: () => 'The id of the request this refers to.', reason: () => 'Optional text for logs.',
  title: () => 'A human-friendly display name for the UI. `name` is the identifier.',
  name: (v, a) => {
    const p = parentKey(a);
    if (p === 'params' || p === 'tools' && !itemOf(a, 'tools')) return `The name of the thing to use: here \`${v}\`.`;
    return { tools: `The tool's identifier: the name the model puts in \`tools/call\` (\`${v}\`).`, resources: `The resource's short name (\`${v}\`).`, resourceTemplates: `The template's short name (\`${v}\`).`, prompts: `The prompt's name (\`${v}\`): what a user picks, often as a slash command.`, arguments: `The argument's name (\`${v}\`).`, serverInfo: `The server calls itself \`${v}\`.`, clientInfo: `The client calls itself \`${v}\`.` }[p] || 'A name.';
  },
  description: (v, a) => ({ tools: 'What the tool does and when to use it. The model reads it to choose between tools, so it is the most important text of a tool (and where a poisoned tool hides its instructions).', properties: 'What this parameter is for. The model reads it to fill the argument in.', arguments: 'What this prompt argument is for.', prompts: 'What this prompt does.' }[parentKey(a)] || (a.includes('properties') ? 'What this parameter is for. The model reads it to fill the argument in.' : 'A description.')),
  inputSchema: () => 'A JSON Schema for the arguments: the model reads it to build a call, and the server validates the call against it.',
  outputSchema: () => 'A JSON Schema for the result\'s `structuredContent`: the shape the tool promises.',
  properties: () => 'The fields of the object: one entry per parameter, each with its own schema.',
  required: (v, a) => (a.includes('inputSchema') || a.includes('outputSchema') || a.includes('properties') || v === '[' ? 'The names of the fields that must be present.' : v === 'true' ? 'This argument must be given.' : 'This argument is optional.'),
  type: (v, a) => {
    if (a.includes('mcpServers')) return `The transport: \`${v}\`. ${{ stdio: 'a local process the host starts, talking over stdin and stdout', http: 'a remote Streamable HTTP server', sse: 'the deprecated server-sent-events transport' }[v] || ''}`.trim();
    if (parentKey(a) === 'content' || parentKey(a) === 'contents') return `The kind of block: \`${v}\` ${{ text: '(plain text the model reads)', image: '(an image)', resource: '(an embedded resource)', resource_link: '(a link to a resource)' }[v] || ''}`.trim() + '.';
    return `The JSON type: ${v}${v === 'object' ? ' (a set of named fields)' : v === 'string' ? ' (text)' : v === 'integer' ? ' (a whole number)' : ''}.`;
  },
  minimum: v => `The smallest allowed value: ${v}. A call outside the range is rejected.`, maximum: v => `The largest allowed value: ${v}.`, default: v => `The value used when the argument is left out: ${v}.`, items: () => 'The schema of each entry of the list.', enum: () => 'The only values that are allowed.',
  annotations: () => 'Hints about how the tool behaves. They are untrusted: hosts use them to decide when to ask the user, nothing enforces them.',
  readOnlyHint: v => (v === 'true' ? '`true`: it only reads and changes nothing, so a host may run it without asking.' : '`false`: it may change something (the default).'),
  destructiveHint: v => (v === 'true' ? '`true`: it may delete or overwrite things, so a host should ask before running it. Only meaningful when it is not read-only.' : '`false`: it only adds or changes things non-destructively.'),
  idempotentHint: v => (v === 'true' ? '`true`: calling it again with the same arguments changes nothing more, so a retry is safe.' : '`false`: a repeat has an extra effect (the default).'),
  openWorldHint: v => (v === 'true' ? '`true`: it reaches outside systems (the web, third parties), so its results are untrusted data.' : '`false`: it works in a closed domain, such as the server\'s own data.'),
  resources: () => 'The concrete resources: read-only context the server offers by URI.',
  resourceTemplates: () => 'URI patterns with variables (RFC 6570). Fill in the variables, then read the resulting URI.',
  uri: () => 'The resource\'s address. The server chooses the scheme; the client passes it back to `resources/read`.',
  uriTemplate: () => 'A URI with `{variables}`: replace `{tag}` with a value (without the braces) to get a readable URI.',
  mimeType: v => `The content type: \`${v}\`.`, size: v => `The size in bytes (${v}).`,
  contents: () => 'What was read: each entry has the `uri`, a `mimeType` and the `text` (or a base64 `blob` for binary data).',
  text: (v, a) => (parentKey(a) === 'content' || a.includes('content') ? 'The text the model reads (or an embedded resource\'s text).' : 'The text.'),
  blob: () => 'The binary content, base64 encoded.',
  prompts: () => 'The prompt templates the server offers.',
  arguments: (v, a) => (parentKey(a) === 'params' ? 'The arguments for the tool, matching its `inputSchema`.' : 'The arguments the prompt takes.'),
  messages: () => 'The ready-made conversation messages the prompt produced.',
  role: v => `Who the message is from: \`${v}\`.`,
  resource: () => 'An embedded resource: its uri, type and content inline in the message.',
  inputRequests: () => 'The questions the server needs answered before it can continue (elicitation, sampling or roots). The client asks the user and retries the same call with `inputResponses`.',
  inputResponses: () => 'The answers to the earlier `inputRequests`, sent on the retry of the call.',
  requestState: () => 'An opaque token the server gave out: send it back unchanged with the retry, so the server can continue where it stopped without storing a session.',
  mode: v => `How the question is shown: \`${v}\` (${v === 'form' ? 'a small form with fields' : 'open a web page, for logins and payments'}).`,
  requestedSchema: () => 'The fields of the form: a flat object of strings, numbers, booleans or enums.',
  action: v => `What the user did: \`${v}\`. ${{ accept: 'They approved and filled the fields.', decline: 'They said no.', cancel: 'They closed the dialog without answering.' }[v] || ''}`.trim(),
  task: () => 'A handle for a long job: the server did not finish at once, so poll it with `tasks/get`.',
  taskId: v => `The task's id (\`${v}\`): the handle you pass to \`tasks/get\`.`,
  status: v => `The task's state: \`${v}\`. ${{ working: 'It is still running.', completed: 'It finished: the result is attached.', failed: 'It failed.', cancelled: 'It was cancelled.', input_required: 'It waits for the user.' }[v] || ''}`.trim(),
  statusMessage: () => 'A human-readable progress note.', pollInterval: v => `How long to wait between polls: ${v} ms. Do not poll faster.`,
  nextCursor: () => 'Pass this as `params.cursor` to get the next page of a long list.',
  // Inspector error envelope
  jsonRpcCode: v => `The JSON-RPC error code behind it: ${v}. ${CODE[v] || ''}`.trim(),
  // .mcp.json
  mcpServers: () => 'The servers of this project, by name. Claude Code writes this file for `--scope project`, so the whole team gets the same servers.',
  command: v => `The program that starts the server: \`${v}\`. It runs on every teammate's machine, so review changes to this file like code.`,
  args: () => 'The arguments passed to the command.',
  env: () => 'Environment variables given to the server process.',
  url: v => `The address of the remote server: ${v}.`,
  headers: () => 'HTTP headers sent with every request, often an API key. Prefer `${VAR}` references over literal secrets.',
};
const SECRET = /\/\/\w+:[^@\s]+@|(?:key|token|secret|password)/i;

// the key and value of one pretty-printed line
const kv = t => { const m = /^(\s*)"((?:[^"\\]|\\.)+)":\s*(.*?)(,?)\s*$/.exec(t); return m ? { indent: m[1].length, key: m[2], raw: m[3] } : null; };
const unq = s => s.replace(/^"(.*)"$/, '$1');
function ancestors(out, i) {
  const ind = l => /^(\s*)/.exec(l)[1].length; let cur = ind(out[i].text); const a = [];
  for (let j = i - 1; j >= 0 && cur > 0; j--) {
    const x = out[j].text; if (!x.trim() || ind(x) >= cur) continue;
    const m = /^\s*"((?:[^"\\]|\\.)+)":\s*[{[]$/.exec(x);
    if (m) a.unshift(m[1]); else if (/^\s*[{[]$/.test(x)) a.unshift('#'); else continue;
    cur = ind(x);
  }
  return a;
}

function jsonLine(ctx) {
  const t = ctx.out[ctx.i].text, s = t.trim(), a = ancestors(ctx.out, ctx.i);
  let m = kv(t);
  if (m) {
    const v = /^[{[]$/.test(m.raw) ? m.raw : unq(m.raw), f = KEY[m.key];
    if (f) { const r = f(v, a); if (r) return { title: m.key, body: r }; }
    if (parentKey(a) === 'properties' && /^\{$/.test(m.raw)) return { title: m.key, body: `A parameter named \`${m.key}\`: its schema follows (type, limits, a description for the model).` };
    if (a.includes('structuredContent')) return { title: m.key, body: `A field of the structured result: \`${m.key}\` = ${short(v)}. It matches the tool's \`outputSchema\`.` };
    if (a.includes('env')) return { title: m.key, body: `The environment variable \`${m.key}\` for the server process.` + (SECRET.test(m.key + ' ' + v) && !/^\$\{/.test(v) ? ' This value looks like a credential written in clear text: with `--scope project` it is committed to git. Use `${' + m.key + '}` so each person supplies their own.' : '') };
    if (parentKey(a) === 'mcpServers') return { title: m.key, body: `A server named \`${m.key}\`. Its settings follow: how to start or reach it.` };
    return null;
  }
  const item = /^"((?:[^"\\]|\\.)*)",?$|^-?[\d.]+,?$|^(?:true|false|null),?$/.exec(s);
  if (item) { const p = parentKey(a); return p ? { title: 'A list item', body: `One entry of the list \`${p}\`${p === 'args' ? ': an argument passed to the command' : p === 'required' ? ': a field that must be given' : ''}.` } : null; }
  if (/^[{[]$/.test(s) && !a.length) return { title: 'The start of the JSON', body: ctx.cmd.includes('inspector') ? 'The Inspector prints the result of the method (the `result` of the JSON-RPC response, without the envelope). Everything is indented so it is readable; `--format json` prints it compact.' : 'The start of the file\'s JSON object.' };
  if (/^[{[]$/.test(s)) { const p = parentKey(a); return p ? { title: 'A list item', body: `The start of one entry of \`${p}\`.` } : null; }
  if (/^[}\]],?$/.test(s)) {
    const ind = /^(\s*)/.exec(t)[1].length; let open = '';
    for (let j = ctx.i - 1; j >= 0; j--) { const x = ctx.out[j].text; if (x.trim() && /^(\s*)/.exec(x)[1].length === ind) { const k = /^\s*"((?:[^"\\]|\\.)+)":\s*[{[]$/.exec(x); open = k ? k[1] : ''; break; } }
    return { title: 'Block end', body: open ? `Closes the \`${open}\` ${s[0] === '}' ? 'object' : 'list'} opened above.` : `Closes the ${s[0] === '}' ? 'object' : 'list'} opened above${parentKey(a) ? ' (one entry of `' + parentKey(a) + '`)' : ''}.` };
  }
  return null;
}

// a compact JSON object: a JSON-RPC message, a result, or the Inspector's error line
function rpc(obj) {
  const rows = []; let body = '', title = 'JSON message';
  const ks = (o, only) => Object.keys(o).filter(k => !only || only.includes(k));
  const add = (o, anc) => { for (const k of ks(o)) { const f = KEY[k], v = o[k], vs = typeof v === 'string' ? v : JSON.stringify(v); rows.push([k, short(v), f ? f(vs, anc) : null]); } };
  if (obj.jsonrpc) {
    const has = k => Object.prototype.hasOwnProperty.call(obj, k);
    if (obj.method && !has('id')) { title = 'Notification'; body = `A notification: no \`id\`, so no reply will come. ${METHOD[obj.method] || ''}`; }
    else if (obj.method) { title = 'Request'; body = `A request with id ${obj.id}: the reply will carry the same id. ${METHOD[obj.method] || ''}`; }
    else if (has('error')) { title = 'Error response'; body = `The call failed at the protocol level. ${CODE[String(obj.error.code)] || obj.error.message || ''}`; }
    else { title = 'Response'; body = `The reply to request ${obj.id}.`; }
    add(obj, []);
    if (obj.params && typeof obj.params === 'object') for (const k of Object.keys(obj.params)) if (KEY[k]) rows.push(['params.' + k, short(obj.params[k]), KEY[k](String(typeof obj.params[k] === 'string' ? obj.params[k] : JSON.stringify(obj.params[k])), ['params'])]);
    if (obj.error) for (const k of Object.keys(obj.error)) rows.push(['error.' + k, short(obj.error[k]), KEY[k] ? KEY[k](String(typeof obj.error[k] === 'string' ? obj.error[k] : JSON.stringify(obj.error[k])), ['error']) : null]);
    if (obj.result && typeof obj.result === 'object') { body += ' ' + resultSentence(obj.result); for (const k of Object.keys(obj.result)) { const v = obj.result[k]; rows.push(['result.' + k, short(v), KEY[k] ? KEY[k](typeof v === 'string' ? v : JSON.stringify(v), ['result']) : null]); } }
  } else if (obj.error && typeof obj.error.code === 'string') {
    title = 'Inspector error'; const c = obj.error.code;
    body = { tool_is_error: 'The tool ran, but its result had `isError: true`. The Inspector prints that result, then this line, and exits with code 5 so scripts notice.', tool_not_found: 'The server has no tool of that name. The Inspector exits with code 5; underneath is the JSON-RPC error -32602 (invalid params).', server_exited: 'The Inspector could not talk to the server process: it did not start, or it wrote something that is not JSON-RPC to stdout (usually a stray `console.log`). A stdio server must log to stderr. Exit code 14.' }[c] || 'The Inspector failed; the code says how.';
    rows.push(['error.code', c, 'The Inspector\'s own error name.'], ['error.message', short(obj.error.message), 'What went wrong, in words.']);
    if (obj.error.jsonRpcCode !== undefined) rows.push(['error.jsonRpcCode', String(obj.error.jsonRpcCode), KEY.jsonRpcCode(String(obj.error.jsonRpcCode), [])]);
  } else { title = 'Result'; body = 'A result object: what the server returned for the call. ' + resultSentence(obj); add(obj, ['result']); }
  return { title, body: body.trim(), rows };
}
function resultSentence(r) {
  const p = [];
  if (r.resultType === 'input_required') p.push('Not done yet: the server needs input from the user first (see `inputRequests`), then the call is retried with the answers.');
  if (Array.isArray(r.tools)) p.push(`It lists ${r.tools.length} tool${r.tools.length === 1 ? '' : 's'}: ${r.tools.map(x => x.name).join(', ')}.`);
  if (r.isError === true) p.push('The tool ran and failed: `isError: true`, which is a normal result the model can read and retry, not a protocol error.');
  else if (Array.isArray(r.content) && r.content[0] && r.content[0].text !== undefined) p.push(`The model reads: "${short(r.content[0].text)}".`);
  if (r.supportedVersions) p.push('The server\'s identity: the protocol versions it speaks, its capabilities and its name (in `_meta`).');
  if (r.task) p.push('The server turned the call into a task: poll it with `tasks/get` until its status is completed.');
  if (r.ttlMs && !p.length) p.push('It may be cached for ' + when(r.ttlMs) + '.');
  return p.join(' ');
}

export default {
  id: 'mcp',
  cmd: /^(?:claude\s+mcp\b|npx\s+(?:-y\s+)?(?:@modelcontextprotocol\/inspector|mcp-inspector)\b|curl\b.*(?:\/mcp\b|MCP-Protocol-Version|Mcp-Method)|cat\s+\S*\.mcp\.json\b|cat\s+server\.js\b|grep\b.*server\.js\b)/,
  prompt: /^(?:stdin|host)›\s*$/,
  tables: [],
  explain(ctx) {
    const t = ctx.out[ctx.i].text, s = t.trim();
    // a JSON message after a prefix the lab adds: `stdout ← {…}`, `← {…}`, `→ tools/call (retry) {…}`, `data: {…}`
    const m = /^(?:stdout ← |← |→ \S+(?: \(retry\))? |data: )?(\{.*\})$/.exec(s);
    if (m && (m[0] !== s || !/^\{\s*$/.test(s))) { try { const o = JSON.parse(m[1]); if (o && typeof o === 'object') { const r = rpc(o); if (/^→/.test(s)) r.body = 'The client retries the same call, now with the user\'s answer in `inputResponses` and the server\'s `requestState` echoed back. ' + r.body; return r; } } catch { /* a pretty-printed line, or a partial one: below */ } }
    if (/^(?:← )?\{?\s*"(?:resultType|inputRequests|requestState)"/.test(s) || /^\s*"(?:inputRequests|requestState|confirm|message|requestedSchema)":/.test(t) || /^"?(?:confirm|message|requestedSchema)"?:/.test(s)) {
      const k = /"(\w+)":/.exec(s); if (k && KEY[k[1]]) return { title: k[1], body: KEY[k[1]](unq((/":\s*"?([^",}]*)/.exec(s) || [])[1] || ''), ['result']) };
    }
    if (/\b(?:--format json|inspector)\b|\.mcp\.json|\bserver\.js\b/.test(ctx.cmd) || /^\s*[[\]{}"]/.test(t)) { const r = jsonLine(ctx); if (r) return r; }
    return null;
  },
  lines: [
    // lab messages
    [/^\(no reply: a notification has no id, so the server must not answer\)$/, 'The message had no `id`, so it is a notification: JSON-RPC forbids answering it. Waiting for a reply here would hang a real client forever.'],
    [/^Now talking to (\S+) \(spec (\S+)\)\.$/, 'The lab switched your `send` lines to the server `$1`, which speaks MCP $2. A real client keeps one connection per server and does not carry state over.'],
    [/^Host shows a dialog: (.+)$/, 'What the host (the AI app) now shows the user: $1. The user\'s choice is sent back by retrying the call (`respond accept …` or `respond decline`).'],
    [/^Nothing is waiting for input\. Run "(.+)" first\.$/, 'There is no open question to answer: the earlier call was not left in `input_required`, or it was answered already. Run `$1` to get one.'],
    [/^\(The server made this a task: poll it with "(.+)"\.\)$/, 'The server did not finish the call: it started a task. Poll it with `$1` (the Tasks extension) until the status is completed.'],
    [/^\(no body: notifications get no reply\)$/, 'Over HTTP a notification is answered with 202 Accepted and an empty body: nothing to read.'],
    // Inspector
    [/^\[server stderr\] (.*)$/, 'What the server process wrote to stderr: $1. A stdio server logs there; stdout is reserved for protocol messages.'],
    [/^\(The exact wording varies by Inspector version\.\)$/, 'The Inspector\'s message text changes between releases; script on the exit code and the error `code`, not on the sentence.'],
    // curl against a Streamable HTTP endpoint
    [/^HTTP\/1\.1 200 OK$/, '200 OK: the server accepted the request; the body is the JSON-RPC response (or an SSE stream of messages).'],
    [/^HTTP\/1\.1 202 Accepted$/, '202 Accepted: the server took a notification (a message with no id). It sends no body, because nothing answers a notification.'],
    [/^HTTP\/1\.1 400 Bad Request$/, '400 Bad Request: the request is malformed. MCP sends it with a JSON-RPC error in the body, such as -32020 (a header is missing or does not match the body) or -32022 (unsupported protocol version).'],
    [/^HTTP\/1\.1 405 Method Not Allowed$/, '405: this endpoint accepts POST only. A browser-style GET does not work: the old GET stream was removed in 2026-07-28.'],
    [/^HTTP\/1\.1 406 Not Acceptable$/, '406: send `Accept: application/json, text/event-stream`: the server may answer in either form.'],
    [/^content-type: application\/json$/i, 'The reply is one plain JSON-RPC message.'],
    [/^content-type: text\/event-stream$/i, 'The reply is an SSE stream: several messages (progress notifications, then the final response) arrive over one response. Use `curl -N` so they print as they come.'],
    [/^content-type: text\/plain$/i, 'Plain text, not JSON-RPC: here an error page.'],
    [/^x-accel-buffering: no$/i, 'Tells a proxy such as nginx not to buffer the stream, so each SSE event reaches the client at once.'],
    [/^event: message$/, 'An SSE event of type `message`. The `data:` line after it carries one JSON-RPC message.'],
    [/^This MCP endpoint accepts POST only\./, 'The server\'s own 405 text: MCP over Streamable HTTP needs a POST for every message. The GET stream was removed in 2026-07-28; `subscriptions/listen` replaces it.'],
    [/^curl: \(7\) Failed to connect to .*Connection refused$/, 'Nothing is listening at that address: the server is not running or the port is wrong (exit code 7).'],
    // claude mcp
    [/^Added stdio MCP server (\S+) with command: (.+) to (\w+) config$/, 'Claude Code saved the server `$1`, started with `$2`, in the $3 scope (local = just you in this project).'],
    [/^Added http MCP server (\S+) with URL: (\S+) to (\w+) config$/, 'Claude Code saved the remote server `$1` at $2 in the $3 scope.'],
    [/^Added stdio MCP server (\S+) to (\w+) config$/, 'Claude Code saved the server `$1` in the $2 scope, from the JSON you gave.'],
    [/^File modified: (.+)$/, 'Where it was written: `$1`. A `.mcp.json` in the project is shared through git, so review it like code.'],
    [/^Removed MCP server "(.+)" from (\w+) config$/, 'The entry `$1` was deleted from the $2 scope. A secret that was in it stays in git history: rotate it.'],
    [/^Checking MCP server health\.\.\.$/, '`claude mcp list` starts each server (or calls it) to check that it connects. That takes a moment.'],
    [/^(\S+): (.+) - ✓ Connected$/, 'The server `$1` ($2) started and answered: it is healthy.'],
    [/^(\S+): (.+) - ✗ Failed to connect$/, 'The server `$1` ($2) could not be reached or crashed on start. Run its command by hand to see the error.'],
    [/^(\S+): (.+) - ! Needs authentication$/, 'The server `$1` ($2) wants a login (OAuth). Run `/mcp` inside a Claude Code session to sign in.'],
    [/^(\S+):$/, 'The details of the MCP server `$1`.'],
    [/^\s+Scope: (.+)$/, 'Where the server is configured: $1. `local` is private to you in this project, `project` is `.mcp.json` shared by the team, `user` is all your projects.'],
    [/^\s+Type: (\w+)$/, 'The transport: `$1` (stdio = a local process, http = a remote server).'],
    [/^\s+Command: (.+)$/, 'The program that starts the server.'],
    [/^\s+Args: (.+)$/, 'The arguments given to that command.'],
    [/^\s+Environment:$/, 'Environment variables given to the server process. `claude mcp get` prints them in clear text: mind screen shares and logs.'],
    [/^\s+(\w+)=(.+)$/, 'The environment variable `$1`, set to `$2` for the server. A `${VAR}` value is read from your shell when the server starts.'],
    [/^To remove this server, run: (.+)$/, 'The exact command to delete it, with the scope it needs.'],
    // server.js
    [/^import \{ McpServer \} from "@modelcontextprotocol\/sdk\/server\/mcp\.js";$/, 'Imports `McpServer`, the high-level class of the official TypeScript SDK that handles JSON-RPC, tools and schemas for you.'],
    [/^import \{ StdioServerTransport \} from "@modelcontextprotocol\/sdk\/server\/stdio\.js";$/, 'Imports the stdio transport: the server will read JSON-RPC lines on stdin and write replies on stdout.'],
    [/^import \{ z \} from "zod";$/, 'Imports zod, the schema library the SDK turns into the JSON Schema of each tool\'s inputs (and validates calls with).'],
    [/^const server = new McpServer\(\{ name: "(.+)", version: "(.+)" \}\);$/, 'Creates the server and gives it its identity: name `$1`, version `$2`, which clients see in `serverInfo`.'],
    [/^server\.registerTool\("(\w+)", \{$/, 'Registers a tool named `$1`: the name the model will call. Its description, input schema and handler follow.'],
    [/^\s+description: "(.+)",$/, 'The tool\'s description: the text the model reads to decide when to call it.'],
    [/^\s+inputSchema: \{ (.+) \}$/, 'The arguments as zod types ($1): they become the tool\'s JSON Schema, and a call with wrong types is rejected before your code runs.'],
    [/^\}, async \(\{ (.+) \}\) => \(\{ content: \[\{ type: "text", text: (.+) \}\], structuredContent: (.+) \}\)\);$/, 'The handler. It receives the validated arguments ($1) and returns `content` (the text block the model reads) and `structuredContent` (the same result as typed JSON).'],
    [/^await server\.connect\(new StdioServerTransport\(\)\);$/, 'Connects the server to stdio and starts serving: from here the process answers JSON-RPC on stdin/stdout.'],
    [/^console\.error\("(.+)"\);$/, 'A log line sent to stderr, which is where a stdio server must log: stdout carries only protocol messages.'],
    [/^(\d+):console\.log\("(.+)"\);$/, 'Line $1 of server.js prints "$2" to stdout. On a stdio server that corrupts the protocol: the client reads it as a malformed JSON-RPC message. Change it to `console.error`.'],
  ],
};
