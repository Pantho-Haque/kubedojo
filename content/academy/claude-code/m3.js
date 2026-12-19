// Module 3: extend it. Skills and slash commands; subagents; plugins. Every top-level name starts with CC3_.

/* ---------- Lesson 7: skills ---------- */
const CC3_RELEASE = '---\nname: release\ndescription: Cut a release: changelog and version bump. Use when the user asks to release a version.\nargument-hint: [version]\ndisable-model-invocation: true\nallowed-tools:\n  - Bash(git log *)\n  - Bash(npm version *)\n---\nRelease version $ARGUMENTS.\n\nCommits since the last tag:\n!`git log --oneline v1.3.0..HEAD`\n\n1. Add a CHANGELOG.md section for $ARGUMENTS from the commits above.\n2. Run `npm version $ARGUMENTS --no-git-tag-version`.\n3. Show me the diff and stop. Do not push.\n';
const CC3_EXPLAIN = '---\nname: explain-errors\ndescription: Explain a stack trace in plain words and point to the line to fix. Use when the user pastes an error.\n---\nRead the stack trace, find the first frame in our code, open that file and explain the cause in two sentences.\n';
const CC3_DEPLOY = '---\nname: deploy\ndescription: Deploy the shop to an environment. Use when the user asks to deploy.\nargument-hint: [environment]\ndisable-model-invocation: true\n---\nDeploy to $ARGUMENTS: run `pnpm build`, then `./scripts/deploy.sh $ARGUMENTS`, then check /healthz.\n';
const CC3_LOG = '9f2c1ab Add gift cards\n41d0e77 Fix cart rounding for 3-decimal currencies\nc7a9e02 Faster product search';
const CC3_fm = text => { const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text || ''); const o = {}; if (!m) return { meta: o, body: text || '' }; for (const l of m[1].split('\n')) { const k = /^([\w-]+):\s*(.*)$/.exec(l); if (k) o[k[1]] = k[2]; } return { meta: o, body: m[2] }; };
const CC3_skillsOf = fs => Object.keys(fs).map(p => /^\.claude\/skills\/([^/]+)\/SKILL\.md$/.exec(p)).filter(Boolean).map(m => ({ name: m[1], path: m[0], kind: 'skill' }));
const CC3_cmdsOf = fs => Object.keys(fs).map(p => /^\.claude\/commands\/([^/]+)\.md$/.exec(p)).filter(Boolean).map(m => ({ name: m[1], path: m[0], kind: 'command' }));
function CC3_skills(m, s) {
  s.listed = true;
  const row = x => { const f = CC3_fm(s.fs[x.path]).meta, d = (f.description || '').slice(0, 44); return '  /' + (x.name + (f['argument-hint'] ? ' ' + f['argument-hint'] : '')).padEnd(20) + d.padEnd(46) + (f['disable-model-invocation'] === 'true' ? 'you only' : 'you or Claude'); };
  const sk = CC3_skillsOf(s.fs), cm = CC3_cmdsOf(s.fs);
  return 'Project skills (.claude/skills)\n' + sk.map(row).join('\n') + (cm.length ? '\nCommands (.claude/commands, still supported)\n' + cm.map(row).join('\n') : '') + '\n(Simplified listing. Only each description sits in context until a skill runs.)';
}
function CC3_invoke(m, s) {
  const name = m[1], args = (m[2] || '').trim(), x = CC3_skillsOf(s.fs).concat(CC3_cmdsOf(s.fs)).find(k => k.name === name);
  if (!x) {
    const stray = Object.keys(s.fs).find(p => p === '.claude/skills/' + name + '.md');
    return { err: 'Unknown command: /' + name + (stray ? '\n' + stray + ' is not loaded: a skill is a folder that holds SKILL.md, e.g. .claude/skills/' + name + '/SKILL.md' : '') };
  }
  const { meta, body } = CC3_fm(s.fs[x.path]);
  let text = body.replace(/\$ARGUMENTS/g, args), injected = '';
  text = text.replace(/!`([^`]+)`/g, (_, c) => { injected += '  !`' + c + '` →\n' + (/^git log/.test(c) ? CC3_LOG : '(output)').replace(/^/gm, '    ') + '\n'; return /^git log/.test(c) ? CC3_LOG : '(output)'; });
  if (!body.includes('$ARGUMENTS') && args) text += '\nARGUMENTS: ' + args;
  if (name === 'release' && args) s.released = true;
  if (name === 'deploy' && args) s.deployed = true;
  return 'Running /' + name + (args ? ' with arguments "' + args + '"' : '') + (meta['argument-hint'] && !args ? '\n⚠ No arguments given (argument-hint: ' + meta['argument-hint'] + '): $ARGUMENTS is empty.' : '') +
    (injected ? '\nShell injection ran first:\n' + injected.replace(/\n$/, '') : '') +
    '\nPrompt Claude receives:\n' + text.trim().replace(/^/gm, '  ') +
    (meta['allowed-tools'] !== undefined ? '\nWhile this skill runs, its allowed-tools work without prompts.' : '');
}
const CC3_skill = {
  id: 'cc-skills', title: 'Skills: reusable know-how as slash commands', mins: 11, needs: 'cc-hooks',
  goal: 'write and run skills with arguments and shell injection, and fix a skill that does not load.',
  cards: [
    { t: 'read', h: 'You type the same release prompt every Friday',
      body: '"Look at commits since the last tag, write the changelog, bump the version, do not push." Twenty lines, retyped and slightly different each time.\n\nA [[skill]] packages it. It is a folder with a `SKILL.md`: front matter, then instructions. You run it as `/release 1.4.0`, or Claude loads it on its own when the `description` matches the task.\n\nSkills are cheap: only the description sits in context until one runs. Put long reference files and scripts in the folder, and they load only when needed.',
      points: ['`.claude/skills/<name>/SKILL.md`: project, shared in git', '`~/.claude/skills/<name>/SKILL.md`: personal, every project', '`$ARGUMENTS`: what you typed after the name', '!`command`: runs first, output pasted in'] },
    { t: 'viz', h: 'What happens when you type `/release 1.4.0`', body: 'The skill file goes through three steps before Claude sees it.',
      nodes: {
        you: { x: 90, y: 190, label: '/release 1.4.0', w: 150, kind: 'a' },
        file: { x: 320, y: 70, label: 'SKILL.md', w: 160, sub: 'front matter + body', kind: 'd' },
        args: { x: 320, y: 190, label: '$ARGUMENTS', w: 140, sub: '→ 1.4.0', kind: 'b', state: 'off' },
        sh: { x: 320, y: 310, label: '!`git log …`', w: 150, sub: 'runs first', kind: 'b', state: 'off' },
        llm: { x: 600, y: 190, label: 'Claude', w: 120, sub: 'one prompt', kind: 'c', state: 'off' }
      },
      edges: [['you', 'file'], ['file', 'args', { dash: true }], ['args', 'sh', { dash: true }], ['sh', 'llm'], ['args', 'llm', { dash: true }]],
      steps: [
        { cap: 'Claude Code finds `.claude/skills/release/SKILL.md`. The folder name is the command name.', do: [['send', 'you', 'file', 'lookup'], ['set', 'file', { state: 'ok' }]] },
        { cap: 'Every `$ARGUMENTS` in the body becomes `1.4.0`.', do: [['set', 'args', { state: 'ok' }], ['send', 'file', 'args', 'substitute']] },
        { cap: 'Each !`command` runs in your shell now, and its output replaces the line.', do: [['set', 'sh', { state: 'ok', sub: '3 commits' }], ['send', 'args', 'sh', 'run']] },
        { cap: 'Claude gets one finished prompt with real commit data. It never ran `git log` itself.', do: [['set', 'llm', { state: 'ok' }], ['send', 'sh', 'llm', 'prompt']] },
        { cap: '`disable-model-invocation: true` means only you can start it. Claude will never release on its own.', do: [['note', 'file', 'you only'], ['var', 'invocation', 'user only']] }
      ],
      predict: { at: 2, q: 'Who runs `git log` in the !`git log …` line?', options: ['Claude Code, before Claude reads the prompt', 'Claude, as its first tool call', 'Nobody: it is just text', 'Git hooks'], answer: 0, why: 'Shell injection is preprocessing. The output is pasted into the prompt, so Claude starts with the facts and spends no tool calls getting them.' } },
    { t: 'quiz', q: 'You want a `/deploy` skill that Claude must never start on its own. Which front matter does it?',
      options: ['disable-model-invocation: true', 'user-invocable: false', 'context: fork', 'allowed-tools: none'], answer: 0,
      why: 'With `disable-model-invocation: true` only you can run it, by typing `/deploy`. Use it for anything with side effects.',
      whyNot: { 1: 'That is the opposite: hidden from you, usable only by Claude.', 2: 'That runs the skill in a subagent. It says nothing about who may start it.', 3: '`allowed-tools` pre-approves tools while the skill runs. It does not control invocation.' } },
    { t: 'cmds', list: ['/skills', '/skill-name', '!', 'cat', 'ls', 'mkdir', 'mv'] },
    { t: 'play', kind: 'terminal', h: 'Try it: run and fix the shop\'s skills',
      body: 'A session in `~/shop`. The repo has a release skill, an older-style command, and a deploy skill someone saved in the wrong place.',
      size: [800, 260], prompt: '>',
      welcome: 'Claude Code · ~/shop. Tip: !ls .claude/skills',
      init: () => ({ fs: { '.claude/skills/release/SKILL.md': CC3_RELEASE, '.claude/skills/explain-errors/SKILL.md': CC3_EXPLAIN, '.claude/skills/deploy.md': CC3_DEPLOY, '.claude/commands/changelog.md': '---\ndescription: Summarize unreleased commits as a changelog draft\n---\nSummarize commits since the last tag as changelog bullets.\n' }, dirs: [], listed: false, cattedRelease: false, released: false, deployed: false }),
      cmds: [
        { re: /^\/skills\s*$/i, help: '/skills', desc: 'list skills and commands', run: CC3_skills },
        { re: /^\/([a-z][\w-]*)(?:\s+([\s\S]*))?$/i, help: '/<skill-name> [arguments]', desc: 'run a skill', run: CC3_invoke },
        { re: /^!\s*\S[\s\S]*$/, help: '!<shell command>, e.g. !ls .claude/skills', desc: 'run a shell command', run(m, s) { const r = CC1_shell(m[0], s); if (/^!\s*cat\s+\.claude\/skills\/release\/SKILL\.md\s*$/.test(m[0])) s.cattedRelease = true; return r; } }
      ],
      try: ['/skills', '!cat .claude/skills/release/SKILL.md', '/release 1.4.0', '/deploy staging', '!ls .claude/skills', '!mkdir -p .claude/skills/deploy', '!mv .claude/skills/deploy.md .claude/skills/deploy/SKILL.md'],
      view: s => {
        const sk = CC3_skillsOf(s.fs).map(x => x.name), stray = s.fs['.claude/skills/deploy.md'] !== undefined;
        return {
          nodes: {
            rel: { x: 130, y: 60, label: '/release', w: 150, sub: s.released ? 'ran with 1.4.0' : 'you only', kind: 'd', state: s.released ? 'ok' : undefined },
            exp: { x: 400, y: 60, label: '/explain-errors', w: 170, sub: 'you or Claude', kind: 'd' },
            cl: { x: 660, y: 60, label: '/changelog', w: 150, sub: '.claude/commands', kind: 'n' },
            dep: { x: 400, y: 200, label: stray ? 'deploy.md' : '/deploy', w: 170, sub: stray ? 'not a folder: ignored' : sk.includes('deploy') ? (s.deployed ? 'ran' : 'loaded') : 'missing', kind: 'd', state: stray ? 'bad' : s.deployed ? 'ok' : 'warn' }
          },
          edges: []
        };
      },
      goals: [
        { text: 'List the skills with `/skills`, then read the release skill\'s SKILL.md', check: s => s.listed && s.cattedRelease, solve: ['/skills', '!cat .claude/skills/release/SKILL.md'] },
        { text: 'Run the release skill for version 1.4.0 and see what Claude receives', check: s => s.released, solve: ['/release 1.4.0'] },
        { text: 'Fix it: make `/deploy staging` work by moving the file into a skill folder', check: s => s.deployed, solve: ['!mkdir -p .claude/skills/deploy', '!mv .claude/skills/deploy.md .claude/skills/deploy/SKILL.md', '/deploy staging'] }
      ],
      hints: ['`/skills` lists them. The file is at .claude/skills/release/SKILL.md.', 'Type `/release` followed by the version.', 'Make a folder `.claude/skills/deploy` and move the file inside it as `SKILL.md`.'],
      done: 'Files in `.claude/commands/` still work, but skills add a folder for scripts and references, and win if both have the same name.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** a vague description ("Helps with releases") and 900 lines of instructions in one SKILL.md.\n\n**Best practice:** the description decides when Claude loads the skill, so say what it does and when to use it. Keep SKILL.md under 500 lines; move references into separate files in the folder and link them. Use `disable-model-invocation: true` for anything with side effects, and `allowed-tools` to pre-approve only what the skill needs.\n\n`context: fork` runs a skill in a [[subagent]] with a clean window. Claude Code also ships bundled skills, such as `/code-review` and `/simplify`.',
      code: '.claude/skills/release/\n├── SKILL.md          # front matter + steps\n├── changelog-style.md # loaded only when SKILL.md points to it\n└── scripts/\n    └── bump.sh       # run by Claude, not loaded into context', lang: 'a skill folder' },
    { t: 'quiz', kind: 'multi', q: 'Which are true about skills?',
      options: ['Only the description is in context until the skill runs', '`$ARGUMENTS` is replaced with what you typed after the name', 'Claude can load a skill on its own unless invocation is disabled for it', 'A skill must be a single .md file in .claude/skills/'], answer: [0, 1, 2],
      why: 'Descriptions are always visible, bodies load on use, and arguments are substituted. Claude picks skills by description unless you disable model invocation.',
      whyNot: { 3: 'A skill is a folder that holds SKILL.md. A loose .md file in .claude/skills/ is not loaded, which is exactly the deploy bug.' } },
    { t: 'recap', points: ['A [[skill]] is a folder with SKILL.md; the folder name is the [[slash command]].', '`$ARGUMENTS` and !`command` are filled in before Claude reads it.', 'The description decides auto-loading; `disable-model-invocation` keeps side effects manual.', '`.claude/commands/*.md` still works; skills add folders and win name clashes.'],
      cheat: [['.claude/skills/release/SKILL.md', 'project skill → /release'], ['/release 1.4.0', 'run with arguments'], ['!`git log --oneline v1.3.0..HEAD`', 'inject command output'], ['disable-model-invocation: true', 'only you can run it']] }
  ]
};

/* ---------- Lesson 8: subagents ---------- */
const CC3_sim = v => {
  const base = 20000, per = 600, n = v.files, sub = v.sub, par = sub && v.par;
  const main = sub ? base + (par ? 7500 : 2500) : base + n * per + 3000;
  const subCtx = sub ? 9000 + Math.round(n * per / (par ? 3 : 1)) : 0;
  const time = Math.round(sub && par ? n * 0.3 / 3 + 10 : n * 0.3 + (sub ? 5 : 0));
  const total = sub ? main + subCtx * (par ? 3 : 1) : main;
  return { main, mainPct: Math.min(100, Math.round(main / 2000)), compacted: main > 190000, subCtx, n: sub ? (par ? 3 : 1) : 0, time, total };
};
const CC3_sub = {
  id: 'cc-subagents', title: 'Subagents: fresh context for side quests', mins: 10, needs: 'cc-skills',
  goal: 'delegate research to subagents to keep the main context clean, define your own, and know what parallel work costs.',
  cards: [
    { t: 'read', h: '"Where is the price rounded?" cost you half the window',
      body: 'You asked one question. Claude grepped, opened 40 files and read them all. The answer was two lines, but every file it read now sits in your [[context window]] for the rest of the session.\n\nA [[subagent]] is a separate Claude with its own fresh window. It does the digging and returns only its final answer. The main conversation pays for a summary, not the search.\n\nClaude Code ships built-in ones: **[[Explore]]** (fast, read-only search), **Plan** (research in plan mode) and **general-purpose** (any multi-step task). You can define your own.',
      points: ['Ask: "use a subagent to find every place prices are rounded"', 'Subagents do not see your conversation history', 'Only the final message comes back', 'Define your own in `.claude/agents/*.md`'] },
    { t: 'viz', h: 'Main session vs. subagent', body: 'Find every caller of `roundPrice` in a 300-file repo.',
      nodes: {
        main: { x: 140, y: 190, label: 'Main session', w: 170, sub: '22k used', kind: 'a' },
        ex: { x: 420, y: 190, label: 'Explore', w: 140, sub: 'fresh window', kind: 'b', state: 'off' },
        repo: { x: 680, y: 190, label: '300 files', w: 130, shape: 'db', kind: 'n' },
        sum: { x: 420, y: 320, label: 'Summary', w: 140, sub: '7 call sites', kind: 'd', state: 'off' }
      },
      edges: [['main', 'ex', { dash: true }], ['ex', 'repo', { dash: true }], ['ex', 'sum', { dash: true }], ['sum', 'main', { dash: true }]],
      steps: [
        { cap: 'Claude decides this is a search job and delegates it to the Explore subagent with a task description.', do: [['set', 'ex', { state: 'active' }], ['send', 'main', 'ex', 'task: find callers']] },
        { cap: 'Explore greps and reads 40 files. 150k tokens land in its window, not yours.', do: [['send', 'ex', 'repo', 'Grep, Read ×40'], ['set', 'ex', { sub: '150k used' }]] },
        { cap: 'It writes a short report: seven call sites with file:line.', do: [['set', 'sum', { state: 'ok' }], ['send', 'ex', 'sum', 'final message']] },
        { cap: 'Only the report enters the main window. Its context grew by about 2k tokens.', do: [['send', 'sum', 'main', '2k tokens'], ['set', 'main', { sub: '24k used', state: 'ok' }], ['set', 'ex', { state: 'off', sub: 'done' }]] },
        { cap: 'The subagent\'s window is thrown away. To keep notes across runs, give it `memory: project`.', do: [['note', 'ex', 'discarded']] }
      ],
      predict: { at: 1, q: 'Explore read 150k tokens of files. How much does your main window grow?', options: ['About the size of its final report', '150k', 'Half of it', 'Nothing at all'], answer: 0, why: 'Only the final message returns. That is the whole point: a subagent spends its own context so yours stays clean.' } },
    { t: 'quiz', q: 'You tell a subagent "fix the bug we discussed". Why does it fail?',
      options: ['It does not see the conversation, only the task it was given', 'Subagents cannot edit files', 'It needs plan mode first', 'It has a 10-turn limit'], answer: 0,
      why: 'A subagent starts fresh. Put everything it needs in the task: the symptom, the files and how to verify. (A fork via `/subtask` is the exception: it inherits the conversation.)',
      whyNot: { 1: 'general-purpose and custom agents can edit. Only Explore and Plan are read-only.', 2: 'Plan mode has nothing to do with delegation.', 3: 'There is no fixed limit unless you set `maxTurns`.' } },
    { t: 'cmds', list: ['/agents', 'claude'] },
    { t: 'play', kind: 'controls', h: 'Try it: where should the search run?',
      body: 'Claude must find every caller of a function. Choose the repo size and where the search runs. Main window: 200k tokens.',
      size: [800, 260],
      init: () => ({ v: { files: 50, sub: false, par: false }, sawFull: false, sawLean: false, sawPar: false }),
      controls: [
        { id: 'files', type: 'range', label: 'Files to search', min: 50, max: 600, step: 50, value: 50 },
        { id: 'sub', type: 'toggle', label: 'Delegate to a subagent' },
        { id: 'par', type: 'toggle', label: 'Split across 3 subagents in parallel' }
      ],
      update(s) {
        const r = CC3_sim(s.v);
        if (!s.v.sub && s.v.files >= 300 && r.mainPct >= 90) s.sawFull = true;
        if (s.v.sub && !s.v.par && s.v.files >= 300 && r.mainPct < 15) s.sawLean = true;
        if (s.v.sub && s.v.par && s.v.files >= 300) s.sawPar = true;
      },
      readout: s => { const r = CC3_sim(s.v); return [['Main window', r.mainPct + '%' + (r.compacted ? ' (auto-compacts!)' : '')], ['Subagents', r.n ? r.n + ' × ' + CC1_k(r.subCtx) + ' tokens' : 'none'], ['Wall time', '~' + r.time + ' s'], ['Total tokens billed', CC1_k(r.total)]].concat(s.v.par && !s.v.sub ? [['Note', 'parallel needs "Delegate" on']] : []); },
      view: s => {
        const r = CC3_sim(s.v), nodes = { main: { x: 140, y: 120, label: 'Main', w: 130, sub: r.mainPct + '% full', kind: 'a', state: r.mainPct >= 85 ? 'bad' : r.mainPct >= 50 ? 'warn' : 'ok' }, repo: { x: 680, y: 120, label: s.v.files + ' files', w: 130, shape: 'db', kind: 'n' } }, edges = [];
        if (!r.n) edges.push(['main', 'repo', { label: 'reads all', tone: r.mainPct >= 85 ? 'bad' : undefined }]);
        for (let i = 0; i < r.n; i++) { const id = 's' + i, y = r.n === 1 ? 120 : 40 + i * 80; nodes[id] = { x: 410, y, label: 'subagent ' + (i + 1), w: 140, sub: CC1_k(r.subCtx), kind: 'b', state: 'ok' }; edges.push(['main', id, { dash: true }], [id, 'repo']); }
        return { nodes, edges, vars: { time: r.time + ' s', tokens: CC1_k(r.total) } };
      },
      goals: [
        { text: 'Search 300 files in the main session and watch the window fill up', check: s => s.sawFull, solve: [{ files: 300 }] },
        { text: 'Delegate the same search to one subagent: main stays under 15%', check: s => s.sawLean, solve: [{ sub: true }] },
        { text: 'Split it across 3 parallel subagents. Faster, but compare the total tokens', check: s => s.sawPar, solve: [{ par: true }] }
      ],
      hints: ['Drag Files to 300 with delegation off.', 'Switch on "Delegate to a subagent".', 'Switch on parallel and compare Wall time and Total tokens with the previous run.'],
      done: 'Parallel subagents finish sooner but each pays its own startup and reading, so the bill goes up. Use them when the parts are truly independent.' },
    { t: 'read', h: 'Define your own subagent',
      body: 'A subagent is a markdown file with front matter in `.claude/agents/` (project) or `~/.claude/agents/` (personal). Only `name` and `description` are required. The description tells Claude when to delegate. Limit `tools` to what the job needs, and pick a cheaper `model` for simple work.\n\nAsk for it by name ("have the security-reviewer check my diff"), run a whole session as it with `claude --agent security-reviewer`, or pass agents for one run with `--agents \'{…}\'`. `/agents` reminds you where the files live.',
      code: '---\nname: security-reviewer\ndescription: Reviews a diff for security problems. Use after changes to auth, payments or input handling.\ntools: Read, Grep, Glob\nmodel: sonnet\n---\nYou are a security reviewer. Check the changed code for injection,\nauth bypass, secrets in code and unsafe deserialization.\nReport each finding as file:line, severity and a fix. Do not edit files.', lang: '.claude/agents/security-reviewer.md' },
    { t: 'quiz', kind: 'multi', q: 'Good jobs for a subagent?',
      options: ['Search a large codebase for every use of an API', 'Review a finished diff with fresh eyes', 'Make a one-line fix in a file already open in the conversation', 'Read 30 pages of docs and summarize the parts you need'], answer: [0, 1, 3],
      why: 'Subagents shine when the work is big and the result is small, or when a fresh, unbiased context helps, as in review.',
      whyNot: { 2: 'The context is already loaded. Delegating would re-read everything for a one-line change.' } },
    { t: 'recap', points: ['A [[subagent]] works in its own fresh window and returns only its final message.', 'Built-ins: [[Explore]] (read-only search), Plan, general-purpose.', 'Custom: `.claude/agents/<name>.md` with name, description, tools, model.', 'Parallel subagents save time but cost more tokens.'],
      cheat: [['"use a subagent to find …"', 'delegate in plain words'], ['.claude/agents/<name>.md', 'define a project subagent'], ['claude --agent security-reviewer', 'run a session as an agent'], ['/agents', 'where to manage them']] }
  ]
};

