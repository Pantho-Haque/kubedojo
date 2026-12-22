// Module 4: recovering and running a repository. The reflog; bisect; config, aliases, .gitignore and hooks.
// Every top-level name starts with G4_. Reuses G1_ helpers and the GS_ simulator.

/* ---------- Lesson 9: the reflog ---------- */
function G4_reflogLab() {
  const s = { files: {}, exit: 0, g: null, log: [] };
  GS_setup(s, ['git init', 'echo "# Shop" > README.md', 'git add README.md', 'git commit -m "Add README"', 'echo "total" > cart.js', 'git add cart.js', 'git commit -m "Add cart"', 'echo "SAVE10" > coupons.js', 'git add coupons.js', 'git commit -m "Add coupons"', 'echo "cards" > gift.js', 'git add gift.js', 'git commit -m "Add gift cards"']);
  s.oldTip = s.g.refs['refs/heads/main'];
  GS_setup(s, ['git reset --hard HEAD~2']);
  Object.assign(s, { log: [], refloged: false }); return s;
}
const G4_reflog = {
  id: 'git-reflog', title: 'The reflog: get back "lost" commits', mins: 10,
  goal: 'use the reflog to find commits that no branch points to any more, and bring them back after a bad reset, rebase or deleted branch.',
  cards: [
    { t: 'read', h: 'You ran reset --hard on the wrong branch',
      body: 'Two days of commits, gone from `git log`. Relax: they are almost certainly still there.\n\nGit almost never deletes [[object|objects]] straight away. A reset only moved a pointer, so the commits became un[[reachable]] from any branch. And every time HEAD or a branch moves (commit, reset, rebase, merge, switch), Git writes a line to the [[reflog]] in `.git/logs/`. That is your local undo history:\n\n`git reflog` lists where HEAD has been, newest first, as `HEAD@{0}`, `HEAD@{1}` and so on. Find the line before the accident and give that commit a name.\n\n[[garbage collection]] removes unreachable commits only after their reflog entries expire (30 days by default). The reflog is local.',
      points: ['`HEAD@{1}` = where HEAD was one move ago', '`git branch rescue <id>` names a commit so it is kept', '`git reflog show main` = the history of one branch', 'Uncommitted edits are not in the reflog: commit early'],
      analogy: 'The reflog is the browser history of your repository: even if you closed the tab, you can find the page you were on.' },
    { t: 'viz', h: 'Reset --hard, then recover', body: 'main had D on top of C, B, A. You ran git reset --hard HEAD~2.',
      nodes: {
        a: { x: 90, y: 160, label: 'A', w: 80, kind: 'b' },
        b: { x: 250, y: 160, label: 'B', w: 80, kind: 'b' },
        c: { x: 410, y: 160, label: 'C', w: 80, sub: 'coupons', kind: 'b' },
        d: { x: 570, y: 160, label: 'D', w: 80, sub: 'gift cards', kind: 'b' },
        mn: { x: 570, y: 60, label: 'main', w: 100, shape: 'pill', kind: 'a', state: 'active' },
        rf: { x: 330, y: 290, label: 'reflog', w: 260, sub: 'HEAD@{0} B · HEAD@{1} D', kind: 'n', state: 'off' },
        rs: { x: 700, y: 260, label: 'rescue', w: 110, shape: 'pill', kind: 'c', state: 'off' }
      },
      edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['mn', 'd']],
      steps: [
        { cap: '`git reset --hard HEAD~2` moves main from D to B. C and D are not deleted; nothing points to them, so `git log` no longer shows them.', do: [['set', 'mn', { x: 250 }], ['set', 'c', { state: 'off' }], ['set', 'd', { state: 'off' }]] },
        { cap: 'The [[reflog]] recorded both moves. `git reflog` shows `HEAD@{0}: reset: moving to HEAD~2` and below it `HEAD@{1}: commit: Add gift cards` with D\'s id.', do: [['set', 'rf', { state: 'ok' }], ['note', 'rf', 'D is HEAD@{1}']] },
        { cap: '`git branch rescue HEAD@{1}` creates a ref at D. C and D are reachable again, and safe from garbage collection.', do: [['set', 'rs', { state: 'ok' }], ['send', 'rs', 'd', 'points to', 'ok'], ['set', 'c', { state: 'ok' }], ['set', 'd', { state: 'ok' }]] },
        { cap: 'To undo the reset itself: `git reset --hard rescue` (or `git reset --hard HEAD@{1}`) puts main back on D, files and all.', do: [['set', 'mn', { x: 570 }], ['note', 'mn', 'back on D']] }
      ],
      predict: { at: 1, q: 'After the reset, which entry holds D, the commit you lost?', options: ['HEAD@{1}', 'HEAD@{0}', 'HEAD@{2}', 'None: reset clears the reflog'], answer: 0, why: 'HEAD@{0} is the current position (B, after the reset). One move back, HEAD@{1}, is where HEAD was just before: D.' } },
    { t: 'quiz', q: 'Which of these can the reflog NOT bring back?',
      options: ['Edits you never added or committed, wiped by reset --hard', 'A commit you amended', 'A branch you deleted with git branch -D', 'Commits replaced by a rebase'], answer: 0,
      why: 'The reflog records commit ids. Uncommitted, unstaged edits never became objects, so there is nothing to point at.',
      whyNot: { 1: 'The old commit is in the reflog as the entry before "commit (amend)".', 2: 'The branch\'s own log is deleted with it, but HEAD\'s reflog still has its commits if you were ever on them.', 3: 'The pre-rebase tip is in the reflog and in ORIG_HEAD.' } },
    { t: 'cmds', list: ['git reflog', 'git log', 'git branch', 'git reset', 'git fsck', 'git gc', 'git status', 'ls'] },
    { t: 'play', kind: 'terminal', h: 'Try it: undo a bad reset',
      body: 'Someone (you) just ran `git reset --hard HEAD~2` on main in `~/shop`. "Add coupons" and "Add gift cards" are gone from the log. Get them back.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop (main). Two commits just vanished. Try git log --oneline.',
      init: G4_reflogLab,
      cmds: G1_cmds(),
      try: ['git log --oneline', 'ls', 'git reflog', 'git branch rescue HEAD@{1}', 'git log --oneline --graph --all', 'git reset --hard rescue', 'git branch -d rescue'],
      view: s => G1_hist(s.g, { lost: true }),
      goals: [
        { text: 'See the commits missing from git log, then find them in git reflog', check: s => G1_ran(s, /^git log/) && s.refloged, solve: ['git log --oneline', 'git reflog'] },
        { text: 'Give the lost tip a name: a branch called rescue', check: s => s.g.refs['refs/heads/rescue'] === s.oldTip, solve: ['git branch rescue HEAD@{1}'] },
        { text: 'Put main back on "Add gift cards", files included', check: s => { const g = s.g; return g.refs['refs/heads/main'] === s.oldTip && !g.detached && g.head === 'main' && g.work['gift.js'] !== undefined; }, solve: ['git reset --hard rescue'] }
      ],
      hints: ['git log --oneline shows only two commits. git reflog shows every move, including "reset: moving to HEAD~2".', 'The line just before the reset is HEAD@{1}. git branch rescue HEAD@{1}.', 'git reset --hard rescue moves main and your files back. ls should show gift.js again.'],
      done: 'Nothing was lost: a reset only moves pointers, and the reflog remembers every place they have been.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** panicking after a bad reset or rebase and running more destructive commands (another reset, `git gc --prune=now`, re-cloning and deleting the old folder). The re-clone has no reflog: it only knows what was pushed.\n\n**Best practice:** stop, run `git reflog`, find the line before the accident, and `git branch rescue <id>` before doing anything else. Then decide calmly. Right after a reset, merge or rebase, `ORIG_HEAD` also points at the old position: `git reset --hard ORIG_HEAD`.\n\nFor commits no ref or reflog knows (for example a dropped stash), `git fsck --lost-found` lists dangling commits. And commit often: committed work is recoverable, uncommitted work is not.',
      points: ['`git reflog --date=relative` shows when each move happened', '`HEAD@{2.hours.ago}` and `main@{yesterday}` also work', 'Reflog expiry: gc.reflogExpire (90 days), gc.reflogExpireUnreachable (30 days)', 'Lost on the server? Ask whoever pushed: their reflog has it'] },
    { t: 'quiz', kind: 'fill', q: 'Complete the command that creates a branch called rescue at the position HEAD had one move ago.', pre: 'git branch rescue ', answer: ['HEAD@{1}'], placeholder: 'revision', exact: false,
      why: '`HEAD@{n}` reads the reflog: n moves ago. `HEAD~1` would be the first parent of the current commit, which is a different thing.' },
    { t: 'recap', points: ['A reset, rebase or amend only moves refs; old commits stay for a while.', 'The [[reflog]] lists every position of HEAD: `HEAD@{n}`.', 'Name what you find with `git branch`, then fix calmly.', 'Uncommitted edits are never in the reflog.'],
      cheat: [['git reflog', 'where HEAD has been'], ['git branch rescue HEAD@{1}', 'name a lost commit'], ['git reset --hard ORIG_HEAD', 'undo the last reset, merge or rebase'], ['git reflog show <branch>', 'one branch\'s history'], ['git fsck --lost-found', 'find dangling commits']] }
  ]
};

