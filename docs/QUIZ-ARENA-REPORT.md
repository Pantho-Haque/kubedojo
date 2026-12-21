# Quiz arena report (December 2026)

## What was added

`/academy/quiz`: pick any of the 23 courses (grouped by category, with "Select all"), then pick a scope:
- **What I have finished:** only lessons marked done in `kd.academy.v1`.
- **Full syllabus.**
- **My mistakes:** questions missed before.

You then get 20 random questions, spread round-robin across the chosen courses. Each one is multiple choice, multi-select, ordering, or fill-in.

### The practice window
An optional practice window sits beside the question, toggled with P. It is the same kind of simulator the lesson uses:
- **Studio courses:** a sandboxed lesson play.
- **Dojo courses:** the /app, explorer or Linux playground in sandbox mode, a fresh world that is never saved and leaves your lesson world untouched.
- **Go courses:** the embedded Go bench.

A "Type it for me" chip puts the question's `try` command in the terminal.

### Scoring and results
- **Scoring:** 100 points per right answer, plus up to 50 for a streak. A 🔥 shows at 3 in a row.
- **Keys:** 1–6 to choose, Enter to submit.
- **Feedback:** after each answer you see why it is right and why each wrong option is wrong, with a link to the lesson.
- **Results page:**
  - a score ring and a "New best score" badge;
  - per-course bars and a review of every miss;
  - "Retry the N I missed";
  - confetti at 80% or more.

History is kept in `kd.quiz.v1`.

### Where the questions come from
The questions are built at build time by `scripts/lib/quizbank.mjs` into `src/academy/generated/quiz/<slug>.json`. There are two sources:
- **Every lesson quiz:** studio cards, Go front matter (predict-output answers taken from the real program output), and md/dojo quizzes.
- **A knowledge base:** `content/quiz/<slug>.json`, at least 4 extra questions per lesson, validated by the build.

### Entry points
- the hub ("Take a quiz" and a banner);
- a "Quiz yourself" card on every course page (`?course=` preselects that course).

## Tests
- `scripts/quiz-bank.test.mjs`:
  - every course builds a bank of 5+ gradable questions;
  - every answer grades right, and wrong or nonsense answers grade wrong;
  - ids are unique;
  - grading edge cases;
  - sampling and scope;
  - option shuffling.
- `scripts/e2e-quiz.mjs` (`npm run e2e:quiz`), with five phases:
  - setup;
  - every course answered end to end;
  - flows: retry, scope and history;
  - the sandbox does not touch saved lesson state;
  - edges: corrupt history, keyboard, phone.
- `e2e-edge.mjs` now visits `/academy/quiz` and corrupts `kd.quiz.v1` too.

## Bugs found and fixed

| Where | Bug | Fix |
|---|---|---|
| quiz.css | The /app playground (`position: fixed`) covered the whole page | Wrapped in `.dojo.qz-dojo`, reusing dojo.css |
| quiz.css | The practice pane overflowed the window | Flex sizing instead of `height: 100%` |
| quiz.css | The studio container query made `.lpane` auto height | `.qz-studio { overflow-y: auto }` |
| QuizArena.jsx | An iframe for Go would be blocked by `X-Frame-Options: DENY` | Embed GoLessonBench directly |
| AppPlayground.jsx | Swapping to and from sandbox crashed in `TermModel.dispose` | Stop and boot again without nulling `sim` |
| QuizArena.jsx | A corrupt `prefs` in `kd.quiz.v1` crashed setup | `readHist` validates field by field |
| arena.js | Right answers were heavily skewed to the first option (studio 81/84, dojo 224/232, go 51/51) | Options are shuffled per question; positional ones ("both", "none of these") stay put |
| studio engine | A `controls` play dropped `init()` values that have no control (found by the RAG suite: "NaN B RAM") | `s.v = { ...s.v, ...ctrlDefaults() }` |

## Final results (20 December 2026)

| Suite | Result |
|---|---|
| `e2e-quiz` (all phases, all 23 courses, 1650 questions) | 1703 checks, 0 failed |
| `e2e-course rag` / `observability` / `postgres` | clean after the fixes; see each course report |
| `e2e-edge` | 4962 checks, 0 failed |
| `qa` | 238/239; the known "[stress] mass delete … no ghosts" timing false alarm |
| `npm test` | 185/185 |
| lint, typecheck | clean |

## Simulator bugs agents reported while writing knowledge-base questions (not fixed)

None of these affect the quiz. Questions avoid them, and they are worth a later pass.

- **Kubernetes:**
  - `kubectl create deployment --dry-run=client -o yaml` really creates the deployment.
  - `kubectl get pv,pvc -A` fails.
- **Docker:**
  - `compose config` does not interpolate, and crashes on an empty service.
  - compose `ps` shows the wrong port binding.
  - `inspect` OOMKilled prints `<no value>`.
  - `rmi` succeeds while the image is in use.
  - `network connect` with no arguments says "undefined".
- **Linux:** `ps -p 1` shows `init`.
- **Helm 2:**
  - `ls --deleted` and `-a` print nothing.
  - There is no per-command `--help`.
- **Helm 3/4 explorer:**
  - Only the first of several `-f` files is used.
  - `helm template` ignores the release name.
  - The dictionary's `--force` text is wrong.
  - The Helm 3 support date in the Helm 4 lessons should be checked.
- **Git:**
  - `rebase` ignores the branch argument.
  - `reflog show main` prints the wrong prefix.
  - `hash-object` does not work outside a repo.
  - `config --local` shows global values.
  - `stash pop` conflict behaviour is wrong.
  - Some commands and options are missing.
- **Studio engine:**
  - Goals are only checked after an action.
  - A select defaults to its first option.
