# Click to explain: report

Learners can now click any output line in any lesson's terminal and get a plain explanation of what it means. That covers all 24 courses: the 18 courses that use the site's shared terminal, plus the 6 Go courses, whose workbench has its own console.

## What the learner sees

### Clicking a line
- Hovering an output line highlights it, and its tooltip reads "Click to explain this line".
- Clicking opens a small panel just under the line, inside the terminal. If there's no room below, it opens above.
- The panel has a title and a short explanation, in the course's own words.
- For table output, the panel adds a row for every column, with the value in this row and what it means. Examples: `kubectl get` and `docker ps`, `psql` results, `helm list`, `git log --oneline`. Clicking a header row explains the columns. The column under the click is highlighted.
- Errors get the cause and the fix, and the exit code where it matters. For example, `ImagePullBackOff` events, `fatal: not a git repository`, `ERROR: deadlock detected` and `panic: assignment to entry in nil map`.

### Keyboard
- At the prompt, Alt+↑ jumps to the last output line.
- ↑ and ↓ move between lines.
- Enter or Space explains the focused line.
- Esc closes the panel and gives the prompt back.
- In the Go console, every line can be reached with Tab, and Enter or Space explains it.

### What doesn't open the panel
- Selecting text to copy it.
- Clicking a command line.
- Clicking empty space. This still focuses the prompt, as before.
- Ctrl-L and `clear` also close the panel.

### Phones
The same panel appears, full width.

## How it works

| Piece | File | What it does |
|---|---|---|
| Terminal hook | `src/terminal/terminal.js`, `terminal.css` | Each line keeps its text and class (`_kt`). The click and keyboard handlers find the command above the line and the whole output block, then render the panel. The knowledge is lazy-loaded on the first click. |
| Go console hook | `src/go/components/workbench/Console.tsx`, `src/go/go.css` | Splits `go run` output into lines (stdout, stderr and exit status) and adds the same panel in Go's theme. |
| Core | `src/terminal/explain/core.js` | Strips prefixes like `sudo`, `env X=1` and `time`. Detects tables (aligned columns, `psql` pipe tables, known headers). Tries the tools in order: a tool's own `explain()`, then its `lines` rules, then its column meanings. A tool can delegate, for example `kubectl exec … -- psql` and `docker exec … sh`. It can also offer a fallback that runs after every specific tool. |
| Knowledge | `src/terminal/explain/tools/*.js` | 16 tools: kubectl, docker, cluster (kind, k3d, minikube), git, helm (2/3/4), terraform, gitops (argocd, flux, gh, act), postgres, observability (promtool, logcli, otel), mcp, claude, n8n, aiml (ollama, vector and eval tools), go, shell (Linux), and common. About 535 KB of source in its own lazy chunk; none of it loads until the first click. |

### Accuracy rules
- Explanations describe the real tool at the version the course teaches.
- Where the simulator's output differs from the real tool, the text says so. For example, real Go labels a deadlocked goroutine `[chan send]` where the teaching runtime prints `[running]`.
- Catalog meanings apply only to catalog queries. A column the user created, such as `owner` in their own `accounts` table, is explained as their own data, not as the catalog column `owner`.

## Coverage

To prove that every line is covered, we capture the real output of every simulator, the same way a learner produces it. That means every lesson command, read-step example, cheat sheet row and quiz "try" line, plus every dictionary example:

| Corpus | Capture script | Commands or runs | Non-blank lines |
|---|---|---|---|
| Studio courses (git, postgres, observability, mcp, claude-code, n8n, rag, ai-engineering, ml-foundations, k8s-security) | `capture-studio.mjs` | 810 | 2,554 |
| App/dojo engine (kubernetes, docker, helm 3/4, cicd) | `capture-engine.mjs` | 794 | 5,225 |
| Linux | `capture-linux.mjs` | 331 | 1,231 |
| Explorer labs (terraform and others) | `capture-explorer.mjs` | 188 | 1,207 |
| Helm 2 | `capture-explorer.mjs` | 102 | 1,435 |
| Go: program library, gotchas, and 15 programs that break on purpose | `capture-go.mjs` | 100 | 288 |
| **Total** | | **2,325** | **11,940** |

`scripts/explain.test.mjs` (part of `npm test`) checks:
- **Every line is explained.** Every non-blank line in every corpus gets a real explanation, not the "no explanation" fallback.
- **Every table column has a meaning.**
- **The tools are well-formed,** with no catch-all rules. Junk input must match no rule, and a tool that isn't marked `any` must return nothing for it.
- **The core** handles prefixes, tables, delegation and fallbacks.

Result: **3/3 pass.** Every one of the 11,940 lines is explained.

`EXPLAIN_ONLY=course,…` limits the run to some courses.

## Browser tests: `npm run e2e:explain`

Pages:
- `/app`
- a Docker dojo lab
- the Linux lab
- a Terraform explorer lab
- the Git and PostgreSQL studio terminals (in a shadow root)
- the Go playground, running a program that panics

