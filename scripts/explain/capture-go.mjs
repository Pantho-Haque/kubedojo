// Captures what the Go courses' console shows (src/go/components/workbench/Console.tsx, linesOf) for the line explainer's coverage
// test: every program of the program library and the gotchas, run by the course's own interpreter, plus a few programs that break
// on purpose so every kind of failure is seen.
//   usage: node scripts/explain/capture-go.mjs   → scripts/explain/corpus/go.json
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const { GothikExecution } = await import(pathToFileURL(join(root, 'src/go/core/engine.js')).href);
const json = f => JSON.parse(readFileSync(join(root, 'src/go/data', f), 'utf8'));
const main = body => `package main\n\nimport (\n${['fmt', 'sync'].filter(p => body.includes(p + '.')).map(p => `\t"${p}"\n`).join('')})\n\n${body}\n`;
const broken = {
  index: main('func main() {\n\ts := []int{1, 2, 3}\n\tfmt.Println(s[5])\n}'),
  slice: main('func main() {\n\ts := []int{1, 2, 3}\n\tn := 5\n\tfmt.Println(s[:n])\n}'),
  nilmap: main('func main() {\n\tvar m map[string]int\n\tm["a"] = 1\n}'),
  nilptr: main('type T struct{ x int }\n\nfunc main() {\n\tvar p *T\n\tfmt.Println(p.x)\n}'),
  div: main('func main() {\n\tz := 0\n\tfmt.Println(1 / z)\n}'),
  deadlock: main('func main() {\n\tch := make(chan int)\n\tch <- 1\n}'),
  sendClosed: main('func main() {\n\tch := make(chan int, 1)\n\tclose(ch)\n\tch <- 1\n}'),
  closeTwice: main('func main() {\n\tch := make(chan int)\n\tclose(ch)\n\tclose(ch)\n}'),
  closeNil: main('func main() {\n\tvar ch chan int\n\tclose(ch)\n}'),
  wg: main('func main() {\n\tvar wg sync.WaitGroup\n\twg.Done()\n}'),
  unlock: main('func main() {\n\tvar mu sync.Mutex\n\tmu.Unlock()\n}'),
  assert: main('func main() {\n\tvar x any = "hi"\n\tfmt.Println(x.(int))\n}'),
  custom: main('func f() { panic("boom") }\n\nfunc main() {\n\tfmt.Println("start")\n\tf()\n}'),
  unused: 'package main\n\nfunc main() {\n\tx := 1\n}\n',
  undefined: 'package main\n\nfunc main() {\n\ty = 2\n}\n',
};
// Console.tsx linesOf, for a finished run
function lines(r) {
  const out = r.stdout || '', stderr = (r.stderr || '').trimEnd(), split = (t, cls) => t.replace(/\n$/, '').split('\n').map(text => ({ text, cls }));
  const l = out ? split(out, 'out') : [];
  if (stderr && (r.exitStatus || r.code)) { l.push(...split(stderr, 'err')); if (!/exit status \d+$/.test(stderr)) l.push({ text: 'exit status ' + (r.exitStatus || 1), cls: 'meta' }); }
  else l.push({ text: 'program exited', cls: 'meta' });
  return l;
}
const progs = [
  ...json('program-library.json').map(p => [p.lesson || p.id, p.source]),
  ...json('gotcha.json').map(p => [p.lesson || p.id, p.source]),
  ...Object.entries(broken).map(([k, s]) => ['broken-' + k, s]),
];
const corpus = [{ course: 'go', lesson: 'not-run', prompt: '$', cmd: 'go run main.go', out: [{ text: 'ready — press Run', cls: 'meta' }] }];
for (const [lesson, source] of progs) {
  const r = await GothikExecution.start(source, { forceFallback: true }).promise;
  corpus.push({ course: 'go', lesson, prompt: '$', cmd: 'go run main.go', out: lines(r) });
}
writeFileSync(join(root, 'scripts/explain/corpus/go.json'), JSON.stringify(corpus, null, 1) + '\n');
console.log(corpus.length, 'runs,', corpus.reduce((n, e) => n + e.out.length, 0), 'lines');
