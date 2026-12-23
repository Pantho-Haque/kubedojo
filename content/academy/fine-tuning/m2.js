// Modules 2 and 3: measuring a model, then teaching it. Every loss in lesson 12's chart is read from v2's real train.log.
const M2_MARGIN = (n, p) => Math.round(196 * Math.sqrt(p * (1 - p) / n) * 10) / 10;
// Lesson 8: a score as a circle on a 0-100% ruler, inside the range that luck alone could give it.
const M2_X = p => 80 + 6.4 * Math.max(0, Math.min(100, p));
const M2_BAND = (nodes, id, n, p, y, kind) => { const m = M2_MARGIN(n, p / 100), a = M2_X(p - m), b = M2_X(p + m); nodes[id + 'r'] = N((a + b) / 2, y, '', { w: Math.max(8, b - a), h: 34, kind }); nodes[id] = N(M2_X(p), y, '', { shape: 'circle', w: 20, kind, state: 'active' }); };
const M2_APART = v => v.b - v.a > M2_MARGIN(v.n, v.a / 100) + M2_MARGIN(v.n, v.b / 100);
const M2_CASE = { v2: { city: 'New York', email: 'jane.doe@example.com', name: 'Jane Doe', street: '123 Main Street', zip: '10001' } };
const M2_WANT = ['name', 'email', 'address.street', 'address.city', 'address.zip'];

