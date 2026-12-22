---
name: new-tutorial
description: Add a new course (tutorial) to the kubedojo Academy, end to end. Covers judging the project, deep research, writing lessons with step-through visualisations and hands-on playgrounds, a full command dictionary, rigorous unit and browser tests, an edge-case bug hunt across the whole app, fixes, and a report. Use whenever the user asks to add, write or create a tutorial, course or lessons on a topic (e.g. "add a tutorial about X in the AI section").
---

# New tutorial for kubedojo

Follow every phase in order. The MCP course (`content/academy/mcp/`, December 2026) was built with this process; copy its patterns.

Hard rules:
- **Layout:** the page and the visualisations never scroll on desktop, but lesson text may. Never paginate lesson text. Phones stack and scroll.
- **Accuracy:** never invent CLI flags, API fields or error codes. Everything a lab accepts must exist in the real tool, at the current version.
- **Commits:** ask before committing. Leave `dist-ssr/` clean.
- **Plan docs:** if the user wants their Antigravity agent ("agy") to do the implementation, write a plan doc in `docs/` instead and stop.

## Phase 0: judge the project (15 minutes, before writing)
1. Read `git log --stat -5`, `content/academy/categories.json`, the newest course in the target category, and `docs/*REPORT*.md`.
2. Check whether another course already covers the topic: `grep -ri "<topic>" content/academy`. Go deeper than that course, and do not repeat it.
3. Run the baseline: `npm test`, `npm run lint`, `npm run typecheck`. Note any failures before you change anything.
4. Give the user a short verdict on the project's state, then continue.

## Phase 1: deep research
1. Use WebSearch in **extended** mode for the current version of the topic: spec or changelog, official CLI docs, release notes. Use the `web-fetch` agent to read primary sources and get exact names, flags, fields, error codes and exit codes.
2. Write down the version and month you checked, in the top comment of `commands.js` and `glossary.js`.
3. Where the field has old and new ways that are both in use, teach the current one and name the legacy one. MCP did this with 2026-07-28 and the 2025-11-25 `initialize` handshake.
4. Mark anything uncertain as such in the lesson text, for example "the exact wording varies by version". Do not guess.

## Phase 2: design the course
- **Size:** 3–4 modules and 9–13 lessons, ordered from concept to wire format, then building, then operating, then production.
- **Every lesson has:**
  - a `read` hook that starts from a concrete problem;
  - a `viz` of 4–9 steps with a `predict`;
  - a `quiz` whose wrong options each have a `whyNot`;
  - a `cmds` card if there is a terminal;
  - a `play` with 2–3 goals: do it, see the consequence, break or fix it;
  - a "Common mistake → best practice" read;
  - a second quiz (multi, order or fill);
  - a `recap` with `cheat` rows of real commands.
- **Playground kinds:**
  - `terminal`: real commands, simulated output and real exit codes;
  - `controls`: trade-offs with "break it" buttons;
  - `code`: the learner writes the core function and the checks run real inputs.
- The schema is `~/.claude/skills/learn-studio/reference/schema.md`. The kubedojo extensions are the `cmds` card and `COURSE.commands`.

## Phase 3: write the files: `content/academy/<slug>/`
| File | Contents |
|---|---|
| `index.md` | frontmatter: `order`, `category` (an id in `categories.json`), `engine: studio`, `files:` in load order |
| `glossary.js` | `const GLOSSARY = {…}`. Every `[[term]]` used must exist here, and every term should be linked somewhere |
| `m1.js … mN.js` | one module per file. Every top-level name gets a unique prefix (`MC1_`, …) because the files are concatenated. Later modules may reuse earlier helpers |
| `commands.js` | `const COMMANDS = {…}`, the command dictionary (rules below) |
| `course.js` | `const COURSE = { id, title, short, subtitle, tagline, level, icon, outcomes, glossary: GLOSSARY, commands: COMMANDS, modules: [...] }` |

