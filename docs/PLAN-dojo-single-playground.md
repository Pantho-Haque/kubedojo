# Plan: one playground per topic, linux-dojo style

**Goal.** Docker, Helm 2, Helm 3, Terraform and CI/CD should feel like linux-dojo (`/Users/guess/Desktop/mine/linux-dojo`, read-only reference:
`src/ui_learn.js`, `src/app.js`, `lessons/10_where.js`). That means one screen: **the lesson on the left as a stepper (Idea → Your turn → Check → Recap),
one persistent playground on the right**. "Your turn" tasks tick themselves when the right command runs in the playground. The playground's state
carries over from lesson to lesson.

**Why.** Today each of those topics has up to three disconnected practice places: button sims inside lessons (`data-*-sim` + `practice:`), a separate
`/academy/<course>/simulate` Explorer page (Docker has 5 experiments, each with separate state), and manual checkboxes. None of them is persistent or auto-checked.

## Status

| Phase | State |
|---|---|
| 1. Dojo shell + pilot (docker `03-life`) | **Done and verified.** |
| 1b. Phase 1 leftovers + review fixes | **Done.** `/simulate` redirect, Course side card, hover colour, `aria-current="step"` dots. |
| 2. Port Docker, Helm 2, Helm 3 content | **Done.** Docker 46 tasks, Helm 2 15 (both `playground: app`; tdojo `dojo checks pass: 61 tasks`). Helm 3 went to `playground: explorer` (9 tasks). |
| 3. Explorer adapter for Terraform + CI/CD | **Done.** Terraform 13 tasks, CI/CD 15. `explorerCmds.js` + build validation that each `cmd` ∈ CMDS. |
| R. Review fixes | **Done.** Region-plan `ok` dropped, Reset hint on the fail-first Terraform task, every explorer task's tones traced against `explorer.js`. |
| 2b. More tasks where the engine allows | **Done where possible.** Added `docker/stages` (multi-stage busybox→nginx build, 4 tasks), `helm-3/bridge` (2), `terraform/vars` (1). Skipped: `terraform/debug` (`fmt`/`validate` are not in the Explorer), `helm-2/migrate` and `helm-3/debug` (no runnable commands). |
| 4. Delete dead code | **Entry points done.** `mountPractice` is k8s-only; `ExplorerSimulate` deleted; the build's `PRACTICE`/`SLOT` tables are gone (only `kind: k8s` is allowed, and any `data-*-sim` slot in a dojo lesson fails the build); `e2e.mjs` / `qa.mjs` / README / Privacy updated; new build-validation test for dojo tasks in `scripts/academy.test.mjs`. |
| 4b. Explorer internals | **Done.** `explorer.js` 778 → 329 lines: dojo-only, subjects `helm`/`terraform`/`gitops`, one world per subject (save key keeps the old route id `release`/`first`/`ship`, so existing saves load). Gone: sidebar, route picker, tour, walkthrough, files and goals views, the `docker`/`helm2` subjects, `DockerSim`, HelmSim's Helm 2 mode, `DOCKER_FILES`/`TF_FILES`/`CI_FILES`, the `docker`/`helm2` CMDS, and 103 lines of their CSS in `product.css`. |
| B. Browser verification (Safari WebDriver) | **Done.** Every checklist item below passed, desktop and 390 px, light and dark. |

Last verified (2026-12-07, after 4b): `npm run lint` exit 0, `npm test` exit 0 (`all test files pass`, `dojo checks pass: 65 tasks`, academy tests 5/5), `npm run build` exit 0.
Browser (Safari, `localhost` dev server): docker/life 19/19 · redirects + **every Explorer task replayed in course order** + `/app` 47/47 · mobile 4/4 · mobile Explorer 3/3.

Fixes the browser run found (all in):
- Tasks now tick **in order**: a command can only tick the first unticked task (`tickNext` in `src/academy/dojo/checks.js`, shared by the UI and `tests/tdojo.js`). Any-order ticking pre-ticked repeated commands such as a second `terraform apply tfplan`.
- `terraform/plan` ends with two put-back tasks (plan + apply without `-var`) so `terraform/drift` starts from the defaults.
- The Explorer world was lost between lessons (the 400 ms save was cancelled on unmount): `stop()` and `pagehide` now write a pending save at once.
- Phones showed a blank terminal: `AppPlayground` passes `pane` through as `data-pane`, which `/app`'s phone CSS needs.
- The `/app` picture showed all six tabs (Cluster, Config & access, Events…) in every dojo course. Now `VizPane` takes `tabs`: Docker shows Docker + Files, Helm 2 shows Helm + Cluster + Files, and in the dojo the empty Docker view has no `kind create cluster` shortcut. `/app` keeps all six.
- The two terminals now follow one convention (the /app and linux-dojo one): output from the top, the prompt inline right after it (`user@terraform:~$`, `user@cicd:~$`, `user@helm:~$` in the Explorer), no separate input bar, Run button or window title bar, same font and colours. A click anywhere in the terminal focuses the prompt.
- Visual: recap commands wrap without breaking words, Copy no longer covers text, the dojo shows its own terminal banner, and the "restored" note prints once.

