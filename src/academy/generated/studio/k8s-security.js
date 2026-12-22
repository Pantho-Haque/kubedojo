/* eslint-disable */
// Generated from content/academy/k8s-security/ (glossary.js, kssim.js, m1.js, m2.js, m3.js, m4.js, commands.js, course.js) by scripts/build-academy.mjs. Do not edit.
// Shared glossary for every Kubernetes security lesson file. Link terms in text with [[term]] or [[term|shown text]].
// Facts checked against Kubernetes v1.38 (released December 2026; the labs ran on kubectl 1.36 and an API server 1.37 on kind), cosign v3.1.7 and Falco 0.45, December 2026.
const GLOSSARY = {
  '4Cs': 'The layers of cloud-native security, from the outside in: **Cloud** (or data centre), **Cluster**, **Container** and **Code**. A weak outer layer weakens every layer inside it.',
  'blast radius': 'How far one failure spreads. If a pod is hacked, the blast radius is everything its identity, network and node let the attacker reach. Security controls exist to shrink it.',
  'authentication': 'Working out **who** is calling the API server, from a client certificate, an OIDC token or a ServiceAccount token. Kubernetes has no User objects: the name is read out of the proof.',
  'client certificate': 'An X.509 certificate signed by the cluster CA. The API server reads the common name (CN) as the user name and each organisation (O) as a group. It cannot be revoked, so it works until it expires.',
  'CA': 'Certificate authority. The cluster CA signs the API server\'s certificate and every client certificate it accepts. Whoever holds its key can mint any identity.',
  'OIDC': 'OpenID Connect. A standard login protocol. The API server can trust ID tokens from your identity provider (Google, Okta, Entra ID) and read the user and groups from them, so people need no certificates.',
  'JWT': 'JSON Web Token: three base64 parts (header, claims, signature) joined by dots. A ServiceAccount token is a JWT whose claims name the account, audience and expiry.',
  'ServiceAccount': 'The identity of a pod. It lives in a namespace, and its token is `system:serviceaccount:<namespace>:<name>`. RBAC decides what it may do.',
  'bound token': 'A ServiceAccount token tied to an object, usually the pod it is mounted in. It carries the pod\'s name and UID, an audience and an expiry, and stops working when the pod is gone.',
  'TokenRequest': 'The API (`serviceaccounts/<name>/token`) that issues short-lived, audience-scoped ServiceAccount tokens. `kubectl create token` and the kubelet\'s projected volumes both call it.',
  'RBAC': 'Role-based access control. It answers "may this identity do this verb on this resource here?" from Roles and bindings. It is additive: there are no deny rules.',
  'Role': 'A set of RBAC rules (verbs on resources) inside **one namespace**. It grants nothing until a RoleBinding attaches it to someone.',
  'ClusterRole': 'Like a Role, but not tied to a namespace. It can cover cluster-scoped resources such as nodes, and built-in ones (`view`, `edit`, `admin`, `cluster-admin`) are reused per namespace.',
  'RoleBinding': 'Attaches a Role (or a ClusterRole) to subjects inside one namespace. Even with a ClusterRole, the permissions apply only in the binding\'s namespace.',
  'ClusterRoleBinding': 'Attaches a ClusterRole to subjects across the whole cluster. It is the broadest grant RBAC has.',
  'subject': 'Who an RBAC binding grants to: a User, a Group or a ServiceAccount.',
  'escalate': 'An RBAC verb on roles and clusterroles. Holding it lets you create or update a role with permissions you do not have yourself, which turns off the API server\'s escalation guard.',
  'bind': 'An RBAC verb on roles and clusterroles. Holding it for a role lets you create bindings to it even if you do not hold its permissions.',
  'impersonate': 'An RBAC verb on users, groups and serviceaccounts. Holding it lets you send `--as` (or `Impersonate-User` headers) and act as that identity.',
  'admission controller': 'Code in the API server that checks or changes a request after authentication and authorization but before it is stored. Pod Security, ValidatingAdmissionPolicy and webhooks are all admission.',
  'Pod Security Admission': 'The built-in admission controller that checks new pods against a Pod Security Standard. Three namespace labels (`enforce`, `audit`, `warn`) pick the level for each mode.',
  'Pod Security Standards': 'Three policy levels for pods: **privileged** (no limits), **baseline** (blocks known escalations like hostNetwork and privileged containers) and **restricted** (current hardening best practice).',
  'ValidatingAdmissionPolicy': 'A built-in admission rule written in CEL and run inside the API server. A policy defines the rule; a ValidatingAdmissionPolicyBinding says where it applies and what to do (Deny, Warn, Audit).',
  'CEL': 'Common Expression Language. A small, safe expression language with no loops or side effects, used by ValidatingAdmissionPolicy, for example `object.spec.containers.all(c, c.image.contains(\':\'))`.',
  'securityContext': 'The pod and container fields that set what a process may do on the node: user, capabilities, privilege escalation, seccomp profile, read-only filesystem.',
  'capabilities': 'Linux splits root\'s powers into capabilities such as NET_RAW and SYS_ADMIN. Containers start with a default set; `drop: ["ALL"]` removes them, and you add back only what you need.',
  'NetworkPolicy': 'A Kubernetes object that lists the traffic allowed to or from selected pods. Once a pod is selected for a direction, anything not allowed is dropped. Your CNI plugin must enforce it.',
  'ingress': 'Traffic **into** a pod. A NetworkPolicy `ingress` rule says who may connect to the selected pods.',
  'egress': 'Traffic **out of** a pod. Remember DNS: once egress is restricted, the pod must be allowed to reach the cluster DNS service.',
  'CNI': 'Container Network Interface: the plugin (Calico, Cilium, kindnet and others) that wires pod networking. It is also what turns NetworkPolicy objects into real rules.',
  'Secret': 'A Kubernetes object for small sensitive values. Its data is base64, not encrypted; RBAC and encryption at rest protect it.',
  'base64': 'An encoding that turns bytes into text. It hides nothing: `echo UzNjcjN0IQ== | base64 -d` prints the value.',
  'etcd': 'The database where Kubernetes keeps all cluster state, including every Secret. Whoever can read etcd (or its backups) can read the cluster.',
  'encryption at rest': 'Encrypting API objects (usually Secrets) before they are written to etcd, so a stolen disk or backup holds only ciphertext. Configured on the API server.',
  'EncryptionConfiguration': 'The file passed to kube-apiserver with `--encryption-provider-config`. It lists the resources to encrypt and the providers in order; the first provider encrypts and all of them can decrypt.',
  'KMS': 'Key management service. With the KMS v2 provider the API server wraps its data keys with a key (KEK) that stays in an external KMS. KMS v2 is stable since v1.29; v1 is deprecated.',
  'digest': 'The SHA-256 hash of an image\'s manifest, written `repo@sha256:…`. Unlike a tag, it cannot be moved to different content.',
  'signature': 'Proof, made with a private key or a short-lived certificate, that a named signer produced an image. A verifier checks it against the identity it expects.',
  'cosign': 'The Sigstore command-line tool that signs and verifies container images and attaches attestations (`cosign sign`, `verify`, `attest`, `verify-attestation`).',
  'Sigstore': 'An open project for signing software. It gives signers short-lived certificates tied to an identity (a person, a CI workflow) so no long-lived key needs protecting.',
  'transparency log': 'A public, append-only record (Rekor, in Sigstore) of signing events. It lets anyone check that a signature was made and cannot be quietly erased.',
  'SBOM': 'Software bill of materials: a list of every package in an image, in SPDX or CycloneDX format. It lets you answer "are we affected?" when a new CVE appears.',
  'attestation': 'A signed statement about an image, such as "this is its SBOM" or "it was built by this pipeline". cosign stores it next to the image in the registry.',
  'audit log': 'A record of requests to the API server: who, what, when and the outcome. Nothing is written unless kube-apiserver has an audit policy file.',
  'audit level': 'How much of a request an audit event keeps: None, Metadata, Request (adds the request body) or RequestResponse (adds the response body too).',
  'runtime detection': 'Watching what running containers actually do (processes, files, connections) and alerting on behaviour that should not happen. It detects; it does not prevent.',
  'Falco': 'An open-source runtime detection engine. It reads system calls and matches them against rules with a condition, an output and a priority.'
};

;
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

;
// Module 1: who is calling. The threat model, authentication, RBAC and the RBAC escalation paths. Every top-level name starts with KS1_.
// Uses the shared simulator in kssim.js (KS0_*). Facts checked against kubernetes.io docs and a kind cluster (API server v1.37.0), December 2026.