const M2 = {
  title: 'Measure before you change anything',
  desc: 'Exams, grading, and learning from wrong answers.',
  lessons: [
    // ------------------------------------------------------------------ 7
    { id: 'ft-exam', title: 'How an exam is run and graded', mins: 8, needs: 'ft-ask-model',
      goal: 'trace one exam case from its file to its score.',
      cards: [
        { t: 'read', h: 'Is v2 really better, or did we get lucky?',
          body: 'One good answer proves nothing. So we ask both models the same large set of questions and grade every answer the same way. That set is the [[exam]].\n\nYours has 726 cases in `modellab/exams/`: 322 commits, 200 completions, 120 bodies and 84 explanations. Each case is one line in a file.',
          code: R`{"id": "body-02",
 "instruction": "create a user with a name, email and a home address (street, city, zip)",
 "method": "POST", "url": "<<BASE_URL>>/users",
 "envKeys": ["BASE_URL", "AUTH_TOKEN"],
 "expectKeys": ["name","email","address.street","address.city","address.zip"]}`, lang: 'exams/body/seed.jsonl',
          points: ['The top part becomes the question.', '`expectKeys` is the marking guide. The model never sees it.'] },
        { t: 'viz', h: 'What `./lab exam` does',
          nodes: { cs: N(100, 80, 'Exam case', { kind: 'a', sub: 'body-02' }), srv: N(400, 80, 'Model', { w: 140, kind: 'b', sub: 'port 8090' }) },
          steps: [
            { cap: 'The script starts the model you named, on its own server.', do: [['set', 'srv', { state: 'active' }]] },
            { cap: 'It writes the case as the same request the app would send.', do: [['link', 'cs', 'srv'], ['send', 'cs', 'srv', 'request']] },
            { cap: 'The answer goes to a grader. This is normal code, not AI.', do: [['set', 'srv', { state: undefined }], ['add', 'gr', N(690, 80, 'Grader', { kind: 'c' })], ['link', 'srv', 'gr'], ['send', 'srv', 'gr', 'answer']] },
            { cap: 'The grader compares the answer with the marking guide.', do: [['add', 'gd', N(690, 210, 'expectKeys', { kind: 'd' })], ['link', 'gd', 'gr'], ['send', 'gd', 'gr']] },
            { cap: 'After every case, the marks are averaged and saved.', do: [['add', 'res', N(400, 310, 'results/', { shape: 'db', w: 130, h: 70, kind: 'n' })], ['link', 'gr', 'res', { bend: 60 }], ['send', 'gr', 'res', 'scores']] },
            { cap: 'The server stops, and one line is added to `JOURNAL.md`.', do: [['add', 'j', N(100, 310, 'JOURNAL.md', { w: 130, kind: 'n' })], ['link', 'res', 'j'], ['set', 'srv', { state: 'off' }]] }
          ],
          predict: { at: 2, q: 'The model has answered. Who should decide if the answer is right?', options: ['The same model', 'A bigger AI model', 'Ordinary code with a marking guide'], answer: 2, why: 'Code gives the same mark to the same answer every time, so two versions can be compared fairly.' } },
        { t: 'viz', h: 'Grade one answer together', body: 'This is v2\'s real answer to `body-02`. Left: the keys it wrote. Right: the marking guide.',
          nodes: { ans: N(150, 190, 'v2 answer', { shape: 'group', w: 200, h: 350 }), a0: N(150, 75, 'name', { w: 150, h: 40, kind: 'a' }), a1: N(150, 137, 'email', { w: 150, h: 40, kind: 'a' }), a2: N(150, 199, 'street', { w: 150, h: 40, kind: 'a' }), a3: N(150, 261, 'city', { w: 150, h: 40, kind: 'a' }), a4: N(150, 323, 'zip', { w: 150, h: 40, kind: 'a' }), gd: N(570, 190, 'expectKeys', { shape: 'group', w: 230, h: 350 }), g0: N(570, 75, 'name', { w: 180, h: 40, kind: 'n' }), g1: N(570, 137, 'email', { w: 180, h: 40, kind: 'n' }), g2: N(570, 199, 'address.street', { w: 180, h: 40, kind: 'n' }), g3: N(570, 261, 'address.city', { w: 180, h: 40, kind: 'n' }), g4: N(570, 323, 'address.zip', { w: 180, h: 40, kind: 'n' }) },
          steps: [
            { cap: '`name` and `email` are exactly where the guide wants them.', do: [['link', 'a0', 'g0', { tone: 'ok' }], ['link', 'a1', 'g1', { tone: 'ok' }], ['set', 'g0', { state: 'ok' }], ['set', 'g1', { state: 'ok' }], ['var', 'score', '2 of 5']] },
            { cap: 'The guide wants the street inside an `address` object. v2 put it at the top.', do: [['link', 'a2', 'g2', { tone: 'bad', dash: true }], ['set', 'g2', { state: 'bad' }]] },
            { cap: 'The same happens to the city and the zip. Final score: 2 of 5, or 40%.', do: [['link', 'a3', 'g3', { tone: 'bad', dash: true }], ['link', 'a4', 'g4', { tone: 'bad', dash: true }], ['set', 'g3', { state: 'bad' }], ['set', 'g4', { state: 'bad' }], ['var', 'score', '2 of 5 = 40%']] }
          ],
          predict: { at: 1, q: 'v2 wrote `"street"` at the top level. The guide wants `address.street`. Right or wrong?', options: ['Right, the street is there', 'Wrong, it is in the wrong place'], answer: 1, why: 'A server that reads `address.street` would find nothing, so the grader must say no.' } },
        { t: 'read', h: 'What that one case tells you',
          body: 'v2 knew every field, but it **flattened** the address. The untrained base did the opposite: it wrapped everything in `"body"`, so it scored 0 of 5, yet it kept the address together.\n\nAverage all 120 body cases and you get one number, the "key recall".',
          points: ['Key recall: base 5%, v1 14%, v2 76%.', 'One case shows **what** went wrong. The average shows **how often**.'] },
        { t: 'quiz', kind: 'explain', q: 'What did v2 learn to do better than the base here, and what does it still get wrong?', model: 'v2 learned the job\'s format: return only the body, with no wrapper, URL or headers. It still gets the structure wrong, because it flattened the address instead of nesting it. More examples with nested objects should help.' },
        { t: 'play', kind: 'code', h: 'Write the grader', body: 'Finish `hasPath`. It must follow a path like `address.city` into the answer. The real one is in `internal/exam/hit.go`.',
          starter: "function hasPath(answer, path) {\n  let here = answer;\n  for (const key of path.split('.')) {\n    // if 'here' has no such key, return false\n\n    here = here[key];\n  }\n  return true;\n}\n\nconst v2 = { name: 'Jane', city: 'New York' };\nconsole.log(hasPath(v2, 'name'));\nconsole.log(hasPath(v2, 'address.city'));", expose: ['hasPath'], init: () => ({}),
          view: s => { const nodes = { a: N(130, 190, 'v2 answer', { kind: 'a', w: 130 }) }, edges = []; M2_WANT.forEach((k, i) => { let r = null; try { if (s.api && s.api.hasPath) r = !!s.api.hasPath(M2_CASE.v2, k); } catch (e) { r = null; } nodes['k' + i] = N(530, 50 + i * 70, k, { w: 170, state: r === null ? 'off' : r ? 'ok' : 'bad' }); edges.push(['a', 'k' + i]); }); return { nodes, edges }; },
          goals: [
            { text: 'Return true for `name`, and false for a missing nested path', check: s => { try { return s.api.hasPath({ name: 1 }, 'name') === true && s.api.hasPath({ city: 1 }, 'address.city') === false; } catch (e) { return false; } }, solve: ["function hasPath(answer, path) {\n  let here = answer;\n  for (const key of path.split('.')) {\n    if (here === null || typeof here !== 'object' || !(key in here)) return false;\n    here = here[key];\n  }\n  return true;\n}\n\nconst v2 = { name: 'Jane', city: 'New York' };\nconsole.log(hasPath(v2, 'name'));\nconsole.log(hasPath(v2, 'address.city'));"] },
            { text: 'Fix the answer in your code so both lines print true', check: s => (s.out || []).join(' ').replace(/\s+/g, ' ').trim() === 'true true', solve: ["function hasPath(answer, path) {\n  let here = answer;\n  for (const key of path.split('.')) {\n    if (here === null || typeof here !== 'object' || !(key in here)) return false;\n    here = here[key];\n  }\n  return true;\n}\n\nconst v2 = { name: 'Jane', address: { city: 'New York' } };\nconsole.log(hasPath(v2, 'name'));\nconsole.log(hasPath(v2, 'address.city'));"] }
          ], hints: ['Use `key in here` to test for a key.', '`if (typeof here !== \'object\' || !(key in here)) return false;`'], done: 'Two green and three red: that is the 40% v2 got.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** trying three questions by hand, liking the answers and calling the model better.\n\n**Better:** decide the questions and the marking guide **before** you train, then never change them between two versions you compare. If you must fix the exam, run it again on both.' },
        { t: 'quiz', kind: 'fill', q: 'The marking guide lists 8 keys. An answer has 6 of them in the right place. What is its score in percent?', answer: ['75', '75%'], post: '%', placeholder: 'a number', hints: ['Divide the right keys by all keys.', '6 ÷ 8 = 0.75'], why: '6 of 8 is 75%. The grader does this for every case, then takes the average.' },
        { t: 'check', h: 'Make it real: exam the base model', body: 'Run this from `modellab/` when nothing else heavy is running. It starts and stops the server itself.',
          code: './lab exam qwen3.5-0.8b --task body,explain\n\n# then look at the saved answers\nls -t results/*-cases.jsonl | head -1', lang: 'Terminal', items: ['The exam finished and printed a table.', 'I opened the newest -cases.jsonl file and found "got" and "marks".'] },
        { t: 'recap', points: ['An exam is a fixed set of questions with a marking guide.', 'Each case is sent exactly as the app would send it.', 'Ordinary code does the grading, so it is the same every time.', 'The same exam before and after training shows what changed.'], cheat: [['./lab exam NAME', 'all 726 cases'], ['./lab exam NAME --task body,explain', 'only some jobs'], ['results/*-cases.jsonl', 'every single answer']] }
      ] },
    // ------------------------------------------------------------------ 8
    { id: 'ft-errors', title: 'Read the wrong answers', mins: 6, needs: 'ft-exam',
      goal: 'tell luck from progress, and turn wrong answers into a plan.',
      cards: [
        { t: 'read', h: 'v2 scored 21% and v1 scored 20%. Is v2 better?',
          body: 'Probably not. Those are 200 completion cases, so one point is only two answers. A small gap like that can be luck. We call it [[noise]].\n\nA score tells you **that** something is wrong. Only the wrong answers tell you **what**.',
          points: ['Read at least 20 wrong answers for the job you care about.', 'Put each into a group, such as "wrapped" or "field missing".', 'The biggest group is your next training target. This is [[error analysis]].'] },
        { t: 'viz', h: 'From failures to a plan',
          nodes: { all: N(110, 190, 'Bad answers', { w: 140, kind: 'e' }) },
          steps: [
            { cap: 'Open the cases file and collect the bad answers.', do: [['note', 'all', 'read them!']] },
            { cap: 'Some lose their nesting, like the address.', do: [['add', 'g1', N(360, 70, 'Flattened', { w: 140, kind: 'd' })], ['link', 'all', 'g1']] },
            { cap: 'Some miss a field that was asked for.', do: [['add', 'g2', N(360, 190, 'Field missing', { w: 140, kind: 'd' })], ['link', 'all', 'g2']] },
            { cap: 'Some are fine, but the marking guide was too strict.', do: [['add', 'g3', N(360, 310, 'Exam unfair', { w: 140, kind: 'd' })], ['link', 'all', 'g3']] },
            { cap: 'Each group needs a different fix.', do: [['add', 'f1', N(640, 130, 'New examples', { w: 150, kind: 'c', state: 'ok' })], ['link', 'g1', 'f1'], ['link', 'g2', 'f1'], ['add', 'f3', N(640, 310, 'Fix the exam', { w: 150, kind: 'c', state: 'ok' })], ['link', 'g3', 'f3']] }
          ],
          predict: { at: 4, q: 'Some answers are good but were marked wrong. What should you do?', options: ['Train more on those cases', 'Fix the exam\'s marking guide', 'Ignore it'], answer: 1, why: 'The model was right. Training would teach it to satisfy a bad rule.' } },
        { t: 'play', kind: 'controls', h: 'How much is just luck?', body: 'Each circle is a score. The band around it is where the score could land by luck alone.',
          init: () => ({ v: { n: 20, a: 20, b: 21 } }),
          controls: [{ id: 'n', type: 'range', label: 'Exam cases', min: 20, max: 500, step: 20, value: 20 }, { id: 'a', type: 'range', label: 'Old score', min: 5, max: 95, step: 1, value: 20, unit: '%' }, { id: 'b', type: 'range', label: 'New score', min: 5, max: 95, step: 1, value: 21, unit: '%' }],
          presets: [{ label: 'v1 and v2, completion', v: { n: 200, a: 20, b: 21 } }, { label: 'v1 and v2, body', v: { n: 120, a: 14, b: 76 } }],
          view: s => { const nodes = { l1: N(120, 60, 'old', { shape: 'text' }), l2: N(120, 180, 'new', { shape: 'text' }) }, apart = M2_APART(s.v); M2_BAND(nodes, 'o', s.v.n, s.v.a, 100, 'a'); M2_BAND(nodes, 'w', s.v.n, s.v.b, 220, 'c'); nodes.axis = N(400, 285, '', { w: 640, h: 4, kind: 'n' }); [0, 25, 50, 75, 100].forEach(t => { nodes['t' + t] = N(M2_X(t), 312, t + '%', { shape: 'text' }); }); nodes.say = N(400, 350, apart ? 'Real difference' : 'Could be luck', { w: 190, h: 36, state: apart ? 'ok' : 'warn' }); return { nodes, vars: { 'old, plus or minus': M2_MARGIN(s.v.n, s.v.a / 100), 'new, plus or minus': M2_MARGIN(s.v.n, s.v.b / 100) } }; },
          hints: ['Use the "completion" preset for the first goal.', 'More cases make the bands narrower.', 'With only 20 cases, even 20% and 40% overlap.'],
          goals: [{ text: 'See v1 and v2 on completion: 200 cases, 20% and 21%', check: s => s.v.n === 200 && s.v.a === 20 && s.v.b === 21, solve: [{ n: 200, a: 20, b: 21 }] }, { text: 'Move the new score until the difference is real', check: s => s.v.n === 200 && s.v.a === 20 && M2_APART(s.v), solve: [{ b: 36 }] }, { text: 'Keep a gap of 15 points or more, and make it luck again with fewer cases', check: s => s.v.n < 200 && s.v.b - s.v.a >= 15 && !M2_APART(s.v), solve: [{ n: 40 }] }],
          done: 'The same gap can be real with 200 cases and luck with 40. "The bands do not touch" is a careful, simple rule. Statisticians have finer ones.' },
        { t: 'quiz', kind: 'multi', q: 'Commit messages pass the checks 86% of the time, but share few words with the real messages (0.16 out of 1). Which statements are fair?', options: ['86% of messages are excellent', 'The checks mostly test format and made-up facts', 'We should also read some messages ourselves'], answer: [1, 2], why: 'A message can pass every check and still describe the change badly.', whyNot: { 0: 'Passing a check is not the same as being good.' }, hints: ['Each score measures one narrow thing.'] },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** looking only at the average, then guessing what to train next.\n\n**Better:** open the cases file, read 20 wrong answers and write one word beside each: "flattened", "missing", "unfair". Count the words. The biggest group is your next job.' },
        { t: 'quiz', q: 'Two versions score 50% and 53% on 100 cases. What should you say?', options: ['The second is better', 'They are too close to tell', 'The exam is broken'], answer: 1, why: 'With 100 cases, luck can move a 50% score by about 10 points either way. Three points mean nothing.', whyNot: { 0: 'It might be, but this exam cannot show it.', 2: 'It works. It is just too small to see a 3-point change.' } },
        { t: 'recap', points: ['Small score gaps are often luck.', 'More cases mean less luck.', 'Read wrong answers and group them before you train.', 'Sometimes the exam is what needs fixing.'] }
      ] }
  ]
};

