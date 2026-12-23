// Module 4: package, judge, and keep improving.
const M4_NUMS = 752.4;
// Lesson 13: the values a weight may take with this many bits, as ticks on a ruler from -1 to 1.
const M4_RX = v => 400 + v * 330;
const M4_RULER = b => { const nodes = { ax: N(400, 150, '', { w: 664, h: 4, kind: 'n' }), l: N(M4_RX(-1), 190, '-1', { shape: 'text' }), z: N(400, 190, '0', { shape: 'text' }), r: N(M4_RX(1), 190, '1', { shape: 'text' }) }, n = Math.pow(2, b) - 1; if (b <= 5) for (let i = 0; i <= n; i++) nodes['k' + i] = DOT(M4_RX(i / n * 2 - 1), 150, 'n', 12); return nodes; };
const M4_ROUND = (x, bits) => { const n = Math.pow(2, bits) - 1; return Math.round((x + 1) / 2 * n) / n * 2 - 1; };
// Lesson 14: what `./lab compare` prints for the first full runs (checked against the real output on 2026-12-24).
const M4_NAMES = { 'qwen3.5-0.8b-base': 'base', 'hittable-0.8b-v1': 'v1', 'hittable-0.8b-v2': 'v2' };
const M4_RUN = { base: { commit: 35, fim: 0, body: 5, explain: 91 }, v1: { commit: 64, fim: 20, body: 15, explain: 79 }, v2: { commit: 86, fim: 21, body: 76, explain: 93 } };
const M4_ROWS = [['commit · as written', '35%', '64%', '86%'], ['commit · subject F1', '0.10', '0.14', '0.16'], ['fim · first line', '0%', '20%', '21%'], ['fim · still parses', '15%', '81%', '78%'], ['body · valid JSON', '98%', '90%', '100%'], ['body · key recall', '5%', '15%', '76%'], ['explain · mentions', '91%', '79%', '93%']];
const M4_TABLE = (a, b) => { const ix = { base: 1, v1: 2, v2: 3 }; return ['| metric | ' + a + ' | ' + b + ' |', '|---|---|---|', ...M4_ROWS.map(r => '| ' + r[0] + ' | ' + r[ix[M4_NAMES[a]]] + ' | ' + r[ix[M4_NAMES[b]]] + ' |')].join('\n'); };
const M4_GATES = {
  'base>v1': '  ✓ commit   beats or matches every reference\n  ✓ fim      beats or matches every reference\n  ✗ body     valid JSON 90% (needs 95%)\n  ✗ explain  mentions 79% vs 91% for qwen3.5-0.8b-base',
  'v1>v2': '  ✓ commit   beats or matches every reference\n  ✗ fim      parses 78% vs 81% for hittable-0.8b-v1\n  ✓ body     beats or matches every reference\n  ✓ explain  beats or matches every reference'
};
const M4_FIX = {
  'Bodies lose their nesting': 'Add nested examples',
  'Held-out loss rises': 'Train fewer epochs',
  'JSON stops at the token limit': 'Change a setting'
};
const M4_V3 = ['data', 'mix', 'train', 'package', 'exam', 'compare'];
const M4_STEP = (s, k, msg, out) => { const i = M4_V3.indexOf(k); if (s.n < i) return { err: msg }; if (s.n === i) s.n = i + 1; return out; };