/* ---------- Lesson 10: bisect ---------- */
GS_TESTS.price = g => /p \* 1\.2;/.test(g.work['price.js'] || '')
  ? { code: 0, out: '> shop@1.0.0 test\n> node --test\n\n✔ total adds 20% VAT\n✔ 12 tests passed' }
  : { code: 1, out: '> shop@1.0.0 test\n> node --test\n\n✖ total adds 20% VAT\n  expected 12, got 120\n✖ 1 failed, 11 passed' };
function G4_bisectLab() {
  const s = { files: {}, exit: 0, g: null, log: [], test: 'price' };
  GS_setup(s, ['git init', 'echo "export const total = p => p * 1.2;" > price.js', 'git add price.js', 'git commit -m "Add price"', 'git tag v1.0',
    'echo "<main>" > cart.html', 'git add cart.html', 'git commit -m "Add cart page"', 'echo "<footer>" > footer.html', 'git add footer.html', 'git commit -m "Add footer"',
    'echo "button {}" > style.css', 'git add style.css', 'git commit -m "Style buttons"', 'echo "export const total = p => p * 12;" > price.js', 'git commit -am "Refactor price helpers"']);
  s.bug = s.g.refs['refs/heads/main'];
  GS_setup(s, ['echo "find" > search.js', 'git add search.js', 'git commit -m "Add search"', 'echo "SAVE10" > coupon.js', 'git add coupon.js', 'git commit -m "Add coupons"', 'echo "# Shop" > README.md', 'git add README.md', 'git commit -m "Add README"']);
  Object.assign(s, { log: [], tested: 0, bisectFound: null, bisectRan: false }); return s;
}
const G4_bisect = {
  id: 'git-bisect', title: 'Bisect: find the commit that broke it', mins: 11,
  goal: 'run a binary search through history with git bisect, by hand and automatically with git bisect run, and finish cleanly with git bisect reset.',
  cards: [
    { t: 'read', h: 'It worked in v1.0. 200 commits later it doesn\'t.',
      body: 'Totals are ten times too high. Release v1.0 was fine. Reading 200 diffs would take a day.\n\n[[bisect|git bisect]] turns this into a binary search. You give it one bad commit (usually HEAD) and one good one (v1.0). It checks out a commit halfway between them and asks: good or bad? Each answer halves the range, so 200 commits take about 8 steps, 1,000 take about 10.\n\nIf you can write a command that exits 0 for good and 1–127 for bad (except 125, which means "skip this one"), `git bisect run <cmd>` does all the steps for you. Exit 125 is for commits that cannot be tested, such as ones that do not build.',
      points: ['`git bisect start`, `git bisect bad`, `git bisect good <rev>`', 'Each step: test, then `good`, `bad` or `skip`', '`git bisect run npm test` automates it', '`git bisect reset` returns to where you started'],
      analogy: 'Guessing a number between 1 and 1,000 with "higher or lower" hints. Ten guesses are always enough.' },
    { t: 'viz', h: 'Seven commits, three tests', body: 'v1.0 is good, HEAD is bad. The bug came in at commit 4 ("Refactor price helpers").',
      nodes: {
        g0: { x: 60, y: 170, label: 'v1.0', w: 70, kind: 'b', state: 'ok' },
        c1: { x: 150, y: 170, label: '1', w: 60, kind: 'b' },
        c2: { x: 240, y: 170, label: '2', w: 60, kind: 'b' },
        c3: { x: 330, y: 170, label: '3', w: 60, kind: 'b' },
        c4: { x: 420, y: 170, label: '4', w: 60, kind: 'b' },
        c5: { x: 510, y: 170, label: '5', w: 60, kind: 'b' },
        c6: { x: 600, y: 170, label: '6', w: 60, kind: 'b' },
        c7: { x: 700, y: 170, label: 'HEAD', w: 80, kind: 'b', state: 'bad' },
        rng: { x: 380, y: 300, label: 'Suspects', w: 180, sub: '7 commits', shape: 'pill', kind: 'n' }
      },
      edges: [['g0', 'c1'], ['c1', 'c2'], ['c2', 'c3'], ['c3', 'c4'], ['c4', 'c5'], ['c5', 'c6'], ['c6', 'c7']],
      steps: [
        { cap: 'After start, bad (HEAD) and good v1.0, Git checks out commit 3 of the 7 suspects: "Bisecting: 3 revisions left to test after this (roughly 2 steps)".', do: [['set', 'c3', { state: 'active' }], ['note', 'c3', 'test me']] },
        { cap: 'Tests pass on 3: `git bisect good`. Everything up to 3 is now known good. The suspects are 4–6 and HEAD.', do: [['set', 'c1', { state: 'ok' }], ['set', 'c2', { state: 'ok' }], ['set', 'c3', { state: 'ok' }], ['set', 'rng', { sub: '4 commits' }]] },
        { cap: 'Git checks out 5. Tests fail: `git bisect bad`. Now 5, 6 and HEAD are bad, and only 4 and 5 remain between good and bad.', do: [['set', 'c5', { state: 'bad' }], ['set', 'c6', { state: 'bad' }], ['set', 'rng', { sub: '2 commits' }]] },
        { cap: 'Git checks out 4. It fails: `git bisect bad`. Its parent 3 is good, so 4 is it: "<id> is the first bad commit", with the author, message and changed files.', do: [['set', 'c4', { state: 'bad' }], ['note', 'c4', 'first bad commit'], ['set', 'rng', { sub: 'found: 4' }]] },
        { cap: '`git bisect reset` puts HEAD back on the branch you started from. During the search you were in [[detached HEAD]].', do: [['set', 'c7', { state: 'active' }]] }
      ],
      predict: { at: 1, q: 'Commit 3 passes. You run git bisect good. What does Git know now?', options: ['Commits 1–3 are good; the bug is in 4..HEAD', 'Only commit 3 is good', 'The bug is in commits 1–3', 'Nothing until you test every commit'], answer: 0, why: 'If 3 is good, its ancestors are assumed good too. That is what halves the range each time.' } },
    { t: 'quiz', q: 'Your test script cannot even build commit 6 (an unrelated build break). What should git bisect run see from it?',
      options: ['Exit code 125, so Git skips that commit', 'Exit code 1, so it is marked bad', 'Exit code 0, so it is marked good', 'Exit code 128, to stop the bisect'], answer: 0,
      why: '125 means "cannot test this one, skip it". Marking it bad or good would send the search the wrong way.',
      whyNot: { 1: 'It would blame a commit for a different problem, and the result would be wrong.', 2: 'That hides the bug if it is in that range.', 3: 'Codes above 127 abort the whole bisect run.' } },
    { t: 'cmds', list: ['git bisect', 'npm test', 'git tag', 'git describe', 'git log', 'git status', 'cat'] },
    { t: 'play', kind: 'terminal', h: 'Try it: find the commit that broke totals',
      body: '`npm test` fails on main: totals are 10× too high. Tag v1.0 passed. There are 7 commits since. Find the culprit, by hand or with `git bisect run`.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop (main). npm test fails. Try git log --oneline.',
      init: G4_bisectLab,
      cmds: G1_cmds([{ re: /^npm\s+test\s*$/, help: 'npm test', desc: 'run the test suite', run: G1_run }]),
      try: ['npm test', 'git log --oneline', 'git bisect start', 'git bisect bad', 'git bisect good v1.0', 'cat price.js', 'git bisect good', 'git bisect bad', 'git bisect run npm test', 'git bisect log', 'git bisect reset'],
      view: s => G1_hist(s.g, { max: 8, vars: s.g.bisect ? { bisect: s.bisectFound ? 'found ' + GS_short(s.bisectFound) : 'searching' } : {} }),
      goals: [
        { text: 'Start a bisect: HEAD is bad, v1.0 is good', check: s => !!s.g.bisect && G1_saw(s, /^Bisecting: /m), solve: ['git bisect start', 'git bisect bad', 'git bisect good v1.0'] },
        { text: 'Find the first bad commit (tip: git bisect run npm test)', check: s => s.bisectFound === s.bug, solve: ['git bisect run npm test'] },
        { text: 'End the bisect and return to main', check: s => !!s.bisectFound && !s.g.bisect && !s.g.detached && s.g.head === 'main', solve: ['git bisect reset'] }
      ],
      hints: ['Three commands: git bisect start, git bisect bad, git bisect good v1.0.', 'Either test each checkout (npm test, then git bisect good or bad) or let git bisect run npm test do it.', 'git bisect reset puts HEAD back on main.'],
      done: 'Seven suspects, three tests. With git bisect run, finding a bug in 1,000 commits is about ten test runs and no reading.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** marking a commit "bad" because of an unrelated failure, or forgetting `git bisect reset` and then committing on a [[detached HEAD]].\n\n**Best practice:** test exactly one symptom. Write a tiny script that checks only that (for example `node -e "…" || exit 1`), and return 125 when the commit does not build. Then `git bisect run ./check.sh`. Bisect works best when every commit builds and passes tests, which is one more reason for small, complete commits.',
      points: ['`git bisect skip` when you cannot test a commit by hand', '`git bisect visualize` shows the remaining suspects', 'Merges are fine: bisect walks the whole graph', 'About log2(N) steps: 1,000 commits ≈ 10 tests'] },
    { t: 'read', h: 'Finishing, replaying and renaming terms',
      body: 'When you are done, `git bisect reset`. `git bisect log` prints what you did, and `git bisect replay` can redo it after a mistake. If "good" and "bad" feel backwards (you are hunting for when something was **fixed**), use `git bisect start --term-old=broken --term-new=fixed`.' },
    { t: 'quiz', kind: 'order', q: 'Order a bisect session.',
      items: ['git bisect start', 'git bisect bad', 'git bisect good v1.0', 'git bisect run npm test', 'Read "… is the first bad commit"', 'git bisect reset'],
      why: 'Start, give one bad and one good, let run do the search, read the answer, then reset to leave detached HEAD.' },
    { t: 'recap', points: ['[[bisect|Bisect]] is a binary search through history: about log2(N) tests.', 'Mark with `good`, `bad` or `skip`; or automate with `git bisect run`.', 'Exit 0 = good, 1–127 = bad, 125 = skip.', 'Always finish with `git bisect reset`.'],
      cheat: [['git bisect start', 'begin a search'], ['git bisect bad / good <rev>', 'mark the ends'], ['git bisect run <cmd>', 'automate: exit code decides'], ['git bisect skip', 'cannot test this one'], ['git bisect reset', 'go back to your branch']] }
  ]
};

