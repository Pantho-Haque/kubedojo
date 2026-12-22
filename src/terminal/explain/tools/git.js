// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape. Git 2.5x.
//   `lines`    messages that mean the same wherever they appear (errors, merge/rebase/push results, hints)
//   explain(): lines that need context: status entries (which section are we in?), diff hunks (which line number?), log/oneline/graph
//              rows, `--pretty=format:` output, reflog entries, plumbing output (cat-file, ls-tree, ls-files -s) and branch listings
const q = s => '`' + s + '`';
const R = (title, body, rows) => (rows ? { title, body, rows } : { title, body });
const sh = h => h.slice(0, 7);
const HEX = '[0-9a-f]{7,40}';

const DECO = (d) => {
  const parts = d.split(', ').map(p => {
    let m;
    if ((m = /^HEAD -> (.+)$/.exec(p))) return `${q('HEAD -> ' + m[1])}: you are on branch ${q(m[1])} and it is at this commit`;
    if (p === 'HEAD') return `${q('HEAD')}: you are here, in "detached HEAD" (not on any branch)`;
    if ((m = /^tag: (.+)$/.exec(p))) return `${q(p)}: a tag, a fixed name for this commit`;
    if (/^[^/]+\/[^/]+/.test(p) && !/^(feature|fix|hotfix)\//.test(p)) return `${q(p)}: a remote-tracking branch, where that remote's branch was at your last fetch`;
    return `${q(p)}: a local branch pointing at this commit`;
  });
  return parts.join('; ');
};
const MODE = { 100644: 'a regular file', 100755: 'an executable file', 120000: 'a symbolic link', '040000': 'a tree (folder)', 160000: 'a submodule (a commit of another repo)' };
const OBJ = { blob: 'a blob: the content of one file (no name)', tree: 'a tree: a folder listing of names, modes and object ids', commit: 'a commit: a snapshot (tree) plus author, message and parent', tag: 'an annotated tag object' };
const SIGN = { M: 'modified', A: 'added (new file)', D: 'deleted', R: 'renamed', C: 'copied', U: 'unmerged (a conflict)', T: 'type changed', '?': 'untracked', '!': 'ignored' };
const when = (ts, tz) => new Date(Number(ts) * 1000).toUTCString().replace('GMT', tz === '+0000' ? 'UTC' : tz);

const PRETTY = { '%h': 'the abbreviated commit id', '%H': 'the full commit id', '%s': 'the subject (first line of the message)', '%an': 'the author name', '%ae': 'the author email', '%ad': 'the author date', '%ar': 'the author date, relative', '%cn': 'the committer name', '%cd': 'the committer date', '%d': 'the branch/tag names pointing here', '%b': 'the message body', '%p': 'the parent commit ids', '%t': 'the abbreviated tree id', '%an <%ae>': 'the author' };
function prettyRow(line, cmd) {
  const m = /--(?:pretty|format)=(?:tformat:|format:)?(?:"([^"]*)"|'([^']*)'|(\S+))/.exec(cmd); if (!m) return null;
  const fmt = m[1] ?? m[2] ?? m[3], toks = fmt.match(/%[a-zA-Z]{1,2}/g) || []; if (!toks.length) return null;
  const re = new RegExp('^' + fmt.split(/%[a-zA-Z]{1,2}/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$');
  const x = re.exec(line); if (!x) return null;
  return R('A formatted log line', `${q('--pretty=format:' + fmt)} prints exactly the pieces you listed, one commit per line: ${toks.map(t => PRETTY[t] || t).join(', ')}.`, toks.map((t, i) => [t, x[i + 1], PRETTY[t] || 'a log field']));
}

const CONF = { 'core.repositoryformatversion': 'The repository format; 0 is the classic one.', 'core.filemode': 'Whether git tracks the executable bit (`true` on Linux and macOS).', 'core.bare': 'Whether this is a bare repository (no working tree): `false` for a normal clone.', 'core.logallrefupdates': 'Whether git keeps a reflog for every branch: this is what makes `git reflog` possible.', 'core.ignorecase': 'Git treats file names as case-insensitive (set on macOS/Windows file systems).', 'core.precomposeunicode': 'macOS: normalises accented file names so they compare equal.', 'user.name': 'The name written into your commits.', 'user.email': 'The email written into your commits.', 'init.defaultbranch': 'The branch name `git init` creates.', 'pull.rebase': 'Whether `git pull` rebases (true) instead of merging.', 'push.default': 'Which branch a bare `git push` sends.', 'core.editor': 'The editor git opens for commit messages.', 'remote.origin.url': 'Where `origin` is: the address `git fetch` and `git push` talk to.', 'remote.origin.fetch': 'Which remote branches fetch copies, and where it stores them locally.' };

// the last line above i matching re (a section title, a hunk header), or null
const above = (out, i, re) => { for (let j = i - 1; j >= 0; j--) { const m = re.exec(out[j].text); if (m) return { m, j }; } return null; };

function statusEntry(l, X) {
  const m = /^\t(modified|new file|deleted|renamed|copied|typechange|both modified|both added|both deleted|added by us|added by them|deleted by us|deleted by them):\s+(.+)$/.exec(l);
  const sec = above(X.out, X.i, /^(Changes to be committed|Changes not staged for commit|Unmerged paths|Untracked files|Ignored files):$/);
  if (m) {
    const staged = sec && sec.m[1] === 'Changes to be committed', conflict = /^(both|added by|deleted by)/.test(m[1]);
    const what = { modified: 'changed', 'new file': 'new', deleted: 'removed', renamed: 'renamed', copied: 'copied', typechange: 'changed its type (file/symlink)' }[m[1]] || null;
    if (conflict) return R('A conflicted file', `${q(m[2])}: **${m[1]}**: ${m[1] === 'both modified' ? 'both branches changed the same lines' : m[1] === 'both added' ? 'both branches created this file with different content' : 'one side changed it and the other deleted it'}. Open it, resolve the markers, then \`git add ${m[2]}\` and commit.`);
    return R(staged ? 'A staged change' : 'A change not staged', `${q(m[2])} is ${what} and ${staged ? '**staged**: it will be in the next commit. `git restore --staged FILE` takes it back out.' : '**not staged** yet: `git add FILE` stages it for the next commit, `git restore FILE` throws the change away (it cannot be undone).'}`);
  }
  if (/^\t\S/.test(l) && sec && sec.m[1] === 'Untracked files') return R('An untracked file', `${q(l.trim())} is new to git: it is in your folder but not in any commit. \`git add\` it to start tracking, or list it in \`.gitignore\` to hide it.`);
  if (/^\t\S/.test(l) && sec && sec.m[1] === 'Ignored files') return R('An ignored file', `${q(l.trim())} matches a pattern in \`.gitignore\`, so git does not track it.`);
  return null;
}

function diffLine(l, X) {
  const { out, i } = X;
  const hunk = above(out, i, /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/), head = above(out, i, /^diff --git /);
  if (!hunk || (head && head.j > hunk.j)) return null; // the ---/+++ lines of the next file come before its first @@
  if (!/^[+\- ]/.test(l) && !/^\\ No newline/.test(l)) return null;
  if (/^ \S.*\|\s+\d+/.test(l) || /^ \d+ files? changed/.test(l)) return null;
  const file = (above(out, i, /^\+\+\+ b\/(.+)$/) || above(out, i, /^--- a\/(.+)$/) || {}).m;
  let o = Number(hunk.m[1]), n = Number(hunk.m[3]);
  for (let j = hunk.j + 1; j < i; j++) { const t = out[j].text; if (t[0] === ' ') { o++; n++; } else if (t[0] === '-') o++; else if (t[0] === '+') n++; }
  const f = file ? ' of ' + q(file[1]) : '';
  if (l[0] === '+') return R('An added line', `This line was **added**: it is line ${n}${f} in the new version (the \`+\` is not part of the text). An edited line shows as a \`-\` line followed by a \`+\` line.`);
  if (l[0] === '-') return R('A removed line', `This line was **removed**: it was line ${o}${f} in the old version (the \`-\` is not part of the text).`);
  if (l[0] === ' ') return R('An unchanged line', `Context: this line is the same in both versions (line ${o} before, ${n} after)${f}. Git shows a few of them around each change so you can see where it happens.`);
  return R('No newline at end of file', 'The line above has no final newline character. If only this differs, the diff shows a change that is invisible in the text.');
}

function logLine(l, X) {
  let m, g;
  const { out, i, sub, cmd } = X;
  if ((m = /^commit ([0-9a-f]{40})(?: \((.+)\))?$/.exec(l))) return R('A commit', `The full 40-character id of a commit (the short form ${q(sh(m[1]))} is enough in commands).${m[2] ? ' In brackets, the names that point to it: ' + DECO(m[2]) + '.' : ''}`);
  if ((m = /^Author: (.+?) <(.+)>$/.exec(l))) return R('The author', `${q(m[1])} wrote the change. The author is who made the work; the committer (not shown here) is who recorded it, and they differ after a rebase or \`am\`.`);
  if ((m = /^Date:\s+(.+)$/.exec(l))) return R('The date', `When the commit was made, with the author's UTC offset (${q(m[1].split(' ').pop())}).`);
  if ((m = /^Merge: (\S+) (\S+)$/.exec(l))) return R('A merge commit', `This commit has two parents, ${q(m[1])} and ${q(m[2])}: it joins two lines of history.`);
  if ((m = /^ {4}(.*)$/.exec(l)) && above(out, i, /^commit [0-9a-f]{40}/)) return R('The commit message', `The message the author wrote (indented 4 spaces by \`git log\`). The first line is the subject; a good one says what the commit does.`);
  if (sub === 'show' && /^[A-Za-z0-9_]/.test(l) && !above(out, i, /^commit [0-9a-f]{40}/) && /:/.test(cmd)) return R('File content', `A line of ${q(cmd.split(/\s+/).pop())} as it was in that commit: \`git show REV:PATH\` prints a file from history without checking it out.`);
  // oneline and graph
  if ((g = /^([*|\\/ ]+?)(?=[0-9a-f]{7,40} )/.exec(l)) && g[1].includes('*') && (m = new RegExp(`^${HEX}(?: \\(([^)]*)\\))? (.*)$`).exec(l.slice(g[1].length)))) return R('A commit in the graph', `${q(l.slice(g[1].length).split(' ')[0])} ${q(m[2])}${m[1] ? ': ' + DECO(m[1]) : ''}. The \`*\` is a commit; the \`|\`, \`/\` and \`\\\` characters draw the branches. Newest at the top.`);
  if (/^[|\\/ ]*[|\\/][|\\/ ]*$/.test(l) && /[|\\/]/.test(l) && /\*/.test(out.map(o => o.text).join('\n'))) return R('Branch lines', 'Part of the history graph: `|` is a branch continuing, `\\` and `/` are branches splitting off or joining back (a merge).');
  if ((m = new RegExp(`^(${HEX})(?: \\(([^)]*)\\))? (.+)$`).exec(l)) && (/^(log|lg|reflog|whatchanged|shortlog)$/.test(sub) || /--oneline|--graph|--pretty|--format/.test(cmd) || !KNOWN.has(sub))) return R('A commit (one line)', `${q(m[1])} is the abbreviated id, then ${m[2] ? '(' + m[2] + ') the names pointing at it, then ' : ''}the subject: ${q(m[3])}.${m[2] ? ' ' + DECO(m[2]) + '.' : ''}`);
  return null;
}
const KNOWN = new Set(['status', 'commit', 'add', 'diff', 'show', 'init', 'cat-file', 'ls-tree', 'ls-files', 'hash-object', 'write-tree', 'rev-parse', 'branch', 'switch', 'checkout', 'merge', 'rebase', 'push', 'pull', 'fetch', 'stash', 'cherry-pick', 'reset', 'tag', 'remote', 'config', 'clean', 'rm', 'restore', 'bisect', 'describe', 'show-ref', 'symbolic-ref', 'update-ref', 'fsck', 'check-ignore', 'commit-tree', 'merge-base', 'blame', 'mv', 'clone']);

function reflogLine(l) {
  const m = new RegExp(`^(${HEX})(?: \\(([^)]*)\\))? (\\S+)@\\{(\\d+)\\}: (.*)$`).exec(l); if (!m) return null;
  const [, id, deco, ref, n, msg] = m, act = msg.split(': ')[0], rest = msg.slice(act.length + 2);
  const what = /^commit \(initial\)/.test(act) ? 'the very first commit of this repository' : /^commit \(amend\)/.test(act) ? 'a commit rewritten with `--amend`' : /^commit \(merge\)/.test(act) ? 'a merge commit' : /^commit/.test(act) ? `a new commit: ${q(rest)}` : /^checkout/.test(act) ? `you switched branches: ${rest}` : /^reset/.test(act) ? `a reset: ${rest}` : /^rebase \(start\)/.test(act) ? 'a rebase began' : /^rebase \(pick\)/.test(act) ? `the rebase replayed a commit: ${q(rest)}` : /^rebase \(finish\)/.test(act) ? 'the rebase finished and moved the branch' : /^merge/.test(act) ? `a merge: ${q(act.replace(/^merge /, '') + ': ' + rest)}` : /^cherry-pick/.test(act) ? `a cherry-pick: ${q(rest)}` : /^pull/.test(act) ? 'a pull moved it' : `the action ${q(act)}`;
  const ago = n === '0' ? 'the latest move' : `${n} move${n === '1' ? '' : 's'} ago`;
  return R('A reflog entry', `${ref}@{${n}} is where ${ref} was ${n === '0' ? 'just now' : n + ' move(s) ago'}. This entry (${ago}) is ${what}. To get back to this state: ${q('git reset --hard ' + ref + '@{' + n + '}')} (moves your branch, drops uncommitted work) or, safer, ${q('git switch -c rescue ' + id.slice(0, 7))}.`, [['commit', id, 'The commit the ref pointed to after this action.'], ...(deco ? [['names', deco, DECO(deco)]] : []), [`${ref}@{${n}}`, n, 'How many moves ago: 0 is the latest. The reflog is local to this repository and entries expire (90 days by default).'], ['action', msg, what]]);
}

const HINT = (cmd, text) => {
  const t = text || '';
  if (/^git add <file>/.test(cmd)) return /to update/.test(t) ? 'Run `git add FILE` to stage this change for the next commit.' : /to include/.test(t) ? 'Run `git add FILE` to start tracking a new file and stage it.' : /to mark resolution/.test(t) ? 'After fixing the conflict markers in the file, `git add FILE` tells git it is resolved.' : 'Run `git add FILE` to stage it.';
  if (/^git restore --staged/.test(cmd)) return 'Run `git restore --staged FILE` to unstage it: the change stays in your file, but leaves the next commit.';
  if (/^git restore <file>/.test(cmd)) return 'Run `git restore FILE` to throw away your edits and bring back the committed version. This cannot be undone.';
  if (/^git push$/.test(cmd)) return 'Your branch has commits the remote does not: `git push` sends them.';
  if (/^git pull$/.test(cmd)) return /integrate/.test(t) ? 'The branches have diverged: `git pull` (or `git pull --rebase`) combines the remote\'s commits with yours.' : 'The remote has new commits: `git pull` brings your branch up to date.';
  if (/^git merge --abort$/.test(cmd)) return '`git merge --abort` cancels the merge and puts everything back as it was before it started.';
  if (/^git rebase --(continue|abort|skip)/.test(cmd)) return 'Rebase is stopped: `--continue` after fixing and `git add`, `--skip` to drop this commit, `--abort` to go back to before the rebase.';
  if (/^git add$/.test(cmd) || /^git add" /.test(cmd)) return 'Tracked files you changed can be staged with `git add`, or committed straight away with `git commit -a`.';
  return null;
};

function run(ctx) {
  const l = ctx.out[ctx.i].text; if (!l.trim()) return null;
  const sub = (/^git\s+(?:(?:-C|-c)\s+\S+\s+|--\S+\s+)*([a-z][\w-]*)/.exec(ctx.cmd) || [])[1] || '';
  const X = { ...ctx, sub };
  let m;
  if ((m = /^HEAD is now at ([0-9a-f]+) (.*)$/.exec(l))) return R('HEAD moved', /\breset\b/.test(ctx.cmd) ? `${q('git reset')} moved your current branch and HEAD to ${q(m[1])} (${q(m[2])}). With \`--hard\` your files were rewritten to match; commits after it are not gone yet: see \`git reflog\`.` : `HEAD now points straight at commit ${q(m[1])} (${q(m[2])}) with no branch: a detached HEAD. Look around freely; to keep new commits, \`git switch -c NAME\`.`);
  if ((m = /^\s+([0-9a-f]+)\.\.([0-9a-f]+)\s+(\S+)\s+-> (\S+)$/.exec(l))) return R(sub === 'push' ? 'A branch was pushed' : 'A branch was fetched', sub === 'push' ? `The remote branch ${q(m[4])} moved from ${q(m[1])} to ${q(m[2])}: your commits were sent (your local ${q(m[3])} was uploaded).` : `Branch ${q(m[3])} moved on the remote from ${q(m[1])} to ${q(m[2])}; your remote-tracking copy ${q(m[4])} was updated to match. Your own branch is not touched until you merge or rebase.`);
  if ((m = /^ \* \[new (branch|tag)\]\s+(\S+) -> (\S+)$/.exec(l))) return R('A new ' + m[1], sub === 'push' ? `The ${m[1]} ${q(m[2])} did not exist on the remote: it was created there as ${q(m[3])}.` : `The remote has a ${m[1]} ${q(m[2])} you did not have: it is now available as ${q(m[3])}.`);
  const status = statusEntry(l, X); if (status) return status;
  const diff = diffLine(l, X); if (diff) return diff;
  // hints under `git status`
  if ((m = /^\s+\(use "([^"]+)"(?: (.*))?\)$/.exec(l)) || (m = /^\s+\((fix conflicts and run "git commit")\)$/.exec(l))) {
    const h = HINT(m[1], m[2]); if (h) return R('A hint from git', h);
    if (/fix conflicts/.test(m[1])) return R('A hint from git', 'Edit the conflicted files, `git add` each, then `git commit` to finish the merge.');
  }
  // short status
  if (sub === 'status' && (m = /^([ MADRCUT?!])([ MADRCUT?!]) (.+)$/.exec(l)) && /(-\w*s|--short|--porcelain)/.test(ctx.cmd)) {
    const X1 = m[1], Y = m[2], f = m[3];
    return R('A file in short status', `${q(f)}: ${m[1] === '?' ? 'untracked (git does not know it yet)' : [X1 !== ' ' && `staged as ${SIGN[X1] || X1}`, Y !== ' ' && `${SIGN[Y] || Y} in your working folder, not staged`].filter(Boolean).join('; ')}.`, [['X (first column)', X1 === ' ' ? '(blank)' : X1, 'The state in the index (what is staged for the next commit): blank means no staged change.'], ['Y (second column)', Y === ' ' ? '(blank)' : Y, 'The state of the working folder compared with the index: blank means nothing unstaged.'], ['path', f, 'The file.']]);
  }
  if (sub === 'status' && (m = /^## (\S+?)(?:\.\.\.(\S+))?(?: \[(.+)\])?$/.exec(l))) return R('The branch line', `You are on ${q(m[1])}${m[2] ? ', which tracks ' + q(m[2]) : ''}${m[3] ? ' (' + m[3] + ')' : ''}.`);
  const pretty = prettyRow(l, ctx.cmd); if (pretty) return pretty;
  const rl = reflogLine(l); if (rl && (sub === 'reflog' || /@\{\d+\}/.test(l))) return rl;
  const lg = logLine(l, X); if (lg) return lg;
  // commit summary
  if ((m = new RegExp(`^\\[(.+?)(?: \\((root-commit)\\))? (${HEX})\\] (.*)$`).exec(l))) return R('The commit you just made', `A commit was created on ${q(m[1])}${m[2] ? ' (the first one: it has no parent)' : ''}: id ${q(m[3])}, message ${q(m[4])}.${/detached HEAD/.test(m[1]) ? ' You are on a detached HEAD: this commit is on no branch, so give it a name with `git switch -c NAME` or it can get lost.' : ''}`);
  if ((m = /^ (\d+) files? changed(?:, (\d+) insertions?\(\+\))?(?:, (\d+) deletions?\(-\))?$/.exec(l))) return R('The change summary', `The commit touched ${m[1]} file${m[1] === '1' ? '' : 's'}: ${m[2] || 0} line(s) added and ${m[3] || 0} removed. A line you edited counts as one removed and one added.`);
  if ((m = /^ (create|delete) mode (\d+) (.+)$/.exec(l))) return R('A file created or deleted', `${q(m[3])} was ${m[1]}d in this commit. Mode ${m[2]} = ${MODE[m[2]] || 'a file'}.`);
  if ((m = /^ (rename) (.+) => (.+) \((\d+)%\)$/.exec(l))) return R('A rename', `${q(m[2])} became ${q(m[3])}; ${m[4]}% of the content is unchanged, which is how git recognises a move.`);
  if ((m = /^ mode change (\d+) => (\d+) (.+)$/.exec(l))) return R('A mode change', `The permissions of ${q(m[3])} changed from ${m[1]} to ${m[2]}: ${m[2] === '100755' ? 'it became executable' : m[1] === '100755' ? 'it stopped being executable' : 'a different file type'}.`);
  if ((m = /^ Date: (.+)$/.exec(l))) return R('The original date', `Printed after ${q('--amend')}: the commit keeps its original author date even though a new commit object was made.`);
  if ((m = /^ (\S.*?)\s+\|\s+(\d+|Bin)\s*([+-]*)$/.exec(l))) return R('One file in the diffstat', `${q(m[1])}: ${m[2]} line(s) changed; each \`+\` is an added line and each \`-\` a removed one (scaled to fit the width).`);
  // diff headers
  if ((m = /^diff --git a\/(.+) b\/(.+)$/.exec(l))) return R('Start of one file\'s diff', `What changed in ${q(m[2])}${m[1] !== m[2] ? ' (renamed from ' + q(m[1]) + ')' : ''}. The lines that follow: an \`index\` line, \`---\`/\`+++\` for the old and new file, then the hunks.`);
  if ((m = /^index ([0-9a-f]+)\.\.([0-9a-f]+)(?: (\d+))?$/.exec(l))) return R('The index line', `The blob ids of the file before (${q(m[1])}) and after (${q(m[2])})${m[3] ? '; the mode is ' + m[3] + ' = ' + (MODE[m[3]] || 'a file') : ''}. ${m[1] === '0000000' ? 'All zeros: the file did not exist before.' : ''}`);
  if ((m = /^--- (\S+)$/.exec(l))) return R('The old file', m[1] === '/dev/null' ? '`--- /dev/null` means the file did not exist before: this is a new file.' : `Lines starting with \`-\` below come from ${q(m[1].replace(/^a\//, ''))} in the old version.`);
  if ((m = /^\+\+\+ (\S+)$/.exec(l))) return R('The new file', m[1] === '/dev/null' ? '`+++ /dev/null`: the file no longer exists after the change.' : `Lines starting with \`+\` below are in ${q(m[1].replace(/^b\//, ''))} in the new version.`);
  if ((m = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@\s?(.*)$/.exec(l))) return R('A hunk header', `One block of changes: it covers ${m[2] ?? 1} line(s) of the old file starting at line ${m[1]} (${q('-' + m[1] + (m[2] ? ',' + m[2] : ''))}) and ${m[4] ?? 1} line(s) of the new file starting at line ${m[3]} (${q('+' + m[3] + (m[4] ? ',' + m[4] : ''))}).${m[5] ? ' The text after is the nearest enclosing function or heading, to help you find it.' : ''}`);
  // plumbing
  if ((m = /^(tree|parent|object) ([0-9a-f]{40})$/.exec(l))) return R('A commit object field', { tree: 'The snapshot of the whole project at this commit: the id of its root tree. `git cat-file -p` it to see the files.', parent: 'The commit this one builds on. The first commit has no parent; a merge has two.', object: 'The object this tag points to.' }[m[1]]);
  if ((m = /^(author|committer|tagger) (.+) <(.+)> (\d+) ([+-]\d{4})$/.exec(l))) return R('A commit object field', `${m[1] === 'author' ? 'Who wrote the change' : m[1] === 'committer' ? 'Who recorded the commit' : 'Who made the tag'}: ${q(m[2])} <${m[3]}>, at Unix time ${m[4]} = ${when(m[4], m[5])}.`);
  if ((m = /^(\d{6}) (blob|tree|commit) ([0-9a-f]{40})\t(.+)$/.exec(l))) return R('One entry of a tree', `${q(m[4])} is ${OBJ[m[2]].replace(/^an? /, 'a ')}: mode ${m[1]} (${MODE[m[1]] || 'a file'}), id ${q(sh(m[3]))}. A tree stores names and modes; the content lives in the object it points to.`);
  if ((m = /^(\d{6}) ([0-9a-f]{40}) (\d)\t(.+)$/.exec(l))) return R('One entry of the index', `${q(m[4])}: mode ${m[1]} (${MODE[m[1]] || 'a file'}), blob ${q(sh(m[2]))}, stage ${m[3]}${m[3] === '0' ? ' (normal: not in conflict)' : ' (non-zero means a merge conflict: 1 base, 2 ours, 3 theirs)'}. The index is the staging area.`);
  if ((m = /^([0-9a-f]{40}) (refs\/\S+)$/.exec(l))) return R('A ref', `${q(m[2])} points to the commit ${q(sh(m[1]))}. ${/refs\/heads/.test(m[2]) ? 'A branch is nothing more than this file with a commit id.' : ''}`);
  if (/^[0-9a-f]{40}$/.test(l)) return R(sub === 'hash-object' ? 'A blob id' : sub === 'write-tree' ? 'A tree id' : 'An object id', sub === 'hash-object' ? 'The SHA-1 of the file\'s content: the same content always gives the same id. With `-w` it was also stored in `.git/objects`.' : sub === 'write-tree' ? 'The id of a tree object built from what is in the index (staged).' : sub === 'rev-parse' ? 'The full 40-character commit id that the name resolves to.' : 'A full 40-character SHA-1 object id: git\'s name for one commit, tree or file content.');
  if (sub === 'cat-file' && /^(blob|tree|commit|tag)$/.test(l)) return R('Object type', `The object is ${OBJ[l]}.`);
  if (sub === 'cat-file' && /(^|\s)-p\b/.test(ctx.cmd)) return R('The object\'s content', 'The content of the object: for a blob, the file\'s text exactly as committed.');
  if (sub === 'ls-tree' && /--name-only/.test(ctx.cmd)) return R('A name in the tree', `${q(l)} is an entry of the tree (without mode or id because of \`--name-only\`).`);
  if (sub === 'ls-files') return R('A tracked file', `${q(l)} is in the index: git tracks it (it will be in the next commit). Add \`-s\` for each file's mode and blob id.`);
  if (sub === 'symbolic-ref' || (sub === 'rev-parse' && /--abbrev-ref/.test(ctx.cmd))) return R('The current branch', /^refs\//.test(l) ? `${q('HEAD')} is a symbolic ref: it points at the branch ${q(l)}, not directly at a commit.` : `${q(l)} is the branch HEAD points to.`);
  if (sub === 'describe') { m = /^(.+?)-(\d+)-g([0-9a-f]+)$/.exec(l); return R('A readable version name', m ? `${q(m[1])} is the nearest tag, ${m[2]} commit(s) back, then ${q('g' + m[3])} = the abbreviated commit id.` : /^[0-9a-f]{7,}$/.test(l) ? 'No tag was found, so with `--always` git prints the abbreviated commit id.' : `The current commit is exactly the tag ${q(l)}.`); }
  if (sub === 'tag' && /^\S+$/.test(l)) return R('A tag', `${q(l)} is a tag: a fixed name for one commit, usually a release.`);
  if ((m = /^(\S+)\t(\S+) \((fetch|push)\)$/.exec(l))) return R('A remote', `${q(m[1])} is the nickname of a remote repository at ${q(m[2])}; this line is the address used to **${m[3]}**. \`origin\` is the conventional name for where you cloned from.`);
  if (sub === 'remote' && /^\S+$/.test(l)) return R('A remote name', `${q(l)} is a remote: a nickname for another copy of this repository.`);
  if ((m = /^([\w.-]+)=(.*)$/.exec(l)) && sub === 'config') return R('A config setting', /^alias\./.test(m[1]) ? `The alias ${q('git ' + m[1].slice(6))} runs ${q('git ' + m[2])}.` : CONF[m[1]] || `The setting ${q(m[1])} is ${q(m[2])}. Settings come from the system, \`--global\` (~/.gitconfig) and \`--local\` (.git/config) files, the last one winning.`);
  if ((m = /^(\S+?):(\d+):(.*)\t(.+)$/.exec(l)) && sub === 'check-ignore') return R('An ignore rule', `${q(m[4])} is ignored because of line ${m[2]} of ${q(m[1])}: the pattern ${q(m[3])}. To track it anyway, remove or negate the pattern (\`!\`).`);
  if ((m = /^dangling (commit|blob|tree|tag) ([0-9a-f]{40})$/.exec(l))) return R('A dangling object', `The ${m[1]} ${q(sh(m[2]))} exists but no branch, tag or reflog entry reaches it. For a commit this is lost work: ${q('git branch rescue ' + sh(m[2]))} brings it back (until \`git gc\` removes it).`);
  if (sub === 'bisect' || /^(\[[0-9a-f]{40}\]|running ')/.test(l)) {
    if ((m = /^Bisecting: (\d+) revisions? left to test after this \(roughly (\d+) steps?\)$/.exec(l))) return R('Bisect progress', `Binary search: about ${m[1]} commit(s) are still in the range and roughly ${m[2]} more test(s) will find the culprit. Git checked out a middle commit; say \`git bisect good\` or \`bad\` for it.`);
    if ((m = /^\[([0-9a-f]{40})\] (.*)$/.exec(l))) return R('The commit to test', `Git checked out ${q(sh(m[1]))} (${q(m[2])}) in the middle of the suspect range. Test it, then answer good or bad.`);
    if ((m = /^running (.+)$/.exec(l))) return R('Bisect runs your test', `${q('git bisect run')} runs ${q(m[1].replace(/'/g, ''))} on this commit: exit 0 means good, 1-127 (except 125) means bad, 125 means skip.`);
    if ((m = /^([0-9a-f]{40}) is the first 'bad' commit$/.exec(l))) return R('The culprit', `${q(sh(m[1]))} is the first commit where the test fails: the bug came in with it. Read its diff just below.`);
  }
  if ((m = /^(?:error: )?(?:Updates were rejected|failed to push)/.exec(l))) return null;
  if ((m = /^hint:\s*(.*)$/.exec(l))) return R('Advice from git', m[1] ? `A hint line: git explaining what to try. You can silence a kind of hint with ${q('git config advice.NAME false')} (the message names it).` : 'A blank hint line: only spacing inside git\'s advice.');
  if (/^\t/.test(l)) return null;
  if ((m = /^([* ]) (\S+?)\s+(?:-> (\S+)|([0-9a-f]{7,40}) (?:\[(.+?)\] )?(.*))$/.exec(l))) {
    const cur = m[1] === '*';
    if (m[3]) return R('A branch', `${q(m[2])} is an alias pointing to ${q(m[3])}.`);
    return R('A branch', `${cur ? '**You are on it** (the `*`)' : 'A branch'}: ${q(m[2])} is at commit ${q(m[4])} ${q(m[6])}.${m[5] ? ' The brackets show its upstream: ' + q(m[5]) + (/ahead|behind/.test(m[5]) ? ' (ahead = commits not pushed yet, behind = commits on the remote you do not have)' : '') + '.' : ''}`);
  }
  if ((m = /^([* ]) (\S+)$/.exec(l)) && (sub === 'branch' || (sub === 'clone' && false))) return R('A branch', `${q(m[2])}${m[1] === '*' ? ' is the branch you are on (the `*`)' : ' is a local branch'}.${/--merged/.test(ctx.cmd) ? ' It is listed because its commits are already in the current branch, so deleting it loses nothing.' : ''}`);
  if (sub === 'stash' && (m = /^stash@\{(\d+)\}: (.*)$/.exec(l))) return R('A stash entry', `Entry ${m[1]} (0 is the newest): ${q(m[2])}. \`git stash pop\` re-applies the newest and drops it.`);
  if ((m = /^\s+(\d+)\t(.+)$/.exec(l))) return R('Commits per author', `${q(m[2])} made ${m[1]} commit(s) (${q('shortlog -sn')}: summary, sorted by number).`);
  if ((m = /^(.+) \((\d+)\):$/.exec(l)) && sub === 'shortlog') return R('An author', `${q(m[1])} has ${m[2]} commit(s), listed below by subject.`);
  if (sub === 'shortlog' && /^ {6}\S/.test(l)) return R('A commit subject', 'The subject of one of the author\'s commits.');
  return null;
}

export default {
  id: 'git',
  cmd: /^git\b/,
  tables: [],
  explain: run,
  lines: [
    // status, commit
    [/^On branch (.+)$/, 'You are on the branch `$1`: new commits will be added to it.'],
    [/^HEAD detached (?:at|from) (\S+)$/, 'Detached HEAD: you are looking at commit `$1` and not on any branch. Commits made now belong to no branch and can be lost: `git switch -c NAME` keeps them, `git switch main` leaves.'],
    [/^Your branch is up to date with '(.+)'\.$/, 'Your branch and `$1` point to the same commit as of your last fetch. Nothing to push or pull.'],
    [/^Your branch is ahead of '(.+)' by (\d+) commits?\.$/, 'You have $2 commit(s) that `$1` does not have yet. `git push` sends them.'],
    [/^Your branch is behind '(.+)' by (\d+) commits?, and can be fast-forwarded\.$/, '`$1` has $2 commit(s) you do not have, and nothing of yours is missing there: `git pull` just moves you forward.'],
    [/^Your branch and '(.+)' have diverged,$/, 'Both your branch and `$1` have commits the other lacks: the history forked. `git pull --rebase` (or a merge) combines them.'],
    [/^and have (\d+) and (\d+) different commits each, respectively\.$/, '$1 commit(s) exist only on your branch and $2 only on the remote one.'],
    [/^Changes to be committed:$/, 'The **staged** changes: what the next `git commit` will record. Put a change here with `git add`.'],
    [/^Changes not staged for commit:$/, 'Tracked files you changed that are not staged. `git add FILE` stages them for the next commit; `git restore FILE` discards the change.'],
    [/^Untracked files:$/, 'Files git has never been told about: not in any commit and not ignored. `git add FILE` starts tracking one; `.gitignore` hides the ones you never want.'],
    [/^Unmerged paths:$/, 'Files with an unresolved merge conflict. Edit each, remove the `<<<<<<<` markers, `git add` it, then commit.'],
    [/^You have unmerged paths\.$/, 'A merge stopped on conflicts and is not finished. Resolve the files below, then `git commit`; or `git merge --abort` to cancel.'],
    [/^nothing to commit, working tree clean$/, 'Everything is committed: the working folder equals the last commit, so a `git commit` would have nothing to record.'],
    [/^no changes added to commit \(use "git add" and\/or "git commit -a"\)$/, 'You changed files but staged nothing, so there is nothing to commit. Stage with `git add`, or use `git commit -a` for tracked files.'],
    [/^nothing added to commit but untracked files present \(use "git add" to track\)$/, 'The only new things are untracked files, and untracked files are never committed by themselves: `git add` them first.'],
    [/^nothing to commit \(create\/copy files and use "git add" to track\)$/, 'The folder has no tracked changes and no files git does not know yet: nothing to commit.'],
    [/^No commits yet$/, 'This repository has no commits yet: the first `git commit` creates the first one.'],
    [/^\(No editor in this lab: give the message with -m "…"\)$/, 'A note from the lab: this terminal has no text editor, so write the commit message on the command line with `-m "message"`. A real git opens your editor here.'],
    [/^Aborting commit due to empty commit message\.$/, 'git stops when the message is empty. Give one with `-m "message"` (or write one in the editor).'],
    [/^No changes\.$/, '`git add -p` offers each changed hunk to stage, and there is no unstaged change to offer.'],
    [/^\*\*\* Please tell me who you are\.$/, 'Git needs a name and email for the commit: `git config --global user.name "You"` and `git config --global user.email you@example.com`.'],
    [/^fatal: unable to auto-detect email address/, 'Git could not work out an email for the commit author: set one with `git config --global user.email you@example.com`.'],
    // init, objects, errors
    [/^(Initialized empty|Reinitialized existing) Git repository in (.+)$/, '$1 repository: git created (or found) the `.git` folder at `$2`, where all history is stored. A second `git init` is harmless.'],
    [/^ref: refs\/heads\/(\S+)$/, '`.git/HEAD` holds a reference, not a commit: HEAD points to the branch `$1`, so a new commit moves `$1`.'],
    [/^fatal: (?:Not a valid|not a valid) object name (.+)$/, 'Git cannot find `$1`: there is no commit, tag or branch with that name or id here. Check it with `git log --oneline --all` or `git branch -a`.'],
    [/^fatal: (.+): not a valid SHA1$/, 'Git does not know `$1` as an object id: it is not a full, existing hash. Take a real one from `git reflog` or `git log`.'],
    [/^fatal: ambiguous argument '(.+)': unknown revision or path not in the working tree\.$/, 'Git could not tell whether `$1` is a branch/commit or a file name: no branch, tag or file with that name exists here. Check `git branch -a` or write `-- FILE` for files.'],
    [/^Use '--' to separate paths from revisions, like this:$/, 'Git suggests the `--` separator: everything after it is a file path, everything before it is a revision.'],
    [/^'git <command> \[<revision>\.\.\.\] -- \[<file>\.\.\.\]'$/, 'The shape of a command with both revisions and files: revisions first, then `--`, then paths.'],
    [/^fatal: bad revision '(.+)'$/, '`$1` is not a revision git understands. A range needs real commits on both sides: `A..B` with branch or commit names.'],
    [/^(?:fatal|error): pathspec '(.+)' did not match any (?:files|file\(s\) known to git)$/, 'No tracked or existing file matches `$1`: a typo, the wrong folder, or git does not know the file yet. Check with `git status` and `ls`.'],
    [/^fatal: a branch named '(.+)' already exists$/, 'The branch name `$1` is taken. Pick another, or `git switch $1` to go to the existing one.'],
    [/^error: branch '(.+)' not found\.?$/, 'There is no local branch `$1`: check the name with `git branch`.'],
    [/^fatal: the requested upstream branch '(.+)' does not exist$/, 'Git cannot set `$1` as upstream because it does not exist (yet): `git fetch` it first, or push with `git push -u origin BRANCH` which creates it.'],
    [/^fatal: There is no merge to abort \(MERGE_HEAD missing\)\.$/, '`git merge --abort` only works while a merge is in progress and stopped. There is none now, so there is nothing to cancel.'],
    [/^fatal: [Nn]o rebase in progress\??$/, '`git rebase --abort` (or `--continue`) works only while a rebase is stopped halfway. None is running.'],
    [/^You need to start by "git bisect start"$/, '`git bisect good|bad|log` only works after you begin a session with `git bisect start`.'],
    [/^status: waiting for both 'good' and 'bad' commits$/, 'Bisect has started: it needs one commit you know is good and one you know is bad to start its binary search.'],
    [/^status: waiting for 'good' commit\(s\), 'bad' commit known$/, 'You gave the bad commit; now give a good one (an older commit or tag where it worked): `git bisect good TAG`.'],
    [/^bisect found first 'bad' commit$/, 'Bisect finished: the commit above is the first one where the test fails. `git bisect reset` returns you to your branch.'],
    // diff headers that stand alone
    [/^new file mode (\d+)$/, 'This file did not exist before: the diff below is all additions. Mode $1 says what kind of file it is (100644 regular, 100755 executable).'],
    [/^deleted file mode (\d+)$/, 'This file was deleted: the diff below is all removals.'],
    [/^(?:old|new) mode (\d+)$/, 'The file\'s permission mode ($1) before or after the change: usually the executable bit was added or removed.'],
    [/^similarity index (\d+)%$/, 'Git detected a rename or copy: the two files are $1% identical.'],
    [/^rename (?:from|to) (.+)$/, 'One side of a rename: `$1`. Git does not store renames, it detects them by comparing content.'],
    [/^Binary files (.+) differ$/, 'A binary file changed; git cannot show a line diff for it: `$1`.'],
    // test output printed by `git bisect run`
    [/^> (\S+@\S+) (\S+)$/, 'npm announces the script it runs (`$2` from package.json) for the package `$1`: this is your test command, run by `git bisect run`.'],
    [/^> \S.*$/, 'The command line behind the npm script. Its exit code decides good (0) or bad (1-127 except 125) for this commit.'],
    [/^✔ .+$/, 'A passing test.'],
    [/^✖ .+$/, 'A failing test: a non-zero exit makes bisect mark this commit **bad**.'],
    [/^\s+expected \S.*$/, 'What the failing test expected against what the code returned.'],
    // merge, rebase, switch
    [/^Updating ([0-9a-f]+)\.\.([0-9a-f]+)$/, 'Your branch moves from commit `$1` to `$2`: git is about to fast-forward, applying the other branch\'s new commits.'],
    [/^Fast-forward$/, 'A fast-forward merge: your branch had nothing the other did not, so git just moved the branch pointer ahead. No merge commit was created.'],
    [/^Auto-merging (.+)$/, 'Both branches changed `$1`; git merged the changes automatically where they did not touch the same lines.'],
    [/^CONFLICT \((.+?)\): Merge conflict in (.+)$/, 'A **conflict** in `$2`: both branches changed the same lines, so git cannot choose. Open the file, resolve the `<<<<<<<` / `=======` / `>>>>>>>` blocks, `git add` it, then `git commit`.'],
    [/^CONFLICT \((.+?)\): (.+)$/, 'A **$1** conflict: $2. Decide what to keep, then `git add` or `git rm` the file and continue.'],
    [/^Automatic merge failed; fix conflicts and then commit the result\.$/, 'The merge stopped halfway. `git status` lists the conflicted files; fix them, `git add`, then `git commit`. `git merge --abort` goes back to before the merge.'],
    [/^Merge made by the '(\w+)' strategy\.$/, 'A real merge commit was created, using the `$1` strategy, because the branches had diverged.'],
    [/^Already up to date\.$/, 'Nothing to merge or pull: your branch already has everything the other one has.'],
    [/^merge: (.+) - not something we can merge$/, 'There is no branch or commit called `$1` to merge. Check the spelling with `git branch -a`.'],
    [/^Successfully rebased and updated (\S+)\.$/, 'The rebase finished: your commits were replayed on top of the new base, and `$1` now points to the rewritten commits (new ids).'],
    [/^Current branch (\S+) is up to date\.$/, '`$1` already sits on top of the target branch, so the rebase had nothing to do.'],
    [/^Rebasing \((\d+)\/(\d+)\)/, 'Rebase is replaying commit $1 of $2 on the new base.'],
    [/^Could not apply (\S+)\.\.\. (.*)$/, 'Replaying commit `$1` (`$2`) hit a conflict. Fix the files, `git add` them, then `git rebase --continue`.'],
    [/^Switched to a new branch '(.+)'$/, 'The branch `$1` was created at the current commit and you are on it now.'],
    [/^Switched to branch '(.+)'$/, 'You are on `$1` now: your files were changed to match it.'],
    [/^Already on '(.+)'$/, 'You are already on `$1`; nothing changed.'],
    [/^Previous HEAD position was ([0-9a-f]+) (.*)$/, 'You left the detached commit `$1` ("$2"). If you made commits there that no branch names, find them later with `git reflog`.'],
    [/^Updated (\d+) paths? from the index$/, 'git wrote $1 file(s) from the index into your folder. 0 means there was nothing to restore: `--ours`/`--theirs` only touch files that are in conflict, and none is.'],
    [/^Your branch is ahead of '(.+)' by (\d+) commit\.$/, 'You have $2 commit that `$1` does not have yet. `git push` sends it.'],
    [/^error: Your local changes to the following files would be overwritten by (\w+):$/, 'Git refuses to $1 because it would destroy edits you have not committed. Commit them, `git stash`, or discard them first. The files are listed below.'],
    [/^Please commit your changes or stash them before you (.+)\.$/, 'Save your work first: `git commit` it or `git stash` it, then try again.'],
    [/^fatal: refusing to merge unrelated histories$/, 'The two branches share no common ancestor, so git will not merge them by default. If that is intended, add `--allow-unrelated-histories`.'],
    // branches, tracking, remotes
    [/^Deleted branch (\S+) \(was ([0-9a-f]+)\)\.$/, 'The branch name `$1` was removed; its last commit was `$2`. The commits are still there and `git branch NAME $2` brings it back.'],
    [/^branch '(.+)' set up to track '(.+)'\.$/, 'Upstream set: `git pull` and `git push` on `$1` now default to `$2`, and `git status` compares them.'],
    [/^From (\S+)$/, 'The remote repository `git fetch`/`pull` is reading from.'],
    [/^ \* \[new tag\]\s+(\S+) -> (\S+)$/, 'A new tag `$1` came down from the remote.'],
    [/^To (\S+)$/, 'The remote repository this `git push` talks to.'],
    [/^ ! \[rejected\]\s+(\S+) -> (\S+) \((.+)\)$/, 'The remote **rejected** `$1`: $3. Someone pushed first, so yours is not a fast-forward. `git pull --rebase`, then push again; never force it blindly.'],
    [/^error: failed to push some refs to '(.+)'$/, 'The push did not go through for at least one branch (see the `[rejected]` line above).'],
    [/^Everything up-to-date$/, 'The remote already has all your commits: there was nothing to push.'],
    [/^Saved working directory and index state (.+)$/, 'Your uncommitted work was saved on the stash stack (`$1`) and your folder went back to the last commit. `git stash pop` brings it back.'],
    [/^Dropped (refs\/stash@\{\d+\}) \(([0-9a-f]+)\)$/, 'The stash entry was applied and removed (`$1`). Its commit `$2` is still recoverable for a while.'],
    [/^No local changes to save$/, 'There was nothing to stash: no tracked changes.'],
    [/^Would remove (.+)$/, '`git clean -n` is a dry run: it would delete `$1` (an untracked file). Nothing was removed. Run it with `-f` to really delete.'],
    [/^Removing (.+)$/, '`git clean -f` deleted the untracked file `$1`. It was never committed, so it cannot be recovered.'],
    [/^rm '(.+)'$/, '`git rm` removed `$1` from tracking (with `--cached` the file stays on disk). Commit to record it.'],
    // advice
    [/^hint: Updates were rejected because the remote contains work that you do$/, 'Why the push failed: the remote has commits you do not have locally.'],
    [/^hint: have locally\. This is usually caused by another repository pushing to$/, '(continued) another person or machine pushed to the same branch first.'],
    [/^hint: the same ref\. If you want to integrate the remote changes, use$/, '(continued) so fetch their work before pushing.'],
    [/^hint: 'git pull' before pushing again\.$/, 'The fix: `git pull` (or `git pull --rebase`), then push again.'],
    [/^hint: See the 'Note about fast-forwards' in 'git push --help' for details\.$/, 'Where to read more about why non-fast-forward pushes are refused.'],
    [/^hint: If you are planning on basing your work on an upstream$/, 'Git explains the failure: the upstream branch does not exist locally yet.'],
    [/^hint: Disable this message with "git config set advice\.(\w+) false"$/, 'This hint can be turned off: it is the `advice.$1` setting.'],
    // conflict markers
    [/^<{7}( .+)?$/, 'A merge-conflict marker: from here to `=======` is YOUR side (the branch you were on). Keep what you want, delete the three marker lines, `git add` the file.'],
    [/^={7}$/, 'The divider of a merge conflict: your side above, the other branch\'s side below.'],
    [/^>{7} .+$/, 'The end of the conflict: the lines between `=======` and here came from the branch named. Remove the markers once the file reads right.'],
  ],
};
