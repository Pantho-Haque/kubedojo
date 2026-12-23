/* ====================================== docker, part 2: run/exec on any container, volumes, compose, ... === */
PG.containerAsPod = (sim, c) => { PG.simRef = sim;
  if (c._pod) return c._pod; const info = PG.imageInfo(sim, c.image) || {}; const env = (c.env || []).map(e => { const i = e.indexOf('='); return { name: e.slice(0, i), value: e.slice(i + 1) }; });
  const pod = { kind: 'Pod', _docker: true, metadata: { name: c.name, namespace: 'docker', uid: PG.hex(24), labels: {}, _t: sim.clock }, spec: { containers: [{ name: c.name, image: c.image, env, ...(c.cmd && c.cmd.length ? { command: c.cmd } : {}), volumeMounts: (c.mounts || []).map(m => ({ name: m.vol, mountPath: m.path })) }], volumes: (c.mounts || []).map(m => ({ name: m.vol, emptyDir: {} })), nodeName: 'docker', automountServiceAccountToken: false }, status: { podIP: c.ip || ('172.17.0.' + (2 + sim.containers.indexOf(c))) }, _sim: { logs: [], stage: 'running', startedAt: c.startedAt, vols: sim.volumes, status: 'Running', ready: true } };
  pod._sim.logs.push(...PG.Cluster.prototype.startLogs.call({ clock: sim.clock, sim }, pod, pod.spec.containers[0]));
  if (/registry/.test(c.image)) pod._sim.logs.push('time="2026-10-14T09:00:00Z" level=info msg="listening on [::]:5000"');
  if (info.type === 'registry') pod._registry = c.name; c._pod = pod; return pod;
};
PG.dockerPeer = (sim, pod, host) => { const me = sim.containers.find(x => x._pod === pod); if (!me) return null; return sim.containers.find(x => x.status === 'running' && x !== me && (x.name === host || x.composeService === host) && x.networks.some(n => me.networks.includes(n))); };
PG.parseRunFlags = rest => {
  const o = { env: [], ports: [], vols: [], labels: [] }; let i = 0;
  for (; i < rest.length; i++) { const a = rest[i]; const val = () => rest[++i];
    if (a === '-d' || a === '--detach') o.detach = true; else if (a === '--rm') o.rm = true; else if (a === '-i' || a === '--interactive') o.i = true; else if (a === '-t' || a === '--tty') o.t = true; else if (a === '-it' || a === '-ti') { o.i = o.t = true; }
    else if (a === '--name') o.name = val(); else if (a === '-p' || a === '--publish') o.ports.push(val()); else if (a === '--network' || a === '--net') o.net = val(); else if (a.startsWith('--restart')) o.restart = a.includes('=') ? a.split('=')[1] : val();
    else if (a === '-e' || a === '--env') o.env.push(val()); else if (a === '-v' || a === '--volume') o.vols.push(val()); else if (a === '-w' || a === '--workdir') o.workdir = val(); else if (a === '--entrypoint') o.entrypoint = val(); else if (a === '-u' || a === '--user') o.user = val(); else if (a === '-h' || a === '--hostname') o.hostname = val(); else if (a === '--label' || a === '-l') o.labels.push(val());
    else if (a === '--platform' || a === '--env-file' || a === '--memory' || a === '-m' || a === '--cpus') i++; else if (a.startsWith('-') && a.length > 1) { for (const ch of a.slice(1)) { if (ch === 'd') o.detach = true; if (ch === 'i') o.i = true; if (ch === 't') o.t = true; } }
    else { o.image = a; o.cmd = rest.slice(i + 1); break; } }
  return o;
};
// docker inspect .State, with every field the real daemon reports (OOMKilled is true only when the kernel killed it for memory)
PG.dockerState = c => { const run = c.status === 'running'; return { Status: run ? 'running' : 'exited', Running: run, Paused: false, Restarting: false, OOMKilled: !!c.oomKilled, Dead: false, Pid: run ? 1000 + parseInt(c.id.slice(0, 4), 16) % 60000 : 0, ExitCode: run ? 0 : c.exitCode || 0, Error: '', StartedAt: PG.iso(c.startedAt), FinishedAt: run ? '0001-01-01T00:00:00Z' : PG.iso(c.finishedAt === undefined ? c.startedAt : c.finishedAt) }; };
PG.portMap = c => { const m = {}; for (const p of c.ports) (m[p.container + '/' + (p.proto || 'tcp')] = m[p.container + '/' + (p.proto || 'tcp')] || []).push({ HostIp: p.hostIp, HostPort: String(p.host) }); return m; };
const dockerBase = PG.commands.docker;
// `docker image …` / `docker container …` management commands are the same as the short ones (docker image ls = docker images)
const DOCKER_MGMT = { image: { ls: 'images', list: 'images', rm: 'rmi', remove: 'rmi', inspect: 'inspect', pull: 'pull', push: 'push', tag: 'tag', build: 'build' },
  container: { ls: 'ps', list: 'ps', rm: 'rm', remove: 'rm', inspect: 'inspect', run: 'run', create: 'create', start: 'start', stop: 'stop', restart: 'restart', kill: 'kill', logs: 'logs', exec: 'exec', cp: 'cp', top: 'top', stats: 'stats' } };