/* ---------- Lesson 11: config, aliases, ignore, hooks ---------- */
function G4_configLab() {
  const s = { files: {}, exit: 0, g: null, log: [] };
  GS_setup(s, ['git init', 'echo "# Shop" > README.md', 'echo "API_TOKEN=dev-only-123" > .env', 'git add README.md .env', 'git commit -m "Initial commit"', 'echo "GET / 200" > app.log']);
  Object.assign(s, { log: [], checkedIgnore: false }); return s;
}
const G4_config = {
  id: 'git-config', title: 'Config, aliases, .gitignore and hooks', mins: 11,
  goal: 'set up Git the way you work: config levels and aliases, ignore files correctly (and untrack ones that slipped in), and know what hooks can enforce.',
  cards: [
    { t: 'read', h: 'Your .env is in the repository',
      body: 'You added `.env` to `.gitignore`, but `git status` still lists changes to it. That is because [[gitignore|.gitignore]] only affects [[untracked]] files. Once a file is in the [[index]], Git tracks it no matter what the ignore file says.\n\nThe toolbox:\n\n- **config** has three levels: `--system` (the machine), `--global` (you, in `~/.gitconfig`) and `--local` (this repo, `.git/config`). The most specific wins.\n- an [[alias]] turns `git lg` into `git log --oneline --graph --all`.\n- `.gitignore` patterns: `*.log`, `build/`, `!keep.log` (re-include), `/todo.txt` (only at the root).\n- [[hook|Hooks]] are scripts Git runs at moments like pre-commit; a non-zero exit stops the action.',
      points: ['`git config --global user.name "…"` once per machine', '`git check-ignore -v <file>` says which rule ignores it', '`git rm --cached <file>` untracks but keeps the file on disk', 'A secret that was committed is leaked: rotate it'],
      analogy: 'Config is your desk setup, aliases are speed-dial buttons, .gitignore is the "do not file" list, and hooks are the checklist taped to the outbox.' },
    { t: 'viz', h: 'How Git decides a file is ignored', body: '.gitignore contains `*.log` and `.env`. Three files: app.log (new), notes.md (new) and .env (already committed).',
      nodes: {
        f1: { x: 110, y: 70, label: 'app.log', w: 120, sub: 'untracked', kind: 'n' },
        f2: { x: 110, y: 170, label: 'notes.md', w: 120, sub: 'untracked', kind: 'n' },
        f3: { x: 110, y: 270, label: '.env', w: 120, sub: 'tracked', kind: 'n' },
        q1: { x: 360, y: 120, label: 'Tracked?', w: 140, shape: 'pill', kind: 'a' },
        q2: { x: 360, y: 250, label: 'Matches a rule?', w: 170, shape: 'pill', kind: 'a' },
        ig: { x: 640, y: 70, label: 'Ignored', w: 120, kind: 'c', state: 'off' },
        sh: { x: 640, y: 170, label: 'Shown as ??', w: 140, kind: 'c', state: 'off' },
        tr: { x: 640, y: 270, label: 'Still tracked', w: 140, kind: 'c', state: 'off' }
      },
      edges: [['f1', 'q1'], ['f2', 'q1'], ['f3', 'q1'], ['q1', 'q2', { label: 'no' }], ['q1', 'tr', { label: 'yes' }], ['q2', 'ig', { label: 'yes' }], ['q2', 'sh', { label: 'no' }]],
      steps: [
        { cap: 'First question: is the file in the index? .env was committed, so it is tracked. Ignore rules are never even checked for it.', do: [['send', 'f3', 'q1', '.env'], ['send', 'q1', 'tr', 'yes', 'warn'], ['set', 'tr', { state: 'warn' }]] },
        { cap: 'app.log is untracked, so Git checks the patterns. `*.log` matches: it is ignored, and `git add .` skips it.', do: [['send', 'f1', 'q1', 'app.log'], ['send', 'q1', 'q2', 'no'], ['send', 'q2', 'ig', '*.log', 'ok'], ['set', 'ig', { state: 'ok' }]] },
        { cap: 'notes.md matches nothing, so `git status` lists it under "Untracked files" (`??` in short format).', do: [['send', 'f2', 'q1', 'notes.md'], ['send', 'q2', 'sh', 'no rule'], ['set', 'sh', { state: 'ok' }]] },
        { cap: 'To stop tracking .env: `git rm --cached .env` removes it from the index only, then commit. From then on the `.env` rule applies. The old commits still contain it.', do: [['set', 'f3', { sub: 'untracked + ignored' }], ['set', 'tr', { state: 'off' }], ['send', 'f3', 'ig', 'after rm --cached', 'ok']] }
      ],
      predict: { at: 1, q: '.env is committed. You add ".env" to .gitignore. Does git status still show your edits to .env?', options: ['Yes: it is tracked, so ignore rules do not apply', 'No: it is ignored now', 'Only after git add', 'Only for new clones'], answer: 0, why: 'Ignore rules only apply to untracked files. You must untrack it with git rm --cached and commit.' } },
    { t: 'quiz', q: 'You set user.email with --global, and the repo\'s .git/config sets a different user.email. Which one does a commit in that repo use?',
      options: ['The repo (--local) one', 'The --global one', 'Whichever was set last', 'Git asks you'], answer: 0,
      why: 'Git reads system, then global, then local, and later values win. So the most specific level wins. `git config --show-origin user.email` shows which file a value came from.',
      whyNot: { 1: 'Global is overridden by local for that repo.', 2: 'Order of setting does not matter, only the level.', 3: 'It never asks; it uses the most specific value.' } },
    { t: 'cmds', list: ['git config', 'git lg', 'git check-ignore', 'git rm', 'git status', 'git add', 'git commit', 'echo', 'cat', 'ls'] },
    { t: 'play', kind: 'terminal', h: 'Try it: set up the shop repo properly',
      body: 'In `~/shop` someone committed `.env`, and `app.log` keeps showing up in `git status`. Add an alias, ignore the logs, and untrack `.env` without deleting your copy.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop (main). Try git status -s and ls -a.',
      init: G4_configLab,
      cmds: G1_cmds(),
      try: ['git status -s', 'ls -a', 'git config --global alias.lg "log --oneline --graph --all"', 'git lg', 'echo "*.log" > .gitignore', 'git check-ignore -v app.log', 'echo ".env" >> .gitignore', 'git rm --cached .env', 'git add .gitignore', 'git commit -m "Stop tracking .env, ignore logs"', 'git config --global --list'],
      view: s => {
        const g = s.g, T = GS_tree(g, GS_head(g)), ign = f => !!GS_ignoreRule(g, f);
        const row = (id, f, y) => ({ [id]: { x: 140, y, label: f, w: 150, sub: T[f] ? (g.index[f] ? 'tracked' : 'untracked in index') : g.index[f] ? 'staged' : ign(f) ? 'ignored' : g.work[f] !== undefined ? 'untracked' : 'absent', kind: 'n', state: f === '.env' && T[f] ? 'bad' : ign(f) ? 'ok' : g.work[f] !== undefined ? 'warn' : 'off' } });
        return { nodes: Object.assign(row('e', '.env', 60), row('l', 'app.log', 140), row('i', '.gitignore', 220), {
          al: { x: 600, y: 60, label: 'alias.lg', w: 200, sub: s.globalCfg && s.globalCfg['alias.lg'] ? G1_cut(s.globalCfg['alias.lg'], 28) : 'not set', kind: 'a', state: s.globalCfg && s.globalCfg['alias.lg'] ? 'ok' : 'off' },
          hd: { x: 600, y: 180, label: 'HEAD', w: 200, sub: G1_cut(GS_subj(g, GS_head(g)), 28), kind: 'c', state: T['.env'] ? 'warn' : 'ok' } }), edges: [] };
      },
      goals: [
        { text: 'Create a global alias lg for log --oneline --graph --all, and use it', check: s => !!(s.globalCfg && s.globalCfg['alias.lg']) && G1_ran(s, /^git lg\b/), solve: ['git config --global alias.lg "log --oneline --graph --all"', 'git lg'] },
        { text: 'Ignore *.log files and prove it with git check-ignore -v app.log', check: s => G1_saw(s, /^\.gitignore:\d+:\*\.log\tapp\.log$/m), solve: ['echo "*.log" > .gitignore', 'git check-ignore -v app.log'] },
        { text: 'Untrack .env but keep the file, ignore it, and commit', check: s => { const g = s.g, T = GS_tree(g, GS_head(g)); return !T['.env'] && g.work['.env'] !== undefined && !!T['.gitignore'] && /^\.env$/m.test(GS_text(g, T['.gitignore'])); }, solve: ['echo ".env" >> .gitignore', 'git rm --cached .env', 'git add .gitignore', 'git commit -m "Stop tracking .env, ignore logs"'] }
      ],
      hints: ['git config --global alias.lg "log --oneline --graph --all", then git lg.', 'echo "*.log" > .gitignore creates the file. git check-ignore -v app.log names the rule.', 'Append .env to .gitignore, git rm --cached .env (index only), git add .gitignore, then commit.'],
      done: 'Logs are ignored, .env is untracked but still on your disk, and git lg draws the graph. One warning stands: the old commits still contain the token, so rotate it.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** thinking `git rm --cached .env` plus a commit removes the secret. Every earlier commit still has it, and anyone who cloned has it. If it was pushed, treat it as leaked.\n\n**Best practice:** rotate the secret first. Then, if you must purge history, use `git filter-repo --path .env --invert-paths` (a separate tool, recommended by the Git docs over `filter-branch`), and everyone re-clones. Prevent it next time: add `.env` to `.gitignore` before the first commit, keep a `.env.example` with fake values, and run a secret scanner in a pre-commit [[hook]].',
      points: ['Hooks people use: pre-commit (lint, secrets), commit-msg ([[Conventional Commits]]), pre-push (tests)', 'Useful config: `init.defaultBranch main`, `pull.rebase true`, `push.autoSetupRemote true`, `rerere.enabled true`', 'Per-repo identity: `includeIf "gitdir:~/work/"` in ~/.gitconfig', 'A global ignore file for editor junk: core.excludesFile'] },
    { t: 'read', h: 'Sharing hooks with a team',
      body: 'Hooks live in `.git/hooks/` and are **not** cloned, so teams share them through a tracked folder and `git config core.hooksPath .githooks`, or a tool such as pre-commit, husky or lefthook. `git commit --no-verify` skips pre-commit and commit-msg hooks, so the same checks must also run in CI.' },
    { t: 'quiz', kind: 'multi', q: 'Which statements about hooks are true? (choose all that apply)',
      options: ['A pre-commit hook that exits non-zero stops the commit', 'Hooks in .git/hooks are not copied by git clone', 'git commit --no-verify skips the pre-commit hook', 'Hooks run on GitHub when you push', 'core.hooksPath can point Git at a tracked folder of hooks'], answer: [0, 1, 2, 4],
      whyNot: { 3: 'Client hooks run only on your machine. GitHub enforces rules with branch protection, rulesets and CI instead.' },
      why: 'Client hooks are local scripts: not cloned, skippable with --no-verify, and shareable through core.hooksPath or a hook manager. Server-side checks are a separate thing (pre-receive hooks on your own server, or CI and branch rules on GitHub).' },
    { t: 'recap', points: ['Config levels: system < global < local; the most specific wins.', 'An [[alias]] is a config entry: `alias.lg`.', '[[gitignore|.gitignore]] only affects untracked files; `git rm --cached` untracks.', '[[hook|Hooks]] are local and skippable: also enforce in CI.'],
      cheat: [['git config --global alias.lg "log --oneline --graph --all"', 'make an alias'], ['git config --global --list', 'see your settings'], ['git check-ignore -v <file>', 'which rule ignores it'], ['git rm --cached <file>', 'untrack, keep on disk'], ['git config core.hooksPath .githooks', 'share hooks through the repo'], ['git filter-repo --path .env --invert-paths', 'purge a file from history']] }
  ]
};

const G4 = { title: 'Recovering and tooling', desc: 'Stage 4. Recover anything with the reflog; find the breaking commit with bisect; config, aliases, ignore rules and hooks.', lessons: [G4_reflog, G4_bisect, G4_config] };
