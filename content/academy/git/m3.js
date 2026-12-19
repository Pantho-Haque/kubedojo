// Module 3: working with others. Remotes, fetch, pull and push (and why push is refused); stash and cherry-pick.
// Every top-level name starts with G3_. Reuses G1_ helpers and the GS_ simulator (GS_clone, GS_mate).

/* ---------- Lesson 7: remotes ---------- */
function G3_remoteLab() {
  const s = { files: {}, exit: 0, g: null, log: [] };
  GS_setup(s, ['git init', 'echo "# Shop" > README.md', 'git add README.md', 'git commit -m "Add README"']);
  GS_clone(s); GS_mate(s, 'main', 'footer.html', '<footer>Shop Ltd</footer>\n', 'Add footer');
  s.mate = s.g.remote.refs['refs/heads/main'];
  GS_setup(s, ['echo "round to cents" > cart.js', 'git add cart.js', 'git commit -m "Round cart totals"']);
  Object.assign(s, { log: [], rejected: false, fetched: 0, pulled: 0, pushed: 0, pushTries: 0, overwrote: [] }); return s;
}
const G3_remote = {
  id: 'git-remotes', title: 'Remotes: fetch, pull, push, and why push says no', mins: 12,
  goal: 'read ahead/behind correctly, integrate a teammate\'s commits with pull --rebase, publish a branch with an upstream, and use force-with-lease safely.',
  cards: [
    { t: 'read', h: '"Your branch is up to date". It isn\'t.',
      body: '`git status` says "Your branch is ahead of \'origin/main\' by 1 commit". You push, and the server says `! [rejected] main -> main (fetch first)`. How can both be true?\n\nBecause Git never asks the server while you work. `origin/main` is a [[remote-tracking branch]]: a local ref that records where main was on the [[remote]] **the last time you fetched**. A teammate pushed since then.\n\n- [[fetch|git fetch]] downloads new commits and moves `origin/*`. It never touches your branches.\n- [[pull|git pull]] is fetch plus integrating the [[upstream]] into your branch: a merge, or a rebase with `--rebase`.\n- [[push|git push]] uploads your commits and moves the server\'s branch, but only as a fast-forward.',
      points: ['Fetch often; it is always safe', '"Behind" and "diverged" only appear after a fetch', 'Push is refused when the server has commits you do not', '`git push -u origin <branch>` publishes a branch and sets its upstream'],
      analogy: 'origin/main is a photo of the team noticeboard you took this morning. Your status compares against the photo. To see today\'s board, take a new photo: git fetch.' },
    { t: 'viz', h: 'Why push is refused, and how pull --rebase fixes it', body: 'You and Sam both started from A. Sam pushed S. You committed Y locally.',
      nodes: {
        a: { x: 100, y: 170, label: 'A', w: 80, kind: 'b' },
        sv: { x: 300, y: 70, label: 'S (Sam)', w: 110, sub: 'on GitHub', kind: 'c', state: 'off' },
        y: { x: 300, y: 270, label: 'Y (you)', w: 110, sub: 'local only', kind: 'b', state: 'active' },
        y2: { x: 520, y: 70, label: 'Y\'', w: 100, sub: 'rebased', kind: 'b', state: 'off' },
        om: { x: 100, y: 60, label: 'origin/main', w: 130, shape: 'pill', kind: 'n', sub: 'at A' },
        gh: { x: 700, y: 170, label: 'GitHub main', w: 140, shape: 'db', kind: 'd', sub: 'S' }
      },
      edges: [['a', 'sv', { dash: true }], ['a', 'y'], ['sv', 'y2', { dash: true }]],
      steps: [
        { cap: 'Your origin/main still says A: you have not fetched. `git status` says "ahead by 1", which is true about the photo and wrong about the server.', do: [['note', 'om', 'stale']] },
        { cap: '`git push`: the server\'s main is S, and Y does not contain S. Moving main to Y would drop Sam\'s work, so the push is rejected "(fetch first)".', do: [['send', 'y', 'gh', 'push Y', 'bad'], ['note', 'gh', 'rejected']] },
        { cap: '`git fetch`: S is downloaded and origin/main moves to S. Status now says "have diverged, and have 1 and 1 different commits each".', do: [['set', 'sv', { state: 'ok' }], ['send', 'gh', 'sv', 'fetch'], ['set', 'om', { sub: 'at S', state: 'ok' }]] },
        { cap: '`git pull --rebase` (fetch, then rebase): Y is replayed on top of S as Y\'. Your branch is now 1 ahead and 0 behind.', do: [['set', 'y2', { state: 'active' }], ['send', 'y', 'y2', 'replay'], ['set', 'y', { state: 'off' }]] },
        { cap: '`git push` is a fast-forward now: the server moves main from S to Y\'. Nobody\'s work was lost.', do: [['send', 'y2', 'gh', 'push', 'ok'], ['set', 'gh', { sub: 'Y\'', state: 'ok' }], ['set', 'om', { sub: 'at Y\'' }]] }
      ],
      predict: { at: 1, q: 'You have not fetched. git status says you are 1 ahead. You run git push. What happens?', options: ['Rejected: the server has a commit you do not', 'It works: status said ahead', 'It merges on the server', 'It overwrites Sam\'s commit'], answer: 0, why: 'Push only fast-forwards. Your status was computed from a stale origin/main; the server knows better and refuses.' } },
    { t: 'quiz', q: 'What does git fetch change?',
      options: ['Only remote-tracking branches like origin/main (and new objects)', 'Your current branch and your files', 'The branches on the server', 'Nothing until you run git merge'], answer: 0,
      why: 'Fetch downloads objects and updates refs/remotes/origin/*. It is always safe: your branches, index and working tree are untouched.',
      whyNot: { 1: 'That is the second half of pull.', 2: 'Only push changes the server.', 3: 'origin/main moves right away; merging is a separate step.' } },
    { t: 'cmds', list: ['git fetch', 'git pull', 'git push', 'git status', 'git remote', 'git branch', 'git switch', 'git log'] },
    { t: 'play', kind: 'terminal', h: 'Try it: push past a teammate',
      body: 'You cloned `github.com:acme/shop.git` and committed "Round cart totals" on main. Meanwhile Sam pushed "Add footer". The **server** line under the graph shows what GitHub really has.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop (main), cloned from origin. Try git status, then git push.',
      init: G3_remoteLab,
      cmds: G1_cmds(),
      try: ['git status', 'git push', 'git fetch', 'git log --oneline --graph --all', 'git pull', 'git pull --rebase', 'git push --force-with-lease', 'git switch -c search', 'git push -u origin search', 'git branch -vv', 'git remote -v'],
      view: s => { const g = s.g, R = g.remote.refs; return G1_hist(g, { vars: { server: 'main ' + GS_short(R['refs/heads/main']) + (R['refs/heads/search'] ? ' · search' : '') } }); },
      goals: [
        { text: 'Push, read why it is rejected, then fetch and check git status again', check: s => s.rejected && s.fetched > 0 && G1_saw(s, /have diverged/), solve: ['git push', 'git fetch', 'git status'] },
        { text: 'Rebase onto Sam\'s commit with git pull --rebase, then push without losing it', check: s => { const g = s.g, R = g.remote.refs['refs/heads/main']; return R === g.refs['refs/heads/main'] && GS_isAnc(g, s.mate, R) && !(s.overwrote || []).length; }, solve: ['git pull --rebase', 'git push'] },
        { text: 'Publish a new branch search and set its upstream', check: s => s.g.upstream.search === 'origin/search' && !!s.g.remote.refs['refs/heads/search'], solve: ['git switch -c search', 'git push -u origin search'] }
      ],
      hints: ['git push is rejected "(fetch first)". git fetch, then git status: now it says diverged.', 'git pull alone stops and asks how to reconcile. git pull --rebase replays your commit on top of Sam\'s; then git push works.', 'git switch -c search, then git push -u origin search. git branch -vv shows the upstream in brackets.'],
      done: 'Status is only as fresh as your last fetch, push only fast-forwards, and pull --rebase keeps both people\'s work in one straight line.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** "push was rejected, so `git push --force`". That replaces the server\'s branch with yours and deletes Sam\'s commit from it.\n\nThe "safe" [[force-with-lease]] has a trap too. `--force-with-lease` overwrites only if the server is where **your origin/main** says. Run it before fetching and it refuses ("stale info"), which is good. But fetch first (or let your editor auto-fetch) and origin/main already includes Sam\'s commit, so the lease passes and his work is overwritten anyway.',
      points: ['Set a default once: `git config --global pull.rebase true` (or `pull.ff only`)', '`git config --global push.autoSetupRemote true` makes plain `git push` set the upstream', '`git fetch --prune` removes origin/* refs for branches deleted on the server', '`git branch -vv` shows each branch\'s upstream and ahead/behind'] },
    { t: 'read', h: 'Best practice: integrate, then push',
      body: '**Best practice:** integrate, don\'t overwrite: `git pull --rebase` (or merge), then a normal push. Force only your own branches after a rebase, with `git push --force-with-lease --force-if-includes`: the second flag also checks that you have actually integrated what you fetched. Protect main on the server so nobody can force-push it.' },
    { t: 'quiz', kind: 'multi', q: 'You ran git fetch, then git push --force-with-lease on main. Sam\'s new commit is on the server. Which are true? (choose all that apply)',
      options: ['The lease passes, because origin/main already points at Sam\'s commit', 'Sam\'s commit is removed from the server\'s main', 'The push is refused with "stale info"', 'Adding --force-if-includes would refuse it, since you never integrated his commit'], answer: [0, 1, 3],
      whyNot: { 2: 'Stale info only happens when origin/main is behind the server, that is, before the fetch.' },
      why: 'The lease compares the server with your remote-tracking ref, and fetch just updated that ref. --force-if-includes also requires that the remote tip is in your branch\'s history (via its reflog), so it catches this case.' },
    { t: 'recap', points: ['[[remote-tracking branch|origin/main]] is a snapshot from your last [[fetch]].', '[[push|Push]] only fast-forwards; "fetch first" means the server has new work.', '`git pull --rebase` = fetch + replay your commits on top.', '`push -u` sets the [[upstream]]; force only your own branches, with a lease.'],
      cheat: [['git fetch', 'update origin/*, safe any time'], ['git pull --rebase', 'fetch, then replay your commits'], ['git push -u origin <branch>', 'publish and track'], ['git push --force-with-lease --force-if-includes', 'safer force after a rebase'], ['git branch -vv', 'upstream and ahead/behind'], ['git remote -v', 'list remotes and URLs']] }
  ]
};

