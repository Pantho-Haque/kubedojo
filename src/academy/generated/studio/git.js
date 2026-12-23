/* eslint-disable */
// Generated from content/academy/git/ (glossary.js, gitsim.js, gitcmd.js, m1.js, m2.js, m3.js, m4.js, commands.js, course.js) by scripts/build-academy.mjs. Do not edit.
// Shared glossary for every Git lesson file. Link terms in text with [[term]] or [[term|shown text]].
// Facts checked against git 2.56.0 (git --version, the man pages and real command output) and git-scm.com/docs, December 2026.
const GLOSSARY = {
  'object database': 'The folder .git/objects. Git stores every version of every file, every folder listing and every commit here, each under the hash of its content.',
  'object': 'One entry in the object database: a blob, a tree, a commit or an annotated tag. Objects never change: new content means a new object with a new hash.',
  'blob': 'An object holding the bytes of one file, with no name and no permissions. Two files with the same content share one blob.',
  'tree': 'An object that lists a folder: for each entry a mode (100644 for a normal file), a name and the hash of a blob or a sub-tree.',
  'commit': 'An object that points to one tree (the whole project at that moment), to its parent commits, and records the author, committer, dates and message.',
  'object id': 'The hash that names an object: SHA-1 of a short header ("blob 6\\0") plus the content. 40 hex digits; any unique prefix of 4 or more works as a short form.',
  'SHA-1': 'The hash function that names objects in most repositories. Git 3.0 is planned to switch new repositories to SHA-256; you can already create one with git init --object-format=sha256.',
  'plumbing': 'Git\'s low-level commands with stable output for scripts: hash-object, cat-file, rev-parse, update-ref. The everyday commands (add, commit, switch) are called porcelain.',
  'working tree': 'The files you see and edit in the project folder. Git compares them with the index to find unstaged changes.',
  'index': 'The staging area: the file .git/index, which lists the exact blob that will go into each path of the next commit. git add writes to it; git commit turns it into a tree.',
  'staged': 'A change copied into the index with git add. It goes into the next commit even if you edit the file again afterwards.',
  'untracked': 'A file in the working tree that is not in the index and not ignored. Git does not commit it, stash it (without -u) or delete it with reset --hard.',
  'ref': 'A name that points to an object id, stored as a small text file such as .git/refs/heads/main (or packed into .git/packed-refs).',
  'branch': 'A ref under refs/heads/ that points to one commit. Committing on a branch moves the ref to the new commit. Creating a branch costs 41 bytes.',
  'HEAD': 'The file .git/HEAD. Normally it names the current branch ("ref: refs/heads/main"); in detached HEAD it holds a commit id directly. New commits are added on top of it.',
  'detached HEAD': 'HEAD points straight at a commit, not at a branch. You can look around and even commit, but no branch moves, so new commits are easy to lose.',
  'reachable': 'A commit is reachable if you can walk to it from some ref by following parent links. Unreachable objects are eventually deleted by garbage collection.',
  'fast-forward': 'A merge where the current branch is an ancestor of the other one. Git just moves the branch ref forward; no new commit is made.',
  'merge base': 'The best common ancestor of two commits. A three-way merge compares both sides against it. git merge-base A B prints it.',
  'three-way merge': 'Combining two lines of work by comparing each side with their merge base. A change on one side wins; the same region changed on both sides is a conflict.',
  'merge commit': 'A commit with two (or more) parents, made by a non-fast-forward merge. git log --graph draws it where the lines join.',
  'merge conflict': 'Both sides changed the same lines differently. Git writes both versions into the file between <<<<<<<, ======= and >>>>>>> markers, and stops until you fix it, git add it and commit.',
  'rebase': 'Replaying your commits one by one on top of another commit. Each replayed commit gets a new parent, so a new id. The old commits still exist until garbage collection.',
  'interactive rebase': 'git rebase -i: an editor lists your commits as "pick" lines that you can reorder or change to reword, edit, squash, fixup or drop before they are replayed.',
  'amend': 'git commit --amend replaces the last commit with a new one (new id) that has the current index and, optionally, a new message.',
  'reset': 'git reset moves the current branch to another commit. --soft keeps the index and files, --mixed (the default) resets the index, --hard resets index and files too.',
  'revert': 'git revert makes a new commit that undoes an earlier one. History is only added to, so it is safe on branches other people have pulled.',
  'reflog': 'A local log of every position HEAD (and each branch) has had: commits, resets, rebases, switches. Entries expire after 90 days by default (30 for unreachable ones).',
  'garbage collection': 'git gc packs objects and deletes unreachable ones once their reflog entries have expired. Until then a "lost" commit can be recovered.',
  'remote': 'A named URL of another copy of the repository, usually origin. git remote -v lists them.',
  'remote-tracking branch': 'A ref like origin/main, stored under refs/remotes/. It records where the branch on the remote was the last time you fetched. Only fetch, pull and push move it.',
  'upstream': 'The remote branch your local branch tracks, set by git push -u or git switch on a remote branch. It lets git status count ahead/behind and lets git pull and git push run without arguments.',
  'fetch': 'Download new commits and move the remote-tracking branches. Your own branches and files are untouched.',
  'pull': 'git fetch followed by integrating the upstream branch into the current one: a merge, a rebase (--rebase) or only a fast-forward (--ff-only).',
  'push': 'Upload commits and move a branch on the remote. Refused unless it is a fast-forward of the remote branch, or you force it.',
  'force-with-lease': 'git push --force-with-lease overwrites the remote branch only if it still points where your remote-tracking branch says. It protects work you have not seen, but a plain fetch updates that expectation.',
  'stash': 'A stack of saved, uncommitted changes. git stash saves tracked changes and cleans the working tree; git stash pop puts them back. Untracked files need -u.',
  'cherry-pick': 'Apply the change one commit introduced as a new commit on the current branch. The new commit has the same message but a new id.',
  'bisect': 'A binary search through history for the commit that introduced a bug. You mark one good and one bad commit; Git checks out the middle until one commit is left.',
  'gitignore': 'A .gitignore file lists glob patterns for untracked files Git should not show or add. It has no effect on files that are already tracked.',
  'alias': 'A shortcut defined in config: git config --global alias.st status lets you type git st.',
  'hook': 'A script in .git/hooks (or the folder in core.hooksPath) that Git runs at certain moments, such as pre-commit or pre-push. A non-zero exit stops the action. Hooks are not cloned.',
  'tag': 'A ref under refs/tags/ that names a commit for good, usually a release. An annotated tag (-a -m) is its own object with a message and tagger.',
  'Conventional Commits': 'A message style such as "feat(cart): add coupons" or "fix: round totals" that tools use to make changelogs and pick version numbers.'
};

;
// A small Git that stores real objects: SHA-1 over Git's own blob/tree/commit formats, so hashes match git 2.56
// for the same content, author and date. Output wording copied from git 2.56 (December 2026). Every top-level name starts with GS_.
// Simplifications: flat trees (no folders), mode 100644 only, one remote called origin, one fixed author and clock.
const GS_DATE = 1765000000, GS_DATESTR = 'Sat Dec 6 05:46:40 2025 +0000', GS_WHO = 'You <you@example.com>';
const GS_URL = 'github.com:acme/shop.git', GS_PATH = '/Users/you/shop';
const GS_url = g => (g.remote && g.remote.url) || GS_URL; // the lab's one remote is called origin; git remote add can give it another address

/* ---------- hashing ---------- */
function GS_utf8(str) { const s = unescape(encodeURIComponent(str)), b = new Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
function GS_sha1(bytes) {
  const msg = bytes.slice(), bits = bytes.length * 8; msg.push(0x80); while (msg.length % 64 !== 56) msg.push(0);
  const hi = Math.floor(bits / 0x100000000), lo = bits >>> 0;
  msg.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
  let h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0; const w = new Array(80);
  for (let off = 0; off < msg.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = (msg[off + 4 * i] << 24) | (msg[off + 4 * i + 1] << 16) | (msg[off + 4 * i + 2] << 8) | msg[off + 4 * i + 3];
    for (let i = 16; i < 80; i++) { const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >>> 31); }
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      const f = i < 20 ? (b & c) | (~b & d) : i < 40 ? b ^ c ^ d : i < 60 ? (b & c) | (b & d) | (c & d) : b ^ c ^ d;
      const k = i < 20 ? 0x5A827999 : i < 40 ? 0x6ED9EBA1 : i < 60 ? 0x8F1BBCDC : 0xCA62C1D6;
      const t = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0; e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = t;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0;
  }
  return [h0, h1, h2, h3, h4].map(h => (h >>> 0).toString(16).padStart(8, '0')).join('');
}
const GS_hashRaw = (type, body) => GS_sha1(GS_utf8(type + ' ' + body.length + '\0').concat(body));
const GS_blobSha = text => GS_hashRaw('blob', GS_utf8(text));
const GS_hexBytes = h => { const b = []; for (let i = 0; i < 40; i += 2) b.push(parseInt(h.slice(i, i + 2), 16)); return b; };
const GS_treeBytes = map => Object.keys(map).sort().reduce((acc, n) => acc.concat(GS_utf8('100644 ' + n + '\0'), GS_hexBytes(map[n])), []);
const GS_commitText = (tree, parents, msg, bare) => 'tree ' + tree + '\n' + parents.map(p => 'parent ' + p + '\n').join('') + 'author ' + GS_WHO + ' ' + GS_DATE + ' +0000\ncommitter ' + GS_WHO + ' ' + GS_DATE + ' +0000\n\n' + msg + (bare ? '' : '\n');

