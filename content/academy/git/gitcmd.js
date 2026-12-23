// The git command line over gitsim.js: parse argv, run the subcommand, print what git 2.56 prints, set the exit code.
// s.g is the repository (null before git init); s.exit is the last exit code. Every top-level name starts with GS_.

function GS_track(g, br) {
  const u = g.upstream[br]; if (!u) return null;
  const L = g.refs['refs/heads/' + br], R = g.refs['refs/remotes/' + u];
  if (!R) return 'Your branch is based on \'' + u + '\', but the upstream is gone.';
  const a = L ? GS_revList(g, [L], [R]).length : 0, b = GS_revList(g, [R], L ? [L] : []).length, c = n => n + ' commit' + (n === 1 ? '' : 's');
  if (!a && !b) return 'Your branch is up to date with \'' + u + '\'.';
  if (a && !b) return 'Your branch is ahead of \'' + u + '\' by ' + c(a) + '.\n  (use "git push" to publish your local commits)';
  if (!a && b) return 'Your branch is behind \'' + u + '\' by ' + c(b) + ', and can be fast-forwarded.\n  (use "git pull" to update your local branch)';
  return 'Your branch and \'' + u + '\' have diverged,\nand have ' + a + ' and ' + b + ' different commits each, respectively.\n  (use "git pull" if you want to integrate the remote branch with yours)';
}
// "## main...origin/main [ahead 1, behind 2]": the first line of git status -sb
function GS_branchLine(g) {
  const H = GS_head(g);
  if (g.detached) return '## HEAD (no branch)';
  if (!H) return '## No commits yet on ' + g.head;
  const u = g.upstream[g.head]; if (!u) return '## ' + g.head;
  const R = g.refs['refs/remotes/' + u]; if (!R) return '## ' + g.head + '...' + u + ' [gone]';
  const ahead = GS_revList(g, [H], [R]).length, behind = GS_revList(g, [R], [H]).length;
  return '## ' + g.head + '...' + u + (ahead || behind ? ' [' + [ahead ? 'ahead ' + ahead : '', behind ? 'behind ' + behind : ''].filter(Boolean).join(', ') + ']' : '');
}
function GS_status(g, short, o = {}) {
  const c = GS_changes(g), H = GS_head(g);
  if (short) {
    const rows = {}, put = (p, i, ch) => { rows[p] = rows[p] || [' ', ' ']; rows[p][i] = ch; };
    for (const [k, p] of c.staged) put(p, 0, k); for (const [k, p] of c.unstaged) put(p, 1, k);
    return [...(o.branch ? [GS_branchLine(g)] : []), ...c.conflicts.map(p => 'UU ' + p), ...Object.keys(rows).sort().map(p => rows[p].join('') + ' ' + p), ...c.untracked.map(p => '?? ' + p), ...(o.ignored ? c.ignored.map(p => '!! ' + p) : [])].join('\n');
  }
  const blocks = [], name = { A: 'new file:   ', M: 'modified:   ', D: 'deleted:    ' };
  let head = g.detached ? 'HEAD detached at ' + GS_short(H) : 'On branch ' + g.head;
  if (!g.detached && GS_track(g, g.head)) head += '\n' + GS_track(g, g.head);
  if (g.op && g.op.kind === 'rebase') head = 'interactive rebase in progress; onto ' + GS_short(g.op.onto) + '\nYou are currently rebasing branch \'' + g.op.branch + '\' on \'' + GS_short(g.op.onto) + '\'.\n  (fix conflicts and then run "git rebase --continue")\n  (use "git rebase --skip" to skip this patch)\n  (use "git rebase --abort" to check out the original branch)';
  if (g.bisect) head += '\nYou are currently bisecting, started from branch \'' + g.bisect.from + '\'.\n  (use "git bisect reset" to get back to the original branch)';
  const tracked = !g.detached && !!GS_track(g, g.head), rebasing = !!(g.op && g.op.kind === 'rebase');
  if (g.op && (g.op.kind === 'cherry-pick' || g.op.kind === 'revert')) { const w = g.op.kind; head += '\nYou are currently ' + (w === 'revert' ? 'reverting' : 'cherry-picking') + ' commit ' + GS_short(g.op.c) + '.\n  (' + (c.conflicts.length ? 'fix conflicts and run' : 'all conflicts fixed: run') + ' "git ' + w + ' --continue")\n  (use "git ' + w + ' --skip" to skip this patch)\n  (use "git ' + w + ' --abort" to cancel the ' + w + ' operation)'; }
  if (g.op && g.op.kind === 'merge') head += '\n' + (c.conflicts.length ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)' : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)');
  if (!H) blocks.push('No commits yet');
  const quiet = !!(g.op && (g.op.kind === 'merge' || g.op.kind === 'cherry-pick')); // while merging or cherry-picking, git leaves the "to unstage" hints out
  if (c.staged.length) blocks.push('Changes to be committed:\n' + (quiet ? '' : '  (use "' + (H ? 'git restore --staged' : 'git rm --cached') + ' <file>..." to unstage)\n') + c.staged.map(([k, p]) => '\t' + name[k] + p).join('\n'));
  if (c.conflicts.length) blocks.push('Unmerged paths:\n' + (quiet ? '' : '  (use "git restore --staged <file>..." to unstage)\n') + '  (use "git add <file>..." to mark resolution)\n' + c.conflicts.map(p => '\tboth modified:   ' + p).join('\n'));
  if (c.unstaged.length) blocks.push('Changes not staged for commit:\n  (use "git add' + (c.unstaged.some(x => x[0] === 'D') ? '/rm' : '') + ' <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n' + c.unstaged.map(([k, p]) => '\t' + name[k] + p).join('\n'));
  if (c.untracked.length) blocks.push('Untracked files:\n  (use "git add <file>..." to include in what will be committed)\n' + c.untracked.map(p => '\t' + p).join('\n'));
  if (o.ignored && c.ignored.length) blocks.push('Ignored files:\n  (use "git add -f <file>..." to include in what will be committed)\n' + c.ignored.map(p => '\t' + p).join('\n'));
  if (!c.staged.length) {
    if (c.unstaged.length || c.conflicts.length) blocks.push('no changes added to commit (use "git add" and/or "git commit -a")');
    else if (c.untracked.length) blocks.push(H ? 'nothing added to commit but untracked files present (use "git add" to track)' : 'nothing added to commit but untracked files present (use "git add" to track)');
    else blocks.push(H ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)');
  }
  return head + (tracked || rebasing || !H || g.bisect || g.op ? '\n\n' : '\n') + blocks.join('\n\n');
}
// Make a commit from the index. opts: { amend, parents, reflog }.
function GS_commitNow(s, g, msg, opts = {}) {
  const H = GS_head(g), parents = opts.parents || (opts.amend ? g.objs[H].parents : H ? [H] : []);
  const before = opts.amend ? (g.objs[H].parents[0] ? GS_tree(g, g.objs[H].parents[0]) : {}) : GS_tree(g, H);
  const c = GS_putCommit(g, g.index, parents, msg);
  GS_setHead(g, c);
  GS_log(g, c, (opts.reflog || (opts.amend ? 'commit (amend)' : !parents.length ? 'commit (initial)' : parents.length > 1 ? 'commit (merge)' : 'commit')) + ': ' + msg.split('\n')[0]);
  const st = GS_stat(g, before, GS_tree(g, c)), label = g.detached ? 'detached HEAD' : g.head;
  return '[' + label + (!parents.length ? ' (root-commit)' : '') + ' ' + GS_short(c) + '] ' + msg.split('\n')[0] + (opts.amend || opts.dated ? '\n Date: ' + GS_DATESTR : '') + (st.summary && parents.length < 2 ? '\n' + st.summary : '') + (st.modes.length && parents.length < 2 ? '\n' + st.modes.join('\n') : '');
}
const GS_pathspec = p => 'fatal: pathspec \'' + p + '\' did not match any files'; // git add, git rm
const GS_pathspecKnown = p => 'error: pathspec \'' + p + '\' did not match any file(s) known to git'; // git commit, restore, checkout -- (real git 2.56)
const GS_NOTREPO = 'fatal: not a git repository (or any of the parent directories): .git';
const GS_NOREPO = ['hash-object', 'config']; // the commands that also work outside a repository
const GS_badRev = r => 'fatal: ambiguous argument \'' + r + '\': unknown revision or path not in the working tree.\nUse \'--\' to separate paths from revisions, like this:\n\'git <command> [<revision>...] -- [<file>...]\'';
const GS_KNOWN = ['init', 'hash-object', 'cat-file', 'add', 'rm', 'status', 'diff', 'commit', 'log', 'show', 'branch', 'switch', 'checkout', 'restore', 'reset', 'revert', 'merge', 'rebase', 'reflog', 'stash', 'cherry-pick', 'bisect', 'remote', 'fetch', 'pull', 'push', 'config', 'check-ignore', 'rev-parse', 'tag', 'ls-tree', 'write-tree', 'commit-tree', 'update-ref', 'symbolic-ref', 'ls-files', 'merge-base', 'show-ref', 'describe', 'clean', 'gc', 'fsck', 'shortlog'];
// Parse flags for a subcommand: spec maps a flag to 'bool' or 'value'. Returns { o, pos } or { err }.
function GS_opts(args, spec) {
  const o = {}, pos = [];
  for (let i = 0; i < args.length; i++) {
    const t = args[i];
    if (t === '--') { pos.push(...args.slice(i + 1)); break; }
    const eq = /^(--[\w-]+)=(.*)$/.exec(t), f = eq ? eq[1] : t;
    if (/^-/.test(t) && t !== '-') {
      if (spec[f] === 'bool') { o[f] = true; continue; }
      if (spec[f] === 'value') { const v = eq ? eq[2] : args[++i]; if (v === undefined) return { err: 'error: switch `' + f.replace(/^-+/, '') + '\' requires a value' }; o[f] = v; continue; }
      if (/^-[a-zA-Z]{2,}$/.test(t) && [...t.slice(1)].every(ch => spec['-' + ch])) { for (const ch of t.slice(1, -1)) o['-' + ch] = true; const last = '-' + t.slice(-1); if (spec[last] === 'value') { const v = args[++i]; if (v === undefined) return { err: 'error: switch `' + t.slice(-1) + '\' requires a value' }; o[last] = v; } else o[last] = true; continue; }
      if (/^-\d+$/.test(t) && spec['-n']) { o['-n'] = t.slice(1); continue; }
      return { err: 'error: unknown option `' + f.replace(/^-+/, '') + '\'' };
    }
    pos.push(t);
  }
  return { o, pos };
}

