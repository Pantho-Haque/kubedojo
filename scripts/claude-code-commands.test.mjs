// The Claude Code course: complete command dictionary, every goal solution runs, and every simulator behaves like
// Claude Code 2.1.348 on the edge cases a learner will try: rule precedence and compound commands, unknown and
// misused flags, variadic options that swallow the prompt, bad JSON, jq misuse, misplaced skills, wrong scopes.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { checkCommands } from './lib/academy.mjs';

const dir = fileURLToPath(new URL('../content/academy/claude-code/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const load = () => vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;({ COURSE, CC1_shell, CC1_argv, CC2_decide, CC2_HOOK_SOLVED, CC2_okRm, CC2_okEnv, CC2_okPass, CC4_parseP, CC4_claudeP, CC4_jq, CC4_pipes, CC4_run })', {});
const X = load(), C = X.COURSE;
const lessons = C.modules.flatMap(m => m.lessons);
const lesson = id => lessons.find(l => l.id === id);
const play = id => lesson(id).cards.find(c => c.t === 'play');
const io = { send() {}, focus() {}, note() {} };
function run(card, s, line) {
  for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, io); return r && r.err !== undefined ? { err: String(r.err) } : { out: String(r ?? '') }; } }
  return { err: 'command not found: ' + line };
}
const fresh = id => { const c = play(id); return { c, s: c.init() }; };
const term = (id, ...lines) => { const { c, s } = fresh(id); const outs = lines.map(l => run(c, s, l)); return { s, outs, last: outs.at(-1) }; };
// controls: objects set values then update; strings press buttons
function act(card, s, step) {
  if (typeof step === 'string') card.controls.find(k => k.id === step).run(s, io);
  else { Object.assign(s.v, step); if (card.update) card.update(s, io); }
}
// code: run the learner's code and expose the named functions, as the engine does
function runCode(card, code) {
  const out = [], ctx = { console: { log: (...a) => out.push(a.join(' ')) } };
  const s = { code, out, err: null, api: {} };
  try { vm.runInNewContext(code + '\n;' + card.expose.map(n => `this.__${n} = typeof ${n} === 'function' ? ${n} : undefined;`).join(''), ctx); for (const n of card.expose) s.api[n] = ctx['__' + n]; } catch (e) { s.err = String(e); }
  return s;
}

test('every command entry is complete and every playground command and flag is explained', () => {
  const p = []; checkCommands(C, 'claude-code', p); assert.deepEqual(p, []);
});

test('lesson ids are unique (also across every course) and every lesson has the required card shape', () => {
  const ids = lessons.map(l => l.id); assert.equal(new Set(ids).size, ids.length);
  const others = readFileSync(fileURLToPath(new URL('../src/academy/generated/index.json', import.meta.url)), 'utf8');
  const idx = JSON.parse(others), seen = new Map();
  for (const course of idx.courses || []) for (const l of course.lessons || []) if (course.slug !== 'claude-code' && course.id !== 'claude-code') seen.set(l.id || l.slug, course.slug || course.id);
  for (const id of ids) assert.ok(!seen.has(id), `lesson id ${id} clashes with ${seen.get(id)}`);
  for (const l of lessons) {
    assert.equal(l.cards[0].t, 'read', l.id); assert.equal(l.cards.at(-1).t, 'recap', l.id);
    for (const t of ['viz', 'quiz', 'play']) assert.ok(l.cards.some(c => c.t === t), `${l.id} has no ${t}`);
    assert.ok(l.cards.filter(c => c.t === 'quiz').length >= 2, `${l.id} needs two quizzes`);
    for (const q of l.cards.filter(c => c.t === 'quiz' && (!c.kind || c.kind === 'mcq')))
      for (let i = 0; i < q.options.length; i++) if (i !== q.answer) assert.ok(q.whyNot && q.whyNot[i], `${l.id}: wrong option ${i} has no whyNot`);
    assert.ok(l.cards.find(c => c.t === 'viz').predict, `${l.id}: viz has no predict`);
    assert.ok((l.cards.at(-1).cheat || []).length >= 3, `${l.id}: recap needs cheat rows`);
  }
});

