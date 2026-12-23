# Train Your Own Model: course and test report (December 2026)

## What was added

A new AI & ML course, **Train Your Own Model** (`/academy/fine-tuning`, `content/academy/fine-tuning/`, order 7, category `ai`, studio engine): 4 modules, 16 lessons, 38 glossary terms, 14 command entries, and 33 extra questions in the Quiz Arena.

It is a case study for complete beginners. It follows one real project, `hittable-0.8b` (Qwen3.5-0.8B, fine-tuned with LoRA through MLX on a Mac, packaged as GGUF, run with llama.cpp). `ml-foundations` covers the wider theory and a Colab capstone; this course goes through one local project from start to finish.

| Module | Lessons | Playgrounds |
|---|---|---|
| 1. What a model is, and how to talk to it | Next token · Tokens · Model files · Inside the layers · A real request · Settings | be the loop; real token ids; **terminal**: open a safetensors file; **code**: weighted sum; **terminal**: ask two models the same question; temperature dial |
| 2. Measure before you change anything | How an exam is graded · Read the wrong answers | **code**: write the grader; luck bands around two scores |
| 3. Teach the model | Examples · Loss · LoRA · A training run | mix the jobs; walk a weight down the loss curve; LoRA rank; overfitting curves |
| 4. Package, judge, improve | Package · Compare · Build v3 · Choose the right fix | weights snapping to a 4-bit ruler; **terminal**: `./lab compare`; **terminal**: rehearse all six steps; model doctor |

The terminal output is explained by a new tool, `src/terminal/explain/tools/lab.js`.

## Where the facts come from

Read on 2026-12-24 from the project's own `modellab/` folder: file sizes, the safetensors header, token ids, exam cases, saved answers and scores, the training log, and the messages of `./lab` and `training/train.py`. The course says on the card when a number is made up for a demo.

- The first full runs scored commits 35 / 64 / 86% (base / v1 / v2). They were later graded again with fairer rules: 42 / 74 / 86%. The lesson chart uses the fair scores, the terminal prints the first ones, and the card before the terminal says so.
- There is no real v3 yet. The rehearsal shows `?` wherever a real run would print a number.

### Known simplifications of the labs

- When a learner makes a mistake the real lab would accept (training v3 without `--from`, or with only completion examples), the simulator stops and says what would go wrong.
- `ls` shows made-up owner and date columns. `./lab compare` prints 7 of its 18 rows.

## Tests

`scripts/fine-tuning-commands.test.mjs`: dictionary complete, card shape, a predict, 2 quizzes and a mistake card in every lesson, a reason for every wrong option, every goal reachable and none done at the start, learner mistakes refused, code labs reject bad code, simulator numbers checked by hand.

## Results (2026-12-24)

| Check | Result |
|---|---|
| lint, typecheck, `npm test` | pass (199 + 185 tests) |
| `e2e-course.mjs fine-tuning`: every card, four window sizes, every "Show me" | 732 checks, 0 failed |
| `e2e-quiz.mjs courses` for this course | 65 checks, 0 failed |
| `e2e-edge.mjs` crawl, input, nav, api | 2,891 checks, 0 failed |
| `e2e-edge.mjs` urls, storage | 979 checks, 0 failures |
| `qa.mjs` | 238 of 239 |

The one QA failure is not in this course: the playground's Events tab is 419 px wide on a 390 px phone. It repeats on a second run. The working tree held uncommitted font-size changes to `playground.css` at the time, which may be the cause; this was not tested without them.
