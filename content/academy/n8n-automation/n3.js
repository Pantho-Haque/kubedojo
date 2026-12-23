// Module 3: production. Errors, sub-workflows, self-hosting and queue mode. Every top-level name starts with N3_.

/* ---------- Lesson 8: errors ---------- */
// 10 invoices: #3 and #8 time out once (503), #6 always fails (400: bad VAT number).
function N3_errSim(v) {
  const r = { recovered: v.retry ? 2 : 0, ok: 0, toErr: 0, badRows: 0, alert: false, status: 'success', stopAt: null };
  for (let i = 1; i <= 10; i++) {
    const fails = i === 6 || ((i === 3 || i === 8) && !v.retry);
    if (!fails) { r.ok++; continue; }
    if (v.onError === 'Stop Workflow') { r.status = 'error'; r.stopAt = i; r.ok = 0; break; }
    if (v.onError === 'Continue') { r.badRows++; r.ok++; } else r.toErr++;
  }
  r.alert = r.status === 'error' && v.errWf;
  return r;
}
const N3_ERR_OPTS = ['Stop Workflow', 'Continue', 'Continue (using error output)'];

const N3_errors = {
  id: 'errors', title: 'When things fail', mins: 8, needs: 'loops',
  goal: 'make flaky steps retry, send bad items aside, and get alerted when a workflow fails.',
  cards: [
    { t: 'read', h: 'It failed at 3 a.m. and nobody knew',
      body: 'Your invoice sync ran every night for a month. Then the accounting API had a bad night, the workflow stopped at invoice 3, and nobody noticed for a week.\n\nn8n gives you three layers. Per node: [[Retry On Fail]] for blips, and **On Error** to decide what a failure does. Per workflow: an [[error workflow]] that runs whenever an execution fails.\n\nUse all three: retry what is temporary, set aside what is bad, and get told about everything else.',
      points: ['Retry On Fail: Max Tries (3), Wait Between Tries (1,000 ms)', 'On Error: Stop Workflow · Continue · Continue (using error output)', 'Workflow Settings → Error workflow: runs on any failed execution'] },
    { t: 'viz', h: 'One bad item, three outcomes', body: '5 items reach "Create invoice". Item 4 has an invalid VAT number.',
      nodes: {
        src: { x: 90, y: 120, label: 'Invoices', sub: '5 items', kind: 'a' },
        api: { x: 330, y: 120, label: 'Create invoice', w: 160, sub: 'On Error: ?', kind: 'c' },
        next: { x: 600, y: 60, label: 'Mark as sent', w: 150, sub: '', kind: 'b', state: 'off' },
        errp: { x: 600, y: 200, label: 'Log for review', w: 150, sub: 'error output', kind: 'd', state: 'off' },
        alert: { x: 330, y: 300, label: 'Error workflow', w: 160, sub: 'Slack alert', kind: 'e', state: 'off' }
      },
      edges: [['src', 'api'], ['api', 'next', 'success']],
      steps: [
        { cap: '**Stop Workflow** (the default). Item 4 fails with `400 Bad Request`, so the whole node fails and the execution ends as **Error**.', do: [['send', 'src', 'api', '5 items'], ['set', 'api', { state: 'bad', sub: 'On Error: Stop' }], ['var', 'execution', 'Error']] },
        { cap: 'Because the execution failed, the workflow\'s [[error workflow]] starts and posts the error to Slack.', do: [['set', 'alert', { state: 'ok', sub: 'alert sent' }], ['link', 'api', 'alert', { dash: true, tone: 'bad' }]] },
        { cap: 'Now **Continue (using error output)**. The node gains a second output just for failed items.', do: [['set', 'api', { state: undefined, sub: 'error output on' }], ['set', 'alert', { state: 'off', sub: 'Slack alert' }], ['unlink', 'api', 'alert'], ['link', 'api', 'errp', { label: 'error', tone: 'bad' }], ['var', 'execution', null]] },
        { cap: 'Run again: 4 items go to "Mark as sent", item 4 goes to "Log for review". The execution ends as Success.', do: [['send', 'api', 'next', '4 items'], ['send', 'api', 'errp', '1 item', 'bad'], ['set', 'next', { state: 'ok', sub: '4 items' }], ['set', 'errp', { state: 'ok', sub: '1 item' }], ['var', 'execution', 'Success']] },
        { cap: 'And the error workflow? It did **not** run. You handled the failure, so to n8n there was no failure to report.', do: [['set', 'alert', { state: 'off', sub: 'did not run' }], ['focus', 'alert']] }
      ],
      predict: { at: 4, q: 'With the error output handling item 4, does the error workflow send a Slack alert?', options: ['No: the execution succeeded, so it never starts', 'Yes: any failed item triggers it', 'Yes, but only after 3 retries', 'Only if item 4 is the last item'], answer: 0, why: 'The error workflow only starts when an execution ends in Error. Continue and error outputs turn failures into normal data, so you must alert from that branch yourself if you care.' } },
    { t: 'quiz', q: 'A node calls an API that sometimes times out but works on the second try. What is the right first fix?',
      options: ['Turn on Retry On Fail on that node', 'Set On Error to Continue', 'Add an error workflow', 'Wrap the call in a Code node with try/catch'], answer: 0,
      why: 'Timeouts are temporary, so trying again fixes them. Retry On Fail does that with no extra nodes.',
      whyNot: { 1: 'Continue would skip the item instead of trying again, so the data is lost.', 2: 'An error workflow tells you about failures; it does not prevent them.', 3: 'That reinvents Retry On Fail with more code and no settings in the UI.' } },
    { t: 'cmds', list: ['On Error', 'Error Trigger', 'Stop and Error', 'EXECUTIONS_DATA_SAVE_ON_ERROR', 'Retry On Fail'] },
    { t: 'play', kind: 'controls', h: 'Try it: make the invoice sync robust',
      body: 'Ten invoices. **#3 and #8 time out once** (503). **#6 always fails** (400, invalid VAT number). Change settings, then Run.',
      size: [800, 320],
      init: () => ({ v: { retry: false, onError: 'Stop Workflow', errWf: false }, res: null }),
      controls: [
        { id: 'retry', type: 'toggle', label: 'Retry On Fail' },
        { id: 'onError', type: 'select', label: 'On Error', options: N3_ERR_OPTS },
        { id: 'errWf', type: 'toggle', label: 'Error workflow: Slack alert' },
        { id: 'run', type: 'button', label: 'Run workflow', run(s, io) { s.res = N3_errSim(s.v); io.send('src', 'api', '10 items'); if (s.res.ok) io.send('api', 'next', s.res.ok + ' items', s.res.badRows ? 'warn' : 'ok'); if (s.res.toErr) io.send('api', 'errp', '1 item', 'bad'); if (s.res.alert) io.send('etrig', 'slack', 'alert', 'bad'); } }
      ],
      update(s) { s.res = null; },
      readout: s => { const r = s.res; return r ? [['Execution', r.status === 'error' ? 'Error at invoice #' + r.stopAt : 'Success'], ['Retried and fixed', r.recovered], ['Sent to error output', r.toErr], ['Bad rows written', r.badRows], ['Slack alert', r.alert ? 'sent' : 'none']] : [['Execution', 'press Run']]; },
      view: s => {
        const r = s.res, eo = s.v.onError === 'Continue (using error output)';
        const nodes = {
          src: { x: 90, y: 90, label: 'Invoices', sub: '10 items', kind: 'a' },
          api: { x: 320, y: 90, label: 'Create invoice', w: 160, sub: s.v.retry ? 'retry 3× · 1 s' : 'no retry', kind: 'c', state: r ? (r.status === 'error' ? 'bad' : r.badRows ? 'warn' : 'ok') : undefined },
          next: { x: 590, y: 50, label: 'Mark as sent', w: 150, sub: r ? r.ok + ' items' + (r.badRows ? ', ' + r.badRows + ' bad' : '') : '', kind: 'b', state: r ? (r.status === 'error' ? 'off' : r.badRows ? 'warn' : 'ok') : undefined },
          etrig: { x: 320, y: 260, label: 'Error Trigger', w: 160, sub: s.v.errWf ? 'error workflow' : 'not set', kind: 'e', state: s.v.errWf ? (r && r.alert ? 'ok' : undefined) : 'off' },
          slack: { x: 590, y: 260, label: 'Slack', w: 150, sub: r && r.alert ? 'alert posted' : 'alert', kind: 'e', state: s.v.errWf ? (r && r.alert ? 'ok' : undefined) : 'off' }
        };
        const edges = [['src', 'api'], ['api', 'next', 'success'], ['etrig', 'slack']];
        if (eo) { nodes.errp = { x: 590, y: 150, label: 'Log for review', w: 150, sub: r ? r.toErr + ' item' : 'error output', kind: 'd', state: r && r.toErr ? 'ok' : undefined }; edges.push(['api', 'errp', { label: 'error', tone: 'bad' }]); }
        return { nodes, edges };
      },
      goals: [
        { text: 'Make the two timeouts (#3, #8) succeed with Retry On Fail', check: s => !!s.res && s.res.recovered === 2, solve: [{ retry: true }, 'run'] },
        { text: 'Send the bad invoice to an error output, so the run ends as Success', check: s => !!s.res && s.res.toErr === 1 && s.res.status === 'success', solve: [{ onError: 'Continue (using error output)' }, 'run'] },
        { text: 'Get a Slack alert when the run fails: error workflow on, On Error back to Stop', check: s => !!s.res && s.res.alert, solve: [{ onError: 'Stop Workflow', errWf: true }, 'run'] }
      ],
      hints: ['Timeouts are temporary. Which setting simply tries again?', 'Only one On Error option gives the node a second output for failed items.', 'The error workflow runs only when an execution fails. With error output on, nothing fails.'],
      done: 'Try On Error = Continue: the bad invoice\'s error JSON flows into "Mark as sent" as if it were data. That is why Continue (using error output) is usually the better choice.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** On Error = Continue everywhere "so it never fails". The workflow is always green, and broken data flows on silently.\n\n**Best practice:** one shared error workflow for every production workflow. Retry temporary errors. Route bad items to a review step. Use **Stop And Error** to fail on purpose when your own checks fail, so the alert fires.',
      code: '// Error workflow: Error Trigger → Slack\n🚨 {{ $json.workflow.name }} failed\nNode: {{ $json.execution.lastNodeExecuted }}\nError: {{ $json.execution.error.message }}\nOpen: {{ $json.execution.url }}', lang: 'n8n expression' },
    { t: 'read', h: 'Fixing a failed run, step by step',
      body: 'The alert fired. Open the run from the **Executions** list: every node shows the exact input and output it had, and the failed node is marked red.\n\nClick **Debug in editor** (Copy to editor on some plans). n8n loads that run\'s data into the editor as [[pinned data]], so you can fix the node and test it on the real failing input, without calling the trigger again.\n\nThen go back to the failed execution and **Retry** it.',
      points: ['Retry with currently saved workflow: re-runs from the failed node using your fixed version', 'Retry with original workflow: re-runs the version that failed, for a passing outage', 'Filter Executions by status Error to find every run that needs a retry', 'Workflow Settings → Save failed executions: keep them, or you have nothing to debug'] },
    { t: 'quiz', kind: 'order', q: 'Order these from "closest to the failing node" to "last line of defence".',
      items: ['Retry On Fail on the node', 'On Error: Continue (using error output) to a review branch', 'Stop And Error when your own checks fail', 'Error workflow posts the failure to Slack'],
      why: 'First try again. Then set bad items aside. Fail loudly on purpose when data is wrong. The error workflow catches whatever still makes an execution fail.' },
    { t: 'recap', points: ['[[Retry On Fail]] fixes temporary errors: timeouts, 429s, 503s.', 'On Error decides what a failure does: stop, continue, or an [[error output]].', 'The [[error workflow]] runs only when an execution fails.', 'Never hide failures with Continue; route and log them.'],
      cheat: [['Settings → Retry On Fail', 'Max Tries 3, Wait 1,000 ms'], ['Executions → Retry with currently saved workflow', 're-run a failed execution after your fix'], ['Settings → On Error', 'Stop / Continue / error output'], ['Workflow Settings → Error workflow', 'pick a workflow that starts with Error Trigger'], ['{{ $json.execution.error.message }}', 'the error text, in the error workflow']] }
  ]
};