test('every terminal goal solution runs, in order, and reaches its goal; no goal starts done', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal')) {
    for (const g of card.goals) assert.ok(!g.check(card.init()), `${l.id}: goal already done at start: ${g.text}`);
    const s = card.init();
    for (const g of card.goals) {
      for (const line of g.solve) { const r = run(card, s, line); assert.ok(!r.err, `${l.id}: "${line}" → ${r.err}`); assert.doesNotMatch(r.out, /undefined|NaN|\[object Object\]/, `${l.id}: "${line}"`); }
      assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`);
    }
  }
});

test('every controls goal is reached by its solve, in order; none starts done', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'controls')) {
    for (const g of card.goals) assert.ok(!g.check(card.init()), `${l.id}: goal already done: ${g.text}`);
    const s = card.init();
    for (const g of card.goals) { for (const st of g.solve) act(card, s, st); assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`); }
    for (const [k, v] of card.readout(s)) { assert.equal(typeof k, 'string'); assert.doesNotMatch(String(v), /undefined|NaN/, `${l.id} readout ${k}`); }
    assert.ok(card.view(s).nodes, `${l.id}: view`);
  }
});

test('hook code play: the solution passes, the starter, half-done, exit-1 and throwing code fail', () => {
  const card = play('cc-hooks');
  const ok = runCode(card, X.CC2_HOOK_SOLVED); for (const g of card.goals) assert.ok(g.check(ok), 'solution: ' + g.text);
  const starter = runCode(card, card.starter); for (const g of card.goals) assert.ok(!g.check(starter), 'starter passes: ' + g.text);
  assert.match(starter.out.join('\n'), /"exit":0/);
  const half = runCode(card, 'function hook(i) { return /rm -rf/.test((i.tool_input||{}).command||"") ? { exit: 2, stderr: "no" } : { exit: 0 }; }');
  assert.ok(X.CC2_okRm(half)); assert.ok(!X.CC2_okEnv(half)); assert.ok(X.CC2_okPass(half));
  const exit1 = runCode(card, X.CC2_HOOK_SOLVED.replace(/exit: 2/g, 'exit: 1')); assert.ok(!X.CC2_okRm(exit1), 'exit 1 must not count as blocking');
  const silent = runCode(card, X.CC2_HOOK_SOLVED.replace(/stderr: "[^"]*"/g, 'stderr: ""')); assert.ok(!X.CC2_okRm(silent), 'a block needs a reason');
  const greedy = runCode(card, 'function hook(i) { return { exit: 2, stderr: "no" }; }'); assert.ok(X.CC2_okRm(greedy)); assert.ok(!X.CC2_okPass(greedy), 'blocking everything must fail');
  const crash = runCode(card, 'function hook(i) { return i.tool_input.command.includes("rm -rf") ? { exit: 2, stderr: "x" } : { exit: 0 }; }'); assert.ok(!X.CC2_okPass(crash), 'crashing on Edit input must fail');
  const broken = runCode(card, 'function hook(i) {'); assert.ok(broken.err); for (const g of card.goals) assert.ok(!g.check(broken));
});

test('every Try chip is accepted by some command (no "command not found")', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal'))
    for (const line of card.try || []) { assert.ok(card.cmds.some(c => c.re.test(line)), `${l.id}: no command matches "${line}"`); const s = card.init(); const r = run(card, s, line); assert.doesNotMatch(r.err || r.out, /command not found|undefined|NaN/, `${l.id}: "${line}"`); }
});

