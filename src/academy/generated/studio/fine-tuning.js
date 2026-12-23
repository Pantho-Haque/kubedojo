/* eslint-disable */
// Generated from content/academy/fine-tuning/ (glossary.js, m1.js, m2.js, m4.js, commands.js, course.js) by scripts/build-academy.mjs. Do not edit.
// Every [[term]] the lessons link to, in plain words.
const GLOSSARY = {
  'model': 'A very large set of numbers, plus the maths that uses them, which guesses the next piece of text.',
  'token': 'A small piece of text: a word, part of a word or a symbol. The unit a model reads and writes.',
  'inference': 'Running a model to get an answer. The opposite of training: the numbers do not change.',
  'tokenizer': 'The part that cuts text into tokens and swaps each one for its id number, and back.',
  'llama.cpp': 'The free program that runs `.gguf` model files on an ordinary computer.',
  'llama-server': 'The part of llama.cpp that keeps a model running and answers HTTP requests.',
  'weights': 'The numbers inside a model. "0.8B" means about 0.8 billion of them. Training changes them.',
  'safetensors': 'A simple file format for model numbers: a length, a JSON list of tables, then the raw numbers.',
  'tensor': 'A table of numbers with a name and a shape, such as 3584 rows by 1024 columns.',
  'embedding': 'The row of numbers that stands for one token. In your model it has 1,024 numbers.',
  'layer': 'One round of maths inside the model. Yours has 24, one after another.',
  'attention': 'The part of a layer that lets each token use information from earlier tokens.',
  'feed-forward': 'The part of a layer that works on each token alone, using large weight tables.',
  'context': 'The most text a model run can hold at once, counted in tokens. It includes the answer.',
  'chat template': 'A small file that turns a list of chat messages into the one text the model continues.',
  'temperature': 'A setting for how to pick from the odds. 0 takes the top token; higher values take more risks.',
  'exam': 'A fixed set of test cases with a marking guide. Also called an eval set. Never used for training.',
  'noise': 'Score changes caused by luck, not by the model getting better or worse.',
  'error analysis': 'Reading wrong answers and sorting them into groups, to find what to fix next.',
  'training example': 'One question with its right answer, in the same form the app will use.',
  'label': 'The right-answer half of a training example.',
  'teacher': 'Whoever writes the right answers: a person, real code or a stronger model.',
  'leakage': 'When exam questions, or near copies, get into the training data. The score then means nothing.',
  'loss': 'A number for how wrong the guesses were. It is large when the right token got a low chance.',
  'gradient': 'For each weight, the direction and strength of change that would affect the loss most.',
  'learning rate': 'How far the weights move at each step. Too big jumps around; too small is slow.',
  'LoRA': 'Low-Rank Adaptation. Freeze the model and train two thin tables beside each big one.',
  'rank': 'The narrow middle size of the LoRA tables. Yours is 16.',
  'held-out': 'Examples hidden from training and used only to check progress. Also called validation.',
  'epoch': 'One full pass through all the training examples.',
  'MLX': 'Apple\'s library for running and training models on a Mac\'s GPU.',
  'overfitting': 'Memorising the training examples instead of learning the general skill.',
  'GGUF': 'One file that holds a whole model for llama.cpp: settings, tokens, chat template and numbers.',
  'bit': 'The smallest unit of storage: a 0 or a 1. 8 bits make 1 byte.',
  'quantise': 'Store each number with fewer bits, which makes the file smaller and slightly less exact.',
  'forgetting': 'Losing an old skill while learning a new one, because the old one was not practised.',
  'distillation': 'Training a small model on answers written by a stronger one.',
  'preference training': 'Teaching with pairs of answers where one is marked better. DPO is a common method.'
};

;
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

;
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

;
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

