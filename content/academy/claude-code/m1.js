// Module 1: how an agent codes. The agent loop; the context window; CLAUDE.md and memory. Every top-level name starts with CC1_.

/* ---------- shared helpers (later modules reuse them) ---------- */
// Split a command line like a shell does: quotes group words and are removed.
function CC1_argv(line) {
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
const CC1_k = n => n >= 1000 ? Math.round(n / 1000) + 'k' : String(n);
const CC1_lines = t => t === '' ? 0 : t.replace(/\n$/, '').split('\n').length;
// A tiny file system for "!" shell lines inside a session. Files are a flat { path: text } map.
function CC1_shell(line, s) {
  const fs = s.fs, a = CC1_argv(line.replace(/^!\s*/, '')), cmd = a[0];
  const red = /^(.*?)\s(>>?)\s*(\S+)\s*$/.exec(line.replace(/^!\s*/, ''));
  if (cmd === 'echo') {
    if (!red) return CC1_argv(line.replace(/^!\s*echo\s*/, '')).join(' ');
    const text = CC1_argv(red[1].replace(/^echo\s*/, '')).join(' '), f = red[3];
    if (f.includes('/') && !Object.keys(fs).some(p => p.startsWith(f.slice(0, f.lastIndexOf('/') + 1)))) return { err: 'zsh: no such file or directory: ' + f };
    fs[f] = red[2] === '>>' ? (fs[f] || '') + (fs[f] && !fs[f].endsWith('\n') ? '\n' : '') + text + '\n' : text + '\n';
    return '';
  }
  if (cmd === 'cat') {
    const f = a[1]; if (!f) return { err: 'usage: cat <file>' };
    if (fs[f] === undefined) return { err: 'cat: ' + f + ': No such file or directory' };
    return fs[f].replace(/\n$/, '');
  }
  if (cmd === 'wc') {
    if (a[1] !== '-l' || !a[2]) return { err: 'usage in this lab: wc -l <file>' };
    if (fs[a[2]] === undefined) return { err: 'wc: ' + a[2] + ': open: No such file or directory' };
    return '     ' + CC1_lines(fs[a[2]]) + ' ' + a[2];
  }
  if (cmd === 'ls') {
    const all = a.includes('-a'), dir = (a.filter(x => x !== 'ls' && !/^-/.test(x))[0] || '').replace(/\/$/, '');
    const pre = dir ? dir + '/' : '', names = new Set();
    for (const p of Object.keys(fs)) if (p.startsWith(pre) && !p.startsWith('~')) names.add(p.slice(pre.length).split('/')[0] + (p.slice(pre.length).includes('/') ? '/' : ''));
    if (dir && !names.size) return { err: 'ls: ' + dir + ': No such file or directory' };
    return [...names].filter(n => all || !n.startsWith('.')).sort().join('  ');
  }
  if (cmd === 'mkdir') {
    const d = a.filter(x => x !== 'mkdir' && !/^-/.test(x))[0]; if (!d) return { err: 'usage: mkdir [-p] <dir>' };
    (s.dirs = s.dirs || []).push(d.replace(/\/$/, ''));
    return '';
  }
  if (cmd === 'mv') {
    const [src, dst] = a.slice(1); if (!src || !dst) return { err: 'usage: mv <from> <to>' };
    if (fs[src] === undefined) return { err: 'mv: rename ' + src + ' to ' + dst + ': No such file or directory' };
    const parent = dst.includes('/') ? dst.slice(0, dst.lastIndexOf('/')) : '';
    if (parent && !(s.dirs || []).includes(parent) && !Object.keys(fs).some(p => p.startsWith(parent + '/'))) return { err: 'mv: rename ' + src + ' to ' + dst + ': No such file or directory' };
    fs[dst] = fs[src]; delete fs[src];
    return '';
  }
  return { err: 'zsh: command not found: ' + (cmd || '') + ' (this lab has cat, echo, wc, ls, mkdir and mv)' };
}

/* ---------- Lesson 1: the agent loop ---------- */
const CC1_VAGUE = 'fix the login bug', CC1_SPEC = 'emails with a + fail login; fix it and add a test';
function CC1_run(v) {
  const specific = v.prompt === CC1_SPEC, log = [];
  log.push(specific ? 'Read src/auth.js' : 'Grep "login" → 14 files', specific ? 'Read test/auth.test.js' : 'Read src/auth.js, src/session.js');
  log.push('Edit src/auth.js');
  if (!v.check) return { turns: specific ? 4 : 6, claimed: true, green: false, ran: false, log: log.concat('"Fixed! Emails with + now log in."') };
  if (!v.md) log.push('Bash: npm test → Missing script: "test"', 'Read package.json', 'Bash: pnpm test → 1 failed');
  else log.push('Bash: pnpm test → 1 failed');
  log.push('Edit src/auth.js (escape the +)', 'Bash: pnpm test → 42 passed');
  return { turns: (specific ? 5 : 8) + (v.md ? 0 : 2), claimed: true, green: true, ran: true, log };
}
const CC1_loop = {
  id: 'cc-loop', title: 'How an agent writes code: the loop', mins: 9,
  goal: 'explain the agent loop that drives Claude Code, and give it a way to check its own work.',
  cards: [
    { t: 'read', h: 'Claude says "Fixed!". Is it?',
      body: 'You type "fix the login bug". Twenty seconds later [[Claude Code]] says it is fixed. It changed `src/auth.js`. Nobody ran the tests.\n\nThat is the core skill of [[agentic coding]]: the agent does the work, and **you design how it checks the work**. Claude Code is a [[harness]] around a model. The model only asks for actions. The harness runs them and feeds back the results.\n\nThis repeats until the model answers without asking for anything. That cycle is the [[agent loop]].',
      points: ['Gather context: Read, Grep, Glob', 'Act: Edit, Write, Bash', 'Verify: run the tests, the build or the linter', 'You can stop it any time with Esc'],
      analogy: 'A new teammate who types very fast and never gets tired, but only knows what you showed them and only checks what you asked them to check.' },
    { t: 'viz', h: 'One bug fix, step by step', body: 'You ask Claude Code to fix logins for emails that contain a `+`.',
      nodes: {
        you: { x: 80, y: 190, label: 'You', w: 90, kind: 'a' },
        cc: { x: 270, y: 190, label: 'Claude Code', w: 150, sub: 'the harness', kind: 'b' },
        llm: { x: 270, y: 60, label: 'Model', w: 120, kind: 'c' },
        read: { x: 520, y: 60, label: 'Read · Grep', w: 140, kind: 'd', state: 'off' },
        edit: { x: 520, y: 190, label: 'Edit', w: 140, kind: 'd', state: 'off' },
        bash: { x: 520, y: 320, label: 'Bash', w: 140, sub: 'pnpm test', kind: 'd', state: 'off' },
        repo: { x: 720, y: 190, label: 'Repo', w: 100, shape: 'db', kind: 'n' }
      },
      edges: [['you', 'cc'], ['cc', 'llm', { bi: true }], ['cc', 'read', { dash: true }], ['cc', 'edit', { dash: true }], ['cc', 'bash', { dash: true }], ['read', 'repo', { dash: true }], ['edit', 'repo', { dash: true }], ['bash', 'repo', { dash: true }]],
      steps: [
        { cap: 'Your prompt goes to the model with the system prompt, [[CLAUDE.md]] and the list of tools it may ask for.', do: [['send', 'you', 'cc', 'prompt'], ['send', 'cc', 'llm', 'prompt + tools']] },
        { cap: 'The model cannot see files. It asks for a [[tool call]]: Grep for "login", then Read `src/auth.js`.', do: [['send', 'llm', 'cc', 'Grep, Read'], ['set', 'read', { state: 'ok' }], ['send', 'cc', 'read', 'run'], ['send', 'read', 'cc', 'results']] },
        { cap: 'It asks to Edit the email check. The harness checks permissions and asks you first.', do: [['set', 'edit', { state: 'active' }], ['note', 'cc', 'Allow edit?'], ['send', 'cc', 'edit', 'patch']] },
        { cap: 'It runs the tests with Bash. One still fails, and the output goes back to the model.', do: [['set', 'edit', { state: 'ok' }], ['set', 'bash', { state: 'bad', sub: '1 failed' }], ['send', 'bash', 'cc', 'FAIL', 'bad'], ['send', 'cc', 'llm', 'test output']] },
        { cap: 'The model reads the failure, edits again and reruns. This time the tests pass.', do: [['set', 'bash', { state: 'ok', sub: '42 passed' }], ['send', 'cc', 'edit', 'patch 2'], ['send', 'bash', 'cc', 'PASS', 'ok']] },
        { cap: 'No more tool calls: the model writes its answer, and the loop ends.', do: [['send', 'llm', 'cc', 'answer'], ['send', 'cc', 'you', 'done + evidence'], ['var', 'turns', 6]] }
      ],
      predict: { at: 3, q: 'The test run fails. What does the model do next?', options: ['Reads the failure and edits again', 'Reports success anyway', 'Stops and waits for you to fix it', 'Starts the whole task over'], answer: 0, why: 'The test output is just another tool result. The model treats it as new information and keeps looping. That is why giving it a check matters so much.' } },
    { t: 'quiz', q: 'What ends the agent loop?',
      options: ['The model replies without asking for any tool', 'A fixed number of steps', 'The tests pass', 'The harness decides the task is done'], answer: 0,
      why: 'Each turn, the model either asks for tools or answers. An answer with no tool call ends the loop. Passing tests only end it if the model notices them.',
      whyNot: { 1: 'An interactive session has no built-in step limit. Scripts can add one.', 2: 'Tests passing is a result the model reads. It ends the loop only because the model then decides to answer.', 3: 'The harness runs tools and checks permissions. It does not judge the work.' } },
    { t: 'cmds', list: ['claude', 'Esc'] },
    { t: 'play', kind: 'controls', h: 'Try it: give it a way to check',
      body: 'Same bug, three setups. Pick the prompt and what Claude Code knows, then press Run. Watch whether "Fixed!" is true.',
      size: [800, 260],
      init: () => ({ v: { prompt: CC1_VAGUE, check: false, md: false }, last: null, sawFalse: false, sawGreen: false, best: false }),
      controls: [
        { id: 'prompt', type: 'select', label: 'Your prompt', options: [CC1_VAGUE, CC1_SPEC] },
        { id: 'check', type: 'toggle', label: 'Add: run the tests until they pass' },
        { id: 'md', type: 'toggle', label: 'CLAUDE.md lists the test command' },
        { id: 'run', type: 'button', label: 'Run', run(s, io) {
          const r = CC1_run(s.v); s.last = r;
          if (r.claimed && !r.green) s.sawFalse = true;
          if (r.green) s.sawGreen = true;
          if (r.green && r.turns <= 5) s.best = true;
          io.send('p', 'm', 'prompt'); io.send('m', 't', r.turns + ' tool calls'); io.send('t', 'r', r.ran ? 'tests' : 'no check', r.green ? 'ok' : 'warn');
        } }
      ],
      update(s) { s.last = null; },
      readout: s => s.last ? [['Claude says', '"Fixed!"'], ['Tests', s.last.ran ? (s.last.green ? 'run: 42 passed' : 'run: failing') : 'never run: 1 still fails'], ['Tool calls', String(s.last.turns)], ['Trace', s.last.log.join(' → ')]] : [['Press Run', 'to start the agent']],
      view: s => {
        const r = s.last;
        return {
          nodes: {
            p: { x: 100, y: 120, label: 'Prompt', w: 130, sub: s.v.prompt === CC1_SPEC ? 'specific' : 'vague', kind: 'a', state: s.v.prompt === CC1_SPEC ? 'ok' : 'warn' },
            m: { x: 320, y: 120, label: 'Agent loop', w: 150, sub: r ? r.turns + ' tool calls' : 'idle', shape: 'pill', kind: 'b', state: r ? 'ok' : undefined },
            t: { x: 540, y: 60, label: 'Check', w: 130, sub: s.v.check ? (s.v.md ? 'pnpm test' : 'guesses npm test') : 'none', kind: 'd', state: s.v.check ? 'ok' : 'off' },
            r: { x: 540, y: 190, label: 'Result', w: 130, sub: r ? (r.green ? 'verified' : 'unverified') : '–', kind: 'c', state: r ? (r.green ? 'ok' : 'bad') : 'off' },
            md: { x: 320, y: 220, label: 'CLAUDE.md', w: 130, sub: s.v.md ? 'commands' : 'missing', kind: 'n', state: s.v.md ? 'ok' : 'off' }
          },
          edges: [['p', 'm'], ['m', 't', { dash: !s.v.check }], ['m', 'r'], ['md', 'm', { dash: !s.v.md }]]
        };
      },
      goals: [
        { text: 'Run the vague prompt with no check. It claims success while a test still fails', check: s => s.sawFalse, solve: ['run'] },
        { text: 'Tell it to run the tests until they pass, and run again', check: s => s.sawGreen, solve: [{ check: true }, 'run'] },
        { text: 'Get a verified fix in 5 tool calls or fewer', check: s => s.best, solve: [{ prompt: CC1_SPEC, md: true }, 'run'] }
      ],
      hints: ['Leave everything as it is and press Run. Read the Tests line.', 'Switch on "run the tests until they pass", then Run.', 'Use the specific prompt and let CLAUDE.md name the test command, so it neither searches nor guesses.'],
      done: 'Same model, same bug. The setup decided whether "Fixed!" was true. A check it can run is the highest-leverage thing you can give an agent.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** trusting the summary. "Fixed!" is a claim, not evidence.\n\n**Best practice:** give every task a check Claude can run: a test, a build, a linter, a screenshot. Say it in the prompt ("run the auth tests and keep going until they pass"), and ask for evidence such as the command output.\n\nCorrect early. Press **Esc** the moment it heads the wrong way. After two failed corrections, start fresh with `/clear` and a better prompt: a long thread of failed attempts misleads it.',
      points: ['Specific beats short: the symptom, the file, how to verify', 'Hard problem? Raise [[effort]] with `/effort high` (it costs more tokens)', 'Ask it to explore first, then plan, then code', 'A check in CLAUDE.md or a hook works in every session'] },
    { t: 'quiz', kind: 'order', q: 'Order a good workflow for a tricky bug.',
      items: ['Ask Claude to read the relevant code and explain the cause', 'Agree on a plan', 'Let it write a failing test that shows the bug', 'Let it fix the code until the test passes', 'Review the diff, then commit'],
      why: 'Explore, plan, then code against a check. The failing test proves the bug exists, and turning it green proves the fix. You review last, with evidence in hand.' },
    { t: 'recap', points: ['Claude Code is a [[harness]]: the model asks for [[tool call|tool calls]], the harness runs them.', 'The [[agent loop]] repeats until the model answers without asking for a tool.', 'Give every task a check it can run, and ask for evidence.', 'Correct early with Esc; after two failed corrections, `/clear` and re-prompt.'],
      cheat: [['claude', 'start a session in the current repo'], ['claude "explain this repo"', 'start with a first prompt'], ['Esc', 'stop Claude mid-action'], ['"run the tests and keep going until they pass"', 'a prompt with a built-in check']] }
  ]
};

/* ---------- Lesson 2: the context window ---------- */
const CC1_WIN = 200000;
const CC1_FILES = { 'src/billing.js': 2400, 'src/auth.js': 3100, 'build.log': 118000 };
const CC1_used = s => s.ctx.system + s.ctx.tools + s.ctx.memory + s.ctx.messages;
const CC1_pct = (n, d = CC1_WIN) => Math.round(n / d * 100);
function CC1_context(m, s) {
  s.looked = true;
  const c = s.ctx, u = CC1_used(s), row = (l, n) => '  ' + l.padEnd(16) + CC1_k(n).padStart(5) + '  (' + CC1_pct(n) + '%)';
  return 'Context usage: ' + CC1_k(u) + ' / ' + CC1_k(CC1_WIN) + ' tokens (' + CC1_pct(u) + '%)\n' +
    [row('System prompt', c.system), row('System tools', c.tools), row('Memory files', c.memory), row('Messages', c.messages), row('Free space', CC1_WIN - u)].join('\n') +
    (s.bigLog ? '\nLargest item: Read build.log (118k tokens), turn 4' : '') + '\n(Simplified: the real /context draws this as a coloured grid.)';
}
function CC1_compact(m, s) {
  const focus = (m[1] || '').trim();
  if (s.ctx.messages < 20000) return { err: 'Not much to compact yet: messages use ' + CC1_k(s.ctx.messages) + ' tokens.' };
  const before = s.ctx.messages; s.ctx.messages = focus ? 14000 : 11000; s.bigLog = false; s.compacted = true; if (focus) s.focus = focus;
  return 'Compacted the conversation: messages ' + CC1_k(before) + ' → ' + CC1_k(s.ctx.messages) + ' tokens.\nSummary kept: ' + (focus ? focus : 'a general summary (you gave no focus, so details may be gone)') + '\nCLAUDE.md is re-read from disk.';
}
function CC1_clear(m, s) {
  const name = (m[1] || '').trim();
  s.ctx.messages = 0; s.bigLog = false; s.cleared = true; s.cost = 0; s.mentioned = false;
  return 'Started a new conversation.' + (name ? ' The previous one is saved as "' + name + '"; `/resume` finds it.' : ' The previous one is saved; `/resume` finds it.') + '\nSession totals reset. CLAUDE.md and tools load again as usual.';
}
function CC1_prompt(m, s) {
  const line = m[0].trim(), at = /(^|\s)@([\w./-]+)/.exec(line);
  let add = 1500, say;
  if (at) {
    const f = at[2]; if (CC1_FILES[f] === undefined) return { err: 'No file matches @' + f + ' (this repo has src/billing.js, src/auth.js and build.log)' };
    add += CC1_FILES[f]; if (f === 'build.log') s.bigLog = true;
    if (s.cleared) s.mentioned = true;
    say = 'Read ' + f + ' (' + CC1_k(CC1_FILES[f]) + ' tokens). ' + (f === 'build.log' ? 'The error is on line 9,412: a missing env var.' : 'Claude explains ' + f + ' in a few paragraphs.');
  } else { add += 9000; say = 'Claude searches with Grep and reads 3 files (+9k tokens), then answers.'; }
  s.ctx.messages += add; s.cost += add / 1e6 * 18;
  let note = '';
  if (CC1_used(s) > CC1_WIN * 0.95) { s.ctx.messages = 16000; s.bigLog = false; s.autoCompacted = true; note = '\n⚠ Context nearly full: auto-compacted earlier turns into a summary. Some details may be lost.'; }
  return say + note;
}
const CC1_usage = (m, s) => 'Session\n  Estimated cost   $' + s.cost.toFixed(2) + '\n  Context now      ' + CC1_k(CC1_used(s)) + ' tokens\n(Simplified. The real /usage also shows usage by model, plan limits and activity.)';
const CC1_ctx = {
  id: 'cc-context', title: 'The context window: see it, shrink it, reset it', mins: 10, needs: 'cc-loop',
  goal: 'read what fills the context window, compact it with a focus, and start fresh between tasks.',
  cards: [
    { t: 'read', h: 'Two hours in, Claude forgets the plan',
      body: 'Early in a session Claude follows every instruction. Two hours later it repeats mistakes and forgets decisions. Nothing broke. The [[context window]] filled up.\n\nEverything Claude sees lives in that one window: the system prompt, tool definitions, [[CLAUDE.md]], every message, every file it read, every command output. Space is measured in [[token|tokens]]: one 9,000-line log can take more room than the whole conversation.\n\nNear the limit, Claude Code runs [[compaction]]: older turns become a summary. Your job is to keep the window full of what matters.',
      points: ['`/context`: what is using the window', '`/compact [focus]`: summarize, and say what to keep', '`/clear [name]`: start fresh, keep the old one to resume', '`@path`: hand over exactly one file'] },
    { t: 'viz', h: 'How a session fills up', body: 'A 200k-token window over one long session.',
      nodes: {
        sys: { x: 110, y: 80, label: 'System + tools', w: 170, sub: '25k', kind: 'n' },
        mem: { x: 110, y: 190, label: 'CLAUDE.md', w: 170, sub: '3k', kind: 'n' },
        msg: { x: 400, y: 135, label: 'Messages', w: 170, sub: '20k', kind: 'c' },
        log: { x: 400, y: 300, label: 'build.log', w: 170, sub: '118k tokens', kind: 'd', state: 'off' },
        free: { x: 680, y: 135, label: 'Free', w: 150, sub: '152k', kind: 'a', state: 'ok' }
      },
      edges: [['sys', 'msg', { arrow: false }], ['mem', 'msg', { arrow: false }], ['msg', 'free', { arrow: false }]],
      steps: [
        { cap: 'A new session starts with the system prompt, tool definitions and CLAUDE.md, about 28k tokens.', do: [['var', 'used', '48k / 200k']] },
        { cap: 'You ask Claude to read the whole build log. 118k tokens land in Messages at once.', do: [['set', 'log', { state: 'bad' }], ['send', 'log', 'msg', '118k', 'bad'], ['set', 'msg', { sub: '151k' }], ['set', 'free', { sub: '21k', state: 'warn' }], ['var', 'used', '179k / 200k']] },
        { cap: 'At 90% every new turn competes with the log for attention. Old instructions get crowded out.', do: [['note', 'msg', 'crowded'], ['set', 'msg', { state: 'warn' }]] },
        { cap: '`/compact keep the API changes and the test commands` swaps history for a focused summary.', do: [['set', 'msg', { sub: '14k', state: 'ok' }], ['set', 'log', { state: 'off' }], ['set', 'free', { sub: '158k', state: 'ok' }], ['var', 'used', '42k / 200k']] },
        { cap: 'New unrelated task? `/clear` empties Messages. CLAUDE.md loads again, so project rules survive.', do: [['set', 'msg', { sub: '0' }], ['set', 'mem', { state: 'ok' }], ['var', 'used', '28k / 200k']] }
      ],
      predict: { at: 2, q: 'The window is at 90% and you keep working. What happens next?', options: ['Claude Code auto-compacts older turns into a summary', 'The session crashes', 'Claude starts deleting files to make room', 'Nothing: the window grows to fit'], answer: 0, why: 'Near the limit Claude Code compacts on its own. It keeps going, but a general summary can drop details you needed. Compacting yourself, with a focus, keeps the right ones.' } },
    { t: 'quiz', q: 'You finished an OAuth migration and now want to fix a CSS bug. Best move?',
      options: ['`/clear` and start the CSS task fresh', 'Keep going in the same session for continuity', '`/compact` with no instructions', 'Add the CSS details to CLAUDE.md first'], answer: 0,
      why: 'Unrelated history only adds noise and cost. `/clear oauth-migration` even names the old session so `/resume` can find it later.',
      whyNot: { 1: 'The OAuth history has nothing to do with CSS. It costs tokens on every turn and can mislead.', 2: 'Compaction keeps a summary of OAuth work you no longer need.', 3: 'CLAUDE.md is for rules every session needs, not one task\'s details.' } },
    { t: 'cmds', list: ['/context', '/compact', '/clear', '/usage', 'prompt', '@file'] },
    { t: 'play', kind: 'terminal', h: 'Try it: rescue a crowded session',
      body: 'You are deep in a session in `~/shop`. Earlier you asked Claude to read all of build.log. Answers are getting worse.',
      size: [800, 260], prompt: '>',
      welcome: 'Claude Code · ~/shop · session 2h 10m. Type / commands or a prompt.',
      init: () => ({ ctx: { system: 9000, tools: 16000, memory: 3000, messages: 151000 }, bigLog: true, cost: 2.85, looked: false, compacted: false, focus: '', cleared: false, mentioned: false, autoCompacted: false }),
      cmds: [
        { re: /^\/context(\s+all)?\s*$/i, help: '/context', desc: 'show what fills the context window', run: CC1_context },
        { re: /^\/compact(?:\s+([\s\S]*))?$/i, help: '/compact [what to keep]', desc: 'summarize the conversation', run: CC1_compact },
        { re: /^\/clear(?:\s+(\S[\s\S]*))?$/i, help: '/clear [name]', desc: 'start a new conversation', run: CC1_clear },
        { re: /^\/usage\s*$/i, help: '/usage', desc: 'cost and usage for this session', run: CC1_usage },
        { re: /^(?![/!])\S[\s\S]*$/, help: '<a prompt, e.g. explain @src/billing.js>', desc: 'ask Claude something', run: CC1_prompt }
      ],
      try: ['/context', '/compact keep the API changes and the test commands', '/usage', '/clear', 'explain @src/billing.js'],
      view: s => {
        const u = CC1_used(s), p = CC1_pct(u);
        return {
          nodes: {
            sys: { x: 110, y: 60, label: 'System + tools', w: 170, sub: CC1_k(s.ctx.system + s.ctx.tools), kind: 'n' },
            mem: { x: 110, y: 170, label: 'CLAUDE.md', w: 170, sub: CC1_k(s.ctx.memory), kind: 'n' },
            msg: { x: 400, y: 115, label: 'Messages', w: 180, sub: CC1_k(s.ctx.messages) + (s.bigLog ? ' (incl. build.log)' : ''), kind: 'c', state: s.ctx.messages > 100000 ? 'bad' : 'ok' },
            free: { x: 680, y: 115, label: 'Free', w: 150, sub: CC1_k(CC1_WIN - u), kind: 'a', state: p >= 85 ? 'warn' : 'ok' },
            bar: { x: 400, y: 225, label: p + '% used', w: 180, shape: 'pill', kind: 'b', state: p >= 85 ? 'bad' : p >= 50 ? 'warn' : 'ok' }
          },
          edges: [['sys', 'msg', { arrow: false }], ['mem', 'msg', { arrow: false }], ['msg', 'free', { arrow: false }]],
          vars: { used: CC1_k(u) + ' / 200k' }
        };
      },
      goals: [
        { text: 'Find out what is filling the window with `/context`', check: s => s.looked, solve: ['/context'] },
        { text: 'Free space but keep what matters: `/compact` with a focus', check: s => s.compacted && !!s.focus, solve: ['/compact keep the API changes and the test commands'] },
        { text: 'Switch to an unrelated task: `/clear`, then hand Claude one file with @', check: s => s.cleared && s.mentioned, solve: ['/clear', 'explain @src/billing.js'] }
      ],
      hints: ['Type `/context` and read the Largest item line.', 'Add instructions after /compact: what should the summary keep?', '`/clear`, then a prompt like `explain @src/billing.js`.'],
      done: 'A focused window gives better answers and costs less. Put standing rules for compaction in CLAUDE.md under a "# Compact instructions" heading.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** one marathon session for everything, and pasting whole logs or reading whole folders "for context".\n\n**Best practice:** one task per session, then `/clear`. Point at exact files with `@path` (big files are capped, and a folder gives a listing, not contents). Ask Claude to grep a log for the error rather than read all of it. Send broad research to a [[subagent]]: only its summary comes back.\n\n`/rewind` (or Esc twice) can also "Summarize from here" when one tangent bloated the window.',
      points: ['`/usage`: estimated cost and usage for the session', 'Disable MCP servers you do not need with `/mcp`', 'Keep CLAUDE.md short: it loads every session'] },
    { t: 'quiz', kind: 'multi', q: 'Which keep the context window healthy?',
      options: ['`/clear` between unrelated tasks', 'Delegating a codebase-wide search to a subagent', 'Pasting the full 9,000-line log so Claude has everything', '`/compact` with instructions about what to keep', 'Putting every past decision into CLAUDE.md'], answer: [0, 1, 3],
      why: 'Reset, delegate and summarize with a focus. Each keeps only what the current task needs.',
      whyNot: { 2: 'The whole log crowds out instructions. Let Claude grep it for the error.', 4: 'CLAUDE.md loads in every session. Bloating it fills every window from turn one.' } },
    { t: 'recap', points: ['The [[context window]] holds everything Claude sees; it fills with files and outputs.', '`/context` shows what is using it.', '`/compact <focus>` summarizes and keeps what you name; auto-[[compaction]] happens near the limit.', '`/clear` between tasks; `@path` for exact files.'],
      cheat: [['/context', 'what fills the window'], ['/compact keep the API changes', 'focused summary'], ['/clear oauth-migration', 'fresh start, old session named'], ['explain @src/billing.js', 'hand over one file'], ['/usage', 'cost so far']] }
  ]
};

/* ---------- Lesson 3: CLAUDE.md and memory ---------- */
const CC1_INIT_MD = '# shop\n\nOnline shop: Next.js front end, Express API in src/api.\n\n## Commands\n- `pnpm dev`: run the app on :3000\n- `pnpm test`: unit tests (Vitest)\n- `pnpm lint`: ESLint, must pass before commit\n\n## Conventions\n- TypeScript strict; no `any`\n- API handlers live in src/api/<resource>.ts\n- Money is integer cents, never floats\n';
function CC1_init(m, s) {
  if (s.fs['CLAUDE.md'] !== undefined) { s.reinit = true; return 'CLAUDE.md already exists, so /init suggests improvements instead of overwriting:\n  • Add the e2e command: `pnpm test:e2e`\n  • Mention that src/legacy is read-only'; }
  s.fs['CLAUDE.md'] = CC1_INIT_MD; s.inited = true;
  return 'Explored the repo: package.json, tsconfig.json, src/ (214 files).\nWrote CLAUDE.md (' + CC1_lines(CC1_INIT_MD) + ' lines). Review it, trim it, then commit it.';
}
function CC1_memory(m, s) {
  const fs = s.fs, row = (sc, p, extra) => '  ' + sc.padEnd(8) + p.padEnd(26) + CC1_lines(fs[p]) + ' lines' + (extra || '');
  const out = ['Memory files loaded in this session (broadest first):'];
  out.push(row('User', '~/.claude/CLAUDE.md'));
  if (fs['CLAUDE.md'] !== undefined) {
    out.push(row('Project', 'CLAUDE.md'));
    for (const l of fs['CLAUDE.md'].split('\n')) { const k = /^@(\S+)$/.exec(l.trim()); if (k) { const ok = fs[k[1]] !== undefined; out.push('    └ @' + k[1] + (ok ? '  ' + CC1_lines(fs[k[1]]) + ' lines (import)' : '  not found, skipped')); if (ok && k[1] === 'docs/testing.md') s.sawImport = true; } }
  }
  if (fs['CLAUDE.local.md'] !== undefined) { out.push(row('Local', 'CLAUDE.local.md', ' (git-ignored, just you)')); if (/5433/.test(fs['CLAUDE.local.md'])) s.sawLocal = true; }
  out.push('Auto memory: on · ~/.claude/projects/-Users-you-shop/memory/');
  if (fs['CLAUDE.md'] && /5433/.test(fs['CLAUDE.md'])) out.push('⚠ CLAUDE.md is committed: your personal port is now everyone\'s.');
  s.memo = true;
  return out.join('\n') + '\n(Simplified: the real /memory is a menu that also opens these files in your editor.)';
}
const CC1_mem = {
  id: 'cc-memory', title: 'CLAUDE.md: memory that loads every session', mins: 10, needs: 'cc-context',
  goal: 'create a project CLAUDE.md, keep personal notes out of git, and import docs instead of copying them.',
  cards: [
    { t: 'read', h: 'Every session starts from zero',
      body: 'Claude does not remember yesterday. Each session it learns your repo again: which test runner, which folder holds the API, that money is integer cents. Without help it guesses, and sometimes it guesses `npm test` in a pnpm repo.\n\n[[CLAUDE.md]] is the fix. Claude Code loads it at the start of every session, right after the system prompt. `/init` writes a first version from your repo.\n\nKeep it short: under 200 lines. It costs context in every session, and long files get followed less reliably.',
      points: ['`./CLAUDE.md` (or `./.claude/CLAUDE.md`): the project, committed', '`./CLAUDE.local.md`: just you, git-ignored', '`~/.claude/CLAUDE.md`: you, every project', '`@path` inside it: an [[import]]'] },
    { t: 'viz', h: 'Which files load, and when', body: 'You start Claude Code in `~/work/shop`.',
      nodes: {
        usr: { x: 120, y: 60, label: '~/.claude/CLAUDE.md', w: 200, sub: 'user', kind: 'n', state: 'off' },
        par: { x: 120, y: 190, label: '~/work/CLAUDE.md', w: 200, sub: 'parent folder', kind: 'n', state: 'off' },
        prj: { x: 400, y: 60, label: 'shop/CLAUDE.md', w: 190, sub: 'project', kind: 'd', state: 'off' },
        loc: { x: 400, y: 190, label: 'CLAUDE.local.md', w: 190, sub: 'local', kind: 'd', state: 'off' },
        web: { x: 660, y: 60, label: 'web/CLAUDE.md', w: 180, sub: 'subfolder', kind: 'c', state: 'off' },
        rule: { x: 660, y: 190, label: '.claude/rules/api.md', w: 200, sub: 'paths: src/api/**', kind: 'c', state: 'off' },
        ses: { x: 400, y: 315, label: 'Context window', w: 200, kind: 'a' }
      },
      edges: [['usr', 'ses', { dash: true }], ['par', 'ses', { dash: true }], ['prj', 'ses', { dash: true }], ['loc', 'ses', { dash: true }], ['web', 'ses', { dash: true }], ['rule', 'ses', { dash: true }]],
      steps: [
        { cap: 'At launch: user file first, then every CLAUDE.md from the top folder down to `shop`. They are joined, not overridden.', do: [['set', 'usr', { state: 'ok' }], ['set', 'par', { state: 'ok' }], ['set', 'prj', { state: 'ok' }], ['send', 'prj', 'ses', 'loaded']] },
        { cap: '`CLAUDE.local.md` loads right after the project file in the same folder. It is yours: git-ignored.', do: [['set', 'loc', { state: 'ok' }], ['send', 'loc', 'ses', 'loaded']] },
        { cap: '`web/CLAUDE.md` is below the start folder, so it does not load yet.', do: [['note', 'web', 'waiting']] },
        { cap: 'Claude edits `web/App.tsx`. Now `web/CLAUDE.md` loads, on demand.', do: [['set', 'web', { state: 'ok' }], ['send', 'web', 'ses', 'on demand']] },
        { cap: 'A [[rule file]] with `paths:` loads only when Claude touches a matching file, such as `src/api/cart.ts`.', do: [['set', 'rule', { state: 'ok' }], ['send', 'rule', 'ses', 'matched']] }
      ],
      predict: { at: 2, q: 'You started in `~/work/shop`. Is `web/CLAUDE.md` loaded?', options: ['Not until Claude reads or edits a file in web/', 'Yes, every CLAUDE.md in the repo loads at launch', 'Never: only the root file counts', 'Only if you import it'], answer: 0, why: 'Files above the start folder load at launch. Files in subfolders load when Claude works in that folder. This keeps monorepos from flooding the window.' } },
    { t: 'quiz', q: 'Your rule is "never commit to main". Where does it belong so it is actually enforced?',
      options: ['A hook or a permission rule; CLAUDE.md can mention it too', 'Only CLAUDE.md, in capital letters', 'CLAUDE.local.md', 'An import in CLAUDE.md'], answer: 0,
      why: 'CLAUDE.md is context, not enforcement: Claude usually follows it, but nothing guarantees it. A rule with no exceptions belongs in a [[hook]] or a deny rule.',
      whyNot: { 1: 'Capital letters raise the odds, not the guarantee.', 2: 'Local is just a private CLAUDE.md. Same advice, same lack of enforcement.', 3: 'An import is still just CLAUDE.md content.' } },
    { t: 'cmds', list: ['/init', '/memory', '!', 'cat', 'echo', 'wc', 'ls'] },
    { t: 'play', kind: 'terminal', h: 'Try it: set up memory for the shop repo',
      body: 'You are in a session in `~/shop`, which has no CLAUDE.md yet. Lines starting with `!` run in your shell.',
      size: [800, 260], prompt: '>',
      welcome: 'Claude Code · ~/shop. No CLAUDE.md found. Tip: !ls shows the files.',
      init: () => ({ fs: { '~/.claude/CLAUDE.md': '- Answer in British English\n', 'package.json': '{ "name": "shop", "scripts": { "dev": "next dev", "test": "vitest" } }\n', 'docs/testing.md': '# Testing\n\n- Unit: `pnpm test` (Vitest)\n- E2E: `pnpm test:e2e` (Playwright, needs `pnpm dev` running)\n- Fixtures live in test/fixtures; never hit the real payment API\n', '.gitignore': 'node_modules\n.env\nCLAUDE.local.md\n', 'src/api/cart.ts': 'export {}\n' }, inited: false, cattedMd: false, memo: false, sawLocal: false, sawImport: false }),
      cmds: [
        { re: /^\/init\s*$/i, help: '/init', desc: 'generate CLAUDE.md from the repo', run: CC1_init },
        { re: /^\/memory\s*$/i, help: '/memory', desc: 'list the memory files that loaded', run: CC1_memory },
        { re: /^!\s*\S[\s\S]*$/, help: '!<shell command>, e.g. !cat CLAUDE.md', desc: 'run a shell command', run(m, s) { const r = CC1_shell(m[0], s); if (/^!\s*cat\s+CLAUDE\.md\s*$/.test(m[0]) && s.fs['CLAUDE.md'] !== undefined) s.cattedMd = true; return r; } }
      ],
      try: ['/init', '!cat CLAUDE.md', '!wc -l CLAUDE.md', '!echo "My local Postgres runs on port 5433" >> CLAUDE.local.md', '!echo "@docs/testing.md" >> CLAUDE.md', '/memory', '!ls -a'],
      view: s => {
        const f = s.fs, md = f['CLAUDE.md'], imp = md && /^@docs\/testing\.md$/m.test(md), leak = md && /5433/.test(md);
        return {
          nodes: {
            usr: { x: 120, y: 60, label: '~/.claude/CLAUDE.md', w: 200, sub: '1 line', kind: 'n', state: 'ok' },
            prj: { x: 400, y: 60, label: 'CLAUDE.md', w: 170, sub: md ? CC1_lines(md) + ' lines · in git' : 'missing', kind: 'd', state: leak ? 'bad' : md ? 'ok' : 'off' },
            loc: { x: 660, y: 60, label: 'CLAUDE.local.md', w: 180, sub: f['CLAUDE.local.md'] ? 'git-ignored' : 'missing', kind: 'd', state: f['CLAUDE.local.md'] ? 'ok' : 'off' },
            imp: { x: 400, y: 200, label: 'docs/testing.md', w: 180, sub: imp ? 'imported' : 'not linked', kind: 'c', state: imp ? 'ok' : 'off' }
          },
          edges: imp ? [['prj', 'imp', { label: '@import' }]] : []
        };
      },
      goals: [
        { text: 'Generate a CLAUDE.md with `/init`, then read it', check: s => s.inited && s.cattedMd, solve: ['/init', '!cat CLAUDE.md'] },
        { text: 'Save a personal note (your Postgres runs on port 5433) where git will not see it, and confirm with `/memory`', check: s => s.sawLocal && !/5433/.test(s.fs['CLAUDE.md'] || ''), solve: ['!echo "My local Postgres runs on port 5433" >> CLAUDE.local.md', '/memory'] },
        { text: 'Pull in docs/testing.md with an import instead of copying it, and confirm with `/memory`', check: s => s.sawImport, solve: ['!echo "@docs/testing.md" >> CLAUDE.md', '/memory'] }
      ],
      hints: ['Run `/init`, then `!cat CLAUDE.md`.', 'Personal notes go in CLAUDE.local.md: append with `!echo "…" >> CLAUDE.local.md`. Check .gitignore with `!cat .gitignore`.', 'An import is a line `@docs/testing.md` in CLAUDE.md.'],
      done: 'Project file for the team, local file for you, imports for docs that already exist. When one section grows, move it to `.claude/rules/` with `paths:` so it loads only when needed.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** a 600-line CLAUDE.md with the style guide, the API docs and every past bug. It eats context in every session, and important lines get lost.\n\n**Best practice:** keep commands Claude cannot guess, conventions that differ from defaults, and gotchas. Move long topic guides into [[rule file|rule files]] with `paths:`, or into [[skill|skills]] that load on demand. Prune it like code. If Claude ignores a rule, the file is probably too long.\n\nClaude also keeps [[auto memory]]: notes it writes for itself. Toggle it in `/memory`.',
      code: '---\npaths:\n  - "src/api/**/*.ts"\n---\n# API rules\n- Validate input with zod at the handler boundary\n- Return errors as { error: { code, message } }', lang: '.claude/rules/api.md' },
    { t: 'quiz', kind: 'fill', q: 'Complete the CLAUDE.md line that imports the README: `___README.md`', answer: ['@'], placeholder: 'symbol', why: 'An [[import]] is `@` plus a path relative to the file that contains it. Imports can nest up to four hops.' },
    { t: 'recap', points: ['[[CLAUDE.md]] loads every session; `/init` writes a first one.', 'Project (committed), local (CLAUDE.local.md, git-ignored), user (`~/.claude/CLAUDE.md`).', 'Subfolder files and [[rule file|rule files]] with `paths:` load on demand.', 'Short and specific; enforce hard rules with hooks or permissions.'],
      cheat: [['/init', 'generate CLAUDE.md'], ['/memory', 'see loaded memory files, toggle auto memory'], ['@docs/testing.md', 'import inside CLAUDE.md'], ['.claude/rules/*.md + paths:', 'load guidance only where it applies']] }
  ]
};

const CC1 = { title: 'How an agent codes', desc: 'Stage 1. The agent loop and how to give it checks; the context window and how to keep it clean; CLAUDE.md as memory.', lessons: [CC1_loop, CC1_ctx, CC1_mem] };