## R. Review fixes (do next)

1. **Bug: `terraform/plan` task 3 can never tick.** `terraform plan -var region=us-east -out=tfplan` has `check: {…, ok: true}`, but the Explorer prints plan
   lines with tone `'bad'` unless they start with `+` or `~` (`explorer.js` `planLines.forEach(l=>say(l, /^\s*\+/…?'ok':/^\s*~/…?'warn':'bad'))`). The
   `-/+ server.web` replace line is therefore "bad", so `ok` is always false. Fix the content: drop `ok` from that task and keep `ran` + `out: '-/\+'`.
   Then check every other explorer task whose output can contain a `-` / `-/+` line (destroy, replace, cleanup) the same way.
2. **Rule for explorer tasks (add to Content-writing rules):** in the Explorer, `ok` means "nothing printed in the `bad` tone", and `bad` covers more than
   errors (destructive plan lines, for example). Prefer `ran` + `out`. Use `ok` only when you have read the command's `say(…)` tones in `explorer.js` / `sims.js`.
3. **"Fail first" tasks on a persistent world.** `terraform/workflow` task 1 expects `terraform plan` to fail before `init`. In a world that is already
   initialised (a returning learner), it can't fail, so it can't tick. Add to its hint: "Already initialised? Press ↺ Reset to start the playground fresh."
   Do the same for any other task whose `ok: false` depends on a fresh world (`helm-3/upgrade` and `cicd/pipeline` look fine because they break things on purpose).
4. **Explorer tasks have no automated replay** (the Explorer is DOM-bound; tdojo covers `playground: app` only). Until a browser run exists, at least
   confirm each explorer `out` regex appears in the code that prints that command's output. A literal search of `explorer.js` + `sims.js` finds all of them
   except "3 to add", which comes from a template (`Plan: ${c.add} to add` in `sims.js`) and is fine. Item 7 of the browser checklist covers the real replay.

## 2b. More tasks where the engine allows (optional)

Lessons with no tasks yet. A `*` means the lesson has command blocks; `(laptop)` means it has a real-machine checklist, which is fine as it is.
- docker: start, model, **stages\***, process, compose-config, compose-life, real(laptop)\*, backup(laptop)\*, integration, grad(laptop)
- helm-3: start, idea, **bridge\***, files, **debug**, team\*, real(laptop)\*, grad(laptop)
- helm-2: start, security, **migrate\***, grad(laptop)
- terraform: start, idea, bridge, files, **vars\***, modules, **debug\***, team, real(laptop)\*, grad(laptop)
- cicd: start, why, bridge, workflow, tags, secrets, repos, team, real(laptop)\*, grad(laptop)

Intro / "team" / "grad" lessons may stay task-free. The bold ones are worth a try. Same rule as always: only commands the engine really runs
(docker multi-stage build: probe it in tdojo first; explorer: only CMDS entries).

## Hard rules

- Don't touch: the Kubernetes course (`content/academy/kubernetes/**`, `k8slab*`, `K8sSimulate`, `TryDrawer`, `data-sim`), Go courses (`engine: go`, `src/go/`),
  AI/ML courses (`engine: studio`, `src/academy/studio/`), `worker/`, deploy scripts, blog, landing.
- No new dependencies. No commits, stashes or deploys. Leave the work uncommitted.
- Smallest diff, reuse what exists, no new abstractions. Keep a11y basics: `<button type="button">`, keyboard-operable resizer, live region for ticks.
- **`npm run build` rewrites the tracked `dist-ssr/`.** Restore it afterwards with `git checkout -- dist-ssr && git clean -fdq dist-ssr`. Regenerated
  `src/academy/generated/*.json` files are expected changes; keep them.
- One phase at a time. At the end of each, report: files changed (one line each), output tails of `npm run lint`, `npm test`, `npm run build`, and anything skipped or guessed.

## What Phase 1 built (reuse it, don't rebuild)

