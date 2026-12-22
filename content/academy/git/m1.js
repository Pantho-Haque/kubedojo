// Module 1: inside Git. Objects and hashes; the working tree, the index and HEAD; refs, branches and detached HEAD.
// Every top-level name starts with G1_. The simulator (GS_) lives in gitsim.js and gitcmd.js.

/* ---------- shared terminal helpers (later modules reuse them) ---------- */
// Run one line through the simulator and remember it, so goals can ask "did they run X and what did it print?".
function G1_run(m, s) {
  const line = m[0].trim(), r = GS_shell(s, line);
  s.log = (s.log || []).concat([{ line, ok: s.exit === 0, out: typeof r === 'string' ? r : r && r.err !== undefined ? r.err : '' }]);
  if (/^git cat-file -p/.test(line) && typeof r === 'string') { const ids = r.split('\n').map(l => (/^100644 blob (\w{40})\t/.exec(l) || [])[1]).filter(Boolean); if (ids.length > new Set(ids).size) s.sawDup = true; }
  return r;
}
const G1_ran = (s, re) => (s.log || []).some(e => e.ok && re.test(e.line));
const G1_saw = (s, re) => (s.log || []).some(e => re.test(e.out));
// The commands every git lab accepts. Labs add their own (find, rm, npm test) through extra.
const G1_cmds = (extra = []) => [
  { re: /^git(\s[\s\S]*)?$/, help: 'git <command> [options]', desc: 'run a git command', run: G1_run },
  { re: /^echo(\s[\s\S]*)?$/, help: 'echo "text" > file  (>> appends)', desc: 'write a line into a file', run: G1_run },
  { re: /^cat(\s[\s\S]*)?$/, help: 'cat <file>', desc: 'print a file (also .git/HEAD and .git/refs/…)', run: G1_run },
  { re: /^ls(\s+-a)?\s*$/, help: 'ls [-a]', desc: 'list the files (-a shows .git and dotfiles)', run: G1_run }
].concat(extra);
const G1_cut = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;

