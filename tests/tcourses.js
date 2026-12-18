// The command-line courses' dictionaries (COURSE_CMDS in scripts/lib/academy.mjs): every command, subcommand and flag a lesson types
// (tasks and command blocks) is explained; every entry has a man page; every example parses, and where the course's practice terminal
// runs it (Helm 2: the playground engine) it runs without an error. Docker: tdkcmds.js.
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const imp = (...p) => import(pathToFileURL(path.join(__dirname, '..', ...p)).href);
(async () => {
  const { CMDS, SKIP, parseLine, shellLines, problemsWith, manText } = await imp('src', 'linux', 'commands.js');
  const { DOCKER_SKIP } = await imp('src', 'playground', 'commands.js');
  const { COURSE_CMDS } = await imp('scripts', 'lib', 'academy.mjs');
  const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const skip = { ...SKIP, ...DOCKER_SKIP }, bad = [], counts = [];
  const PG = require('./.engine.cjs'); PG.fast = true; PG.resetHook = async () => {};
  for (const [slug, own] of Object.entries(COURSE_CMDS)) {
    if (slug === 'docker') continue;
    const dict = { ...CMDS, ...own }, seen = new Set(); let n = 0;
    const lessons = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'academy', 'generated', 'courses', `${slug}.json`), 'utf8')).lessons;
    for (const [ls, l] of Object.entries(lessons)) {
      const blocks = [...l.html.matchAll(/<div class="cmd"[^>]*><pre[^>]*>([\s\S]*?)<\/pre>/g)].map(m => unesc(m[1].replace(/<[^>]+>/g, '')));
      for (const line of [...(l.tasks || []).flatMap(t => shellLines(t.cmd)), ...blocks.flatMap(b => shellLines(b))]) {
        n++; const used = parseLine(line, dict);
        for (const p of problemsWith(used, dict, skip)) bad.push(`${slug}/${ls}: ${p}   (in: ${line})`);
        for (const u of used) { if (own[u.cmd]) seen.add(u.cmd); if (!dict[u.cmd] && !skip[u.cmd]) bad.push(`${slug}/${ls}: "${u.cmd}" has no entry   (in: ${line})`); else if (!own[u.cmd] && Object.keys(own).some(k => k.startsWith(u.cmd + ' '))) bad.push(`${slug}/${ls}: "${line}" uses a ${u.cmd} subcommand with no entry`); }
      }
    }
    for (const name of seen) {
      const e = own[name];
      if (!e.name || !e.what || !e.use) bad.push(`${slug}: ${name} needs name, what and use`);
      if (!manText(name, own)) bad.push(`${slug}: ${name} man text is empty`);
      for (const x of e.also || []) if (!dict[x]) bad.push(`${slug}: ${name} see-also "${x}" is unknown`);
      for (const [cmd, , opt] of e.ex || []) {
        for (const p of problemsWith(parseLine(cmd, dict), dict, skip)) bad.push(`${slug}: ${name} example "${cmd}": ${p}`);
        if (opt?.real) continue;
        if (slug === 'helm-2') { // the app playground: run it on a fresh cluster
          const sim = new PG.Sim(); sim.start(2, 1); const lines = [];
          const sh = new PG.Shell(sim, { print: (text, cls) => lines.push({ text, cls }), clear: () => {} }); sim.shells.push(sh);
          await sh.submit(cmd); sim.stop(); const out = lines.map(l => l.text).join('\n');
          if (/command not found|unknown (flag|command|shorthand)|Usage:|internal error/i.test(out)) bad.push(`${slug}: ${name} example "${cmd}" → ${JSON.stringify(out.slice(0, 160))} (mark it { real: true } if it is for a laptop)`);
        } // Explorer courses run exactly their CMDS list; academy.mjs shows every other example as "on your laptop"
      }
    }
    counts.push(`${slug} ${n}/${seen.size}`);
  }
  bad.forEach(b => console.log('FAIL', b));
  console.log(bad.length ? `${bad.length} course command problems` : `course command checks pass (lines/commands): ${counts.join(', ')}`); process.exit(bad.length ? 1 : 0);
})();
