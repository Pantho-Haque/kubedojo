// Module 1: what a model is, what is in its files, and how to talk to it.
// The course follows one real project: hittable-0.8b, fine-tuned from Qwen3.5-0.8B on a Mac. Every number, token id, file size and
// terminal line was read from that project's modellab/ folder on 2026-12-24. Anything invented for a demo says so on its card.
const N = (x, y, label, o) => ({ x, y, label, ...o });
const R = String.raw;

// Chart dots carry no text.
const DOT = (x, y, kind, w = 12, o) => N(x, y, '', { shape: 'circle', w, kind, ...o });

// The demo model of lesson 1: at each run, three candidate tokens with their chance in %. The first is the most likely.
const M1_ODDS = [
  [['{', 92], ['[', 5], ['Sure', 1]], [['"name"', 71], ['"email"', 18], ['"id"', 6]], [[':', 98], [',', 1], ['}', 1]],
  [['"Ada"', 95], ['"ada"', 3], ['""', 1]], [['}', 64], [',', 33], [']', 1]], [['<end>', 97], ['{', 2], ['//', 1]]
];
const M1_CHAT = [[['here', 60], ['I', 20], ['!', 9]], [['is', 90], ['are', 6], ['you', 2]], [['some', 50], ['your', 35], ['the', 12]], [['JSON', 74], ['code', 15], ['text', 6]], [['<end>', 40], [':', 38], ['.', 20]]];
const M1_AT = s => (s.chat ? M1_CHAT[s.n - 1] : M1_ODDS[s.n]) || null;

const M1_TEXTS = {
  'create a user named Ada': [[3081, 'create'], [264, ' a'], [1156, ' user'], [6725, ' named'], [49428, ' Ada']],
  'Unbelievable!': [[1743, 'Un'], [30754, 'belie'], [23017, 'vable'], [0, '!']],
  '{"name": "Ada"}': [[4754, '{"'], [591, 'name'], [763, '":'], [328, ' "'], [92055, 'Ada'], [8934, '"}']],
  '<<BASE_URL>>/users': [[2362, '<<'], [17900, 'BASE'], [7749, '_URL'], [2372, '>>'], [14, '/'], [4079, 'users']]
};

// Lesson 5: the question, and the two answers saved in results/.
const M1_ADA = R`{
  "messages": [
    {"role": "system", "content": "You write HTTP request bodies for an API client. Reply with one JSON object only: no prose, no code fence. ..."},
    {"role": "user", "content": "Request: POST <<BASE_URL>>/users\n...\nBody to write: create a user named Ada Lovelace with an email"}
  ],
  "temperature": 0.2,
  "max_tokens": 600
}`;
const M1_ANS = {
  'qwen3.5-0.8b': '{\n  "body": {\n    "email": "ada.lovelace@example.com",\n    "name": "Ada Lovelace"\n  },\n  "headers": { "Content-Type": "application/json" },\n  "method": "POST",\n  "url": "https://example.com/api/users"\n}',
  'hittable-0.8b-v2': '{\n  "email": "ada.love@email.com",\n  "name": "Ada Lovelace"\n}'
};

const M1_FILES = [['11K', 'LICENSE'], ['60K', 'README.md'], ['7.6K', 'chat_template.jinja'], ['2.8K', 'config.json'], ['3.2M', 'merges.txt'], ['1.6G', 'model.safetensors-00001-of-00001.safetensors'], ['50K', 'model.safetensors.index.json'], ['12M', 'tokenizer.json'], ['16K', 'tokenizer_config.json'], ['6.4M', 'vocab.json']];

const M1_SOFT = t => {
  const raw = [['"name"', 3.0], ['"email"', 2.2], ['"body"', 1.6], ['"id"', 0.6]];
  if (t === 0) return raw.map(([k], i) => [k, i === 0 ? 100 : 0]);
  const e = raw.map(([k, v]) => [k, Math.exp(v / t)]), sum = e.reduce((a, b) => a + b[1], 0);
  return e.map(([k, v]) => [k, Math.round(100 * v / sum)]);
};