/* ---------- the repository ---------- */
function GS_new() { return { objs: {}, seq: 0, refs: {}, head: 'main', detached: null, index: {}, conflicts: {}, work: {}, reflog: [], op: null, stash: [], upstream: {}, config: {}, remote: null, known: {}, bisect: null, orig: null, blog: {} }; }
const GS_putBlob = (g, text) => { const h = GS_blobSha(text); if (!g.objs[h]) g.objs[h] = { type: 'blob', text }; return h; };
const GS_putTree = (g, map) => { const h = GS_hashRaw('tree', GS_treeBytes(map)); if (!g.objs[h]) g.objs[h] = { type: 'tree', map: Object.assign({}, map) }; return h; };
function GS_putCommit(g, map, parents, msg, local = true, bare = false) {
  const tree = GS_putTree(g, map), text = GS_commitText(tree, parents, msg, bare), bytes = GS_utf8(text), h = GS_hashRaw('commit', bytes);
  if (!g.objs[h]) g.objs[h] = { type: 'commit', tree, parents: parents.slice(), msg, bare, seq: ++g.seq, size: bytes.length };
  if (local) g.known[h] = true;
  return h;
}
const GS_head = g => g.detached || g.refs['refs/heads/' + g.head] || null;
const GS_tree = (g, c) => c ? g.objs[g.objs[c].tree].map : {};
const GS_text = (g, h) => h === undefined ? undefined : g.objs[h].text;
const GS_short = h => h.slice(0, 7);
const GS_subj = (g, c) => g.objs[c].msg.split('\n')[0];
const GS_setHead = (g, sha) => { if (g.detached) g.detached = sha; else g.refs['refs/heads/' + g.head] = sha; };
// HEAD's reflog gets every move; a branch's own reflog (git reflog show <branch>) only the moves of that branch: not checkouts, and a rebase writes one summary line when it finishes.
const GS_blog = (g, br, sha, msg) => { g.blog = g.blog || {}; (g.blog[br] = g.blog[br] || []).unshift({ sha, msg }); };
const GS_log = (g, sha, msg, bmsg) => { g.reflog.unshift({ sha, msg }); const m = bmsg !== undefined ? bmsg : /^(checkout|rebase)/.test(msg) ? null : msg; if (m != null && !g.detached) GS_blog(g, g.head, sha, m); };
function GS_anc(g, c) { const seen = new Set(), st = c ? [c] : []; while (st.length) { const x = st.pop(); if (seen.has(x)) continue; seen.add(x); for (const p of g.objs[x].parents) st.push(p); } return seen; }
const GS_isAnc = (g, a, b) => !!a && GS_anc(g, b).has(a);
function GS_base(g, a, b) { const A = GS_anc(g, a); let best = null; for (const x of GS_anc(g, b)) if (A.has(x) && (!best || g.objs[x].seq > g.objs[best].seq)) best = x; return best; }
const GS_peel = (g, h) => h && g.objs[h] && g.objs[h].type === 'tag' ? g.objs[h].obj : h;
function GS_resolve(g, rev, peel = true) {
  if (!rev) return null;
  let m = /^(.*)\^\{tree\}$/.exec(rev);
  if (m) { const c = GS_resolve(g, m[1]); return c && g.objs[c].type === 'commit' ? g.objs[c].tree : null; }
  m = /^([^:]*):(.+)$/.exec(rev);
  if (m) { const c = GS_resolve(g, m[1] || 'HEAD'); return (c && g.objs[c].type === 'commit' && GS_tree(g, c)[m[2]]) || null; }
  m = /^(.*)@\{(\d+)\}$/.exec(rev); if (m) { const nm = m[1] || (g.detached ? 'HEAD' : g.head), log = nm === 'HEAD' || nm === '@' ? g.reflog : (g.blog || {})[nm.replace(/^refs\/heads\//, '')] || []; return log[+m[2]] ? log[+m[2]].sha : null; }
  m = /^(.+?)((?:[~^]\d*)+)$/.exec(rev);
  if (m) {
    let c = GS_resolve(g, m[1]);
    for (const op of m[2].match(/[~^]\d*/g)) {
      if (!c || g.objs[c].type !== 'commit') return null;
      const n = op.length > 1 ? +op.slice(1) : 1;
      if (op[0] === '~') { for (let i = 0; i < n && c; i++) c = g.objs[c].parents[0] || null; } else if (n) c = g.objs[c].parents[n - 1] || null;
    }
    return c;
  }
  if (rev === 'HEAD' || rev === '@') return GS_head(g);
  if (rev === 'ORIG_HEAD') return g.orig;
  for (const r of ['refs/heads/' + rev, 'refs/tags/' + rev, 'refs/remotes/' + rev, rev]) if (g.refs[r]) return peel ? GS_peel(g, g.refs[r]) : g.refs[r];
  if (/^[0-9a-f]{4,40}$/.test(rev)) { const hits = Object.keys(g.objs).filter(h => h.startsWith(rev)); if (hits.length === 1) return hits[0]; }
  return null;
}
const GS_commitish = (g, rev) => { const c = GS_resolve(g, rev); return c && g.objs[c].type === 'commit' ? c : null; };

/* ---------- ignore rules ---------- */
function GS_glob(pat, p) {
  const q = pat.replace(/^\//, '');
  if (q.endsWith('/')) return p.startsWith(q);
  const re = new RegExp('^' + q.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');
  return q.includes('/') ? re.test(p) : re.test(p.split('/').pop());
}
function GS_ignoreRule(g, p) {
  const txt = g.work['.gitignore']; if (txt === undefined) return null; let hit = null;
  txt.split('\n').forEach((l, i) => { const t = l.trim(); if (!t || t[0] === '#') return; const neg = t[0] === '!'; if (GS_glob(neg ? t.slice(1) : t, p)) hit = neg ? null : { line: i + 1, pat: t }; });
  return hit;
}

/* ---------- comparing trees ---------- */
const GS_lines = t => t === undefined || t === '' ? [] : t.replace(/\n$/, '').split('\n');
function GS_lcs(a, b) {
  const n = a.length, m = b.length, L = []; for (let i = 0; i <= n; i++) L.push(new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { out.push([' ', a[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(['-', a[i++]]); else out.push(['+', b[j++]]); }
  while (i < n) out.push(['-', a[i++]]); while (j < m) out.push(['+', b[j++]]);
  return out;
}
function GS_fileDiff(p, aText, bText, aSha, bSha) {
  const ops = GS_lcs(GS_lines(aText), GS_lines(bText)), ch = ops.map((o, k) => o[0] !== ' ' ? k : -1).filter(k => k >= 0);
  let out = 'diff --git a/' + p + ' b/' + p + '\n';
  if (aText === undefined) out += 'new file mode 100644\nindex 0000000..' + GS_short(bSha) + '\n--- /dev/null\n+++ b/' + p + '\n';
  else if (bText === undefined) out += 'deleted file mode 100644\nindex ' + GS_short(aSha) + '..0000000\n--- a/' + p + '\n+++ /dev/null\n';
  else out += 'index ' + GS_short(aSha) + '..' + GS_short(bSha) + ' 100644\n--- a/' + p + '\n+++ b/' + p + '\n';
  if (!ch.length) return out.replace(/\n$/, '');
  const groups = []; let st = Math.max(0, ch[0] - 3), en = Math.min(ops.length - 1, ch[0] + 3);
  for (const k of ch.slice(1)) { if (k - 3 <= en + 1) en = Math.min(ops.length - 1, k + 3); else { groups.push([st, en]); st = Math.max(0, k - 3); en = Math.min(ops.length - 1, k + 3); } }
  groups.push([st, en]);
  const r = (s0, c) => c === 1 ? String(s0) : c === 0 ? (s0 - 1) + ',0' : s0 + ',' + c;
  for (const [s0, e0] of groups) {
    let a = 1, b = 1; for (let k = 0; k < s0; k++) { if (ops[k][0] !== '+') a++; if (ops[k][0] !== '-') b++; }
    const seg = ops.slice(s0, e0 + 1);
    const fn = ops.slice(0, s0).filter(o => o[0] !== '+').map(o => o[1]).reverse().find(l => /^[A-Za-z_$]/.test(l)); // git names the last line above the hunk that looks like a function header
    out += '@@ -' + r(a, seg.filter(o => o[0] !== '+').length) + ' +' + r(b, seg.filter(o => o[0] !== '-').length) + ' @@' + (fn ? ' ' + fn.slice(0, 80) : '') + '\n' + seg.map(o => o[0] + o[1]).join('\n') + '\n';
  }
  return out.replace(/\n$/, '');
}
function GS_stat(g, A, B) {
  let files = 0, ins = 0, del = 0; const rows = [], modes = [];
  for (const p of [...new Set([...Object.keys(A), ...Object.keys(B)])].sort()) {
    if (A[p] === B[p]) continue; files++;
    const ops = GS_lcs(GS_lines(GS_text(g, A[p])), GS_lines(GS_text(g, B[p]))), i = ops.filter(o => o[0] === '+').length, d = ops.filter(o => o[0] === '-').length;
    ins += i; del += d; rows.push([p, i + d, '+'.repeat(i) + '-'.repeat(d)]);
    if (!(p in A)) modes.push(' create mode 100644 ' + p); if (!(p in B)) modes.push(' delete mode 100644 ' + p);
  }
  const pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const summary = files ? ' ' + pl(files, 'file') + ' changed' + (ins ? ', ' + pl(ins, 'insertion') + '(+)' : '') + (del ? ', ' + pl(del, 'deletion') + '(-)' : '') : '';
  const w = Math.max(0, ...rows.map(x => x[0].length));
  return { files, summary, diffstat: rows.map(x => ' ' + x[0].padEnd(w) + ' | ' + x[1] + ' ' + x[2]).join('\n'), modes };
}
function GS_changes(g) {
  const H = GS_tree(g, GS_head(g)), I = g.index, W = g.work, staged = [], unstaged = [], untracked = [];
  for (const p of [...new Set([...Object.keys(H), ...Object.keys(I)])].sort()) { if (g.conflicts[p]) continue; if (!(p in I)) staged.push(['D', p]); else if (!(p in H)) staged.push(['A', p]); else if (H[p] !== I[p]) staged.push(['M', p]); }
  for (const p of Object.keys(I).sort()) { if (g.conflicts[p]) continue; if (!(p in W)) unstaged.push(['D', p]); else if (GS_blobSha(W[p]) !== I[p]) unstaged.push(['M', p]); }
  const ignored = [];
  for (const p of Object.keys(W).sort()) if (!(p in I) && !g.conflicts[p]) (GS_ignoreRule(g, p) ? ignored : untracked).push(p);
  return { staged, unstaged, untracked, ignored, conflicts: Object.keys(g.conflicts).sort() };
}
const GS_dirty = g => { const c = GS_changes(g); return [...new Set(c.staged.concat(c.unstaged).map(x => x[1]))]; };

/* ---------- moving trees around ---------- */
function GS_checkout(g, from, to) {
  const A = GS_tree(g, from), B = GS_tree(g, to);
  for (const p of Object.keys(A)) if (!(p in B)) { delete g.work[p]; delete g.index[p]; }
  for (const p of Object.keys(B)) if (A[p] !== B[p] || !(p in g.index)) { g.work[p] = GS_text(g, B[p]); g.index[p] = B[p]; }
}
function GS_hardTo(g, c) {
  for (const p of Object.keys(g.index).concat(Object.keys(g.conflicts))) delete g.work[p];
  g.index = {}; g.conflicts = {}; const T = GS_tree(g, c);
  for (const p of Object.keys(T)) { g.index[p] = T[p]; g.work[p] = GS_text(g, T[p]); }
}
function GS_blocked(g, to, verb) {
  const A = GS_tree(g, GS_head(g)), B = GS_tree(g, to);
  const local = GS_dirty(g).filter(p => A[p] !== B[p]), untracked = Object.keys(g.work).filter(p => !(p in g.index) && p in B && GS_blobSha(g.work[p]) !== B[p]);
  if (local.length) return 'error: Your local changes to the following files would be overwritten by ' + verb + ':\n' + local.map(p => '\t' + p).join('\n') + '\nPlease commit your changes or stash them before you ' + (verb === 'checkout' ? 'switch branches' : verb) + '.\nAborting';
  if (untracked.length) return 'error: The following untracked working tree files would be overwritten by ' + verb + ':\n' + untracked.map(p => '\t' + p).join('\n') + '\nPlease move or remove them before you ' + (verb === 'checkout' ? 'switch branches' : verb) + '.\nAborting';
  return null;
}
// Three-way merge of one file, line by line when the line counts match; otherwise the whole file.
function GS_merge3(base, ours, theirs, label, oursLabel = 'HEAD') {
  if (ours === theirs) return { text: ours }; if (base === ours) return { text: theirs }; if (base === theirs) return { text: ours };
  const B = GS_lines(base), O = GS_lines(ours), T = GS_lines(theirs);
  if (base !== undefined && ours !== undefined && theirs !== undefined && B.length === O.length && B.length === T.length) {
    const out = []; let conflict = false, run = null;
    const flush = () => { if (run) { out.push('<<<<<<< ' + oursLabel, ...run.o, '=======', ...run.t, '>>>>>>> ' + label); run = null; } };
    for (let i = 0; i < B.length; i++) {
      if (O[i] === T[i] || T[i] === B[i]) { flush(); out.push(O[i]); } else if (O[i] === B[i]) { flush(); out.push(T[i]); }
      else { conflict = true; run = run || { o: [], t: [] }; run.o.push(O[i]); run.t.push(T[i]); }
    }
    flush(); return { text: out.join('\n') + '\n', conflict };
  }
  return { text: '<<<<<<< ' + oursLabel + '\n' + O.map(x => x + '\n').join('') + '=======\n' + T.map(x => x + '\n').join('') + '>>>>>>> ' + label + '\n', conflict: true };
}
function GS_mergeTrees(g, baseC, oursC, theirsC, label, oursLabel) {
  const B = GS_tree(g, baseC), O = GS_tree(g, oursC), T = GS_tree(g, theirsC), tree = {}, conflicts = {}, msgs = [];
  for (const p of [...new Set([...Object.keys(B), ...Object.keys(O), ...Object.keys(T)])].sort()) {
    const b = B[p], o = O[p], t = T[p];
    if (o === t) { if (o) tree[p] = o; continue; } if (b === o) { if (t) tree[p] = t; continue; } if (b === t) { if (o) tree[p] = o; continue; }
    msgs.push('Auto-merging ' + p);
    const r = GS_merge3(GS_text(g, b), GS_text(g, o), GS_text(g, t), label, oursLabel);
    if (r.conflict) { conflicts[p] = r.text; msgs.push('CONFLICT (content): Merge conflict in ' + p); if (o) tree[p] = o; } else tree[p] = GS_putBlob(g, r.text);
  }
  return { tree, conflicts, msgs };
}
const GS_applyConflicts = (g, tree, conflicts) => { for (const p of Object.keys(tree)) { g.index[p] = tree[p]; } for (const [p, text] of Object.entries(conflicts)) { g.work[p] = text; g.conflicts[p] = true; } };

/* ---------- log and graph ---------- */
function GS_decor(g, c) {
  const out = [], headRef = g.detached ? null : 'refs/heads/' + g.head;
  if (GS_head(g) === c) out.push(g.detached ? 'HEAD' : 'HEAD -> ' + g.head);
  for (const [r, h] of Object.entries(g.refs).sort().reverse()) {
    if (r === headRef && !g.detached && GS_head(g) === c) continue;
    if (r.startsWith('refs/heads/') && h === c) out.push(r.slice(11));
    else if (r.startsWith('refs/remotes/') && h === c) out.push(r.slice(13));
    else if (r.startsWith('refs/tags/') && GS_peel(g, h) === c) out.push('tag: ' + r.slice(10));
  }
  return out.length ? ' (' + out.join(', ') + ')' : '';
}
// --graph implies --topo-order: no parent before all its children, and a merge's later parents first (git pops a LIFO stack).
function GS_topo(g, list) {
  const inset = new Set(list), deg = new Map(list.map(c => [c, 0])), out = [];
  for (const c of list) for (const p of g.objs[c].parents) if (inset.has(p)) deg.set(p, deg.get(p) + 1);
  const st = list.filter(c => !deg.get(c)).reverse();
  while (st.length) { const c = st.pop(); out.push(c); for (const p of g.objs[c].parents) if (inset.has(p)) { deg.set(p, deg.get(p) - 1); if (!deg.get(p)) st.push(p); } }
  return out;
}
function GS_revList(g, tips, excl) {
  const X = new Set(); for (const e of excl) for (const a of GS_anc(g, e)) X.add(a);
  const all = new Set(); for (const t of tips) for (const a of GS_anc(g, t)) if (!X.has(a)) all.add(a);
  return [...all].sort((a, b) => g.objs[b].seq - g.objs[a].seq);
}
function GS_graph(g, list, line) {
  const lanes = [], out = [];
  for (const c of list) {
    let col = lanes.indexOf(c); if (col < 0) { col = lanes.length; lanes.push(c); }
    const ps = g.objs[c].parents.filter(p => list.includes(p));
    const mark = lanes.map((x, i) => i === col ? '*' : '|').join(' ');
    out.push(mark + (ps.length > 1 ? '  ' : '') + ' ' + line(c));
    if (ps.length) lanes[col] = ps[0]; else lanes.splice(col, 1);
    if (ps.length > 1) { if (!lanes.includes(ps[1])) { lanes.splice(col + 1, 0, ps[1]); out.push(lanes.map((x, i) => i === col ? '|\\' : i === col + 1 ? '' : '|').filter(x => x !== '').join(' ') + '  '); } }
    for (let i = lanes.length - 1; i > 0; i--) { const j = lanes.indexOf(lanes[i]); if (j < i) { lanes.splice(i, 1); out.push(lanes.map((x, k) => k === j ? '|/' : '|').join(' ').replace(/\|\/ \|/, '|/|') + '  '); } }
  }
  return out.join('\n').replace(/^\*  /gm, '*  ');
}
const GS_indent = msg => msg.split('\n').map(l => '    ' + l).join('\n'); // git indents every message line, blank ones too
const GS_long = (g, c, decorate) => 'commit ' + c + (decorate ? GS_decor(g, c) : '') + '\n' + (g.objs[c].parents.length > 1 ? 'Merge: ' + g.objs[c].parents.map(GS_short).join(' ') + '\n' : '') + 'Author: ' + GS_WHO + '\nDate:   ' + GS_DATESTR + '\n\n' + GS_indent(g.objs[c].msg);
// One commit in a named log format (--pretty=<name>). opts: { abbrev, decorate }.
function GS_pretty(g, c, style, o = {}) {
  const ob = g.objs[c], id = o.abbrev ? GS_short(c) : c, dec = o.decorate ? GS_decor(g, c) : '', subj = GS_subj(g, c);
  const hdr = 'commit ' + id + dec + '\n' + (ob.parents.length > 1 ? 'Merge: ' + ob.parents.map(GS_short).join(' ') + '\n' : '');
  if (style === 'oneline') return id + dec + ' ' + subj;
  if (style === 'short') return hdr + 'Author: ' + GS_WHO + '\n\n    ' + subj;
  if (style === 'full') return hdr + 'Author: ' + GS_WHO + '\nCommit: ' + GS_WHO + '\n\n' + GS_indent(ob.msg);
  if (style === 'fuller') return hdr + 'Author:     ' + GS_WHO + '\nAuthorDate: ' + GS_DATESTR + '\nCommit:     ' + GS_WHO + '\nCommitDate: ' + GS_DATESTR + '\n\n' + GS_indent(ob.msg);
  if (style === 'raw') return 'commit ' + id + '\ntree ' + ob.tree + '\n' + ob.parents.map(x => 'parent ' + x + '\n').join('') + 'author ' + GS_WHO + ' ' + GS_DATE + ' +0000\ncommitter ' + GS_WHO + ' ' + GS_DATE + ' +0000\n\n' + GS_indent(ob.msg);
  return hdr + 'Author: ' + GS_WHO + '\nDate:   ' + GS_DATESTR + '\n\n' + GS_indent(ob.msg);
}
// --format=<string>: the placeholders git documents under "PRETTY FORMATS" that need no clock or terminal.
const GS_PRETTY_NAMES = ['oneline', 'short', 'medium', 'full', 'fuller', 'raw'];
function GS_expand(g, c, fmt, o = {}) {
  const ob = g.objs[c], dec = o.decorate ? GS_decor(g, c) : '', body = ob.msg.split('\n').slice(2).join('\n'), [name, mail] = ['You', 'you@example.com'];
  const map = { H: c, h: GS_short(c), T: ob.tree, t: GS_short(ob.tree), P: ob.parents.join(' '), p: ob.parents.map(GS_short).join(' '), an: name, ae: mail, aE: mail, cn: name, ce: mail, cE: mail,
    ad: GS_DATESTR, cd: GS_DATESTR, aD: 'Sat, 6 Dec 2025 05:46:40 +0000', cD: 'Sat, 6 Dec 2025 05:46:40 +0000', ai: '2025-12-06 05:46:40 +0000', ci: '2025-12-06 05:46:40 +0000', aI: '2025-12-06T05:46:40Z', cI: '2025-12-06T05:46:40Z',
    as: '2025-12-06', cs: '2025-12-06', at: String(GS_DATE), ct: String(GS_DATE), s: GS_subj(g, c), b: body ? body + '\n' : '', B: ob.msg + '\n', n: '\n', '%': '%', d: dec, D: dec.replace(/^ \(|\)$/g, ''), e: '' };
  return fmt.replace(/%(C\([^)]*\)|C(?:red|green|blue|yellow|cyan|magenta|white|black|reset)|an|ae|aE|ad|aD|ai|aI|as|at|cn|ce|cE|cd|cD|ci|cI|cs|ct|H|h|T|t|P|p|s|b|B|n|d|D|e|%)/g, (m, k) => (/^C/.test(k) ? '' : map[k]));
}
// What a commit changed against its first parent: sorted [status, path] pairs, and as a patch.
function GS_changed(g, c) { const A = GS_tree(g, g.objs[c].parents[0]), B = GS_tree(g, c); return [...new Set([...Object.keys(A), ...Object.keys(B)])].sort().filter(x => A[x] !== B[x]).map(x => [!(x in A) ? 'A' : !(x in B) ? 'D' : 'M', x, A[x], B[x]]); }
const GS_patch = (g, c) => GS_changed(g, c).map(([, x, a, b]) => GS_fileDiff(x, GS_text(g, a), GS_text(g, b), a, b)).join('\n');

/* ---------- small shell helpers ---------- */
function GS_argv(line) {
  const out = []; let cur = '', q = null, any = false;
  for (const ch of line) { if (q) { if (ch === q) q = null; else cur += ch; continue; } if (ch === '"' || ch === '\'') { q = ch; any = true; continue; } if (/\s/.test(ch)) { if (cur || any) out.push(cur); cur = ''; any = false; continue; } cur += ch; }
  if (cur || any) out.push(cur); return out;
}
const GS_fail = (s, text, code) => { s.exit = code; return { err: text }; };
const GS_ok = (s, text) => { s.exit = 0; return text; };

;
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

;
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

;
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

;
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

;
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

;
// The course's command dictionary: every git subcommand, shell command and flag the labs use.
// Facts checked against git 2.56.0 (`git <cmd> -h`, the man pages at git-scm.com/docs and real command output), December 2026.
// Fields: kind, name (where the name comes from: a memory hook), what, use, flags [[flag, meaning]], ex [[line, what you see]], trap, also, match (regex source).
const COMMANDS = {
  /* ---------------- plumbing: the object database ---------------- */
  'git init': { kind: 'git · setup',
    name: '"Initialise": create the .git folder that makes a folder a repository.',
    what: 'Creates .git/ with an empty object database, refs/, HEAD (pointing at the default branch) and a config file. Running it again in a repository is safe: "Reinitialized existing Git repository".',
    use: 'git init [folder]',
    flags: [['-b, --initial-branch <name>', 'name of the first branch (default: init.defaultBranch, else master)'], ['--bare', 'a repository with no working tree, as on a server'], ['--object-format=sha256', 'use SHA-256 object ids instead of SHA-1']],
    ex: [['git init', 'Initialized empty Git repository in /Users/you/shop/.git/'], ['git init -b main', 'first branch is main, whatever the config says']],
    trap: 'Without init.defaultBranch set, the first branch is still called master (Git 3.0 plans to change the default to main). Set it once: git config --global init.defaultBranch main.',
    also: ['git config', 'git status'] },
  'git hash-object': { kind: 'git · plumbing',
    name: 'Compute the hash Git would give a file\'s content as an object.',
    what: 'Prints the object id of a file as a blob: SHA-1 of "blob <size>\\0" plus the bytes. With -w it also writes the blob into .git/objects. It works outside a repository too; only -w, which writes, needs one.',
    use: 'git hash-object [-w] [-t <type>] [--stdin] <file>…',
    flags: [['-w', 'write the object into the database, not just compute the id'], ['-t <type>', 'the object type (default blob; this lab hashes blobs)'], ['--stdin', 'read the content from standard input']],
    ex: [['git hash-object hello.txt', 'ce013625030ba8dba906f756967f9e9ca394464a (for "hello\\n")'], ['git hash-object -w hello.txt', 'same id, and .git/objects/ce/013625… now exists'], ['echo hello | git hash-object --stdin', 'ce013625030ba8dba906f756967f9e9ca394464a (the same id as for the file)']],
    trap: 'The id covers the content only, never the file name. Two files with the same bytes always get the same id, on every machine.',
    also: ['git cat-file', 'find'] },
  'git cat-file': { kind: 'git · plumbing',
    name: '"Concatenate a file" from the object database, like cat but for objects.',
    what: 'Shows an object: its type (-t), size (-s), or pretty-printed content (-p). -e only checks it exists, through the exit code.',
    use: 'git cat-file (-t | -s | -e | -p) <object>',
    flags: [['-t', 'print the type: blob, tree, commit or tag'], ['-s', 'print the size in bytes'], ['-p', 'pretty-print the content'], ['-e', 'exit 0 if the object exists, 1 if not; print nothing']],
    ex: [['git cat-file -t ce01362', 'blob'], ['git cat-file -p HEAD', 'tree …, parent …, author …, committer …, then the message'], ['git cat-file -p HEAD^{tree}', '100644 blob ce01362…\thello.txt']],
    trap: 'Any revision works as <object>: a short id, HEAD, main~2, v1.0, HEAD^{tree} (the commit\'s tree) or HEAD:README.md (one file in it).',
    also: ['git hash-object', 'git rev-parse', 'git log'] },
  'find': { kind: 'shell',
    name: 'Unix find: walk a folder and list what matches.',
    what: 'In these labs, lists the object files under .git/objects. Each file is named by the last 38 hex digits of an id, inside a folder named by the first 2.',
    use: 'find .git/objects -type f',
    flags: [['-type f', 'regular files only (skip the folders)']],
    ex: [['find .git/objects -type f', '.git/objects/ce/013625030ba8dba906f756967f9e9ca394464a']],
    trap: 'After git gc most objects move into .git/objects/pack/*.pack and disappear from this listing. They are still there: git cat-file still reads them.',
    also: ['git hash-object', 'git cat-file'] },
  /* ---------------- everyday: staging and committing ---------------- */
  'git status': { kind: 'git · inspect',
    name: 'The state of the working tree and the index compared with HEAD.',
    what: 'Shows the branch and how it compares with its upstream (as of the last fetch), staged changes, unstaged changes, untracked files, and any merge, rebase or bisect in progress, with hints for what to run next.',
    use: 'git status [-s] [-b] [--ignored]',
    flags: [['-s, --short', 'two columns per file: index, then working tree (M, A, D, ??, UU)'], ['-b, --branch', 'with -s, a first line such as ## main...origin/main [ahead 1]'], ['--ignored', 'also list ignored files'], ['--porcelain', 'like -s, but stable for scripts']],
    ex: [['git status', 'On branch main\\nChanges not staged for commit: …'], ['git status -s', 'MM cart.js · ?? notes.txt']],
    trap: '"Your branch is up to date with \'origin/main\'" only means: as of your last fetch. Run git fetch first if it matters.',
    also: ['git diff', 'git add', 'git fetch'] },
  'git add': { kind: 'git · stage',
    name: 'Add a file\'s current content to the index (stage it).',
    what: 'Writes a blob for each file and points the index entry at it, so the next commit contains that exact version. Also starts tracking new files and records deletions.',
    use: 'git add [-f] [-v | -n] <path>…',
    flags: [['-A, --all', 'stage every change in the whole repository, including deletions'], ['-u', 'stage changes to tracked files only'], ['-p, --patch', 'choose hunks one by one (interactive: this lab only shows a note)'], ['-N, --intent-to-add', 'track a new file without staging its content (this lab only shows a note)'], ['-f, --force', 'also add a file that .gitignore ignores'], ['-v, --verbose', 'print each file as it is added: add \'a.txt\''], ['-n, --dry-run', 'show what would be added, and add nothing']],
    ex: [['git add cart.js', 'nothing printed; git status now lists it under "Changes to be committed"'], ['git add -p', 'Stage this hunk [y,n,q,a,d,s,e,?]?']],
    trap: 'It stages the file as it is now. Edit it again and the new edits are unstaged until you add again (status shows MM).',
    also: ['git status', 'git restore', 'git commit'] },
  'git diff': { kind: 'git · inspect',
    name: 'Show differences, by default between the working tree and the index.',
    what: 'git diff = unstaged changes; --staged = what the next commit will contain; git diff A B = between two commits. Output is a unified diff with 3 lines of context.',
    use: 'git diff [--staged] [--stat | --name-only | --name-status | --numstat | --check] [<commit> [<commit>]] [-- <path>]',
    flags: [['--staged, --cached', 'index vs HEAD (the two names mean the same)'], ['--stat', 'a summary: files and +/- counts'], ['--check', 'list conflict markers and trailing whitespace in added lines (exit status 2 if any)'], ['--word-diff', 'show changed words, not whole lines (this lab only shows a note)'], ['--name-only', 'only the names of the changed files'], ['--name-status', 'names with A (added), M (modified) or D (deleted)'], ['--numstat', 'added and deleted lines per file, as numbers'], ['--shortstat', 'only the last line of --stat']],
    ex: [['git diff', 'diff --git a/cart.js b/cart.js … -old +new'], ['git diff --staged', 'the changes you are about to commit']],
    trap: 'Plain git diff is empty after git add, which looks like your change vanished. It is staged: use --staged.',
    also: ['git status', 'git add', 'git log'] },
  'git restore': { kind: 'git · undo',
    name: 'Restore files in the working tree or the index from another version. Added in Git 2.23 to take over the file half of checkout.',
    what: 'git restore <file> copies the index version over your working file (discarding unstaged edits). --staged copies HEAD into the index (unstaging). --source picks another commit.',
    use: 'git restore [--staged] [--source=<rev>] <path>…',
    flags: [['-S, --staged', 'restore the index (unstage)'], ['-W, --worktree', 'restore the working tree (the default)'], ['-s, --source=<rev>', 'take the content from this commit'], ['-p, --patch', 'choose hunks (interactive: this lab only shows a note)'], ['--ours, --theirs', 'during a conflict: take our side or their side of the file']],
    ex: [['git restore README.md', 'your unstaged edits to README.md are gone'], ['git restore --staged cart.js', 'unstaged; the edit stays in the file'], ['git restore --source=HEAD~1 pay.js', 'pay.js as it was one commit ago']],
    trap: 'Discarding working-tree edits is permanent: they were never stored as objects, so no reflog can bring them back.',
    also: ['git add', 'git reset', 'git status'] },
  'git commit': { kind: 'git · record',
    name: 'Commit the index: record it as a new snapshot on the current branch.',
    what: 'Writes a tree from the index and a commit pointing to it and to HEAD\'s commit, then moves the current branch to it. Prints [branch short-id] message and a summary of changes.',
    use: 'git commit -m "message" [-a] [--amend] [--fixup <commit>]',
    flags: [['-m, --message <msg>', 'the commit message (several -m make paragraphs)'], ['-a, --all', 'first stage changes to tracked files (not new files)'], ['-am <msg>', '-a and -m together'], ['--amend', 'replace the last commit with a new one'], ['--no-edit', 'keep the existing or prepared message (amend, merge)'], ['--allow-empty', 'commit even if nothing changed'], ['--fixup <commit>', 'make a "fixup! <subject>" commit for git rebase --autosquash'], ['-v', 'show the diff in the message editor (accepted; this lab has no editor)'], ['-n, --no-verify', 'skip the pre-commit and commit-msg hooks'], ['-q, --quiet', 'do not print the summary']],
    ex: [['git commit -m "Add hello"', '[main (root-commit) 9f8cfc3] Add hello · 1 file changed'], ['git commit --amend --no-edit', 'the last commit, replaced, same message'], ['git commit --no-edit', 'during a merge: uses "Merge branch \'discount\'"']],
    trap: 'Commits come from the index, not your files. And -a stages every tracked change, debug lines included.',
    also: ['git add', 'git status', 'git log', 'git reset'] },
  /* ---------------- history and refs ---------------- */
  'git log': { kind: 'git · inspect',
    name: 'Show the commit log: commits reachable from HEAD (or the refs you name), newest first.',
    what: 'Walks parent links and prints each commit. With --graph it draws branches and merges; with --all it starts from every ref, not just HEAD.',
    use: 'git log [--oneline] [--graph] [--all] [-n <count>] [--grep=<pattern>] [--pretty=<format>] [<rev>…] [-- <path>]',
    flags: [['--oneline', 'one line per commit: short id, refs, subject'], ['--graph', 'draw the commit graph in ASCII'], ['--all', 'start from every ref, not only HEAD'], ['-n <count>, -<count>', 'only the newest <count> commits'], ['--stat', 'files changed per commit'], ['-p', 'the patch of each commit'], ['--decorate', 'show ref names (on by default in a terminal)'], ['--grep=<pattern>', 'only commits whose message matches'], ['--author=<pattern>', 'only commits whose author matches'], ['-i', 'ignore case for --grep and --author'], ['--pretty=<format>, --format=<format>', 'oneline, short, medium, full, fuller, raw, or format:<string> with %h %H %s %an %ad %d …'], ['--name-only', 'the changed file names of each commit'], ['--name-status', 'file names with A, M or D'], ['--reverse', 'oldest first'], ['--first-parent', 'follow only the first parent of merges'], ['--merges', 'only merge commits'], ['--no-merges', 'hide merge commits'], ['--abbrev-commit', 'short ids'], ['--no-decorate', 'hide the ref names']],
    ex: [['git log --oneline', '25d8c94 (HEAD -> main) Add payments'], ['git log --oneline --graph --all', '* 0862875 (HEAD -> search) Add search\\n* 25d8c94 (main) …'], ['git log --oneline search', 'the history of search, whatever branch you are on'], ['git log --oneline -- cart.js', 'only the commits that changed cart.js'], ['git log --pretty=format:"%h %s"', '25d8c94 Add payments']],
    trap: 'Commits no ref can reach (after a reset or rebase) do not appear, even with --all. Look in git reflog.',
    also: ['git reflog', 'git show', 'git branch'] },
  'git show': { kind: 'git · inspect',
    name: 'Show one object, usually a commit with its diff.',
    what: 'For a commit: the header, message and patch. For a tag: the tag and the commit. For HEAD:file: the file content at that commit.',
    use: 'git show [<rev>] [--stat | --name-only | -s] [--format=<format>]',
    flags: [['--stat', 'a summary instead of the full patch'], ['--oneline', 'a one-line header'], ['-s, --no-patch', 'hide the diff'], ['--name-only', 'the changed file names instead of the diff'], ['--name-status', 'file names with A, M or D'], ['--pretty=<format>, --format=<format>', 'as for git log: oneline, medium, format:<string> …']],
    ex: [['git show', 'the last commit and its diff'], ['git show HEAD~1:cart.js', 'cart.js as it was one commit ago']],
    trap: 'For a merge commit, git show prints a combined diff that only shows lines that differ from both parents, which can look empty.',
    also: ['git log', 'git cat-file'] },
  'git branch': { kind: 'git · refs',
    name: 'List, create or delete branches (refs under refs/heads/).',
    what: 'With no argument it lists branches (* marks the current one). With a name it creates a branch at HEAD or at a given commit, without switching to it.',
    use: 'git branch [<name> [<start>]] | -d <name>… | -m <old> <new> | -u <upstream> | -v | --merged',
    flags: [['-v', 'show the tip commit of each branch'], ['-vv', 'also show the upstream and ahead/behind'], ['-a, --all', 'include remote-tracking branches'], ['-r', 'only remote-tracking branches'], ['-d, --delete', 'delete a branch, refused if it is not merged'], ['-D', 'delete even if unmerged (force)'], ['-m', 'rename a branch'], ['--show-current', 'print the current branch name'], ['-u, --set-upstream-to=<upstream>', 'make the branch track a remote-tracking branch'], ['--unset-upstream', 'stop tracking'], ['--merged [<commit>]', 'only branches already merged into <commit> (default HEAD)'], ['--no-merged [<commit>]', 'only branches not merged into <commit>'], ['--contains <commit>', 'only branches that contain the commit'], ['-f, --force', 'create a branch that exists already, moving it'], ['-M', 'rename, replacing a branch of that name'], ['-c, --copy', 'copy a branch (-C to overwrite)'], ['-l, --list [<pattern>]', 'list branches, optionally only those matching a glob']],
    ex: [['git branch rescue HEAD@{1}', 'creates rescue at the commit HEAD was on one move ago'], ['git branch -vv', '* search d703e74 [origin/search] my work'], ['git branch -d fix', 'Deleted branch fix (was 5eef147).'], ['git branch -u origin/search', 'branch \'search\' set up to track \'origin/search\'.'], ['git branch --merged', 'the branches you can delete with -d']],
    trap: 'git branch x creates x but leaves you on the current branch. Commits after that still go to the old branch. Use git switch -c x to create and switch.',
    also: ['git switch', 'git log', 'git reflog'] },
  'git switch': { kind: 'git · refs',
    name: 'Switch branches: point HEAD at another branch and update the files. Added in Git 2.23 to take over the branch half of checkout.',
    what: 'Changes HEAD to the branch and updates the index and working tree to match its commit. Refuses if that would overwrite uncommitted changes.',
    use: 'git switch <branch> | -c <new> [<start>] | --detach <rev>',
    flags: [['-c, --create <new>', 'create a branch and switch to it'], ['-C <new>', 'create or reset a branch, then switch'], ['--detach', 'switch to a commit without a branch (detached HEAD)'], ['-', 'switch back to the previous branch']],
    ex: [['git switch -c search', 'Switched to a new branch \'search\''], ['git switch --detach main~1', 'HEAD is now at 101f0f2 Add cart'], ['git switch main', 'Switched to branch \'main\'']],
    trap: 'Uncommitted changes come with you when they do not conflict. If they would be overwritten, Git refuses: commit or stash first.',
    also: ['git branch', 'git stash', 'git status'] },
  'git rev-parse': { kind: 'git · plumbing',
    name: '"Revision parse": turn any revision expression into an object id.',
    what: 'Resolves names like HEAD~2, main^2, v1.0^{commit} or HEAD@{1} to full ids. Scripts use it to check a revision exists.',
    use: 'git rev-parse [--short] [--abbrev-ref] <rev>',
    flags: [['--short', 'print the short id'], ['--abbrev-ref', 'print a ref\'s short name (HEAD → main)'], ['--verify', 'fail unless it resolves to exactly one object']],
    ex: [['git rev-parse HEAD~1', '101f0f2c…'], ['git rev-parse --abbrev-ref HEAD', 'main']],
    trap: '~ and ^ differ on merges: HEAD~2 is the first parent of the first parent; HEAD^2 is the second parent of a merge.',
    also: ['git log', 'git cat-file'] },
  /* ---------------- combining ---------------- */
  'git merge': { kind: 'git · combine',
    name: 'Join the history of another branch into the current one.',
    what: 'Fast-forwards if the current branch is an ancestor of the other; otherwise does a three-way merge with the merge base and creates a merge commit with two parents. Stops on conflicts.',
    use: 'git merge <branch> [--no-ff | --squash | --no-commit] | --abort | --continue',
    flags: [['--no-ff', 'make a merge commit even when a fast-forward is possible'], ['--ff-only', 'refuse unless it can fast-forward'], ['--squash', 'stage the combined changes and make no merge commit (git commit then makes an ordinary one)'], ['--abort', 'stop a conflicted merge and go back'], ['--continue', 'finish after resolving (same as git commit)'], ['-m <msg>', 'the merge commit message'], ['--no-commit', 'merge, but stop before the merge commit so you can look first']],
    ex: [['git merge fix-typo', 'Updating cf78fe0..5eef147\\nFast-forward'], ['git merge discount', 'CONFLICT (content): Merge conflict in price.js'], ['git merge --abort', 'back to before the merge']],
    trap: 'The branch you are on is "ours", the one you name is "theirs". In a rebase it is the other way round.',
    also: ['git rebase', 'git status', 'git commit'] },
  'git rebase': { kind: 'git · combine',
    name: 'Re-base: give your commits a new base by replaying them on top of another commit.',
    what: 'Finds the commits on the current branch that are not on <upstream>, replays each one on top of it (new parents, new ids), then moves the branch. Stops at each conflict. git rebase <upstream> <branch> first switches to <branch>, then replays it.',
    use: 'git rebase [--onto <newbase>] <upstream> [<branch>] | --continue | --abort | --skip | -i <base>',
    flags: [['--continue', 'after fixing a conflict and git add'], ['--abort', 'go back to before the rebase'], ['--skip', 'drop the commit that conflicted'], ['-i, --interactive', 'edit the list of commits first (pick, reword, edit, squash, fixup, drop)'], ['--onto <newbase>', 'replay onto a different commit than <upstream>'], ['--autosquash', 'fold fixup! commits (from git commit --fixup) into the commits they fix']],
    ex: [['git rebase main', 'Successfully rebased and updated refs/heads/search.'], ['git rebase --abort', 'fatal: no rebase in progress (if none is running)'], ['git rebase main search', 'switches to search, then replays it onto main']],
    trap: 'New ids mean other clones still have the old commits. Only rebase work nobody else has, and push it with --force-with-lease.',
    also: ['git merge', 'git reflog', 'git pull'] },
  'git reflog': { kind: 'git · recover',
    name: '"Reference log": the history of where HEAD (and each branch) pointed.',
    what: 'Lists every move of HEAD, newest first, as HEAD@{n}: commits, resets, rebases, merges, switches. Local only; entries expire (90 days, 30 for unreachable commits).',
    use: 'git reflog [show] [<ref>] [-n <count>]',
    flags: [['-n <count>', 'only the newest entries'], ['--date=relative', 'show when each move happened (--date=iso, short, unix too; this lab has one fixed clock)']],
    ex: [['git reflog', '101f0f2 HEAD@{0}: reset: moving to HEAD~2\\n77d4a4d HEAD@{1}: commit: Add gift cards'], ['git reflog show main', 'the moves of main only'], ['git reflog show main', 'main@{0}: commit: …  (one branch has its own log)']],
    trap: 'It records commits, not edits. Changes you never committed are not in it.',
    also: ['git branch', 'git reset', 'git log'] },
  'git reset': { kind: 'git · undo',
    name: 'Reset the current branch (and optionally the index and files) to another commit.',
    what: 'Moves the branch HEAD names. --soft: only that. --mixed (default): also resets the index. --hard: also resets the working tree. With paths, it unstages them instead.',
    use: 'git reset [--soft | --mixed | --hard] [<commit>]',
    flags: [['--soft', 'move the branch; keep index and files (changes stay staged)'], ['--mixed', 'default: also reset the index (changes become unstaged)'], ['--hard', 'also reset the files: uncommitted edits are lost'], ['--keep', 'like --hard but refuses to overwrite local edits'], ['-q', 'quiet']],
    ex: [['git reset --soft HEAD~1', 'the last commit is undone, its changes are staged'], ['git reset --hard rescue', 'HEAD is now at 77d4a4d Add gift cards']],
    trap: '--hard throws away uncommitted edits for good, and resetting a pushed branch rewrites shared history. Prefer git revert for pushed commits.',
    also: ['git revert', 'git reflog', 'git restore'] },
  'git revert': { kind: 'git · undo',
    name: 'Revert a commit by adding a new commit that does the opposite.',
    what: 'Computes the reverse of a commit\'s change and commits it with the message Revert "<subject>". History is only added to, so it is safe on shared branches.',
    use: 'git revert <commit>… [--no-edit] [-m <parent>]',
    flags: [['--no-edit', 'keep the generated message'], ['-n, --no-commit', 'apply the reverse but do not commit yet'], ['-m <parent>', 'for a merge commit: which parent is the mainline (usually 1)'], ['--abort', 'stop a conflicted revert'], ['--continue', 'finish after you resolved a conflict and ran git add'], ['--skip', 'drop this revert and carry on'], ['--quit', 'forget the revert in progress, keep the files as they are']],
    ex: [['git revert HEAD', '[main 3a847eb] Revert "Add debug logging"'], ['git revert -m 1 <merge>', 'undo everything a merge brought in']],
    trap: 'Reverting a merge and later merging the same branch again does not bring the reverted changes back: Git thinks they are already merged. Revert the revert first.',
    also: ['git reset', 'git commit'] },
  /* ---------------- remotes ---------------- */
  'git remote': { kind: 'git · remotes',
    name: 'Manage the set of remotes: named URLs of other copies.',
    what: 'Lists remotes, or adds, renames and removes them. A clone has one called origin. This lab has one remote, origin: add, remove, get-url and set-url work on it.',
    use: 'git remote [-v] | add <name> <url> | remove <name>',
    flags: [['-v, --verbose', 'show the fetch and push URL of each']],
    ex: [['git remote -v', 'origin\tgithub.com:acme/shop.git (fetch)\\norigin\tgithub.com:acme/shop.git (push)']],
    trap: 'git remote add only records a URL. Nothing is downloaded until git fetch.',
    also: ['git fetch', 'git push'] },
  'git fetch': { kind: 'git · remotes',
    name: 'Fetch new commits from a remote and update the remote-tracking branches.',
    what: 'Downloads objects you do not have and moves origin/* refs. Never changes your branches, index or files, so it is always safe.',
    use: 'git fetch [<remote>] [--prune]',
    flags: [['-p, --prune', 'delete origin/* refs whose branch was deleted on the server'], ['--all', 'fetch every remote'], ['--tags', 'also fetch all tags']],
    ex: [['git fetch', 'From github.com:acme/shop\\n   18eaa02..5a5c553  main       -> origin/main']],
    trap: 'After a fetch, --force-with-lease trusts the new origin/main, so it will overwrite commits you have downloaded but never looked at.',
    also: ['git pull', 'git status', 'git push'] },
  'git pull': { kind: 'git · remotes',
    name: 'Pull = fetch, then integrate the upstream branch into the current one.',
    what: 'Fetches, then merges (default), rebases (--rebase) or only fast-forwards (--ff-only). If the branches diverged and no mode is configured, it stops and asks you to choose.',
    use: 'git pull [--rebase | --no-rebase | --ff-only]',
    flags: [['-r, --rebase', 'rebase your local commits onto the fetched branch'], ['--no-rebase', 'merge (the classic behaviour)'], ['--ff-only', 'only fast-forward; refuse if diverged']],
    ex: [['git pull --rebase', 'Successfully rebased and updated refs/heads/main.'], ['git pull', 'fatal: Need to specify how to reconcile divergent branches.']],
    trap: 'A plain pull on diverged branches stops with a hint. Pick a default once: git config --global pull.rebase true (or pull.ff only).',
    also: ['git fetch', 'git rebase', 'git merge', 'git push'] },
  'git push': { kind: 'git · remotes',
    name: 'Push your commits to a remote and move its branch.',
    what: 'Uploads missing objects and updates the branch on the server, but only as a fast-forward unless forced. -u also records the upstream so later push and pull need no arguments.',
    use: 'git push [-u] [<remote> <branch>] [--force-with-lease]',
    flags: [['-u, --set-upstream', 'remember origin/<branch> as the upstream'], ['--force-with-lease', 'force, but only if the server is where your origin/<branch> says'], ['--force-if-includes', 'with the lease: also require that you integrated the remote tip'], ['-f, --force', 'overwrite the remote branch unconditionally'], ['--tags', 'push all tags'], ['-d, --delete', 'delete a branch on the remote'], ['-n, --dry-run', 'show what would be pushed, and push nothing']],
    ex: [['git push', ' ! [rejected]        main -> main (fetch first)'], ['git push -u origin search', ' * [new branch]      search -> search\\nbranch \'search\' set up to track \'origin/search\'.'], ['git push --force-with-lease', ' ! [rejected]        main -> main (stale info)']],
    trap: '"(fetch first)" means the server has commits you do not. Integrate them (pull --rebase), do not force over them.',
    also: ['git pull', 'git fetch', 'git branch'] },
  /* ---------------- stash and cherry-pick ---------------- */
  'git stash': { kind: 'git · shelve',
    name: 'Stash: put uncommitted changes away in a stack, and get them back later.',
    what: 'git stash (= git stash push) saves staged and unstaged changes to tracked files as a special commit and cleans the working tree. pop reapplies the newest and drops it. A pop or apply that conflicts leaves conflict markers and keeps the entry.',
    use: 'git stash [push [-u] [-m <msg>]] | list | show [<stash>] | pop [<stash>] | apply [<stash>] | drop [<stash>]',
    flags: [['push', 'save (the default subcommand)'], ['-u, --include-untracked', 'also stash untracked files'], ['-m, --message <msg>', 'name the entry'], ['list', 'show all entries, stash@{0} newest'], ['pop', 'reapply the newest (or stash@{<n>}) and drop it'], ['apply', 'reapply but keep the entry'], ['show', 'summary of an entry (-p for the diff)'], ['drop', 'delete an entry (the newest, or stash@{<n>})']],
    ex: [['git stash', 'Saved working directory and index state WIP on search: 7e2667a Fix null crash in parse'], ['git stash pop', '… Dropped refs/stash@{0} (0978e8f…)']],
    trap: 'Untracked files are not stashed without -u, and a pop that conflicts keeps the entry: drop it yourself once resolved.',
    also: ['git switch', 'git cherry-pick', 'git status'] },
  'git cherry-pick': { kind: 'git · combine',
    name: 'Pick one commit (a cherry) from elsewhere and apply it here.',
    what: 'Applies the change a commit introduced (its diff against its parent) on top of HEAD, as a new commit with the same message and a new id.',
    use: 'git cherry-pick [-x] [-n] [-m <parent>] <commit>…',
    flags: [['-x', 'append "(cherry picked from commit …)" to the message'], ['--abort', 'stop and go back'], ['--continue', 'after resolving a conflict'], ['-n, --no-commit', 'apply without committing'], ['--skip', 'drop this pick and carry on'], ['--quit', 'forget the pick in progress, keep the files as they are'], ['-m <parent>', 'for a merge commit: which parent is the mainline (usually 1)']],
    ex: [['git cherry-pick search', '[main be9920d] Fix null crash in parse'], ['git cherry-pick A..B', 'every commit after A up to B']],
    trap: 'You now have two copies of the change with different ids. Merging the branches later usually works, but conflicts on those lines can surprise you.',
    also: ['git stash', 'git rebase', 'git log'] },
  /* ---------------- bisect ---------------- */
  'git bisect': { kind: 'git · debug',
    name: 'Bisect: cut the range in two, again and again, to find the first bad commit.',
    what: 'A binary search through history. Mark one bad and one good commit; Git checks out a commit in the middle; you mark it; repeat until one commit is left. run automates the marking with a command\'s exit code.',
    use: 'git bisect start | bad [<rev>] | good <rev> | skip | run <cmd> | log | reset',
    flags: [['start', 'begin (optionally: start <bad> <good>)'], ['bad, good <rev>', 'mark a commit (default HEAD)'], ['skip', 'this commit cannot be tested'], ['run <cmd>', 'exit 0 = good, 125 = skip, 1–127 = bad, others abort'], ['log', 'what you have marked so far'], ['reset', 'end and go back to the branch you started on']],
    ex: [['git bisect good v1.0', 'Bisecting: 3 revisions left to test after this (roughly 2 steps)'], ['git bisect run npm test', '1cefdc3… is the first \'bad\' commit']],
    trap: 'During a bisect you are on a detached HEAD. Always finish with git bisect reset.',
    also: ['npm test', 'git log', 'git tag'] },
  'npm test': { kind: 'shell',
    name: 'Run the "test" script from package.json.',
    what: 'In this lab: runs the shop\'s test suite. Exit code 0 means all tests passed; 1 means a failure, which is what git bisect run reads.',
    use: 'npm test',
    flags: [],
    ex: [['npm test', '✖ total adds 20% VAT · expected 12, got 120'], ['echo $?', '1 after a failing run']],
    trap: 'For bisect run, the command must fail only for the bug you are hunting. A flaky or unrelated failure sends the search the wrong way.',
    also: ['git bisect'] },
  'git tag': { kind: 'git · refs',
    name: 'A tag: a fixed name for a commit, usually a release.',
    what: 'Lists tags, or creates one at HEAD (or a given commit). Lightweight tags are plain refs; annotated tags (-a -m) are objects with a message, tagger and date.',
    use: 'git tag [<name> [<commit>]] | -a <name> -m <msg> | -d <name>',
    flags: [['-a', 'annotated tag (needs a message)'], ['-m <msg>', 'the tag message (implies -a)'], ['-d', 'delete a tag'], ['-l', 'list tags; a glob narrows the list (git tag -l "v1.*")'], ['-f, --force', 'move a tag that exists already'], ['-n[<num>]', 'list with the first line of each message'], ['--contains <commit>', 'only tags that contain the commit']],
    ex: [['git tag', 'v1.0'], ['git tag -a v1.1 -m "Release 1.1"', 'an annotated tag at HEAD']],
    trap: 'git push does not push tags. Use git push origin v1.1 (or --tags).',
    also: ['git bisect', 'git log'] },
  /* ---------------- config and ignore ---------------- */
  'git config': { kind: 'git · setup',
    name: 'Get and set configuration options, at system, global (you) or local (this repo) level.',
    what: 'Reads and writes settings such as user.name, aliases, pull.rebase or core.hooksPath. The most specific level wins: local over global over system. Outside a repository only --global works; --local is an error there.',
    use: 'git config [--global | --local] [--list] <key> [<value>]  |  git config get | set | unset | list',
    flags: [['--global', '~/.gitconfig: your settings for every repo'], ['--local', '.git/config: this repo only (an error outside a repo); the default when writing'], ['--list, -l', 'print all settings'], ['--get', 'print one value'], ['--unset', 'remove a setting'], ['--show-origin', 'show which file each value came from'], ['--get-regexp <pattern>', 'print every setting whose key matches'], ['--name-only', 'with --list: only the keys']],
    ex: [['git config --global alias.lg "log --oneline --graph --all"', 'nothing printed; git lg now works'], ['git config --global --list', 'alias.lg=log --oneline --graph --all'], ['git config --local --list', 'core.bare=false … this repo only, never your global settings'], ['git config set user.name Ada', 'the Git 2.46 spelling of git config user.name Ada']],
    trap: 'Quote values with spaces, or only the first word is stored. Settings in .git/config are not pushed or cloned.',
    also: ['git lg', 'git init'] },
  'git lg': { kind: 'alias',
    name: 'Not a git command: an alias you define, short for "log graph".',
    what: 'After git config --global alias.lg "log --oneline --graph --all", git lg expands to that command. Extra arguments are appended.',
    use: 'git lg [more log options]',
    flags: [['-n <count>', 'passed through to git log']],
    ex: [['git lg', '* efb04d0 (HEAD -> main) Initial commit'], ['git lg -n 5', 'the newest 5 commits']],
    trap: 'An alias cannot replace a built-in command name: alias.status is ignored. An alias starting with ! runs a shell command.',
    also: ['git config', 'git log'] },
  'git check-ignore': { kind: 'git · inspect',
    name: 'Check whether, and why, a path is ignored.',
    what: 'Prints the path if it is ignored. With -v it prints the source file, line number and pattern that matched. Exit 0 if ignored, 1 if not.',
    use: 'git check-ignore [-v] <path>…',
    flags: [['-v, --verbose', 'show <file>:<line>:<pattern> for each match'], ['--no-index', 'also check files that are tracked']],
    ex: [['git check-ignore -v app.log', '.gitignore:1:*.log\tapp.log'], ['git check-ignore README.md', 'nothing, exit 1']],
    trap: 'A tracked file is reported as not ignored, even if a pattern matches, because ignore rules do not apply to it.',
    also: ['git rm', 'git status'] },
  'git rm': { kind: 'git · stage',
    name: 'Remove files from the index, and by default from the working tree too.',
    what: 'Stages the deletion of a file. With --cached it only removes it from the index, so the file stays on disk and becomes untracked. It refuses to throw away work: a file with unstaged edits, or staged changes that HEAD lacks, needs -f.',
    use: 'git rm [--cached] [-r] <path>…',
    flags: [['--cached', 'untrack only; keep the file on disk'], ['-r', 'recurse into folders'], ['-f, --force', 'remove even if it has unstaged changes'], ['-n, --dry-run', 'only show what would be removed'], ['-q, --quiet', 'do not list the removed files'], ['--ignore-unmatch', 'exit 0 even if nothing matched']],
    ex: [['git rm --cached .env', 'rm \'.env\''], ['git rm old.js', 'deleted from disk and staged']],
    trap: 'Untracking a committed secret does not remove it from history. Rotate the secret.',
    also: ['git check-ignore', 'git commit'] },
  /* ---------------- shell ---------------- */
  'git checkout': { kind: 'git · refs',
    name: 'The older do-everything command: switch branches, restore files, or take one side of a conflicted file.',
    what: 'git checkout <branch> switches branches (what git switch does today). git checkout -- <file> restores a file from the index (what git restore does). During a conflict, --ours or --theirs replaces the file with one side.',
    use: 'git checkout <branch> | -b <new> | -- <file> | --ours | --theirs <file>',
    flags: [['-b <new>', 'create a branch and switch to it'], ['--ours', 'during a conflict: the side already on this branch'], ['--theirs', 'during a conflict: the side being merged in']],
    ex: [['git checkout --theirs price.js', 'Updated 1 path from the index'], ['git checkout -b fix', 'Switched to a new branch \'fix\'']],
    trap: 'During a rebase the sides swap: --ours is the branch you rebase onto and --theirs is your own commit being replayed. Either way the file stays unmerged until you run git add.',
    also: ['git switch', 'git restore', 'git merge'] },
  'git ls-tree': { kind: 'git · plumbing',
    name: '"List tree": show what a tree object contains.',
    what: 'Prints the entries of a tree, or of the tree of a commit: mode, type, object id and name. It is how you read a folder snapshot without checking it out.',
    use: 'git ls-tree [-r] [-l] [--name-only] <tree-ish> [<path>…]',
    flags: [['-r', 'recurse into folders (this lab has none)'], ['-l, --long', 'add the size of each blob'], ['--name-only', 'only the names'], ['-d', 'only show trees']],
    ex: [['git ls-tree HEAD', '100644 blob ce013625030ba8dba906f756967f9e9ca394464a  hello.txt'], ['git ls-tree --name-only HEAD', 'hello.txt']],
    trap: 'Names live in the tree, not in the blob: two names with identical content are two entries pointing at one blob.',
    also: ['git cat-file', 'git write-tree', 'git rev-parse'] },
  'git write-tree': { kind: 'git · plumbing',
    name: 'Write the index out as a tree object.',
    what: 'Turns the index into a tree object and prints its id. Nothing else moves: no commit, no branch.',
    use: 'git write-tree',
    flags: [],
    ex: [['git write-tree', '2e81171448eb9f2ee3821e3d447aa6b2fe3ddba1']],
    trap: 'It stores the index, not your working files. Run git add first, or the tree is the old one.',
    also: ['git commit-tree', 'git ls-tree', 'git add'] },
  'git commit-tree': { kind: 'git · plumbing',
    name: 'Write a commit object for a tree you name.',
    what: 'Creates a commit with the given tree, parents and message, and prints its id. It does not move any branch, so the commit has no name yet.',
    use: 'git commit-tree <tree> [-p <parent>]… -m <msg>',
    flags: [['-p <parent>', 'a parent commit; repeat -p for a merge'], ['-m <msg>', 'the commit message']],
    ex: [['git commit-tree 2e81171 -m "by hand"', 'prints the new commit id'], ['git commit-tree 2e81171 -p HEAD -m "next"', 'a commit whose parent is HEAD']],
    trap: 'The commit exists but nothing points at it. It is dangling until you name it with git update-ref or git branch.',
    also: ['git write-tree', 'git update-ref', 'git cat-file'] },
  'git update-ref': { kind: 'git · plumbing',
    name: 'Point a ref at a commit, or delete a ref.',
    what: 'Writes a new id into a ref such as refs/heads/main, with the reflog entry git keeps for it. This is what git commit, git reset and git branch do under the hood.',
    use: 'git update-ref [-m <reason>] <ref> <new> [<old>] | -d <ref>',
    flags: [['-d', 'delete the ref'], ['-m <reason>', 'the text for the reflog entry']],
    ex: [['git update-ref refs/heads/rescue 77d4a4d', 'branch rescue now points at that commit'], ['git update-ref -d refs/heads/rescue', 'branch rescue is gone']],
    trap: 'It moves the ref and nothing else. Updating the branch you are on leaves the index and files as they were, so git status then shows the difference.',
    also: ['git branch', 'git symbolic-ref', 'git reflog'] },
  'git symbolic-ref': { kind: 'git · plumbing',
    name: 'Read or set a ref that points at another ref (HEAD).',
    what: 'Prints which branch HEAD names: refs/heads/main. With a second argument it re-points HEAD at another branch, even one with no commits yet.',
    use: 'git symbolic-ref [--short] HEAD | HEAD <ref>',
    flags: [['--short', 'print main instead of refs/heads/main'], ['-q', 'no error message when HEAD is detached (exit status 1)']],
    ex: [['git symbolic-ref HEAD', 'refs/heads/main'], ['git symbolic-ref --short HEAD', 'main']],
    trap: 'On a detached HEAD it fails with fatal: ref HEAD is not a symbolic ref. Scripts use that failure to detect a detached HEAD.',
    also: ['git rev-parse', 'git switch', 'git branch'] },
  'git ls-files': { kind: 'git · inspect',
    name: 'List the files in the index, or the files git does not track.',
    what: 'Prints the paths in the index. With -o it lists untracked files, with -m the tracked files you changed, with -d the tracked files you deleted.',
    use: 'git ls-files [-s] [-m] [-d] [-o [--exclude-standard]] [<path>…]',
    flags: [['-s, --stage', 'mode, blob id and stage number of each indexed file'], ['-m, --modified', 'tracked files changed in the working tree'], ['-d, --deleted', 'tracked files deleted from the working tree'], ['-o, --others', 'files git does not track'], ['--exclude-standard', 'with -o: leave out files .gitignore ignores']],
    ex: [['git ls-files', 'a.txt\\nb.txt'], ['git ls-files -s', '100644 ce013625030ba8dba906f756967f9e9ca394464a 0  a.txt']],
    trap: '-o on its own also lists ignored files such as build output. Add --exclude-standard to get what git status shows as untracked.',
    also: ['git status', 'git add', 'git check-ignore'] },
  'git merge-base': { kind: 'git · combine',
    name: '"Merge base": the best common ancestor of two commits.',
    what: 'The newest commit both histories share: the base a three-way merge compares against. With --is-ancestor it prints nothing and answers with its exit status.',
    use: 'git merge-base <commit> <commit> | --is-ancestor <commit> <commit>',
    flags: [['--is-ancestor', 'exit status 0 if the first commit is an ancestor of the second, 1 if not']],
    ex: [['git merge-base main search', '101f0f2c…'], ['git merge-base --is-ancestor v1.0 main', 'exit status 0 if main contains v1.0']],
    trap: 'With criss-cross merges there can be several best bases. Plain merge-base prints one of them.',
    also: ['git merge', 'git log', 'git rev-parse'] },
  'git show-ref': { kind: 'git · plumbing',
    name: 'List every ref with the id it points to.',
    what: 'Prints one line per branch, remote-tracking branch and tag: id, then ref name. HEAD is not listed.',
    use: 'git show-ref [--heads | --tags] [-s] [--verify <ref>] [<pattern>]',
    flags: [['--heads', 'only branches'], ['--tags', 'only tags'], ['-s, --hash', 'only the ids'], ['--verify', 'check that the exact ref exists (fatal if not)']],
    ex: [['git show-ref --heads', '101f0f2c… refs/heads/main'], ['git show-ref --verify refs/heads/main', 'prints the line, or fails']],
    trap: 'A name that matches no ref prints nothing and exits with status 1, which looks like success if you only read the output.',
    also: ['git rev-parse', 'git branch', 'git tag'] },
  'git describe': { kind: 'git · refs',
    name: 'Name a commit after the nearest tag.',
    what: 'Finds the closest tag behind the commit: v1.0 on the tag itself, v1.0-3-g25d8c94 when it is 3 commits later (g stands for git, then the short id). Only annotated tags count unless you pass --tags.',
    use: 'git describe [--tags] [--always] [--long] [--abbrev=<n>] [<commit>]',
    flags: [['--tags', 'also use lightweight tags'], ['--always', 'a short id when there is no tag at all'], ['--long', 'always the long form, even right on a tag'], ['--abbrev=<n>', 'digits of the id (default 7)'], ['--exact-match', 'fail unless a tag is on this very commit'], ['--dirty', 'add -dirty when the working tree has changes']],
    ex: [['git describe --tags', 'v1.0-3-g25d8c94'], ['git describe --always', '25d8c94']],
    trap: 'No tags, no name: fatal: No names found, cannot describe anything. And a lightweight tag is invisible without --tags.',
    also: ['git tag', 'git log', 'git rev-parse'] },
  'git clean': { kind: 'git · undo',
    name: 'Remove untracked files from the working tree.',
    what: 'Deletes the files git does not track. Because that cannot be undone, it refuses to run without -f, and -n shows what it would remove first.',
    use: 'git clean -n | -f [-d] [-x | -X] [<path>…]',
    flags: [['-n, --dry-run', 'only list what would be removed'], ['-f, --force', 'really remove (required)'], ['-d', 'also remove untracked folders'], ['-x', 'also remove ignored files'], ['-X', 'remove only ignored files'], ['-q, --quiet', 'do not list the removed files']],
    ex: [['git clean -n', 'Would remove scratch.txt'], ['git clean -f', 'Removing scratch.txt']],
    trap: 'Removed files are in no commit and no reflog. Always run git clean -n first.',
    also: ['git restore', 'git status', 'git check-ignore'] },
  'git gc': { kind: 'git · recover',
    name: '"Garbage collect": pack the objects and drop the ones nothing needs.',
    what: 'Packs loose objects into compact files and prunes unreachable ones older than two weeks. A commit the reflog still lists counts as reachable, so a normal gc loses nothing recent. In a terminal it prints packing progress; this lab prints nothing.',
    use: 'git gc [--aggressive] [--prune=<date>]',
    flags: [['--prune=<date>', 'prune unreachable objects older than the date (now = all of them)'], ['--aggressive', 'spend more time packing tighter'], ['-q, --quiet', 'no progress output']],
    ex: [['git gc', 'packs the repository'], ['git gc --prune=now', 'also deletes every unreachable object at once']],
    trap: 'Pruning with --prune=now, once the reflog entries have expired, is the point of no return: the commits are really gone.',
    also: ['git fsck', 'git reflog', 'git reset'] },
  'git fsck': { kind: 'git · recover',
    name: '"File system check": verify the object database.',
    what: 'Re-hashes every object and checks the links between them. An object nothing points at is reported as dangling. Reflog entries count as pointers, so a commit you can still find in git reflog is not dangling.',
    use: 'git fsck [--lost-found] [--no-reflogs]',
    flags: [['--lost-found', 'also save dangling objects under .git/lost-found (implies --no-reflogs)'], ['--no-reflogs', 'ignore the reflog: a commit only the reflog knows is then dangling'], ['--full', 'check packed objects too (the default)']],
    ex: [['git fsck', 'dangling commit 25d8c94…'], ['git fsck --lost-found', 'lists the commits no branch, tag or stash reaches']],
    trap: 'A healthy repository prints nothing. Dangling is not corruption: it only means unreferenced, and gc removes it after two weeks.',
    also: ['git reflog', 'git gc', 'git cat-file'] },
  'git shortlog': { kind: 'git · inspect',
    name: 'Summarise the log by author.',
    what: 'Groups the commits reachable from a revision (default HEAD) by author, oldest first, with the subject of each. -s keeps only the counts.',
    use: 'git shortlog [-s] [-n] [-e] [<rev>]',
    flags: [['-s, --summary', 'only the number of commits per author'], ['-n, --numbered', 'sort by number of commits'], ['-e, --email', 'show the author email too']],
    ex: [['git shortlog -sn', '3  You'], ['git shortlog', 'You (3):\\n      first\\n      second']],
    trap: 'It groups by the author name written in each commit, so one person with two spellings counts twice (a .mailmap file fixes that).',
    also: ['git log', 'git show'] },
  'echo': { kind: 'shell',
    name: 'Print its arguments. With > it writes them into a file, with >> it appends.',
    what: 'In these labs, the way to create and edit files: echo "text" > file replaces the file with one line, echo "text" >> file adds a line. echo $? prints the last exit code.',
    use: 'echo "text" > file | echo "text" >> file | echo $?',
    flags: [],
    ex: [['echo hello > hello.txt', 'hello.txt now contains hello'], ['echo "*.log" >> .gitignore', 'one more line in .gitignore'], ['echo $?', '0 after success']],
    trap: 'Quote text with *, ;, # or spaces, or the shell interprets it first.',
    also: ['cat', 'git add'] },
  'cat': { kind: 'shell',
    name: '"Concatenate": print files.',
    what: 'Prints a file. Here it also reads Git\'s own small files: .git/HEAD and .git/refs/heads/<branch>.',
    use: 'cat <file>',
    flags: [],
    ex: [['cat .git/HEAD', 'ref: refs/heads/main'], ['cat price.js', 'shows conflict markers during a conflict']],
    trap: 'Refs can also live packed in .git/packed-refs, so a missing refs/heads file does not mean the branch is gone.',
    also: ['echo', 'git cat-file'] },
  'ls': { kind: 'shell',
    name: '"List" the files in a folder.',
    what: 'Lists the working tree. -a includes dotfiles such as .git, .env and .gitignore.',
    use: 'ls [-a]',
    flags: [['-a', 'include names starting with a dot']],
    ex: [['ls', 'README.md  cart.js'], ['ls -a', '.env  .git  .gitignore  README.md']],
    trap: 'ls shows files, not what Git tracks. git status and git ls-files tell you that.',
    also: ['git status'] }
};

;
// Assembles the Git course. Facts follow git 2.56.0 and git-scm.com/docs, December 2026.
const COURSE = {
  id: 'git',
  title: 'Git, in depth',
  short: 'Git',
  subtitle: 'From the object database to rescuing lost commits',
  tagline: 'See how Git really stores your work, then merge, rebase, undo, collaborate, recover and automate with confidence, on a simulator that produces the same hashes and messages as real git.',
  level: 'For developers · you have used add, commit and push · no internals knowledge needed',
  // Brand mark: a branch that forks and joins.
  icon: 'M6 3v12 M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M18 9a9 9 0 0 1-9 9',
  outcomes: [
    'Explain blobs, trees, commits and refs, and read them with cat-file and rev-parse',
    'Move changes deliberately between the working tree, the index and HEAD',
    'Predict fast-forward vs three-way merges, and resolve conflicts',
    'Rebase a branch, and choose between amend, reset and revert',
    'Fetch, pull --rebase and push without losing a teammate\'s work; use force-with-lease safely',
    'Recover "lost" commits with the reflog, find a breaking commit with bisect, and set up aliases, ignore rules and hooks'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [G1, G2, G3, G4]
};

export default COURSE;
