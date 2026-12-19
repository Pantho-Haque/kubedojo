# Git course and test report (December 2026)

## What was added

A new Kubernetes & DevOps course, **Git, in depth** (`/academy/git`): 4 modules, 11 lessons, 96 cards. Facts follow **git 2.56.0** and git-scm.com/docs.

The labs run on a Git simulator (`gitsim.js`, `gitcmd.js`). It computes real SHA-1 object ids over Git's object formats, with a fixed author and clock, so every commit id, tree id, short id and message matches what real git prints for the same session.

| Module | Lessons | Playground |
|---|---|---|
| 1. Inside Git | Blobs, trees and commits · Working tree, index and HEAD · Refs, branches and detached HEAD | `hash-object -w`, `cat-file -t/-p/-s`, `find .git/objects`, `HEAD^{tree}` with a live object graph; stage only the fix (`diff`, `diff --staged`, `MM`, `restore`); `cat .git/HEAD`, branch, and rescue a detached commit |
| 2. Combining and undoing | Merge · Rebase · Undo | A fast-forward plus a real conflict, resolved into merge commit `5affda1`; rebase onto main, see new ids in the reflog, then fast-forward; controls comparing amend, reset `--soft/--mixed/--hard` and revert, with "already pushed" and "uncommitted edits" toggles |
| 3. Working with others | Remotes · Stash and cherry-pick | Push rejected "(fetch first)", "stale info" lease, divergent-pull hint, `pull --rebase`, `push -u`, with the server's branch shown; stash, cherry-pick a fix to main, `stash pop` |
| 4. Recovering and tooling | Reflog · Bisect · Config, ignore, hooks | Undo a `reset --hard` with `HEAD@{1}`; bisect 7 commits by hand or with `git bisect run npm test`; an alias, `check-ignore -v`, and untracking a committed `.env` |

Each lesson has a hook, a 4–6 step visualisation with a prediction, quizzes with feedback for each wrong answer, a "Meet the commands" card, a playground with 3 goals, a common-mistake card plus a "going further" card, and a recap with real commands.

The command dictionary (`content/academy/git/commands.js`) has 35 entries: 30 git commands with every flag the labs accept, the `git lg` alias, and shell commands. Each entry covers where the name comes from, what it does, usage, flags, examples with real output, a trap, and related entries.

## Tests added

| File | What it checks |
|---|---|
| `scripts/git-commands.test.mjs` (12 tests, in `npm test`) | Dictionary complete. Lesson shape, and ids unique across all courses. Every goal's solution runs and reaches its goal, and none starts done. Lab state can be cloned (the engine snapshots it for Undo). Every Try chip is understood. The undo controls cover every tool, situation and refusal. **Byte-for-byte against real git**: object ids, the merge lab's fast-forward, conflict, merge commit and `--graph`, and the whole bisect transcript including `bisect log`. Remotes: fetch first, stale lease, divergent pull, the lease trap after a fetch, missing upstream. Edge cases: not a repository, unknown commands (with the "most similar command" hint), unknown flags, missing values, nothing to abort, bad revisions, dirty-tree refusals, unmerged branch delete, empty stash, untracked files not stashed, detached-commit warning, reflog rescue, ignore rules, `rm --cached`, combined short flags, aliases |
| `scripts/git-vs-real.mjs` (manual, needs git 2.56+) | Replays 11 lab sessions (about 200 lines) in the simulator and in real git, and prints every difference. Result: **0 unexpected differences**. Deliberate ones are listed in the file: rebase progress drawn with `\r`, long usage dumps, and a Date line real git adds only because the harness pins the author date |
| `scripts/e2e-course.mjs git` | Every card at 1440×900, 1280×720, 960×700 and phone size, in the production build |
| `scripts/e2e-edge.mjs` | Now also sends hostile input to six Git terminals |

## Bugs found and fixed

| # | Where | Bug | Fix |
|---|---|---|---|
| 1 | Simulator, merge | A merge commit made with `--no-edit` after a conflict had the wrong id. Real git keeps `# Conflicts:` lines in the message, and prints no diffstat for merge commits | Both now match (`5affda1`) |
| 2 | Simulator, bisect | Wrong midpoint: it picked commit 4 of 7, where git picks 3. Git walks candidates oldest first | Now matches git's midpoints, estimates, `'bad'` wording and `running 'npm' 'test'` |
| 3 | Simulator, bisect | `git bisect log` was a rough summary | Now real git's format: comments, replayable commands and status lines |
| 4 | Simulator, `log --graph` | Commits came in date order. `--graph` implies `--topo-order`, which shows a merge's second parent first | Added topological order (`GS_topo`) |
| 5 | Simulator, stash | The stash commit id was wrong: git writes the WIP commit message with no trailing newline | Commits can be written without the newline |
| 6 | Simulator, decorations | Ref order was alphabetical; git lists them in reverse (`HEAD -> main, tag: v1, feat`) | Reversed. Reflog lines are now decorated too, as in a terminal |
| 7 | Simulator, small texts | Several messages differed from real git: `cat-file -e` on a bad name (fatal, 128), empty `stash pop` (128), `reset` with a bad revision, the full detached-HEAD advice, the note shown again when already detached, a missing "Previous HEAD position" line, a missing `cherry-pick` Date line, missing "Updated N paths from the index", `diff --stat` ignored, `remote add` succeeding with no remote | All match now (found by `git-vs-real.mjs`) |
| 8 | Lab design | A test function stored in lab state would be lost when the engine snapshots state for Undo | Tests are looked up by name (`GS_TESTS`) |
| 9 | Validator | Read cards longer than 700 characters, long captions, overflowing node labels, lessons over 12 minutes, multi-choice quizzes without per-option feedback | Split into "going further" cards, trimmed, widened, added feedback. 0 warnings |
| 10 | Test harness (`browser.mjs`, all suites) | After the Mac slept with the lid closed, headless Chrome stopped answering. The edge suite then waited 30 s per page until it hit the 2-hour limit | After 10 timeouts in a row it stops with "Chrome stopped answering… did the machine sleep?" |

## Results

- `npm test`, `npm run lint`, `npm run typecheck`: pass.
- learn-studio validator: 11 lessons, 0 warnings. `build-academy`: 20 courses, 257 lessons, no problems.
- `e2e-course git`: **509 checks, 0 failed**.
- `e2e-edge` (whole app, with the Git and Claude Code courses): **4215 checks, 0 failures** (616 routes at 2 sizes, 1105 internal links, 55 input targets).
- `qa`: 238/239. The one failure is the known "[stress] mass delete … no ghosts" timing check (pods clear in about 7 s against a 4 s limit without a GPU), not a bug.

### Final full-app pass (after everything, on the final build)

- `npm test`, `npm run lint`, `npm run typecheck`: pass. `git-vs-real.mjs`: 0 unexpected differences.
- `e2e-edge`: 4215 checks, 0 failures.
- `qa`: 238/239, the same known timing check.
