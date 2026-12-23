// Module 4: automate it. Headless runs with claude -p; worktrees, background sessions and CI. Every top-level name starts with CC4_.

/* ---------- shared: split a shell line on unquoted pipes ---------- */
function CC4_pipes(line) {
  const out = []; let cur = '', q = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === q) q = null; cur += ch; continue; }
    if (ch === '"' || ch === '\'') { q = ch; cur += ch; continue; }
    if (ch === '|' && line[i + 1] !== '|' && line[i - 1] !== '|') { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/* ---------- a tiny jq: paths like .a.b, .a[0], "| length", -r and -e ---------- */
function CC4_jq(args, input) {
  let raw = false, exitOnFalse = false, filter = null;
  for (const a of args) { if (a === '-r' || a === '--raw-output') raw = true; else if (a === '-e' || a === '--exit-status') exitOnFalse = true; else if (/^-/.test(a)) return { err: 'jq: Unknown option: ' + a, exit: 2 }; else if (filter === null) filter = a; }
  if (filter === null) return { err: 'Usage: jq [OPTIONS] FILTER (this lab supports .path, .a[0], | length, -r, -e)', exit: 2 };
  let v; try { v = JSON.parse(input); } catch (e) { return { err: 'jq: parse error: Invalid numeric literal at line 1, column ' + (Math.min(String(input).length, 5) || 1), exit: 5 }; }
  const [path, pipe] = filter.split('|').map(x => x.trim());
  if (!/^\.(?:[A-Za-z_]\w*(?:\[\d+\])?(?:\.[A-Za-z_]\w*(?:\[\d+\])?)*)?$/.test(path) || (pipe && pipe !== 'length')) return { err: 'jq: error: this lab supports filters like .result, .a.b, .a[0] and ".x | length"', exit: 3 };
  for (const part of path.slice(1).split('.').filter(Boolean)) {
    const k = /^(\w+)(?:\[(\d+)\])?$/.exec(part);
    if (v !== null && typeof v !== 'object') return { err: 'jq: error (at <stdin>:1): Cannot index ' + typeof v + ' with "' + k[1] + '"', exit: 5 };
    v = v == null ? null : v[k[1]]; if (v === undefined) v = null;
    if (k[2] !== undefined) v = Array.isArray(v) ? (v[+k[2]] === undefined ? null : v[+k[2]]) : null;
  }
  if (pipe === 'length') v = v == null ? 0 : typeof v === 'string' || Array.isArray(v) ? v.length : Object.keys(v).length;
  const text = raw && typeof v === 'string' ? v : JSON.stringify(v, null, 2);
  return { out: text, exit: exitOnFalse && (v === null || v === false) ? 1 : 0, value: v };
}

/* ---------- Lesson 10: headless mode, simulated claude -p (flags from claude --help 2.1.348) ---------- */
const CC4_VALUE = ['--output-format', '--input-format', '--json-schema', '--permission-mode', '--max-budget-usd', '--max-turns', '--model', '--fallback-model', '--append-system-prompt', '--system-prompt', '--mcp-config', '-r', '--resume', '--session-id', '--effort', '--settings', '--agent', '--agents', '-n', '--name', '--debug-file'];
const CC4_MULTI = ['--allowedTools', '--allowed-tools', '--disallowedTools', '--disallowed-tools', '--tools', '--add-dir'];
const CC4_BOOL = ['-p', '--print', '--verbose', '--bare', '--include-partial-messages', '--no-session-persistence', '-c', '--continue', '--strict-mcp-config', '--fork-session', '--include-hook-events', '--bg', '--background'];
const CC4_SID = '3f1c9a2e-7b4d-4e8a-9c61-0d2f5b8e1a47';
function CC4_parseP(argv) {
  const o = { allowed: [], disallowed: [] }; let prompt = null;
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i], eq = /^(--[\w-]+)=(.*)$/.exec(t), f = eq ? eq[1] : t;
    if (CC4_BOOL.includes(f)) { o[f.replace(/^-+/, '')] = true; continue; }
    if (CC4_VALUE.includes(f)) { const val = eq ? eq[2] : argv[++i]; if (val === undefined) return { err: 'error: option \'' + f + ' <value>\' argument missing' }; o[f.replace(/^-+/, '')] = val; continue; }
    if (CC4_MULTI.includes(f)) { const key = /allowed/i.test(f) && !/disallowed/i.test(f) ? 'allowed' : /disallowed/i.test(f) ? 'disallowed' : f.replace(/^-+/, ''); const list = eq ? [eq[2]] : []; while (!eq && i + 1 < argv.length && !/^-/.test(argv[i + 1])) list.push(argv[++i]); o[key] = (o[key] || []).concat(list.flatMap(x => x.split(/,\s*/))); continue; }
    if (/^-/.test(t)) return { err: 'error: unknown option \'' + f + '\'' };
    if (prompt === null) prompt = t; else return { err: 'error: too many arguments. Quote the prompt: claude -p "your prompt"' };
  }
  o.prompt = prompt; return o;
}
function CC4_claudeP(argv, stdin, s) {
  const o = CC4_parseP(argv); if (o.err) return { err: o.err, exit: 1 };
  if (!(o.p || o.print)) return { err: '(This lab runs claude in print mode only: add -p.)', exit: 1 };
  if (o.bg || o.background) return { err: 'Error: --bg cannot be used with --print', exit: 1 };
  const fmt = o['output-format'] || 'text';
  if (!['text', 'json', 'stream-json'].includes(fmt)) return { err: 'error: option \'--output-format <format>\' argument \'' + fmt + '\' is invalid. Allowed choices are text, json, stream-json.', exit: 1 };
  if (fmt === 'stream-json' && !o.verbose) return { err: 'Error: When using --print, --output-format=stream-json requires --verbose', exit: 1 };
  if (o['permission-mode'] && !['default', 'manual', 'acceptEdits', 'plan', 'auto', 'dontAsk', 'bypassPermissions'].includes(o['permission-mode'])) return { err: 'error: option \'--permission-mode <mode>\' argument \'' + o['permission-mode'] + '\' is invalid.', exit: 1 };
  if (o['max-budget-usd'] !== undefined && !(+o['max-budget-usd'] > 0)) return { err: 'Error: --max-budget-usd must be a positive number', exit: 1 };
  let schema = null;
  if (o['json-schema'] !== undefined) { try { schema = JSON.parse(o['json-schema']); } catch (e) { return { err: 'Error: --json-schema is not valid JSON: ' + e.message, exit: 1 }; } }
  if (o.prompt === null && !stdin) return { err: 'Error: Input must be provided either through stdin or as a prompt argument when using --print', exit: 1 };
  const p = (o.prompt || '').toLowerCase(), mode = o['permission-mode'] || 'default', allow = o.allowed;
  const denials = []; let result;
  if (/\bfix\b/.test(p)) {
    const canEdit = allow.some(x => /^(Edit|Write)$/.test(x)) || ['acceptEdits', 'bypassPermissions'].includes(mode);
    const canLint = allow.some(x => /^Bash(\((npm run lint|npm run \*|npm run lint \*)\))?$/.test(x)) || mode === 'bypassPermissions';
    if (!canEdit) denials.push({ tool_name: 'Edit', tool_use_id: 'toolu_01', tool_input: { file_path: 'src/cart.ts' } });
    if (!canLint) denials.push({ tool_name: 'Bash', tool_use_id: 'toolu_02', tool_input: { command: 'npm run lint' } });
    result = denials.length ? 'I found 3 lint errors in src/cart.ts but could not ' + (canEdit ? 'verify the fix: running npm run lint was denied.' : 'apply the fix: permission to edit src/cart.ts was denied.') : 'Fixed 3 lint errors in src/cart.ts (unused import, two missing semicolons). npm run lint now passes.';
    if (!denials.length) s.fixedLint = true;
  } else if (stdin) result = 'The build fails at step "compile": process.env.STRIPE_KEY is not set (src/pay.ts:14). Set STRIPE_KEY in the CI environment.';
  else if (/triage/.test(p)) result = 'Severity high: checkout crashes for carts with gift cards. Area: payments.';
  else result = 'Two tests fail: cart.test.ts (rounding of 3-decimal currencies) and auth.test.ts (emails with a +).';
  const out = { type: 'result', subtype: 'success', is_error: false, result, session_id: o['session-id'] || CC4_SID, total_cost_usd: 0.0412, permission_denials: denials };
  if (schema) {
    const props = (schema && schema.properties) || {}, sample = { severity: 'high', area: 'payments', summary: 'Checkout crashes with gift cards', files: ['src/pay.ts'], count: 2 };
    out.structured_output = Object.fromEntries(Object.entries(props).map(([k, d]) => [k, sample[k] !== undefined ? sample[k] : d && d.type === 'number' ? 1 : d && d.type === 'boolean' ? true : d && d.type === 'array' ? [] : 'value']));
  }
  s.runs++;
  if (fmt === 'text') return { out: result, exit: 0, json: null };
  if (fmt === 'stream-json') return { out: [JSON.stringify({ type: 'system', subtype: 'init', session_id: out.session_id, model: o.model || 'claude-opus-5-5', tools: ['Read', 'Edit', 'Bash', 'Grep', 'Glob'] }), JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: result }] }, parent_tool_use_id: null, session_id: out.session_id }), JSON.stringify(out)].join('\n'), exit: 0, json: null };
  return { out: JSON.stringify(out, null, 2), exit: 0, json: out };
}
const CC4_FILES = { 'build.log': '…\n[compile] src/pay.ts:14 TypeError: Cannot read properties of undefined (reading \'length\')\n  at createCharge (src/pay.ts:14:31)\n…' };
function CC4_run(line, s) {
  const stages = CC4_pipes(line); let data = '', exit = 0, last = null;
  for (let i = 0; i < stages.length; i++) {
    const argv = CC1_argv(stages[i]), cmd = argv[0];
    let r;
    if (cmd === 'cat') r = CC4_FILES[argv[1]] !== undefined ? { out: CC4_FILES[argv[1]], exit: 0 } : { err: 'cat: ' + argv[1] + ': No such file or directory', exit: 1 };
    else if (cmd === 'claude') r = CC4_claudeP(argv.slice(1), i > 0 ? data : '', s);
    else if (cmd === 'jq') { r = CC4_jq(argv.slice(1), data); if (!r.err && last && last.json) { if (/\.result$/.test(argv[argv.length - 1]) && argv.includes('-r')) s.gotResult = true; if (/structured_output/.test(argv[argv.length - 1]) && r.value && typeof r.value === 'object') s.gotStructured = true; if (/permission_denials/.test(argv[argv.length - 1]) && Array.isArray(r.value) && r.value.length) s.sawDenied = true; } }
    else r = { err: 'zsh: command not found: ' + cmd + ' (this lab has claude, cat, jq and echo)', exit: 127 };
    if (r.err) { s.exit = r.exit; return { err: r.err }; }
    data = r.out; exit = r.exit; last = r;
  }
  s.exit = exit;
  return data;
}
const CC4_SCHEMA = '{"type":"object","properties":{"severity":{"type":"string"},"area":{"type":"string"}},"required":["severity","area"]}';
const CC4_G1 = 'claude -p "summarize the failing tests" --output-format json | jq -r \'.result\'';
const CC4_G2 = 'claude -p "triage this bug report" --output-format json --json-schema \'' + CC4_SCHEMA + '\' | jq \'.structured_output\'';
const CC4_G3a = 'claude -p "fix the lint errors" --output-format json | jq \'.permission_denials\'';
const CC4_G3b = 'claude -p "fix the lint errors" --allowedTools "Edit" "Bash(npm run lint)" --output-format json | jq \'.permission_denials\'';
const CC4_head = {
  id: 'cc-headless', title: 'Headless: claude -p in scripts and pipelines', mins: 12, needs: 'cc-plugins',
  goal: 'run Claude Code non-interactively, parse its JSON output with jq, get schema-checked answers, and pre-approve tools for unattended runs.',
  cards: [
    { t: 'read', h: 'The agent, minus the chat window',
      body: 'Everything you did interactively also works from a script. `claude -p "…"` runs one task in [[headless mode]], prints the answer and exits. Pipe a log in, pipe the answer out, run it in CI.\n\n`--output-format json` returns one object: `result`, `session_id`, `total_cost_usd`, `is_error` and `permission_denials`. Add `--json-schema` and the validated answer lands in `structured_output`: [[structured output]] your script can trust.\n\nNobody is there to click Allow. Anything not pre-approved is denied, and the run still exits 0.',
      points: ['`cat build.log | claude -p "explain the error"`', '`--output-format text | json | stream-json`', '`--allowedTools "Edit" "Bash(npm run lint)"`: pre-approve', '`--max-budget-usd 2`: stop when spend reaches $2'] },
    { t: 'viz', h: 'A CI step that asks Claude', body: 'A pipeline job triages failing tests and posts a summary.',
      nodes: {
        ci: { x: 90, y: 190, label: 'CI job', w: 110, kind: 'a' },
        cc: { x: 290, y: 190, label: 'claude -p', w: 130, sub: 'headless', kind: 'b' },
        json: { x: 500, y: 100, label: 'JSON result', w: 150, kind: 'd', state: 'off' },
        jq: { x: 500, y: 290, label: 'jq', w: 110, kind: 'c', state: 'off' },
        pr: { x: 710, y: 190, label: 'PR comment', w: 140, kind: 'n', state: 'off' }
      },
      edges: [['ci', 'cc'], ['cc', 'json'], ['json', 'jq'], ['jq', 'pr']],
      steps: [
        { cap: 'The job pipes the test log into `claude -p` with `--output-format json` and read-only tools.', do: [['send', 'ci', 'cc', 'stdin: test.log']] },
        { cap: 'Claude runs its loop headless: reads files and greps. Nothing waits for a human.', do: [['set', 'cc', { state: 'active' }], ['note', 'cc', 'Read, Grep']] },
        { cap: 'It prints one JSON object: result, session_id, total_cost_usd, is_error, permission_denials.', do: [['set', 'json', { state: 'ok' }], ['send', 'cc', 'json', 'stdout']] },
        { cap: '`jq -r \'.result\'` extracts the text. `.is_error` tells the script whether to trust it.', do: [['set', 'jq', { state: 'ok' }], ['send', 'json', 'jq', '.result']] },
        { cap: 'The summary becomes a PR comment. `session_id` lets a later step continue with `--resume`.', do: [['set', 'pr', { state: 'ok' }], ['send', 'jq', 'pr', 'summary'], ['var', 'session_id', '3f1c9a2e…']] }
      ],
      predict: { at: 2, q: 'The prompt asked Claude to fix a file, but Edit was not pre-approved. What is the exit code?', options: ['0: the run finished; the denial is in permission_denials', '1: the edit failed', '2: blocked', 'It waits for approval forever'], answer: 0, why: 'A denied tool is not a crash. The run finishes with exit 0 and says so in the result. Check permission_denials and is_error, not just the exit code.' } },
    { t: 'quiz', q: 'A script runs `claude -p "fix the lint errors"` and checks only `$?`. What is wrong?',
      options: ['Exit 0 does not mean the fix happened: tools may have been denied', 'Nothing: exit 0 means success', 'claude -p never sets an exit code', 'It should check for exit code 2'], answer: 0,
      why: 'Non-zero exit codes cover hard failures such as bad flags. A run that could not edit still exits 0. Parse JSON and look at `permission_denials`, or verify with your own check.',
      whyNot: { 1: 'Success of the run is not success of the task.', 2: 'It exits 0 on success and non-zero when the run fails.', 3: 'Exit 2 is the hook convention, not the CLI\'s.' } },
    { t: 'cmds', list: ['claude -p', 'jq', 'cat', 'echo'] },
    { t: 'play', kind: 'terminal', h: 'Try it: script Claude Code',
      body: 'You are writing CI steps in `~/shop`. Pipe and parse like a real shell; `echo $?` shows the last exit code.',
      size: [800, 260], prompt: '~/shop $',
      welcome: 'Headless lab. Files: build.log. Try the chips, or break a flag on purpose.',
      init: () => ({ exit: 0, runs: 0, gotResult: false, gotStructured: false, sawDenied: false, fixedLint: false }),
      cmds: [
        { re: /^echo\s+\$\?\s*$/i, help: 'echo $?', desc: 'print the last exit code', run: (m, s) => String(s.exit) },
        { re: /^(claude|cat|jq)\b[\s\S]*$/i, help: 'claude -p "…" [flags] | jq …', desc: 'run a command or pipeline', run: (m, s) => { const r = CC4_run(m[0], s); return typeof r === 'string' ? r : r; } }
      ],
      try: [CC4_G1, 'cat build.log | claude -p "explain the error"', CC4_G2, CC4_G3a, CC4_G3b, 'claude -p "hi" --max-tokens 10', 'echo $?'],
      view: s => ({
        nodes: {
          cc: { x: 120, y: 80, label: 'claude -p', w: 140, sub: s.runs + ' runs', kind: 'b', state: s.runs ? 'ok' : undefined },
          r: { x: 400, y: 50, label: '.result', w: 150, sub: s.gotResult ? 'parsed' : '–', kind: 'd', state: s.gotResult ? 'ok' : 'off' },
          so: { x: 400, y: 130, label: '.structured_output', w: 200, sub: s.gotStructured ? 'schema-checked' : '–', kind: 'd', state: s.gotStructured ? 'ok' : 'off' },
          pd: { x: 400, y: 210, label: '.permission_denials', w: 210, sub: s.fixedLint ? 'none: fixed' : s.sawDenied ? 'Edit denied!' : '–', kind: 'd', state: s.fixedLint ? 'ok' : s.sawDenied ? 'bad' : 'off' },
          ex: { x: 680, y: 130, label: 'exit ' + s.exit, w: 110, shape: 'pill', kind: 'a', state: s.exit === 0 ? 'ok' : 'bad' }
        },
        edges: [['cc', 'r', { dash: !s.gotResult }], ['cc', 'so', { dash: !s.gotStructured }], ['cc', 'pd', { dash: !s.sawDenied }]]
      }),
      goals: [
        { text: 'Get only the answer text: JSON output piped to `jq -r \'.result\'`', check: s => s.gotResult, solve: [CC4_G1] },
        { text: 'Get a schema-checked object with `--json-schema` and read `.structured_output`', check: s => s.gotStructured, solve: [CC4_G2] },
        { text: 'Break it: ask for a fix with no tools approved and read `.permission_denials`; then pre-approve Edit and the lint command', check: s => s.sawDenied && s.fixedLint, solve: [CC4_G3a, CC4_G3b] }
      ],
      hints: ['`--output-format json`, then `| jq -r \'.result\'`.', 'Pass a JSON Schema in single quotes after `--json-schema`.', 'List tools after `--allowedTools`, each in quotes. Put the prompt first: the flag takes every word after it.'],
      done: 'For CI, also cap spend with `--max-budget-usd`, use `--permission-mode dontAsk` with explicit allow rules, and `--bare` for reproducible runs that skip local hooks, plugins and CLAUDE.md.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `claude -p --dangerously-skip-permissions "fix everything"` in CI with a repo secret in the environment. An issue or a web page can carry [[prompt injection]], and the agent can run anything.\n\n**Best practice:** least privilege. Pre-approve only the tools the job needs with `--allowedTools`, or use `--tools` to remove the rest. Cap cost with `--max-budget-usd`. Parse JSON and check `is_error` and `permission_denials`. Keep prompts in files under review.\n\n`--allowedTools` takes several values, so write the prompt first or end the list with another flag.',
      code: '# a CI step: triage, fail the job on high severity\nout=$(claude -p "triage the failing tests in test.log" \\\n  --allowedTools "Read" "Grep" \\\n  --output-format json \\\n  --json-schema \'{"type":"object","properties":{"severity":{"type":"string"}},"required":["severity"]}\' \\\n  --max-budget-usd 1)\necho "$out" | jq -e \'.is_error == false\' > /dev/null || exit 1\n[ "$(echo "$out" | jq -r \'.structured_output.severity\')" != "high" ]', lang: 'bash' },
    { t: 'quiz', kind: 'multi', q: 'Which are real `claude -p` options?',
      options: ['--output-format json', '--json-schema \'{…}\'', '--max-tokens 1000', '--max-budget-usd 2', '--allowedTools "Read"'], answer: [0, 1, 3, 4],
      why: 'Output format, schema, budget and pre-approved tools are all print-mode options.',
      whyNot: { 2: 'There is no --max-tokens flag. Claude Code rejects it as an unknown option. Limit spend with --max-budget-usd, or turns with --max-turns.' } },
    { t: 'recap', points: ['`claude -p` runs one task [[headless mode|headless]] and exits.', '`--output-format json` → result, session_id, total_cost_usd, is_error, permission_denials.', '`--json-schema` → validated `structured_output`.', 'Unattended runs deny what is not pre-approved and still exit 0: check the JSON.'],
      cheat: [['claude -p "…" --output-format json | jq -r \'.result\'', 'answer text'], ['cat build.log | claude -p "explain the error"', 'pipe input in'], ['--json-schema \'{…}\' … | jq \'.structured_output\'', 'typed answer'], ['--allowedTools "Edit" "Bash(npm run lint)"', 'pre-approve tools']] }
  ]
};