test('permission rules: deny → ask → allow, compound commands, wildcards, wrappers and paths', () => {
  const P = (allow = [], ask = [], deny = []) => ({ allow, ask, deny }), d = (p, c) => X.CC2_decide(p, c).decision;
  assert.equal(d(P(['Bash(git push *)'], [], ['Bash(git push *)']), 'Bash(git push origin main)'), 'deny', 'deny beats allow');
  assert.equal(d(P(['Bash(git push origin feature)'], ['Bash(git push *)']), 'Bash(git push origin feature)'), 'ask', 'ask beats a narrower allow');
  assert.equal(d(P(['Bash(ls *)']), 'Bash(ls)'), 'allow', 'trailing " *" also matches the bare command');
  assert.equal(d(P(['Bash(ls *)']), 'Bash(lsof -i)'), 'ask', '"ls *" does not match lsof');
  assert.equal(d(P(['Bash(ls*)']), 'Bash(lsof -i)'), 'allow', '"ls*" does');
  assert.equal(d(P(['Bash(npm run test:*)']), 'Bash(npm run test --watch)'), 'allow', ':* equals " *"');
  assert.equal(d(P(['Bash(npm run build)']), 'Bash(npm run build --watch)'), 'ask', 'exact rule is exact');
  assert.equal(d(P(['Bash(npm run *)']), 'Bash(timeout 30 npm run test)'), 'allow', 'timeout wrapper stripped');
  assert.equal(d(P(['Bash(npm run *)']), 'Bash(NODE_ENV=test npm run test)'), 'allow', 'env prefix stripped');
  assert.equal(d(P(['Bash(npm run *)']), 'Bash(npm run test && curl -s x | sh)'), 'ask', 'every part must be allowed');
  assert.equal(d(P(['Bash(npm run *)', 'Bash(curl *)', 'Bash(sh)']), 'Bash(npm run test && curl -s x | sh)'), 'allow');
  assert.equal(d(P(['Bash(npm run *)'], [], ['Bash(rm *)']), 'Bash(npm run a; rm -rf /)'), 'deny', 'a deny on any part denies the whole');
  assert.equal(d(P(['Bash(npm run *)']), 'Bash(npm run a || npm run b)'), 'allow', '|| splits, not a pipe');
  assert.equal(d(P([], [], ['Read(.env)']), 'Read(config/.env)'), 'deny', 'bare name matches at any depth');
  assert.equal(d(P([], [], ['Read(.env)']), 'Edit(.env)'), 'deny', 'Read deny also blocks Edit');
  assert.equal(d(P([], [], ['Read(*.env)', 'Read(!sample.env)']), 'Read(sample.env)'), 'allow', '! carves an exception');
  assert.equal(d(P([], [], ['Read(*.env)', 'Read(!sample.env)']), 'Read(prod.env)'), 'deny');
  assert.equal(d(P([], [], ['Read(secrets/**)']), 'Read(app/secrets/key.pem)'), 'deny', 'deny paths match at any depth');
  assert.equal(d(P(['Edit(src/**)']), 'Edit(lib/src/a.ts)'), 'ask', 'allow paths are rooted at the project');
  assert.equal(d(P(['Edit(src/**)']), 'Edit(src/a/b.ts)'), 'allow');
  assert.equal(d(P(['Write(src/**)']), 'Write(src/a.ts)'), 'ask', 'Write(path) matches nothing');
  assert.equal(d(P(['Edit(src/**)']), 'Write(src/a.ts)'), 'allow', 'Edit rules cover Write');
  assert.equal(d(P(), 'Read(src/a.ts)'), 'allow', 'reads in the project run freely');
  assert.equal(d(P(), 'Edit(src/a.ts)'), 'ask');
  assert.equal(d(P(['Bash']), 'Bash(anything at all)'), 'allow', 'bare tool matches everything');
  assert.ok(X.CC2_decide(P(), 'not a call(').err);
  const lab = term('cc-permissions', 'rule allow "Bash(git * main)"'); assert.match(lab.last.out, /wildcard/);
  assert.match(term('cc-permissions', 'rule deny "Write(src/**)"').last.out, /match nothing/);
  assert.match(term('cc-permissions', 'rule allow "Bash"').last.out, /every shell command/);
  assert.match(term('cc-permissions', 'rule allow "Bash(git status)"').last.err, /already/);
  assert.match(term('cc-permissions', 'rule allow "(oops"').last.err, /Not a rule/);
  assert.match(term('cc-permissions', 'cat secrets.txt').last.err, /No such file/);
});

