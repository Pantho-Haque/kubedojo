# Simulator fixes, learning paths and search (December 2026)

This round had four parts:
1. Fix the simulator bugs reported in `QUIZ-ARENA-REPORT.md`.
2. Add learning paths.
3. Add site search.
4. Add the Kubernetes security course (see `K8S-SECURITY-COURSE-REPORT.md`).

Testing came after all four: first each feature, then the whole app.

## 1. Simulator bugs fixed

Each fix was checked against the real tool and has a regression test:
- `scripts/k8s-docker-sim.test.mjs`
- `scripts/linux-helm-sim.test.mjs`
- `scripts/git-commands.test.mjs`
- `scripts/studio-engine.test.mjs`

The real tools were kubectl 1.36, Docker 29.8, Compose 5.5, Helm 2.17 and 3.19 sources, and git 2.56.

| Simulator | Bug | Fix |
|---|---|---|
| Kubernetes | `create deployment --dry-run=client -o yaml` created the deployment | `--dry-run=client\|server\|none` on every mutating verb; the cluster is left untouched; real output and errors |
| Kubernetes | `get pv,pvc -A` failed | Added a cluster-scoped PersistentVolume kind, dynamic `pvc-<uid>` volumes, and the real columns |
| Docker | `compose config` did not interpolate, and crashed on an empty service | `.env` and shell interpolation (`${V:-d}`, `${V:?msg}`, `$$`…) with real warnings and errors; an empty service is rejected the way Compose v5 does |
| Docker | `compose ps` showed the wrong ports | A shared port parser (IP, protocol, ranges, random host port) for compose and `run -p` |
| Docker | `inspect {{.State.OOMKilled}}` printed `<no value>` | The full `.State` object |
| Docker | `rmi` removed an image a container used | Real conflict errors, `-f` semantics, untag/delete output |
| Docker | `network connect` with no arguments printed "undefined" | The real usage error, exit 1 |
| Linux | `ps -p 1` showed `init` | PID 1 is `systemd`; procps column widths and headers; unknown `-o` fields are an error |
| Helm 2 | `ls --deleted` and `-a` printed nothing | `list` follows v2.17: status flags, newest revision per release, regex filter, `-q -r -d -c -m` |
| Helm 2 | No per-command `--help` | v2.17.0 help for 24 commands, and `helm help CMD` |
| Helm 3/4 | Only the first `-f` was used | `MergeValues` order: files left to right, then `--set`, then `--set-string` |
| Helm 3/4 | `helm template NAME` ignored the name | `.Release.Name` is NAME, or `release-name`; `install --dry-run -g` and the name errors |
| Helm dictionary | `--force` text was wrong | Helm 3 `--force`; Helm 4 `--force-replace`, `--force-conflicts`, and the deprecated `--force` |
| Helm 4 lessons | Missing Helm 3 bug-fix end date | Added "bug fixes ended September 9, 2026" (security fixes still end February 10, 2027) |
| Git | `rebase <branch>` ignored the branch | `rebase <upstream> [<branch>]`, `--onto`, `--autosquash`, real errors and reflog entries |
| Git | `reflog show main` printed `HEAD@{0}` | A reflog per branch, and `main@{n}` |
| Git | `hash-object` failed outside a repo | `hash-object` and `config` work outside a repo (`-w` needs one) |
| Git | `config --local` showed global values | Separate global and local scopes, `--show-origin`, `--unset`, `get/set/list` |
| Git | `stash pop` with a conflict dropped the stash | A 3-way merge with conflict markers; the entry is kept; exit 1 |
| Git | Missing commands | 14 commands and many options added, each in the dictionary and on a lesson card |
| Studio engine | A goal already met when a play opened never completed | Goals are checked after the card is built |
| Studio engine | A select always started on its first option | `ctrl.js`: a control's `value` and `init().v` win (this also fixed selects in 4 courses) |
| Studio engine | A controls play dropped `init()` values that have no control | `s.v = { ...s.v, ...defaults }` (found by the RAG suite: "NaN B RAM") |

Not done yet:
- the explorer installs only the release `pizza`;
- `helm2 ls --offset` and `--output`;
- compose `ps` has no COMMAND or CREATED column;
- in git: `mv`, `blame`, `grep`, `worktree`, `clone`, and interactive `add -p`.

## 2. Learning paths