/* ---------- Lesson 9: plugins ---------- */
const CC3_CATALOG = {
  'acme/claude-plugins': { name: 'acme-tools', plugins: {
    'pr-review': { version: '2.1.0', desc: 'PR review workflow', skills: ['review-pr'], agents: ['security-reviewer'], hooks: ['PostToolUse: format'], mcp: [], tokens: 1400 },
    'db-kit': { version: '1.0.3', desc: 'Postgres helpers', skills: ['migrate', 'explain-query'], agents: [], hooks: [], mcp: ['postgres'], tokens: 2900 } } }
};
const CC3_SCOPES = ['user', 'project', 'local'];
function CC3_plugin(m, s) {
  const a = CC1_argv(m[0]); a.splice(0, 2);
  const sub = a.shift();
  if (sub === 'marketplace') {
    const op = a.shift();
    if (op === 'add') {
      let scope = 'user', src = null;
      for (let i = 0; i < a.length; i++) { if (a[i] === '--scope') scope = a[++i]; else if (a[i] === '--json') {} else if (/^-/.test(a[i])) return { err: 'error: unknown option \'' + a[i] + '\'' }; else src = a[i]; }
      if (!src) return { err: 'error: missing required argument \'source\'' };
      if (!CC3_SCOPES.includes(scope)) return { err: 'error: invalid scope "' + scope + '". Use user, project or local' };
      const cat = CC3_CATALOG[src.replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '')];
      if (!cat) return { err: 'Failed to add marketplace: no .claude-plugin/marketplace.json found at ' + src };
      if (s.markets[cat.name]) return { err: 'Marketplace ' + cat.name + ' is already added' };
      s.markets[cat.name] = { src, scope };
      return 'Added marketplace ' + cat.name + ' from ' + src + ' (' + Object.keys(cat.plugins).length + ' plugins) in ' + scope + ' settings';
    }
    if (op === 'list') { const k = Object.keys(s.markets); return k.length ? k.map(n => '  ' + n + '  ' + s.markets[n].src).join('\n') : 'No marketplaces added. Add one with: claude plugin marketplace add <source>'; }
    return { err: 'Unknown command "claude plugin marketplace ' + (op || '') + '". Try: add, list, remove, update' };
  }
  const findCat = mk => Object.values(CC3_CATALOG).find(c => c.name === mk && s.markets[mk]);
  if (sub === 'install' || sub === 'i') {
    let scope = 'user', id = null;
    for (let i = 0; i < a.length; i++) { if (a[i] === '-s' || a[i] === '--scope') scope = a[++i]; else if (a[i] === '-y' || a[i] === '--yes' || a[i] === '--json') {} else if (/^-/.test(a[i])) return { err: 'error: unknown option \'' + a[i] + '\'' }; else id = a[i]; }
    if (!id) return { err: 'error: missing required argument \'plugin\'' };
    if (!CC3_SCOPES.includes(scope)) return { err: 'error: invalid scope "' + scope + '". Use user, project or local' };
    const [name, mk] = id.split('@'), cat = mk ? findCat(mk) : Object.values(CC3_CATALOG).find(c => s.markets[c.name] && c.plugins[name]);
    if (!cat || !cat.plugins[name]) return { err: 'Plugin ' + id + ' not found in any added marketplace. Add one first: claude plugin marketplace add <source>' };
    if (s.installed[name]) return { err: name + ' is already installed (' + s.installed[name].scope + ' scope)' };
    s.installed[name] = { scope, on: true, mk: cat.name, v: cat.plugins[name].version };
    return 'Installed ' + name + '@' + cat.name + ' ' + cat.plugins[name].version + ' at ' + scope + ' scope' + (scope === 'project' ? ' (.claude/settings.json: teammates get it after they trust the repo)' : '') + '\nIt loads in your next session. Its skills run as /' + name + ':<skill>.';
  }
  if (sub === 'list') { const k = Object.keys(s.installed); return k.length ? k.map(n => '  ' + n + '@' + s.installed[n].mk + '  ' + s.installed[n].v + '  ' + s.installed[n].scope + '  ' + (s.installed[n].on ? 'enabled' : 'disabled')).join('\n') : 'No plugins installed.'; }
  if (sub === 'details') {
    const name = (a[0] || '').split('@')[0], p = Object.values(CC3_CATALOG).map(c => c.plugins[name]).find(Boolean);
    if (!p) return { err: 'Plugin ' + (a[0] || '') + ' not found' };
    if (name === 'pr-review') s.detailed = true;
    return name + ' ' + p.version + ': ' + p.desc + '\n  Skills   ' + (p.skills.map(x => '/' + name + ':' + x).join(', ') || '–') + '\n  Agents   ' + (p.agents.join(', ') || '–') + '\n  Hooks    ' + (p.hooks.join(', ') || '–') + '\n  MCP      ' + (p.mcp.join(', ') || '–') + '\n  Projected context cost: ~' + CC1_k(p.tokens) + ' tokens per session\n⚠ Hooks and MCP servers run code on your machine. Read them before you enable a plugin.';
  }
  if (sub === 'enable' || sub === 'disable') { const n = (a[0] || '').split('@')[0]; if (!s.installed[n]) return { err: 'Plugin ' + (a[0] || '') + ' is not installed' }; s.installed[n].on = sub === 'enable'; return (sub === 'enable' ? 'Enabled ' : 'Disabled ') + n; }
  if (sub === 'uninstall' || sub === 'remove') { const n = (a[0] || '').split('@')[0]; if (!s.installed[n]) return { err: 'Plugin ' + (a[0] || '') + ' is not installed' }; delete s.installed[n]; return 'Uninstalled ' + n; }
  if (sub === 'validate') {
    const p = (a[0] || '').replace(/\/$/, ''); if (!p) return { err: 'error: missing required argument \'path\'' };
    if (p !== './my-plugin' && p !== 'my-plugin') return { err: 'No plugin or marketplace manifest found at ' + p };
    s.validated = true;
    return 'Validating ./my-plugin\n  ✔ .claude-plugin/plugin.json (name: my-plugin, version 0.1.0)\n  ✔ skills/standup/SKILL.md\n  ✔ agents/triage.md\nValidation passed';
  }
  return { err: 'Unknown command "claude plugin ' + (sub || '') + '". Try: marketplace, install, list, details, enable, disable, uninstall, validate' };
}
function CC3_pluginDir(m, s) {
  const a = CC1_argv(m[0]).slice(1), i = a.indexOf('--plugin-dir'), p = i >= 0 ? (a[i + 1] || '').replace(/\/$/, '') : '';
  if (!p) return { err: 'error: option \'--plugin-dir <path>\' argument missing' };
  if (p !== './my-plugin' && p !== 'my-plugin') return { err: 'Plugin directory not found: ' + p };
  s.devLoaded = true;
  return 'Claude Code · ~/shop · plugin my-plugin loaded from ./my-plugin for this session only\n/my-plugin:standup is available. (Session closed; back to your shell.)';
}
const CC3_plug = {
  id: 'cc-plugins', title: 'Plugins: share a whole setup', mins: 10, needs: 'cc-subagents',
  goal: 'install plugins from a marketplace at the right scope, check what they load, and test your own before sharing.',
  cards: [
    { t: 'read', h: 'Your team\'s setup lives in five places',
      body: 'Skills in one repo, a review agent in someone\'s home folder, a format hook pasted into Slack, an [[MCP]] server only one person has configured. New teammates get half of it.\n\nA [[plugin]] bundles all of it: skills, agents, hooks and MCP servers, described by `.claude-plugin/plugin.json`. Plugins are published in a [[marketplace]] (a git repo or URL), and installed with one command at user, project or local scope.\n\nInstall at **project** scope and it is recorded in `.claude/settings.json`, so everyone who trusts the repo gets the same tools.',
      points: ['`claude plugin marketplace add owner/repo`', '`claude plugin install name@marketplace -s project`', '`claude plugin details name`: what it loads and costs', '`claude --plugin-dir ./dir`: try one for a session'] },
    { t: 'viz', h: 'From marketplace to every teammate', body: 'Installing the `pr-review` plugin for the shop team.',
      nodes: {
        mk: { x: 110, y: 190, label: 'acme-tools', w: 150, sub: 'marketplace', kind: 'n' },
        pl: { x: 330, y: 190, label: 'pr-review', w: 140, sub: 'plugin 2.1.0', kind: 'd', state: 'off' },
        sk: { x: 560, y: 60, label: 'skill', w: 110, sub: '/review-pr', kind: 'c', state: 'off' },
        ag: { x: 560, y: 150, label: 'agent', w: 110, sub: 'reviewer', kind: 'c', state: 'off' },
        hk: { x: 560, y: 240, label: 'hook', w: 110, sub: 'format', kind: 'c', state: 'off' },
        team: { x: 560, y: 330, label: 'settings.json', w: 150, sub: 'project scope', kind: 'b', state: 'off' }
      },
      edges: [['mk', 'pl'], ['pl', 'sk', { dash: true }], ['pl', 'ag', { dash: true }], ['pl', 'hk', { dash: true }], ['pl', 'team', { dash: true }]],
      steps: [
        { cap: 'Add the marketplace once. Claude Code reads its catalog of plugins.', do: [['send', 'mk', 'pl', 'catalog'], ['set', 'mk', { state: 'ok' }]] },
        { cap: '`install pr-review@acme-tools -s project` downloads it and records it in the project settings.', do: [['set', 'pl', { state: 'ok' }], ['set', 'team', { state: 'ok' }], ['send', 'pl', 'team', 'enabledPlugins']] },
        { cap: 'Next session, its parts load: a skill, an agent and a hook.', do: [['set', 'sk', { state: 'ok' }], ['set', 'ag', { state: 'ok' }], ['set', 'hk', { state: 'warn' }]] },
        { cap: 'Plugin skills are namespaced: `/pr-review:review-pr`. Two plugins can never clash.', do: [['note', 'sk', '/pr-review:review-pr']] },
        { cap: 'The hook runs code on every machine that enables the plugin. Review it like a dependency.', do: [['note', 'hk', 'runs code']] }
      ],
      predict: { at: 2, q: 'A teammate pulls the repo with the project-scoped plugin. What do they need to do?', options: ['Trust the repo; the plugin is then installed for them', 'Nothing, it runs silently', 'Copy the plugin folder by hand', 'Install the marketplace in user scope'], answer: 0, why: 'Project settings apply after the workspace is trusted, so nobody gets surprise hooks from a cloned repo.' } },
    { t: 'quiz', q: 'Which file makes a folder a plugin?',
      options: ['.claude-plugin/plugin.json', 'SKILL.md', '.mcp.json', 'package.json'], answer: 0,
      why: 'The manifest names the plugin and its version. Skills, agents, hooks and .mcp.json sit next to it in their usual folders.',
      whyNot: { 1: 'SKILL.md defines one skill, which can live inside a plugin.', 2: '.mcp.json declares MCP servers, which a plugin may include.', 3: 'package.json is for npm. Claude Code does not read it to find plugins.' } },
    { t: 'cmds', list: ['claude plugin marketplace add', 'claude plugin marketplace list', 'claude plugin install', 'claude plugin list', 'claude plugin details', 'claude plugin enable', 'claude plugin disable', 'claude plugin uninstall', 'claude plugin validate', 'claude', 'cat'] },
    { t: 'play', kind: 'terminal', h: 'Try it: set the team up with plugins',
      body: 'You are in `~/shop`. The marketplace `acme/claude-plugins` has `pr-review` and `db-kit`. You also wrote `./my-plugin`.',
      size: [800, 260], prompt: '~/shop $',
      welcome: 'No marketplaces added yet. Try: claude plugin marketplace add acme/claude-plugins',
      init: () => ({ markets: {}, installed: {}, detailed: false, cattedEnabled: false, validated: false, devLoaded: false }),
      cmds: [
        { re: /^claude\s+plugins?(\s+[\s\S]*)?$/i, help: 'claude plugin marketplace|install|list|details|enable|disable|uninstall|validate …', desc: 'manage plugins', run: CC3_plugin },
        { re: /^claude\s+[\s\S]*--plugin-dir[\s\S]*$/i, help: 'claude --plugin-dir ./my-plugin', desc: 'start a session with a local plugin', run: CC3_pluginDir },
        { re: /^cat\s+(\S+)$/i, help: 'cat .claude/settings.json', desc: 'print the project settings', run(m, s) {
          if (m[1] !== '.claude/settings.json') return { err: 'cat: ' + m[1] + ': No such file or directory' };
          const en = {}; for (const [n, p] of Object.entries(s.installed)) if (p.scope === 'project') en[n + '@' + p.mk] = p.on;
          if (en['pr-review@acme-tools'] !== undefined) s.cattedEnabled = true;
          return JSON.stringify({ permissions: { allow: ['Bash(npm run *)'] }, enabledPlugins: en }, null, 2);
        } }
      ],
      try: ['claude plugin marketplace add acme/claude-plugins', 'claude plugin install pr-review@acme-tools -s project', 'claude plugin list', 'claude plugin details pr-review', 'cat .claude/settings.json', 'claude plugin validate ./my-plugin', 'claude --plugin-dir ./my-plugin'],
      view: s => {
        const inst = n => s.installed[n];
        return {
          nodes: {
            mk: { x: 120, y: 60, label: 'acme-tools', w: 150, sub: s.markets['acme-tools'] ? 'added' : 'not added', kind: 'n', state: s.markets['acme-tools'] ? 'ok' : 'off' },
            pr: { x: 400, y: 60, label: 'pr-review', w: 150, sub: inst('pr-review') ? inst('pr-review').scope + ' scope' : 'not installed', kind: 'd', state: inst('pr-review') ? (inst('pr-review').scope === 'project' ? 'ok' : 'warn') : 'off' },
            db: { x: 660, y: 60, label: 'db-kit', w: 140, sub: inst('db-kit') ? inst('db-kit').scope + ' scope' : 'not installed', kind: 'd', state: inst('db-kit') ? 'ok' : 'off' },
            mine: { x: 400, y: 200, label: 'my-plugin', w: 150, sub: s.devLoaded ? 'tried in a session' : s.validated ? 'valid' : 'untested', kind: 'c', state: s.devLoaded ? 'ok' : s.validated ? 'warn' : 'off' }
          },
          edges: [['mk', 'pr', { dash: !inst('pr-review') }], ['mk', 'db', { dash: !inst('db-kit') }]]
        };
      },
      goals: [
        { text: 'Add the acme marketplace and install `pr-review` for the whole team', check: s => !!s.installed['pr-review'] && s.installed['pr-review'].scope === 'project', solve: ['claude plugin marketplace add acme/claude-plugins', 'claude plugin install pr-review@acme-tools -s project'] },
        { text: 'Check what it loads and costs, then find it in .claude/settings.json', check: s => s.detailed && s.cattedEnabled, solve: ['claude plugin details pr-review', 'cat .claude/settings.json'] },
        { text: 'Validate your own plugin, then try it for one session without installing it', check: s => s.validated && s.devLoaded, solve: ['claude plugin validate ./my-plugin', 'claude --plugin-dir ./my-plugin'] }
      ],
      hints: ['Add the marketplace first, then install with `-s project`.', '`claude plugin details pr-review`, then `cat .claude/settings.json`.', '`claude plugin validate ./my-plugin`, then start Claude with `--plugin-dir`.'],
      done: 'Plugins can bundle MCP servers too. For a single server, `claude mcp add` is simpler: the MCP course covers it.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** installing every interesting plugin at user scope. Each one adds skills, agents and sometimes hooks and MCP servers to every session, in every repo.\n\n**Best practice:** install at project scope what the project needs, and check `claude plugin details` first: it shows the parts and the context cost. Treat hooks and MCP servers in a plugin like any dependency that runs code. Disable what you do not use with `claude plugin disable`.\n\nBuilding one? `claude plugin init` scaffolds it, `validate` checks it, and `--plugin-dir` loads it without installing.',
      code: 'my-plugin/\n├── .claude-plugin/\n│   └── plugin.json      # { "name": "my-plugin", "version": "0.1.0", … }\n├── skills/standup/SKILL.md\n├── agents/triage.md\n├── hooks/hooks.json\n└── .mcp.json', lang: 'plugin layout' },
    { t: 'quiz', kind: 'fill', q: 'Complete the command that installs `db-kit` from `acme-tools` for this repo\'s team: `claude plugin install db-kit@acme-tools -s ___`', answer: ['project'], placeholder: 'scope', why: 'Project scope records it in `.claude/settings.json`, so teammates get it. The default is user scope: only you, every project.' },
    { t: 'recap', points: ['A [[plugin]] bundles skills, agents, hooks and MCP servers behind `.claude-plugin/plugin.json`.', 'Add a [[marketplace]], then `install name@marketplace -s project` for the team.', '`details` shows what a plugin loads and costs; hooks run code, so review them.', '`validate` and `--plugin-dir` to test your own before sharing.'],
      cheat: [['claude plugin marketplace add owner/repo', 'add a catalog'], ['claude plugin install pr-review@acme-tools -s project', 'install for the team'], ['claude plugin details pr-review', 'parts and token cost'], ['claude --plugin-dir ./my-plugin', 'load a local plugin for one session']] }
  ]
};

const CC3 = { title: 'Extend it', desc: 'Stage 3. Skills with arguments and shell injection; subagents that keep your context clean; plugins that share a whole setup.', lessons: [CC3_skill, CC3_sub, CC3_plug] };
