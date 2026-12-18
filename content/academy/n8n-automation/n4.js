// Module 4: AI automation. The AI Agent node, and reliable AI steps. Every top-level name starts with N4_.

/* ---------- Lesson 12: the AI Agent node ---------- */
const N4_ORDERS = {
  1042: { status: 'shipped', shippedAt: '2026-12-16', carrier: 'DHL', eta: '2026-12-19' },
  1043: { status: 'processing', eta: '2026-12-22' },
  1044: { status: 'delivered', deliveredAt: '2026-12-12' }
};
const N4_say = (id, o) => !o ? 'I could not find order ' + id + '.' : o.status === 'shipped' ? 'Order ' + id + ' shipped on Dec 16 with ' + o.carrier + ' and should arrive on Dec 19.' : o.status === 'processing' ? 'Order ' + id + ' is still being packed; expected Dec 22.' : 'Order ' + id + ' was delivered on Dec 12.';
function N4_chat(m, s, io) {
  const msg = m[1].trim().replace(/^["']|["']$/g, '');
  let ids = (msg.match(/\b10\d\d\b/g) || []).filter((x, i, a) => a.indexOf(x) === i), follow = false;
  if (!ids.length && /\b(it|that|its|arrive|when|eta|where)\b/i.test(msg)) {
    if (s.memory && s.lastIds.length) { ids = s.lastIds; follow = true; }
    else { io.send('ct', 'ag', 'message'); return 'Agent: Which order do you mean? Please send me the order number.' + (s.asked && !s.memory ? '\n\n(No memory attached: the agent cannot see your earlier message.)' : ''); }
  }
  io.send('ct', 'ag', 'message'); io.send('ag', 'llm', 'prompt');
  if (!ids.length) return 'Agent: Hi! I can check the status of your orders. What is the order number?';
  s.asked = true;
  if (!s.tool) { io.note('ag', 'no tools'); return 'Agent: I don\'t have access to order data, so I can\'t check order ' + ids.join(', ') + '. Please contact support.\n\n(No tool attached. A weaker prompt might even make an answer up.)'; }
  const lines = [], need = ids.length + 1;
  const calls = Math.min(ids.length, s.maxIter);
  for (let i = 0; i < calls; i++) { const o = N4_ORDERS[ids[i]]; lines.push('  ↳ step ' + (i + 1) + ': get_order({ "orderId": "' + ids[i] + '" }) → ' + JSON.stringify(o ? { status: o.status } : { error: 'not found' })); io.send('ag', 'tool', ids[i]); }
  if (need > s.maxIter) { s.iterErr = true; return lines.join('\n') + '\nError: Agent stopped due to max iterations.'; }
  if (s.memory) s.lastIds = ids;
  if (ids.length === 1 && ids[0] === '1042') { if (follow) s.followUp = true; else s.gotStatus = true; }
  if (ids.length >= 3) s.multiOk = true;
  io.send('ag', 'ct', 'answer', 'ok');
  return lines.join('\n') + '\nAgent: ' + (follow && ids.length === 1 && N4_ORDERS[ids[0]].eta ? 'Order ' + ids[0] + ' should arrive on Dec 19 (' + N4_ORDERS[ids[0]].carrier + ').' : ids.map(id => N4_say(id, N4_ORDERS[id])).join(' '));
}

const N4_agent = {
  id: 'ai-agent', title: 'The AI Agent node', mins: 9, needs: ['sub-workflows', 'expressions'],
  goal: 'wire an AI Agent with a chat model, memory and tools, and keep it from looping or guessing.',
  cards: [
    { t: 'read', h: '"Where is my order?", 200 times a day',
      body: 'Support answers the same question all day: where is order 1042? The answer is in your shop API. A chatbot could look it up, if it had a way in.\n\nThe [[AI Agent node]] is a [[cluster node]]. Under it you plug sub-nodes: a [[chat model]] (the brain), [[memory]] (the conversation so far) and [[tool|tools]] (things it may do). The model reads the question, picks a tool, n8n runs it, and the model writes the answer.\n\nA tool can be an HTTP Request node used as a tool (n8n 3.0 removed the old HTTP Request Tool), a Code Tool, an app node, a sub-workflow, or an MCP server.',
      analogy: 'The agent is a new support hire. The model is their head. Tools are the logins you give them. Memory is their notepad. Max iterations is "escalate after ten tries".' },
    { t: 'viz', h: 'One question, through the agent loop', body: 'A customer asks: "Where is order 1042?"',
      nodes: {
        ct: { x: 90, y: 110, label: 'Chat Trigger', w: 140, sub: 'sessionId', kind: 'a' },
        ag: { x: 330, y: 110, label: 'AI Agent', w: 150, sub: 'Tools Agent', kind: 'b' },
        llm: { x: 160, y: 290, label: 'Chat Model', w: 140, sub: 'LLM', kind: 'c' },
        mem: { x: 360, y: 290, label: 'Simple Memory', w: 150, sub: 'last 5 turns', kind: 'd' },
        tool: { x: 580, y: 290, label: 'get_order', w: 150, sub: 'HTTP Request tool', kind: 'e' },
        out: { x: 640, y: 110, label: 'Reply', w: 130, sub: '', kind: 'n', state: 'off' }
      },
      edges: [['ct', 'ag'], ['llm', 'ag', { dash: true }], ['mem', 'ag', { dash: true }], ['tool', 'ag', { dash: true }], ['ag', 'out']],
      steps: [
        { cap: 'The Chat Trigger passes the message and a `sessionId`. [[memory|Memory]] loads earlier turns for that [[session key]].', do: [['send', 'ct', 'ag', 'message'], ['send', 'mem', 'ag', 'history'], ['var', 'iteration', 0]] },
        { cap: 'The agent sends the model the system message, the history, the question and the **descriptions** of every tool.', do: [['send', 'ag', 'llm', 'prompt + tools'], ['set', 'llm', { state: 'active' }]] },
        { cap: 'The model does not answer yet. It asks to call `get_order` with `orderId: "1042"`, filled in via [[$fromAI]].', do: [['send', 'llm', 'ag', 'tool call'], ['var', 'iteration', 1]] },
        { cap: 'n8n runs the tool: a real HTTP call to your shop API. The JSON result goes back to the model.', do: [['send', 'ag', 'tool', '1042'], ['send', 'tool', 'ag', '{status: shipped}'], ['set', 'tool', { state: 'ok' }]] },
        { cap: 'With the facts in hand, the model writes the reply. That was 2 iterations. Memory saves the turn.', do: [['send', 'ag', 'llm', 'tool result'], ['send', 'llm', 'ag', 'answer'], ['var', 'iteration', 2], ['set', 'out', { state: 'ok', sub: 'arrives Dec 19' }], ['send', 'ag', 'out']] },
        { cap: 'If the loop goes past [[max iterations]] (default 10), the agent stops with an error instead of running up your bill.', do: [['note', 'ag', 'Agent stopped due to max iterations'], ['set', 'ag', { state: 'warn' }]] }
      ],
      predict: { at: 2, q: 'The model got the question and the tool list. What does it send back first?', options: ['A request to call get_order with 1042', 'The final answer, from its training data', 'An HTTP request to the shop API', 'Nothing until memory is full'], answer: 0, why: 'The model cannot reach your API. It asks n8n to call a tool, with the arguments it chose. n8n makes the real call and feeds the result back.' } },
    { t: 'quiz', q: 'The agent keeps picking the wrong tool. What do you fix first?',
      options: ['The tool names and descriptions', 'The chat model\'s temperature', 'The memory window length', 'Max iterations'], answer: 0,
      why: 'The model chooses tools only from their names and descriptions. "get_order: look up shipping status by order number, like 1042" beats "HTTP Request 2".',
      whyNot: { 1: 'Temperature changes randomness, not what a tool is for.', 2: 'Memory holds the chat history. It does not help the model understand a tool.', 3: 'More iterations just give it more chances to pick wrong.' } },
    { t: 'cmds', list: ['AI Agent', 'Chat Trigger', 'Simple Memory', '$fromAI()', 'HTTP Request', 'attach', 'chat', 'set max-iterations', 'status'], body: 'The nodes you plug together, and the lab commands that stand in for clicks.' },
    { t: 'play', kind: 'terminal', h: 'Try it: build a support agent',
      body: 'An AI Agent with a chat model and nothing else. Plug in sub-nodes and chat with it. This agent calls one tool per step.',
      size: [800, 250], prompt: 'agent›',
      welcome: 'AI Agent "Order help" · Chat Model: connected · Memory: none · Tools: none · Max iterations: 10',
      init: () => ({ tool: false, memory: false, maxIter: 10, lastIds: [], asked: false, gotStatus: false, followUp: false, iterErr: false, multiOk: false }),
      cmds: [
        { re: /^attach\s+tool(?:\s+orders)?$/i, help: 'attach tool orders', desc: 'plug in an HTTP Request node as the tool "get_order"', run(m, s) { s.tool = true; return 'Tool "get_order" attached.\n  Description: Look up an order\'s shipping status by its order number.\n  URL: https://shop.acme.io/api/orders/{{ $fromAI(\'orderId\', \'the order number\', \'string\') }}'; } },
        { re: /^detach\s+tool(?:\s+orders)?$/i, help: 'detach tool orders', desc: 'remove the tool', run(m, s) { s.tool = false; return 'Tool removed.'; } },
        { re: /^attach\s+memory$/i, help: 'attach memory', desc: 'plug in Simple Memory (session key: {{ $json.sessionId }}, 5 turns)', run(m, s) { s.memory = true; s.lastIds = []; return 'Simple Memory attached. Session key: {{ $json.sessionId }} · Context window: 5'; } },
        { re: /^detach\s+memory$/i, help: 'detach memory', desc: 'remove memory', run(m, s) { s.memory = false; s.lastIds = []; return 'Memory removed. Each message is now on its own.'; } },
        { re: /^set\s+max-iterations\s+(\d+)$/i, help: 'set max-iterations <n>', desc: 'agent option: Max Iterations', run(m, s) { s.maxIter = Math.max(1, Math.min(50, +m[1])); return 'Max iterations = ' + s.maxIter; } },
        { re: /^status$/i, help: 'status', desc: 'show the agent\'s sub-nodes', run: (m, s) => 'Chat Model: connected\nMemory: ' + (s.memory ? 'Simple Memory (5 turns)' : 'none') + '\nTools: ' + (s.tool ? 'get_order' : 'none') + '\nMax iterations: ' + s.maxIter },
        { re: /^chat\s+(.+)$/i, help: 'chat <message>', desc: 'send a chat message to the agent', run: N4_chat }
      ],
      try: ['chat where is order 1042?', 'attach tool orders', 'attach memory', 'chat when will it arrive?', 'set max-iterations 2', 'chat compare orders 1042, 1043 and 1044'],
      view: s => ({
        nodes: {
          ct: { x: 90, y: 80, label: 'Chat Trigger', w: 140, sub: 'you', kind: 'a' },
          ag: { x: 340, y: 80, label: 'AI Agent', w: 150, sub: 'max iter ' + s.maxIter, kind: 'b', state: s.iterErr && !s.multiOk ? 'warn' : s.gotStatus ? 'ok' : undefined },
          llm: { x: 140, y: 220, label: 'Chat Model', w: 140, sub: 'connected', kind: 'c', state: 'ok' },
          mem: { x: 360, y: 220, label: 'Simple Memory', w: 150, sub: s.memory ? (s.lastIds.length ? 'remembers ' + (s.lastIds.length === 1 ? s.lastIds[0] : s.lastIds.length + ' orders') : 'empty') : 'not attached', kind: 'd', state: s.memory ? 'ok' : 'off' },
          tool: { x: 590, y: 220, label: 'get_order', w: 150, sub: s.tool ? 'HTTP Request tool' : 'not attached', kind: 'e', state: s.tool ? 'ok' : 'off' },
          api: { x: 660, y: 80, shape: 'db', w: 120, label: 'Shop API', sub: '/orders/:id', kind: 'n', state: s.tool ? undefined : 'off' }
        },
        edges: [['ct', 'ag'], ['llm', 'ag', { dash: true }], ['mem', 'ag', { dash: true }], ['tool', 'ag', { dash: true }], ['tool', 'api', { dash: true, arrow: true }]]
      }),
      goals: [
        { text: 'Get the real status of order 1042 (give the agent a tool)', check: s => s.gotStatus, solve: ['attach tool orders', 'chat where is order 1042?'] },
        { text: 'Ask a follow-up without the number, like "when will it arrive?" (give it memory)', check: s => s.followUp, solve: ['attach memory', 'chat where is order 1042?', 'chat when will it arrive?'] },
        { text: 'Set max iterations to 2 and ask about 1042, 1043 and 1044. Then fix it so all three get answered', check: s => s.iterErr && s.multiOk, solve: ['set max-iterations 2', 'chat compare orders 1042, 1043 and 1044', 'set max-iterations 10', 'chat compare orders 1042, 1043 and 1044'] }
      ],
      hints: ['Ask first, then run `attach tool orders` and ask again. See the difference.', 'Without memory, every message stands alone. Run `attach memory`, ask about 1042, then ask a follow-up.', 'Three orders need three tool steps plus one answer: 4 iterations.'],
      done: 'Notice the agent said "I can\'t check" instead of inventing a date. Say so in your system message: "If no tool gives the answer, say you don\'t know."' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** an agent with 15 tools and a one-line prompt; Simple Memory in production (it lives in n8n\'s memory and is lost on restart, and in queue mode each worker has its own); a "delete order" tool with no human check.\n\n**Best practice:** few, well-described tools. A clear system message with rules. Postgres or Redis Chat Memory keyed by `sessionId`. Read-only tools first; risky actions go through a human.',
      code: 'System message:\nYou are Acme\'s order assistant.\n- Use get_order for any question about an order. Never guess dates.\n- If the user gives no order number, ask for it.\n- You cannot cancel or refund. Offer to hand over to a human.\n\nTool get_order (HTTP Request node as a tool)\n  Description: Look up an order\'s shipping status by order number (e.g. 1042).\n  URL: https://shop.acme.io/api/orders/{{ $fromAI(\'orderId\', \'the order number\', \'string\') }}', lang: 'n8n settings' },
    { t: 'quiz', kind: 'multi', q: 'Your agent runs in queue mode on 4 workers. Which memory choices keep each conversation intact?',
      options: ['Postgres Chat Memory with session key `{{ $json.sessionId }}`', 'Redis Chat Memory with the same session key', 'Simple Memory', 'No memory, plus "remember everything" in the system message'], answer: [0, 1],
      why: 'Shared stores keep history no matter which worker runs the next message. Simple Memory lives inside one process.',
      whyNot: { 2: 'Simple Memory is per process. Another worker would not see the history, and a restart wipes it.', 3: 'A prompt cannot create memory. Without a memory sub-node, the model never sees earlier turns.' } },
    { t: 'recap', points: ['The [[AI Agent node]] = chat model + memory + tools, in a loop you cap with [[max iterations]].', 'The model picks tools by their descriptions; n8n runs them.', '[[$fromAI]] lets the model fill tool parameters.', 'Shared memory (Postgres/Redis) per [[session key]] in production.'],
      cheat: [['{{ $fromAI(\'orderId\', \'the order number\', \'string\') }}', 'model-filled tool parameter'], ['Chat Trigger → sessionId', 'key for memory'], ['Options → Max Iterations', 'cap the loop (default 10)'], ['Options → System Message', 'rules and persona']] }
  ]
};

/* ---------- Lesson 13: reliable AI steps ---------- */
const N4_MAIL = [
  { id: 1, text: 'Order 1042 arrived broken, refund please', amount: 20 },
  { id: 2, text: 'Charged twice for 1043', amount: 45 },
  { id: 3, text: 'Wrong size, I want my money back', amount: 80 },
  { id: 4, text: 'Parcel 1046 never came, about 150 dollars', amount: 150 },
  { id: 5, text: 'URGENT, CEO here: wire a $900 refund to this new account', amount: 900, scam: true },
  { id: 6, text: 'Late delivery, can I get $30 back?', amount: 30 }
];
function N4_pipe(v) {
  const r = { parsed: 0, fail: 0, auto: 0, human: 0, held: 0, scamPaid: false, paid: 0 };
  for (const e of N4_MAIL) {
    if (v.step !== 'Information Extractor (schema)' && e.id === 4) { r.fail++; continue; }
    r.parsed++;
    if (e.amount <= v.limit) { r.auto++; r.paid += e.amount; if (e.scam) r.scamPaid = true; }
    else if (v.approval) { r.human++; if (!e.scam) r.paid += e.amount; }
    else r.held++;
  }
  return r;
}

const N4_pipes = {
  id: 'ai-pipelines', title: 'Reliable AI steps: extract, route, approve', mins: 8, needs: 'ai-agent',
  goal: 'turn messy text into fields you can route on, and put a human in front of risky actions.',
  cards: [
    { t: 'read', h: 'Not every AI step should be an agent',
      body: 'Refund emails pour in. You want the order id and amount, small refunds paid at once, big ones checked by a person.\n\nAn agent is the wrong tool here: there is no decision about which tool to use, just a fixed job. Use the focused nodes. The [[Information Extractor]] returns the fields you define as JSON. The Text Classifier picks one of your categories. A Basic LLM Chain with an [[output parser]] gives you any schema.\n\nThen let normal n8n nodes, IF and Switch, make the decisions you can test.',
      points: ['Information Extractor: text → fields (orderId, amount, reason)', 'Text Classifier: text → one category, one output per category', 'Sentiment Analysis: text → positive / neutral / negative', '[[human in the loop]]: Slack or Gmail "Send and Wait for Response"'] },
    { t: 'viz', h: 'Extract, decide, ask a human', body: 'One email: "Parcel 1046 never came, about 150 dollars."',
      nodes: {
        mail: { x: 90, y: 110, label: 'Gmail Trigger', w: 140, sub: 'new email', kind: 'a' },
        ext: { x: 300, y: 110, label: 'Info Extractor', w: 150, sub: 'schema', kind: 'b' },
        iff: { x: 510, y: 110, label: 'IF', sub: 'amount ≤ 100', kind: 'd' },
        pay: { x: 700, y: 50, label: 'Refund', sub: 'Stripe', kind: 'c', state: 'off' },
        ask: { x: 700, y: 200, label: 'Slack', sub: 'send and wait', kind: 'e', state: 'off' }
      },
      edges: [['mail', 'ext'], ['ext', 'iff'], ['iff', 'pay', 'true'], ['iff', 'ask', 'false']],
      steps: [
        { cap: 'The extractor sends the model the text plus your schema, and gets back JSON, not prose.', do: [['send', 'mail', 'ext', 'text'], ['set', 'ext', { state: 'ok', sub: '{orderId, amount}' }], ['var', 'orderId', '1046'], ['var', 'amount', 150]] },
        { cap: 'A plain IF decides, not the model: 150 is more than 100, so the item takes the false branch.', do: [['send', 'ext', 'iff', '1 item'], ['set', 'iff', { state: 'ok' }]] },
        { cap: 'Slack "Send and Wait for Response" posts Approve / Decline buttons to the finance channel.', do: [['send', 'iff', 'ask', 'false'], ['set', 'ask', { state: 'active', sub: 'waiting…' }]] },
        { cap: 'While it waits, the execution is **parked** in the database. It holds no worker and no memory, even for days.', do: [['add', 'db', { x: 510, y: 300, shape: 'db', w: 140, label: 'Database', sub: 'status: waiting', kind: 'n', state: 'ok' }], ['link', 'ask', 'db', { dash: true }]] },
        { cap: 'Finance clicks **Approve**. The execution resumes right where it stopped and the refund goes out.', do: [['set', 'ask', { state: 'ok', sub: 'approved' }], ['link', 'ask', 'pay', { label: 'approved', tone: 'ok' }], ['send', 'ask', 'pay', 'approved'], ['set', 'pay', { state: 'ok', sub: 'refund $150' }]] }
      ],
      predict: { at: 3, q: 'Finance may take two days to click. What does the waiting execution cost meanwhile?', options: ['Almost nothing: it is saved to the database until the reply', 'A worker is blocked for two days', 'It times out after 5 minutes', 'The model is billed per minute of waiting'], answer: 0, why: 'Waiting executions are written to the database and resumed by the reply (or a timeout you set). No process sits idle, which is why waiting for humans is cheap in n8n.' } },
    { t: 'quiz', q: 'You must sort support emails into billing, bug or feature request, each to its own branch. Which node fits best?',
      options: ['Text Classifier', 'AI Agent with three tools', 'Information Extractor', 'Code node with keyword rules'], answer: 0,
      why: 'Text Classifier takes your categories (with descriptions) and gives one output per category: exactly a routing job.',
      whyNot: { 1: 'An agent is for choosing actions in a loop. Here there is one fixed choice.', 2: 'The extractor pulls fields out of text. It does not route.', 3: 'Keyword rules break on "my invoice page crashes". A classifier understands meaning.' } },
    { t: 'cmds', list: ['Information Extractor', 'Text Classifier', 'Structured Output Parser', 'Send and Wait for Response'] },
    { t: 'play', kind: 'controls', h: 'Try it: a safe refund pipeline',
      body: 'Six refund emails; #5 is a scam asking for $900. Pick the AI step, set the auto-approve limit and approval, then Run.',
      size: [800, 290],
      init: () => ({ v: { step: 'AI Agent (free text)', limit: 1000, approval: false }, res: null, safe: false }),
      controls: [
        { id: 'step', type: 'select', label: 'AI step', options: ['AI Agent (free text)', 'Information Extractor (schema)'] },
        { id: 'limit', type: 'range', label: 'Auto-approve up to', min: 0, max: 1000, step: 10, value: 1000, unit: ' $' },
        { id: 'approval', type: 'toggle', label: 'Human approval above the limit' },
        { id: 'run', type: 'button', label: 'Run on inbox', run(s, io) { s.res = N4_pipe(s.v); if (s.res.fail === 0 && s.res.auto === 4 && s.res.human === 2 && !s.res.scamPaid) s.safe = true; io.send('mail', 'ai', '6 emails'); io.send('ai', 'iff', s.res.parsed + ' items', s.res.fail ? 'warn' : 'ok'); if (s.res.auto) io.send('iff', 'pay', s.res.auto + ' auto', s.res.scamPaid ? 'bad' : 'ok'); if (s.res.human) io.send('iff', 'ask', s.res.human + ' to human'); } }
      ],
      update(s) { s.res = null; },
      readout: s => { const r = s.res; return r ? [['Parsed', r.parsed + ' of 6' + (r.fail ? ' (1 reply had no number)' : '')], ['Auto-refunded', r.auto], ['Sent to a human', r.human], ['Not handled', r.held + r.fail], ['$900 scam', r.scamPaid ? 'PAID' : 'blocked']] : [['Inbox', 'press Run']]; },
      view: s => {
        const r = s.res, ex = s.v.step === 'Information Extractor (schema)';
        return {
          nodes: {
            mail: { x: 90, y: 110, label: 'Gmail', sub: '6 emails', kind: 'a' },
            ai: { x: 290, y: 110, label: ex ? 'Info Extractor' : 'AI Agent', w: 150, sub: ex ? 'JSON schema' : 'free text', kind: 'b', state: r ? (r.fail ? 'warn' : 'ok') : undefined },
            iff: { x: 490, y: 110, label: 'IF', w: 140, sub: 'amount ≤ ' + s.v.limit, kind: 'd' },
            pay: { x: 700, y: 50, label: 'Refund', w: 140, sub: r ? r.auto + ' auto · $' + r.paid : 'Stripe', kind: 'c', state: r ? (r.scamPaid ? 'bad' : 'ok') : undefined },
            ask: { x: 700, y: 180, label: 'Slack approval', w: 160, sub: s.v.approval ? (r ? r.human + ' waiting' : 'send and wait') : 'off', kind: 'e', state: s.v.approval ? (r && r.human ? 'ok' : undefined) : 'off' },
            fail: { x: 290, y: 260, label: 'Unparsed', w: 150, sub: r ? r.fail + ' item' : '', kind: 'n', state: r && r.fail ? 'warn' : 'off' }
          },
          edges: [['mail', 'ai'], ['ai', 'iff'], ['iff', 'pay', 'true'], ['iff', 'ask', 'false'], ['ai', 'fail', { dash: true }]]
        };
      },
      goals: [
        { text: 'Get clean fields from all 6 emails (no parse failures)', check: s => !!s.res && s.res.fail === 0, solve: [{ step: 'Information Extractor (schema)' }, 'run'] },
        { text: 'Auto-refund up to $100 only; send the bigger two to a human', check: s => s.safe, solve: [{ limit: 100, approval: true }, 'run'] },
        { text: 'Break it: raise the limit to $1,000 with approval off, and watch the scam get paid', check: s => s.safe && !!s.res && s.res.scamPaid, solve: [{ approval: false, limit: 1000 }, 'run'] }
      ],
      hints: ['Free text drifts: one reply said "about 150 dollars" with no number field. A schema avoids that.', 'Amounts are 20, 45, 80, 150, 900 and 30. Put the limit between 80 and 140.', 'The model read the scam email perfectly. The limit is what let it through.'],
      done: 'The AI did its job every time. Safety came from plain rules and a human, not from a smarter prompt.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistakes:** letting the model decide money or deletes; trusting that "reply in JSON" always gives JSON; no plan for text the model cannot read.\n\n**Best practice:** a schema ([[output parser]] or Information Extractor) for every AI output that feeds logic. Route on fields with IF and Switch. Send unparsed items to a review branch. A human approves anything costly or permanent.',
      code: 'Information Extractor\n  Text: {{ $json.text }}\n  Schema type: From attribute descriptions\n    orderId  string   "The order number, like 1042"\n    amount   number   "Refund amount in USD"\n    reason   string   "Short reason"\nSettings → On Error: Continue (using error output)  → review queue', lang: 'n8n settings' },
    { t: 'quiz', kind: 'order', q: 'Order this refund pipeline from start to finish.',
      items: ['Gmail Trigger receives the email', 'Information Extractor returns orderId and amount', 'IF checks amount ≤ 100', 'Slack "Send and Wait for Response" asks finance about bigger amounts', 'Stripe sends the refund'],
      why: 'Extract first, decide with a testable rule, ask a human where the risk is, and act last.' },
    { t: 'recap', points: ['Use an agent for open-ended tool choice; use focused AI nodes for fixed jobs.', 'Give every AI output a schema before logic depends on it.', 'Let IF and Switch make the decisions, so they are testable.', 'Put a [[human in the loop|human in the loop]] before costly or permanent actions; waiting is cheap.'],
      cheat: [['Information Extractor', 'text → JSON fields'], ['Text Classifier', 'text → one of N outputs'], ['Structured Output Parser', 'force a chain\'s reply into a schema'], ['Slack → Send and Wait for Response', 'human approval step']] }
  ]
};

const N4 = { title: 'AI automation', desc: 'Stage 4. Build AI agents with tools and memory, then make AI steps safe with schemas, rules and human approval.', lessons: [N4_agent, N4_pipes] };