test('claude -p: flags, errors and output shape', () => {
  const s = () => ({ runs: 0 }), P = (line, stdin = '') => X.CC4_claudeP(X.CC1_argv(line), stdin, s());
  assert.match(P('-p "hi" --max-tokens 10').err, /unknown option '--max-tokens'/);
  assert.match(P('-p "hi" --output-format yaml').err, /Allowed choices are text, json, stream-json/);
  assert.match(P('-p "hi" --output-format stream-json').err, /requires --verbose/);
  assert.equal(P('-p "hi" --output-format stream-json --verbose').out.split('\n').length, 3);
  assert.match(P('-p "hi" --json-schema \'{bad\'').err, /not valid JSON/);
  assert.match(P('-p').err, /Input must be provided/);
  assert.ok(!P('-p', 'log text').err, 'stdin alone is enough');
  assert.match(P('-p --bg "x"').err, /--bg cannot be used with --print/);
  assert.match(P('"x"').err, /print mode/);
  assert.match(P('-p "x" --max-budget-usd -1').err, /positive/);
  assert.match(P('-p "x" --permission-mode yolo').err, /invalid/);
  assert.match(P('-p "x" --model').err, /argument missing/);
  assert.match(P('-p "x" "y"').err, /too many arguments/);
  const swallowed = X.CC4_parseP(X.CC1_argv('-p --allowedTools Read "fix it"'));
  assert.equal(swallowed.prompt, null, 'a variadic flag swallows the prompt'); assert.deepEqual([...swallowed.allowed], ['Read', 'fix it']);
  assert.deepEqual([...X.CC4_parseP(X.CC1_argv('-p "x" --allowedTools=Read,Edit')).allowed], ['Read', 'Edit']);
  const j = P('-p "summarize" --output-format json').json;
  for (const k of ['result', 'session_id', 'total_cost_usd', 'is_error', 'permission_denials']) assert.ok(k in j, k);
  assert.equal(j.is_error, false); assert.equal(j.structured_output, undefined);
  const denied = P('-p "fix the lint errors" --output-format json').json;
  assert.equal(denied.permission_denials.length, 2); assert.equal(denied.is_error, false, 'denials are not errors');
  assert.equal(P('-p "fix the lint errors" --allowedTools "Edit" "Bash(npm run lint)" --output-format json').json.permission_denials.length, 0);
  assert.equal(P('-p "fix the lint errors" --permission-mode acceptEdits --allowedTools "Bash(npm run *)" --output-format json').json.permission_denials.length, 0);
  const typed = P('-p "triage" --output-format json --json-schema \'{"type":"object","properties":{"severity":{"type":"string"},"n":{"type":"number"}}}\'').json;
  assert.deepEqual({ ...typed.structured_output }, { severity: 'high', n: 1 });
});

