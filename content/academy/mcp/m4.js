// Module 4: in the real world. Configure hosts; debug, test and ship. Every top-level name starts with MC4_.

/* ---------- Lesson 10: configure a host (Claude Code) ---------- */
const MC4_SECRET = 'postgres://app:s3cret@db.internal:5432/shop';
const MC4_where = sc => sc === 'project' ? '.mcp.json' : '~/.claude.json' + (sc === 'local' ? ' [project: ~/shop]' : '');
const MC4_find = (s, name) => ['local', 'project', 'user'].filter(sc => s.cfg[sc][name]);
const MC4_desc = e => e.type === 'http' || e.type === 'sse' ? e.url + ' (' + e.type.toUpperCase() + ')' : [e.command].concat(e.args || []).join(' ');
function MC4_claude(m, s) {
  const a = MC2_argv(m[0]).slice(2), sub = a.shift();
  const opt = { scope: 'local', transport: 'stdio', env: {}, headers: {} }, pos = [];
  let cmd = null;
  for (let i = 0; i < a.length; i++) {
    const t = a[i];
    if (t === '--') { cmd = a.slice(i + 1); break; }
    if (t === '-s' || t === '--scope') opt.scope = a[++i];
    else if (t === '-t' || t === '--transport') opt.transport = a[++i];
    else if (t === '-e' || t === '--env') { const kv = a[++i] || '', k = kv.indexOf('='); if (k < 1) return { err: 'error: invalid environment variable "' + kv + '". Use KEY=value' }; opt.env[kv.slice(0, k)] = kv.slice(k + 1); }
    else if (t === '-H' || t === '--header') { const h = a[++i] || '', k = h.indexOf(':'); if (k < 1) return { err: 'error: invalid header "' + h + '". Use "Name: value"' }; opt.headers[h.slice(0, k).trim()] = h.slice(k + 1).trim(); }
    else if (/^-/.test(t)) return { err: 'error: unknown option \'' + t + '\'' };
    else pos.push(t);
  }
  if (!['local', 'project', 'user'].includes(opt.scope)) return { err: 'error: invalid scope "' + opt.scope + '". Use local, project or user' };
  if (sub === 'list') {
    s.listed = true; if (s.cfg.local.calc) s.listedCalc = true;
    const rows = [];
    for (const sc of ['local', 'project', 'user']) for (const [n, e] of Object.entries(s.cfg[sc])) rows.push(n + ': ' + MC4_desc(e) + ' - ' + (e.type === 'http' && !s.authed[n] ? '! Needs authentication' : '✓ Connected'));
    return 'Checking MCP server health...\n\n' + (rows.join('\n') || 'No MCP servers configured. Use `claude mcp add` to add a server.');
  }
  if (sub === 'get') {
    const n = pos[0]; if (!n) return { err: 'error: missing required argument \'name\'' };
    const sc = MC4_find(s, n)[0]; if (!sc) return { err: 'No MCP server found with name: ' + n };
    const e = s.cfg[sc][n];
    return n + ':\n  Scope: ' + sc[0].toUpperCase() + sc.slice(1) + (sc === 'project' ? ' config (shared via .mcp.json)' : sc === 'user' ? ' config (all your projects)' : ' config (private to you in this project)') + '\n  Type: ' + e.type + '\n' + (e.url ? '  URL: ' + e.url + '\n' : '  Command: ' + e.command + '\n  Args: ' + (e.args || []).join(' ') + '\n') + (e.env && Object.keys(e.env).length ? '  Environment:\n' + Object.entries(e.env).map(([k, v]) => '    ' + k + '=' + v).join('\n') + '\n' : '') + '\nTo remove this server, run: claude mcp remove "' + n + '" -s ' + sc;
  }
  if (sub === 'remove') {
    const n = pos[0]; if (!n) return { err: 'error: missing required argument \'name\'' };
    const scopes = MC4_find(s, n);
    const explicit = a.includes('-s') || a.includes('--scope');
    if (!scopes.length || (explicit && !scopes.includes(opt.scope))) return { err: 'No MCP server found with name: "' + n + '"' + (explicit ? ' in ' + opt.scope + ' config' : '') };
    if (!explicit && scopes.length > 1) return { err: 'MCP server "' + n + '" exists in multiple scopes: ' + scopes.join(', ') + '. Use -s to pick one.' };
    const sc = explicit ? opt.scope : scopes[0];
    delete s.cfg[sc][n];
    return 'Removed MCP server "' + n + '" from ' + sc + ' config\nFile modified: ' + MC4_where(sc);
  }
  if (sub === 'add-json') {
    const n = pos[0], raw = pos[1];
    if (!n || raw === undefined) return { err: 'error: usage: claude mcp add-json <name> \'<json>\' [-s scope]' };
    let e; try { e = JSON.parse(raw); } catch (x) { return { err: 'error: invalid JSON: ' + x.message }; }
    if (!e.type) e.type = e.url ? 'http' : 'stdio';
    if (e.type === 'stdio' && !e.command) return { err: 'error: a stdio server needs "command"' };
    if ((e.type === 'http' || e.type === 'sse') && !e.url) return { err: 'error: an http server needs "url"' };
    if (s.cfg[opt.scope][n]) return { err: 'MCP server ' + n + ' already exists in ' + opt.scope + ' config' };
    s.cfg[opt.scope][n] = e;
    return 'Added ' + e.type + ' MCP server ' + n + ' to ' + opt.scope + ' config\nFile modified: ' + MC4_where(opt.scope);
  }
  if (sub === 'add') {
    const n = pos[0]; if (!n) return { err: 'error: missing required argument \'name\'' };
    if (!['stdio', 'http', 'sse'].includes(opt.transport)) return { err: 'error: invalid transport "' + opt.transport + '". Use stdio, http or sse' };
    if (s.cfg[opt.scope][n]) return { err: 'MCP server ' + n + ' already exists in ' + opt.scope + ' config' };
    let e;
    if (opt.transport === 'stdio') {
      if (!cmd || !cmd.length) return { err: 'error: missing command. For a stdio server put it after --, e.g. claude mcp add calc -- node server.js' + (pos[1] && /^https?:/.test(pos[1]) ? '\n(That looks like a URL: add --transport http.)' : '') };
      e = { type: 'stdio', command: cmd[0], args: cmd.slice(1), env: opt.env };
    } else {
      const url = pos[1]; if (!url || !/^https?:\/\//.test(url)) return { err: 'error: an ' + opt.transport + ' server needs a URL: claude mcp add --transport ' + opt.transport + ' <name> <url>' };
      e = { type: opt.transport, url };
      if (Object.keys(opt.headers).length) e.headers = opt.headers;
    }
    s.cfg[opt.scope][n] = e;
    return 'Added ' + e.type + ' MCP server ' + n + (e.url ? ' with URL: ' + e.url : ' with command: ' + MC4_desc(e)) + ' to ' + opt.scope + ' config\nFile modified: ' + MC4_where(opt.scope) + (opt.transport === 'sse' ? '\nWarning: the SSE transport is deprecated. Use --transport http if the server supports it.' : '');
  }
  return { err: 'Unknown command "claude mcp ' + (sub || '') + '". Try: add, add-json, list, get, remove' };
}
const MC4_cat = (m, s) => {
  const f = m[1];
  if (f !== '.mcp.json') return { err: 'cat: ' + f + ': No such file or directory (this lab has .mcp.json)' };
  s.catted = true; if (s.cfg.project.github) s.cattedGithub = true;
  if (!Object.keys(s.cfg.project).length) return '{\n  "mcpServers": {}\n}';
  return JSON.stringify({ mcpServers: s.cfg.project }, null, 2);
};
const MC4_GH = 'claude mcp add --transport http --scope project github https://api.githubcopilot.com/mcp/';
const MC4_DBJSON = 'claude mcp add-json db \'{"type":"stdio","command":"node","args":["db-server.js"],"env":{"DATABASE_URL":"${DATABASE_URL}"}}\' -s project';
const MC4_host = {
  id: 'hosts-config', title: 'Configure a host: Claude Code and .mcp.json', mins: 11, needs: 'auth-security',
  goal: 'add stdio and HTTP servers at the right scope, share them through .mcp.json, and keep secrets out of git.',
  cards: [
    { t: 'read', h: 'Your server works. Now give it to your team.',
      body: 'Every [[host]] has a config that says which servers to start or reach. In Claude Code you manage it with `claude mcp`.\n\nThe [[scope]] decides where the entry lives. **local** (the default): only you, only this project. **project**: written to [[.mcp.json]] in the repo root, so everyone who clones it gets the server (Claude Code asks each person to approve it). **user**: you, in every project.\n\nA stdio server is a command after `--`. An HTTP server is a URL with `--transport http`. Sign-in for OAuth servers happens in a session, with `/mcp`.',
      points: ['`claude mcp add calc -- node server.js`: stdio, local scope', '`claude mcp add --transport http github <url>`: remote', '`-s project` → .mcp.json · `-s user` → all your projects', '`-e KEY=value` env vars · `-H "Name: value"` HTTP headers'] },
    { t: 'viz', h: 'Where each scope is saved', body: 'You add three servers in the repo `~/shop`.',
      nodes: {
        you: { x: 100, y: 190, label: 'claude mcp add', w: 160, kind: 'a' },
        loc: { x: 450, y: 60, label: '~/.claude.json', w: 180, sub: 'local: you + ~/shop', kind: 'n', state: 'off' },
        prj: { x: 450, y: 190, label: '.mcp.json', w: 180, sub: 'project: in git', kind: 'd', state: 'off' },
        usr: { x: 450, y: 320, label: '~/.claude.json', w: 180, sub: 'user: all projects', kind: 'n', state: 'off' },
        team: { x: 700, y: 190, label: 'Teammates', w: 130, kind: 'c', state: 'off' }
      },
      edges: [['you', 'loc', { dash: true }], ['you', 'prj', { dash: true }], ['you', 'usr', { dash: true }]],
      steps: [
        { cap: '`claude mcp add calc -- node server.js`. No scope given, so local: private to you, in this project only.', do: [['set', 'loc', { state: 'ok', sub: 'calc' }], ['send', 'you', 'loc', 'calc']] },
        { cap: '`-s project` writes [[.mcp.json]] in the repo. Commit it and the team gets the server.', do: [['set', 'prj', { state: 'ok', sub: 'github' }], ['send', 'you', 'prj', 'github'], ['link', 'prj', 'team', 'git pull'], ['set', 'team', { state: 'ok' }]] },
        { cap: 'Each teammate approves project servers the first time, because .mcp.json can start any command.', do: [['note', 'team', 'approve github?']] },
        { cap: '`-s user` keeps a personal favourite, such as a notes server, in every project you open.', do: [['set', 'usr', { state: 'ok', sub: 'notes' }], ['send', 'you', 'usr', 'notes']] },
        { cap: 'Same name in two scopes? Local wins over project, project over user.', do: [['var', 'precedence', 'local > project > user']] }
      ],
      predict: { at: 2, q: 'A teammate pulls the repo with a new .mcp.json. What happens on their next start?', options: ['Claude Code asks them to approve the project server first', 'The server starts at once, silently', 'Nothing: project servers must be re-added by hand', 'Their user-scope servers are deleted'], answer: 0, why: 'A project file can launch commands on their machine, so each person must approve it once. That is your defence against a poisoned .mcp.json in a pull request.' } },
    { t: 'quiz', q: 'Your Postgres server needs a password. The team shares the server through .mcp.json. Where does the password go?',
      options: ['In each person\'s environment, referenced as ${DATABASE_URL} in .mcp.json', 'Straight into .mcp.json, it is a private repo', 'In the tool description', 'In the server\'s instructions'], answer: 0,
      why: 'Claude Code expands `${VAR}` (and `${VAR:-default}`) in .mcp.json. The file holds the reference; each machine holds the secret.',
      whyNot: { 1: 'Private repos leak: forks, laptops, CI logs. And everyone gets the same credential.', 2: 'The model would read it.', 3: 'Instructions go to the model too.' } },
    { t: 'cmds', list: ['claude mcp add', 'claude mcp add-json', 'claude mcp list', 'claude mcp get', 'claude mcp remove', 'cat', '/mcp'] },
    { t: 'play', kind: 'terminal', h: 'Try it: set up the shop repo',
      body: 'You are in `~/shop`. Someone already committed a `db` server with a password in .mcp.json. Add your servers, then clean that up.',
      size: [800, 260], prompt: '~/shop $',
      welcome: 'Claude Code project ~/shop. .mcp.json is tracked by git.',
      init: () => ({ cfg: { local: {}, project: { db: { type: 'stdio', command: 'node', args: ['db-server.js'], env: { DATABASE_URL: MC4_SECRET } } }, user: {} }, authed: {}, listed: false, listedCalc: false, catted: false, cattedGithub: false }),
      cmds: [
        { re: /^claude\s+mcp(\s+[\s\S]*)?$/i, help: 'claude mcp add|add-json|list|get|remove …', desc: 'manage Claude Code\'s MCP servers', run: MC4_claude },
        { re: /^cat\s+(\S+)$/i, help: 'cat .mcp.json', desc: 'print a file', run: MC4_cat }
      ],
      try: ['cat .mcp.json', 'claude mcp add calc -- node server.js', 'claude mcp list', MC4_GH, 'claude mcp get db', 'claude mcp remove db -s project', MC4_DBJSON],
      view: s => {
        const n = sc => Object.keys(s.cfg[sc]), leak = JSON.stringify(s.cfg.project).includes('s3cret');
        return {
          nodes: {
            loc: { x: 140, y: 80, label: 'local', w: 170, sub: n('local').join(', ') || 'empty', kind: 'n', state: n('local').length ? 'ok' : 'off' },
            prj: { x: 400, y: 80, label: '.mcp.json', w: 190, sub: n('project').join(', ') || 'empty', kind: 'd', state: leak ? 'bad' : n('project').length ? 'ok' : 'off' },
            usr: { x: 660, y: 80, label: 'user', w: 170, sub: n('user').join(', ') || 'empty', kind: 'n', state: n('user').length ? 'ok' : 'off' },
            git: { x: 400, y: 220, label: 'git repo', w: 170, sub: leak ? 'password committed!' : 'no secrets', kind: 'c', state: leak ? 'bad' : 'ok' }
          },
          edges: [['prj', 'git', { label: 'committed', tone: leak ? 'bad' : 'ok' }]]
        };
      },
      goals: [
        { text: 'Add the local stdio server `calc` (node server.js) and check it with `claude mcp list`', check: s => !!s.cfg.local.calc && s.listedCalc, solve: ['claude mcp add calc -- node server.js', 'claude mcp list'] },
        { text: 'Share GitHub\'s remote server with the team (project scope) and look at .mcp.json', check: s => !!s.cfg.project.github && s.cfg.project.github.type === 'http' && s.cattedGithub, solve: [MC4_GH, 'cat .mcp.json'] },
        { text: 'Get the password out of .mcp.json but keep a shared `db` server, using ${DATABASE_URL}', check: s => !JSON.stringify(s.cfg.project).includes('s3cret') && !!s.cfg.project.db && /\$\{DATABASE_URL(:-[^}]*)?\}/.test(JSON.stringify(s.cfg.project.db)), solve: ['claude mcp remove db -s project', MC4_DBJSON] }
      ],
      hints: ['Everything after `--` is the server command.', '`--transport http --scope project`, then the name, then the URL.', 'Remove the project entry, then re-add it with `add-json` and `"${DATABASE_URL}"`. Single quotes stop your shell from expanding it now.'],
      done: 'Also rotate that leaked password: it is still in git history. Removing a secret from the file does not un-leak it.' },
    { t: 'read', h: 'The same idea in other hosts',
      body: 'Most hosts use the same `mcpServers` shape. Claude Desktop reads `claude_desktop_config.json`; VS Code reads `.vscode/mcp.json` (under a `servers` key); Cursor reads `.cursor/mcp.json`. The fields are the same: `command`, `args`, `env` for stdio; `type`/`url`/`headers` for HTTP.\n\nPin versions of servers you run with `npx` or `uvx` (`some-server@1.4.2`), so an update cannot change your tools under you.',
      code: '{\n  "mcpServers": {\n    "github": { "type": "http", "url": "https://api.githubcopilot.com/mcp/" },\n    "db": {\n      "type": "stdio",\n      "command": "node",\n      "args": ["db-server.js"],\n      "env": { "DATABASE_URL": "${DATABASE_URL}" }\n    },\n    "fs": { "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem@2026.1.14", "./docs"] }\n  }\n}', lang: '.mcp.json' },
    { t: 'quiz', kind: 'fill', q: 'Complete the command that adds a stdio server named `calc`, run with `node server.js`, for **all** your projects: `claude mcp add -s ___ calc -- node server.js`', answer: ['user'], placeholder: 'scope', why: 'User scope is saved in ~/.claude.json and applies to every project. Local is this project only; project is the shared .mcp.json.' },
    { t: 'recap', points: ['`claude mcp add <name> -- <command>` for stdio; `--transport http <name> <url>` for remote.', '[[scope|Scopes]]: local (default, private) · project ([[.mcp.json]], shared, approved per person) · user (everywhere).', 'Keep secrets out of .mcp.json with `${VAR}` expansion.', 'Sign in to OAuth servers with `/mcp`; pin server versions.'],
      cheat: [['claude mcp add calc -- node server.js', 'add a stdio server'], ['claude mcp add --transport http -s project github <url>', 'share a remote server'], ['claude mcp list · get <name> · remove <name> -s <scope>', 'inspect and remove'], ['"env": {"KEY": "${KEY}"}', 'reference, not secret']] }
  ]
};

