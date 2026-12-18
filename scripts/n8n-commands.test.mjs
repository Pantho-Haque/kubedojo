// The n8n course's command dictionary: complete entries, every playground command and flag explained,
// and the playground examples in the dictionary run in the lesson's simulator without an error.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { checkCommands } from './lib/academy.mjs';

const dir = fileURLToPath(new URL('../content/academy/n8n-automation/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const C = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;COURSE', {});
const lessons = C.modules.flatMap(m => m.lessons);

test('every command entry is complete and every playground command and flag is explained', () => {
  const p = []; checkCommands(C, 'n8n-automation', p); assert.deepEqual(p, []);
});

test('the checker catches an unexplained flag and an unknown command', () => {
  const C2 = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;COURSE', {});
  C2.modules[2].lessons.find(l => l.id === 'self-host').cards.find(c => c.t === 'play').try.push('docker logs --since 1h n8n', 'kubectl get pods');
  const p = []; checkCommands(C2, 'x', p);
  assert.ok(p.some(x => x.includes('--since')) && p.some(x => x.includes('kubectl')), p.join('\n'));
});

// run a line in a terminal playground the way the engine does: first matching command wins
function run(card, s, line) {
  for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, { send() {}, focus() {}, note() {} }); return r && r.err ? { err: r.err } : { out: String(r ?? '') }; } }
  return { err: 'command not found: ' + line };
}
test('every goal solution runs without an error, in order, and reaches its goal', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal')) {
    const s = card.init();
    for (const g of card.goals) { for (const line of g.solve) { const r = run(card, s, line); assert.ok(!r.err, `${l.id}: "${line}" → ${r.err}`); } assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`); }
  }
});

test('the self-host CLI rejects flags n8n does not have, and accepts the documented ones', () => {
  const card = lessons.find(l => l.id === 'self-host').cards.find(c => c.t === 'play' && c.kind === 'terminal');
  const s = card.init();
  assert.match(run(card, s, 'docker exec n8n n8n export:workflow --all --rawOutput --output=x.json').err, /Nonexistent flag: --rawOutput/);
  assert.match(run(card, s, 'docker exec n8n n8n export:workflow --output=x.json').err, /--all" or "--id/);
  assert.match(run(card, s, 'docker exec -u node -it n8n n8n export:workflow --all --pretty -o x.json').out, /exported 3 workflows/);
  assert.match(run(card, s, 'docker exec n8n n8n export:credentials --all --decrypted --output=c.json').out, /plain text/);
  assert.match(run(card, s, 'docker logs --tail 1 n8n').out, /^n8n ready/);
});

test('the webhook lab answers like n8n', () => {
  const card = lessons.find(l => l.id === 'webhooks').cards.find(c => c.t === 'play');
  const s = card.init();
  assert.match(run(card, s, 'n8n publish:workflow --all').err, /Nonexistent flag: --all/);
  run(card, s, 'n8n publish:workflow --id=lead01');
  assert.match(run(card, s, "curl -X POST http://localhost:5678/webhook/lead -H 'Content-Type: application/json' -d '{}'").out, /Workflow got started/);
});