const M1 = {
  title: 'What a model is, and how to talk to it',
  desc: 'Open the files, see the numbers, send a real request.',
  lessons: [
    // ------------------------------------------------------------------ 1
    { id: 'ft-next-token', title: 'A model guesses the next piece of text', mins: 6,
      goal: 'explain how a model writes an answer, one piece at a time.',
      cards: [
        { t: 'read', h: 'Where does an answer come from?',
          body: 'You type "create a user named Ada". The model answers with JSON. There is no database of answers inside, and no `if` statement about users.\n\nA [[model]] does only one thing: it reads some text and guesses **what comes next**. Then it adds that guess to the text and guesses again.',
          analogy: 'It is like the word suggestions above a phone keyboard, tapped again and again, with far better guesses.',
          points: ['Each small piece of text is called a [[token]].', 'Running a model to get an answer is called [[inference]].', 'This course follows one real project: `hittable-0.8b-v2`, a small model trained on a Mac to help inside an API app. Treat it as yours.', 'It started as a free model named Qwen3.5-0.8B. By the end you can take the same road.'] },
        { t: 'viz', h: 'One answer, built piece by piece', body: 'The bars are chances for the next token. These chances are made up for the picture.',
          nodes: { text: N(120, 90, 'Text so far', { w: 170, sub: 'your question', kind: 'a' }), model: N(360, 90, 'Model', { kind: 'b', w: 150, sub: '752M numbers' }), out: N(240, 300, '(empty)', { w: 280, sub: 'the answer', kind: 'n' }) },
          steps: [
            { cap: 'The whole text so far goes into the model.', do: [['link', 'text', 'model'], ['send', 'text', 'model', 'tokens']] },
            { cap: 'Out comes a chance for each of its 248,320 tokens. Three are drawn here.', do: [['add', 'a', N(540, 270, '{', { shape: 'bar', w: 72, h: 200, sub: '92%', kind: 'd' })], ['add', 'b', N(630, 270, '[', { shape: 'bar', w: 72, h: 14, sub: '5%', kind: 'd' })], ['add', 'c', N(720, 270, 'Sure', { shape: 'bar', w: 72, h: 5, sub: '1%', kind: 'd' })]] },
            { cap: 'One token is picked. Here the tallest bar wins: an opening brace.', do: [['set', 'a', { state: 'ok' }], ['link', 'a', 'out'], ['send', 'a', 'out', '{'], ['set', 'out', { label: '{' }]] },
            { cap: 'The picked token joins the text, and the longer text goes back in.', do: [['link', 'out', 'text'], ['send', 'out', 'text', '{'], ['set', 'text', { sub: 'question + {' }], ['send', 'text', 'model', 'again']] },
            { cap: 'The model has new chances, because the text has changed.', do: [['unlink', 'a', 'out'], ['set', 'a', { label: '"name"', h: 154, sub: '71%', state: undefined }], ['set', 'b', { label: '"email"', h: 40, sub: '18%' }], ['set', 'c', { label: '"id"', h: 14, sub: '6%' }]] },
            { cap: 'It repeats until the picked token is a special "end" token.', do: [['set', 'a', { label: '<end>', h: 210, sub: '97%', state: 'ok' }], ['set', 'out', { label: '{ "name": "Ada" }', state: 'ok' }], ['rm', 'b'], ['rm', 'c']] }
          ],
          predict: { at: 3, q: 'The model picked `{`. What does it do next?', options: ['Writes the rest in one go', 'Reads everything again, including `{`, and guesses one more', 'Looks up a saved answer'], answer: 1, why: 'It always produces one token, then repeats with the longer text.' } },
        { t: 'quiz', q: 'Your v2 made about 51 tokens per second in its speed test. Why does a longer answer take longer?', options: ['The model must run once for every token', 'The file is read from disk again', 'It checks each answer online'], answer: 0, why: 'One run gives one token. 100 tokens means about 100 runs, or roughly 2 seconds.', whyNot: { 1: 'The file is loaded into memory once, at the start.', 2: 'Nothing goes online. It all runs on your Mac.' } },
        { t: 'play', kind: 'controls', h: 'Be the loop', body: 'You choose each token. The chances are made up; the loop is real.',
          init: () => ({ n: 0, out: [], chat: false, end: false, v: {} }),
          controls: [
            { id: 'run', type: 'button', label: 'Pick the most likely', run(s, io) { const o = M1_AT(s); if (s.end || !o) return; io.send('model', 'out', o[0][0]); s.end = o[0][0] === '<end>'; if (!s.end) s.out.push(o[0][0]); s.n++; } },
            { id: 'odd', type: 'button', label: 'Pick the least likely first token', tone: 'bad', run(s, io) { if (s.n) return io.note('model', 'press Start again first'); s.chat = true; s.n = 1; s.out = ['Sure']; io.send('model', 'out', 'Sure'); } },
            { id: 'reset', type: 'button', label: 'Start again', run(s) { s.n = 0; s.out = []; s.chat = false; s.end = false; } }],
          view: s => { const o = s.end ? null : M1_AT(s), nodes = { text: N(120, 90, 'Text so far', { w: 170, kind: 'a', sub: s.out.length ? 'question + ' + s.out.length : 'question' }), model: N(360, 90, 'Model', { w: 130, kind: 'b', sub: 'run ' + s.n }), out: N(240, 290, s.out.join(' ') || '(empty)', { w: 280, kind: 'c', sub: s.end ? 'finished' : 'the answer', state: s.end ? (s.chat ? 'warn' : 'ok') : undefined }) }; (o || []).forEach(([k, p], i) => { nodes['o' + i] = N(540 + i * 90, 290, k, { shape: 'bar', w: 72, h: Math.max(5, p * 2.2), sub: p + '%', kind: 'd' }); }); return { nodes, edges: [['text', 'model'], ['model', 'out'], ['out', 'text']], vars: { 'model runs': s.n } }; },
          hints: ['Each press gives one token.', 'Six presses reach the end token.', 'For the last goal, press Start again, then the red button, then keep picking the most likely.'],
          goals: [{ text: 'Get the first token', check: s => s.n >= 1 && !s.chat, solve: ['run'] }, { text: 'Keep going until the end token', check: s => s.end && !s.chat, solve: ['run', 'run', 'run', 'run', 'run'] }, { text: 'Break it: start with an unlikely token and finish the answer', check: s => s.end && s.chat, solve: ['reset', 'odd', 'run', 'run', 'run', 'run', 'run'] }],
          done: 'One odd first token turned JSON into chat. Every later guess builds on the earlier ones, so the model never goes back to fix it.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** treating a model as a database. "It said so, so it must be stored in there."\n\n**Better:** treat every answer as a likely text, not a looked-up fact. The model can give a wrong email address with the same ease as a right one. That is why you will check answers with an exam later in this course.' },
        { t: 'quiz', kind: 'order', q: 'Put one turn of the loop in order.', items: ['The text so far goes into the model', 'Every token gets a chance', 'One token is picked', 'The token is added to the text', 'The longer text goes in again'], why: 'Text in, chances out, pick one, add it, repeat. The end token breaks the loop.' },
        { t: 'recap', points: ['A model reads text and guesses the next token.', 'The guess is added to the text, and it repeats.', 'A special end token stops the loop.', 'Training changes the guesses. It does not add rules or a database.'] }
      ] },
    // ------------------------------------------------------------------ 2
    { id: 'ft-tokens', title: 'Text becomes numbers', mins: 5, needs: 'ft-next-token',
      goal: 'read token ids and say why the model needs them.',
      cards: [
        { t: 'read', h: 'A model cannot read letters',
          body: 'Inside, a model only does maths. So text must first become numbers.\n\nA [[tokenizer]] cuts the text into known pieces and swaps each one for its id. These are the real ids in your model:',
          code: "create  a     user   named  Ada\n3081    264   1156   6725   49428", lang: 'Tokens',
          points: ['The list of known pieces is in `data/base-model/tokenizer.json`.', 'Spaces belong to the token: `" user"` starts with one.', 'Training never changes this list. v2 uses the same ids as the base.'] },
        { t: 'viz', h: 'There and back again',
          nodes: { t: N(110, 190, 'Unbelievable!', { w: 150, kind: 'a' }), k: N(290, 190, 'Tokenizer', { kind: 'c' }), grp: N(480, 190, 'Pieces', { shape: 'group', w: 170, h: 350 }), a: N(480, 80, '…'), b: N(480, 162, '…'), c: N(480, 244, '…'), d: N(480, 326, '…') },
          steps: [
            { cap: 'You send plain text.', do: [['link', 't', 'k'], ['send', 't', 'k']] },
            { cap: 'The tokenizer has no single token for this word, so it cuts it up.', do: [['link', 'k', 'grp'], ['set', 'a', { label: 'Un' }], ['set', 'b', { label: 'belie' }], ['set', 'c', { label: 'vable' }], ['set', 'd', { label: '!' }]] },
            { cap: 'Each piece becomes its id number.', do: [['set', 'a', { sub: '1743' }], ['set', 'b', { sub: '30754' }], ['set', 'c', { sub: '23017' }], ['set', 'd', { sub: '0' }]] },
            { cap: 'The model receives only the numbers.', do: [['add', 'm', N(690, 190, 'Model', { kind: 'b' })], ['link', 'grp', 'm'], ['send', 'grp', 'm', 'ids']] },
            { cap: 'Its answer is also a number, which is turned back into text.', do: [['send', 'm', 'grp', 'id']] }
          ],
          predict: { at: 1, q: 'How many tokens will `Unbelievable!` become?', options: ['1, because it is one word', '4', '13, one for each character'], answer: 1, why: 'Common words are one token. Rarer ones are cut into known pieces: here three, plus the exclamation mark.' } },
        { t: 'quiz', q: 'Training skips examples over 2,048 tokens. What is being counted?', options: ['Letters', 'Words', 'Pieces from the tokenizer'], answer: 2, why: 'The limit counts tokens, because memory use grows with tokens.', whyNot: { 0: 'One token often covers several letters.', 1: '"Unbelievable" is one word but three tokens.' } },
        { t: 'play', kind: 'controls', h: 'Look at real tokens', body: 'These cuts and ids came from your own tokenizer.',
          init: () => ({ v: { text: 'create a user named Ada' } }),
          controls: [{ id: 'text', type: 'select', label: 'Text', options: Object.keys(M1_TEXTS), value: 'create a user named Ada' }],
          view: s => { const ts = M1_TEXTS[s.v.text]; const nodes = {}; ts.forEach(([id, p], i) => { nodes['t' + i] = N(130 + (i % 3) * 250, i < 3 ? 120 : 260, JSON.stringify(p).slice(1, -1).replace(/ /g, '·').replace(/\\"/g, '"'), { w: 150, sub: String(id), kind: ['a', 'c', 'd'][i % 3] }); }); return { nodes, vars: { tokens: ts.length, letters: s.v.text.length } }; },
          goals: [{ text: 'Find the single word that is cut into pieces', check: s => s.v.text === 'Unbelievable!', solve: [{ text: 'Unbelievable!' }] }, { text: 'Find how a <<PLACEHOLDER>> is cut', check: s => s.v.text === '<<BASE_URL>>/users', solve: [{ text: '<<BASE_URL>>/users' }] }],
          hints: ['Open the Text menu. The dot · stands for a space.'], done: 'A placeholder is several tokens. The model has to learn to copy all of them, in order.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** guessing a length by counting words. JSON, code and placeholders use far more tokens than their word count suggests.\n\n**Better:** count with the model\'s own tokenizer. And remember that the question and the answer share the same limit, so a long question leaves less room for the answer.' },
        { t: 'quiz', kind: 'fill', q: 'Look back at the first example: `create a user named Ada`. How many tokens is it?', answer: ['5', 'five'], placeholder: 'a number', hints: ['Count the ids: 3081, 264, 1156, 6725, 49428.'], why: 'Five words, five tokens. Common English words are often one token each, with the space included.' },
        { t: 'recap', points: ['A tokenizer turns text into id numbers, and back.', 'A word can be one token or several.', 'Limits and speeds are counted in tokens.'] }
      ] },
    // ------------------------------------------------------------------ 3
    { id: 'ft-model-files', title: 'Inside the model folder', mins: 8, needs: 'ft-tokens',
      goal: 'open the model folder and say what every important file does.',
      cards: [
        { t: 'read', h: 'So what is "a model" on your disk?',
          body: 'It is a folder of ordinary files. Yours is `modellab/data/base-model/`. One file is huge because it holds the numbers. The others are small and explain how to use them.',
          code: "model.safetensors-00001-of-00001.safetensors  1.75 GB  the numbers\nconfig.json                                   2.9 KB   the shape\ntokenizer.json                                12.8 MB  text <-> ids\nchat_template.jinja                           7.8 KB   how a chat is written\nREADME.md, LICENSE                                     notes and terms", lang: 'Files',
          points: ['None of these is a program. [[llama.cpp]] is the program that uses them.', 'The numbers are called [[weights]].'] },
        { t: 'viz', h: 'What each file is for',
          nodes: { cfg: N(130, 60, 'config.json', { w: 170, sub: 'shape', kind: 'a' }), tok: N(130, 150, 'tokenizer.json', { w: 170, sub: 'text and ids', kind: 'c' }), tpl: N(130, 240, 'chat_template', { w: 170, sub: 'chat layout', kind: 'd' }), wts: N(130, 330, 'safetensors', { w: 170, sub: '873M numbers', kind: 'b' }), prog: N(420, 190, 'Program', { w: 140, sub: 'does the maths' }), ans: N(680, 190, 'Answer', { state: 'off' }) },
          steps: [
            { cap: '`config.json` says how to arrange the numbers: 24 layers, each 1,024 wide.', do: [['focus', 'cfg', 'prog'], ['link', 'cfg', 'prog'], ['send', 'cfg', 'prog']] },
            { cap: 'The safetensors file fills that empty shape with numbers.', do: [['focus', 'wts', 'prog'], ['link', 'wts', 'prog'], ['send', 'wts', 'prog']] },
            { cap: '`chat_template.jinja` lays out your message the way the model expects.', do: [['focus', 'tpl', 'prog'], ['link', 'tpl', 'prog'], ['send', 'tpl', 'prog']] },
            { cap: '`tokenizer.json` turns that text into ids.', do: [['focus', 'tok', 'prog'], ['link', 'tok', 'prog'], ['send', 'tok', 'prog']] },
            { cap: 'Now the program can calculate an answer.', do: [['link', 'prog', 'ans'], ['set', 'ans', { state: 'ok' }], ['send', 'prog', 'ans']] },
            { cap: 'Fine-tuning changes only the numbers. The other files stay the same.', do: [['focus', 'wts'], ['set', 'wts', { state: 'active' }]] }
          ],
          predict: { at: 5, q: 'When we train v2, which file\'s contents need to change?', options: ['config.json', 'tokenizer.json', 'The safetensors file'], answer: 2, why: 'Learning means changing the numbers. The shape and the token list stay the same.' } },
        { t: 'viz', h: 'How a program opens the big file', body: 'The strip is the file from start to end. It is not to scale: the last part is really 29,000 times longer than the header.',
          nodes: { len: N(90, 110, '8 bytes', { w: 110, h: 70, sub: 'length', kind: 'd' }), head: N(250, 110, 'JSON list', { w: 170, h: 70, sub: '59,840 bytes', kind: 'c' }), raw: N(560, 110, 'Raw numbers', { w: 410, h: 70, sub: '1.75 GB', kind: 'b' }) },
          steps: [
            { cap: 'The program reads the first 8 bytes. They hold one number: 59840.', do: [['focus', 'len'], ['note', 'len', '59840']] },
            { cap: 'So it reads the next 59,840 bytes. That is a JSON list of every table.', do: [['focus', 'len', 'head'], ['link', 'len', 'head'], ['send', 'len', 'head']] },
            { cap: 'One entry gives a name, a number type and a shape.', do: [['add', 'ent', N(250, 290, 'layers.0 up_proj', { w: 190, sub: 'BF16, 3584 × 1024', kind: 'c' })], ['link', 'head', 'ent']] },
            { cap: 'It also says where that table starts and ends in the last part.', do: [['add', 'tab', N(560, 290, 'One table', { w: 200, sub: '3.67M numbers', kind: 'b' })], ['link', 'ent', 'tab', 'position'], ['link', 'raw', 'tab']] },
            { cap: 'The program repeats this for all 488 tables, and the model is loaded.', do: [['set', 'raw', { state: 'ok' }], ['var', 'tables', 488]] }
          ],
          predict: { at: 1, q: 'The first 8 bytes say 59840. What is that number for?', options: ['It is the number of layers', 'It tells the program how long the JSON list is', 'It is a password'], answer: 1, why: 'The list can have any length, so the file must say where it ends. The numbers start right after it.' } },
        { t: 'read', h: 'Inside the 1.75 GB file',
          body: 'A [[safetensors]] file has three parts, one after another. The first 8 bytes hold the length of the header. The header is JSON that lists every table of numbers. All the rest is raw numbers.\n\nEach table is a [[tensor]]. Yours has 488 of them. Most numbers take 2 bytes: 873,438,784 × 2 bytes ≈ 1.75 GB.',
          code: "bytes 0-7     59840 (length of the header)\nnext 59840    {\"...layers.0.mlp.up_proj.weight\":\n               {\"dtype\":\"BF16\",\n                \"shape\":[3584,1024], ...}, ...}\nthe rest      raw numbers", lang: 'File layout',
          points: ['About 752 million numbers are the text model.', 'The rest are for images and an extra block. The app uses neither, so packaging leaves them out.'] },
        { t: 'quiz', kind: 'mcq', q: 'A tensor is named `layers.0.mlp.up_proj.weight` with shape `[3584, 1024]`. How many numbers is that?', options: ['4,608', 'About 3.7 million', '1.75 billion'], answer: 1, why: '3,584 × 1,024 = 3,670,016 numbers, in one table of one layer.', whyNot: { 0: 'That adds the sides. A table has rows times columns.', 2: 'That is the size of the whole file in bytes.' } },
        { t: 'cmds', list: ['ls', 'cat', 'head', 'od'], body: 'Four ordinary commands are enough to look inside a model. They only read.' },
        { t: 'play', kind: 'terminal', h: 'Explore the folder', body: 'You are in `modellab/`. The values are the real ones; long outputs are shortened.',
          init: () => ({ ls: false, cfg: false, head: false }),
          cmds: [
            { re: /^ls\s+(-\w+\s+)?data\/base-model\/?$/, help: 'ls -lh data/base-model', desc: 'list the model files', run(m, s) { s.ls = true; const long = /l/.test(m[1] || ''); return M1_FILES.map(([z, n]) => long ? '-rw-r--r--  1 you  staff  ' + z.padStart(5) + ' Dec 20 10:12 ' + n : n).join('\n'); } },
            { re: /^cat\s+data\/base-model\/config\.json$/, help: 'cat data/base-model/config.json', desc: 'read the shape', run(m, s) { s.cfg = true; return '{\n    "model_type": "qwen3_5",\n    "text_config": {\n        "dtype": "bfloat16",\n        "hidden_size": 1024,\n        "intermediate_size": 3584,\n        "num_hidden_layers": 24,\n        "vocab_size": 248320\n    }\n}'; } },
            { re: /^cat\s+data\/base-model\/\S*safetensors$/, help: 'cat data/base-model/*.safetensors', desc: 'try to read the numbers as text', run: () => ({ err: 'The simulator stops here: a real terminal would print 1.75 GB of unreadable symbols. Read only the first bytes with head -c 8.' }) },
            { re: /^head\s+-c\s+8\s+data\/base-model\/\S*safetensors\s*\|\s*od\s+-An\s+-t\s*u8$/, help: 'head -c 8 data/base-model/*.safetensors | od -An -t u8', desc: 'read the header length', run(m, s) { s.head = true; return '                59840'; } },
            { re: /^head\s+-c\s+8\s+data\/base-model\/\S*safetensors$/, help: 'head -c 8 data/base-model/*.safetensors', desc: 'the same 8 bytes, not decoded', run: () => ({ err: 'These 8 bytes are a number, not text, so a terminal cannot show them. Add: | od -An -t u8' }) }
          ],
          try: ['ls -lh data/base-model', 'cat data/base-model/config.json', 'head -c 8 data/base-model/*.safetensors | od -An -t u8'],
          view: s => ({ nodes: { dir: N(130, 190, 'base-model/', { w: 150, kind: 'a', state: s.ls ? 'ok' : undefined }), cfg: N(440, 90, 'config.json', { w: 190, sub: s.cfg ? '24 layers' : 'not opened', kind: 'c', state: s.cfg ? 'ok' : 'off' }), st: N(440, 290, 'safetensors', { w: 190, sub: s.head ? 'list: 59,840 bytes' : 'not opened', kind: 'b', state: s.head ? 'ok' : 'off' }) }, edges: [['dir', 'cfg'], ['dir', 'st']] }),
          hints: ['Click a suggestion under the terminal.', 'The number of layers is in `config.json`.', 'Read 8 bytes with `head -c 8`, then turn them into a number with `od`.'],
          goals: [{ text: 'List the files', check: s => s.ls, solve: ['ls -lh data/base-model'] }, { text: 'Find how many layers the model has', check: s => s.cfg, solve: ['cat data/base-model/config.json'] }, { text: 'Read the header length from the first 8 bytes of the big file', check: s => s.head, solve: ['head -c 8 data/base-model/*.safetensors | od -An -t u8'] }],
          done: 'You opened a model with four everyday commands. It really is just files.' },
        { t: 'check', h: 'Make it real: open the header yourself', body: 'Run these from `modellab/`. They only read the file.',
          code: R`ls -lh data/base-model

python3 -c "
import json, struct
f = open('data/base-model/model.safetensors-00001-of-00001.safetensors', 'rb')
n = struct.unpack('<Q', f.read(8))[0]
h = json.loads(f.read(n))
print(n, 'header bytes,', len(h), 'entries')
for k in list(h)[:20]: print(k, h[k].get('shape'))
"`, lang: 'Terminal', items: ['I found the 1.6G file.', 'I saw tensor names and shapes printed.'] },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** thinking a file on your disk is bigger or smaller than it should be, because two tools disagree. `ls -lh` says 1.6G and Finder says 1.75 GB for the same file.\n\n**Better:** know the two units. `ls -h` counts in steps of 1,024 and Finder in steps of 1,000. When it matters, compare exact bytes: this file has 1,746,942,600.' },
        { t: 'quiz', kind: 'multi', q: 'You copy only the safetensors file to a friend. What will your friend still need to run the model from this folder?', options: ['`config.json`, for the shape', '`tokenizer.json`, for text and ids', 'Your training examples', 'A program that does the maths'], answer: [0, 1, 3], why: 'The numbers alone have no meaning. The program needs the shape and the token list too.', whyNot: { 2: 'Examples are used only during training. The finished model does not read them.' } },
        { t: 'recap', points: ['A model is a folder: numbers, a shape, a token list and a chat layout.', 'A safetensors file is a length, a JSON list and raw numbers.', 'Fine-tuning changes only the numbers.'], cheat: [['ls -lh data/base-model', 'see the model files'], ['cat data/base-model/config.json', 'see its shape']] }
      ] },
    // ------------------------------------------------------------------ 4
    { id: 'ft-inside-layers', title: 'What the numbers do', mins: 7, needs: 'ft-model-files',
      goal: 'follow one token through the layers and calculate one weighted sum by hand.',
      cards: [
        { t: 'read', h: 'How can multiplying numbers write JSON?',
          body: 'Each token id is swapped for a row of 1,024 numbers that stands for its meaning. This is its [[embedding]].\n\nThat row then passes through 24 [[layer]]s. Each one multiplies it by weights and adds things up. The row slowly changes from "what this token is" into "what should come next".',
          analogy: 'Think of 24 editors in a line. Each adds notes to the same page. The last page is used to choose the next word.',
          points: ['[[attention]] lets a token use information from earlier tokens.', 'The [[feed-forward]] part then works on each token alone.'] },
        { t: 'viz', h: 'One token\'s trip', size: [800, 380],
          nodes: { id: N(80, 190, '49428', { w: 100, sub: '" Ada"', kind: 'a' }), emb: N(230, 190, 'Embedding', { sub: 'row 49428', kind: 'c' }) },
          steps: [
            { cap: 'The id picks one row from a table of 248,320 rows.', do: [['link', 'id', 'emb'], ['send', 'id', 'emb']] },
            { cap: 'That row of 1,024 numbers enters layer 0.', do: [['add', 'l0', N(480, 190, 'Layer 0', { shape: 'group', w: 230, h: 240 })], ['add', 'att', N(480, 145, 'Attention', { kind: 'b', w: 150, sub: 'look back' })], ['add', 'ff', N(480, 245, 'Feed-forward', { kind: 'd', w: 150, sub: 'think' })], ['link', 'emb', 'att']] },
            { cap: 'Attention mixes in facts from earlier tokens, like "create a user".', do: [['set', 'att', { state: 'active' }], ['note', 'att', 'what came before?']] },
            { cap: 'Feed-forward multiplies by large tables and changes the row again.', do: [['link', 'att', 'ff'], ['send', 'att', 'ff'], ['set', 'att', { state: undefined }], ['set', 'ff', { state: 'active' }]] },
            { cap: 'The same kind of step repeats in all 24 layers, each with its own numbers.', do: [['add', 'rest', N(700, 145, '23 more', { w: 110, kind: 'n' })], ['link', 'ff', 'rest'], ['send', 'ff', 'rest'], ['set', 'ff', { state: undefined }]] },
            { cap: 'The final row is compared with every token, giving one score each.', do: [['add', 'sc', N(700, 290, 'Scores', { w: 110, sub: '248,320', kind: 'e' })], ['link', 'rest', 'sc'], ['send', 'rest', 'sc']] }
          ],
          predict: { at: 2, q: '" Ada" could be a person, a programming language or a company. How can the model tell?', options: ['It asks the tokenizer', 'It looks back at the earlier tokens', 'It always assumes a person'], answer: 1, why: 'Attention lets this token use "create a user named", which points to a person.' } },
        { t: 'quiz', kind: 'fill', q: 'Do one weighted sum yourself. The inputs are 2 and 3. The weights are 0.5 and −1. What is 2 × 0.5 + 3 × (−1)?', answer: ['-2', '−2'], placeholder: 'a number', hints: ['Do the two multiplications first.', '1 plus −3 is…'], why: '1 + (−3) = −2. A model does billions of these small sums for every token.' },
        { t: 'play', kind: 'code', h: 'Write the core of a neural network', body: 'Finish `weightedSum`: multiply each input by its weight and add it all up.',
          starter: "function weightedSum(inputs, weights) {\n  let total = 0;\n  // multiply each input by its weight, and add it to total\n\n  return total;\n}\n\nconsole.log(weightedSum([2, 3], [0.5, -1]));", expose: ['weightedSum'],
          init: () => ({}),
          view: s => { let r = '?'; try { r = s.api && s.api.weightedSum ? s.api.weightedSum([2, 3], [0.5, -1]) : '?'; } catch (e) { r = 'error'; } return { nodes: { a: N(120, 100, '2', { shape: 'circle', kind: 'a' }), b: N(120, 280, '3', { shape: 'circle', kind: 'a' }), o: N(480, 190, String(r), { shape: 'circle', w: 90, kind: 'c', state: r === -2 ? 'ok' : undefined }) }, edges: [['a', 'o', '× 0.5'], ['b', 'o', '× -1']] }; },
          goals: [
            { text: 'Get −2 for the example', check: s => { try { return s.api.weightedSum([2, 3], [0.5, -1]) === -2; } catch (e) { return false; } }, solve: ["function weightedSum(inputs, weights) {\n  let total = 0;\n  for (let i = 0; i < inputs.length; i++) total += inputs[i] * weights[i];\n  return total;\n}\n\nconsole.log(weightedSum([2, 3], [0.5, -1]));"] },
            { text: 'Change the second weight in the console.log line to 1, so it prints 4', check: s => (s.out || []).join(' ').trim() === '4', solve: ["function weightedSum(inputs, weights) {\n  let total = 0;\n  for (let i = 0; i < inputs.length; i++) total += inputs[i] * weights[i];\n  return total;\n}\n\nconsole.log(weightedSum([2, 3], [0.5, 1]));"] }
          ], hints: ['Use a for loop over the positions.', '`total += inputs[i] * weights[i];`'], done: 'You changed a weight and the output changed. That is all training does, many times over.' },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** looking for the one weight that "knows" about users or JSON, so you can fix it by hand.\n\n**Better:** think of a skill as spread over millions of small numbers. You cannot edit it like a config file. You change it by showing examples, and training moves many weights a little.' },
        { t: 'quiz', q: 'What does attention add that the feed-forward part cannot?', options: ['Information from earlier tokens', 'More layers', 'New words in the token list'], answer: 0, why: 'Attention is the only part where tokens share information. Feed-forward works on each token alone.', whyNot: { 1: 'The number of layers is fixed: 24.', 2: 'The token list is fixed before training starts.' } },
        { t: 'recap', points: ['Each token becomes a row of 1,024 numbers.', '24 layers change that row, using multiplications and sums.', 'The last row gives a score to every possible token.', 'Change the weights and you change the answers.'] }
      ] },
    // ------------------------------------------------------------------ 5
    { id: 'ft-ask-model', title: 'Send a real request to your model', mins: 9, needs: 'ft-model-files',
      goal: 'start the model, send it a question and read every part of the exchange.',
      cards: [
        { t: 'read', h: 'How do you ask a file a question?',
          body: 'A model file cannot run by itself. We start a program, [[llama-server]], and give it the file. It loads the numbers into memory and waits on a local web address.\n\nThen we send a normal HTTP request, just like calling any API. To compare two models, we send **the same request** to each.',
          code: "./lab serve hittable-0.8b-v2\n\n# which starts, in short:\nllama-server --model models/hittable-0.8b-v2-q4_k_m.gguf \\\n  --host 127.0.0.1 --port 8090 --ctx-size 16384 \\\n  --parallel 2 --cont-batching --jinja --no-webui", lang: 'Terminal',
          points: ['`127.0.0.1` means "this Mac only".', '`--ctx-size` is the [[context]]: how many tokens of text it can hold.', '`--jinja` turns on the chat template file.'] },
        { t: 'viz', h: 'The full round trip',
          nodes: { you: N(90, 100, 'You', { sub: 'curl or app', kind: 'a' }), srv: N(330, 100, 'llama-server', { w: 140, sub: 'port 8090', kind: 'b' }), file: N(330, 300, '.gguf file', { shape: 'db', w: 130, h: 70, kind: 'n' }) },
          steps: [
            { cap: '`./lab serve` starts the server, which loads the model file into memory.', do: [['link', 'file', 'srv'], ['send', 'file', 'srv', '505 MiB']] },
            { cap: 'You POST a JSON request with your messages.', do: [['link', 'you', 'srv'], ['send', 'you', 'srv', 'JSON']] },
            { cap: 'The chat template turns the messages into one long text.', do: [['add', 'tpl', N(570, 60, 'One text', { w: 140, sub: '<|im_start|>...', kind: 'd' })], ['link', 'srv', 'tpl']] },
            { cap: 'The tokenizer turns that text into ids.', do: [['add', 'ids', N(570, 180, 'Token ids', { w: 140, sub: '132 of them', kind: 'c' })], ['link', 'tpl', 'ids'], ['send', 'tpl', 'ids']] },
            { cap: 'The model picks tokens one by one until the end token.', do: [['add', 'loop', N(570, 300, 'Guess loop', { w: 140, sub: 'token by token', kind: 'e' })], ['link', 'ids', 'loop'], ['send', 'ids', 'loop']] },
            { cap: 'The tokens become text again and return to you inside JSON.', do: [['link', 'loop', 'srv'], ['send', 'loop', 'srv', 'text'], ['send', 'srv', 'you', 'JSON', 'ok']] }
          ],
          predict: { at: 2, q: 'You sent two messages, "system" and "user". What does the model itself see?', options: ['Two separate JSON objects', 'One long text with markers in it', 'Only the user message'], answer: 1, why: 'The model only continues text, so the server flattens the chat into one text.' } },
        { t: 'read', h: 'The exact input',
          body: 'This is a request for a body. The **system** message gives the rules. The **user** message gives the task. The app writes both; you only type the last line.',
          code: R`curl -s http://127.0.0.1:8090/v1/chat/completions \
  -H 'Content-Type: application/json' -d '{
  "messages": [
    {"role":"system","content":"You write HTTP request bodies for an API client. Reply with one JSON object only: no prose, no code fence. ..."},
    {"role":"user","content":"Request: POST <<BASE_URL>>/users\nContent-Type: application/json\nEnvironment keys: AUTH_TOKEN, BASE_URL\nBody to write: create a user named Ada Lovelace with an email"}
  ],
  "temperature": 0.2, "max_tokens": 600,
  "response_format": {"type":"json_object"},
  "chat_template_kwargs": {"enable_thinking": false}
}'`, lang: 'Request' },
        { t: 'read', h: 'What the model really sees, and what returns',
          body: 'The [[chat template]] adds markers such as `<|im_start|>`. It ends with the word "assistant", so the most likely next text is an answer.\n\nThe reply is JSON. The useful part is `choices[0].message.content`.',
          code: R`<|im_start|>system
You write HTTP request bodies ...<|im_end|>
<|im_start|>user
Request: POST <<BASE_URL>>/users ...<|im_end|>
<|im_start|>assistant
<think>

</think>

--- the model continues from here ---

{"choices":[{"message":{"role":"assistant",
  "content":"{\n  \"email\": \"ada.love@email.com\",\n  \"name\": \"Ada Lovelace\"\n}"},
  "finish_reason":"stop"}], "usage":{...}}`, lang: 'Text and reply', points: ['The empty `<think>` block tells it to answer straight away.', '`finish_reason: "stop"` means it ended by itself. `"length"` means it hit the limit.'] },
        { t: 'quiz', kind: 'order', q: 'Put one request in order.', items: ['The server loads the model file', 'Your app sends JSON messages', 'The chat template makes one text', 'The tokenizer makes ids', 'The model picks tokens one by one', 'The answer returns as JSON'], why: 'Load once, then for every request: template, ids, guess loop, answer.' },
        { t: 'cmds', list: ['./lab serve', 'cat', 'curl', 'jq', 'kill'], body: 'The question is saved in `ada.json`, so you can send exactly the same bytes to both models.' },
        { t: 'play', kind: 'terminal', h: 'Compare two models yourself', body: 'The answers are the real saved ones. Only one server can use port 8090 at a time.',
          init: () => ({ up: null, base: false, v2: false, early: false }),
          cmds: [
            { re: /^cat\s+ada\.json$/, help: 'cat ada.json', desc: 'see the question', run: () => M1_ADA },
            { re: /^\.\/lab\s+serve\s+(\S+?)\s*(&?)$/, help: './lab serve hittable-0.8b-v2 &', desc: 'start a model in the background', run(m, s, io) { if (!['qwen3.5-0.8b', 'hittable-0.8b-v2'].includes(m[1])) return { err: 'This simulator has two models: qwen3.5-0.8b (the base) and hittable-0.8b-v2.' }; if (!m[2]) return { err: 'Without & the server keeps this terminal busy, and you could not type the next command. Add & at the end.' }; if (s.up) return { err: 'A server is already using port 8090. Stop it first: kill -INT %1' }; s.up = m[1]; io.send('file', 'srv', 'load'); return '  starting llama-server with ' + m[1] + ' …\n\n  Serving ' + m[1] + '\n  http://127.0.0.1:8090\n  ctrl+c stops it.'; } },
            { re: /^kill\s+-INT\s+%1$/, help: 'kill -INT %1', desc: 'stop the server, like ctrl+c', run(m, s) { if (!s.up) return { err: 'kill: %1: no such job' }; s.up = null; return '  stopped.'; } },
            { re: /^curl\s+-sS\s+--json\s+@ada\.json\s+(http:\/\/)?127\.0\.0\.1:8090\/v1\/chat\/completions(\s*\|\s*jq\s+-r\s+'?\.choices\[0\]\.message\.content'?)?$/, help: "curl -sS --json @ada.json http://127.0.0.1:8090/v1/chat/completions | jq -r '.choices[0].message.content'", desc: 'send the question, print the answer', run(m, s, io) { if (!s.up) { s.early = true; return { err: "curl: (7) Failed to connect to 127.0.0.1 port 8090 after 0 ms: Couldn't connect to server" }; } io.send('you', 'srv', 'JSON'); io.send('srv', 'you', 'answer', 'ok'); const a = M1_ANS[s.up]; s[s.up === 'qwen3.5-0.8b' ? 'base' : 'v2'] = true; return m[2] ? a : '{"choices":[{"finish_reason":"stop","index":0,"message":{"role":"assistant","content":' + JSON.stringify(a) + '}}],"object":"chat.completion"}'; } }
          ],
          try: ['cat ada.json', './lab serve qwen3.5-0.8b &', "curl -sS --json @ada.json http://127.0.0.1:8090/v1/chat/completions | jq -r '.choices[0].message.content'", 'kill -INT %1', './lab serve hittable-0.8b-v2 &'],
          view: s => ({ nodes: { you: N(110, 110, 'You', { kind: 'a' }), srv: N(440, 110, 'llama-server', { w: 160, kind: 'b', state: s.up ? 'ok' : 'off', sub: s.up ? 'port 8090' : 'stopped' }), file: N(440, 290, s.up || 'no model', { w: 190, kind: 'n', state: s.up ? undefined : 'off' }), r1: N(690, 110, 'base', { w: 130, sub: s.base ? 'whole request' : '?', state: s.base ? 'warn' : 'off' }), r2: N(690, 290, 'v2', { w: 130, sub: s.v2 ? 'body only' : '?', state: s.v2 ? 'ok' : 'off' }) }, edges: [['you', 'srv'], ['file', 'srv']] }),
          goals: [
            { text: 'Start the base model and ask it for the body', check: s => s.base, solve: ['./lab serve qwen3.5-0.8b &', "curl -sS --json @ada.json http://127.0.0.1:8090/v1/chat/completions | jq -r '.choices[0].message.content'"] },
            { text: 'Stop it, start v2 and send the same request', check: s => s.v2, solve: ['kill -INT %1', './lab serve hittable-0.8b-v2 &', "curl -sS --json @ada.json http://127.0.0.1:8090/v1/chat/completions | jq -r '.choices[0].message.content'"] },
            { text: 'Break it: send the request with no server running', check: s => s.early, solve: ['kill -INT %1', "curl -sS --json @ada.json http://127.0.0.1:8090/v1/chat/completions | jq -r '.choices[0].message.content'"] }
          ], hints: ['Click a suggestion to fill in a long command.', 'Stop the first server before you start the second.'], done: 'Same input, two models, two answers. The base wraps the body in a whole request. v2 gives only the body.' },
        { t: 'check', h: 'Make it real: talk to v2', body: 'Use two terminal windows, both inside `modellab/`. Press ctrl+c in the first when you finish.',
          code: R`# window 1
./lab serve hittable-0.8b-v2

# window 2
curl -s http://127.0.0.1:8090/v1/chat/completions -H 'Content-Type: application/json' -d '{"messages":[{"role":"system","content":"Reply with one JSON object only."},{"role":"user","content":"Request: POST <<BASE_URL>>/users\nBody to write: create a user named Ada with an email"}],"temperature":0.2,"max_tokens":200,"chat_template_kwargs":{"enable_thinking":false}}'`, lang: 'Terminal', items: ['The server printed its address.', 'I found the answer inside `choices[0].message.content`.', 'I stopped the server with ctrl+c.'] },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** testing two models with slightly different questions, then deciding which is better.\n\n**Better:** save the request in a file and send the same bytes to both, with the same settings. Then the model is the only thing that changed.' },
        { t: 'quiz', q: 'You get `curl: (7) Failed to connect to 127.0.0.1 port 8090`. What is the most likely cause?', options: ['The model gave a bad answer', 'No server is running on that port', 'Your question was too long'], answer: 1, why: 'The request never reached a model. Start the server and try again.', whyNot: { 0: 'A bad answer still arrives. Here nothing answered at all.', 2: 'The server would reply with an error message. Here there was no server to reply.' } },
        { t: 'recap', points: ['A server program loads the model file and listens on your Mac.', 'You send JSON messages; the chat template makes them one text.', 'To compare models, send the same request to each.'], cheat: [['./lab serve NAME', 'keep a model running on port 8090'], ['./lab ask NAME "question"', 'one question, one answer'], ['POST /v1/chat/completions', 'chat jobs: commit, body, explain'], ['POST /infill', 'code completion']] }
      ] },
    // ------------------------------------------------------------------ 6
    { id: 'ft-settings', title: 'The settings you send with a question', mins: 5, needs: 'ft-ask-model',
      goal: 'choose a temperature and a token limit, and say what each one does.',
      cards: [
        { t: 'read', h: 'Same model, same question, different answer?',
          body: 'The model gives odds, not one answer. The request decides **how to pick** from those odds. These settings change no weights, so they are not training.',
          code: "job          temperature  max tokens\nbody         0.2          600\ncompletion   0            64", lang: 'Your real settings',
          points: ['[[temperature]]: 0 always takes the top token. Higher takes more risks.', '`max_tokens`: the longest answer allowed.', '`response_format: json_object`: only tokens that keep the JSON valid are allowed.', '`dry_multiplier: 0.8`: makes repeating itself less likely, for bodies.'] },
        { t: 'viz', h: 'From scores to one token',
          nodes: { sc: N(110, 190, 'Raw scores', { w: 130, kind: 'b' }), t: N(300, 190, 'Temperature', { w: 130, sub: '0.2', kind: 'd' }), a: N(500, 330, '"name"', { shape: 'bar', w: 64, h: 150, kind: 'c' }), b: N(600, 330, '"email"', { shape: 'bar', w: 76, h: 100, kind: 'c' }), c: N(700, 330, '"body"', { shape: 'bar', w: 64, h: 70, kind: 'c' }) },
          steps: [
            { cap: 'The model gives raw scores. Here three tokens look possible.', do: [['link', 'sc', 't']] },
            { cap: 'A low temperature makes the favourite much stronger.', do: [['send', 'sc', 't'], ['set', 'a', { h: 240 }], ['set', 'b', { h: 24 }], ['set', 'c', { h: 8 }]] },
            { cap: 'A high temperature makes the odds more equal.', do: [['set', 't', { sub: '2.0' }], ['set', 'a', { h: 130 }], ['set', 'b', { h: 90 }], ['set', 'c', { h: 66 }]] },
            { cap: 'At 0, the favourite always wins, so answers barely vary.', do: [['set', 't', { sub: '0' }], ['set', 'a', { h: 260, state: 'ok' }], ['set', 'b', { h: 3 }], ['set', 'c', { h: 3 }]] }
          ],
          predict: { at: 1, q: 'The scores favour `"name"`. What will a low temperature of 0.2 do to its bar?', options: ['Make it shorter', 'Make it much taller than the others', 'Change nothing'], answer: 1, why: 'A low temperature makes the gap between the scores count for more, so the favourite takes nearly everything.' } },
        { t: 'quiz', q: 'Code completion uses temperature 0. Why?', options: ['It makes the model smaller', 'We want the most likely code, not a creative one', 'It teaches the model to code'], answer: 1, why: 'For code there is usually one best ending, so take the top choice.', whyNot: { 0: 'The size never changes with a setting.', 2: 'Settings do not teach. Only training changes the weights.' } },
        { t: 'play', kind: 'controls', h: 'Turn the temperature dial', body: 'The bars show the chance of each next token. The scores are made up for this demo.',
          init: () => ({ v: { t: 1 } }),
          controls: [{ id: 't', type: 'range', label: 'Temperature', min: 0, max: 2, step: 0.1, value: 1 }],
          view: s => { const p = M1_SOFT(s.v.t), nodes = {}; p.forEach(([k, v], i) => { nodes['b' + i] = N(140 + i * 170, 320, k, { shape: 'bar', w: 80, h: Math.max(4, v * 2.4), sub: v + '%', kind: 'c', state: i === 0 && v > 90 ? 'ok' : undefined }); }); return { nodes, vars: { temperature: s.v.t, 'top token': p[0][1] + '%' } }; },
          readout: s => M1_SOFT(s.v.t).map(([k, v]) => [k, v + '%']),
          hints: ["Slide all the way left for 0.", "Slide all the way right to make the odds more equal."],
          goals: [{ text: 'Make the top token win every time', check: s => s.v.t === 0, solve: [{ t: 0 }] }, { text: 'Make the choice risky: top token under 50%', check: s => M1_SOFT(s.v.t)[0][1] < 50, solve: [{ t: 2 }] }, { text: 'Set the body job\'s real value, 0.2', check: s => Math.abs(s.v.t - 0.2) < 0.001, solve: [{ t: 0.2 }] }] },
        { t: 'quiz', q: 'A body stops halfway, with `finish_reason: "length"`. What happened?', options: ['The model reached the token limit', 'The model crashed', 'The JSON was complete'], answer: 0, why: 'It hit `max_tokens`. In v1, long lists that never ended caused exactly this.', whyNot: { 1: 'A crash gives an error, not a finish reason.', 2: 'A complete answer ends with `"stop"`.' } },
        { t: 'read', h: 'Common mistake → best practice',
          body: '**Mistake:** seeing one bad answer and starting a training run.\n\n**Better:** first ask the same question again with a lower temperature and a higher `max_tokens`. That takes a minute. If the answer is still wrong every time, the model itself needs to learn.' },
        { t: 'recap', points: ['The model gives odds; settings choose from them.', 'Low temperature is steady, high temperature is varied.', 'Settings change the output but teach the model nothing.', 'Try a free settings fix before you train.'] }
      ] }
  ]
};