/* ---------- Lesson 11: debug, test and ship ---------- */
const MC4_FILE = fixed => '1  import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";\n2  import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";\n3  import { z } from "zod";\n4\n5  const server = new McpServer({ name: "calc", version: "1.0.0" });\n6  server.registerTool("add", {\n7    description: "Add two numbers",\n8    inputSchema: { a: z.number(), b: z.number() }\n9  }, async ({ a, b }) => ({ content: [{ type: "text", text: String(a + b) }], structuredContent: { sum: a + b } }));\n10\n11 await server.connect(new StdioServerTransport());\n12 ' + (fixed ? 'console.error' : 'console.log') + '("calc ready on stdio");';
const MC4_calcSrv = {
  info: { name: 'calc', version: '1.0.0' }, caps: { tools: {} }, instructions: '',
  broken: s => s.fixed ? null : { exit: 14, text: MC1_j({ error: { code: 'server_exited', message: 'Invalid JSON-RPC message on server stdout: "calc ready on stdio" (SyntaxError: Unexpected token \'c\')' } }) + '\n[server stderr] (empty)\n(The exact wording varies by Inspector version.)' },
  tools: [{ def: { name: 'add', description: 'Add two numbers', inputSchema: { type: 'object', properties: { a: { type: 'number' }, b: { type: 'number' } }, required: ['a', 'b'] }, outputSchema: { type: 'object', properties: { sum: { type: 'number' } }, required: ['sum'] } },
    run(a, s) { if (typeof a.a !== 'number' || typeof a.b !== 'number') return { isError: true, content: [{ type: 'text', text: 'Input validation error: a and b must be numbers' }] }; if (a.a === 2 && a.b === 3) s.added5 = true; return { content: [{ type: 'text', text: String(a.a + a.b) }], structuredContent: { sum: a.a + a.b } }; } }]
};
const MC4_ins = MC2_inspect({ 'server.js': MC4_calcSrv });
const MC4_DBG_LIST = MC2_INS + 'node server.js --method tools/list';
const MC4_DBG_CI = MC2_INS + 'node server.js --method tools/call --tool-name add --tool-arg a=2 --tool-arg b=3 --format json';
const MC4_SED = 'sed -i \'s/console.log/console.error/\' server.js';
const MC4_ship = {
  id: 'debug-ship', title: 'Debug, test and ship a server', mins: 12, needs: 'hosts-config',
  goal: 'find and fix the classic stdio bug, smoke-test a server in CI with exit codes, and run it in production.',
  cards: [
    { t: 'read', h: '"It works when I run it, but Claude says it failed to connect"',
      body: 'The most common MCP bug is one line: a `console.log` (or Python `print`) in a stdio server. It writes to stdout, the protocol channel, and the client chokes on text that is not JSON-RPC.\n\nDebug in this order. **1.** Run the server under the [[Inspector]], away from any host. **2.** Read the server\'s [[stderr]] and the host\'s MCP logs. **3.** Only then look at host config: paths, env vars, scope.\n\nThe Inspector CLI gives scripts exit codes: 0 ok, 1 usage, 3 auth, 4 unreachable, 5 tool error or unknown tool, 14 stdio server did not come up.',
      points: ['Claude Code: `claude --debug` and `/mcp` show server status and errors', 'Claude Desktop: logs in `~/Library/Logs/Claude/mcp*.log` (macOS)', 'Python: `print(..., file=sys.stderr)` or the logging module'] },
    { t: 'viz', h: 'A production remote server', body: 'From one laptop server to a service many hosts use.',
      nodes: {
        h: { x: 90, y: 190, label: 'Hosts', w: 110, sub: 'Claude, IDEs', kind: 'a' },
        gw: { x: 290, y: 190, label: 'Gateway', w: 130, sub: 'auth, limits', kind: 'b' },
        s1: { x: 510, y: 100, label: 'mcp #1', w: 110, kind: 'd' },
        s2: { x: 510, y: 280, label: 'mcp #2', w: 110, kind: 'd' },
        db: { x: 710, y: 190, label: 'State', w: 110, shape: 'db', sub: 'Postgres', kind: 'n' }
      },
      edges: [['h', 'gw'], ['gw', 's1'], ['gw', 's2'], ['s1', 'db', { dash: true }], ['s2', 'db', { dash: true }]],
      steps: [
        { cap: 'A [[gateway]] checks tokens and rate limits, routing on the `Mcp-Method` and `Mcp-Name` headers.', do: [['send', 'h', 'gw', 'POST /mcp'], ['set', 'gw', { state: 'ok' }]] },
        { cap: 'Requests are stateless, so plain round-robin works. Scale by adding instances.', do: [['send', 'gw', 's1', 'req 1'], ['send', 'gw', 's2', 'req 2'], ['set', 's1', { state: 'ok' }], ['set', 's2', { state: 'ok' }]] },
        { cap: 'Anything that must survive between calls (carts, jobs, tasks) lives in a shared store, keyed by a handle the tool returns.', do: [['send', 's1', 'db', 'cart c-91'], ['send', 's2', 'db', 'cart c-91']] },
        { cap: '`tools/list` returns [[ttlMs]] and `cacheScope`, so hosts reuse it instead of asking every turn. Keep its order deterministic.', do: [['var', 'ttlMs', 300000], ['var', 'cacheScope', 'public']] },
        { cap: 'Too many calls: answer HTTP 429 with Retry-After. The Inspector CLI exits 11 on it, so CI notices.', do: [['send', 'gw', 'h', '429', 'warn'], ['note', 'gw', 'Retry-After: 2']] },
        { cap: 'Trace every call: clients can pass `traceparent` in `_meta` (OpenTelemetry), so one trace spans host, gateway and server.', do: [['var', 'traceparent', '00-4bf9…-01']] }
      ],
      predict: { at: 2, q: 'A cart is created on mcp #1. The next call lands on mcp #2. How does #2 find the cart?', options: ['The tool returned a cart id; #2 loads it from the shared store', 'From the MCP session', 'Sticky sessions send it back to #1', 'It cannot: carts need stdio'], answer: 0, why: 'There are no protocol sessions in 2026-07-28. State lives in your store, and the model passes the handle back as a normal tool argument.' } },
    { t: 'quiz', q: 'A Python stdio server works when you run it by hand but hosts cannot connect. First thing to check?',
      options: ['Any print() going to stdout', 'The OAuth scopes', 'The HTTP Origin header', 'The ttlMs value'], answer: 0,
      why: 'Over stdio, stdout is the protocol. One stray print breaks the stream. Send logs to stderr.',
      whyNot: { 1: 'stdio servers do not use OAuth.', 2: 'No HTTP is involved in stdio.', 3: 'Caching hints do not stop a connection.' } },
    { t: 'cmds', list: ['mcp-inspector', 'grep', 'sed', 'cat', 'echo'] },
    { t: 'play', kind: 'terminal', h: 'Try it: fix the server, then guard it in CI',
      body: '`server.js` connects in your editor\'s terminal but every host fails. Reproduce, find, fix, then write the smoke test CI will run.',
      size: [800, 260], prompt: '~/calc $',
      welcome: '~/calc: server.js (TypeScript SDK, built). Claude Code says: "calc: ✗ Failed to connect".',
      init: () => ({ log: [], exit: undefined, fixed: false, sawBroken: false, grepped: false, listedTools: false, added5: false, ciOk: false, echoed: [] }),
      cmds: [
        { re: MC2_insRe, help: 'npx @modelcontextprotocol/inspector --cli node server.js --method <method> …', desc: 'run the MCP Inspector against server.js', run(m, s, io) { const r = MC4_ins(m, s, io); if (s.exit === 14) s.sawBroken = true; return r; } },
        { re: /^cat\s+(\S+)$/i, help: 'cat server.js', desc: 'print the file', run: (m, s) => m[1] === 'server.js' ? MC4_FILE(s.fixed).replace(/^\d+\s{1,2}/gm, '') : { err: 'cat: ' + m[1] + ': No such file or directory' } },
        { re: /^grep\s+(-n\s+)?(['"]?)([^'"]+)\2\s+(\S+)$/i, help: 'grep -n <pattern> server.js', desc: 'find lines', run(m, s) { if (m[4] !== 'server.js') return { err: 'grep: ' + m[4] + ': No such file or directory' }; const lines = MC4_FILE(s.fixed).split('\n').map(l => { const k = /^(\d+)\s{1,2}(.*)$/.exec(l); return k ? [k[1], k[2]] : null; }).filter(x => x && x[1].includes(m[3])); if (!lines.length) { s.exit = 1; return ''; } s.exit = 0; if (m[3] === 'console.log' || m[3] === 'console') s.grepped = true; return lines.map(([n, t]) => (m[1] ? n + ':' : '') + t).join('\n'); } },
        { re: /^sed\s+-i\s+(?:''\s+)?(['"])s\/([^/]+)\/([^/]*)\/g?\1\s+(\S+)$/i, help: 'sed -i \'s/old/new/\' server.js', desc: 'replace text in a file', run(m, s) { if (m[4] !== 'server.js') return { err: 'sed: ' + m[4] + ': No such file or directory' }; if (/^console\\?\.log$/.test(m[2]) && /^console\\?\.error$/.test(m[3])) { s.fixed = true; s.exit = 0; return ''; } s.exit = 0; return '(no change that helps: line 12 still writes to stdout)'; } },
        { re: /^echo\s+(\$\?|.*)$/i, help: 'echo $?', desc: 'print the last exit code', run(m, s) { if (m[1] === '$?') { s.echoed.push(s.exit); if (s.added5 && s.exit === 0 && s.log[s.log.length - 1] === 'tools/call') s.ciOk = true; return String(s.exit); } return m[1].replace(/^["']|["']$/g, ''); } }
      ],
      try: [MC4_DBG_LIST, 'grep -n console.log server.js', 'cat server.js', MC4_SED, MC4_DBG_CI, 'echo $?'],
      view: s => ({
        nodes: {
          ins: { x: 120, y: 90, label: 'Inspector', w: 140, sub: 'exit ' + (s.exit === undefined ? '–' : s.exit), kind: 'a', state: s.exit === 0 ? 'ok' : s.exit ? 'warn' : undefined },
          srv: { x: 430, y: 90, label: 'server.js', w: 150, sub: s.fixed ? 'logs → stderr' : 'line 12 → stdout', kind: 'd', state: s.fixed ? 'ok' : s.sawBroken ? 'bad' : undefined },
          out: { x: 700, y: 50, label: 'stdout', w: 120, sub: 'JSON-RPC only', kind: 'c', state: s.fixed ? 'ok' : 'warn' },
          err: { x: 700, y: 150, label: 'stderr', w: 120, sub: s.fixed ? '"calc ready"' : 'empty', kind: 'n', state: s.fixed ? 'ok' : 'off' },
          ci: { x: 430, y: 220, label: 'CI smoke test', w: 170, sub: s.ciOk ? 'passes (exit 0)' : 'not written', kind: 'e', state: s.ciOk ? 'ok' : 'off' }
        },
        edges: [['ins', 'srv', { bi: true, label: 'stdio' }], ['srv', 'out'], ['srv', 'err', { dash: true }], ['ci', 'ins', { dash: true }]]
      }),
      goals: [
        { text: 'Reproduce the failure with the Inspector, then find the stray `console.log` with grep', check: s => s.sawBroken && s.grepped, solve: [MC4_DBG_LIST, 'grep -n console.log server.js'] },
        { text: 'Send the log to stderr with sed, then list the tools successfully', check: s => s.fixed && s.listedTools, solve: [MC4_SED, MC4_DBG_LIST] },
        { text: 'CI smoke test: call add(2, 3) as JSON and confirm exit code 0', check: s => s.ciOk, solve: [MC4_DBG_CI, 'echo $?'] }
      ],
      hints: ['Run the first Try chip: exit 14 means the server never came up cleanly.', 'Change `console.log` to `console.error` on line 12. On macOS sed needs `-i \'\'`.', 'Add `--format json`, then `echo $?`. In CI, a non-zero exit fails the job.'],
      done: 'In CI: `… --method tools/call --tool-name add --tool-arg a=2 --tool-arg b=3 --format json | jq -e \'.structuredContent.sum == 5\'`. Two checks in one line: exit code and the answer.' },
    { t: 'read', h: 'Ship checklist',
      body: '**Before release:** Inspector smoke tests in CI; descriptions reviewed like UI copy; schemas tight; destructive tools annotated; no stdout logging.\n\n**Remote:** OAuth with audience checks; Origin checks; 429 limits; state in a store, not memory; [[ttlMs]] on lists; OpenTelemetry traces.\n\n**Distribution:** semantic versions; publish metadata to the MCP [[registry]] (a `server.json` and the `mcp-publisher` CLI); tell users to pin versions. Changing a tool\'s name or schema is a breaking change for every agent prompt that uses it.',
      points: ['Exit 5 in CI = a tool errored or vanished', 'Exit 3 = auth broke; exit 4 = server unreachable', 'Exit 11 = rate limited (429)'] },
    { t: 'quiz', kind: 'multi', q: 'Which belong in a remote MCP server\'s production setup?',
      options: ['Shared state store keyed by handles in tool arguments', 'Sticky sessions keyed by Mcp-Session-Id', 'Rate limiting that returns 429 with Retry-After', 'OpenTelemetry traces linked through _meta traceparent'], answer: [0, 2, 3],
      why: 'Stateless instances plus a shared store scale. Limits and traces keep it healthy.',
      whyNot: { 1: '`Mcp-Session-Id` was removed in 2026-07-28. Clients on the current spec do not send it.' } },
    { t: 'recap', points: ['Stdio servers never write to stdout except protocol messages.', 'Debug with the [[Inspector]] first, then logs, then host config.', 'CI smoke tests: Inspector `--cli` exit codes, plus jq on `--format json` output.', 'Production: stateless instances, shared state, auth, limits, [[ttlMs]], traces, pinned versions.'],
      cheat: [['… --cli node server.js --method tools/list', 'does it start and list?'], ['grep -n console.log server.js', 'find stdout logging'], ['sed -i \'s/console.log/console.error/\' server.js', 'send logs to stderr'], ['… --format json | jq -e …; echo $?', 'CI check']] }
  ]
};

const MC4 = { title: 'Real-world MCP', desc: 'Stage 4. Configure Claude Code and other hosts without leaking secrets; then debug, smoke-test and ship a server.', lessons: [MC4_host, MC4_ship] };