test('pipes, jq and exit codes', () => {
  assert.deepEqual([...X.CC4_pipes('a "x | y" | b \'c|d\' | e')], ['a "x | y"', 'b \'c|d\'', 'e']);
  assert.deepEqual([...X.CC4_pipes('a || b')], ['a || b']);
  assert.equal(X.CC4_jq(['-r', '.a'], '{"a":"hi"}').out, 'hi');
  assert.equal(X.CC4_jq(['.a'], '{"a":"hi"}').out, '"hi"');
  assert.equal(X.CC4_jq(['.a.b[1]'], '{"a":{"b":[1,2]}}').out, '2');
  assert.equal(X.CC4_jq(['.a | length'], '{"a":[1,2,3]}').out, '3');
  assert.equal(X.CC4_jq(['-e', '.missing'], '{}').exit, 1);
  assert.equal(X.CC4_jq(['.missing'], '{}').exit, 0);
  assert.match(X.CC4_jq(['.a'], 'not json').err, /parse error/);
  assert.match(X.CC4_jq(['.a.b'], '{"a":"str"}').err, /Cannot index/);
  assert.match(X.CC4_jq(['map(.x)'], '{}').err, /this lab supports/);
  assert.match(X.CC4_jq(['-z', '.'], '{}').err, /Unknown option/);
  const lab = term('cc-headless', 'claude -p "hi" --max-tokens 10', 'echo $?'); assert.equal(lab.last.out, '1');
  const ok = term('cc-headless', 'claude -p "hi"', 'echo $?'); assert.equal(ok.last.out, '0');
  const textJq = term('cc-headless', 'claude -p "hi" | jq .result'); assert.match(textJq.last.err, /parse error/, 'text output is not JSON');
  assert.match(term('cc-headless', 'cat nope.log | claude -p "x"').last.err, /No such file/);
  const ex = term('cc-headless', 'claude -p "x" --output-format json | jq -e \'.structured_output\'', 'echo $?'); assert.equal(ex.last.out, '1', 'jq -e on a missing field fails CI');
  assert.match(term('cc-headless', 'cat build.log | claude -p "explain the error"').last.out, /STRIPE_KEY/);
});

test('session labs: context, memory and shell edge cases', () => {
  let r = term('cc-context', '/clear', '/compact'); assert.match(r.last.err, /Not much to compact/);
  r = term('cc-context', '/compact'); assert.match(r.last.out, /general summary/); assert.ok(!r.s.focus);
  r = term('cc-context', 'explain @nope.js'); assert.match(r.last.err, /No file matches/);
  r = term('cc-context', 'read @build.log'); assert.ok(r.s.autoCompacted, 'overflow auto-compacts'); assert.match(r.last.out, /auto-compacted/);
  r = term('cc-context', '/clear oauth-migration', '/usage'); assert.match(r.outs[0].out, /oauth-migration/); assert.match(r.last.out, /\$0\.00/);
  r = term('cc-context', 'explain @src/billing.js'); assert.ok(!r.s.mentioned, 'mention before /clear does not count');
  r = term('cc-memory', '/init', '/init'); assert.match(r.last.out, /suggests improvements/);
  r = term('cc-memory', '/memory'); assert.doesNotMatch(r.last.out, /Project/);
  r = term('cc-memory', '/init', '!echo "port 5433" >> CLAUDE.md', '/memory'); assert.match(r.last.out, /everyone/);
  r = term('cc-memory', '/init', '!echo "@docs/nope.md" >> CLAUDE.md', '/memory'); assert.match(r.last.out, /not found, skipped/); assert.ok(!r.s.sawImport);
  const sh = { fs: { 'a.txt': 'one\n' } };
  X.CC1_shell('!echo "two" >> a.txt', sh); assert.equal(sh.fs['a.txt'], 'one\ntwo\n');
  X.CC1_shell('!echo "new" > a.txt', sh); assert.equal(sh.fs['a.txt'], 'new\n');
  assert.match(X.CC1_shell('!wc a.txt', sh).err, /wc -l/);
  assert.equal(X.CC1_shell('!wc -l a.txt', sh).trim(), '1 a.txt');
  assert.match(X.CC1_shell('!cat b.txt', sh).err, /No such file/);
  assert.match(X.CC1_shell('!mv a.txt nowhere/a.txt', sh).err, /No such file/);
  assert.match(X.CC1_shell('!echo hi > missing/dir/x.txt', sh).err, /no such file/);
  assert.match(X.CC1_shell('!rm -rf /', sh).err, /command not found/);
  assert.equal(X.CC1_shell('!echo hello world', sh), 'hello world');
});