const M3_CTS = { commit: 340, fim: 3200, body: 176, explain: 110 };
const M3_TAKE = (k, w) => Math.round(M3_CTS[k] * w);
// Lesson 10: the hill is loss = (weight - 3)^2, drawn as dots; the ball sits on it.
const M3_HX = w => 400 + (w - 3) * 90, M3_HY = l => 300 - Math.min(13, l) * 18;
const M3_HILL = () => { const o = {}; for (let i = -14; i <= 14; i++) { const w = 3 + i / 4; o['h' + (i + 14)] = DOT(M3_HX(w), M3_HY((w - 3) * (w - 3)) + 26, 'n', 9); } return o; };
const M3_GD = w => Math.round((w - 3) * (w - 3) * 100) / 100;
// Lesson 12: v2's real log. Loss on the examples being studied (average of 50 steps), and on the 36 held-out ones.
const M3_LX = st => 110 + st * 0.355, M3_LY = l => 340 - (l - 0.5) * 360;
const M3_VAL = (st, l, o) => DOT(M3_LX(st), M3_LY(l), 'd', 24, o);
// The overfitting demo: both loss curves over ten epochs, with the chosen epoch marked.
const M3_EX = e => 130 + (e - 1) * 66, M3_EY = l => 330 - l * 215;
const M3_PLOT = e => { const nodes = { la: N(60, 40, 'loss', { shape: 'text' }), lb: N(400, 366, 'epochs', { shape: 'text' }) }, edges = []; for (let i = 1; i <= e; i++) { const c = M3_CURVE(i), now = i === e; nodes['s' + i] = DOT(M3_EX(i), M3_EY(c.tr), 'a', now ? 26 : 14); nodes['h' + i] = DOT(M3_EX(i), M3_EY(c.va), 'd', now ? 26 : 14, now ? { state: e >= 7 ? 'bad' : e >= 3 && e <= 4 ? 'ok' : undefined } : {}); if (i > 1) edges.push(['s' + (i - 1), 's' + i, { arrow: false }], ['h' + (i - 1), 'h' + i, { arrow: false }]); } return { nodes, edges }; };
const M3_CURVE = e => ({ tr: Math.round((0.15 + 1.15 * Math.exp(-0.55 * (e - 1))) * 100) / 100, va: Math.round((0.6 + 0.7 * Math.exp(-0.9 * (e - 1)) + 0.09 * Math.max(0, e - 3)) * 100) / 100 });

