/* ---- create ---- */
const secretDocker = (server, user, pass, email) => PG.b64(JSON.stringify({ auths: { [server]: { username: user, password: pass, email: email || '', auth: PG.b64(user + ':' + pass) } } }));
KV.create = async (ctx, K, P) => {
  if (P.f.f) return KV.apply(ctx, K, P, 'create');
  const cl = K.cl; const what = P.pos[1]; const ns = K.ns; const name = P.pos[2];
  if (!what) { ctx.eprintln('error: must specify one of -f and -k\n\nusage: kubectl create TYPE NAME [flags]   (e.g. kubectl create deployment web --image=nginx)'); return 1; }
  if (!name) { ctx.eprintln(`error: exactly one NAME is required, got 0\nusage: kubectl create ${what} NAME [flags]`); return 1; }
  const done = (plural, nm) => { ctx.println(`${PG.fqName(plural, nm)} created`); return 0; };
  const can = (plural, n2) => PG.kcCan(K, 'create', plural, ns) || (PG.kcForbid(ctx, K, plural, 'create', n2, ns), false);
  const exists = (plural, n2, nsx) => { if (cl.find(plural, n2, nsx)) { ctx.eprintln(`Error from server (AlreadyExists): ${plural} "${n2}" already exists`); return true; } return false; };
  const lit = [].concat(P.f['from-literal'] || []);
  switch (what) {
    case 'namespace': case 'ns': { if (!name) { ctx.eprintln('error: exactly one NAME is required, got 0'); return 1; } if (!can('namespaces', name)) return 1; if (exists('namespaces', name)) return 1; cl.addNamespace(name); return done('namespaces', name); }
    case 'deployment': case 'deploy': { if (!name) { ctx.eprintln('error: exactly one NAME is required, got 0'); return 1; } if (!P.f.image) { ctx.eprintln('error: required flag(s) "image" not set'); return 1; } if (!PG.needNs(ctx, K, ns)) return 1; if (!can('deployments', name)) return 1; if (exists('deployments', name, ns)) return 1;
      const spec = { containers: [{ name: PG.parseImage(P.f.image).repo.split('/').pop(), image: P.f.image, ...(P.f.port ? { ports: [{ containerPort: Number(P.f.port) }] } : {}) }] }; const a = cl.admitPod(ns, spec, name); const w = PG.psa(cl, ns, spec).warn; if (w) ctx.eprintln('Warning: ' + w);
      cl.deployment(ns, name, P.f.image, P.f.replicas === undefined ? 1 : Number(P.f.replicas), { container: P.f.port ? { ports: [{ containerPort: Number(P.f.port) }] } : {} }).spec.template.spec.containers[0].name = spec.containers[0].name; return done('deployments', name); }
    case 'serviceaccount': case 'sa': { if (!PG.needNs(ctx, K, ns)) return 1; if (!can('serviceaccounts', name)) return 1; if (exists('serviceaccounts', name, ns)) return 1; cl.mk('serviceaccounts', name, ns, {}); return done('serviceaccounts', name); }
    case 'role': case 'clusterrole': { const plural = what === 'role' ? 'roles' : 'clusterroles'; if (what === 'role' && !PG.needNs(ctx, K, ns)) return 1; if (!can(plural, name)) return 1; if (exists(plural, name, ns)) return 1; const verbs = [].concat(P.f.verb || []).join(',').split(',').filter(Boolean); const res = [].concat(P.f.resource || []).join(',').split(',').filter(Boolean); if (!verbs.length || !res.length) { ctx.eprintln('error: at least one verb and one resource are required'); return 1; }
      const rules = []; const byGroup = {}; for (const r of res) { const [rs, grp] = r.split('.'); const pl = PG.resolveKind(rs.split('/')[0]); const g = grp !== undefined ? r.slice(rs.length + 1) : pl ? PG.KINDS[pl].group : ''; const nm = pl ? (rs.includes('/') ? pl + '/' + rs.split('/')[1] : pl) : rs; (byGroup[g] = byGroup[g] || []).push(nm); } for (const [g, rs] of Object.entries(byGroup)) rules.push({ apiGroups: [g], resources: rs, verbs }); cl.mk(plural, name, ns, { rules }); return done(plural, name); }
    case 'rolebinding': case 'clusterrolebinding': { const plural = what === 'rolebinding' ? 'rolebindings' : 'clusterrolebindings'; if (what === 'rolebinding' && !PG.needNs(ctx, K, ns)) return 1; if (!can(plural, name)) return 1; if (exists(plural, name, ns)) return 1;
      const ref = P.f.clusterrole ? { kind: 'ClusterRole', name: P.f.clusterrole } : P.f.role ? { kind: 'Role', name: P.f.role } : null; if (!ref) { ctx.eprintln('error: exactly one of clusterrole or role must be specified'); return 1; } const subjects = [];
      for (const u of [].concat(P.f.user || [])) subjects.push({ apiGroup: 'rbac.authorization.k8s.io', kind: 'User', name: u }); for (const g of [].concat(P.f.group || [])) subjects.push({ apiGroup: 'rbac.authorization.k8s.io', kind: 'Group', name: g }); for (const s of [].concat(P.f.serviceaccount || [])) { const [sn, sa] = s.split(':'); subjects.push({ kind: 'ServiceAccount', name: sa, namespace: sn }); }
      cl.mk(plural, name, ns, { roleRef: { apiGroup: 'rbac.authorization.k8s.io', ...ref }, subjects }); return done(plural, name); }
    case 'secret': { const kind = P.pos[2]; const sn = P.pos[3]; if (!PG.needNs(ctx, K, ns)) return 1; if (!can('secrets', sn)) return 1; if (exists('secrets', sn, ns)) return 1;
      if (kind === 'generic') { const data = {}; for (const l of lit) { const i = l.indexOf('='); data[l.slice(0, i)] = PG.b64(l.slice(i + 1)); } cl.mk('secrets', sn, ns, { type: 'Opaque', data }); ctx.println(`secret/${sn} created`); return 0; }
      if (kind === 'docker-registry') { if (!P.f['docker-server'] || !P.f['docker-username'] || !P.f['docker-password']) { ctx.eprintln('error: required flag(s) "docker-password", "docker-server", "docker-username" not set'); return 1; } cl.mk('secrets', sn, ns, { type: 'kubernetes.io/dockerconfigjson', data: { '.dockerconfigjson': secretDocker(P.f['docker-server'], P.f['docker-username'], P.f['docker-password'], P.f['docker-email']) } }); ctx.println(`secret/${sn} created`); return 0; }
      ctx.eprintln('error: only "generic" and "docker-registry" secrets are simulated'); return 1; }
    case 'configmap': case 'cm': { if (!PG.needNs(ctx, K, ns)) return 1; if (!can('configmaps', name)) return 1; if (exists('configmaps', name, ns)) return 1; const data = {}; for (const l of lit) { const i = l.indexOf('='); data[l.slice(0, i)] = l.slice(i + 1); } for (const ff of [].concat(P.f['from-file'] || [])) { const p = ctx.resolve(ff.includes('=') ? ff.split('=')[1] : ff); const c = ctx.fs.read(p); if (c === undefined) { ctx.eprintln(`error: error reading ${ff}: no such file or directory`); return 1; } data[ff.includes('=') ? ff.split('=')[0] : p.split('/').pop()] = c; } cl.mk('configmaps', name, ns, { data }); ctx.println(`configmap/${name} created`); return 0; }
    case 'quota': case 'resourcequota': { if (!PG.needNs(ctx, K, ns)) return 1; if (!can('resourcequotas', name)) return 1; const hard = {}; for (const kv of (P.f.hard || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); hard[k] = v; } cl.mk('resourcequotas', name, ns, { spec: { hard } }); ctx.println(`resourcequota/${name} created`); return 0; }
    case 'token': { if (!PG.needNs(ctx, K, ns)) return 1; if (!cl.find('serviceaccounts', name, ns)) { ctx.eprintln(`error: failed to create token: serviceaccounts "${name}" not found`); return 1; } if (!PG.kcCan(K, 'create', 'serviceaccounts', ns, 'token')) return PG.kcForbid(ctx, K, 'serviceaccounts', 'create', name, ns, 'token'); const dur = P.f.duration ? 3600 : 3600; const tok = 'eyJhbGciOiJSUzI1NiIsImtpZCI6Ii' + PG.rnd(40, 'abcdefghijklmnopqrstuvwxyz0123456789') + '.' + PG.rnd(60, 'abcdefghijklmnopqrstuvwxyz0123456789') + '.' + PG.rnd(30, 'abcdefghijklmnopqrstuvwxyz0123456789');
      ctx.sim.tokens[tok] = { identity: { user: `system:serviceaccount:${ns}:${name}`, groups: ['system:serviceaccounts', 'system:serviceaccounts:' + ns, 'system:authenticated'] }, exp: ctx.sim.clock + dur }; ctx.println(tok); return 0; }
    case 'job': { if (!P.f.image) { ctx.eprintln('error: required flag(s) "image" not set'); return 1; } if (!PG.needNs(ctx, K, ns)) return 1; const j = cl.mk('jobs', name, ns, { spec: { template: { spec: { containers: [{ name, image: P.f.image, ...(P.dd ? { command: P.dd } : {}) }], restartPolicy: 'Never' } } }, status: {} }); return done('jobs', name); }
    default: ctx.eprintln(`error: unknown or unsupported resource to create: "${what}"\nSupported: namespace deployment serviceaccount role clusterrole rolebinding clusterrolebinding secret configmap quota token job (or use: kubectl create -f FILE / apply -f -)`); return 1;
  }
};
/* ---- run ---- */
PG.makeRunSpec = (P, name) => { const c = { name, image: P.f.image }; if (P.dd && P.dd.length) { if (P.has('command')) c.command = P.dd; else c.args = P.dd; } if (P.f.port) c.ports = [{ containerPort: Number(P.f.port) }]; for (const e of [].concat(P.f.env || [])) { const i = e.indexOf('='); (c.env = c.env || []).push({ name: e.slice(0, i), value: e.slice(i + 1) }); } return { containers: [c], restartPolicy: P.f.restart || 'Always' }; };
KV.run = async (ctx, K, P) => {
  const gone = ['requests', 'limits', 'serviceaccount', 'replicas', 'generator', 'schedule', 'hostport', 'service-generator', 'service-overrides'].find(f => f in P.f || P.has(f)); // removed from kubectl run (1.24 and earlier)
  if (gone) { ctx.eprintln(`error: unknown flag: --${gone}\nSee 'kubectl run --help' for usage.`); return 1; }
  const cl = K.cl; const name = P.pos[1]; const ns = K.ns; if (!name) { ctx.eprintln('error: NAME is required for run'); return 1; } if (!P.f.image) { ctx.eprintln('error: required flag(s) "image" not set'); return 1; }
  if (!PG.needNs(ctx, K, ns)) return 1; if (!PG.kcCan(K, 'create', 'pods', ns)) return PG.kcForbid(ctx, K, 'pods', 'create', name, ns);
  if (cl.find('pods', name, ns)) { ctx.eprintln(`Error from server (AlreadyExists): pods "${name}" already exists`); return 1; }
  const spec = PG.makeRunSpec(P, name); const a = cl.admitPod(ns, spec, name); if (a) { ctx.eprintln(`Error from server (Forbidden): ${a}`); return 1; } const w = PG.psa(cl, ns, spec).warn; if (w) ctx.eprintln('Warning: ' + w);
  const labels = { run: name }; const pod = cl.newPod(ns, name, labels, spec, null);
  if (!(P.has('rm') && P.has('i'))) { ctx.println(`pod/${name} created`); return 0; }
  // attached run: wait, run the command, print, delete
  const ok = await ctx.sim.waitFor(() => { const s = cl.podStatus(pod); return ['Running', 'Completed', 'Error', 'CrashLoopBackOff', 'CreateContainerConfigError'].includes(s) || (['ErrImagePull', 'ImagePullBackOff'].includes(s) && ctx.sim.clock - pod._sim.t0 > 14); }, ctx.sh, 40);
  const st = cl.podStatus(pod);
  if (!ok || !['Running', 'Completed'].includes(st)) { ctx.eprintln(`error: timed out waiting for the condition (pod is ${st}: ${(pod._sim.plan && pod._sim.plan.msg) || 'see kubectl describe pod ' + name})`); cl.killPod(pod, 0.1); return 1; }
  const argv = P.dd || []; if (argv.length) { const r = await PG.execInPod(ctx, cl, pod, argv); if (r.out) ctx.out(r.out.endsWith('\n') ? r.out : r.out + '\n'); if (r.err) ctx.eprintln(r.err); } else if (st === 'Running') ctx.eprintln("If you don't see a command prompt, try pressing enter.");
  cl.killPod(pod, 0.5); await ctx.sim.waitFor(() => !cl.res.pods.includes(pod), ctx.sh, 10); ctx.println(`pod "${name}" deleted`); return 0;
};
/* ---- exec inside a pod (simulated userland) ---- */
PG.podFile = (cl, pod, path) => { for (const m of pod.spec.containers[0].volumeMounts || []) { if (path.startsWith(m.mountPath.replace(/\/$/, '') + '/') || path === m.mountPath) { const v = (pod.spec.volumes || []).find(x => x.name === m.name); const rel = path.slice(m.mountPath.length).replace(/^\//, ''); if (v && v.configMap) { const cm = cl.find('configmaps', v.configMap.name, pod.metadata.namespace); if (cm) return rel ? (cm.data || {})[rel] : { dir: Object.keys(cm.data || {}) }; } if (v && v.secret) { const s = cl.find('secrets', v.secret.secretName, pod.metadata.namespace); if (s) return rel ? (s.stringData || {})[rel] !== undefined ? s.stringData[rel] : (s.data && s.data[rel] !== undefined ? PG.unb64(s.data[rel]) : undefined) : { dir: Object.keys(s.data || {}).concat(Object.keys(s.stringData || {})) }; } } } return undefined; };
PG.podEnv = (cl, pod) => { const c = pod.spec.containers[0]; const env = { HOSTNAME: pod.metadata.name, PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', KUBERNETES_SERVICE_HOST: '10.96.0.1', KUBERNETES_SERVICE_PORT: '443' }; for (const s of cl.res.services.filter(s => s.metadata.namespace === pod.metadata.namespace)) { const n = s.metadata.name.toUpperCase().replace(/-/g, '_'); env[n + '_SERVICE_HOST'] = s.spec.clusterIP; if ((s.spec.ports || [])[0]) env[n + '_SERVICE_PORT'] = String(s.spec.ports[0].port); }
  for (const e of c.envFrom || []) { if (e.configMapRef) { const cm = cl.find('configmaps', e.configMapRef.name, pod.metadata.namespace); if (cm) Object.assign(env, cm.data || {}); } if (e.secretRef) { const s = cl.find('secrets', e.secretRef.name, pod.metadata.namespace); if (s) { Object.assign(env, s.stringData || {}); for (const [k, v] of Object.entries(s.data || {})) env[k] = PG.unb64(v); } } }
  for (const e of c.env || []) { if (e.value !== undefined) env[e.name] = e.value; else if (e.valueFrom && e.valueFrom.fieldRef) env[e.name] = e.valueFrom.fieldRef.fieldPath === 'metadata.name' ? pod.metadata.name : e.valueFrom.fieldRef.fieldPath === 'metadata.namespace' ? pod.metadata.namespace : ''; else if (e.valueFrom && e.valueFrom.secretKeyRef) { const s = cl.find('secrets', e.valueFrom.secretKeyRef.name, pod.metadata.namespace); if (s) env[e.name] = (s.stringData || {})[e.valueFrom.secretKeyRef.key] || PG.unb64((s.data || {})[e.valueFrom.secretKeyRef.key] || ''); } }
  return env; };
KV.exec = async (ctx, K, P) => {
  const cl = K.cl; const t = P.pos[1]; const ns = K.ns; if (!t) { ctx.eprintln('error: expected \'exec (POD | TYPE/NAME) COMMAND [ARG1] [ARG2] ... [ARGN]\''); return 1; }
  let pod; if (/^(deploy|deployment)\//.test(t)) { const d = cl.find('deployments', t.split('/')[1], ns); if (!d) { ctx.eprintln(`Error from server (NotFound): deployments.apps "${t.split('/')[1]}" not found`); return 1; } pod = cl.res.pods.find(p => p.metadata.namespace === ns && p.metadata._owner && p.metadata._owner.kind === 'ReplicaSet' && p.metadata._owner.name.startsWith(d.metadata.name + '-') && !p.metadata.deletionTimestamp && cl.podStatus(p) === 'Running'); if (!pod) { ctx.eprintln('error: unable to upgrade connection: container not found'); return 1; } }
  else { pod = cl.find('pods', t.replace(/^pods?\//, ''), ns); if (!pod) { ctx.eprintln(`Error from server (NotFound): pods "${t}" not found`); return 1; } }
  if (!PG.kcCan(K, 'create', 'pods', ns, 'exec')) return PG.kcForbid(ctx, K, 'pods', 'create', pod.metadata.name, ns, 'exec');
  if (!cl.podReady(pod) && cl.podStatus(pod) !== 'Running') { ctx.eprintln(`error: unable to upgrade connection: container not found ("${pod.spec.containers[0].name}")`); return 1; }
  const wantC = P.f.c || P.f.container; const allC = [...(pod.spec.initContainers || []), ...pod.spec.containers]; if (wantC && !allC.find(x => x.name === wantC)) { ctx.eprintln(`Error from server (BadRequest): container ${wantC} is not valid for pod ${pod.metadata.name}`); return 1; }
  const cname = wantC || pod.spec.containers[0].name; if (!wantC && pod.spec.containers.length > 1) ctx.eprintln(`Defaulted container "${cname}" out of: ${allC.map(x => x.name).join(', ')}`);
  const argv = P.dd || []; const tty = P.has('t') && P.has('i');
  if (!argv.length) { ctx.eprintln('error: you must specify at least one command for the container'); return 1; }
  if (tty && argv.length === 1 && /^(\/bin\/)?(ba|a|z)?sh$/.test(argv[0])) {
    if (ctx.sh.isPodShell) { ctx.eprintln('(already inside a pod shell — type "exit" first)'); return 1; }
    ctx.sh.session = PG.makePodShell(ctx.sim, { cl, pod, term: ctx.sh.term, interactive: true, container: cname }); return 0; } // exec opens the shell straight away (only run/attach/debug print "If you don't see a command prompt…")
  const r = await PG.execInPod(ctx, cl, pod, argv, cname); if (r.out) ctx.out(r.out.endsWith('\n') ? r.out : r.out + '\n'); if (r.err) ctx.eprintln(r.err); if (r.code) { ctx.eprintln(`command terminated with exit code ${r.code}`); return r.code; } return 0;
};
/* ---- expose / scale / autoscale / set ---- */
KV.expose = async (ctx, K, P) => {
  const cl = K.cl; const ns = K.ns; const ty = P.pos[1]; const rn = P.pos[2]; if (!ty || !rn) { ctx.eprintln('error: you must provide one or more resources by argument or filename'); return 1; }
  const plural = PG.resolveKind(ty.split('/')[0]); const nm = ty.includes('/') ? ty.split('/')[1] : rn; if (!plural) { ctx.eprintln(`error: the server doesn't have a resource type "${ty}"`); return 1; }
  if (!['deployments', 'pods', 'services', 'replicasets', 'replicationcontrollers'].includes(plural)) { ctx.eprintln(`error: cannot expose a ${PG.KINDS[plural] ? PG.KINDS[plural].kind : plural}`); return 1; }
  const obj = cl.find(plural, nm, ns); if (!obj) { ctx.eprintln(`Error from server (NotFound): ${plural} "${nm}" not found`); return 1; }
  const sel = plural === 'deployments' || plural === 'replicasets' ? obj.spec.selector.matchLabels : plural === 'pods' ? obj.metadata.labels : plural === 'services' ? obj.spec.selector : null; if (!sel) { ctx.eprintln(`error: cannot expose a ${PG.KINDS[plural].kind}`); return 1; }
  const tmpl = plural === 'deployments' ? obj.spec.template.spec : plural === 'pods' ? obj.spec : null; const cport = tmpl && (tmpl.containers[0].ports || [])[0];
  const port = P.f.port ? Number(P.f.port) : cport ? cport.containerPort : null; if (!port) { ctx.eprintln('error: couldn\'t find port via --port flag or introspection'); return 1; }
  const sname = P.f.name || nm; if (!PG.kcCan(K, 'create', 'services', ns)) return PG.kcForbid(ctx, K, 'services', 'create', sname, ns);
  if (cl.find('services', sname, ns)) { ctx.eprintln(`Error from server (AlreadyExists): services "${sname}" already exists`); return 1; }
  const tp = P.f['target-port'] !== undefined ? (isNaN(Number(P.f['target-port'])) ? P.f['target-port'] : Number(P.f['target-port'])) : port;
  cl.service(ns, sname, { ...sel }, [{ port, targetPort: tp, protocol: 'TCP' }], { type: P.f.type || 'ClusterIP', labels: { ...(obj.metadata.labels || {}) } }); ctx.println(`service/${sname} exposed`); return 0;
};
KV.scale = async (ctx, K, P) => { const cl = K.cl; const ns = K.ns; const tg = PG.parseTargets(P.pos.slice(1)); if (!tg.length || P.f.replicas === undefined) { ctx.eprintln('error: --replicas is required'); return 1; } for (const t of tg) { if (!['deployments', 'replicasets'].includes(t.plural)) { ctx.eprintln(`error: cannot scale ${t.type}`); return 1; } const d = cl.find(t.plural, t.name, ns); if (!d) { ctx.eprintln(`Error from server (NotFound): ${t.plural} "${t.name}" not found`); return 1; } if (!PG.kcCan(K, 'patch', t.plural, ns, 'scale')) return PG.kcForbid(ctx, K, t.plural, 'patch', t.name, ns, 'scale'); d.spec.replicas = Number(P.f.replicas); ctx.println(`${PG.fqName(t.plural, t.name)} scaled`); } return 0; };
KV.autoscale = async (ctx, K, P) => { const cl = K.cl; const ns = K.ns; const t = PG.parseTargets(P.pos.slice(1))[0]; if (!t || t.plural !== 'deployments') { ctx.eprintln('error: autoscale supports deployments in the playground'); return 1; } const d = cl.find('deployments', t.name, ns); if (!d) { ctx.eprintln(`Error from server (NotFound): deployments.apps "${t.name}" not found`); return 1; } if (cl.find('horizontalpodautoscalers', t.name, ns)) { ctx.eprintln(`Error from server (AlreadyExists): horizontalpodautoscalers.autoscaling "${t.name}" already exists`); return 1; }
  const cpu = Number(String(P.f['cpu-percent'] || P.f.cpu || '80').replace('%', '')); if (P.f.max === undefined) { ctx.eprintln('error: --max=MAXPODS is required'); return 1; }
  cl.mk('horizontalpodautoscalers', t.name, ns, { spec: { scaleTargetRef: { apiVersion: 'apps/v1', kind: 'Deployment', name: t.name }, minReplicas: Number(P.f.min || 1), maxReplicas: Number(P.f.max), metrics: [{ type: 'Resource', resource: { name: 'cpu', target: { type: 'Utilization', averageUtilization: cpu } } }] }, status: {} }); ctx.println(`horizontalpodautoscaler.autoscaling/${t.name} autoscaled`); return 0; };
KV.set = async (ctx, K, P) => {
  if (!P.pos[2]) { ctx.eprintln('error: Required resource not specified.\nusage: kubectl set image|env|resources deployment/NAME ...'); return 1; }
  if (!P.pos[2].includes('/') && !P.pos[3]) { ctx.eprintln('error: resource(s) were provided, but no name was specified'); return 1; }
  const cl = K.cl; const ns = K.ns; const what = P.pos[1]; const slash = (P.pos[2] || '').includes('/'); const t = PG.parseTargets(slash ? [P.pos[2]] : [P.pos[2], P.pos[3]])[0]; P.pos = slash ? P.pos : [...P.pos.slice(0, 2), P.pos[2] + '/' + P.pos[3], ...P.pos.slice(4)]; if (!t || t.plural !== 'deployments') { ctx.eprintln('error: kubectl set supports deployments in the playground'); return 1; } const d = cl.find('deployments', t.name, ns); if (!d) { ctx.eprintln(`Error from server (NotFound): deployments.apps "${t.name}" not found`); return 1; }
  if (!PG.kcCan(K, 'patch', 'deployments', ns)) return PG.kcForbid(ctx, K, 'deployments', 'patch', t.name, ns);
  const cs = d.spec.template.spec.containers;
  if (what === 'image') { for (const kv of P.pos.slice(3)) { const [cn, im] = kv.split('='); const c = cs.find(x => cn === '*' || x.name === cn); if (!c) { ctx.eprintln(`error: unable to find container named "${cn}"`); return 1; } c.image = im; } ctx.println(`deployment.apps/${t.name} image updated`); return 0; }
  if (what === 'resources') { for (const c of cs) { for (const [fl, key] of [['requests', 'requests'], ['limits', 'limits']]) if (P.f[fl]) { c.resources = c.resources || {}; c.resources[key] = c.resources[key] || {}; for (const kv of P.f[fl].split(',')) { const [k, v] = kv.split('='); c.resources[key][k] = v; } } } ctx.println(`deployment.apps/${t.name} resource requirements updated`); return 0; }
  if (what === 'env') { for (const kv of P.pos.slice(3)) { const i = kv.indexOf('='); const c = cs[0]; c.env = (c.env || []).filter(e => e.name !== kv.slice(0, i)); c.env.push({ name: kv.slice(0, i), value: kv.slice(i + 1) }); } ctx.println(`deployment.apps/${t.name} env updated`); return 0; }
  ctx.eprintln('error: supported: set image | resources | env'); return 1;
};
/* ---- label / annotate / taint ---- */
KV.label = async (ctx, K, P) => { // kubectl label|annotate TYPE NAME… | TYPE/NAME… | TYPE -l SEL | TYPE --all   KEY=VAL… KEY-…
  const cl = K.cl; const verb = P.pos[0]; const ann = verb === 'annotate'; const field = ann ? 'annotations' : 'labels';
  const args = P.pos.slice(1); const isPair = x => x.includes('=') || (x.endsWith('-') && !x.includes('/')); const k0 = args.findIndex(isPair);
  const res = k0 < 0 ? args : args.slice(0, k0), pairs = k0 < 0 ? [] : args.slice(k0);
  if (!res.length) { ctx.eprintln('error: one or more resources must be specified as <resource> <name> or <resource>/<name>'); return 1; }
  if (!pairs.length) { ctx.eprintln(`error: at least one ${ann ? 'annotation' : 'label'} update is required`); return 1; }
  const tg = PG.parseTargets(res); const bad = tg.find(t => !t.plural); if (bad) { ctx.eprintln(`error: the server doesn't have a resource type "${bad.type}"`); return 1; }
  const list = []; // [plural, object-or-node]
  for (const t of tg) {
    if (!PG.kcCan(K, 'patch', t.plural, K.ns)) return PG.kcForbid(ctx, K, t.plural, 'patch', t.name, K.ns);
    if (t.name) { const o = t.plural === 'nodes' ? cl.nodeByName(t.name) : cl.find(t.plural, t.name, K.ns); if (!o) { ctx.eprintln(`Error from server (NotFound): ${t.plural} "${t.name}" not found`); return 1; } list.push([t.plural, o]); continue; }
    if (!P.f.l && !P.has('all')) { ctx.eprintln('error: resource(s) were provided, but no name was specified'); return 1; }
    const objs = t.plural === 'nodes' ? cl.nodes.filter(n => !P.f.l || PG.sel(P.f.l, n.labels)) : PG.listObjs(cl, t.plural, K.ns, false).filter(x => !P.f.l || PG.sel(P.f.l, x.metadata.labels || {}));
    for (const o of objs) list.push([t.plural, o]);
  }
  if (!list.length) { ctx.eprintln(`No resources found in ${K.ns} namespace.`); return 0; }
  for (const p of pairs) if (!p.endsWith('-') && p.indexOf('=') < 1) { ctx.eprintln(`error: invalid ${ann ? 'annotation' : 'label'} format: ${p}`); return 1; }
  for (const [plural, o] of list) {
    const node = plural === 'nodes'; const meta = node ? o : (o.metadata[field] = o.metadata[field] || {}, o.metadata); const target = node ? (ann ? (o.annotations = o.annotations || {}) : o.labels) : meta[field];
    const name = node ? o.name : o.metadata.name; let changed = false;
    for (const p of pairs) { if (p.endsWith('-') && !p.includes('=')) { const k = p.slice(0, -1); if (k in target) { delete target[k]; changed = true; } continue; }
      const i = p.indexOf('='); const k = p.slice(0, i), v = p.slice(i + 1);
      if (k in target && target[k] !== v && !P.has('overwrite')) { ctx.eprintln(`error: '${k}' already has a value (${target[k]}), and --overwrite is false`); return 1; }
      if (target[k] !== v) { target[k] = v; changed = true; } }
    if (!node && !Object.keys(o.metadata[field]).length) delete o.metadata[field];
    ctx.println(`${PG.fqName(plural, name)} ${changed ? '' : 'not '}${ann ? 'annotated' : 'labeled'}`);
  }
  return 0;
};
KV.annotate = KV.label;
KV.taint = async (ctx, K, P) => {
  const cl = K.cl; if (!P.pos[2]) { ctx.eprintln('error: at least one node name and one taint are required: kubectl taint node NAME key=value:Effect'); return 1; } if (P.pos[1] !== 'node' && P.pos[1] !== 'nodes') { ctx.eprintln('error: taint requires a node: kubectl taint node NAME key=value:Effect'); return 1; } const n = cl.nodeByName(P.pos[2]); if (!n) { ctx.eprintln(`Error from server (NotFound): nodes "${P.pos[2]}" not found`); return 1; }
  if (!PG.kcCan(K, 'patch', 'nodes', null)) return PG.kcForbid(ctx, K, 'nodes', 'patch', P.pos[2], null);
  let res = 'tainted'; for (const spec of P.pos.slice(3)) { if (spec.endsWith('-')) { const body = spec.slice(0, -1); const [kv, eff] = body.split(':'); const k = kv.split('=')[0]; const before = n.taints.length; n.taints = n.taints.filter(t => !(t.key === k && (!eff || t.effect === eff))); if (n.taints.length === before) { ctx.eprintln(`error: taint "${body}" not found`); return 1; } res = 'untainted'; continue; } const m = /^([^=:]+)(?:=([^:]*))?:(NoSchedule|PreferNoSchedule|NoExecute)$/.exec(spec); if (!m) { ctx.eprintln(`error: invalid taint spec: ${spec}. Expected key=value:effect, e.g. dedicated=data:NoSchedule`); return 1; } if (n.taints.some(t => t.key === m[1] && t.effect === m[3])) { ctx.eprintln(`error: Node ${n.name} already has ${m[1]} taint(s) with same effect(s) and --overwrite is false`); return 1; } n.taints.push({ key: m[1], ...(m[2] ? { value: m[2] } : {}), effect: m[3] }); }
  ctx.println(`node/${n.name} ${res}`); return 0;
};
/* ---- delete ---- */
KV.delete = async (ctx, K, P) => {
  const cl = K.cl; const ns = K.ns; let list = [];
  if (P.f.f) { const m = PG.readManifest(ctx, P); if (m.err) { ctx.eprintln(m.err); return 1; } for (const d of m.docs) { const pl = PG.KIND_OF[d.kind]; if (pl) list.push({ plural: pl, name: d.metadata.name, ns: d.metadata.namespace || ns }); } }
  else { const tg = PG.parseTargets(P.pos.slice(1)); if (!tg.length) { ctx.eprintln('error: You must provide one or more resources by argument or filename.'); return 1; }
    for (const t of tg) { if (!t.plural) { ctx.eprintln(`error: the server doesn't have a resource type "${t.type}"`); if (/^clusters?$/.test(t.type)) ctx.info('(a cluster is not a Kubernetes object, so kubectl cannot delete it. Use: kind delete cluster --name NAME · k3d cluster delete NAME · gcloud container clusters delete NAME --zone ZONE --quiet)'); return 1; } if (t.name) list.push({ plural: t.plural, name: t.name, ns }); else if (P.has('all') || P.f.l) { for (const o of PG.listObjs(cl, t.plural, ns, P.has('A')).filter(x => !P.f.l || PG.sel(P.f.l, x.metadata.labels))) list.push({ plural: t.plural, name: o.metadata.name, ns: o.metadata.namespace }); } else { ctx.eprintln('error: resource(s) were provided, but no name was specified'); return 1; } } }
  if (!list.length) { ctx.eprintln(`No resources found`); return 0; }
  let code = 0;
  for (const it of list) {
    const k = PG.KINDS[it.plural]; if (!PG.kcCan(K, 'delete', it.plural, it.ns)) { PG.kcForbid(ctx, K, it.plural, 'delete', it.name, it.ns); code = 1; continue; }
    const label = `${k.kind === 'Pod' || k.kind === 'Service' ? '' : ''}`; const nm = PG.fqName(it.plural, it.name).split('/')[0];
    const shown = nm.replace(/^(pod|service|namespace|node|configmap|secret|serviceaccount|persistentvolumeclaim|resourcequota)$/, '$1');
    if (it.plural === 'nodes') { const n = cl.nodeByName(it.name); if (!n) { ctx.eprintln(`Error from server (NotFound): nodes "${it.name}" not found`); code = 1; continue; } cl.nodes.splice(cl.nodes.indexOf(n), 1); ctx.println(`node "${it.name}" deleted`); continue; }
    const o = cl.find(it.plural, it.name, it.ns); if (!o) { ctx.eprintln(`Error from server (NotFound): ${it.plural === 'deployments' ? 'deployments.apps' : it.plural} "${it.name}" not found`); code = 1; continue; }
    if (it.plural === 'namespaces') { if (['default', 'kube-system', 'kube-public', 'kube-node-lease'].includes(it.name) && false) { } o._deleteAt = cl.clock + 3; ctx.println(`namespace "${it.name}" deleted`); await ctx.sim.waitFor(() => !cl.res.namespaces.includes(o), ctx.sh, 30); continue; }
    if (it.plural === 'pods') { cl.killPod(o); ctx.println(`pod "${it.name}" deleted`); if (!P.has('wait') || P.f.wait !== 'false') await ctx.sim.waitFor(() => !cl.res.pods.includes(o), ctx.sh, 40); continue; }
    cl.del(it.plural, o); ctx.println(`${nm} "${it.name}" deleted`);
  }
  return code;
};
if (typeof module !== 'undefined') module.exports = PG;