Gotchas:
- Lesson ids are global across all courses (MCP's `tools` clashed with ai-engineering). Prefix them when in doubt.
- Shared simulators go in the first module that needs them. Keep them pure: state in `s`, side effects only through `io.send` and `io.note`.
- Terminal regexes should be lenient. Parse argv properly with a quote-aware splitter like `MC2_argv`. Reject unknown flags the way the real tool does, and set `s.exit` so `echo $?` works.
- Size the canvas so every node fits. The validator warns about overflow.

### The command dictionary (`commands.js`)
- **Fields:** `kind`, `name` (where the name comes from, as a memory hook), `what`, `use`, `flags [[flag, meaning]]`, `ex [[line, what you see]]`, `trap`, `also`, and optional `match` (regex source).
- **Coverage:** every command, subcommand, flag, protocol method and header the labs type needs an entry. Flags in the dictionary need plain names such as `-s, --scope <x>`.
- **Flags are attributed** to the nearest dictionary command to their left. So do not make a separate entry for a word that appears between a command and its flags (MCP had no `node` entry inside Inspector lines). Give method-like entries a `match` that only hits quoted JSON (`'"tools/list"'`).
- **Placement:** each lesson with a terminal lists its commands in its `cmds` card. `checkCommands` (`scripts/lib/academy.mjs`) fails the build if any command or flag is unexplained, or if an entry is never listed.

## Phase 4: validate
```bash
node scripts/build-academy.mjs                       # checkCommands + course shape; must say no problems
cd content/academy/<slug>
echo "COURSE.modules.forEach(m => m.lessons.forEach(l => { l.cards = l.cards.filter(c => c.t !== 'cmds'); }));" > /tmp/strip.js
node ~/.claude/skills/learn-studio/scripts/build.mjs glossary.js m1.js … commands.js course.js /tmp/strip.js /tmp/out.html
```
The second command is the learn-studio validator: layout, glossary links and goal dry-runs. It does not know `cmds` cards, hence the strip file. Fix everything until it reports **0 warnings**.

## Phase 5: unit tests: `scripts/<slug>-commands.test.mjs`
Copy `scripts/mcp-commands.test.mjs`. It loads the course with `vm`, exports the simulator helpers it needs, and runs lines the way the engine does (first matching regex wins). It must cover:
1. `checkCommands` returns no problems.
2. Lesson ids are unique, and every lesson has the required card shape.
3. Every goal's `solve` runs in order and reaches its goal, and no goal is done at `init()`.
4. Every Try chip matches a command.
5. Edge cases for each simulator: malformed input, unknown flags, missing values, mutually exclusive options, wrong versions, duplicates, ordering, and exit codes. In a `code` play, the starter, half-done and throwing code must be rejected.

When a test fails, decide whether the test or the code is wrong. MCP example: a shell really strips `days="3"` to `3`. Fix the right one.

Also update:
- the course and category counts in `scripts/academy.test.mjs`;
- the course count in `README.md`;
- `e2e-edge.mjs`: add the new terminal and code lessons to the input-phase `extra` list.
- **Click-to-explain:** every line a lab prints must be explainable (`src/terminal/explain/tools/<tool>.js`, shape in `../core.js`). Re-capture with `node scripts/explain/capture-studio.mjs` (and the other `capture-*.mjs` if you touched those simulators), then `EXPLAIN_ONLY=<slug> node --test scripts/explain.test.mjs` must pass. Explanations describe the real tool, never the simulator.
- `content/academy/paths.json`: put the course on at least one learning path, in the place it belongs (`scripts/search-paths.test.mjs` fails if a course is on no path). Search indexes the new course, its glossary and its command dictionary automatically.

### The Quiz arena's knowledge base: `content/quiz/<slug>.json`
Every course's quiz cards go into the Quiz arena (`/academy/quiz`) automatically (`scripts/lib/quizbank.mjs`). Top it up so every lesson has **at least 4 questions**:
- Shape: a studio quiz card plus `l` (the lesson id) and optional `try` (one command for the practice window that shows the answer). Every wrong mcq option needs a `whyNot`.
- Questions must make sense out of context: the learner meets them shuffled with other courses.
- A `try` must run in that lesson's own playground. Check it the way the unit tests run lines.
- The arena shuffles the options, so don't rely on position. Options like "both of the above" keep their order.
- Check: `node --test scripts/quiz-bank.test.mjs`.

## Phase 6: browser tests and the bug hunt
Chrome is not installed on this Mac. Use the headless shell:
```bash
export CHROME_BIN=~/Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell
npm run build
(caffeinate -i node scripts/e2e-course.mjs <slug> > /tmp/e2e-course.log 2>&1; echo "EXIT $?" >> /tmp/e2e-course.log) &   # ~50 min
```
Then run the same way:
- `node scripts/e2e-edge.mjs` (about 20 minutes);
- `ONLY=<slug> node scripts/e2e-quiz.mjs courses` (a few minutes): a full quiz on the course, every question answered from the bank, every `try` run in the practice window;
- `node scripts/qa.mjs` (about 6 minutes).

Rules for running them:
- Run suites one at a time in the background, with a log file and `caffeinate -i`. Never pipe them through `tail`. Never rebuild while a suite is running, because it serves `dist/`.
- `e2e-course` covers every card at 1440×900, 1280×720, 960×700 and phone size. It checks:
  - errors;
  - page scroll on desktop;
  - figure scroll, squeeze (under 150 px) and clipping;
  - sideways overflow;
  - `undefined`, `NaN` or raw `[[links]]`;
  - that every "Show me" reaches its goal with no "command not found".
- When a check fails, probe the page before blaming it (a small CDP script with `scripts/browser.mjs` plus a screenshot). Then decide whether it's a harness bug, a content bug or an engine bug. Compare with an existing course: if n8n fails too, the bug is in the engine. Fix the root cause in `src/academy/studio/engine.js` or `studio.css`, not in one course.
- Known false alarm: qa "[stress] mass delete … no ghosts" (timing on this Mac).
- Kill orphaned `chrome-headless-shell` processes from failed probes; they slow the suites.

## Phase 7: report and finish
1. Write `docs/<SLUG>-COURSE-REPORT.md` with:
   - what was added (modules, lessons, playgrounds, dictionary size, sources);
   - the tests added;
   - a table of bugs found and fixed (where, bug, fix);
   - final results for each suite, with check counts.
2. Run `npm test`, `npm run lint` and `npm run typecheck` one last time.
3. Clean up: `git checkout -- dist-ssr && git clean -fdq dist-ssr` and `rm -f qa-report.json e2e-*-report.json`.
4. Tell the user what changed, the results, and any known false alarms, then ask whether to commit (on `main` or a branch).