;
// The course's command dictionary: every command the four terminal labs use. `./lab` is the project's own script (modellab/lab);
// its flags and messages were read from the script and training/train.py on 2026-12-24. The rest are standard macOS and Linux tools.
// Fields: kind, name (a memory hook), what, use, flags [[flag, meaning]], ex [[line, what you see]], trap, also.
const COMMANDS = {
  'ls': { kind: 'Files', name: 'Short for "list".',
    what: 'Lists the files in a folder.', use: 'ls [-l] [-h] FOLDER',
    flags: [['-l', 'One file per line, with its size and date.'], ['-h', 'Human sizes, such as 1.6G instead of a long number. Used with `-l`.'], ['-lh', 'Both together.']],
    ex: [['ls -lh data/base-model', 'Every model file with its size'], ['ls data/base-model', 'Only the names']],
    trap: '`-h` counts in steps of 1,024, so 1.6G here is the file Finder calls 1.75 GB.', also: ['cat', 'head'] },
  'cat': { kind: 'Files', name: 'Short for "concatenate": it prints files one after another.',
    what: 'Prints a whole text file in the terminal.', use: 'cat FILE',
    ex: [['cat data/base-model/config.json', 'The model\'s shape: layers, sizes, number type'], ['cat ada.json', 'The request you are about to send']],
    trap: 'Never use it on a model file: it would print gigabytes of unreadable symbols. Press ctrl+c if you did.', also: ['head', 'ls'] },
  'head': { kind: 'Files', name: 'Prints the head, meaning the start, of a file.',
    what: 'Reads only the beginning of a file, so it is safe on huge ones.', use: 'head -c BYTES FILE',
    flags: [['-c', 'How many bytes to read. Without it, `head` prints the first 10 lines.']],
    ex: [['head -c 8 data/base-model/*.safetensors | od -An -t u8', '59840'], ['head README.md', 'The first 10 lines']],
    trap: 'The first 8 bytes of a safetensors file are a number, not text. Pass them to `od` to read them.', also: ['od', 'cat'] },
  'od': { kind: 'Files', name: 'Short for "octal dump": an old tool that shows raw bytes as numbers.',
    what: 'Turns bytes into numbers you can read.', use: 'od -An -t u8',
    flags: [['-An', 'Hide the position column on the left.'], ['-t', 'How to read the bytes. `u8` means one unsigned number made of 8 bytes.']],
    ex: [['head -c 8 data/base-model/*.safetensors | od -An -t u8', '59840, the length of the JSON list']],
    trap: 'With no `-t`, it prints numbers in base 8, which look like nonsense here.', also: ['head'] },
  './lab serve': { kind: 'Lab', name: 'It serves a model, as a web server serves pages.',
    what: 'Starts llama-server with one model file and keeps it running on port 8090 of this computer.', use: './lab serve NAME &',
    ex: [['./lab serve hittable-0.8b-v2 &', 'Serving hittable-0.8b-v2, then http://127.0.0.1:8090'], ['kill -INT %1', 'stopped.']],
    trap: 'Only one server can use port 8090. Stop the first before you start another. The `&` puts it in the background, so you can keep typing.', also: ['curl', 'kill'] },
  'curl': { kind: 'HTTP', name: 'Reads as "see URL": a client for web addresses.',
    what: 'Sends an HTTP request and prints the reply. Here it sends your question to the model server.', use: 'curl -sS --json @FILE URL',
    flags: [['-sS', 'Hide the progress meter, but still show errors.'], ['--json', 'Send this JSON as a POST, with the right headers. `@ada.json` means "read it from the file ada.json".']],
    ex: [['curl -sS --json @ada.json http://127.0.0.1:8090/v1/chat/completions', 'One long line of JSON with the answer inside'], ['… with no server running', 'curl: (7) Failed to connect to 127.0.0.1 port 8090']],
    trap: 'Without the `@`, curl sends the text "ada.json" itself and not the file.', also: ['jq', './lab serve'] },
  'jq': { kind: 'HTTP', name: 'A query tool for JSON.',
    what: 'Picks one part out of a JSON reply.', use: "jq -r '.path.to[0].value'",
    flags: [['-r', 'Raw: print the text itself, without quotes and `\\n` marks.']],
    ex: [["jq -r '.choices[0].message.content'", 'Only the model\'s answer'], ["jq '.usage'", 'How many tokens were used']],
    trap: 'If the server returned an error, this path does not exist and jq prints `null`. Run curl alone to see the whole reply.', also: ['curl'] },
  'kill': { kind: 'Process', name: 'It sends a signal to a program. Most signals ask it to stop.',
    what: 'Stops the server you started in the background.', use: 'kill -INT %1',
    flags: [['-INT', 'Send "interrupt", the same signal as ctrl+c, so the lab can shut the model down properly.']],
    ex: [['kill -INT %1', 'stopped.'], ['jobs', 'Lists your background programs and their numbers']],
    trap: '`%1` is the first background job of this terminal. In another terminal window it means something else, or nothing.', also: ['./lab serve'] },
  './lab examples': { kind: 'Lab', name: 'It makes the teaching examples.',
    what: 'With `code`, it downloads open-source projects, hides pieces of real code and saves them as completion examples.', use: './lab examples code FOLDER',
    ex: [['./lab examples code data/examples-v3', 'One line per project, with its licence and number of examples']],
    trap: 'It makes only completion examples. Copy the other jobs into the same folder, or the new version may forget them.', also: ['cp', './lab train'] },
  'cp': { kind: 'Files', name: 'Short for "copy".',
    what: 'Copies files. Here it adds the older commit, body and explain examples to the new folder.', use: 'cp FILE… FOLDER/',
    ex: [['cp data/examples-v2/commit.jsonl data/examples-v3/', 'No output means it worked']],
    trap: 'It replaces a file of the same name without asking.', also: ['./lab examples', 'ls'] },
  './lab train': { kind: 'Lab', name: 'It trains the thin LoRA layer.',
    what: 'Loads the base, adds the LoRA tables, practises on your examples and saves the result in `runs/NAME/`.', use: './lab train NAME --data FOLDER [--from OLD]',
    flags: [['--data', 'The folder with your examples.'], ['--from', 'Continue from an earlier version\'s adapter. Without it, training starts from the base.'], ['--lr', 'Learning rate: the size of each step. The default is 1e-4. Use a smaller one with `--from`.'], ['--mix', 'How often each job\'s examples are used: 2 means twice, 0.5 means half of them.'], ['--epochs', 'Passes over all examples. The default is 1.'], ['--rank', 'Size of the thin tables. The default is 16.']],
    ex: [['./lab train learn-1 --data data/learn-1', 'Trains a new version from the base'], ['./lab train hittable-0.8b-v3 --data data/examples-v3 --from hittable-0.8b-v2 --lr 5e-5', 'continuing from runs/hittable-0.8b-v2/adapters.safetensors']],
    trap: 'Give every version a new name. The base and earlier versions must stay as they are, so you can compare.', also: ['./lab examples', './lab package'] },
  './lab package': { kind: 'Lab', name: 'It packs the training result into one file.',
    what: 'Merges the adapter into the base, checks the merge, converts to GGUF and compresses it.', use: './lab package NAME [8bit]',
    ex: [['./lab package hittable-0.8b-v3', 'saved models/hittable-0.8b-v3-q4_k_m.gguf'], ['./lab package hittable-0.8b-v3 8bit', 'A bigger, finer file ending in -q8_0.gguf']],
    trap: 'Read the merge check. If "base+adapter" and "merged" are far apart, do not use the file.', also: ['./lab train', './lab exam'] },
  './lab exam': { kind: 'Lab', name: 'It gives a model its exam.',
    what: 'Asks one model all 726 questions, grades every answer with ordinary code and saves the scores in `results/`.', use: './lab exam NAME [--task JOBS]',
    flags: [['--task', 'Run only some jobs, for example `body,explain`.']],
    ex: [['./lab exam hittable-0.8b-v3', 'saved results/….json (and .md, -cases.jsonl); logged in JOURNAL.md']],
    trap: 'A run with `--task` becomes the newest result for that name, and `compare` will then miss the other jobs.', also: ['./lab compare', './lab package'] },
  './lab compare': { kind: 'Lab', name: 'It puts saved scores side by side.',
    what: 'Prints a table of scores, then a pass or fail "ship gate" for each job of the last model named.', use: './lab compare OLD NEW',
    ex: [['./lab compare hittable-0.8b-v1 hittable-0.8b-v2', 'A table, then: ✗ fim      parses 78% vs 81% for hittable-0.8b-v1']],
    trap: 'A pass means "not worse than the others". It does not mean the answers are good, so read some of them too.', also: ['./lab exam'] }
};

;
// Assembles the "train your own model" course. A case study of one real project: hittable-0.8b (Qwen3.5-0.8B, LoRA with MLX, GGUF, llama.cpp).
const COURSE = {
  id: 'fine-tuning',
  title: 'Train Your Own Model',
  short: 'Fine-tuning',
  subtitle: 'From a free base model to your own better version',
  tagline: 'Start from zero with one real project: open a model\'s files, send it a request, test it fairly, teach it with examples on a laptop, and make each version better than the last.',
  level: 'Complete beginner · no maths or AI knowledge needed',
  // Brand mark: rising bars, one version after another.
  icon: 'M4 20v-5 M10 20v-9 M16 20V7 M22 20V3',
  outcomes: [
    'Explain how a model writes an answer, one token at a time',
    'Open a model\'s files and say what each one does',
    'Send a request to a local model and read every part of the reply',
    'Write an exam, grade it with code, and tell progress from luck',
    'Write training examples and fine-tune with LoRA on a laptop',
    'Package a version, compare it with the last one and plan the next'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [M1, M2, M3, M4]
};

export default COURSE;