| File | Role |
|---|---|
| `src/academy/dojo/DojoLesson.jsx` | The page: bar (crumb, course progress, ☰ Lessons `<dialog>` with `CourseNav`, two-click ↺ Reset), stepper dots, cards, footer Back/Next, draggable+keyboard split (`kd.dojo.split.v1`), mobile tabs Lesson/Terminal/Visual. Step in hash `#s3` (`#quiz`/`#practice` legacy) and in `progress.step`. Every line of a `.cmd pre` in the Idea card is clickable and goes onto the prompt without running. |
| `src/academy/dojo/AppPlayground.jsx` | `/app` store's `TerminalPane compact` + `VizPane` stacked; sets `store.onCommand`; `apiRef.current = {setValue, focus, reset}`. Lazy and client-only. |
| `src/academy/dojo/checks.js` | `taskDone(task, events)`. Shared by the UI and the test. |
| `src/academy/dojo/dojo.css` | Uses tokens from `src/styles/base.css` / `academy.css`. |
| `src/academy/Quiz.jsx` | Quiz pulled out of `Lesson.jsx`; `only={qi}` renders one question per card. |
| `src/playground/term.js` | One hook in `enter()`: `store.onCommand?.({line, ok, out})`. `ok` = no line printed with `cls === 'err'` (verified: missing containers, typos and name conflicts all flag `err`). |
| `scripts/lib/academy.mjs` | `engine: dojo` (parsed like `md`) + required `playground: app\|explorer` in `index.md`. Validates `tasks`. Fails if a dojo lesson has `practice:` or a sim slot. Splits `<div class="box keep">` out as `recap`. |
| `tests/tdojo.js` | For each `playground: app` dojo course, runs every task `cmd` in course order on one fresh headless shell and asserts `taskDone`. Must print `dojo checks pass: N tasks` (in `MUST` of `scripts/run-tests.mjs`). |
| `src/academy/progress.js` | Optional `step` map plus `setStep`. Format is still `kd.academy.v1`. |

Lesson steps: **Idea** (the body minus the recap; real-laptop `data-task` checklists stay in it, ticked by hand) → **Your turn** (only if `tasks:` exists) →
**Quick check** ×N (one quiz question per card) → **Recap** (the `box keep` block plus a cheat table of task `cmd`s, each clickable).
**Done rule:** all quiz answers right and all tasks ticked. A lesson with neither is done when its laptop checklist is fully ticked; with no checklist either, it is done on Next from the last card.

### Task format

```yaml
tasks:
  - text: Start a container named `pizza-demo` from `nginx:1.28`, published on port 8080.   # backticks render as code
    cmd: docker run -d --name pizza-demo -p 127.0.0.1:8080:80 nginx:1.28                     # required: "Show me" and tdojo use it
    hint: '`-d` detaches; `--name` lets you refer to it later.'                               # optional
    check: { ran: '^docker run\b.*--name pizza-demo', ok: true }                              # ran / ok / out, AND-ed, ≥1 key
```

Tasks tick **in order**: each command is checked against the first unticked task only (`tickNext`). Ticks persist as `setTask(lessonId, 't'+j)`. So a task list must be replayable top to bottom from the world the previous lesson leaves (`tests/tdojo.js` enforces this).

### Content-writing rules (learned in Phase 1)

- **Prove each `cmd` headlessly before writing it.** `tdojo` does this. If a command fails in the engine, change the task, not the engine.
- **The world is shared and persistent**: every `playground: app` lesson and `/app` use one world, and tdojo replays a whole course on one shell.
  So **each lesson must clean up the names it creates** (end with `docker rm -f …`, `helm uninstall …`, as `03-life` does), and must not assume an empty world.
  If a learner's leftover state could break a first step, say so in the hint ("Name in use? Remove it with `docker rm -f pizza-demo` or press ↺ Reset").
- `playground: app`: prefer `ok: true` together with `ran`, and use `out` when the point is a result (for example a file survived a restart). Use `ok: false` for "watch it break" tasks.
- `playground: explorer`: prefer `ran` + `out`. There, `ok` means "nothing printed in the `bad` tone", which includes destructive plan lines, not just errors (see R.2).
- A task that must fail (`ok: false`) usually needs a fresh world. Say "press ↺ Reset" in its hint.
- 2–5 tasks per lesson, short plain sentences in the existing lesson voice.

## Phase 1b: leftovers + review fixes (small, do first)

1. `/academy/<dojo course>/simulate` → `<Navigate replace>` to the first not-done lesson + `#s1` (`src/academy/Simulate.jsx`). Kubernetes keeps its page.
2. `Course.jsx` `Side`: for `engine === 'dojo'`, drop the "Playground · optional" card and keep "Read more".
3. `dojo.css`: `.dj-card .dj-l:hover` uses `#ffffff1f`, which is invisible on the light theme. Use `var(--ac-soft)`.
4. `DojoLesson.jsx` dots: `role="tab"` without a tabpanel. Either add `role="tabpanel"` + `aria-labelledby` on the card, or drop the tab roles and use `aria-current="step"`. The second is simpler.
5. Optional, only if cheap: moving between lessons remounts `AppPlayground` (`Lesson.jsx` keys the body by lesson), which shows a short "Loading the playground…".
   The world survives, so only fix this if it can be done without restructuring the routes.

## Phase 2: port Docker, Helm 2, Helm 3 content