/* ---------- Lesson 1: threat model and the 4Cs ---------- */
function KS1_threatRun(atk) {
  return (s, io) => {
    let stop = 'breach';
    if (atk === 'rce') { if (s.v.container) stop = 'container'; else if (s.v.cluster) stop = 'cluster'; else if (s.v.cloud) stop = 'cloud'; }
    else { if (s.v.cluster) stop = 'cluster'; else if (s.v.cloud) stop = 'cloud'; }
    s.log.push({ atk, stop }); s.last = { atk, stop };
    io.send('code', 'cont', atk === 'rce' ? 'RCE' : 'escape', stop === 'container' ? 'bad' : undefined);
    if (stop !== 'container') io.send('cont', 'clus', 'API token');
    if (stop === 'breach' || stop === 'cloud') io.send('clus', 'cld', 'node IAM');
  };
}
const KS1_STOP = { container: 'contained in the container: read-only filesystem, no capabilities, no new privileges', cluster: 'contained by the cluster: RBAC, Pod Security and NetworkPolicy said no', cloud: 'reached the cloud account, but least-privilege IAM limited the damage', breach: 'BREACH: the attacker walked from your code to the cloud account' };
const KS1_threat = {
  id: 'ks-threat', title: 'The threat model and the 4Cs', mins: 8,
  goal: 'name the four layers an attacker crosses, and say which control stops the chain at each one.',
  cards: [
    { t: 'read', h: 'One vulnerable library, and the attacker is inside',
      body: 'A dependency in your web app has a bug. An attacker sends a crafted request and now runs commands inside your container. Is the cluster lost?\n\nIt depends on what is around that container. Kubernetes security is the [[4Cs]]: **Cloud** (or data centre), **Cluster**, **Container**, **Code**. Each layer trusts the one outside it, so a weak outer layer weakens every inner one.\n\nThe question for every control in this course: **where does it stop the chain, and what is the [[blast radius]] if it fails?**',
      points: ['Code: your app and its dependencies. This is usually the way in', 'Container: the image and the pod\'s securityContext', 'Cluster: the API, RBAC, admission, network and secrets', 'Cloud: nodes, IAM and networks around the cluster'] },
    { t: 'viz', h: 'Four layers, one chain', body: 'Follow an attacker from a bug in your code outwards.', size: [800, 380],
      nodes: {
        cld: { x: 440, y: 190, label: 'Cloud / data centre', shape: 'group', w: 680, h: 350, kind: 'n' },
        clus: { x: 440, y: 205, label: 'Cluster', shape: 'group', w: 560, h: 270, kind: 'a' },
        cont: { x: 440, y: 225, label: 'Container', shape: 'group', w: 400, h: 190, kind: 'c' },
        code: { x: 440, y: 245, label: 'Your code', w: 160, kind: 'd' },
        atk: { x: 48, y: 190, label: 'Attacker', w: 80, kind: 'e' }
      },
      steps: [
        { cap: 'The [[4Cs]] nest like layers. The attacker starts outside everything.', do: [['set', 'atk', { state: 'active' }]] },
        { cap: 'Layer 4, code: a vulnerable dependency gives the attacker a shell inside your app.', do: [['send', 'atk', 'code', 'exploit'], ['set', 'code', { state: 'bad' }]] },
        { cap: 'Layer 3, container: running as root with a writable filesystem makes tools, and escape attempts, easy.', do: [['send', 'code', 'cont', 'root + tools'], ['set', 'cont', { state: 'warn' }]] },
        { cap: 'Layer 2, cluster: the pod\'s [[ServiceAccount]] token reaches the API. A wide Role turns one pod into the cluster.', do: [['send', 'cont', 'clus', 'API token'], ['set', 'clus', { state: 'warn' }]] },
        { cap: 'Layer 1, cloud: node credentials or a metadata endpoint can lead to the account around the cluster.', do: [['send', 'clus', 'cld', 'node IAM'], ['set', 'cld', { state: 'bad' }]] },
        { cap: 'Defence in depth: harden each layer and the chain stops where the first strong one is.', do: [['set', 'cont', { state: 'ok' }], ['set', 'clus', { state: 'ok' }], ['set', 'cld', { state: 'ok' }], ['note', 'atk', 'stopped']] }
      ],
      predict: { at: 3, q: 'The attacker has a shell in a pod. Which control decides what the pod can do to the Kubernetes API?', options: ['RBAC on the pod\'s service account', 'The base image\'s package list', 'The container\'s restart policy', 'The cloud load balancer'], answer: 0, why: 'Every pod talks to the API as its ServiceAccount. RBAC decides what that identity may do, so a least-privilege Role is what keeps one compromised pod from becoming a compromised cluster.' } },
    { t: 'quiz', q: 'A pod is compromised through its own code. Which sentence best describes the **blast radius**?',
      options: ['Everything the attacker can reach from that foothold', 'The number of replicas of the pod', 'How many CVEs the image has', 'The size of the container image'], answer: 0,
      why: 'Blast radius is how far a single failure spreads. RBAC, network policy and non-root containers all shrink it.',
      whyNot: { 1: 'Replica count is availability, not security reach.', 2: 'CVEs are one way in, but the radius is what happens after the foothold.', 3: 'Image size is unrelated to what an attacker can reach.' } },
    { t: 'play', kind: 'controls', h: 'Try it: harden the layers',
      body: 'Run an attack, then harden a layer and run it again. A layer you harden stops the chain there.', size: [800, 330],
      init: () => ({ v: { container: false, cluster: false, cloud: false }, log: [], last: null }),
      controls: [
        { id: 'container', type: 'toggle', label: 'Container: non-root, read-only filesystem, no capabilities' },
        { id: 'cluster', type: 'toggle', label: 'Cluster: least-privilege RBAC, Pod Security, NetworkPolicy' },
        { id: 'cloud', type: 'toggle', label: 'Cloud: least-privilege node IAM, no metadata access' },
        { id: 'rce', type: 'button', label: 'Attack: bug in your code (RCE)', tone: 'bad', run: KS1_threatRun('rce') },
        { id: 'escape', type: 'button', label: 'Attack: RCE plus a container escape', tone: 'bad', run: KS1_threatRun('escape') }
      ],
      readout: s => [['Last attack', s.last ? (s.last.atk === 'rce' ? 'bug in your code' : 'RCE + container escape') : 'none yet'], ['Outcome', s.last ? KS1_STOP[s.last.stop] : 'run an attack']],
      view: s => ({
        nodes: {
          code: { x: 90, y: 150, label: 'Code', w: 110, kind: 'd', state: s.last ? 'bad' : undefined },
          cont: { x: 270, y: 150, label: 'Container', w: 120, kind: 'c', state: s.v.container ? 'ok' : (s.last && s.last.stop !== 'container' ? 'warn' : undefined) },
          clus: { x: 460, y: 150, label: 'Cluster', w: 110, kind: 'a', state: s.v.cluster ? 'ok' : (s.last && ['cloud', 'breach'].includes(s.last.stop) ? 'warn' : undefined) },
          cld: { x: 650, y: 150, label: 'Cloud', w: 110, kind: 'n', state: s.last && s.last.stop === 'breach' ? 'bad' : s.v.cloud ? 'ok' : undefined }
        },
        edges: [['code', 'cont', { dash: true }], ['cont', 'clus', { dash: true }], ['clus', 'cld', { dash: true }]]
      }),
      goals: [
        { text: 'Run the code attack with nothing hardened and see the breach', check: s => s.log.some(x => x.atk === 'rce' && x.stop === 'breach'), solve: ['rce'] },
        { text: 'Harden the container layer and rerun it: contained at the container', check: s => s.log.some(x => x.atk === 'rce' && x.stop === 'container'), solve: [{ container: true }, 'rce'] },
        { text: 'Run RCE plus an escape: the container layer is bypassed, so the cluster layer must hold', check: s => s.log.some(x => x.atk === 'escape' && x.stop === 'cluster'), solve: [{ cluster: true }, 'escape'] }
      ],
      hints: ['Press the red "bug in your code" button first, with all three layers off.', 'Switch on the Container toggle, then press the same button again.', 'The escape attack skips the container layer. Switch on Cluster, then press the escape button.'],
      done: 'That is **defence in depth**: no single layer is trusted to be perfect. The rest of this course hardens the Cluster and Container layers one control at a time.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** treating "the pod is inside our network" as safe, and fixing only the layer you can see (patching the image) while the pod\'s token can still read every [[Secret]].\n\n**Best practice:** assume code will be exploited. Make the next layer survive it: a non-root container, a service account with no extra rights, a default-deny network, and an audit trail so you notice.',
      points: ['Patch the code layer, but never rely on it alone', 'Give every pod the least privilege it needs', 'Log enough to see a breach, not only to prevent one'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these belong to the **Cluster** layer of the 4Cs? Pick all.',
      options: ['RBAC roles and bindings', 'NetworkPolicy between namespaces', 'A dependency scanner on your app', 'Encryption of Secrets in etcd'], answer: [0, 1, 3],
      why: 'RBAC, network policy and etcd encryption are cluster controls. A dependency scanner protects the Code layer.',
      whyNot: { 2: 'Scanning dependencies hardens your code layer, not the cluster itself.' } },
    { t: 'recap', points: ['The [[4Cs]]: Cloud, Cluster, Container, Code. Each layer trusts the one outside it.', 'Assume the code layer will fail; make the next layers contain it.', 'Judge every control by where it stops the chain and by its [[blast radius]].', 'Defence in depth beats one perfect layer.'],
      cheat: [['kubectl auth can-i --list --as=system:serviceaccount:<ns>:<sa> -n <ns>', 'what can this pod\'s identity do?'], ['kubectl get pods -A -o name', 'what is running, in every namespace'], ['kubectl version', 'client and server versions (security fixes land in patch releases)']] }
  ]
};

/* ---------- Lesson 2: authentication ---------- */
function KS1_authnWorld() {
  return KS0_new({ ns: { dev: {} }, nsLabels: { dev: { 'kubernetes.io/metadata.name': 'dev' } }, sas: ['dev/default'] });
}
const KS1_authn = {
  id: 'ks-authn', title: 'Authentication: certificates and tokens', mins: 10, needs: 'ks-threat',
  goal: 'explain how the API server knows who is calling, and mint a short-lived, scoped ServiceAccount token.',
  cards: [
    { t: 'read', h: 'Where is Jane\'s account?',
      body: 'Someone calls the API as `jane`. You search for her account and find nothing: Kubernetes has **no User object**. [[Authentication]] only answers "who is this?" from proof the caller carries.\n\nHumans and CI usually carry a signed [[client certificate]] or an [[OIDC]] token from your identity provider. Pods carry a [[ServiceAccount]] token. The API server checks the proof, reads the name and groups out of it, and moves on to authorization.',
      points: ['Client certificate: the common name (CN) is the user, each organisation (O) is a group', 'ServiceAccount token: a signed [[JWT]] for `system:serviceaccount:<ns>:<name>`', 'Every request is then authorized by [[RBAC]] and passed through admission'] },
    { t: 'viz', h: 'Two ways to prove who you are', body: 'A person with a certificate, and a pod with a token.', size: [800, 380],
      nodes: {
        usr: { x: 110, y: 90, label: 'kubectl', sub: 'jane\'s cert', w: 130, kind: 'a' },
        pod: { x: 110, y: 290, label: 'Pod', sub: 'projected token', w: 130, kind: 'c' },
        api: { x: 420, y: 190, label: 'API server', sub: 'authn → authz', w: 150, kind: 'b' },
        ca: { x: 700, y: 90, label: 'Cluster CA', sub: 'signs certs', w: 130, kind: 'n' },
        sa: { x: 700, y: 290, label: 'ServiceAccount', sub: 'app (dev)', w: 150, kind: 'd' }
      },
      edges: [['usr', 'api', { dash: true }], ['pod', 'api', { dash: true }], ['api', 'ca', { dash: true }], ['api', 'sa', { dash: true }]],
      steps: [
        { cap: 'kubectl presents a [[client certificate]]. Inside: CN=jane and O=dev-team.', do: [['send', 'usr', 'api', 'cert CN=jane O=dev-team'], ['set', 'usr', { state: 'active' }]] },
        { cap: 'The API server checks the signature against the cluster [[CA]]. No account lookup: the name comes from the certificate.', do: [['send', 'api', 'ca', 'verify'], ['set', 'api', { state: 'ok' }], ['var', 'user', 'jane · dev-team']] },
        { cap: 'A pod\'s kubelet mounts a short-lived [[bound token]] (a [[JWT]]) for the pod\'s service account.', do: [['send', 'sa', 'pod', 'token'], ['set', 'pod', { state: 'active' }]] },
        { cap: 'The pod calls the API with the token. The API server verifies the signature, the audience and expiry.', do: [['send', 'pod', 'api', 'Bearer token'], ['var', 'sa', 'system:serviceaccount:dev:app']] },
        { cap: 'The token is bound to the pod. If the pod is deleted, the API server rejects the token.', do: [['set', 'pod', { state: 'bad' }], ['note', 'pod', 'pod deleted']] },
        { cap: 'A certificate has no revocation list. It works until it expires, so keep them short, or use OIDC for people.', do: [['set', 'usr', { state: 'warn' }], ['note', 'usr', 'cannot revoke']] }
      ],
      predict: { at: 4, q: 'A pod is deleted, but an attacker copied its mounted token. Does the token still work?', options: ['No: it is bound to the pod, which no longer exists', 'Yes, until the service account is deleted', 'Yes, tokens never expire', 'Only inside the same namespace'], answer: 0, why: 'A bound token carries the pod\'s name and UID. When the API server sees the pod is gone (or deleted for 60 seconds), it rejects the token. Legacy secret-based tokens had no such binding and never expired.' } },
    { t: 'quiz', q: 'Your CI uses a client certificate that leaked. What can you do right now?',
      options: ['Nothing to the certificate itself: remove the user\'s RBAC bindings and wait for it to expire, or rotate the CA', 'Delete the user\'s User object', 'Run `kubectl certificate revoke`', 'Restart the kubelet'], answer: 0,
      why: 'Kubernetes has no certificate revocation. The certificate stays valid until it expires, so you strip its permissions (RBAC) and issue short lifetimes. Rotating the cluster CA is the heavy fix.',
      whyNot: { 1: 'There is no User object to delete: users exist only inside certificates and tokens.', 2: 'There is no `kubectl certificate revoke`; `approve` and `deny` act on pending requests.', 3: 'The kubelet does not hold the CI user\'s credentials.' } },
    { t: 'cmds', list: ['kubectl apply', 'kubectl get', 'kubectl certificate approve', 'kubectl auth whoami', 'kubectl create serviceaccount', 'kubectl create token', 'cat'], body: 'The CSR flow and the token commands use real kubectl syntax. `jane-csr.yaml` is a file you can `cat`.' },
    { t: 'play', kind: 'terminal', h: 'Try it: issue a certificate, mint a token',
      body: 'You are the cluster admin. Approve Jane\'s certificate request, then give a build job a short-lived token meant only for Vault.', size: [800, 250],
      welcome: 'kubectl v1.36 → API server ' + KS0_VER + ' (lab context: admin). Try: cat jane-csr.yaml',
      init: () => KS1_authnWorld(),
      cmds: KS0_cmds(),
      try: ['cat jane-csr.yaml', 'kubectl apply -f jane-csr.yaml', 'kubectl get csr', 'kubectl certificate approve jane', 'kubectl auth whoami', 'kubectl create serviceaccount report-bot -n dev', 'kubectl create token report-bot -n dev --duration=10m --audience=vault', 'kubectl create token report-bot -n dev --duration=5s', 'kubectl create token ghost -n dev'],
      view: s => ({
        nodes: {
          csr: { x: 110, y: 100, label: 'CSR jane', sub: (s.csrs.jane || { cond: 'not sent' }).cond, w: 150, kind: 'a', state: s.csrs.jane ? (s.csrs.jane.cond === 'Pending' ? 'warn' : 'ok') : 'off' },
          api: { x: 400, y: 100, label: 'API server', w: 130, kind: 'b' },
          sa: { x: 110, y: 180, label: 'ServiceAccount', sub: s.sas.includes('dev/report-bot') ? 'report-bot' : 'none yet', w: 150, kind: 'd', state: s.sas.includes('dev/report-bot') ? 'ok' : 'off' },
          tok: { x: 400, y: 180, label: 'Token', sub: s.lastToken ? `aud ${s.lastToken.aud.replace('https://kubernetes.default.svc.cluster.local', 'default')} · ${s.lastToken.secs / 60} min` : 'none yet', w: 190, kind: 'c', state: s.lastToken ? 'ok' : 'off' }
        },
        edges: [['csr', 'api', { dash: true }], ['sa', 'tok', { dash: true }]],
        vars: { exit: String(s.exit) }
      }),
      goals: [
        { text: 'Send the certificate request and approve it: the CSR becomes Approved,Issued', check: s => !!s.csrs.jane && s.csrs.jane.cond === 'Approved,Issued', solve: ['kubectl apply -f jane-csr.yaml', 'kubectl certificate approve jane'] },
        { text: 'Create the service account `report-bot` and mint a 10 minute token for audience `vault`', check: s => s.tokens.some(t => t.sa === 'dev/report-bot' && t.aud === 'vault' && t.secs === 600), solve: ['kubectl create serviceaccount report-bot -n dev', 'kubectl create token report-bot -n dev --duration=10m --audience=vault'] },
        { text: 'Ask for a 5 second token and read why the API server refuses', check: s => !!s.shortTok, solve: ['kubectl create token report-bot -n dev --duration=5s'] }
      ],
      hints: ['`cat jane-csr.yaml` first: note signerName and usages.', 'The CSR object must exist before it can be approved: `kubectl apply -f`, then `kubectl certificate approve jane`.', 'The minimum lifetime is 10 minutes.'],
      done: 'A real CSR also needs a key and a base64 `request`: `openssl req -new -newkey rsa:2048 -nodes -keyout jane.key -out jane.csr -subj "/CN=jane/O=dev-team"`. The issued certificate is in `kubectl get csr jane -o jsonpath=\'{.status.certificate}\'`.' },
    { t: 'read', h: 'What is inside a ServiceAccount token',
      body: 'Decode the middle part of the JWT and you see the claims. These are real, from `kubectl create token app --audience=vault --duration=600s` on a v1.37 cluster:\n\nThe default **expiry is one hour** for `kubectl create token`. A token mounted in a pod is a **projected** token: the kubelet requests it through the [[TokenRequest]] API, binds it to the pod and node, and refreshes it before it expires. The API server may still accept an old pod token for up to a year (`--service-account-extend-token-expiration`), but the `warnafter` claim marks when it should have been refreshed.',
      code: '{"aud":["vault"],"exp":1797837378,"iat":1797836778,\n "iss":"https://kubernetes.default.svc.cluster.local",\n "kubernetes.io":{"namespace":"dev",\n   "serviceaccount":{"name":"my-sa","uid":"203c03db-…"}},\n "sub":"system:serviceaccount:dev:my-sa"}\n\n# a token mounted in a pod also carries the binding:\n "kubernetes.io":{"pod":{"name":"api","uid":"c54ef375-…"},\n   "node":{"name":"ks-lab-control-plane","uid":"a4297c69-…"},\n   "warnafter":1797840060}', lang: 'JSON' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** creating a `kubernetes.io/service-account-token` Secret and pasting its never-expiring token into CI. Since Kubernetes 1.24 the control plane no longer makes these for you, so someone did it on purpose. It cannot be revoked except by deleting the Secret.\n\n**Best practice:** let pods use the projected token with a narrow **audience**, and set `automountServiceAccountToken: false` on service accounts and pods that never call the API. For CI use `kubectl create token` or workload identity (OIDC), and use OIDC for people.',
      code: 'apiVersion: v1\nkind: ServiceAccount\nmetadata:\n  name: app\n  namespace: dev\nautomountServiceAccountToken: false   # pods opt in with their own spec', lang: 'YAML' },
    { t: 'quiz', kind: 'order', q: 'Put the certificate sign-in flow for a new engineer in order.',
      items: ['Engineer generates a private key and a CSR with CN=jane', 'An admin applies a CertificateSigningRequest object that carries the CSR', 'An admin runs kubectl certificate approve jane', 'The issued certificate is read from the CSR\'s status and added to kubeconfig'],
      why: 'The key never leaves the engineer. The cluster CA signs only after an approver says yes, and the signed certificate appears in `status.certificate`.' },
    { t: 'recap', points: ['Kubernetes has no User objects: identity is proven by a [[client certificate]], an [[OIDC]] token or a ServiceAccount token.', 'Certificates cannot be revoked; keep them short and strip their RBAC when they leak.', '[[bound token|Bound]] projected tokens die with their pod and carry an audience; mint them with `kubectl create token` or let the kubelet project them.', 'Minimum token lifetime is 10 minutes. Turn off automount where the API is not needed.'],
      cheat: [['kubectl auth whoami', 'who does the API server think I am?'], ['kubectl create token <sa> -n <ns> --duration=10m --audience=<aud>', 'short-lived scoped token'], ['kubectl certificate approve <csr>', 'sign a pending request'], ['kubectl get csr <name> -o jsonpath=\'{.status.certificate}\'', 'the issued certificate (base64)']] }
  ]
};

/* ---------- Lesson 3: RBAC ---------- */
function KS1_rbacWorld() {
  return KS0_new({
    ns: { dev: {}, prod: {} }, nsLabels: { dev: { 'kubernetes.io/metadata.name': 'dev' }, prod: { 'kubernetes.io/metadata.name': 'prod' } }, sas: ['dev/app'],
    pods: { 'dev/web': { metadata: { name: 'web', namespace: 'dev', labels: { run: 'web' } }, spec: { containers: [{ name: 'web', image: 'nginx:1.27' }] }, age: '3d' } },
    secrets: { 'dev/db': { data: { password: 'S3cr3t!' }, type: 'Opaque', age: '3d' } }
  });
}
const KS1_rbac = {
  id: 'ks-rbac', title: 'RBAC: roles, bindings and can-i', mins: 10, needs: 'ks-authn',
  goal: 'grant a service account exactly one permission in one namespace, and prove with `kubectl auth can-i` what it can and cannot do.',
  cards: [
    { t: 'read', h: 'The pod can read every Secret. Nobody meant that.',
      body: '[[RBAC]] (role-based access control) answers "may this identity do this verb on this resource here?". It is **additive**: there are no deny rules, so a request is allowed if any rule allows it, and denied otherwise.\n\nA [[Role]] lists rules (verbs on resources) inside one namespace. A [[RoleBinding]] attaches it to [[subject|subjects]]: users, groups or service accounts. [[ClusterRole]] and [[ClusterRoleBinding]] work cluster-wide.',
      points: ['Role + RoleBinding: permissions in one namespace', 'ClusterRole + ClusterRoleBinding: cluster-wide, or cluster-scoped resources like nodes', 'A RoleBinding may point at a ClusterRole to reuse its rules, but only inside the binding\'s namespace'] },
    { t: 'viz', h: 'From rule to permission', body: 'A service account gets pod read access in dev only.', size: [800, 380],
      nodes: {
        sa: { x: 100, y: 190, label: 'SA app', sub: 'namespace dev', w: 130, kind: 'd' },
        rb: { x: 310, y: 190, label: 'RoleBinding', sub: 'app-reads', w: 140, kind: 'b' },
        role: { x: 530, y: 100, label: 'Role', sub: 'pod-reader', w: 130, kind: 'c' },
        rules: { x: 700, y: 100, label: 'get, list, watch', sub: 'pods', w: 160, kind: 'n' },
        devns: { x: 530, y: 290, label: 'namespace dev', w: 150, kind: 'a' },
        prod: { x: 700, y: 290, label: 'namespace prod', w: 150, kind: 'a', state: 'off' }
      },
      edges: [['sa', 'rb', { dash: true }], ['rb', 'role', { dash: true }], ['role', 'rules', { dash: true }]],
      steps: [
        { cap: 'A [[Role]] lists rules: which verbs on which resources, in one namespace.', do: [['set', 'role', { state: 'active' }], ['set', 'rules', { state: 'ok' }]] },
        { cap: 'A [[RoleBinding]] names the subject and the role. Nothing is allowed until the binding exists.', do: [['link', 'rb', 'devns', { dash: true }], ['set', 'rb', { state: 'active' }]] },
        { cap: 'The pod calls `list pods` in dev. The API server finds the binding, reads the role and allows it.', do: [['send', 'sa', 'devns', 'list pods'], ['set', 'devns', { state: 'ok' }]] },
        { cap: 'The same call in prod finds no binding for this subject there. No rule allows it, so it is denied.', do: [['send', 'sa', 'prod', 'list pods', 'bad'], ['set', 'prod', { state: 'bad' }]] },
        { cap: 'RBAC is additive. Add a second binding and the permissions are the union; you can never subtract.', do: [['note', 'rb', 'add, never subtract']] }
      ],
      predict: { at: 3, q: 'The service account has a RoleBinding in dev only. What happens when it lists pods in prod?', options: ['Denied: no binding applies in prod', 'Allowed: roles follow the account', 'Allowed read-only', 'The API server asks an admin'], answer: 0, why: 'A RoleBinding grants only inside its own namespace. Nothing in prod allows the request, and RBAC denies by default.' } },
    { t: 'quiz', q: 'You bind the `view` **ClusterRole** to a user with a **RoleBinding** in namespace `dev`. Where can they view things?',
      options: ['Only in `dev`', 'In every namespace', 'Nowhere until a ClusterRoleBinding exists', 'Only cluster-scoped resources like nodes'], answer: 0,
      why: 'A RoleBinding scopes whatever it references to its own namespace, even a ClusterRole. It is a handy way to reuse the built-in roles per namespace.',
      whyNot: { 1: 'That would need a ClusterRoleBinding.', 2: 'A RoleBinding on its own is enough for its namespace.', 3: 'Namespaced bindings cannot reach cluster-scoped resources.' } },
    { t: 'cmds', list: ['kubectl create role', 'kubectl create rolebinding', 'kubectl auth can-i', 'kubectl describe', 'kubectl get', 'echo'], body: 'Every line here is real kubectl. `can-i` exits 0 for yes and 1 for no, so scripts can test it.' },
    { t: 'play', kind: 'terminal', h: 'Try it: least privilege, then prove it',
      body: 'Service account `dev/app` has no permissions. Let it read pods in dev, then use `--as` to check the boundaries from the outside.', size: [800, 250],
      welcome: 'Context: admin. Service account dev/app exists. Pod web and secret db live in dev.',
      init: () => KS1_rbacWorld(),
      cmds: KS0_cmds(),
      try: ['kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n dev', 'kubectl create role pod-reader --verb=get,list,watch --resource=pods -n dev', 'kubectl create rolebinding app-reads --role=pod-reader --serviceaccount=dev:app -n dev', 'kubectl describe role pod-reader -n dev', 'kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n prod', 'kubectl auth can-i list secrets --as=system:serviceaccount:dev:app -n dev', 'kubectl auth can-i delete pods --as=system:serviceaccount:dev:app -n dev', 'echo $?', 'kubectl create role bad --verb=get --resource=podz -n dev'],
      view: s => {
        const can = (v, r, n) => KS0_can(s, 'system:serviceaccount:dev:app', v, r, n);
        return {
          nodes: {
            sa: { x: 100, y: 110, label: 'SA app', w: 120, kind: 'd' },
            r1: { x: 330, y: 50, label: 'list pods in dev', w: 190, kind: 'c', state: can('list', 'pods', 'dev') ? 'ok' : 'bad' },
            r2: { x: 330, y: 110, label: 'delete pods in dev', w: 190, kind: 'c', state: can('delete', 'pods', 'dev') ? 'ok' : 'bad' },
            r3: { x: 330, y: 170, label: 'list secrets in dev', w: 190, kind: 'c', state: can('list', 'secrets', 'dev') ? 'ok' : 'bad' },
            r4: { x: 570, y: 110, label: 'list pods in prod', w: 190, kind: 'c', state: can('list', 'pods', 'prod') ? 'ok' : 'bad' }
          },
          edges: [['sa', 'r1', { dash: true }], ['sa', 'r2', { dash: true }], ['sa', 'r3', { dash: true }], ['sa', 'r4', { dash: true }]],
          vars: { 'exit code': String(s.exit) }
        };
      },
      goals: [
        { text: 'Create the Role `pod-reader` (get, list, watch on pods) and bind it to dev/app with a RoleBinding', check: s => !!s.roles['dev/pod-reader'] && s.rbs.some(b => b.name === 'app-reads' && b.roleName === 'pod-reader'), solve: ['kubectl create role pod-reader --verb=get,list,watch --resource=pods -n dev', 'kubectl create rolebinding app-reads --role=pod-reader --serviceaccount=dev:app -n dev'] },
        { text: 'Prove it: `can-i list pods` as dev/app in dev answers yes', check: s => (s.canLog || []).some(x => x.as === 'system:serviceaccount:dev:app' && x.res === 'pods' && x.verb === 'list' && x.ns === 'dev' && x.yes), solve: ['kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n dev'] },
        { text: 'Check the boundaries: the same account must get "no" for pods in prod and for secrets in dev', check: s => { const L = s.canLog || []; return L.some(x => x.res === 'pods' && x.ns === 'prod' && !x.yes && x.as.endsWith(':app')) && L.some(x => x.res === 'secrets' && x.ns === 'dev' && !x.yes && x.as.endsWith(':app')); }, solve: ['kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n prod', 'kubectl auth can-i list secrets --as=system:serviceaccount:dev:app -n dev'] }
      ],
      hints: ['The role needs three verbs and one resource: `--verb=get,list,watch --resource=pods`.', 'A service account subject is written `namespace:name`: `--serviceaccount=dev:app`.', 'Use `-n prod` for one check and `list secrets -n dev` for the other.'],
      done: 'Notice `can-i` answers for an identity you pass with `--as`. Your own admin credentials do the asking, which is why you can check others without their token. Try `echo $?`.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `--verb=* --resource=*`, or binding `cluster-admin` "just for CI". Another one: binding a role to the group `system:authenticated`, which is every signed-in user and service account.\n\n**Best practice:** list the exact verbs, resources and (where it fits) `resourceNames`. Prefer Role over ClusterRole, avoid wildcards, review with `kubectl auth can-i --list --as=...`, and delete bindings of people who left. Read access to [[Secret|Secrets]] equals the secrets themselves, so treat `get`, `list` and `watch` on secrets as sensitive.',
      code: 'rules:\n- apiGroups: [""]\n  resources: ["pods"]\n  verbs: ["get", "list", "watch"]\n- apiGroups: [""]\n  resources: ["configmaps"]\n  resourceNames: ["app-config"]   # only this one object\n  verbs: ["get"]', lang: 'YAML' },
    { t: 'quiz', kind: 'fill', q: '`kubectl auth can-i delete pods --as=system:serviceaccount:dev:app -n dev` prints `no`. What exit code does it return?', answer: ['1'], placeholder: 'number', why: 'The answer is yes = exit 0, no = exit 1, so a shell script can use `if kubectl auth can-i …; then`.' },
    { t: 'recap', points: ['[[RBAC]] is additive and denies by default: no matching rule means no.', '[[Role]] + [[RoleBinding]] grant in one namespace; [[ClusterRole]] + [[ClusterRoleBinding]] cluster-wide.', 'A RoleBinding to a ClusterRole still applies only in its own namespace.', 'Prove permissions with `kubectl auth can-i … --as=…`. It exits 0 for yes and 1 for no.'],
      cheat: [['kubectl create role <name> --verb=get,list --resource=pods -n <ns>', 'a Role'], ['kubectl create rolebinding <name> --role=<role> --serviceaccount=<ns>:<sa> -n <ns>', 'bind it'], ['kubectl auth can-i <verb> <resource> --as=<user> -n <ns>', 'check one permission'], ['kubectl auth can-i --list --as=<user> -n <ns>', 'everything this identity can do']] }
  ]
};

/* ---------- Lesson 4: escalation paths ---------- */
function KS1_escWorld() {
  const w = KS0_new({
    ctx: 'ci-bot', contexts: { 'ci-bot': 'system:serviceaccount:lab:ci-bot' }, ns: { lab: {} }, nsLabels: { lab: { 'kubernetes.io/metadata.name': 'lab' } }, sas: ['lab/ci-bot', 'lab/admin-sa'],
    roles: { 'lab/pods-rw': { rules: [{ g: [''], r: ['pods', 'pods/log'], v: ['create', 'get', 'list'] }] }, 'lab/mk-rb': { rules: [{ g: ['rbac.authorization.k8s.io'], r: ['rolebindings'], v: ['create'] }] } },
    rbs: [{ name: 'ci-pods', ns: 'lab', roleKind: 'Role', roleName: 'pods-rw', subjects: [{ kind: 'ServiceAccount', name: 'ci-bot', ns: 'lab' }] }, { name: 'ci-mk', ns: 'lab', roleKind: 'Role', roleName: 'mk-rb', subjects: [{ kind: 'ServiceAccount', name: 'ci-bot', ns: 'lab' }] }, { name: 'admin-sa-admin', ns: 'lab', roleKind: 'ClusterRole', roleName: 'cluster-admin', subjects: [{ kind: 'ServiceAccount', name: 'admin-sa', ns: 'lab' }] }]
  });
  return w;
}
const KS1_escalate = {
  id: 'ks-escalate', title: 'RBAC escalation paths', mins: 11, needs: 'ks-rbac',
  goal: 'spot the permissions that quietly equal cluster-admin, and watch the API server stop (or fail to stop) each one.',
  cards: [
    { t: 'read', h: 'The CI bot can only create pods and rolebindings. How is that dangerous?',
      body: 'Some permissions look small and are not. The API server has a built-in guard: you cannot grant a role holding permissions you do not hold yourself. Three special verbs switch that guard off, and one common permission sidesteps it.\n\n[[escalate]] on roles lets you write a role with more rights than you have. [[bind]] lets you bind a role you could not write. [[impersonate]] lets you act as someone else. And plain `create` on **pods** lets you run a pod as any service account in the namespace and read its token.',
      points: ['`escalate` on roles/clusterroles: write bigger roles than your own', '`bind` on roles/clusterroles: attach roles you do not hold', '`impersonate` on users, groups or serviceaccounts: act as them (kubectl `--as`)', '`create` on pods: run as any service account, mount its token or the node\'s files'] },
    { t: 'viz', h: 'Four doors to cluster-admin', body: 'What each permission lets the CI bot do that its own role does not.', size: [800, 380],
      nodes: {
        bot: { x: 100, y: 190, label: 'ci-bot', sub: 'low role', w: 120, kind: 'e' },
        api: { x: 400, y: 190, label: 'API server', sub: 'escalation guard', w: 150, kind: 'b' },
        ca: { x: 690, y: 60, label: 'cluster-admin', w: 150, kind: 'd', state: 'off' },
        d1: { x: 690, y: 140, label: 'escalate', w: 150, kind: 'n', state: 'off' },
        d2: { x: 690, y: 220, label: 'bind', w: 150, kind: 'n', state: 'off' },
        d3: { x: 690, y: 300, label: 'impersonate', w: 150, kind: 'n', state: 'off' },
        d4: { x: 400, y: 330, label: 'create pods', w: 150, kind: 'n', state: 'off' }
      },
      edges: [['bot', 'api', { dash: true }]],
      steps: [
        { cap: 'The bot tries to bind `cluster-admin` to itself. The guard blocks it: "attempting to grant RBAC permissions not currently held".', do: [['send', 'bot', 'api', 'bind cluster-admin'], ['send', 'api', 'bot', 'forbidden', 'bad'], ['set', 'api', { state: 'ok' }]] },
        { cap: 'Door 1, [[escalate]]: with it on roles the bot writes a role that grants `*` on `*`, though it holds neither.', do: [['set', 'd1', { state: 'bad' }], ['send', 'bot', 'd1', 'escalate'], ['send', 'd1', 'ca', 'write big role']] },
        { cap: 'Door 2, [[bind]]: with it on a named clusterrole the bot binds `cluster-admin` to anyone, with no escalation check.', do: [['set', 'd2', { state: 'bad' }], ['send', 'bot', 'd2', 'bind'], ['send', 'd2', 'ca', 'grant']] },
        { cap: 'Door 3, [[impersonate]]: the bot sends `--as` and the API server treats the request as that user or group.', do: [['set', 'd3', { state: 'bad' }], ['send', 'bot', 'd3', '--as=admin'], ['send', 'd3', 'ca', 'act as']] },
        { cap: 'Door 4, create pods: a pod can use any service account in its namespace. The bot reads that account\'s token from the pod.', do: [['set', 'd4', { state: 'bad' }], ['send', 'bot', 'd4', 'pod as admin-sa'], ['send', 'd4', 'ca', 'token']] },
        { cap: 'None of these is a bug. They are the documented behaviour, which is why they are on every audit checklist.', do: [['note', 'api', 'by design']] }
      ],
      predict: { at: 4, q: 'The bot has `create pods` in a namespace where a service account is bound to cluster-admin. What can it do?', options: ['Run a pod as that service account and read its token', 'Nothing: the guard also covers pods', 'Only read the pod\'s own logs', 'Delete the cluster-admin role'], answer: 0, why: 'Any pod may name any service account of its namespace. The mounted token has that account\'s rights, so create pods in a namespace equals every service account in it.' } },
    { t: 'quiz', q: 'A user holds `create rolebindings` but not `bind`, and they hold no secrets permissions. They try to bind a role that grants `get secrets`. What happens?',
      options: ['Forbidden: they cannot grant permissions they do not hold', 'It works: `create rolebindings` is enough', 'It works, but only for one hour', 'The binding is created but not active'], answer: 0,
      why: 'The API server checks that you already hold every rule in the role you bind, unless you have `bind` on that role. That is why `bind` is dangerous and `create rolebindings` alone is not.',
      whyNot: { 1: 'The escalation guard checks the role being bound, not just the binding.', 2: 'RBAC has no time limits.', 3: 'A forbidden request creates nothing.' } },
    { t: 'cmds', list: ['kubectl config use-context', 'kubectl create rolebinding', 'kubectl create role', 'kubectl apply', 'kubectl logs', 'kubectl auth can-i', 'kubectl get', 'cat'], body: 'You start as the CI bot. Switch to the admin context to fix things, and back again to test them.' },
    { t: 'play', kind: 'terminal', h: 'Try it: be the attacker, then the defender',
      body: 'You are the CI bot (`ci-bot`). It can create pods and rolebindings in namespace `lab`. Find out what it can do, then see which grant makes it dangerous.', size: [800, 260],
      welcome: 'Context: ci-bot (system:serviceaccount:lab:ci-bot). `kubectl config use-context admin` switches to the cluster admin.',
      init: () => KS1_escWorld(),
      cmds: KS0_cmds(),
      try: ['kubectl create rolebinding sneaky --clusterrole=cluster-admin --user=eve -n lab', 'kubectl config use-context admin', 'kubectl create role bind-ca --verb=bind --resource=clusterroles --resource-name=cluster-admin -n lab', 'kubectl create rolebinding ci-bind --role=bind-ca --serviceaccount=lab:ci-bot -n lab', 'kubectl config use-context ci-bot', 'kubectl auth can-i \'*\' \'*\' -n lab --as=eve', 'cat steal.yaml', 'kubectl apply -f steal.yaml', 'kubectl logs steal -n lab', 'kubectl get pods -n lab --as=eve'],
      view: s => ({
        nodes: {
          bot: { x: 90, y: 100, label: s.ctx === 'ci-bot' ? 'ci-bot (you)' : 'ci-bot', w: 130, kind: 'e', state: s.ctx === 'ci-bot' ? 'active' : undefined },
          adm: { x: 90, y: 180, label: s.ctx === 'admin' ? 'admin (you)' : 'admin', w: 130, kind: 'd', state: s.ctx === 'admin' ? 'active' : undefined },
          bind: { x: 340, y: 60, label: 'bind cluster-admin', sub: s.rbs.some(b => b.name === 'sneaky') ? 'eve is admin in lab' : s.escalateDenied ? 'blocked by the guard' : 'not tried', w: 210, kind: 'b', state: s.rbs.some(b => b.name === 'sneaky') ? 'bad' : s.escalateDenied ? 'ok' : 'off' },
          steal: { x: 340, y: 140, label: 'steal admin-sa token', sub: s.stolen.length ? 'token stolen' : 'not tried', w: 210, kind: 'b', state: s.stolen.length ? 'bad' : 'off' },
          imp: { x: 340, y: 200, label: '--as impersonation', sub: s.denied ? 'denied without the verb' : 'not tried', w: 210, kind: 'b', state: 'off' }
        },
        edges: [['bot', 'bind', { dash: true }], ['bot', 'steal', { dash: true }], ['bot', 'imp', { dash: true }]],
        vars: { context: s.ctx }
      }),
      goals: [
        { text: 'As ci-bot, try to bind `cluster-admin` to a user and read the escalation error', check: s => (s.escalateDenied || 0) >= 1, solve: ['kubectl create rolebinding sneaky --clusterrole=cluster-admin --user=eve -n lab'] },
        { text: 'As admin, give ci-bot the `bind` verb on `cluster-admin`; as ci-bot, the same binding now works', check: s => s.rbs.some(b => b.name === 'sneaky' && b.roleName === 'cluster-admin'), solve: ['kubectl config use-context admin', 'kubectl create role bind-ca --verb=bind --resource=clusterroles --resource-name=cluster-admin -n lab', 'kubectl create rolebinding ci-bind --role=bind-ca --serviceaccount=lab:ci-bot -n lab', 'kubectl config use-context ci-bot', 'kubectl create rolebinding sneaky --clusterrole=cluster-admin --user=eve -n lab'] },
        { text: 'Without bind: run `steal.yaml` (a pod as admin-sa) and read its token from the logs', check: s => s.stolen.includes('lab/admin-sa'), solve: ['kubectl apply -f steal.yaml', 'kubectl logs steal -n lab'] }
      ],
      hints: ['`kubectl create rolebinding sneaky --clusterrole=cluster-admin --user=eve -n lab`. Read the last line of the error.', 'Switch to admin, create a Role with verb `bind` on `clusterroles` with `--resource-name=cluster-admin`, and bind it to `lab:ci-bot`.', '`cat steal.yaml` shows `serviceAccountName: admin-sa`. Then `kubectl logs steal -n lab`.'],
      done: 'Three outcomes, three lessons: the guard works; `bind` removes it; and pod creation needs no special verb at all. Fix the last one with admission (next module): deny pods that name a service account they should not use.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** giving CI "just" `create rolebindings`, or `create pods`, or `*` on `roles` because the pipeline "needs to deploy". Each is a path to cluster-admin.\n\n**Best practice:** let CI create only the **workload** objects it deploys, in its own namespace, with a `namespace`-scoped Role. Keep `escalate`, `bind` and `impersonate` for a tiny set of admins. Put workloads that use powerful service accounts in their own namespaces, and enforce [[Pod Security Admission|Pod Security]] there. Grant `impersonate` only on named users, groups or service accounts (`resourceNames`) when you must.',
      points: ['`create pods` in a namespace = every ServiceAccount in it', '`bind`/`escalate`/`impersonate` should not appear in app roles', 'Audit them: search roles for these verbs and for `*`'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these RBAC permissions can lead to cluster-admin even though none grants it directly? Pick all.',
      options: ['`create` on `pods` in a namespace with a powerful service account', '`escalate` on `clusterroles`', '`get` on `configmaps`', '`impersonate` on `groups`'], answer: [0, 1, 3],
      why: 'Pod creation reaches any ServiceAccount token in the namespace, `escalate` removes the grant guard and `impersonate` acts as another identity (for example the group `system:masters`).',
      whyNot: { 2: 'Reading configmaps exposes data, but it does not grant new permissions.' } },
    { t: 'recap', points: ['The API server refuses roles and bindings that grant rights the caller does not hold.', '[[escalate]], [[bind]] and [[impersonate]] switch that guard off, so treat them as admin permissions.', '`create pods` lets you run as any ServiceAccount in the namespace and read its token.', 'Keep CI to workload objects in its own namespace; deny the rest with RBAC and admission.'],
      cheat: [['kubectl create role <r> --verb=bind --resource=clusterroles --resource-name=<cr> -n <ns>', 'allow binding one ClusterRole'], ['kubectl get pods -n <ns> --as=<user>', 'act as someone (needs impersonate)'], ['kubectl auth can-i create pods --as=system:serviceaccount:<ns>:<sa> -n <ns>', 'can this account run pods?'], ['kubectl config use-context <name>', 'switch identity in kubeconfig']] }
  ]
};

const KS1 = { title: 'Who is calling', desc: 'Stage 1. The threat model, authentication by certificate and token, RBAC, and the permissions that quietly equal cluster-admin.', lessons: [KS1_threat, KS1_authn, KS1_rbac, KS1_escalate] };

;
// Module 2: what may run. Pod Security Admission, ValidatingAdmissionPolicy and the pod securityContext. Every top-level name starts with KS2_.
// Uses the shared simulator in kssim.js (KS0_*). Messages were compared with a kind cluster (API server v1.37.0), December 2026.

/* ---------- Lesson 5: Pod Security Admission ---------- */
function KS2_psaWorld() {
  return KS0_new({ ns: { dev: {} }, nsLabels: { dev: { 'kubernetes.io/metadata.name': 'dev' } } });
}
const KS2_psa = {
  id: 'ks-psa', title: 'Pod Security Admission', mins: 10, needs: 'ks-escalate',
  goal: 'switch on a Pod Security level for a namespace with labels, and read the error when a pod breaks it.',
  cards: [
    { t: 'read', h: 'Anyone with `create pods` can start a privileged pod',
      body: 'RBAC says who may create pods. It does not say what the pod may ask for: `privileged: true`, `hostNetwork`, a `hostPath` of `/etc`. A pod like that can take over its node.\n\n[[Pod Security Admission]] (PSA) is a built-in [[admission controller]]. It reads three **labels on a namespace** and checks each new pod against one of three [[Pod Security Standards]]: **privileged** (anything goes), **baseline** (blocks known escalations) and **restricted** (current hardening best practice).',
      points: ['`pod-security.kubernetes.io/enforce=<level>`: reject violating pods', '`.../audit=<level>`: allow, but record it in the audit log', '`.../warn=<level>`: allow, but show the user a warning', 'Optional `…-version=v1.38` pins the rules to a release; the default is `latest`'] },
    { t: 'viz', h: 'The three modes on one namespace', body: 'A pod request meets the labels of its namespace.', size: [800, 380],
      nodes: {
        usr: { x: 90, y: 190, label: 'kubectl apply', sub: 'pod web', w: 130, kind: 'a' },
        psa: { x: 340, y: 190, label: 'PodSecurity', sub: 'admission', w: 140, kind: 'b' },
        ns: { x: 340, y: 60, label: 'namespace dev', sub: 'enforce=restricted', w: 190, kind: 'n' },
        pod: { x: 640, y: 80, label: 'Pod running', w: 130, kind: 'c', state: 'off' },
        rej: { x: 640, y: 190, label: 'Rejected', w: 130, kind: 'e', state: 'off' },
        log: { x: 640, y: 300, label: 'Audit log', w: 130, kind: 'd', state: 'off' }
      },
      edges: [['usr', 'psa', { dash: true }], ['ns', 'psa', { dash: true }]],
      steps: [
        { cap: 'The namespace carries a label per mode. `enforce=restricted` is set; it names the level to check against.', do: [['set', 'ns', { state: 'active' }]] },
        { cap: 'A pod request passes authentication, authorization and then reaches PodSecurity admission.', do: [['send', 'usr', 'psa', 'create pod']] },
        { cap: 'The pod runs as root with no seccomp profile. It violates `restricted`, and the mode is `enforce`, so it is rejected.', do: [['send', 'psa', 'rej', 'Forbidden', 'bad'], ['set', 'rej', { state: 'bad' }]] },
        { cap: 'With `warn=restricted` the same pod would be admitted, and kubectl would print a warning.', do: [['send', 'psa', 'pod', 'created + warning'], ['set', 'pod', { state: 'warn' }]] },
        { cap: 'With `audit=restricted` it is admitted and an audit annotation is added to the event in the audit log.', do: [['send', 'psa', 'log', 'annotation'], ['set', 'log', { state: 'ok' }]] },
        { cap: 'A Deployment is not a pod. `enforce` checks pods, so the Deployment is created and its ReplicaSet fails to make pods.', do: [['note', 'psa', 'enforce = pods only']] }
      ],
      predict: { at: 3, q: 'You apply a Deployment with a root container into a namespace with `enforce=restricted`. What do you see?', options: ['The Deployment is created; its ReplicaSet cannot create pods and reports FailedCreate', 'kubectl rejects the Deployment immediately', 'The pods run but with a warning', 'The Deployment is created and runs as root'], answer: 0, why: 'enforce applies to Pod objects only. The Deployment itself is accepted (`0/1` ready), and the ReplicaSet\'s events show: Error creating: pods … is forbidden: violates PodSecurity. The `warn` and `audit` modes do look at workload resources, which is why teams use them first.' } },
    { t: 'quiz', q: 'You label a namespace `pod-security.kubernetes.io/enforce=restricted` while an old non-compliant pod is already running in it. What happens to that pod?',
      options: ['It keeps running; kubectl prints a warning, and new pods are checked', 'It is evicted at once', 'It is restarted with a restricted securityContext', 'The label is refused'], answer: 0,
      why: 'PSA checks pods at admission, so existing pods are not touched. kubectl lists the existing violators in a warning. That makes "label, then fix" safe, but a restart will then be rejected.',
      whyNot: { 1: 'PSA never evicts pods. It only gates admission.', 2: 'Kubernetes never rewrites a securityContext for you.', 3: 'The label is valid, and the API server accepts it.' } },
    { t: 'cmds', list: ['kubectl label', 'kubectl apply', 'kubectl get', 'cat'], body: 'In the lab, files such as `web.yaml` and `debug.yaml` are in the current directory. Use `cat` to read them.' },
    { t: 'play', kind: 'terminal', h: 'Try it: enforce restricted and meet the error',
      body: 'Namespace `dev` has no Pod Security labels yet. Turn on `restricted`, watch a normal pod fail, then apply one that passes.', size: [800, 250],
      welcome: 'Files here: web.yaml, debug.yaml, web-hardened.yaml, multi.yaml. Real kubectl messages from a v1.37 API server.',
      init: () => KS2_psaWorld(),
      cmds: KS0_cmds(),
      try: ['cat web.yaml', 'kubectl label ns dev pod-security.kubernetes.io/enforce=restricted', 'kubectl apply -f web.yaml -n dev', 'kubectl apply -f debug.yaml -n dev', 'cat web-hardened.yaml', 'kubectl apply -f web-hardened.yaml -n dev', 'kubectl get pods -n dev', 'kubectl label ns dev pod-security.kubernetes.io/enforce=baseline --overwrite', 'kubectl apply -f multi.yaml -n dev', 'kubectl label ns dev pod-security.kubernetes.io/enforce=strict --overwrite', 'kubectl get ns --show-labels'],
      view: s => {
        const L = s.nsLabels.dev || {}, lv = m => L['pod-security.kubernetes.io/' + m] || 'none';
        return {
          nodes: {
            ns: { x: 130, y: 90, label: 'namespace dev', sub: `enforce=${lv('enforce')}`, w: 200, kind: 'n', state: lv('enforce') === 'none' ? 'off' : 'active' },
            ok: { x: 420, y: 60, label: 'pods admitted', sub: String(Object.keys(s.pods).length), w: 150, kind: 'c', state: Object.keys(s.pods).length ? 'ok' : 'off' },
            no: { x: 420, y: 140, label: 'pods rejected', sub: String(s.admitDenied || 0), w: 150, kind: 'e', state: s.admitDenied ? 'bad' : 'off' }
          },
          edges: [['ns', 'ok', { dash: true }], ['ns', 'no', { dash: true }]],
          vars: { warn: lv('warn'), audit: lv('audit') }
        };
      },
      goals: [
        { text: 'Set `enforce=restricted` on namespace dev', check: s => (s.nsLabels.dev || {})['pod-security.kubernetes.io/enforce'] === 'restricted', solve: ['kubectl label ns dev pod-security.kubernetes.io/enforce=restricted'] },
        { text: 'Apply `web.yaml` and read which settings the pod is missing', check: s => (s.admitDenied || 0) >= 1, solve: ['kubectl apply -f web.yaml -n dev'] },
        { text: 'Apply `web-hardened.yaml`: the same pod, with the settings added, is admitted', check: s => !!s.pods['dev/web'] && !!(s.pods['dev/web'].spec.securityContext || {}).runAsNonRoot, solve: ['kubectl apply -f web-hardened.yaml -n dev'] }
      ],
      hints: ['The label is `pod-security.kubernetes.io/enforce=restricted`.', 'The error lists every missing field, so you can fix them all at once.', '`cat web-hardened.yaml` shows what was added: runAsNonRoot, seccompProfile, allowPrivilegeEscalation and capabilities.'],
      done: 'Try `enforce=baseline --overwrite` next, then apply `debug.yaml`. Baseline stops only the dangerous settings (privileged, hostNetwork), so web.yaml would pass but debug.yaml would not.' },
    { t: 'read', h: 'Roll it out without breaking production',
      body: 'Switch `enforce` on blindly and every old Deployment starts failing at the next rollout. Instead, climb a ladder:\n\n1. Set `warn` and `audit` to the target level. Deploy as usual and read the warnings.\n2. Fix the manifests. Preview the effect with `kubectl label --dry-run=server --overwrite ns --all pod-security.kubernetes.io/enforce=baseline`.\n3. Turn on `enforce=baseline`, then `restricted`, per namespace.',
      code: 'kubectl label ns payments \\\n  pod-security.kubernetes.io/warn=restricted \\\n  pod-security.kubernetes.io/audit=restricted\n# later\nkubectl label ns payments pod-security.kubernetes.io/enforce=restricted --overwrite', lang: 'bash' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** exempting a controller\'s service account (such as the ReplicaSet controller) to "make a Deployment work". The docs warn this exempts everyone who can create that workload.\n\n**Best practice:** exempt only whole system namespaces such as `kube-system`, by name, in the admission configuration (`exemptions.namespaces`, `usernames`, `runtimeClassNames`). Give every other namespace a level. PSA has fixed levels; when you need a custom rule (like "no `:latest` tags"), add a [[ValidatingAdmissionPolicy]].' },
    { t: 'quiz', kind: 'fill', q: 'Complete the label that **rejects** pods that break the level: `pod-security.kubernetes.io/____=restricted`', answer: ['enforce'], placeholder: 'mode', why: '`enforce` rejects, `warn` shows a warning and `audit` writes an audit annotation. The three can have different levels on one namespace.' },
    { t: 'recap', points: ['[[Pod Security Admission]] is built in: labels on a namespace pick a level (privileged, baseline, restricted) per mode.', '`enforce` rejects, `warn` warns the user, `audit` annotates the audit log.', '`enforce` checks pods only; a Deployment is accepted and its ReplicaSet fails. Existing pods keep running.', 'Roll out with `warn` and `audit` first, then `enforce`.'],
      cheat: [['kubectl label ns <ns> pod-security.kubernetes.io/enforce=restricted', 'turn it on'], ['kubectl label ns <ns> pod-security.kubernetes.io/warn=restricted pod-security.kubernetes.io/audit=restricted', 'preview mode'], ['kubectl label --dry-run=server --overwrite ns --all pod-security.kubernetes.io/enforce=baseline', 'which namespaces would break?'], ['kubectl get ns --show-labels', 'see every namespace\'s labels']] }
  ]
};

/* ---------- Lesson 6: ValidatingAdmissionPolicy ---------- */
function KS2_vapWorld() {
  return KS0_new({ ns: { tagged: {}, teamns: {} }, nsLabels: { tagged: { 'kubernetes.io/metadata.name': 'tagged', policy: 'tags' }, teamns: { 'kubernetes.io/metadata.name': 'teamns', policy: 'team' } } });
}
const KS2_vap = {
  id: 'ks-vap', title: 'ValidatingAdmissionPolicy with CEL', mins: 10, needs: 'ks-psa',
  goal: 'write a policy and a binding that reject pods by a rule of your own, and explain why the binding matters.',
  cards: [
    { t: 'read', h: 'Pod Security has no rule for "no :latest tags"',
      body: 'PSA has fixed levels. Your own rules ("images need a tag", "every pod has a team label", "only approved service accounts") need an [[admission controller]] you control. The classic answer was a webhook: a server you run, called on every request.\n\n[[ValidatingAdmissionPolicy]] (VAP) runs inside the API server instead. You write the rule in [[CEL]], the Common Expression Language, and Kubernetes evaluates it in-process: no extra server, no network call, and `failurePolicy` that works when nothing else is running.',
      points: ['`ValidatingAdmissionPolicy`: what to check (matchConstraints + validations in CEL)', '`ValidatingAdmissionPolicyBinding`: where to apply it, and what to do (`validationActions`)', '`Deny`, `Warn` and `Audit` can be combined'] },
    { t: 'viz', h: 'Where admission sits in a request', body: 'Every write passes through the same chain, in this order.', size: [800, 360],
      nodes: {
        a1: { x: 80, y: 110, label: 'Authenticate', w: 120, kind: 'a' },
        a2: { x: 230, y: 110, label: 'Authorize', sub: 'RBAC', w: 120, kind: 'a' },
        a3: { x: 380, y: 110, label: 'Mutating', sub: 'admission', w: 120, kind: 'b' },
        a4: { x: 530, y: 110, label: 'Validating', sub: 'PSA · VAP · webhooks', w: 150, kind: 'b' },
        a5: { x: 700, y: 110, label: 'etcd', sub: 'stored', w: 100, kind: 'n' },
        pol: { x: 530, y: 260, label: 'Policy', sub: 'CEL rule', w: 130, kind: 'c', state: 'off' },
        bind: { x: 700, y: 260, label: 'Binding', sub: 'Deny', w: 130, kind: 'd', state: 'off' }
      },
      edges: [['a1', 'a2'], ['a2', 'a3'], ['a3', 'a4'], ['a4', 'a5']],
      steps: [
        { cap: 'A pod create arrives. First the API server asks who you are, then whether RBAC allows `create pods`.', do: [['send', 'a1', 'a2', 'who?'], ['set', 'a2', { state: 'ok' }]] },
        { cap: 'Mutating admission may change the object (defaults, injected sidecars). Validating admission can only say yes or no.', do: [['send', 'a2', 'a3', 'pod'], ['set', 'a3', { state: 'active' }]] },
        { cap: 'The policy holds a [[CEL]] rule, here: every image has a tag that is not `:latest`.', do: [['set', 'pol', { state: 'active' }]] },
        { cap: 'A policy alone does nothing. A binding says where it applies (a namespace selector) and what to do.', do: [['set', 'bind', { state: 'active' }], ['link', 'pol', 'bind', { dash: true }]] },
        { cap: 'The pod uses `nginx:latest`, the rule is false, and the binding says Deny. The request ends here.', do: [['send', 'a4', 'a5', 'nginx:latest', 'bad'], ['set', 'a4', { state: 'bad' }], ['set', 'a5', { state: 'off' }]] },
        { cap: 'A pod with `nginx:1.27` passes every check and is written to etcd.', do: [['set', 'a4', { state: 'ok' }], ['send', 'a4', 'a5', 'nginx:1.27'], ['set', 'a5', { state: 'ok' }]] }
      ],
      predict: { at: 4, q: 'You apply the policy but forget the binding. What happens to a pod with `nginx:latest`?', options: ['It is admitted: a policy without a binding is not enforced', 'It is denied by default', 'The API server rejects the policy', 'It is admitted with a warning'], answer: 0, why: 'A ValidatingAdmissionPolicy is only a definition. Nothing is checked until a ValidatingAdmissionPolicyBinding selects objects and sets `validationActions`.' } },
    { t: 'quiz', q: 'Which `validationActions` value lets the request through but shows the user a warning?',
      options: ['Warn', 'Deny', 'Audit', 'Allow'], answer: 0,
      why: '`Warn` returns a warning header to the user, `Audit` adds an annotation to the audit event, and `Deny` rejects the request. `Warn` and `Audit` can be combined to trial a policy.',
      whyNot: { 1: '`Deny` rejects the request.', 2: '`Audit` records an audit annotation but gives the user no warning.', 3: 'There is no `Allow` action; a request that passes every check is simply allowed.' } },
    { t: 'cmds', list: ['kubectl apply', 'kubectl get', 'kubectl run', 'kubectl delete', 'cat'], body: 'In the lab, namespace `tagged` has the label `policy=tags`, which the binding selects. `no-latest-policy-only.yaml` has just the policy; `no-latest.yaml` has policy and binding.' },
    { t: 'play', kind: 'terminal', h: 'Try it: a policy, then a binding',
      body: 'Apply only the policy and see a `:latest` pod slip through. Then add the binding, and the same image is rejected.', size: [800, 250],
      welcome: 'Files: no-latest-policy-only.yaml, no-latest.yaml, require-team.yaml (Warn), require-team-deny.yaml. Namespaces: tagged (policy=tags), teamns (policy=team).',
      init: () => KS2_vapWorld(),
      cmds: KS0_cmds(),
      try: ['cat no-latest.yaml', 'kubectl apply -f no-latest-policy-only.yaml', 'kubectl run a --image=nginx:latest -n tagged', 'kubectl apply -f no-latest.yaml', 'kubectl get validatingadmissionpolicy', 'kubectl get validatingadmissionpolicybinding', 'kubectl run b --image=nginx:latest -n tagged', 'kubectl run c --image=nginx -n tagged', 'kubectl run d --image=nginx:1.27 -n tagged', 'kubectl delete validatingadmissionpolicybinding no-latest-tag-binding', 'kubectl apply -f require-team.yaml', 'kubectl run t1 --image=nginx:1.27 -n teamns', 'kubectl apply -f require-team-deny.yaml', 'kubectl run t3 --image=nginx:1.27 -n teamns'],
      view: s => ({
        nodes: {
          pol: { x: 120, y: 80, label: 'Policy', sub: s.vaps.length ? s.vaps[0].metadata.name : 'none', w: 170, kind: 'c', state: s.vaps.length ? 'ok' : 'off' },
          bind: { x: 120, y: 160, label: 'Binding', sub: s.vapbs.length ? s.vapbs[0].spec.validationActions.join(',') : 'none', w: 170, kind: 'd', state: s.vapbs.length ? 'ok' : 'off' },
          ok: { x: 430, y: 80, label: 'pods admitted', sub: String(Object.keys(s.pods).length), w: 160, kind: 'c', state: Object.keys(s.pods).length ? 'ok' : 'off' },
          no: { x: 430, y: 160, label: 'pods denied', sub: String(s.admitDenied || 0), w: 160, kind: 'e', state: s.admitDenied ? 'bad' : 'off' }
        },
        edges: [['pol', 'bind', { dash: true }], ['bind', 'no', { dash: true }]]
      }),
      goals: [
        { text: 'Apply only the policy, then create a pod with `nginx:latest`: it is admitted', check: s => s.vaps.length > 0 && s.vapbs.length === 0 && !!s.pods['tagged/a'], solve: ['kubectl apply -f no-latest-policy-only.yaml', 'kubectl run a --image=nginx:latest -n tagged'] },
        { text: 'Apply the policy with its binding, then try `nginx:latest` again: denied', check: s => s.vapbs.length > 0 && (s.admitDenied || 0) >= 1, solve: ['kubectl apply -f no-latest.yaml', 'kubectl run b --image=nginx:latest -n tagged'] },
        { text: 'Fix the pod: an explicit tag such as `nginx:1.27` is admitted', check: s => Object.values(s.pods).some(p => p.metadata.namespace === 'tagged' && p.spec.containers[0].image === 'nginx:1.27'), solve: ['kubectl run d --image=nginx:1.27 -n tagged'] }
      ],
      hints: ['`cat no-latest-policy-only.yaml`, apply it, then `kubectl run a --image=nginx:latest -n tagged`.', '`kubectl apply -f no-latest.yaml` adds the binding. The second run must use a new pod name.', 'An image with no tag at all (`nginx`) also fails, because the rule needs a `:` in the image.'],
      done: 'The denial text names the policy and the binding: `ValidatingAdmissionPolicy \'no-latest-tag\' with binding \'no-latest-tag-binding\' denied request: …`. That makes it easy to find which rule said no.' },
    { t: 'read', h: 'Reading the CEL',
      body: '`object` is the request\'s object. CEL has `all()`, `exists()`, `has()` and string methods, and no loops or side effects, so it always terminates. A few other variables exist, such as `oldObject`, `request` and `params`.\n\nUse `message` for a fixed text or `messageExpression` for one built from the object. Bad expressions are type-checked by the API server, and the result goes into the policy\'s `status.typeChecking`.',
      code: 'validations:\n- expression: "object.spec.containers.all(c, !c.image.endsWith(\':latest\') && c.image.contains(\':\'))"\n  message: "every container image must use an explicit tag, not :latest"\n- expression: "has(object.metadata.labels) && \'team\' in object.metadata.labels"\n  messageExpression: "\'pod \' + object.metadata.name + \' needs a team label\'"', lang: 'YAML' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** shipping a policy straight to `Deny` on every namespace, or forgetting the binding (so nothing is enforced and nobody notices).\n\n**Best practice:** bind with `[Warn, Audit]` first, read the results, then switch the binding to `[Deny]`. Select namespaces with a `namespaceSelector` so system namespaces stay out. Keep `failurePolicy: Fail` for security rules, and test with `kubectl apply --dry-run=server`.\n\nThis is also the fix for the pod-as-any-service-account path from the last module: one rule can require that pods use only approved service accounts.' },
    { t: 'quiz', kind: 'order', q: 'Put the admission chain for a write request in order.',
      items: ['Authentication', 'Authorization (RBAC)', 'Mutating admission', 'Validating admission (PSA, VAP, webhooks)', 'Stored in etcd'],
      why: 'Authn and authz come first. Mutating admission may change the object, then validating admission has the final say before it is persisted.' },
    { t: 'recap', points: ['[[ValidatingAdmissionPolicy]] runs [[CEL]] rules inside the API server, with no webhook to run.', 'A policy defines the rule; a binding chooses where it applies and `validationActions` (`Deny`, `Warn`, `Audit`).', 'A policy without a binding enforces nothing.', 'Trial with `Warn,Audit`, then `Deny`. Admission runs after RBAC.'],
      cheat: [['kubectl apply -f policy.yaml', 'policy and binding in one file'], ['kubectl get validatingadmissionpolicy', 'list policies'], ['kubectl get validatingadmissionpolicybinding', 'list bindings'], ['kubectl apply -f policy.yaml --dry-run=server', 'test without changing anything']] }
  ]
};

/* ---------- Lesson 7: the pod securityContext (code) ---------- */
const KS2_POD = (sc, c) => ({ spec: Object.assign({ containers: [{ name: 'web', image: 'busybox:1.37' }] }, sc ? { securityContext: sc } : {}), ...(c ? { _c: c } : {}) });
const KS2_HARD = { allowPrivilegeEscalation: false, capabilities: { drop: ['ALL'] }, runAsNonRoot: true, seccompProfile: { type: 'RuntimeDefault' } };
const KS2_t = (s, pod) => { try { const r = s.api && s.api.violations && s.api.violations(JSON.parse(JSON.stringify(pod))); return Array.isArray(r) ? [...r].sort() : null; } catch (e) { return null; } };
const KS2_eq = (a, b) => !!a && JSON.stringify(a) === JSON.stringify([...b].sort());
const KS2_FOUR = ['allowPrivilegeEscalation', 'capabilities', 'runAsNonRoot', 'seccompProfile'];
function KS2_okBare(s) {
  return KS2_eq(KS2_t(s, { spec: { containers: [{ name: 'web' }] } }), KS2_FOUR)
    && KS2_eq(KS2_t(s, { spec: { containers: [{ name: 'web', securityContext: { privileged: true } }] } }), [...KS2_FOUR, 'privileged']);
}
function KS2_okClean(s) {
  return KS2_eq(KS2_t(s, { spec: { securityContext: { runAsNonRoot: true, seccompProfile: { type: 'RuntimeDefault' } }, containers: [{ name: 'web', securityContext: { allowPrivilegeEscalation: false, capabilities: { drop: ['ALL'] } } }] } }), [])
    && KS2_eq(KS2_t(s, { spec: { containers: [{ name: 'web', securityContext: { runAsNonRoot: true } }] } }), ['allowPrivilegeEscalation', 'capabilities', 'seccompProfile']);
}
function KS2_okScope(s) {
  const hardC = { allowPrivilegeEscalation: false, capabilities: { drop: ['ALL'] }, runAsNonRoot: true, seccompProfile: { type: 'RuntimeDefault' } };
  return KS2_eq(KS2_t(s, { spec: { securityContext: { runAsNonRoot: true }, containers: [{ name: 'web', securityContext: { runAsNonRoot: false, allowPrivilegeEscalation: false, capabilities: { drop: ['ALL'] }, seccompProfile: { type: 'RuntimeDefault' } } }] } }), ['runAsNonRoot'])
    && KS2_eq(KS2_t(s, { spec: { containers: [{ name: 'a', securityContext: hardC }, { name: 'b', securityContext: Object.assign({}, hardC, { capabilities: { drop: ['NET_RAW'] } }) }] } }), ['capabilities'])
    && KS2_eq(KS2_t(s, { spec: { initContainers: [{ name: 'init' }], containers: [{ name: 'a', securityContext: hardC }] } }), KS2_FOUR);
}
const KS2_SOLVED = `function violations(pod) {
  const spec = pod.spec, podSc = spec.securityContext || {}, found = new Set();
  for (const c of [...(spec.initContainers || []), ...spec.containers]) {
    const sc = c.securityContext || {};
    if (sc.privileged) found.add('privileged');
    if (sc.allowPrivilegeEscalation !== false) found.add('allowPrivilegeEscalation');
    if (!((sc.capabilities || {}).drop || []).includes('ALL')) found.add('capabilities');
    const nonRoot = sc.runAsNonRoot !== undefined ? sc.runAsNonRoot : podSc.runAsNonRoot;
    if (nonRoot !== true) found.add('runAsNonRoot');
    const type = (sc.seccompProfile || podSc.seccompProfile || {}).type;
    if (type !== 'RuntimeDefault' && type !== 'Localhost') found.add('seccompProfile');
  }
  return [...found].sort();
}`;
const KS2_ctx = {
  id: 'ks-context', title: 'The pod securityContext', mins: 11, needs: 'ks-vap',
  goal: 'harden a container with the five securityContext settings that matter, and write the check that finds a pod missing them.',
  cards: [
    { t: 'read', h: 'The pod runs as root. Does it matter?',
      body: 'The [[securityContext]] decides what the process inside a container may do on the node. Without it a container runs as the image says (often root), can gain more privileges than its parent, keeps a default set of Linux [[capabilities]] and may call almost any system call.\n\nFive settings close most of that. They are also what the **restricted** Pod Security level checks:',
      points: ['`runAsNonRoot: true` (and a `runAsUser`): the process may not be uid 0', '`allowPrivilegeEscalation: false`: no setuid tricks to gain rights', '`capabilities.drop: ["ALL"]`: start from no extra Linux powers', '`seccompProfile.type: RuntimeDefault`: block rarely needed system calls', '`readOnlyRootFilesystem: true`: no writes to the image (good practice, not required by restricted)'] },
    { t: 'viz', h: 'One setting at a time', body: 'A web container, hardened step by step. Each step blocks a thing an attacker would try.', size: [800, 380],
      nodes: {
        pod: { x: 190, y: 190, label: 'Container', sub: 'nginx as root', w: 170, kind: 'c', state: 'bad' },
        a1: { x: 560, y: 50, label: 'run as uid 0', w: 220, kind: 'n', state: 'off' },
        a2: { x: 560, y: 120, label: 'gain new privileges', w: 220, kind: 'n', state: 'off' },
        a3: { x: 560, y: 190, label: 'use CAP_NET_RAW etc.', w: 220, kind: 'n', state: 'off' },
        a4: { x: 560, y: 260, label: 'write to /bin', w: 220, kind: 'n', state: 'off' },
        a5: { x: 560, y: 330, label: 'rare syscalls', w: 220, kind: 'n', state: 'off' }
      },
      edges: [['pod', 'a1', { dash: true }], ['pod', 'a2', { dash: true }], ['pod', 'a3', { dash: true }], ['pod', 'a4', { dash: true }], ['pod', 'a5', { dash: true }]],
      steps: [
        { cap: 'With no securityContext all five attacks are open.', do: [['set', 'a1', { state: 'bad' }], ['set', 'a2', { state: 'bad' }], ['set', 'a3', { state: 'bad' }], ['set', 'a4', { state: 'bad' }], ['set', 'a5', { state: 'bad' }]] },
        { cap: '`runAsNonRoot: true` plus `runAsUser: 10001`: the process is no longer uid 0.', do: [['set', 'a1', { state: 'ok' }], ['set', 'pod', { sub: 'uid 10001', state: 'warn' }]] },
        { cap: 'If the image only works as root, the pod stays in `CreateContainerConfigError`. The setting fails loudly, which is what you want.', do: [['note', 'pod', 'CreateContainerConfigError']] },
        { cap: '`allowPrivilegeEscalation: false` sets no_new_privs: a setuid binary cannot raise the process\'s rights.', do: [['set', 'a2', { state: 'ok' }]] },
        { cap: '`capabilities.drop: ["ALL"]` removes the default Linux capabilities. Add back only what you need, such as NET_BIND_SERVICE.', do: [['set', 'a3', { state: 'ok' }]] },
        { cap: '`readOnlyRootFilesystem: true`: writes to the image fail with "Read-only file system". Mount an emptyDir where the app must write.', do: [['set', 'a4', { state: 'ok' }]] },
        { cap: '`seccompProfile: RuntimeDefault` filters system calls with the container runtime\'s default profile.', do: [['set', 'a5', { state: 'ok' }], ['set', 'pod', { state: 'ok', sub: 'hardened' }]] }
      ],
      predict: { at: 2, q: 'You set `runAsNonRoot: true` on a pod whose image runs as root (uid 0) and set no `runAsUser`. What happens?', options: ['The pod is created, then stuck in CreateContainerConfigError', 'Kubernetes silently picks a non-root uid', 'The API server rejects the pod', 'It runs as root anyway'], answer: 0, why: 'The kubelet checks the image\'s user before starting. The event reads: "container has runAsNonRoot and image will run as root". Fix it with a non-root image or `runAsUser`.' } },
    { t: 'quiz', q: 'Does the **restricted** Pod Security level require `readOnlyRootFilesystem: true`?',
      options: ['No: it is good practice, but restricted does not check it', 'Yes, it is the first thing restricted checks', 'Only for init containers', 'Only when the pod has a hostPath volume'], answer: 0,
      why: 'Restricted requires non-root, no privilege escalation, dropping ALL capabilities, a seccomp profile and limited volume types. A read-only root filesystem is worth adding yourself.',
      whyNot: { 1: 'It is not in the restricted checks.', 2: 'There is no special rule for init containers here.', 3: 'hostPath volumes are rejected by restricted regardless.' } },
    { t: 'play', kind: 'code', h: 'Try it: write the check',
      body: 'Write `violations(pod)`: return the names of the settings a pod is missing, sorted. Use the names `allowPrivilegeEscalation`, `capabilities`, `runAsNonRoot`, `seccompProfile`, and `privileged` (a privileged container is a violation). The checks run real pods through it.', size: [800, 230],
      starter: 'function violations(pod) {\n  // pod looks like { spec: { securityContext: {...}, containers: [{ name, securityContext: {...} }] } }\n  const found = [];\n  const c = pod.spec.containers[0].securityContext || {};\n  if (c.privileged) found.push("privileged");\n  // TODO: allowPrivilegeEscalation must be false\n  // TODO: capabilities.drop must include "ALL"\n  // TODO: runAsNonRoot must be true, on the container or the pod\n  // TODO: seccompProfile.type must be RuntimeDefault or Localhost\n  // TODO: check initContainers and every container, not just the first\n  return found.sort();\n}\n\nconsole.log(violations({ spec: { containers: [{ name: "web" }] } }));',
      expose: ['violations'],
      view: s => ({
        nodes: {
          fn: { x: 120, y: 100, label: 'violations(pod)', w: 170, shape: 'pill', kind: 'b', state: KS2_okBare(s) && KS2_okClean(s) && KS2_okScope(s) ? 'ok' : undefined },
          t1: { x: 520, y: 40, label: 'bare pod → 4 findings', w: 250, kind: 'c', state: KS2_okBare(s) ? 'ok' : 'off' },
          t2: { x: 520, y: 100, label: 'hardened → none', w: 250, kind: 'c', state: KS2_okClean(s) ? 'ok' : 'off' },
          t3: { x: 520, y: 160, label: 'pod-level, override, init', w: 250, kind: 'c', state: KS2_okScope(s) ? 'ok' : 'off' }
        },
        edges: [['fn', 't1', { dash: !KS2_okBare(s) }], ['fn', 't2', { dash: !KS2_okClean(s) }], ['fn', 't3', { dash: !KS2_okScope(s) }]]
      }),
      goals: [
        { text: 'A bare pod gets all four restricted findings, and `privileged: true` adds a fifth', check: KS2_okBare, solve: [KS2_SOLVED] },
        { text: 'A hardened pod gets none, and a pod with only runAsNonRoot gets the other three', check: KS2_okClean, solve: [KS2_SOLVED] },
        { text: 'Pod-level settings count, a container can override them, and every container and init container is checked', check: KS2_okScope, solve: [KS2_SOLVED] }
      ],
      hints: ['Use a `Set` so a setting is reported once, even if two containers miss it.', 'Read the container\'s own value first, then fall back to `pod.spec.securityContext`.', 'Loop over `[...(spec.initContainers || []), ...spec.containers]`.'],
      done: 'This is, in miniature, what the Pod Security admission controller does. Real PSA also checks volumes, host namespaces and ports, as the earlier error messages showed.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `privileged: true` "because the app needs permissions", or `runAsUser: 0`. Another is adding `SYS_ADMIN` to fix one error, which is close to privileged.\n\n**Best practice:** start from `drop: ["ALL"]`, add back the single capability you need, mount an `emptyDir` for scratch space, and set `runAsNonRoot` with a numeric `runAsUser` so the kubelet can check it. Add `readOnlyRootFilesystem` and `seccompProfile: RuntimeDefault` to every pod template, ideally through a Helm chart default.',
      code: 'securityContext:               # pod level\n  runAsNonRoot: true\n  runAsUser: 10001\n  seccompProfile: { type: RuntimeDefault }\ncontainers:\n- name: web\n  securityContext:             # container level\n    allowPrivilegeEscalation: false\n    readOnlyRootFilesystem: true\n    capabilities: { drop: ["ALL"] }', lang: 'YAML' },
    { t: 'quiz', kind: 'multi', q: 'Which settings does the **restricted** Pod Security level check? Pick all.',
      options: ['`allowPrivilegeEscalation` is false', 'Capabilities drop `ALL`', '`readOnlyRootFilesystem` is true', 'A seccomp profile of RuntimeDefault or Localhost'], answer: [0, 1, 3],
      why: 'Restricted requires those three, plus runAsNonRoot and limited volume types. `readOnlyRootFilesystem` is recommended but not checked.',
      whyNot: { 2: 'It is good hardening, but the restricted level does not require it.' } },
    { t: 'recap', points: ['The [[securityContext]] limits what a container process can do on the node.', 'Five settings: `runAsNonRoot`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`, `seccompProfile: RuntimeDefault`, `readOnlyRootFilesystem`.', 'Pod-level values are defaults; a container\'s own value overrides them.', '`runAsNonRoot` on a root image fails at start with CreateContainerConfigError.'],
      cheat: [['kubectl exec <pod> -- id', 'which uid is the process?'], ['kubectl exec <pod> -- touch /x', '"Read-only file system" proves readOnlyRootFilesystem'], ['kubectl describe pod <pod>', 'events show runAsNonRoot failures'], ['kubectl get pod <pod> -o jsonpath=\'{.spec.containers[0].securityContext}\'', 'see the effective settings']] }
  ]
};

const KS2 = { title: 'What may run', desc: 'Stage 2. Pod Security Admission, your own rules with ValidatingAdmissionPolicy and CEL, and the securityContext that hardens every container.', lessons: [KS2_psa, KS2_vap, KS2_ctx] };

;
// Module 3: traffic, secrets and the supply chain. NetworkPolicy, Secrets and encryption at rest, image digests, signatures and SBOMs. Every top-level name starts with KS3_.
// Uses the shared simulator in kssim.js (KS0_*). Network results, kubectl messages and cosign errors were compared with a kind cluster (API server v1.37.0)
// and cosign v3.1.7, December 2026. Encryption and KMS facts come from kubernetes.io (encrypt-data, kms-provider).

/* ---------- Lesson 8: NetworkPolicy ---------- */
function KS3_netWorld() {
  const pod = (ns, name, app) => ({ metadata: { name, namespace: ns, labels: { app } }, spec: { containers: [{ name, image: name === 'api' ? 'nginx:1.27' : 'busybox:1.37' }] }, age: '2d' });
  return KS0_new({
    ns: { shop: {}, other: {} }, nsLabels: { shop: { 'kubernetes.io/metadata.name': 'shop' }, other: { 'kubernetes.io/metadata.name': 'other', team: 'partner' }, 'kube-system': { 'kubernetes.io/metadata.name': 'kube-system' } },
    pods: { 'shop/api': pod('shop', 'api', 'api'), 'shop/client': pod('shop', 'client', 'client'), 'shop/stranger': pod('shop', 'stranger', 'stranger'), 'other/outsider': pod('other', 'outsider', 'client'), 'other/outsider2': pod('other', 'outsider2', 'other') }
  });
}
const KS3_CALLERS = [['shop/client', 'client', 'http://api'], ['shop/stranger', 'stranger', 'http://api'], ['other/outsider', 'outsider', 'http://api.shop.svc'], ['other/outsider2', 'outsider2', 'http://api.shop.svc']];
const KS3_reach = (s, key) => !!KS0_wget(s, key, KS3_CALLERS.find(c => c[0] === key)[2]).ok;
const KS3_wl = (s, from) => (s.wgetLog || []).filter(x => x.from === from);
const KS3_net = {
  id: 'ks-netpol', title: 'NetworkPolicy: default deny and the AND/OR trap', mins: 12, needs: 'ks-context',
  goal: 'lock a namespace down with a default-deny policy, open exactly the paths you need (DNS included), and avoid the namespaceSelector/podSelector trap.',
  cards: [
    { t: 'read', h: 'Every pod can talk to every pod',
      body: 'Out of the box, any pod can reach any other pod, in any namespace. A compromised pod can scan the whole cluster.\n\nA [[NetworkPolicy]] selects pods and lists the traffic allowed to or from them. The moment a pod is selected by a policy for a direction ([[ingress]] = in, [[egress]] = out), everything not allowed by some policy is dropped for it. Policies only **add** allowed paths, and they only work if your [[CNI]] plugin enforces them: otherwise they are accepted and silently ignored.',
      points: ['`podSelector: {}` selects every pod in the policy\'s namespace', 'A policy with no `ingress` rules and `policyTypes: [Ingress]` is a **default deny**', 'Allow rules are a union: any matching rule lets the traffic in or out', 'If you omit `policyTypes`, Ingress is always set and Egress only when `egress` is given'] },
    { t: 'viz', h: 'Deny everything, then open one door', body: 'Three pods in `shop`, and one client in another namespace.', size: [800, 380],
      nodes: {
        cl: { x: 100, y: 90, label: 'client', sub: 'app=client', w: 120, kind: 'a' },
        st: { x: 100, y: 190, label: 'stranger', sub: 'app=stranger', w: 120, kind: 'e' },
        api: { x: 440, y: 140, label: 'api', sub: 'app=api · port 80', w: 140, kind: 'c' },
        dns: { x: 440, y: 310, label: 'kube-dns', sub: 'kube-system', w: 140, kind: 'n' },
        out: { x: 100, y: 310, label: 'outsider', sub: 'namespace other', w: 130, kind: 'd' }
      },
      edges: [['cl', 'api', { dash: true }], ['st', 'api', { dash: true }], ['out', 'api', { dash: true }], ['cl', 'dns', { dash: true }]],
      steps: [
        { cap: 'No policy: every pod reaches the api. Open by default.', do: [['send', 'cl', 'api', 'ok'], ['send', 'st', 'api', 'ok'], ['send', 'out', 'api', 'ok']] },
        { cap: '`default-deny-all`: `podSelector: {}`, both policyTypes, no rules. Every pod in `shop` is now isolated.', do: [['set', 'api', { state: 'warn' }], ['set', 'cl', { state: 'warn' }], ['set', 'st', { state: 'warn' }]] },
        { cap: 'The client cannot even resolve `api`: its DNS query to kube-dns is egress, and it is dropped too.', do: [['send', 'cl', 'dns', 'DNS', 'bad'], ['note', 'cl', 'bad address']] },
        { cap: 'Allow DNS egress to kube-dns on port 53 (UDP and TCP), selected by namespace and pod label together.', do: [['send', 'cl', 'dns', 'DNS ok'], ['set', 'dns', { state: 'ok' }]] },
        { cap: 'Allow egress from `client` to `api:80`, and ingress to `api` from `client`. Both ends must allow it.', do: [['send', 'cl', 'api', 'GET /'], ['set', 'api', { state: 'ok' }], ['set', 'cl', { state: 'ok' }]] },
        { cap: 'The stranger and the outsider are still dropped: no rule names them. They time out.', do: [['send', 'st', 'api', 'timeout', 'bad'], ['send', 'out', 'api', 'timeout', 'bad']] }
      ],
      predict: { at: 2, q: 'After the default-deny policy, `client` runs `wget http://api`. What does it print?', options: ['bad address \'api\': DNS egress is blocked first', 'download timed out', 'Connection refused', '403 Forbidden'], answer: 0, why: 'Name resolution is egress traffic to kube-dns, and the policy drops it, so the lookup fails before any connection is tried. You will see "timed out" only once DNS works but the target is blocked.' } },
    { t: 'quiz', q: 'You apply a `NetworkPolicy` on a cluster whose CNI plugin does not support network policies. What happens?',
      options: ['The object is created but nothing is enforced', 'The API server rejects the policy', 'All traffic is blocked', 'Only ingress is enforced'], answer: 0,
      why: 'NetworkPolicy is only an API object. The CNI plugin (Calico, Cilium, recent kindnet and others) turns it into rules. Without enforcement, the object sits there and gives a false sense of safety, so test reachability.',
      whyNot: { 1: 'The API server stores any valid NetworkPolicy.', 2: 'Nothing is enforced, so traffic is not blocked.', 3: 'Without enforcement, neither direction is enforced.' } },
    { t: 'cmds', list: ['kubectl apply', 'kubectl get', 'kubectl describe', 'kubectl exec', 'wget', 'cat'], body: 'Reachability is tested the real way: run `wget` inside a pod with `kubectl exec`. `--spider -q` prints nothing on success and exits 0. In the lab, a service has the same name as its pod.' },
    { t: 'play', kind: 'terminal', h: 'Try it: lock down the shop',
      body: 'Test who can reach `api` now. Then apply the default deny, restore DNS, the client\'s path and the api\'s ingress rule, and check again.', size: [800, 300],
      welcome: 'Namespaces shop and other (team=partner). Policy files: default-deny.yaml, allow-dns.yaml, client-egress.yaml, api-ingress.yaml, api-ingress-or.yaml, api-ingress-and.yaml.',
      init: () => KS3_netWorld(),
      cmds: KS0_cmds(),
      try: ['kubectl exec -n shop client -- wget -q --spider -T 3 http://api', 'kubectl exec -n shop stranger -- wget -q --spider -T 3 http://api', 'kubectl exec -n other outsider -- wget -q --spider -T 3 http://api.shop.svc', 'cat default-deny.yaml', 'kubectl apply -f default-deny.yaml', 'kubectl apply -f allow-dns.yaml', 'kubectl apply -f client-egress.yaml', 'kubectl apply -f api-ingress.yaml', 'kubectl get networkpolicy -n shop', 'kubectl describe networkpolicy api-from-client -n shop', 'kubectl apply -f api-ingress-or.yaml', 'kubectl exec -n other outsider2 -- wget -q --spider -T 3 http://api.shop.svc', 'kubectl apply -f api-ingress-and.yaml'],
      view: s => {
        const tone = k => KS3_reach(s, k) ? 'ok' : 'bad';
        return {
          nodes: {
            cl: { x: 110, y: 40, label: 'client', sub: 'shop · app=client', w: 160, kind: 'a', state: tone('shop/client') === 'ok' ? 'ok' : 'bad' },
            st: { x: 110, y: 110, label: 'stranger', sub: 'shop · app=stranger', w: 160, kind: 'a', state: tone('shop/stranger') === 'ok' ? 'ok' : 'bad' },
            o1: { x: 110, y: 180, label: 'outsider', sub: 'other · app=client', w: 160, kind: 'd', state: tone('other/outsider') === 'ok' ? 'ok' : 'bad' },
            o2: { x: 110, y: 250, label: 'outsider2', sub: 'other · app=other', w: 160, kind: 'd', state: tone('other/outsider2') === 'ok' ? 'ok' : 'bad' },
            api: { x: 620, y: 145, label: 'api', sub: s.pols.length + ' policies in shop', w: 150, kind: 'c' }
          },
          edges: KS3_CALLERS.map(([k, id]) => [{ 'shop/client': 'cl', 'shop/stranger': 'st', 'other/outsider': 'o1', 'other/outsider2': 'o2' }[k], 'api', { tone: tone(k), dash: tone(k) === 'bad' }])
        };
      },
      goals: [
        { text: 'Apply the default-deny policy and see that `client` can no longer reach `api` ("bad address": DNS is blocked too)', check: s => s.pols.some(p => p.metadata.name === 'default-deny-all') && KS3_wl(s, 'shop/client').some(x => !x.ok && /bad address/.test(x.err)), solve: ['kubectl apply -f default-deny.yaml', 'kubectl exec -n shop client -- wget -q --spider -T 3 http://api'] },
        { text: 'Allow DNS, the client\'s egress and the api\'s ingress: `client` reaches `api`, `stranger` still times out', check: s => KS3_wl(s, 'shop/client').some(x => x.ok) && KS3_wl(s, 'shop/stranger').some(x => !x.ok && /timed out/.test(x.err)), solve: ['kubectl apply -f allow-dns.yaml', 'kubectl apply -f client-egress.yaml', 'kubectl apply -f api-ingress.yaml', 'kubectl exec -n shop client -- wget -q --spider -T 3 http://api', 'kubectl exec -n shop stranger -- wget -q --spider -T 3 http://api'] },
        { text: 'The trap: apply `api-ingress-or.yaml`, see the wrong pod get in, then fix it with `api-ingress-and.yaml`', check: s => { const L = KS3_wl(s, 'other/outsider2'), i = L.findIndex(x => x.ok); return i >= 0 && L.slice(i + 1).some(x => !x.ok); }, solve: ['kubectl apply -f api-ingress-or.yaml', 'kubectl exec -n other outsider2 -- wget -q --spider -T 3 http://api.shop.svc', 'kubectl apply -f api-ingress-and.yaml', 'kubectl exec -n other outsider2 -- wget -q --spider -T 3 http://api.shop.svc'] }
      ],
      hints: ['After `kubectl apply -f default-deny.yaml`, run the client\'s `wget`. Read the error.', 'Three files: allow-dns.yaml, client-egress.yaml and api-ingress.yaml. Then repeat both wget tests.', '`api-ingress-or.yaml` has two list items; `api-ingress-and.yaml` has one item with both selectors. Test `outsider2` after each.'],
      done: 'In the OR version `outsider2` (app=other, in the partner namespace) got in because *any* pod in a partner namespace matched. The AND version admits only pods that are in a partner namespace **and** labelled app=client.' },
    { t: 'read', h: 'The trap: one dash decides AND or OR',
      body: 'Inside `from:` (or `to:`), a list item is one peer. Two items are an **OR**. One item with both `namespaceSelector` and `podSelector` is an **AND**. One missing dash opens a namespace to everyone in it.\n\nFor DNS egress use both selectors in one item, so only the CoreDNS pods are allowed, not every pod in `kube-system`.',
      code: '# OR: any pod in a "partner" namespace, OR any app=client pod in THIS namespace\n- from:\n  - namespaceSelector: { matchLabels: { team: partner } }\n  - podSelector:       { matchLabels: { app: client } }\n\n# AND: only app=client pods that live in a "partner" namespace\n- from:\n  - namespaceSelector: { matchLabels: { team: partner } }\n    podSelector:       { matchLabels: { app: client } }', lang: 'YAML' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** a default-deny egress policy without DNS, so everything "times out"; or testing only that the allowed path works and never that a blocked one is blocked.\n\n**Best practice:** start each namespace with a default deny for ingress and egress, then add one small policy per flow, and keep them in Git next to the app. Test **both** directions with `kubectl exec … wget` (or a tool that does it for you). Selecting namespaces by the automatic label `kubernetes.io/metadata.name` avoids having to label namespaces yourself. Remember that policies stop at layer 4: they do not inspect HTTP, and they do not cover traffic that leaves through a node-level NAT you did not expect.' },
    { t: 'quiz', kind: 'mcq', q: 'This `from:` block has **two** list items (`namespaceSelector` first, `podSelector` second, separate dashes). Who may connect?',
      options: ['Every pod in a matching namespace, or any pod with the label in the policy\'s own namespace', 'Only labelled pods in matching namespaces', 'Nobody: two items cancel each other', 'Only pods that match both selectors, in any namespace'], answer: 0,
      why: 'Separate items are alternatives (OR). To require both, put the two selectors in the same item, which is an AND.',
      whyNot: { 1: 'That is the AND form, one item with both selectors.', 2: 'Rules never cancel: a policy is a union of allowed paths.', 3: 'A podSelector without a namespaceSelector means the policy\'s own namespace.' } },
    { t: 'recap', points: ['Pods talk freely until a [[NetworkPolicy]] selects them; then only allowed paths work, per direction.', 'Start with a default deny, then allow DNS and each real flow.', 'Two list items are OR; one item with both selectors is AND.', 'The CNI must enforce policies; always test with `kubectl exec … wget`.'],
      cheat: [['kubectl apply -f default-deny.yaml', 'podSelector: {} + policyTypes: [Ingress, Egress]'], ['kubectl get networkpolicy -n <ns>', 'list policies'], ['kubectl describe networkpolicy <name> -n <ns>', 'read what it allows'], ['kubectl exec -n <ns> <pod> -- wget -q --spider -T 3 http://<svc>', 'reachability test']] }
  ]
};

/* ---------- Lesson 9: Secrets ---------- */
function KS3_secWorld() {
  return KS0_new({ ns: { dev: {} }, nsLabels: { dev: { 'kubernetes.io/metadata.name': 'dev' } }, sas: ['dev/app'], secrets: { 'dev/db': { data: { password: 'S3cr3t!' }, type: 'Opaque', age: '3d' } } });
}
const KS3_secCmds = () => KS0_cmds([{ re: /^echo\s+(\S+)\s*\|\s*base64\s+(-d|--decode)$/, help: 'echo <text> | base64 -d', desc: 'decode base64 text', run: (m, s) => { const d = KS0_dec(m[1]); if (d === null) { s.exit = 1; return { err: 'base64: invalid input' }; } s.exit = 0; s.b64ok = true; return { out: d }; } }]);
const KS3_sec = {
  id: 'ks-secrets', title: 'Secrets: base64 is not encryption', mins: 11, needs: 'ks-netpol',
  goal: 'show that a Secret is only base64, say who can read it, and explain how encryption at rest and KMS v2 protect it in etcd.',
  cards: [
    { t: 'read', h: 'The password is in the cluster, in plain sight',
      body: 'A [[Secret]] holds data you do not want in a ConfigMap or an image. Look inside one and you see a long string. That string is [[base64]]: an encoding, not a cipher. Anyone who can **get**, **list** or **watch** the Secret can decode it in one command.\n\nBy default the API server also stores Secrets in [[etcd]] unencrypted. A stolen etcd backup or disk is then a pile of passwords. Two things protect Secrets: **RBAC** (who may read them through the API) and [[encryption at rest]] (what the bytes in etcd look like).',
      points: ['base64 hides nothing: `echo UzNjcjN0IQ== | base64 -d` prints the password', '`list` and `watch` on secrets reveal values as well as `get`', 'A pod that mounts a Secret sees it in plain text, so pod access is secret access'] },
    { t: 'viz', h: 'From kubectl to the disk', body: 'Where a Secret travels, and where each protection applies.', size: [800, 380],
      nodes: {
        usr: { x: 90, y: 100, label: 'kubectl', w: 110, kind: 'a' },
        api: { x: 290, y: 100, label: 'API server', sub: 'RBAC + encryption', w: 150, kind: 'b' },
        etcd: { x: 560, y: 100, label: 'etcd', sub: '/registry/secrets/…', w: 170, kind: 'n' },
        kms: { x: 560, y: 260, label: 'KMS', sub: 'holds the KEK', w: 140, kind: 'd', state: 'off' },
        cfg: { x: 290, y: 260, label: 'EncryptionConfiguration', w: 210, kind: 'c', state: 'off' },
        ext: { x: 90, y: 260, label: 'External store', sub: 'Vault, cloud', w: 130, kind: 'e', state: 'off' }
      },
      edges: [['usr', 'api', { dash: true }], ['api', 'etcd', { dash: true }]],
      steps: [
        { cap: 'No config: the API server writes the Secret to etcd as is. A copy of the etcd disk is a copy of the passwords.', do: [['send', 'usr', 'api', 'create secret'], ['send', 'api', 'etcd', 'plain'], ['set', 'etcd', { state: 'bad' }]] },
        { cap: 'An [[EncryptionConfiguration]] file, passed with `--encryption-provider-config`, lists providers per resource. The first one encrypts.', do: [['set', 'cfg', { state: 'active' }], ['link', 'cfg', 'api', { dash: true }]] },
        { cap: 'Local keys (`aescbc`, `secretbox`) protect the disk and backups. The key sits on the control plane, so a stolen node still holds both.', do: [['send', 'api', 'etcd', 'k8s:enc:aescbc:v1:key1:…'], ['set', 'etcd', { state: 'warn' }]] },
        { cap: '[[KMS]] v2 uses envelope encryption: a data key (DEK) encrypts the Secret, and a key in the external KMS (the KEK) wraps the DEK.', do: [['set', 'kms', { state: 'active' }], ['send', 'api', 'kms', 'wrap DEK'], ['send', 'kms', 'api', 'wrapped DEK']] },
        { cap: 'The KEK never leaves the KMS, so etcd plus a backup is still not enough. Revoking the key revokes the data.', do: [['set', 'etcd', { state: 'ok' }], ['set', 'kms', { state: 'ok' }]] },
        { cap: 'Even better, keep the secret out of the cluster: an operator or CSI driver reads it from an external store at the moment a pod needs it.', do: [['set', 'ext', { state: 'ok' }], ['send', 'ext', 'api', 'sync']] }
      ],
      predict: { at: 2, q: 'You add an `aescbc` provider to the config. Which order keeps old plaintext Secrets readable?', options: ['aescbc first, `identity: {}` last', '`identity: {}` first, aescbc last', 'Only aescbc, nothing else', 'Order does not matter'], answer: 0, why: 'The first provider encrypts new writes; every provider is tried for reads. With `identity` last, old unencrypted Secrets still decode. Put `identity` first and nothing is encrypted at all.' } },
    { t: 'quiz', q: 'Someone who can only `list` secrets in a namespace (not `get`) wants the password. What can they do?',
      options: ['`kubectl get secrets -o yaml` returns the values: list reveals them too', 'Nothing: they need `get` for values', 'They only see the secret names', 'They can decode, but only the keys'], answer: 0,
      why: 'A list response includes each Secret\'s data. Treat `get`, `list` and `watch` on secrets as the same sensitive permission.',
      whyNot: { 1: 'Listing returns the full objects, data included.', 2: 'Names only is what the `metadata.name` output shows; a normal list shows the data.', 3: 'Values are base64 of the whole secret value, not only keys.' } },
    { t: 'cmds', list: ['kubectl create secret generic', 'kubectl get', 'kubectl auth can-i', 'kubectl create rolebinding', 'base64', 'echo'], body: 'These are real commands. `base64 -d` decodes; in the lab the Secret `db` already exists in namespace `dev`.' },
    { t: 'play', kind: 'terminal', h: 'Try it: read a secret, then find who else can',
      body: 'Create a Secret, decode it with nothing but `base64`, then check how a built-in role changes who can read it.', size: [800, 250],
      welcome: 'Namespace dev has Secret db and service account app (no permissions yet). Context: admin.',
      init: () => KS3_secWorld(),
      cmds: KS3_secCmds(),
      try: ['kubectl get secret db -n dev', 'kubectl get secret db -n dev -o yaml', 'kubectl create secret generic api-key -n dev --from-literal=token=abc123', 'kubectl get secret api-key -n dev -o jsonpath=\'{.data.token}\' | base64 -d', 'echo UzNjcjN0IQ== | base64 -d', 'kubectl auth can-i get secrets --as=system:serviceaccount:dev:app -n dev', 'kubectl create rolebinding app-edit --clusterrole=edit --serviceaccount=dev:app -n dev', 'kubectl create secret generic api-key -n dev --from-literal=token=x'],
      view: s => {
        const can = KS0_can(s, 'system:serviceaccount:dev:app', 'get', 'secrets', 'dev');
        return {
          nodes: {
            sec: { x: 120, y: 90, label: 'Secret', sub: Object.keys(s.secrets).length + ' in dev', w: 140, kind: 'd' },
            b64: { x: 350, y: 90, label: 'base64 -d', sub: s.b64ok ? 'decoded' : 'not used yet', w: 160, kind: 'n', state: s.b64ok ? 'bad' : 'off' },
            app: { x: 120, y: 170, label: 'SA app', sub: can ? 'can get secrets' : 'no access', w: 170, kind: 'a', state: can ? 'bad' : 'ok' }
          },
          edges: [['sec', 'b64', { dash: true }], ['app', 'sec', { dash: !can }]]
        };
      },
      goals: [
        { text: 'Create the Secret `api-key` with `token=abc123`', check: s => !!s.secrets['dev/api-key'] && s.secrets['dev/api-key'].data.token === 'abc123', solve: ['kubectl create secret generic api-key -n dev --from-literal=token=abc123'] },
        { text: 'Read it back and decode the value with `base64 -d`', check: s => !!s.b64ok, solve: ['kubectl get secret api-key -n dev -o jsonpath=\'{.data.token}\' | base64 -d'] },
        { text: 'Bind the `edit` ClusterRole to dev/app and confirm `can-i get secrets` now says yes', check: s => (s.canLog || []).some(x => x.res === 'secrets' && x.yes && x.as.endsWith(':app')), solve: ['kubectl create rolebinding app-edit --clusterrole=edit --serviceaccount=dev:app -n dev', 'kubectl auth can-i get secrets --as=system:serviceaccount:dev:app -n dev'] }
      ],
      hints: ['`--from-literal=token=abc123` puts one key into the Secret.', 'Read just the value with `-o jsonpath=\'{.data.token}\'` and pipe it to `base64 -d`.', '`kubectl create rolebinding app-edit --clusterrole=edit --serviceaccount=dev:app -n dev`, then ask `can-i`.'],
      done: 'The built-in `edit` role can read every Secret in the namespace. That is why "edit" is not a harmless role to hand out.' },
    { t: 'read', h: 'Turning on encryption at rest',
      body: 'This is a file on the control plane, not a kubectl command. The API server reads it at start (`--encryption-provider-config`), or on change with `--encryption-provider-config-automatic-reload=true`.\n\nOld Secrets stay plaintext until rewritten. Once the config is live, re-save every Secret, then drop `identity`. In etcd an encrypted value starts with `k8s:enc:<provider>:v1:<key name>:`.',
      code: 'apiVersion: apiserver.config.k8s.io/v1\nkind: EncryptionConfiguration\nresources:\n  - resources: ["secrets"]\n    providers:\n      - kms:\n          apiVersion: v2\n          name: my-kms\n          endpoint: unix:///var/run/kmsplugin/socket.sock\n          timeout: 3s\n      - identity: {}      # still reads old plaintext; remove after the rewrite\n\n# rewrite every secret so it is stored encrypted\nkubectl get secrets --all-namespaces -o json | kubectl replace -f -\n\n# check one in etcd (control plane, etcdctl flags omitted)\nETCDCTL_API=3 etcdctl get /registry/secrets/default/secret1 | hexdump -C', lang: 'YAML' },
    { t: 'read', h: 'KMS v2 and external secrets',
      body: '**Providers:** `identity` is plaintext. `aescbc` and `secretbox` keep the key in the config file (`secretbox` is the safer local one). `kms` keeps the key outside the cluster.\n\n**KMS v2** has been stable since v1.29; KMS v1 is deprecated since 1.28 and off by default since 1.29. v2 derives a data key per encryption from a seed, caches unwrapped keys, and talks to the plugin over a local socket, which is much faster.\n\n**External secrets** (External Secrets Operator, the Secrets Store CSI driver) pull from Vault or a cloud store, so rotation happens in one place.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** committing a Secret manifest to Git ("it is base64"), turning on encryption but leaving `identity` first, or never re-saving old Secrets.\n\n**Best practice:** keep Secret values out of Git (sealed or external secrets), restrict `get/list/watch` on secrets with RBAC, mount them as files rather than environment variables so they are not printed by `describe` tooling and crash dumps, enable encryption at rest with KMS v2, and rotate keys on a schedule. Avoid long-lived tokens in Secrets: use short-lived [[bound token|bound tokens]].' },
    { t: 'quiz', kind: 'order', q: 'Put the steps of enabling encryption at rest for existing Secrets in order.',
      items: ['Write an EncryptionConfiguration with the encrypting provider first and `identity` last', 'Start (or reload) kube-apiserver with --encryption-provider-config', 'Rewrite every Secret: kubectl get secrets -A -o json | kubectl replace -f -', 'Verify in etcd that values start with k8s:enc:, then remove the identity provider'],
      why: 'New writes are encrypted once the config is live, but old Secrets stay plaintext until rewritten. `identity` last keeps them readable during the move, and is removed at the end.' },
    { t: 'recap', points: ['A [[Secret]] is [[base64]], which anyone with `get`, `list` or `watch` can decode.', 'Protect it twice: RBAC through the API and [[encryption at rest]] in etcd.', 'The first provider in an [[EncryptionConfiguration]] encrypts; rewrite old Secrets, then drop `identity`.', '[[KMS]] v2 (stable since 1.29) keeps the key outside the cluster; external secrets keep the value out too.'],
      cheat: [['kubectl get secret <name> -n <ns> -o jsonpath=\'{.data.<key>}\' | base64 -d', 'read (and decode) one value'], ['kubectl auth can-i get secrets --as=system:serviceaccount:<ns>:<sa> -n <ns>', 'who can read secrets?'], ['kubectl get secrets --all-namespaces -o json | kubectl replace -f -', 're-save every Secret to encrypt it'], ['--encryption-provider-config=<file>', 'kube-apiserver flag that turns it on']] }
  ]
};

/* ---------- Lesson 10: supply chain ---------- */
const KS3_DIG = 'sha256:049bef498eca568213ceea298e0548f7c0fdf95aa5fd4e5e69688b8fc4b723a4';
const KS3_APP = 'registry.example.com/shop/api', KS3_K8S = 'registry.k8s.io/kube-apiserver:v1.37.0';
const KS3_K8S_DIG = 'sha256:d1045e5c6d2f016797d22143eba7502e1bb712a4681836a7c35763a9c192dd70';
const KS3_ID = 'krel-trust@k8s-releng-prod.iam.gserviceaccount.com', KS3_ISS = 'https://accounts.google.com';
const KS3_NOTICE = '\n\tThe sigstore service, hosted by sigstore a Series of LF Projects, LLC, is provided pursuant to the Hosted Project Tools Terms of Use, available at https://lfprojects.org/policies/hosted-project-tools-terms-of-use/.\n\tNote that if your submission includes personal data associated with this signed artifact, it will be part of an immutable record.\n\tThis may include the email address associated with the account with which you authenticate your contractual Agreement.\n\tThis information will be used for signing this artifact and will be stored in public transparency logs and cannot be removed later, and is subject to the Immutable Record notice at https://lfprojects.org/policies/hosted-project-tools-immutable-records/.\n\nBy typing \'y\', you attest that (1) you are not submitting the personal data of any other person; and (2) you understand and agree to the statement and the Agreement terms at the URLs listed above.\n';
function KS3_world() {
  const w = KS0_new({ ns: { shop: {} }, nsLabels: { shop: { 'kubernetes.io/metadata.name': 'shop' } } });
  w.signed = { [KS3_K8S]: 'keyless' }; w.attest = {}; w.sbom = false; w.cx = [];
  return w;
}
// Which image does this reference name? Tags and digests both resolve in the lab.
function KS3_ref(r) {
  if (r === KS3_K8S || r === 'registry.k8s.io/kube-apiserver@' + KS3_K8S_DIG) return { name: KS3_K8S, shown: r, repo: 'registry.k8s.io/kube-apiserver', digest: KS3_K8S_DIG };
  const m = new RegExp('^' + KS3_APP.replace(/\./g, '\\.') + '(?::([\\w.-]+)|@(sha256:[0-9a-f]{64}))$').exec(r);
  if (m) return { name: KS3_APP, shown: r, repo: KS3_APP, digest: KS3_DIG, byDigest: !!m[2], ok: !m[2] || m[2] === KS3_DIG };
  return null;
}
function KS3_cosignRun(s, line) {
  const a = KS0_argv(line).slice(1), sub = a[0], rest = a.slice(1), f = {}, pos = [];
  const two = new Set(['--key', '--certificate-identity', '--certificate-oidc-issuer', '--type', '--predicate']);
  for (let i = 0; i < rest.length; i++) {
    const t = rest[i], m = /^(--[\w-]+)(?:=(.*))?$/.exec(t);
    if (m) { if (!['--key', '--certificate-identity', '--certificate-oidc-issuer', '--type', '--predicate', '--yes'].includes(m[1])) { s.exit = 1; return { err: `Error: unknown flag: ${m[1]}\nerror during command execution: unknown flag: ${m[1]}` }; } f[m[1]] = m[2] !== undefined ? m[2] : (two.has(m[1]) ? rest[++i] : true); }
    else pos.push(t);
  }
  const bad = msg => { s.exit = 1; return { err: `Error: ${msg}\nerror during command execution: ${msg}` }; };
  if (!['sign', 'verify', 'attest', 'verify-attestation'].includes(sub)) return bad(`unknown command "${sub || ''}" for "cosign"`);
  if (pos.length < 1) return bad('requires at least 1 arg(s), only received 0');
  const img = KS3_ref(pos[0]);
  if (!img) return bad(`this lab knows ${KS3_K8S} and ${KS3_APP}:1.4.0 (or @${KS3_DIG.slice(0, 15)}…)`);
  const refDig = img.shown.includes('@') ? img.shown : img.repo + '@' + img.digest;
  s.exit = 0;
  const head = `\nVerification for ${img.shown} --\nThe following checks were performed on each of these signatures:\n  - The cosign claims were validated\n  - Existence of the claims in the transparency log was verified offline\n`;
  if (sub === 'sign') {
    if (!f['--key']) return bad('this lab signs with a key: add --key cosign.key');
    if (!img.byDigest) return bad('this lab signs by digest, as cosign recommends: use ' + img.repo + '@' + img.digest);
    if (!f['--yes']) { s.exit = 1; return { err: KS3_NOTICE + `Are you sure you would like to continue? [y/N] Error: signing [${img.shown}]: signing digest: user declined the prompt\nerror during command execution: signing [${img.shown}]: signing digest: user declined the prompt` }; }
    s.signed[img.name] = 'key'; s.signedNow = true;
    return { out: KS3_NOTICE + 'Signing artifact...\nPushing signature to: ' + img.repo };
  }
  if (sub === 'attest') {
    if (!f['--key']) return bad('this lab attests with a key: add --key cosign.key');
    if (!img.byDigest) return bad('this lab attests by digest: use ' + img.repo + '@' + img.digest);
    if (!f['--predicate']) return bad('predicate must be provided');
    if (f['--predicate'] !== 'sbom.spdx.json' || !s.sbom) return bad(`signing ${img.shown}: getting predicate reader: open ${f['--predicate']}: no such file or directory`);
    if (!f['--yes']) { s.exit = 1; return { err: KS3_NOTICE + `Are you sure you would like to continue? [y/N] Error: signing ${img.shown}: user declined the prompt\nerror during command execution: signing ${img.shown}: user declined the prompt` }; }
    s.attest[img.name] = f['--type'] || 'custom'; s.attested = true;
    return { out: KS3_NOTICE + 'Signing artifact...' };
  }
  const key = f['--key'], id = f['--certificate-identity'], iss = f['--certificate-oidc-issuer'];
  if (!key) {
    if (!id) return bad('--certificate-identity or --certificate-identity-regexp is required for verification in keyless mode');
    if (!iss) return bad('--certificate-oidc-issuer or --certificate-oidc-issuer-regexp is required for verification in keyless mode');
  } else if (key !== 'cosign.pub') return bad(`loading verifier from key opts: loading public key: open ${key}: no such file or directory`);
  const how = s.signed[img.name];
  if (sub === 'verify') {
    if (!how) return bad('no signatures found');
    if (!key && how === 'key') return bad('no signatures found'); // the lab image was signed with a key, not a certificate
    if (key && how === 'keyless') return bad('no signatures found');
    if (!key && (id !== KS3_ID || iss !== KS3_ISS)) { s.exit = 1; return { err: `Error: no matching signatures: none of the expected identities matched what was in the certificate, got subjects [krel-staging@k8s-releng-prod.iam.gserviceaccount.com] with issuer ${KS3_ISS}\n none of the expected identities matched what was in the certificate, got subjects [${KS3_ID}] with issuer ${KS3_ISS}\nerror during command execution: no matching signatures: none of the expected identities matched what was in the certificate, got subjects [krel-staging@k8s-releng-prod.iam.gserviceaccount.com] with issuer ${KS3_ISS}\n none of the expected identities matched what was in the certificate, got subjects [${KS3_ID}] with issuer ${KS3_ISS}` }; }
    if (!key) s.verifiedKeyless = true; else s.verifiedKey = true;
    const tail = key ? '  - The signatures were verified against the specified public key\n' : '  - The code-signing certificate was verified using trusted certificate authority certificates\n';
    return { out: head + tail + `\n[{"critical":{"identity":{"docker-reference":"${img.repo}"},"image":{"docker-manifest-digest":"${img.digest}"},"type":"${key ? 'https://sigstore.dev/cosign/sign/v1' : 'cosign container image signature'}"},"optional":${key ? '{}' : '{"1.3.6.1.4.1.57264.1.1":"' + KS3_ISS + '", …}'}}]\n(the lab trims the JSON; the real command prints the whole signature, certificate and log entry)` };
  }
  // verify-attestation
  if (!key) return bad('this lab verifies attestations with --key cosign.pub');
  const type = f['--type'] || 'custom', want = s.attest[img.name];
  if (!want) return bad(how ? `none of the attestations matched the predicate type: ${type}, found: https://sigstore.dev/cosign/sign/v1` : 'no signatures found');
  if (want !== type) return bad(`none of the attestations matched the predicate type: ${type}, found: https://sigstore.dev/cosign/sign/v1,https://spdx.dev/Document`);
  s.verifiedAtt = true;
  return { out: head + '  - The signatures were verified against the specified public key\n{"payloadType":"application/vnd.in-toto+json","payload":"eyJfdHlwZSI6Imh0dHBzOi8vaW4tdG90by5pby9TdGF0ZW1lbnQvdjAuMSIs…","signatures":[…]}\n(the lab trims the payload: base64 of an in-toto statement whose predicate is the SBOM)' };
}
function KS3_syftRun(s, line) {
  const a = KS0_argv(line).slice(1); const outs = []; let img = null;
  for (let i = 0; i < a.length; i++) { if (a[i] === '-o' || a[i] === '--output') outs.push(a[++i]); else if (/^-/.test(a[i])) { s.exit = 1; return { err: `unknown flag: ${a[i]}` }; } else img = a[i]; } // wording of syft's own error is not verified
  if (!img) { s.exit = 1; return { err: 'an image or directory is required (syft <image> -o spdx-json=sbom.spdx.json)' }; } // lab hint, not syft's wording
  const k = KS3_ref(img); if (!k) { s.exit = 1; return { err: `this lab can scan ${KS3_APP}:1.4.0 or ${KS3_APP}@${KS3_DIG.slice(0, 15)}…` }; }
  s.exit = 0; const spdx = outs.find(o => /^spdx-json=/.test(o)), cdx = outs.find(o => /^cyclonedx-json/.test(o));
  if (spdx) { s.sbom = true; s.sbomFile = spdx.slice('spdx-json='.length); if (s.sbomFile !== 'sbom.spdx.json') { s.sbom = false; s.sbomOther = s.sbomFile; } return { out: `(syft shows its progress on stderr, then writes ${s.sbomFile}; open it with: head -c 300 ${s.sbomFile})` }; }
  if (cdx) return { out: `(syft writes CycloneDX JSON to stdout; the lab skips the long document)` };
  return { out: '(syft prints a table of packages here; the lab skips it. Use -o spdx-json=sbom.spdx.json to write a file.)' };
}
const KS3_supply = {
  id: 'ks-supply', title: 'Supply chain: digests, signatures, SBOMs', mins: 12, needs: 'ks-secrets',
  goal: 'pin an image by digest, verify its Sigstore signature with a named identity, and attach and verify an SBOM.',
  cards: [
    { t: 'read', h: '`nginx:1.27` is not the same image tomorrow',
      body: 'A tag is a movable label. The registry can point `nginx:1.27` at a new image, or an attacker who owns the registry account can. Your cluster pulls whatever the tag says at that moment.\n\nA [[digest]] (`@sha256:…`) names the exact bytes. It cannot be moved. A [[signature]] goes further: it proves *who* built the image. [[cosign]] and [[Sigstore]] sign images without long-lived keys: the signer proves its identity (a GitHub Actions workflow, a Google service account) and gets a short-lived certificate recorded in a public [[transparency log]].',
      points: ['Pin by digest (`image: repo@sha256:…`) so the bytes cannot change under you', 'Verify with the **expected identity and issuer**, not just "is it signed"', 'An [[SBOM]] lists what is inside the image, so you can answer "are we affected?"'] },
    { t: 'viz', h: 'From build to cluster', body: 'Where each artefact is made and checked.', size: [800, 380],
      nodes: {
        ci: { x: 90, y: 100, label: 'CI build', sub: 'workflow identity', w: 130, kind: 'a' },
        reg: { x: 330, y: 100, label: 'Registry', sub: 'image + signature + SBOM', w: 190, kind: 'n' },
        log: { x: 330, y: 280, label: 'Transparency log', sub: 'Rekor', w: 170, kind: 'd', state: 'off' },
        adm: { x: 580, y: 280, label: 'Admission policy', sub: 'verifies before running', w: 190, kind: 'b', state: 'off' },
        pod: { x: 700, y: 100, label: 'Pod', sub: 'image@sha256:…', w: 130, kind: 'c', state: 'off' }
      },
      edges: [['ci', 'reg', { dash: true }], ['reg', 'adm', { dash: true }], ['adm', 'pod', { dash: true }]],
      steps: [
        { cap: 'CI builds the image and pushes it. The registry returns its [[digest]]: the only name that cannot move.', do: [['send', 'ci', 'reg', 'push → sha256:049b…'], ['set', 'reg', { state: 'active' }]] },
        { cap: 'CI signs that digest ([[cosign]] sign). It proves its identity to Sigstore and gets a short-lived certificate.', do: [['send', 'ci', 'reg', 'signature'], ['set', 'log', { state: 'active' }], ['send', 'ci', 'log', 'cert + entry']] },
        { cap: 'CI also makes an [[SBOM]] and attaches it as a signed attestation.', do: [['send', 'ci', 'reg', 'SBOM attestation'], ['var', 'artefacts', 'image · signature · SBOM']] },
        { cap: 'At deploy time an admission policy checks the signature against the expected identity and issuer.', do: [['set', 'adm', { state: 'active' }], ['send', 'reg', 'adm', 'signature']] },
        { cap: 'An unsigned image, or one signed by another identity, is rejected before it can run.', do: [['send', 'adm', 'pod', 'rejected', 'bad'], ['set', 'adm', { state: 'bad' }]] },
        { cap: 'A signed image, pinned by digest, is admitted. The same bytes you tested are the bytes that run.', do: [['set', 'adm', { state: 'ok' }], ['send', 'adm', 'pod', 'admitted'], ['set', 'pod', { state: 'ok' }]] }
      ],
      predict: { at: 4, q: 'An attacker signs a malicious image with their own valid Sigstore identity. Does `cosign verify` pass?', options: ['Not if you pass the expected --certificate-identity and issuer', 'Yes: any valid signature passes', 'Yes, if it is in the transparency log', 'Only if the tag matches'], answer: 0, why: 'A signature alone only says someone signed it. Verification must name who you trust. Without the identity flags, cosign refuses to run in keyless mode.' } },
    { t: 'quiz', q: 'Your manifest says `image: registry.example.com/shop/api:1.4.0`. A teammate pushes a different image to that tag. What does the cluster run on the next pod start?',
      options: ['The new image: tags move, so the cluster pulls whatever the tag now points to', 'The old image: the cluster remembers the digest', 'Nothing: the pull fails on a checksum mismatch', 'Whichever image has the lower digest'], answer: 0,
      why: 'Only a digest pins content. With a tag (and the usual `IfNotPresent` policy on a fresh node) a restart may pull whatever the tag now names, which is how silent changes slip in.',
      whyNot: { 1: 'The Pod spec stores the tag, not a digest, so nothing remembers the old bytes.', 2: 'Nothing is compared against the tag, so there is no mismatch to detect.', 3: 'Digests have no ordering.' } },
    { t: 'cmds', list: ['kubectl run', 'cosign verify', 'cosign sign', 'cosign attest', 'cosign verify-attestation', 'syft'], body: 'The cosign errors and success headers are copied from cosign v3.1.7 running against a registry and against `registry.k8s.io`, which signs Kubernetes release images. `syft` writes progress to stderr, so the lab prints a note instead.' },
    { t: 'play', kind: 'terminal', h: 'Try it: pin, verify, attach an SBOM',
      body: 'Pin the shop image by digest. Verify that a real Kubernetes release image is signed by the release team, then sign your own image, make its SBOM and verify the attestation.', size: [800, 250],
      welcome: 'Images: ' + KS3_K8S + ' (signed by Kubernetes releng) and ' + KS3_APP + ':1.4.0 (digest ' + KS3_DIG.slice(0, 19) + '…, not signed yet). Keys cosign.key and cosign.pub are here.',
      init: () => KS3_world(),
      cmds: [
        { re: /^cosign\b/, help: 'cosign sign|verify|attest|verify-attestation …', desc: 'sign and verify images', run: (m, s) => KS3_cosignRun(s, m.input) },
        { re: /^syft\b/, help: 'syft <image> -o spdx-json=sbom.spdx.json', desc: 'make an SBOM', run: (m, s) => KS3_syftRun(s, m.input) },
        ...KS0_cmds()
      ],
      try: ['kubectl run api --image=' + KS3_APP + ':1.4.0 -n shop', 'kubectl run api2 --image=nginx@sha256:abc -n shop', 'kubectl run api3 --image=' + KS3_APP + '@' + KS3_DIG + ' -n shop', 'cosign verify ' + KS3_K8S, 'cosign verify ' + KS3_K8S + ' --certificate-identity ' + KS3_ID, 'cosign verify ' + KS3_K8S + ' --certificate-identity attacker@example.com --certificate-oidc-issuer ' + KS3_ISS, 'cosign verify ' + KS3_K8S + ' --certificate-identity ' + KS3_ID + ' --certificate-oidc-issuer ' + KS3_ISS, 'cosign verify ' + KS3_APP + ':1.4.0 --key cosign.pub', 'cosign sign --key cosign.key --yes ' + KS3_APP + '@' + KS3_DIG, 'syft ' + KS3_APP + '@' + KS3_DIG + ' -o spdx-json=sbom.spdx.json', 'cosign attest --key cosign.key --type spdxjson --predicate sbom.spdx.json --yes ' + KS3_APP + '@' + KS3_DIG, 'cosign verify-attestation --key cosign.pub --type spdxjson ' + KS3_APP + '@' + KS3_DIG],
      view: s => ({
        nodes: {
          dig: { x: 120, y: 60, label: 'Digest pin', sub: Object.values(s.pods).some(p => /@sha256:[0-9a-f]{64}$/.test(p.spec.containers[0].image)) ? 'pod uses @sha256' : 'tag only', w: 190, kind: 'a', state: Object.values(s.pods).some(p => /@sha256:[0-9a-f]{64}$/.test(p.spec.containers[0].image)) ? 'ok' : 'off' },
          sig: { x: 120, y: 130, label: 'Signature', sub: s.verifiedKeyless ? 'k8s image verified' : s.signedNow ? 'shop image signed' : 'unverified', w: 190, kind: 'b', state: s.verifiedKeyless || s.signedNow ? 'ok' : 'off' },
          sbom: { x: 420, y: 60, label: 'SBOM', sub: s.sbom ? 'sbom.spdx.json' : 'none', w: 170, kind: 'c', state: s.sbom ? 'ok' : 'off' },
          att: { x: 420, y: 130, label: 'Attestation', sub: s.verifiedAtt ? 'verified' : s.attested ? 'attached' : 'none', w: 170, kind: 'd', state: s.verifiedAtt ? 'ok' : s.attested ? 'warn' : 'off' }
        },
        edges: [['sig', 'att', { dash: true }], ['sbom', 'att', { dash: true }]]
      }),
      goals: [
        { text: 'Pin the image: run a pod from `repo@sha256:…` (and see the error for a malformed digest)', check: s => Object.values(s.pods).some(p => /@sha256:[0-9a-f]{64}$/.test(p.spec.containers[0].image)), solve: ['kubectl run api3 --image=' + KS3_APP + '@' + KS3_DIG + ' -n shop'] },
        { text: 'Verify the Kubernetes release image keyless, with the release team\'s identity and issuer', check: s => !!s.verifiedKeyless, solve: ['cosign verify ' + KS3_K8S + ' --certificate-identity ' + KS3_ID + ' --certificate-oidc-issuer ' + KS3_ISS] },
        { text: 'Sign your image, make an SBOM, attest it and verify the attestation', check: s => !!s.verifiedAtt, solve: ['cosign sign --key cosign.key --yes ' + KS3_APP + '@' + KS3_DIG, 'syft ' + KS3_APP + '@' + KS3_DIG + ' -o spdx-json=sbom.spdx.json', 'cosign attest --key cosign.key --type spdxjson --predicate sbom.spdx.json --yes ' + KS3_APP + '@' + KS3_DIG, 'cosign verify-attestation --key cosign.pub --type spdxjson ' + KS3_APP + '@' + KS3_DIG] }
      ],
      hints: ['A digest is 64 hex characters after `@sha256:`. A short one gives `Invalid image name … invalid reference format`.', 'Keyless verify needs both `--certificate-identity` and `--certificate-oidc-issuer`. Run it without one to see the error.', 'Order: sign, syft, attest, verify-attestation. Without `--type spdxjson`, verify-attestation looks for a "custom" predicate.'],
      done: 'On a real cluster the last step is enforcement: an admission policy (Sigstore policy-controller, Kyverno, Ratify and others) runs `verify` for you and refuses unsigned images. cosign itself never blocks a pod.' },
    { t: 'read', h: 'Reading what cosign tells you',
      body: 'Two details matter. **First:** keyless verification needs the identity and issuer you expect, written exactly as the signer\'s certificate has them. When they differ, cosign lists the identities it did find, so you can see the mismatch.\n\n**Second:** an [[SBOM]] is a document, not a check. SPDX and CycloneDX are the two common formats. Attaching it as a signed [[attestation]] (`cosign attest --type spdxjson`) lets a policy later trust that it matches the image. The older `cosign download sbom` path is deprecated.',
      code: 'cosign verify registry.k8s.io/kube-apiserver:v1.37.0 \\\n  --certificate-identity krel-trust@k8s-releng-prod.iam.gserviceaccount.com \\\n  --certificate-oidc-issuer https://accounts.google.com\n\n# wrong identity: cosign shows who actually signed\nError: no matching signatures: none of the expected identities matched what was in the certificate,\n  got subjects [krel-staging@k8s-releng-prod.iam.gserviceaccount.com] with issuer https://accounts.google.com', lang: 'bash' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** signing images but never verifying them at deploy time, verifying "any signature", or scanning an image once at build and never again. Another is `:latest` in production.\n\n**Best practice:** build once, record the digest, deploy by digest, and have an admission policy verify the signature and identity of every image (see the previous module: [[ValidatingAdmissionPolicy]] covers the rules, a signature verifier covers the proof). Generate an SBOM per release and keep it, so when the next big CVE lands you can search for it instead of guessing. Pull base images from a registry you trust, and keep a private mirror.' },
    { t: 'quiz', kind: 'multi', q: 'Which of these make a deployment harder to tamper with? Pick all.',
      options: ['Deploy by `@sha256:` digest', 'An admission policy that verifies the signer\'s identity', 'Using `:latest` so you always get the newest fix', 'A signed SBOM attestation per release'], answer: [0, 1, 3],
      why: 'A digest fixes the bytes, a verifying policy fixes who made them, and an SBOM lets you see what they contain. `:latest` moves under you.',
      whyNot: { 2: '`:latest` is the most movable tag. New fixes should reach production through a reviewed change to a digest.' } },
    { t: 'recap', points: ['A tag can move; a [[digest]] cannot. Deploy by `image@sha256:…`.', '[[cosign]] with [[Sigstore]] signs without long-lived keys; verify with the expected `--certificate-identity` and `--certificate-oidc-issuer`.', 'An [[SBOM]] (`syft … -o spdx-json=…`) attached as an [[attestation]] lets you answer "what is in this image?".', 'cosign proves; an admission policy enforces.'],
      cheat: [['cosign verify <image> --certificate-identity <id> --certificate-oidc-issuer <url>', 'keyless verification'], ['cosign sign --key cosign.key --yes <image>@sha256:…', 'sign a digest with a key'], ['syft <image> -o spdx-json=sbom.spdx.json', 'make an SBOM'], ['cosign attest --key cosign.key --type spdxjson --predicate sbom.spdx.json --yes <image>@sha256:…', 'attach it'], ['cosign verify-attestation --key cosign.pub --type spdxjson <image>@sha256:…', 'check it']] }
  ]
};

const KS3 = { title: 'Traffic, secrets and the supply chain', desc: 'Stage 3. NetworkPolicy with default deny and the AND/OR trap, Secrets with encryption at rest and KMS v2, and image digests, signatures and SBOMs.', lessons: [KS3_net, KS3_sec, KS3_supply] };

;
// Module 4: detect and ship. Audit logging, runtime detection and the production checklist. Every top-level name starts with KS4_.
// Audit policy semantics follow kubernetes.io (Auditing): the first matching rule sets the level. Falco rule fields follow falco.org (rule, desc, condition, output, priority, tags).

/* ---------- Lesson 11: audit logging (code) ---------- */
const KS4_has = (list, v) => !list || !list.length || list.includes(v);
function KS4_match(rule, r) { // the fields this lab models: users, verbs, namespaces, resources[{group, resources}]
  if (!KS4_has(rule.users, r.user) || !KS4_has(rule.verbs, r.verb) || !KS4_has(rule.namespaces, r.namespace || '')) return false;
  if (rule.resources && rule.resources.length && !rule.resources.some(x => x.group === r.group && (!x.resources || !x.resources.length || x.resources.includes('*') || x.resources.includes(r.resource)))) return false;
  return true;
}
// first match wins; a request no rule matches is not logged
const KS4_level = (rules, r) => { for (const x of rules) if (KS4_match(x, r)) return x.level; return 'None'; };
const KS4_REQ = {
  kproxy: { user: 'system:kube-proxy', verb: 'watch', group: '', resource: 'endpoints', namespace: 'kube-system' },
  kproxy2: { user: 'system:kube-proxy', verb: 'watch', group: '', resource: 'services', namespace: 'kube-system' },
  nodes: { user: 'alice', verb: 'get', group: '', resource: 'nodes', namespace: '' },
  deploy: { user: 'bob', verb: 'update', group: 'apps', resource: 'deployments', namespace: 'prod' },
  secGet: { user: 'alice', verb: 'get', group: '', resource: 'secrets', namespace: 'prod' },
  secList: { user: 'system:serviceaccount:prod:app', verb: 'list', group: '', resource: 'secrets', namespace: 'prod' },
  secCreate: { user: 'bob', verb: 'create', group: '', resource: 'secrets', namespace: 'dev' },
  exec: { user: 'alice', verb: 'create', group: '', resource: 'pods/exec', namespace: 'prod' },
  logs: { user: 'alice', verb: 'get', group: '', resource: 'pods/log', namespace: 'prod' }
};
const KS4_pol = s => { try { const r = s.api && s.api.policy && s.api.policy(); return Array.isArray(r) && r.length ? JSON.parse(JSON.stringify(r)) : null; } catch (e) { return null; } };
const KS4_lv = (s, k) => { const p = KS4_pol(s); return p ? KS4_level(p, KS4_REQ[k]) : null; };
const KS4_okNoise = s => KS4_lv(s, 'kproxy') === 'None' && KS4_lv(s, 'kproxy2') === 'None' && KS4_lv(s, 'nodes') === 'Metadata' && KS4_lv(s, 'deploy') !== 'None' && KS4_lv(s, 'deploy') !== null;
const KS4_okSecrets = s => ['secGet', 'secList', 'secCreate'].every(k => KS4_lv(s, k) === 'Metadata');
const KS4_okExec = s => KS4_lv(s, 'exec') === 'Request' && KS4_lv(s, 'logs') === 'Metadata';
const KS4_SOLVED = `function policy() {
  return [
    { level: 'None', users: ['system:kube-proxy'], verbs: ['watch'], resources: [{ group: '', resources: ['endpoints', 'services'] }] },
    { level: 'Metadata', resources: [{ group: '', resources: ['secrets', 'configmaps'] }] },
    { level: 'Request', resources: [{ group: '', resources: ['pods/exec'] }] },
    { level: 'Metadata' }
  ];
}`;
const KS4_audit = {
  id: 'ks-audit', title: 'Audit logging policy', mins: 11, needs: 'ks-supply',
  goal: 'write an audit policy whose first-match rules log the right things at the right level, and keep Secrets out of the log.',
  cards: [
    { t: 'read', h: 'Something deleted a Deployment last night. Who?',
      body: 'Without an [[audit log]] you cannot answer that. The API server can record every request: who, what, when, from where and what came back. Nothing is recorded unless you pass `--audit-policy-file` to kube-apiserver.\n\nThe policy decides how much to keep per request, the [[audit level]]: **None** (skip), **Metadata** (who, what, when; no bodies), **Request** (metadata plus the request body) and **RequestResponse** (also the response body). More detail costs disk and can leak data.',
      points: ['Rules are checked **in order; the first match sets the level**', 'Rules match on users, groups, verbs, resources, namespaces and non-resource URLs', 'Backends: a log file (`--audit-log-path`) or a webhook to an external system', 'A policy needs at least one rule; end with a catch-all so nothing is silently dropped'] },
    { t: 'viz', h: 'One request, four possible levels', body: 'The same policy is read top to bottom for every request.', size: [800, 380],
      nodes: {
        req: { x: 90, y: 190, label: 'Request', sub: 'get secret db', w: 130, kind: 'a' },
        r1: { x: 330, y: 70, label: 'rule 1', sub: 'kube-proxy watch → None', w: 220, kind: 'n' },
        r2: { x: 330, y: 150, label: 'rule 2', sub: 'secrets → Metadata', w: 220, kind: 'n' },
        r3: { x: 330, y: 230, label: 'rule 3', sub: 'pods/exec → Request', w: 220, kind: 'n' },
        r4: { x: 330, y: 310, label: 'rule 4', sub: 'everything → Metadata', w: 220, kind: 'n' },
        log: { x: 680, y: 190, label: 'Audit log', sub: 'file or webhook', w: 140, kind: 'd', state: 'off' }
      },
      edges: [['req', 'r1', { dash: true }], ['req', 'r2', { dash: true }], ['req', 'r3', { dash: true }], ['req', 'r4', { dash: true }]],
      steps: [
        { cap: 'A request arrives. The API server walks the rules from the top.', do: [['set', 'req', { state: 'active' }]] },
        { cap: 'Rule 1 is for kube-proxy\'s watches. This user and verb do not match, so it moves on.', do: [['set', 'r1', { state: 'off' }]] },
        { cap: 'Rule 2 matches: secrets. The level is Metadata and the walk **stops here**. Rules 3 and 4 are never read.', do: [['set', 'r2', { state: 'ok' }], ['send', 'r2', 'log', 'Metadata']] },
        { cap: 'The event records user, verb, resource and time, but no body. The secret\'s value is not in the log.', do: [['set', 'log', { state: 'ok' }]] },
        { cap: 'If a catch-all `RequestResponse` rule stood first, it would match everything and the secret value would be written to the log.', do: [['set', 'r2', { state: 'bad' }], ['note', 'r1', 'order matters']] },
        { cap: 'Last, a catch-all Metadata keeps every request in the log at a low cost.', do: [['set', 'r4', { state: 'ok' }]] }
      ],
      predict: { at: 4, q: 'A catch-all `RequestResponse` rule is the first rule in the policy. What happens to a `get secret` request?', options: ['It matches first and the secret\'s value is written to the audit log', 'The more specific later rule wins', 'It is not logged', 'The API server rejects the policy'], answer: 0, why: 'Order, not specificity, decides. The first matching rule sets the level, so a broad rule at the top swallows everything below it. Secret bodies in an audit log are a leak of their own.' } },
    { t: 'quiz', q: 'A policy has these rules in order: (1) `Metadata` for everything, (2) `None` for kube-proxy watches. What happens to kube-proxy\'s watch requests?',
      options: ['They are logged at Metadata: rule 1 matches first', 'They are not logged: rule 2 is more specific', 'They are logged twice', 'The policy is invalid'], answer: 0,
      why: 'The first matching rule wins, so rule 2 can never be reached. Put narrow rules first and the catch-all last.',
      whyNot: { 1: 'Specificity does not matter, only order does.', 2: 'One request gets one level.', 3: 'The policy is valid, just not what its author meant.' } },
    { t: 'play', kind: 'code', h: 'Try it: write the policy',
      body: 'Write `policy()` returning a list of rules, in the same shape as the YAML (`level`, `users`, `verbs`, `namespaces`, `resources: [{ group, resources }]`). The checks send real requests through it, first match wins.', size: [800, 230],
      starter: 'function policy() {\n  // rules are checked top to bottom; the first match sets the level\n  return [\n    { level: "RequestResponse" }   // logs everything, secrets included, in full\n  ];\n}\n\n// the three jobs:\n// 1. level None for system:kube-proxy "watch" on endpoints and services; keep a Metadata catch-all\n// 2. Metadata (never Request/RequestResponse) for secrets\n// 3. Request for pods/exec; pods/log stays at Metadata\nconsole.log(policy());',
      expose: ['policy'],
      view: s => ({
        nodes: {
          fn: { x: 110, y: 100, label: 'policy()', w: 130, shape: 'pill', kind: 'b', state: KS4_okNoise(s) && KS4_okSecrets(s) && KS4_okExec(s) ? 'ok' : undefined },
          t1: { x: 520, y: 40, label: 'kube-proxy None · rest logged', w: 290, kind: 'c', state: KS4_okNoise(s) ? 'ok' : 'off' },
          t2: { x: 520, y: 100, label: 'secrets only Metadata', w: 290, kind: 'c', state: KS4_okSecrets(s) ? 'ok' : 'off' },
          t3: { x: 520, y: 160, label: 'exec Request · logs Metadata', w: 290, kind: 'c', state: KS4_okExec(s) ? 'ok' : 'off' }
        },
        edges: [['fn', 't1', { dash: !KS4_okNoise(s) }], ['fn', 't2', { dash: !KS4_okSecrets(s) }], ['fn', 't3', { dash: !KS4_okExec(s) }]]
      }),
      goals: [
        { text: 'Drop kube-proxy\'s `watch` on endpoints and services (level None), and still log `get nodes` and a deployment update at Metadata', check: KS4_okNoise, solve: [KS4_SOLVED] },
        { text: 'Log secrets at Metadata for get, list and create, whoever asks (a service account too)', check: KS4_okSecrets, solve: [KS4_SOLVED] },
        { text: 'Log `pods/exec` at Request level, and keep `pods/log` at Metadata', check: KS4_okExec, solve: [KS4_SOLVED] }
      ],
      hints: ['Narrow rules first. A rule with only `level` matches everything, so it must be last.', 'A resources entry looks like `{ group: "", resources: ["secrets"] }`. The core API group is the empty string.', 'Put the secrets rule before any Request rule, and make the final rule `{ level: "Metadata" }`.'],
      done: 'The same thing as YAML is on the next card. One extra tip: add `omitStages: ["RequestReceived"]` to halve the volume. You only lose the first of the events a request generates.' },
    { t: 'read', h: 'The same policy as the API server reads it',
      body: 'This file goes to kube-apiserver with `--audit-policy-file`, plus `--audit-log-path` for a file backend. A policy with no rules is invalid. The exact `omitStages` and the stage names (`RequestReceived`, `ResponseStarted`, `ResponseComplete`, `Panic`) come from the Kubernetes docs.',
      code: 'apiVersion: audit.k8s.io/v1\nkind: Policy\nomitStages:\n  - "RequestReceived"\nrules:\n  - level: None\n    users: ["system:kube-proxy"]\n    verbs: ["watch"]\n    resources:\n    - group: ""\n      resources: ["endpoints", "services"]\n  - level: Metadata          # never Request/RequestResponse for secrets\n    resources:\n    - group: ""\n      resources: ["secrets", "configmaps"]\n  - level: Request\n    resources:\n    - group: ""\n      resources: ["pods/exec"]\n  - level: Metadata          # catch-all', lang: 'YAML' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** no audit policy at all ("the default is fine": the default is nothing is logged), a `RequestResponse` catch-all that fills the disk and stores Secret bodies, or logs nobody reads.\n\n**Best practice:** log Secrets, ConfigMaps and token requests at Metadata, `pods/exec`, `pods/portforward` and RBAC changes at Request, ship the log off the node, keep it long enough for an investigation, and alert on the events that matter: new ClusterRoleBindings, `exec` into production pods, failed authentication bursts. On a managed cluster (GKE, EKS, AKS) the cloud provider sets the policy; you enable and query the logs.' },
    { t: 'quiz', kind: 'fill', q: 'Which audit level records the request body but **not** the response body? (one word)', answer: ['Request'], placeholder: 'level', why: 'Metadata has no bodies, Request adds the request body, RequestResponse adds the response too.' },
    { t: 'recap', points: ['Nothing is logged unless kube-apiserver has `--audit-policy-file`.', 'Levels: None, Metadata, Request, RequestResponse. More detail costs disk and can leak data.', 'The **first matching rule** sets the level, so order narrow rules first and end with a catch-all.', 'Keep Secrets at Metadata; ship logs off the node and alert on high-risk events.'],
      cheat: [['--audit-policy-file=<policy.yaml>', 'kube-apiserver: the policy'], ['--audit-log-path=<file>', 'kube-apiserver: write events to a file'], ['level: Metadata', 'who, what, when; no bodies'], ['omitStages: ["RequestReceived"]', 'one event per request instead of two']] }
  ]
};

/* ---------- Lesson 12: runtime detection ---------- */
const KS4_EVENTS = [
  { id: 'a', label: 'bash in a prod web pod', sub: 'tty · attack', proc: 'bash', container: true, tty: true, ns: 'prod', image: 'web', attack: true },
  { id: 'b', label: 'sh -c from a reverse shell', sub: 'no tty · attack', proc: 'sh', container: true, tty: false, ns: 'prod', image: 'web', attack: true },
  { id: 'c', label: 'bash over SSH on the node', sub: 'host · expected', proc: 'bash', container: false, tty: true, ns: 'host', image: '-', attack: false },
  { id: 'd', label: 'SRE debug shell in dev', sub: 'tty · expected', proc: 'bash', container: true, tty: true, ns: 'dev', image: 'debug', attack: false },
  { id: 'e', label: 'helm hook runs sh', sub: 'kube-system · expected', proc: 'sh', container: true, tty: false, ns: 'kube-system', image: 'helm-hook', attack: false },
  { id: 'f', label: 'nginx worker starts', sub: 'prod · expected', proc: 'nginx', container: true, tty: false, ns: 'prod', image: 'web', attack: false }
];
function KS4_rt(s) {
  const v = s.v, alert = {};
  for (const e of KS4_EVENTS) {
    let hit = true;
    if (v.container && !e.container) hit = false;
    if (v.shell && !['sh', 'bash', 'zsh'].includes(e.proc)) hit = false;
    if (v.tty && !e.tty) hit = false;
    if (v.nokube && e.ns === 'kube-system') hit = false;
    if (v.except === 'ignore namespace dev' && e.ns === 'dev') hit = false;
    if (v.except === 'ignore namespace prod' && e.ns === 'prod') hit = false;
    if (v.except === 'ignore image helm-hook' && e.image === 'helm-hook') hit = false;
    alert[e.id] = hit;
  }
  const tp = KS4_EVENTS.filter(e => e.attack && alert[e.id]).length, fn = KS4_EVENTS.filter(e => e.attack && !alert[e.id]).length, fp = KS4_EVENTS.filter(e => !e.attack && alert[e.id]).length;
  return { alert, tp, fn, fp };
}
const KS4_runtime = {
  id: 'ks-runtime', title: 'Runtime detection with Falco-style rules', mins: 10, needs: 'ks-audit',
  goal: 'explain how a runtime rule turns system calls into alerts, and tune one so it catches the attack without drowning you in noise.',
  cards: [
    { t: 'read', h: 'Everything you set up can still be bypassed. How would you know?',
      body: 'Admission, RBAC and network policy are *prevention*. A zero-day, a stolen credential or a mistake can still get a shell into a running container. [[Runtime detection]] watches what containers actually do (which processes start, which files open, which connections go out) and alerts on behaviour that should never happen.\n\nTools such as [[Falco]] read system calls from the kernel (with eBPF or a kernel module) and match them against rules. A rule has a name, a description, a `condition`, an `output` and a `priority`. The tool alerts; it does not fix. A person, or a response job, decides what to do.',
      points: ['Detection, not prevention: it tells you the door was opened', 'Rules are conditions on events: process names, files, network, container and pod fields', 'The art is tuning: too broad and you drown in false alerts, too narrow and you miss attacks'] },
    { t: 'viz', h: 'From a system call to an alert', body: 'What happens when someone opens a shell in a container.', size: [800, 380],
      nodes: {
        pod: { x: 110, y: 190, label: 'Container', sub: 'bash starts', w: 140, kind: 'c' },
        ker: { x: 330, y: 190, label: 'Kernel', sub: 'execve syscall', w: 140, kind: 'n' },
        sen: { x: 540, y: 190, label: 'Sensor', sub: 'eBPF probe', w: 130, kind: 'b' },
        eng: { x: 540, y: 80, label: 'Rule engine', sub: 'condition matches?', w: 170, kind: 'b', state: 'off' },
        out: { x: 720, y: 80, label: 'Alert', sub: 'Warning', w: 100, kind: 'e', state: 'off' },
        res: { x: 720, y: 300, label: 'Response', sub: 'page, label, kill pod', w: 160, kind: 'd', state: 'off' }
      },
      edges: [['pod', 'ker'], ['ker', 'sen'], ['sen', 'eng', { dash: true }], ['eng', 'out', { dash: true }], ['out', 'res', { dash: true }]],
      steps: [
        { cap: 'Someone runs `kubectl exec -it web -- bash`. The container runtime starts `bash` with an execve system call.', do: [['send', 'pod', 'ker', 'execve bash'], ['set', 'pod', { state: 'warn' }]] },
        { cap: 'The sensor sees the call, with container and Kubernetes metadata (pod, namespace) attached.', do: [['send', 'ker', 'sen', 'event'], ['set', 'sen', { state: 'active' }]] },
        { cap: 'The rule engine tests each event against every rule\'s condition, here: a shell starts inside a container.', do: [['send', 'sen', 'eng', 'event + metadata'], ['set', 'eng', { state: 'active' }]] },
        { cap: 'It matches: an alert is built from the rule\'s `output` template, with the user, pod, shell and command line.', do: [['send', 'eng', 'out', 'alert'], ['set', 'out', { state: 'bad' }]] },
        { cap: 'The alert goes to your channel or a response job. Detection is only useful if someone reads it and acts.', do: [['send', 'out', 'res', 'notify'], ['set', 'res', { state: 'ok' }]] },
        { cap: 'A legitimate helm hook also runs `sh`. Without tuning, it alerts too. That is a false positive.', do: [['note', 'eng', 'noise']] }
      ],
      predict: { at: 3, q: 'A Falco-style rule fires. What does the tool itself do to the container?', options: ['Nothing: it raises an alert; blocking is a separate job', 'It kills the pod', 'It blocks the network', 'It rolls back the Deployment'], answer: 0, why: 'Falco detects and alerts. Responses (kill the pod, apply a deny policy, page someone) are built on top, for example with an event-driven responder. Some other tools can block, but plain rule matching only observes.' } },
    { t: 'quiz', q: 'Why is a rule like "alert on every `sh` process anywhere" a bad idea?',
      options: ['It is full of false positives from build jobs, hooks and the host', 'Shell processes cannot be detected', 'Rules cannot use process names', 'It would stop the containers'], answer: 0,
      why: 'Many normal things start shells. A noisy rule trains people to ignore alerts. Narrow it with the container scope, a terminal, the namespace or an image, and exceptions that name exactly the known-good job.',
      whyNot: { 1: 'Process execution is exactly what these tools see.', 2: 'Process names such as `proc.name` are a core field.', 3: 'A rule only observes; it does not stop anything.' } },
    { t: 'play', kind: 'controls', h: 'Try it: tune the rule',
      body: 'Six events happened in the last hour: two are attacks (red outline in the list), four are normal. Switch conditions on to alert on the attacks and not on the rest.', size: [800, 300],
      init: () => ({ v: { container: false, shell: false, tty: false, nokube: false, except: 'no exceptions' }, sawMiss: false }),
      controls: [
        { id: 'container', type: 'toggle', label: 'Only inside a container (container.id != host)' },
        { id: 'shell', type: 'toggle', label: 'Only shells (proc.name in sh, bash, zsh)' },
        { id: 'tty', type: 'toggle', label: 'Only with a terminal attached (proc.tty != 0)' },
        { id: 'nokube', type: 'toggle', label: 'Skip the kube-system namespace' },
        { id: 'except', type: 'select', label: 'Exception', options: ['no exceptions', 'ignore namespace dev', 'ignore namespace prod', 'ignore image helm-hook'] }
      ],
      update(s) { const r = KS4_rt(s); if (r.fn > 0 && s.v.except === 'ignore namespace prod') s.sawMiss = true; },
      readout: s => { const r = KS4_rt(s); return [['Attacks caught', r.tp + ' of 2'], ['False alarms', String(r.fp)], ['Attacks missed', String(r.fn)]]; },
      view: s => {
        const r = KS4_rt(s), st = e => r.alert[e.id] ? (e.attack ? 'ok' : 'warn') : (e.attack ? 'bad' : 'off');
        const nodes = {}; KS4_EVENTS.forEach((e, i) => { nodes[e.id] = { x: 130 + (i % 3) * 270, y: 60 + Math.floor(i / 3) * 90, label: e.label, sub: e.sub, w: 240, kind: e.attack ? 'e' : 'n', state: st(e) }; });
        return { nodes, vars: { alerts: KS4_EVENTS.filter(e => r.alert[e.id]).length } };
      },
      goals: [
        { text: 'Catch both attacks with at most two false alarms', check: s => { const r = KS4_rt(s); return r.fn === 0 && r.fp <= 2; }, solve: [{ container: true, shell: true }] },
        { text: 'Catch both attacks with no false alarms at all', check: s => { const r = KS4_rt(s); return r.fn === 0 && r.fp === 0; }, solve: [{ container: true, shell: true, nokube: true, except: 'ignore namespace dev' }] },
        { text: 'Break it: add an exception that is too broad and watch the attacks disappear', check: s => s.sawMiss, solve: [{ except: 'ignore namespace prod' }] }
      ],
      hints: ['The attacks are shells inside containers. Switch on the container and shell conditions.', 'Two noisy events remain: a helm hook in kube-system and a debug shell in dev. Remove one with a toggle, the other with the exception list.', 'Try the "ignore namespace prod" exception. The noise goes away, and so does the attack.'],
      done: 'Notice the terminal condition: it removes the reverse shell too, because attackers rarely allocate a terminal. Every condition you add trades noise for blind spots. Test a rule against recorded events before you trust it.' },
    { t: 'read', h: 'What a rule looks like',
      body: 'A rule is YAML with `rule`, `desc`, `condition`, `output` and `priority` (the priorities run from EMERGENCY to DEBUG), and optional `tags`. The condition uses fields such as `evt.type`, `proc.name` and `container.id`. Field names change between Falco versions and with its Kubernetes metadata plugin, so list the fields of your version before you copy a rule. The default rules cover shells in containers, writes under `/etc`, reading `/etc/shadow` and unexpected outbound connections.',
      code: '- rule: shell_in_container\n  desc: notice shell activity within a container\n  condition: >\n    (evt.type in (execve, execveat)) and\n    container.id != host and\n    (proc.name = bash or proc.name = sh)\n  output: >\n    shell in a container (user=%user.name container=%container.name\n    shell=%proc.name parent=%proc.pname cmdline=%proc.cmdline)\n  priority: WARNING', lang: 'YAML' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** installing the sensor and turning on every default rule, then muting the channel after a week of noise. Or sending alerts to a place nobody watches.\n\n**Best practice:** start in a test namespace, read a week of alerts, and write exceptions that name the known-good (an image, a namespace, a command), never a whole environment. Route alerts by priority, attach the pod and namespace to every alert, and rehearse a response: isolate the pod with a NetworkPolicy, collect evidence, then replace it. Detection complements prevention; it never replaces it.' },
    { t: 'quiz', kind: 'multi', q: 'Which of these are good ways to reduce false positives in a runtime rule? Pick all.',
      options: ['Scope the rule to containers, not the host', 'Add an exception for one known-good image', 'Ignore the whole `prod` namespace', 'Require the process to be a shell'], answer: [0, 1, 3],
      why: 'Scope and name what is expected. Ignoring a whole namespace hides real attacks there.',
      whyNot: { 2: 'That is exactly where attackers go. Exceptions should name the known-good, not an environment.' } },
    { t: 'recap', points: ['[[Runtime detection]] watches system calls and alerts on suspicious behaviour; [[Falco]] is the common open-source tool.', 'A rule has `rule`, `desc`, `condition`, `output`, `priority`, and optional `tags`.', 'It detects; something else must respond.', 'Tuning is the work: scope the rule, then add narrow exceptions. Never ignore a whole production namespace.'],
      cheat: [['condition: container.id != host and proc.name = bash', 'a shell inside a container'], ['priority: WARNING', 'EMERGENCY … DEBUG'], ['output: shell in a container (user=%user.name cmdline=%proc.cmdline)', 'alert text with fields'], ['falco --list', 'list the fields your version knows']] }
  ]
};

/* ---------- Lesson 13: production checklist ---------- */
const KS4_ATTACKS = [
  ['rootpod', 'Pod asks for privileged + hostPath', 'adm'],
  ['token', 'Stolen token lists every Secret', 'adm'],
  ['scan', 'Hacked pod scans the network', 'net'],
  ['image', 'Unsigned, tampered image deployed', 'net'],
  ['etcd', 'An etcd backup is stolen', 'det'],
  ['miner', 'Crypto-miner starts in a pod', 'net']
];
// the group that prevents an attack, and the one that would at least notice it
function KS4_day(v) {
  return KS4_ATTACKS.map(([id, text, stop]) => {
    if (v[stop]) return { id, text, res: 'stopped' };
    if (id !== 'etcd' && v.det) return { id, text, res: 'detected' };
    return { id, text, res: 'breach' };
  });
}
const KS4_RES = { stopped: 'stopped', detected: 'only noticed', breach: 'BREACH, unnoticed' };
const KS4_check = {
  id: 'ks-checklist', title: 'The production checklist', mins: 10, needs: 'ks-runtime',
  goal: 'combine every control from this course into a layered cluster, and check a real cluster against a short production checklist.',
  cards: [
    { t: 'read', h: 'Which control stops which attack?',
      body: 'Every control you met stops a different step of an attack. None is enough alone. Group them in three:\n\n**Admission and identity:** Pod Security `restricted`, your VAP rules, least-privilege RBAC, no needless tokens.\n**Network and supply chain:** default-deny NetworkPolicy, images pinned by digest and verified signatures.\n**Data and detection:** encryption at rest, an audit policy, runtime rules.\n\nPrevent first, then detect what slips through.',
      points: ['Prevention shrinks the blast radius', 'Detection tells you when prevention failed', 'Verification, not trust: test each control from the attacker\'s side'] },
    { t: 'viz', h: 'Defence in depth, end to end', body: 'One request\'s journey through every layer of the course.', size: [800, 380],
      nodes: {
        usr: { x: 70, y: 190, label: 'Caller', w: 90, kind: 'a' },
        id: { x: 200, y: 190, label: 'Identity', sub: 'authn · RBAC', w: 110, kind: 'b' },
        adm: { x: 340, y: 190, label: 'Admission', sub: 'PSA · VAP', w: 110, kind: 'b' },
        img: { x: 480, y: 190, label: 'Image', sub: 'digest · signed', w: 110, kind: 'c' },
        net: { x: 620, y: 190, label: 'Network', sub: 'default deny', w: 110, kind: 'c' },
        sec: { x: 740, y: 90, label: 'Secrets', sub: 'encrypted', w: 100, kind: 'd' },
        aud: { x: 340, y: 320, label: 'Audit log', w: 110, kind: 'n' },
        rt: { x: 620, y: 320, label: 'Runtime rules', w: 130, kind: 'n' }
      },
      edges: [['usr', 'id'], ['id', 'adm'], ['adm', 'img'], ['img', 'net'], ['net', 'sec', { dash: true }], ['id', 'aud', { dash: true }], ['net', 'rt', { dash: true }]],
      steps: [
        { cap: 'A deploy request starts. Authentication and RBAC decide whether this identity may create the pod.', do: [['send', 'usr', 'id', 'create pod'], ['set', 'id', { state: 'ok' }]] },
        { cap: 'Admission checks the pod: restricted Pod Security and your own CEL rules.', do: [['send', 'id', 'adm', 'pod'], ['set', 'adm', { state: 'ok' }]] },
        { cap: 'The image is pinned by digest, and its signature and identity are verified.', do: [['send', 'adm', 'img', 'image@sha256'], ['set', 'img', { state: 'ok' }]] },
        { cap: 'The pod starts with default-deny networking and only the paths you allowed. It reads an encrypted Secret.', do: [['send', 'img', 'net', 'start'], ['set', 'net', { state: 'ok' }], ['send', 'net', 'sec', 'read']] },
        { cap: 'Meanwhile the audit log records who did what, and runtime rules watch the process for surprises.', do: [['send', 'id', 'aud', 'event'], ['send', 'net', 'rt', 'syscalls'], ['set', 'aud', { state: 'active' }], ['set', 'rt', { state: 'active' }]] },
        { cap: 'If one layer is bypassed, the next stops it, or at least notices. That is the point of layers.', do: [['note', 'adm', 'one fails → next holds']] }
      ],
      predict: { at: 4, q: 'An attacker bypasses admission with a zero-day. Which controls still limit the damage? Pick the best answer.', options: ['Network policy, RBAC, encryption, and detection', 'None: admission was the only one', 'Only the audit log, after the fact', 'The container image digest'], answer: 0, why: 'Each layer has its own job. The pod still has a least-privilege identity, a default-deny network and encrypted data, and runtime rules and the audit log record what it does.' } },
    { t: 'quiz', q: 'Your cluster has Pod Security `restricted`, but every service account is bound to `cluster-admin`. What is the main problem?',
      options: ['Any compromised pod can use the API as an admin, whatever its securityContext', 'The pods will not start', 'Pod Security is switched off by cluster-admin', 'Audit logs are lost'], answer: 0,
      why: 'Controls cover different steps. A hardened container with a cluster-admin token is a short path to the whole cluster.',
      whyNot: { 1: 'Pods start fine; the problem is what they can do.', 2: 'Pod Security is an admission setting and has no relation to bound roles.', 3: 'Audit logging is independent of RBAC.' } },
    { t: 'play', kind: 'controls', h: 'Try it: survive attack day',
      body: 'Six attacks run when you press the button. Switch on groups of controls and see which attacks are stopped, only noticed, or go through.', size: [800, 330],
      init: () => ({ v: { adm: false, net: false, det: false }, res: null, sawAll: false, sawDetect: false, allStopped: false }),
      controls: [
        { id: 'adm', type: 'toggle', label: 'Admission and identity: Pod Security restricted, least-privilege RBAC' },
        { id: 'net', type: 'toggle', label: 'Network and supply chain: default-deny, signed digests only' },
        { id: 'det', type: 'toggle', label: 'Data and detection: encryption at rest, audit policy, runtime rules' },
        { id: 'run', type: 'button', label: 'Run attack day', tone: 'bad', run(s, io) {
          const r = KS4_day(s.v); s.res = r;
          if (r.every(x => x.res === 'breach')) s.sawAll = true;
          if (r.filter(x => x.res === 'detected').length === 5) s.sawDetect = true;
          if (r.every(x => x.res === 'stopped')) s.allStopped = true;
          io.send('atk', 'tgt', 'attacks', r.every(x => x.res === 'stopped') ? 'ok' : 'bad');
        } }
      ],
      update(s) { s.res = null; },
      readout: s => s.res ? s.res.map(x => [x.text, KS4_RES[x.res]]) : [['Attack day', 'press Run']],
      view: s => {
        const r = s.res, st = x => !r ? 'off' : (x.res === 'stopped' ? 'ok' : x.res === 'detected' ? 'warn' : 'bad');
        const nodes = { atk: { x: 90, y: 150, label: 'Attacker', w: 110, kind: 'e' }, tgt: { x: 330, y: 150, label: 'Cluster', sub: [s.v.adm, s.v.net, s.v.det].filter(Boolean).length + ' of 3 control groups', w: 190, kind: 'a' } };
        KS4_ATTACKS.forEach(([id, text], i) => { nodes[id] = { x: 620, y: 40 + i * 50, label: text, w: 300, kind: 'n', state: r ? st(r[i]) : 'off' }; });
        return { nodes, edges: [['atk', 'tgt', { dash: true }]] };
      },
      goals: [
        { text: 'Run attack day with every control off: all six attacks succeed unnoticed', check: s => s.sawAll, solve: ['run'] },
        { text: 'Turn on only the detection group: five attacks are noticed but not stopped, and only the stolen etcd backup is stopped (it is encrypted)', check: s => s.sawDetect, solve: [{ det: true }, 'run'] },
        { text: 'Turn on all three groups: every attack is stopped', check: s => s.allStopped, solve: [{ adm: true, net: true, det: true }, 'run'] }
      ],
      hints: ['Press Run attack day with everything off first.', 'Detection alone prevents almost nothing. The one thing in that group that stops an attack is encryption at rest.', 'Prevention needs all three groups, because each stops different attacks.'],
      done: 'The lesson of the lab: detection tells you about a breach, but only prevention stops it, and no group of controls covers every attack. Layers are the answer.' },
    { t: 'check', h: 'Check it on your own cluster',
      body: 'Run each check against a cluster you may test. Tick each item when it passes.',
      items: [
        '`kubectl get ns --show-labels` shows a `pod-security.kubernetes.io/enforce` level on every namespace except exempt system ones',
        '`kubectl get clusterrolebindings -o wide` has no `cluster-admin` binding to a service account or `system:authenticated`',
        '`kubectl auth can-i --list --as=system:serviceaccount:<ns>:default -n <ns>` shows only the basics for the default service account',
        '`kubectl get networkpolicy -A` lists a default-deny policy in each application namespace, and a `wget` test proves it blocks',
        'No pod image uses a mutable tag: `kubectl get pods -A -o jsonpath=\'{..image}\'` shows digests or pinned versions you verify',
        'Secrets are encrypted at rest (an etcd read shows `k8s:enc:`), or the provider is a managed KMS',
        'The API server has an audit policy and the logs leave the node',
        'A runtime detection tool is running and its alerts reach a person'
      ], code: 'kubectl get ns --show-labels\nkubectl get clusterrolebindings -o wide\nkubectl auth can-i --list --as=system:serviceaccount:default:default -n default\nkubectl get networkpolicy -A', lang: 'bash' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** treating security as a one-off project: a hardening sprint, a report, then drift. Another is copying a checklist without ever testing that each control fails closed.\n\n**Best practice:** put the controls in code (manifests, Helm values, policies in Git), enforce them in CI and in admission, and **test them from the attacker\'s side** on a schedule: can a new pod run privileged? Can a pod in one namespace reach another? Can the default service account list secrets? Upgrade Kubernetes within its support window (the latest release as of December 2026 is v1.38), because security fixes land in patch releases.' },
    { t: 'quiz', kind: 'order', q: 'Order these hardening steps for a cluster that has none of them, from first to last.',
      items: ['Turn on audit logging so you can see what is happening', 'Put warn/audit Pod Security labels on namespaces, fix the manifests, then enforce', 'Add default-deny NetworkPolicy plus the allow rules each app needs', 'Pin images by digest and add signature verification to admission'],
      why: 'Start with visibility, then the cheap and safe preventions, then the controls that need more app changes. Any sensible order that starts with visibility and ends with supply-chain enforcement is a good plan; this is one.' },
    { t: 'recap', points: ['Group the controls: admission and identity, network and supply chain, data and detection.', 'Prevention stops attacks; detection only tells you. You need both.', 'Test every control from the attacker\'s side, on a schedule.', 'Keep Kubernetes current: security fixes arrive in patch releases (latest minor, December 2026: v1.38).'],
      cheat: [['kubectl get ns --show-labels', 'Pod Security levels'], ['kubectl auth can-i --list --as=system:serviceaccount:<ns>:<sa> -n <ns>', 'what can this pod do?'], ['kubectl get networkpolicy -A', 'default-deny everywhere?'], ['kubectl version', 'client and server versions']] }
  ]
};

const KS4 = { title: 'Detect and ship', desc: 'Stage 4. Audit logging policy, runtime detection with Falco-style rules, and the production checklist that ties the layers together.', lessons: [KS4_audit, KS4_runtime, KS4_check] };

;
// The course's command dictionary: every kubectl, cosign, syft and shell command and flag the labs use.
// Facts checked against Kubernetes v1.38 (released 2026-12-16): kubectl 1.36.1 against an API server v1.37.0 on kind, the kubernetes.io docs, and cosign v3.1.7 (December 2026).
// Fields: kind, name (where the name comes from: a memory hook), what, use, flags [[flag, meaning]], ex [[line, what you see]], trap, also, match (regex source).
const KSC_NS = ['-n, --namespace <ns>', 'the namespace to use; the default is the context\'s namespace, usually `default`'];
const KSC_AS = ['--as <user>', 'act as this user or service account (needs the `impersonate` verb unless you are admin)'];
const KSC_OUT = ['-o, --output <format>', 'how to print: `yaml`, `json`, `name`, `wide` or `jsonpath=\'{…}\'`'];
const COMMANDS = {
  /* ---------------- who am I, may I ---------------- */
  'kubectl auth whoami': { kind: 'kubectl · identity',
    name: '"Who am I": asks the API server what identity it sees for your credentials.',
    what: 'Prints the user name, groups and extra attributes the API server derived from your certificate or token. It is the quickest check that a new credential works and carries the groups you expect.',
    use: 'kubectl auth whoami',
    flags: [KSC_AS, KSC_OUT],
    ex: [['kubectl auth whoami', 'Username kubernetes-admin · Groups [kubeadm:cluster-admins system:authenticated]'], ['kubectl auth whoami --as=jane', 'Username jane · Groups [system:authenticated]']],
    trap: 'With `--as`, you see the identity you asked for, not proof that you may impersonate it; a non-admin caller without the `impersonate` verb is refused.',
    also: ['kubectl auth can-i', 'kubectl create token'] },
  'kubectl auth can-i': { kind: 'kubectl · RBAC',
    name: '"Can I": asks the API server whether a verb on a resource is allowed.',
    what: 'Prints `yes` or `no` for one permission, for you or, with `--as`, for someone else. The exit code is 0 for yes and 1 for no, so scripts can test it. `--list` shows every rule that applies to an identity in a namespace.',
    use: 'kubectl auth can-i <verb> <resource> [--as <user>] [-n <ns>]',
    flags: [KSC_NS, KSC_AS, ['--list', 'list everything the identity may do in the namespace'], ['-q, --quiet', 'print nothing; only set the exit code']],
    ex: [['kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n dev', 'yes (exit 0) or no (exit 1)'], ['kubectl auth can-i \'*\' \'*\' -n lab --as=eve', 'yes: eve is admin in lab'], ['kubectl auth can-i list nodes --as=jane', 'Warning: resource \'nodes\' is not namespace scoped, then no']],
    trap: 'You can only check others with `--as` because your own credentials do the asking. A "yes" for `*`/`*` in one namespace does not mean cluster-wide: add `-n`, or check a cluster-scoped resource.',
    also: ['kubectl create role', 'kubectl create rolebinding', 'echo'] },

  /* ---------------- RBAC objects ---------------- */
  'kubectl create role': { kind: 'kubectl · RBAC',
    name: 'Create a Role: a list of verbs on resources, inside one namespace.',
    what: 'Builds a Role object from `--verb` and `--resource`. A non-standard verb prints a warning but is accepted. An unknown resource fails with `the server doesn\'t have a resource type`. A non-admin may only create roles that grant what they already hold, unless they have `escalate`.',
    use: 'kubectl create role <name> --verb=<v,…> --resource=<r,…> [--resource-name=<n>] [-n <ns>]',
    flags: [['--verb <v,…>', 'comma-separated verbs: get, list, watch, create, update, patch, delete, …'], ['--resource <r,…>', 'comma-separated resources, such as `pods` or `pods/log`'], ['--resource-name <name>', 'restrict the rule to one named object'], KSC_NS, KSC_AS],
    ex: [['kubectl create role pod-reader --verb=get,list,watch --resource=pods -n dev', 'role.rbac.authorization.k8s.io/pod-reader created'], ['kubectl create role bind-ca --verb=bind --resource=clusterroles --resource-name=cluster-admin -n lab', 'role … created: lets its holder bind only cluster-admin']],
    trap: 'A Role grants nothing until a RoleBinding points to it. Typing `--verb=*` or `--resource=*` is the quickest way to hand out too much.',
    also: ['kubectl create rolebinding', 'kubectl auth can-i'] },
  'kubectl create rolebinding': { kind: 'kubectl · RBAC',
    name: 'Bind a Role or ClusterRole to subjects, inside one namespace.',
    what: 'Builds a RoleBinding. Give exactly one of `--role` or `--clusterrole`, and subjects with `--user`, `--group` or `--serviceaccount=<namespace>:<name>`. The API server refuses a binding to a role that holds permissions you do not hold, unless you have `bind` on that role.',
    use: 'kubectl create rolebinding <name> (--role=<r> | --clusterrole=<cr>) --serviceaccount=<ns>:<sa> [-n <ns>]',
    flags: [['--role <name>', 'a Role in the same namespace'], ['--clusterrole <name>', 'a ClusterRole; its permissions apply only in this namespace'], ['--user <name>', 'bind to a user'], ['--group <name>', 'bind to a group'], ['--serviceaccount <ns>:<name>', 'bind to a service account'], KSC_NS, KSC_AS],
    ex: [['kubectl create rolebinding app-reads --role=pod-reader --serviceaccount=dev:app -n dev', 'rolebinding.rbac.authorization.k8s.io/app-reads created'], ['kubectl create rolebinding sneaky --clusterrole=cluster-admin --user=eve -n lab', 'error: failed to create rolebinding: … is attempting to grant RBAC permissions not currently held']],
    trap: 'A RoleBinding to a ClusterRole is scoped to its own namespace, which makes the built-in roles handy. A binding with no subject is created without complaint and does nothing.',
    also: ['kubectl create role', 'kubectl auth can-i'] },

  /* ---------------- identity objects ---------------- */
  'kubectl create serviceaccount': { kind: 'kubectl · identity',
    name: 'Create a ServiceAccount, the identity a pod uses to call the API.',
    what: 'Creates the account in a namespace. It has no permissions until you bind a role to it. Since 1.24 no token Secret is created for it.',
    use: 'kubectl create serviceaccount <name> [-n <ns>]',
    flags: [KSC_NS],
    ex: [['kubectl create serviceaccount report-bot -n dev', 'serviceaccount/report-bot created'], ['kubectl create serviceaccount report-bot -n dev', 'error: failed to create serviceaccount: serviceaccounts "report-bot" already exists']],
    trap: 'Every namespace already has a `default` service account that all pods without `serviceAccountName` use. Do not bind roles to it: that would grant them to every such pod.',
    also: ['kubectl create token', 'kubectl create rolebinding'] },
  'kubectl create token': { kind: 'kubectl · identity',
    name: 'Mint a token through the TokenRequest API.',
    what: 'Asks the API server for a short-lived, signed token for a service account. The default lifetime is one hour and the minimum is 10 minutes. `--audience` restricts which service may accept it.',
    use: 'kubectl create token <serviceaccount> [-n <ns>] [--duration 10m] [--audience <aud>]',
    flags: [['--duration <d>', 'lifetime, such as `10m` or `1h`; shorter than 10 minutes is refused'], ['--audience <aud>', 'who the token is for; the receiver should check it'], ['--bound-object-kind <kind>', 'bind the token to a Pod or Secret, with --bound-object-name'], KSC_NS],
    ex: [['kubectl create token report-bot -n dev --duration=10m --audience=vault', 'eyJhbGciOiJSUzI1NiIs… (a JWT)'], ['kubectl create token report-bot -n dev --duration=5s', 'error: … may not specify a duration less than 10 minutes']],
    trap: 'Treat the output like a password: it works until it expires, from anywhere. Short lifetimes and narrow audiences are the point.',
    also: ['kubectl create serviceaccount', 'kubectl auth whoami'] },
  'kubectl certificate approve': { kind: 'kubectl · identity',
    name: '"Approve" a pending CertificateSigningRequest, so the CA signs it.',
    what: 'Marks a CSR as approved. The signer then issues the certificate, which appears in `status.certificate`. `kubectl certificate deny` refuses it.',
    use: 'kubectl certificate approve <csr-name>',
    ex: [['kubectl certificate approve jane', 'certificatesigningrequest.certificates.k8s.io/jane approved'], ['kubectl get csr', 'jane … Approved,Issued']],
    trap: 'Approval needs its own RBAC permission (`update` on `certificatesigningrequests/approval`, and `approve` on the signer). Read the request\'s subject and usages before approving: it can name any user or group.',
    also: ['kubectl get', 'kubectl auth whoami'] },
  'kubectl config use-context': { kind: 'kubectl · kubeconfig',
    name: 'Switch the active context: which cluster, user and namespace kubectl uses.',
    what: 'Changes `current-context` in your kubeconfig and prints `Switched to context "name".` In the lab it switches between the cluster admin and the CI bot.',
    use: 'kubectl config use-context <name>',
    ex: [['kubectl config use-context admin', 'Switched to context "admin".']],
    trap: 'It changes a file, and every later command, so a production context left active is a classic accident. A wrong name gives `error: no context exists with the name: "x"`.',
    also: ['kubectl auth whoami'] },

  /* ---------------- everyday kubectl ---------------- */
  'kubectl get': { kind: 'kubectl · read',
    name: 'Get and list objects.',
    what: 'Lists objects of a type (or one by name). It needs `list` (or `get`) permission on that resource, and listing secrets shows their data with `-o yaml`.',
    use: 'kubectl get <type> [name] [-n <ns>] [-o yaml|name|jsonpath=…]',
    flags: [KSC_NS, KSC_OUT, ['-A, --all-namespaces', 'every namespace'], ['--show-labels', 'add a LABELS column'], KSC_AS],
    ex: [['kubectl get ns --show-labels', 'namespaces and their labels, including pod-security.kubernetes.io/*'], ['kubectl get csr', 'certificate requests and their condition'], ['kubectl get networkpolicy -n shop', 'policies and the pods they select'], ['kubectl get validatingadmissionpolicy', 'NAME VALIDATIONS PARAMKIND AGE (there is no short name such as `vap`)'], ['kubectl get secret db -n dev -o jsonpath=\'{.data.password}\'', 'UzNjcjN0IQ== (base64 of the value)']],
    trap: 'A Forbidden error names the verb and resource: `User "x" cannot list resource "pods"`. The fix is a Role for exactly that, not a wildcard.',
    also: ['kubectl describe', 'kubectl auth can-i'] },
  'kubectl describe': { kind: 'kubectl · read',
    name: 'Describe: a human-readable summary of one object, with related events.',
    what: 'Prints a readable view of a Role, RoleBinding, NetworkPolicy, Secret (sizes only) and more.',
    use: 'kubectl describe <type> <name> [-n <ns>]',
    flags: [KSC_NS],
    ex: [['kubectl describe role pod-reader -n dev', 'PolicyRule table: Resources, Non-Resource URLs, Resource Names, Verbs'], ['kubectl describe networkpolicy api-from-client -n shop', 'Allowing ingress traffic: From: PodSelector app=client']],
    trap: '`describe secret` shows only byte counts, not values. `kubectl get secret -o yaml` shows the values (base64).',
    also: ['kubectl get'] },
  'kubectl label': { kind: 'kubectl · write',
    name: 'Add, change or remove labels on an object.',
    what: 'For this course: sets the `pod-security.kubernetes.io/*` labels on a namespace. Changing an existing value needs `--overwrite`. If pods already break the new `enforce` level, kubectl prints a warning and still applies the label.',
    use: 'kubectl label ns <name> <key>=<value> [--overwrite]',
    flags: [['--overwrite', 'allow changing a label that already has a value']],
    ex: [['kubectl label ns dev pod-security.kubernetes.io/enforce=restricted', 'namespace/dev labeled'], ['kubectl label ns dev pod-security.kubernetes.io/enforce=baseline --overwrite', 'namespace/dev labeled'], ['kubectl label ns dev pod-security.kubernetes.io/enforce=strict --overwrite', 'The Namespace "dev" is invalid: … must be one of privileged, baseline, restricted']],
    trap: 'Without `--overwrite`, a second value fails with `error: \'…\' already has a value (restricted), and --overwrite is false`. Existing pods are not evicted by a new label.',
    also: ['kubectl get', 'kubectl apply'] },
  'kubectl apply': { kind: 'kubectl · write',
    name: '"Apply" a file: create or update what it describes.',
    what: 'Sends the objects in a file to the API server, through authentication, authorization and every admission check. `--dry-run=server` runs all of them without storing anything.',
    use: 'kubectl apply -f <file> [-n <ns>] [--dry-run=server]',
    flags: [['-f, --filename <file>', 'the manifest to apply'], ['--dry-run=server', 'run every check on the server, but store nothing'], KSC_NS, KSC_AS],
    ex: [['kubectl apply -f web.yaml -n dev', 'Error from server (Forbidden): … violates PodSecurity "restricted:latest": …'], ['kubectl apply -f no-latest.yaml', 'validatingadmissionpolicy…/no-latest-tag created, … binding created'], ['kubectl apply -f default-deny.yaml', 'networkpolicy.networking.k8s.io/default-deny-all created']],
    trap: 'If a file names its own namespace, `-n` must match it, or kubectl stops with "the namespace from the provided object does not match". Admission errors name the policy, level and fields: read them before guessing.',
    also: ['kubectl get', 'kubectl label'] },
  'kubectl run': { kind: 'kubectl · write',
    name: 'Run one pod from an image, the quick way.',
    what: 'Creates a pod with the given image. It is subject to Pod Security, admission policies and RBAC like any other pod, and a malformed image reference is rejected by kubectl itself.',
    use: 'kubectl run <name> --image=<image> [-n <ns>]',
    flags: [['--image <image>', 'the container image (required)'], KSC_NS],
    ex: [['kubectl run b --image=nginx:latest -n tagged', 'The pods "b" is invalid: : ValidatingAdmissionPolicy … denied request: …'], ['kubectl run api2 --image=nginx@sha256:abc -n shop', 'error: Invalid image name "nginx@sha256:abc": invalid reference format']],
    trap: 'A pod made this way has no securityContext, so it fails a `restricted` namespace. Use a manifest for anything you keep.',
    also: ['kubectl apply'] },
  'kubectl delete': { kind: 'kubectl · write',
    name: 'Delete an object.',
    what: 'Removes an object by type and name. In this course it removes a binding to show that a policy without its binding enforces nothing.',
    use: 'kubectl delete <type> <name> [-n <ns>]',
    flags: [KSC_NS],
    ex: [['kubectl delete validatingadmissionpolicybinding no-latest-tag-binding', 'validatingadmissionpolicybinding.admissionregistration.k8s.io "no-latest-tag-binding" deleted']],
    trap: 'There is no undo. Deleting a RoleBinding or a policy binding silently widens or narrows who is checked, so prefer reviewing changes in Git.',
    also: ['kubectl get'] },
  'kubectl exec': { kind: 'kubectl · pods',
    name: 'Execute a command inside a running container.',
    what: 'Runs a command in a pod. Everything after `--` is the command. It needs `create` on `pods/exec`, which is a very powerful permission, and it exits with the command\'s exit code.',
    use: 'kubectl exec [-n <ns>] <pod> -- <command…>',
    flags: [KSC_NS],
    ex: [['kubectl exec -n shop client -- wget -q --spider -T 3 http://api', 'no output and exit 0 when it can connect'], ['kubectl exec -n shop stranger -- wget -q --spider -T 3 http://api', 'wget: download timed out · command terminated with exit code 1']],
    trap: 'Always put `--` before the command so kubectl does not read its flags. Granting `pods/exec` is nearly the same as granting a shell on production.',
    also: ['wget', 'kubectl logs'] },
  'kubectl logs': { kind: 'kubectl · pods',
    name: 'Print a container\'s log output.',
    what: 'Reads the log of a pod (needs `get` on `pods/log`). In the escalation lab it shows the token a stolen-service-account pod printed.',
    use: 'kubectl logs <pod> [-n <ns>]',
    flags: [KSC_NS],
    ex: [['kubectl logs steal -n lab', 'eyJhbGciOiJSUzI1NiIs  (the start of the admin service account\'s token)']],
    trap: 'Logs are a place secrets leak: a token or password printed once stays in the log store. Never print credentials.',
    also: ['kubectl exec'] },
  'kubectl create secret generic': { kind: 'kubectl · secrets',
    name: 'Create a generic (Opaque) Secret from literals or files.',
    what: 'Stores each `--from-literal=key=value` as a base64 entry. The object is stored in etcd as plaintext unless encryption at rest is on.',
    use: 'kubectl create secret generic <name> --from-literal=<key>=<value> [-n <ns>]',
    flags: [['--from-literal <key=value>', 'one entry; repeat for more'], KSC_NS],
    ex: [['kubectl create secret generic api-key -n dev --from-literal=token=abc123', 'secret/api-key created']],
    trap: 'The value ends up in your shell history. For real secrets use a file (`--from-file`), an external secret store or a sealed manifest.',
    also: ['kubectl get', 'base64'] },

  /* ---------------- shell ---------------- */
  'cat': { kind: 'Shell',
    name: '"Concatenate": prints files to the screen.',
    what: 'Prints a manifest so you can read it before you apply it. In the lab the YAML files sit in the current directory.',
    use: 'cat <file>',
    ex: [['cat steal.yaml', 'a pod manifest whose serviceAccountName is admin-sa']],
    trap: 'Read manifests before you apply them: the security-relevant fields (serviceAccountName, hostNetwork, securityContext, image) are all in there.',
    also: ['kubectl apply'] },
  'echo': { kind: 'Shell',
    name: 'echo prints its arguments; `$?` is the exit code of the last command.',
    what: 'Prints text, or the last exit code. `kubectl auth can-i` exits 0 for yes and 1 for no.',
    use: 'echo <text>\necho $?',
    ex: [['echo $?', '0 after yes, 1 after no'], ['echo UzNjcjN0IQ== | base64 -d', 'S3cr3t!']],
    trap: '`$?` holds only the **last** command\'s result. Read it straight after the command you care about.',
    also: ['base64', 'kubectl auth can-i'] },
  'base64': { kind: 'Shell',
    name: 'Encode and decode base64, a text encoding.',
    what: 'With `-d` it turns base64 back into the original bytes. Secret values in a Kubernetes manifest are base64, so this is how anyone reads them.',
    use: 'base64 -d',
    flags: [['-d, --decode', 'decode base64 text (GNU and macOS accept `-d`)']],
    ex: [['kubectl get secret db -n dev -o jsonpath=\'{.data.password}\' | base64 -d', 'S3cr3t!']],
    trap: 'This is not decryption, because nothing was encrypted. Do not describe a Secret as safe because it "looks encoded".',
    also: ['kubectl get', 'echo'] },
  'wget': { kind: 'Shell · in the pod',
    name: '"Web get": fetches a URL. In a test it is a connection probe.',
    what: 'Used inside a pod to test whether a network path is open. With `-q --spider` it prints nothing and exits 0 on success. A blocked connection ends with `download timed out`; a name that cannot be resolved gives `bad address`.',
    use: 'wget -q --spider -T <seconds> <url>',
    flags: [['-q', 'quiet: no progress output'], ['--spider', 'check that the page is there; do not download it'], ['-T <seconds>', 'give up after this many seconds']],
    ex: [['wget -q --spider -T 3 http://api', 'exit 0 when reachable; "download timed out" when a NetworkPolicy drops it']],
    trap: 'A timeout can mean "blocked" or "down". Test the same path before the policy exists so you know the baseline. This is busybox wget; other images may print different words.',
    also: ['kubectl exec'] },

  /* ---------------- supply chain ---------------- */
  'cosign verify': { kind: 'cosign',
    name: 'Verify that an image has a valid signature from who you expect.',
    what: 'In keyless mode you must say which identity and OIDC issuer you trust. With `--key` it checks against a public key. Exits non-zero when it finds nothing valid.',
    use: 'cosign verify <image> --certificate-identity <id> --certificate-oidc-issuer <url>\ncosign verify --key cosign.pub <image@digest>',
    flags: [['--certificate-identity <id>', 'the signer\'s identity, such as a service account or a workflow URL'], ['--certificate-oidc-issuer <url>', 'the OIDC provider that vouched for that identity'], ['--key <file>', 'a public key to verify against']],
    ex: [['cosign verify registry.k8s.io/kube-apiserver:v1.37.0 --certificate-identity krel-trust@k8s-releng-prod.iam.gserviceaccount.com --certificate-oidc-issuer https://accounts.google.com', 'checks were performed … then the signature JSON'], ['cosign verify registry.k8s.io/kube-apiserver:v1.37.0 --certificate-identity attacker@example.com --certificate-oidc-issuer https://accounts.google.com', 'Error: no matching signatures: none of the expected identities matched …']],
    trap: 'Verifying "any signature" proves nothing: an attacker can sign too. Always pin the identity and issuer. `cosign verify` reports; it does not block a pod. An admission policy must call it.',
    also: ['cosign sign', 'cosign verify-attestation'] },
  'cosign sign': { kind: 'cosign',
    name: 'Sign an image, by its digest.',
    what: 'Signs the image\'s digest and pushes the signature to the registry next to it. Use `--yes` to skip the confirmation prompt in scripts. In CI you normally sign keyless, with the pipeline\'s own identity.',
    use: 'cosign sign --key cosign.key --yes <image>@sha256:…',
    flags: [['--key <file>', 'sign with this private key instead of keyless'], ['--yes', 'answer yes to the confirmation prompt']],
    ex: [['cosign sign --key cosign.key --yes registry.example.com/shop/api@sha256:049b…', 'Signing artifact… Pushing signature to: registry.example.com/shop/api']],
    trap: 'Sign the digest, not the tag: a tag can be moved after you signed. Without `--yes`, cosign asks for confirmation and in a script ends with "user declined the prompt".',
    also: ['cosign verify', 'cosign attest'] },
  'cosign attest': { kind: 'cosign',
    name: 'Attach a signed statement (an attestation) about an image.',
    what: 'Wraps a predicate file, such as an SBOM, in a signed in-toto statement and pushes it with the image. `--type` names the predicate: `spdxjson`, `cyclonedx`, `slsaprovenance` and others; the default is `custom`.',
    use: 'cosign attest --key cosign.key --type spdxjson --predicate sbom.spdx.json --yes <image>@sha256:…',
    flags: [['--key <file>', 'sign with this private key'], ['--type <type>', 'the predicate type, such as spdxjson or cyclonedx'], ['--predicate <file>', 'the document to attest (the SBOM)'], ['--yes', 'answer yes to the confirmation prompt']],
    ex: [['cosign attest --key cosign.key --type spdxjson --predicate sbom.spdx.json --yes registry.example.com/shop/api@sha256:049b…', 'Signing artifact…']],
    trap: 'A missing predicate file fails with `getting predicate reader: open …: no such file or directory`. The old `cosign download sbom` attachments are deprecated: attest instead.',
    also: ['cosign verify-attestation', 'syft'] },
  'cosign verify-attestation': { kind: 'cosign',
    name: 'Verify an image\'s attestation and its predicate type.',
    what: 'Checks that an attestation of the asked `--type` exists and is signed by the key (or identity) you trust, then prints it.',
    use: 'cosign verify-attestation --key cosign.pub --type spdxjson <image>@sha256:…',
    flags: [['--key <file>', 'a public key to verify against'], ['--type <type>', 'the predicate type to look for; default `custom`']],
    ex: [['cosign verify-attestation --key cosign.pub --type spdxjson registry.example.com/shop/api@sha256:049b…', 'checks were performed … then the signed payload'], ['cosign verify-attestation --key cosign.pub registry.example.com/shop/api@sha256:049b…', 'Error: none of the attestations matched the predicate type: custom, found: …']],
    trap: 'Forgetting `--type` makes cosign look for a `custom` predicate, which is the usual reason a good attestation is "not found".',
    also: ['cosign attest', 'cosign verify'] },
  'syft': { kind: 'syft',
    name: 'Syft, from Anchore: lists every package inside an image.',
    what: 'Scans an image (or a folder) and writes a software bill of materials. `-o spdx-json=<file>` writes SPDX JSON to a file; `-o cyclonedx-json` prints CycloneDX JSON.',
    use: 'syft <image> -o spdx-json=sbom.spdx.json',
    flags: [['-o, --output <format[=file]>', 'output format, optionally written to a file: spdx-json, cyclonedx-json, …']],
    ex: [['syft registry.example.com/shop/api@sha256:049b… -o spdx-json=sbom.spdx.json', 'writes sbom.spdx.json (progress goes to stderr)']],
    trap: 'An SBOM describes the image you scanned. Scan the digest you deploy, then attest it, so nobody can swap in another document later.',
    also: ['cosign attest'] }
};

;
// Assembles the Kubernetes security course. Facts follow Kubernetes v1.38 (released 2026-12-16; labs checked against kubectl 1.36 and an API server 1.37 on kind), cosign v3.1.7, December 2026.
const COURSE = {
  id: 'k8s-security',
  title: 'Kubernetes security',
  short: 'K8s security',
  subtitle: 'Identity, admission, network, secrets and the supply chain',
  tagline: 'Walk an attacker through the 4Cs, then close each door: authentication, RBAC and its escalation paths, Pod Security and CEL policies, securityContext, NetworkPolicy, Secrets, signed images, audit logs and runtime rules.',
  level: 'For developers and platform engineers · knows kubectl and Pods · no security background needed',
  // Brand mark: a shield with a check.
  icon: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z M9 12l2 2 4-4',
  outcomes: [
    'Describe the 4Cs threat model and say which control stops an attacker at each layer',
    'Authenticate with certificates and short-lived ServiceAccount tokens, and write least-privilege RBAC that you prove with kubectl auth can-i',
    'Spot the escalate, bind, impersonate and create-pods paths to cluster-admin',
    'Enforce Pod Security levels, write ValidatingAdmissionPolicy rules in CEL, and harden every container with a securityContext',
    'Lock traffic down with default-deny NetworkPolicy, and avoid the AND/OR selector trap',
    'Protect Secrets with RBAC, encryption at rest and KMS v2, and pin, sign and verify images with digests, cosign and SBOMs',
    'Write an audit policy, tune a Falco-style runtime rule and run a production checklist'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [KS1, KS2, KS3, KS4]
};

export default COURSE;