/* ---------- Lesson 9: sub-workflows ---------- */
function N3_subSim(v) {
  const runs = v.mode === 'Run once for each item' ? 3 : 1;
  if (!v.wait) return { runs, back: 'own', scored: false };
  return { runs, back: v.pub ? 'v2' : 'v1', scored: v.pub };
}

const N3_sub = {
  id: 'sub-workflows', title: 'Sub-workflows and reuse', mins: 7, needs: 'errors',
  goal: 'split a big workflow into reusable sub-workflows and pass items in and out.',
  cards: [
    { t: 'read', h: 'The same 12 nodes, copied into 5 workflows',
      body: 'Lead scoring lives in five workflows. You fix a bug in one copy and the other four stay broken.\n\nMove it into a [[sub-workflow]]. It starts with the **When Executed by Another Workflow** trigger, where you define the input fields it expects. Any workflow calls it with the **Execute Sub-workflow** node.\n\nWhat the sub-workflow\'s **last node** outputs comes back to the caller, as that node\'s output items.',
      analogy: 'A sub-workflow is a function. The trigger is its parameter list, the last node is its return value, and Execute Sub-workflow is the call.' },
    { t: 'viz', h: 'Calling a sub-workflow', body: 'The parent has 3 leads. The child scores leads.',
      nodes: {
        p1: { x: 90, y: 100, label: 'New leads', sub: '3 items', kind: 'a' },
        call: { x: 300, y: 100, label: 'Execute Sub-wf', w: 160, sub: 'Score lead', kind: 'b' },
        p2: { x: 520, y: 100, label: 'Update CRM', w: 140, sub: '', kind: 'c', state: 'off' },
        child: { x: 400, y: 280, shape: 'group', w: 640, h: 120, label: 'Sub-workflow: Score lead', kind: 'n' },
        ct: { x: 200, y: 290, label: 'When Executed', w: 170, sub: 'inputs: email, name', kind: 'd' },
        cs: { x: 420, y: 290, label: 'Score', w: 130, sub: 'rules + AI', kind: 'b' },
        cl: { x: 610, y: 290, label: 'Return', w: 130, sub: 'last node', kind: 'c' }
      },
      edges: [['p1', 'call'], ['call', 'p2'], ['ct', 'cs'], ['cs', 'cl']],
      steps: [
        { cap: 'The parent reaches **Execute Sub-workflow** with 3 items. Mode: **Run once with all items**.', do: [['send', 'p1', 'call', '3 items'], ['set', 'call', { state: 'active' }], ['var', 'mode', 'all items']] },
        { cap: 'n8n starts the child once and hands it all 3 items through its trigger. The child is its own execution.', do: [['send', 'call', 'ct', '3 items'], ['set', 'ct', { state: 'ok' }], ['var', 'child runs', 1]] },
        { cap: 'The child scores each lead. Its **last node** outputs 3 items with a `score` field.', do: [['send', 'ct', 'cs'], ['send', 'cs', 'cl', '3 items'], ['set', 'cl', { state: 'ok', sub: '3 items + score' }]] },
        { cap: 'Those items come back as the output of Execute Sub-workflow. The parent goes on with scored leads.', do: [['send', 'cl', 'call', '3 items', 'ok'], ['send', 'call', 'p2', '3 items'], ['set', 'p2', { state: 'ok', sub: 'with scores' }]] },
        { cap: 'Mode **Run once for each item** starts the child once per lead: 3 child executions, one item each.', do: [['var', 'mode', 'each item'], ['var', 'child runs', 3], ['set', 'call', { sub: 'once per item' }]] }
      ],
      predict: { at: 4, q: 'Switch the mode to **Run once for each item**. How many child executions do 3 leads start?', options: ['3', '1', '0, the child needs a trigger per item', 'It depends on the child\'s last node'], answer: 0, why: 'Each item mode calls the child separately for every item. That is handy when the child must treat one lead at a time, at the cost of more executions.' } },
    { t: 'quiz', q: 'You edited the child sub-workflow but did not publish it. The parent runs in production. Which child version runs?',
      options: ['The last published version', 'Your newest draft', 'Neither; the call fails until you publish', 'The draft, but only in test runs'], answer: 0,
      why: 'Since n8n 2.0, parent workflows call the published version of a sub-workflow. Drafts are invisible to them, so publish the child after you change it.',
      whyNot: { 1: 'Drafts do not run from other workflows. That keeps half-finished edits out of production.', 2: 'It does not fail: the old published version keeps running, which can be just as confusing.', 3: 'Parents call the published version. Test the child on its own while you edit it.' } },
    { t: 'cmds', list: ['Execute Sub-workflow', 'When Executed by Another Workflow'] },
    { t: 'play', kind: 'controls', h: 'Try it: call the scoring sub-workflow',
      body: 'The child has a published **v1** (no score) and a draft **v2** that adds `score`. The parent sends 3 leads. Change settings, then Run.',
      size: [800, 300],
      init: () => ({ v: { mode: 'Run once with all items', wait: true, pub: false }, res: null }),
      controls: [
        { id: 'mode', type: 'select', label: 'Mode', options: ['Run once with all items', 'Run once for each item'] },
        { id: 'wait', type: 'toggle', label: 'Wait for sub-workflow completion', value: true },
        { id: 'pub', type: 'toggle', label: 'Publish child draft (v2)' },
        { id: 'run', type: 'button', label: 'Run parent', run(s, io) { s.res = N3_subSim(s.v); io.send('p1', 'call', '3 items'); io.send('call', 'ct', s.res.runs === 3 ? '3 calls' : '1 call'); if (s.v.wait) io.send('cl', 'call', '3 items', s.res.scored ? 'ok' : 'warn'); io.send('call', 'p2', '3 items'); } }
      ],
      update(s) { s.res = null; },
      readout: s => { const r = s.res; return r ? [['Child executions', r.runs], ['Child version', s.v.pub ? 'v2 (published)' : 'v1'], ['Parent continues with', r.back === 'own' ? 'its own 3 items' : r.scored ? '3 scored leads' : '3 leads, no score']] : [['Parent', 'press Run']]; },
      view: s => {
        const r = s.res;
        return {
          nodes: {
            p1: { x: 90, y: 70, label: 'New leads', sub: '3 items', kind: 'a' },
            call: { x: 310, y: 70, label: 'Execute Sub-wf', w: 160, sub: s.v.wait ? 'waits' : 'fire and forget', kind: 'b', state: r ? 'ok' : undefined },
            p2: { x: 560, y: 70, label: 'Update CRM', w: 150, sub: r ? (r.back === 'own' ? 'own items' : r.scored ? 'scored leads' : 'no score!') : '', kind: 'c', state: r ? (r.back === 'own' || r.scored ? 'ok' : 'warn') : undefined },
            grp: { x: 400, y: 230, shape: 'group', w: 660, h: 110, label: 'Score lead · live: ' + (s.v.pub ? 'v2' : 'v1'), kind: 'n' },
            ct: { x: 200, y: 240, label: 'When Executed', w: 170, sub: r ? r.runs + ' execution' + (r.runs > 1 ? 's' : '') : 'trigger', kind: 'd', state: r ? 'ok' : undefined },
            cs: { x: 420, y: 240, label: s.v.pub ? 'Score (v2)' : 'Tag (v1)', w: 150, sub: s.v.pub ? 'adds score' : 'no score', kind: 'b' },
            cl: { x: 620, y: 240, label: 'Return', w: 130, sub: 'last node', kind: 'c' }
          },
          edges: [['p1', 'call'], ['call', 'p2'], ['call', 'ct', { dash: true }], ['ct', 'cs'], ['cs', 'cl']]
        };
      },
      goals: [
        { text: 'Get scored leads back: publish the child\'s v2, then run', check: s => !!s.res && s.res.scored, solve: [{ pub: true }, 'run'] },
        { text: 'Run the child once per lead: 3 child executions', check: s => !!s.res && s.res.runs === 3, solve: [{ mode: 'Run once for each item' }, 'run'] },
        { text: 'Fire and forget: stop waiting, so the parent continues with its own items', check: s => !!s.res && s.res.back === 'own', solve: [{ wait: false }, 'run'] }
      ],
      hints: ['The parent only ever calls the published version.', 'Look at the Mode setting.', 'Without waiting, the parent does not get the child\'s output; it passes on its own input.'],
      done: 'Fire and forget suits slow side jobs (send a report, archive files). Wait when the parent needs the result.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** a child that "accepts all data" and reads whatever fields happen to arrive. Rename one field in a parent and the child silently breaks.\n\n**Best practice:** in the trigger, **define the input fields** with types. Keep children small and named for one job. Give them their own error handling. Publish them, and each new version, on purpose.',
      code: 'When Executed by Another Workflow\n  Input data mode: Define using fields below\n    email   String\n    name    String\n    source  String\n\nParent → Execute Sub-workflow\n  Workflow: Score lead (from list)\n  Mode: Run once with all items\n  Options → Wait For Sub-Workflow Completion: on', lang: 'n8n settings' },
    { t: 'quiz', kind: 'mcq', q: 'What does the parent get back from a sub-workflow that it waits for?',
      options: ['The output items of the child\'s last node', 'The child\'s trigger input, unchanged', 'Only a success or failure flag', 'Every node\'s output in the child'], answer: 0,
      why: 'Like a function return value, the output of the last node that ran in the child becomes the Execute Sub-workflow node\'s output.',
      whyNot: { 1: 'That is what happens when you do not wait: the parent keeps its own items.', 2: 'You get real items, not just a status.', 3: 'Only the last node\'s output comes back. Use the child\'s execution log to see the rest.' } },
    { t: 'recap', points: ['A [[sub-workflow]] is a function: trigger = inputs, last node = return.', 'All items mode = one child run; each item mode = one per item.', 'Parents call the published version, so publish the child after edits.', 'Define input fields so changes in callers cannot break it quietly.'],
      cheat: [['When Executed by Another Workflow', 'the child\'s trigger'], ['Execute Sub-workflow', 'call a child from the parent'], ['Mode: Run once for each item', 'one child execution per item'], ['Wait For Sub-Workflow Completion', 'off = fire and forget']] }
  ]
};

