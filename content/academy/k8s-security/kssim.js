// Shared kubectl simulator for the Kubernetes security course. Every top-level name starts with KS0_.
// Wording follows kubectl v1.36 against an API server v1.37 (kind), checked line by line with scripts/k8s-security-vs-real.mjs.
// State lives in `s`; commands return { out } or { err }, and set s.exit so `echo $?` works.

const KS0_VER = 'v1.38', KS0_CHECKED = 'December 2026';
const KS0_CLUSTER = ['users', 'groups', 'nodes', 'namespaces', 'clusterroles', 'clusterrolebindings', 'certificatesigningrequests', 'validatingadmissionpolicies', 'validatingadmissionpolicybindings', 'persistentvolumes', 'storageclasses'];
const KS0_GROUP = { users: '', groups: '', pods: '', 'pods/log': '', 'pods/exec': '', secrets: '', configmaps: '', services: '', serviceaccounts: '', 'serviceaccounts/token': '', nodes: '', namespaces: '', persistentvolumeclaims: '', events: '', endpoints: '', deployments: 'apps', daemonsets: 'apps', statefulsets: 'apps', replicasets: 'apps', jobs: 'batch', cronjobs: 'batch', roles: 'rbac.authorization.k8s.io', rolebindings: 'rbac.authorization.k8s.io', clusterroles: 'rbac.authorization.k8s.io', clusterrolebindings: 'rbac.authorization.k8s.io', networkpolicies: 'networking.k8s.io', ingresses: 'networking.k8s.io', certificatesigningrequests: 'certificates.k8s.io', validatingadmissionpolicies: 'admissionregistration.k8s.io', validatingadmissionpolicybindings: 'admissionregistration.k8s.io' };
const KS0_ALIAS = { users: 'users', groups: 'groups', po: 'pods', pod: 'pods', pods: 'pods', sa: 'serviceaccounts', serviceaccount: 'serviceaccounts', serviceaccounts: 'serviceaccounts', secret: 'secrets', secrets: 'secrets', ns: 'namespaces', namespace: 'namespaces', namespaces: 'namespaces', role: 'roles', roles: 'roles', rolebinding: 'rolebindings', rolebindings: 'rolebindings', clusterrole: 'clusterroles', clusterroles: 'clusterroles', clusterrolebinding: 'clusterrolebindings', clusterrolebindings: 'clusterrolebindings', csr: 'certificatesigningrequests', certificatesigningrequest: 'certificatesigningrequests', certificatesigningrequests: 'certificatesigningrequests', netpol: 'networkpolicies', networkpolicy: 'networkpolicies', networkpolicies: 'networkpolicies', validatingadmissionpolicy: 'validatingadmissionpolicies', validatingadmissionpolicies: 'validatingadmissionpolicies', validatingadmissionpolicybinding: 'validatingadmissionpolicybindings', validatingadmissionpolicybindings: 'validatingadmissionpolicybindings', node: 'nodes', nodes: 'nodes', cm: 'configmaps', configmap: 'configmaps', configmaps: 'configmaps', svc: 'services', service: 'services', services: 'services', deploy: 'deployments', deployment: 'deployments', deployments: 'deployments' };
const KS0_FQ = { roles: 'roles.rbac.authorization.k8s.io', rolebindings: 'rolebindings.rbac.authorization.k8s.io', clusterroles: 'clusterroles.rbac.authorization.k8s.io', clusterrolebindings: 'clusterrolebindings.rbac.authorization.k8s.io', certificatesigningrequests: 'certificatesigningrequests.certificates.k8s.io', networkpolicies: 'networkpolicies.networking.k8s.io', validatingadmissionpolicies: 'validatingadmissionpolicies.admissionregistration.k8s.io', validatingadmissionpolicybindings: 'validatingadmissionpolicybindings.admissionregistration.k8s.io', deployments: 'deployments.apps' };
const KS0_KIND = { roles: 'role.rbac.authorization.k8s.io', rolebindings: 'rolebinding.rbac.authorization.k8s.io', clusterroles: 'clusterrole.rbac.authorization.k8s.io', clusterrolebindings: 'clusterrolebinding.rbac.authorization.k8s.io', certificatesigningrequests: 'certificatesigningrequest.certificates.k8s.io', networkpolicies: 'networkpolicy.networking.k8s.io', validatingadmissionpolicies: 'validatingadmissionpolicy.admissionregistration.k8s.io', validatingadmissionpolicybindings: 'validatingadmissionpolicybinding.admissionregistration.k8s.io', pods: 'pod', secrets: 'secret', serviceaccounts: 'serviceaccount', namespaces: 'namespace' };
const KS0_VERBS = ['*', 'get', 'delete', 'list', 'create', 'update', 'patch', 'watch', 'proxy', 'deletecollection', 'use', 'bind', 'escalate', 'impersonate'];
const KS0_BASE_CAPS = ['AUDIT_WRITE', 'CHOWN', 'DAC_OVERRIDE', 'FOWNER', 'FSETID', 'KILL', 'MKNOD', 'NET_BIND_SERVICE', 'SETFCAP', 'SETGID', 'SETPCAP', 'SETUID', 'SYS_CHROOT'];

/* ---------- small helpers ---------- */
function KS0_argv(line) { // quote-aware splitter: 'a b' and "a b" stay one word, quotes are dropped like a shell does
  const out = []; let cur = '', q = '', has = false;
  for (const ch of line) {
    if (q) { if (ch === q) q = ''; else cur += ch; }
    else if (ch === '"' || ch === "'") { q = ch; has = true; }
    else if (/\s/.test(ch)) { if (cur || has) out.push(cur); cur = ''; has = false; }
    else cur += ch;
  }
  if (cur || has) out.push(cur);
  return out;
}
const KS0_B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function KS0_enc(str) { // UTF-8 safe base64 without btoa (the lab also runs outside a browser)
  const b = []; for (const c of unescape(encodeURIComponent(str))) b.push(c.charCodeAt(0));
  let o = ''; for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0); o += KS0_B64[n >> 18] + KS0_B64[(n >> 12) & 63] + (i + 1 < b.length ? KS0_B64[(n >> 6) & 63] : '=') + (i + 2 < b.length ? KS0_B64[n & 63] : '='); }
  return o;
}
function KS0_dec(txt) { // null when the text is not valid base64
  const t = String(txt).replace(/\s+/g, ''); if (!t || t.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(t)) return null;
  let bits = '', raw = ''; for (const c of t.replace(/=+$/, '')) bits += KS0_B64.indexOf(c).toString(2).padStart(6, '0');
  for (let i = 0; i + 8 <= bits.length; i += 8) raw += String.fromCharCode(parseInt(bits.slice(i, i + 8), 2));
  try { return decodeURIComponent(escape(raw)); } catch (e) { return raw; }
}
function KS0_table(rows, pad = 3) { // kubectl style: columns padded to the widest cell plus 3 spaces
  const w = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i]).length)));
  return rows.map(r => r.map((c, i) => i === r.length - 1 ? String(c) : String(c).padEnd(w[i] + pad)).join('')).join('\n');
}
function KS0_yaml(o, ind = 0) { // block-style YAML for the lab's files
  const pad = ' '.repeat(ind), q = v => typeof v !== 'string' ? String(v) : /^(true|false|null|\d+)$/.test(v) || /[:#{}[\],&*!|>'"%@`]|^\s|\s$|^$/.test(String(v)) ? JSON.stringify(String(v)) : String(v);
  const lines = [];
  for (const [k, v] of Object.entries(o)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) { if (Object.keys(v).length) lines.push(pad + k + ':', KS0_yaml(v, ind + 2)); else lines.push(pad + k + ': {}'); }
    else if (Array.isArray(v)) {
      if (!v.length) { lines.push(pad + k + ': []'); continue; }
      if (v.every(x => typeof x !== 'object')) { lines.push(pad + k + ': [' + v.map(q).join(', ') + ']'); continue; }
      lines.push(pad + k + ':');
      for (const it of v) { const body = KS0_yaml(it, ind + 4).split('\n'); lines.push(pad + '- ' + body[0].trimStart(), ...body.slice(1).map(l => l.replace(/^ {2}/, ''))); }
    } else lines.push(pad + k + ': ' + q(v));
  }
  return lines.join('\n');
}
const KS0_docs = list => list.map(o => KS0_yaml(o)).join('\n---\n');
const KS0_res = w => KS0_ALIAS[String(w).toLowerCase()] || null;
const KS0_nsScoped = r => !KS0_CLUSTER.includes(r);
const KS0_sa = u => { const m = /^system:serviceaccount:([^:]+):([^:]+)$/.exec(u); return m ? { ns: m[1], name: m[2] } : null; };
const KS0_isAdmin = u => u === 'kubernetes-admin' || u === 'system:admin';
const KS0_groups = (u, extra = []) => { const a = KS0_sa(u); return [...(a ? ['system:serviceaccounts', 'system:serviceaccounts:' + a.ns] : []), ...extra, 'system:authenticated']; };
const KS0_groupList = (u, extra) => '[' + KS0_groups(u, extra).map(g => JSON.stringify(g)).join(' ') + ']';

/* ---------- argument parser: unknown flags fail the way kubectl does ---------- */
const KS0_GLOBAL_VAL = ['n', 'namespace', 'as', 'as-group', 'kubeconfig', 'context'];
const KS0_SPEC = {
  get: { val: ['o', 'output', 'l', 'selector'], bool: ['A', 'all-namespaces', 'show-labels'], name: 'get' },
  describe: { val: [], bool: [], name: 'describe' },
  'create role': { val: ['verb', 'resource', 'resource-name', 'o', 'output'], bool: [], name: 'create role' },
  'create clusterrole': { val: ['verb', 'resource', 'resource-name', 'o', 'output'], bool: [], name: 'create clusterrole' },
  'create rolebinding': { val: ['role', 'clusterrole', 'user', 'group', 'serviceaccount'], bool: [], name: 'create rolebinding' },
  'create clusterrolebinding': { val: ['clusterrole', 'user', 'group', 'serviceaccount'], bool: [], name: 'create clusterrolebinding' },
  'create serviceaccount': { val: [], bool: [], name: 'create serviceaccount' },
  'create token': { val: ['duration', 'audience', 'bound-object-kind', 'bound-object-name', 'bound-object-uid'], bool: [], name: 'create token' },
  'create secret generic': { val: ['from-literal', 'from-file'], bool: [], name: 'create secret generic' },
  'create namespace': { val: [], bool: [], name: 'create namespace' },
  label: { val: [], bool: ['overwrite'], name: 'label' },
  apply: { val: ['f', 'filename', 'dry-run'], bool: [], name: 'apply' },
  run: { val: ['image', 'l', 'labels', 'port', 'dry-run'], bool: [], name: 'run' },
  delete: { val: [], bool: ['now'], name: 'delete' },
  exec: { val: ['c', 'container'], bool: ['i', 't', 'stdin', 'tty'], name: 'exec' },
  logs: { val: ['c', 'container', 'tail'], bool: [], name: 'logs' },
  'auth can-i': { val: ['subresource'], bool: ['list', 'q', 'quiet', 'A', 'all-namespaces'], name: 'auth can-i' },
  'auth whoami': { val: ['o', 'output'], bool: [], name: 'auth whoami' },
  'certificate approve': { val: [], bool: [], name: 'certificate approve' },
  'certificate deny': { val: [], bool: [], name: 'certificate deny' },
  'config use-context': { val: [], bool: [], name: 'config use-context' }
};
// returns { pos, f } (f[name] = list of values) or { err }
function KS0_parse(args, spec) {
  const val = new Set([...KS0_GLOBAL_VAL, ...spec.val]), bool = new Set(spec.bool), pos = [], f = {};
  const put = (k, v) => { (f[k] = f[k] || []).push(v); };
  let rest = null;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { rest = args.slice(i + 1); break; }
    let m;
    if ((m = /^--([A-Za-z][\w-]*)(?:=([\s\S]*))?$/.exec(a))) {
      const k = m[1];
      if (val.has(k)) { if (m[2] !== undefined) put(k, m[2]); else if (i + 1 < args.length) put(k, args[++i]); else return { err: `error: flag needs an argument: --${k}\nSee 'kubectl ${spec.name} --help' for usage.` }; }
      else if (bool.has(k)) put(k, m[2] === undefined ? 'true' : m[2]);
      else return { err: `error: unknown flag: --${k}\nSee 'kubectl ${spec.name} --help' for usage.` };
    } else if ((m = /^-([A-Za-z])(.*)$/.exec(a))) {
      const k = m[1];
      if (val.has(k)) { if (m[2]) put(k, m[2].replace(/^=/, '')); else if (i + 1 < args.length) put(k, args[++i]); else return { err: `error: flag needs an argument: '${k}' in -${k}\nSee 'kubectl ${spec.name} --help' for usage.` }; }
      else if (bool.has(k)) put(k, 'true');
      else return { err: `error: unknown shorthand flag: '${k}' in -${k}\nSee 'kubectl ${spec.name} --help' for usage.` };
    } else pos.push(a);
  }
  const g = k => (f[k] || []).slice(-1)[0];
  return { pos, f, rest, ns: g('n') ?? g('namespace'), as: g('as'), asGroup: f['as-group'] || [], out: g('o') ?? g('output'), has: k => k in f, g };
}