/* ---------- Lesson 11: worktrees, background sessions and CI ---------- */
const CC4_BGIDS = ['a1b2c3', 'd4e5f6', 'f7a8b9'];
const CC4_WF = 'name: Claude Code\non:\n  issue_comment:\n    types: [created]\n  pull_request_review_comment:\n    types: [created]\njobs:\n  claude:\n    if: contains(github.event.comment.body, \'@claude\')\n    runs-on: ubuntu-latest\n    permissions:\n      contents: write\n      pull-requests: write\n      issues: write\n      id-token: write\n      actions: read\n    steps:\n      - uses: actions/checkout@v6\n        with:\n          fetch-depth: 1\n      - uses: anthropics/claude-code-action@v1\n        with:\n          anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}';
function CC4_cli(m, s) {
  const a = CC1_argv(m[0]).slice(1), sub = a[0];
  const byId = x => s.bg.find(b => b.id === x || b.name.includes(x || '\u0000'));
  if (sub === 'agents') {
    const rest = a.slice(1); for (const f of rest) if (!['--json', '--all'].includes(f)) return { err: 'error: unknown option \'' + f + '\'' };
    if (!rest.includes('--json')) return '(Opens the agent view: a full-screen list of your sessions. Scripts use --json.)';
    if (s.stopped) s.agentsAfter = true;
    const list = s.bg.filter(b => rest.includes('--all') || b.status !== 'stopped').map(b => ({ id: b.id, name: b.name, status: b.status, cwd: '~/shop' }));
    return JSON.stringify(list, null, 2) + '\n(Fields simplified for the lab.)';
  }
  if (sub === 'logs' || sub === 'attach' || sub === 'stop') {
    const b = byId(a[1]); if (!a[1]) return { err: 'error: missing required argument \'id\'' };
    if (!b) return { err: 'No background session matches "' + a[1] + '"' };
    if (sub === 'logs') { s.logged = true; return '[' + b.id + '] Read README.md\n[' + b.id + '] Edit README.md: 3 badge URLs updated\n[' + b.id + '] Done. Waiting for your review.'; }
    if (sub === 'attach') return 'Attached to ' + b.id + '. (← returns to the agent view; Ctrl+Z drops back to your shell. The session keeps running either way.)';
    if (b.status === 'stopped') return { err: b.id + ' is already stopped' };
    b.status = 'stopped'; s.stopped = true;
    return 'Stopped ' + b.id + '. Its conversation is kept: claude attach ' + b.id + ' resumes it.';
  }
  let bg = false, wt = null, tmux = false, prompt = null, cont = false;
  for (let i = 0; i < a.length; i++) {
    const t = a[i];
    if (t === '--bg' || t === '--background') bg = true;
    else if (t === '-w' || t === '--worktree') { wt = a[i + 1] && !/^-/.test(a[i + 1]) && !/\s/.test(a[i + 1]) ? a[++i] : 'swift-otter'; }
    else if (t === '--tmux') tmux = true;
    else if (t === '-c' || t === '--continue') cont = true;
    else if (/^-/.test(t)) return { err: 'error: unknown option \'' + t + '\' (this lab supports -c, --bg, -w/--worktree and --tmux)' };
    else if (prompt === null) prompt = t;
    else return { err: 'error: too many arguments. Quote the prompt.' };
  }
  if (tmux && !wt) return { err: 'Error: --tmux requires --worktree' };
  if (bg && wt) return { err: '(This lab keeps --bg and --worktree separate. Start the background task from inside a worktree, or use claude -w first.)' };
  if (bg) {
    if (!prompt) return { err: 'Error: a background session needs a task: claude --bg "your task"' };
    const id = CC4_BGIDS[s.bg.length] || 'x' + s.bg.length;
    s.bg.push({ id, name: prompt.slice(0, 30), status: 'running' });
    return 'Started background session ' + id + ': "' + prompt + '"\nCheck on it: claude logs ' + id + ' · open it: claude attach ' + id + ' · list: claude agents';
  }
  if (wt) {
    const fresh = !s.wts.includes(wt); if (fresh) s.wts.push(wt);
    // The real command opens the full-screen session inside the worktree; the lab narrates that instead of drawing it
    return '(Lab: Claude Code ' + (fresh ? 'creates the worktree .claude/worktrees/' + wt + ' on a new branch' : 'reuses the worktree .claude/worktrees/' + wt) + ' and opens the interactive session there' + (tmux ? ', inside a tmux session' : '') + '. This lab does not draw that screen: imagine you typed /exit, and you are back in ~/shop.)';
  }
  if (cont) return '(Lab: claude -c reopens the most recent conversation in this folder, with its history, in the interactive screen. This lab does not draw that screen.)';
  return '(Starts an interactive session here. In this lab, try --bg "task" or -w <name>.)';
}
function CC4_git(m, s) {
  s.listedWts = s.wts.length >= 2;
  return '/Users/you/shop                              9f2c1ab [main]\n' + s.wts.map(w => ('/Users/you/shop/.claude/worktrees/' + w).padEnd(45) + '9f2c1ab [' + w + ']').join('\n') + (s.wts.length ? '\n(Branch names are chosen by Claude Code and vary by version.)' : '');
}
const CC4_par = {
  id: 'cc-parallel', title: 'Parallel agents: worktrees, background sessions and CI', mins: 11, needs: 'cc-headless',
  goal: 'run several sessions at once without collisions, manage background sessions, and wire Claude Code into GitHub.',
  cards: [
    { t: 'read', h: 'Two agents, one folder, one mess',
      body: 'You start Claude on the auth feature, open a second terminal and start another on billing. Both edit `src/server.ts`. Both run the tests while the other is halfway through an edit. Nothing makes sense.\n\nThe fix is a [[worktree]]: a second checkout of the same repo on its own branch. `claude -w auth` creates one under `.claude/worktrees/auth` and starts the session inside it. Each agent gets its own files and its own branch.\n\nFor fire-and-forget work, `claude --bg "task"` starts a [[background session]] and returns your prompt at once.',
      points: ['`claude -w <name>`: a session in its own worktree', '`claude --bg "task"`: run it in the background', '`claude agents`: see every session; `--json` for scripts', '`claude logs | attach | stop <id>`'] },
    { t: 'viz', h: 'Three agents, no collisions', body: 'One repo, three tasks running at the same time.',
      nodes: {
        repo: { x: 100, y: 190, label: '~/shop', w: 120, sub: 'main', shape: 'db', kind: 'n' },
        w1: { x: 360, y: 70, label: 'worktree auth', w: 170, sub: 'branch auth', kind: 'd', state: 'off' },
        w2: { x: 360, y: 190, label: 'worktree billing', w: 180, sub: 'branch billing', kind: 'd', state: 'off' },
        bg: { x: 360, y: 310, label: 'background a1b2c3', w: 190, sub: 'README badges', kind: 'c', state: 'off' },
        you: { x: 650, y: 190, label: 'agent view', w: 140, sub: 'claude agents', kind: 'a' }
      },
      edges: [['repo', 'w1', { dash: true }], ['repo', 'w2', { dash: true }], ['repo', 'bg', { dash: true }], ['w1', 'you', { dash: true }], ['w2', 'you', { dash: true }], ['bg', 'you', { dash: true }]],
      steps: [
        { cap: '`claude -w auth` checks out a new worktree and branch, then starts a session inside it.', do: [['set', 'w1', { state: 'active' }], ['send', 'repo', 'w1', 'git worktree add']] },
        { cap: '`claude -w billing` in another terminal gets its own folder. Edits can no longer collide.', do: [['set', 'w2', { state: 'active' }], ['send', 'repo', 'w2', 'git worktree add']] },
        { cap: '`claude --bg "update the README badges"` starts a background session and prints its id.', do: [['set', 'bg', { state: 'active' }], ['send', 'repo', 'bg', '--bg']] },
        { cap: '`claude agents` lists all three. `claude logs a1b2c3` shows what the background one did.', do: [['send', 'bg', 'you', 'logs'], ['set', 'bg', { state: 'ok', sub: 'done, needs review' }]] },
        { cap: 'Each worktree ends as a branch and a pull request you review like any teammate\'s.', do: [['set', 'w1', { state: 'ok', sub: 'PR #41' }], ['set', 'w2', { state: 'ok', sub: 'PR #42' }]] }
      ],
      predict: { at: 1, q: 'Both sessions run `pnpm test` at the same moment. Do they see each other\'s half-done edits?', options: ['No: each worktree has its own files', 'Yes: worktrees share one folder', 'Only if they share a branch', 'Tests cannot run in a worktree'], answer: 0, why: 'A worktree is a separate directory with its own checkout. Git shares history, not working files.' } },
    { t: 'quiz', q: 'You stop a background session with `claude stop a1b2c3`. What happens to its conversation?',
      options: ['It is kept; `claude attach a1b2c3` resumes it', 'It is deleted', 'It moves to a worktree', 'It is posted to the PR'], answer: 0,
      why: 'Stopping ends the process, not the history. `claude rm` is the command that removes a session for good.',
      whyNot: { 1: 'stop is not rm.', 2: 'Worktrees are about files, not sessions.', 3: 'Nothing is posted unless you set that up, for example with the GitHub Action.' } },
    { t: 'cmds', list: ['claude', 'claude agents', 'claude logs', 'claude attach', 'claude stop', 'git worktree list', 'cat'] },
    { t: 'play', kind: 'terminal', h: 'Try it: run three things at once',
      body: 'You are in `~/shop` on main. Start background work, give two features their own worktrees, then clean up.',
      size: [800, 260], prompt: '~/shop $',
      welcome: 'Repo ~/shop (main). No sessions running.',
      init: () => ({ bg: [], wts: [], logged: false, listedWts: false, stopped: false, agentsAfter: false }),
      cmds: [
        { re: /^claude(\s+[\s\S]*)?$/i, help: 'claude --bg "task" | -w <name> | agents --json | logs|attach|stop <id>', desc: 'start and manage sessions', run: CC4_cli },
        { re: /^git\s+worktree\s+list\s*$/i, help: 'git worktree list', desc: 'list worktrees', run: CC4_git },
        { re: /^cat\s+(\S+)$/i, help: 'cat .github/workflows/claude.yml', desc: 'print the workflow', run: (m, s) => m[1] === '.github/workflows/claude.yml' ? CC4_WF : { err: 'cat: ' + m[1] + ': No such file or directory' } }
      ],
      try: ['claude --bg "update the README badges"', 'claude logs a1b2c3', 'claude -w auth', 'claude -w billing', 'git worktree list', 'claude stop a1b2c3', 'claude agents --json', 'cat .github/workflows/claude.yml'],
      view: s => {
        const nodes = { repo: { x: 110, y: 120, label: '~/shop', w: 120, sub: 'main', shape: 'db', kind: 'n' } }, edges = [];
        s.wts.slice(0, 2).forEach((w, i) => { nodes['w' + i] = { x: 400, y: 50 + i * 80, label: 'worktree ' + w, w: 190, kind: 'd', state: 'ok' }; edges.push(['repo', 'w' + i, { dash: true }]); });
        s.bg.slice(0, 1).forEach(b => { nodes.bg = { x: 400, y: 215, label: 'bg ' + b.id, w: 160, sub: b.status, kind: 'c', state: b.status === 'running' ? 'active' : 'off' }; edges.push(['repo', 'bg', { dash: true }]); });
        nodes.av = { x: 680, y: 120, label: 'claude agents', w: 150, sub: s.bg.filter(b => b.status === 'running').length + ' running', kind: 'a' };
        return { nodes, edges };
      },
      goals: [
        { text: 'Start a background session to update the README badges, then read its logs', check: s => s.bg.length > 0 && s.logged, solve: ['claude --bg "update the README badges"', 'claude logs a1b2c3'] },
        { text: 'Give `auth` and `billing` their own worktrees, then list them with git', check: s => s.wts.length >= 2 && s.listedWts, solve: ['claude -w auth', 'claude -w billing', 'git worktree list'] },
        { text: 'Clean up: stop the background session and confirm with `claude agents --json`', check: s => s.stopped && s.agentsAfter, solve: ['claude stop a1b2c3', 'claude agents --json'] }
      ],
      hints: ['Quote the task after --bg. Use the id it prints with `claude logs`.', 'One `claude -w <name>` per feature, then `git worktree list`.', '`claude stop <id>`, then `claude agents --json`.'],
      done: 'Background and worktree sessions still follow your permission rules. Review every branch they produce as a normal pull request.' },
    { t: 'read', h: 'Claude in GitHub',
      body: 'The GitHub Action `anthropics/claude-code-action@v1` runs Claude Code in your workflow. Mention `@claude` in an issue or PR comment and it answers, reviews or opens a PR. Give it a `prompt` input and it runs as an automation, for example on a schedule.\n\nThe quickest setup is `/install-github-app` inside Claude Code: it installs the app and adds the secret. Use `ANTHROPIC_API_KEY`, or a `CLAUDE_CODE_OAUTH_TOKEN` made with `claude setup-token`. Pass CLI options through `claude_args`, such as `--allowedTools` or `--model`. Only users with write access can trigger it by default.',
      code: CC4_WF, lang: '.github/workflows/claude.yml' },
    { t: 'quiz', kind: 'order', q: 'Order the steps to ship two features in parallel.',
      items: ['`claude -w auth` in one terminal', '`claude -w billing` in another', 'Each session works and runs tests in its own worktree', 'Each session pushes its branch and opens a PR', 'You review and merge each PR'],
      why: 'Isolate first, work in parallel, then come back to normal review. Worktrees keep the work apart; PRs bring it back together safely.' },
    { t: 'recap', points: ['A [[worktree]] gives each parallel session its own files and branch: `claude -w name`.', '`claude --bg "task"` runs a [[background session]]; `agents`, `logs`, `attach` and `stop` manage it.', 'Stopping keeps the conversation; `claude rm` removes it.', 'In GitHub, `anthropics/claude-code-action@v1` answers `@claude` and runs scheduled prompts.'],
      cheat: [['claude -w auth', 'session in its own worktree'], ['claude --bg "update the README badges"', 'start background work'], ['claude agents --json', 'list sessions for scripts'], ['claude logs <id> · attach <id> · stop <id>', 'manage a background session']] }
  ]
};

const CC4 = { title: 'Automate it', desc: 'Stage 4. Headless runs with JSON and schemas; parallel sessions with worktrees and background agents; Claude Code in GitHub.', lessons: [CC4_head, CC4_par] };