const M4 = {
  title: 'Package, judge, improve',
  desc: 'Turn the training into a file, prove it is better, and start the next version.',
  lessons: [
    // ------------------------------------------------------------------ 13
    { id: 'ft-package', title: 'From training files to one model file', mins: 7, needs: 'ft-train-run',
      goal: 'explain merge, convert and compress, and package your own run.',
      cards: [
        { t: 'read', h: 'You trained it. Why can you not run it yet?',
          body: 'Training left you a 1.75 GB base and a separate 43 MB adapter. The server wants one file, in its own format, small enough for a laptop.\n\n`./lab package NAME` does this in three stages: **merge**, **convert** and **compress**.',
          code: "runs/hittable-0.8b-v2/\n  adapters.safetensors     43 MB    what training made\n  merged/                  1.75 GB  a. merge\n  hittable-0.8b-v2-f16.gguf         b. convert (temporary)\nmodels/\n  hittable-0.8b-v2-q4_k_m.gguf  529 MB  c. compress", lang: 'Files' },
        { t: 'viz', h: 'Three stages',
          nodes: { base: N(100, 90, 'Base', { sub: '1.75 GB', kind: 'n' }), ad: N(100, 290, 'Adapter', { sub: '43 MB', kind: 'b' }) },
          steps: [
            { cap: 'Merge: multiply the thin tables and add the result to the big ones.', do: [['add', 'mg', N(300, 190, 'Merged', { sub: '1.75 GB', kind: 'c' })], ['link', 'base', 'mg'], ['link', 'ad', 'mg'], ['send', 'base', 'mg'], ['send', 'ad', 'mg']] },
            { cap: 'Check: the merged loss must match base plus adapter. 3.3129 and 3.3089: close.', do: [['set', 'mg', { state: 'ok' }], ['note', 'mg', 'same answers?']] },
            { cap: 'Convert: rewrite it as one GGUF file and drop the unused image part.', do: [['add', 'gg', N(490, 190, '16-bit GGUF', { w: 130, sub: 'about 1.5 GB', kind: 'd' })], ['link', 'mg', 'gg'], ['send', 'mg', 'gg']] },
            { cap: 'Compress: store most numbers in about 4 bits each, not 16.', do: [['add', 'q', N(690, 190, 'v2 q4_k_m', { sub: '529 MB', kind: 'a' })], ['link', 'gg', 'q'], ['send', 'gg', 'q']] },
            { cap: 'This one file holds the shape, tokens, chat template and numbers.', do: [['set', 'q', { state: 'ok' }], ['focus', 'q']] }
          ],
          predict: { at: 3, q: 'The 16-bit file is about 1.5 GB. How big will it be with roughly 4 bits per number?', options: ['About 1.4 GB', 'About 0.5 GB', 'About 0.05 GB'], answer: 1, why: 'A quarter of the bits gives roughly a quarter of the size. Some tables are kept finer, so it ends at 529 MB.' } },
        { t: 'read', h: 'What is inside the .gguf file?',
          body: '[[GGUF]] puts the whole folder into one file. That is why the server needs only `--model FILE`. This is the real start of your v2 file:',
          code: "magic          GGUF\nversion        3\ntensors        320\nsettings       41\n  general.architecture     qwen35\n  qwen35.block_count       24\n  qwen35.embedding_length  1024\n  tokenizer.ggml.tokens    [248320 items]\n  tokenizer.chat_template  {%- set image_count = ...\ntensor list    token_embd.weight, blk.0.ffn_up.weight ...\nraw numbers    the rest of the file", lang: 'hittable-0.8b-v2-q4_k_m.gguf',
          points: ['`q4_k_m` names the compression: mostly 4 bits, with some tables kept finer.', 'So the average is about 5.6 bits per number, not exactly 4.'] },
        { t: 'quiz', kind: 'order', q: 'Put packaging in order.', items: ['Train an adapter', 'Merge it into the base weights', 'Check the merged model gives the same loss', 'Convert to one GGUF file', 'Compress to about 4 bits', 'Give it the exam'], why: 'The exam comes last because it must test the exact file you will use.' },
        { t: 'play', kind: 'controls', h: 'Squeeze the numbers', body: 'With few [[bit|bits]], a weight can only sit on a few marks of the ruler, so it moves to the nearest one. The bar below is the file size.',
          init: () => ({ v: { b: 16 } }),
          controls: [{ id: 'b', type: 'range', label: 'Bits per number', min: 2, max: 16, step: 1, value: 16 }],
          view: s => { const mb = M4_NUMS * s.v.b / 8, r = M4_ROUND(0.137, s.v.b), good = Math.abs(r - 0.137) < 0.05; return { nodes: { ...M4_RULER(s.v.b), was: N(M4_RX(0.137), 60, '0.137', { w: 120, sub: 'real weight', kind: 'a' }), at: N(M4_RX(r), 150, '', { shape: 'circle', w: 26, kind: 'c', state: good ? 'ok' : 'warn' }), now: N(M4_RX(r), 250, r.toFixed(3), { w: 120, sub: 'stored as', kind: 'c', state: good ? 'ok' : 'warn' }), size: N(40 + mb * 0.21, 340, Math.round(mb) + ' MB', { w: Math.max(80, mb * 0.42), h: 40, kind: 'd' }) }, edges: [['was', 'at'], ['at', 'now']], vars: { bits: s.v.b, 'rounding error': Math.abs(r - 0.137).toFixed(3) } }; },
          hints: ["The marks appear at 5 bits and below.", "The file size is bits × numbers ÷ 8.", "Try 4 bits."],
          goals: [{ text: 'Get the file under 400 MB', check: s => M4_NUMS * s.v.b / 8 < 400, solve: [{ b: 4 }] }, { text: 'Go too far: 2 bits', check: s => s.v.b === 2, solve: [{ b: 2 }] }],
          done: 'Real compression rounds small blocks separately, so it loses less than this demo. Your v1 scored about the same at 8 bits and at 4.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** testing the adapter during training, then shipping the packaged file without a look.\n\n**Better:** test the exact file you will use. v1\'s first package wrote nonsense, because the merge had quietly gone wrong. Now the script compares the loss before and after merging, and the exam runs on the final file.' },
        { t: 'quiz', q: 'Why does the merge step compare two loss values?', options: ['To make the file smaller', 'To prove the merged model gives the same answers as base plus adapter', 'To train a little more'], answer: 1, why: 'Merging is only arithmetic, so the loss should hardly move: 3.3089 and 3.3129 for v2.', whyNot: { 0: 'The size changes later, in the compress step.', 2: 'Nothing learns while packaging.' } },
        { t: 'check', h: 'Make it real: package learn-1', body: 'You need the finished run from the last lesson, and a few GB of free disk space.',
          code: './lab package learn-1\nls -lh models/learn-1-q4_k_m.gguf\n./lab ask learn-1 "Say hello in five words"', lang: 'Terminal', items: ['The merge check printed similar losses.', 'The new file is about 505 MB in Finder or ls.', 'The model answered in real words, not nonsense.'] },
        { t: 'recap', points: ['Merge adds the adapter into the base weights.', 'Convert puts everything into one GGUF file.', 'Compress ([[quantise]]) makes it about three times smaller.', 'Always check after a merge. Your first v1 file wrote nonsense because of a bad one.'], cheat: [['./lab package NAME', 'make the 4-bit file'], ['./lab package NAME 8bit', 'a bigger, finer file']] }
      ] },
    // ------------------------------------------------------------------ 14
    { id: 'ft-compare', title: 'Is the new one really better?', mins: 6, needs: 'ft-package',
      goal: 'compare versions fairly and decide whether to keep one.',
      cards: [
        { t: 'read', h: 'v1 finished training. Was it a success?',
          body: 'v1 was much better at commits and completion. But its explanations got **worse** than the untrained base: 91% fell to 79%. The likely reason is that v1 had no body or explain examples at all.\n\nA model that learns new things can lose old ones. This is [[forgetting]].',
          points: ['So always run the whole exam, not only the job you worked on.', 'v2 got examples for every job, and explanations came back to 93%.'] },
        { t: 'viz', h: 'Three versions, one job at a time',
          nodes: { base: N(180, 320, 'base', { shape: 'bar', w: 110, h: 105, sub: '42%', kind: 'n' }), v1: N(400, 320, 'v1', { shape: 'bar', w: 110, h: 185, sub: '74%', kind: 'b' }), v2: N(620, 320, 'v2', { shape: 'bar', w: 110, h: 215, sub: '86%', kind: 'a' }) }, vars: { job: 'commit' },
          steps: [
            { cap: 'Commit: each version passes the checks more often.', do: [['var', 'job', 'commit']] },
            { cap: 'Completion: v1 learned it, then v2 added almost nothing.', do: [['var', 'job', 'completion'], ['set', 'base', { h: 3, sub: '0%' }], ['set', 'v1', { h: 50, sub: '20%' }], ['set', 'v2', { h: 53, sub: '21%' }]] },
            { cap: 'Body: only v2 had examples for this job, and it jumped.', do: [['var', 'job', 'body'], ['set', 'base', { h: 13, sub: '5%' }], ['set', 'v1', { h: 35, sub: '14%' }], ['set', 'v2', { h: 190, sub: '76%', state: 'ok' }]] },
            { cap: 'Explain: v1 forgot some of it. v2 won it back.', do: [['var', 'job', 'explain'], ['set', 'base', { h: 228, sub: '91%' }], ['set', 'v1', { h: 198, sub: '79%', state: 'bad' }], ['set', 'v2', { h: 233, sub: '93%', state: undefined }]] }
          ],
          predict: { at: 2, q: 'v2 was the first version with body examples: 176 of them. What happened to the body score?', options: ['Hardly any change', 'It rose from 14% to 76%', 'It fell'], answer: 1, why: 'A small set of correct examples can teach a clear format very well.' } },
        { t: 'quiz', kind: 'multi', q: 'Why might v2\'s 76% for bodies look better than it really is?', options: ['Claude wrote both the examples and most of the exam', 'It is an average over 120 cases', 'The exam may not look like your real requests'], answer: [0, 2], why: 'Shared style between lessons and exam helps the score. Real use is the true test.', whyNot: { 1: 'Averaging many cases makes a score more reliable, not less.' } },
        { t: 'cmds', list: ['./lab compare'], body: 'The lab prints the scores saved on the first full runs. The chart above uses commit and body scores graded again later with fairer rules, so a few numbers differ.' },
        { t: 'play', kind: 'terminal', h: 'Judge the versions', body: 'This is the real output. Read the table first, then the ship gates below it.',
          init: () => ({ pair: null, done1: false, done2: false }),
          cmds: [
            { re: /^\.\/lab\s+compare\s+(\S+)\s+(\S+)$/, help: './lab compare hittable-0.8b-v1 hittable-0.8b-v2', desc: 'scores side by side, old first', run(m, s) { const bad = [m[1], m[2]].find(x => !M4_NAMES[x]); if (bad) return { err: 'This simulator has saved scores for: ' + Object.keys(M4_NAMES).join(', ') }; const p = M4_NAMES[m[1]] + '>' + M4_NAMES[m[2]]; if (!M4_GATES[p]) return { err: 'Put the older version first, and compare neighbours: base with v1, or v1 with v2.' }; s.pair = p; if (p === 'base>v1') s.done1 = true; else s.done2 = true; return M4_TABLE(m[1], m[2]) + '\n\nShip gates for ' + m[2] + ':\n' + M4_GATES[p]; } }
          ],
          try: ['./lab compare qwen3.5-0.8b-base hittable-0.8b-v1', './lab compare hittable-0.8b-v1 hittable-0.8b-v2'],
          view: s => { const nodes = {}, [a, b] = (s.pair || 'base>v1').split('>'); ['commit', 'fim', 'body', 'explain'].forEach((k, i) => { const x = M4_RUN[a][k], y = M4_RUN[b][k], d = y - x, X = 115 + i * 190; if (s.pair) { nodes['a' + k] = N(X - 32, 260, a, { shape: 'bar', w: 54, h: Math.max(4, x * 2), sub: x + '%', kind: 'n' }); nodes['b' + k] = N(X + 32, 260, b, { shape: 'bar', w: 54, h: Math.max(4, y * 2), sub: y + '%', kind: 'a' }); } nodes['t' + k] = N(X, 340, k === 'fim' ? 'completion' : k, { w: 140, h: 48, sub: s.pair ? (d >= 0 ? '+' : '') + d + ' points' : '?', state: !s.pair ? 'off' : d < 0 ? 'bad' : d < 7 ? 'warn' : 'ok' }); }); return { nodes, vars: { comparing: s.pair ? a + ' → ' + b : 'nothing yet' } }; },
          hints: ['Click a suggestion to fill in a command.', 'Look for a minus sign, then for a very small plus.'],
          goals: [{ text: 'Compare the base with v1, and find the job v1 got worse at', check: s => s.done1, solve: ['./lab compare qwen3.5-0.8b-base hittable-0.8b-v1'] }, { text: 'Compare v1 with v2, and find the job that hardly moved', check: s => s.done2, solve: ['./lab compare hittable-0.8b-v1 hittable-0.8b-v2'] }],
          done: 'v1 lost 12 points on explain. v2 won them back, but completion gained only 1 point, and its gate still fails. That makes it the target for v3.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** checking only the job you trained for. v1 looked like a success until the whole exam showed that explain had dropped.\n\n**Better:** set a gate for **every** job before you train, such as "no job may get worse than the last version". Then the numbers decide, not your hopes.' },
        { t: 'quiz', q: 'A new version gains 12 points on commit and loses 12 on explain. Your app uses both. What should you do?', options: ['Ship it, the average is the same', 'Keep the old version, and retrain with explain examples in the mix', 'Delete the explain cases from the exam'], answer: 1, why: 'It forgot a job people use. Practising both jobs together is how v2 fixed the same problem.', whyNot: { 0: 'An average hides that one feature got clearly worse.', 2: 'The feature would still be worse. You would just stop seeing it.' } },
        { t: 'check', h: 'Make it real: judge learn-1', body: 'Use the same jobs you gave the base earlier. `compare` reads the newest result saved under each name, so do not run a partial exam on v1 or v2.',
          code: './lab exam learn-1 --task body,explain\n./lab compare qwen3.5-0.8b learn-1', lang: 'Terminal', items: ['I have both models\' body and explain scores.', 'I read ten of learn-1\'s wrong answers.', 'I can say what learn-1 is still bad at.'] },
        { t: 'recap', points: ['Compare on the same exam, with every job included.', 'A new version can forget old skills.', 'Ignore gaps small enough to be luck.', 'Real use is the final judge.'], cheat: [['./lab compare OLD NEW', 'scores side by side, with pass or fail'], ['./lab speed NAME', 'start-up time, memory and speed']] }
      ] },
    // ------------------------------------------------------------------ 15
    { id: 'ft-make-v3', title: 'Build v3 yourself', mins: 10, needs: 'ft-compare',
      goal: 'plan and run a full improvement, from weak spot to decision.',
      cards: [
        { t: 'read', h: 'What should v3 fix?',
          body: 'Completion: only 21% of first lines are right. And we have a good clue. v2 reused v1\'s completion examples and used just a fifth of them. They came from 8 projects, but `teaching/code-sources.txt` lists 18.\n\nSo here is a guess you can test: **new code from more projects will raise completion.** A good experiment starts with a guess you could be wrong about.',
          points: ['Change one main thing: the completion examples.', 'Keep the other jobs in the mix, so they are not forgotten.', 'Continue from v2, so its skills carry over.'] },
        { t: 'viz', h: 'The improvement loop',
          nodes: { m: N(130, 90, 'Measure', { kind: 'a' }), w: N(400, 90, 'Find weakness', { w: 150, kind: 'd' }), d: N(670, 90, 'Fix examples', { w: 150, kind: 'c' }), t: N(670, 290, 'Train', { kind: 'b' }), p: N(400, 290, 'Package', { kind: 'n' }), k: N(130, 290, 'Exam again', { w: 140, kind: 'a' }) },
          steps: [
            { cap: 'Measure: completion is at 21%.', do: [['set', 'm', { sub: '21%', state: 'active' }]] },
            { cap: 'Weakness: too little variety in the code it saw.', do: [['link', 'm', 'w'], ['send', 'm', 'w'], ['set', 'w', { sub: '8 projects' }]] },
            { cap: 'Fix: make examples from all 18 projects.', do: [['link', 'w', 'd'], ['send', 'w', 'd'], ['set', 'd', { sub: '18 projects' }]] },
            { cap: 'Train v3 from v2, with every job in the mix.', do: [['link', 'd', 't'], ['send', 'd', 't'], ['set', 't', { sub: 'overnight' }]] },
            { cap: 'Package it into one file.', do: [['link', 't', 'p'], ['send', 't', 'p']] },
            { cap: 'Take the full exam and compare with your guess.', do: [['link', 'p', 'k'], ['send', 'p', 'k'], ['set', 'k', { state: 'ok' }]] },
            { cap: 'Keep it or not, you learned something. Go round again.', do: [['link', 'k', 'm'], ['send', 'k', 'm', 'next']] }
          ],
          predict: { at: 3, q: 'v3 is about completion. What should its training examples contain?', options: ['Only completion examples', 'Completion plus every other job', 'Only the exam questions it got wrong'], answer: 1, why: 'v1 practised no explain examples and got worse at explaining. Old jobs must stay in the mix.' } },
        { t: 'quiz', q: 'For v3 you change the data, double the learning rate and raise the rank. The score rises 6 points. What helped?', options: ['The data', 'The learning rate', 'You cannot know'], answer: 2, why: 'Three things changed at once. Change one, and you know what caused the result.', whyNot: { 0: 'Maybe, but nothing here proves it.', 1: 'Maybe, but nothing here proves it.' } },
        { t: 'cmds', list: ['./lab examples', 'cp', './lab train', './lab package', './lab exam', './lab compare'], body: 'Six commands make a new version. Click one to see its flags and its usual trap.' },
        { t: 'play', kind: 'terminal', h: 'Rehearse v3', body: 'Practise before the real overnight run. The messages are the lab\'s own, shortened. No real v3 exists yet, so unknown numbers show as `?`.',
          init: () => ({ n: 0, forgot: false }),
          cmds: [
            { re: /^\.\/lab\s+examples\s+code\s+data\/examples-v3\/?$/, help: './lab examples code data/examples-v3', desc: '1. make completion examples', run: (m, s) => M4_STEP(s, 'data', '', '  spf13/cobra (Apache-2.0): ? examples\n  charmbracelet/bubbletea (MIT): ? examples\n  charmbracelet/lipgloss (MIT): ? examples\n  gin-gonic/gin (MIT): ? examples\n  … 14 more projects') },
            { re: /^cp\s+data\/examples-v2\/commit\.jsonl\s+data\/examples-v2\/hit_claude\.jsonl\s+data\/examples-v3\/?$/, help: 'cp data/examples-v2/commit.jsonl data/examples-v2/hit_claude.jsonl data/examples-v3/', desc: '2. add the other jobs', run: (m, s) => M4_STEP(s, 'mix', 'cp: directory data/examples-v3 does not exist', '') },
            { re: /^\.\/lab\s+train\s+hittable-0\.8b-v3\s+.*$/, help: './lab train hittable-0.8b-v3 --data data/examples-v3 --from hittable-0.8b-v2 --lr 5e-5 --mix commit=2,fim=0.5,body=2,explain=2', desc: '3. train', run(m, s) { if (!/--data\s+data\/examples-v3/.test(m[0])) return { err: 'Tell it where the examples are: --data data/examples-v3' }; if (!/--from\s+hittable-0\.8b-v2/.test(m[0])) return { err: 'The lab would accept this, but v3 would start again from the base and lose v2\'s skills. Add --from hittable-0.8b-v2.' }; if (s.n === 1) { s.forgot = true; return { err: 'The lab would accept this too, but the folder holds only completion examples, so v3 could forget the other jobs, as v1 did. Copy them in first.' }; } return M4_STEP(s, 'train', 'There are no examples yet. Make them first: ./lab examples code data/examples-v3', 'examples:\n  body        176 examples, using 352\n  commit      340 examples, using 680\n  explain     110 examples, using 220\n  fim           ? examples, using ?\n  continuing from runs/hittable-0.8b-v2/adapters.safetensors\n  … several hours …\ntrained layer in runs/hittable-0.8b-v3. next: ./lab package hittable-0.8b-v3'); } },
            { re: /^\.\/lab\s+package\s+hittable-0\.8b-v3$/, help: './lab package hittable-0.8b-v3', desc: '4. make the file', run: (m, s) => M4_STEP(s, 'package', 'There is nothing to package: runs/hittable-0.8b-v3 has no trained layer yet.', '== a. merge the trained layer into the weights (and check it)\nloss on a training example: base ? · base+adapter ? · merged ?\n== b. convert to .gguf (llama.cpp b11120)\n== c. compress to Q4_K_M\nsaved models/hittable-0.8b-v3-q4_k_m.gguf\nnext: ./lab exam hittable-0.8b-v3') },
            { re: /^\.\/lab\s+exam\s+hittable-0\.8b-v3(\s+--task\s+\S+)?$/, help: './lab exam hittable-0.8b-v3', desc: '5. full exam', run(m, s) { if (m[1]) return { err: 'For a new version, run every job. Leave out --task.' }; return M4_STEP(s, 'exam', 'There is no model file for hittable-0.8b-v3 yet. Package it first.', '  … 726 cases …\nsaved results/?.json (and .md, -cases.jsonl); logged in JOURNAL.md'); } },
            { re: /^\.\/lab\s+compare\s+hittable-0\.8b-v2\s+hittable-0\.8b-v3$/, help: './lab compare hittable-0.8b-v2 hittable-0.8b-v3', desc: '6. compare', run: (m, s) => M4_STEP(s, 'compare', 'There are no saved scores for hittable-0.8b-v3 yet. Run its exam first.', '| metric | hittable-0.8b-v2 | hittable-0.8b-v3 |\n|---|---|---|\n| commit · as written | 86% | ? |\n| fim · first line | 21% | ? |\n| body · key recall | 76% | ? |\n| explain · mentions | 93% | ? |') }
          ],
          try: ['./lab examples code data/examples-v3', 'cp data/examples-v2/commit.jsonl data/examples-v2/hit_claude.jsonl data/examples-v3/', './lab train hittable-0.8b-v3 --data data/examples-v3 --from hittable-0.8b-v2 --lr 5e-5 --mix commit=2,fim=0.5,body=2,explain=2', './lab package hittable-0.8b-v3', './lab exam hittable-0.8b-v3', './lab compare hittable-0.8b-v2 hittable-0.8b-v3'],
          view: s => { const nodes = {}, edges = [], at = [[140, 90], [400, 90], [660, 90], [660, 280], [400, 280], [140, 280]]; [['Examples', '18 projects'], ['Other jobs', 'so none is lost'], ['Train', 'from v2'], ['Package', 'one file'], ['Exam', '726 cases'], ['Compare', 'keep it?']].forEach(([l, sub], i) => { nodes['s' + i] = N(at[i][0], at[i][1], l, { w: 150, sub, state: i < s.n ? 'ok' : i === s.n ? 'active' : 'off' }); if (i) edges.push(['s' + (i - 1), 's' + i]); }); return { nodes, edges, vars: { done: s.n + ' of 6' } }; },
          goals: [
            { text: 'Prepare the data: new examples plus the other jobs', check: s => s.n >= 2, solve: ['./lab examples code data/examples-v3', 'cp data/examples-v2/commit.jsonl data/examples-v2/hit_claude.jsonl data/examples-v3/'] },
            { text: 'Train and package v3', check: s => s.n >= 4, solve: ['./lab train hittable-0.8b-v3 --data data/examples-v3 --from hittable-0.8b-v2 --lr 5e-5 --mix commit=2,fim=0.5,body=2,explain=2', './lab package hittable-0.8b-v3'] },
            { text: 'Exam it and compare with v2', check: s => s.n >= 6, solve: ['./lab exam hittable-0.8b-v3', './lab compare hittable-0.8b-v2 hittable-0.8b-v3'] }
          ], hints: ['Click a suggestion to fill in the long commands.', 'The order is: examples, other jobs, train, package, exam, compare.'], done: 'That is the whole loop. The real run needs the same six commands, one evening and one night.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** training first and looking for a reason afterwards. Any result can then be explained, and you learn nothing.\n\n**Better:** write one line before you start: "I change X, and I expect Y to go from A to B." If you are wrong, that is a real finding. Write it down too.' },
        { t: 'quiz', kind: 'order', q: 'Put one improvement round in order.', items: ['Read the wrong answers', 'Write down your guess', 'Make the new examples', 'Train and package', 'Run the full exam', 'Compare with your guess'], why: 'The guess comes before the training, so the result can prove it wrong.' },
        { t: 'check', h: 'Make it real: run v3', body: 'The first command downloads the missing projects from GitHub. Training will take several hours, so start it in the evening with the charger connected.',
          code: './lab examples code data/examples-v3\ncp data/examples-v2/commit.jsonl data/examples-v2/hit_claude.jsonl data/examples-v3/\n./lab train hittable-0.8b-v3 --data data/examples-v3 --from hittable-0.8b-v2 --lr 5e-5 --mix commit=2,fim=0.5,body=2,explain=2\n./lab package hittable-0.8b-v3\n./lab exam hittable-0.8b-v3\n./lab compare qwen3.5-0.8b-base hittable-0.8b-v2 hittable-0.8b-v3', lang: 'Terminal', items: ['I wrote my guess in JOURNAL.md before training.', 'I trained, packaged and examined v3.', 'I compared every job, not only completion.', 'I wrote what happened and why in JOURNAL.md.'] },
        { t: 'recap', points: ['Start with a weakness and a guess.', 'Change one main thing.', 'Keep old jobs in the mix, and continue from the last good version.', 'Write the result down, even when it fails.'], cheat: [['--from OLD', 'carry earlier learning forward'], ['JOURNAL.md', 'your record of guesses and results']] }
      ] },
    // ------------------------------------------------------------------ 16
    { id: 'ft-keep-improving', title: 'Choose the right fix every time', mins: 6, needs: 'ft-make-v3',
      goal: 'match a problem to its cheapest fix and plan the versions after v3.',
      cards: [
        { t: 'read', h: 'Is training always the answer?',
          body: 'No. Training is slow, and it can break other jobs. Try the cheapest fix that suits the problem, and train only when the model itself needs to change.',
          code: "cheapest\n  1. fix the prompt or a setting       minutes\n  2. add a check in the app            an hour\n  3. add 20-100 good examples, retrain a day\n  4. collect much more varied data     days\n  5. use a bigger base model           starts over\nmost expensive", lang: 'The ladder of fixes (rough effort)',
          points: ['Example: v1\'s endless lists were cut off mid-JSON. A repeat penalty fixed 2 of 8 cases, and a small app check rescued the rest.'] },
        { t: 'viz', h: 'Which fix?',
          nodes: { q1: N(130, 80, 'Bad answer', { w: 130, kind: 'e' }) },
          steps: [
            { cap: 'First ask: is the marking guide itself wrong?', do: [['add', 'a', N(370, 80, 'Exam wrong?', { w: 140, kind: 'd' })], ['link', 'q1', 'a']] },
            { cap: 'If so, fix the exam and train nothing.', do: [['add', 'a1', N(650, 80, 'Fix the exam', { w: 150, kind: 'c' })], ['link', 'a', 'a1', 'yes']] },
            { cap: 'If not: could a setting or an app check fix it?', do: [['add', 'b', N(370, 190, 'Setting?', { w: 140, kind: 'd' })], ['link', 'a', 'b'], ['add', 'b1', N(650, 190, 'Change it', { w: 150, kind: 'c' })], ['link', 'b', 'b1', 'yes']] },
            { cap: 'If not, add examples of that exact kind and retrain.', do: [['add', 'c', N(370, 310, 'Add examples', { w: 140, kind: 'b' })], ['link', 'b', 'c']] },
            { cap: 'If good examples stop helping, the model may be too small.', do: [['add', 'c1', N(650, 310, 'Bigger base', { w: 150, kind: 'c' })], ['link', 'c', 'c1', 'stuck']] }
          ],
          predict: { at: 2, q: 'The marking guide is right and the answer is really bad. What should you check next?', options: ['A setting or a small check in the app', 'A bigger base model', 'A new training run'], answer: 0, why: 'It takes minutes and cannot break other jobs. Training comes after that.' } },
        { t: 'play', kind: 'controls', h: 'Be the model doctor', body: 'Choose a problem, then the fix to try first.',
          init: () => ({ ok: {}, v: { p: 'Bodies lose their nesting', f: 'Use a bigger model' } }),
          controls: [{ id: 'p', type: 'select', label: 'Problem', options: Object.keys(M4_FIX), value: 'Bodies lose their nesting' }, { id: 'f', type: 'select', label: 'Fix', options: ['Use a bigger model', 'Add nested examples', 'Train fewer epochs', 'Change a setting'], value: 'Use a bigger model' }],
          update: s => { if (M4_FIX[s.v.p] === s.v.f) s.ok[s.v.p] = true; },
          view: s => { const good = M4_FIX[s.v.p] === s.v.f; return { nodes: { p: N(190, 190, s.v.p, { w: 270, kind: 'e' }), f: N(600, 190, s.v.f, { w: 190, kind: 'c', state: good ? 'ok' : 'bad' }) }, edges: [['p', 'f', good ? { tone: 'ok' } : { tone: 'bad', dash: true }]], vars: { solved: Object.keys(s.ok).length + ' of 3' } }; },
          goals: [{ text: 'Fix the lost nesting', check: s => !!s.ok['Bodies lose their nesting'], solve: [{ f: 'Add nested examples' }] }, { text: 'Fix a held-out loss that rises', check: s => !!s.ok['Held-out loss rises'], solve: [{ p: 'Held-out loss rises' }, { f: 'Train fewer epochs' }] }, { text: 'Fix JSON that stops at the limit', check: s => !!s.ok['JSON stops at the token limit'], solve: [{ p: 'JSON stops at the token limit' }, { f: 'Change a setting' }] }],
          hints: ['Lost nesting is a missing skill. Skills come from examples.'] },
        { t: 'read', h: 'The road after v3',
          body: 'Learn these when the basic loop feels easy. Each one needs a good exam first.',
          points: ['**Real-use exams:** save the bad answers you meet at work and turn them into new cases.', '[[distillation]]: a stronger open model writes many examples for your small one. The scripts are in `training/gpu/`.', '[[preference training]]: teach from pairs of "this answer is better than that one".', '**A bigger base:** repeat the whole loop with a larger model and compare the cost.'] },
        { t: 'quiz', q: 'You have tuned against the same exam for 20 versions. Scores rise, but the model feels no better in real use. Why?', options: ['You have slowly fitted the model to that exam', 'The model needs a higher temperature', 'The exam file is damaged'], answer: 0, why: 'Choosing versions by one exam slowly bends your choices towards it. Add fresh cases from real use.', whyNot: { 1: 'Temperature changes variety, not usefulness.', 2: 'A damaged file would fail, not slowly rise.' } },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** jumping to a bigger model when the small one fails.\n\n**Better:** climb the ladder from the cheapest step. v2 gained 62 points on bodies from 176 examples, with the same small model. Go bigger only when good, varied examples no longer help.' },
        { t: 'quiz', kind: 'order', q: 'Order these fixes from cheapest to most expensive.', items: ['Change a setting or the prompt', 'Add a small check in the app', 'Add 50 good examples and retrain', 'Collect much more varied data', 'Move to a bigger base model'], why: 'Start with minutes of work, and move to days only when the cheap steps have failed.' },
        { t: 'recap', points: ['Fix the exam, a setting or the app before you train.', 'Missing skills need examples. Weak data needs variety.', 'Refresh your exam with real cases.', 'For every version, know: what I changed, why, what I expected, what happened.'] }
      ] }
  ]
};
