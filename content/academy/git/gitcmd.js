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
function GS_status(g, short) {
  const c = GS_changes(g), H = GS_head(g);
  if (short) {
    const rows = {}, put = (p, i, ch) => { rows[p] = rows[p] || [' ', ' ']; rows[p][i] = ch; };
    for (const [k, p] of c.staged) put(p, 0, k); for (const [k, p] of c.unstaged) put(p, 1, k);
    return [...c.conflicts.map(p => 'UU ' + p), ...Object.keys(rows).sort().map(p => rows[p].join('') + ' ' + p), ...c.untracked.map(p => '?? ' + p)].join('\n');
  }
  const blocks = [], name = { A: 'new file:   ', M: 'modified:   ', D: 'deleted:    ' };
  let head = g.detached ? 'HEAD detached at ' + GS_short(H) : 'On branch ' + g.head;
  if (!g.detached && GS_track(g, g.head)) head += '\n' + GS_track(g, g.head);
  if (g.op && g.op.kind === 'rebase') head = 'interactive rebase in progress; onto ' + GS_short(g.op.onto) + '\nYou are currently rebasing branch \'' + g.op.branch + '\' on \'' + GS_short(g.op.onto) + '\'.\n  (fix conflicts and then run "git rebase --continue")\n  (use "git rebase --skip" to skip this patch)\n  (use "git rebase --abort" to check out the original branch)';
  if (g.bisect) head += '\nYou are currently bisecting, started from branch \'' + g.bisect.from + '\'.\n  (use "git bisect reset" to get back to the original branch)';
  const tracked = !g.detached && !!GS_track(g, g.head), rebasing = !!(g.op && g.op.kind === 'rebase');
  if (g.op && g.op.kind === 'merge') head += '\n' + (c.conflicts.length ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)' : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)');
  if (!H) blocks.push('No commits yet');
  if (c.staged.length) blocks.push('Changes to be committed:\n  (use "' + (H ? 'git restore --staged' : 'git rm --cached') + ' <file>..." to unstage)\n' + c.staged.map(([k, p]) => '\t' + name[k] + p).join('\n'));
  if (c.conflicts.length) blocks.push('Unmerged paths:\n' + (g.op && g.op.kind === 'rebase' ? '  (use "git restore --staged <file>..." to unstage)\n' : '') + '  (use "git add <file>..." to mark resolution)\n' + c.conflicts.map(p => '\tboth modified:   ' + p).join('\n'));
  if (c.unstaged.length) blocks.push('Changes not staged for commit:\n  (use "git add' + (c.unstaged.some(x => x[0] === 'D') ? '/rm' : '') + ' <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n' + c.unstaged.map(([k, p]) => '\t' + name[k] + p).join('\n'));
  if (c.untracked.length) blocks.push('Untracked files:\n  (use "git add <file>..." to include in what will be committed)\n' + c.untracked.map(p => '\t' + p).join('\n'));
  if (!c.staged.length) {
    if (c.unstaged.length || c.conflicts.length) blocks.push('no changes added to commit (use "git add" and/or "git commit -a")');
    else if (c.untracked.length) blocks.push(H ? 'nothing added to commit but untracked files present (use "git add" to track)' : 'nothing added to commit but untracked files present (use "git add" to track)');
    else blocks.push(H ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)');
  }
  return head + (tracked || rebasing || !H || g.bisect || (g.op && g.op.kind === 'merge') ? '\n\n' : '\n') + blocks.join('\n\n');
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
const GS_pathspec = p => 'fatal: pathspec \'' + p + '\' did not match any files';
const GS_NOTREPO = 'fatal: not a git repository (or any of the parent directories): .git';
const GS_badRev = r => 'fatal: ambiguous argument \'' + r + '\': unknown revision or path not in the working tree.\nUse \'--\' to separate paths from revisions, like this:\n\'git <command> [<revision>...] -- [<file>...]\'';
const GS_KNOWN = ['init', 'hash-object', 'cat-file', 'add', 'rm', 'status', 'diff', 'commit', 'log', 'show', 'branch', 'switch', 'checkout', 'restore', 'reset', 'revert', 'merge', 'rebase', 'reflog', 'stash', 'cherry-pick', 'bisect', 'remote', 'fetch', 'pull', 'push', 'config', 'check-ignore', 'rev-parse', 'tag'];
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
  if (g && !GS_KNOWN.includes(cmd) && g.config['alias.' + cmd]) { a = GS_argv('git ' + g.config['alias.' + cmd]).slice(1).concat(a); cmd = a.shift(); }
  if (!GS_KNOWN.includes(cmd)) { const near = GS_KNOWN.filter(k => GS_lev(k, cmd) <= 2); return GS_fail(s, 'git: \'' + cmd + '\' is not a git command. See \'git --help\'.' + (near.length ? '\n\nThe most similar command' + (near.length > 1 ? 's are' : ' is') + '\n' + near.map(k => '\t' + k).join('\n') : ''), 1); }
  if (cmd === 'init') { if (g) return GS_ok(s, 'Reinitialized existing Git repository in ' + GS_PATH + '/.git/'); s.g = GS_new(); s.g.work = s.files || {}; return GS_ok(s, 'Initialized empty Git repository in ' + GS_PATH + '/.git/'); }
  if (!g) return GS_fail(s, GS_NOTREPO, 128);
  const r = GS_CMDS[cmd](s, g, a);
  if (r && r.err !== undefined && s.exit === 0) s.exit = 1;
  return r;
}

