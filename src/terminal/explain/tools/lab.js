// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// The fine-tuning course: `./lab` (hittable's model lab), and looking inside a model folder with ls, cat, head and od.

const FILES = {
  LICENSE: 'The terms for using the model.', 'README.md': 'The model card: what the model is and how it was tested.',
  'chat_template.jinja': 'Turns a list of chat messages into the one text the model continues.',
  'config.json': 'The shape of the model: how many layers, and how wide each one is.',
  'merges.txt': 'The tokenizer\'s rules for joining letters into tokens.', 'vocab.json': 'Every token with its id number.',
  'tokenizer.json': 'The whole tokenizer in one file: text to ids, and back.', 'tokenizer_config.json': 'Settings of the tokenizer, such as its special tokens.',
  'model.safetensors-00001-of-00001.safetensors': 'The model\'s numbers (weights). Almost all of the folder\'s size is here, and only this file changes in training.',
  'model.safetensors.index.json': 'A list saying which weights file holds which table. Useful when the weights are split over several files.',
};
const METRICS = {
  'commit · as written': 'How often the model\'s commit message passed every check without a repair.',
  'commit · subject F1': 'How many words the message shares with the real one, from 0 to 1. A low score is not always bad: there are many good ways to say the same thing.',
  'fim · first line': 'Code completion: how often the first suggested line was exactly right.',
  'fim · still parses': 'Code completion: how often the file is still valid code with the suggestion in place.',
  'body · valid JSON': 'How often the request body was correct JSON.',
  'body · key recall': 'How many of the expected keys were in the right place, on average.',
  'explain · mentions': 'How often an explanation named the facts it had to mention.',
};
const ls = m => FILES[m] && { title: m, body: FILES[m] };

