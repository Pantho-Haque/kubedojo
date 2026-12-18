// The Linux course's command dictionary (src/linux/commands.js): every command, subcommand and flag a lesson types is explained,
// and every example in the dictionary runs on the real engine without "not found" or "invalid option".
const path = require('path'), { pathToFileURL } = require('url');
const src = f => pathToFileURL(path.join(__dirname, '..', 'src', 'linux', f)).href;
globalThis.matchMedia = () => ({ matches: true });
(async () => {
  const { SH } = await import(src('engine.js')); await import(src('man.js')); const { LESSONS } = await import(src('lessons.js'));
  const { CMDS, parseLine, shellLines, problemsWith, manText } = await import(src('commands.js'));
  const bad = []; let n = 0;
  // 1. coverage: what each lesson types
  for (const l of LESSONS) for (const s of l.steps) {
    const lines = s.t === 'try' ? s.tasks.flatMap(t => shellLines(t.cmd)) : s.t === 'read' && s.code ? shellLines(s.code, 'code') : s.t === 'recap' ? (s.cheat || []).flatMap(c => shellLines(c[0])) : [];
    for (const line of lines) { n++; for (const p of problemsWith(parseLine(line))) bad.push(`${l.id}: ${p}   (in: ${line})`); }
  }
  // 2. the parser on lines that are easy to get wrong
  const P = l => parseLine(l).map(u => u.cmd + (u.sub ? ' ' + u.sub : '') + (u.flags.length ? ' ' + u.flags.join(' ') : '')).join(' | ');
  const want = { "awk '{print $(NF-3)}' f | sort | uniq -c | sort -rn": "awk | sort | uniq -c | sort -rn", 'sudo du -sh /var/* 2>/dev/null | sort -rh': 'sudo | du -sh | sort -rh',
    'kubectl exec -it api -- sh': 'kubectl exec -it | sh', 'kill $(pgrep -f report.py)': 'kill | pgrep -f', 'for f in *.log; do gzip "$f"; done': 'for | gzip',
    'find /x -name "*.bak" | xargs -I {} echo hi': 'find -name | xargs -I | echo', 'ls /etc /nope > out.txt 2>&1': 'ls', 'timeout 3 bash -c Q && echo open': 'timeout | bash -c | echo', ': > /var/log/app.log': ':', 'sudo !!': 'sudo' };
  for (const [l, w] of Object.entries(want)) if (P(l) !== w) bad.push(`parser: "${l}" → "${P(l)}", want "${w}"`);
  // 3. every example runs
  for (const [name, e] of Object.entries(CMDS)) {
    if (!e.name || !e.what || !e.use) bad.push(`${name}: needs name, what and use`);
    if (!manText(name)) bad.push(`${name}: man text is empty`);
    for (const x of e.also || []) if (!CMDS[x] && !['printenv', 'export', 'groups', 'less', 'top', 'su', 'zcat', 'mv'].includes(x)) bad.push(`${name}: see-also "${x}" is unknown`);
    const w = SH.newWorld(); SH.start(w); // a command's examples run in order on one world, as a learner clicks them
    for (const [cmd, , opt] of e.ex || []) {
      if (opt?.on && !SH.curSess(w).h.startsWith(opt.on)) SH.runLine(w, `kubectl exec -it ${Object.keys(w.hosts).find(h => h.startsWith(opt.on))} -- sh`);
      const r = SH.runLine(w, cmd); const out = (r.chunks || []).map(c => c.s).join('');
      if (r.edit) continue; // vi opened: fine
      if (/command not found|: not found|invalid option|unrecognized option|unknown option|illegal option|usage:|internal error|No such file or directory/i.test(out)) bad.push(`${name}: example "${cmd}" → ${JSON.stringify(out.slice(0, 160))}`);
      for (const p of problemsWith(parseLine(cmd))) bad.push(`${name}: example "${cmd}": ${p}`);
    }
  }
  bad.forEach(b => console.log('FAIL', b));
  console.log(bad.length ? `${bad.length} command problems` : `command checks pass: ${n} lesson lines, ${Object.keys(CMDS).length} commands`); process.exit(bad.length ? 1 : 0);
})();