/* ---------- the world ---------- */
const KS0_CLUSTER_ADMIN = [{ g: ['*'], r: ['*'], v: ['*'] }, { nu: ['*'], v: ['*'] }];
const KS0_VIEW_RES = ['pods', 'pods/log', 'services', 'configmaps', 'endpoints', 'deployments', 'replicasets', 'daemonsets', 'statefulsets', 'jobs', 'cronjobs', 'persistentvolumeclaims', 'events'];
const KS0_BUILTIN = { 'cluster-admin': KS0_CLUSTER_ADMIN, view: [{ g: [''], r: KS0_VIEW_RES, v: ['get', 'list', 'watch'] }], edit: [{ g: [''], r: [...KS0_VIEW_RES, 'secrets', 'serviceaccounts', 'pods/exec'], v: ['get', 'list', 'watch', 'create', 'update', 'patch', 'delete'] }], admin: [{ g: [''], r: [...KS0_VIEW_RES, 'secrets', 'serviceaccounts', 'pods/exec', 'roles', 'rolebindings'], v: ['*'] }] };

// o: { users: { context: userName }, ns: [..], labels, sas: ['ns/name'], roles, rbs, pods, secrets, ... }
function KS0_new(o = {}) {
  const s = {
    exit: 0, ctx: o.ctx || 'admin', contexts: Object.assign({ admin: 'kubernetes-admin' }, o.contexts || {}),
    ns: Object.assign({ default: {}, 'kube-system': {} }, o.ns || {}), nsLabels: o.nsLabels || {},
    sas: [...new Set(['default/default', 'kube-system/default', ...Object.keys(o.ns || {}).map(n => n + '/default'), ...(o.sas || [])])],
    roles: o.roles || {}, croles: o.croles || {}, rbs: o.rbs || [], crbs: o.crbs || [],
    pods: o.pods || {}, secrets: o.secrets || {}, pols: o.pols || [], vaps: o.vaps || [], vapbs: o.vapbs || [], csrs: o.csrs || {},
    files: o.files || {}, psa: o.psa || {}, log: [], tokens: [], notes: [], stolen: [], bound: [], denied: 0, seq: 1
  };
  s.kubeuser = ctx => s.contexts[ctx || s.ctx];
  return s;
}

/* ---------- RBAC: rules of a role, can-i, escalation ---------- */
function KS0_rulesOf(s, kind, name, ns) {
  if (kind === 'ClusterRole') return s.croles[name] ? s.croles[name].rules : KS0_BUILTIN[name] || null;
  const r = s.roles[ns + '/' + name]; return r ? r.rules : null;
}
function KS0_subjectHit(sub, user, groups) {
  const a = KS0_sa(user);
  if (sub.kind === 'User') return sub.name === user;
  if (sub.kind === 'Group') return groups.includes(sub.name);
  if (sub.kind === 'ServiceAccount') return !!a && a.name === sub.name && a.ns === sub.ns;
  return false;
}
function KS0_userRules(s, user, ns, extra = []) { // every rule the user holds in this namespace (ns '' = cluster scope only)
  const groups = KS0_groups(user, extra), out = [];
  for (const b of s.crbs) if (b.subjects.some(x => KS0_subjectHit(x, user, groups))) out.push(...(KS0_rulesOf(s, 'ClusterRole', b.roleName) || []));
  if (ns) for (const b of s.rbs) if (b.ns === ns && b.subjects.some(x => KS0_subjectHit(x, user, groups))) out.push(...(KS0_rulesOf(s, b.roleKind, b.roleName, b.ns) || []));
  return out;
}
const KS0_ruleHas = (rule, verb, res, name) => (rule.v || []).some(v => v === '*' || v === verb) && (rule.r || []).some(r => r === '*' || r === res || (r.endsWith('/*') && res.startsWith(r.slice(0, -1)))) && (!rule.n || (name && rule.n.includes(name)));
function KS0_can(s, user, verb, res, ns, name, extra) {
  if (KS0_isAdmin(user)) return true;
  return KS0_userRules(s, user, KS0_nsScoped(res) ? ns : '', extra).some(r => KS0_ruleHas(r, verb, res, name));
}
function KS0_forbid(user, verb, res, ns, name, style, kind) {
  const sub = res, base = res.split('/')[0], grp = KS0_GROUP[res] ?? KS0_GROUP[base] ?? '';
  const shown = name && style !== 'wrap-noname' ? `${KS0_FQ[base] || base} "${name}"` : (KS0_FQ[base] || base);
  const scope = KS0_nsScoped(base) ? `in the namespace "${ns}"` : 'at the cluster scope';
  const msg = `${shown} is forbidden: User "${user}" cannot ${verb} resource "${sub}" in API group "${grp}" ${scope}`;
  if (style === 'secret') return `error: failed to create secret ${msg}`;
  if (style === 'wrap' || style === 'wrap-noname') return `error: failed to create ${kind}: ${msg}`;
  return `Error from server (Forbidden): ${msg}`;
}
// Does `user` already hold every rule of `rules`? Returns the uncovered ones, compacted like the API server prints them.
function KS0_uncovered(s, user, rules, ns, extra) {
  const held = KS0_userRules(s, user, ns, extra), miss = [];
  for (const r of rules) {
    if (r.nu) { const ok = held.some(h => (h.nu || []).some(x => x === '*') && (h.v.includes('*') || r.v.every(v => h.v.includes(v)))); if (!ok) miss.push({ nu: r.nu, v: r.v }); continue; }
    const byRes = {};
    for (const res of r.r) { const have = held.filter(h => !h.nu); const vs = r.v.filter(v => !have.some(h => (h.v.includes('*') || h.v.includes(v)) && (h.r.includes('*') || h.r.includes(res)) && (!h.g || h.g.includes('*') || h.g.includes((r.g || [''])[0]))) ); if (vs.length) byRes[res] = vs; }
    const groups = {}; for (const [res, vs] of Object.entries(byRes)) (groups[vs.join(' ')] = groups[vs.join(' ')] || { v: vs, r: [] }).r.push(res);
    for (const g of Object.values(groups)) miss.push({ g: r.g || [''], r: g.r, v: g.v });
  }
  return miss;
}
const KS0_q = a => '[' + a.map(x => JSON.stringify(x)).join(' ') + ']';
const KS0_ruleLine = r => r.nu ? `{NonResourceURLs:${KS0_q(r.nu)}, Verbs:${KS0_q(r.v)}}` : `{APIGroups:${KS0_q(r.g)}, Resources:${KS0_q(r.r)}, Verbs:${KS0_q(r.v)}}`;
// The escalation guard on roles and bindings. Returns an error text or null.
function KS0_guard(s, user, extra, kindRes, name, ns, rules, roleRef) {
  if (KS0_isAdmin(user)) return null;
  const head = `${KS0_FQ[kindRes]} "${name}" is forbidden: user "${user}" (groups=${KS0_groupList(user, extra)}) is attempting to grant RBAC permissions not currently held:\n`;
  if (kindRes === 'roles' || kindRes === 'clusterroles') {
    if (KS0_can(s, user, 'escalate', kindRes, ns, name, extra)) return null;
    const m = KS0_uncovered(s, user, rules, kindRes === 'roles' ? ns : '', extra); return m.length ? head + m.map(KS0_ruleLine).join('\n') : null;
  }
  // `bind` on a clusterrole is honoured when granted inside the binding's namespace (checked on a real cluster)
  if (KS0_userRules(s, user, kindRes === 'rolebindings' ? ns : '', extra).some(r => KS0_ruleHas(r, 'bind', roleRef.kind === 'Role' ? 'roles' : 'clusterroles', roleRef.name))) return null;
  const m = KS0_uncovered(s, user, rules, kindRes === 'rolebindings' ? ns : '', extra); return m.length ? head + m.map(KS0_ruleLine).join('\n') : null;
}