PG.commands.docker = async (ctx, args) => {
  if (DOCKER_MGMT[args[0]] && DOCKER_MGMT[args[0]][args[1]]) args = [DOCKER_MGMT[args[0]][args[1]], ...args.slice(2)];
  const sim = ctx.sim; const sub = args[0]; const rest = args.slice(1); sim.volumes = sim.volumes || {}; sim.dockerAuth = sim.dockerAuth || {};
  const find = n => sim.container((n || '').replace(/^\//, ''));
  const hostPorts = o => o.ports.flatMap(sp => PG.parsePorts(sim, sp));
  if (sub === 'compose' || sub === 'compose-v1') return PG.commands['docker-compose'](ctx, rest);
  if (sub === 'run') {
    const o = PG.parseRunFlags(rest); if (!o.image) { ctx.eprintln('"docker run" requires at least 1 argument'); return 125; }
    if (o.name && find(o.name)) { ctx.eprintln(`docker: Error response from daemon: Conflict. The container name "/${o.name}" is already in use by container "${find(o.name).id}${PG.hex(52)}". You have to remove (or rename) that container to be able to reuse that name.`); return 125; }
    const p = PG.parseImage(o.image); const key = p.host ? o.image : p.repo + ':' + p.tag; const local = sim.images[key] || sim.images[o.image];
    if (!local) { if (PG.missingTag(o.image)) { ctx.eprintln(`Unable to find image '${PG.withTag(o.image)}' locally\ndocker: Error response from daemon: ${PG.missingTag(o.image)}\n\nRun 'docker run --help' for more information`); return 125; } if (!PG.dockerAvailable(o.image)) { ctx.eprintln(`Unable to find image '${o.image}' locally\ndocker: Error response from daemon: pull access denied for ${p.repo}, repository does not exist or may require 'docker login'.`); return 125; } ctx.println(`Unable to find image '${PG.withTag(o.image)}' locally`); ctx.println(`${p.tag}: Pulling from ${p.repo.includes('/') ? p.repo : 'library/' + p.repo}`); await ctx.delay(400); ctx.println(`Digest: sha256:${PG.hex(64)}`); ctx.println(`Status: Downloaded newer image for ${PG.withTag(o.image)}`); sim.images[key] = { id: PG.hex(12), size: (PG.CATALOG[p.repo] || {}).size || 50 }; }
    const mapped = hostPorts(o);
    for (const m of mapped) { const clash = sim.containers.find(c => c.status === 'running' && c.ports.some(x => x.host === m.host && (x.hostIp === m.hostIp || x.hostIp === '0.0.0.0' || m.hostIp === '0.0.0.0'))); if (clash) { ctx.eprintln(`docker: Error response from daemon: driver failed programming external connectivity on endpoint ${o.name || 'container'}: Bind for ${m.hostIp}:${m.host} failed: port is already allocated.`); return 125; } }
    const net = o.net || 'bridge'; if (net !== 'bridge' && !sim.networks.includes(net)) { ctx.eprintln(`docker: Error response from daemon: network ${net} not found.`); return 125; }
    const mounts = []; for (const v of o.vols) { const [src, path] = v.split(':'); if (!path) continue; if (src.startsWith('/') || src.startsWith('.') || src.startsWith('~')) { const abs = ctx.resolve(src); sim.volumes['bind:' + abs] = sim.volumes['bind:' + abs] || { __bind: abs }; mounts.push({ vol: 'bind:' + abs, path, bind: abs }); } else { sim.volumes[src] = sim.volumes[src] || {}; mounts.push({ vol: src, path }); } }
    const isReg = p.repo === 'registry'; const cmdv = [...(o.entrypoint ? [o.entrypoint] : []), ...(o.cmd || [])];
    const c = sim.addContainer({ name: o.name || ['brave', 'calm', 'eager', 'quirky', 'witty'][Math.floor(Math.random() * 5)] + '_' + PG.rnd(5), image: o.image, kind: isReg ? 'registry' : 'other', networks: [net], ports: mapped, restart: o.restart, env: o.env, mounts, cmd: cmdv });
    if (isReg) sim.registries[c.name] = {}; const pod = PG.containerAsPod(sim, c); if (o.workdir) pod._workdir = o.workdir;
    const info = PG.imageInfo(sim, o.image) || {}; const cls = cmdv.length ? PG.classifyArgv(cmdv) : null; const long = cmdv.length ? !!(cls && cls.long) : (info.type !== 'tool' || (info.cmdArgv && PG.classifyArgv(info.cmdArgv) && PG.classifyArgv(info.cmdArgv).long));
    if (o.detach) { if (!long) { c.status = 'exited'; c.exitCode = 0; c.startedAt = sim.clock; } ctx.println(c.id + PG.hex(52)); return 0; }
    const finish = () => { c.status = 'exited'; c.startedAt = sim.clock; if (o.rm) { const i = sim.containers.indexOf(c); if (i >= 0) sim.containers.splice(i, 1); delete sim.registries[c.name]; } };
    if (o.t && o.i && (!cmdv.length || /^(\/bin\/)?(ba|a|z)?sh$/.test(cmdv[0]))) { const sh2 = PG.makePodShell(sim, { cl: null, pod, term: ctx.sh.term, interactive: true }); sh2.onExit = finish; ctx.sh.session = sh2; return 0; }
    if (long && !cmdv.length || (long && cls && cls.long)) { for (const l of pod._sim.logs) ctx.println(l); try { await sim.waitFor(() => false, ctx.sh, 1e9); } finally { finish(); } return 0; }
    const r = cmdv.length ? await PG.execInPod(ctx, null, pod, cmdv) : { out: '', err: '', code: 0 }; if (r.out) ctx.println(r.out); if (r.err) ctx.eprintln(r.err); c.exitCode = r.code || 0; finish(); return r.code || 0;
  }
  if (sub === 'exec') {
    const o = PG.opts(rest.filter(a => a !== '-it' && a !== '-ti')); let i = 0; const tty = rest.some(a => /^-(it|ti|t|i)$/.test(a) && a) && rest.some(a => /^(-it|-ti|-t)$/.test(a)); const argsOnly = []; for (; i < rest.length; i++) { if (['-u', '-w', '-e', '--user', '--workdir', '--env'].includes(rest[i])) { i++; continue; } if (rest[i].startsWith('-')) continue; argsOnly.push(...rest.slice(i)); break; }
    const [cn, ...cmdv] = argsOnly; const c = find(cn); if (!c) { ctx.eprintln(`Error response from daemon: No such container: ${cn}`); return 1; } if (c.status !== 'running') { ctx.eprintln(`Error response from daemon: container ${c.id}${PG.hex(52)} is not running`); return 1; }
    const cl = sim.clusters[c.clusterId]; if (c.kind === 'node' && cl) return dockerBase(ctx, args);
    const pod = PG.containerAsPod(sim, c); if (!cmdv.length) { ctx.eprintln('"docker exec" requires at least 2 arguments'); return 1; }
    if (tty && cmdv.length === 1 && /^(\/bin\/)?(ba|a|z)?sh$/.test(cmdv[0])) { ctx.sh.session = PG.makePodShell(sim, { cl: null, pod, term: ctx.sh.term, interactive: true }); return 0; }
    const r = await PG.execInPod(ctx, null, pod, cmdv); if (r.out) ctx.println(r.out); if (r.err) ctx.eprintln(r.err); return r.code || 0;
  }
  if (sub === 'logs') { const o = PG.opts(rest); const tv = rest.indexOf('--tail') >= 0 ? rest[rest.indexOf('--tail') + 1] : rest.indexOf('-n') >= 0 ? rest[rest.indexOf('-n') + 1] : null; const name = o.rest.filter(x => x !== tv)[0]; /* --tail 5: 5 is the count, not the name */ const c = find(name); if (!c) { ctx.eprintln(`Error response from daemon: No such container: ${name}`); return 1; } const cl = sim.clusters[c.clusterId]; if (cl) { ctx.println('(node logs are not simulated; use: kubectl logs …)'); return 0; } const pod = PG.containerAsPod(sim, c); let lines = pod._sim.logs.slice(); if (tv != null) lines = lines.slice(-Number(tv)); if (lines.length) ctx.println(lines.join('\n')); if (o.flags.has('f')) { let n = pod._sim.logs.length; while (true) { await ctx.sleep(1); if (pod._sim.logs.length > n) { ctx.println(pod._sim.logs.slice(n).join('\n')); n = pod._sim.logs.length; } } } return 0; }
  if (sub === 'inspect') {
    const o = PG.opts(rest); const fi = rest.indexOf('--format') >= 0 ? rest.indexOf('--format') : rest.indexOf('-f'); const fmt = fi >= 0 ? rest[fi + 1] : null; const names = o.rest.filter(x => x !== fmt); const out = [];
    for (const n of names) { const c = find(n); const key = sim.images[n] ? n : n + ':latest'; let obj;
      if (c) { const pod = PG.containerAsPod(sim, c); obj = { Id: c.id + PG.hex(52), Created: PG.iso(c.created), Name: '/' + c.name, State: PG.dockerState(c), Image: 'sha256:' + PG.fullId(sim.images[c.image] || sim.images[c.image + ':latest'] || { id: PG.hex(12) }), Config: { Image: c.image, Env: [...(c.env || []), 'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'], Cmd: c.cmd || null, Hostname: c.id }, HostConfig: { RestartPolicy: { Name: c.restart || 'no' }, PortBindings: PG.portMap(c), Binds: (c.mounts || []).map(m => (m.bind || m.vol) + ':' + m.path) }, NetworkSettings: { IPAddress: pod.status.podIP, Ports: PG.portMap(c), Networks: Object.fromEntries(c.networks.map(nn => [nn, { IPAddress: pod.status.podIP, Gateway: '172.17.0.1' }])) } }; }
      else if (sim.images[key] || sim.images[n]) { const im = sim.images[n] || sim.images[key]; const m = im.meta || {}; obj = { Id: 'sha256:' + PG.fullId(im), RepoTags: [n.includes(':') ? n : n + ':latest'], Size: im.size * 1e6, Config: { Env: Object.entries(m.env || {}).map(([k, v]) => `${k}=${v}`), Cmd: m.cmd || null, Entrypoint: m.entrypoint || null, WorkingDir: m.workdir || '', ExposedPorts: m.port ? { [m.port + '/tcp']: {} } : null, Labels: m.labels || null } }; }
      else { ctx.eprintln(`Error: No such object: ${n}`); return 1; }
      out.push(obj); }
    if (fmt) { for (const obj of out) ctx.println(fmt.replace(/\{\{\s*(json\s+)?\.([\w.]+)\s*\}\}/g, (mm, j, path) => { const v = path.split('.').reduce((a, k) => a == null ? undefined : a[k], obj); return v === undefined ? '<no value>' : (j || typeof v === 'object') ? JSON.stringify(v) : String(v); })); } else ctx.println(JSON.stringify(out, null, 4)); return 0; }
  if (sub === 'cp') {
    const [src, dst] = rest.filter(a => !a.startsWith('-')); const parse = x => { const m = /^([^:\/][^:]*):(.*)$/.exec(x); return m ? { c: m[1], path: m[2] } : { path: x }; }; const a = parse(src), b = parse(dst);
    if (a.c && !b.c) { const c = find(a.c); if (!c) { ctx.eprintln(`Error response from daemon: No such container: ${a.c}`); return 1; } const fs = PG.podFS(null, PG.containerAsPod(sim, c)); const content = fs.read(a.path); if (content === undefined) { ctx.eprintln(`Error response from daemon: Could not find the file ${a.path} in container ${a.c}`); return 1; } let d = ctx.resolve(b.path); if (ctx.fs.isDir(d)) d += '/' + a.path.split('/').pop(); ctx.fs.write(d, content); return 0; }
    if (!a.c && b.c) { const c = find(b.c); if (!c) { ctx.eprintln(`Error response from daemon: No such container: ${b.c}`); return 1; } const content = ctx.fs.read(ctx.resolve(a.path)); if (content === undefined) { ctx.eprintln(`lstat ${a.path}: no such file or directory`); return 1; } const pod = PG.containerAsPod(sim, c); const fs = PG.podFS(null, pod); let d = b.path; if (fs.isDir(d.replace(/\/$/, '')) || d.endsWith('/')) d = d.replace(/\/$/, '') + '/' + a.path.split('/').pop(); fs.write(d, content); PG.syncVols(null, pod); return 0; }
    ctx.eprintln('usage: docker cp CONTAINER:SRC_PATH DEST_PATH  |  docker cp SRC_PATH CONTAINER:DEST_PATH'); return 1; }
  if (sub === 'volume') { const [s2, ...r2] = rest; const names = r2.filter(a => !a.startsWith('-')); const named = Object.keys(sim.volumes).filter(k => !k.startsWith('bind:'));
    if (s2 === 'ls') { ctx.println(PG.table(named.map(n => ['local', n]), ['DRIVER', 'VOLUME NAME'])); return 0; } if (s2 === 'create') { const n = names[0] || PG.hex(64); sim.volumes[n] = sim.volumes[n] || {}; ctx.println(n); return 0; }
    if (s2 === 'rm') { for (const n of names) { if (!sim.volumes[n]) { ctx.eprintln(`Error response from daemon: get ${n}: no such volume`); return 1; } if (sim.containers.some(c => (c.mounts || []).some(m => m.vol === n))) { ctx.eprintln(`Error response from daemon: remove ${n}: volume is in use`); return 1; } delete sim.volumes[n]; ctx.println(n); } return 0; }
    if (s2 === 'inspect') { const n = names[0]; if (!sim.volumes[n]) { ctx.eprintln(`Error response from daemon: get ${n}: no such volume`); return 1; } ctx.println(JSON.stringify([{ CreatedAt: PG.iso(0), Driver: 'local', Mountpoint: '/var/lib/docker/volumes/' + n + '/_data', Name: n, Scope: 'local' }], null, 4)); return 0; }
    if (s2 === 'prune') { let n = 0; for (const k of named) if (!sim.containers.some(c => (c.mounts || []).some(m => m.vol === k))) { delete sim.volumes[k]; n++; } ctx.println(`Deleted Volumes: ${n}\nTotal reclaimed space: 0B`); return 0; }
    ctx.eprintln('usage: docker volume ls|create|rm|inspect|prune'); return 1; }
  if (sub === 'login') { const o = PG.opts(rest); const ui = rest.indexOf('-u'); const server = o.rest.find(a => a !== rest[ui + 1] && a !== rest[rest.indexOf('-p') + 1]) || 'docker.io'; sim.dockerAuth[server] = true; ctx.eprintln('WARNING! Using --password via the CLI is insecure. Use --password-stdin.'); ctx.println('Login Succeeded'); return 0; }
  if (sub === 'logout') { delete sim.dockerAuth[rest[0] || 'docker.io']; ctx.println(`Removing login credentials for ${rest[0] || 'https://index.docker.io/v1/'}`); return 0; }
  if (sub === 'search') { const t = (rest.find(a => !a.startsWith('-')) || '').toLowerCase(); const hits = Object.keys(PG.CATALOG).filter(k => k.includes(t) && !/kindest|helm|tiller/.test(k)); ctx.println(PG.table(hits.map(k => [k, `${k} image (simulated search result)`, String(500 + k.length * 111), k.includes('/') ? '' : '[OK]']), ['NAME', 'DESCRIPTION', 'STARS', 'OFFICIAL'])); return 0; }
  if (sub === 'stats') { const list = sim.containers.filter(c => c.status === 'running'); ctx.println(PG.table(list.map(c => [c.id, c.name, '0.05%', `${(PG.baseMemOf(c.image, PG.imageInfo(sim, c.image) || {}) || 5).toFixed(1)}MiB / 11.42GiB`, '0.08%', '1.2kB / 0B', '0B / 0B', String(c.kind === 'node' ? 120 : 6)]), ['CONTAINER ID', 'NAME', 'CPU %', 'MEM USAGE / LIMIT', 'MEM %', 'NET I/O', 'BLOCK I/O', 'PIDS'])); return 0; }
  if (sub === 'top') { const c = find(rest[0]); if (!c) { ctx.eprintln(`Error response from daemon: No such container: ${rest[0]}`); return 1; } const pr = PG.podProcs(null, PG.containerAsPod(sim, c)); ctx.println(PG.table(pr.map(x => [x.user, String(x.pid + 3000), String(x.ppid + 2999), '0', '09:00', '?', '00:00:00', x.cmd]), ['UID', 'PID', 'PPID', 'C', 'STIME', 'TTY', 'TIME', 'CMD'])); return 0; }
  if (sub === 'container' && rest[0] === 'prune' || sub === 'system' && rest[0] === 'prune' || sub === 'image' && rest[0] === 'prune' || sub === 'builder') {
    const all = rest.includes('-a') || rest.includes('--all'); let removedC = [], removedI = [];
    if (sub !== 'image') { for (const c of [...sim.containers]) if (c.status !== 'running' && c.kind !== 'node') { removedC.push(c.id); sim.containers.splice(sim.containers.indexOf(c), 1); delete sim.registries[c.name]; } }
    if (sub !== 'container' && all) { for (const k of Object.keys(sim.images)) if (!/kindest|rancher/.test(k) && !sim.containers.some(c => PG.normImage(c.image) === PG.normImage(k))) { removedI.push(k); delete sim.images[k]; } }
    if (sub !== 'image') ctx.println(`Deleted Containers:\n${removedC.join('\n')}\n`); if (removedI.length) ctx.println(`Deleted Images:\n${removedI.map(k => 'untagged: ' + k).join('\n')}\n`); ctx.println(`Total reclaimed space: ${removedC.length * 12 + removedI.length * 60}MB`); return 0; }
  if (sub === 'ps' && (rest.includes('-q') || rest.includes('--filter') || rest.includes('-aq') || rest.includes('-qa') || rest.includes('--quiet'))) {
    const fi = rest.indexOf('--filter'); const flt = fi >= 0 ? rest[fi + 1] : ''; const all = rest.some(a => /^-[a-z]*a/.test(a)) || rest.includes('--all'); let list = sim.containers.filter(c => all || c.status === 'running');
    const m = /^(name|status|ancestor)=(.*)$/.exec(flt); if (m) list = list.filter(c => m[1] === 'name' ? c.name.includes(m[2]) : m[1] === 'status' ? (m[2] === 'running' ? c.status === 'running' : c.status !== 'running') : c.image.startsWith(m[2]));
    ctx.println(list.map(c => c.id).join('\n')); return 0; }
  return dockerBase(ctx, args);
};
/* ---- docker compose: .env, ${VAR} interpolation, `config` normalisation ---- */
PG.dotenv = text => { const env = {}; for (const raw of String(text || '').split('\n')) { const m = /^\s*(?:export\s+)?([A-Za-z_][\w.-]*)\s*=\s*(.*?)\s*$/.exec(raw); if (!m) continue; let v = m[2]; const q = v[0];
  if (q === "'" && v.lastIndexOf("'") > 0) v = v.slice(1, v.lastIndexOf("'")); else if (q === '"' && v.lastIndexOf('"') > 0) v = v.slice(1, v.lastIndexOf('"')).replace(/\\n/g, '\n').replace(/\\(["\\$])/g, '$1'); else v = v.replace(/\s+#.*$/, '');
  env[m[1]] = v; } return env; };
PG.localIso = d => { const z = n => String(n).padStart(2, '0'), o = -d.getTimezoneOffset(), a = Math.abs(o); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}${o >= 0 ? '+' : '-'}${z(Math.floor(a / 60))}:${z(a % 60)}`; };
// compose-spec interpolation: $VAR ${VAR} ${VAR:-d} ${VAR-d} ${VAR:?msg} ${VAR?msg} ${VAR:+alt} ${VAR+alt}; "$$" stays "$$" (config prints it escaped)
PG.composeInterp = (str, env, path, warn) => {
  let o = ''; const s = String(str);
  for (let i = 0; i < s.length;) {
    if (s[i] !== '$') { o += s[i++]; continue; }
    if (s[i + 1] === '$') { o += '$$'; i += 2; continue; }
    let m = /^\$([A-Za-z_][A-Za-z0-9_]*)/.exec(s.slice(i)); if (m) { i += m[0].length; if (env[m[1]] === undefined) warn(m[1]); o += env[m[1]] === undefined ? '' : env[m[1]]; continue; }
    if (s[i + 1] !== '{') { o += s[i++]; continue; }
    let depth = 1, j = i + 2; while (j < s.length && depth) { if (s[j] === '{' && s[j - 1] === '$') depth++; else if (s[j] === '}') depth--; j++; }
    if (depth) { o += s.slice(i); break; } // unterminated: leave it
    const body = s.slice(i + 2, j - 1); i = j; m = /^([A-Za-z_][A-Za-z0-9_]*)(?:(:?[-?+])([\s\S]*))?$/.exec(body); if (!m) { o += '${' + body + '}'; continue; }
    const [, name, op, arg] = m; const v = env[name]; const set = v !== undefined, nonEmpty = set && v !== '';
    if (!op) { if (!set) warn(name); o += set ? v : ''; }
    else if (op === ':-') o += nonEmpty ? v : PG.composeInterp(arg, env, path, warn); else if (op === '-') o += set ? v : PG.composeInterp(arg, env, path, warn);
    else if (op === ':?' || op === '?') { if (op === ':?' ? !nonEmpty : !set) throw new Error(`error while interpolating ${path}: required variable ${name} is missing a value${arg ? ': ' + PG.composeInterp(arg, env, path, warn) : ''}`); o += v; }
    else o += (op === ':+' ? nonEmpty : set) ? PG.composeInterp(arg, env, path, warn) : '';
  }
  return o;
};
PG.composeInterpAll = (x, env, path, warn) => Array.isArray(x) ? x.map(v => PG.composeInterpAll(v, env, path + '.[]', warn)) : PG.isObj(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, PG.composeInterpAll(v, env, path + '.' + k, warn)])) : typeof x === 'string' ? PG.composeInterp(x, env, path, warn) : x;
PG.composeUnescape = x => Array.isArray(x) ? x.map(PG.composeUnescape) : PG.isObj(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, PG.composeUnescape(v)])) : typeof x === 'string' ? x.replace(/\$\$/g, '$') : x;
// what `docker compose config` prints: the project name, sorted keys, and every short form written out in full
PG.composeNormalize = (y, proj, dir, sim) => {
  const abs = p => p.startsWith('/') ? p : (dir.replace(/\/$/, '') + '/' + p.replace(/^\.\//, '')).replace(/\/\.$/, '');
  const words = t => (String(t).match(/"[^"]*"|'[^']*'|\S+/g) || []).map(w => w.replace(/^(["'])(.*)\1$/, '$2'));
  const sortK = x => PG.isObj(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, sortK(x[k])])) : x;
  const svcs = {}; const usedNets = new Set();
  for (const n of Object.keys(y.services).sort()) {
    const s = { ...y.services[n] };
    if (Array.isArray(s.environment)) s.environment = Object.fromEntries(s.environment.map(e => { const i = String(e).indexOf('='); return i < 0 ? [String(e), null] : [String(e).slice(0, i), String(e).slice(i + 1)]; })); else if (PG.isObj(s.environment)) s.environment = Object.fromEntries(Object.entries(s.environment).map(([k, v]) => [k, v === null || v === undefined ? null : String(v)]));
    if (s.ports) s.ports = s.ports.flatMap(sp => { if (PG.isObj(sp)) return [{ mode: sp.mode || 'ingress', ...(sp.host_ip ? { host_ip: sp.host_ip } : {}), target: Number(sp.target), ...(sp.published ? { published: String(sp.published) } : {}), protocol: sp.protocol || 'tcp' }]; const m = /^(?:(\[[^\]]*\]|\d+\.\d+\.\d+\.\d+):)?(?:(\d+(?:-\d+)?):)?(\d+(?:-\d+)?)(?:\/(\w+))?$/.exec(String(sp)); if (!m) return [sp]; const rng = r => { const [a, b] = r.split('-').map(Number); return Array.from({ length: (b === undefined ? a : b) - a + 1 }, (_, i) => a + i); }; const cs = rng(m[3]), hs = m[2] ? rng(m[2]) : null; return cs.map((c, i) => ({ mode: 'ingress', ...(m[1] ? { host_ip: m[1].replace(/^\[|\]$/g, '') } : {}), target: c, ...(hs ? { published: String(hs[hs.length === 1 ? 0 : i]) } : {}), protocol: m[4] || 'tcp' })); });
    if (Array.isArray(s.depends_on)) s.depends_on = Object.fromEntries(s.depends_on.map(d => [d, { condition: 'service_started', required: true }])); else if (PG.isObj(s.depends_on)) s.depends_on = Object.fromEntries(Object.entries(s.depends_on).map(([d, v]) => [d, { condition: 'service_started', required: true, ...(v || {}) }]));
    for (const k of ['command', 'entrypoint']) if (typeof s[k] === 'string') s[k] = words(s[k]);
    if (typeof s.build === 'string') s.build = { context: abs(s.build), dockerfile: 'Dockerfile' }; else if (PG.isObj(s.build)) s.build = { ...s.build, context: abs(s.build.context || '.'), dockerfile: s.build.dockerfile || 'Dockerfile' };
    if (Array.isArray(s.networks)) s.networks = Object.fromEntries(s.networks.map(x => [x, null])); if (!s.networks) s.networks = { default: null }; for (const k of Object.keys(s.networks)) usedNets.add(k);
    if (s.volumes) s.volumes = s.volumes.map(v => { if (PG.isObj(v)) return v; const [src, tgt, mode] = String(v).split(':'); if (!tgt) return { type: 'volume', target: src, volume: {} }; const bind = /^[./~]/.test(src); return { type: bind ? 'bind' : 'volume', source: bind ? abs(src) : src, target: tgt, ...(mode === 'ro' ? { read_only: true } : {}), [bind ? 'bind' : 'volume']: {} }; });
    svcs[n] = Object.fromEntries(Object.keys(s).sort().map(k => [k, ['ports', 'volumes'].includes(k) ? s[k] : sortK(s[k])]));
  }
  const top = (decl, extra) => Object.fromEntries([...new Set([...Object.keys(decl || {}), ...extra])].sort().map(k => { const d = (decl || {})[k] || {}; return [k, d.external ? { name: d.name || k, external: true } : { ...d, name: d.name || `${proj}_${k}` }]; }));
  const out = { name: proj, services: svcs }; const nets = top(y.networks, usedNets.has('default') ? ['default'] : []); if (Object.keys(nets).length) out.networks = nets;
  const vols = top(y.volumes, []); if (Object.keys(vols).length) out.volumes = vols; return out;
};
/* ---- docker compose ---- */
PG.commands['docker-compose'] = async (ctx, args) => {
  const sim = ctx.sim; sim.volumes = sim.volumes || {}; const rest = [...args]; let file = null, project = null; const sub = []; for (let i = 0; i < rest.length; i++) { if (rest[i] === '-f') file = rest[++i]; else if (rest[i] === '-p') project = rest[++i]; else sub.push(rest[i]); }
  const cmd = sub[0]; const flags = sub.filter(a => a.startsWith('-')); const names = sub.slice(1).filter(a => !a.startsWith('-'));
  const cands = file ? [file] : ['compose.yaml', 'compose.yml', 'docker-compose.yml', 'docker-compose.yaml']; const f = cands.find(x => ctx.fs.read(ctx.resolve(x)) !== undefined);
  if (!f) { ctx.eprintln('no configuration file provided: not found\n(create compose.yaml in this folder, or pass -f FILE)'); return 1; }
  const fpath = ctx.resolve(f); const dir = fpath.replace(/\/[^/]*$/, '') || '/'; let y; try { y = PG.yaml.parse(ctx.fs.read(fpath)); } catch (e) { y = null; } if (!y || !PG.isObj(y.services)) { ctx.eprintln(`validating ${fpath}: services must be a mapping`); return 1; }
  const bad = Object.keys(y.services).find(n => !PG.isObj(y.services[n])); if (bad) { ctx.eprintln(`validating ${fpath}: services.${bad} must be a mapping`); return 1; }
  const envFile = PG.dotenv(ctx.fs.read(dir.replace(/\/$/, '') + '/.env')); const cenv = { ...envFile, ...ctx.env };
  try { y = PG.composeInterpAll(y, cenv, '', v => ctx.eprintln(`time="${PG.localIso(new Date())}" level=warning msg="The \\"${v}\\" variable is not set. Defaulting to a blank string."`)); } catch (e) { ctx.eprintln(e.message.replace('interpolating .', 'interpolating ')); return 1; }
  const yRaw = y; if (cmd !== 'config') y = PG.composeUnescape(y);
  const proj = (project || ctx.cwd.split('/').pop() || 'project').toLowerCase().replace(/[^a-z0-9_-]/g, ''); const net = proj + '_default'; const svcNames = Object.keys(y.services);
  const order = []; const visit = n => { if (order.includes(n)) return; const d = y.services[n].depends_on; for (const dep of (Array.isArray(d) ? d : d ? Object.keys(d) : [])) visit(dep); order.push(n); }; svcNames.forEach(visit);
  const cname = (s, i = 1) => (y.services[s].container_name || `${proj}-${s}-${i}`); const mine = () => sim.containers.filter(c => c.composeProject === proj);
  const envOf = s => { const e = y.services[s].environment; if (!e) return []; return Array.isArray(e) ? e.map(String) : Object.entries(e).map(([k, v]) => `${k}=${v}`); };
  if (cmd === 'config') { if (flags.includes('-q') || flags.includes('--quiet')) return 0; ctx.out(PG.yaml.dump(PG.composeNormalize(yRaw, proj, dir, sim), { indentLists: true })); return 0; }
  if (cmd === 'ps') { ctx.println(PG.table(mine().map(c => [c.name, c.image, c.composeService, PG.upText(sim, c), PG.portsText(c)]), ['NAME', 'IMAGE', 'SERVICE', 'STATUS', 'PORTS'])); return 0; }
  if (cmd === 'up') {
    const newNet = !(sim.networks || []).includes(net); const todo = order.filter(s => !names.length || names.includes(s)); const total = todo.length + (newNet ? 1 : 0), rows = []; let done = 0; const flush = () => { ctx.println(`[+] Running ${done}/${total}`); rows.forEach(r => ctx.println(r)); }; // compose's progress header counts what finished, then one line per network and container
    sim.ensureNetwork(net); if (newNet) { rows.push(` ✔ Network ${net}   Created`); done++; }
    for (const s of order) { if (names.length && !names.includes(s)) continue; const sv = y.services[s]; const nm = cname(s); const existing = sim.container(nm); if (existing && existing.status === 'running') { rows.push(` ✔ Container ${nm}   Running`); done++; continue; } if (existing) sim.containers.splice(sim.containers.indexOf(existing), 1);
      let image = sv.image; if (sv.build) { const dir = typeof sv.build === 'string' ? sv.build : (sv.build.context || '.'); image = sv.image || `${proj}-${s}`; await ctx.sh.runScript(`docker build -t ${image} ${dir}`, { write() { } }); rows.push(` ✔ Image ${image}   Built`); }
      if (!image) { flush(); ctx.eprintln(`service "${s}" has neither an image nor a build context specified`); return 1; }
      const p = PG.parseImage(image); const key = p.host ? image : p.repo + ':' + p.tag; if (!sim.images[key] && !sim.images[image]) { if (!PG.dockerAvailable(image)) { flush(); ctx.eprintln(` ✘ Image ${image}   Error: pull access denied for ${p.repo}, repository does not exist or may require 'docker login'`); return 1; } sim.images[key] = { id: PG.hex(12), size: (PG.CATALOG[p.repo] || {}).size || 50 }; rows.push(` ✔ Image ${image}   Pulled`); }
      const ports = (sv.ports || []).flatMap(x => PG.parsePorts(sim, x));
      const clash = ports.find(pt => sim.containers.some(c => c.status === 'running' && c.ports.some(q => q.host === pt.host))); if (clash) { flush(); ctx.eprintln(` ✘ Container ${nm}   Error: Bind for 0.0.0.0:${clash.host} failed: port is already allocated`); return 1; }
      const mounts = []; for (const v of sv.volumes || []) { const [src, path] = String(v).split(':'); if (!path) continue; if (/^[./~]/.test(src)) { const abs = ctx.resolve(src); sim.volumes['bind:' + abs] = sim.volumes['bind:' + abs] || { __bind: abs }; mounts.push({ vol: 'bind:' + abs, path, bind: abs }); } else { const vn = `${proj}_${src}`; sim.volumes[vn] = sim.volumes[vn] || {}; mounts.push({ vol: vn, path }); } }
      const cmdv = sv.command ? (Array.isArray(sv.command) ? sv.command : String(sv.command).split(/\s+/)) : []; const isReg = p.repo === 'registry';
      const c = sim.addContainer({ name: nm, image, kind: isReg ? 'registry' : 'other', networks: [net], ports, restart: sv.restart, env: envOf(s), mounts, cmd: cmdv, composeProject: proj, composeService: s }); if (isReg) sim.registries[c.name] = {}; PG.containerAsPod(sim, c);
      const info = PG.imageInfo(sim, image) || {}; const cls = cmdv.length ? PG.classifyArgv(cmdv) : null; if (cmdv.length ? !(cls && cls.long) : (info.type === 'tool' && !(info.cmdArgv && PG.classifyArgv(info.cmdArgv) && PG.classifyArgv(info.cmdArgv).long))) { c.status = 'exited'; c.exitCode = 0; }
      if (info.requireEnv && !info.requireEnv.some(k => envOf(s).some(e => e.startsWith(k + '='))) && !(info.env && info.requireEnv.some(k => k in info.env))) { c.status = 'exited'; c.exitCode = 1; c._pod._sim.logs.push(...(info.crashMsg || 'exited').split('\n')); }
      rows.push(` ✔ Container ${nm}   ${c.status === 'running' ? 'Started' : 'Exited'}`); done++; }
    flush(); return 0; }
  if (cmd === 'down') { ctx.println(`[+] Running ${mine().length + 1}/${mine().length + 1}`); for (const c of [...mine()]) { sim.containers.splice(sim.containers.indexOf(c), 1); delete sim.registries[c.name]; ctx.println(` ✔ Container ${c.name}   Removed`); } ctx.println(` ✔ Network ${net}   Removed`); if (flags.includes('-v') || flags.includes('--volumes')) for (const k of Object.keys(sim.volumes)) if (k.startsWith(proj + '_')) { delete sim.volumes[k]; ctx.println(` ✔ Volume ${k}   Removed`); } return 0; }
  if (cmd === 'stop' || cmd === 'start' || cmd === 'restart') { const sel = mine().filter(c => !names.length || names.includes(c.composeService)); ctx.println(`[+] ${{ stop: 'Stopping', start: 'Running', restart: 'Restarting' }[cmd]} ${sel.length}/${sel.length}`); for (const c of mine()) { if (names.length && !names.includes(c.composeService)) continue; c.status = cmd === 'stop' ? 'exited' : 'running'; c.startedAt = sim.clock; ctx.println(` ✔ Container ${c.name}   ${cmd === 'stop' ? 'Stopped' : 'Started'}`); } return 0; }
  if (cmd === 'logs') { for (const c of mine()) { if (names.length && !names.includes(c.composeService)) continue; for (const l of PG.containerAsPod(sim, c)._sim.logs) ctx.println(`${c.name}  | ${l}`); } return 0; }
  if (cmd === 'exec') { const [svc, ...cv] = names.length ? sub.slice(1).filter(a => !a.startsWith('-')) : []; const c = mine().find(x => x.composeService === svc); if (!c) { ctx.eprintln(`service "${svc}" is not running`); return 1; } return PG.commands.docker(ctx, ['exec', ...flags, c.name, ...cv]); }
  ctx.eprintln(`docker compose: "${cmd}" is not simulated (supported: up, down, ps, logs, exec, stop, start, restart, config)`); return 1;
};
PG.commands['compose'] = PG.commands['docker-compose'];
if (typeof module !== 'undefined') module.exports = PG;
