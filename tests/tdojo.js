// Dojo lessons (Academy engine: dojo, playground: app): run every task's cmd in a fresh headless shell, courses and lessons in order on one
// shared world (the playground's world persists between lessons), capturing {line, ok, out} the way term.js does, then check each task ticks.
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const gen = path.join(__dirname, '..', 'src', 'academy', 'generated');
(async () => {
  const { tickNext } = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'academy', 'dojo', 'checks.js')).href);
  const PG = require('./.engine.cjs'); PG.fast = true; PG.resetHook = async () => {};
  const index = JSON.parse(fs.readFileSync(path.join(gen, 'index.json'), 'utf8'));
  let n = 0, bad = 0;
  for (const c of index.courses.filter(c => c.engine === 'dojo' && c.playground === 'app')) {
    const sim = new PG.Sim(); sim.start(2, 1);
    let lines = []; const term = { print: (text, cls) => lines.push({ text, cls }), clear: () => { } };
    const sh = new PG.Shell(sim, term); sim.shells.push(sh);
    const lessons = JSON.parse(fs.readFileSync(path.join(gen, 'courses', c.slug + '.json'), 'utf8')).lessons;
    for (const meta of c.lessons) {
      const tasks = lessons[meta.slug].tasks || []; const done = new Set();
      for (const [j, t] of tasks.entries()) { // "Show me" + Enter for each task in order, ticking the way the page does
        lines = []; await sh.submit(t.cmd);
        const e = { line: t.cmd, ok: !lines.some(l => l.cls === 'err'), out: lines.map(l => l.text).join('\n') };
        const k = tickNext(tasks, x => done.has(x), e); if (k >= 0) done.add(k);
        n++; if (k !== j) { bad++; console.log(`FAIL ${c.slug}/${meta.slug} task ${j + 1}: ${t.text}\n  cmd: ${t.cmd}\n  got: ${JSON.stringify(e).slice(0, 400)}`); }
      }
    }
    sim.stop();
  }
  console.log(bad ? `${bad} of ${n} dojo tasks fail` : `dojo checks pass: ${n} tasks`); process.exit(bad || !n ? 1 : 0);
})();
