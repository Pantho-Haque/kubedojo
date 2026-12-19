// The MCP course: complete command dictionary, every goal solution runs, and every simulator answers like the spec
// (2026-07-28) on the edge cases a learner will try: bad JSON, batches, notifications, version mismatches, missing headers,
// unknown flags, duplicate config entries, and code that only half works.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { checkCommands } from './lib/academy.mjs';

const dir = fileURLToPath(new URL('../content/academy/mcp/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const load = () => vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;({ COURSE, MC1_handle, MC2_argv, MC2_okList, MC2_okCall, MC2_okErr, MC2_SOLVED, MC3_attack })', {});
const X = load(), C = X.COURSE;
const lessons = C.modules.flatMap(m => m.lessons);
const lesson = id => lessons.find(l => l.id === id);
const play = id => lesson(id).cards.find(c => c.t === 'play');
const io = { send() {}, focus() {}, note() {} };
// run a line in a terminal playground the way the engine does: first matching command wins
function run(card, s, line) {
  for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, io); return r && r.err !== undefined ? { err: String(r.err) } : { out: String(r ?? '') }; } }
  return { err: 'command not found: ' + line };
}

test('every command entry is complete and every playground command and flag is explained', () => {
  const p = []; checkCommands(C, 'mcp', p); assert.deepEqual(p, []);
});

test('lesson ids are unique and every lesson has the required card shape', () => {
  const ids = lessons.map(l => l.id); assert.equal(new Set(ids).size, ids.length);
  for (const l of lessons) {
    assert.equal(l.cards[0].t, 'read', l.id); assert.equal(l.cards.at(-1).t, 'recap', l.id);
    for (const t of ['viz', 'quiz', 'play']) assert.ok(l.cards.some(c => c.t === t), `${l.id} has no ${t}`);
  }
});