/* ---------- shared view: the commit graph ---------- */
// Lays out the newest commits left to right, one lane per branch, and labels them with their refs.
function G1_hist(g, opt = {}) {
  if (!g) return { nodes: { none: { x: 400, y: 130, label: 'No repository yet', w: 200, sub: 'run git init', kind: 'n', state: 'off' } }, edges: [] };
  const H = GS_head(g), skip = new Set();
  for (const e of g.stash) { skip.add(e.sha); for (const p of g.objs[e.sha].parents.slice(1)) skip.add(p); }
  const tips = [];
  if (g.detached) tips.push(['HEAD', g.detached]);
  const heads = Object.keys(g.refs).filter(r => r.startsWith('refs/heads/')).map(r => r.slice(11));
  heads.sort((a, b) => (b === g.head) - (a === g.head) || (b === 'main') - (a === 'main') || a.localeCompare(b));
  for (const b of heads) tips.push([b, g.refs['refs/heads/' + b]]);
  for (const r of Object.keys(g.refs).filter(r => r.startsWith('refs/remotes/')).sort()) tips.push([r.slice(13), g.refs[r]]);
  const lane = {}; let lanes = 0;
  for (const [, t] of tips) { let c = t, used = false; while (c && lane[c] === undefined && g.objs[c]) { lane[c] = Math.min(lanes, 2); used = true; c = g.objs[c].parents[0]; } if (used) lanes++; }
  const all = Object.keys(g.objs).filter(h => g.objs[h].type === 'commit' && g.known[h] && !skip.has(h) && (opt.lost || lane[h] !== undefined));
  all.sort((a, b) => g.objs[a].seq - g.objs[b].seq);
  const show = all.slice(-(opt.max || 7)), n = show.length, step = n > 1 ? Math.min(120, 660 / (n - 1)) : 0, w = Math.max(70, Math.min(108, step - 10 || 108));
  const names = {};
  for (const [r, h] of Object.entries(g.refs)) { const c = GS_peel(g, h), nm = r.replace(/^refs\/(heads|remotes|tags)\//, ''); if (!r.startsWith('refs/heads/') && !r.startsWith('refs/remotes/') && !r.startsWith('refs/tags/')) continue; (names[c] = names[c] || []).push(r.startsWith('refs/heads/') && !g.detached && nm === g.head ? 'HEAD→' + nm : nm); }
  if (g.detached) (names[g.detached] = names[g.detached] || []).unshift('HEAD');
  const nodes = {}, edges = [], id = c => 'c' + c.slice(0, 7), x0 = n > 1 ? 70 : 400;
  show.forEach((c, i) => {
    const lost = lane[c] === undefined, refs = names[c] || [];
    nodes[id(c)] = { x: x0 + i * step, y: 55 + (lost ? 2 : lane[c]) * 80, label: GS_short(c), w, sub: G1_cut(refs.length ? refs.join(', ') : GS_subj(g, c), Math.floor((w - 6) / 6.8)),
      kind: g.objs[c].parents.length > 1 ? 'c' : 'b', state: c === H ? 'active' : lost ? 'off' : refs.length ? 'ok' : undefined };
    for (const p of g.objs[c].parents) if (show.includes(p)) edges.push([id(p), id(c), lost ? { dash: true } : {}]);
  });
  if (!n) nodes.none = { x: 400, y: 130, label: 'No commits yet', w: 170, sub: 'git add, then git commit', kind: 'n', state: 'off' };
  return { nodes, edges, vars: Object.assign({ HEAD: g.detached ? 'detached at ' + GS_short(g.detached) : g.head }, opt.vars || {}) };
}

/* ---------- Lesson 1: objects ---------- */
const G1_objects = {
  id: 'git-objects', title: 'Inside .git: blobs, trees and commits', mins: 11,
  goal: 'see how Git stores files, folders and commits as objects named by their hash, and read them with the plumbing commands.',
  cards: [
    { t: 'read', h: 'Why does copying a file add nothing to the repo?',
      body: 'Copy a 40 MB video into two folders and commit. The repository grows by about 40 MB, not 80.\n\nThat is because Git does not store files by name. It stores **content**, under the hash of that content. The folder `.git/objects` is an [[object database]]: a key-value store where the key is an [[object id]] and the value is an [[object]].\n\nThere are only four kinds. A [[blob]] is the bytes of a file. A [[tree]] lists a folder: names, modes and the ids of blobs and sub-trees. A [[commit]] points to one tree (a snapshot of the whole project), to its parents, and records who, when and why. (The fourth, an annotated [[tag]], names a commit.)',
      points: ['Same content → same id → stored once', 'Change one byte → a new blob, a new tree, a new commit', 'A commit is a snapshot, not a diff: Git computes diffs when you ask', 'Objects never change; Git only ever adds new ones'],
      analogy: 'A library where every book is shelved under a fingerprint of its text. Two identical books share one shelf slot, and a catalogue card (the tree) maps titles to fingerprints.' },
    { t: 'viz', h: 'One file, one commit, step by step', body: 'In an empty folder you run `echo hello > hello.txt`, then add and commit it.',
      nodes: {
        wt: { x: 100, y: 70, label: 'hello.txt', w: 130, sub: '"hello\\n"', kind: 'n' },
        idx: { x: 100, y: 230, label: 'Index', w: 130, sub: 'empty', kind: 'a', state: 'off' },
        blob: { x: 360, y: 70, label: 'blob ce01362', w: 160, sub: '6 bytes', kind: 'd', state: 'off' },
        tree: { x: 360, y: 230, label: 'tree', w: 160, sub: 'hello.txt → ce01362', kind: 'd', state: 'off' },
        cmt: { x: 620, y: 230, label: 'commit', w: 160, sub: 'tree + author + msg', kind: 'c', state: 'off' },
        main: { x: 620, y: 70, label: 'main', w: 120, sub: 'refs/heads/main', shape: 'pill', kind: 'b', state: 'off' }
      },
      edges: [['wt', 'blob', { dash: true }], ['idx', 'tree', { dash: true }], ['tree', 'blob', { dash: true }], ['cmt', 'tree', { dash: true }], ['main', 'cmt', { dash: true }]],
      steps: [
        { cap: 'Git hashes a header plus the content, `blob 6\\0hello\\n`, giving `ce01362…`. `git hash-object hello.txt` prints that id without storing anything.', do: [['send', 'wt', 'blob', 'SHA-1'], ['set', 'blob', { state: 'active' }]] },
        { cap: '`git add` writes the blob, compressed, to `.git/objects/ce/013625…` and records "hello.txt → ce01362" in the [[index]].', do: [['set', 'blob', { state: 'ok' }], ['set', 'idx', { state: 'ok', sub: 'hello.txt → ce01362' }]] },
        { cap: '`git commit` turns the index into a tree object: one line per entry, `100644 blob ce01362… hello.txt`.', do: [['send', 'idx', 'tree', 'write-tree'], ['set', 'tree', { state: 'ok' }]] },
        { cap: 'Then it writes a commit object: `tree <id>`, no parent (this is the root commit), author, committer, a blank line and the message.', do: [['send', 'tree', 'cmt', 'commit-tree', 'ok'], ['set', 'cmt', { state: 'ok' }]] },
        { cap: 'Last, it moves the [[branch]] ref `main` to the new commit id. That is the whole commit: three new objects and one updated 41-byte file.', do: [['set', 'main', { state: 'ok' }], ['send', 'main', 'cmt', 'points to', 'ok']] },
        { cap: 'Copy hello.txt to copy.txt and commit. Same content, same hash: no new blob. Only a new tree (two names, one id) and a new commit.', do: [['set', 'tree', { sub: 'hello.txt, copy.txt → ce01362' }], ['note', 'blob', 'reused'], ['var', 'objects', 5]] }
      ],
      predict: { at: 5, q: 'You copy hello.txt to copy.txt and commit. Which new objects appear?', options: ['A tree and a commit', 'A blob, a tree and a commit', 'Only a commit', 'Two blobs, a tree and a commit'], answer: 0, why: 'The content is identical, so its blob already exists. The folder listing changed (new name), so there is a new tree, and every commit is a new object.' } },
    { t: 'quiz', q: 'You change one line in one file out of 500 and commit. What does Git store?',
      options: ['A new blob for that file, new trees up to the root, and a commit', 'A diff of the one line', 'A full copy of all 500 files', 'Only a new commit pointing to the old tree'], answer: 0,
      why: 'Objects are snapshots. The changed file gets a new blob; every tree on its path changes because a child id changed; the other 499 blobs are reused. (Later, `git gc` packs similar objects as deltas, but that is storage, not the model.)',
      whyNot: { 1: 'Git computes diffs on demand. The objects are whole snapshots.', 2: 'Unchanged files keep their blob ids, so they are shared, not copied.', 3: 'The tree lists blob ids, and one of them changed, so the tree must change too.' } },
    { t: 'cmds', list: ['git init', 'git hash-object', 'git cat-file', 'git ls-tree', 'git write-tree', 'git commit-tree', 'find', 'git add', 'git commit', 'echo', 'cat', 'ls'] },
    { t: 'play', kind: 'terminal', h: 'Try it: build a commit and read the objects',
      body: 'An empty folder `~/shop` holds one file, hello.txt (contents: hello). Use the [[plumbing]] commands to watch Git store it. Short ids such as `ce01362` work anywhere a full id does.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop has hello.txt and no repository yet. Start with git init.',
      init: () => ({ files: { 'hello.txt': 'hello\n' }, exit: 0, g: null, log: [], sawDup: false }),
      cmds: G1_cmds([{ re: /^find(\s[\s\S]*)?$/, help: 'find .git/objects -type f', desc: 'list the object files', run: G1_run }]),
      try: ['git init', 'git hash-object -w hello.txt', 'git cat-file -t ce01362', 'git cat-file -p ce01362', 'find .git/objects -type f', 'git add hello.txt', 'git commit -m "Add hello"', 'git cat-file -p HEAD', 'git cat-file -p HEAD^{tree}', 'echo hello > copy.txt'],
      view: s => {
        const g = s.g; if (!g) return G1_hist(g);
        const objs = Object.keys(g.objs).filter(h => g.objs[h].type !== 'commit' || g.known[h]), by = t => objs.filter(h => g.objs[h].type === t).sort((a, b) => (g.objs[a].seq || 0) - (g.objs[b].seq || 0)).slice(-3);
        const nodes = {}, edges = [], col = { commit: 130, tree: 400, blob: 670 }, kind = { commit: 'c', tree: 'd', blob: 'n' };
        for (const t of ['commit', 'tree', 'blob']) by(t).forEach((h, i) => {
          const o = g.objs[h], sub = t === 'blob' ? G1_cut(JSON.stringify(o.text).slice(1, -1), 20) : t === 'tree' ? G1_cut(Object.keys(o.map).join(', '), 20) : G1_cut(o.msg.split('\n')[0], 20);
          nodes['o' + h.slice(0, 7)] = { x: col[t], y: 50 + i * 80, label: t + ' ' + GS_short(h), w: 170, sub, kind: kind[t], state: h === GS_head(g) ? 'active' : 'ok' };
        });
        for (const h of Object.keys(nodes).map(k => objs.find(x => 'o' + x.slice(0, 7) === k))) {
          const o = g.objs[h];
          if (o.type === 'commit' && nodes['o' + o.tree.slice(0, 7)]) edges.push(['o' + h.slice(0, 7), 'o' + o.tree.slice(0, 7)]);
          if (o.type === 'tree') for (const b of new Set(Object.values(o.map))) if (nodes['o' + b.slice(0, 7)]) edges.push(['o' + h.slice(0, 7), 'o' + b.slice(0, 7)]);
        }
        if (!objs.length) nodes.none = { x: 400, y: 130, label: '.git/objects is empty', w: 220, sub: 'try git hash-object -w', kind: 'n', state: 'off' };
        return { nodes, edges, vars: { objects: objs.length, HEAD: GS_head(g) ? GS_short(GS_head(g)) : 'no commits' } };
      },
      goals: [
        { text: 'Store hello.txt as a blob with hash-object -w, then print it back with cat-file -p', check: s => G1_ran(s, /^git cat-file -p ce01362/), solve: ['git init', 'git hash-object -w hello.txt', 'git cat-file -p ce01362'] },
        { text: 'Commit it, then print the commit and its tree with cat-file -p', check: s => !!(s.g && GS_head(s.g)) && G1_ran(s, /^git cat-file -p HEAD$/) && G1_ran(s, /^git cat-file -p (HEAD|main)\^\{tree\}$/), solve: ['git add hello.txt', 'git commit -m "Add hello"', 'git cat-file -p HEAD', 'git cat-file -p HEAD^{tree}'] },
        { text: 'Commit an identical copy, and show that both names point to one blob', check: s => s.sawDup, solve: ['echo hello > copy.txt', 'git add copy.txt', 'git commit -m "Add a copy"', 'git cat-file -p HEAD^{tree}'] }
      ],
      hints: ['git init, then git hash-object -w hello.txt prints the id. Read it back with git cat-file -p and the first 7 characters.', 'git add hello.txt and git commit -m "…". Then git cat-file -p HEAD shows the commit text; HEAD^{tree} means "the tree of HEAD".', 'echo hello > copy.txt makes the same content under a new name. Add, commit, and read HEAD^{tree} again.'],
      done: 'You built a commit by hand and read every object in it. Two names, one blob id: Git stores content once, and a tree is just a list of names pointing at it.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** thinking of a commit as "the changes I made". Then reset, rebase and cherry-pick feel like magic, and rewriting history feels safe or scary for the wrong reasons.\n\n**Best practice:** think "a commit is a snapshot plus parent pointers, named by its hash". Its id covers the tree, the parents, the author, the dates and the message. Change any of them (amend a typo, rebase onto a new parent) and you get a **new** commit with a new id. The old one still exists until [[garbage collection]] removes it.\n\nThat is also why Git can verify a repository: `git fsck` re-hashes objects and reports any that do not match their id.',
      points: ['`git cat-file -t <id>` prints the type, `-s` the size, `-p` the content', '`<rev>^{tree}` is the tree of a commit; `<rev>:path` is one file in it', 'Hash collisions: Git uses hardened [[SHA-1]] that detects the known attack; SHA-256 repos also exist (`git init --object-format=sha256`)', 'Large binaries still bloat history: use Git LFS for them'] },
    { t: 'quiz', kind: 'fill', q: 'Complete the command that prints the type of object ce01362 (blob, tree, commit or tag).', pre: 'git cat-file ', post: ' ce01362', answer: ['-t'], placeholder: 'flag',
      why: '`-t` prints the type, `-s` the size in bytes, and `-p` pretty-prints the content.' },
    { t: 'recap', points: ['The [[object database]] stores [[blob|blobs]], [[tree|trees]], [[commit|commits]] and tags under their hash.', 'Same content gives the same [[object id]], so it is stored once.', 'A commit points to a full snapshot (a tree) and to its parents.', 'Objects never change; editing history makes new objects.'],
      cheat: [['git hash-object -w <file>', 'store a file as a blob, print its id'], ['git cat-file -p <id>', 'print any object'], ['git cat-file -t <id>', 'print its type'], ['git cat-file -p HEAD^{tree}', 'the tree of the current commit'], ['find .git/objects -type f', 'see the object files']] }
  ]
};

/* ---------- Lesson 2: the three trees ---------- */
const G1_CART = 'export function total(items) {\n  const sum = items.reduce((s, i) => s + i.price, 0);\n  return sum * 1.2;\n}\n';
const G1_CART_FIX = 'export function total(items) {\n  const sum = items.reduce((s, i) => s + i.price * i.qty, 0);\n  return sum * 1.2;\n}\n';
function G1_areas(g) {
  const H = GS_tree(g, GS_head(g)), files = [...new Set([...Object.keys(g.work), ...Object.keys(g.index), ...Object.keys(H)])].filter(f => !/^\./.test(f)).sort().slice(0, 3);
  const nodes = {
    hw: { x: 140, y: 28, label: 'Working tree', w: 170, shape: 'pill', kind: 'n' },
    hi: { x: 400, y: 28, label: 'Index (staged)', w: 170, shape: 'pill', kind: 'a' },
    hh: { x: 660, y: 28, label: 'HEAD commit', w: 170, shape: 'pill', kind: 'c' }
  }, edges = [];
  files.forEach((f, i) => {
    const y = 100 + i * 66, w = g.work[f] !== undefined ? GS_blobSha(g.work[f]) : null, x = g.index[f] || null, h = H[f] || null, sh = v => v ? GS_short(v) : 'absent';
    nodes['w' + i] = { x: 140, y, label: f, w: 170, sub: sh(w) + (w && w !== x ? (x ? ' · modified' : ' · untracked') : ''), kind: 'n', state: !w ? 'off' : w !== x ? 'warn' : 'ok' };
    nodes['i' + i] = { x: 400, y, label: f, w: 170, sub: sh(x) + (x && x !== h ? ' · staged' : ''), kind: 'a', state: !x ? 'off' : x !== h ? 'active' : 'ok' };
    nodes['h' + i] = { x: 660, y, label: f, w: 170, sub: sh(h), kind: 'c', state: h ? 'ok' : 'off' };
    edges.push(['w' + i, 'i' + i, { label: 'add', dash: w === x }], ['i' + i, 'h' + i, { label: 'commit', dash: x === h }]);
  });
  return { nodes, edges, vars: { branch: g.head, HEAD: GS_head(g) ? GS_short(GS_head(g)) : '–' } };
}
const G1_stage = {
  id: 'git-staging', title: 'The working tree, the index and HEAD', mins: 12,
  goal: 'move changes between the working tree, the index and HEAD on purpose, and commit exactly what you mean.',
  cards: [
    { t: 'read', h: 'You committed a debug line. Again.',
      body: 'You fix a bug in cart.js, add a `console.log` to check it, run `git commit -am "Fix totals"` and push. The log line ships.\n\nGit has a step between your files and a commit, and it exists for exactly this. There are three versions of every file:\n\n- the [[working tree]]: the file on disk you edit;\n- the [[index]] (staging area): the version that **will** go into the next commit;\n- [[HEAD]]: the version in the last commit.\n\n`git add` copies a file from the working tree into the index. `git commit` turns the index into a commit. `git status` and `git diff` compare these three pairwise.',
      points: ['`git diff` = working tree vs index (unstaged changes)', '`git diff --staged` = index vs HEAD (what will be committed)', '`git add` [[staged|stages]] the file as it is **now**; later edits are not included', '`git restore` and `git restore --staged` move changes back the other way'],
      analogy: 'Packing a box to post. Your desk is the working tree, the open box is the index, and the sealed parcel is the commit. You choose what goes in the box before you seal it.' },
    { t: 'viz', h: 'One file, three versions', body: 'cart.js is committed. You fix the bug, stage it, then add a TODO line.',
      nodes: {
        w: { x: 130, y: 150, label: 'Working tree', w: 170, sub: 'v1', kind: 'n' },
        i: { x: 400, y: 150, label: 'Index', w: 170, sub: 'v1', kind: 'a' },
        h: { x: 670, y: 150, label: 'HEAD', w: 170, sub: 'v1', kind: 'c' },
        st: { x: 400, y: 290, label: 'git status -s', w: 200, sub: 'clean', shape: 'pill', kind: 'b', state: 'ok' }
      },
      edges: [['w', 'i', { label: 'git add' }], ['i', 'h', { label: 'git commit' }]],
      steps: [
        { cap: 'Right after a commit, all three versions are the same blob. `git status` says "nothing to commit, working tree clean".', do: [] },
        { cap: 'You fix the bug in your editor. Only the working tree changes. `git diff` shows the fix; `git status -s` prints ` M cart.js` (second column: unstaged).', do: [['set', 'w', { sub: 'v2 (fix)', state: 'warn' }], ['set', 'st', { sub: ' M cart.js', state: 'warn' }]] },
        { cap: '`git add cart.js` stages v2. Now `git diff` is empty, `git diff --staged` shows the fix, and status says `M  cart.js` (first column: staged).', do: [['send', 'w', 'i', 'blob v2'], ['set', 'w', { state: 'ok' }], ['set', 'i', { sub: 'v2', state: 'active' }], ['set', 'st', { sub: 'M  cart.js', state: 'ok' }]] },
        { cap: 'You add a TODO line. The working tree has v3, the index still has v2. Status shows `MM cart.js`: staged **and** modified.', do: [['set', 'w', { sub: 'v3 (fix + TODO)', state: 'warn' }], ['set', 'st', { sub: 'MM cart.js', state: 'warn' }]] },
        { cap: '`git commit` commits the index: v2, the fix without the TODO. v3 stays in your working tree as an unstaged change.', do: [['send', 'i', 'h', 'commit v2', 'ok'], ['set', 'h', { sub: 'v2', state: 'ok' }], ['set', 'i', { state: 'ok' }], ['set', 'st', { sub: ' M cart.js', state: 'warn' }]] },
        { cap: '`git restore cart.js` copies the index version back over the working tree: the TODO is gone and the file is clean again.', do: [['send', 'i', 'w', 'restore'], ['set', 'w', { sub: 'v2', state: 'ok' }], ['set', 'st', { sub: 'clean', state: 'ok' }]] }
      ],
      predict: { at: 4, q: 'The index has v2 and the working tree has v3. You run git commit -m "Fix". What is in the commit?', options: ['v2, the staged version', 'v3, the file on disk', 'Both, as two commits', 'Nothing: Git refuses with MM'], answer: 0, why: 'A commit is made from the index, never straight from your files. `git commit -a` would first stage tracked files (giving v3), which is how debug lines sneak in.' } },
    { t: 'quiz', q: 'git status -s prints " M README.md" (a space, then M). What does that mean?',
      options: ['README.md changed in the working tree but the change is not staged', 'README.md is staged and will be committed', 'README.md is new and untracked', 'README.md has a merge conflict'], answer: 0,
      why: 'The first column is the index (staged) and the second is the working tree. A space then M means "unchanged in the index, modified on disk".',
      whyNot: { 1: 'That would be "M " with M in the first column.', 2: 'Untracked files show as "??".', 3: 'Conflicts show as "UU" (both modified).' } },
    { t: 'cmds', list: ['git status', 'git diff', 'git add', 'git restore', 'git commit', 'git ls-files', 'git clean', 'echo', 'cat', 'ls'] },
    { t: 'play', kind: 'terminal', h: 'Try it: commit only the fix',
      body: 'In `~/shop`, cart.js now has a real fix (it multiplies by quantity). You also changed README.md by accident and have a scratch file notes.txt. Commit only the fix.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop (main). You have edits. Look before you commit: git status.',
      init: () => {
        const s = { files: {}, exit: 0, g: null, log: [] };
        GS_setup(s, ['git init', 'echo "# Shop" > README.md', 'git add README.md', 'git commit -m "Add README"']);
        s.g.work['cart.js'] = G1_CART; GS_setup(s, ['git add cart.js', 'git commit -m "Add cart total"']);
        s.g.work['cart.js'] = G1_CART_FIX; s.g.work['README.md'] = '# Shop\nasdf\n'; s.g.work['notes.txt'] = 'ask Sam about VAT\n';
        s.statused = 0; s.diffed = null; s.log = []; return s;
      },
      cmds: G1_cmds(),
      try: ['git status', 'git diff', 'git add cart.js', 'git diff --staged', 'echo "// TODO: coupons" >> cart.js', 'git status -s', 'git restore README.md', 'git restore --staged cart.js', 'git commit -m "Count item quantity in totals"'],
      view: s => G1_areas(s.g),
      goals: [
        { text: 'Compare both ways: git diff (unstaged), then stage cart.js and run git diff --staged', check: s => !!(s.diffed && s.diffed.work && s.diffed.staged), solve: ['git diff', 'git add cart.js', 'git diff --staged'] },
        { text: 'Append a TODO line to cart.js after staging it, and find "MM" in git status -s', check: s => G1_saw(s, /^MM cart\.js$/m), solve: ['echo "// TODO: coupons" >> cart.js', 'git status -s'] },
        { text: 'Commit the fix only, then throw away the README edit and the TODO line', check: s => { const g = s.g, T = GS_tree(g, GS_head(g)); return GS_text(g, T['cart.js']) === G1_CART_FIX && g.work['README.md'] === GS_text(g, T['README.md']) && g.work['cart.js'] === G1_CART_FIX && !T['notes.txt']; }, solve: ['git commit -m "Count item quantity in totals"', 'git restore README.md cart.js'] }
      ],
      hints: ['git diff shows unstaged changes. After git add cart.js it is empty, and git diff --staged shows what will be committed.', 'echo "…" >> cart.js appends a line. Status -s now shows two columns: staged and modified.', 'git commit takes the index (the fix without the TODO). Then git restore <files> copies the index version back over your edits.'],
      done: 'You committed exactly the staged version and kept everything else out. The index is the place where you decide what a commit contains.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `git add .` and `git commit -am` by habit. They stage everything, including debug lines, half-done edits and, with `add .`, new files like `.env`.\n\n**Best practice:** look, then stage on purpose. Run `git status` and `git diff`, stage files by name, check `git diff --staged`, then commit. For a file with two unrelated changes, `git add -p` stages it hunk by hunk (it asks "Stage this hunk [y,n,q,a,d,s,e,?]?").\n\nTo undo, `git restore <file>` discards unstaged edits (they are gone for good: they were never stored) and `git restore --staged <file>` unstages but keeps the file as it is. Older tutorials use `git checkout -- <file>` and `git reset HEAD <file>` for the same two jobs.',
      points: ['`git commit -a` stages tracked files only; new files still need `git add`', '`git add -p` for partial staging', '`git restore` discards work that was never committed: there is no undo', 'Keep commits small and about one thing'] },
    { t: 'quiz', kind: 'multi', q: 'Which commands change the index? (choose all that apply)',
      options: ['git add cart.js', 'git restore --staged cart.js', 'git diff --staged', 'git restore cart.js', 'git commit -m "x"'], answer: [0, 1],
      whyNot: { 2: 'diff only reads and compares.', 3: 'Without --staged, restore copies the index into the working tree; the index is unchanged.', 4: 'commit reads the index to build a tree; afterwards the index equals HEAD but was not modified.' },
      why: '`add` writes to the index and `restore --staged` copies HEAD back into it. `diff` only reads; `restore` without --staged changes the working tree from the index; `commit` reads the index to make a tree and leaves it as it is.' },
    { t: 'recap', points: ['Three versions of each file: [[working tree]], [[index]], [[HEAD]].', '`git diff` is unstaged, `git diff --staged` is what will be committed.', 'A commit is made from the index, not from your files.', '`git restore` discards edits; `--staged` only unstages.'],
      cheat: [['git status -s', 'two columns: staged, unstaged'], ['git diff --staged', 'review before committing'], ['git add -p', 'stage part of a file'], ['git restore <file>', 'discard unstaged edits'], ['git restore --staged <file>', 'unstage, keep the edit'], ['git commit -am "msg"', 'stage tracked files and commit (careful)']] }
  ]
};

/* ---------- Lesson 3: refs, branches, HEAD ---------- */
const G1_refs = {
  id: 'git-refs', title: 'Branches are pointers: refs, HEAD and detached HEAD', mins: 11,
  goal: 'see that a branch is a 41-byte file holding a commit id, how HEAD picks the current branch, and how to keep work made on a detached HEAD.',
  cards: [
    { t: 'read', h: 'Branches are free. So why are people scared of them?',
      body: 'In older version control, a branch copied the whole project. In Git, a [[branch]] is a file such as `.git/refs/heads/main` that contains one commit id and a newline. Creating one writes 41 bytes. That is all.\n\nA [[ref]] is any such name. [[HEAD]] is the special one: normally `.git/HEAD` says `ref: refs/heads/main`, meaning "the current branch is main". When you commit, Git makes the commit with HEAD\'s commit as its parent, then moves **the branch HEAD names** to the new commit.\n\nIf HEAD holds a commit id instead of a branch name, you are in [[detached HEAD]]. New commits are made, but no branch moves to keep them. Switch away and they become un[[reachable]].',
      points: ['`git switch -c x` = create a ref and point HEAD at it', '`git log --oneline --graph --all` draws every ref', '`HEAD~2` = two parents back; `HEAD^2` = the second parent of a merge', 'A detached commit is not lost at once: the [[reflog]] remembers it'],
      analogy: 'Commits are pages in a book that only ever grows. Branches are sticky bookmarks, and HEAD is your finger saying which bookmark you are reading at.' },
    { t: 'viz', h: 'A commit moves the current branch, not HEAD', body: 'main has two commits. You create a branch and commit on it.',
      nodes: {
        c1: { x: 120, y: 200, label: 'A', w: 90, sub: 'Add README', kind: 'b' },
        c2: { x: 300, y: 200, label: 'B', w: 90, sub: 'Add cart', kind: 'b' },
        c3: { x: 500, y: 110, label: 'C', w: 90, sub: 'Add search', kind: 'b', state: 'off' },
        main: { x: 300, y: 310, label: 'main', w: 110, shape: 'pill', kind: 'a', state: 'ok' },
        feat: { x: 500, y: 310, label: 'search', w: 110, shape: 'pill', kind: 'a', state: 'off' },
        head: { x: 670, y: 310, label: 'HEAD', w: 180, sub: 'ref: refs/heads/main', shape: 'pill', kind: 'c', state: 'active' }
      },
      edges: [['c1', 'c2'], ['c2', 'c3', { dash: true }], ['main', 'c2'], ['feat', 'c2', { dash: true }], ['head', 'main']],
      steps: [
        { cap: '`.git/refs/heads/main` holds B\'s id. `.git/HEAD` holds `ref: refs/heads/main`. So the current commit is B.', do: [] },
        { cap: '`git switch -c search` writes a new ref pointing at B and rewrites HEAD to `ref: refs/heads/search`. No files change: both names point at the same commit.', do: [['set', 'feat', { state: 'ok' }], ['set', 'head', { sub: 'ref: refs/heads/search' }]] },
        { cap: 'You commit. Git makes C with parent B, then moves the ref HEAD names (search) to C. main stays at B.', do: [['set', 'c3', { state: 'active' }], ['send', 'c2', 'c3', 'parent'], ['set', 'feat', { sub: '→ C' }], ['note', 'main', 'still B']] },
        { cap: '`git switch --detach B` writes B\'s id straight into .git/HEAD. You are in [[detached HEAD]]: a commit now would move no branch.', do: [['set', 'head', { sub: 'B\'s id (detached)', state: 'warn' }]] },
        { cap: 'Commit there, and switching away leaves the new commit with no ref. Git warns you and prints `git branch <new-branch-name> <id>`. Do that, and the work has a name again.', do: [['note', 'head', 'git branch keep <id>'], ['set', 'head', { state: 'ok' }]] }
      ],
      predict: { at: 2, q: 'HEAD is on search, which points at B like main does. You commit C. What moves?', options: ['Only search moves to C', 'Both main and search move to C', 'HEAD moves to C and search stays', 'Nothing until you push'], answer: 0, why: 'Committing moves the branch HEAD names. HEAD itself still says "refs/heads/search", and main is a separate pointer that nobody touched.' } },
    { t: 'quiz', q: 'What does .git/HEAD contain while you are on branch main?',
      options: ['ref: refs/heads/main', 'The id of the latest commit on main', 'The name of the remote', 'A list of all branches'], answer: 0,
      why: 'HEAD is a symbolic ref: it names a branch. The branch file holds the commit id. Only in detached HEAD does .git/HEAD hold an id itself.',
      whyNot: { 1: 'That is in .git/refs/heads/main. HEAD points to the branch, not the commit.', 2: 'Remotes are in .git/config.', 3: 'Branches are separate files under refs/heads (or in packed-refs).' } },
    { t: 'cmds', list: ['cat', 'git branch', 'git switch', 'git log', 'git show', 'git rev-parse', 'git update-ref', 'git symbolic-ref', 'git show-ref', 'git shortlog', 'git commit', 'git add', 'echo', 'ls'] },
    { t: 'play', kind: 'terminal', h: 'Try it: read the refs, branch, and rescue a detached commit',
      body: '`~/shop` has three commits on main. Read the files behind the names, make a branch, then make a commit on a detached HEAD and keep it.',
      size: [800, 260], prompt: '$',
      welcome: '~/shop (main), 3 commits. Try cat .git/HEAD.',
      init: () => {
        const s = { files: {}, exit: 0, g: null, log: [] };
        GS_setup(s, ['git init', 'echo "# Shop" > README.md', 'git add README.md', 'git commit -m "Add README"', 'echo "total" > cart.js', 'git add cart.js', 'git commit -m "Add cart"', 'echo "pay" > pay.js', 'git add pay.js', 'git commit -m "Add payments"']);
        s.log = []; s.catHead = false; s.catRef = null; s.graphed = false; return s;
      },
      cmds: G1_cmds(),
      try: ['cat .git/HEAD', 'cat .git/refs/heads/main', 'git rev-parse HEAD~1', 'git switch -c search', 'echo "find" > search.js', 'git add search.js', 'git commit -m "Add search"', 'git log --oneline --graph --all', 'git switch --detach main~1', 'git branch -v'],
      view: s => G1_hist(s.g, { lost: true }),
      goals: [
        { text: 'Read .git/HEAD and the file of the branch it names', check: s => s.catHead && s.catRef === '.git/refs/heads/main', solve: ['cat .git/HEAD', 'cat .git/refs/heads/main'] },
        { text: 'Create a branch called search, commit on it, and draw the graph with --all', check: s => { const g = s.g, f = g.refs['refs/heads/search']; return !!f && f !== g.refs['refs/heads/main'] && G1_ran(s, /^git log .*--graph/) && G1_ran(s, /--all/); }, solve: ['git switch -c search', 'echo "find" > search.js', 'git add search.js', 'git commit -m "Add search"', 'git log --oneline --graph --all'] },
        { text: 'Detach at main~1, commit an idea there, and give it a branch before you leave', check: s => { const g = s.g; return !g.detached && Object.keys(g.refs).some(r => r.startsWith('refs/heads/') && !/\/(main|search)$/.test(r) && GS_subj(g, g.refs[r]) === 'Try an idea'); }, solve: ['git switch --detach main~1', 'echo "idea" > idea.txt', 'git add idea.txt', 'git commit -m "Try an idea"', 'git switch -c idea'] }
      ],
      hints: ['cat .git/HEAD prints "ref: refs/heads/main". cat that path under .git to see the id.', 'git switch -c search, then add and commit a file. git log --oneline --graph --all shows both refs.', 'git switch --detach main~1 puts an id in HEAD. Commit, then git switch -c idea names it (or git branch idea, then switch).'],
      done: 'Branches and HEAD are just tiny files pointing at commits. A detached commit is only "lost" if nothing points at it, and one command gives it a name.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** checking out a tag or an old commit to try something, committing, then switching back to main. The commits vanish from `git log`. Git did warn you: "Warning: you are leaving 1 commit behind, not connected to any of your branches".\n\n**Best practice:** before you commit, check you are on a branch (`git status` says "HEAD detached at …" otherwise). To experiment from an old commit, start a branch there: `git switch -c try-x v1.2`. If it already happened, the warning prints the exact `git branch <name> <id>` to run, and `git reflog` still knows the id.',
      points: ['`git branch -v` lists branches with their tip commits', '`git switch -` goes back to the previous branch', '`git branch -d x` refuses to delete unmerged work; `-D` forces it', 'Refs may be packed into .git/packed-refs, so do not edit ref files by hand'] },
    { t: 'read', h: 'switch and restore, not checkout',
      body: 'Also prefer `git switch` (branches) and `git restore` (files) over the old all-in-one `git checkout`. They were split in Git 2.23 because one command doing both caused accidents.' },
    { t: 'quiz', kind: 'order', q: 'Order what git commit does internally.',
      items: ['Write a tree object from the index', 'Write a commit object with that tree and HEAD\'s commit as parent', 'Move the branch that HEAD names to the new commit', 'Append an entry to the reflog'],
      why: 'Objects first, then the ref update (so a crash never leaves a ref pointing at a missing object), then the reflog records the move.' },
    { t: 'recap', points: ['A [[branch]] is a [[ref]]: a file holding one commit id.', '[[HEAD]] names the current branch; committing moves that branch.', '[[detached HEAD]] holds an id; commits there need a branch before you leave.', '`~` walks first parents, `^2` picks a merge\'s second parent.'],
      cheat: [['cat .git/HEAD', 'which branch HEAD names'], ['git switch -c <name>', 'create a branch and switch to it'], ['git log --oneline --graph --all', 'draw every branch'], ['git rev-parse HEAD~2', 'resolve a revision to an id'], ['git switch --detach <rev>', 'look at an old commit'], ['git branch <name> <id>', 'name a commit so it is kept']] }
  ]
};

const G1 = { title: 'Inside Git', desc: 'Stage 1. The object database and hashes; the working tree, the index and HEAD; branches as refs and detached HEAD.', lessons: [G1_objects, G1_stage, G1_refs] };
