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
- Where the simulator's output still differs from the real tool, the text says so. For example, the Go traceback has no absolute paths or `+0x` offsets.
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

## Simulator inaccuracies found while writing explanations, and the fixes (December 2026)

The explanation writers compared each simulator's output with the real tool. A later pass fixed the list below. Then the corpora were re-captured, and the explanations were rewritten for the real formats. Notes saying "real X differs" were removed where X no longer differs.

### Helm, Terraform and CI
| Was | Now |
|---|---|
| `helm template` truncated, no `# Source:` headers | Full output, with `---` and `# Source: pizza-chart/templates/…` before each file |
| `helm list` / `helm history` missing columns | Real columns: NAME, NAMESPACE, REVISION, UPDATED, STATUS, CHART, APP VERSION; and REVISION … DESCRIPTION, with "Rollback to N", "Upgrade "pizza" failed: …" |
| Helm 4 rollback and install text | "Rollback was a success! Happy Helming!"; install and upgrade print NAME, LAST DEPLOYED, NAMESPACE, STATUS, REVISION, TEST SUITE, NOTES; `--dry-run` shows `pending-install` and the MANIFEST |
| `helm version` | `version.BuildInfo{Version:"v4.0.0", GitCommit:…, GitTreeState:"clean", GoVersion:…}`, or `v4.0.0+g4d1ab4e` with `--short` |
| Helm 2 unknown command | `Error: unknown command "x" for "helm"` + `Run 'helm --help' for usage.`, checked before Tiller (as cobra does) |
| Terraform plan layout | Real layout: symbols legend, `# pretend_x.y will be created` with a `resource "…" "…" {` block, sorted attributes, `(known after apply)`, `# forces replacement`, `# (N unchanged attributes hidden)`, the drift note, `Saved the plan to:` or the `-out` note |
| Terraform apply, init, destroy | `Creating...` / `Modifying... [id=…]` / `Destroying... [id=…]` progress (a replacement is destroy then create), the real prompts, `Destroy complete!`, the real init and lock-file text |
| `terraform state` | Addresses are `pretend_server.web`; real "No instance found for the given address!" and "No state file was found!" errors. Lessons, quiz and chips updated |
| `gh run list` | STATUS, TITLE, WORKFLOW, BRANCH, EVENT, ID, ELAPSED, AGE with `✓`/`X`/`*`; `gh run view` with JOBS. The lesson check now looks for `✓` |
| `git commit` / `git revert` in the CI/CD lab | `[main a1f3c9e] Update menu` + ` 1 file changed, 1 insertion(+), 1 deletion(-)` |
| `argocd app get` sparse | Argo CD 2.9+ layout (Name, Project, Server, Namespace, URL, Source/Repo/Target/Path, SyncWindow, Sync Policy, Sync Status, Health Status) and the resource table. `app sync` adds Operation, Sync Revision, Phase, Duration and Message |

### Linux and Git
| Was | Now |
|---|---|
| `ls -lh` total not humanised; `ls -t` not sorted | Fixed |
| `ps` TIME could show `00:62:03` | HH:MM:SS |
| `/proc/1/cmdline` NUL handling | NUL-joined with a trailing NUL, like the kernel |
| `stat` lacked Access/Modify/Change/Birth | Added |
| `git commit --no-edit` exit code; "No rebase in progress" | Checked against real git 2.56: the simulator was already right (the report came from a capture artifact). The pathspec errors of commit and restore were made exact |

### Kubernetes and Docker
| Was | Now |
|---|---|
| `docker ps` CREATED / STATUS format | go-units HumanDuration ("About a minute ago", "Up 3 hours") |
| No `Digest:` on pulls | `Using default tag: latest`, Digest, Status, and the full `docker.io/library/…` name. Unknown tags give `manifest unknown` (rc 1, or 125 from `docker run`) |
| `docker image inspect` printed a table | JSON with the full id. `docker image …` / `docker container …` management forms work |
| compose output | `[+] Running N/N`; Stopping, Restarting; "Network … Created" only when the network is new |
| `kubectl get endpointslices` / `get sc` failed | Both work, with the real columns; GKE, k3d and kind get their own classes and the default mark |
| PVCs bound at once | A `WaitForFirstConsumer` class keeps the claim Pending, with its event, until a pod uses it |
| `kubectl label -l` errors | `label`/`annotate` take TYPE NAME…, TYPE/NAME, `-l`, `--all`, with the real errors |
| `kubectl run --requests` accepted | Removed flags (`--requests`, `--limits`, `--serviceaccount`, `--replicas`, `--generator`, …) give `error: unknown flag` |
| `exec -it` attach message | Removed (kubectl prints it only for `attach`/`run -it`) |
| describe for ReplicaSets, quotas, RoleBindings, PVCs, ConfigMaps, Secrets, crash-looping pods | Real layouts; a crashing container shows `Error` with its real exit code |
| `kind load` shas | One stable image id |
| `kubectl explain` | GROUP line, `FIELD: containers <[]Container>`, and `error: field "x" does not exist` |
| Pulls of a tag that does not exist | `ErrImagePull` with the containerd `not found` message |
| Not done | multipass and k9s, and the many unsimulated docker subcommands (out of scope) |

### Studio courses
| Was | Now |
|---|---|
| Placeholder commands (`CREATE TABLE accounts (…);  (again)`, `… USING hnsw (embedding);`) | Full statements; "run it a second time" moved to the explanation column |
| psql continuation message | Real psql: no output, and the prompt changes to `lab-#` / `rag-#` until the semicolon. The next line joins the statement |
| ai-engineering EXPLAIN simplified | Real layout: `QUERY PLAN` header, cost and actual pairs, Sort Key and Sort Method, Planning/Execution Time, `(N rows)` |
| promtool lint on stdout | Rechecked: the lab already printed problems on stderr with exit 3, like promtool |
| `claude -c` rejected, `-w` "closes" | `-c` is accepted. Both now say plainly that the lab does not draw the interactive screen, instead of printing invented output |
| n8n `docker ps` columns | CONTAINER ID, IMAGE, COMMAND, CREATED, STATUS, PORTS, NAMES; exited containers only with `-a`. `docker run -d` prints the container id |

### Go teaching runtime
| Was | Now |
|---|---|
| Deadlock showed `[running]` | Every goroutine is listed with its real wait reason: `chan send`, `chan receive`, `(nil chan)`, `select`, `select (no cases)`, `sync.WaitGroup.Wait`, `sync.Mutex.Lock`, `sync.Cond.Wait`, plus `created by main.main in goroutine 1` |
| No SIGSEGV line | `[signal SIGSEGV: segmentation violation code=0x1 addr=0x0 pc=…]` |
| Slice-bounds panic | `panic: runtime error: slice bounds out of range [:5] with capacity 3` (`length` for strings), `[2:1]`, and the 3-index forms |
| Nil function / nil interface call | `invalid memory address or nil pointer dereference`, as real Go |
| Caller frames pointed at the function start | Each caller's line is its call site |
| Still different | Frames have no absolute path, `+0x` offset or argument values |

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