- Docker: write `tasks` for the 4 lessons whose sims were removed (`05-cache` build, `08-network`, `09-storage`, `15-startup` compose) and for any other lesson
  whose `.cmd` blocks the engine can run. The engine has docker run/exec/build (Dockerfile)/volumes/networks/compose, curl and vi.
  Files a lesson needs (Dockerfile, app.py, compose.yaml) should be created by an early task (heredoc or `vi`): that is real practice too.
- Helm 2 → `engine: dojo`, `playground: app`. Remove its sim slots and `practice:` (`03-install`, `04-upgrade`). Its missions were `tiller` and `release`.
- Helm 3: **first probe headlessly** whether the engine runs Helm 3 (`helm install pizza ./chart`, `upgrade`, `rollback`, `template`, no Tiller).
  The engine is Helm-2-first. If Helm 3 works → `playground: app`. If not → `playground: explorer` in Phase 3, and say so in the report.
- `AppPlayground`'s `VIEW` map already picks the visual tab (`docker` / `helm`).

## Phase 3: Explorer adapter (Terraform, CI/CD, and Helm 3 if needed)

The `/app` engine has no terraform/git/argocd, so these keep the Explorer engine (`src/academy/engine/explorer.js`), shown in free-play only.
- `Explorer(el, subject, { ..., mode: 'dojo', onCommand })`: in dojo mode show **only** the free-play terminal + picture (no route chooser, walkthrough or files tab).
  At the end of `runParts`, call `host.onCommand({line, ok, out})`, collecting what `print` wrote for that line (`ok` = nothing printed with the error tone).
- `src/academy/dojo/ExplorerPlayground.jsx`, with the same props as `AppPlayground`. `DojoLesson` renders it for `playground: 'explorer'`
  (currently it renders nothing for that case).
- Switch the courses to `engine: dojo`, `playground: explorer`. Remove their sim slots and `practice:`. Write tasks from the Explorer `CMDS` table and
  the old missions (terraform: workflow/change/drift; cicd: pipeline/gitops/drift).
- Build validation: for explorer courses each task `cmd` must appear in that subject's `CMDS` (export it). tdojo does not cover Explorer.

## Phase 4b: Explorer internals (done; kept for the record)

Nothing calls `Explorer` without `mode: 'dojo'` any more, and only the subjects `helm`, `terraform` and `gitops` are reachable (Docker and Helm 2 moved to the `/app` engine).
That leaves a large unreachable part of `src/academy/engine/explorer.js` (105 KB): the sidebar, route picker, tour, walkthrough panel, files view and
goals view, plus the `docker` and `helm2` subjects (routes, `GOALS`, `GUIDE`, `EXEC.docker` / `EXEC.helm2`, their diagram branches). `DockerSim` in `sims.js`
and `DOCKER_FILES` in `files.js` (if unused elsewhere) and the `docker` / `helm2` entries in `explorerCmds.js` go with them.
It was **deliberately not deleted blind**: the file is dense, and the 3 Explorer courses have no automated test. Order of work:
1. Run browser checklist item 9 and record the result.
2. Delete in small steps (subjects first, then the non-dojo UI). After each step run lint, tests and build, and repeat checklist item 9.
3. Then `dojo` is always true: fold the `dojo ? a : b` branches into `a` and drop the `mode` flag.

## Browser checklist (for a human or an agent that has Chrome)

On `/academy/docker/life` at ≥1200 px and at 390 px, light and dark:
1. The split shows: lesson left, terminal on top right, visual below; the gutter drags, arrow keys resize it, and the size survives a reload.
2. Dots and Next/Back move between cards, the hash follows (`#s2`), and a reload returns to the same card.
3. "Show me" puts the command on the prompt (not run); Enter runs it; the task ticks with a live announcement; "✓ All done" appears.
4. Clicking a line in an Idea-card command block puts it on the prompt; on mobile it switches to the Terminal tab.
5. A quiz card works; the dot turns done when the answer is right; the lesson shows "✓ Done" when all tasks and answers are complete.
6. ↺ Reset needs two clicks and clears the world (`docker ps -a` is empty) but keeps ticks; ☰ Lessons opens and closes the dialog.
7. Moving to the next lesson keeps the world (containers from before are still there).
8. `/app` still works exactly as before (the term.js hook is a no-op there).
9. **Explorer courses** (`/academy/terraform/workflow`, `/academy/cicd/pipeline`, `/academy/helm-3/install`): the terminal + picture show with no
   route picker, walkthrough or tour. Then, on a fresh world (↺ Reset), click "Show me" + Enter for **every task of every explorer lesson in course order**
   and confirm each one ticks. This is the only replay the Explorer tasks get.
10. `/academy/docker/simulate` (and the other 4) redirects to the first unfinished lesson. `/academy/kubernetes/simulate` still opens the Kubernetes lab.