export default {
  id: 'lab',
  cmd: /^\.\/lab\b|^(?:ls|cat|head)\b.*\bdata\/base-model\b|^cat ada\.json$|^kill -INT %1$|127\.0\.0\.1:8090\/v1\//,
  explain(ctx) {
    const s = ctx.out[ctx.i].text.trim(); let m;
    if (/^ls\b/.test(ctx.cmd)) {
      if (FILES[s]) return ls(s);
      if ((m = /^-rw\S+\s+\d+\s+\S+\s+\S+\s+(\S+)\s+\w+\s+\d+\s+\S+\s+(\S+)$/.exec(s)) && FILES[m[2]]) return { title: m[2], body: `${FILES[m[2]]} Its size is ${m[1]}.` };
    }
    if ((m = /^\| (.+?) \| (\S+) \| (\S+) \|$/.exec(s))) {
      if (m[1] === 'metric') return { title: 'Scores side by side', body: `The older version (\`${m[2]}\`) is on the left and the newer one (\`${m[3]}\`) on the right. Both took the same exam.` };
      if (METRICS[m[1]]) return { title: m[1], body: METRICS[m[1]] + (m[3] === '?' ? ' `?` means there is no real score yet.' : ` It went from ${m[2]} to ${m[3]}.`) };
    }
    return null;
  },
  lines: [
    // looking inside the model
    [/^\s*59840$/, 'The first 8 bytes of the file, read as one number: the JSON list that follows is 59,840 bytes long.'],
    [/^\s*These 8 bytes are a number/, 'The simulator\'s hint: raw bytes need `od` to become a readable number.'],
    [/^\s*"model_type": "(.+)",$/, 'The model family. A program uses it to choose the right maths: `$1`.'],
    [/^\s*"text_config": \{$/, 'The settings of the part that handles text.'],
    [/^\s*"dtype": "bfloat16",$/, 'Each number is stored in 16 bits, which is 2 bytes.'],
    [/^\s*"hidden_size": (\d+),$/, 'Every token travels through the model as a row of $1 numbers.'],
    [/^\s*"intermediate_size": (\d+),$/, 'The feed-forward part widens each row to $1 numbers, then narrows it again.'],
    [/^\s*"num_hidden_layers": (\d+),$/, 'The model has $1 layers, one after another.'],
    [/^\s*"vocab_size": (\d+)$/, 'The model knows $1 token ids. Each run gives a score to every one.'],
    // the request
    [/^\s*"messages": \[$/, 'The chat so far. The server turns this list into one text with the chat template.'],
    [/^\s*\{"role": "system", /, 'The system message: the rules for the answer. The app writes it, not the user.'],
    [/^\s*\{"role": "user", /, 'The user message: the task itself.'],
    [/^\s*"temperature": ([\d.]+),$/, 'How much risk to take when picking tokens. $1 is low, so answers stay steady.'],
    [/^\s*"max_tokens": (\d+)$/, 'The answer may be at most $1 tokens long.'],
    // serve
    [/^\s*starting llama-server with (\S+) …$/, 'The lab starts the program that runs model files, and gives it `$1`.'],
    [/^\s*Serving (\S+)$/, 'The model `$1` is loaded into memory and ready for questions.'],
    [/^\s*http:\/\/127\.0\.0\.1:8090$/, 'The address to send requests to. `127.0.0.1` means this computer only.'],
    [/^\s*ctrl\+c stops it\.$/, 'How to stop a server in the foreground. In the background, use `kill -INT %1`.'],
    [/^\s*stopped\.$/, 'The server has shut down and its memory is free again.'],
    [/^\s*A server is already using port 8090/, 'Only one program can listen on a port. Stop the first server, then start the next.'],
    // answers from the model
    [/^\s*\{"choices":\[/, 'The whole reply. The answer is in `choices[0].message.content`, and `finish_reason` says why it ended.'],
    [/^\s*"body": \{$/, 'The base model wrapped the answer in a `body` key. The task asked for the body only.'],
    [/^\s*"(?:headers|method|url)": /, 'Not asked for: the base model described a whole request, not just its body.'],
    [/^\s*"email": ".+",$/, 'The email field, invented by the model, because the question gave no address.'],
    [/^\s*"name": ".+"$/, 'The name from the question.'],
    // examples and training
    [/^\s*\S+\/\S+ \((?:MIT|Apache-2\.0|BSD-3-Clause)\): \S+ examples$/, 'One open-source project: its licence, and how many completion examples were cut from its code. `?` means the simulator has no real count.'],
    [/^\s*… 14 more projects$/, 'The list in `teaching/code-sources.txt` has 18 projects. The rest are left out here.'],
    [/^\s*examples:$/, 'What the training is about to use, one line per job.'],
    [/^\s*(body|commit|explain|fim)\s+(\S+) examples, using (\S+)$/, 'The `$1` job has $2 examples. After `--mix`, $3 are used.'],
    [/^\s*continuing from (\S+)$/, 'Because of `--from`, training starts from this earlier adapter and keeps its skills.'],
    [/^\s*… several hours …$/, 'The simulator skips the training itself.'],
    [/^\s*trained layer in (\S+)\. next: /, 'Training is finished. The new adapter is in `$1`.'],
    // package
    [/^\s*== a\. merge/, 'Step a: add the adapter into the base weights, then check that the answers did not change.'],
    [/^\s*loss on a training example: /, 'The merge check. "base+adapter" and "merged" should be almost equal. If not, the merge went wrong.'],
    [/^\s*== b\. convert to \.gguf \((.+)\)$/, 'Step b: write everything into one GGUF file, using $1.'],
    [/^\s*== c\. compress to Q4_K_M$/, 'Step c: store most numbers in about 4 bits, so the file is much smaller.'],
    [/^\s*saved (models\/\S+)$/, 'The finished model file: `$1`. This is the one to test and use.'],
    [/^\s*next: (.+)$/, 'The lab suggests the next command: `$1`.'],
    // exam and compare
    [/^\s*… 726 cases …$/, 'The model answers 726 questions, and code grades each answer.'],
    [/^\s*saved results\/\S+ \(and \.md, -cases\.jsonl\)/, 'The scores are saved. The `-cases.jsonl` file holds every single answer, which is the one to read.'],
    [/^\s*Ship gates for (\S+):$/, 'Pass or fail for each job of `$1`, compared with the other version.'],
    [/^\s*✓ (\w+)\s+beats or matches every reference$/, 'The $1 job passes: it is not worse than the version it is compared with.'],
    [/^\s*✗ (\w+)\s+(.+)$/, 'The $1 job fails its gate: $2.'],
    [/^\s*\|(?:-+\|)+$/, 'The line between the table\'s header and its rows.'],
  ],
};
