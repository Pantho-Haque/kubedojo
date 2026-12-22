// The Git course: complete command dictionary, every goal solution runs, and the simulator matches real git 2.56.0
// byte for byte where it matters (object ids, merge, bisect and push output, exit codes), plus the edge cases a learner
// will hit: unknown commands and flags, missing values, nothing to abort, dirty trees, stale leases, empty stashes.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { checkCommands } from './lib/academy.mjs';

const dir = fileURLToPath(new URL('../content/academy/git/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const X = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;({ COURSE, GS_shell, GS_setup, GS_clone, GS_mate, GS_blobSha, GS_head, G2_undo, G2_TOOLS })', {});
const C = X.COURSE, lessons = C.modules.flatMap(m => m.lessons);
const lesson = id => lessons.find(l => l.id === id);
const play = id => lesson(id).cards.find(c => c.t === 'play');
const io = { send() {}, focus() {}, note() {} };
function run(card, s, line) {
  for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, io); return r && r.err !== undefined ? { err: String(r.err) } : { out: String(r ?? '') }; } }
  return { err: 'command not found: ' + line };
}
const term = (id, ...lines) => { const c = play(id), s = c.init(); const outs = lines.map(l => run(c, s, l)); return { s, outs, last: outs.at(-1) }; };
// A bare shell with a fresh repo, for simulator edge cases.
const sh = (...setup) => { const s = { files: {}, exit: 0, g: null }; X.GS_setup(s, setup); return { s, $: line => { const r = X.GS_shell(s, line); return { out: r && r.err !== undefined ? String(r.err) : String(r ?? ''), err: !!(r && r.err !== undefined), code: s.exit }; } }; };
const undecorate = t => t.replace(/ \((HEAD -> )?[^)]*\)/g, '');

test('every command entry is complete and every playground command and flag is explained', () => {
  const p = []; checkCommands(C, 'git', p); assert.deepEqual(p, []);
});

test('lesson ids are unique (also across every course) and every lesson has the required card shape', () => {
  const ids = lessons.map(l => l.id); assert.equal(new Set(ids).size, ids.length);
  const idx = JSON.parse(readFileSync(fileURLToPath(new URL('../src/academy/generated/index.json', import.meta.url)), 'utf8')), seen = new Map();
  for (const course of idx.courses || []) for (const l of course.lessons || []) if (course.slug !== 'git' && course.id !== 'git') seen.set(l.id || l.slug, course.slug || course.id);
  for (const id of ids) assert.ok(!seen.has(id), `lesson id ${id} clashes with ${seen.get(id)}`);
  for (const l of lessons) {
    assert.ok(l.id.startsWith('git-'), l.id);
    assert.equal(l.cards[0].t, 'read', l.id); assert.equal(l.cards.at(-1).t, 'recap', l.id);
    for (const t of ['viz', 'quiz', 'play', 'cmds']) assert.ok(l.cards.some(c => c.t === t), `${l.id} has no ${t}`);
    assert.ok(l.cards.filter(c => c.t === 'quiz').length >= 2, `${l.id} needs two quizzes`);
    for (const q of l.cards.filter(c => c.t === 'quiz' && (!c.kind || c.kind === 'mcq')))
      for (let i = 0; i < q.options.length; i++) if (i !== q.answer) assert.ok(q.whyNot && q.whyNot[i], `${l.id}: wrong option ${i} has no whyNot`);
    assert.ok(l.cards.find(c => c.t === 'viz').predict, `${l.id}: viz has no predict`);
    assert.ok(l.cards.some(c => c.t === 'read' && /Common mistake/.test(c.h)), `${l.id}: no common-mistake card`);
    assert.ok((l.cards.at(-1).cheat || []).length >= 3, `${l.id}: recap needs cheat rows`);
  }
});