- **Data:** `content/academy/paths.json` holds 5 paths: Platform engineer, AI engineer, Go engineer, Backend and data, and Helm 2 to 4. The build validates them (ids, text fields, 2 or more courses, no duplicates, known courses) and writes them to `index.paths`.
- **Pages:**
  - `/academy/paths` shows a card per path, with course chips and progress.
  - `/academy/paths/<id>` shows a timeline of courses with a state per course (done, you are here, started, to do).
  - Each path offers "Start" or "Continue" to the next lesson, "Path finished" at the end, and "Quiz on this path". The quiz's `?course=` now takes a comma-separated list.
- **Links:** the home page has a learning paths section and a "Follow a path" button. Breadcrumbs, page metadata and prerendered pages cover the new routes.
- **Rule:** every course must be on a path. `search-paths.test.mjs` enforces it, and the new-tutorial skill says so.

## 3. Search

- **Index:** `scripts/lib/search.mjs` builds `generated/search.json` (1100+ entries, about 250 KB gzipped). It is loaded only on the search page. It holds:
  - every course and path;
  - every lesson, using only the words a learner reads (figure internals are left out);
  - every studio glossary term (linked to `glossary#term`);
  - every command, both studio dictionaries and the command-line courses' dictionaries (linked to the first lesson that uses it).
- **Ranking:** `src/academy/search/rank.js`.
  - Every word must match as a word prefix.
  - Title hits beat text hits.
  - An exact title or phrase gets a bonus.
  - Courses and paths come first.
  - Symbols alone match nothing.
- **Page:** `/academy/search?q=&k=`.
  - Kind filters with counts; empty kinds are disabled.
  - Highlighted matches and snippets.
  - Keys: ↑ ↓, Enter and Esc.
  - Idea chips before you type.
  - The header has a Search button; `/` opens search anywhere except while typing in inputs, editors and terminals, including inside a studio's shadow root.

## Tests added
- **`scripts/search-paths.test.mjs`:**
  - paths valid, every course on a path;
  - every search link points at a real course, lesson, glossary or path;
  - counts and the size budget;
  - no raw markup;
  - ranking cases and edge queries.
- **`scripts/e2e-explore.mjs`** (`npm run e2e:explore`), with four phases:
  - **paths:** every path at desktop and phone width: fresh, then course 1 done, then all done; the quiz preselect; a 404 for an unknown path; the home links.
  - **search:** typing, URL sync, filters, keyboard, odd and hostile queries, top hits of 23 queries opening real pages, phone.
  - **slash:** `/` from a page, and never from the /app terminal, the search box or a studio terminal.
  - **edges:** corrupt or unreadable progress, storage that throws, dark theme.
- **`scripts/e2e-course.mjs`:** the "no undefined/NaN" check now allows correct prose: "distance is NaN", "return NaN", `undefined receiver`, "null or undefined", "is undefined". The failure message now quotes the match that failed, not the first "undefined" on the page.

## Bugs found while testing, and fixed

| Where | Bug | Fix |
|---|---|---|
| search.css | Phone search page had no side padding | `padding-block` instead of `padding`, so `.wrap` keeps its sides |
| search.css | The global focus ring was drawn inside the search box | No outline on the input; the box shows focus |
| hub.css | The quiz banner sat against the paths section | Added a bottom margin |
| rank.js | A query of only symbols (`(*+?[\`) matched everything | A word needs a letter or digit |
| search index | Studio lessons indexed figure internals ("set wh ok var…") | Only readable card fields are indexed |
| content/quiz/claude-code.json | A `try` showed "Unknown command" in a fresh window | It now runs `!ls .claude/skills`, which shows the cause the question asks about |

## Results

| Suite | Result |
|---|---|
| `npm test` | 186 + 185 pass |
| lint, typecheck | clean |
| `e2e-explore` | 332 checks, 0 failed |
| `e2e-course k8s-security` | 583 checks, 0 failed |
| `e2e-course git` | 509 checks, 0 failed |
| `e2e-quiz` (24 courses) | 1760 checks, 0 failed |
| `e2e-course`, lessons with select controls | observability 172/172, postgres 133/133, mcp 43/43, claude-code 90/90, ml-foundations 397/397, n8n 226/227 (a false alarm; after the regex fix, the re-run is 51/51), rag 579/579, ai-engineering 437/437 |
| `e2e-edge` (whole app, after the click-to-explain build) | 5204 checks, 0 failed |
| `qa` | 239/239 |