/* ---------- Lesson 10: self-hosting ---------- */
const N3_KEY = 'Xq3vT8pL2mN9rK4w';
const N3_IMG = /^(docker\.n8n\.io\/)?n8nio\/n8n(:[\w.-]+)?$/;
function N3_inst(s, name) { return s.cons[name]; }
// docker ps: the real columns. The n8n image's entrypoint is tini -- /docker-entrypoint.sh; docker cuts COMMAND to 20 characters.
const N3_hex = (t, n) => { let h = 2166136261, o = ''; while (o.length < n) { for (const ch of t + o.length) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; o += h.toString(16).padStart(8, '0'); } return o.slice(0, n); };
function N3_ps(s, all) {
  const rows = [['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES']];
  for (const [n, c] of Object.entries(s.cons)) { if (!c.up && !all) continue; const old = !c.at;
    rows.push([(c.id || N3_hex(n, 64)).slice(0, 12), c.image || 'docker.n8n.io/n8nio/n8n:3.6.8', '"tini -- /docker-ent…"', old ? '3 weeks ago' : 'About a minute ago', c.up ? (old ? 'Up 3 weeks' : 'Up About a minute') : 'Exited (1) About a minute ago', c.up && (old || c.port) ? '0.0.0.0:' + (c.port || '5678->5678') + '/tcp' : '', n]); }
  const wd = rows[0].map((_, i) => Math.max(...rows.map(r => r[i].length)));
  return rows.map(r => r.map((x, i) => i === r.length - 1 ? x : x.padEnd(wd[i])).join('   ')).join('\n');
}
function N3_data(s, c) { return c.vol ? s.vols[c.vol] : c.own; }
function N3_run(m, s) {
  const w = N2_words(m[0]).slice(2); let name = null, vol = null, image = null, port = null; const env = {};
  for (let i = 0; i < w.length; i++) {
    const a = w[i];
    if (a === '--name') name = w[++i];
    else if (a.startsWith('--name=')) name = a.slice(7);
    else if (a === '-v' || a === '--volume') { const v = (w[++i] || '').split(':'); if (v[1] === '/home/node/.n8n') vol = v[0]; }
    else if (a === '-e' || a === '--env') { const e = w[++i] || ''; const k = e.indexOf('='); if (k > 0) env[e.slice(0, k)] = e.slice(k + 1); }
    else if (a === '-p' || a === '--publish') { const pp = (w[++i] || '').split(':'); if (pp.length === 2) port = pp[0] + '->' + pp[1]; }
    else if (/^-/.test(a)) continue;
    else if (!image) image = a;
  }
  if (!image || !N3_IMG.test(image)) return { err: 'Unable to find image \'' + (image || '') + '\' locally. Use docker.n8n.io/n8nio/n8n' };
  name = name || 'n8n_' + (Object.keys(s.cons).length + 1);
  if (s.cons[name]) return { err: 'docker: Error response from daemon: Conflict. The container name "/' + name + '" is already in use. Remove it with: docker rm -f ' + name };
  if (vol && !s.vols[vol]) s.vols[vol] = { workflows: 0, creds: 0, key: null, credKey: null };
  const c = { id: N3_hex(name + Object.keys(s.cons).length, 64), image, port, at: (s.clock = (s.clock || 0) + 1), vol, env, own: vol ? null : { workflows: 0, creds: 0, key: 'k' + Math.random().toString(36).slice(2, 12), credKey: null }, up: true, log: '' };
  const d = N3_data(s, c);
  if (env.N8N_ENCRYPTION_KEY && d.key && env.N8N_ENCRYPTION_KEY !== d.key) { c.up = false; c.log = 'Error: Mismatching encryption keys. The encryption key in the settings file /home/node/.n8n/config does not match the N8N_ENCRYPTION_KEY env var. Please make sure both keys match.'; }
  else if (!d.key) d.key = env.N8N_ENCRYPTION_KEY || 'k' + Math.random().toString(36).slice(2, 12);
  if (c.up) c.log = 'Initializing n8n process\nn8n ready on ::, port 5678\nVersion: 3.6.8\n\nEditor is now accessible via:\nhttp://localhost:5678';
  if (c.up && env.DB_TYPE === 'postgresdb') { s.pg = true; c.log = 'DB: postgresdb at ' + (env.DB_POSTGRESDB_HOST || 'localhost') + '\n' + c.log; }
  s.cons[name] = c;
  if (c.up && vol && env.N8N_ENCRYPTION_KEY === N3_KEY) s.newOk = name;
  // docker run -d prints the new container's full ID, even when the process inside dies a moment later
  return c.id + (c.up ? '' : '\n(Lab: the container exited right away. docker ps -a shows it as Exited (1); docker logs ' + name + ' says why.)');
}
function N3_exec(m, s) {
  const name = m[1], rest = m[2].trim(), c = s.cons[name];
  if (!c) return { err: 'Error response from daemon: No such container: ' + name };
  if (!c.up) return { err: 'Error response from daemon: container ' + name + ' is not running' };
  const d = N3_data(s, c);
  if (/^cat\s+\/home\/node\/\.n8n\/config$/.test(rest)) return JSON.stringify({ encryptionKey: d.key }, null, 2);
  const cli = /^n8n\s+((?:ex|im)port:(?:workflow|credentials))\b\s*(.*)$/.exec(rest);
  if (cli) {
    const [, op, argStr] = cli, isEx = op.startsWith('export'), isWf = op.endsWith('workflow'), what = isWf ? 'workflows' : 'credentials';
    const f = {}; let bad = null;
    N2_words(argStr).forEach(t => { const k = /^(-o|--[\w]+)(?:=(.*))?$/.exec(t); if (!k) { if (f._last) f[f._last] = t; else bad = bad || t; f._last = null; return; } const name = k[1] === '-o' ? '--output' : k[1]; f[name] = k[2] !== undefined ? k[2] : true; f._last = k[2] === undefined && /^--(output|input|id|projectId|userId|activeState|version)$/.test(name) ? name : null; });
    delete f._last;
    const allowed = isEx ? ['--all', '--backup', '--id', '--output', '--pretty', '--separate', '--projectId'].concat(isWf ? ['--version', '--published'] : ['--decrypted']) : ['--input', '--separate', '--projectId', '--userId', '--skipMigrationChecks'].concat(isWf ? ['--activeState'] : []);
    const unknown = Object.keys(f).find(k => !allowed.includes(k));
    if (unknown) return { err: 'Error: Nonexistent flag: ' + unknown + '\nSee more help with --help. Flags for ' + op + ': ' + allowed.join(' ') };
    if (bad) return { err: 'Error: Unexpected argument: ' + bad + '. Pass paths with --' + (isEx ? 'output' : 'input') + '=<path>' };
    if (isEx) {
      if (f['--backup']) { f['--all'] = f['--pretty'] = f['--separate'] = true; }
      if (!f['--all'] && !f['--id']) return { err: 'Either option "--all" or "--id" must be set.' };
      if (typeof f['--output'] !== 'string') return { err: 'You must inform an output file or directory: --output=<path>' + (f['--separate'] ? ' (a directory, because of --separate)' : '') };
      const n = f['--id'] ? 1 : isWf ? d.workflows : d.creds;
      if (isWf) c.exW = n; else { c.exC = n; c.exKey = f['--decrypted'] ? 'plain' : d.key; }
      return 'Successfully exported ' + n + ' ' + (n === 1 ? what.slice(0, -1) : what) + (f['--separate'] ? ' as separate files into ' + f['--output'] : ' into ' + f['--output']) + '.' +
        (!isWf ? (f['--decrypted'] ? '\nWarning: these files hold your secrets in plain text. Delete them after use.' : '\n(Still encrypted with this instance\'s key.)') : '') + (f['--id'] ? '\nOnly one ' + what.slice(0, -1) + ': use --backup to export everything.' : '');
    }
    if (typeof f['--input'] !== 'string') return { err: 'An input file or directory with --input must be provided' };
    if (!c.backup) return { err: 'An error occurred while importing ' + what + ': no files found at ' + f['--input'] + '. Did you docker cp the backup in?' };
    if (!f['--separate'] && /\/$/.test(f['--input'])) return { err: 'An error occurred while importing ' + what + ': EISDIR: illegal operation on a directory. Add --separate to import every file in a folder.' };
    if (isWf) { d.workflows = Math.max(d.workflows, c.backup.workflows); return 'Successfully imported ' + c.backup.workflows + ' workflows. (Same IDs are overwritten; imported workflows are unpublished.)'; }
    d.creds = c.backup.creds; d.credKey = c.backup.key === 'plain' ? d.key : c.backup.key;
    return 'Successfully imported ' + c.backup.creds + ' credentials.' + (d.credKey === d.key ? '\nCheck: ' + c.backup.creds + ' of ' + c.backup.creds + ' credentials decrypt. ✓' : '\nCheck: Credentials could not be decrypted. The likely reason is that a different "encryptionKey" was used to encrypt the data.');
  }
  if (/^n8n\s+(?:license:info)$/.test(rest)) return 'Plan: Community (no license key)';
  if (/^n8n\s+--version$/.test(rest)) return '3.6.8';
  return { err: 'exec: unknown command in this sandbox: ' + rest };
}
function N3_cp(m, s) {
  const a = m[1], b = m[2], from = /^([\w-]+):(\/\S+)$/.exec(a), to = /^([\w-]+):(\/\S+)$/.exec(b);
  if (from) { const c = s.cons[from[1]]; if (!c) return { err: 'Error: No such container: ' + from[1] }; if (c.exW === undefined && c.exC === undefined) return { err: 'Error: Could not find the file ' + from[2] + ' in container ' + from[1] + '. Export first.' }; s.host = { workflows: c.exW || 0, creds: c.exC || 0, key: c.exKey || null }; return 'Successfully copied ' + (s.host.workflows + s.host.creds) + ' files to ' + b; }
  if (to) { const c = s.cons[to[1]]; if (!c) return { err: 'Error: No such container: ' + to[1] }; if (!s.host) return { err: 'lstat ' + a + ': no such file or directory' }; c.backup = Object.assign({}, s.host); return 'Successfully copied ' + (s.host.workflows + s.host.creds) + ' files to ' + to[1] + ':' + to[2]; }
  return { err: 'docker cp needs a container side, like n8n:/home/node/backup' };
}
const N3_SOLVE_BACKUP = ['docker exec -u node n8n n8n export:workflow --backup --output=/home/node/backup/workflows/', 'docker exec n8n n8n export:credentials --backup --output=/home/node/backup/credentials/', 'docker cp n8n:/home/node/backup ./backup', 'docker exec n8n cat /home/node/.n8n/config'];
const N3_SOLVE_NEW = ['docker rm -f n8n', 'docker run -d --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n -e N8N_ENCRYPTION_KEY=' + N3_KEY + ' docker.n8n.io/n8nio/n8n'];
const N3_SOLVE_RESTORE = ['docker cp ./backup n8n:/home/node/backup', 'docker exec n8n n8n import:workflow --separate --input=/home/node/backup/workflows/', 'docker exec n8n n8n import:credentials --separate --input=/home/node/backup/credentials/'];
const N3_restored = s => { const c = s.newOk && s.cons[s.newOk]; if (!c || !c.up || !c.vol) return false; const d = s.vols[c.vol]; return d.workflows === 3 && d.creds === 2 && d.credKey === d.key; };

