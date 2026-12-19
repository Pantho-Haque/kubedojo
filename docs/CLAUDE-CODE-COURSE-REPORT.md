# Claude Code course and test report (December 2026)

## What was added

A new AI & ML course, **Claude Code and agentic coding** (`/academy/claude-code`): 4 modules, 11 lessons, 88 cards. Facts follow Claude Code **2.1.348** (`claude --help` and subcommand help) and code.claude.com/docs (CLI reference, headless, settings, permissions, hooks, memory, skills, sub-agents, plugins, checkpointing, GitHub Actions).

| Module | Lessons | Playground |
|---|---|---|
| 1. How an agent codes | The agent loop · The context window · CLAUDE.md and memory | Controls: give the agent a check it can run; a session terminal with `/context`, `/compact`, `/clear`, `/usage`, `@file`; `/init`, `/memory`, `!` shell, `CLAUDE.local.md`, `@imports` |
| 2. Stay in control | Permission rules · Modes, plan mode and checkpoints · Hooks | A permission-rule lab (deny → ask → allow, compound commands, wrappers, paths); controls comparing the permission modes; a code editor where you write a PreToolUse hook and the checks run real inputs |
| 3. Extend it | Skills · Subagents · Plugins | Skills as slash commands (with a misplaced skill to find); subagent context controls; `claude plugin` marketplace, install, scopes, enable/disable, validate |
| 4. Automate it | Headless `claude -p` · Parallel agents | `claude -p` with `--output-format json`, `--json-schema`, `--allowedTools`, pipes and `jq`; worktrees, background sessions (`--bg`, `agents`, `logs`, `attach`, `stop`) and a GitHub Actions workflow |

The command dictionary (`content/academy/claude-code/commands.js`) has 43 entries: the CLI and `claude -p` flags, slash commands, keys (`Esc`, `Shift+Tab`), plugin and background-session commands, lab helpers and shell commands. The build fails if any command or flag typed in a lab is unexplained.

## Tests added

| File | What it checks |
|---|---|
| `scripts/claude-code-commands.test.mjs` (11 tests, in `npm test`) | Dictionary complete; lesson shape and ids unique across all courses; every goal's solution runs and reaches its goal, none starts done; every Try chip is understood. Edge cases: permission precedence, compound commands, `ls *` vs `ls*`, wrappers and env prefixes, path rules; `claude -p` unknown flags, missing values, variadic options that swallow the prompt, bad JSON and schemas; pipes and `jq` misuse; session labs; misplaced skills, wrong plugin scopes, background sessions; the hook code play rejects the starter, half-done, exit-1, silent and throwing hooks |
| `scripts/e2e-course.mjs claude-code` | Every card at 1440×900, 1280×720, 960×700 and phone size in the production build |
| `scripts/e2e-edge.mjs` | Now also sends hostile input to the Claude Code terminals and the hook editor |

## Bugs found and fixed

| # | Where | Bug | Fix |
|---|---|---|---|
| 1 | Claude Code m2 (validator) | A readout had a bracket syntax error | Fixed the expression |
| 2 | Claude Code m1 | `/usage` was a special case inside another command | Its own `CC1_usage` handler |
| 3 | Claude Code layout (validator) | The modes action node and the skills `SKILL.md` node overflowed; two glossary terms were never linked | Widened the nodes; linked `[[token]]` and `[[effort]]` |
| 4 | Claude Code lab output (unit test) | A lab printed the word "undefined" for an unset variable | Prints "is not set" |
| 5 | `e2e-course.mjs` harness | Text inside code blocks such as the bash `[[:space:]]` class was reported as a raw glossary link | The check skips `pre`/`code` (the engine renders code verbatim) |
| 6 | `e2e-course.mjs` harness | A full re-run was the only way to re-check a few lessons | `ONLY=id1,id2` re-checks just those lessons |

## Results

- `npm test`, `npm run lint`, `npm run typecheck`: pass.
- learn-studio validator: 11 lessons, 0 warnings.
- `e2e-course claude-code`: 464 checks. 7 failed on the first run: 2 were the code-block false alarm (#5), and 5 were the headless Chrome not answering `Page.navigate` for 30 s while the machine was busy. A re-run of the four affected lessons (`ONLY=cc-hooks,cc-plugins,cc-headless,cc-parallel`) gave **176 checks, 0 failed**.
- `e2e-edge` and `qa`: run once with the Git course too, see `docs/GIT-COURSE-REPORT.md`.
