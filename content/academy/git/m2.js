// Module 2: combining and undoing work. Merge (fast-forward, three-way, conflicts); rebase; amend, reset and revert.
// Every top-level name starts with G2_. Reuses G1_cmds, G1_run, G1_ran, G1_saw and G1_hist from m1.js.

/* ---------- Lesson 4: merge ---------- */
const G2_PRICE = 'export const DISCOUNT = 0;\nexport const TAX = 0.2;\n';
function G2_mergeLab() {
  const s = { files: {}, exit: 0, g: null, log: [] }, w = t => { s.g.work['price.js'] = t; };
  GS_setup(s, ['git init', 'echo "# Shpo" > README.md']); w(G2_PRICE);
  GS_setup(s, ['git add README.md price.js', 'git commit -m "Add prices"', 'git switch -c discount']);
  w('export const DISCOUNT = 10;\nexport const TAX = 0.2;\n'); GS_setup(s, ['git commit -am "Give 10% off"', 'git switch main']);
  w('export const DISCOUNT = 5;\nexport const TAX = 0.2;\n'); GS_setup(s, ['git commit -am "Set launch discount"', 'git switch -c fix-typo', 'echo "# Shop" > README.md', 'git commit -am "Fix README typo"', 'git switch main']);
  s.log = []; s.ffTip = s.g.refs['refs/heads/fix-typo']; return s;
}
const G2_merge = {
  id: 'git-merge', title: 'Merging: fast-forward, three-way and conflicts', mins: 12,
  goal: 'predict whether a merge fast-forwards or makes a merge commit, read a conflict, and resolve it.',
  cards: [
    { t: 'read', h: 'Two people changed the same line. Who wins?',
      body: 'You set the launch discount to 5% on main. A teammate set it to 10% on a branch. You run `git merge discount` and Git stops with "CONFLICT (content)".\n\nGit refuses to guess. A merge compares **three** snapshots: yours, theirs and their [[merge base]] (the newest commit both branches share). For each region of each file:\n\n- changed on one side only → take that side;\n- changed on both sides the same way → take it;\n- changed on both sides differently → [[merge conflict]]. You decide.\n\nIf your branch has not moved since the other one branched off, there is nothing to combine. Git does a [[fast-forward]]: it slides your branch pointer forward and makes no new commit.',
      points: ['Fast-forward: no new commit, history stays a line', '[[three-way merge|Three-way merge]]: a new [[merge commit]] with two parents', 'Conflict markers: <<<<<<< ours, ======= , >>>>>>> theirs', 'Resolve = edit the file, `git add` it, then `git commit`'],
      analogy: 'Two editors mark up copies of the same draft. A good editor compares both against the original: where only one changed something, take it. Where both rewrote the same sentence, ask the author.' },
    { t: 'viz', h: 'One fast-forward, one real merge', body: 'main is at C. fix-typo is one commit ahead of C. discount branched from A and changed the same line as C.',
      nodes: {
        a: { x: 90, y: 180, label: 'A', w: 80, sub: 'Add prices', kind: 'b' },
        c: { x: 270, y: 180, label: 'C', w: 80, sub: '5% off', kind: 'b' },
        t: { x: 440, y: 180, label: 'T', w: 80, sub: 'typo fix', kind: 'b' },
        d: { x: 270, y: 300, label: 'D', w: 80, sub: '10% off', kind: 'b' },
        m: { x: 640, y: 180, label: 'M', w: 90, sub: '2 parents', kind: 'c', state: 'off' },
        main: { x: 270, y: 70, label: 'main', w: 100, shape: 'pill', kind: 'a', state: 'active' }
      },
      edges: [['a', 'c'], ['c', 't'], ['a', 'd'], ['t', 'm', { dash: true }], ['d', 'm', { dash: true }], ['main', 'c']],
      steps: [
        { cap: '`git merge fix-typo`: main (C) is an ancestor of T. Nothing to combine, so Git moves main to T and prints "Fast-forward".', do: [['set', 'main', { x: 440 }], ['set', 't', { state: 'ok' }], ['note', 'main', 'Fast-forward']] },
        { cap: '`git merge discount`: main has moved since discount branched. Git finds the [[merge base]]: A, the newest commit reachable from both.', do: [['set', 'a', { state: 'active' }], ['note', 'a', 'merge base']] },
        { cap: 'It compares A→T (ours) and A→D (theirs). README changed only on ours: taken. Line 1 of price.js changed on both sides, differently.', do: [['set', 't', { state: 'ok' }], ['set', 'd', { state: 'warn' }], ['set', 'c', { state: 'warn' }]] },
        { cap: 'Git writes both versions into price.js between conflict markers, marks the path "both modified" and stops. No commit yet. `git merge --abort` would put everything back.', do: [['set', 'm', { state: 'warn', sub: 'CONFLICT' }]] },
        { cap: 'You edit price.js to the value you want, run `git add price.js` (marks it resolved) and `git commit`. Git makes M with two parents: T and D.', do: [['set', 'm', { state: 'ok', sub: '2 parents' }], ['send', 't', 'm', 'parent 1'], ['send', 'd', 'm', 'parent 2'], ['set', 'main', { x: 640 }]] }
      ],
      predict: { at: 2, q: 'Only your side changed README. Only line 1 of price.js changed on both sides. What does Git do with README?', options: ['Takes your version automatically', 'Marks it as a conflict too', 'Keeps the merge-base version', 'Asks you to choose'], answer: 0, why: 'A region changed on one side only is not a conflict: the three-way rule takes the side that changed. Only line 1 of price.js needs you.' } },
    { t: 'quiz', q: 'main has not moved since you created the branch login. You run git merge login on main. What happens?',
      options: ['main moves forward to login\'s tip; no new commit', 'Git makes a merge commit with two parents', 'Git rebases login onto main', 'Git refuses because the branches are identical'], answer: 0,
      why: 'If the current branch is an ancestor of the other, merging is just a fast-forward. Use `--no-ff` if you want a merge commit anyway, for example to keep a feature\'s commits grouped.',
      whyNot: { 1: 'That needs both branches to have new commits (or --no-ff).', 2: 'Merge never rewrites commits; that is rebase.', 3: 'They are not identical: login has commits main lacks.' } },
    { t: 'cmds', list: ['git merge', 'git merge-base', 'git checkout', 'git status', 'git diff', 'git log', 'git add', 'git commit', 'echo', 'cat'] },
    { t: 'play', kind: 'terminal', h: 'Try it: one fast-forward, one conflict',
      body: 'On main in `~/shop`. Branch fix-typo fixes the README title. Branch discount set DISCOUNT to 10 while main set it to 5. Merge both. The team agreed on 10.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop (main). Branches: discount, fix-typo. Try git log --oneline --graph --all.',
      init: G2_mergeLab,
      cmds: G1_cmds(),
      try: ['git log --oneline --graph --all', 'git merge fix-typo', 'git merge discount', 'git status', 'cat price.js', 'git diff', 'git merge --abort', 'echo "export const DISCOUNT = 10;" > price.js', 'echo "export const TAX = 0.2;" >> price.js', 'git add price.js', 'git commit --no-edit'],
      view: s => G1_hist(s.g, { vars: s.g.op && s.g.op.kind === 'merge' ? { merging: Object.keys(s.g.conflicts).length ? 'CONFLICT' : 'resolved' } : {} }),
      goals: [
        { text: 'Fast-forward main to fix-typo (no merge commit)', check: s => GS_isAnc(s.g, s.ffTip, GS_head(s.g)) && G1_saw(s, /^Fast-forward$/m), solve: ['git merge fix-typo'] },
        { text: 'Merge discount, hit the conflict, and read it with git status and cat price.js', check: s => G1_saw(s, /CONFLICT \(content\)/) && G1_ran(s, /^git status/) && G1_ran(s, /^cat price\.js/), solve: ['git merge discount', 'git status', 'cat price.js'] },
        { text: 'Resolve to DISCOUNT = 10 and finish the merge commit', check: s => { const g = s.g, H = GS_head(g), t = GS_text(g, GS_tree(g, H)['price.js']) || ''; return g.objs[H].parents.length === 2 && /DISCOUNT = 10;/.test(t) && !/[<>=]{7}/.test(t) && !g.op; }, solve: ['echo "export const DISCOUNT = 10;" > price.js', 'echo "export const TAX = 0.2;" >> price.js', 'git add price.js', 'git commit --no-edit'] }
      ],
      hints: ['main is behind fix-typo with no commits of its own, so git merge fix-typo just moves the pointer.', 'git merge discount stops with CONFLICT. git status lists "both modified"; cat shows the markers.', 'Rewrite price.js without markers (two echo lines), git add price.js, then git commit --no-edit keeps Git\'s merge message.'],
      done: 'One merge was just a pointer move; the other needed three snapshots and your decision. The merge commit has two parents, which is how Git remembers both lines of work.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** resolving a conflict by picking one whole side without reading the other (`git checkout --theirs .`), or committing a file that still has `<<<<<<<` markers in it.\n\n**Best practice:** read both sides. The `=======` line splits "ours" (the branch you are on) from "theirs" (the branch you are merging in). Keep what each side meant, run the tests, then `git add` and `git commit`. Search for leftover markers before you commit: `git diff --check` flags them.',
      points: ['Merge often: small conflicts are easy, big ones are not', '`git log --merge` shows the commits that touched the conflicted files', 'A merge never changes existing commits: it is always safe on shared branches', '`--ff-only` refuses to merge unless it can fast-forward'] },
    { t: 'read', h: 'See the base of a conflict',
      body: 'To see the base too, set `git config --global merge.conflictStyle zdiff3`. Each conflict then shows ours, the original, and theirs, which often makes the right answer obvious. If you lose your way, `git merge --abort` puts you back where you started.' },
    { t: 'quiz', kind: 'order', q: 'Order the steps to finish a merge that stopped with a conflict.',
      items: ['Run git status to see which files conflict', 'Edit each file and remove the conflict markers', 'Run the tests', 'git add the resolved files', 'git commit to create the merge commit'],
      why: 'Status tells you where; editing decides what; tests check it; add marks the file resolved; commit records the merge with both parents.' },
    { t: 'recap', points: ['[[fast-forward|Fast-forward]] when your branch is an ancestor: no new commit.', 'Otherwise a [[three-way merge]] against the [[merge base]] makes a [[merge commit]].', 'Same region changed on both sides → [[merge conflict]] markers.', 'Fix, `git add`, `git commit`; or `git merge --abort`.'],
      cheat: [['git merge <branch>', 'merge into the current branch'], ['git merge --no-ff <branch>', 'always make a merge commit'], ['git merge --abort', 'give up and go back'], ['git diff --check', 'find leftover markers'], ['git config --global merge.conflictStyle zdiff3', 'show the base in conflicts']] }
  ]
};

