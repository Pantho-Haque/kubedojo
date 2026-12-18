# Edge-case end-to-end report

`npm run build && npm run e2e:edge [phase…]` drives the built site in headless Chrome (`scripts/e2e-edge.mjs`, port 4185). Run it with no phases to run them all. It writes `e2e-edge-report.json` (gitignored), with failures grouped by kind.
Regression tests for every bug below need no browser:

- `scripts/edge.test.mjs` (part of `npm test`)
- `worker/test/edge.test.ts` (part of `pnpm -C worker test`)

## Phases

| Phase | What it does |
|---|---|
| crawl | Every prerendered route (568) at 1280 px and 390 px. Each page must render with no errors, no crash screen, one visible h1, a title, no sideways scroll, no `[object Object]`, `NaN`, `undefined` or `[[term]]` leftovers, no broken images or anchors, and an accessible name on every control. Also checks that each of the 1,024 internal links answers 200. |
| urls | Unknown URLs must show the not-found page without errors. Odd but valid URLs (trailing slash, query, hash, case) must render. Studio hashes past the end must land on a real card. |
| storage | Each of the 12 keys the app writes is set to garbage and to wrong-shape JSON, field by field, on the pages that read it. Also covers storage that throws, storage that is full, and a `localStorage` getter that throws. |
| input | 14 hostile payloads typed into every text field on 33 pages: XSS, template syntax, 4,000 characters, unicode, ANSI codes, regex characters, `man (`. Checks for no script run, no injected element, no CSP violation, no crash and no overflow. |
| nav | 40× arrow keys, rapid Continue/Next, back/forward ×6, resizing 390→1600 px, then reload. |
| api | `/api/*` answers 500, invalid JSON, `null`, a wrong shape, 401, a network error, or never answers. Pages must still render. |

## Bugs found and fixed

| # | Severity | Bug | Root cause | Fix | Test |
|---|---|---|---|---|---|
| 1 | High | React error #418 on every unknown URL | `404.html` is prerendered for `/__not-found__` and then hydrated at the real URL | The 404 page has `data-not-found` and is rendered fresh, not hydrated (`prerender.mjs`, `main.jsx`) | edge.test.mjs, urls |
| 2 | High | #418 on `/academy/kubernetes/debug` | A quiz question with a `<pre>` was put in a `<p>`; the parser splits it | Question is a `<div class="ac-qt">` (`Quiz.jsx`, `academy.css`) | edge.test.mjs, crawl |
| 3 | Medium | `/go/learn/<unknown>` showed an empty page; Go not-found pages had no h1 | The workbench returned nothing for an unknown lesson | Shows the shared `NotFound` (h1); "No such article" is an h1 | edge.test.mjs, urls |
| 4 | Medium | About 51 Academy Go lessons lost their h1 once the workbench loaded | The client replaced the prerendered text, heading included | `sr-only` h1 kept beside the bench (`GoLesson.jsx`, global `.sr-only`) | edge.test.mjs, crawl |
| 5 | Low | `/app`, `/go/playground`, `/go/embed`, `/go/certificate/*` had no h1 | — | `sr-only` h1s | edge.test.mjs, crawl |
| 6 | Low | Studio `/project` was prerendered for courses with no project (it only redirected) | Shell list did not check the course | `course.project` is set at build; shells use it | edge.test.mjs |
| 7 | High | Home page blank when `tinkerlab:last` held an entry without a title | `x.title.replace` on whatever was saved | "Jump back in" keeps only entries with a string `href` and `title` (`Hub.jsx`) | edge.test.mjs, storage |
| 8 | High | AI & ML courses (ai-engineering, ml-foundations, n8n) showed the crash screen when a save had `les: null` or `rev: null` | `typeof null === 'object'` passed the shape check; other fields were not checked | `load()` checks every field against the blank save and drops bad lessons (`studio/engine.js`) | edge.test.mjs, storage |
| 9 | High | Linux terminal lessons crashed when `kd.linux.world.v3` had the wrong `hosts`, `at` or `k8s` | `load()` only checked the version | `load()` checks hosts, k8s and every open session; otherwise a fresh world (`linux/engine.js`) | edge.test.mjs, storage |
| 10 | High | Home, profile and Kubernetes lessons crashed when `kd.academy.v1` had `done`, `quiz`, `tasks` or `ch` set to `null` | `{...EMPTY, ...saved}` let nulls through | Each field is repaired on read; `resets` is kept for sync (`academy/progress.js`) | edge.test.mjs, storage |
| 11 | High | Worker: `/api/sync` with deeply nested JSON → 500 | Recursive merge overflowed the stack | Depth limit of 32 → 400 (`progress.ts`, `depthOf` in `merge.ts`) | worker edge.test.ts |
| 12 | High | Worker: a `__proto__` key in progress replaced the merged object's prototype | `out[k] = …` with `k === '__proto__'`; `k in a` saw inherited keys | `__proto__` is skipped; own keys only (`merge.ts`) | worker edge.test.ts |
| 13 | Medium | Worker: `PATCH /api/me` with a body of `5`, `"x"` or `null` → 500 | `"displayName" in body` on a primitive | Body must be a plain object → 400 (`auth.ts`) | worker edge.test.ts |
| 14 | Medium | Worker: display names with control or bidi-override characters accepted (`abc‮gnp.exe` shows as `abcexe.png`) | No character check | Refused with 400 | worker edge.test.ts |
| 15 | Medium | Worker: Google one-tap with body `null` → 500 | Destructuring `null` | Credential read only from an object and must be a string → 400 | worker edge.test.ts |
| 17 | Medium | Linux terminal crashed when saved history `kd.linux.term.v1` held a line that is not `[cls, text]` (hidden behind #9 until #9 was fixed) | `fromSaved` destructured every entry | Bad lines are skipped (`LinuxPlayground.jsx`) | edge.test.mjs, storage |
| 16 | Low | Copy button on code blocks failed contrast | Transparent background | `#0a1424` background | crawl |

## Checked and not bugs

- `{{ $json.x }}` text in the n8n course is real n8n expression syntax.
- `NaN` on the Go spec pages is part of the content.
- `/auth/google` links are worker routes.
- Same-title pages caused by intended client redirects: `/go/learn/*`, `/go/internals`, `/academy/progress`, dojo `/simulate`.
- `/go/internals/<unknown>` opening the first tab (strings) is by design, and the urls phase asserts it.

## Known gaps

- `scripts/serve.mjs` has no worker. The api phase fakes `/api/*` in the page; the worker's own edge cases run in vitest.
- Storage corruption is tested one field at a time at the top level. A save corrupted deep inside a lesson still fails at the command that reads it, not at page load.
- `qa.mjs` "[stress] mass delete … no ghosts" is a timing flake. Pods clear in about 6 s against a 4 s limit on a loaded machine.
