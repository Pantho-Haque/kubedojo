// The Linux course (src/linux, from linux-dojo): play every task's "Show me" command on the real engine and check that the task's check passes,
// first with a fresh world per lesson, then on one world for the whole course (the playground's world persists between lessons).
const path = require('path'), { pathToFileURL } = require('url');
const src = f => pathToFileURL(path.join(__dirname, '..', 'src', 'linux', f)).href;
globalThis.matchMedia = () => ({ matches: true }); // vi and the scene player ask for reduced motion
(async () => {
  const { SH, Vi, checks } = await import(src('engine.js')); await import(src('man.js')); const { LESSONS } = await import(src('lessons.js'));
  let n = 0, bad = 0;
  const play = (w, l, label) => l.steps.forEach((s, k) => s.t === 'try' && s.tasks.forEach((t, j) => {
    let ed = null;
    for (const line of t.cmd.split('\n')) { // as Term.type does it: lines run one by one; while vi is open, a line is keystrokes
      if (ed) { for (const key of line.match(/<(Esc|Enter|BS|Tab|Up|Down|Left|Right)>|./g)) { ed.key({ '<Esc>': 'Escape', '<Enter>': 'Enter', '<BS>': 'Backspace' }[key] || key.replace(/^<|>$/g, '')); if (ed.done) { ed = null; break; } } continue; }
      if (!line.trim()) continue; const r = SH.runLine(w, line);
      if (r.edit) ed = new Vi({ text: r.edit.text, name: r.edit.name, exists: r.edit.exists, readOnly: r.edit.ro, write: (f, tx) => SH.saveFile(w, SH.norm(f, SH.curSess(w).cwd), tx) });
    }
    let ok = false, err = ''; try { ok = t.check(checks(w)); } catch (e) { err = e.message; }
    n++; if (!ok) { bad++; const last = w.ev[w.ev.length - 1]; console.log(`FAIL ${label} ${l.id} step ${k + 1} task ${j + 1}: ${t.cmd}${err ? ' (' + err + ')' : ''}\n  last output: ${JSON.stringify(((last?.out || '') + (last?.err || '')).slice(0, 300))}`); }
  }));
  for (const l of LESSONS) { const w = SH.newWorld(); SH.start(w); play(w, l, 'fresh'); }
  const w = SH.newWorld(); SH.start(w); for (const l of LESSONS) { while (w.at.length > 1) SH.runLine(w, 'exit'); play(w, l, 'course'); }
  console.log(bad ? `${bad} of ${n} linux tasks fail` : `linux checks pass: ${n} tasks`); process.exit(bad || !n ? 1 : 0);
})();