/* ---------- Lesson 8: stash and cherry-pick ---------- */
function G3_stashLab() {
  const s = { files: {}, exit: 0, g: null, log: [] };
  GS_setup(s, ['git init', 'echo "# Shop" > README.md', 'git add README.md', 'git commit -m "Add README"', 'git switch -c search', 'echo "search box" > search.js', 'git add search.js', 'git commit -m "Add search box"', 'echo "if (!q) return [];" > parse.js', 'git add parse.js', 'git commit -m "Fix null crash in parse"', 'echo "filters: price, size" >> search.js', 'echo "ask Sam about sizes" > notes.md']);
  Object.assign(s, { log: [], popped: false, fix: s.g.refs['refs/heads/search'] }); return s;
}
const G3_stash = {
  id: 'git-stash-cherry', title: 'Stash and cherry-pick: the urgent-fix workflow', mins: 11,
  goal: 'park unfinished work with git stash, copy one commit to another branch with cherry-pick, and get your work back.',
  cards: [
    { t: 'read', h: 'Production is down and your branch is half-done',
      body: 'You are on branch search with uncommitted edits. Support says checkout crashes on an empty search, and you fixed exactly that two days ago, in a commit on your branch. Main needs that one fix, now, without the rest of your half-done branch.\n\nTwo tools do this:\n\n- [[stash|git stash]] saves your uncommitted changes (staged and unstaged) as a special commit on a stack, and makes your working tree clean. `git stash pop` puts them back and drops the entry.\n- [[cherry-pick|git cherry-pick <commit>]] takes the change that one commit introduced (its diff against its parent) and applies it as a new commit on the current branch.\n\nNeither one moves the original branch.',
      points: ['`git stash` keeps staged and unstaged edits of tracked files', 'Untracked files stay where they are unless you add `-u`', '`git stash list` shows the stack: stash@{0} is the newest', 'A cherry-picked commit has a new id; `-x` notes the original in the message'],
      analogy: 'Stash is sweeping your desk into a drawer so you can take a phone call. Cherry-pick is photocopying one page from your notebook into the team binder.' },
    { t: 'viz', h: 'Stash, switch, pick, switch back, pop', body: 'search has "Add search box" (B) and "Fix null crash" (F). Your files have more edits.',
      nodes: {
        m: { x: 110, y: 120, label: 'main', w: 100, sub: 'README only', kind: 'a', state: 'ok' },
        b: { x: 300, y: 230, label: 'B', w: 80, sub: 'search box', kind: 'b' },
        f: { x: 460, y: 230, label: 'F', w: 80, sub: 'null fix', kind: 'b' },
        f2: { x: 300, y: 120, label: 'F\'', w: 90, sub: 'picked', kind: 'c', state: 'off' },
        st: { x: 640, y: 120, label: 'stash@{0}', w: 130, sub: 'empty', shape: 'pill', kind: 'n', state: 'off' },
        wt: { x: 640, y: 230, label: 'Files', w: 130, sub: 'search.js edited', kind: 'n', state: 'warn' }
      },
      edges: [['m', 'b'], ['b', 'f'], ['m', 'f2', { dash: true }]],
      steps: [
        { cap: '`git stash`: the edits to search.js go into stash@{0} (it is really a commit with HEAD as a parent). Tracked files are now clean.', do: [['send', 'wt', 'st', 'stash'], ['set', 'st', { sub: 'WIP on search', state: 'ok' }], ['set', 'wt', { sub: 'clean', state: 'ok' }]] },
        { cap: '`git switch main`: possible now, because nothing would be overwritten. (notes.md is untracked, so it was not stashed and simply stays.)', do: [['set', 'm', { state: 'active' }]] },
        { cap: '`git cherry-pick search`: Git diffs F against its parent B and applies that patch to main as F\', a new commit with the same message.', do: [['send', 'f', 'f2', 'patch'], ['set', 'f2', { state: 'ok' }], ['set', 'm', { sub: '→ F\'', state: 'ok' }]] },
        { cap: '`git switch search` and `git stash pop`: the saved edits are reapplied and stash@{0} is dropped. You are back where you were.', do: [['send', 'st', 'wt', 'pop'], ['set', 'st', { sub: 'empty', state: 'off' }], ['set', 'wt', { sub: 'search.js edited', state: 'warn' }]] }
      ],
      predict: { at: 2, q: 'F changed parse.js. B, before it, added search.js. Cherry-picking F onto main brings in…', options: ['Only F\'s change to parse.js', 'F and B, because F depends on B', 'The whole search branch', 'Nothing: F belongs to search'], answer: 0, why: 'Cherry-pick applies one commit\'s diff against its own parent. B is not included. If F\'s patch needed B\'s lines, you would get a conflict instead.' } },
    { t: 'quiz', q: 'You run git stash with edits to cart.js and a brand-new file draft.md. What is in your working tree afterwards?',
      options: ['draft.md is still there; cart.js is back to HEAD', 'Both are gone into the stash', 'Both are still there', 'cart.js is still edited; draft.md is gone'], answer: 0,
      why: 'Plain git stash saves tracked changes only. Untracked files stay. Use git stash -u to include them.',
      whyNot: { 1: 'That needs -u (--include-untracked).', 2: 'Tracked edits are saved and reset to HEAD.', 3: 'It is the other way around.' } },
    { t: 'cmds', list: ['git stash', 'git switch', 'git cherry-pick', 'git log', 'git status', 'ls', 'cat'] },
    { t: 'play', kind: 'terminal', h: 'Try it: ship the fix, keep your work',
      body: 'On branch search in `~/shop`, with an unfinished edit to search.js and an untracked notes.md. The tip of search is the commit "Fix null crash in parse". Get it onto main.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop (search), with uncommitted edits. git status first.',
      init: G3_stashLab,
      cmds: G1_cmds(),
      try: ['git status -s', 'git switch main', 'git stash', 'git stash list', 'git switch main', 'git log --oneline search', 'git cherry-pick search', 'git switch search', 'git stash pop', 'git stash -u'],
      view: s => G1_hist(s.g, { vars: { stash: s.g.stash.length ? s.g.stash.length + ' entry' : 'empty' } }),
      goals: [
        { text: 'Stash your edits and switch to main', check: s => s.g.head === 'main' && s.g.stash.length === 1, solve: ['git stash', 'git switch main'] },
        { text: 'Cherry-pick "Fix null crash in parse" onto main', check: s => { const g = s.g, m = g.refs['refs/heads/main']; return m !== s.fix && GS_subj(g, m) === 'Fix null crash in parse' && !g.op; }, solve: ['git cherry-pick search'] },
        { text: 'Go back to search and get your edits back', check: s => s.popped && s.g.head === 'search' && !s.g.stash.length && /filters/.test(s.g.work['search.js'] || ''), solve: ['git switch search', 'git stash pop'] }
      ],
      hints: ['Try git switch main first: it may still work, but the edits come with you. git stash parks them.', 'git cherry-pick search picks the tip commit of search (or use its id from git log --oneline search).', 'git switch search, then git stash pop. Check git status.'],
      done: 'One commit moved to main as a new commit, your half-done work went into a drawer and came back. notes.md never moved, because untracked files are not stashed.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** using the stash as long-term storage. A week later `git stash list` shows ten "WIP on search" entries and nobody knows which is which. Or `git stash pop` conflicts, and the entry is kept while you sort it out (it is only dropped when the pop succeeds).\n\n**Best practice:** stash for minutes, not days. Name entries: `git stash push -m "filters half done"`. For anything longer, make a real commit on a branch ("WIP: filters") and amend or squash it later. `git worktree add ../hotfix main` gives you a second working folder on main, so you do not need to stash at all.',
      points: ['`git stash show -p` shows what an entry holds', '`git stash apply` keeps the entry; `pop` drops it', '`git cherry-pick A..B` picks a range (A excluded)', 'Conflict while picking: fix, `git add`, `git cherry-pick --continue`'] },
    { t: 'read', h: 'Cherry-pick with care',
      body: 'For cherry-pick: prefer merging the fix branch when you can, so history shows one commit, not two copies. When you must pick (backporting to a release branch), use `-x` so the message records "(cherry picked from commit …)".' },
    { t: 'quiz', kind: 'order', q: 'Order the urgent-fix workflow.',
      items: ['git stash', 'git switch main', 'git cherry-pick <fix>', 'git push', 'git switch search', 'git stash pop'],
      why: 'Park the work, go to main, copy the fix, ship it, come back, unpark. Pushing before going back means the fix is out while you finish.' },
    { t: 'recap', points: ['[[stash|git stash]] parks tracked edits; `-u` adds [[untracked]] files.', '`pop` reapplies and drops; `apply` keeps the entry.', '[[cherry-pick]] copies one commit\'s change as a new commit.', 'Prefer branches or worktrees for anything longer than a coffee.'],
      cheat: [['git stash push -m "msg"', 'stash with a name'], ['git stash -u', 'include untracked files'], ['git stash list', 'see the stack'], ['git stash pop', 'reapply and drop'], ['git cherry-pick -x <id>', 'copy a commit, note its origin'], ['git worktree add ../hotfix main', 'a second folder instead of stashing']] }
  ]
};

const G3 = { title: 'Working with others', desc: 'Stage 3. Remotes, fetch, pull and push, ahead and behind, force-with-lease; stash and cherry-pick for urgent fixes.', lessons: [G3_remote, G3_stash] };