test('every terminal goal solution runs, in order, and reaches its goal; no goal starts done; views never throw', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal')) {
    for (const g of card.goals) assert.ok(!g.check(card.init()), `${l.id}: goal already done at start: ${g.text}`);
    const s = card.init(); card.view(s);
    for (const g of card.goals) {
      for (const line of g.solve) { const r = run(card, s, line); assert.ok(!r.err || /CONFLICT \(content\)|\[rejected\]/.test(r.err), `${l.id}: "${line}" → ${r.err}`); assert.doesNotMatch(r.err || r.out, /undefined|NaN|\[object Object\]/, `${l.id}: "${line}"`); }
      assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`);
      const v = card.view(s); for (const n of Object.values(v.nodes)) assert.doesNotMatch(String(n.label) + String(n.sub ?? ''), /undefined|NaN/, l.id);
    }
    assert.doesNotThrow(() => structuredClone(s), `${l.id}: lab state must be cloneable (the engine snapshots it for Undo)`);
  }
});

test('every Try chip is accepted, and none prints "command not found", undefined or NaN', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal'))
    for (const line of card.try || []) { assert.ok(card.cmds.some(c => c.re.test(line)), `${l.id}: no command matches "${line}"`); const r = run(card, card.init(), line); assert.doesNotMatch(r.err || r.out, /command not found|undefined|NaN/, `${l.id}: "${line}"`); }
});

test('undo controls: goals in order, readouts clean, revert refused on a dirty tree, --hard loses edits', () => {
  const card = play('git-undo'), s = card.init();
  for (const g of card.goals) assert.ok(!g.check(card.init()), g.text);
  for (const g of card.goals) { for (const st of g.solve) { if (typeof st === 'string') card.controls.find(k => k.id === st).run(s, io); else { Object.assign(s.v, st); card.update(s); } } assert.ok(g.check(s), g.text); }
  for (const t of X.G2_TOOLS) for (const pushed of [false, true]) for (const dirty of [false, true]) {
    const r = X.G2_undo({ tool: t, pushed, dirty }); for (const k of ['history', 'index', 'files', 'team']) assert.ok(r[k] && !/undefined/.test(r[k]), `${t} ${k}`);
  }
  assert.ok(X.G2_undo({ tool: 'git revert HEAD', pushed: true, dirty: true }).refused);
  assert.ok(X.G2_undo({ tool: 'git reset --hard HEAD~1', dirty: true }).lost);
  assert.ok(!X.G2_undo({ tool: 'git reset --soft HEAD~1', dirty: true }).lost);
  assert.match(X.G2_undo({ tool: 'git commit --amend', pushed: true }).team, /force/);
});

test('object ids match real git 2.56: blob, tree, commit, size', () => {
  assert.equal(X.GS_blobSha('hello\n'), 'ce013625030ba8dba906f756967f9e9ca394464a');
  assert.equal(X.GS_blobSha(''), 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
  const { $ } = sh('git init', 'echo hello > a.txt', 'git add a.txt');
  assert.equal($('git commit -m first').out, '[main (root-commit) 919d54b] first\n 1 file changed, 1 insertion(+)\n create mode 100644 a.txt');
  assert.equal($('git cat-file -p HEAD').out.split('\n')[0], 'tree 2e81171448eb9f2ee3821e3d447aa6b2fe3ddba1');
  assert.equal($('git cat-file -s HEAD').out, '148');
  assert.equal($('git cat-file -t HEAD').out, 'commit');
  assert.equal($('git cat-file -p HEAD^{tree}').out, '100644 blob ce013625030ba8dba906f756967f9e9ca394464a\ta.txt');
});

test('merge lab matches real git: fast-forward text, conflict, merge commit id and graph', () => {
  const { s, outs } = term('git-merge', 'git merge fix-typo', 'git merge discount', 'echo "export const DISCOUNT = 10;" > price.js', 'echo "export const TAX = 0.2;" >> price.js', 'git add price.js', 'git commit --no-edit', 'git log --oneline --graph --all');
  assert.equal(outs[0].out, 'Updating cf78fe0..5eef147\nFast-forward\n README.md | 2 +-\n 1 file changed, 1 insertion(+), 1 deletion(-)');
  assert.equal(outs[1].err, 'Auto-merging price.js\nCONFLICT (content): Merge conflict in price.js\nAutomatic merge failed; fix conflicts and then commit the result.');
  assert.equal(outs[5].out, '[main 5affda1] Merge branch \'discount\'');
  assert.equal(undecorate(outs[6].out), "*   5affda1 Merge branch 'discount'\n|\\  \n| * 2325329 Give 10% off\n* | 5eef147 Fix README typo\n* | cf78fe0 Set launch discount\n|/  \n* d68dad6 Add prices");
  assert.match(X.GS_shell(s, 'git cat-file -p HEAD'), /\n\nMerge branch 'discount'\n\n# Conflicts:\n#\tprice\.js$/);
});

test('bisect lab matches real git: midpoints, estimates, first bad commit, log, reset', () => {
  const { outs, s } = term('git-bisect', 'git bisect start', 'git bisect bad', 'git bisect good v1.0', 'git bisect good', 'git bisect bad', 'git bisect bad', 'git bisect log', 'git bisect reset');
  assert.equal(outs[0].out, 'status: waiting for both \'good\' and \'bad\' commits');
  assert.equal(outs[1].out, 'status: waiting for \'good\' commit(s), \'bad\' commit known');
  assert.equal(outs[2].out, 'Bisecting: 3 revisions left to test after this (roughly 2 steps)\n[070cc1f2030b8fbafc3ec93d264892c0328a628d] Style buttons');
  assert.equal(outs[3].out, 'Bisecting: 1 revision left to test after this (roughly 1 step)\n[b49dc01daa2d225fde48128b0011e00e4e7a1508] Add search');
  assert.equal(outs[4].out, 'Bisecting: 0 revisions left to test after this (roughly 0 steps)\n[1cefdc32dc0e80ca854284a50f2a23b1ec61e11a] Refactor price helpers');
  assert.equal(outs[5].out, "1cefdc32dc0e80ca854284a50f2a23b1ec61e11a is the first 'bad' commit\ncommit 1cefdc32dc0e80ca854284a50f2a23b1ec61e11a\nAuthor: You <you@example.com>\nDate:   Sat Dec 6 05:46:40 2025 +0000\n\n    Refactor price helpers\n\n price.js | 2 +-\n 1 file changed, 1 insertion(+), 1 deletion(-)");
  assert.equal(outs[6].out.split('\n').length, 14); assert.match(outs[6].out, /^git bisect start\n# status: waiting for both/); assert.match(outs[6].out, /\n# first 'bad' commit: \[1cefdc3\w+\] Refactor price helpers$/);
  assert.equal(outs[7].out, 'Previous HEAD position was 1cefdc3 Refactor price helpers\nSwitched to branch \'main\'');
  assert.equal(s.g.head, 'main'); assert.equal(s.g.detached, null);
  const auto = term('git-bisect', 'git bisect start', 'git bisect bad', 'git bisect good v1.0', 'git bisect run npm test');
  assert.match(auto.last.out, /^running 'npm' 'test'\n/); assert.match(auto.last.out, /bisect found first 'bad' commit$/); assert.equal(auto.s.bisectFound, auto.s.bug);
});

test('remotes: fetch first, stale lease, divergent pull, pull --rebase, push -u, and the lease trap after fetch', () => {
  let t = term('git-remotes', 'git status', 'git push');
  assert.match(t.outs[0].out, /ahead of 'origin\/main' by 1 commit/, 'status is stale before a fetch');
  assert.match(t.last.err, /^To github\.com:acme\/shop\.git\n ! \[rejected\] {8}main -> main \(fetch first\)\nerror: failed to push some refs/); assert.equal(t.s.exit, 1);
  t = term('git-remotes', 'git push --force-with-lease');
  assert.match(t.last.err, /\(stale info\)/); assert.equal(t.s.g.remote.refs['refs/heads/main'], t.s.mate, 'stale lease must not overwrite');
  t = term('git-remotes', 'git pull');
  assert.match(t.last.err, /fatal: Need to specify how to reconcile divergent branches\.$/); assert.equal(t.s.exit, 128);
  t = term('git-remotes', 'git fetch', 'git push --force-with-lease');
  assert.ok(!t.last.err, 'after a fetch the lease passes'); assert.deepEqual([...t.s.overwrote], ['Add footer'], 'and Sam\'s commit is overwritten');
  t = term('git-remotes', 'git switch -c search', 'git push');
  assert.match(t.last.err, /^fatal: The current branch search has no upstream branch\./); assert.equal(t.s.exit, 128);
  t = term('git-remotes', 'git pull --rebase', 'git push', 'git status');
  assert.match(t.outs[0].out, /^From github\.com:acme\/shop\n {3}\w{7}\.\.\w{7} {2}main {7}-> origin\/main\nSuccessfully rebased and updated refs\/heads\/main\.$/); assert.match(t.last.out, /up to date with 'origin\/main'/);
});

test('simulator edge cases: unknown commands and flags, missing values, nothing to abort, exit codes', () => {
  const { $ } = sh();
  let r = $('git status'); assert.equal(r.out, 'fatal: not a git repository (or any of the parent directories): .git'); assert.equal(r.code, 128);
  $('git init'); assert.equal($('git init').out, 'Reinitialized existing Git repository in /Users/you/shop/.git/');
  r = $('git comit -m x'); assert.match(r.out, /^git: 'comit' is not a git command\. See 'git --help'\./); assert.equal(r.code, 1);
  r = $('git commit --frobnicate'); assert.match(r.out, /^error: unknown option `frobnicate'/); assert.equal(r.code, 129);
  r = $('git commit -m'); assert.match(r.out, /^error: switch `m' requires a value/); assert.equal(r.code, 129);
  assert.equal($('echo $?').out, '129');
  r = $('git merge --abort'); assert.equal(r.out, 'fatal: There is no merge to abort (MERGE_HEAD missing).'); assert.equal(r.code, 128);
  r = $('git rebase --abort'); assert.equal(r.out, 'fatal: no rebase in progress'); assert.equal(r.code, 128);
  r = $('git hash-object nope.txt'); assert.match(r.out, /^fatal: could not open 'nope\.txt' for reading/); assert.equal(r.code, 128);
  r = $('git cat-file -e deadbeef'); assert.equal(r.out, 'fatal: Not a valid object name deadbeef'); assert.equal(r.code, 128, 'a name that does not resolve is fatal');
  r = $('git cat-file -e ' + '0'.repeat(40)); assert.equal(r.out, ''); assert.equal(r.code, 1, 'a well-formed id that is missing: silent exit 1');
  r = $('git comit'); assert.match(r.out, /The most similar command is\n\tcommit$/);
  r = $('git cat-file ce01362'); assert.match(r.out, /^fatal: only two arguments allowed in <type> <object> mode, not 1\n\nusage: git cat-file/); assert.equal(r.code, 129);
  r = $('git bisect bad'); assert.match(r.out, /You need to start by "git bisect start"/);
  r = $('svn status'); assert.match(r.out, /command not found: svn/); assert.equal(r.code, 127);
  assert.equal($('echo hi > .git/HEAD').code, 1, 'writing into .git by hand is refused');
});

test('simulator edge cases: dirty trees, branches, detached HEAD, stash, ignore rules, reflog', () => {
  const { s, $ } = sh('git init', 'echo a > a.txt', 'git add a.txt', 'git commit -m one', 'git switch -c b', 'echo b > a.txt', 'git commit -am two', 'git switch main');
  $('echo dirty > a.txt'); let r = $('git switch b'); assert.ok(r.err, 'switch refuses to overwrite local changes'); assert.match(r.out, /would be overwritten by checkout/);
  $('git restore a.txt'); assert.equal($('git status').out, 'On branch main\nnothing to commit, working tree clean');
  r = $('git branch -d b'); assert.ok(r.err, 'unmerged branch is not deleted with -d'); assert.match(r.out, /not fully merged/);
  assert.match($('git branch -D b').out, /^Deleted branch b \(was \w{7}\)\.$/);
  assert.equal($('git stash').out, 'No local changes to save');
  r = $('git stash pop'); assert.equal(r.out, 'No stash entries found.'); assert.equal(r.code, 128);
  $('echo x > new.txt'); $('echo more >> a.txt'); $('git stash'); assert.equal(s.g.work['new.txt'], 'x\n', 'untracked files are not stashed'); assert.equal(s.g.work['a.txt'], 'a\n');
  $('git stash pop'); assert.equal(s.g.work['a.txt'], 'a\nmore\n'); assert.equal(s.g.stash.length, 0);
  $('git commit -am three'); $('git switch --detach HEAD~1'); $('git commit --allow-empty -m lost');
  r = $('git switch main'); assert.match(r.out, /Warning: you are leaving 1 commit behind/); assert.match(r.out, /git branch <new-branch-name> \w{7}/);
  assert.match($('git reflog -n 2').out, /^\w{7} \(HEAD -> main\) HEAD@\{0\}: checkout: moving from \w{7} to main\n\w{7} HEAD@\{1\}: commit: lost$/);
  $('git branch keep HEAD@{1}'); assert.equal(s.g.objs[s.g.refs['refs/heads/keep']].msg.split('\n')[0], 'lost');
  $('echo "*.log" > .gitignore'); $('echo x > app.log');
  assert.equal($('git check-ignore -v app.log').out, '.gitignore:1:*.log\tapp.log');
  r = $('git check-ignore a.txt'); assert.equal(r.out, ''); assert.equal(r.code, 1);
  assert.doesNotMatch($('git status -s').out, /app\.log/);
  assert.equal($('git rm --cached a.txt').out, "rm 'a.txt'"); assert.equal(s.g.work['a.txt'], 'a\nmore\n', 'rm --cached keeps the file');
  assert.match($('git status -s').out, /^D {2}a\.txt$/m);
});

test('combined short flags, aliases with extra arguments, and unknown aliases', () => {
  const { $ } = sh('git init', 'echo a > a.txt', 'git add a.txt', 'git commit -m one');
  $('echo b > a.txt'); assert.match($('git commit -am two').out, /^\[main \w{7}\] two/);
  $('git config --global alias.lg "log --oneline --graph --all"');
  assert.equal($('git lg -n 1').out.split('\n').length, 1);
  assert.match($('git config --global --list').out, /^alias\.lg=log --oneline --graph --all$/m);
  assert.match($('git lgg').out, /'lgg' is not a git command/);
});

/* ---------- regressions: expected strings were checked against real git 2.56 (same identity and clock) ---------- */
// main: one, main2. feat forked at one and has feat1.
const forked = () => sh('git init', 'echo a > a.txt', 'git add a.txt', 'git commit -m one', 'git switch -c feat', 'echo f > f.txt', 'git add f.txt', 'git commit -m feat1', 'git switch main', 'echo m > m.txt', 'git add m.txt', 'git commit -m main2');

test('git rebase <upstream> <branch> checks the branch out and replays it; --onto and bad names behave', () => {
  let { s, $ } = forked();
  assert.equal($('git rebase main feat').out, 'Successfully rebased and updated refs/heads/feat.');
  assert.equal(s.g.head, 'feat', 'the branch argument is checked out');
  assert.equal(undecorate($('git log --oneline').out).split('\n').length, 3);
  assert.match($('git reflog -n 3').out, /rebase \(finish\): returning to refs\/heads\/feat\n.*rebase \(pick\): feat1\n.*rebase \(start\): checkout main$/);
  assert.equal($('git rebase main feat').out, 'Current branch feat is up to date.');
  ({ s, $ } = forked());
  let r = $('git rebase main nope'); assert.equal(r.out, "fatal: no such branch/commit 'nope'"); assert.equal(r.code, 128);
  r = $('git rebase nope feat'); assert.equal(r.out, "fatal: invalid upstream 'nope'"); assert.equal(r.code, 128);
  $('git switch -c topic feat'); $('echo t > t.txt'); $('git add t.txt'); $('git commit -m topic1'); $('git switch main');
  assert.equal($('git rebase --onto main feat topic').out, 'Successfully rebased and updated refs/heads/topic.');
  assert.equal(undecorate($('git log --oneline').out).replace(/^\w+ /gm, ''), 'topic1\nmain2\none', 'topic lost feat1 and sits on main2');
});

test('git reflog show <branch> is that branch\'s own log, prefixed <branch>@{n}', () => {
  const { $ } = forked();
  assert.equal($('git reflog show main').out, 'b5d9e19 (HEAD -> main) main@{0}: commit: main2\n560afb6 main@{1}: commit (initial): one');
  assert.match($('git reflog feat').out, /^\w{7} \(feat\) feat@\{0\}: commit: feat1\n560afb6 feat@\{1\}: branch: Created from HEAD$/);
  assert.equal($('git reflog HEAD -n 1').out, 'b5d9e19 (HEAD -> main) HEAD@{0}: commit: main2');
  assert.equal($('git reflog refs/heads/main -n 1').out, 'b5d9e19 (HEAD -> main) refs/heads/main@{0}: commit: main2');
  const r = $('git reflog nope'); assert.match(r.out, /^fatal: ambiguous argument 'nope'/); assert.equal(r.code, 128);
  assert.equal($('git rev-parse main@{1}').out, '560afb6cb2d565c51d202c621d4cfa29b4d20c3d', 'main@{n} resolves through the branch log');
  assert.equal($('git reflog --date=iso -n 1').out, 'b5d9e19 (HEAD -> main) HEAD@{2025-12-06 05:46:40 +0000}: commit: main2');
  $('git switch feat'); $('git rebase main');
  assert.match($('git reflog feat -n 1').out, /feat@\{0\}: rebase \(finish\): refs\/heads\/feat onto [0-9a-f]{40}$/);
  $('git branch -m feat feat2'); assert.match($('git reflog feat2 -n 1').out, /feat2@\{0\}: Branch: renamed refs\/heads\/feat to refs\/heads\/feat2$/);
});

test('git hash-object works outside a repository (-w needs one), with -t, --stdin and a pipe', () => {
  const { s, $ } = sh('echo hello > h.txt'), H = 'ce013625030ba8dba906f756967f9e9ca394464a';
  assert.equal($('git hash-object h.txt').out, H); assert.equal(s.exit, 0);
  assert.equal($('git hash-object h.txt h.txt').out, H + '\n' + H);
  assert.equal($('echo hello | git hash-object --stdin').out, H);
  assert.equal($('git hash-object --stdin < h.txt').out, H);
  assert.equal($('git hash-object -t blob h.txt').out, H);
  let r = $('git hash-object -w h.txt'); assert.equal(r.out, 'fatal: not a git repository (or any of the parent directories): .git'); assert.equal(r.code, 128);
  r = $('git hash-object nope.txt'); assert.match(r.out, /^fatal: could not open 'nope\.txt' for reading/); assert.equal(r.code, 128);
  r = $('git hash-object -t foo h.txt'); assert.equal(r.out, 'fatal: invalid object type "foo"'); assert.equal(r.code, 128);
  assert.equal($('git hash-object').out, ''); assert.equal(s.exit, 0);
  assert.equal($('git status').code, 128, 'other commands still need a repository');
  $('git init'); assert.equal($('git hash-object -w h.txt').out, H); assert.ok(s.g.objs[H], '-w stored the blob');
});

test('git config --local reads only the repository file; outside a repository --local is an error', () => {
  const { s, $ } = sh();
  assert.equal($('git config --global user.name Ada').code, 0, '--global needs no repository');
  let r = $('git config --local --list'); assert.equal(r.out, 'fatal: --local can only be used inside a git repository'); assert.equal(r.code, 128);
  r = $('git config user.name x'); assert.equal(r.out, 'fatal: not in a git directory'); assert.equal(r.code, 128);
  assert.equal($('git config user.name').out, 'Ada', 'reading falls back to the global file');
  $('git init');
  r = $('git config --local user.name'); assert.equal(r.out, ''); assert.equal(r.code, 1, 'the global value must not leak into --local');
  assert.doesNotMatch($('git config --local --list').out, /user\.name/);
  assert.match($('git config --local --list').out, /^core\.repositoryformatversion=0\ncore\.filemode=true\ncore\.bare=false\ncore\.logallrefupdates=true/);
  assert.equal($('git config --global --list').out, 'user.name=Ada');
  $('git config user.name Bob');
  assert.equal($('git config --local user.name').out, 'Bob'); assert.equal($('git config --global user.name').out, 'Ada'); assert.equal($('git config user.name').out, 'Bob', 'local wins');
  assert.match($('git config --list').out, /^user\.name=Ada\n[\s\S]*\nuser\.name=Bob$/, 'merged list: global first, local last');
  assert.equal($('git config --list --show-origin').out.split('\n').pop(), 'file:.git/config\tuser.name=Bob');
  assert.equal($('git config --unset user.name').code, 0); assert.equal($('git config user.name').out, 'Ada', 'unsetting the local value uncovers the global one');
  assert.equal($('git config --unset user.name').code, 5);
  r = $('git config --global --local user.name x'); assert.equal(r.out, 'error: only one config file at a time'); assert.equal(r.code, 129);
  r = $('git config nope'); assert.equal(r.out, 'error: key does not contain a section: nope'); assert.equal(r.code, 1);
  assert.equal($('git config get --global user.name').out, 'Ada'); $('git config set --local a.b c'); assert.equal($('git config --local a.b').out, 'c');
  assert.ok(!('user.name' in s.g.config), 'the global value is not mirrored into the repo config');
});

test('git stash pop with a conflict leaves markers, keeps the entry, stages the clean files and exits 1', () => {
  const { s, $ } = sh('git init', 'echo one > f.txt', 'echo two >> f.txt', 'echo three >> f.txt', 'echo x > g.txt', 'git add .', 'git commit -m base', 'echo one > f.txt', 'echo TWO-stash >> f.txt', 'echo three >> f.txt', 'echo gg >> g.txt', 'git stash', 'echo one > f.txt', 'echo TWO-head >> f.txt', 'echo three >> f.txt', 'git commit -am head');
  const r = $('git stash pop');
  assert.equal(r.out, 'Auto-merging f.txt\nCONFLICT (content): Merge conflict in f.txt\nOn branch main\nChanges to be committed:\n  (use "git restore --staged <file>..." to unstage)\n\tmodified:   g.txt\n\nUnmerged paths:\n  (use "git restore --staged <file>..." to unstage)\n  (use "git add <file>..." to mark resolution)\n\tboth modified:   f.txt\n\nThe stash entry is kept in case you need it again.');
  assert.equal(r.code, 1);
  assert.equal($('cat f.txt').out, 'one\n<<<<<<< Updated upstream\nTWO-head\n=======\nTWO-stash\n>>>>>>> Stashed changes\nthree');
  assert.match($('git stash list').out, /^stash@\{0\}: WIP on main: \w{7} base$/, 'the entry survives a conflicted pop');
  assert.equal($('git stash apply').out, 'error: could not write index\nf.txt: needs merge'); assert.equal(s.exit, 128);
  assert.match($('git commit -m x').out, /^error: Committing is not possible because you have unmerged files\.[\s\S]*\nU\tf\.txt$/);
  $('echo resolved > f.txt'); $('git add f.txt');
  assert.match($('git stash drop').out, /^Dropped refs\/stash@\{0\} \(\w{40}\)$/);
  assert.equal($('git stash pop').out, 'No stash entries found.'); assert.equal($('git stash pop stash@{4}').out, 'error: stash@{4} is not a valid reference');
  // a pop that merges cleanly into a file HEAD changed elsewhere
  const t = sh('git init', 'echo one > f.txt', 'echo two >> f.txt', 'echo three >> f.txt', 'git add .', 'git commit -m base', 'echo ONE > f.txt', 'echo two >> f.txt', 'echo three >> f.txt', 'git stash', 'echo one > f.txt', 'echo two >> f.txt', 'echo THREE >> f.txt', 'git commit -am head');
  const c = t.$('git stash pop'); assert.equal(c.code, 0);
  assert.match(c.out, /^Auto-merging f\.txt\nOn branch main\nChanges not staged for commit:[\s\S]*Dropped refs\/stash@\{0\} \(\w{40}\)$/);
  assert.equal(t.$('cat f.txt').out, 'ONE\ntwo\nTHREE');
});

test('the added options and commands behave like git: log/diff/status formats, rm safety, reset --keep, merge --squash, push --delete', () => {
  const { s, $ } = sh('git init', 'echo a > a.txt', 'git add a.txt', 'git commit -m one', 'echo b > b.txt', 'git add b.txt', 'git commit -m two', 'echo c > a.txt');
  assert.equal($('git log --format=%h:%s').out, 'ecb40d7:two\n560afb6:one');
  assert.equal($('git log --oneline -- b.txt').out, 'ecb40d7 (HEAD -> main) two');
  assert.equal($('git log --name-only --oneline').out, 'ecb40d7 (HEAD -> main) two\nb.txt\n560afb6 one\na.txt');
  assert.equal($('git diff --name-only').out, 'a.txt');
  assert.equal($('git status -b --porcelain').out, '## main\n M a.txt');
  assert.equal($('git ls-files').out, 'a.txt\nb.txt');
  assert.equal($('git ls-tree HEAD').out, '100644 blob 78981922613b2afb6025042ff6bd878ac1994e85\ta.txt\n100644 blob 61780798228d17af2d34fce4cfbdf35556832472\tb.txt');
  assert.equal($('git merge-base HEAD HEAD~1').out, '560afb6cb2d565c51d202c621d4cfa29b4d20c3d');
  assert.equal($('git show-ref').out, 'ecb40d7cf8989b4fdcedf96a33470b731f474d1a refs/heads/main');
  assert.equal($('git symbolic-ref HEAD').out, 'refs/heads/main');
  assert.equal($('git describe --always').out, 'ecb40d7');
  assert.equal($('git shortlog -sn').out, '     2\tYou');
  let r = $('git rm a.txt'); assert.equal(r.out, 'error: the following file has local modifications:\n    a.txt\n(use --cached to keep the file, or -f to force removal)'); assert.equal(r.code, 1);
  assert.equal($('git rm -f a.txt').out, "rm 'a.txt'");
  assert.equal($('git tag -a v1 -m x').out, ''); assert.equal($('git tag -n').out, 'v1              x');
  assert.equal($('git remote add origin /srv/x').out, ''); assert.equal($('git remote get-url origin').out, '/srv/x');
  assert.equal($('git reset --keep HEAD~1').out, ''); assert.equal(s.g.refs['refs/heads/main'].slice(0, 7), '560afb6');
  assert.equal($('git write-tree').out.length, 40); assert.equal($('git fsck').out, '');
  // squash merge: no commit, no merge parent, changes staged
  const m = sh('git init', 'echo a > a.txt', 'git add a.txt', 'git commit -m one', 'git switch -c feat', 'echo f > f.txt', 'git add f.txt', 'git commit -m feat1', 'git switch main');
  r = m.$('git merge --squash feat'); assert.match(r.out, /Squash commit -- not updating HEAD/); assert.equal(r.code, 0);
  assert.match(m.$('git status -s').out, /^A {2}f\.txt$/m); assert.equal(m.s.g.refs['refs/heads/main'].slice(0, 7), '560afb6');
  r = m.$('git push --delete origin x'); assert.equal(r.code, 128);
});