const M3 = {
  title: 'Teach the model',
  desc: 'Examples, loss, the LoRA layer and a real training run.',
  lessons: [
    // ------------------------------------------------------------------ 9
    { id: 'ft-examples', title: 'What a teaching example looks like', mins: 7, needs: 'ft-errors',
      goal: 'write a good training example and choose how much of each job to teach.',
      cards: [
        { t: 'read', h: 'How do you tell a model what you want?',
          body: 'You do not write rules. You show a question together with its perfect answer. This pair is a [[training example]].\n\nThe question must look exactly like the one the app will send. This is a real example that v2 learned from:',
          code: R`{"task":"body","id":"cl-hit-00000","messages":[
  {"role":"system","content":"You write HTTP request bodies for an API client. ..."},
  {"role":"user","content":"Request: POST <<BASE_URL>>/v1/payments/subscribe\n... Body to write: Submit a payment for a subscription with recurring interval and amount"},
  {"role":"assistant","content":"{\n  \"amount\": 1999,\n  \"currency\": \"usd\",\n  \"interval\": \"month\",\n  \"plan_id\": \"plan_premium\"\n}"}]}`, lang: 'data/examples-v2/hit_claude.jsonl',
          points: ['`system` and `user` are the question.', '`assistant` is the right answer, called the [[label]].', 'In real life the whole example is one line.'] },
        { t: 'viz', h: 'Question in, only the answer graded', body: 'The first real example, drawn to scale: every token has the same width.',
          nodes: { q: N(245, 80, 'Question', { w: 396, h: 60, sub: '132 tokens', kind: 'a' }), a: N(560, 80, 'Right answer', { w: 132, h: 60, sub: '44 tokens', kind: 'c' }) },
          steps: [
            { cap: 'The question and its perfect answer are joined into one text.', do: [['link', 'q', 'a']] },
            { cap: 'The model reads it all, but only the answer part is graded.', do: [['add', 'm', N(245, 270, 'Model', { kind: 'b', w: 140 })], ['link', 'q', 'm'], ['send', 'q', 'm'], ['set', 'a', { state: 'active' }], ['focus', 'a']] },
            { cap: 'For each answer token, the model makes its own guess first.', do: [['add', 'g', N(430, 270, 'Guess', { kind: 'd', sub: 'token by token' })], ['link', 'm', 'g'], ['send', 'm', 'g']] },
            { cap: 'Each guess is compared with the right token. The gap is the error.', do: [['set', 'a', { state: undefined }], ['add', 'e', N(640, 270, 'Error', { kind: 'e' })], ['link', 'g', 'e'], ['link', 'a', 'e'], ['send', 'g', 'e']] }
          ],
          predict: { at: 1, q: 'This text has 176 tokens. On which part will the model be graded?', options: ['All 176 tokens', 'Only the 132 question tokens', 'Only the 44 answer tokens'], answer: 2, why: 'You want it to learn to answer, not to write your questions.' } },
        { t: 'read', h: 'Where your examples came from',
          body: 'Someone must write the right answers. That someone is the [[teacher]].',
          code: "job         examples  the teacher\ncompletion  3200      real code: hide a piece, ask for it back\ncommit      340       real commits, messages fixed by Claude\nbody        176       written by Claude\nexplain     110       written by Claude", lang: 'v2 data',
          points: ['In v1, the small model wrote its own commit labels, and most were poor.', 'Every example passes automatic checks before it is used.', 'An example too similar to an exam case is refused. Otherwise the model could memorise the exam: [[leakage]].'] },
        { t: 'quiz', q: 'Three of your ten body examples wrap the answer in `{"body": ...}` by mistake. What will the model learn?', options: ['It will ignore the odd ones', 'It will sometimes wrap its answers too', 'Training will fail with an error'], answer: 1, why: 'The model copies its examples, mistakes included. It cannot know which were accidents.', whyNot: { 0: 'It has no way to tell a mistake from a lesson.', 2: 'Training never judges your data. It runs happily on bad examples.' } },
        { t: 'play', kind: 'controls', h: 'Mix the lessons', body: '`--mix` sets how often each job\'s examples are used. These are v2\'s real counts.',
          init: () => ({ v: { commit: 1, fim: 1, body: 1, explain: 1 } }),
          controls: [{ id: 'commit', type: 'range', label: 'commit', min: 0, max: 3, step: 1, value: 1, unit: '×' }, { id: 'fim', type: 'range', label: 'completion (fim)', min: 0, max: 1, step: 0.1, value: 1, unit: '×' }, { id: 'body', type: 'range', label: 'body', min: 0, max: 3, step: 1, value: 1, unit: '×' }, { id: 'explain', type: 'range', label: 'explain', min: 0, max: 3, step: 1, value: 1, unit: '×' }],
          view: s => { const ks = ['commit', 'fim', 'body', 'explain'], c = ks.map(k => M3_TAKE(k, s.v[k])), tot = c.reduce((a, b) => a + b, 0) || 1, nodes = {}; ks.forEach((k, i) => { nodes[k] = N(140 + i * 170, 320, k, { shape: 'bar', w: 90, h: Math.max(4, 250 * c[i] / tot), sub: String(c[i]), kind: ['a', 'b', 'c', 'd'][i] }); }); return { nodes, vars: { examples: tot, 'completion share': Math.round(100 * c[1] / tot) + '%' } }; },
          hints: ["Completion has 3,200 examples, so its slider matters most.", "Set completion to 0.2 and the other three to 2."],
          goals: [{ text: 'Bring completion under half of the lessons', check: s => { const t = ['commit', 'fim', 'body', 'explain'].reduce((a, k) => a + M3_TAKE(k, s.v[k]), 0); return M3_TAKE('fim', s.v.fim) / t < 0.5; }, solve: [{ fim: 0.1 }] }, { text: 'Copy v2\'s mix: commit 2, completion 0.2, body 2, explain 2', check: s => s.v.commit === 2 && Math.abs(s.v.fim - 0.2) < 0.01 && s.v.body === 2 && s.v.explain === 2, solve: [{ commit: 2, fim: 0.2, body: 2, explain: 2 }] }],
          done: 'That gives 1,892. Then 90 were too long and 36 were held back, leaving the 1,766 that v2 practised on.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** collecting thousands of examples quickly and checking none.\n\n**Better:** start small and clean. 176 checked examples moved the body score from 14% to 76%. Check the format with a script, then read a sample yourself.' },
        { t: 'quiz', kind: 'multi', q: 'Which of these would be leakage?', options: ['An exam question copied into the examples', 'An exam question with one name changed', 'A new question about a subject the exam never uses', 'Real answers from the exam results used as labels'], answer: [0, 1, 3], why: 'The model would practise the test itself, so its score would say nothing about new questions.', whyNot: { 2: 'A new subject is exactly what you want: it teaches the skill, not the test.' } },
        { t: 'check', h: 'Make it real: write three examples', body: 'Write bodies with **nested** objects, v2\'s weak spot. Use new subjects, not exam questions. One example per line, in `teaching/my-examples.jsonl`:',
          code: R`{"task":{"kind":"body","instruction":"Create a shipment with a recipient (name, phone) and a parcel (weight, size)","method":"POST","url":"<<BASE_URL>>/shipments","contentType":"application/json","envKeys":["BASE_URL"]},"answer":"{\n  \"recipient\": {\"name\": \"Mina Roy\", \"phone\": \"+8801700000000\"},\n  \"parcel\": {\"weight\": 1.2, \"size\": \"M\"}\n}"}

python3 teaching/check_hit_examples.py teaching/my-examples.jsonl`, lang: 'Example, then the check', items: ['I wrote three examples with nested objects.', 'The checker printed "0 problems".'] },
        { t: 'recap', points: ['An example is a question with its perfect answer.', 'Only the answer part is graded.', 'The model copies your mistakes, so check every example.', 'Never train on exam questions.'], cheat: [['./lab examples code DIR', 'make completion examples'], ['--mix commit=2,fim=0.2', 'how often each job is used']] }
      ] },
    // ------------------------------------------------------------------ 10
    { id: 'ft-loss', title: 'How a mistake changes the numbers', mins: 8, needs: ['ft-examples', 'ft-inside-layers'],
      goal: 'explain loss, gradient and learning rate, and pick a sensible step size.',
      cards: [
        { t: 'read', h: 'The model guessed wrong. Now what?',
          body: 'First, turn "wrong" into a number. If the model gave the right token a high chance, the number is small. If it gave a low chance, the number is big. This number is the [[loss]].\n\nThen find out which way to move each weight to make the loss smaller. That direction is the [[gradient]]. Move every trained weight a tiny bit that way. Repeat.',
          analogy: 'You are on a foggy hill and want the valley. Feel which way is down, take a small step, and feel again.',
          points: ['The size of the step is the [[learning rate]].', 'v2 took 441 such steps, one after every 4 examples.'] },
        { t: 'viz', h: 'One learning step',
          nodes: { ex: N(100, 90, 'Example', { kind: 'a' }), m: N(320, 90, 'Model', { kind: 'b' }) },
          steps: [
            { cap: 'The model reads the example and gives odds for the next token.', do: [['link', 'ex', 'm'], ['send', 'ex', 'm']] },
            { cap: 'Say the right token is `"amount"`, but it gets only a 28% chance.', do: [['add', 'p', N(560, 90, '"amount"', { sub: 'chance 28%', kind: 'd', state: 'warn' })], ['link', 'm', 'p']] },
            { cap: 'That chance becomes a loss of 1.27.', do: [['add', 'l', N(560, 280, 'Loss', { sub: '1.27', kind: 'e' })], ['link', 'p', 'l']] },
            { cap: 'Working backwards, we find how each weight affected the loss.', do: [['add', 'g', N(320, 280, 'Gradient', { sub: 'which way?', kind: 'c' })], ['link', 'l', 'g'], ['send', 'l', 'g']] },
            { cap: 'Every trained weight moves a tiny bit in the helpful direction.', do: [['link', 'g', 'm'], ['send', 'g', 'm', 'nudge'], ['set', 'm', { state: 'active' }]] },
            { cap: 'v2\'s real averages: loss fell from 1.27 to 0.56, so about 28% became 57%.', do: [['set', 'p', { sub: 'chance 57%', state: 'ok' }], ['set', 'l', { sub: '0.56', state: 'ok' }]] }
          ],
          predict: { at: 5, q: 'If the right token gets a higher chance, what happens to the loss?', options: ['It goes up', 'It goes down', 'It stays the same'], answer: 1, why: 'Loss measures wrongness. A better guess means less loss.' } },
        { t: 'quiz', q: 'Training runs with a loss of 0.56, but some answers are still bad. Why?', options: ['Loss is broken', 'Loss scores single tokens, not whole answers', 'The loss must reach 0 first'], answer: 1, why: 'Loss checks one token at a time against one right answer. Only the exam tests the whole answer.', whyNot: { 0: 'It works, but it measures something small.', 2: 'A loss near 0 usually means the model memorised its examples.' } },
        { t: 'play', kind: 'controls', h: 'Walk down the hill', body: 'The ball is one weight. Its height is the loss, and the bottom of the valley is the best value. Press Step, then try a bigger learning rate.',
          init: () => ({ w: 0, n: 0, big: false, v: { lr: 0.1 } }),
          controls: [{ id: 'lr', type: 'range', label: 'Learning rate', min: 0.1, max: 1.2, step: 0.1, value: 0.1 }, { id: 'step', type: 'button', label: 'Step', run(s) { s.w = s.w - s.v.lr * 2 * (s.w - 3); s.w = Math.max(-999, Math.min(999, s.w)); s.n++; if (M3_GD(s.w) > 12) s.big = true; } }, { id: 'reset', type: 'button', label: 'Reset weight', run(s) { s.w = 0; s.n = 0; } }],
          view: s => ({ nodes: { ...M3_HILL(), goal: N(400, 356, 'best weight: 3', { shape: 'text' }), w: N(Math.max(50, Math.min(750, M3_HX(s.w))), Math.max(40, M3_HY(M3_GD(s.w)) - 4), '', { shape: 'circle', w: 36, kind: 'a', state: M3_GD(s.w) < 0.05 ? 'ok' : M3_GD(s.w) > 12 ? 'bad' : 'active' }) }, vars: { steps: s.n, weight: s.w.toFixed(2), loss: M3_GD(s.w) } }),
          goals: [{ text: 'Get the loss under 0.05', check: s => s.n > 0 && M3_GD(s.w) < 0.05, solve: [{ lr: 0.4 }, 'step', 'step', 'step'] }, { text: 'Break it: make the loss grow above 12', check: s => s.big, solve: ['reset', { lr: 1.2 }, 'step', 'step'] }],
          hints: ['0.3 to 0.6 gets there quickly.', 'Above 1.0, each step jumps over the valley and lands higher.'], done: 'Too small is slow. Too big makes it worse each time. v1 used 0.0001, and v2 used 0.00005.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** raising the learning rate to finish sooner. Loss jumps about, and a good model can be ruined in minutes.\n\n**Better:** keep the default for a fresh start, and go lower when you continue from a trained version. v1 used 0.0001 from the base. v2 continued from v1 with half of that, 0.00005.' },
        { t: 'quiz', kind: 'fill', q: 'You train on 400 examples, once each. The weights change after every 4 examples. How many learning steps is that?', answer: ['100'], placeholder: 'a number', hints: ['Divide the examples by 4.'], why: '400 ÷ 4 = 100 steps. v2 did the same sum with 1,766 examples: 441 full steps.' },
        { t: 'recap', points: ['Loss is a number for how wrong a guess was.', 'The gradient says which way to move each weight.', 'The learning rate says how far.', 'Training is this small step, repeated many times.'], cheat: [['loss = −ln(chance of the right token)', '28% → 1.27, 57% → 0.56'], ['--lr 1e-4', 'learning rate, the default']] }
      ] },
    // ------------------------------------------------------------------ 11
    { id: 'ft-lora', title: 'LoRA: train a thin layer, not the whole model', mins: 6, needs: 'ft-loss',
      goal: 'explain what LoRA adds and why it fits on a laptop.',
      cards: [
        { t: 'read', h: 'How can a laptop train 752 million numbers?',
          body: 'It does not. The original weights are frozen. Beside each big table we add two thin ones, and train only those. This method is [[LoRA]].\n\nThe thin tables are multiplied together, and the result is added to the big table\'s output. They hold a **correction**, not a new model.',
          analogy: 'Do not reprint the book. Stick small notes on the pages.',
          points: ['Your adapter has 10.8 million numbers: 1.4% of the model.', 'It is saved in a 43 MB file, `adapters.safetensors`.'] },
        { t: 'viz', h: 'Two thin tables beside a big one', body: 'Sizes are to scale, except that B and A are drawn 9 times thicker so you can see them.',
          nodes: { big: N(130, 180, '', { w: 72, h: 252, kind: 'n' }), bigT: N(130, 345, '3584 × 1024', { shape: 'text' }), bigN: N(130, 30, 'big table', { shape: 'text' }) },
          vars: { 'numbers that learn': '3,670,016' },
          steps: [
            { cap: 'One real table: 3,584 rows and 1,024 columns. That is 3.7 million numbers.', do: [['set', 'big', { state: 'active' }]] },
            { cap: 'We freeze it. Training will not touch it.', do: [['set', 'big', { state: 'off' }], ['set', 'bigN', { label: 'frozen' }], ['var', 'numbers that learn', '0']] },
            { cap: 'Add table B: just as tall, but only 16 numbers wide.', do: [['add', 'b', N(310, 180, '', { w: 10, h: 252, kind: 'b' })], ['add', 'bT', N(310, 345, 'B 3584 × 16', { shape: 'text' })]] },
            { cap: 'Add table A: just as wide, but only 16 numbers high.', do: [['add', 'a', N(430, 60, '', { w: 72, h: 10, kind: 'd' })], ['add', 'aT', N(430, 95, 'A 16 × 1024', { shape: 'text' })]] },
            { cap: 'Multiply B by A and you get a full-size table again: the correction.', do: [['add', 'c', N(640, 180, '', { w: 72, h: 252, kind: 'c' })], ['add', 'cT', N(640, 345, 'B × A', { shape: 'text' })], ['add', 'cN', N(640, 30, 'correction', { shape: 'text' })], ['link', 'b', 'c'], ['link', 'a', 'c']] },
            { cap: 'Yet only B and A are stored and trained: 73,728 numbers, or 2%.', do: [['set', 'b', { state: 'active' }], ['set', 'a', { state: 'active' }], ['var', 'numbers that learn', '73,728']] }
          ],
          predict: { at: 5, q: 'The big table holds 3,670,016 numbers. How many do B and A hold together?', options: ['73,728', '1,835,008', '3,670,016'], answer: 0, why: '3,584 × 16 + 16 × 1,024 = 73,728. Two thin tables can describe a full-size correction.' } },
        { t: 'quiz', q: 'You delete `adapters.safetensors` for v2 and its merged copy. What is left of v2\'s learning in the base model folder?', options: ['All of it', 'Half of it', 'None of it'], answer: 2, why: 'The base folder is never changed. All of v2\'s learning is in the adapter, and in files made from it.', whyNot: { 0: 'The base weights were frozen the whole time.', 1: 'Nothing was written to the base, not even part of it.' } },
        { t: 'play', kind: 'controls', h: 'Choose the size of the notes', body: '[[rank]] is the narrow middle size. See what it costs for one 3584 × 1024 table.',
          init: () => ({ v: { r: 4 } }),
          controls: [{ id: 'r', type: 'range', label: 'Rank', min: 4, max: 128, step: 4, value: 4 }],
          view: s => { const n = s.v.r * (3584 + 1024); return { nodes: { big: N(260, 330, 'frozen', { shape: 'bar', w: 120, h: 260, kind: 'n', sub: '3,670,016' }), l: N(540, 330, 'LoRA', { shape: 'bar', w: 120, h: Math.max(4, 260 * n / 3670016), kind: 'b', sub: n.toLocaleString('en-US') }) }, vars: { 'share of table': (100 * n / 3670016).toFixed(1) + '%' } }; },
          hints: ["Rank 16 is near the left end.", "Keep sliding right until the share passes 10%."],
          goals: [{ text: 'Set the rank your runs used: 16', check: s => s.v.r === 16, solve: [{ r: 16 }] }, { text: 'Find a rank that costs more than 10% of the table', check: s => s.v.r * 4608 / 3670016 > 0.1, solve: [{ r: 96 }] }],
          done: 'A bigger rank can hold more, but needs more memory and memorises small data more easily.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** choosing the biggest rank that fits in memory, because bigger sounds better.\n\n**Better:** start at 16. If the loss on your own examples stays high, try a bigger rank. If the hidden examples get worse, you need better data, not a bigger layer.' },
        { t: 'quiz', kind: 'fill', q: 'A table has 1,000 rows and 1,000 columns. You add LoRA with rank 8. How many numbers will learn?', answer: ['16000', '16,000'], placeholder: 'a number', hints: ['B has 1,000 × 8 numbers.', 'A has 8 × 1,000 numbers.'], why: '8 × (1,000 + 1,000) = 16,000, instead of 1,000,000.' },
        { t: 'recap', points: ['LoRA freezes the model and trains two thin tables beside each big one.', 'Your adapter is 1.4% of the model\'s size.', 'The base stays untouched, so you can always start again.', '`--from` continues from an earlier version\'s adapter.'], cheat: [['--rank 16', 'size of the thin tables'], ['--from hittable-0.8b-v2', 'continue from v2\'s adapter']] }
      ] },
    // ------------------------------------------------------------------ 12
    { id: 'ft-train-run', title: 'Run a training and read its log', mins: 9, needs: 'ft-lora',
      goal: 'start a small training run and tell learning from memorising.',
      cards: [
        { t: 'read', h: 'What does the training command really do?',
          body: 'One command does everything you have just learned. It loads the base, adds the thin tables, reads your examples and repeats the learning step.\n\nIt also hides a few examples from the model. Now and then it tests on these [[held-out]] examples.',
          code: "./lab train learn-1 --data data/learn-1\n\n--epochs 1    go through the examples once\n--lr 1e-4     how big each step is\n--rank 16     size of the thin tables\n--accum 4     change the weights after every 4 examples\n--max-len 2048  skip longer examples", lang: 'Command and defaults',
          points: ['One pass through all examples is an [[epoch]].', 'It runs on your Mac\'s GPU through [[MLX]], Apple\'s library.', 'Files are written to `runs/learn-1/`.'] },
        { t: 'viz', h: 'Read v2\'s real training log', body: 'Small dots: loss on the examples it studies. Big dots: loss on the 36 examples it never sees. Lower is better.', vars: { 'held-out loss': 1.271 },
          nodes: { hi: N(60, M3_LY(1.25), '1.25', { shape: 'text' }), lo: N(60, M3_LY(0.56), '0.56', { shape: 'text' }), v0: M3_VAL(1, 1.271) },
          steps: [
            { cap: 'Step 1. Before learning anything new, the held-out loss is 1.27.', do: [['note', 'v0', 'step 1']] },
            { cap: 'The first 294 steps bring a big drop, to 0.79. Easy things come first.', do: [['add', 't0', DOT(M3_LX(50), M3_LY(1.246), 'a')], ['add', 't1', DOT(M3_LX(150), M3_LY(0.995), 'a')], ['add', 't2', DOT(M3_LX(250), M3_LY(0.887), 'a')], ['add', 'v1', M3_VAL(294, 0.787)], ['link', 'v0', 'v1', { arrow: false }], ['note', 'v1', 'step 294'], ['var', 'held-out loss', 0.787]] },
            { cap: 'The next 294 steps bring only 0.08 more.', do: [['add', 't3', DOT(M3_LX(400), M3_LY(0.894), 'a')], ['add', 't4', DOT(M3_LX(500), M3_LY(0.737), 'a')], ['add', 'v2', M3_VAL(588, 0.71)], ['link', 'v1', 'v2', { arrow: false }], ['note', 'v2', 'step 588'], ['var', 'held-out loss', 0.71]] },
            { cap: 'The small dots jump up and down. Watch the big ones instead.', do: [['add', 't5', DOT(M3_LX(650), M3_LY(0.795), 'a')], ['add', 't7', DOT(M3_LX(850), M3_LY(0.824), 'a')], ['add', 'v3', M3_VAL(882, 0.66)], ['link', 'v2', 'v3', { arrow: false }], ['var', 'held-out loss', 0.66]] },
            { cap: 'Steps 1,176 and 1,470: slower, but still falling.', do: [['add', 'v4', M3_VAL(1176, 0.615)], ['link', 'v3', 'v4', { arrow: false }], ['add', 'v5', M3_VAL(1470, 0.582)], ['link', 'v4', 'v5', { arrow: false }], ['var', 'held-out loss', 0.582]] },
            { cap: 'It ends at 0.56 after 1 hour 50 minutes, and it never rose.', do: [['add', 'v6', M3_VAL(1766, 0.56, { state: 'ok' })], ['link', 'v5', 'v6', { arrow: false }], ['var', 'held-out loss', 0.56]] }
          ],
          predict: { at: 2, q: 'The first 294 steps cut the held-out loss by 0.48. What will the next 294 steps do?', options: ['Cut it by about the same', 'Cut it by much less', 'Make it go up'], answer: 1, why: 'The easy lessons, such as the format, are learned first. Later progress is slower.' } },
        { t: 'quiz', q: 'Training loss keeps falling, but held-out loss has started to rise. What is happening?', options: ['The model is getting better at everything', 'The model is memorising its examples', 'The Mac is too slow'], answer: 1, why: 'It gets better only on examples it has seen. This is overfitting.', whyNot: { 0: 'The held-out examples say the opposite.', 2: 'Speed changes how long it takes, not what is learned.' } },
        { t: 'play', kind: 'controls', h: 'Train for too long', body: 'More epochs means more passes over the same examples. The curves are made up, but this shape is typical for a small data set.',
          init: () => ({ v: { e: 1 } }),
          controls: [{ id: 'e', type: 'range', label: 'Epochs', min: 1, max: 10, step: 1, value: 1 }],
          view: s => { const c = M3_CURVE(s.v.e); return { ...M3_PLOT(s.v.e), vars: { epochs: s.v.e, 'blue: seen': c.tr, 'amber: held-out': c.va } }; },
          hints: ["Try 3 or 4 epochs first.", "Then slide all the way to 10."],
          goals: [{ text: 'Find an epoch count with held-out loss under 0.75', check: s => M3_CURVE(s.v.e).va < 0.75, solve: [{ e: 3 }] }, { text: 'Overfit it: held-out above 1.1 while seen is under 0.25', check: s => { const c = M3_CURVE(s.v.e); return c.va > 1.1 && c.tr < 0.25; }, solve: [{ e: 10 }] }],
          done: 'At 10 epochs the seen loss looks wonderful, and the model is worse. This is [[overfitting]].' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** watching only `train_loss` and celebrating when it nears zero.\n\n**Better:** watch the `val` lines. While `val` falls, the model is learning. When it rises, stop, and use an earlier save. Then let the exam decide, because even `val` checks one token at a time.' },
        { t: 'quiz', q: 'v2\'s held-out loss was still falling at its last step. What would be a sensible next test?', options: ['Train a little longer and compare with the exam', 'Stop using held-out examples', 'Double the learning rate'], answer: 0, why: 'A falling held-out loss means there may be more to learn. The exam tells you if it was worth the time.', whyNot: { 1: 'Then you could not see overfitting start.', 2: 'That changes the size of each step, and may make learning unstable.' } },
        { t: 'check', h: 'Make it real: train learn-1', body: 'This teaches only body and explain, from 286 examples. By v2\'s pace it should take 20 minutes or less. Close heavy apps first.',
          code: 'mkdir -p data/learn-1\ncp data/examples-v2/hit_claude.jsonl data/learn-1/\n./lab train learn-1 --data data/learn-1\n\n# afterwards\nls -lh runs/learn-1/\n\n# later, to see overfitting for yourself (up to about 90 minutes)\n./lab train learn-2 --data data/learn-1 --epochs 5', lang: 'Terminal', items: ['I wrote down the first and last "val" numbers.', 'I found adapters.safetensors in runs/learn-1/.', 'I can say whether val was still falling at the end.'] },
        { t: 'recap', points: ['`train_loss` is for examples being studied; `val` is for hidden ones.', 'Trust `val`. If it rises, stop earlier or add more varied examples.', 'The result is a small adapter in `runs/NAME/`.', 'Every version gets a new name. Nothing is overwritten.'], cheat: [['./lab train NAME --data DIR', 'train from the base'], ['./lab train NAME --data DIR --from OLD', 'continue from an older version'], ['runs/NAME/train.log', 'the saved training log']] }
      ] }
  ]
};