test('skills, plugins and background sessions: edge cases', () => {
  let r = term('cc-skills', '/deploy staging'); assert.match(r.last.err, /not loaded: a skill is a folder/);
  r = term('cc-skills', '/release'); assert.match(r.last.out, /No arguments given/); assert.ok(!r.s.released);
  r = term('cc-skills', '/release 1.4.0'); assert.match(r.last.out, /Release version 1\.4\.0/); assert.doesNotMatch(r.last.out, /\$ARGUMENTS/); assert.match(r.last.out, /Add gift cards/);
  r = term('cc-skills', '/explain-errors TypeError at x'); assert.match(r.last.out, /ARGUMENTS: TypeError at x/, 'arguments appended when no placeholder');
  r = term('cc-skills', '/nope'); assert.match(r.last.err, /Unknown command/);
  r = term('cc-skills', '!mv .claude/skills/deploy.md .claude/skills/deploy/SKILL.md'); assert.match(r.last.err, /No such file/, 'mv needs the folder first');
  r = term('cc-plugins', 'claude plugin install pr-review@acme-tools'); assert.match(r.last.err, /not found in any added marketplace/);
  r = term('cc-plugins', 'claude plugin marketplace add nobody/nothing'); assert.match(r.last.err, /no .claude-plugin\/marketplace.json/);
  r = term('cc-plugins', 'claude plugin marketplace add acme/claude-plugins', 'claude plugin marketplace add acme/claude-plugins'); assert.match(r.last.err, /already added/);
  r = term('cc-plugins', 'claude plugin marketplace add acme/claude-plugins', 'claude plugin install pr-review -s team'); assert.match(r.last.err, /invalid scope/);
  r = term('cc-plugins', 'claude plugin marketplace add acme/claude-plugins', 'claude plugin install pr-review --force'); assert.match(r.last.err, /unknown option/);
  r = term('cc-plugins', 'claude plugin marketplace add acme/claude-plugins', 'claude plugin install pr-review', 'claude plugin install pr-review'); assert.match(r.last.err, /already installed/);
  r = term('cc-plugins', 'claude plugin marketplace add acme/claude-plugins', 'claude plugin install pr-review', 'cat .claude/settings.json'); assert.ok(!r.s.cattedEnabled, 'user scope is not in project settings');
  r = term('cc-plugins', 'claude plugin marketplace add acme/claude-plugins', 'claude plugin install db-kit -s project', 'claude plugin disable db-kit', 'claude plugin list'); assert.match(r.last.out, /disabled/);
  r = term('cc-plugins', 'claude --plugin-dir'); assert.match(r.last.err, /argument missing/);
  r = term('cc-plugins', 'claude plugin frobnicate'); assert.match(r.last.err, /Unknown command/);
  r = term('cc-parallel', 'claude --tmux'); assert.match(r.last.err, /requires --worktree/);
  r = term('cc-parallel', 'claude --bg'); assert.match(r.last.err, /needs a task/);
  r = term('cc-parallel', 'claude logs zzz'); assert.match(r.last.err, /No background session/);
  r = term('cc-parallel', 'claude --bg "x"', 'claude stop a1b2c3', 'claude stop a1b2c3'); assert.match(r.last.err, /already stopped/);
  r = term('cc-parallel', 'claude --bg "x"', 'claude stop a1b2c3', 'claude agents --json'); assert.doesNotMatch(r.last.out, /a1b2c3/);
  r = term('cc-parallel', 'claude --bg "x"', 'claude stop a1b2c3', 'claude agents --json --all'); assert.match(r.last.out, /stopped/);
  r = term('cc-parallel', 'claude agents --yaml'); assert.match(r.last.err, /unknown option/);
  r = term('cc-parallel', 'claude agents'); assert.match(r.last.out, /agent view/);
  r = term('cc-parallel', 'claude -w auth', 'claude -w auth'); assert.match(r.last.out, /reuses the worktree/); assert.equal(r.s.wts.length, 1);
  r = term('cc-parallel', 'claude -w'); assert.match(r.last.out, /swift-otter/);
  r = term('cc-parallel', 'claude -c'); assert.match(r.last.out, /most recent conversation/); assert.ok(!r.last.err);
});