Each page is tested at 1440×900 and at phone size. The checks:
- every output line of the last two commands opens an explained panel;
- the panel stays inside the terminal;
- the explained line is marked;
- Esc closes the panel;
- Alt+↑, ↑ and Enter work;
- Esc gives focus back to the prompt;
- clicking a command line or selecting text opens nothing;
- Ctrl-L closes the panel;
- the page has no errors.

The Go phase also checks that:
- every line of `go run`, from the stdout line through `exit status 2`, is explained;
- clicking a line again closes the panel;
- Enter and Esc work.

Result: **367 checks, 0 failed.**

## Simulator inaccuracies found while writing explanations (not fixed here)

The explanation writers compared each simulator's output with the real tool. Where the output differs, the explanation either covers both forms or says so. These are listed for a later simulator pass.

### Helm, Terraform and CI
- `helm template` output is truncated and has no `# Source:` headers.
- `helm list` and `helm history` are missing columns, and the history cells run together.
- The Helm 4 rollback description is wrong.
- The `helm version` format is wrong.
- The Terraform plan layout isn't the real format.
- The `terraform state show` and `state list` messages differ from real Terraform.
- `gh run list` has the wrong columns.
- `git commit` prints no hash in the CI/CD lab.
- `argocd app get` is sparse.

### Linux and Git
- The `ls -lh` total line isn't humanised.
- `ls -lt` isn't sorted by time.
- The `ps` TIME column can show `00:62:03`.
- NUL separators in `/proc/1/cmdline` are handled inconsistently.
- `stat` lacks the Access, Change and Birth lines.
- `git commit --no-edit` exits 0 where real Git exits 1.
- The wording of "fatal: No rebase in progress?" differs from real Git.

### Kubernetes and Docker
- The `docker ps` CREATED column has the wrong format.
- The `Digest:` line is missing from pulls.
- `docker image inspect` prints a table instead of JSON.
- Many docker subcommands aren't simulated.
- `kubectl get endpointslices` and `get sc` fail.
- `kubectl label -l` errors.
- `kubectl run --requests` is accepted; real kubectl rejects it.
- `kubectl exec -it` prints the attach message.
- The describe layout is wrong for ReplicaSets, quotas, RoleBindings and crash-looping pods.
- `kind load` prints different shas per node.
- The `kubectl explain` layout is simplified.
- multipass and k9s aren't simulated.

### Studio courses
- Placeholder commands in some PostgreSQL and RAG lessons cause syntax errors.
- The psql continuation message isn't real.
- EXPLAIN output in ai-engineering is simplified.
- `promtool` lint output goes to stdout instead of stderr.
- `claude -c` is rejected, and `-w` closes.
- The n8n lab's `docker ps` columns are wrong.

### Go teaching runtime
- A deadlock shows `goroutine 1 [running]:` where real Go shows the blocked state, such as `[chan send]`.
- There's no `[signal SIGSEGV …]` line on a nil dereference.
- The slice-bounds panic lacks real Go's `runtime error:` prefix and the bounds.
- A nil function or nil interface call gets its own message; real Go reports a nil pointer dereference.
- Stack frame lines can point at the function's start instead of the call.

## Bugs found while testing, and fixed

| Where | Bug | Fix |
|---|---|---|
| `tools/postgres.js` | A user table's column `owner` (in `SELECT ctid, * FROM accounts`) was explained as the catalog column "The owning role" | Catalog meanings apply only to catalog or system views. A plain column of the user's own table is explained as their data. System columns (`ctid`, `xmin` …) keep their meaning. |
| `core.js` | `env \| grep X` lost its command name when the prefix was stripped | The prefix pattern needs a following word |
| `tools/docker.js`, `kubectl.js` | Generic `docker exec` and `logs` texts hid the n8n and postgres knowledge | Added delegation (`exec … -- psql` goes to postgres) and fallbacks that run after every specific tool |
| `terminal.js` | Alt+↑ never reached the explainer: the history key ran first | The explain keys are handled before history and accept |
| `tools/common.js` | The explorer labs' "This practice terminal models only a few commands here" message was unexplained | Added to the lab's own messages |
| `Console.tsx` (Go) | On phones the panel covered the whole short console, including the line it explained | The panel now opens inline under the line, and the console scrolls so the line stays at the top |
| `e2e-explain.mjs` | Clicks landed off-screen on phones: `html { scroll-behavior: smooth }` was still moving the page when the test measured | Scroll instantly to the centre; click the first box of a wrapped line |

## Final results

| Suite | Result |
|---|---|
| `scripts/explain.test.mjs` (in `npm test`) | 3/3, all 11,940 corpus lines explained |
| `npm test` | 186 + 185 pass |
| lint, typecheck | clean |
| `e2e-explain` | 367 checks, 0 failed |
| `e2e-edge` (whole app, new build) | 5204 checks, 0 failed |
| `qa` | 239/239 |
| Bundle | The explain chunk is 480 KB (172 KB gzipped). It loads on the first click and no HTML page preloads it. The terminal chunk is 6 KB gzipped. |