/* ---------- Pod Security Admission and ValidatingAdmissionPolicy ---------- */
function KS0_psaCheck(level, pod) {
  const sp = pod.spec || {}, ps = sp.securityContext || {}, cs = [...(sp.initContainers || []), ...(sp.containers || [])], out = [];
  const each = (fn) => cs.filter(fn).map(c => c.name);
  const list = (names, sing, plu) => names.length === 1 ? `container "${names[0]}" ${sing}` : `containers ${names.map(n => '"' + n + '"').join(', ')} ${plu}`;
  const restricted = level === 'restricted';
  if (!restricted) { // non-default capabilities (baseline wording); restricted merges this into "unrestricted capabilities"
    const bad = cs.flatMap(c => ((c.securityContext || {}).capabilities || {}).add || []).filter(x => !KS0_BASE_CAPS.includes(x));
    if (bad.length) { const c = cs.find(c => (((c.securityContext || {}).capabilities || {}).add || []).some(x => !KS0_BASE_CAPS.includes(x))); out.push(`non-default capabilities (container "${c.name}" must not include ${[...new Set(bad)].map(x => '"' + x + '"').join(', ')} in securityContext.capabilities.add)`); }
  }
  const hn = ['hostNetwork', 'hostPID', 'hostIPC'].filter(k => sp[k]); if (hn.length) out.push(`host namespaces (${hn.map(k => k + '=true').join(', ')})`);
  if (!restricted) { const v = (sp.volumes || []).filter(x => x.hostPath); if (v.length) out.push(`hostPath volumes (volume ${v.map(x => '"' + x.name + '"').join(', ')})`); }
  const hp = cs.find(c => (c.ports || []).some(p => p.hostPort)); if (hp) out.push(`hostPort (container "${hp.name}" uses hostPort ${hp.ports.find(p => p.hostPort).hostPort})`);
  const pv = each(c => (c.securityContext || {}).privileged); if (pv.length) out.push(`privileged (${list(pv, 'must not set securityContext.privileged=true', 'must not set securityContext.privileged=true')})`);
  if (restricted) {
    const ape = each(c => (c.securityContext || {}).allowPrivilegeEscalation !== false); if (ape.length) out.push(`allowPrivilegeEscalation != false (${list(ape, 'must set securityContext.allowPrivilegeEscalation=false', 'must set securityContext.allowPrivilegeEscalation=false')})`);
    const nodrop = each(c => !(((c.securityContext || {}).capabilities || {}).drop || []).includes('ALL')), badadd = cs.filter(c => (((c.securityContext || {}).capabilities || {}).add || []).some(x => x !== 'NET_BIND_SERVICE'));
    if (nodrop.length || badadd.length) out.push(`unrestricted capabilities (${[nodrop.length ? list(nodrop, 'must set securityContext.capabilities.drop=["ALL"]', 'must set securityContext.capabilities.drop=["ALL"]') : '', ...badadd.map(c => `container "${c.name}" must not include ${(c.securityContext.capabilities.add).filter(x => x !== 'NET_BIND_SERVICE').map(x => '"' + x + '"').join(', ')} in securityContext.capabilities.add`)].filter(Boolean).join('; ')})`);
    const vol = (sp.volumes || []).filter(x => x.hostPath); if (vol.length) out.push(`restricted volume types (${vol.map(x => `volume "${x.name}" uses restricted volume type "hostPath"`).join(', ')})`);
    const nr = cs.filter(c => (c.securityContext || {}).runAsNonRoot !== true && !((c.securityContext || {}).runAsNonRoot === undefined && ps.runAsNonRoot === true)).map(c => c.name);
    if (nr.length) out.push(`runAsNonRoot != true (${ps.runAsNonRoot === undefined ? 'pod or ' : ''}${list(nr, 'must set securityContext.runAsNonRoot=true', 'must set securityContext.runAsNonRoot=true')})`);
    const ru = cs.filter(c => (c.securityContext || {}).runAsUser === 0).map(c => c.name);
    if (ps.runAsUser === 0 || ru.length) out.push(`runAsUser=0 (${ps.runAsUser === 0 && ru.length ? 'pod and ' : ps.runAsUser === 0 ? 'pod ' : ''}${ru.length ? list(ru, 'must not set runAsUser=0', 'must not set runAsUser=0') : ''})`.replace('pod must', 'pod must').replace(/\(pod $/, '(pod'));
    const sc = cs.filter(c => { const t = ((c.securityContext || {}).seccompProfile || (ps.seccompProfile) || {}).type; return !(t === 'RuntimeDefault' || t === 'Localhost'); }).map(c => c.name);
    if (sc.length) out.push(`seccompProfile (${ps.seccompProfile === undefined ? 'pod or ' : ''}${list(sc, 'must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost"', 'must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost"')})`);
  }
  return out;
}
const KS0_PSA_LEVELS = ['privileged', 'baseline', 'restricted'];
// the admission chain for a new Pod: PSA enforce/warn, then ValidatingAdmissionPolicy. Returns { err, warn[] }
function KS0_admit(s, pod, verb, fname) {
  const ns = pod.metadata.namespace, labels = s.nsLabels[ns] || {}, warn = [];
  const enf = labels['pod-security.kubernetes.io/enforce'], wrn = labels['pod-security.kubernetes.io/warn'];
  const ver = l => 'latest';
  if (wrn && wrn !== 'privileged') { const v = KS0_psaCheck(wrn, pod); if (v.length) warn.push(`Warning: would violate PodSecurity "${wrn}:${ver()}": ${v.join(', ')}`); }
  if (enf && enf !== 'privileged') {
    const v = KS0_psaCheck(enf, pod);
    if (v.length) return { warn, err: (fname ? `Error from server (Forbidden): error when creating "${fname}": ` : 'Error from server (Forbidden): ') + `pods "${pod.metadata.name}" is forbidden: violates PodSecurity "${enf}:${ver()}": ${v.join(', ')}` };
  }
  for (const b of s.vapbs) {
    const p = s.vaps.find(x => x.metadata.name === b.spec.policyName); if (!p) continue;
    const sel = ((b.spec.matchResources || {}).namespaceSelector || {}).matchLabels || {};
    if (!Object.entries(sel).every(([k, v]) => labels[k] === v) && Object.keys(sel).length) continue;
    const bad = p.spec.validations.some(x => !KS0_CEL(x.expression, pod));
    if (!bad) continue;
    const msg = p.spec.validations.find(x => !KS0_CEL(x.expression, pod));
    const text = msg.messageExpression ? KS0_msgExpr(msg.messageExpression, pod) : msg.message;
    if ((b.spec.validationActions || []).includes('Deny')) return { warn, err: `The pods "${pod.metadata.name}" is invalid: : ValidatingAdmissionPolicy '${p.metadata.name}' with binding '${b.metadata.name}' denied request: ${text}` };
    if ((b.spec.validationActions || []).includes('Warn')) warn.push(`Warning: Validation failed for ValidatingAdmissionPolicy '${p.metadata.name}' with binding '${b.metadata.name}': ${text}`);
  }
  return { warn };
}
// The lab does not ship a CEL engine; it knows the expressions its own policy files use.
function KS0_CEL(expr, pod) {
  const cs = (pod.spec || {}).containers || [], lab = pod.metadata.labels || {};
  if (expr === KS0_EXPR_TAG) return cs.every(c => !c.image.endsWith(':latest') && c.image.includes(':'));
  if (expr === KS0_EXPR_TEAM) return 'team' in lab;
  if (expr === KS0_EXPR_SA) return (pod.spec.serviceAccountName || 'default') === 'default' || (pod.metadata.labels || {}).approved === 'true';
  return true;
}
const KS0_EXPR_TAG = "object.spec.containers.all(c, !c.image.endsWith(':latest') && c.image.contains(':'))";
const KS0_EXPR_TEAM = "has(object.metadata.labels) && 'team' in object.metadata.labels";
const KS0_EXPR_SA = "object.spec.serviceAccountName == 'default' || object.metadata.labels.approved == 'true'";
const KS0_msgExpr = (e, pod) => e.includes('needs a team label') || e === "'pod ' + object.metadata.name + ' needs a team label'" ? `pod ${pod.metadata.name} needs a team label` : e;

/* ---------- the lab's files (what `cat` shows and `kubectl apply -f` reads) ---------- */
const KS0_FILE_OBJS = {
  'web.yaml': [{ apiVersion: 'v1', kind: 'Pod', metadata: { name: 'web' }, spec: { containers: [{ name: 'web', image: 'nginx:1.27' }] } }],
  'debug.yaml': [{ apiVersion: 'v1', kind: 'Pod', metadata: { name: 'debug' }, spec: { hostNetwork: true, containers: [{ name: 'debug', image: 'busybox:1.37', command: ['sleep', '3600'], securityContext: { privileged: true } }] } }],
  'web-hardened.yaml': [{ apiVersion: 'v1', kind: 'Pod', metadata: { name: 'web' }, spec: { securityContext: { runAsNonRoot: true, runAsUser: 10001, seccompProfile: { type: 'RuntimeDefault' } }, containers: [{ name: 'web', image: 'busybox:1.37', command: ['sleep', '3600'], securityContext: { allowPrivilegeEscalation: false, readOnlyRootFilesystem: true, capabilities: { drop: ['ALL'] } } }] } }],
  'multi.yaml': [{ apiVersion: 'v1', kind: 'Pod', metadata: { name: 'multi' }, spec: { hostPID: true, securityContext: { runAsUser: 0 }, volumes: [{ name: 'host', hostPath: { path: '/etc' } }], containers: [{ name: 'app', image: 'busybox:1.37', ports: [{ containerPort: 80, hostPort: 80 }], securityContext: { runAsUser: 0, allowPrivilegeEscalation: true, capabilities: { add: ['SYS_ADMIN', 'NET_BIND_SERVICE'] } } }] } }],
  'no-latest.yaml': [
    { apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicy', metadata: { name: 'no-latest-tag' }, spec: { failurePolicy: 'Fail', matchConstraints: { resourceRules: [{ apiGroups: [''], apiVersions: ['v1'], operations: ['CREATE', 'UPDATE'], resources: ['pods'] }] }, validations: [{ expression: KS0_EXPR_TAG, message: 'every container image must use an explicit tag, not :latest', reason: 'Invalid' }] } },
    { apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicyBinding', metadata: { name: 'no-latest-tag-binding' }, spec: { policyName: 'no-latest-tag', validationActions: ['Deny'], matchResources: { namespaceSelector: { matchLabels: { policy: 'tags' } } } } }],
  'no-latest-policy-only.yaml': [
    { apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicy', metadata: { name: 'no-latest-tag' }, spec: { failurePolicy: 'Fail', matchConstraints: { resourceRules: [{ apiGroups: [''], apiVersions: ['v1'], operations: ['CREATE', 'UPDATE'], resources: ['pods'] }] }, validations: [{ expression: KS0_EXPR_TAG, message: 'every container image must use an explicit tag, not :latest', reason: 'Invalid' }] } }],
  'require-team.yaml': [
    { apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicy', metadata: { name: 'require-team' }, spec: { failurePolicy: 'Fail', matchConstraints: { resourceRules: [{ apiGroups: [''], apiVersions: ['v1'], operations: ['CREATE'], resources: ['pods'] }] }, validations: [{ expression: KS0_EXPR_TEAM, messageExpression: "'pod ' + object.metadata.name + ' needs a team label'", reason: 'Invalid' }] } },
    { apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicyBinding', metadata: { name: 'require-team-binding' }, spec: { policyName: 'require-team', validationActions: ['Warn', 'Audit'], matchResources: { namespaceSelector: { matchLabels: { policy: 'team' } } } } }],
  'require-team-deny.yaml': [
    { apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicy', metadata: { name: 'require-team' }, spec: { failurePolicy: 'Fail', matchConstraints: { resourceRules: [{ apiGroups: [''], apiVersions: ['v1'], operations: ['CREATE'], resources: ['pods'] }] }, validations: [{ expression: KS0_EXPR_TEAM, messageExpression: "'pod ' + object.metadata.name + ' needs a team label'", reason: 'Invalid' }] } },
    { apiVersion: 'admissionregistration.k8s.io/v1', kind: 'ValidatingAdmissionPolicyBinding', metadata: { name: 'require-team-binding' }, spec: { policyName: 'require-team', validationActions: ['Deny'], matchResources: { namespaceSelector: { matchLabels: { policy: 'team' } } } } }],
  'steal.yaml': [{ apiVersion: 'v1', kind: 'Pod', metadata: { name: 'steal', namespace: 'lab' }, spec: { serviceAccountName: 'admin-sa', restartPolicy: 'Never', containers: [{ name: 'c', image: 'busybox:1.37', command: ['sh', '-c', 'head -c 20 /var/run/secrets/kubernetes.io/serviceaccount/token; echo'] }] } }],
  'jane-csr.yaml': [{ apiVersion: 'certificates.k8s.io/v1', kind: 'CertificateSigningRequest', metadata: { name: 'jane' }, spec: { request: 'LS0tLS1CRUdJTiBDRVJUSUZJQ0FURSBSRVFVRVNULS0tLS0K...', signerName: 'kubernetes.io/kube-apiserver-client', expirationSeconds: 86400, usages: ['client auth'] } }],
  'default-deny.yaml': [{ apiVersion: 'networking.k8s.io/v1', kind: 'NetworkPolicy', metadata: { name: 'default-deny-all', namespace: 'shop' }, spec: { podSelector: {}, policyTypes: ['Ingress', 'Egress'] } }],
  'allow-dns.yaml': [{ apiVersion: 'networking.k8s.io/v1', kind: 'NetworkPolicy', metadata: { name: 'allow-dns-egress', namespace: 'shop' }, spec: { podSelector: {}, policyTypes: ['Egress'], egress: [{ to: [{ namespaceSelector: { matchLabels: { 'kubernetes.io/metadata.name': 'kube-system' } }, podSelector: { matchLabels: { 'k8s-app': 'kube-dns' } } }], ports: [{ protocol: 'UDP', port: 53 }, { protocol: 'TCP', port: 53 }] }] } }],
  'client-egress.yaml': [{ apiVersion: 'networking.k8s.io/v1', kind: 'NetworkPolicy', metadata: { name: 'client-to-api', namespace: 'shop' }, spec: { podSelector: { matchLabels: { app: 'client' } }, policyTypes: ['Egress'], egress: [{ to: [{ podSelector: { matchLabels: { app: 'api' } } }], ports: [{ protocol: 'TCP', port: 80 }] }] } }],
  'api-ingress.yaml': [{ apiVersion: 'networking.k8s.io/v1', kind: 'NetworkPolicy', metadata: { name: 'api-from-client', namespace: 'shop' }, spec: { podSelector: { matchLabels: { app: 'api' } }, policyTypes: ['Ingress'], ingress: [{ from: [{ podSelector: { matchLabels: { app: 'client' } } }], ports: [{ protocol: 'TCP', port: 80 }] }] } }],
  'api-ingress-or.yaml': [{ apiVersion: 'networking.k8s.io/v1', kind: 'NetworkPolicy', metadata: { name: 'api-from-client', namespace: 'shop' }, spec: { podSelector: { matchLabels: { app: 'api' } }, policyTypes: ['Ingress'], ingress: [{ from: [{ namespaceSelector: { matchLabels: { team: 'partner' } } }, { podSelector: { matchLabels: { app: 'client' } } }] }] } }],
  'api-ingress-and.yaml': [{ apiVersion: 'networking.k8s.io/v1', kind: 'NetworkPolicy', metadata: { name: 'api-from-client', namespace: 'shop' }, spec: { podSelector: { matchLabels: { app: 'api' } }, policyTypes: ['Ingress'], ingress: [{ from: [{ namespaceSelector: { matchLabels: { team: 'partner' } }, podSelector: { matchLabels: { app: 'client' } } }] }] } }]
};
const KS0_fileText = name => KS0_FILE_OBJS[name] ? (name === 'jane-csr.yaml' ? '# request is the base64 of jane.csr:  base64 < jane.csr | tr -d \'\\n\'\n' : '') + KS0_docs(KS0_FILE_OBJS[name]) : null;

/* ---------- NetworkPolicy: can pod A reach pod B? ---------- */
const KS0_sel = (sel, labels) => !sel || Object.entries(sel.matchLabels || {}).every(([k, v]) => labels[k] === v);
function KS0_peerHit(s, pol, peer, other) { // `other` = the pod on the far side { ns, labels }
  const nsl = s.nsLabels[other.ns] || {};
  if (peer.ipBlock) return false;
  if (peer.namespaceSelector !== undefined && !KS0_sel(peer.namespaceSelector, Object.assign({ 'kubernetes.io/metadata.name': other.ns }, nsl))) return false;
  if (peer.namespaceSelector === undefined && other.ns !== pol.metadata.namespace) return false; // podSelector alone: the policy's own namespace
  if (peer.podSelector !== undefined && !KS0_sel(peer.podSelector, other.labels)) return false;
  return true;
}
function KS0_allowed(s, dir, me, other, port, proto = 'TCP') { // dir 'ingress' | 'egress': is traffic allowed for pod `me` talking to `other`?
  const sel = s.pols.filter(p => p.metadata.namespace === me.ns && KS0_sel(p.spec.podSelector, me.labels) && ((p.spec.policyTypes || ['Ingress', ...(p.spec.egress ? ['Egress'] : [])]).includes(dir === 'ingress' ? 'Ingress' : 'Egress')));
  if (!sel.length) return true;
  return sel.some(p => (p.spec[dir] || []).some(rule => {
    const peers = rule[dir === 'ingress' ? 'from' : 'to'];
    const peerOk = !peers || peers.some(x => KS0_peerHit(s, p, x, other));
    const portOk = !rule.ports || rule.ports.some(x => (x.protocol || 'TCP') === proto && (x.port === undefined || x.port === port));
    return peerOk && portOk;
  }));
}
function KS0_podInfo(s, key) { const p = s.pods[key]; return p ? { ns: p.metadata.namespace, labels: p.metadata.labels || {}, key } : null; }
function KS0_dnsPod(s) { return { ns: 'kube-system', labels: { 'k8s-app': 'kube-dns' } }; }
// wget from pod `from` to http://host[:port]: returns { ok, err }
function KS0_wget(s, from, host) {
  const me = KS0_podInfo(s, from), m = /^(?:https?:\/\/)?([^/:]+)(?::(\d+))?/.exec(host); if (!m) return { err: `wget: bad address '${host}'` };
  const name = m[1], port = Number(m[2] || 80), parts = name.split('.');
  let svcNs = parts.length === 1 ? me.ns : parts[1], svc = parts[0];
  if (parts.length > 1 && !(parts[1] && s.pods[`${parts[1]}/${svc}`])) { /* service name = pod name in this lab */ }
  const target = s.pods[`${svcNs}/${svc}`];
  if (!KS0_allowed(s, 'egress', me, KS0_dnsPod(s), 53, 'UDP') || !target) return { err: `wget: bad address '${name}'` };
  const t = KS0_podInfo(s, `${svcNs}/${svc}`);
  if (!KS0_allowed(s, 'egress', me, t, port) || !KS0_allowed(s, 'ingress', t, me, port)) return { err: 'wget: download timed out' };
  return { ok: true };
}

const KS0_NGINX = '<!DOCTYPE html>\n<html>\n<head>\n<title>Welcome to nginx!</title>\n<style>\nhtml { color-scheme: light dark; }\nbody { width: 35em; margin: 0 auto;\nfont-family: Tahoma, Verdana, Arial, sans-serif; }\n</style>\n</head>\n<body>\n<h1>Welcome to nginx!</h1>\n<p>If you see this page, the nginx web server is successfully installed and\nworking. Further configuration is required.</p>\n\n<p>For online documentation and support please refer to\n<a href="http://nginx.org/">nginx.org</a>.<br/>\nCommercial support is available at\n<a href="http://nginx.com/">nginx.com</a>.</p>\n\n<p><em>Thank you for using nginx.</em></p>\n</body>\n</html>';

/* ---------- the dispatcher ---------- */
const KS0_byName = (list, key) => [...list].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
function KS0_ns(s, p) { return p.ns ?? s.defaultNs ?? 'default'; }
function KS0_effective(s, p) { // who is the request made as? { user, extra, deny }
  const ctxUser = s.kubeuser(), user = p.as || ctxUser, extra = p.as ? p.asGroup : [];
  if (p.as && !KS0_isAdmin(ctxUser)) {
    const kind = KS0_sa(p.as) ? 'serviceaccounts' : 'users';
    if (!KS0_can(s, ctxUser, 'impersonate', kind, '', p.as)) return { user, extra, noImp: ctxUser };
  }
  return { user, extra };
}
function KS0_run(s, line, io) {
  s.exit = 0; line = line.trim();
  let b64 = false; const piped = /\s*\|\s*base64\s+(-d|--decode)\s*$/.exec(line);
  if (piped) { b64 = true; line = line.slice(0, piped.index); }
  else if (/\|/.test(line)) return KS0_fail(s, '(this lab runs one command, or one command piped into `base64 -d`)');
  const r = KS0_kubectl(s, KS0_argv(line), io);
  if (b64 && !r.err) { const d = KS0_dec(String(r.out).trim()); if (d === null) { s.exit = 1; return { err: 'base64: invalid input' }; } s.b64ok = true; return { out: d }; }
  return r;
}
const KS0_fail = (s, msg, code = 1) => { s.exit = code; return { err: msg }; };
const KS0_ok = (s, out) => { s.exit = 0; return { out }; };
function KS0_kubectl(s, a, io) {
  if (a[0] !== 'kubectl') return KS0_fail(s, `zsh: command not found: ${a[0]}`, 127);
  a = a.slice(1);
  const verb = a[0];
  if (!verb) return KS0_ok(s, 'kubectl controls the Kubernetes cluster manager.\n\n Find more information at: https://kubernetes.io/docs/reference/kubectl/');
  const sub = a[1];
  const two = `${verb} ${sub}`, three = `${verb} ${sub} ${a[2]}`;
  if (KS0_SPEC[three]) return KS0_dispatch(s, three, a.slice(3), io);
  if (KS0_SPEC[two]) return KS0_dispatch(s, two, a.slice(2), io);
  if (KS0_SPEC[verb]) return KS0_dispatch(s, verb, a.slice(1), io);
  if (verb === 'create' || verb === 'auth' || verb === 'certificate' || verb === 'config') {
    if (verb === 'create') return KS0_fail(s, sub ? `error: Unexpected args: [${sub}]\nSee 'kubectl create -h' for help and examples` : 'error: must specify one of -f and -k\n\nSee \'kubectl create -h\' for help and examples');
    return KS0_fail(s, `error: unknown command "${sub || ''}"\nSee 'kubectl ${verb} -h' for help and examples`);
  }
  return KS0_fail(s, `error: unknown command "${verb}" for "kubectl"\n\nRun 'kubectl --help' for usage.`);
}
const KS0_USAGE = {
  'create role': 'error: exactly one NAME is required, got 0\nSee \'kubectl create role -h\' for help and examples',
  'create clusterrole': 'error: exactly one NAME is required, got 0\nSee \'kubectl create clusterrole -h\' for help and examples',
  'create rolebinding': 'error: exactly one NAME is required, got 0\nSee \'kubectl create rolebinding -h\' for help and examples',
  'create clusterrolebinding': 'error: exactly one NAME is required, got 0\nSee \'kubectl create clusterrolebinding -h\' for help and examples',
  'create serviceaccount': 'error: exactly one NAME is required, got 0\nSee \'kubectl create serviceaccount -h\' for help and examples',
  'create token': 'error: exactly one NAME is required, got 0\nSee \'kubectl create token -h\' for help and examples',
  'create secret generic': 'error: exactly one NAME is required, got 0\nSee \'kubectl create secret generic -h\' for help and examples',
  'create namespace': 'error: exactly one NAME is required, got 0\nSee \'kubectl create namespace -h\' for help and examples'
};
function KS0_dispatch(s, cmd, args, io) {
  const p = KS0_parse(args, KS0_SPEC[cmd]); if (p.err) return KS0_fail(s, p.err);
  if (KS0_USAGE[cmd] && p.pos.length !== 1) return KS0_fail(s, p.pos.length ? `error: exactly one NAME is required, got ${p.pos.length}\nSee 'kubectl ${cmd} -h' for help and examples` : KS0_USAGE[cmd]);
  const e = KS0_effective(s, p); const ns = KS0_ns(s, p);
  const H = KS0_HANDLERS[cmd]; return H(s, p, e, ns, io);
}
const KS0_may = (s, e, verb, res, ns, name) => !e.noImp && KS0_can(s, e.user, verb, res, ns, name, e.extra);
// 1.37 "constrained impersonation" wording: the caller may not act as that identity for this verb and resource. Older servers say: cannot impersonate resource "users" ... at the cluster scope
const KS0_deny = (s, e, verb, res, ns, name, style, kind) => { s.denied++; return KS0_fail(s, e.noImp ? KS0_forbid(e.noImp, `impersonate-on:${KS0_sa(e.user) ? 'serviceaccount' : 'user-info'}:${verb}`, res, ns, name, style, kind) : KS0_forbid(e.user, verb, res, ns, name, style, kind)); };
const KS0_exists = (s, key, ns) => (key === 'ns' ? ns in s.ns : false);

const KS0_HANDLERS = {
  'auth whoami'(s, p, e) {
    if (e.noImp) return KS0_fail(s, 'error: the selfsubjectreviews API is not enabled in the cluster or you do not have permission to call it');
    if (p.as) return KS0_ok(s, KS0_table([['ATTRIBUTE', 'VALUE'], ['Username', p.as], ...(KS0_sa(p.as) ? [['Groups', KS0_groupList(p.as, p.asGroup)]] : [['Groups', '[' + [...p.asGroup, 'system:authenticated'].join(' ') + ']']])]));
    const u = e.user;
    if (KS0_isAdmin(u)) return KS0_ok(s, KS0_table([['ATTRIBUTE', 'VALUE'], ['Username', u], ['Groups', '[kubeadm:cluster-admins system:authenticated]'], ['Extra: authentication.kubernetes.io/credential-id', '[X509SHA256=bbaf5e11aeb5fd035c236fbb8f9564e72a9ec35415eb1e07516918a7f637e8dc]']]));
    const a = KS0_sa(u); const g = (s.ugroups || {})[u] || [];
    return KS0_ok(s, KS0_table([['ATTRIBUTE', 'VALUE'], ['Username', u], ...(a ? [['UID', '0adb6b74-e20e-4a4b-af38-6d0a2bffb879']] : []), ['Groups', a ? KS0_groupList(u) : '[' + [...g, 'system:authenticated'].join(' ') + ']'], ['Extra: authentication.kubernetes.io/credential-id', a ? '[JTI=2298e7a3-8760-4c5d-bdd9-b4f195556df9]' : '[X509SHA256=4f70082ca18d14751dece249a183458c3cf449471b84cb48e09dc8951e5cb806]']]));
  },
  'auth can-i'(s, p, e, ns) {
    if (e.noImp) { s.denied++; return KS0_fail(s, `Error from server (Forbidden): selfsubjectaccessreviews.authorization.k8s.io is forbidden: User "${e.noImp}" cannot impersonate-on:${KS0_sa(e.user) ? 'serviceaccount' : 'user-info'}:create resource "selfsubjectaccessreviews" in API group "authorization.k8s.io" at the cluster scope`); }
    if (p.has('list')) {
      const rules = KS0_userRules(s, e.user, ns, e.extra).filter(r => !r.nu);
      const rows = [['Resources', 'Non-Resource URLs', 'Resource Names', 'Verbs']];
      for (const r of KS0_isAdmin(e.user) ? [{ r: ['*.*'], v: ['*'] }] : rules) rows.push([r.r.join(',') , '[]', r.n ? '[' + r.n.join(' ') + ']' : '[]', '[' + r.v.join(' ') + ']']);
      if (KS0_isAdmin(e.user)) rows.push(['', '[*]', '[]', '[*]']);
      for (const x of ['selfsubjectreviews.authentication.k8s.io', 'selfsubjectaccessreviews.authorization.k8s.io', 'selfsubjectrulesreviews.authorization.k8s.io']) rows.push([x, '[]', '[]', '[create]']);
      rows.push(['clustertrustbundles.certificates.k8s.io', '[]', '[]', '[get list watch]']);
      for (const u of ['/.well-known/openid-configuration/', '/.well-known/openid-configuration', '/api/*', '/api', '/apis/*', '/apis', '/healthz', '/healthz', '/livez', '/livez', '/openapi/*', '/openapi', '/openid/v1/jwks/', '/openid/v1/jwks', '/readyz', '/readyz', '/version/', '/version/', '/version', '/version']) rows.push(['', `[${u}]`, '[]', '[get]']);
      return KS0_ok(s, KS0_table(rows));
    }
    if (p.pos.length < 2) return KS0_fail(s, 'error: you must specify two arguments: verb resource or verb resource/resourceName.\nSee \'kubectl auth can-i -h\' for help and examples.');
    const [v, w, nm] = [p.pos[0], p.pos[1].split('/')[0], p.pos[1].split('/')[1] || p.pos[2]];
    const res = w === '*' ? '*' : KS0_res(w) || w, warn = (res !== '*' && !KS0_nsScoped(res) && true) ? "Warning: resource '" + res + "' is not namespace scoped\n\n" : '';
    const yes = res === '*' ? (v === '*' ? KS0_isAdmin(e.user) || KS0_userRules(s, e.user, ns, e.extra).some(r => r.r && r.r.includes('*') && r.v.includes('*')) : KS0_may(s, e, v, '*', ns, nm, e.extra)) : KS0_may(s, e, v, res, ns, nm, e.extra);
    s.exit = yes ? 0 : 1; (s.canLog = s.canLog || []).push({ as: e.user, verb: v, res, ns, yes });
    return { out: p.has('q') || p.has('quiet') ? '' : warn + (yes ? 'yes' : 'no') };
  },
  'config use-context'(s, p) {
    const n = p.pos[0]; if (!n) return KS0_fail(s, 'error: use-context <context_name>... is required'); // not verified against real kubectl; unreachable in the lab
    if (!(n in s.contexts)) return KS0_fail(s, `error: no context exists with the name: "${n}"`);
    s.ctx = n; return KS0_ok(s, `Switched to context "${n}".`);
  },
  'create serviceaccount'(s, p, e, ns) {
    if (!(ns in s.ns)) return KS0_fail(s, `error: failed to create serviceaccount: namespaces "${ns}" not found`);
    if (!KS0_may(s, e, 'create', 'serviceaccounts', ns)) return KS0_deny(s, e, 'create', 'serviceaccounts', ns, '', 'wrap-noname', 'serviceaccount');
    const k = ns + '/' + p.pos[0]; if (s.sas.includes(k)) return KS0_fail(s, `error: failed to create serviceaccount: serviceaccounts "${p.pos[0]}" already exists`);
    s.sas.push(k); return KS0_ok(s, `serviceaccount/${p.pos[0]} created`);
  },
  'create namespace'(s, p, e) {
    if (!KS0_may(s, e, 'create', 'namespaces', '')) return KS0_deny(s, e, 'create', 'namespaces', '', '', 'wrap-noname', 'namespace');
    if (p.pos[0] in s.ns) return KS0_fail(s, `error: failed to create namespace: namespaces "${p.pos[0]}" already exists`);
    s.ns[p.pos[0]] = {}; s.sas.push(p.pos[0] + '/default'); s.nsLabels[p.pos[0]] = { 'kubernetes.io/metadata.name': p.pos[0] }; return KS0_ok(s, `namespace/${p.pos[0]} created`);
  },
  'create token'(s, p, e, ns) {
    const n = p.pos[0];
    if (!KS0_may(s, e, 'create', 'serviceaccounts/token', ns, n)) { const d = KS0_deny(s, e, 'create', 'serviceaccounts/token', ns, n, 'wrap', 'token'); d.err = d.err.replace('serviceaccounts/token" is forbidden', 'serviceaccounts" is forbidden'); return d; }
    if (!s.sas.includes(ns + '/' + n)) return KS0_fail(s, `error: failed to create token: serviceaccounts "${n}" not found`);
    let secs = 3600;
    if (p.g('duration')) {
      const m = /^(\d+)(s|m|h)$/.exec(p.g('duration'));
      if (!m) return KS0_fail(s, `error: invalid argument "${p.g('duration')}" for "--duration" flag: time: ${/^\d+$/.test(p.g('duration')) ? 'missing unit in duration' : 'invalid duration'} "${p.g('duration')}"`.replace(/time: (missing unit in duration|invalid duration) "([^"]*)"/, (x, a, b) => `time: ${a} ${JSON.stringify(b)}`));
      secs = Number(m[1]) * { s: 1, m: 60, h: 3600 }[m[2]];
      if (secs < 600) { s.shortTok = true; } if (secs < 600) return KS0_fail(s, `error: failed to create token: TokenRequest.authentication.k8s.io "" is invalid: spec.expirationSeconds: Invalid value: ${secs}: may not specify a duration less than 10 minutes`);
    }
    const kind = p.g('bound-object-kind'), bname = p.g('bound-object-name');
    if (kind) {
      if (!['Pod', 'Secret', 'Node'].includes(kind)) return KS0_fail(s, `error: failed to create token: unsupported bound object kind: ${kind}`); // not verified; the lab never types it
      if (kind === 'Pod') { const pod = s.pods[ns + '/' + bname]; if (!pod) return KS0_fail(s, `error: failed to create token: pods "${bname}" not found`); if ((pod.spec.serviceAccountName || 'default') !== n) return KS0_fail(s, `error: failed to create token: cannot bind token for serviceaccount "${n}" to pod running with different serviceaccount name.`); }
    }
    const aud = p.g('audience') || 'https://kubernetes.default.svc.cluster.local';
    s.tokens.push({ sa: ns + '/' + n, aud, secs, bound: kind ? kind + '/' + bname : '' }); s.lastToken = s.tokens[s.tokens.length - 1];
    const hdr = KS0_enc('{"alg":"RS256","kid":"ks-lab"}').replace(/=+$/, ''), body = KS0_enc(JSON.stringify({ aud: [aud], exp: 1797840023 + secs - 3600, iss: 'https://kubernetes.default.svc.cluster.local', sub: `system:serviceaccount:${ns}:${n}` })).replace(/=+$/, '');
    return KS0_ok(s, `${hdr}.${body}.PqL3vXk0b2n1…(signature)`);
  },
  'create role'(s, p, e, ns) { return KS0_createRole(s, p, e, ns, 'Role'); },
  'create clusterrole'(s, p, e, ns) { return KS0_createRole(s, p, e, ns, 'ClusterRole'); },
  'create rolebinding'(s, p, e, ns) { return KS0_createBinding(s, p, e, ns, 'RoleBinding'); },
  'create clusterrolebinding'(s, p, e, ns) { return KS0_createBinding(s, p, e, ns, 'ClusterRoleBinding'); },
  'create secret generic'(s, p, e, ns) {
    if (!KS0_may(s, e, 'create', 'secrets', ns)) return KS0_deny(s, e, 'create', 'secrets', ns, '', 'secret');
    const k = ns + '/' + p.pos[0]; if (s.secrets[k]) return KS0_fail(s, `error: failed to create secret secrets "${p.pos[0]}" already exists`);
    const data = {}; for (const kv of p.f['from-literal'] || []) { const i = kv.indexOf('='); if (i < 1) return KS0_fail(s, `error: failed to create secret invalid literal source ${kv}, expected key=value`); data[kv.slice(0, i)] = kv.slice(i + 1); }
    s.secrets[k] = { data, type: 'Opaque', age: '0s' }; return KS0_ok(s, `secret/${p.pos[0]} created`);
  },
  label(s, p, e) {
    const [kind, name, ...kv] = p.pos; const r = KS0_res(kind || '');
    if (r !== 'namespaces') return KS0_fail(s, 'error: this lab labels namespaces only (kubectl label ns <name> key=value)');
    if (!name || !kv.length) return KS0_fail(s, 'error: at least one label update is required');
    if (!(name in s.ns)) return KS0_fail(s, `Error from server (NotFound): namespaces "${name}" not found`);
    if (!KS0_may(s, e, 'get', 'namespaces', name)) return KS0_deny(s, e, 'get', 'namespaces', name, name);
    const L = s.nsLabels[name] = s.nsLabels[name] || { 'kubernetes.io/metadata.name': name }; let changed = false, removed = false;
    for (const x of kv) {
      if (/^[^=]+-$/.test(x)) { const k = x.slice(0, -1); if (k in L) { delete L[k]; removed = true; } else return KS0_fail(s, `label "${k}" not found.`); continue; }
      const i = x.indexOf('='); if (i < 1) return KS0_fail(s, `error: unknown label spec: ${x}`);
      const k = x.slice(0, i), v = x.slice(i + 1);
      if (k in L && L[k] !== v && !p.has('overwrite')) return KS0_fail(s, `error: '${k}' already has a value (${L[k]}), and --overwrite is false`);
      const m = /^pod-security\.kubernetes\.io\/(enforce|audit|warn)$/.exec(k), mv = /^pod-security\.kubernetes\.io\/(enforce|audit|warn)-version$/.exec(k);
      if (m && !KS0_PSA_LEVELS.includes(v)) return KS0_fail(s, `The Namespace "${name}" is invalid: metadata.labels[${k}]: Invalid value: "${v}": must be one of privileged, baseline, restricted`);
      if (mv && !(v === 'latest' || /^v1\.\d+$/.test(v))) return KS0_fail(s, `The Namespace "${name}" is invalid: metadata.labels[${k}]: Invalid value: "${v}": must be "latest" or "v1.x"`);
      if (L[k] !== v) { L[k] = v; changed = true; }
    }
    let out = '';
    const lvl = L['pod-security.kubernetes.io/enforce'];
    if (changed && lvl && lvl !== 'privileged') {
      const bad = Object.entries(s.pods).filter(([k, pod]) => pod.metadata.namespace === name && KS0_psaCheck(lvl, pod).length);
      if (bad.length) { const first = bad[0][1], why = [...new Set(bad.flatMap(([, pod]) => KS0_psaCheck(lvl, pod).map(x => x.replace(/ \(.*$/, ''))))];
        out += `Warning: existing pods in namespace "${name}" violate the new PodSecurity enforce level "${lvl}:latest"\nWarning: ${first.metadata.name}${bad.length > 1 ? ` (and ${bad.length - 1} other pod${bad.length > 2 ? 's' : ''})` : ''}: ${why.join(', ')}\n`; }
    }
    s.psaLabelled = (s.psaLabelled || 0) + (changed ? 1 : 0);
    return KS0_ok(s, out + `namespace/${name} ${removed && !changed ? 'unlabeled' : changed ? 'labeled' : 'not labeled'}`);
  },
  run(s, p, e, ns) {
    const name = p.pos[0]; if (!p.g('image')) return KS0_fail(s, 'error: required flag(s) "image" not set');
    if (!name) return KS0_fail(s, 'error: NAME is required for run');
    const lab = {}; for (const kv of ((p.g('l') ?? p.g('labels')) || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); lab[k] = v || ''; }
    const img = p.g('image'); if (/@sha256:(?![0-9a-f]{64}$)/.test(img)) return KS0_fail(s, `error: Invalid image name "${img}": invalid reference format`);
    return KS0_createPod(s, e, ns, { apiVersion: 'v1', kind: 'Pod', metadata: { name, namespace: ns, labels: Object.keys(lab).length ? lab : { run: name } }, spec: { containers: [{ name, image: img, ...(p.rest && p.rest.length ? { command: p.rest } : {}) }] } }, p.g('dry-run') === 'server', '');
  },
  apply(s, p, e, ns) {
    const f = p.g('f') ?? p.g('filename'); if (!f) return KS0_fail(s, 'error: must specify one of -f and -k');
    if (!KS0_FILE_OBJS[f]) return KS0_fail(s, `error: the path "${f}" does not exist`);
    const dry = p.g('dry-run') === 'server', out = [];
    for (const o of KS0_FILE_OBJS[f]) {
      if (o.metadata.namespace && p.ns && o.metadata.namespace !== p.ns) return KS0_fail(s, `error: the namespace from the provided object does not match the namespace "${p.ns}". You must pass '--namespace=${o.metadata.namespace}' to perform this operation.`);
      const r = KS0_applyObj(s, e, ns, JSON.parse(JSON.stringify(o)), dry, f); if (r.err) { if (out.length) return KS0_fail(s, out.join('\n') + '\n' + r.err); return KS0_fail(s, r.err); } out.push(r.out);
    }
    return KS0_ok(s, out.join('\n'));
  },
  delete(s, p, e, ns) {
    const r = KS0_res(p.pos[0] || ''); const name = p.pos[1];
    if (!r || !name) return KS0_fail(s, 'error: you must provide one or more resources by argument or filename (.json|.yaml|.yml|stdin)');
    if (!KS0_may(s, e, 'delete', r, ns, name)) return KS0_deny(s, e, 'delete', r, ns, name, 'srv');
    const kn = KS0_KIND[r] || r;
    const nsq = KS0_nsScoped(r) ? ` from ${ns} namespace` : '';
    const nf = () => KS0_fail(s, `Error from server (NotFound): ${KS0_FQ[r] || r} "${name}" not found`);
    if (r === 'pods') { const k = ns + '/' + name; if (!s.pods[k]) return nf(); delete s.pods[k]; return KS0_ok(s, `pod "${name}" deleted${nsq}`); }
    if (r === 'roles') { const k = ns + '/' + name; if (!s.roles[k]) return nf(); delete s.roles[k]; return KS0_ok(s, `${KS0_FQ[r].replace(/s\./, '.')} "${name}" deleted${nsq}`); }
    if (r === 'rolebindings') { const i = s.rbs.findIndex(b => b.ns === ns && b.name === name); if (i < 0) return nf(); s.rbs.splice(i, 1); return KS0_ok(s, `rolebinding.rbac.authorization.k8s.io "${name}" deleted${nsq}`); }
    if (r === 'clusterrolebindings') { const i = s.crbs.findIndex(b => b.name === name); if (i < 0) return nf(); s.crbs.splice(i, 1); return KS0_ok(s, `clusterrolebinding.rbac.authorization.k8s.io "${name}" deleted`); }
    if (r === 'networkpolicies') { const i = s.pols.findIndex(x => x.metadata.namespace === ns && x.metadata.name === name); if (i < 0) return nf(); s.pols.splice(i, 1); return KS0_ok(s, `networkpolicy.networking.k8s.io "${name}" deleted${nsq}`); }
    if (r === 'validatingadmissionpolicybindings') { const i = s.vapbs.findIndex(x => x.metadata.name === name); if (i < 0) return nf(); s.vapbs.splice(i, 1); return KS0_ok(s, `validatingadmissionpolicybinding.admissionregistration.k8s.io "${name}" deleted`); }
    if (r === 'validatingadmissionpolicies') { const i = s.vaps.findIndex(x => x.metadata.name === name); if (i < 0) return nf(); s.vaps.splice(i, 1); return KS0_ok(s, `validatingadmissionpolicy.admissionregistration.k8s.io "${name}" deleted`); }
    if (r === 'secrets') { const k = ns + '/' + name; if (!s.secrets[k]) return nf(); delete s.secrets[k]; return KS0_ok(s, `secret "${name}" deleted${nsq}`); }
    return KS0_fail(s, `error: this lab does not delete ${kn}`);
  },
  exec(s, p, e, ns) {
    const name = p.pos[0]; const k = ns + '/' + name, pod = s.pods[k];
    if (!KS0_may(s, e, 'create', 'pods/exec', ns, name)) return KS0_deny(s, e, 'create', 'pods/exec', ns, name, 'srv');
    if (!pod) return KS0_fail(s, `Error from server (NotFound): pods "${name}" not found`);
    const cmd = p.rest || []; if (!cmd.length) return KS0_fail(s, 'error: you must specify at least one command for the container');
    if (cmd[0] === 'wget') { const host = cmd.filter(x => !x.startsWith('-')).slice(1).find(x => /^(https?:\/\/)?[a-z]/i.test(x) && !/^\d+$/.test(x)); const r = KS0_wget(s, k, host || ''); (s.wgetLog = s.wgetLog || []).push({ from: k, host, ok: !!r.ok, err: r.err || '' }); if (r.ok) { return KS0_ok(s, cmd.includes('--spider') || cmd.some(x => /^-\w*q/.test(x) && !/O/.test(x)) ? '' : KS0_NGINX); } s.exit = 1; return { err: r.err + '\ncommand terminated with exit code 1' }; }
    if (cmd[0] === 'id') return KS0_ok(s, ((pod.spec.securityContext || {}).runAsUser || (pod.spec.containers[0].securityContext || {}).runAsUser) ? `uid=${(pod.spec.securityContext || {}).runAsUser || pod.spec.containers[0].securityContext.runAsUser} gid=0(root) groups=0(root)` : 'uid=0(root) gid=0(root) groups=0(root),10(wheel)');
    return KS0_fail(s, `error: Internal error occurred: error executing command in container: failed to exec in container: OCI runtime exec failed: exec failed: unable to start container process: exec: "${cmd[0]}": executable file not found in $PATH`);
  },
  logs(s, p, e, ns) {
    const name = p.pos[0], pod = s.pods[ns + '/' + name];
    if (!KS0_may(s, e, 'get', 'pods/log', ns, name)) return KS0_deny(s, e, 'get', 'pods/log', ns, name, 'srv');
    if (!pod) return KS0_fail(s, `error: error from server (NotFound): pods "${name}" not found in namespace "${ns}"`);
    const sa = pod.spec.serviceAccountName || 'default';
    if (/serviceaccount\/token/.test((pod.spec.containers[0].command || []).join(' '))) { s.stolen.push(ns + '/' + sa); return KS0_ok(s, 'eyJhbGciOiJSUzI1NiIs'); }
    return KS0_ok(s, '');
  },
  'certificate approve'(s, p, e) { return KS0_csr(s, p, e, 'approve'); },
  'certificate deny'(s, p, e) { return KS0_csr(s, p, e, 'deny'); },
  describe(s, p, e, ns) {
    const r = KS0_res(p.pos[0] || ''), name = p.pos[1];
    if (!r) return KS0_fail(s, `error: the server doesn't have a resource type "${p.pos[0] || ''}"`);
    if (!KS0_may(s, e, 'get', r, ns, name)) return KS0_deny(s, e, 'get', r, ns, name, 'srv');
    if (r === 'roles' || r === 'clusterroles') {
      const R = r === 'roles' ? s.roles[ns + '/' + name] : s.croles[name]; if (!R) return KS0_fail(s, `Error from server (NotFound): ${KS0_FQ[r]} "${name}" not found`);
      const rows = [['Resources', 'Non-Resource URLs', 'Resource Names', 'Verbs'], ['---------', '-----------------', '--------------', '-----']];
      for (const x of R.rules) rows.push([x.r.join(', '), '[]', x.n ? '[' + x.n.join(' ') + ']' : '[]', '[' + x.v.join(' ') + ']']);
      return KS0_ok(s, `Name:         ${name}\nLabels:       <none>\nAnnotations:  <none>\nPolicyRule:\n` + KS0_table(rows, 2).split('\n').map(l => '  ' + l).join('\n'));
    }
    if (r === 'rolebindings' || r === 'clusterrolebindings') {
      const B = r === 'rolebindings' ? s.rbs.find(b => b.ns === ns && b.name === name) : s.crbs.find(b => b.name === name); if (!B) return KS0_fail(s, `Error from server (NotFound): ${KS0_FQ[r]} "${name}" not found`);
      const rows = [['Kind', 'Name', 'Namespace'], ['----', '----', '---------'], ...B.subjects.map(x => [x.kind, x.name, x.ns || ''])].map(x => x.map(String));
      return KS0_ok(s, `Name:         ${name}\nLabels:       <none>\nAnnotations:  <none>\nRole:\n  Kind:  ${B.roleKind}\n  Name:  ${B.roleName}\nSubjects:\n` + KS0_table(rows, 2).split('\n').map(l => '  ' + l.trimEnd()).join('\n'));
    }
    if (r === 'networkpolicies') return KS0_describePol(s, ns, name);
    if (r === 'secrets') { const S = s.secrets[ns + '/' + name]; if (!S) return KS0_fail(s, `Error from server (NotFound): secrets "${name}" not found`); const rows = Object.entries(S.data).map(([k, v]) => [k + ':', `${v.length} bytes`]); return KS0_ok(s, `Name:         ${name}\nNamespace:    ${ns}\nLabels:       <none>\nAnnotations:  <none>\n\nType:  ${S.type}\n\nData\n====\n` + KS0_table(rows, 2)); }
    return KS0_fail(s, `error: this lab describes roles, bindings, secrets and network policies`);
  },
  get(s, p, e, ns) { return KS0_get(s, p, e, ns); }
};

function KS0_csr(s, p, e, act) {
  const n = p.pos[0]; if (!n) return KS0_fail(s, 'error: must specify one or more CSRs');
  if (!KS0_may(s, e, 'update', 'certificatesigningrequests/approval', '', n)) return KS0_deny(s, e, 'update', 'certificatesigningrequests', '', n, 'srv');
  const c = s.csrs[n]; if (!c) return KS0_fail(s, `Error from server (NotFound): certificatesigningrequests.certificates.k8s.io "${n}" not found`);
  c.cond = act === 'approve' ? 'Approved,Issued' : 'Denied'; c.done = act; if (act === 'approve') { s.ugroups = Object.assign(s.ugroups || {}, { [c.user]: c.groups }); }
  return KS0_ok(s, `certificatesigningrequest.certificates.k8s.io/${n} ${act === 'approve' ? 'approved' : 'denied'}`);
}
function KS0_createRole(s, p, e, ns, kind) {
  const name = p.pos[0], res = kind === 'Role' ? 'roles' : 'clusterroles', verbs = (p.f.verb || []).flatMap(x => x.split(',')).filter(Boolean), rs = (p.f.resource || []).flatMap(x => x.split(',')).filter(Boolean), names = (p.f['resource-name'] || []).flatMap(x => x.split(',')).filter(Boolean);
  if (!verbs.length) return KS0_fail(s, 'error: at least one verb must be specified');
  if (!rs.length) return KS0_fail(s, 'error: at least one resource must be specified');
  const warn = verbs.filter(v => !KS0_VERBS.includes(v)).map(v => `Warning: '${v}' is not a standard resource verb\n`).join('');
  const rules = []; for (const x of rs) { const base = x.split('.')[0].split('/')[0], r = x === '*' ? '*' : KS0_res(base); if (x !== '*' && !r) return KS0_fail(s, `the server doesn't have a resource type "${base}"`); const full = x === '*' ? '*' : r + (x.includes('/') ? '/' + x.split('/')[1] : ''); rules.push({ g: [x === '*' ? '' : KS0_GROUP[full] ?? KS0_GROUP[r] ?? ''], r: [full], v: verbs, ...(names.length ? { n: names } : {}) }); }
  const merged = []; for (const r of rules) { const m = merged.find(x => x.g[0] === r.g[0]); if (m) m.r.push(...r.r); else merged.push({ ...r, r: [...r.r] }); }
  const key = kind === 'Role' ? ns + '/' + name : name, store = kind === 'Role' ? s.roles : s.croles;
  if (kind === 'Role' && !(ns in s.ns)) return KS0_fail(s, `Error from server (NotFound): namespaces "${ns}" not found`);
  if (!KS0_may(s, e, 'create', res, ns, name)) return KS0_deny(s, e, 'create', res, ns, name && '', 'srv');
  if (store[key]) return KS0_fail(s, `Error from server (AlreadyExists): ${KS0_FQ[res]} "${name}" already exists`);
  const g = KS0_guard(s, e.user, e.extra, res, name, ns, merged); if (g) { s.denied++; s.escalateDenied = (s.escalateDenied || 0) + 1; return KS0_fail(s, 'Error from server (Forbidden): ' + g); }
  store[key] = { rules: merged, age: '0s' };
  return KS0_ok(s, warn + `${KS0_KIND[res]}/${name} created`);
}
function KS0_createBinding(s, p, e, ns, kind) {
  const name = p.pos[0], cluster = kind === 'ClusterRoleBinding', res = cluster ? 'clusterrolebindings' : 'rolebindings', role = p.g('role'), crole = p.g('clusterrole');
  if (cluster ? !crole : (!!role === !!crole)) return KS0_fail(s, cluster ? 'error: required flag(s) "clusterrole" not set' : 'error: exactly one of clusterrole or role must be specified');
  const subjects = [];
  for (const u of p.f.user || []) subjects.push({ kind: 'User', name: u });
  for (const g of p.f.group || []) subjects.push({ kind: 'Group', name: g });
  for (const x of p.f.serviceaccount || []) { const m = /^([^:]+):([^:]+)$/.exec(x); if (!m) return KS0_fail(s, 'error: serviceaccount must be <namespace>:<name>'); subjects.push({ kind: 'ServiceAccount', name: m[2], ns: m[1] }); }
  const rk = role ? 'Role' : 'ClusterRole', rn = role || crole;
  if (!KS0_may(s, e, 'create', res, ns, name)) return KS0_deny(s, e, 'create', res, ns, name, 'wrap-noname', kind.toLowerCase());
  const rules = KS0_rulesOf(s, rk, rn, ns) || []; // a binding to a role that does not exist is accepted (it just grants nothing yet)
  const list = cluster ? s.crbs : s.rbs;
  if (list.some(b => b.name === name && (cluster || b.ns === ns))) return KS0_fail(s, `error: failed to create ${kind.toLowerCase()}: ${KS0_FQ[res]} "${name}" already exists`);
  if (!KS0_isAdmin(e.user) && KS0_BUILTIN[rn] && rn !== 'cluster-admin' && !KS0_may(s, e, 'bind', rk === 'Role' ? 'roles' : 'clusterroles', ns, rn, e.extra)) { s.denied++; return KS0_fail(s, `error: failed to create ${kind.toLowerCase()}: (this lab models escalation checks for cluster-admin and custom roles only; use one of those)`); }
  const g = KS0_guard(s, e.user, e.extra, res, name, ns, rules, { kind: rk, name: rn }); if (g) { s.denied++; s.escalateDenied = (s.escalateDenied || 0) + 1; return KS0_fail(s, `error: failed to create ${kind.toLowerCase()}: ` + g); }
  list.push({ name, ns: cluster ? '' : ns, roleKind: rk, roleName: rn, subjects, age: '0s' }); s.bound.push({ role: rn, subjects });
  return KS0_ok(s, `${KS0_KIND[res]}/${name} created`);
}
function KS0_createPod(s, e, ns, pod, dry, fname) {
  if (!(ns in s.ns)) return KS0_fail(s, `Error from server (NotFound): namespaces "${ns}" not found`);
  if (!KS0_may(s, e, 'create', 'pods', ns)) return KS0_deny(s, e, 'create', 'pods', ns, '', 'srv');
  const k = ns + '/' + pod.metadata.name;
  if (s.pods[k]) { if (fname && JSON.stringify(s.pods[k].spec) === JSON.stringify(pod.spec)) return KS0_ok(s, `pod/${pod.metadata.name} unchanged${dry ? ' (server dry run)' : ''}`); return KS0_fail(s, fname ? `The Pod "${pod.metadata.name}" is invalid: spec: Forbidden: pod updates may not change fields other than \`spec.containers[*].image\`,\`spec.initContainers[*].image\`,\`spec.activeDeadlineSeconds\`,\`spec.tolerations\` (only additions to existing tolerations),\`spec.terminationGracePeriodSeconds\` (allow it to be set to 1 if it was previously negative)\n(real kubectl now prints a long diff of the rejected change; the lab leaves it out)` : `Error from server (AlreadyExists): pods "${pod.metadata.name}" already exists`); }
  pod.metadata.namespace = ns;
  const a = KS0_admit(s, pod, 'create', fname), warn = a.warn.length ? a.warn.join('\n') + '\n' : '';
  if (a.err) { s.denied++; s.admitDenied = (s.admitDenied || 0) + 1; return KS0_fail(s, warn + a.err); }
  if (!dry) { pod.age = '0s'; s.pods[k] = pod; s.created = (s.created || 0) + 1; }
  s.exit = 0; return { out: warn + `pod/${pod.metadata.name} created${dry ? ' (server dry run)' : ''}` };
}
function KS0_applyObj(s, e, ns, o, dry, fname) {
  const k = o.kind, m = o.metadata, nsx = m.namespace || ns;
  if (k === 'Pod') { if (!m.namespace) m.namespace = ns; if (!s.ns[m.namespace]) return { err: `Error from server (NotFound): error when creating "${fname}": namespaces "${m.namespace}" not found` }; return KS0_createPod(s, e, m.namespace, o, dry, fname); }
  const dryTag = dry ? ' (server dry run)' : '';
  if (k === 'ValidatingAdmissionPolicy' || k === 'ValidatingAdmissionPolicyBinding') {
    const res = k === 'ValidatingAdmissionPolicy' ? 'validatingadmissionpolicies' : 'validatingadmissionpolicybindings', list = k === 'ValidatingAdmissionPolicy' ? s.vaps : s.vapbs;
    if (!KS0_may(s, e, 'create', res, '')) return { err: KS0_forbid(e.user, 'create', res, '', '', 'srv') };
    const i = list.findIndex(x => x.metadata.name === m.name), same = i >= 0 && k === 'ValidatingAdmissionPolicyBinding' && JSON.stringify(list[i]) === JSON.stringify(o); // the API server always reports a policy as configured on re-apply (checked on a real cluster)
    if (!dry) { if (i >= 0) list[i] = o; else list.push(o); s.vapApplied = (s.vapApplied || 0) + 1; }
    return { out: `${KS0_KIND[res]}/${m.name} ${i < 0 ? 'created' : same ? 'unchanged' : 'configured'}${dryTag}` };
  }
  if (k === 'NetworkPolicy') {
    if (!KS0_may(s, e, 'create', 'networkpolicies', nsx)) return { err: KS0_forbid(e.user, 'create', 'networkpolicies', nsx, '', 'srv') };
    if (!(nsx in s.ns)) return { err: `Error from server (NotFound): error when creating "${fname}": namespaces "${nsx}" not found` };
    m.namespace = nsx; const i = s.pols.findIndex(x => x.metadata.name === m.name && x.metadata.namespace === nsx), same = i >= 0 && JSON.stringify({ ...s.pols[i], age: 0 }) === JSON.stringify({ ...o, age: 0 });
    if (!dry) { o.age = '0s'; if (i >= 0) s.pols[i] = o; else s.pols.push(o); s.polApplied = (s.polApplied || 0) + 1; }
    return { out: `networkpolicy.networking.k8s.io/${m.name} ${i < 0 ? 'created' : same ? 'unchanged' : 'configured'}${dryTag}` };
  }
  if (k === 'CertificateSigningRequest') {
    if (s.csrs[m.name]) return { err: `Error from server (AlreadyExists): error when creating "${fname}": certificatesigningrequests.certificates.k8s.io "${m.name}" already exists` };
    if (!dry) s.csrs[m.name] = { cond: 'Pending', user: m.name, groups: ['dev-team'], signer: o.spec.signerName, dur: '24h', age: '0s' };
    return { out: `certificatesigningrequest.certificates.k8s.io/${m.name} created${dryTag}` };
  }
  return { err: `error: the lab does not apply a ${k}` };
}
function KS0_get(s, p, e, ns) {
  const w = p.pos[0]; if (!w) return KS0_fail(s, 'You must specify the type of resource to get. Use "kubectl api-resources" for a complete list of supported resources.\n\nerror: Required resource not specified.');
  const r = KS0_res(w.split(',')[0]); if (!r) return KS0_fail(s, `error: the server doesn't have a resource type "${w}"`);
  const all = p.has('A') || p.has('all-namespaces'), name = p.pos[1], out = p.out;
  if (!KS0_may(s, e, name ? 'get' : 'list', r, all ? '' : ns, name)) { const d = KS0_deny(s, e, name ? 'get' : 'list', r, all && KS0_nsScoped(r) ? '' : ns, name, 'srv'); d.err = d.err.replace(/in the namespace ""/, 'at the cluster scope'); return d; }
  const types = w.split(',').map(KS0_res);
  if (types.length > 1) { const parts = types.map(t => KS0_get(s, { ...p, pos: [t] }, e, ns)); if (parts.some(x => x.err)) return parts.find(x => x.err); return KS0_ok(s, parts.map((x, i) => x.out).join('\n\n')); }
  const nsOk = x => all || x === ns, none = () => KS0_ok(s, `No resources found${KS0_nsScoped(r) && !all ? ' in ' + ns + ' namespace' : ''}.`);
  const nf = () => KS0_fail(s, `Error from server (NotFound): ${KS0_FQ[r] || r} "${name}" not found`);
  const byName = list => name ? list.filter(x => x[0] === name) : list;
  if (r === 'namespaces') {
    const names = Object.keys(s.ns).sort(); if (name && !names.includes(name)) return nf();
    if (out === 'name') return KS0_ok(s, byName(names.map(n => [n])).map(x => 'namespace/' + x[0]).join('\n'));
    const rows = [['NAME', 'STATUS', 'AGE', ...(p.has('show-labels') ? ['LABELS'] : [])], ...byName(names.map(n => [n])).map(([n]) => [n, 'Active', s.ns[n].age || '12d', ...(p.has('show-labels') ? [Object.entries(s.nsLabels[n] || { 'kubernetes.io/metadata.name': n }).map(([k, v]) => `${k}=${v}`).sort().join(',')] : [])])];
    return KS0_ok(s, KS0_table(rows));
  }
  if (r === 'pods') {
    let L = KS0_byName(Object.entries(s.pods).filter(([, x]) => nsOk(x.metadata.namespace)), e => e[1].metadata.namespace + '/' + e[1].metadata.name); if (name) L = L.filter(([, x]) => x.metadata.name === name); if (name && !L.length) return nf();
    if (!L.length) return none();
    if (out === 'name') return KS0_ok(s, L.map(([, x]) => 'pod/' + x.metadata.name).join('\n'));
    if (out && out.startsWith('jsonpath=')) return KS0_jsonpath(s, L[0][1], out.slice(9));
    return KS0_ok(s, KS0_table([['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE'], ...L.map(([, x]) => [...(all ? [x.metadata.namespace] : []), x.metadata.name, '1/1', 'Running', '0', x.age || '12s'])].map((row, i) => i === 0 && all ? ['NAMESPACE', ...row] : row)));
  }
  if (r === 'serviceaccounts') {
    const L = KS0_byName(s.sas.filter(k => nsOk(k.split('/')[0])), k => k).map(k => k.split('/')); if (!L.length) return none();
    return KS0_ok(s, KS0_table([['NAME', 'AGE'], ...L.map(([, n]) => [n, '12d'])]));
  }
  if (r === 'secrets') {
    const L = KS0_byName(Object.entries(s.secrets).filter(([k]) => nsOk(k.split('/')[0])), e => e[0]); const hit = name ? L.filter(([k]) => k.split('/')[1] === name) : L;
    if (name && !hit.length) return nf(); if (!hit.length) return none();
    if (out === 'yaml' || (out && out.startsWith('jsonpath='))) {
      const S = hit[0][1], d = Object.fromEntries(Object.entries(S.data).map(([k, v]) => [k, KS0_enc(v)]));
      if (out.startsWith('jsonpath=')) { const m = /^jsonpath=\{\.data\.([\w.-]+)\}$/.exec(out.replace(/^jsonpath=/, 'jsonpath=')); if (!m) return KS0_fail(s, 'error: this lab reads one key: -o jsonpath=\'{.data.<key>}\''); s.secretRead = true; return d[m[1]] === undefined ? KS0_ok(s, '') : KS0_ok(s, d[m[1]]); }
      s.secretRead = true;
      return KS0_ok(s, KS0_yaml({ apiVersion: 'v1', data: d, kind: 'Secret', metadata: { creationTimestamp: '2026-12-21T07:02:52Z', name: hit[0][0].split('/')[1], namespace: hit[0][0].split('/')[0], resourceVersion: '1042', uid: '674c5ada-bffd-44f3-b0b2-79b71c1e195e' }, type: S.type }));
    }
    return KS0_ok(s, KS0_table([['NAME', 'TYPE', 'DATA', 'AGE'], ...hit.map(([k, S]) => [...(all ? [k.split('/')[0]] : []), k.split('/')[1], S.type, Object.keys(S.data).length, S.age || '12d'])].map((row, i) => i === 0 && all ? ['NAMESPACE', ...row] : row)));
  }
  if (r === 'roles' || r === 'rolebindings') {
    const L = r === 'roles' ? Object.entries(s.roles).map(([k, v]) => [k.split('/')[1], k.split('/')[0], v]) : s.rbs.map(b => [b.name, b.ns, b]); const L2 = KS0_byName(L.filter(x => nsOk(x[1])), x => x[1] + '/' + x[0]); const hit = name ? L2.filter(x => x[0] === name) : L2;
    if (name && !hit.length) return nf(); if (!hit.length) return none();
    if (out === 'name') return KS0_ok(s, hit.map(x => KS0_KIND[r] + '/' + x[0]).join('\n'));
    if (r === 'roles') return KS0_ok(s, KS0_table([['NAME', 'CREATED AT'], ...hit.map(x => [x[0], '2026-12-21T06:59:53Z'])]));
    return KS0_ok(s, KS0_table([['NAME', 'ROLE', 'AGE'], ...hit.map(([n, , b]) => [n, `${b.roleKind}/${b.roleName}`, b.age || '12d'])]));
  }
  if (r === 'clusterroles' || r === 'clusterrolebindings') {
    const L = KS0_byName(r === 'clusterroles' ? Object.keys(s.croles).map(n => [n, '2026-12-21T06:59:53Z']) : s.crbs.map(b => [b.name, `${b.roleKind}/${b.roleName}`, b.age || '12d']), x => x[0]); const hit = name ? L.filter(x => x[0] === name) : L;
    if (name && !hit.length) return nf(); if (!hit.length) return none();
    return KS0_ok(s, KS0_table([r === 'clusterroles' ? ['NAME', 'CREATED AT'] : ['NAME', 'ROLE', 'AGE'], ...hit]));
  }
  if (r === 'certificatesigningrequests') {
    const L = KS0_byName(Object.entries(s.csrs).filter(([n]) => !name || n === name), e => e[0]); if (name && !L.length) return nf(); if (!L.length) return none();
    return KS0_ok(s, KS0_table([['NAME', 'AGE', 'SIGNERNAME', 'REQUESTOR', 'REQUESTEDDURATION', 'CONDITION'], ...L.map(([n, c]) => [n, c.age, c.signer, 'kubernetes-admin', c.dur, c.cond])]));
  }
  if (r === 'networkpolicies') {
    const L = KS0_byName(s.pols.filter(x => nsOk(x.metadata.namespace) && (!name || x.metadata.name === name)), x => x.metadata.namespace + '/' + x.metadata.name); if (name && !L.length) return nf(); if (!L.length) return none();
    return KS0_ok(s, KS0_table([['NAME', 'POD-SELECTOR', 'AGE'], ...L.map(x => [x.metadata.name, Object.entries(x.spec.podSelector.matchLabels || {}).map(([k, v]) => `${k}=${v}`).join(',') || '<none>', x.age || '12d'])]));
  }
  if (r === 'validatingadmissionpolicies') { const L = KS0_byName(s.vaps.filter(x => !name || x.metadata.name === name), x => x.metadata.name); if (name && !L.length) return nf(); if (!L.length) return none(); return KS0_ok(s, KS0_table([['NAME', 'VALIDATIONS', 'PARAMKIND', 'AGE'], ...L.map(x => [x.metadata.name, x.spec.validations.length, '<unset>', '0s'])])); }
  if (r === 'validatingadmissionpolicybindings') { const L = KS0_byName(s.vapbs.filter(x => !name || x.metadata.name === name), x => x.metadata.name); if (name && !L.length) return nf(); if (!L.length) return none(); return KS0_ok(s, KS0_table([['NAME', 'POLICYNAME', 'PARAMREF', 'AGE'], ...L.map(x => [x.metadata.name, x.spec.policyName, '<unset>', '0s'])])); }
  return KS0_fail(s, `error: this lab does not list ${r}`);
}
function KS0_jsonpath(s, pod, path) {
  const m = /^\{\.status\.containerStatuses\[0\]\.imageID\}$/.exec(path); if (m) return KS0_ok(s, 'docker.io/library/' + pod.spec.containers[0].image.replace(/:.*/, '') + '@sha256:6784fb0834aa7dbbe12e3d7471e69c290df3e6ba810dc38b34ae33d3c1c05f7d');
  if (/^\{\.spec\.containers\[0\]\.image\}$/.test(path)) return KS0_ok(s, pod.spec.containers[0].image);
  if (/^\{\.metadata\.name\}$/.test(path)) return KS0_ok(s, pod.metadata.name);
  return KS0_fail(s, `error: this lab supports -o jsonpath for .metadata.name, .spec.containers[0].image and .status.containerStatuses[0].imageID`);
}
function KS0_describePol(s, ns, name) {
  const P = s.pols.find(x => x.metadata.namespace === ns && x.metadata.name === name); if (!P) return KS0_fail(s, `Error from server (NotFound): networkpolicies.networking.k8s.io "${name}" not found`);
  const sel = x => x === undefined ? null : (Object.entries(x.matchLabels || {}).map(([k, v]) => `${k}=${v}`).join(',') || '<none>');
  const types = P.spec.policyTypes || ['Ingress', ...(P.spec.egress ? ['Egress'] : [])];
  const sect = (dir, label, key) => {
    if (!types.includes(dir)) return `  Not affecting ${label === 'ingress' ? 'ingress' : 'egress'} traffic`;
    const rules = P.spec[label] || []; if (!rules.length) return `  Allowing ${label} traffic:\n    <none> (Selected pods are isolated for ${label} connectivity)`;
    return `  Allowing ${label} traffic:\n` + rules.map(rule => `    To Port: ${(rule.ports || []).map(x => `${x.port}/${x.protocol || 'TCP'}`).join(', ') || '<any> (traffic allowed to all ports)'}\n` + (rule[key] || []).map(x => `    ${key === 'from' ? 'From' : 'To'}:\n` + [x.namespaceSelector !== undefined ? `      NamespaceSelector: ${sel(x.namespaceSelector)}` : '', x.podSelector !== undefined ? `      PodSelector: ${sel(x.podSelector)}` : ''].filter(Boolean).join('\n')).join('\n')).join('\n    ----------\n');
  };
  return KS0_ok(s, `Name:         ${name}\nNamespace:    ${ns}\nCreated on:   2026-12-21 13:00:59 +0600 +06\nLabels:       <none>\nAnnotations:  <none>\nSpec:\n  PodSelector:     ${(sel(P.spec.podSelector) === '<none>') ? '<none> (Allowing the specific traffic to all pods in this namespace)' : sel(P.spec.podSelector)}\n${sect('Ingress', 'ingress', 'from')}\n${sect('Egress', 'egress', 'to')}\n  Policy Types: ${types.join(', ')}`);
}

/* ---------- terminal glue shared by every lesson ---------- */
const KS0_cat = (s, name) => { const t = KS0_fileText(name); if (t === null) { s.exit = 1; return { err: `cat: ${name}: No such file or directory` }; } s.catted = (s.catted || []).concat(name); s.exit = 0; return { out: t }; };
// the command list every kubectl lab shares; `extra` adds lesson-specific commands in front
function KS0_cmds(extra = []) {
  const one = (re, help, desc) => ({ re, help, desc, run: (m, s, io) => KS0_run(s, m.input, io) });
  return [
    ...extra,
    { re: /^cat\s+(\S+)$/, help: 'cat <file>', desc: 'show a lab file', run: (m, s) => KS0_cat(s, m[1]) },
    { re: /^ls$/, help: 'ls', desc: 'list the lab files', run: (m, s) => KS0_ok(s, Object.keys(KS0_FILE_OBJS).filter(f => (s.lsFiles || Object.keys(KS0_FILE_OBJS)).includes(f)).join('  ')) },
    { re: /^echo\s+\$\?$/, help: 'echo $?', desc: 'exit code of the last command', run: (m, s) => ({ out: String(s.exit || 0) }) },
    one(/^kubectl\s+auth\s+can-i\b/, 'kubectl auth can-i <verb> <resource>', 'may I (or --as someone) do this?'),
    one(/^kubectl\s+auth\s+whoami\b/, 'kubectl auth whoami', 'who does the API server think I am?'),
    one(/^kubectl\s+create\b/, 'kubectl create role|rolebinding|serviceaccount|token|secret …', 'create an object'),
    one(/^kubectl\s+(apply|run|delete|exec|logs|label|get|describe|certificate|config)\b/, 'kubectl get|describe|apply|run|delete|exec|logs|label …', 'the everyday kubectl verbs'),
    one(/^kubectl\b/, 'kubectl <command>', 'run kubectl')
  ];
}