const N3_self = {
  id: 'self-host', title: 'Self-host n8n like an operator', mins: 9, needs: 'webhooks',
  goal: 'run n8n in Docker with persistent data and a pinned encryption key, and back it up and restore it.',
  cards: [
    { t: 'read', h: 'The container restarted. Where did everything go?',
      body: 'A teammate started n8n with `docker run` and no volume. Three weeks of workflows lived inside the container. A routine `docker rm` and update later, they were gone.\n\nn8n keeps everything in `/home/node/.n8n`: the SQLite database, settings, and the [[encryption key]] that locks every saved [[credential]]. Mount a [[Docker volume]] there and it survives any container.\n\nFor real use, add [[Postgres]], a [[reverse proxy]] for HTTPS, and a fixed `N8N_ENCRYPTION_KEY`.',
      points: ['`-v n8n_data:/home/node/.n8n`: data outlives the container', '`N8N_ENCRYPTION_KEY`: same key everywhere, or credentials cannot be read', '`DB_TYPE=postgresdb`: the production database', '`N8N_WEBHOOK_URL`, `GENERIC_TIMEZONE`: public URL and schedule time zone'] },
    { t: 'viz', h: 'What lives where', body: 'One container, its data folder, and `docker rm`.',
      nodes: {
        proxy: { x: 100, y: 90, label: 'Caddy / nginx', w: 150, sub: 'HTTPS :443', kind: 'n' },
        n8n: { x: 360, y: 90, label: 'n8n container', w: 160, sub: 'port 5678', kind: 'b' },
        data: { x: 360, y: 260, shape: 'db', w: 190, label: '/home/node/.n8n', sub: 'inside container', kind: 'd', state: 'warn' },
        pg: { x: 650, y: 90, shape: 'db', w: 130, label: 'Postgres', sub: 'not yet', kind: 'c', state: 'off' }
      },
      edges: [['proxy', 'n8n', 'N8N_WEBHOOK_URL'], ['n8n', 'data']],
      steps: [
        { cap: 'No volume: `/home/node/.n8n` (database, config, encryption key) lives **inside** the container.', do: [['focus', 'n8n', 'data'], ['var', 'volume', 'none']] },
        { cap: '`docker rm n8n`, for an update. The container is deleted, and its insides with it.', do: [['set', 'n8n', { state: 'off', sub: 'removed' }]] },
        { cap: 'Workflows, credentials and the key are gone. A new container starts empty, with a **new** key.', do: [['set', 'data', { state: 'bad', sub: 'deleted' }]] },
        { cap: 'Now with `-v n8n_data:/home/node/.n8n`. The folder lives in a Docker volume, outside any container.', do: [['set', 'data', { state: 'ok', label: 'volume n8n_data', sub: '→ /home/node/.n8n' }], ['set', 'n8n', { state: undefined, sub: 'port 5678' }], ['var', 'volume', 'n8n_data']] },
        { cap: 'Remove and recreate the container: it mounts the same volume and finds everything, key included.', do: [['set', 'n8n', { state: 'ok', sub: 'new container' }], ['send', 'data', 'n8n', 'same data']] },
        { cap: 'In production, move the database to [[Postgres]] (`DB_TYPE=postgresdb`). The volume still holds the config and key.', do: [['set', 'pg', { state: 'ok', sub: 'workflows, runs' }], ['link', 'n8n', 'pg', 'DB_TYPE']] }
      ],
      predict: { at: 2, q: 'The container had no volume, and you just removed it. What happens to the workflows and the encryption key?', options: ['Both are gone; the next container starts empty', 'They stay in the image', 'n8n saved them to the cloud', 'Only the credentials are lost'], answer: 0, why: 'Without a volume, `/home/node/.n8n` is part of the container\'s writable layer. Delete the container and it is gone: workflows, executions, credentials and the key that decrypts them.' } },
    { t: 'quiz', q: 'You move to a new server and import your exported credentials. n8n says they "could not be decrypted". What is missing?',
      options: ['The new instance needs the old encryption key (`N8N_ENCRYPTION_KEY`)', 'You must re-run `npm install`', 'Credentials cannot be exported at all', 'Postgres must be installed first'], answer: 0,
      why: 'Exported credentials stay encrypted with the old instance\'s key. Start the new instance with that same key, and they decrypt.',
      whyNot: { 1: 'Packages have nothing to do with it. It is a key mismatch.', 2: '`n8n export:credentials` works; the files are just encrypted.', 3: 'SQLite or Postgres both work. The key is what is different.' } },
    { t: 'cmds', list: ['docker ps', 'docker exec', 'n8n export:workflow', 'n8n export:credentials', 'cat', 'docker cp', 'ls', 'docker rm', 'docker stop', 'docker volume create', 'docker volume ls', 'docker run', 'docker logs', 'docker pull', 'n8n import:workflow', 'n8n import:credentials', 'N8N_ENCRYPTION_KEY', 'DB_TYPE'], body: 'Every command the rescue uses, in the order you will type them. Flags tagged USED HERE appear in the lab.' },
    { t: 'play', kind: 'terminal', h: 'Try it: rescue and rebuild an instance',
      body: 'Container `n8n` runs with **no volume** and holds 3 workflows and 2 credentials. Back them up, rebuild it properly, then restore.',
      size: [800, 280], prompt: 'ops@server:~$',
      welcome: 'docker ps → n8n (docker.n8n.io/n8nio/n8n:3.6.8) Up 3 weeks, no volume mounted.',
      init: () => ({ cons: { n8n: { vol: null, env: {}, own: { workflows: 3, creds: 2, key: N3_KEY, credKey: N3_KEY }, up: true, log: 'n8n ready on ::, port 5678' } }, vols: {}, host: null, newOk: null, sawKey: false, pg: false }),
      cmds: [
        { re: /^docker\s+ps(\s+-a)?$/i, help: 'docker ps', desc: 'list containers', run: (m, s) => N3_ps(s, !!m[1]) },
        { re: /^docker\s+exec\s+(?:(?:-it|-ti|-i|-t|-u\s+node|--user(?:=|\s+)node)\s+)*([\w-]+)\s+(.+)$/i, help: 'docker exec n8n n8n export:workflow --backup --output=/home/node/backup/workflows/', desc: 'run a command (n8n CLI, cat) inside a container', run(m, s) { const r = N3_exec(m, s); if (/cat\s+\/home\/node\/\.n8n\/config/.test(m[2])) s.sawKey = true; return r; } },
        { re: /^docker\s+cp\s+(\S+)\s+(\S+)$/i, help: 'docker cp n8n:/home/node/backup ./backup', desc: 'copy files between a container and the host', run: N3_cp },
        { re: /^docker\s+rm\s+(?:-f\s+)?([\w-]+)$/i, help: 'docker rm -f n8n', desc: 'remove a container (its insides too)', run(m, s) { const c = s.cons[m[1]]; if (!c) return { err: 'Error: No such container: ' + m[1] }; delete s.cons[m[1]]; if (s.newOk === m[1]) s.newOk = null; return m[1] + (c.vol ? '\n(volume ' + c.vol + ' kept)' : '\n(no volume: its workflows and key are gone)'); } },
        { re: /^docker\s+volume\s+create\s+([\w-]+)$/i, help: 'docker volume create n8n_data', desc: 'create a named volume', run(m, s) { s.vols[m[1]] = s.vols[m[1]] || { workflows: 0, creds: 0, key: null, credKey: null }; return m[1]; } },
        { re: /^docker\s+volume\s+ls$/i, help: 'docker volume ls', desc: 'list volumes', run: (m, s) => 'VOLUME NAME\n' + (Object.keys(s.vols).join('\n') || '(none)') },
        { re: /^docker\s+run\b.*$/i, help: 'docker run -d --name n8n -p 5678:5678 -v n8n_data:/home/node/.n8n -e N8N_ENCRYPTION_KEY=<key> docker.n8n.io/n8nio/n8n', desc: 'start a container', run: N3_run },
        { re: /^docker\s+logs\s+(?:(?:--tail(?:=|\s+)(\d+)|-n\s+(\d+)|-f|--follow)\s+)*([\w-]+)$/i, help: 'docker logs --tail 20 n8n', desc: 'show a container\'s output', run(m, s) { const c = s.cons[m[3]]; if (!c) return { err: 'Error: No such container: ' + m[3] }; const n = +(m[1] || m[2] || 0); const lines = c.log.split('\n'); return (n ? lines.slice(-n) : lines).join('\n') + (/-f|--follow/.test(m[0]) ? '\n(following… new lines would appear here; Ctrl-C stops)' : ''); } },
        { re: /^docker\s+pull\s+(\S+)$/i, help: 'docker pull docker.n8n.io/n8nio/n8n:3.6.8', desc: 'download an image version', run: (m) => N3_IMG.test(m[1]) ? (m[1].includes(':') ? '' : 'Using default tag: latest\n') + 'Status: Downloaded newer image for ' + m[1] + (m[1].includes(':') ? '' : ':latest') + '\n(Pulling does not touch running containers: rm and run again to switch.)' : { err: 'Error response from daemon: pull access denied for ' + m[1] } },
        { re: /^docker\s+(stop|start)\s+([\w-]+)$/i, help: 'docker stop n8n', desc: 'stop or start a container (data in the volume stays)', run(m, s) { const c = s.cons[m[2]]; if (!c) return { err: 'Error response from daemon: No such container: ' + m[2] }; c.up = m[1].toLowerCase() === 'start' && !/Mismatching/.test(c.log); return m[2]; } },
        { re: /^ls(\s+\.\/backup\/?)?$/i, help: 'ls ./backup', desc: 'list the backup on the host', run: (m, s) => s.host ? 'workflows/   (' + s.host.workflows + ' files)\ncredentials/ (' + s.host.creds + ' files, encrypted)' : 'ls: ./backup: No such file or directory' }
      ],
      try: ['docker ps', 'docker exec n8n n8n export:workflow --backup --output=/home/node/backup/workflows/', 'docker exec n8n cat /home/node/.n8n/config', 'docker volume create n8n_data', 'docker logs n8n'],
      view: s => {
        const nodes = {}, edges = [];
        const names = Object.keys(s.cons).slice(0, 2);
        names.forEach((n, i) => {
          const c = s.cons[n], d = N3_data(s, c);
          nodes['c' + i] = { x: 130, y: 60 + i * 150, label: 'container ' + n, w: 200, sub: c.up ? d.workflows + ' wf · ' + d.creds + ' creds' : 'exited: key mismatch', kind: 'b', state: c.up ? (c.vol ? 'ok' : 'warn') : 'bad' };
          if (c.vol) edges.push(['c' + i, 'vol', '/home/node/.n8n']);
        });
        if (!names.length) nodes.c0 = { x: 130, y: 60, label: 'no containers', w: 200, kind: 'n', state: 'off' };
        const vk = Object.keys(s.vols)[0];
        nodes.vol = { x: 430, y: 150, shape: 'db', w: 170, label: vk ? 'volume ' + vk : 'no volume', sub: vk ? s.vols[vk].workflows + ' wf · key ' + (s.vols[vk].key ? s.vols[vk].key.slice(0, 5) + '…' : 'none') : 'data at risk', kind: 'd', state: vk ? 'ok' : 'off' };
        nodes.host = { x: 680, y: 60, shape: 'db', w: 150, label: './backup', sub: s.host ? s.host.workflows + ' wf · ' + s.host.creds + ' creds' : 'empty', kind: 'c', state: s.host ? 'ok' : 'off' };
        nodes.key = { x: 680, y: 230, shape: 'pill', w: 170, label: 'Encryption key', sub: s.sawKey ? N3_KEY.slice(0, 6) + '… (noted)' : 'unknown', kind: 'n', state: s.sawKey ? 'ok' : 'off' };
        return { nodes, edges };
      },
      goals: [
        { text: 'Export all workflows and credentials, copy them to `./backup`, and read the encryption key', check: s => !!s.host && s.host.workflows === 3 && s.host.creds === 2 && s.sawKey, solve: N3_SOLVE_BACKUP },
        { text: 'Replace the container: same name, a `n8n_data` volume and the old `N8N_ENCRYPTION_KEY`', check: s => !!s.newOk, solve: N3_SOLVE_NEW },
        { text: 'Restore the backup: 3 workflows and 2 credentials that decrypt', check: N3_restored, solve: N3_SOLVE_RESTORE }
      ],
      hints: ['`docker exec n8n n8n export:workflow --backup --output=…` runs the n8n CLI inside the container. Then `docker cp` the folder out. The key is in `/home/node/.n8n/config`.', 'The name `n8n` is taken until you `docker rm -f n8n`. Then `docker run` with `-v n8n_data:/home/node/.n8n` and `-e N8N_ENCRYPTION_KEY=…`.', 'Copy the backup in with `docker cp ./backup n8n:/home/node/backup`, then `import:workflow` and `import:credentials` with `--separate --input=…`.'],
      done: 'Try a wrong key on a volume that already has one: n8n refuses to start with "Mismatching encryption keys". That safety check is why the key belongs in your secrets manager.' },
    { t: 'read', h: 'A production docker compose',
      body: 'This is the shape most teams run: n8n, Postgres and a volume, with secrets in a `.env` file that is not in git. Put Caddy or nginx in front for HTTPS.',
      code: 'services:\n  postgres:\n    image: postgres:16\n    environment:\n      POSTGRES_USER: n8n\n      POSTGRES_PASSWORD: ${PG_PASSWORD}\n      POSTGRES_DB: n8n\n    volumes: [pg_data:/var/lib/postgresql/data]\n  n8n:\n    image: docker.n8n.io/n8nio/n8n:3.6.8   # pin an exact version\n    ports: ["5678:5678"]\n    environment:\n      DB_TYPE: postgresdb\n      DB_POSTGRESDB_HOST: postgres\n      DB_POSTGRESDB_DATABASE: n8n\n      DB_POSTGRESDB_USER: n8n\n      DB_POSTGRESDB_PASSWORD: ${PG_PASSWORD}\n      N8N_ENCRYPTION_KEY: ${N8N_ENCRYPTION_KEY}\n      N8N_WEBHOOK_URL: https://auto.acme.io/\n      GENERIC_TIMEZONE: Europe/Berlin\n    volumes: [n8n_data:/home/node/.n8n]\n    depends_on: [postgres]\nvolumes: { n8n_data: {}, pg_data: {} }', lang: 'YAML' },
    { t: 'quiz', kind: 'multi', q: 'Which settings belong in a production n8n setup?',
      options: ['A volume mounted at `/home/node/.n8n`', 'A fixed `N8N_ENCRYPTION_KEY` stored as a secret', '`DB_TYPE=postgresdb`', 'Using the `latest` image tag so updates happen by themselves'], answer: [0, 1, 2],
      why: 'Persist the data folder, pin the key, and use Postgres. Pin the image version too, and upgrade on purpose after reading the release notes.',
      whyNot: { 3: '`latest` can jump a major version (2.x to 3.x removed nodes and changed defaults) on any restart. Pin a version and upgrade deliberately.' } },
    { t: 'check', h: 'Make it real: a backup you have tested',
      body: 'A backup you have never restored is a hope, not a backup. Do this once on your own machine.',
      code: 'docker exec n8n n8n export:workflow --backup --output=/home/node/backup/workflows/\ndocker exec n8n n8n export:credentials --backup --output=/home/node/backup/credentials/\ndocker cp n8n:/home/node/backup ./n8n-backup-$(date +%F)\ndocker exec n8n cat /home/node/.n8n/config   # store this key in your password manager', lang: 'bash',
      items: ['n8n runs with a named volume at /home/node/.n8n', 'You saved the encryption key somewhere safe, outside the server', 'You exported workflows and credentials to the host', 'You restored them into a second, fresh instance and a credential worked'] },
    { t: 'recap', points: ['Everything lives in `/home/node/.n8n`: mount a [[Docker volume]] there.', 'The [[encryption key]] unlocks credentials. Pin it with `N8N_ENCRYPTION_KEY`.', 'Back up with `export:workflow --backup` and `export:credentials --backup`, and test the restore.', 'Production: Postgres, HTTPS via a proxy, `N8N_WEBHOOK_URL`, a pinned version.'],
      cheat: [['-v n8n_data:/home/node/.n8n', 'persist data'], ['n8n export:workflow --backup --output=<dir>', 'export every workflow, one file each'], ['n8n import:credentials --separate --input=<dir>', 'import a folder of credential files'], ['cat /home/node/.n8n/config', 'see the encryption key']] }
  ]
};