const GS_CMDS = {
  'hash-object'(s, g, a) {
    const p = GS_opts(a, { '-w': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const f = p.pos[0]; if (!f) return GS_fail(s, 'usage: git hash-object [-w] <file>', 129);
    if (g.work[f] === undefined) return GS_fail(s, 'fatal: could not open \'' + f + '\' for reading: No such file or directory', 128);
    return GS_ok(s, p.o['-w'] ? GS_putBlob(g, g.work[f]) : GS_blobSha(g.work[f]));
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
    const p = GS_opts(a, { '-A': 'bool', '--all': 'bool', '-u': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    let paths = p.pos;
    if (p.o['-A'] || p.o['--all'] || paths.includes('.')) paths = [...new Set([...Object.keys(g.work), ...Object.keys(g.index), ...Object.keys(g.conflicts)])].filter(x => !(GS_ignoreRule(g, x) && !(x in g.index)));
    else if (p.o['-u']) paths = Object.keys(g.index);
    if (!paths.length) return GS_ok(s, 'Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?');
    for (const x of paths) if (!(x in g.work) && !(x in g.index)) return GS_fail(s, GS_pathspec(x), 128);
    const ign = paths.filter(x => x in g.work && !(x in g.index) && GS_ignoreRule(g, x) && p.pos.includes(x));
    if (ign.length) return GS_fail(s, 'The following paths are ignored by one of your .gitignore files:\n' + ign.join('\n') + '\nhint: Use -f if you really want to add them.', 1);
    for (const x of paths) { if (x in g.work) g.index[x] = GS_putBlob(g, g.work[x]); else delete g.index[x]; delete g.conflicts[x]; }
    return GS_ok(s, '');
  },
  rm(s, g, a) {
    const p = GS_opts(a, { '--cached': 'bool', '-r': 'bool', '-f': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!p.pos.length) return GS_fail(s, 'usage: git rm [--cached] <file>...', 129);
    for (const x of p.pos) if (!(x in g.index)) return GS_fail(s, GS_pathspec(x), 128);
    for (const x of p.pos) { delete g.index[x]; if (!p.o['--cached']) delete g.work[x]; }
    return GS_ok(s, p.pos.map(x => 'rm \'' + x + '\'').join('\n'));
  },
  status(s, g, a) {
    const p = GS_opts(a, { '-s': 'bool', '--short': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    s.statused = (s.statused || 0) + 1;
    return GS_ok(s, GS_status(g, p.o['-s'] || p.o['--short']));
  },
  diff(s, g, a) {
    const p = GS_opts(a, { '--staged': 'bool', '--cached': 'bool', '--stat': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const staged = p.o['--staged'] || p.o['--cached'];
    let A, B, text;
    const revs = p.pos.filter(x => GS_commitish(g, x)), paths = p.pos.filter(x => !GS_commitish(g, x));
    for (const x of paths) if (!(x in g.work) && !(x in g.index)) return GS_fail(s, GS_badRev(x), 128);
    if (revs.length === 2) { A = GS_tree(g, GS_commitish(g, revs[0])); B = GS_tree(g, GS_commitish(g, revs[1])); text = h => GS_text(g, h); }
    else if (staged) { A = GS_tree(g, revs[0] ? GS_commitish(g, revs[0]) : GS_head(g)); B = g.index; text = h => GS_text(g, h); }
    else if (revs.length === 1) { A = GS_tree(g, GS_commitish(g, revs[0])); B = {}; for (const x of Object.keys(g.index)) if (x in g.work) B[x] = GS_blobSha(g.work[x]); text = null; }
    else { A = g.index; B = {}; for (const x of Object.keys(g.index)) if (x in g.work) B[x] = GS_blobSha(g.work[x]); text = null; }
    if (p.o['--stat']) {
      const gg = Object.assign({}, g, { objs: Object.assign({}, g.objs) }), A2 = {}, B2 = {}, keep = x => (!paths.length || paths.includes(x)) && !g.conflicts[x];
      for (const [x, h] of Object.entries(B)) { if (!gg.objs[h]) gg.objs[h] = { type: 'blob', text: g.work[x] }; if (keep(x)) B2[x] = h; }
      for (const [x, h] of Object.entries(A)) if (keep(x) && (text !== null || x in B || !(x in g.work))) A2[x] = h;
      const st = GS_stat(gg, A2, B2); s.diffed = Object.assign(s.diffed || {}, { [staged ? 'staged' : 'work']: true });
      return GS_ok(s, st.files ? st.diffstat + '\n' + st.summary : '');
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
    const p = GS_opts(a, { '-m': 'value', '--message': 'value', '-a': 'bool', '--all': 'bool', '--amend': 'bool', '--no-edit': 'bool', '--allow-empty': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g);
    if (Object.keys(g.conflicts).length) return GS_fail(s, 'error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add/rm <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.', 128);
    if (p.o['--amend'] && !H) return GS_fail(s, 'fatal: You have nothing to amend.', 128);
    if (p.o['-a'] || p.o['--all']) for (const x of Object.keys(g.index)) { if (x in g.work) g.index[x] = GS_putBlob(g, g.work[x]); else delete g.index[x]; }
    if (p.pos.length) { for (const x of p.pos) if (!(x in g.work) && !(x in g.index)) return GS_fail(s, 'error: ' + GS_pathspec(x).replace('fatal: ', ''), 1); }
    let msg = p.o['-m'] || p.o['--message'];
    if (msg === undefined && p.o['--amend'] && p.o['--no-edit']) msg = g.objs[H].msg;
    if (msg === undefined && g.op && g.op.kind === 'merge') msg = g.op.msg;
    if (msg === undefined) return GS_fail(s, '(No editor in this lab: give the message with -m "…")\nAborting commit due to empty commit message.', 1);
    if (!msg.trim()) return GS_fail(s, 'Aborting commit due to empty commit message.', 1);
    const same = GS_putTree(g, g.index) === (H ? g.objs[H].tree : GS_putTree(g, {}));
    if (same && !p.o['--amend'] && !p.o['--allow-empty'] && !(g.op && g.op.kind === 'merge')) { s.exit = 1; return { err: GS_status(g, false) }; }
    if (g.op && g.op.kind === 'merge') { const op = g.op; g.op = null; return GS_ok(s, GS_commitNow(s, g, msg, { parents: [H, op.theirs], reflog: 'commit (merge)' })); }
    if (g.op && g.op.kind === 'rebase') return GS_fail(s, '(A rebase is in progress: run git rebase --continue to commit and go on.)', 1);
    return GS_ok(s, GS_commitNow(s, g, msg, { amend: p.o['--amend'] }));
  },
  log(s, g, a) {
    const p = GS_opts(a, { '--oneline': 'bool', '--graph': 'bool', '--all': 'bool', '-n': 'value', '--max-count': 'value', '--decorate': 'bool', '--stat': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g);
    let tips = [], excl = [];
    for (const r of p.pos) { const m = /^(.*)\.\.(.*)$/.exec(r); if (m) { const x = GS_commitish(g, m[1] || 'HEAD'), y = GS_commitish(g, m[2] || 'HEAD'); if (!x || !y) return GS_fail(s, GS_badRev(r), 128); excl.push(x); tips.push(y); } else { const c = GS_commitish(g, r); if (!c) return GS_fail(s, GS_badRev(r), 128); tips.push(c); } }
    if (p.o['--all']) tips = tips.concat(Object.values(g.refs).map(h => GS_peel(g, h)).filter(h => g.objs[h] && g.objs[h].type === 'commit'));
    if (!tips.length && !p.pos.length) { if (!H) return GS_fail(s, 'fatal: your current branch \'' + g.head + '\' does not have any commits yet', 128); tips = [H]; }
    if (p.o['--all'] && H) tips.push(H);
    let list = GS_revList(g, tips, excl); if (p.o['--graph']) list = GS_topo(g, list); const n = p.o['-n'] || p.o['--max-count']; if (n !== undefined) list = list.slice(0, +n);
    s.logged = (s.logged || 0) + 1; if (p.o['--graph']) s.graphed = true; if (p.o['--all']) s.loggedAll = true;
    const one = c => GS_short(c) + GS_decor(g, c) + ' ' + GS_subj(g, c);
    if (p.o['--oneline']) return GS_ok(s, p.o['--graph'] ? GS_graph(g, list, one) : list.map(one).join('\n'));
    if (p.o['--graph']) return GS_ok(s, GS_graph(g, list, c => GS_long(g, c, true).replace(/\n/g, '\n|   ')));
    return GS_ok(s, list.map(c => GS_long(g, c, true) + (p.o['--stat'] ? '\n\n' + GS_showStat(g, c) : '')).join('\n\n'));
  },
  show(s, g, a) {
    const p = GS_opts(a, { '--stat': 'bool', '--oneline': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const rev = p.pos[0] || 'HEAD', c = GS_commitish(g, rev);
    if (!c) { const h = GS_resolve(g, rev, false); if (h && g.objs[h].type === 'blob') return GS_ok(s, g.objs[h].text.replace(/\n$/, '')); return GS_fail(s, GS_badRev(rev), 128); }
    const P = g.objs[c].parents[0], A = GS_tree(g, P), B = GS_tree(g, c);
    const body = p.o['--stat'] ? GS_showStat(g, c) : [...new Set([...Object.keys(A), ...Object.keys(B)])].sort().filter(x => A[x] !== B[x]).map(x => GS_fileDiff(x, GS_text(g, A[x]), GS_text(g, B[x]), A[x], B[x])).join('\n');
    return GS_ok(s, (p.o['--oneline'] ? GS_short(c) + GS_decor(g, c) + ' ' + GS_subj(g, c) : GS_long(g, c, true)) + (body ? '\n\n' + body : ''));
  },
  branch(s, g, a) {
    const p = GS_opts(a, { '-d': 'bool', '-D': 'bool', '--delete': 'bool', '-v': 'bool', '-vv': 'bool', '-a': 'bool', '--all': 'bool', '-r': 'bool', '-m': 'bool', '--show-current': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g), br = Object.keys(g.refs).filter(r => r.startsWith('refs/heads/')).map(r => r.slice(11)).sort();
    if (p.o['--show-current']) return GS_ok(s, g.detached ? '' : g.head);
    if (p.o['-d'] || p.o['-D'] || p.o['--delete']) {
      const n = p.pos[0]; if (!n) return GS_fail(s, 'fatal: branch name required', 128);
      if (!g.refs['refs/heads/' + n]) return GS_fail(s, 'error: branch \'' + n + '\' not found', 1);
      if (!g.detached && n === g.head) return GS_fail(s, 'error: cannot delete branch \'' + n + '\' used by worktree at \'' + GS_PATH + '\'', 1);
      const tip = g.refs['refs/heads/' + n];
      if (!p.o['-D'] && !GS_isAnc(g, tip, H)) return GS_fail(s, 'error: the branch \'' + n + '\' is not fully merged\nhint: If you are sure you want to delete it, run \'git branch -D ' + n + '\'\nhint: Disable this message with "git config set advice.forceDeleteBranch false"', 1);
      delete g.refs['refs/heads/' + n]; delete g.upstream[n];
      return GS_ok(s, 'Deleted branch ' + n + ' (was ' + GS_short(tip) + ').');
    }
    if (p.o['-m']) {
      const [x, y] = p.pos.length === 1 ? [g.head, p.pos[0]] : p.pos; if (!x || !y || !g.refs['refs/heads/' + x]) return GS_fail(s, 'error: refname refs/heads/' + (x || '') + ' not found', 1);
      if (g.refs['refs/heads/' + y]) return GS_fail(s, 'fatal: a branch named \'' + y + '\' already exists', 128);
      g.refs['refs/heads/' + y] = g.refs['refs/heads/' + x]; delete g.refs['refs/heads/' + x]; if (g.head === x) g.head = y; return GS_ok(s, '');
    }
    if (p.pos.length) {
      const n = p.pos[0], start = p.pos[1] ? GS_commitish(g, p.pos[1]) : H;
      if (!/^[A-Za-z0-9][\w./-]*$/.test(n) || /\.\.|\/$|\.lock$/.test(n)) return GS_fail(s, 'fatal: \'' + n + '\' is not a valid branch name', 128);
      if (!H && !p.pos[1]) return GS_fail(s, 'fatal: not a valid object name: \'' + g.head + '\'', 128);
      if (!start) return GS_fail(s, 'fatal: not a valid object name: \'' + p.pos[1] + '\'', 128);
      if (g.refs['refs/heads/' + n]) return GS_fail(s, 'fatal: a branch named \'' + n + '\' already exists', 128);
      g.refs['refs/heads/' + n] = start; return GS_ok(s, '');
    }
    const w = Math.max(0, ...br.map(b => b.length)), rows = [];
    if (g.detached) rows.push('* (HEAD detached at ' + GS_short(H) + ')');
    for (const b of br) { const c = g.refs['refs/heads/' + b], cur = !g.detached && b === g.head; let row = (cur ? '* ' : '  ') + (p.o['-v'] || p.o['-vv'] ? b.padEnd(w) + ' ' + GS_short(c) + (p.o['-vv'] && g.upstream[b] ? ' [' + g.upstream[b] + GS_aheadTag(g, b) + ']' : '') + ' ' + GS_subj(g, c) : b); rows.push(row); }
    if (p.o['-a'] || p.o['--all'] || p.o['-r']) { if (p.o['-r']) rows.length = 0; for (const r of Object.keys(g.refs).filter(r => r.startsWith('refs/remotes/')).sort()) rows.push('  ' + (p.o['-r'] ? '' : 'remotes/') + r.slice(13)); }
    return GS_ok(s, rows.join('\n'));
  },
  switch(s, g, a) {
    const p = GS_opts(a, { '-c': 'value', '-C': 'value', '--create': 'value', '--detach': 'bool', '-d': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g), nw = p.o['-c'] || p.o['--create'] || p.o['-C'];
    if (g.op) return GS_fail(s, 'fatal: cannot switch branch while ' + (g.op.kind === 'merge' ? 'merging' : 'rebasing') + '\nConsider "git ' + g.op.kind + ' --quit" or "git worktree add".', 128);
    if (nw) {
      const start = p.pos[0] ? GS_commitish(g, p.pos[0]) : H;
      if (g.refs['refs/heads/' + nw] && !p.o['-C']) return GS_fail(s, 'fatal: a branch named \'' + nw + '\' already exists', 128);
      if (p.pos[0] && !start) return GS_fail(s, 'fatal: invalid reference: ' + p.pos[0], 128);
      const bl = start && start !== H ? GS_blocked(g, start, 'checkout') : null; if (bl) return GS_fail(s, bl, 1);
      if (start && start !== H) GS_checkout(g, H, start);
      if (start) g.refs['refs/heads/' + nw] = start;
      const from = g.detached ? GS_short(H) : g.head; g.detached = null; g.head = nw;
      if (start) GS_log(g, start, 'checkout: moving from ' + from + ' to ' + nw);
      let up = ''; if (p.pos[0] && /^origin\//.test(p.pos[0])) { g.upstream[nw] = p.pos[0]; up = 'branch \'' + nw + '\' set up to track \'' + p.pos[0] + '\'.\n'; }
      return GS_ok(s, up + 'Switched to a new branch \'' + nw + '\'');
    }
    let name = p.pos[0]; if (!name) return GS_fail(s, 'fatal: missing branch or commit argument', 128);
    if (name === '-') { const prev = g.reflog.find(e => /^checkout: moving from /.test(e.msg)); if (!prev) return GS_fail(s, 'fatal: invalid reference: @{-1}', 128); name = /moving from (\S+) to/.exec(prev.msg)[1]; }
    if (p.o['--detach'] || p.o['-d']) {
      const c = GS_commitish(g, name); if (!c) return GS_fail(s, 'fatal: invalid reference: ' + name, 128);
      const bl = GS_blocked(g, c, 'checkout'); if (bl) return GS_fail(s, bl, 1);
      const from = g.detached ? GS_short(H) : g.head, lost = GS_leaving(g, c), prev = g.detached && !lost && H !== c ? 'Previous HEAD position was ' + GS_short(H) + ' ' + GS_subj(g, H) + '\n' : '';
      GS_checkout(g, H, c); g.detached = c; GS_log(g, c, 'checkout: moving from ' + from + ' to ' + c);
      return GS_ok(s, lost + prev + 'HEAD is now at ' + GS_short(c) + ' ' + GS_subj(g, c));
    }
    let target = g.refs['refs/heads/' + name], up = '';
    if (!target && g.refs['refs/remotes/origin/' + name]) { target = g.refs['refs/remotes/origin/' + name]; g.refs['refs/heads/' + name] = target; g.upstream[name] = 'origin/' + name; up = 'branch \'' + name + '\' set up to track \'origin/' + name + '\'.\n'; GS_checkout(g, H, target); const from = g.detached ? GS_short(H) : g.head; g.detached = null; g.head = name; GS_log(g, target, 'checkout: moving from ' + from + ' to ' + name); return GS_ok(s, up + 'Switched to a new branch \'' + name + '\''); }
    if (!target) return GS_fail(s, GS_commitish(g, name) ? 'fatal: a branch is expected, got commit \'' + name + '\'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.' : 'fatal: invalid reference: ' + name, 128);
    if (!g.detached && name === g.head) return GS_ok(s, 'Already on \'' + name + '\'' + (GS_track(g, name) ? '\n' + GS_track(g, name).split('\n')[0] : ''));
    const bl = GS_blocked(g, target, 'checkout'); if (bl) return GS_fail(s, bl, 1);
    const wasDet = g.detached, lost = wasDet ? GS_leaving(g, target) : '', prev = wasDet && !lost ? 'Previous HEAD position was ' + GS_short(H) + ' ' + GS_subj(g, H) + '\n' : '';
    GS_checkout(g, H, target); const from = wasDet ? GS_short(H) : g.head; g.detached = null; g.head = name;
    GS_log(g, target, 'checkout: moving from ' + from + ' to ' + name);
    return GS_ok(s, lost + prev + 'Switched to branch \'' + name + '\'' + (GS_track(g, name) ? '\n' + GS_track(g, name) : ''));
  },
  checkout(s, g, a) {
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
    const p = GS_opts(a, { '--staged': 'bool', '-S': 'bool', '--worktree': 'bool', '-W': 'bool', '--source': 'value', '-s': 'value' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!p.pos.length) return GS_fail(s, 'fatal: you must specify path(s) to restore', 128);
    const staged = p.o['--staged'] || p.o['-S'], work = p.o['--worktree'] || p.o['-W'] || !staged, src = p.o['--source'] || p.o['-s'];
    const S = src ? GS_commitish(g, src) : null; if (src && !S) return GS_fail(s, 'fatal: could not resolve ' + src, 128);
    const H = GS_tree(g, GS_head(g));
    for (const x of p.pos) if (!(x in g.work) && !(x in g.index) && !(x in H) && !(S && x in GS_tree(g, S))) return GS_fail(s, 'error: ' + GS_pathspec(x).replace('fatal: ', ''), 1);
    for (const x of p.pos) {
      if (staged) { const from = S ? GS_tree(g, S) : H; if (x in from) g.index[x] = from[x]; else delete g.index[x]; delete g.conflicts[x]; }
      if (work) { const from = S ? GS_tree(g, S) : staged ? H : g.index; if (x in from) g.work[x] = GS_text(g, from[x]); else if (!(x in g.index)) { /* untracked: left alone */ } }
    }
    return GS_ok(s, '');
  },
  reset(s, g, a) {
    const p = GS_opts(a, { '--soft': 'bool', '--mixed': 'bool', '--hard': 'bool', '-q': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g); if (!H) return GS_fail(s, GS_badRev(p.pos[0] || 'HEAD'), 128);
    const first = p.pos[0], c = first ? GS_commitish(g, first) : H;
    if (first && !c) {
      if (first in g.index || first in GS_tree(g, H)) { const T = GS_tree(g, H); for (const x of p.pos) { if (x in T) g.index[x] = T[x]; else delete g.index[x]; } return GS_ok(s, 'Unstaged changes after reset:\n' + GS_changes(g).unstaged.map(([k, x]) => k + '\t' + x).join('\n')); }
      return GS_fail(s, GS_badRev(first), 128);
    }
    if (g.op) { if (!p.o['--hard']) return GS_fail(s, '(Finish or abort the ' + g.op.kind + ' first: git ' + g.op.kind + ' --abort)', 1); g.op = null; }
    g.orig = H; GS_setHead(g, c); GS_log(g, c, 'reset: moving to ' + (first || 'HEAD'));
    if (p.o['--soft']) return GS_ok(s, '');
    if (p.o['--hard']) { GS_hardTo(g, c); return GS_ok(s, 'HEAD is now at ' + GS_short(c) + ' ' + GS_subj(g, c)); }
    const T = GS_tree(g, c); g.index = {}; for (const x of Object.keys(T)) g.index[x] = T[x]; g.conflicts = {};
    const un = GS_changes(g).unstaged;
    return GS_ok(s, un.length ? 'Unstaged changes after reset:\n' + un.map(([k, x]) => k + '\t' + x).join('\n') : '');
  },
  revert(s, g, a) {
    const p = GS_opts(a, { '--no-edit': 'bool', '-n': 'bool', '--no-commit': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const c = GS_commitish(g, p.pos[0] || ''); if (!c) return GS_fail(s, 'fatal: bad revision \'' + (p.pos[0] || '') + '\'', 128);
    if (g.objs[c].parents.length > 1) return GS_fail(s, 'error: commit ' + c + ' is a merge but no -m option was given.\nfatal: revert failed', 128);
    if (GS_dirty(g).length) return GS_fail(s, 'error: your local changes would be overwritten by revert.\nhint: commit your changes or stash them to proceed.\nfatal: revert failed', 128);
    const H = GS_head(g), r = GS_mergeTrees(g, c, H, g.objs[c].parents[0] || null, 'parent of ' + GS_short(c) + ' (' + GS_subj(g, c) + ')');
    if (Object.keys(r.conflicts).length) { GS_applyConflicts(g, r.tree, r.conflicts); return GS_fail(s, r.msgs.join('\n') + '\nerror: could not revert ' + GS_short(c) + '... ' + GS_subj(g, c) + '\nhint: After resolving the conflicts, mark them with\nhint: "git add/rm <pathspec>", then run\nhint: "git revert --continue".\n(This lab stops here: reset with git reset --hard HEAD.)', 1); }
    g.index = Object.assign({}, r.tree); GS_checkoutIndex(g, H);
    return GS_ok(s, GS_commitNow(s, g, 'Revert "' + GS_subj(g, c) + '"\n\nThis reverts commit ' + c + '.', { reflog: 'revert' }));
  },
  'cherry-pick'(s, g, a) {
    const p = GS_opts(a, { '-x': 'bool', '--abort': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const c = GS_commitish(g, p.pos[0] || ''); if (!c) return GS_fail(s, 'fatal: bad revision \'' + (p.pos[0] || '') + '\'', 128);
    if (GS_dirty(g).length) return GS_fail(s, 'error: your local changes would be overwritten by cherry-pick.\nhint: commit your changes or stash them to proceed.\nfatal: cherry-pick failed', 128);
    const H = GS_head(g), r = GS_mergeTrees(g, g.objs[c].parents[0] || null, H, c, GS_short(c) + ' (' + GS_subj(g, c) + ')');
    if (Object.keys(r.conflicts).length) { GS_applyConflicts(g, r.tree, r.conflicts); return GS_fail(s, r.msgs.join('\n') + '\nerror: could not apply ' + GS_short(c) + '... ' + GS_subj(g, c) + '\n(This lab stops here: reset with git reset --hard HEAD.)', 1); }
    if (GS_putTree(g, r.tree) === g.objs[H].tree) return GS_fail(s, 'The previous cherry-pick is now empty, possibly due to conflict resolution.\n(The change is already on this branch.)', 1);
    g.index = Object.assign({}, r.tree); GS_checkoutIndex(g, H);
    return GS_ok(s, GS_commitNow(s, g, g.objs[c].msg + (p.o['-x'] ? '\n\n(cherry picked from commit ' + c + ')' : ''), { reflog: 'cherry-pick', dated: true }));
  },
  merge(s, g, a) {
    const p = GS_opts(a, { '--no-ff': 'bool', '--ff-only': 'bool', '--abort': 'bool', '--continue': 'bool', '-m': 'value', '--squash': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const H = GS_head(g);
    if (p.o['--abort']) { if (!g.op || g.op.kind !== 'merge') return GS_fail(s, 'fatal: There is no merge to abort (MERGE_HEAD missing).', 128); g.op = null; GS_hardTo(g, H); return GS_ok(s, ''); }
    if (p.o['--continue']) return GS_CMDS.commit(s, g, []);
    if (g.op) return GS_fail(s, g.op.kind === 'merge' ? 'error: Merging is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add/rm <file>\'\nhint: as appropriate to mark resolution and make a commit.\nfatal: Exiting because of an unresolved conflict.' : '(A rebase is in progress: finish it first.)', 128);
    const name = p.pos[0]; if (!name) return GS_fail(s, 'fatal: No remote for the current branch.', 128);
    const T = GS_commitish(g, name); if (!T) return GS_fail(s, 'merge: ' + name + ' - not something we can merge', 1);
    if (GS_isAnc(g, T, H)) return GS_ok(s, 'Already up to date.');
    const base = GS_base(g, H, T), label = name;
    if (base === H && !p.o['--no-ff']) {
      const bl = GS_blocked(g, T, 'merge'); if (bl) return GS_fail(s, bl, 1);
      const st = GS_stat(g, GS_tree(g, H), GS_tree(g, T)); GS_checkout(g, H, T); GS_setHead(g, T); GS_log(g, T, 'merge ' + name + ': Fast-forward');
      return GS_ok(s, 'Updating ' + GS_short(H) + '..' + GS_short(T) + '\nFast-forward\n' + st.diffstat + '\n' + st.summary + (st.modes.length ? '\n' + st.modes.join('\n') : ''));
    }
    if (p.o['--ff-only']) return GS_fail(s, 'fatal: Not possible to fast-forward, aborting.', 128);
    const bl = GS_blocked(g, T, 'merge'); if (bl) return GS_fail(s, bl, 1);
    const r = GS_mergeTrees(g, base, H, T, label), msg = p.o['-m'] || 'Merge branch \'' + name.replace(/^origin\//, '') + '\'' + (name.startsWith('origin/') ? ' of ' + GS_URL.replace(/\.git$/, '') : '') + (g.head !== 'main' && !g.detached ? ' into ' + g.head : '');
    if (Object.keys(r.conflicts).length) {
      GS_checkoutIndexTo(g, H, r.tree); GS_applyConflicts(g, r.tree, r.conflicts); g.op = { kind: 'merge', theirs: T, msg: msg + '\n\n# Conflicts:\n' + Object.keys(r.conflicts).sort().map(x => '#\t' + x).join('\n') };
      return GS_fail(s, r.msgs.join('\n') + '\nAutomatic merge failed; fix conflicts and then commit the result.', 1);
    }
    const before = GS_tree(g, H); g.index = Object.assign({}, r.tree); GS_checkoutIndex(g, H);
    const c = GS_putCommit(g, g.index, [H, T], msg); GS_setHead(g, c); GS_log(g, c, 'merge ' + name + ': Merge made by the \'ort\' strategy.');
    const st = GS_stat(g, before, GS_tree(g, c));
    return GS_ok(s, r.msgs.concat(['Merge made by the \'ort\' strategy.']).join('\n') + (st.diffstat ? '\n' + st.diffstat + '\n' + st.summary : '') + (st.modes.length ? '\n' + st.modes.join('\n') : ''));
  },
  rebase(s, g, a) {
    const p = GS_opts(a, { '--continue': 'bool', '--abort': 'bool', '--skip': 'bool', '-i': 'bool', '--interactive': 'bool', '--onto': 'value' }); if (p.err) return GS_fail(s, p.err, 129);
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
    if (g.op) return GS_fail(s, 'error: cannot rebase: You have unmerged files.', 128);
    if (g.detached) return GS_fail(s, '(This lab rebases branches: switch to one first.)', 1);
    const up = p.pos[0] || (g.upstream[g.head] || null); if (!up) return GS_fail(s, 'There is no tracking information for the current branch.\nPlease specify which branch you want to rebase against.', 1);
    const U = GS_commitish(g, up); if (!U) return GS_fail(s, 'fatal: invalid upstream \'' + up + '\'', 128);
    if (GS_dirty(g).length) return GS_fail(s, 'error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.', 1);
    const H = GS_head(g), base = GS_base(g, H, U);
    if (GS_isAnc(g, U, H)) return GS_ok(s, 'Current branch ' + g.head + ' is up to date.');
    const todo = []; let x = H; while (x && x !== base) { if (g.objs[x].parents.length === 1) todo.unshift(x); x = g.objs[x].parents[0]; }
    const upPatches = new Set(GS_revList(g, [U], [base]).map(c => GS_patchId(g, c)));
    const plan = todo.filter(c => !upPatches.has(GS_patchId(g, c)));
    const o2 = { kind: 'rebase', onto: U, branch: g.head, orig: H, todo: plan, current: null, n: 0, total: plan.length };
    g.orig = H; GS_checkout(g, H, U); g.detached = U; GS_log(g, U, 'rebase (start): checkout ' + up); g.op = o2;
    const r = GS_replay(s, g, o2); return r.err ? GS_fail(s, r.err, 1) : GS_ok(s, r.out);
  },
  reflog(s, g, a) {
    const n = a[0] === '-n' ? +a[1] : a.length && /^-\d+$/.test(a[0]) ? +a[0].slice(1) : Infinity;
    if (a.length && !['show', 'HEAD', '-n'].includes(a[0]) && !/^-\d+$/.test(a[0]) && !(a[0] === '-n')) return GS_fail(s, 'error: unknown subcommand: `' + a[0] + '\'', 129);
    s.refloged = true;
    return GS_ok(s, g.reflog.slice(0, n).map((e, i) => GS_short(e.sha) + GS_decor(g, e.sha) + ' HEAD@{' + i + '}: ' + e.msg).join('\n'));
  },
  stash(s, g, a) {
    const sub = a[0] && !/^-/.test(a[0]) ? a[0] : 'push', rest = a[0] === sub ? a.slice(1) : a;
    const H = GS_head(g), top = () => g.stash[0];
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
    if (sub === 'show') { const e = top(); if (!e) return GS_fail(s, 'No stash entries found.', 128); const A = GS_tree(g, H), B = {}; for (const [x, t] of Object.entries(e.work)) if (t !== undefined) B[x] = GS_putBlob(g, t); const st = GS_stat(g, A, B); return GS_ok(s, st.diffstat + '\n' + st.summary); }
    if (sub === 'drop' || sub === 'clear') { if (!top()) return GS_fail(s, 'No stash entries found.', 128); if (sub === 'clear') { g.stash = []; return GS_ok(s, ''); } const e = g.stash.shift(); return GS_ok(s, 'Dropped refs/stash@{0} (' + e.sha + ')'); }
    if (sub === 'pop' || sub === 'apply') {
      const e = top(); if (!e) return GS_fail(s, 'No stash entries found.', 128);
      const clash = Object.keys(e.work).filter(x => g.work[x] !== undefined && GS_dirty(g).includes(x)); if (clash.length) return GS_fail(s, 'error: Your local changes to the following files would be overwritten by merge:\n' + clash.map(x => '\t' + x).join('\n') + '\nPlease commit your changes or stash them before you merge.\nAborting\nThe stash entry is kept in case you need it again.', 1);
      for (const [x, t] of Object.entries(e.work)) { if (t === undefined) delete g.work[x]; else g.work[x] = t; }
      for (const [x, t] of Object.entries(e.untracked)) g.work[x] = t;
      for (const x of Object.keys(e.index)) if (!(x in g.index)) g.index[x] = e.index[x];
      let out = GS_status(g, false);
      if (sub === 'pop') { g.stash.shift(); out += '\nDropped refs/stash@{0} (' + e.sha + ')'; }
      s.popped = true;
      return GS_ok(s, out);
    }
    return GS_fail(s, 'error: unknown subcommand: ' + sub, 129);
  },
  bisect(s, g, a) { return GS_bisect(s, g, a); },
  remote(s, g, a) {
    if (!g.remote && (!a.length || a[0] === '-v')) return GS_ok(s, '');
    if (!g.remote) return GS_fail(s, '(This lab supports git remote and git remote -v.)', 129);
    if (a[0] === '-v') return GS_ok(s, 'origin\t' + GS_URL + ' (fetch)\norigin\t' + GS_URL + ' (push)');
    if (!a.length) return GS_ok(s, 'origin');
    return GS_fail(s, '(This lab supports git remote and git remote -v.)', 129);
  },
  fetch(s, g, a) {
    const p = GS_opts(a, { '--prune': 'bool', '-p': 'bool', '--all': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!g.remote) return GS_fail(s, 'fatal: No remote repository specified.  Please, specify either a URL or a\nremote name from which new revisions should be fetched.', 128);
    if (p.pos[0] && p.pos[0] !== 'origin') return GS_fail(s, 'fatal: \'' + p.pos[0] + '\' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.', 128);
    s.fetched = (s.fetched || 0) + 1;
    return GS_ok(s, GS_fetch(g));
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
    const mode = p.o['--rebase'] || p.o['-r'] ? 'rebase' : p.o['--no-rebase'] ? 'merge' : p.o['--ff-only'] ? 'ff' : g.config['pull.rebase'] === 'true' ? 'rebase' : g.config['pull.rebase'] === 'false' ? 'merge' : g.config['pull.ff'] === 'only' ? 'ff' : null;
    if (mode === 'ff') return GS_fail(s, pre + 'fatal: Not possible to fast-forward, aborting.', 128);
    if (!mode) return GS_fail(s, pre + 'hint: You have divergent branches and need to specify how to reconcile them.\nhint: You can do so by running one of the following commands sometime before\nhint: your next pull:\nhint:\nhint:   git config pull.rebase false  # merge\nhint:   git config pull.rebase true   # rebase\nhint:   git config pull.ff only       # fast-forward only\nhint:\nhint: You can replace "git config" with "git config --global" to set a default\nhint: preference for all repositories. You can also pass --rebase, --no-rebase,\nhint: or --ff-only on the command line to override the configured default per\nhint: invocation.\nfatal: Need to specify how to reconcile divergent branches.', 128);
    const r = mode === 'rebase' ? GS_CMDS.rebase(s, g, [u]) : GS_CMDS.merge(s, g, [u]);
    return r && r.err !== undefined ? GS_fail(s, pre + r.err, s.exit || 1) : GS_ok(s, pre + r);
  },
  push(s, g, a) {
    const p = GS_opts(a, { '-u': 'bool', '--set-upstream': 'bool', '-f': 'bool', '--force': 'bool', '--force-with-lease': 'bool', '--tags': 'bool', '--delete': 'bool', '-d': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!g.remote) return GS_fail(s, 'fatal: No configured push destination.', 128);
    const remote = p.pos[0] || 'origin';
    if (remote !== 'origin') return GS_fail(s, 'fatal: \'' + remote + '\' does not appear to be a git repository\nfatal: Could not read from remote repository.\n\nPlease make sure you have the correct access rights\nand the repository exists.', 128);
    if (g.detached && !p.pos[1]) return GS_fail(s, 'fatal: You are not currently on a branch.\nTo push the history leading to the current (detached HEAD)\nstate now, use\n\n    git push origin HEAD:<name-of-remote-branch>\n', 128);
    const br = p.pos[1] || g.head, L = g.refs['refs/heads/' + br];
    if (!L) return GS_fail(s, 'error: src refspec ' + br + ' does not match any\nerror: failed to push some refs to \'' + GS_URL + '\'', 1);
    const setUp = p.o['-u'] || p.o['--set-upstream'];
    if (!p.pos[1] && !g.upstream[br] && !setUp) return GS_fail(s, 'fatal: The current branch ' + br + ' has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ' + br + '\n\nTo have this happen automatically for branches without a tracking\nupstream, see \'push.autoSetupRemote\' in \'git help config\'.\n', 128);
    s.pushTries = (s.pushTries || 0) + 1;
    const R = g.remote.refs['refs/heads/' + br], track = g.refs['refs/remotes/origin/' + br], to = 'To ' + GS_URL + '\n';
    const done = line => { g.remote.refs['refs/heads/' + br] = L; g.refs['refs/remotes/origin/' + br] = L; let up = ''; if (setUp) { g.upstream[br] = 'origin/' + br; up = '\nbranch \'' + br + '\' set up to track \'origin/' + br + '\'.'; } s.pushed = (s.pushed || 0) + 1; return GS_ok(s, to + line + up); };
    const pad = (x, y) => x.padEnd(18) + y;
    if (!R) return done(' * ' + pad('[new branch]', br + ' -> ' + br));
    if (R === L) { if (setUp) g.upstream[br] = 'origin/' + br; return GS_ok(s, 'Everything up-to-date'); }
    if (GS_isAnc(g, R, L)) return done('   ' + pad(GS_short(R) + '..' + GS_short(L), br + ' -> ' + br));
    const force = p.o['-f'] || p.o['--force'], lease = p.o['--force-with-lease'];
    if (lease && track !== R) { s.stale = true; return GS_fail(s, to + ' ! ' + pad('[rejected]', br + ' -> ' + br + ' (stale info)') + '\nerror: failed to push some refs to \'' + GS_URL + '\'', 1); }
    if (force || lease) { s.forced = true; if (!GS_isAnc(g, R, L)) s.overwrote = (s.overwrote || []).concat(GS_revList(g, [R], [L]).map(c => GS_subj(g, c))); return done(' + ' + pad(GS_short(R) + '...' + GS_short(L), br + ' -> ' + br + ' (forced update)')); }
    s.rejected = true;
    if (!g.known[R]) return GS_fail(s, to + ' ! ' + pad('[rejected]', br + ' -> ' + br + ' (fetch first)') + '\nerror: failed to push some refs to \'' + GS_URL + '\'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: \'git pull\' before pushing again.\nhint: See the \'Note about fast-forwards\' in \'git push --help\' for details.', 1);
    return GS_fail(s, to + ' ! ' + pad('[rejected]', br + ' -> ' + br + ' (non-fast-forward)') + '\nerror: failed to push some refs to \'' + GS_URL + '\'\nhint: Updates were rejected because the tip of your current branch is behind\nhint: its remote counterpart. If you want to integrate the remote changes,\nhint: use \'git pull\' before pushing again.\nhint: See the \'Note about fast-forwards\' in \'git push --help\' for details.', 1);
  },
  config(s, g, a) {
    const p = GS_opts(a, { '--global': 'bool', '--local': 'bool', '--list': 'bool', '-l': 'bool', '--unset': 'bool', '--get': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    const C = p.o['--global'] ? (s.globalCfg = s.globalCfg || {}) : g.config;
    if (p.o['--list'] || p.o['-l']) return GS_ok(s, Object.entries(C).map(([k, v]) => k + '=' + v).join('\n'));
    const [k, v] = p.pos; if (!k) return GS_fail(s, 'usage: git config [<options>]', 129);
    if (!/^[a-zA-Z][\w-]*(\.[\w.-]+)?\.[a-zA-Z][\w-]*$/.test(k)) return GS_fail(s, 'error: key does not contain a section: ' + k, 1);
    if (p.o['--unset']) { if (!(k in C)) return GS_fail(s, '', 5); delete C[k]; if (!p.o['--global']) delete g.config[k]; return GS_ok(s, ''); }
    if (v === undefined) { const val = k in g.config ? g.config[k] : (s.globalCfg || {})[k]; if (val === undefined) { s.exit = 1; return ''; } return GS_ok(s, val); }
    C[k] = v; if (p.o['--global']) g.config[k] = k in g.config && !p.o['--global'] ? g.config[k] : v;
    return GS_ok(s, '');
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
    const p = GS_opts(a, { '-a': 'bool', '-m': 'value', '-d': 'bool', '-l': 'bool' }); if (p.err) return GS_fail(s, p.err, 129);
    if (!p.pos.length) return GS_ok(s, Object.keys(g.refs).filter(r => r.startsWith('refs/tags/')).map(r => r.slice(10)).sort().join('\n'));
    const n = p.pos[0];
    if (p.o['-d']) { if (!g.refs['refs/tags/' + n]) return GS_fail(s, 'error: tag \'' + n + '\' not found.', 1); const h = g.refs['refs/tags/' + n]; delete g.refs['refs/tags/' + n]; return GS_ok(s, 'Deleted tag \'' + n + '\' (was ' + GS_short(h) + ')'); }
    if (g.refs['refs/tags/' + n]) return GS_fail(s, 'fatal: tag \'' + n + '\' already exists', 128);
    const c = GS_commitish(g, p.pos[1] || 'HEAD'); if (!c) return GS_fail(s, 'fatal: Failed to resolve \'' + (p.pos[1] || 'HEAD') + '\' as a valid ref.', 128);
    if (p.o['-a'] || p.o['-m'] !== undefined) {
      if (p.o['-m'] === undefined) return GS_fail(s, '(No editor in this lab: add -m "message")', 1);
      const text = 'object ' + c + '\ntype commit\ntag ' + n + '\ntagger ' + GS_WHO + ' ' + GS_DATE + ' +0000\n\n' + p.o['-m'] + '\n', h = GS_hashRaw('tag', GS_utf8(text));
      g.objs[h] = { type: 'tag', obj: c, name: n, msg: p.o['-m'] }; g.refs['refs/tags/' + n] = h;
    } else g.refs['refs/tags/' + n] = c;
    return GS_ok(s, '');
  }
};
const GS_aheadTag = (g, b) => { const t = GS_track(g, b) || '', m = /ahead of '[^']+' by (\d+)/.exec(t), n = /behind '[^']+' by (\d+)/.exec(t), d = /have (\d+) and (\d+) different/.exec(t); return m ? ': ahead ' + m[1] : n ? ': behind ' + n[1] : d ? ': ahead ' + d[1] + ', behind ' + d[2] : ''; };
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
    const n = GS_putCommit(g, g.index, [H], g.objs[c].msg); g.detached = n; GS_log(g, n, 'rebase (pick): ' + GS_subj(g, c));
  }
  const tip = GS_head(g); g.refs['refs/heads/' + op.branch] = tip; g.detached = null; g.head = op.branch; g.op = null;
  GS_log(g, tip, 'rebase (finish): returning to refs/heads/' + op.branch);
  s.rebased = (s.rebased || 0) + 1;
  return { out: 'Successfully rebased and updated refs/heads/' + op.branch + '.' };
}
function GS_fetch(g) {
  const lines = [];
  for (const [r, h] of Object.entries(g.remote.refs)) {
    const b = r.slice(11), t = 'refs/remotes/origin/' + b, old = g.refs[t];
    for (const x of GS_anc(g, h)) g.known[x] = true;
    if (old === h) continue;
    lines.push(!old ? ' * [new branch]      ' + b.padEnd(10) + ' -> origin/' + b : GS_isAnc(g, old, h) ? '   ' + GS_short(old) + '..' + GS_short(h) + '  ' + b.padEnd(10) + ' -> origin/' + b : ' + ' + GS_short(old) + '...' + GS_short(h) + ' ' + b.padEnd(10) + ' -> origin/' + b + '  (forced update)');
    g.refs[t] = h;
  }
  return lines.length ? 'From ' + GS_URL.replace(/\.git$/, '') + '\n' + lines.join('\n') : '';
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