// Edit distance, for the "most similar command" hint. ponytail: plain Levenshtein ≤ 2; git weights swaps and uses a similarity floor.
function GS_lev(a, b) { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
function GS_git(s, line) {
  let a = GS_argv(line).slice(1); const g = s.g;
  let cmd = a.shift();
  if (!cmd) return GS_fail(s, 'usage: git [-v | --version] [-h | --help] <command> [<args>]', 1);
  if (cmd === '--version' || cmd === '-v') return GS_ok(s, 'git version 2.56.0');
  const alias = !GS_KNOWN.includes(cmd) && GS_cfgGet(s, g, 'alias.' + cmd);
  if (alias) { a = GS_argv('git ' + alias).slice(1).concat(a); cmd = a.shift(); }
  if (!GS_KNOWN.includes(cmd)) { const near = GS_KNOWN.filter(k => GS_lev(k, cmd) <= 2); return GS_fail(s, 'git: \'' + cmd + '\' is not a git command. See \'git --help\'.' + (near.length ? '\n\nThe most similar command' + (near.length > 1 ? 's are' : ' is') + '\n' + near.map(k => '\t' + k).join('\n') : ''), 1); }
  if (cmd === 'init') { if (g) return GS_ok(s, 'Reinitialized existing Git repository in ' + GS_PATH + '/.git/'); s.g = GS_new(); s.g.work = s.files || {}; return GS_ok(s, 'Initialized empty Git repository in ' + GS_PATH + '/.git/'); }
  if (!g && !GS_NOREPO.includes(cmd)) return GS_fail(s, GS_NOTREPO, 128);
  const r = GS_CMDS[cmd](s, g, a);
  if (r && r.err !== undefined && s.exit === 0) s.exit = 1;
  return r;
}

// Config: two files, as in git. The global one lives with the shell (s.globalCfg), the local one in the repository (g.config).
// A fresh repository already holds the core.* keys git init writes, and a clone also remote.origin.* and branch.*.
const GS_CORE = [['core.repositoryformatversion', '0'], ['core.filemode', 'true'], ['core.bare', 'false'], ['core.logallrefupdates', 'true'], ['core.ignorecase', 'true'], ['core.precomposeunicode', 'true']];
const GS_localCfg = g => [...GS_CORE, ...(g.remote ? [['remote.origin.url', GS_url(g)], ['remote.origin.fetch', '+refs/heads/*:refs/remotes/origin/*']] : []), ...Object.keys(g.upstream).sort().flatMap(b => [['branch.' + b + '.remote', 'origin'], ['branch.' + b + '.merge', 'refs/heads/' + b]]), ...Object.entries(g.config)];
const GS_cfgGet = (s, g, key) => { const hit = (g ? GS_localCfg(g) : []).filter(e => e[0] === key).pop() || Object.entries(s.globalCfg || {}).filter(e => e[0] === key).pop(); return hit ? hit[1] : undefined; };
// "Section.Sub.Name" is stored as "section.Sub.name": the section and the variable name ignore case, the subsection does not.
function GS_cfgKey(k) {
  const i = k.indexOf('.'), j = k.lastIndexOf('.');
  if (i < 0) return { err: 'error: key does not contain a section: ' + k, code: 1 };
  if (i === 0) return { err: 'error: key does not contain a section: ' + k, code: 2 };
  if (j === k.length - 1) return { err: 'error: key does not contain variable name: ' + k, code: 2 };
  const sec = k.slice(0, i), name = k.slice(j + 1), sub = i === j ? '' : k.slice(i, j);
  if (!/^[A-Za-z0-9-]+$/.test(sec) || !/^[A-Za-z][A-Za-z0-9-]*$/.test(name)) return { err: 'error: invalid key: ' + k, code: 1 };
  return { key: sec.toLowerCase() + sub + '.' + name.toLowerCase() };
}
// --pretty / --format / --oneline -> { style, fmt, abbrev, tight }. "tight": the extra text (patch, stat) follows the first line with no blank line between, as with --oneline.
function GS_logFormat(v, isFormat, oneline) {
  if (oneline && v === undefined) return { style: 'oneline', abbrev: true, tight: true };
  if (v === undefined) return { style: 'medium' };
  const m = /^(tformat|format):(.*)$/s.exec(v);
  if (m) return { style: 'format', fmt: m[2], tight: m[1] === 'format' };
  if (GS_PRETTY_NAMES.includes(v) || v === 'medium') return { style: v, tight: v === 'oneline' };
  if (isFormat || /%/.test(v)) return { style: 'format', fmt: v };
  return { err: 'fatal: invalid --pretty format: ' + v };
}
const GS_view = (g, c, o) => o.style === 'format' ? GS_expand(g, c, o.fmt, o) : GS_pretty(g, c, o.style, o);
const GS_viewWith = (g, c, o, extra, tight) => GS_view(g, c, o) + (extra ? (tight || o.style === 'oneline' ? '\n' : '\n\n') + extra : '');
// cherry-pick and revert share one engine: replay one commit's change (or its opposite) onto HEAD. A conflict leaves g.op so --continue, --skip, --abort and --quit work.
function GS_pick(s, g, a, kind) {
  const cp = kind === 'cherry-pick', word = kind, noRepo = 'error: no cherry-pick or revert in progress\nfatal: ' + word + ' failed';
  const p = GS_opts(a, { '-x': 'bool', '-n': 'bool', '--no-commit': 'bool', '--abort': 'bool', '--continue': 'bool', '--skip': 'bool', '--quit': 'bool', '--no-edit': 'bool', '-m': 'value', '--mainline': 'value' }); if (p.err) return GS_fail(s, p.err, 129);
  const op = g.op && (g.op.kind === 'cherry-pick' || g.op.kind === 'revert') ? g.op : null, H = GS_head(g);
  if (p.o['--quit']) { if (op) g.op = null; return GS_ok(s, ''); }
  if (p.o['--abort'] || p.o['--skip']) { if (!op) return GS_fail(s, noRepo, 128); GS_hardTo(g, H); g.op = null; return GS_ok(s, ''); }
  if (p.o['--continue']) {
    if (!op) return GS_fail(s, noRepo, 128);
    if (Object.keys(g.conflicts).length) return GS_fail(s, GS_UNMERGED + '\n' + Object.keys(g.conflicts).sort().map(x => 'U\t' + x).join('\n'), 128);
    g.op = null; return GS_ok(s, GS_commitNow(s, g, op.msg, { reflog: op.kind, dated: op.kind === 'cherry-pick' }));
  }
  const verb = cp ? 'Cherry-picking' : 'Reverting';
  if (Object.keys(g.conflicts).length) return GS_fail(s, 'error: ' + verb + ' is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add/rm <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: ' + word + ' failed', 128);
  if (op) return GS_fail(s, 'error: a cherry-pick or revert is already in progress\nhint: try "git ' + word + ' (--continue | --skip | --abort | --quit)"\nfatal: ' + word + ' failed', 128);
  const c = GS_commitish(g, p.pos[0] || ''); if (!c) return GS_fail(s, 'fatal: bad revision \'' + (p.pos[0] || '') + '\'', 128);
  const n = p.o['-m'] || p.o['--mainline'], ps = g.objs[c].parents;
  if (ps.length > 1 && n === undefined) return GS_fail(s, 'error: commit ' + c + ' is a merge but no -m option was given.\nfatal: ' + word + ' failed', 128);
  if (n !== undefined && (ps.length < 2 || !(+n >= 1 && +n <= ps.length))) return GS_fail(s, ps.length < 2 ? 'error: mainline was specified but commit ' + c + ' is not a merge.\nfatal: ' + word + ' failed' : 'error: commit ' + c + ' does not have parent ' + n + '\nfatal: ' + word + ' failed', 128);
  if (GS_dirty(g).length) return GS_fail(s, 'error: your local changes would be overwritten by ' + word + '.\nhint: commit your changes or stash them to proceed.\nfatal: ' + word + ' failed', 128);
  const par = ps[n === undefined ? 0 : +n - 1] || null, label = cp ? GS_short(c) + ' (' + GS_subj(g, c) + ')' : 'parent of ' + GS_short(c) + ' (' + GS_subj(g, c) + ')';
  const r = cp ? GS_mergeTrees(g, par, H, c, label) : GS_mergeTrees(g, c, H, par, label);
  const msg = cp ? g.objs[c].msg + (p.o['-x'] ? '\n\n(cherry picked from commit ' + c + ')' : '') : 'Revert "' + GS_subj(g, c) + '"\n\nThis reverts commit ' + c + (n !== undefined ? ', reversing\nchanges made to ' + par : '') + '.', nocommit = p.o['-n'] || p.o['--no-commit'];
  if (Object.keys(r.conflicts).length) {
    GS_checkoutIndexTo(g, H, r.tree); GS_applyConflicts(g, r.tree, r.conflicts); if (!(cp && nocommit)) g.op = { kind, c, orig: H, msg };
    return GS_fail(s, r.msgs.join('\n') + '\nerror: could not ' + (cp ? 'apply' : 'revert') + ' ' + GS_short(c) + '... ' + GS_subj(g, c) + '\nhint: After resolving the conflicts, mark them with\nhint: "git add/rm <pathspec>", then run\nhint: "git ' + word + ' --continue".\nhint: You can instead skip this commit with "git ' + word + ' --skip".\nhint: To abort and get back to the state before "git ' + word + '",\nhint: run "git ' + word + ' --abort".\nhint: Disable this message with "git config set advice.mergeConflict false"', 1);
  }
  if (cp && GS_putTree(g, r.tree) === g.objs[H].tree) return GS_fail(s, 'The previous cherry-pick is now empty, possibly due to conflict resolution.\n(The change is already on this branch.)', 1);
  g.index = Object.assign({}, r.tree); GS_checkoutIndex(g, H);
  if (nocommit) { if (!cp) g.op = { kind, c, orig: H, msg }; return GS_ok(s, ''); }
  return GS_ok(s, GS_commitNow(s, g, msg, { reflog: kind, dated: cp }));
}
const GS_UNMERGED = 'error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add/rm <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.';
// git checkout --ours|--theirs <path>, git restore --ours|--theirs <path>: take one side of a conflicted file. The path stays unmerged until git add.
function GS_side(s, g, paths, side, checkout) {
  if (!paths.length) return GS_fail(s, checkout ? 'fatal: \'--ours/--theirs\' needs the paths to check out' : 'fatal: you must specify path(s) to restore', 128);
  const op = g.op, other = !op ? null : op.kind === 'merge' ? op.theirs : op.kind === 'cherry-pick' ? op.c : op.kind === 'rebase' ? op.current : null;
  const names = [...new Set(paths.flatMap(x => x === '.' ? Object.keys(g.conflicts) : [x]))];
  for (const x of names) if (!(x in g.work) && !(x in g.index) && !g.conflicts[x]) return GS_fail(s, 'error: pathspec \'' + x + '\' did not match any file(s) known to git', 1);
  let n = 0;
  for (const x of names.filter(y => g.conflicts[y])) {
    const blob = side === 'ours' ? GS_tree(g, GS_head(g))[x] : other && GS_tree(g, other)[x];
    if (blob === undefined) return GS_fail(s, 'error: path \'' + x + '\' does not have ' + (side === 'ours' ? 'our' : 'their') + ' version', 1);
    if (g.work[x] !== GS_text(g, blob)) n++; g.work[x] = GS_text(g, blob); // git counts only the files whose content changed
  }
  return GS_ok(s, checkout ? 'Updated ' + n + ' path' + (n === 1 ? '' : 's') + ' from the index' : '');
}
// The lab has one fixed clock, so every reflog entry happened at the same moment (and "now" is that moment).
const GS_DATES = { default: GS_DATESTR, local: GS_DATESTR, iso: '2025-12-06 05:46:40 +0000', 'iso-strict': '2025-12-06T05:46:40+00:00', short: '2025-12-06', unix: String(GS_DATE), raw: GS_DATE + ' +0000', relative: '0 seconds ago' };
// What an object points at, and which objects nothing points at (git fsck, git gc --prune=now).
const GS_kids = o => o.type === 'commit' ? [o.tree, ...o.parents] : o.type === 'tree' ? Object.values(o.map) : o.type === 'tag' ? [o.obj] : [];
function GS_unreachable(g, noReflogs) {
  const roots = [...Object.values(g.refs), ...Object.values(g.index), ...g.stash.map(e => e.sha), ...(g.detached ? [g.detached] : []), ...Object.keys(g.objs).filter(h => g.objs[h].type === 'commit' && !g.known[h])];
  if (!noReflogs) roots.push(...g.reflog.map(e => e.sha), ...Object.values(g.blog || {}).flat().map(e => e.sha));
  const seen = new Set(), st = roots.slice();
  while (st.length) { const h = st.pop(); if (seen.has(h) || !g.objs[h]) continue; seen.add(h); st.push(...GS_kids(g.objs[h])); }
  return Object.keys(g.objs).filter(h => !seen.has(h)).sort();
}
const GS_CMDS = {
  'hash-object'(s, g, a) {
    const p = GS_opts(a, { '-w': 'bool', '-t': 'value', '--stdin': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (p.o['-w'] && !g) return GS_fail(s, GS_NOTREPO, 128); // hashing needs no repository; writing does
    const type = p.o['-t'] || 'blob'; if (type !== 'blob') return GS_fail(s, ['commit', 'tree', 'tag'].includes(type) ? '(This lab hashes blobs: git hash-object -t blob.)' : 'fatal: invalid object type "' + type + '"', ['commit', 'tree', 'tag'].includes(type) ? 1 : 128);
    const files = g ? g.work : s.files, sources = (p.o['--stdin'] ? [s.stdin || ''] : []).concat(p.pos.map(f => files[f]));
    const miss = p.pos.find(f => files[f] === undefined); if (miss !== undefined) return GS_fail(s, 'fatal: could not open \'' + miss + '\' for reading: No such file or directory', 128);
    return GS_ok(s, sources.map(x => p.o['-w'] ? GS_putBlob(g, x) : GS_blobSha(x)).join('\n'));
  },
  'cat-file'(s, g, a) {
    const p = GS_opts(a, { '-t': 'bool', '-p': 'bool', '-s': 'bool', '-e': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const rev = p.pos[0]; if (!rev || !(p.o['-t'] || p.o['-p'] || p.o['-s'] || p.o['-e'])) return GS_fail(s, (rev && !p.pos[1] ? 'fatal: only two arguments allowed in <type> <object> mode, not 1\n\n' : '') + 'usage: git cat-file <type> <object>\n   or: git cat-file (-e | -p | -t | -s) <object>', 129);
    const h = GS_resolve(g, rev, false), o = h && g.objs[h];
    if (!o) { if (p.o['-e'] && /^[0-9a-f]{40}$/.test(rev)) { s.exit = 1; return ''; } return GS_fail(s, 'fatal: Not a valid object name ' + rev, 128); }
    if (p.o['-e']) return GS_ok(s, '');
    if (p.o['-t']) return GS_ok(s, o.type);
    const body = o.type === 'blob' ? o.text : o.type === 'tree' ? Object.keys(o.map).sort().map(n => '100644 blob ' + o.map[n] + '\t' + n).join('\n') + '\n' : o.type === 'commit' ? GS_commitText(o.tree, o.parents, o.msg, o.bare) : 'object ' + o.obj + '\ntype commit\ntag ' + o.name + '\ntagger ' + GS_WHO + ' ' + GS_DATE + ' +0000\n\n' + o.msg + '\n';
    if (p.o['-s']) return GS_ok(s, String(o.type === 'tree' ? GS_treeBytes(o.map).length : GS_utf8(body).length));
    return GS_ok(s, body.replace(/\n$/, ''));
  },
  add(s, g, a) {
    const p = GS_opts(a, { '-A': 'bool', '--all': 'bool', '-u': 'bool', '--update': 'bool', '-f': 'bool', '--force': 'bool', '-v': 'bool', '--verbose': 'bool', '-n': 'bool', '--dry-run': 'bool', '-p': 'bool', '--patch': 'bool', '-i': 'bool', '--interactive': 'bool', '-N': 'bool', '--intent-to-add': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const force = p.o['-f'] || p.o['--force'], dry = p.o['-n'] || p.o['--dry-run'];
    if (p.o['-p'] || p.o['--patch']) { const c = GS_changes(g); return c.unstaged.length ? GS_fail(s, '(Interactive: git add -p asks about each hunk, and this lab has no prompt. Stage whole files with git add <file>. See the lesson text.)', 1) : GS_ok(s, 'No changes.'); }
    if (p.o['-i'] || p.o['--interactive']) return GS_fail(s, '(Interactive: git add -i opens a menu, and this lab has no prompt. See the lesson text.)', 1);
    if (p.o['-N'] || p.o['--intent-to-add']) return GS_fail(s, '(This lab stages whole files: git add <file>. git add -N records only the name, so the file shows up in git diff before it is staged.)', 1);
    let paths = p.pos;
    if (p.o['-A'] || p.o['--all'] || paths.includes('.')) paths = [...new Set([...Object.keys(g.work), ...Object.keys(g.index), ...Object.keys(g.conflicts)])].filter(x => force || !(GS_ignoreRule(g, x) && !(x in g.index)));
    else if (p.o['-u'] || p.o['--update']) paths = Object.keys(g.index);
    if (!paths.length) return GS_ok(s, 'Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?\nhint: Disable this message with "git config set advice.addEmptyPathspec false"');
    for (const x of paths) if (!(x in g.work) && !(x in g.index)) return GS_fail(s, GS_pathspec(x), 128);
    const ign = force ? [] : paths.filter(x => x in g.work && !(x in g.index) && GS_ignoreRule(g, x) && p.pos.includes(x));
    if (ign.length) return GS_fail(s, 'The following paths are ignored by one of your .gitignore files:\n' + ign.join('\n') + '\nhint: Use -f if you really want to add them.\nhint: Disable this message with "git config set advice.addIgnoredFile false"', 1);
    const said = [...paths.filter(x => x in g.index).sort(), ...paths.filter(x => !(x in g.index)).sort()].filter(x => x in g.work ? GS_blobSha(g.work[x]) !== g.index[x] : true).map(x => (x in g.work ? 'add' : 'remove') + ' \'' + x + '\'');
    if (dry) return GS_ok(s, said.join('\n'));
    for (const x of paths) { if (x in g.work) g.index[x] = GS_putBlob(g, g.work[x]); else delete g.index[x]; delete g.conflicts[x]; }
    return GS_ok(s, p.o['-v'] || p.o['--verbose'] ? said.join('\n') : '');
  },
  rm(s, g, a) {
    const p = GS_opts(a, { '--cached': 'bool', '-r': 'bool', '-f': 'bool', '--force': 'bool', '-n': 'bool', '--dry-run': 'bool', '-q': 'bool', '--quiet': 'bool', '--ignore-unmatch': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!p.pos.length) return GS_fail(s, 'fatal: No pathspec was given. Which files should I remove?', 128);
    if (p.pos.includes('.') && !p.o['-r']) return GS_fail(s, 'fatal: not removing \'.\' recursively without -r', 128);
    const names = [...new Set(p.pos.flatMap(x => x === '.' ? Object.keys(g.index) : [x]))].filter(x => x in g.index || !p.o['--ignore-unmatch']);
    for (const x of names) if (!(x in g.index)) return GS_fail(s, GS_pathspec(x), 128);
    names.sort();
    const H = GS_tree(g, GS_head(g)), cached = p.o['--cached'], force = p.o['-f'] || p.o['--force'], both = [], staged = [], local = [];
    if (!force) for (const x of names) {
      const st = g.index[x] !== H[x], lo = x in g.work && GS_blobSha(g.work[x]) !== g.index[x];
      if (st && lo) both.push(x); else if (!cached && st) staged.push(x); else if (!cached && lo) local.push(x);
    }
    const list = (xs, what, hint) => 'error: the following ' + (xs.length === 1 ? 'file has ' : 'files have ') + what + ':\n' + xs.map(x => '    ' + x).join('\n') + '\n(' + hint + ')';
    const problems = [both.length && list(both, 'staged content different from both the\nfile and the HEAD', 'use -f to force removal'), staged.length && list(staged, 'changes staged in the index', 'use --cached to keep the file, or -f to force removal'), local.length && list(local, 'local modifications', 'use --cached to keep the file, or -f to force removal')].filter(Boolean);
    if (problems.length) return GS_fail(s, problems.join('\n'), 1);
    if (!p.o['-n'] && !p.o['--dry-run']) for (const x of names) { delete g.index[x]; if (!cached) delete g.work[x]; }
    return GS_ok(s, p.o['-q'] || p.o['--quiet'] ? '' : names.map(x => 'rm \'' + x + '\'').join('\n'));
  },
  status(s, g, a) {
    const p = GS_opts(a, { '-s': 'bool', '--short': 'bool', '-b': 'bool', '--branch': 'bool', '--porcelain': 'bool', '--ignored': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    s.statused = (s.statused || 0) + 1;
    return GS_ok(s, GS_status(g, p.o['-s'] || p.o['--short'] || p.o['--porcelain'], { branch: p.o['-b'] || p.o['--branch'], ignored: p.o['--ignored'] }));
  },
  diff(s, g, a) {
    const p = GS_opts(a, { '--staged': 'bool', '--cached': 'bool', '--stat': 'bool', '--name-only': 'bool', '--name-status': 'bool', '--numstat': 'bool', '--shortstat': 'bool', '--check': 'bool', '-p': 'bool', '--patch': 'bool', '--word-diff': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (p.o['--word-diff']) return GS_fail(s, '(This lab prints line diffs only; --word-diff marks changed words as [-old-]{+new+}. See the lesson text.)', 1);
    const staged = p.o['--staged'] || p.o['--cached'];
    let A, B, text;
    const revs = p.pos.filter(x => GS_commitish(g, x)), paths = p.pos.filter(x => !GS_commitish(g, x));
    for (const x of paths) if (!(x in g.work) && !(x in g.index)) return GS_fail(s, GS_badRev(x), 128);
    if (revs.length === 2) { A = GS_tree(g, GS_commitish(g, revs[0])); B = GS_tree(g, GS_commitish(g, revs[1])); text = h => GS_text(g, h); }
    else if (staged) { A = GS_tree(g, revs[0] ? GS_commitish(g, revs[0]) : GS_head(g)); B = g.index; text = h => GS_text(g, h); }
    else if (revs.length === 1) { A = GS_tree(g, GS_commitish(g, revs[0])); B = {}; for (const x of Object.keys(g.index)) if (x in g.work) B[x] = GS_blobSha(g.work[x]); text = null; }
    else { A = g.index; B = {}; for (const x of Object.keys(g.index)) if (x in g.work) B[x] = GS_blobSha(g.work[x]); text = null; }
    if (p.o['--stat'] || p.o['--name-only'] || p.o['--name-status'] || p.o['--numstat'] || p.o['--shortstat']) {
      const gg = Object.assign({}, g, { objs: Object.assign({}, g.objs) }), A2 = {}, B2 = {}, keep = x => (!paths.length || paths.includes(x)) && !g.conflicts[x];
      for (const [x, h] of Object.entries(B)) { if (!gg.objs[h]) gg.objs[h] = { type: 'blob', text: g.work[x] }; if (keep(x)) B2[x] = h; }
      for (const [x, h] of Object.entries(A)) if (keep(x) && (text !== null || x in B || !(x in g.work))) A2[x] = h;
      const st = GS_stat(gg, A2, B2); s.diffed = Object.assign(s.diffed || {}, { [staged ? 'staged' : 'work']: true });
      const files = [...new Set([...Object.keys(A2), ...Object.keys(B2)])].sort().filter(x => A2[x] !== B2[x]);
      if (p.o['--name-only']) return GS_ok(s, files.join('\n'));
      if (p.o['--name-status']) return GS_ok(s, files.map(x => (!(x in A2) ? 'A' : !(x in B2) ? 'D' : 'M') + '\t' + x).join('\n'));
      if (p.o['--numstat']) return GS_ok(s, files.map(x => { const o = GS_lcs(GS_lines(GS_text(gg, A2[x])), GS_lines(GS_text(gg, B2[x]))); return o.filter(y => y[0] === '+').length + '\t' + o.filter(y => y[0] === '-').length + '\t' + x; }).join('\n'));
      if (p.o['--shortstat']) return GS_ok(s, st.summary);
      return GS_ok(s, st.files ? st.diffstat + '\n' + st.summary : '');
    }
    if (p.o['--check']) { // whitespace errors in the lines the diff adds, and conflict markers left in a file
      const bad = [];
      for (const x of [...new Set([...Object.keys(A), ...Object.keys(B)])].sort()) {
        if ((paths.length && !paths.includes(x)) || A[x] === B[x] || !(x in B)) continue;
        const was = GS_lines(GS_text(g, A[x])), now = GS_lines(text ? GS_text(g, B[x]) : g.work[x]); let ln = 0;
        for (const op of GS_lcs(was, now)) { if (op[0] !== '-') ln++; if (op[0] !== '+') continue; if (/^(<<<<<<<|=======|>>>>>>>)( |$)/.test(op[1])) bad.push(x + ':' + ln + ': leftover conflict marker'); else if (/[ \t]+$/.test(op[1])) bad.push(x + ':' + ln + ': trailing whitespace.\n+' + op[1]); }
      }
      s.exit = bad.length ? 2 : 0; return bad.join('\n');
    }
    const out = [];
    for (const x of [...new Set([...Object.keys(A), ...Object.keys(B)])].sort()) {
      if (paths.length && !paths.includes(x)) continue; if (A[x] === B[x] || g.conflicts[x]) continue;
      if (text === null && !(x in A)) continue;
      const bt = text ? GS_text(g, B[x]) : g.work[x];
      out.push(GS_fileDiff(x, GS_text(g, A[x]), x in B ? bt : undefined, A[x], B[x]));
    }
    for (const x of Object.keys(g.conflicts).sort()) if (!staged && (!paths.length || paths.includes(x))) out.push('diff --cc ' + x + '\n(conflict markers are in the file: open it or cat it)');
    s.diffed = Object.assign(s.diffed || {}, { [staged ? 'staged' : 'work']: true });
    return GS_ok(s, out.join('\n'));
  },
  commit(s, g, a) {
    const p = GS_opts(a, { '-m': 'value', '--message': 'value', '-a': 'bool', '--all': 'bool', '--amend': 'bool', '--no-edit': 'bool', '--allow-empty': 'bool', '-v': 'bool', '--verbose': 'bool', '-n': 'bool', '--no-verify': 'bool', '--fixup': 'value', '-q': 'bool', '--quiet': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g), ms = []; // every -m is one more paragraph of the message
    a.forEach((x, i) => { if (x === '--message' || /^-[a-zA-Z]*m$/.test(x)) ms.push(a[i + 1]); else if (/^--message=/.test(x)) ms.push(x.slice(10)); });
    if (p.o['--fixup'] !== undefined) { const fc = GS_commitish(g, p.o['--fixup']); if (!fc) return GS_fail(s, 'fatal: could not lookup commit ' + p.o['--fixup'], 128); ms.length = 0; ms.push('fixup! ' + GS_subj(g, fc)); }
    if (Object.keys(g.conflicts).length) return GS_fail(s, GS_UNMERGED + '\n' + Object.keys(g.conflicts).sort().map(x => 'U\t' + x).join('\n'), 128);
    if (p.o['--amend'] && !H) return GS_fail(s, 'fatal: You have nothing to amend.', 128);
    if (p.o['-a'] || p.o['--all']) for (const x of Object.keys(g.index)) { if (x in g.work) g.index[x] = GS_putBlob(g, g.work[x]); else delete g.index[x]; }
    if (p.pos.length) { for (const x of p.pos) if (!(x in g.work) && !(x in g.index)) return GS_fail(s, GS_pathspecKnown(x), 1); }
    let msg = ms.length ? ms.join('\n\n') : undefined;
    if (msg === undefined && p.o['--amend'] && p.o['--no-edit']) msg = g.objs[H].msg;
    if (msg === undefined && g.op && g.op.kind !== 'rebase') msg = g.op.msg;
    if (msg === undefined) return GS_fail(s, '(No editor in this lab: give the message with -m "…")\nAborting commit due to empty commit message.', 1);
    if (!msg.trim()) return GS_fail(s, 'Aborting commit due to empty commit message.', 1);
    const same = GS_putTree(g, g.index) === (H ? g.objs[H].tree : GS_putTree(g, {}));
    if (same && !p.o['--amend'] && !p.o['--allow-empty'] && !g.op) { s.exit = 1; return { err: GS_status(g, false) }; }
    if (g.op && g.op.kind === 'merge') { const op = g.op; g.op = null; return GS_ok(s, GS_commitNow(s, g, msg, { parents: [H, op.theirs], reflog: 'commit (merge)' })); }
    if (g.op && g.op.kind === 'rebase') return GS_fail(s, '(A rebase is in progress: run git rebase --continue to commit and go on.)', 1);
    if (g.op && g.op.kind !== 'merge') { const op = g.op; g.op = null; return GS_ok(s, GS_commitNow(s, g, msg, { reflog: op.kind, dated: op.kind === 'cherry-pick' })); }
    const out = GS_commitNow(s, g, msg, { amend: p.o['--amend'] }); return GS_ok(s, p.o['-q'] || p.o['--quiet'] ? '' : out);
  },
  log(s, g, a) {
    const dd = a.indexOf('--'), post = dd < 0 ? [] : a.slice(dd + 1);
    const p = GS_opts(dd < 0 ? a : a.slice(0, dd), { '--oneline': 'bool', '--graph': 'bool', '--all': 'bool', '-n': 'value', '--max-count': 'value', '--decorate': 'bool', '--no-decorate': 'bool', '--stat': 'bool', '-p': 'bool', '--patch': 'bool', '--name-only': 'bool', '--name-status': 'bool', '--grep': 'value', '--author': 'value', '-i': 'bool', '--regexp-ignore-case': 'bool', '--pretty': 'value', '--format': 'value', '--abbrev-commit': 'bool', '--reverse': 'bool', '--first-parent': 'bool', '--merges': 'bool', '--no-merges': 'bool', '-s': 'bool', '--no-patch': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g), paths = post.slice();
    let tips = [], excl = [];
    for (const r of p.pos) {
      const m = /^(.*)\.\.(.*)$/.exec(r), c = !m && GS_commitish(g, r);
      if (m) { const x = GS_commitish(g, m[1] || 'HEAD'), y = GS_commitish(g, m[2] || 'HEAD'); if (!x || !y) return GS_fail(s, GS_badRev(r), 128); excl.push(x); tips.push(y); }
      else if (c) tips.push(c); else if (!post.length && (r in g.work || r in g.index)) paths.push(r); else return GS_fail(s, GS_badRev(r), 128);
    }
    if (p.o['--all']) tips = tips.concat(Object.values(g.refs).map(h => GS_peel(g, h)).filter(h => g.objs[h] && g.objs[h].type === 'commit'));
    if (!tips.length && !p.pos.some(r => !paths.includes(r))) { if (!H) return GS_fail(s, 'fatal: your current branch \'' + g.head + '\' does not have any commits yet', 128); tips = [H]; }
    if (p.o['--all'] && H) tips.push(H);
    let list = GS_revList(g, tips, excl);
    if (p.o['--first-parent']) { const keep = new Set(); const X = new Set(); for (const e of excl) for (const x of GS_anc(g, e)) X.add(x); for (let c of tips) while (c && !X.has(c) && !keep.has(c)) { keep.add(c); c = g.objs[c].parents[0]; } list = list.filter(c => keep.has(c)); }
    if (p.o['--merges']) list = list.filter(c => g.objs[c].parents.length > 1); if (p.o['--no-merges']) list = list.filter(c => g.objs[c].parents.length < 2);
    if (paths.length) list = list.filter(c => { const A = GS_tree(g, g.objs[c].parents[0]), B = GS_tree(g, c); return paths.some(x => A[x] !== B[x]); });
    const ic = p.o['-i'] || p.o['--regexp-ignore-case'], rx = (pat, fb) => { try { return new RegExp(pat, ic ? 'i' : ''); } catch (e) { return fb; } };
    if (p.o['--grep'] !== undefined) { const r = rx(p.o['--grep']); list = list.filter(c => r.test(g.objs[c].msg)); }
    if (p.o['--author'] !== undefined) { const r = rx(p.o['--author']); list = list.filter(c => r.test(GS_WHO)); }
    if (p.o['--graph']) list = GS_topo(g, list); const n = p.o['-n'] || p.o['--max-count']; if (n !== undefined) list = list.slice(0, +n);
    if (p.o['--reverse']) list.reverse();
    s.logged = (s.logged || 0) + 1; if (p.o['--graph']) s.graphed = true; if (p.o['--all']) s.loggedAll = true;
    const f = GS_logFormat(p.o['--pretty'] ?? p.o['--format'], p.o['--format'] !== undefined, !!p.o['--oneline']); if (f.err) return GS_fail(s, f.err, 128);
    const opt = { decorate: !p.o['--no-decorate'], abbrev: f.abbrev || !!p.o['--abbrev-commit'], style: f.style, fmt: f.fmt };
    if (p.o['--graph']) return GS_ok(s, GS_graph(g, list, c => GS_view(g, c, opt).replace(/\n/g, f.style === 'oneline' ? '\n' : '\n|   ')));
    const extra = c => { if (p.o['-s'] || p.o['--no-patch']) return ''; if (g.objs[c].parents.length > 1 && !p.o['--stat']) return ''; if (p.o['--name-only']) return GS_changed(g, c).map(x => x[1]).join('\n'); if (p.o['--name-status']) return GS_changed(g, c).map(x => x[0] + '\t' + x[1]).join('\n'); return [p.o['--stat'] ? GS_showStat(g, c) : '', p.o['-p'] || p.o['--patch'] ? GS_patch(g, c) : ''].filter(Boolean).join('\n\n'); };
    const sepTail = f.tight && opt.style === 'format'; // --pretty=format: puts a blank line after a commit that has a stat or patch
    return GS_ok(s, list.map(c => { const x = extra(c); return GS_viewWith(g, c, opt, x, f.tight) + (sepTail && x ? '\n' : ''); }).join(f.tight || opt.style === 'format' ? '\n' : '\n\n').replace(/\n+$/, ''));
  },
  show(s, g, a) {
    const p = GS_opts(a, { '--stat': 'bool', '--oneline': 'bool', '-s': 'bool', '--no-patch': 'bool', '--name-only': 'bool', '--name-status': 'bool', '--pretty': 'value', '--format': 'value', '--abbrev-commit': 'bool', '--no-decorate': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const rev = p.pos[0] || 'HEAD', c = GS_commitish(g, rev);
    if (!c) { const h = GS_resolve(g, rev, false); if (h && g.objs[h].type === 'blob') return GS_ok(s, g.objs[h].text.replace(/\n$/, '')); return GS_fail(s, GS_badRev(rev), 128); }
    const f = GS_logFormat(p.o['--pretty'] ?? p.o['--format'], p.o['--format'] !== undefined, !!p.o['--oneline']); if (f.err) return GS_fail(s, f.err, 128);
    const opt = { decorate: !p.o['--no-decorate'], abbrev: f.abbrev || !!p.o['--abbrev-commit'], style: f.style, fmt: f.fmt };
    const x = p.o['-s'] || p.o['--no-patch'] ? '' : p.o['--name-only'] ? GS_changed(g, c).map(y => y[1]).join('\n') : p.o['--name-status'] ? GS_changed(g, c).map(y => y[0] + '\t' + y[1]).join('\n') : p.o['--stat'] ? GS_showStat(g, c) : GS_patch(g, c);
    return GS_ok(s, GS_viewWith(g, c, opt, x, f.tight));
  },
  branch(s, g, a) {
    const p = GS_opts(a, { '-d': 'bool', '-D': 'bool', '--delete': 'bool', '-v': 'bool', '-vv': 'bool', '-a': 'bool', '--all': 'bool', '-r': 'bool', '--remotes': 'bool', '-m': 'bool', '-M': 'bool', '--move': 'bool', '-c': 'bool', '-C': 'bool', '--copy': 'bool', '-f': 'bool', '--force': 'bool', '-l': 'bool', '--list': 'bool', '--show-current': 'bool', '-u': 'value', '--set-upstream-to': 'value', '--unset-upstream': 'bool', '--merged': 'bool', '--no-merged': 'bool', '--contains': 'bool', '--no-contains': 'bool', '-t': 'bool', '--track': 'bool', '--no-track': 'bool', '-q': 'bool', '--quiet': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const o = p.o, H = GS_head(g), heads = () => Object.keys(g.refs).filter(r => r.startsWith('refs/heads/')).map(r => r.slice(11)).sort(), br = heads(), remote = o['-r'] || o['--remotes'];
    if (o['--show-current']) return GS_ok(s, g.detached ? '' : g.head);
    const track = (name, up) => { g.upstream[name] = up; return 'branch \'' + name + '\' set up to track \'' + up + '\'.'; };
    // git branch -u <upstream> [<branch>]: point a branch at the remote-tracking branch it follows
    if (o['-u'] !== undefined || o['--set-upstream-to'] !== undefined) {
      const up = o['-u'] ?? o['--set-upstream-to'], name = p.pos[0] || (g.detached ? null : g.head);
      if (!name || !g.refs['refs/heads/' + name]) return GS_fail(s, 'fatal: branch \'' + (name || 'HEAD') + '\' does not exist', 128);
      if (!g.refs['refs/remotes/' + up]) return GS_fail(s, 'fatal: the requested upstream branch \'' + up + '\' does not exist\nhint:\nhint: If you are planning on basing your work on an upstream\nhint: branch that already exists at the remote, you may need to\nhint: run "git fetch" to retrieve it.\nhint:\nhint: If you are planning to push out a new local branch that\nhint: will track its remote counterpart, you may want to use\nhint: "git push -u" to set the upstream config as you push.\nhint: Disable this message with "git config set advice.setUpstreamFailure false"', 128);
      return GS_ok(s, track(name, up));
    }
    if (o['--unset-upstream']) { const name = p.pos[0] || g.head; if (!g.refs['refs/heads/' + name]) return GS_fail(s, 'fatal: branch \'' + name + '\' does not exist', 128); if (!g.upstream[name]) return GS_fail(s, 'fatal: branch \'' + name + '\' has no upstream information', 128); delete g.upstream[name]; return GS_ok(s, ''); }
    if (o['-d'] || o['-D'] || o['--delete']) {
      if (!p.pos.length) return GS_fail(s, 'fatal: branch name required', 128);
      const out = []; let bad = false;
      for (const n of p.pos) {
        if (remote) { const ref = 'refs/remotes/' + n; if (!g.refs[ref]) { out.push('error: remote-tracking branch \'' + n + '\' not found'); bad = true; continue; } out.push('Deleted remote-tracking branch ' + n + ' (was ' + GS_short(g.refs[ref]) + ').'); delete g.refs[ref]; continue; }
        if (!g.refs['refs/heads/' + n]) { out.push('error: branch \'' + n + '\' not found'); bad = true; continue; }
        if (!g.detached && n === g.head) { out.push('error: cannot delete branch \'' + n + '\' used by worktree at \'' + GS_PATH + '\''); bad = true; continue; }
        const tip = g.refs['refs/heads/' + n];
        if (!o['-D'] && !GS_isAnc(g, tip, H)) { out.push('error: the branch \'' + n + '\' is not fully merged\nhint: If you are sure you want to delete it, run \'git branch -D ' + n + '\'\nhint: Disable this message with "git config set advice.forceDeleteBranch false"'); bad = true; continue; }
        delete g.refs['refs/heads/' + n]; delete g.upstream[n]; delete (g.blog || {})[n];
        out.push('Deleted branch ' + n + ' (was ' + GS_short(tip) + ').');
      }
      return bad ? GS_fail(s, out.join('\n'), 1) : GS_ok(s, out.join('\n'));
    }
    const force = o['-f'] || o['--force'];
    if (o['-m'] || o['-M'] || o['--move'] || o['-c'] || o['-C'] || o['--copy']) {
      const copy = o['-c'] || o['-C'] || o['--copy'], hard = o['-M'] || o['-C'] || force, [x, y] = p.pos.length === 1 ? [g.head, p.pos[0]] : p.pos;
      if (!x || !y || !g.refs['refs/heads/' + x]) return GS_fail(s, x && p.pos.length ? 'fatal: no branch named \'' + x + '\'' : 'fatal: branch name required', 128);
      if (x !== y && g.refs['refs/heads/' + y] && !hard) return GS_fail(s, 'fatal: a branch named \'' + y + '\' already exists', 128);
      if (x === y) return GS_ok(s, '');
      g.refs['refs/heads/' + y] = g.refs['refs/heads/' + x]; g.blog = g.blog || {};
      if (g.upstream[x]) g.upstream[y] = g.upstream[x];
      if (copy) { g.blog[y] = (g.blog[x] || []).slice(); GS_blog(g, y, g.refs['refs/heads/' + y], 'Branch: copied refs/heads/' + x + ' to refs/heads/' + y); return GS_ok(s, ''); }
      delete g.refs['refs/heads/' + x]; delete g.upstream[x]; g.blog[y] = g.blog[x] || []; delete g.blog[x]; GS_blog(g, y, g.refs['refs/heads/' + y], 'Branch: renamed refs/heads/' + x + ' to refs/heads/' + y);
      if (g.head === x && !g.detached) { g.head = y; g.reflog.unshift({ sha: g.refs['refs/heads/' + y], msg: 'Branch: renamed refs/heads/' + x + ' to refs/heads/' + y }); }
      return GS_ok(s, '');
    }
    const filter = o['--merged'] || o['--no-merged'] || o['--contains'] || o['--no-contains'], listing = o['-l'] || o['--list'] || filter || o['-a'] || o['--all'] || remote || o['-v'] || o['-vv'];
    if (p.pos.length && !(o['-l'] || o['--list'] || filter)) { // create
      const n = p.pos[0], startName = p.pos[1], start = startName ? GS_commitish(g, startName) : H;
      if (!/^[A-Za-z0-9][\w./-]*$/.test(n) || /\.\.|\/$|\.lock$/.test(n)) return GS_fail(s, 'fatal: \'' + n + '\' is not a valid branch name' + (/[*?]/.test(n) ? '\nhint: See \'git help check-ref-format\'\nhint: Disable this message with "git config set advice.refSyntax false"' : ''), 128);
      if (!H && !startName) return GS_fail(s, 'fatal: not a valid object name: \'' + g.head + '\'', 128);
      if (!start) return GS_fail(s, 'fatal: not a valid object name: \'' + startName + '\'', 128);
      if (g.refs['refs/heads/' + n]) { if (!force) return GS_fail(s, 'fatal: a branch named \'' + n + '\' already exists', 128); if (!g.detached && n === g.head) return GS_fail(s, 'fatal: cannot force update the branch \'' + n + '\' used by worktree at \'' + GS_PATH + '\'', 128); }
      g.refs['refs/heads/' + n] = start; GS_blog(g, n, start, 'branch: Created from ' + (startName || 'HEAD'));
      return GS_ok(s, startName && g.refs['refs/remotes/' + startName] && !o['--no-track'] && !force ? track(n, startName) : '');
    }
    // listing: -a / -r add the remote-tracking branches, --merged / --contains filter, a pattern narrows
    const filt = o['--merged'] ? 'merged' : o['--no-merged'] ? 'no-merged' : o['--contains'] ? 'contains' : o['--no-contains'] ? 'no-contains' : null, pos = p.pos.slice();
    let pivot = H;
    if (filt && pos.length) { pivot = GS_commitish(g, pos[0]); if (!pivot) return GS_fail(s, 'fatal: malformed object name ' + pos[0], 128); pos.shift(); }
    const pats = pos.map(x => new RegExp('^' + x.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$'));
    let rows = [];
    if (!remote) for (const b of br) rows.push({ name: b, tip: g.refs['refs/heads/' + b], cur: !g.detached && b === g.head, local: true });
    if (o['-a'] || o['--all'] || remote) for (const r of Object.keys(g.refs).filter(r => r.startsWith('refs/remotes/')).sort()) rows.push({ name: (remote ? '' : 'remotes/') + r.slice(13), tip: g.refs[r] });
    if (filt) rows = rows.filter(r => (filt === 'merged' ? GS_isAnc(g, r.tip, pivot) : filt === 'no-merged' ? !GS_isAnc(g, r.tip, pivot) : filt === 'contains' ? GS_isAnc(g, pivot, r.tip) : !GS_isAnc(g, pivot, r.tip)));
    if (pats.length) rows = rows.filter(r => pats.some(x => x.test(r.name)));
    if (g.detached && !remote && !filt && !pats.length) rows.unshift({ name: '(HEAD detached at ' + GS_short(H) + ')', tip: H, cur: true });
    const verbose = o['-v'] || o['-vv'], w = Math.max(0, ...rows.map(r => r.name.length));
    return GS_ok(s, rows.map(r => (r.cur ? '* ' : '  ') + (verbose ? r.name.padEnd(w) + ' ' + GS_short(r.tip) + (r.local && g.upstream[r.name] ? (o['-vv'] ? ' [' + g.upstream[r.name] + GS_aheadTag(g, r.name) + ']' : GS_aheadTag(g, r.name) === ': gone' ? ' [gone]' : '') : '') + ' ' + GS_subj(g, r.tip) : r.name)).join('\n'));
  },
  switch(s, g, a) {
    const p = GS_opts(a, { '-c': 'value', '-C': 'value', '--create': 'value', '--detach': 'bool', '-d': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g), nw = p.o['-c'] || p.o['--create'] || p.o['-C'];
    if (g.op) return GS_fail(s, 'fatal: cannot switch branch while ' + { merge: 'merging', rebase: 'rebasing', 'cherry-pick': 'cherry-picking', revert: 'reverting' }[g.op.kind] + '\nConsider "git ' + g.op.kind + ' --quit" or "git worktree add".', 128);
    if (nw) {
      const start = p.pos[0] ? GS_commitish(g, p.pos[0]) : H;
      if (g.refs['refs/heads/' + nw] && !p.o['-C']) return GS_fail(s, 'fatal: a branch named \'' + nw + '\' already exists', 128);
      if (p.pos[0] && !start) return GS_fail(s, 'fatal: invalid reference: ' + p.pos[0], 128);
      const bl = start && start !== H ? GS_blocked(g, start, 'checkout') : null; if (bl) return GS_fail(s, bl, 1);
      if (start && start !== H) GS_checkout(g, H, start);
      if (start) { g.refs['refs/heads/' + nw] = start; GS_blog(g, nw, start, 'branch: Created from ' + (p.pos[0] || 'HEAD')); }
      const from = g.detached ? GS_short(H) : g.head; g.detached = null; g.head = nw;
      if (start) GS_log(g, start, 'checkout: moving from ' + from + ' to ' + nw);
      let up = ''; if (p.pos[0] && /^origin\//.test(p.pos[0])) { g.upstream[nw] = p.pos[0]; up = 'branch \'' + nw + '\' set up to track \'' + p.pos[0] + '\'.\n'; }
      return GS_ok(s, up + 'Switched to a new branch \'' + nw + '\'');
    }
    let name = p.pos[0] || (p.o['--detach'] || p.o['-d'] ? 'HEAD' : undefined); if (!name) return GS_fail(s, 'fatal: missing branch or commit argument', 128);
    if (name === '-') { const prev = g.reflog.find(e => /^checkout: moving from /.test(e.msg)); if (!prev) return GS_fail(s, 'fatal: invalid reference: @{-1}', 128); name = /moving from (\S+) to/.exec(prev.msg)[1]; }
    if (p.o['--detach'] || p.o['-d']) {
      const c = GS_commitish(g, name); if (!c) return GS_fail(s, 'fatal: invalid reference: ' + name, 128);
      const bl = GS_blocked(g, c, 'checkout'); if (bl) return GS_fail(s, bl, 1);
      const from = g.detached ? GS_short(H) : g.head, lost = GS_leaving(g, c), prev = g.detached && !lost && H !== c ? 'Previous HEAD position was ' + GS_short(H) + ' ' + GS_subj(g, H) + '\n' : '';
      GS_checkout(g, H, c); g.detached = c; GS_log(g, c, 'checkout: moving from ' + from + ' to ' + c);
      return GS_ok(s, lost + prev + 'HEAD is now at ' + GS_short(c) + ' ' + GS_subj(g, c));
    }
    let target = g.refs['refs/heads/' + name], up = '';
    if (!target && g.refs['refs/remotes/origin/' + name]) { target = g.refs['refs/remotes/origin/' + name]; g.refs['refs/heads/' + name] = target; g.upstream[name] = 'origin/' + name; GS_blog(g, name, target, 'branch: Created from refs/remotes/origin/' + name); up = 'branch \'' + name + '\' set up to track \'origin/' + name + '\'.\n'; GS_checkout(g, H, target); const from = g.detached ? GS_short(H) : g.head; g.detached = null; g.head = name; GS_log(g, target, 'checkout: moving from ' + from + ' to ' + name); return GS_ok(s, up + 'Switched to a new branch \'' + name + '\''); }
    if (!target) return GS_fail(s, GS_commitish(g, name) ? 'fatal: a branch is expected, got commit \'' + name + '\'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.' : 'fatal: invalid reference: ' + name, 128);
    if (!g.detached && name === g.head) return GS_ok(s, 'Already on \'' + name + '\'' + (GS_track(g, name) ? '\n' + GS_track(g, name).split('\n')[0] : ''));
    const bl = GS_blocked(g, target, 'checkout'); if (bl) return GS_fail(s, bl, 1);
    const wasDet = g.detached, lost = wasDet ? GS_leaving(g, target) : '', prev = wasDet && !lost ? 'Previous HEAD position was ' + GS_short(H) + ' ' + GS_subj(g, H) + '\n' : '';
    GS_checkout(g, H, target); const from = wasDet ? GS_short(H) : g.head; g.detached = null; g.head = name;
    GS_log(g, target, 'checkout: moving from ' + from + ' to ' + name);
    return GS_ok(s, lost + prev + 'Switched to branch \'' + name + '\'' + (GS_track(g, name) ? '\n' + GS_track(g, name) : ''));
  },
  checkout(s, g, a) {
    if (a.includes('--ours') || a.includes('--theirs')) return GS_side(s, g, a.filter(x => !/^--(ours|theirs)$/.test(x) && x !== '--'), a.includes('--ours') ? 'ours' : 'theirs', true);
    if (a[0] === '--' || (a.length === 1 && a[0] in g.index && !g.refs['refs/heads/' + a[0]])) {
      const ps = a.filter(x => x !== '--'), n = ps.filter(x => x in g.index && g.work[x] !== GS_text(g, g.index[x])).length, r = GS_CMDS.restore(s, g, ps);
      return r && r.err ? r : GS_ok(s, 'Updated ' + n + ' path' + (n === 1 ? '' : 's') + ' from the index');
    }
    if (a[0] === '-b' || a[0] === '-B') return GS_CMDS.switch(s, g, ['-c'].concat(a.slice(1)));
    if (a[0] && !g.refs['refs/heads/' + a[0]] && !g.refs['refs/remotes/origin/' + a[0]] && GS_commitish(g, a[0])) {
      const was = g.detached, r = GS_CMDS.switch(s, g, ['--detach', a[0]]); if (r && r.err) return r;
      if (was) return r;
      return GS_ok(s, 'Note: switching to \'' + a[0] + '\'.\n\nYou are in \'detached HEAD\' state. You can look around, make experimental\nchanges and commit them, and you can discard any commits you make in this\nstate without impacting any branches by switching back to a branch.\n\nIf you want to create a new branch to retain commits you create, you may\ndo so (now or later) by using -c with the switch command. Example:\n\n  git switch -c <new-branch-name>\n\nOr undo this operation with:\n\n  git switch -\n\nTurn off this advice by setting config variable advice.detachedHead to false\n\n' + r);
    }
    return GS_CMDS.switch(s, g, a);
  },
  restore(s, g, a) {
    const p = GS_opts(a, { '--staged': 'bool', '-S': 'bool', '--worktree': 'bool', '-W': 'bool', '--source': 'value', '-s': 'value', '--ours': 'bool', '--theirs': 'bool', '-p': 'bool', '--patch': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (p.o['-p'] || p.o['--patch']) return GS_fail(s, '(Interactive: git restore -p asks about each hunk, and this lab has no prompt. See the lesson text.)', 1);
    if (!p.pos.length) return GS_fail(s, 'fatal: you must specify path(s) to restore', 128);
    if (p.o['--ours'] || p.o['--theirs']) return GS_side(s, g, p.pos, p.o['--ours'] ? 'ours' : 'theirs', false);
    const staged = p.o['--staged'] || p.o['-S'], work = p.o['--worktree'] || p.o['-W'] || !staged, src = p.o['--source'] || p.o['-s'];
    const S = src ? GS_commitish(g, src) : null; if (src && !S) return GS_fail(s, 'fatal: could not resolve ' + src, 128);
    const H = GS_tree(g, GS_head(g));
    for (const x of p.pos) if (!(x in g.work) && !(x in g.index) && !(x in H) && !(S && x in GS_tree(g, S))) return GS_fail(s, GS_pathspecKnown(x), 1);
    for (const x of p.pos) {
      if (staged) { const from = S ? GS_tree(g, S) : H; if (x in from) g.index[x] = from[x]; else delete g.index[x]; delete g.conflicts[x]; }
      if (work) { const from = S ? GS_tree(g, S) : staged ? H : g.index; if (x in from) g.work[x] = GS_text(g, from[x]); else if (!(x in g.index)) { /* untracked: left alone */ } }
    }
    return GS_ok(s, '');
  },
  reset(s, g, a) {
    const p = GS_opts(a, { '--soft': 'bool', '--mixed': 'bool', '--hard': 'bool', '--keep': 'bool', '-q': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g); if (!H) return GS_fail(s, GS_badRev(p.pos[0] || 'HEAD'), 128);
    const first = p.pos[0], c = first ? GS_commitish(g, first) : H;
    if (first && !c) {
      if (first in g.index || first in GS_tree(g, H)) { const T = GS_tree(g, H); for (const x of p.pos) { if (x in T) g.index[x] = T[x]; else delete g.index[x]; } return GS_ok(s, 'Unstaged changes after reset:\n' + GS_changes(g).unstaged.map(([k, x]) => k + '\t' + x).join('\n')); }
      return GS_fail(s, GS_badRev(first), 128);
    }
    if (g.op) { if (!p.o['--hard']) return GS_fail(s, '(Finish or abort the ' + g.op.kind + ' first: git ' + g.op.kind + ' --abort)', 1); g.op = null; }
    if (p.o['--keep'] && !p.o['--hard'] && !p.o['--soft']) { // like --hard, but never throws local changes away: it stops at the first file it would have to overwrite
      const A = GS_tree(g, H), T = GS_tree(g, c);
      for (const x of Object.keys(g.index).concat(Object.keys(T)).filter((y, i, l) => l.indexOf(y) === i).sort()) {
        if (A[x] === T[x]) continue;
        const stagedHere = g.index[x] !== A[x], modified = x in g.index && g.work[x] !== GS_text(g, g.index[x]);
        if (stagedHere || modified) return GS_fail(s, 'error: Entry \'' + x + '\' ' + (stagedHere ? 'would be overwritten by merge. Cannot merge.' : 'not uptodate. Cannot merge.') + '\nfatal: Could not reset index file to revision \'' + (first || 'HEAD') + '\'.', 128);
      }
      for (const x of Object.keys(A)) if (A[x] !== T[x]) { if (x in T) { g.index[x] = T[x]; g.work[x] = GS_text(g, T[x]); } else { delete g.index[x]; delete g.work[x]; } }
      for (const x of Object.keys(T)) if (!(x in A)) { g.index[x] = T[x]; g.work[x] = GS_text(g, T[x]); }
      g.index = Object.assign({}, T); g.orig = H; GS_setHead(g, c); GS_log(g, c, 'reset: moving to ' + (first || 'HEAD')); return GS_ok(s, ''); // staged edits in other files become unstaged
    }
    g.orig = H; GS_setHead(g, c); GS_log(g, c, 'reset: moving to ' + (first || 'HEAD'));
    if (p.o['--soft']) return GS_ok(s, '');
    if (p.o['--hard']) { GS_hardTo(g, c); return GS_ok(s, 'HEAD is now at ' + GS_short(c) + ' ' + GS_subj(g, c)); }
    const T = GS_tree(g, c); g.index = {}; for (const x of Object.keys(T)) g.index[x] = T[x]; g.conflicts = {};
    const un = GS_changes(g).unstaged;
    return GS_ok(s, un.length ? 'Unstaged changes after reset:\n' + un.map(([k, x]) => k + '\t' + x).join('\n') : '');
  },
  revert(s, g, a) { return GS_pick(s, g, a, 'revert'); },
  'cherry-pick'(s, g, a) { return GS_pick(s, g, a, 'cherry-pick'); },
  merge(s, g, a) {
    const p = GS_opts(a, { '--no-ff': 'bool', '--ff-only': 'bool', '--abort': 'bool', '--continue': 'bool', '-m': 'value', '--squash': 'bool', '--no-commit': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g), squash = p.o['--squash'], SQ = 'Squash commit -- not updating HEAD';
    if (p.o['--abort']) { if (!g.op || g.op.kind !== 'merge') return GS_fail(s, 'fatal: There is no merge to abort (MERGE_HEAD missing).', 128); g.op = null; GS_hardTo(g, H); return GS_ok(s, ''); }
    if (p.o['--continue']) return GS_CMDS.commit(s, g, []);
    if (g.op && g.op.kind === 'rebase') return GS_fail(s, '(A rebase is in progress: finish it first.)', 128);
    if (Object.keys(g.conflicts).length) return GS_fail(s, 'error: Merging is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add/rm <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.', 128);
    if (g.op) return GS_fail(s, g.op.kind === 'merge' ? 'fatal: You have not concluded your merge (MERGE_HEAD exists).\nPlease, commit your changes before you merge.' : 'fatal: You have not concluded your ' + g.op.kind + ' (' + (g.op.kind === 'revert' ? 'REVERT_HEAD' : 'CHERRY_PICK_HEAD') + ' exists).\nPlease, commit your changes before you merge.', 128);
    const name = p.pos[0]; if (!name) return GS_fail(s, 'fatal: No remote for the current branch.', 128);
    const T = GS_commitish(g, name); if (!T) return GS_fail(s, 'merge: ' + name + ' - not something we can merge', 1);
    if (GS_isAnc(g, T, H)) return GS_ok(s, 'Already up to date.');
    const base = GS_base(g, H, T), label = name;
    if (base === H && !p.o['--no-ff']) {
      const bl = GS_blocked(g, T, 'merge'); if (bl) return GS_fail(s, bl, 1);
      const st = GS_stat(g, GS_tree(g, H), GS_tree(g, T)); GS_checkout(g, H, T);
      if (!squash) { GS_setHead(g, T); GS_log(g, T, 'merge ' + name + ': Fast-forward'); } else { for (const x of Object.keys(GS_tree(g, H))) if (!(x in GS_tree(g, T))) delete g.index[x]; }
      return GS_ok(s, 'Updating ' + GS_short(H) + '..' + GS_short(T) + '\nFast-forward\n' + (squash ? SQ + '\n' : '') + st.diffstat + '\n' + st.summary + (st.modes.length ? '\n' + st.modes.join('\n') : ''));
    }
    if (p.o['--ff-only']) return GS_fail(s, 'fatal: Not possible to fast-forward, aborting.', 128);
    const bl = GS_blocked(g, T, 'merge'); if (bl) return GS_fail(s, bl, 1);
    const r = GS_mergeTrees(g, base, H, T, label), msg = p.o['-m'] || 'Merge branch \'' + name.replace(/^origin\//, '') + '\'' + (name.startsWith('origin/') ? ' of ' + GS_url(g).replace(/\.git$/, '') : '') + (g.head !== 'main' && !g.detached ? ' into ' + g.head : '');
    if (Object.keys(r.conflicts).length) {
      GS_checkoutIndexTo(g, H, r.tree); GS_applyConflicts(g, r.tree, r.conflicts); if (!squash) g.op = { kind: 'merge', theirs: T, msg: msg + '\n\n# Conflicts:\n' + Object.keys(r.conflicts).sort().map(x => '#\t' + x).join('\n') };
      return GS_fail(s, r.msgs.join('\n') + (squash ? '\n' + SQ : '') + '\nAutomatic merge failed; fix conflicts and then commit the result.', 1);
    }
    if (squash || p.o['--no-commit']) { // stop with the merged result staged: --squash forgets the second parent, --no-commit keeps it
      g.index = Object.assign({}, r.tree); GS_checkoutIndex(g, H); if (!squash) g.op = { kind: 'merge', theirs: T, msg };
      return GS_ok(s, r.msgs.concat(['Automatic merge went well; stopped before committing as requested']).concat(squash ? [SQ] : []).join('\n'));
    }
    const before = GS_tree(g, H); g.index = Object.assign({}, r.tree); GS_checkoutIndex(g, H);
    const c = GS_putCommit(g, g.index, [H, T], msg); GS_setHead(g, c); GS_log(g, c, 'merge ' + name + ': Merge made by the \'ort\' strategy.');
    const st = GS_stat(g, before, GS_tree(g, c));
    return GS_ok(s, r.msgs.concat(['Merge made by the \'ort\' strategy.']).join('\n') + (st.diffstat ? '\n' + st.diffstat + '\n' + st.summary : '') + (st.modes.length ? '\n' + st.modes.join('\n') : ''));
  },
  rebase(s, g, a) {
    const p = GS_opts(a, { '--continue': 'bool', '--abort': 'bool', '--skip': 'bool', '-i': 'bool', '--interactive': 'bool', '--onto': 'value', '--autosquash': 'bool', '--no-autosquash': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (p.o['-i'] || p.o['--interactive']) return GS_fail(s, '(Interactive rebase opens an editor with a todo list: pick, reword, edit, squash, fixup, drop. This lab has no editor; see the lesson text.)', 1);
    const op = g.op && g.op.kind === 'rebase' ? g.op : null;
    if (p.o['--abort']) { if (!op) return GS_fail(s, 'fatal: no rebase in progress', 128); GS_hardTo(g, op.orig); g.detached = null; g.head = op.branch; g.refs['refs/heads/' + op.branch] = op.orig; g.op = null; GS_log(g, op.orig, 'rebase (abort): returning to refs/heads/' + op.branch); return GS_ok(s, ''); }
    if (p.o['--continue'] || p.o['--skip']) {
      if (!op) return GS_fail(s, 'fatal: no rebase in progress', 128);
      if (p.o['--continue'] && Object.keys(g.conflicts).length) return GS_fail(s, 'error: you must edit all merge conflicts and then\nmark them as resolved using git add', 1);
      let out = '';
      if (p.o['--skip']) GS_hardTo(g, GS_head(g));
      else { const c = GS_putCommit(g, g.index, [GS_head(g)], g.objs[op.current].msg); const st = GS_stat(g, GS_tree(g, GS_head(g)), GS_tree(g, c)); g.detached = c; GS_log(g, c, 'rebase (continue): ' + GS_subj(g, c)); out = '[detached HEAD ' + GS_short(c) + '] ' + GS_subj(g, c) + (st.summary ? '\n' + st.summary : '') + '\n'; }
      const r = GS_replay(s, g, op); return r.err ? GS_fail(s, out + r.err, 1) : GS_ok(s, out + r.out);
    }
    if (op) return GS_fail(s, 'fatal: It seems that there is already a rebase-merge directory, and\nI wonder if you are in the middle of another rebase.\n(Use git rebase --continue or git rebase --abort.)', 128);
    if (Object.keys(g.conflicts).length) return GS_fail(s, Object.keys(g.conflicts).sort().map(x => x + ': needs merge').join('\n') + '\nerror: cannot rebase: You have unstaged changes.\nerror: additionally, your index contains uncommitted changes.\nerror: Please commit or stash them.', 1);
    if (g.op) return GS_fail(s, 'error: cannot rebase: You have unmerged files.', 128);
    const [upArg, brArg] = p.pos, labDetached = '(This lab rebases branches: switch to one first.)';
    if (g.detached && !brArg) return GS_fail(s, labDetached, 1);
    const up = upArg || (g.upstream[g.head] || null); if (!up) return GS_fail(s, 'There is no tracking information for the current branch.\nPlease specify which branch you want to rebase against.', 1);
    const U = GS_commitish(g, up); if (!U) return GS_fail(s, 'fatal: invalid upstream \'' + up + '\'', 128);
    const N = p.o['--onto'] ? GS_commitish(g, p.o['--onto']) : U; if (!N) return GS_fail(s, 'fatal: Does not point to a valid commit \'' + p.o['--onto'] + '\'', 128);
    if (brArg && !g.refs['refs/heads/' + brArg]) return GS_fail(s, GS_commitish(g, brArg) ? labDetached : 'fatal: no such branch/commit \'' + brArg + '\'', brArg && GS_commitish(g, brArg) ? 1 : 128);
    if (GS_dirty(g).length) return GS_fail(s, 'error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.', 1);
    // git rebase <upstream> <branch> switches to <branch> first, then rebases it
    const br = brArg || g.head, H = g.refs['refs/heads/' + br], base = GS_base(g, H, U);
    if (GS_isAnc(g, U, H) && N === U && !p.o['--autosquash']) { if (brArg) { const same = !g.detached && g.head === br; GS_checkout(g, GS_head(g), H); g.detached = null; g.head = br; for (let i = same ? 2 : 1; i--;) GS_log(g, H, 'rebase: checkout ' + br); } return GS_ok(s, 'Current branch ' + br + ' is up to date.'); }
    const todo = []; let x = H; while (x && x !== base) { if (g.objs[x].parents.length === 1) todo.unshift(x); x = g.objs[x].parents[0]; }
    const upPatches = new Set(GS_revList(g, [U], [base]).map(c => GS_patchId(g, c)));
    let plan = todo.filter(c => !upPatches.has(GS_patchId(g, c))); const fixups = {};
    if (p.o['--autosquash'] || (GS_cfgGet(s, g, 'rebase.autosquash') === 'true' && !p.o['--no-autosquash'])) { // "fixup! <subject>" commits move right after the commit they fix, and melt into it
      for (const c of plan.slice()) { const m = /^fixup! (.*)$/.exec(GS_subj(g, c)); if (!m) continue; const want = m[1].replace(/^(fixup|squash)! /, ''), at = plan.findIndex(x => x !== c && !fixups[x] && (GS_subj(g, x).startsWith(want) || x.startsWith(want))); if (at < 0) continue; plan.splice(plan.indexOf(c), 1); let j = plan.findIndex(x => x !== c && !fixups[x] && (GS_subj(g, x).startsWith(want) || x.startsWith(want))) + 1; while (fixups[plan[j]]) j++; plan.splice(j, 0, c); fixups[c] = true; }
    }
    const o2 = { kind: 'rebase', onto: N, branch: br, orig: H, todo: plan, current: null, n: 0, total: plan.length, fixups };
    if (brArg) { GS_checkout(g, GS_head(g), H); g.detached = null; g.head = br; }
    g.orig = H; GS_checkout(g, H, N); g.detached = N; GS_log(g, N, 'rebase (start): checkout ' + (p.o['--onto'] || up)); g.op = o2;
    const r = GS_replay(s, g, o2); return r.err ? GS_fail(s, r.err, 1) : GS_ok(s, r.out);
  },
  reflog(s, g, a) {
    const args = a[0] === 'show' ? a.slice(1) : a; let n = Infinity, ref = 'HEAD', date = null;
    if (['expire', 'delete', 'drop', 'exists'].includes(args[0])) return GS_fail(s, '(This lab has git reflog [show] [<ref>] [-n <number>]: it keeps every entry.)', 1);
    for (let i = 0; i < args.length; i++) {
      const x = args[i];
      if (x === '-n' || x === '--max-count') { n = +args[++i]; if (args[i] === undefined || !(n >= 0)) return GS_fail(s, 'fatal: \'' + (args[i] ?? '') + '\': not a non-negative integer', 128); }
      else if (/^-\d+$/.test(x)) n = +x.slice(1); else if (/^--max-count=\d+$/.test(x)) n = +x.slice(12); else if (x === '--oneline' || x === '--') continue;
      else if (/^--date=/.test(x)) { date = x.slice(7); if (!(date in GS_DATES)) return GS_fail(s, 'fatal: unknown date format ' + date, 128); }
      else if (/^-/.test(x)) return GS_fail(s, 'error: unknown option `' + x.replace(/^-+/, '') + '\'', 129); else ref = x;
    }
    const br = /^(?:refs\/heads\/)?(.+)$/.exec(ref)[1], isHead = ref === 'HEAD' || ref === '@';
    if (!isHead && !g.refs['refs/heads/' + br] && !GS_resolve(g, ref)) return GS_fail(s, GS_badRev(ref), 128);
    s.refloged = true;
    const log = isHead ? g.reflog : (g.blog || {})[br] || [], label = isHead ? 'HEAD' : ref;
    return GS_ok(s, log.slice(0, n).map((e, i) => GS_short(e.sha) + GS_decor(g, e.sha) + ' ' + label + '@{' + (date ? GS_DATES[date] : i) + '}: ' + e.msg).join('\n'));
  },
  stash(s, g, a) {
    const sub = a[0] && !/^-/.test(a[0]) ? a[0] : 'push', rest = a[0] === sub ? a.slice(1) : a;
    const H = GS_head(g);
    if (sub === 'push' || sub === 'save') {
      const p = GS_opts(rest, { '-m': 'value', '--message': 'value', '-u': 'bool', '--include-untracked': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
      if (!H) return GS_fail(s, 'You do not have the initial commit yet', 1);
      const c = GS_changes(g), withU = p.o['-u'] || p.o['--include-untracked'];
      if (!c.staged.length && !c.unstaged.length && !(withU && c.untracked.length)) return GS_ok(s, 'No local changes to save');
      const label = (p.o['-m'] || p.o['--message'] ? 'On ' + (g.detached ? '(no branch)' : g.head) + ': ' + (p.o['-m'] || p.o['--message']) : 'WIP on ' + (g.detached ? '(no branch)' : g.head) + ': ' + GS_short(H) + ' ' + GS_subj(g, H));
      const entry = { label, index: Object.assign({}, g.index), work: {}, untracked: {} };
      for (const x of Object.keys(g.index)) entry.work[x] = g.work[x];
      if (withU) for (const x of c.untracked) { entry.untracked[x] = g.work[x]; delete g.work[x]; }
      const wmap = {}; for (const [x, t] of Object.entries(entry.work)) if (t !== undefined) wmap[x] = GS_putBlob(g, t);
      entry.sha = GS_putCommit(g, wmap, [H, GS_putCommit(g, entry.index, [H], 'index on ' + label.replace(/^WIP on /, ''))], label, true, true);
      g.stash.unshift(entry); GS_hardTo(g, H); for (const [x, t] of Object.entries(entry.untracked)) delete g.work[x];
      for (const x of c.untracked) if (!withU) g.work[x] = g.work[x];
      return GS_ok(s, 'Saved working directory and index state ' + label);
    }
    if (sub === 'list') return GS_ok(s, g.stash.map((e, i) => 'stash@{' + i + '}: ' + e.label).join('\n'));
    // <stash> is "stash@{n}" or just n; no argument means the newest entry
    const pick = arg => {
      if (arg === undefined && !g.stash.length) return { err: GS_fail(s, 'No stash entries found.', 128) };
      const m = arg === undefined ? ['', '0'] : /^(?:stash@\{)?(\d+)\}?$/.exec(arg);
      if (!m || !g.stash.length) return { err: GS_fail(s, 'error: ' + arg + ' is not a valid reference', 128) };
      if (+m[1] >= g.stash.length) return { err: GS_fail(s, 'fatal: log for \'stash\' only has ' + g.stash.length + ' entr' + (g.stash.length === 1 ? 'y' : 'ies'), 128) };
      return { i: +m[1], e: g.stash[+m[1]] };
    };
    if (sub === 'show') {
      const r = pick(rest.find(x => !/^-/.test(x))); if (r.err) return r.err;
      const A = GS_tree(g, g.objs[r.e.sha].parents[0]), B = GS_tree(g, r.e.sha);
      if (rest.includes('-p') || rest.includes('--patch')) return GS_ok(s, [...new Set([...Object.keys(A), ...Object.keys(B)])].sort().filter(x => A[x] !== B[x]).map(x => GS_fileDiff(x, GS_text(g, A[x]), GS_text(g, B[x]), A[x], B[x])).join('\n'));
      const st = GS_stat(g, A, B); return GS_ok(s, st.diffstat + '\n' + st.summary);
    }
    if (sub === 'clear') { g.stash = []; return GS_ok(s, ''); }
    if (sub === 'drop') { const r = pick(rest[0]); if (r.err) return r.err; g.stash.splice(r.i, 1); return GS_ok(s, 'Dropped refs/stash@{' + r.i + '} (' + r.e.sha + ')'); }
    if (sub === 'pop' || sub === 'apply') {
      const r = pick(rest.find(x => !/^-/.test(x))); if (r.err) return r.err; const e = r.e, kept = sub === 'pop' ? '\nThe stash entry is kept in case you need it again.' : '', stat = after => GS_status(g, false) + (after && GS_changes(g).staged.length ? '\n' : '') + after; // git ends a status that has no summary line with a blank line
      const base = g.objs[e.sha].parents[0], B0 = GS_tree(g, base), T0 = GS_tree(g, e.sha);
      // a file the stash changes must be clean here, or git refuses before touching anything
      if (Object.keys(g.conflicts).length) return GS_fail(s, 'error: could not write index\n' + Object.keys(g.conflicts).sort().map(x => x + ': needs merge').join('\n'), 128);
      const HT0 = GS_tree(g, H), clash = GS_dirty(g).filter(x => (B0[x] !== T0[x] || !(x in T0)) && g.work[x] !== GS_text(g, T0[x]) && HT0[x] === B0[x]);
      if (clash.length) return GS_fail(s, 'error: Your local changes to the following files would be overwritten by merge:\n' + clash.map(x => '\t' + x).join('\n') + '\nPlease commit your changes or stash them before you merge.\nAborting\n' + stat(kept), 128);
      const m = GS_mergeTrees(g, base, H, e.sha, 'Stashed changes', 'Updated upstream'), conflicted = Object.keys(m.conflicts).length, HT = GS_tree(g, H);
      for (const x of Object.keys(HT)) if (!(x in m.tree) && !m.conflicts[x]) { delete g.work[x]; if (conflicted) delete g.index[x]; }
      for (const [x, h] of Object.entries(m.tree)) { if (m.conflicts[x]) continue; g.work[x] = GS_text(g, h); if (conflicted || !(x in HT)) g.index[x] = h; } // a clean pop leaves edits unstaged; new files and a conflicted pop stage them
      for (const [x, tx] of Object.entries(e.untracked)) g.work[x] = tx;
      if (conflicted) { GS_applyConflicts(g, m.tree, m.conflicts); return GS_fail(s, m.msgs.join('\n') + '\n' + stat(kept), 1); }
      const drop = sub === 'pop' ? '\nDropped refs/stash@{' + r.i + '} (' + e.sha + ')' : '';
      if (sub === 'pop') g.stash.splice(r.i, 1);
      const out = (m.msgs.length ? m.msgs.join('\n') + '\n' : '') + stat(drop);
      s.popped = true;
      return GS_ok(s, out);
    }
    return GS_fail(s, 'error: unknown subcommand: ' + sub, 129);
  },
  bisect(s, g, a) { return GS_bisect(s, g, a); },
  remote(s, g, a) {
    const sub = a[0] && !/^-/.test(a[0]) ? a[0] : null, rest = sub ? a.slice(1) : a, only = n => n === 'origin' ? null : '(This lab has one remote, called origin.)';
    if (!sub) { const p = GS_opts(rest, { '-v': 'bool', '--verbose': 'bool' }); if (p.err) return GS_fail(s, p.err, 129); if (!g.remote) return GS_ok(s, ''); return GS_ok(s, p.o['-v'] || p.o['--verbose'] ? 'origin\t' + GS_url(g) + ' (fetch)\norigin\t' + GS_url(g) + ' (push)' : 'origin'); }
    if (sub === 'add') {
      const [name, url] = GS_opts(rest, {}).pos; if (!name || !url || rest.length !== 2) return GS_fail(s, 'usage: git remote add [<options>] <name> <url>\n\n    -f, --[no-]fetch      fetch the remote branches\n    --[no-]tags           import all tags and associated objects when fetching\n                          or do not fetch any tag at all (--no-tags)\n    -t, --[no-]track <branch>\n                          branch(es) to track\n    -m, --[no-]master <branch>\n                          master branch\n    --[no-]mirror[=(push|fetch)]\n                          set up remote as a mirror to push to or fetch from\n', 129);
      if (g.remote && name === 'origin') return GS_fail(s, 'error: remote origin already exists.', 3);
      if (only(name)) return GS_fail(s, only(name), 1);
      g.remote = { refs: {}, url }; return GS_ok(s, '');
    }
    if (sub === 'remove' || sub === 'rm') {
      const n = rest[0]; if (!n || !g.remote || n !== 'origin') return GS_fail(s, 'error: No such remote: \'' + (n || '') + '\'', 2);
      for (const r of Object.keys(g.refs).filter(x => x.startsWith('refs/remotes/origin/'))) delete g.refs[r];
      for (const b of Object.keys(g.upstream)) delete g.upstream[b]; g.remote = null; return GS_ok(s, '');
    }
    if (sub === 'get-url' || sub === 'set-url') {
      const [n, url] = rest; if (!g.remote || n !== 'origin') return GS_fail(s, 'error: No such remote \'' + (n || '') + '\'', 2);
      if (sub === 'get-url') return GS_ok(s, GS_url(g)); if (!url) return GS_fail(s, 'usage: git remote set-url [--push] <name> <newurl> [<oldurl>]\n   or: git remote set-url --add <name> <newurl>\n   or: git remote set-url --delete <name> <url>\n', 129); g.remote.url = url; return GS_ok(s, '');
    }
    if (['rename', 'show', 'prune', 'update', 'set-head', 'set-branches'].includes(sub)) return GS_fail(s, '(This lab supports git remote [-v], add, remove, get-url and set-url.)', 1);
    return GS_fail(s, 'error: unknown subcommand: `' + sub + '\'\nusage: git remote [-v | --verbose]\n   or: git remote add [-t <branch>] [-m <master>] [-f] [--tags | --no-tags] [--mirror=<fetch|push>] <name> <url>', 129);
  },
  fetch(s, g, a) {
    const p = GS_opts(a, { '--prune': 'bool', '-p': 'bool', '--all': 'bool', '-t': 'bool', '--tags': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!g.remote) return GS_fail(s, 'fatal: No remote repository specified.  Please, specify either a URL or a\nremote name from which new revisions should be fetched.', 128);
    if (p.pos[0] && p.pos[0] !== 'origin') return GS_fail(s, 'fatal: \'' + p.pos[0] + '\' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.', 128);
    s.fetched = (s.fetched || 0) + 1;
    return GS_ok(s, GS_fetch(g, p.o['--prune'] || p.o['-p']));
  },
  pull(s, g, a) {
    const p = GS_opts(a, { '--rebase': 'bool', '-r': 'bool', '--no-rebase': 'bool', '--ff-only': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!g.remote) return GS_fail(s, 'fatal: No remote repository specified.', 128);
    if (g.detached) return GS_fail(s, 'You are not currently on a branch.\nPlease specify which branch you want to merge with.', 1);
    const u = g.upstream[g.head]; if (!u) return GS_fail(s, 'There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\nSee git-pull(1) for details.\n\n    git pull <remote> <branch>\n\nIf you wish to set tracking information for this branch you can do so with:\n\n    git branch --set-upstream-to=origin/<branch> ' + g.head, 1);
    if (GS_dirty(g).length) return GS_fail(s, 'error: cannot pull with rebase: You have unstaged changes.\nerror: Please commit or stash them.', 128);
    const f = GS_fetch(g), H = GS_head(g), R = g.refs['refs/remotes/' + u], pre = f ? f + '\n' : '';
    s.pulled = (s.pulled || 0) + 1;
    if (GS_isAnc(g, R, H)) return GS_ok(s, pre + 'Already up to date.');
    if (GS_isAnc(g, H, R)) { const r = GS_CMDS.merge(s, g, [u]); return r && r.err ? r : GS_ok(s, pre + r); }
    const mode = p.o['--rebase'] || p.o['-r'] ? 'rebase' : p.o['--no-rebase'] ? 'merge' : p.o['--ff-only'] ? 'ff' : GS_cfgGet(s, g, 'pull.rebase') === 'true' ? 'rebase' : GS_cfgGet(s, g, 'pull.rebase') === 'false' ? 'merge' : GS_cfgGet(s, g, 'pull.ff') === 'only' ? 'ff' : null;
    if (mode === 'ff') return GS_fail(s, pre + 'fatal: Not possible to fast-forward, aborting.', 128);
    if (!mode) return GS_fail(s, pre + 'hint: You have divergent branches and need to specify how to reconcile them.\nhint: You can do so by running one of the following commands sometime before\nhint: your next pull:\nhint:\nhint:   git config pull.rebase false  # merge\nhint:   git config pull.rebase true   # rebase\nhint:   git config pull.ff only       # fast-forward only\nhint:\nhint: You can replace "git config" with "git config --global" to set a default\nhint: preference for all repositories. You can also pass --rebase, --no-rebase,\nhint: or --ff-only on the command line to override the configured default per\nhint: invocation.\nfatal: Need to specify how to reconcile divergent branches.', 128);
    const r = mode === 'rebase' ? GS_CMDS.rebase(s, g, [u]) : GS_CMDS.merge(s, g, [u]);
    return r && r.err !== undefined ? GS_fail(s, pre + r.err, s.exit || 1) : GS_ok(s, pre + r);
  },
  push(s, g, a) {
    const p = GS_opts(a, { '-u': 'bool', '--set-upstream': 'bool', '-f': 'bool', '--force': 'bool', '--force-with-lease': 'bool', '--force-if-includes': 'bool', '--tags': 'bool', '--delete': 'bool', '-d': 'bool', '-n': 'bool', '--dry-run': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!g.remote) return GS_fail(s, 'fatal: No configured push destination.', 128);
    const remote = p.pos[0] || 'origin';
    if (remote !== 'origin') return GS_fail(s, 'fatal: \'' + remote + '\' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.', 128);
    const dry = p.o['-n'] || p.o['--dry-run'], to0 = 'To ' + GS_url(g) + '\n', failed = '\nerror: failed to push some refs to \'' + GS_url(g) + '\'';
    if (p.o['--delete'] || p.o['-d'] || /^:./.test(p.pos[1] || '')) { // git push origin --delete <name>, or the old spelling git push origin :<name>
      const names = p.o['--delete'] || p.o['-d'] ? p.pos.slice(1) : [p.pos[1].slice(1)]; if (!names.length) return GS_fail(s, 'fatal: --delete doesn\'t make sense without any refs', 128);
      const refs = names.map(n => ['refs/heads/' + n, 'refs/tags/' + n].find(r => g.remote.refs[r])), gone = names.findIndex((n, i) => !refs[i]);
      if (gone >= 0) return GS_fail(s, 'error: unable to delete \'' + names[gone] + '\': remote ref does not exist' + failed, 1);
      if (!dry) refs.forEach(r => { delete g.remote.refs[r]; delete g.refs['refs/remotes/origin/' + r.slice(11)]; });
      return GS_ok(s, to0 + names.map(n => ' - [deleted]         ' + n).join('\n'));
    }
    const tagRef = p.pos[1] && g.refs['refs/tags/' + p.pos[1].replace(/^refs\/tags\//, '')] && !g.refs['refs/heads/' + p.pos[1]] ? 'refs/tags/' + p.pos[1].replace(/^refs\/tags\//, '') : null;
    if (p.o['--tags'] || tagRef) {
      const names = tagRef ? [tagRef] : Object.keys(g.refs).filter(r => r.startsWith('refs/tags/')).sort(), fresh = names.filter(r => g.remote.refs[r] !== g.refs[r]), clash = fresh.filter(r => g.remote.refs[r]);
      if (!fresh.length) return GS_ok(s, 'Everything up-to-date');
      if (clash.length) return GS_fail(s, to0 + clash.map(r => ' ! ' + '[rejected]'.padEnd(18) + r.slice(10) + ' -> ' + r.slice(10) + ' (already exists)').join('\n') + failed + '\nhint: Updates were rejected because the tag already exists in the remote.', 1);
      if (!dry) fresh.forEach(r => { g.remote.refs[r] = g.refs[r]; });
      return GS_ok(s, to0 + fresh.map(r => ' * ' + '[new tag]'.padEnd(18) + r.slice(10) + ' -> ' + r.slice(10)).join('\n'));
    }
    if (g.detached && !p.pos[1]) return GS_fail(s, 'fatal: You are not currently on a branch.\nTo push the history leading to the current (detached HEAD)\nstate now, use\n\n    git push origin HEAD:<name-of-remote-branch>\n', 128);
    const br = p.pos[1] === 'HEAD' && !g.detached ? g.head : p.pos[1] || g.head, L = g.refs['refs/heads/' + br];
    if (!L) return GS_fail(s, 'error: src refspec ' + br + ' does not match any\nerror: failed to push some refs to \'' + GS_url(g) + '\'', 1);
    const setUp = p.o['-u'] || p.o['--set-upstream'], src = p.pos[1] === 'HEAD' ? 'HEAD' : br;
    if (!p.pos[1] && !g.upstream[br] && !setUp) return GS_fail(s, 'fatal: The current branch ' + br + ' has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ' + br + '\n\nTo have this happen automatically for branches without a tracking\nupstream, see \'push.autoSetupRemote\' in \'git help config\'.\n', 128);
    s.pushTries = (s.pushTries || 0) + 1;
    const R = g.remote.refs['refs/heads/' + br], track = g.refs['refs/remotes/origin/' + br], to = 'To ' + GS_url(g) + '\n';
    const done = line => { if (dry) return GS_ok(s, to + line); g.remote.refs['refs/heads/' + br] = L; g.refs['refs/remotes/origin/' + br] = L; let up = ''; if (setUp) { g.upstream[br] = 'origin/' + br; up = '\nbranch \'' + br + '\' set up to track \'origin/' + br + '\'.'; } s.pushed = (s.pushed || 0) + 1; return GS_ok(s, to + line + up); };
    const pad = (x, y) => x.padEnd(18) + y;
    if (!R) return done(' * ' + pad('[new branch]', src + ' -> ' + br));
    if (R === L) { if (setUp) g.upstream[br] = 'origin/' + br; return GS_ok(s, 'Everything up-to-date'); }
    if (GS_isAnc(g, R, L)) return done('   ' + pad(GS_short(R) + '..' + GS_short(L), src + ' -> ' + br));
    const force = p.o['-f'] || p.o['--force'], lease = p.o['--force-with-lease'];
    if (lease && track !== R) { s.stale = true; return GS_fail(s, to + ' ! ' + pad('[rejected]', src + ' -> ' + br + ' (stale info)') + '\nerror: failed to push some refs to \'' + GS_url(g) + '\'', 1); }
    if (force || lease) { s.forced = true; if (!GS_isAnc(g, R, L)) s.overwrote = (s.overwrote || []).concat(GS_revList(g, [R], [L]).map(c => GS_subj(g, c))); return done(' + ' + pad(GS_short(R) + '...' + GS_short(L), src + ' -> ' + br + ' (forced update)')); }
    s.rejected = true;
    if (!g.known[R]) return GS_fail(s, to + ' ! ' + pad('[rejected]', src + ' -> ' + br + ' (fetch first)') + '\nerror: failed to push some refs to \'' + GS_url(g) + '\'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: \'git pull\' before pushing again.\nhint: See the \'Note about fast-forwards\' in \'git push --help\' for details.', 1);
    return GS_fail(s, to + ' ! ' + pad('[rejected]', src + ' -> ' + br + ' (non-fast-forward)') + '\nerror: failed to push some refs to \'' + GS_url(g) + '\'\nhint: Updates were rejected because the tip of your current branch is behind\nhint: its remote counterpart. If you want to integrate the remote changes,\nhint: use \'git pull\' before pushing again.\nhint: See the \'Note about fast-forwards\' in \'git push --help\' for details.', 1);
  },
  config(s, g, a) {
    // git 2.46 added get / set / unset / list as subcommands; they map onto the flags
    const sub = /^(get|set|unset|list)$/.test(a[0] || '') ? a[0] : null, rest = sub ? a.slice(1) : a;
    const p = GS_opts(rest, { '--global': 'bool', '--local': 'bool', '--system': 'bool', '--list': 'bool', '-l': 'bool', '--unset': 'bool', '--unset-all': 'bool', '--get': 'bool', '--get-all': 'bool', '--get-regexp': 'bool', '--show-origin': 'bool', '--name-only': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const o = p.o, list = o['--list'] || o['-l'] || sub === 'list', unset = o['--unset'] || o['--unset-all'] || sub === 'unset', get = o['--get'] || o['--get-all'] || sub === 'get', re = o['--get-regexp'];
    if (o['--system']) return GS_fail(s, '(This lab has no system-wide config: use --global or --local.)', 1);
    if (o['--global'] && o['--local']) return GS_fail(s, 'error: only one config file at a time', 129);
    if (o['--local'] && !g) return GS_fail(s, 'fatal: --local can only be used inside a git repository', 128);
    const GL = s.globalCfg = s.globalCfg || {}, scope = o['--global'] ? 'global' : o['--local'] ? 'local' : null;
    const entries = sc => (sc === 'global' ? Object.entries(GL).map(([k, v]) => [k, v, '/Users/you/.gitconfig']) : g ? GS_localCfg(g).map(([k, v]) => [k, v, '.git/config']) : []);
    const visible = scope ? entries(scope) : entries('global').concat(entries('local')), show = ([k, v, f]) => (o['--show-origin'] ? 'file:' + f + '\t' : '') + (o['--name-only'] ? k : re ? k + ' ' + v : k + '=' + v);
    const count = (n, msg) => rest.filter(x => !/^-/.test(x)).length !== n && GS_fail(s, 'error: wrong number of arguments, should be ' + msg, 129);
    if (list) { const e = count(0, '0'); if (e) return e; return GS_ok(s, visible.map(show).join('\n')); }
    const [rawKey, v] = p.pos;
    if (!rawKey) return GS_fail(s, get || unset ? 'error: wrong number of arguments, should be ' + (sub ? '1' : 'from 1 to 2') : 'error: no action specified', 129);
    if (re) { const rx = new RegExp(rawKey, 'i'); const hit = visible.filter(e => rx.test(e[0])); if (!hit.length) { s.exit = 1; return ''; } return GS_ok(s, hit.map(show).join('\n')); }
    const k = GS_cfgKey(rawKey); if (k.err) return GS_fail(s, k.err, k.code);
    if (unset) {
      if (!g && scope !== 'global') return GS_fail(s, 'fatal: not in a git directory', 128);
      const C = scope === 'global' ? GL : g.config; if (!(k.key in C)) { s.exit = 5; return ''; } delete C[k.key]; return GS_ok(s, '');
    }
    if (v === undefined && sub === 'set') return GS_fail(s, 'error: missing value to set to the variable \'' + rawKey + '\'', 129);
    if (v === undefined || get) { const hit = visible.filter(e => e[0] === k.key).pop(); if (!hit) { s.exit = 1; return ''; } return GS_ok(s, (o['--show-origin'] ? 'file:' + hit[2] + '\t' : '') + hit[1]); }
    if (!g && scope !== 'global') return GS_fail(s, 'fatal: not in a git directory', 128);
    (scope === 'global' ? GL : g.config)[k.key] = v; return GS_ok(s, '');
  },
  'check-ignore'(s, g, a) {
    const p = GS_opts(a, { '-v': 'bool', '--verbose': 'bool', '--no-index': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!p.pos.length) return GS_fail(s, 'fatal: no path specified', 128);
    const out = [];
    for (const x of p.pos) { if (x in g.index && !p.o['--no-index']) continue; const r = GS_ignoreRule(g, x); if (r) out.push(p.o['-v'] || p.o['--verbose'] ? '.gitignore:' + r.line + ':' + r.pat + '\t' + x : x); }
    s.exit = out.length ? 0 : 1; s.checkedIgnore = true;
    return out.join('\n');
  },
  'rev-parse'(s, g, a) {
    const p = GS_opts(a, { '--short': 'bool', '--abbrev-ref': 'bool', '--verify': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const out = [];
    for (const r of p.pos) { if (p.o['--abbrev-ref'] && r === 'HEAD') { out.push(g.detached ? 'HEAD' : g.head); continue; } const h = GS_resolve(g, r); if (!h) return GS_fail(s, p.o['--verify'] ? 'fatal: Needed a single revision' : r + '\n' + GS_badRev(r), 128); out.push(p.o['--short'] ? GS_short(h) : h); }
    return GS_ok(s, out.join('\n'));
  },
  tag(s, g, a) {
    const p = GS_opts(a, { '-a': 'bool', '-m': 'value', '-d': 'bool', '--delete': 'bool', '-l': 'bool', '--list': 'bool', '-f': 'bool', '--force': 'bool', '-n': 'bool', '--contains': 'value' }); if (p.err) return GS_fail(s, p.err, 129);
    const o = p.o, all = Object.keys(g.refs).filter(r => r.startsWith('refs/tags/')).map(r => r.slice(10)).sort();
    const nLines = a.find(x => /^-n\d*$/.test(x)); // -n[<num>]: show the first line of each tag's message
    if (o['-d'] || o['--delete']) {
      if (!p.pos.length) return GS_fail(s, 'fatal: tag name required', 128);
      const out = []; let bad = false;
      for (const n of p.pos) { const h = g.refs['refs/tags/' + n]; if (!h) { out.push('error: tag \'' + n + '\' not found.'); bad = true; continue; } delete g.refs['refs/tags/' + n]; out.push('Deleted tag \'' + n + '\' (was ' + GS_short(h) + ')'); }
      return bad ? GS_fail(s, out.join('\n'), 1) : GS_ok(s, out.join('\n'));
    }
    if (!p.pos.length || o['-l'] || o['--list'] || nLines || o['--contains']) {
      const pats = p.pos.map(x => new RegExp('^' + x.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$')), cm = o['--contains'] && GS_commitish(g, o['--contains']);
      if (o['--contains'] && !cm) return GS_fail(s, 'error: malformed object name ' + o['--contains'], 129);
      const rows = all.filter(n => (!pats.length || pats.some(r => r.test(n))) && (!cm || GS_isAnc(g, cm, GS_peel(g, g.refs['refs/tags/' + n]))));
      return GS_ok(s, rows.map(n => nLines ? n.padEnd(15) + ' ' + (g.objs[g.refs['refs/tags/' + n]].type === 'tag' ? g.objs[g.refs['refs/tags/' + n]].msg.split('\n')[0] : GS_subj(g, g.refs['refs/tags/' + n])) : n).join('\n'));
    }
    const n = p.pos[0], force = o['-f'] || o['--force'];
    if (g.refs['refs/tags/' + n] && !force) return GS_fail(s, 'fatal: tag \'' + n + '\' already exists', 128);
    const c = GS_commitish(g, p.pos[1] || 'HEAD'); if (!c) return GS_fail(s, 'fatal: Failed to resolve \'' + (p.pos[1] || 'HEAD') + '\' as a valid ref.', 128);
    const old = g.refs['refs/tags/' + n];
    if (o['-a'] || o['-m'] !== undefined) {
      if (o['-m'] === undefined) return GS_fail(s, '(No editor in this lab: add -m "message")', 1);
      const text = 'object ' + c + '\ntype commit\ntag ' + n + '\ntagger ' + GS_WHO + ' ' + GS_DATE + ' +0000\n\n' + o['-m'] + '\n', h = GS_hashRaw('tag', GS_utf8(text));
      g.objs[h] = { type: 'tag', obj: c, name: n, msg: o['-m'] }; g.refs['refs/tags/' + n] = h;
    } else g.refs['refs/tags/' + n] = c;
    return GS_ok(s, old ? 'Updated tag \'' + n + '\' (was ' + GS_short(old) + ')' : '');
  },
  'ls-tree'(s, g, a) {
    const p = GS_opts(a, { '-r': 'bool', '-t': 'bool', '-d': 'bool', '-l': 'bool', '--long': 'bool', '--name-only': 'bool', '--name-status': 'bool', '--object-only': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!p.pos.length) return GS_fail(s, 'usage: git ls-tree [<options>] <tree-ish> [<path>...]\n\n    -d                    only show trees\n    -r                    recurse into subtrees\n    -t                    show trees when recursing\n    -z                    terminate entries with NUL byte\n    -l, --long            include object size\n    --name-only           list only filenames\n    --name-status         list only filenames\n    --object-only         list only objects\n    --[no-]full-name      use full path names\n    --[no-]full-tree      list entire tree; not just current directory (implies --full-name)\n    --format <format>     format to use for the output\n    --[no-]abbrev[=<n>]   use <n> digits to display object names\n', 129);
    const h = GS_resolve(g, p.pos[0]); if (!h) return GS_fail(s, 'fatal: Not a valid object name ' + p.pos[0], 128);
    const o = g.objs[h], map = o.type === 'commit' ? GS_tree(g, h) : o.type === 'tree' ? o.map : null; if (!map) return GS_fail(s, 'fatal: not a tree object', 128);
    const paths = p.pos.slice(1), names = Object.keys(map).sort().filter(x => !paths.length || paths.includes(x));
    if (p.o['-d']) return GS_ok(s, '');
    return GS_ok(s, names.map(x => p.o['--name-only'] || p.o['--name-status'] ? x : p.o['--object-only'] ? map[x] : '100644 blob ' + map[x] + (p.o['-l'] || p.o['--long'] ? ' ' + String(GS_utf8(GS_text(g, map[x])).length).padStart(7) : '') + '\t' + x).join('\n'));
  },
  'write-tree'(s, g) {
    if (Object.keys(g.conflicts).length) return GS_fail(s, Object.keys(g.conflicts).sort().map(x => x + ': unmerged (' + g.index[x] + ')').join('\n') + '\nfatal: git-write-tree: error building trees', 128);
    const h = GS_putTree(g, g.index); g.objs[h].written = true; return GS_ok(s, h); // only trees made on purpose can dangle
  },
  'commit-tree'(s, g, a) {
    const ms = [], parents = [], rest = [];
    for (let i = 0; i < a.length; i++) { if (a[i] === '-m') ms.push(a[++i]); else if (a[i] === '-p') parents.push(a[++i]); else rest.push(a[i]); }
    if (rest.length !== 1) return GS_fail(s, 'fatal: must give exactly one tree', 128);
    const th = GS_resolve(g, rest[0]); if (!th) return GS_fail(s, 'fatal: not a valid object name ' + rest[0], 128);
    if (g.objs[th].type !== 'tree') return GS_fail(s, 'fatal: ' + th + ' is not a valid \'tree\' object', 128);
    const ps = []; let dup = '';
    for (const x of parents) { const ph = GS_resolve(g, x); if (!ph) return GS_fail(s, 'fatal: not a valid object name ' + x, 128); if (g.objs[ph].type !== 'commit') return GS_fail(s, 'fatal: ' + ph + ' is not a valid \'commit\' object', 128); if (ps.includes(ph)) { dup = 'error: duplicate parent ' + ph + ' ignored\n'; continue; } ps.push(ph); }
    const msg = ms.length ? ms.join('\n\n') : s.stdin || '', c = GS_putCommit(g, g.objs[th].map, ps, msg, true, msg === ''); // no message: the object ends right after its headers
    return GS_ok(s, dup + c);
  },
  'update-ref'(s, g, a) {
    const p = GS_opts(a, { '-d': 'bool', '-m': 'value', '--no-deref': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const [ref, val, old] = p.pos; if (!ref) return GS_fail(s, 'usage: git update-ref [<options>] -d <refname> [<old-oid>]\n   or: git update-ref [<options>]    <refname> <new-oid> [<old-oid>]', 129);
    const name = ref === 'HEAD' ? (g.detached ? null : 'refs/heads/' + g.head) : ref;
    if (p.o['-d']) { if (name) delete g.refs[name]; if (name && name.startsWith('refs/heads/')) delete (g.blog || {})[name.slice(11)]; return GS_ok(s, ''); }
    if (!val) return GS_fail(s, 'usage: git update-ref [<options>]    <refname> <new-oid> [<old-oid>]', 129);
    const h = GS_resolve(g, val, false); if (!h) return GS_fail(s, 'fatal: ' + val + ': not a valid SHA1', 128);
    if (old !== undefined) { const oh = GS_resolve(g, old, false); if (!oh) return GS_fail(s, 'fatal: ' + old + ': not a valid old SHA1', 128); if ((name ? g.refs[name] : g.detached) !== oh) return GS_fail(s, 'fatal: update_ref failed for ref \'' + name + '\': cannot lock ref \'' + name + '\': is at ' + (name ? g.refs[name] : g.detached) + ' but expected ' + oh, 128); }
    if (name && name.startsWith('refs/heads/') && g.objs[h].type !== 'commit') return GS_fail(s, 'fatal: update_ref failed for ref \'' + name + '\': trying to write non-commit object ' + h + ' to branch \'' + name + '\'', 128);
    const why = p.o['-m'] || '';
    if (!name) { g.detached = h; g.reflog.unshift({ sha: h, msg: why }); return GS_ok(s, ''); }
    g.refs[name] = h;
    if (name.startsWith('refs/heads/')) { GS_blog(g, name.slice(11), h, why); if (!g.detached && name === 'refs/heads/' + g.head) g.reflog.unshift({ sha: h, msg: why }); }
    return GS_ok(s, '');
  },
  'symbolic-ref'(s, g, a) {
    const p = GS_opts(a, { '-q': 'bool', '--short': 'bool', '-m': 'value' }); if (p.err) return GS_fail(s, p.err, 129);
    const [name, target] = p.pos; if (!name) return GS_fail(s, 'usage: git symbolic-ref [-m <reason>] <name> <ref>\n   or: git symbolic-ref [-q] [--short] [--no-recurse] <name>\n   or: git symbolic-ref --delete [-q] <name>\n', 129);
    if (name !== 'HEAD') return GS_fail(s, 'fatal: ref ' + name + ' is not a symbolic ref', 128);
    if (target === undefined) { if (g.detached) { if (p.o['-q']) { s.exit = 1; return ''; } return GS_fail(s, 'fatal: ref HEAD is not a symbolic ref', 128); } return GS_ok(s, p.o['--short'] ? g.head : 'refs/heads/' + g.head); }
    if (!/^refs\//.test(target)) return GS_fail(s, 'fatal: Refusing to point HEAD outside of refs/', 128);
    const was = GS_head(g); g.detached = null; g.head = target.replace(/^refs\/heads\//, ''); void was; return GS_ok(s, '');
  },
  'ls-files'(s, g, a) {
    const p = GS_opts(a, { '-c': 'bool', '--cached': 'bool', '-s': 'bool', '--stage': 'bool', '-m': 'bool', '--modified': 'bool', '-d': 'bool', '--deleted': 'bool', '-o': 'bool', '--others': 'bool', '--exclude-standard': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const o = p.o, pick = x => !p.pos.length || p.pos.includes(x), out = new Set();
    const stage = o['-s'] || o['--stage'], mod = o['-m'] || o['--modified'], del = o['-d'] || o['--deleted'], oth = o['-o'] || o['--others'];
    if (oth) for (const x of Object.keys(g.work).sort()) if (!(x in g.index) && pick(x) && (!o['--exclude-standard'] || !GS_ignoreRule(g, x))) out.add(x);
    if (mod || del) { for (const x of Object.keys(g.index).sort()) if (pick(x) && ((mod && x in g.work && GS_blobSha(g.work[x]) !== g.index[x]) || (del && !(x in g.work)))) out.add(x); }
    else if (!oth || o['-c'] || o['--cached'] || stage) for (const x of Object.keys(g.index).sort()) if (pick(x)) out.add(x);
    return GS_ok(s, [...out].map(x => stage ? '100644 ' + g.index[x] + ' 0\t' + x : x).join('\n'));
  },
  'merge-base'(s, g, a) {
    const p = GS_opts(a, { '-a': 'bool', '--all': 'bool', '--is-ancestor': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (p.pos.length < 2) return GS_fail(s, 'usage: git merge-base [-a | --all] <commit> <commit>...\n   or: git merge-base [-a | --all] --octopus <commit>...\n   or: git merge-base --is-ancestor <commit> <commit>\n   or: git merge-base --independent <commit>...\n   or: git merge-base --fork-point <ref> [<commit>]\n', 129);
    const cs = []; for (const x of p.pos.slice(0, 2)) { const c = GS_commitish(g, x); if (!c) return GS_fail(s, 'fatal: Not a valid object name ' + x, 128); cs.push(c); }
    if (p.o['--is-ancestor']) { s.exit = GS_isAnc(g, cs[0], cs[1]) ? 0 : 1; return ''; }
    const b = GS_base(g, cs[0], cs[1]); if (!b) { s.exit = 1; return ''; } return GS_ok(s, b);
  },
  'show-ref'(s, g, a) {
    const p = GS_opts(a, { '--heads': 'bool', '--tags': 'bool', '-s': 'bool', '--hash': 'bool', '--verify': 'bool', '-d': 'bool', '--dereference': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    let refs = Object.keys(g.refs).filter(r => /^refs\/(heads|tags|remotes)\//.test(r)).sort();
    if (p.o['--heads'] || p.o['--tags']) refs = refs.filter(r => (p.o['--heads'] && r.startsWith('refs/heads/')) || (p.o['--tags'] && r.startsWith('refs/tags/')));
    if (p.o['--verify']) { const bad = p.pos.find(x => !g.refs[x]); if (bad !== undefined || !p.pos.length) return GS_fail(s, 'fatal: ' + (bad !== undefined ? '\'' + bad + '\' - not a valid ref' : 'git show-ref: --verify requires a reference'), 128); refs = p.pos; }
    else if (p.pos.length) refs = refs.filter(r => p.pos.some(x => r === x || r.endsWith('/' + x)));
    if (!refs.length) { s.exit = 1; return ''; }
    return GS_ok(s, refs.flatMap(r => { const row = [(p.o['-s'] || p.o['--hash'] ? g.refs[r] : g.refs[r] + ' ' + r)]; if ((p.o['-d'] || p.o['--dereference']) && g.objs[g.refs[r]].type === 'tag') row.push(GS_peel(g, g.refs[r]) + ' ' + r + '^{}'); return row; }).join('\n'));
  },
  describe(s, g, a) {
    const p = GS_opts(a, { '--tags': 'bool', '--always': 'bool', '--long': 'bool', '--exact-match': 'bool', '--dirty': 'bool', '--abbrev': 'value' }); if (p.err) return GS_fail(s, p.err, 129);
    const c = GS_commitish(g, p.pos[0] || 'HEAD'); if (!c) return GS_fail(s, 'fatal: Not a valid object name ' + (p.pos[0] || 'HEAD'), 128);
    const tags = Object.keys(g.refs).filter(r => r.startsWith('refs/tags/')).map(r => ({ name: r.slice(10), c: GS_peel(g, g.refs[r]), ann: g.objs[g.refs[r]].type === 'tag' })), use = tags.filter(x => (p.o['--tags'] || x.ann) && GS_isAnc(g, x.c, c));
    const n = p.o['--abbrev'] === undefined ? 7 : +p.o['--abbrev'], dirty = p.o['--dirty'] && GS_dirty(g).length ? '-dirty' : '';
    const best = use.map(x => ({ x, d: GS_revList(g, [c], [x.c]).length })).sort((u, v) => u.d - v.d || (v.x.ann - u.x.ann) || (u.x.name < v.x.name ? -1 : 1))[0];
    if (p.o['--exact-match'] && !(best && best.d === 0)) return GS_fail(s, 'fatal: no tag exactly matches \'' + c + '\'', 128);
    if (best) return GS_ok(s, best.x.name + (best.d || p.o['--long'] ? '-' + best.d + '-g' + c.slice(0, n) : '') + dirty);
    if (p.o['--always']) return GS_ok(s, c.slice(0, n) + dirty);
    if (!tags.length) return GS_fail(s, 'fatal: No names found, cannot describe anything.', 128);
    return GS_fail(s, 'fatal: No annotated tags can describe \'' + c + '\'.\nHowever, there were unannotated tags: try --tags.', 128);
  },
  shortlog(s, g, a) {
    const p = GS_opts(a, { '-s': 'bool', '--summary': 'bool', '-n': 'bool', '--numbered': 'bool', '-e': 'bool', '--email': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const c = GS_commitish(g, p.pos[0] || 'HEAD'); if (!c) return GS_fail(s, GS_badRev(p.pos[0] || 'HEAD'), 128);
    const list = GS_revList(g, [c], []).reverse(), who = p.o['-e'] || p.o['--email'] ? GS_WHO : GS_WHO.replace(/ <.*>$/, '');
    if (p.o['-s'] || p.o['--summary']) return GS_ok(s, String(list.length).padStart(6) + '\t' + who);
    return GS_ok(s, who + ' (' + list.length + '):\n' + list.map(x => '      ' + GS_subj(g, x)).join('\n') + '\n');
  },
  clean(s, g, a) {
    const p = GS_opts(a, { '-n': 'bool', '--dry-run': 'bool', '-f': 'bool', '--force': 'bool', '-d': 'bool', '-x': 'bool', '-X': 'bool', '-q': 'bool', '--quiet': 'bool', '-i': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const dry = p.o['-n'] || p.o['--dry-run'];
    if (p.o['-i']) return GS_fail(s, '(Interactive: git clean -i asks what to remove, and this lab has no prompt. Use -n to preview and -f to remove.)', 1);
    if (!dry && !p.o['-f'] && !p.o['--force']) return GS_fail(s, 'fatal: clean.requireForce is true and -f not given: refusing to clean', 128);
    const gone = Object.keys(g.work).sort().filter(x => !(x in g.index) && !g.conflicts[x] && (!p.pos.length || p.pos.includes(x)) && (p.o['-X'] ? !!GS_ignoreRule(g, x) : p.o['-x'] || !GS_ignoreRule(g, x)));
    if (!dry) for (const x of gone) delete g.work[x];
    return GS_ok(s, p.o['-q'] || p.o['--quiet'] ? '' : gone.map(x => (dry ? 'Would remove ' : 'Removing ') + x).join('\n'));
  },
  gc(s, g, a) {
    const p = GS_opts(a, { '--aggressive': 'bool', '--auto': 'bool', '--prune': 'value', '--no-prune': 'bool', '-q': 'bool', '--quiet': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (p.o['--prune'] === 'now') for (const h of GS_unreachable(g)) delete g.objs[h]; // gc packs and prunes; the reflog keeps recent commits reachable, so only truly dangling objects go
    return GS_ok(s, '');
  },
  fsck(s, g, a) {
    const p = GS_opts(a, { '--lost-found': 'bool', '--full': 'bool', '--no-reflogs': 'bool', '--no-dangling': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (p.o['--no-dangling']) return GS_ok(s, '');
    const order = { blob: 0, commit: 1, tree: 2, tag: 3 }, un = GS_unreachable(g, !!(p.o['--no-reflogs'] || p.o['--lost-found'])), kids = new Set(un.flatMap(h => GS_kids(g.objs[h])));
    const dang = un.filter(h => !kids.has(h) && (g.objs[h].type !== 'tree' || g.objs[h].written)).sort((x, y) => order[g.objs[x].type] - order[g.objs[y].type] || (x < y ? -1 : 1)); // dangling: unreachable and not referenced by another unreachable object
    return GS_ok(s, dang.map(h => 'dangling ' + g.objs[h].type + ' ' + h).join('\n'));
  }
};
const GS_aheadTag = (g, b) => { const t = GS_track(g, b) || ''; if (/upstream is gone/.test(t)) return ': gone'; const m = /ahead of '[^']+' by (\d+)/.exec(t), n = /behind '[^']+' by (\d+)/.exec(t), d = /have (\d+) and (\d+) different/.exec(t); return m ? ': ahead ' + m[1] : n ? ': behind ' + n[1] : d ? ': ahead ' + d[1] + ', behind ' + d[2] : ''; };
function GS_showStat(g, c) { const P = g.objs[c].parents[0], st = GS_stat(g, GS_tree(g, P), GS_tree(g, c)); return st.diffstat + (st.summary ? '\n' + st.summary : ''); }
// After the index changed to a new tree (based on HEAD's), make the working tree match it, keeping untracked files.
function GS_checkoutIndex(g, from) { const A = GS_tree(g, from); for (const x of Object.keys(A)) if (!(x in g.index)) delete g.work[x]; for (const [x, h] of Object.entries(g.index)) g.work[x] = GS_text(g, h); }
function GS_checkoutIndexTo(g, from, tree) { const A = GS_tree(g, from); for (const x of Object.keys(A)) if (!(x in tree)) { delete g.work[x]; delete g.index[x]; } for (const [x, h] of Object.entries(tree)) { g.index[x] = h; g.work[x] = GS_text(g, h); } }
function GS_leaving(g, to) {
  if (!g.detached) return '';
  const branches = Object.entries(g.refs).filter(([r]) => r.startsWith('refs/heads/')).map(([, h]) => h).concat([to]);
  const lost = GS_revList(g, [g.detached], branches); if (!lost.length) return '';
  return 'Warning: you are leaving ' + lost.length + ' commit' + (lost.length === 1 ? '' : 's') + ' behind, not connected to\nany of your branches:\n\n' + lost.map(c => '  ' + GS_short(c) + ' ' + GS_subj(g, c)).join('\n') + '\n\nIf you want to keep it by creating a new branch, this may be a good time\nto do so with:\n\n git branch <new-branch-name> ' + GS_short(lost[0]) + '\n\n';
}
function GS_patchId(g, c) { const P = g.objs[c].parents[0], A = GS_tree(g, P), B = GS_tree(g, c); return JSON.stringify([...new Set([...Object.keys(A), ...Object.keys(B)])].sort().filter(x => A[x] !== B[x]).map(x => [x, A[x] || null, B[x] || null])); }
// Replay the rebase todo list from where it stopped. Returns { out } or { err }.
function GS_replay(s, g, op) {
  while (op.todo.length) {
    const c = op.todo.shift(); op.current = c; op.n++;
    const H = GS_head(g), r = GS_mergeTrees(g, g.objs[c].parents[0] || null, H, c, GS_short(c) + ' (' + GS_subj(g, c) + ')');
    if (Object.keys(r.conflicts).length) {
      GS_checkoutIndexTo(g, H, r.tree); GS_applyConflicts(g, r.tree, r.conflicts);
      return { err: 'Rebasing (' + op.n + '/' + op.total + ')\n' + r.msgs.join('\n') + '\nerror: could not apply ' + GS_short(c) + '... ' + GS_subj(g, c) + '\nhint: Resolve all conflicts manually, mark them as resolved with\nhint: "git add/rm <conflicted_files>", then run "git rebase --continue".\nhint: You can instead skip this commit: run "git rebase --skip".\nhint: To abort and get back to the state before "git rebase", run "git rebase --abort".\nCould not apply ' + GS_short(c) + '... # ' + GS_subj(g, c) };
    }
    g.index = Object.assign({}, r.tree); GS_checkoutIndex(g, H);
    if (op.fixups && op.fixups[c]) { const n = GS_putCommit(g, g.index, g.objs[H].parents, g.objs[H].msg); g.detached = n; GS_log(g, n, 'rebase (fixup): ' + GS_subj(g, H)); continue; }
    const ff = g.objs[c].parents[0] === H, n = GS_putCommit(g, g.index, [H], g.objs[c].msg); g.detached = n; if (!(ff && op.fixups && op.fixups[op.todo[0]])) GS_log(g, n, ff ? 'rebase: fast-forward' : 'rebase (pick): ' + GS_subj(g, c));
  }
  const tip = GS_head(g); g.refs['refs/heads/' + op.branch] = tip; g.detached = null; g.head = op.branch; g.op = null;
  GS_log(g, tip, 'rebase (finish): returning to refs/heads/' + op.branch, 'rebase (finish): refs/heads/' + op.branch + ' onto ' + op.onto);
  s.rebased = (s.rebased || 0) + 1;
  return { out: 'Successfully rebased and updated refs/heads/' + op.branch + '.' };
}
function GS_fetch(g, prune) {
  const lines = [];
  if (prune) for (const r of Object.keys(g.refs).filter(x => x.startsWith('refs/remotes/origin/')).sort()) if (!g.remote.refs['refs/heads/' + r.slice(20)]) { lines.push(' - [deleted]         (none)     -> origin/' + r.slice(20)); delete g.refs[r]; }
  for (const [r, h] of Object.entries(g.remote.refs)) {
    if (r.startsWith('refs/tags/')) { if (!g.refs[r]) { g.refs[r] = h; lines.push(' * [new tag]         ' + r.slice(10).padEnd(10) + ' -> ' + r.slice(10)); } continue; }
    const b = r.slice(11), t = 'refs/remotes/origin/' + b, old = g.refs[t];
    for (const x of GS_anc(g, h)) g.known[x] = true;
    if (old === h) continue;
    lines.push(!old ? ' * [new branch]      ' + b.padEnd(10) + ' -> origin/' + b : GS_isAnc(g, old, h) ? '   ' + GS_short(old) + '..' + GS_short(h) + '  ' + b.padEnd(10) + ' -> origin/' + b : ' + ' + GS_short(old) + '...' + GS_short(h) + ' ' + b.padEnd(10) + ' -> origin/' + b + '  (forced update)');
    g.refs[t] = h;
  }
  return lines.length ? 'From ' + GS_url(g).replace(/\.git$/, '') + '\n' + lines.join('\n') : '';
}
// Bisect, with git's own midpoint choice and step estimate.
function GS_bisectSteps(all) { if (all < 3) return 0; const n = Math.floor(Math.log2(all)), e = Math.pow(2, n), x = all - e; return e < 3 * x ? n : n - 1; }
// git bisect log: each mark is a comment plus the replayable command; a status line follows while one end is missing.
function GS_bisectMark(g, term, c) { g.bisect.log.push('# ' + term + ': [' + c + '] ' + GS_subj(g, c), 'git bisect ' + term + ' ' + c); }
const GS_bisectWait = b => b.bad ? 'status: waiting for \'good\' commit(s), \'bad\' commit known' : b.good.length ? 'status: waiting for \'bad\' commit, ' + b.good.length + ' good commit known' : 'status: waiting for both \'good\' and \'bad\' commits';
function GS_bisectNext(s, g) {
  const b = g.bisect; if (!b.bad || !b.good.length) { const st = GS_bisectWait(b); b.log.push('# ' + st); return st; }
  const cand = GS_revList(g, [b.bad], b.good);
  if (cand.length === 1) { b.found = b.bad; s.bisectFound = b.bad; b.log.push('# first \'bad\' commit: [' + b.bad + '] ' + GS_subj(g, b.bad)); return b.bad + ' is the first \'bad\' commit\n' + GS_long(g, b.bad, false) + '\n\n' + GS_showStat(g, b.bad); }
  const all = cand.length; let best = null, bestD = -1;
  for (const c of cand.slice().reverse()) { const reach = GS_revList(g, [c], b.good).length, d = Math.min(reach, all - reach); if (d > bestD) { best = c; bestD = d; } }
  const reach = GS_revList(g, [best], b.good).length, left = all - reach - 1, steps = GS_bisectSteps(all);
  GS_checkout(g, GS_head(g), best); g.detached = best;
  return 'Bisecting: ' + left + ' revision' + (left === 1 ? '' : 's') + ' left to test after this (roughly ' + steps + ' step' + (steps === 1 ? '' : 's') + ')\n[' + best + '] ' + GS_subj(g, best);
}
function GS_bisect(s, g, a) {
  const sub = a[0];
  if (sub === 'start') { if (GS_dirty(g).length) return GS_fail(s, 'error: Your local changes would be overwritten. Commit or stash them first.', 1); g.bisect = { from: g.detached ? GS_short(GS_head(g)) : g.head, orig: GS_head(g), bad: null, good: [], log: [] }; if (a[1]) { const bd = GS_commitish(g, a[1]); if (!bd) return GS_fail(s, 'fatal: \'' + a[1] + '\' does not appear to be a valid revision', 128); g.bisect.bad = bd; } for (const x of a.slice(2)) { const gd = GS_commitish(g, x); if (!gd) return GS_fail(s, 'fatal: \'' + x + '\' does not appear to be a valid revision', 128); g.bisect.good.push(gd); } if (g.bisect.bad) GS_bisectMark(g, 'bad', g.bisect.bad); for (const x of g.bisect.good) GS_bisectMark(g, 'good', x); g.bisect.log.push('git bisect start' + a.slice(1).map(x => ' \'' + x + '\'').join('')); return GS_ok(s, GS_bisectNext(s, g)); }
  if (!g.bisect) return GS_fail(s, sub === 'reset' ? 'We are not bisecting.' : 'You need to start by "git bisect start"\n', sub === 'reset' ? 0 : 1);
  if (sub === 'good' || sub === 'bad' || sub === 'old' || sub === 'new') {
    if (g.bisect.found) return GS_fail(s, '(The first bad commit is already found. Run git bisect reset.)', 1);
    const c = GS_commitish(g, a[1] || 'HEAD'); if (!c) return GS_fail(s, 'fatal: Needed a single revision\nBad rev input: ' + a[1], 128);
    if (sub === 'bad' || sub === 'new') g.bisect.bad = c; else g.bisect.good.push(c); GS_bisectMark(g, sub === 'new' ? 'bad' : sub === 'old' ? 'good' : sub, c);
    if (g.bisect.bad && g.bisect.good.some(x => GS_isAnc(g, g.bisect.bad, x))) return GS_fail(s, 'Some good revs are not ancestors of the bad rev.\ngit bisect cannot work properly in this case.\nMaybe you mistook good and bad revs?', 1);
    return GS_ok(s, GS_bisectNext(s, g));
  }
  if (sub === 'reset') { const b = g.bisect, H = GS_head(g), target = b.from in Object.fromEntries(Object.keys(g.refs).map(r => [r.slice(11), 1])) ? g.refs['refs/heads/' + b.from] : b.orig; const prev = H !== target ? 'Previous HEAD position was ' + GS_short(H) + ' ' + GS_subj(g, H) + '\n' : ''; GS_checkout(g, H, target); if (g.refs['refs/heads/' + b.from]) { g.detached = null; g.head = b.from; } else g.detached = target; g.bisect = null; s.bisectReset = true; return GS_ok(s, prev + 'Switched to branch \'' + b.from + '\''); }
  if (sub === 'log') return GS_ok(s, g.bisect.log.join('\n'));
  if (sub === 'run') {
    if (!s.test) return GS_fail(s, '(This lab has no test command.)', 1);
    const cmd = a.slice(1).join(' '); if (!cmd) return GS_fail(s, 'bisect run failed: no command provided.', 1);
    if (cmd !== 'npm test') return GS_fail(s, 'running ' + a.slice(1).map(x => '\'' + x + '\'').join(' ') + '\nsh: ' + a[1] + ': command not found\nbisect run failed: exit code 127 from \'' + cmd + '\' is < 0 or >= 128', 1);
    if (!g.bisect.bad || !g.bisect.good.length) return GS_fail(s, 'You need to give me at least one good and one bad revision.\n(You can use "git bisect bad" and "git bisect good" for that.)', 1);
    const out = []; let guard = 20;
    while (!g.bisect.found && guard--) { const r = GS_runTest(s, g); out.push('running \'npm\' \'test\'', r.out); if (r.code === 0) g.bisect.good.push(GS_head(g)); else g.bisect.bad = GS_head(g); GS_bisectMark(g, r.code === 0 ? 'good' : 'bad', GS_head(g)); out.push(GS_bisectNext(s, g)); }
    out.push('bisect found first \'bad\' commit'); s.bisectRan = true;
    return GS_ok(s, out.join('\n'));
  }
  return GS_fail(s, 'error: unknown bisect subcommand: ' + (sub || ''), 1);
}
// Run several setup lines silently (used by lab init()).
// Lab test suites by name: state must stay cloneable (the engine snapshots it for Undo), so it holds a name, not a function.
const GS_TESTS = {};
const GS_runTest = (s, g) => (typeof s.test === 'function' ? s.test : GS_TESTS[s.test])(g);
function GS_setup(s, lines) { for (const l of lines) { const r = GS_shell(s, l); if (r && r.err !== undefined) throw new Error('setup failed at "' + l + '": ' + r.err); } s.exit = 0; return s; }
// Shell lines in the labs: git …, echo > / >>, cat, ls, rm, find .git/objects, cat .git/HEAD and refs.
function GS_shell(s, line) {
  line = line.trim(); const g = s.g, W = () => (g ? g.work : s.files);
  // standard input for the one command that reads it: echo text | git hash-object --stdin, cat f | …, … < f
  const pipe = /^(echo\b[^|<>]*|cat\s+\S+)\s*\|\s*(git\s+hash-object\b.*)$/.exec(line), redir = /^(git\s+hash-object\b.*?)\s*<\s*(\S+)$/.exec(line);
  if (pipe || redir) {
    const src = pipe ? pipe[1] : 'cat ' + redir[2], head = GS_shell(s, src); if (head && head.err !== undefined) return head;
    s.stdin = /^echo/.test(src) ? String(head) + '\n' : W()[src.split(/\s+/)[1]];
    try { return GS_shell(s, pipe ? pipe[2] : redir[1]); } finally { s.stdin = undefined; }
  }
  if (/^git(\s|$)/.test(line)) return GS_git(s, line);
  const red = /^echo\s+([\s\S]*?)\s*(>>?)\s*(\S+)$/.exec(line);
  if (red) { const t = GS_argv(red[1]).join(' '), f = red[3], w = W(); if (f.startsWith('.git/')) return GS_fail(s, '(Do not write into .git by hand in this lab.)', 1); w[f] = red[2] === '>>' ? (w[f] || '') + t + '\n' : t + '\n'; return GS_ok(s, ''); }
  if (/^echo(\s|$)/.test(line)) { const rest = line.slice(4).trim(); return GS_ok(s, rest === '$?' ? String(s.exit) : GS_argv(rest).join(' ')); }
  const a = GS_argv(line), w = W();
  if (a[0] === 'cat') {
    if (!a[1]) return GS_fail(s, 'usage: cat <file>', 1);
    if (a[1] === '.git/HEAD') { if (!g) return GS_fail(s, 'cat: .git/HEAD: No such file or directory', 1); s.catHead = true; return GS_ok(s, g.detached ? g.detached : 'ref: refs/heads/' + g.head); }
    if (a[1].startsWith('.git/refs/')) { const h = g && g.refs[a[1].slice(5)]; if (!h) return GS_fail(s, 'cat: ' + a[1] + ': No such file or directory', 1); s.catRef = a[1]; return GS_ok(s, h); }
    if (w[a[1]] === undefined) return GS_fail(s, 'cat: ' + a[1] + ': No such file or directory', 1);
    s.catted = a[1]; return GS_ok(s, w[a[1]].replace(/\n$/, ''));
  }
  if (a[0] === 'ls') { const all = a.includes('-a'); const names = Object.keys(w).filter(n => all || n[0] !== '.').concat(all && g ? ['.git'] : []).sort(); return GS_ok(s, names.join('  ')); }
  if (a[0] === 'rm') { const f = a.filter(x => x !== 'rm' && !/^-/.test(x)); if (!f.length) return GS_fail(s, 'usage: rm <file>', 1); for (const x of f) { if (w[x] === undefined) return GS_fail(s, 'rm: ' + x + ': No such file or directory', 1); delete w[x]; } return GS_ok(s, ''); }
  if (a[0] === 'find' && a[1] === '.git/objects') {
    if (!g) return GS_fail(s, 'find: .git/objects: No such file or directory', 1);
    s.found = true;
    return GS_ok(s, Object.keys(g.objs).filter(h => g.objs[h].type !== 'commit' || g.known[h]).sort().map(h => '.git/objects/' + h.slice(0, 2) + '/' + h.slice(2)).join('\n'));
  }
  if (a[0] === 'npm' && a[1] === 'test') { if (!s.test) return GS_fail(s, 'npm error Missing script: "test"', 1); const r = GS_runTest(s, g); s.exit = r.code; s.tested = (s.tested || 0) + 1; return r.code ? { err: r.out } : r.out; }
  return GS_fail(s, 'zsh: command not found: ' + a[0] + ' (this lab has git, echo, cat, ls, rm, find .git/objects)', 127);
}
// Turn the repo into a clone of origin: every branch is pushed and tracked.
function GS_clone(s) { const g = s.g; g.remote = { refs: {} }; for (const [r, h] of Object.entries(g.refs)) if (r.startsWith('refs/heads/')) { g.remote.refs[r] = h; g.refs['refs/remotes/origin/' + r.slice(11)] = h; g.upstream[r.slice(11)] = 'origin/' + r.slice(11); } return s; }
// A teammate pushes a commit to origin that this clone has not fetched yet.
function GS_mate(s, branch, file, text, msg) { const g = s.g, P = g.remote.refs['refs/heads/' + branch], T = Object.assign({}, GS_tree(g, P)); T[file] = GS_putBlob(g, text); g.remote.refs['refs/heads/' + branch] = GS_putCommit(g, T, P ? [P] : [], msg, false); return s; }