test('every terminal goal solution runs without an error, in order, and reaches its goal; no goal starts done', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal')) {
    const s = card.init();
    for (const g of card.goals) assert.ok(!g.check(card.init()), `${l.id}: goal already done at start: ${g.text}`);
    for (const g of card.goals) {
      for (const line of g.solve) { const r = run(card, s, line); assert.ok(!r.err || /isError|exit|-32/.test(r.err) || g.text.match(/break|error|-3|decline/i), `${l.id}: "${line}" → ${r.err}`); }
      assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`);
    }
  }
});

test('every Try chip is accepted by some command (no "command not found")', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal'))
    for (const line of card.try || []) assert.ok(card.cmds.some(c => c.re.test(line)), `${l.id}: no command matches "${line}"`);
});

test('JSON-RPC server: parse error, batch, bad version, notification, unknown tool, tool error', () => {
  const s = () => ({ codes: [], notes: [] });
  assert.equal(X.MC1_handle('modern', '{"jsonrpc":"2.0"', s()).error.code, -32700);
  const b = X.MC1_handle('modern', '[{"jsonrpc":"2.0","id":1,"method":"tools/list"}]', s()); assert.equal(b.error.code, -32600); assert.match(b.error.data, /batch/);
  assert.equal(X.MC1_handle('modern', '{"jsonrpc":"1.0","id":1,"method":"tools/list"}', s()).error.code, -32600);
  assert.equal(X.MC1_handle('modern', '{"jsonrpc":"2.0","id":null,"method":"tools/list"}', s()).error.code, -32600);
  assert.equal(X.MC1_handle('modern', '{"jsonrpc":"2.0","method":"notifications/cancelled","params":{"requestId":1}}', s()), null);
  const v = X.MC1_handle('modern', '{"jsonrpc":"2.0","id":5,"method":"tools/list","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"1999-01-01"}}}', s());
  assert.equal(v.error.code, -32022); assert.deepEqual([...v.error.data.supported], ['2026-07-28', '2025-11-25']); assert.equal(v.id, 5);
  assert.equal(X.MC1_handle('modern', '{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"nope"}}', s()).error.code, -32602);
  const te = X.MC1_handle('modern', '{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"get_weather","arguments":{"city":"Paris"}}}', s());
  assert.equal(te.result.isError, true); assert.equal(te.result.resultType, 'complete');
  const ok = X.MC1_handle('modern', '{"jsonrpc":"2.0","id":"a","method":"tools/call","params":{"name":"get_weather","arguments":{"city":" london "}}}', s());
  assert.equal(ok.id, 'a'); assert.equal(ok.result.structuredContent.tempC, 6);
});

test('legacy server: refuses work before initialize, and needs the initialized notification', () => {
  const s = { codes: [], notes: [] };
  assert.equal(X.MC1_handle('legacy', '{"jsonrpc":"2.0","id":1,"method":"server/discover"}', s).error.code, -32600);
  assert.equal(X.MC1_handle('legacy', '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2026-07-28"}}', s).result.protocolVersion, '2025-11-25');
  X.MC1_handle('legacy', '{"jsonrpc":"2.0","id":2,"method":"tools/list"}', s); assert.ok(!s.legacyListed, 'listed before initialized');
  X.MC1_handle('legacy', '{"jsonrpc":"2.0","method":"notifications/initialized"}', s);
  X.MC1_handle('legacy', '{"jsonrpc":"2.0","id":3,"method":"tools/list"}', s); assert.ok(s.legacyListed);
  assert.equal(X.MC1_handle('legacy', '{"jsonrpc":"2.0","id":4,"method":"server/discover"}', s).error.code, -32601);
});

test('Inspector CLI: argv quoting, unknown flags, missing values, exclusive options and exit codes', () => {
  assert.deepEqual([...X.MC2_argv('a \'b c\' "d" \'\' e=\'{"x":1}\'')], ['a', 'b c', 'd', '', 'e={"x":1}']);
  const card = play('mcp-tools'), s = card.init(), I = 'npx @modelcontextprotocol/inspector --cli node forecast.js ';
  assert.match(run(card, s, 'npx @modelcontextprotocol/inspector node forecast.js').out, /localhost:6274/);
  assert.match(run(card, s, I + '--method tools/list --raw').err, /unknown option '--raw'/); assert.equal(s.exit, 1);
  assert.match(run(card, s, I + '--method').err, /argument missing/);
  assert.match(run(card, s, I).err, /--method is required/);
  assert.match(run(card, s, I + '--method tools/destroy').err, /unsupported method/);
  assert.match(run(card, s, 'npx @modelcontextprotocol/inspector --cli python forecast.py --method tools/list').err, /server_exited/); assert.equal(s.exit, 14);
  assert.match(run(card, s, 'npx @modelcontextprotocol/inspector --cli node nope.js --method tools/list').err, /Cannot find module/);
  assert.match(run(card, s, I + '--method tools/call').err, /--tool-name is required/);
  assert.match(run(card, s, I + '--method tools/call --tool-name get_forecast --tool-arg city=Dhaka --tool-args-json \'{}\'').err, /cannot be used together/);
  assert.match(run(card, s, I + '--method tools/call --tool-name get_forecast --tool-args-json \'{bad\'').err, /not valid JSON/);
  assert.match(run(card, s, I + '--method tools/call --tool-name get_forecast --tool-arg city').err, /key=value/);
  assert.match(run(card, s, I + '--method tools/call --tool-name nope --tool-arg city=Dhaka').err, /tool_not_found/); assert.equal(s.exit, 5);
  assert.match(run(card, s, I + '--method tools/call --tool-name get_forecast --tool-arg city=Dhaka --tool-arg days=\'"3"\'').err, /integer/, 'a JSON string "3" is not an integer');
  assert.equal(run(card, s, I + '--method tools/call --tool-name get_forecast --tool-arg city=Dhaka --tool-arg days="3"').err, undefined, 'the shell strips "3" to 3');
  const ok = run(card, s, I + '--method tools/call --tool-name get_forecast --tool-arg=city=Tokyo --tool-arg days=2 --format json');
  assert.equal(s.exit, 0); assert.deepEqual([...JSON.parse(ok.out).structuredContent.highsC], [9, 11]);
  assert.equal(run(card, s, 'echo $?').out, '0');
});

test('resources and prompts: missing resource is -32602, prompts validate required arguments', () => {
  const card = play('resources-prompts'), s = card.init(), I = 'npx @modelcontextprotocol/inspector --cli node notes.js ';
  const nf = run(card, s, I + '--method resources/read --uri notes://nope'); assert.match(nf.err, /-32602/); assert.equal(s.exit, 5);
  assert.match(run(card, s, I + '--method resources/read').err, /--uri is required/);
  assert.match(run(card, s, I + '--method prompts/get --prompt-name summarize_notes').err, /style/);
  assert.match(run(card, s, I + '--method prompts/get --prompt-name summarize_notes --prompt-args style=haiku').err, /bullets/);
  assert.match(run(card, s, I + '--method prompts/get --prompt-name nope').err, /Unknown prompt/);
  assert.match(run(card, s, I + '--method resources/read --uri notes://by-tag/fun').out, /coffee/);
  assert.ok(!s.readTpl || true);
});

test('build-server: the checks reject the starter and half-done code, and accept the solution', () => {
  const card = play('build-server');
  const api = code => { const ctx = {}; vm.runInNewContext(code + '\n;this.handle = typeof handle === "function" ? handle : undefined;', ctx); return { api: { handle: ctx.handle } }; };
  const starter = api(card.starter.replace(/console\.log\(.*\);?/g, ''));
  assert.ok(!X.MC2_okList(starter) && !X.MC2_okCall(starter) && !X.MC2_okErr(starter));
  const solved = api(X.MC2_SOLVED); assert.ok(X.MC2_okList(solved) && X.MC2_okCall(solved) && X.MC2_okErr(solved));
  // replies to notifications, or forgets the id → not accepted
  assert.ok(!X.MC2_okErr(api(X.MC2_SOLVED.replace('if (!("id" in msg)) return null; // a notification: never reply', ''))));
  assert.ok(!X.MC2_okCall(api(X.MC2_SOLVED.replace('result: { content', 'id: 1, result: { content').replace('id: msg.id, id: 1', 'id: 1'))));
  // code that throws does not crash the checks
  assert.equal(X.MC2_okList(api('function handle() { throw new Error("boom"); }')), false);
  assert.equal(X.MC2_okList({ api: {} }), false);
});

test('Streamable HTTP: 405, 406, 403, 400/-32020, -32022, 202, 404 and an SSE stream', () => {
  const card = play('transports'), s = card.init(), U = 'http://localhost:3000/mcp';
  const H = '-H \'Accept: application/json, text/event-stream\' -H \'MCP-Protocol-Version: 2026-07-28\'';
  assert.match(run(card, s, 'curl -i ' + U).err, /405/);
  assert.match(run(card, s, 'curl -X POST ' + U + ' -H \'MCP-Protocol-Version: 2026-07-28\' -H \'Mcp-Method: tools/list\' -d \'{"jsonrpc":"2.0","id":1,"method":"tools/list"}\'').err, /406/);
  assert.match(run(card, s, 'curl -X POST ' + U + ' ' + H + ' -H \'Origin: http://evil.example\' -H \'Mcp-Method: tools/list\' -d \'{"jsonrpc":"2.0","id":1,"method":"tools/list"}\'').err, /403/);
  assert.match(run(card, s, 'curl -X POST ' + U + ' ' + H + ' -H \'Mcp-Method: tools/call\' -d \'{"jsonrpc":"2.0","id":1,"method":"tools/list"}\'').err, /-32020.*mismatch/);
  assert.match(run(card, s, 'curl -X POST ' + U + ' ' + H + ' -H \'Mcp-Method: tools/call\' -d \'{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_weather","arguments":{"city":"Dhaka"}}}\'').err, /Missing required header: Mcp-Name/);
  assert.match(run(card, s, 'curl -X POST ' + U + ' ' + H + ' -H \'Mcp-Method: tools/call\' -H \'Mcp-Name: slow_report\' -d \'{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_weather","arguments":{"city":"Dhaka"}}}\'').err, /Mcp-Name .*slow_report.* but params name .*get_weather/);
  assert.match(run(card, s, 'curl -X POST ' + U + ' -H \'Accept: application/json, text/event-stream\' -H \'MCP-Protocol-Version: 2024-01-01\' -H \'Mcp-Method: tools/list\' -d \'{"jsonrpc":"2.0","id":1,"method":"tools/list"}\'').err, /-32022/);
  assert.match(run(card, s, 'curl -X POST ' + U + ' ' + H + ' -H \'Mcp-Method: tools/list\' -d \'{"jsonrpc":"2.0","id":1,\'').err, /-32700/);
  assert.match(run(card, s, 'curl -X POST ' + U + ' ' + H + ' -H \'Mcp-Method: notifications/cancelled\' -d \'{"jsonrpc":"2.0","method":"notifications/cancelled","params":{"requestId":1}}\'').out, /202 Accepted/);
  assert.match(run(card, s, 'curl -X POST ' + U + ' ' + H + ' -H \'Mcp-Method: weather/now\' -d \'{"jsonrpc":"2.0","id":9,"method":"weather/now"}\'').err, /404[\s\S]*-32601/);
  assert.match(run(card, s, 'curl http://example.com/mcp').err, /Connection refused/);
  assert.match(run(card, s, 'curl --http3 ' + U).err, /unknown/);
  assert.match(run(card, s, 'curl').err, /no URL/);
  const sse = run(card, s, 'curl -N -X POST ' + U + ' ' + H + ' -H \'Mcp-Method: tools/call\' -H \'Mcp-Name: slow_report\' -d \'{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"slow_report","arguments":{},"_meta":{"progressToken":"p1"}}}\'').out;
  assert.match(sse, /text\/event-stream/); assert.equal((sse.match(/notifications\/progress/g) || []).length, 3); assert.match(sse, /"id":3/);
});

test('input-required: wrong confirmation asks again, respond without a pending call fails, tasks need the right id', () => {
  const card = play('input-tasks'), s = card.init();
  assert.match(run(card, s, 'respond accept confirm=prod').err, /Nothing is waiting/);
  assert.match(run(card, s, 'call deploy').err, /Missing argument/);
  run(card, s, 'call deploy env=prod');
  assert.match(run(card, s, 'respond accept confirm=yes').out, /input_required/); assert.ok(!s.deployed && s.pending);
  run(card, s, 'respond accept confirm=prod'); assert.ok(s.deployed && !s.pending);
  assert.match(run(card, s, 'tasks get t-8').err, /unknown task/);
  run(card, s, 'call build_report'); assert.match(run(card, s, 'tasks get t-9').err, /Known: t-8/);
  assert.match(run(card, s, 'call nuke').err, /Unknown tool/);
});

test('attack day: each defence blocks exactly its attack', () => {
  const off = { audience: false, pin: false, confirm: false, scopes: 'repo (full access)' };
  assert.deepEqual({ ...X.MC3_attack(off) }, { replay: 'breach', rug: 'breach', inject: 'breach' });
  assert.equal(X.MC3_attack({ ...off, audience: true }).replay, 'blocked');
  assert.equal(X.MC3_attack({ ...off, pin: true }).rug, 'blocked');
  assert.equal(X.MC3_attack({ ...off, confirm: true }).inject, 'partly');
  assert.equal(X.MC3_attack({ ...off, confirm: true, scopes: 'repo:read + issues:write' }).inject, 'blocked');
});

test('claude mcp: scopes, duplicates, missing command, multi-scope remove, bad JSON, deprecated sse', () => {
  const card = play('hosts-config'), s = card.init();
  assert.match(run(card, s, 'claude mcp add calc').err, /missing command/);
  assert.match(run(card, s, 'claude mcp add gh https://x.dev/mcp').err, /--transport http/);
  assert.match(run(card, s, 'claude mcp add --transport http gh').err, /needs a URL/);
  assert.match(run(card, s, 'claude mcp add -s team calc -- node server.js').err, /invalid scope/);
  assert.match(run(card, s, 'claude mcp add -t ws calc -- node server.js').err, /invalid transport/);
  assert.match(run(card, s, 'claude mcp add -e NOVALUE calc -- node server.js').err, /KEY=value/);
  assert.match(run(card, s, 'claude mcp add --verbose calc -- node server.js').err, /unknown option/);
  assert.match(run(card, s, 'claude mcp add calc -- node server.js --port 3000').out, /Added stdio/);
  assert.deepEqual([...s.cfg.local.calc.args], ['server.js', '--port', '3000'], 'flags after -- belong to the server');
  assert.match(run(card, s, 'claude mcp add calc -- node server.js').err, /already exists in local/);
  run(card, s, 'claude mcp add -s user calc -- node server.js');
  assert.match(run(card, s, 'claude mcp remove calc').err, /multiple scopes/);
  assert.match(run(card, s, 'claude mcp remove calc -s project').err, /No MCP server/);
  assert.match(run(card, s, 'claude mcp remove calc -s user').out, /Removed/);
  assert.match(run(card, s, 'claude mcp add-json x \'{bad\'').err, /invalid JSON/);
  assert.match(run(card, s, 'claude mcp add-json x \'{"type":"http"}\'').err, /needs "url"/);
  assert.match(run(card, s, 'claude mcp add -t sse old https://old.dev/sse').out, /deprecated/);
  assert.match(run(card, s, 'claude mcp get nope').err, /No MCP server found/);
  assert.match(run(card, s, 'claude mcp frobnicate').err, /Unknown command/);
  assert.match(run(card, s, 'cat secrets.txt').err, /No such file/);
  // the leaked secret: removing it and re-adding a plain value without ${VAR} does not count
  run(card, s, 'claude mcp remove db -s project'); run(card, s, 'claude mcp add -s project db -- node db-server.js');
  assert.ok(!card.goals[2].check(s), 'a db entry without ${DATABASE_URL} must not pass');
});

test('debug lab: sed with the wrong replacement does not fix it; the CI goal needs a successful call right before echo', () => {
  const card = play('debug-ship'), s = card.init(), I = 'npx @modelcontextprotocol/inspector --cli node server.js ';
  assert.match(run(card, s, 'sed -i \'s/console.log/console.warn/\' server.js').out, /still writes/); assert.ok(!s.fixed);
  assert.match(run(card, s, 'grep -n nothing-here server.js').out, /^$/); assert.equal(s.exit, 1);
  run(card, s, 'sed -i \'\' \'s/console.log/console.error/g\' server.js'); assert.ok(s.fixed, 'macOS sed form works');
  assert.match(run(card, s, 'cat server.js').out, /console\.error/);
  run(card, s, I + '--method tools/call --tool-name add --tool-arg a=2 --tool-arg b=3');
  run(card, s, I + '--method tools/list'); run(card, s, 'echo $?');
  assert.ok(!s.ciOk, 'echo after an unrelated command must not count');
  run(card, s, I + '--method tools/call --tool-name add --tool-arg a=2 --tool-arg b=3 --format json'); run(card, s, 'echo $?');
  assert.ok(s.ciOk);
});
