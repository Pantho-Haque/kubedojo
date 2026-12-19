# MCP course and test report (December 2026)

## What was added

A new AI & ML course, **Model Context Protocol** (`/academy/mcp`): 4 modules, 11 lessons, 85 cards.

The course follows MCP spec **2026-07-28**, the current version. That version made the protocol stateless: `server/discover` replaces `initialize`, sessions and the GET stream are gone, and Multi Round-Trip Requests (MRTR) replace server-to-client requests. Tasks became an extension, headers and error codes changed, and Client ID Metadata Documents (CIMD) are now the preferred client registration. The course also teaches the legacy **2025-11-25** `initialize` handshake, because most deployed servers still speak it.

| Module | Lessons | Playground |
|---|---|---|
| 1. The protocol | Why MCP · JSON-RPC on the wire · Discovery, versions and the legacy handshake | N×M controls; type raw JSON-RPC to a stdio server; talk to a modern and a legacy server |
| 2. Building servers | Tools · Resources and prompts · Build a server | MCP Inspector CLI (real flags and exit codes); write a JSON-RPC dispatcher in a code editor |
| 3. Transports, users and trust | stdio and Streamable HTTP · Elicitation and tasks · Authorization and security | `curl` against an HTTP server (405/406/403/400 -32020/-32022/202/SSE); confirm a deploy, poll a task; "attack day" defence controls |
| 4. Real-world MCP | Configure a host (Claude Code, `.mcp.json`) · Debug, test and ship | `claude mcp add/add-json/list/get/remove`, fixing a password committed in `.mcp.json`; find and fix stdout logging, then a CI smoke test |

The command dictionary (`content/academy/mcp/commands.js`) has 32 entries: lab commands, protocol methods, Inspector, `curl`, MCP headers, `claude mcp …`, and shell commands. Each entry has where the name comes from, what it does, usage, every flag, examples with their output, a trap, and related entries. A "Meet the commands" card in each terminal lesson shows them, and so do `man <cmd>` in the terminals and the cheat-sheet reference. The build fails if any command or flag typed in a lab is unexplained.

Sources: modelcontextprotocol.io (specification 2026-07-28 changelog, `server/discover`, Streamable HTTP, Inspector CLI docs), code.claude.com/docs (MCP).

## Tests added

| File | What it checks |
|---|---|
| `scripts/mcp-commands.test.mjs` (14 tests, in `npm test`) | Dictionary complete and every lab command and flag explained; lesson shape and unique ids; every goal's solution runs and reaches its goal; no goal starts done; every Try chip is understood. Edge cases per simulator: JSON-RPC (parse error, batch, `jsonrpc` 1.0, null id, notification, wrong version, unknown tool vs `isError`), legacy handshake order, Inspector argv quoting / unknown flags / missing values / exclusive options / exit codes, resources and prompts errors, the code dispatcher (starter, half-done and throwing code rejected), HTTP status and header rules, MRTR retries and tasks, attack-day defences, `claude mcp` scopes / duplicates / multi-scope remove / bad JSON / `${VAR}`, debug lab ordering |
| `scripts/e2e-course.mjs mcp` (`npm run e2e:course -- mcp`) | In the production build: every card of every lesson at 1440×900, 1280×720, 960×700 and phone size. It checks for errors, page scroll on desktop, figure scroll / squeeze / clipping, sideways overflow, `undefined`/`NaN`/raw `[[links]]`, and that every "Show me" reaches its goal with no "command not found" |
| `scripts/e2e-edge.mjs` | Now also sends hostile input to the MCP terminals and code editor |

## Bugs found and fixed

| # | Where | Bug | Fix |
|---|---|---|---|
| 1 | Studio engine, phones (all AI & ML courses) | A "Watch it work" figure was squeezed to 70 px and clipped. The split-layout flex rules still applied when the page stacks into one column | `studio.css`: on narrow screens figures take their natural height |
| 2 | Studio engine, phones (all AI & ML courses) | Playground diagrams could not be swiped: `overflow:hidden` on `.sv` cut off the side nodes | `studio.css`: narrow screens restore sideways panning |
| 3 | Studio engine, 960–1023 px wide or under 620 px tall (all AI & ML courses) | The lesson had a fixed screen height, but figures were only fitted at ≥1024×620, so they were clipped | `engine.js`: fit whenever the split lesson is really two columns |
| 4 | Studio engine, short windows | A viz card had `overflow:hidden`, so the figure got only the leftover space (70 px) | `studio.css`: the figure keeps at least min(200px, 32vh); the card may scroll, the figure never does |
| 5 | Studio engine, narrow lesson column | The bottom bar's message wrapped one word per line | `studio.css`: the message gets its own row below 1100 px |
| 6 | MCP lab (found by the build dry-run) | The Inspector simulator took `npx @modelcontextprotocol/inspector` as the server command | Strip the Inspector's own words before parsing |
| 7 | Lint | `src/academy/generated/**` was linted, so the generated MCP module gave an "unused eslint-disable" warning | Ignore generated academy code, as blog/landing already are |

## Results

- `npm test`: all suites pass (including the 14 MCP tests). `npm run lint`: clean. `npm run typecheck`: clean.
- learn-studio validator: 11 lessons, 0 warnings (layout, glossary links, goal dry-runs).
- `e2e-course mcp`: 465 checks, 0 failures (1440×900, 1280×720, 960×700, phone; every goal reached by "Show me").
- `e2e-edge` (whole app): 1105 checks, 0 failures (crawl of 584 routes at 2 sizes, odd URLs, garbage/throwing/full storage, hostile input incl. the MCP terminals, fast navigation, failing API).
- `qa`: 238/239. The one failure is the known "[stress] mass delete … no ghosts" timing check (pods clear in ~6 s against a 4 s limit without a GPU), not a bug.
- Test harness: `scripts/browser.mjs` now fails a DevTools call after 30 s instead of hanging the suite (a run stalled when the machine slept).
