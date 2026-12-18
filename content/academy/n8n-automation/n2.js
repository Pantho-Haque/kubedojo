// Module 2: triggers, logic and loops. Every top-level name starts with N2_.

/* ---------- Lesson 4: webhooks ---------- */
// Split a shell line into words, honouring '…' and "…" quotes.
function N2_words(line) {
  const out = []; const re = /'([^']*)'|"((?:[^"\\]|\\.)*)"|(\S+)/g; let m;
  while ((m = re.exec(line))) out.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? m[2].replace(/\\(.)/g, '$1') : m[3]);
  return out;
}
const N2_HOST = 'http://localhost:5678';
const N2_res = (code, body, extra) => 'HTTP/1.1 ' + code + ' ' + ({ 200: 'OK', 201: 'Created', 403: 'Forbidden', 404: 'Not Found', 422: 'Unprocessable Entity' })[code] + (extra || '') + '\n' + JSON.stringify(body);
function N2_curl(m, s, io) {
  const w = N2_words(m[0]).slice(1); let method = null, url = null, data = null; const headers = {};
  for (let i = 0; i < w.length; i++) {
    const a = w[i];
    if (a === '-X' || a === '--request') method = (w[++i] || '').toUpperCase();
    else if (a === '-H' || a === '--header') { const h = w[++i] || ''; const k = h.indexOf(':'); if (k > 0) headers[h.slice(0, k).trim().toLowerCase()] = h.slice(k + 1).trim(); }
    else if (a === '-d' || a === '--data' || a === '--data-raw') data = w[++i] || '';
    else if (a === '-i' || a === '-s' || a === '-sS') continue;
    else if (/^https?:\/\//.test(a)) url = a;
  }
  if (!url) return { err: 'curl: no URL specified' };
  if (!method) method = data !== null ? 'POST' : 'GET';
  const u = /^https?:\/\/([^/]+)(\/[^?\s]*)?/.exec(url);
  if (!u || u[1] !== 'localhost:5678') return { err: 'curl: (7) Failed to connect to ' + (u ? u[1] : url) + ': Connection refused' };
  const path = u[2] || '/', pm = /^\/(webhook-test|webhook)\/([\w-]+)\/?$/.exec(path);
  s.calls++;
  if (!pm || pm[2] !== 'lead') return { err: N2_res(404, { code: 404, message: 'The requested webhook "' + method + ' ' + (pm ? pm[2] : path.slice(1)) + '" is not registered.' }) };
  const test = pm[1] === 'webhook-test', cfg = test ? s.draft : s.live;
  if (test && !s.listening) return { err: N2_res(404, { code: 404, message: 'The requested webhook "lead" is not registered.', hint: 'Click the \'Execute workflow\' button on the canvas, then try again. (In test mode, the workflow only works for one call after you click this button)' }) };
  if (!test && !s.live) return { err: N2_res(404, { code: 404, message: 'The requested webhook "POST lead" is not registered.', hint: 'The workflow must be published for a production URL to run. Production calls are not shown on the canvas, only in the Executions list.' }) };
  if (method !== 'POST') return { err: N2_res(404, { code: 404, message: 'This webhook is not registered for ' + method + ' requests. Did you mean to make a POST request?' }) };
  if (cfg.auth && headers['x-api-key'] !== 's3cret') return { err: N2_res(403, 'Authorization data is wrong!') };
  if (data !== null) { try { JSON.parse(data); } catch (e) { return { err: N2_res(422, { code: 422, message: 'Failed to parse request body' }) }; } }
  if (test) s.listening = false;
  io.send('cl', 'wh', 'POST'); io.send('wh', 'cr', '1 item');
  let out;
  if (cfg.respond === 'respond-node') { io.send('cr', 'rp', 'leadId'); io.send('rp', 'cl', '201'); out = N2_res(201, { ok: true, leadId: 'L-1042' }, '\ncontent-type: application/json'); if (!test) s.gotId = true; }
  else if (cfg.respond === 'last-node') out = N2_res(200, { leadId: 'L-1042', status: 'created', email: 'ada@acme.io' });
  else out = N2_res(200, { message: 'Workflow got started' });
  if (test) { s.gotTest = true; out += '\n\n(The editor shows the data on the canvas. Listening has stopped.)'; } else { s.gotProd = true; s.prodRuns++; out += '\n\n(Production execution #' + (4200 + s.prodRuns) + ' saved in Executions.)'; }
  return out;
}
const N2_CURL_T = 'curl -X POST http://localhost:5678/webhook-test/lead -H \'Content-Type: application/json\' -d \'{"email":"ada@acme.io"}\'';
const N2_CURL_P = 'curl -X POST http://localhost:5678/webhook/lead -H \'Content-Type: application/json\' -d \'{"email":"ada@acme.io"}\'';
const N2_RESP = { immediately: 'Immediately', 'last-node': 'When Last Node Finishes', 'respond-node': 'Using \'Respond to Webhook\' Node' };
const N2_cfgStr = c => c ? 'respond: ' + c.respond + (c.auth ? ', header auth' : '') : 'not published';

const N2_webhooks = {
  id: 'webhooks', title: 'Webhooks: let other apps start you', mins: 8, needs: 'expressions',
  goal: 'receive data with a Webhook trigger, use the test and production URLs correctly, and reply to the caller.',
  cards: [
    { t: 'read', h: 'Your form tool asks: "Which URL should I POST to?"',
      body: 'Typeform, Stripe and GitHub can all call a URL when something happens. That call is a [[webhook]]. The Webhook trigger node gives your workflow such a URL.\n\nIt gives you **two**. The [[test URL]] (`/webhook-test/…`) works only while the editor is listening, for one call, and shows the data on the canvas. The [[production URL]] (`/webhook/…`) works only while the workflow is published.\n\nThe node also decides **when** to answer the caller, and what to send back.',
      points: ['Respond Immediately: `200 {"message":"Workflow got started"}` before any work', 'When Last Node Finishes: the last node\'s first item as JSON', 'Using [[Respond to Webhook]] node: you choose the status, headers and body'] },
    { t: 'viz', h: 'Two URLs, two lives', body: 'One Webhook node, path `lead`. Follow each call.',
      nodes: {
        form: { x: 95, y: 110, label: 'Form tool', sub: 'POST on submit', kind: 'a' },
        test: { x: 360, y: 60, label: '/webhook-test/lead', w: 200, sub: 'editor listening', kind: 'd', state: 'off' },
        prod: { x: 360, y: 190, label: '/webhook/lead', w: 200, sub: 'not published', kind: 'c', state: 'off' },
        wf: { x: 660, y: 110, label: 'Workflow', w: 150, sub: 'create lead', kind: 'b' }
      },
      edges: [['form', 'test'], ['form', 'prod'], ['test', 'wf'], ['prod', 'wf']],
      steps: [
        { cap: 'You click **Listen for test event**. The test URL is live for exactly one call.', do: [['set', 'test', { state: 'active', sub: 'listening (1 call)' }], ['var', 'listening', 'yes']] },
        { cap: 'The form posts to the test URL. The data appears on the canvas, so you can map fields. Listening stops.', do: [['send', 'form', 'test', 'POST'], ['send', 'test', 'wf', '1 item'], ['set', 'test', { state: 'ok', sub: 'got 1 call' }], ['var', 'listening', 'no']] },
        { cap: 'A second sign-up arrives at the test URL. The editor is no longer listening.', do: [['send', 'form', 'test', 'POST']] },
        { cap: '404: "The requested webhook is not registered". Test URLs are for building, never for real traffic.', do: [['set', 'test', { state: 'bad', sub: '404 not registered' }]] },
        { cap: 'You **publish**. The production URL is now live, around the clock, for every call.', do: [['set', 'prod', { state: 'active', sub: 'published' }], ['var', 'published', 'yes']] },
        { cap: 'Real sign-ups go to `/webhook/lead`. Each call starts a production [[execution]], seen only in the Executions list.', do: [['send', 'form', 'prod', 'POST'], ['send', 'prod', 'wf', '1 item'], ['set', 'prod', { state: 'ok', sub: '200 · execution saved' }]] }
      ],
      predict: { at: 3, q: 'The editor stopped listening after the first call. What does the second call to the test URL get?', options: ['404: the webhook is not registered', '200, and the workflow runs again', '200, but the data is dropped', 'It waits until you click Listen'], answer: 0, why: 'A test URL is registered for one call after you click Listen or Execute. After that n8n removes it and answers 404. Only the production URL stays registered, and only while published.' } },
    { t: 'quiz', q: 'n8n runs behind nginx at `https://auto.acme.io`. The Webhook node still shows `http://localhost:5678/webhook/lead`. What fixes it?',
      options: ['Set `N8N_WEBHOOK_URL=https://auto.acme.io/` and restart n8n', 'Rename the webhook path to `auto.acme.io/lead`', 'Use the test URL instead, since it is public', 'Change the HTTP method to GET'], answer: 0,
      why: 'n8n builds webhook URLs from its own settings. Behind a [[reverse proxy]], `N8N_WEBHOOK_URL` tells it the public address, so the URLs it shows and registers are right. Older guides call it `WEBHOOK_URL`, which still works as an alias.',
      whyNot: { 1: 'The path is only the last part. The host part comes from n8n\'s settings.', 2: 'The test URL uses the same host, and it only works while you are listening.', 3: 'The method does not change the host. Keep POST for form data.' } },
    { t: 'cmds', list: ['curl', 'Webhook', 'Respond to Webhook', 'editor', 'n8n publish:workflow', 'n8n unpublish:workflow', 'N8N_WEBHOOK_URL', 'N8N_PROXY_HOPS'], body: 'The real tools (`curl`, the nodes, the CLI) and the `editor …` stand-ins the lab uses for buttons.' },
    { t: 'play', kind: 'terminal', h: 'Try it: call your webhook with curl',
      body: 'The Webhook node listens on `POST /lead`. `editor …` lines stand in for buttons; `n8n publish:workflow` is the real CLI. Changes edit the draft; publishing makes them live.',
      size: [800, 250], prompt: '$',
      welcome: 'n8n is running on http://localhost:5678. Workflow "Lead intake" (ID lead01) is not published. Type man curl for the manual.',
      init: () => ({ listening: false, draft: { respond: 'immediately', auth: false }, live: null, calls: 0, gotTest: false, gotProd: false, gotId: false, prodRuns: 0 }),
      cmds: [
        { re: /^editor\s+listen$/i, help: 'editor listen', desc: 'click "Listen for test event" on the Webhook node', run(m, s) { s.listening = true; return 'Listening for test event… (stops after one call, or after 120 s)\nTest URL: ' + N2_HOST + '/webhook-test/lead (POST)'; } },
        { re: /^(?:editor\s+publish|n8n\s+publish:workflow(?:\s+(.*))?)$/i, help: 'editor publish   or   n8n publish:workflow --id=lead01', desc: 'make the current draft the live version (button or CLI)', run(m, s) {
          const cli = /^n8n/i.test(m[0]), args = (m[1] || '').trim();
          if (cli) { const bad = N2_words(args).map(t => t.replace(/=.*$/, '')).find(t => /^-/.test(t) && !['--id', '--versionId'].includes(t)); if (bad) return { err: 'Error: Nonexistent flag: ' + bad + '\npublish:workflow publishes one workflow: --id=<ID> [--versionId=<V>]' }; if (!/--id(?:=|\s+)lead01\b/.test(args)) return { err: 'Error: Workflow ' + ((/--id(?:=|\s+)(\S+)/.exec(args) || [])[1] ? '"' + /--id(?:=|\s+)(\S+)/.exec(args)[1] + '" not found' : 'ID missing: add --id=<ID>') + '. This workflow\'s ID is lead01.' }; }
          s.live = Object.assign({}, s.draft);
          return (cli ? 'Published workflow lead01 (Lead intake). Picked up within ~15 s, no restart.\n' : 'Published.\n') + 'Production URL: ' + N2_HOST + '/webhook/lead\nLive config: ' + N2_cfgStr(s.live);
        } },
        { re: /^(?:editor\s+unpublish|n8n\s+unpublish:workflow\s+(?:--id(?:=|\s+)lead01|--all))$/i, help: 'editor unpublish   or   n8n unpublish:workflow --id=lead01', desc: 'stop the production URL', run(m, s) { s.live = null; return 'Unpublished. The production URL is no longer registered.'; } },
        { re: /^editor\s+set\s+respond\s+(immediately|last-node|respond-node)$/i, help: 'editor set respond <immediately|last-node|respond-node>', desc: 'Webhook option "Respond"', run(m, s) { s.draft.respond = m[1].toLowerCase(); return 'Draft: Respond = ' + N2_RESP[s.draft.respond] + (s.draft.respond === 'respond-node' ? '\nAdded node "Respond to Webhook" (201, body {{ { ok: true, leadId: $json.id } }}).' : '') + (s.live ? '\nThe live version is unchanged until you publish.' : ''); } },
        { re: /^editor\s+set\s+auth\s+(none|header)$/i, help: 'editor set auth <none|header>', desc: 'Webhook option "Authentication" (Header Auth: X-Api-Key)', run(m, s) { s.draft.auth = m[1].toLowerCase() === 'header'; return 'Draft: Authentication = ' + (s.draft.auth ? 'Header Auth (X-Api-Key: s3cret)' : 'None') + (s.live ? '\nPublish to make it live.' : ''); } },
        { re: /^editor\s+status$/i, help: 'editor status', desc: 'show draft, live version and listening state', run: (m, s) => 'Workflow lead01 "Lead intake"\nListening: ' + (s.listening ? 'yes (1 call)' : 'no') + '\nDraft: ' + N2_cfgStr(s.draft) + '\nLive:  ' + N2_cfgStr(s.live) },
        { re: /^curl\b.*$/i, help: 'curl -X POST <url> -H \'Content-Type: application/json\' -d \'{…}\'', desc: 'send an HTTP request', run: N2_curl }
      ],
      try: [N2_CURL_T, 'editor listen', 'n8n publish:workflow --id=lead01', N2_CURL_P, 'editor set respond respond-node', 'curl -i http://localhost:5678/webhook/lead', 'man curl'],
      view: s => {
        const live = s.live, cfg = live || s.draft;
        return {
          nodes: {
            cl: { x: 90, y: 110, label: 'curl', sub: s.calls + ' calls', kind: 'a' },
            wh: { x: 300, y: 110, label: 'Webhook', w: 140, sub: s.listening ? 'listening (test)' : live ? 'published' : 'not live', kind: 'd', state: s.listening ? 'active' : live ? 'ok' : 'off' },
            cr: { x: 510, y: 110, label: 'Create lead', w: 140, sub: 'id L-1042', kind: 'b', state: s.gotTest || s.gotProd ? 'ok' : undefined },
            rp: { x: 710, y: 110, label: 'Respond', w: 120, sub: '201 + leadId', kind: 'c', state: cfg.respond === 'respond-node' ? (s.gotId ? 'ok' : undefined) : 'off' },
            dr: { x: 300, y: 215, shape: 'pill', w: 200, label: 'Draft', sub: N2_cfgStr(s.draft).slice(0, 28), kind: 'n' },
            lv: { x: 560, y: 215, shape: 'pill', w: 200, label: live ? 'Live' : 'Not published', sub: N2_cfgStr(live).slice(0, 28), kind: live ? 'c' : 'n', state: live ? 'ok' : 'off' }
          },
          edges: [['cl', 'wh'], ['wh', 'cr'], ['cr', 'rp'], ['dr', 'lv', { dash: true, tone: live && (live.respond !== s.draft.respond || live.auth !== s.draft.auth) ? 'warn' : undefined }]]
        };
      },
      goals: [
        { text: 'Send a test event the editor can see (listen, then call the test URL)', check: s => s.gotTest, solve: ['editor listen', N2_CURL_T] },
        { text: 'Publish, then call the production URL', check: s => s.gotProd, solve: ['n8n publish:workflow --id=lead01', N2_CURL_P] },
        { text: 'Make the live webhook answer `201` with the new `leadId` (Respond to Webhook node)', check: s => s.gotId, solve: ['editor set respond respond-node', 'editor publish', N2_CURL_P] }
      ],
      hints: ['A test call needs `editor listen` first, and only one call works per listen.', 'After `n8n publish:workflow --id=lead01` (or `editor publish`), use `/webhook/lead`, not `/webhook-test/lead`.', 'Run `editor set respond respond-node`, then publish again: edits only change the draft.'],
      done: 'Try `editor set auth header`, publish, and call without `-H \'X-Api-Key: s3cret\'`: n8n answers 403 before your workflow even starts.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** giving a partner the test URL; a public webhook with no auth; doing 30 seconds of work before answering, so the caller times out and **retries**, and you create the lead twice.\n\n**Best practice:** production URL plus Header Auth (or a signature check). Answer fast, then work. Assume every event can arrive twice, so store the sender\'s event id and skip repeats. That makes the workflow [[idempotency|idempotent]].',
      code: '# What a partner should call:\ncurl -X POST https://auto.acme.io/webhook/lead \\\n  -H "X-Api-Key: $N8N_WEBHOOK_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"eventId":"evt_81f","email":"ada@acme.io"}\'\n\n# In the workflow: Remove Duplicates (or a DB lookup) on {{ $json.body.eventId }}', lang: 'bash' },
    { t: 'quiz', kind: 'multi', q: 'Which statements about the Webhook node are true?',
      options: ['The test URL works for one call after you click Listen or Execute', 'Production calls show up live on the canvas', 'The production URL only works while the workflow is published', 'Posted JSON is found under `$json.body`'], answer: [0, 2, 3],
      why: 'Test URLs are one-shot and shown on the canvas. Production URLs need a published workflow, and their runs appear in the Executions list. The request body sits under `body`.',
      whyNot: { 1: 'Production runs are not drawn on the canvas. Open them from the Executions list, or use the test URL while building.' } },
    { t: 'recap', points: ['A [[webhook]] lets other apps start your workflow with an HTTP call.', '`/webhook-test/` is one call while listening; `/webhook/` needs Publish.', 'Choose when to reply. Use Respond to Webhook for custom status and body.', 'Add auth, answer fast, and dedupe by event id.'],
      cheat: [['POST /webhook-test/<path>', 'test call, editor listening'], ['POST /webhook/<path>', 'production call, workflow published'], ['N8N_WEBHOOK_URL=https://…/', 'public base URL behind a proxy'], ['n8n publish:workflow --id=<ID>', 'publish from the CLI'], ['{{ $json.body.email }}', 'read the posted JSON']] }
  ]
};

/* ---------- Lesson 5: IF, Switch and Merge ---------- */
const N2_LEADS = [{ name: 'Ada', email: 'ada@acme.io', score: 92 }, { name: 'Grace', email: 'grace@navy.mil', score: 81 }, { name: 'Linus', email: 'linus@kernel.org', score: 64 }, { name: 'Alan', email: 'alan@bletchley.uk', score: 55 }, { name: 'Ken', email: 'ken@bell.com', score: 40 }, { name: 'Barbara', email: 'barbara@mit.edu', score: 12 }];
const N2_CRM = { 'ada@acme.io': 'Sam', 'linus@kernel.org': 'Priya', 'ken@bell.com': 'Sam' };
function N2_route(v) {
  const hot = N2_LEADS.filter(l => l.score >= v.min), cold = N2_LEADS.filter(l => l.score < v.min);
  const m = v.merge, inCrm = l => N2_CRM[l.email] !== undefined;
  const out = m === 'Keep Matches' ? N2_LEADS.filter(inCrm).map(l => Object.assign({ owner: N2_CRM[l.email] }, l))
    : m === 'Keep Non-Matches' ? N2_LEADS.filter(l => !inCrm(l))
      : N2_LEADS.map(l => inCrm(l) ? Object.assign({ owner: N2_CRM[l.email] }, l) : l);
  return { hot, cold, out };
}

const N2_branch = {
  id: 'branching', title: 'IF, Switch and Merge', mins: 7, needs: 'items',
  goal: 'route items down different paths and join data from two sources without losing any.',
  cards: [
    { t: 'read', h: 'Hot leads to sales, cold ones to the newsletter',
      body: 'A lead with a score of 90 should ping sales on Slack. A lead with 20 should only join the newsletter. One straight line of nodes cannot do both.\n\nThe [[IF node]] has two outputs, true and false. Each [[item]] goes down one of them. The [[Switch node]] does the same with many outputs, one per rule. The Filter node just drops items that fail.\n\nThe [[Merge node]] does the reverse: it joins two streams of items, for example your leads and their CRM records.',
      points: ['IF: yes or no', 'Switch: one of many routes (by plan, country, ticket type…)', 'Filter: keep or drop', 'Merge: join two inputs'] },
    { t: 'viz', h: 'Joining leads with the CRM', body: 'Input 1: 4 leads. Input 2: the 2 CRM records that matched by email.',
      nodes: {
        leads: { x: 100, y: 90, label: 'Leads', sub: '4 items', kind: 'a' },
        crm: { x: 100, y: 270, shape: 'db', w: 120, label: 'CRM', sub: '2 matches', kind: 'c' },
        merge: { x: 380, y: 180, label: 'Merge', w: 150, sub: 'match on email', kind: 'b' },
        out: { x: 650, y: 180, label: 'Output', w: 160, sub: '?', kind: 'n' }
      },
      edges: [['leads', 'merge', 'input 1'], ['crm', 'merge', 'input 2'], ['merge', 'out']],
      steps: [
        { cap: 'Merge mode **Combine → Matching Fields**: `email` in input 1 equals `email` in input 2.', do: [['set', 'merge', { state: 'active' }], ['var', 'mode', 'match email']] },
        { cap: 'Both inputs arrive: 4 leads and 2 CRM records. Two leads have a match: Ada and Linus.', do: [['send', 'leads', 'merge', '4 items'], ['send', 'crm', 'merge', '2 items']] },
        { cap: 'Output type **Keep Matches**. Only matched pairs leave, each lead joined with its CRM fields.', do: [['var', 'output', 'Keep Matches']] },
        { cap: '2 items. Grace and Alan were dropped, without any error. They are new leads, the ones sales wants most.', do: [['set', 'out', { sub: '2 items (Ada, Linus)', state: 'warn' }], ['send', 'merge', 'out', '2 items']] },
        { cap: 'Switch to **Enrich Input 1**: every lead is kept, and matches gain the CRM fields such as `owner`.', do: [['var', 'output', 'Enrich Input 1'], ['set', 'out', { sub: '4 items, 2 enriched', state: 'ok' }], ['send', 'merge', 'out', '4 items']] },
        { cap: '**Keep Non-Matches** (from input 1) gives exactly the new leads: Grace and Alan. Pick the output type on purpose.', do: [['var', 'output', 'Keep Non-Matches'], ['set', 'out', { sub: '2 items (Grace, Alan)' }]] }
      ],
      predict: { at: 3, q: 'Keep Matches, with 4 leads in and 2 CRM matches. How many items come out?', options: ['2, only the matched pairs', '4, every lead', '6, all items from both inputs', '0, because two leads failed'], answer: 0, why: 'Keep Matches outputs only items that found a partner. Unmatched leads vanish quietly. Use Enrich Input 1 to keep them, or Keep Non-Matches to find them.' } },
    { t: 'quiz', q: 'Support tickets must go to one of four teams by `category`: billing, bug, feature or other. Which node fits best?',
      options: ['A Switch node with one rule per category', 'Three IF nodes chained together', 'A Filter node', 'A Merge node'], answer: 0,
      why: 'Switch routes each item to one of many outputs. It is one node, easy to read, with a fallback output for "other".',
      whyNot: { 1: 'Chained IFs work but are hard to read and easy to get wrong. Switch exists for this.', 2: 'Filter only keeps or drops. It cannot send items to four places.', 3: 'Merge joins streams. It does not split them.' } },
    { t: 'cmds', list: ['IF', 'Switch', 'Merge', 'Filter'] },
    { t: 'play', kind: 'controls', h: 'Try it: route and join six leads',
      body: 'Six form leads. The IF sends hot ones to Slack. The Merge joins **all** leads (input 1) with CRM records (input 2) by email.',
      size: [800, 330],
      init: () => ({ v: { min: 50, merge: 'Keep Matches' } }),
      controls: [
        { id: 'min', type: 'range', label: 'IF: score ≥', min: 0, max: 100, step: 5, value: 50 },
        { id: 'merge', type: 'select', label: 'Merge output type', options: ['Keep Matches', 'Keep Non-Matches', 'Keep Everything', 'Enrich Input 1'] }
      ],
      readout: s => { const r = N2_route(s.v); return [['Slack (true)', r.hot.map(l => l.name).join(', ') || '—'], ['Newsletter (false)', r.cold.map(l => l.name).join(', ') || '—'], ['Merge output', r.out.length + ': ' + r.out.map(l => l.name + (l.owner ? ' (' + l.owner + ')' : '')).join(', ')]]; },
      view: s => {
        const r = N2_route(s.v);
        return {
          nodes: {
            form: { x: 90, y: 120, label: 'Form leads', w: 130, sub: '6 items', kind: 'a' },
            iff: { x: 300, y: 70, label: 'IF', w: 130, sub: 'score ≥ ' + s.v.min, kind: 'b' },
            slack: { x: 520, y: 30, label: 'Slack', w: 130, sub: r.hot.length + ' messages', kind: 'e', state: r.hot.length ? 'ok' : 'off' },
            news: { x: 520, y: 120, label: 'Newsletter', w: 130, sub: r.cold.length + ' added', kind: 'd', state: r.cold.length ? 'ok' : 'off' },
            crm: { x: 300, y: 270, shape: 'db', w: 130, label: 'CRM search', sub: '3 records', kind: 'c' },
            merge: { x: 520, y: 240, label: 'Merge', w: 130, sub: s.v.merge, kind: 'b' },
            out: { x: 715, y: 240, label: 'Output', w: 130, sub: r.out.length + ' items', kind: 'n', state: r.out.length === 6 ? 'ok' : 'warn' }
          },
          edges: [['form', 'iff'], ['iff', 'slack', 'true ' + r.hot.length], ['iff', 'news', 'false ' + r.cold.length], ['form', 'merge', { label: 'input 1', bend: -20 }], ['crm', 'merge', 'input 2'], ['merge', 'out']]
        };
      },
      goals: [
        { text: 'Send exactly 2 hot leads to Slack', check: s => N2_route(s.v).hot.length === 2, solve: [{ min: 70 }] },
        { text: 'Output only the leads that are NOT in the CRM yet (3 items)', check: s => s.v.merge === 'Keep Non-Matches', solve: [{ merge: 'Keep Non-Matches' }] },
        { text: 'Keep all 6 leads and add the CRM owner where known', check: s => s.v.merge === 'Enrich Input 1', solve: [{ merge: 'Enrich Input 1' }] }
      ],
      hints: ['Scores are 92, 81, 64, 55, 40 and 12.', 'New leads are the ones without a match. Try each output type and read the Merge output line.', 'You want every item from input 1, with extra fields when a match exists.'],
      done: 'Keep Everything also gives 6 here, because every CRM record matched. With an extra CRM record it would add a 7th item. Enrich Input 1 never does.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** the form sends `score: "85"` as a string, and the IF compares it with the number 70. n8n stops with **Wrong type: \'85\' is a string but was expecting a number**.\n\n**Best practice:** fix types where data enters: an Edit Fields node with `{{ Number($json.score) }}`. Or turn on the IF option **Convert types where required**. Give every branch an end, so no item disappears without a trace.',
      code: 'IF  conditions:\n  {{ $json.score }}   Number → is greater than or equal to   70\nOptions:\n  Convert types where required: on   # "85" → 85\n  Ignore case: on                     # for string rules', lang: 'n8n settings' },
    { t: 'quiz', kind: 'order', q: 'A lead comes in. Put this routing workflow in order.',
      items: ['Webhook receives the lead', 'Edit Fields makes `score` a number', 'IF splits on `score ≥ 70`', 'True branch posts to Slack, false branch adds to the newsletter', 'Merge joins both branches for one log entry'],
      why: 'Clean the data first, then decide, then act on each path. Merge last, when one step must see every item.' },
    { t: 'recap', points: ['IF has two outputs; Switch has many; Filter just drops.', 'Merge joins two inputs: append, match by field, by position, or SQL.', 'Keep Matches silently drops unmatched items. Enrich Input 1 keeps them all.', 'Make types right before comparing.'],
      cheat: [['IF', 'true / false outputs'], ['Switch → Rules', 'one output per rule, plus fallback'], ['Merge → Combine → Matching Fields', 'join by a shared key'], ['Merge → Append', 'stack both inputs into one list']] }
  ]
};

/* ---------- Lesson 6: loops, batches and rate limits ---------- */
const N2_ITEMS = 200, N2_LIMIT = 10;
function N2_sim(v) {
  const b = v.batch, w = v.wait, batches = Math.ceil(N2_ITEMS / b), period = 0.3 + w;
  const load = b * Math.max(1, 1 / period); // requests landing in one second
  let e429 = 0, failed = 0, extra = 0;
  for (let i = 0; i < batches; i++) {
    let left = Math.min(b, N2_ITEMS - i * b); const okShare = Math.min(1, N2_LIMIT / load);
    let ok = Math.min(left, Math.round(left * okShare)); let bad = left - ok; e429 += bad;
    let tries = 1; const max = v.retry ? 3 : 1;
    while (bad > 0 && tries < max) { tries++; extra += 1; ok = Math.min(bad, N2_LIMIT); bad -= ok; e429 += bad; }
    failed += bad;
  }
  const time = batches * period + extra - w;
  return { batches, load: Math.round(load * 10) / 10, e429, failed, time: Math.round(time * 10) / 10 };
}

const N2_loops = {
  id: 'loops', title: 'Loops, batches and rate limits', mins: 8, needs: 'branching',
  goal: 'send hundreds of items to an API without hitting its rate limit.',
  cards: [
    { t: 'read', h: '500 contacts, and the API says "429"',
      body: 'You sync 500 contacts to a CRM. The CRM allows 10 requests per second. Halfway through, it starts answering **429 Too Many Requests** and contacts go missing.\n\nn8n already loops for you: a node runs once per [[item]]. The HTTP Request node sends those requests as fast as it can. Fast is the problem when there is a [[rate limit]].\n\nYou have three tools: the HTTP node\'s **Batching** option, the [[Loop Over Items]] node with a [[Wait node]], and [[Retry On Fail]].',
      points: ['Batching option: N items per batch, X ms between batches', 'Loop Over Items + Wait: full control, any node inside the loop', 'Retry On Fail: rescue the odd 429 or timeout'] },
    { t: 'viz', h: 'How Loop Over Items works', body: '200 contacts, batch size 10, a 1 s Wait inside the loop.',
      nodes: {
        src: { x: 90, y: 110, label: 'Get contacts', w: 140, sub: '200 items', kind: 'a' },
        loop: { x: 300, y: 110, label: 'Loop Over Items', w: 160, sub: 'batch size 10', kind: 'b' },
        http: { x: 530, y: 60, label: 'HTTP Request', w: 140, sub: 'POST /contacts', kind: 'c' },
        wait: { x: 530, y: 180, label: 'Wait', w: 140, sub: '1 second', kind: 'd' },
        done: { x: 300, y: 300, label: 'Send report', w: 140, sub: 'after the loop', kind: 'e', state: 'off' },
        api: { x: 720, y: 60, shape: 'circle', w: 70, label: 'CRM', kind: 'n' }
      },
      edges: [['src', 'loop'], ['loop', 'http', 'loop'], ['http', 'api'], ['http', 'wait'], ['wait', 'loop', { bend: 30 }], ['loop', 'done', 'done']],
      steps: [
        { cap: '200 items reach Loop Over Items. It holds them and hands out the first batch of 10 on its **loop** output.', do: [['send', 'src', 'loop', '200 items'], ['set', 'loop', { state: 'active' }], ['var', 'sent', '0 / 200']] },
        { cap: 'HTTP Request runs for those 10 items: 10 calls, within the limit of 10 per second.', do: [['send', 'loop', 'http', '10 items'], ['send', 'http', 'api', '10 calls'], ['set', 'http', { state: 'ok' }], ['var', 'sent', '10 / 200']] },
        { cap: 'Wait pauses 1 second, then sends the items back into Loop Over Items. The arrow back is what makes it a loop.', do: [['send', 'http', 'wait'], ['send', 'wait', 'loop', 'next'], ['set', 'wait', { state: 'ok' }]] },
        { cap: 'This repeats 20 times. Each round hands out the next 10 items.', do: [['var', 'sent', '200 / 200'], ['var', 'rounds', 20]] },
        { cap: 'When no items are left, the **done** output fires **once**, with all 200 processed items.', do: [['send', 'loop', 'done', '200 items'], ['set', 'done', { state: 'ok', sub: 'runs once' }], ['set', 'loop', { state: 'ok' }]] }
      ],
      predict: { at: 4, q: 'The loop has finished all 20 rounds. How many times does "Send report" on the done output run?', options: ['Once, with all 200 items', '20 times, once per batch', '200 times, once per item', 'Never, the loop output ate the items'], answer: 0, why: 'The done output fires a single time, after the last batch, carrying every item that went through the loop. Put "after the loop" work there.' } },
    { t: 'quiz', q: 'The CRM allows 10 requests per second. You use batch size 50 and wait 5 seconds. The average is 10 per second. Why do you still get 429s?',
      options: ['Each batch sends 50 requests at once, a burst over the limit', 'Wait nodes do not work inside loops', 'The average is really 50 per second', '429 means the CRM is down, not a rate problem'], answer: 0,
      why: 'Limits apply to every window, not to your average. 50 calls land inside one second, so 40 get 429. Smaller batches fix it.',
      whyNot: { 1: 'Wait works fine in loops. The problem is the size of each burst.', 2: '50 per 5 seconds does average 10 per second. The burst is the issue.', 3: '429 is Too Many Requests. The server is up and is telling you to slow down.' } },
    { t: 'cmds', list: ['Loop Over Items', 'Wait', 'HTTP Request', 'Retry On Fail'] },
    { t: 'play', kind: 'controls', h: 'Try it: beat the rate limit',
      body: 'Send **200 contacts** to a CRM limited to **10 requests per second**. Each batch takes about 0.3 s. Tune the loop, then press Run.',
      size: [800, 300],
      init: () => ({ v: { batch: 50, wait: 0, retry: false }, res: null, runs: 0 }),
      controls: [
        { id: 'batch', type: 'range', label: 'Batch size', min: 1, max: 100, value: 50 },
        { id: 'wait', type: 'range', label: 'Wait between batches', min: 0, max: 10, step: 0.5, value: 0, unit: ' s' },
        { id: 'retry', type: 'toggle', label: 'Retry On Fail (3 tries, 1 s)' },
        { id: 'run', type: 'button', label: 'Run workflow', run(s, io) { s.res = N2_sim(s.v); s.runs++; io.send('loop', 'http', s.v.batch + ' items'); io.send('http', 'api', s.res.e429 ? '429!' : '200', s.res.e429 ? 'bad' : 'ok'); } }
      ],
      update(s) { s.res = null; },
      readout: s => { const p = N2_sim(s.v); return [['Requests in one second', p.load + ' (limit 10)'], ['429 responses', s.res ? s.res.e429 : 'press Run'], ['Items lost', s.res ? s.res.failed : '–'], ['Total time', s.res ? s.res.time + ' s' : '~' + p.time + ' s']]; },
      view: s => {
        const r = s.res;
        return {
          nodes: {
            src: { x: 90, y: 90, label: 'Get contacts', w: 140, sub: '200 items', kind: 'a' },
            loop: { x: 300, y: 90, label: 'Loop Over Items', w: 160, sub: 'batch ' + s.v.batch, kind: 'b' },
            http: { x: 520, y: 90, label: 'HTTP Request', w: 140, sub: s.v.retry ? 'retry 3×' : 'no retry', kind: 'c', state: r ? (r.failed ? 'bad' : r.e429 ? 'warn' : 'ok') : undefined },
            api: { x: 720, y: 90, shape: 'circle', w: 80, label: 'CRM', sub: '10/s', kind: 'n', state: r ? (r.e429 ? 'warn' : 'ok') : undefined },
            wait: { x: 520, y: 220, label: 'Wait', w: 140, sub: s.v.wait + ' s', kind: 'd', state: s.v.wait ? undefined : 'off' },
            done: { x: 300, y: 220, label: 'Report', w: 140, sub: r ? (N2_ITEMS - r.failed) + ' synced' : 'waiting', kind: 'e', state: r ? (r.failed ? 'bad' : 'ok') : 'off' }
          },
          edges: [['src', 'loop'], ['loop', 'http', 'loop'], ['http', 'api'], ['http', 'wait'], ['wait', 'loop', { bend: 30 }], ['loop', 'done', 'done']]
        };
      },
      goals: [
        { text: 'Sync all 200 contacts with zero 429 responses', check: s => !!s.res && s.res.e429 === 0 && s.res.failed === 0, solve: [{ batch: 10, wait: 1 }, 'run'] },
        { text: 'Still zero 429s, and finish in under 30 seconds', check: s => !!s.res && s.res.e429 === 0 && s.res.time < 30, solve: [{ batch: 10, wait: 1 }, 'run'] },
        { text: 'With batch size 25 or more, turn on Retry On Fail so no contact is lost', check: s => !!s.res && s.v.batch >= 25 && s.v.retry && s.res.failed === 0, solve: [{ batch: 25, wait: 1, retry: true }, 'run'] }
      ],
      hints: ['A burst is the batch size, when batches are at least 1 s apart. Keep it at 10 or less.', 'Batch 10 with a 1 s wait gives 20 rounds of 1.3 s.', 'Retries wait 1 s, so 10 more requests fit each try. Three tries can rescue up to 30 per batch.'],
      done: 'Retry On Fail is a safety net, not a plan: each retry costs time and 429s. Size the batch to the limit first.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** building a loop by hand for something n8n already loops over, or a loop with no Wait at all.\n\n**Best practice:** for a single HTTP call per item, use the HTTP Request node\'s own **Batching** option. Use Loop Over Items when several nodes must run per batch. For APIs that return pages, use the node\'s **Pagination** option instead of a loop.',
      code: 'HTTP Request → Options\n  Batching:  Items per Batch = 10,  Batch Interval (ms) = 1000\n  Pagination:\n    Mode: Response Contains Next URL\n    Next URL: {{ $response.body.next }}\n    Pagination Complete When: Other\n    Complete Expression: {{ !$response.body.next }}\nSettings\n  Retry On Fail: on · Max Tries 3 · Wait Between Tries 1000 ms', lang: 'n8n settings' },
    { t: 'quiz', kind: 'fill', q: 'Loop Over Items had an older name, which you still see in old tutorials and workflow JSON. Complete it: "Split in ____"',
      answer: ['batches'], placeholder: 'word', why: 'The node used to be called **Split in Batches** (`n8n-nodes-base.splitInBatches`). Same job: hand out items a batch at a time.' },
    { t: 'recap', points: ['Nodes already loop over items; that speed can break a [[rate limit]].', 'Keep each burst at or under the limit. Wait between batches.', 'Loop Over Items: work on the loop output, after-work on done.', 'Retry On Fail rescues the odd 429. Pagination handles paged APIs.'],
      cheat: [['HTTP → Options → Batching', 'N items per batch, X ms apart'], ['Loop Over Items', 'loop output per batch, done output once'], ['Wait → After Time Interval', 'pause inside the loop'], ['{{ $response.body.next }}', 'pagination: next page URL']] }
  ]
};

/* ---------- Lesson 7: the Code node ---------- */
const N2_RAW = [{ name: ' ada LOVELACE ', email: 'ADA@acme.io ' }, { name: 'Grace Hopper', email: 'grace@navy.mil' }, { name: 'ada lovelace', email: 'ada@ACME.io' }, { name: 'Linus', email: 'linus@kernel.org' }, { name: 'Grace H.', email: ' Grace@Navy.mil' }];
const N2_title = s => s.trim().toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
const N2_CLEAN = () => N2_RAW.map(r => ({ json: { name: N2_title(r.name), email: r.email.trim().toLowerCase() } }));
const N2_unwrap = r => r && typeof r === 'object' && r.json && typeof r.json === 'object' ? r.json : r;
function N2_call(s, fn, arg) { if (!s.api || typeof s.api[fn] !== 'function') return { err: 'not defined' }; try { return { v: s.api[fn](arg) }; } catch (e) { return { err: e.name + ': ' + e.message }; } }
function N2_normOk(s) {
  const a = N2_call(s, 'normalize', { name: ' ada LOVELACE ', email: 'ADA@acme.io ' }), b = N2_call(s, 'normalize', { name: 'grace hopper', email: ' Grace@Navy.mil' });
  const x = N2_unwrap(a.v), y = N2_unwrap(b.v);
  return !!x && !!y && x.name === 'Ada Lovelace' && x.email === 'ada@acme.io' && y.name === 'Grace Hopper' && y.email === 'grace@navy.mil';
}
function N2_dedupeOk(s) {
  const r = N2_call(s, 'dedupe', N2_CLEAN()); if (!Array.isArray(r.v)) return false;
  const js = r.v.map(N2_unwrap); return js.length === 3 && new Set(js.map(j => j && j.email)).size === 3 && js[0] && js[0].name === 'Ada Lovelace' && js[1] && js[1].name === 'Grace Hopper';
}
function N2_domainOk(s) {
  const r = N2_call(s, 'byDomain', N2_CLEAN()); if (!Array.isArray(r.v) || r.v.length !== 1) return false;
  const j = N2_unwrap(r.v[0]); return !!j && j['acme.io'] === 2 && j['navy.mil'] === 2 && j['kernel.org'] === 1 && Object.keys(j).length === 3;
}
const N2_STARTER = [
  '// Five leads from a form. Two people signed up twice.',
  'const leads = [',
  '  { name: " ada LOVELACE ", email: "ADA@acme.io " }, { name: "Grace Hopper", email: "grace@navy.mil" },',
  '  { name: "ada lovelace", email: "ada@ACME.io" }, { name: "Linus", email: "linus@kernel.org" },',
  '  { name: "Grace H.", email: " Grace@Navy.mil" } ];',
  '',
  '// Mode "Run Once for Each Item": n8n calls this once per item, with that item\'s json.',
  'function normalize(json) {',
  '  return json;',
  '}',
  '',
  '// Mode "Run Once for All Items": gets every (already clean) item.',
  'function dedupe(items) {',
  '  return items;',
  '}',
  '',
  '// All Items again: one summary item, { "acme.io": 2, … }',
  'function byDomain(items) {',
  '  return [{ json: {} }];',
  '}',
  '',
  'const clean = leads.map(l => ({ json: normalize(l) }));',
  'console.log(JSON.stringify(clean.map(i => i.json)));',
  'console.log(dedupe(clean).length + " unique");'
].join('\n');
const N2_C1 = N2_STARTER.replace('function normalize(json) {\n  return json;\n}', 'function normalize(json) {\n  const name = json.name.trim().toLowerCase().replace(/(^|\\s)\\S/g, c => c.toUpperCase());\n  return { ...json, name, email: json.email.trim().toLowerCase() };\n}');
const N2_C2 = N2_C1.replace('function dedupe(items) {\n  return items;\n}', 'function dedupe(items) {\n  const seen = new Set();\n  return items.filter(i => !seen.has(i.json.email) && seen.add(i.json.email));\n}');
const N2_C3 = N2_C2.replace('function byDomain(items) {\n  return [{ json: {} }];\n}', 'function byDomain(items) {\n  const counts = {};\n  for (const i of items) {\n    const d = i.json.email.split("@")[1];\n    counts[d] = (counts[d] || 0) + 1;\n  }\n  return [{ json: counts }];\n}');

const N2_code = {
  id: 'code-node', title: 'The Code node, done right', mins: 8, needs: ['items', 'expressions'],
  goal: 'pick the right Code node mode and write transforms that clean, dedupe and summarise items.',
  cards: [
    { t: 'read', h: 'When no node does quite what you need',
      body: 'The leads list has messy names, odd capitals in emails and people who signed up twice. You could chain five nodes. Or you write ten lines in the [[Code node]].\n\nIt has two modes. **Run Once for All Items** gets every item as `$input.all()` and returns a list. **Run Once for Each Item** runs your code per item, with `$input.item` (or `$json`), and returns one item.\n\nIn n8n 2.x your code runs in a separate, locked-down [[task runner]], not inside n8n itself.',
      code: '// Run Once for All Items\nconst out = [];\nfor (const item of $input.all()) {\n  out.push({ json: { email: item.json.email.trim().toLowerCase() } });\n}\nreturn out;\n\n// Run Once for Each Item\nconst j = $input.item.json;\nreturn { json: { ...j, email: j.email.trim().toLowerCase() } };', lang: 'JavaScript' },
    { t: 'viz', h: 'Two modes, same three items', body: 'Watch how often your code runs in each mode.',
      nodes: {
        inp: { x: 100, y: 130, label: 'Input', sub: '3 items', kind: 'a' },
        code: { x: 390, y: 130, label: 'Code', w: 170, sub: 'All Items', kind: 'b' },
        out: { x: 690, y: 130, label: 'Output', sub: '?', kind: 'n' }
      },
      edges: [['inp', 'code'], ['code', 'out']],
      steps: [
        { cap: '**Run Once for All Items.** Your code runs once. `$input.all()` is the list of 3 items.', do: [['send', 'inp', 'code', '3 items'], ['set', 'code', { state: 'active' }], ['var', 'runs', 1]] },
        { cap: 'You return any number of items. Return 1 summary item, and 1 item leaves the node.', do: [['send', 'code', 'out', '1 item'], ['set', 'out', { sub: '1 item' }]] },
        { cap: 'Switch to **Run Once for Each Item**. Your code now sees one item at a time as `$input.item`.', do: [['set', 'code', { sub: 'Each Item' }], ['var', 'runs', null], ['set', 'out', { sub: '?' }]] },
        { cap: 'Three items in means three runs. Each returns exactly one item, so 3 items leave.', do: [['send', 'inp', 'code', 'item 0'], ['send', 'inp', 'code', 'item 1'], ['send', 'inp', 'code', 'item 2'], ['var', 'runs', 3], ['set', 'out', { sub: '3 items' }]] },
        { cap: 'The code runs in a [[task runner]] sandbox. Since n8n 2.0 it cannot read `$env` or the file system by default.', do: [['add', 'tr', { x: 390, y: 300, w: 220, label: 'Task runner', sub: 'no $env, no fs', kind: 'n', state: 'ok' }], ['link', 'code', 'tr', { dash: true }]] }
      ],
      predict: { at: 3, q: 'Mode **Run Once for Each Item**, 3 items in. How many times does your code run?', options: ['3 times, once per item', 'Once, with all 3 items', '3 times, but only the last output is kept', 'It depends on what you return'], answer: 0, why: 'Each Item mode is a per-item function: one run per item, one item back from each run. All Items mode runs once and you shape the whole list.' } },
    { t: 'quiz', q: 'You need to remove duplicate emails across all leads. Which mode do you pick?',
      options: ['Run Once for All Items', 'Run Once for Each Item', 'Either one, they see the same data', 'Neither, Code cannot compare items'], answer: 0,
      why: 'Finding duplicates means comparing items with each other. Only All Items mode sees the whole list at once.',
      whyNot: { 1: 'Each Item mode sees one item per run, so it cannot tell whether another item has the same email.', 2: 'They see different data: the whole list versus one item.', 3: 'Plain JavaScript compares items easily in All Items mode.' } },
    { t: 'cmds', list: ['Code', '$input', 'Remove Duplicates', 'NODE_FUNCTION_ALLOW_EXTERNAL', 'N8N_BLOCK_ENV_ACCESS_IN_NODE', 'N8N_RUNNERS_TASK_TIMEOUT'] },
    { t: 'play', kind: 'code', h: 'Try it: clean, dedupe and count leads',
      body: 'Write the three functions. `normalize` is per item; `dedupe` and `byDomain` get every item. Press Run after each change.',
      size: [800, 300],
      starter: N2_STARTER,
      expose: ['normalize', 'dedupe', 'byDomain'],
      view: s => {
        const n = N2_normOk(s), d = N2_dedupeOk(s), c = N2_domainOk(s), has = f => !!(s.api && typeof s.api[f] === 'function');
        const st = (ok, f) => ok ? 'ok' : has(f) && s.code ? 'warn' : undefined;
        return {
          nodes: {
            form: { x: 95, y: 150, label: 'Form', sub: '5 messy leads', w: 140, kind: 'a' },
            norm: { x: 300, y: 70, label: 'normalize()', w: 150, sub: n ? 'clean names, emails' : 'Each Item mode', kind: 'b', state: st(n, 'normalize') },
            dup: { x: 520, y: 70, label: 'dedupe()', w: 150, sub: d ? '3 unique' : 'All Items mode', kind: 'b', state: st(d, 'dedupe') },
            dom: { x: 520, y: 230, label: 'byDomain()', w: 150, sub: c ? '1 summary item' : 'All Items mode', kind: 'b', state: st(c, 'byDomain') },
            crm: { x: 720, y: 70, shape: 'db', w: 110, label: 'CRM', sub: d ? '3 rows' : '–', kind: 'c', state: d ? 'ok' : 'off' }
          },
          edges: [['form', 'norm'], ['norm', 'dup'], ['dup', 'crm'], ['norm', 'dom']],
          vars: { 'Code error': s.err ? s.err.slice(0, 40) : null }
        };
      },
      goals: [
        { text: '`normalize`: trim, title-case the name and lowercase the email', check: N2_normOk, solve: [N2_C1] },
        { text: '`dedupe`: keep the first lead per email, so 3 items remain', check: N2_dedupeOk, solve: [N2_C2] },
        { text: '`byDomain`: return 1 item counting leads per email domain', check: N2_domainOk, solve: [N2_C3] }
      ],
      hints: ['`json.email.trim().toLowerCase()`. For names, lowercase first, then capitalise each word.', 'Keep a `Set` of emails you have seen and `filter` items whose email is new.', 'Split each email on `"@"`, count into an object, and return `[{ json: counts }]`.'],
      done: 'In a real workflow, the Remove Duplicates and Summarize nodes do goals 2 and 3 with no code. The Code node shines for the odd job in between.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** a Code node that calls APIs with `fetch` (no credentials, no retries, no batching); reading secrets with `$env.API_KEY` (blocked by default since 2.0); one giant Code node nobody else can read.\n\n**Best practice:** use built-in nodes for I/O and Code only for reshaping data. Keep secrets in [[credential|credentials]]. Small, named Code nodes ("Normalize leads") make executions easy to debug.',
      points: ['`$input.all()`, `$input.first()`, `$input.item`', '`$(\'Node\').all()` to read another node', 'Return `[{ json }]` (All Items) or `{ json }` (Each Item)', 'Python works too, run by a native Python task runner'] },
    { t: 'quiz', kind: 'multi', q: 'Which are true for the Code node in n8n 2.x and 3.x?',
      options: ['It runs in a task runner, separate from the main n8n process', '`$env` is blocked by default', 'In All Items mode it returns a list of items', 'It can `require` any npm package out of the box'], answer: [0, 1, 2],
      why: 'Task runners are on by default since 2.0, and environment access from Code is blocked unless the admin allows it. All Items mode returns a list.',
      whyNot: { 3: 'Only built-in modules and packages the admin allows with `NODE_FUNCTION_ALLOW_EXTERNAL` can be required.' } },
    { t: 'recap', points: ['All Items mode: once, with `$input.all()`, return a list.', 'Each Item mode: once per item, with `$input.item`, return one item.', 'Code runs in a sandboxed [[task runner]]; no `$env` by default in 2.x.', 'Prefer built-in nodes; use Code to reshape, not to call APIs.'],
      cheat: [['$input.all()', 'every input item (All Items mode)'], ['$input.item.json', 'the current item (Each Item mode)'], ['return [{ json: {…} }]', 'All Items return shape'], ['NODE_FUNCTION_ALLOW_EXTERNAL=lodash', 'let Code require an npm package']] }
  ]
};

const N2 = { title: 'Triggers, logic and loops', desc: 'Stage 2. Start workflows from webhooks, branch and merge items, respect rate limits, and write Code nodes.', lessons: [N2_webhooks, N2_branch, N2_loops, N2_code] };