/* ---------- Lesson 11: queue mode ---------- */
const N3_DUR = 6;
const N3_cap = v => v.workers * v.conc * 60 / N3_DUR;

const N3_scale = {
  id: 'scaling', title: 'Queue mode and workers', mins: 7, needs: 'self-host',
  goal: 'size a queue-mode setup with Redis, workers and concurrency, and know what happens when a worker dies.',
  cards: [
    { t: 'read', h: 'Black Friday: 1,200 orders a minute',
      body: 'One n8n process handles webhooks, the editor and every execution. On a busy day the editor freezes and webhooks time out.\n\n[[queue mode]] splits the work. The **main** instance takes triggers and webhooks and puts each execution on a [[Redis]] queue. [[worker|Workers]] pull jobs from the queue and run them. All of them share one [[Postgres]] database.\n\nNeed more power? Add workers. Each runs several jobs at once: its [[concurrency]].',
      code: '# every process, same settings:\nEXECUTIONS_MODE=queue\nQUEUE_BULL_REDIS_HOST=redis\nDB_TYPE=postgresdb\nN8N_ENCRYPTION_KEY=<same key everywhere>\n\nn8n                         # main: editor, triggers, webhooks\nn8n worker --concurrency=10 # one or more workers\nn8n webhook                 # optional: extra webhook processors', lang: 'bash' },
    { t: 'viz', h: 'One webhook, through the queue', body: '600 webhooks per minute. Each execution takes 6 seconds.',
      nodes: {
        hook: { x: 90, y: 110, label: 'Webhooks', sub: '600 / min', kind: 'a' },
        main: { x: 280, y: 110, label: 'n8n main', w: 130, sub: 'enqueue', kind: 'b' },
        redis: { x: 470, y: 110, shape: 'db', w: 120, label: 'Redis', sub: 'queue', kind: 'e' },
        w1: { x: 670, y: 60, label: 'worker 1', w: 140, sub: 'conc 10', kind: 'c' },
        w2: { x: 670, y: 170, label: 'worker 2', w: 140, sub: 'conc 10', kind: 'c' },
        pg: { x: 470, y: 300, shape: 'db', w: 130, label: 'Postgres', sub: 'results', kind: 'd' }
      },
      edges: [['hook', 'main'], ['main', 'redis', 'job id'], ['redis', 'w1'], ['redis', 'w2'], ['w1', 'pg'], ['w2', 'pg']],
      steps: [
        { cap: 'A webhook arrives. The main instance answers fast and pushes the execution id onto the Redis queue.', do: [['send', 'hook', 'main', 'POST'], ['send', 'main', 'redis', 'job']] },
        { cap: 'A free worker pulls the job, loads the workflow from Postgres and runs it.', do: [['send', 'redis', 'w1', 'job'], ['set', 'w1', { state: 'active' }]] },
        { cap: 'The worker writes the execution result to Postgres. The editor reads it from there.', do: [['send', 'w1', 'pg', 'result'], ['set', 'pg', { state: 'ok' }]] },
        { cap: 'Capacity: 2 workers × 10 at once, 6 s each, gives 20 / 6 ≈ 3.3 jobs per second, which is 200 a minute.', do: [['var', 'capacity', '200 / min'], ['var', 'arriving', '600 / min']] },
        { cap: '600 arrive, 200 finish. The queue grows by 400 a minute and the wait gets longer and longer.', do: [['set', 'redis', { state: 'bad', sub: '+400 / min' }], ['set', 'w1', { state: 'warn' }], ['set', 'w2', { state: 'warn' }]] },
        { cap: 'Add 4 workers. 6 × 10 / 6 s = 10 a second = 600 a minute. The queue stays flat.', do: [['add', 'w3', { x: 670, y: 280, label: 'workers 3-6', w: 140, sub: 'conc 10 each', kind: 'c', state: 'ok' }], ['link', 'redis', 'w3'], ['set', 'redis', { state: 'ok', sub: 'flat' }], ['var', 'capacity', '600 / min']] }
      ],
      predict: { at: 4, q: '2 workers at concurrency 10, each job 6 s, 600 jobs a minute arriving. Can it keep up?', options: ['No: it finishes 200 a minute, so the queue grows', 'Yes: 20 slots is plenty', 'Yes, Redis speeds the jobs up', 'Only if jobs are under 1 second'], answer: 0, why: 'Capacity is workers × concurrency ÷ job time: 2 × 10 ÷ 6 s ≈ 3.3 a second, about 200 a minute. 400 a minute pile up in Redis.' } },
    { t: 'quiz', kind: 'fill', q: 'Start a worker that runs up to 5 executions at once:',
      pre: 'n8n worker --', post: '=5', answer: ['concurrency'], placeholder: 'flag',
      why: '`--concurrency` sets how many jobs one worker runs in parallel. The default is 10.' },
    { t: 'cmds', list: ['EXECUTIONS_MODE', 'n8n worker', 'n8n webhook', 'QUEUE_BULL_REDIS_HOST', 'N8N_CONCURRENCY_PRODUCTION_LIMIT'] },
    { t: 'play', kind: 'controls', h: 'Try it: size the cluster',
      body: 'Each execution takes **6 s**. Keep the queue flat. Watch the capacity line in the readout.',
      size: [800, 290],
      init: () => ({ v: { rate: 300, workers: 2, conc: 10 }, killed: false, lost: 0 }),
      controls: [
        { id: 'rate', type: 'range', label: 'Arriving', min: 60, max: 1500, step: 60, value: 300, unit: ' / min' },
        { id: 'workers', type: 'range', label: 'Workers', min: 1, max: 12, value: 2 },
        { id: 'conc', type: 'range', label: 'Concurrency per worker', min: 1, max: 30, value: 10 },
        { id: 'kill', type: 'button', label: 'Kill a worker', tone: 'bad', run(s) { if (s.v.workers > 1) { s.v.workers--; s.killed = true; s.lost = Math.min(s.v.conc, 10); } } }
      ],
      readout: s => { const c = N3_cap(s.v), g = s.v.rate - c; return [['Capacity', Math.round(c) + ' / min'], ['Queue', g > 0 ? 'grows ' + Math.round(g) + ' / min' : 'flat'], ['Memory per worker', s.v.conc > 20 ? 'high: OOM risk' : 'ok'], ['Last crash', s.killed ? 'up to ' + s.lost + ' running jobs crashed; queued jobs safe in Redis' : '–']]; },
      view: s => {
        const c = N3_cap(s.v), ok = c >= s.v.rate, nodes = {
          hook: { x: 90, y: 120, label: 'Webhooks', sub: s.v.rate + ' / min', kind: 'a' },
          main: { x: 270, y: 120, label: 'n8n main', w: 130, sub: 'enqueue', kind: 'b' },
          redis: { x: 450, y: 120, shape: 'db', w: 130, label: 'Redis', sub: ok ? 'queue flat' : '+' + Math.round(s.v.rate - c) + ' / min', kind: 'e', state: ok ? 'ok' : 'bad' },
          pg: { x: 450, y: 245, shape: 'db', w: 130, label: 'Postgres', sub: 'results', kind: 'd' }
        }, edges = [['hook', 'main'], ['main', 'redis']];
        const shown = Math.min(s.v.workers, 4);
        for (let i = 0; i < shown; i++) { nodes['w' + i] = { x: 680, y: 40 + i * 75, h: 46, w: 170, label: i === 3 && s.v.workers > 4 ? 'workers 4-' + s.v.workers : 'worker ' + (i + 1), sub: 'conc ' + s.v.conc, kind: 'c', state: s.v.conc > 20 ? 'warn' : ok ? 'ok' : 'warn' }; edges.push(['redis', 'w' + i]); }
        return { nodes, edges, vars: { capacity: Math.round(c) + '/min' } };
      },
      goals: [
        { text: 'Handle 600 executions a minute with a flat queue', check: s => s.v.rate >= 600 && N3_cap(s.v) >= s.v.rate, solve: [{ rate: 600, workers: 6 }] },
        { text: 'Survive a 1,200 / min spike with concurrency at most 10', check: s => s.v.rate >= 1200 && s.v.conc <= 10 && N3_cap(s.v) >= s.v.rate, solve: [{ rate: 1200, workers: 12, conc: 10 }] },
        { text: 'Kill a worker during the spike and read what happens to the jobs', check: s => s.killed && s.v.rate >= 1200, solve: ['kill'] }
      ],
      hints: ['Capacity per minute = workers × concurrency × 60 ÷ 6.', 'At concurrency 10, one worker does 100 a minute.', 'Use the red button while the spike is on.'],
      done: 'You could also hit 1,200 with 4 workers at concurrency 30, but each worker then holds 30 runs in memory. Scale out first; scale up with care.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** queue mode on SQLite (not supported); a worker started with a different encryption key (it cannot read credentials); running `n8n worker` without `EXECUTIONS_MODE=queue`.\n\n**Best practice:** every process shares the same Postgres, Redis and key, and the same n8n version. Scale workers on queue length. Add `n8n webhook` processors when webhook traffic alone is heavy.',
      points: ['Capacity ≈ workers × concurrency ÷ average run time', 'Long Wait nodes do not hold a worker; they are parked in the database', 'Upgrade main and workers together'] },
    { t: 'quiz', q: 'A worker crashes. What happens to executions still waiting in the Redis queue?',
      options: ['They stay queued and other workers pick them up', 'They are deleted with the worker', 'The main instance runs them itself', 'Redis returns them to the caller as errors'], answer: 0,
      why: 'Jobs in Redis belong to no worker until one takes them. The jobs that crashed worker was running are the ones at risk; check them in Executions.',
      whyNot: { 1: 'Only the worker process is gone. The queue is in Redis.', 2: 'In queue mode the main instance only enqueues. Workers run jobs.', 3: 'Webhook callers already got their reply. The jobs simply wait for a worker.' } },
    { t: 'recap', points: ['[[queue mode]]: main enqueues, [[Redis]] holds jobs, [[worker|workers]] run them.', 'Capacity = workers × concurrency ÷ run time. Keep it above the arrival rate.', 'All processes share Postgres, Redis, the key and the version.', 'Queued jobs survive a worker crash; running ones may not.'],
      cheat: [['EXECUTIONS_MODE=queue', 'turn on queue mode (every process)'], ['n8n worker --concurrency=10', 'start a worker'], ['n8n webhook', 'extra webhook processor'], ['QUEUE_BULL_REDIS_HOST=redis', 'where the queue lives']] }
  ]
};

const N3 = { title: 'Production: errors, reuse and hosting', desc: 'Stage 3. Retry and route failures, reuse logic with sub-workflows, self-host in Docker with backups, and scale with queue mode.', lessons: [N3_errors, N3_sub, N3_self, N3_scale] };