/* ---------- Lesson 5: rebase ---------- */
function G2_rebaseLab() {
  const s = { files: {}, exit: 0, g: null, log: [] };
  GS_setup(s, ['git init', 'echo "<h1>Shop</h1>" > index.html', 'git add index.html', 'git commit -m "Add shop page"', 'git switch -c search', 'echo "box" > search.js', 'git add search.js', 'git commit -m "Add search box"', 'echo "by name" >> search.js', 'git commit -am "Search by name"', 'git switch main', 'echo "<footer>" > footer.html', 'git add footer.html', 'git commit -m "Add footer"']);
  s.log = []; s.oldTip = s.g.refs['refs/heads/search']; s.rebased = 0; s.refloged = false; return s;
}
const G2_rebase = {
  id: 'git-rebase', title: 'Rebase: replay your commits on a new base', mins: 12,
  goal: 'rebase a feature branch onto main, see why every commit gets a new id, and fast-forward main onto it.',
  cards: [
    { t: 'read', h: 'A history that reads like a story',
      body: 'Your search branch started from main last week. Since then main got a footer. You could merge main in, but then the branch history fills with "Merge branch \'main\' into search" commits.\n\n[[rebase|Rebase]] does something else: it takes the commits that are on your branch but not on main, and **replays** them one by one on top of main\'s tip. Same changes, same messages, but each replayed commit has a new parent, so it is a new [[commit]] with a new id. The old commits are not changed (objects never change); your branch ref just moves to the new copies.\n\nThe result is a straight line, as if you had started the work today.',
      points: ['`git rebase main` (on your branch) = replay my commits onto main', 'Conflicts stop each replayed commit: fix, `git add`, `git rebase --continue`', '`git rebase --abort` returns to where you started', 'New ids mean: never rebase commits other people already have'],
      analogy: 'Moving a stack of sticky notes from an old page to the newest page of a notebook. The notes say the same thing, but they are new notes in a new place.' },
    { t: 'viz', h: 'What git rebase main does', body: 'search has commits S1 and S2 on top of A. main got F since then.',
      nodes: {
        a: { x: 90, y: 200, label: 'A', w: 80, kind: 'b' },
        f: { x: 260, y: 200, label: 'F', w: 80, sub: 'footer', kind: 'b' },
        s1: { x: 260, y: 310, label: 'S1', w: 80, kind: 'b' },
        s2: { x: 430, y: 310, label: 'S2', w: 80, kind: 'b' },
        n1: { x: 430, y: 200, label: 'S1\'', w: 80, sub: 'new id', kind: 'c', state: 'off' },
        n2: { x: 600, y: 200, label: 'S2\'', w: 80, sub: 'new id', kind: 'c', state: 'off' },
        sr: { x: 600, y: 310, label: 'search', w: 110, shape: 'pill', kind: 'a', state: 'active' },
        mn: { x: 260, y: 80, label: 'main', w: 100, shape: 'pill', kind: 'a' }
      },
      edges: [['a', 'f'], ['a', 's1'], ['s1', 's2'], ['f', 'n1', { dash: true }], ['n1', 'n2', { dash: true }], ['mn', 'f'], ['sr', 's2']],
      steps: [
        { cap: 'Git finds the commits on search that are not on main: S1 and S2 (everything after the [[merge base]] A).', do: [['set', 's1', { state: 'warn' }], ['set', 's2', { state: 'warn' }]] },
        { cap: 'It checks out main\'s tip F (detached, for the duration) and applies S1\'s change there. That makes S1\' with parent F. New parent, new id.', do: [['set', 'n1', { state: 'ok' }], ['send', 's1', 'n1', 'replay']] },
        { cap: 'Then S2 on top of S1\'. If a change no longer applies cleanly, the rebase stops here with a conflict, one commit at a time.', do: [['set', 'n2', { state: 'ok' }], ['send', 's2', 'n2', 'replay']] },
        { cap: 'Last, the ref search moves to S2\'. S1 and S2 still exist, unreferenced; the [[reflog]] and ORIG_HEAD still point at the old tip.', do: [['set', 'sr', { y: 200, x: 720 }], ['set', 's1', { state: 'off' }], ['set', 's2', { state: 'off' }], ['note', 'sr', 'moved']] },
        { cap: 'main is now an ancestor of search, so `git switch main` and `git merge search` is a [[fast-forward]]: a straight history.', do: [['set', 'mn', { x: 600, y: 80 }], ['note', 'mn', 'Fast-forward']] }
      ],
      predict: { at: 1, q: 'S1 is replayed on top of F with the same change and message. Does it keep its id?', options: ['No: the parent is part of the commit, so the id changes', 'Yes: same change and same message', 'Only if there was no conflict', 'Only the short id changes'], answer: 0, why: 'A commit\'s id hashes its tree, its parents, author, dates and message. A new parent alone is enough for a new id.' } },
    { t: 'quiz', q: 'You rebased a branch that a teammate had already pulled. What happens when they pull again?',
      options: ['Their copy still has the old commits, so the same work appears twice or conflicts', 'Nothing: rebase updates their copy too', 'Git refuses the rebase', 'Their old commits are deleted'], answer: 0,
      why: 'Rebase made new commits. Your teammate still has the originals. Pulling now merges two versions of the same changes. That is the golden rule: rebase only commits that nobody else has.',
      whyNot: { 1: 'Nothing changes in other clones until they fetch, and then they see a rewritten branch.', 2: 'Git lets you rebase anything locally; pushing it then needs a force push.', 3: 'Their objects stay in their repository.' } },
    { t: 'cmds', list: ['git rebase', 'git switch', 'git log', 'git reflog', 'git merge', 'git status'] },
    { t: 'play', kind: 'terminal', h: 'Try it: rebase search onto main',
      body: 'In `~/shop`, branch search has two commits. main gained a footer since then. Make search start from today\'s main, then bring it into main as a straight line.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop (main). Try git log --oneline --graph --all first.',
      init: G2_rebaseLab,
      cmds: G1_cmds(),
      try: ['git log --oneline --graph --all', 'git switch search', 'git rebase main', 'git reflog', 'git switch main', 'git merge search', 'git rebase --abort'],
      view: s => G1_hist(s.g, { lost: true }),
      goals: [
        { text: 'Switch to search and rebase it onto main', check: s => { const g = s.g, sr = g.refs['refs/heads/search']; return s.rebased > 0 && GS_isAnc(g, g.refs['refs/heads/main'], sr); }, solve: ['git switch search', 'git rebase main'] },
        { text: 'Show with git reflog that the rebased commits have new ids', check: s => s.refloged && s.rebased > 0 && s.g.refs['refs/heads/search'] !== s.oldTip, solve: ['git reflog'] },
        { text: 'Fast-forward main onto search, so history is one straight line', check: s => { const g = s.g, m = g.refs['refs/heads/main']; return m === g.refs['refs/heads/search'] && [...GS_anc(g, m)].every(c => g.objs[c].parents.length < 2) && GS_isAnc(g, s.oldTip, m) === false; }, solve: ['git switch main', 'git merge search'] }
      ],
      hints: ['git switch search, then git rebase main. Watch the old commits go grey in the graph.', 'git reflog lists "rebase (pick)" entries: the new ids differ from the old ones.', 'On main, git merge search can fast-forward now, because main is an ancestor of search.'],
      done: 'Same changes, new commits, straight history. And the old commits are still there in the reflog if you need them.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** rebasing a shared branch (main, or a branch a teammate works on), then `git push --force`. Everyone else\'s copy now disagrees with the server.\n\n**Best practice:** rebase only your own unpublished work, or a branch only you push to, and then push with `--force-with-lease` (lesson 7). Merge for shared branches.',
      points: ['Merge = true history; rebase = clean history. Teams pick one style', '`git pull --rebase` rebases your local commits onto the remote ones', '`git rebase --onto <new> <old>` moves a branch that grew from another branch', 'Turn on `git config --global rerere.enabled true` to reuse conflict fixes'] },
    { t: 'read', h: 'Tidy your commits: interactive rebase',
      body: 'To tidy your own commits before review, use [[interactive rebase]]: `git rebase -i HEAD~3` opens an editor listing them as `pick` lines. Change `pick` to `reword` (new message), `squash` or `fixup` (fold into the one above), `edit` (stop to change it) or `drop`, and reorder lines to reorder commits. `git commit --fixup <id>` plus `git rebase -i --autosquash` does the folding for you. (The editor step is not in this lab.)' },
    { t: 'quiz', kind: 'multi', q: 'Which statements about git rebase main are true? (choose all that apply)',
      options: ['Each replayed commit gets a new id', 'The original commits stay in the object database for a while', 'It changes commits on main', 'A conflict stops it at one commit', 'It creates a merge commit'], answer: [0, 1, 3],
      whyNot: { 2: 'main is only read: rebase moves your branch, not main.', 4: 'Rebase never makes merge commits; the result is linear.' },
      why: 'Rebase writes new commits on top of main and moves your branch. main is untouched, there is no merge commit, and old commits remain reachable from the reflog until they expire.' },
    { t: 'recap', points: ['[[rebase|Rebase]] replays your commits on a new base: new parents, new ids.', 'Old commits stay reachable through the [[reflog]] and ORIG_HEAD for a while.', 'After a rebase, merging back is a [[fast-forward]].', 'Never rebase commits other people already have.'],
      cheat: [['git rebase main', 'replay this branch onto main'], ['git rebase --continue', 'after fixing a conflict and git add'], ['git rebase --abort', 'go back to before the rebase'], ['git rebase -i HEAD~3', 'reorder, squash, reword the last 3'], ['git commit --fixup <id>', 'a commit to fold in with --autosquash']] }
  ]
};

