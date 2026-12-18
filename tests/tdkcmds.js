// The Docker course's command dictionary (src/playground/commands.js): every docker / compose command and flag the Docker lessons type
// (tasks and command blocks) is explained, and every example runs in the playground's engine without an error.
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const imp = (...p) => import(pathToFileURL(path.join(__dirname, '..', 'src', ...p)).href);
(async () => {
  const { CMDS, SKIP, parseLine, shellLines, problemsWith, manText } = await imp('linux', 'commands.js');
  const { DOCKER, DOCKER_SKIP } = await imp('playground', 'commands.js');
  const dict = { ...CMDS, ...DOCKER }, skip = { ...SKIP, ...DOCKER_SKIP };
  const lessons = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'academy', 'generated', 'courses', 'docker.json'), 'utf8')).lessons;
  const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const bad = []; let n = 0;
  for (const [slug, l] of Object.entries(lessons)) {
    const blocks = [...l.html.matchAll(/<div class="cmd"><pre[^>]*>([\s\S]*?)<\/pre>/g)].map(m => unesc(m[1].replace(/<[^>]+>/g, '')));
    for (const line of [...(l.tasks || []).flatMap(t => shellLines(t.cmd)), ...blocks.flatMap(b => shellLines(b))]) {
      n++; const used = parseLine(line, dict);
      for (const p of problemsWith(used, dict, skip)) bad.push(`${slug}: ${p}   (in: ${line})`);
      for (const u of used) if (u.cmd === 'docker' || u.cmd === 'docker compose') bad.push(`${slug}: "${line}" uses a docker subcommand with no entry`);
    }
  }
  const PG = require('./.engine.cjs'); PG.fast = true; PG.resetHook = async () => {};
  const COMPOSE = "mkdir -p ~/cx && cd ~/cx && printf 'services:\\n  web:\\n    image: nginx:1.28\\n' > compose.yaml && docker compose up -d";
  for (const [name, e] of Object.entries(DOCKER)) {
    if (!e.name || !e.what || !e.use) bad.push(`${name}: needs name, what and use`);
    if (!manText(name, DOCKER)) bad.push(`${name}: man text is empty`);
    for (const x of e.also || []) if (!dict[x]) bad.push(`${name}: see-also "${x}" is unknown`);
    const sim = new PG.Sim(); sim.start(2, 1); let lines = [];
    const sh = new PG.Shell(sim, { print: (text, cls) => lines.push({ text, cls }), clear: () => {} }); sim.shells.push(sh);
    if (name.startsWith('docker compose') && name !== 'docker compose up' && name !== 'docker compose version') await sh.submit(COMPOSE);
    for (const [cmd, , opt] of e.ex || []) {
      if (opt?.real) { for (const p of problemsWith(parseLine(cmd, dict), dict, skip)) bad.push(`${name}: example "${cmd}": ${p}`); continue; } // for your laptop: not simulated
      lines = []; await sh.submit(cmd); const out = lines.map(l => l.text).join('\n');
      if (lines.some(l => l.cls === 'err' && !/^WARNING/.test(l.text)) || /command not found|unknown (flag|command|shorthand)|not a docker command|Usage:|internal error|No such/i.test(out)) bad.push(`${name}: example "${cmd}" → ${JSON.stringify(out.slice(0, 200))}`);
      for (const p of problemsWith(parseLine(cmd, dict), dict, skip)) bad.push(`${name}: example "${cmd}": ${p}`);
    }
    sim.stop();
  }
  bad.forEach(b => console.log('FAIL', b));
  console.log(bad.length ? `${bad.length} docker command problems` : `docker command checks pass: ${n} lesson lines, ${Object.keys(DOCKER).length} commands`); process.exit(bad.length ? 1 : 0);
})();