/* ---------- Lesson 6: undo (controls) ---------- */
const G2_TOOLS = ['git reset --soft HEAD~1', 'git reset HEAD~1', 'git reset --hard HEAD~1', 'git commit --amend', 'git revert HEAD'];
// What each undo does to the bad commit B, the index, the files, and to teammates who already pulled B.
function G2_undo(v) {
  const t = v.tool, r = { tool: t, history: '', index: '', files: '', team: '', lost: false, rewrite: t !== 'git revert HEAD' };
  if (t === 'git commit --amend') Object.assign(r, { history: 'B replaced by B\' (new id), with the staged fix', index: 'goes into B\'', files: 'unchanged' });
  if (t === 'git reset --soft HEAD~1') Object.assign(r, { history: 'main back to A; B unreferenced', index: 'B\'s changes staged', files: 'unchanged' });
  if (t === 'git reset HEAD~1') Object.assign(r, { history: 'main back to A; B unreferenced', index: 'reset to A', files: 'B\'s changes kept, unstaged' });
  if (t === 'git reset --hard HEAD~1') Object.assign(r, { history: 'main back to A; B unreferenced', index: 'reset to A', files: v.dirty ? 'reset to A: your uncommitted edits are destroyed' : 'reset to A', lost: v.dirty });
  if (t === 'git revert HEAD') Object.assign(r, { history: 'new commit R undoes B; A, B, R all kept', index: 'clean', files: 'B\'s change removed', rewrite: false });
  r.team = !v.pushed ? 'nobody has B yet: any option is fine' : r.rewrite ? 'they still have B: you would need push --force, and their clones break' : 'safe: R is a normal commit they pull';
  if (v.dirty && t === 'git revert HEAD') Object.assign(r, { history: 'refused: revert needs a clean working tree', index: '–', files: 'your edits kept', team: 'commit or stash your edits first', refused: true });
  return r;
}
const G2_undoL = {
  id: 'git-undo', title: 'Undo: amend, reset and revert', mins: 10,
  goal: 'pick the right undo for the situation: amend, reset --soft, --mixed or --hard, or revert, and know which ones are safe after a push.',
  cards: [
    { t: 'read', h: 'Five ways to undo, and one of them destroys work',
      body: 'You just committed "Add debug logging" (call it B) on main. It should not be there. Git has several undo tools, and they do very different things:\n\n- `git commit --amend` replaces the last commit with a new one ([[amend]]).\n- [[reset|git reset]] moves the current branch back. `--soft` keeps B\'s changes staged; the default (`--mixed`) keeps them in your files, unstaged; `--hard` makes your files match the target too.\n- [[revert|git revert]] adds a new commit that does the opposite of B. Nothing is rewritten.\n\nTwo questions pick the tool: **has anyone else got this commit?** and **do I want to keep the changes?**',
      points: ['Not pushed: amend or reset are fine', 'Pushed: revert, so other clones stay valid', '`--hard` overwrites uncommitted edits, and those were never stored, so they cannot be recovered', 'A reset commit is recoverable from the [[reflog]] for a while'],
      analogy: 'Reset is tearing the last page out of your private notebook. Revert is writing "ignore the previous entry" in a shared ledger, because others already copied that page.' },
    { t: 'viz', h: 'Reset modes, one by one', body: 'main is at B, whose parent is A. Watch the branch, the index and the files.',
      nodes: {
        a: { x: 140, y: 120, label: 'A', w: 90, kind: 'b' },
        b: { x: 330, y: 120, label: 'B', w: 120, sub: 'debug logging', kind: 'b', state: 'warn' },
        r: { x: 520, y: 120, label: 'R', w: 90, sub: 'Revert "…"', kind: 'c', state: 'off' },
        mn: { x: 330, y: 30, label: 'main', w: 100, shape: 'pill', kind: 'a', state: 'active' },
        ix: { x: 230, y: 270, label: 'Index', w: 160, sub: '= B', kind: 'a' },
        wt: { x: 470, y: 270, label: 'Files', w: 160, sub: '= B + your edits', kind: 'n' }
      },
      edges: [['a', 'b'], ['b', 'r', { dash: true }], ['mn', 'b']],
      steps: [
        { cap: '`git reset --soft HEAD~1`: only the branch moves, to A. Index and files still hold B\'s changes, so they show as staged. Commit again to redo it.', do: [['set', 'mn', { x: 140 }], ['set', 'b', { state: 'off' }], ['set', 'ix', { sub: '= B (staged vs A)', state: 'active' }]] },
        { cap: '`git reset HEAD~1` (mixed, the default): the branch moves and the index is reset to A. B\'s changes are now unstaged edits in your files.', do: [['set', 'ix', { sub: '= A', state: 'ok' }], ['set', 'wt', { sub: '= B + edits (unstaged)', state: 'warn' }]] },
        { cap: '`git reset --hard HEAD~1`: branch, index **and** files are set to A. Uncommitted edits are overwritten. B itself is still in the [[reflog]].', do: [['set', 'wt', { sub: '= A (edits gone)', state: 'bad' }]] },
        { cap: '`git revert HEAD` instead: nothing moves backwards. A new commit R applies the reverse of B. History is A, B, R, and teammates can pull it.', do: [['set', 'mn', { x: 520 }], ['set', 'b', { state: 'warn' }], ['set', 'r', { state: 'ok' }], ['set', 'ix', { sub: '= R', state: 'ok' }], ['set', 'wt', { sub: '= R', state: 'ok' }]] }
      ],
      predict: { at: 2, q: 'You have unsaved edits in pay.js that were never committed or staged. You run git reset --hard HEAD~1. Can the reflog bring pay.js back?', options: ['No: the edits were never stored as objects', 'Yes: git reflog has everything', 'Yes, with git stash pop', 'Only if you pushed'], answer: 0, why: 'The reflog records commits HEAD pointed to. Edits that were never added or committed have no object, so --hard destroys them for good.' } },
    { t: 'quiz', q: 'You pushed a commit that broke checkout. Teammates have pulled it. What should you do?',
      options: ['git revert <commit> and push', 'git reset --hard HEAD~1 and git push --force', 'git commit --amend and push', 'Delete the branch on the remote'], answer: 0,
      why: 'Revert adds a normal commit that undoes the change, so everyone can pull it. Rewriting a shared branch makes every clone disagree with the server.',
      whyNot: { 1: 'That rewrites shared history: teammates\' clones still contain the commit and will bring it back.', 2: 'Amend also makes a new commit id and needs a force push.', 3: 'That destroys everyone\'s shared branch.' } },
    { t: 'cmds', list: ['git commit', 'git reset', 'git revert', 'git restore'] },
    { t: 'play', kind: 'controls', h: 'Try it: pick the undo',
      body: 'B ("Add debug logging") is the last commit on main. Choose a tool and the situation, then press Run and read what happens to the history, the index, your files and your team.',
      size: [800, 260],
      init: () => ({ v: { tool: G2_TOOLS[0], pushed: false, dirty: false }, last: null, softOk: false, lost: false, safePush: false }),
      controls: [
        { id: 'tool', type: 'select', label: 'Undo with', options: G2_TOOLS },
        { id: 'pushed', type: 'toggle', label: 'B is already pushed and pulled by teammates' },
        { id: 'dirty', type: 'toggle', label: 'I have uncommitted edits in pay.js' },
        { id: 'run', type: 'button', label: 'Run', run(s, io) {
          const r = G2_undo(s.v); s.last = r;
          if (r.tool === 'git reset --soft HEAD~1' && !s.v.pushed) s.softOk = true;
          if (r.lost) s.lost = true;
          if (s.v.pushed && r.tool === 'git revert HEAD' && !r.refused) s.safePush = true;
          io.send('b', 'mn', r.refused ? 'refused' : 'run', r.lost || (s.v.pushed && r.rewrite) ? 'bad' : 'ok');
        } }
      ],
      update(s) { s.last = null; },
      readout: s => s.last ? [['History', s.last.history], ['Index', s.last.index], ['Files', s.last.files], ['Teammates', s.last.team]] : [['Press Run', 'to apply the undo']],
      view: s => {
        const r = s.last, t = s.v.tool, rev = r && t === 'git revert HEAD' && !r.refused, back = r && /reset/.test(t), am = r && /amend/.test(t);
        return {
          nodes: {
            a: { x: 110, y: 110, label: 'A', w: 80, kind: 'b', state: back ? 'active' : undefined },
            b: { x: 270, y: 110, label: am ? 'B\'' : 'B', w: 80, sub: 'debug log', kind: 'b', state: back ? 'off' : rev ? undefined : 'active' },
            r: { x: 430, y: 110, label: 'R', w: 80, sub: 'revert', kind: 'c', state: rev ? 'active' : 'off' },
            mn: { x: back ? 110 : rev ? 430 : 270, y: 30, label: 'main', w: 90, shape: 'pill', kind: 'a' },
            om: { x: 270, y: 200, label: 'origin/main', w: 130, sub: s.v.pushed ? 'has B' : 'at A', shape: 'pill', kind: 'n', state: s.v.pushed ? (r && r.rewrite ? 'bad' : 'ok') : 'off' },
            ix: { x: 620, y: 70, label: 'Index', w: 150, sub: r ? G1_cut(r.index, 20) : '= B', kind: 'a' },
            wt: { x: 620, y: 170, label: 'Files', w: 150, sub: s.v.dirty ? (r && r.lost ? 'edits destroyed' : 'B + pay.js edits') : '= B', kind: 'n', state: r && r.lost ? 'bad' : s.v.dirty ? 'warn' : 'ok' }
          },
          edges: [['a', 'b'], ['b', 'r', { dash: !rev }]]
        };
      },
      goals: [
        { text: 'Not pushed yet: undo B but keep its changes staged, ready to recommit', check: s => s.softOk, solve: ['run'] },
        { text: 'Break it: with uncommitted edits, run reset --hard and lose them', check: s => s.lost, solve: [{ dirty: true, tool: 'git reset --hard HEAD~1' }, 'run'] },
        { text: 'B is pushed and pulled: undo it without rewriting shared history', check: s => s.safePush, solve: [{ dirty: false, pushed: true, tool: 'git revert HEAD' }, 'run'] }
      ],
      hints: ['The default choice, reset --soft HEAD~1, moves only the branch. Press Run.', 'Turn on "uncommitted edits", choose reset --hard, Run, and read the Files line.', 'Turn the edits off (revert needs a clean tree), turn on "already pushed", choose git revert HEAD.'],
      done: 'Not shared: reset or amend. Shared: revert. And --hard is the only one that can destroy work you can never get back.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** reaching for `git reset --hard` as a general "make it go away" button, or rewriting a pushed commit and force-pushing over teammates.\n\n**Best practice:** say what you want to keep, then pick:\n\n- typo in the last message, or a forgotten file, not pushed → `git add` it, `git commit --amend` (add `--no-edit` to keep the message);\n- last commit was premature → `git reset --soft HEAD~1`;\n- throw away the commit **and** you have no other edits → `git reset --hard HEAD~1` (check `git status` first, or `git stash` your edits);\n- anything already pushed → `git revert <id>`. To revert a merge commit, add `-m 1` to say which parent is the mainline.',
      points: ['`git reset --keep` is a safer --hard: it refuses if it would overwrite local edits', '`git revert --no-commit A..C` reverts a range as one commit', 'ORIG_HEAD holds where HEAD was before a reset, merge or rebase', 'Lost a commit? Lesson 9: the reflog'] },
    { t: 'read', h: 'Undo one file, not the whole commit',
      body: 'For a single file, `git restore --source=HEAD~1 pay.js` brings back an old version without moving any branch.' },
    { t: 'quiz', kind: 'fill', q: 'Complete the command that undoes the last commit but keeps its changes staged.', pre: 'git reset ', post: ' HEAD~1', answer: ['--soft'], placeholder: 'mode',
      why: '`--soft` moves only the branch. `--mixed` (the default) also resets the index, and `--hard` also resets your files.' },
    { t: 'recap', points: ['[[amend|Amend]] and [[reset]] rewrite history: fine before you push.', '`--soft` keeps changes staged, `--mixed` unstaged, `--hard` discards them.', '[[revert|Revert]] adds an undo commit: the safe choice after a push.', '`--hard` destroys uncommitted edits for good.'],
      cheat: [['git commit --amend --no-edit', 'add staged changes to the last commit'], ['git reset --soft HEAD~1', 'uncommit, keep staged'], ['git reset HEAD~1', 'uncommit, keep as edits'], ['git reset --hard HEAD~1', 'uncommit and discard (careful)'], ['git revert <id>', 'undo a pushed commit'], ['git restore --source=<rev> <file>', 'bring back one old file']] }
  ]
};

const G2 = { title: 'Combining and undoing', desc: 'Stage 2. Fast-forward and three-way merges with conflicts; rebasing onto a new base; amend, reset and revert.', lessons: [G2_merge, G2_rebase, G2_undoL] };
