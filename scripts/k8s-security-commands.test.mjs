// The Kubernetes security course: complete command dictionary, every goal solution runs, and the kubectl simulator answers like the real tool
// (kubectl 1.36 against an API server 1.37 on kind; see k8s-security-vs-real.mjs for the line-by-line replay) on the edge cases a learner will try:
// unknown flags, bad verbs and resources, escalation guards, impersonation, Pod Security messages, admission policies, token limits, base64,
// NetworkPolicy AND/OR, cosign errors, and code that only half works.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { checkCommands } from './lib/academy.mjs';

const dir = fileURLToPath(new URL('../content/academy/k8s-security/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const X = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;({ COURSE, KS0_new, KS0_run, KS0_can, KS0_dec, KS0_enc, KS0_argv, KS0_psaCheck, KS0_FILE_OBJS, KS0_fileText, KS2_okBare, KS2_okClean, KS2_okScope, KS2_SOLVED, KS4_level, KS4_rt, KS4_day, KS4_okNoise, KS4_okSecrets, KS4_okExec, KS4_SOLVED, KS3_world, KS3_cosignRun, KS3_syftRun })', { console });
const C = X.COURSE, lessons = C.modules.flatMap(m => m.lessons);
const lesson = id => lessons.find(l => l.id === id);
const play = id => lesson(id).cards.find(c => c.t === 'play');
const io = { send() {}, focus() {}, note() {} };
// run a line in a terminal playground the way the engine does: first matching command wins
function run(card, s, line) {
  for (const c of card.cmds) { const m = c.re.exec(line); if (m) { const r = c.run(m, s, io); return r && r.err !== undefined ? { err: String(r.err) } : { out: String(r && r.out !== undefined ? r.out : r ?? '') }; } }
  return { err: 'command not found: ' + line };
}
// a bare lab world for simulator edge cases
const world = (o = {}) => { const s = X.KS0_new(o); const $ = line => { const r = X.KS0_run(s, line, io); return { out: String(r.out ?? ''), err: r.err !== undefined, text: String(r.err ?? r.out ?? ''), exit: s.exit }; }; return { s, $ }; };
const base = () => world({ ns: { dev: {}, lab: {} }, nsLabels: { dev: { 'kubernetes.io/metadata.name': 'dev' }, lab: { 'kubernetes.io/metadata.name': 'lab' } }, sas: ['dev/app', 'lab/ci-bot'] });

test('every command entry is complete and every playground command and flag is explained', () => {
  const p = []; checkCommands(C, 'k8s-security', p); assert.deepEqual(p, []);
});

test('the course has 4 modules and 13 lessons, ids are unique and prefixed, every lesson has the required card shape', () => {
  assert.equal(C.modules.length, 4); assert.equal(lessons.length, 13);
  const ids = lessons.map(l => l.id); assert.equal(new Set(ids).size, ids.length);
  for (const l of lessons) {
    assert.match(l.id, /^ks-/); assert.equal(l.cards[0].t, 'read', l.id); assert.equal(l.cards.at(-1).t, 'recap', l.id);
    for (const t of ['viz', 'quiz', 'play']) assert.ok(l.cards.some(c => c.t === t), `${l.id} has no ${t}`);
    assert.ok(l.cards.filter(c => c.t === 'quiz').length >= 2, `${l.id} needs two quizzes`);
    for (const q of l.cards.filter(c => c.t === 'quiz' && (!c.kind || c.kind === 'mcq'))) for (let i = 0; i < q.options.length; i++) if (i !== q.answer) assert.ok(q.whyNot && q.whyNot[i], `${l.id}: wrong option ${i} of "${q.q.slice(0, 40)}" has no whyNot`);
  }
});

test('every terminal goal solution runs without an unexpected error, in order, and reaches its goal; no goal starts done', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal')) {
    const s = card.init();
    for (const g of card.goals) assert.ok(!g.check(card.init()), `${l.id}: goal already done at start: ${g.text}`);
    for (const g of card.goals) {
      for (const line of g.solve) { const r = run(card, s, line); assert.ok(!r.err || /Forbidden|forbidden|timed out|bad address|may not specify|denied|escalation|not currently held|Invalid|invalid/.test(r.err), `${l.id}: "${line}" → ${r.err}`); }
      assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`);
    }
  }
});

test('every controls goal solution reaches its goal in order, and no goal starts done', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'controls')) {
    const s = card.init();
    for (const g of card.goals) assert.ok(!g.check(card.init()), `${l.id}: goal already done at start: ${g.text}`);
    for (const g of card.goals) {
      for (const step of g.solve) {
        if (typeof step === 'string') card.controls.find(c => c.id === step).run(s, io);
        else { Object.assign(s.v, step); if (card.update) card.update(s, io); }
      }
      assert.ok(g.check(s), `${l.id}: goal not reached: ${g.text}`);
    }
  }
});

test('every Try chip is accepted by some command (no "command not found")', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal'))
    for (const line of card.try || []) assert.ok(card.cmds.some(c => c.re.test(line)), `${l.id}: no command matches "${line}"`);
});

test('every Try chip runs without crashing the simulator (errors are fine, exceptions are not)', () => {
  for (const l of lessons) for (const card of l.cards.filter(c => c.t === 'play' && c.kind === 'terminal')) {
    const s = card.init(); for (const line of card.try || []) assert.doesNotThrow(() => run(card, s, line), `${l.id}: ${line}`);
    assert.doesNotThrow(() => card.view(s));
  }
});

test('argument parsing: quotes, unknown flags, missing values, exit codes', () => {
  assert.deepEqual([...X.KS0_argv(`kubectl auth can-i '*' "a b" -n dev`)], ['kubectl', 'auth', 'can-i', '*', 'a b', '-n', 'dev']);
  const { $ } = base();
  let r = $('kubectl create role r1 --frob=1 -n dev'); assert.equal(r.text, "error: unknown flag: --frob\nSee 'kubectl create role --help' for usage."); assert.equal(r.exit, 1);
  r = $('kubectl create role r1 -x -n dev'); assert.match(r.text, /unknown shorthand flag: 'x' in -x/);
  r = $('kubectl create role r1 --verb'); assert.match(r.text, /flag needs an argument: --verb/);
  assert.equal($('kubectl create role -n dev --verb=get --resource=pods').text.split('\n')[0], 'error: exactly one NAME is required, got 0');
  assert.match($('kubectl auth can-i').text, /you must specify two arguments: verb resource or verb resource\/resourceName\./);
  assert.match($('kubectl nothing').text, /unknown command "nothing" for "kubectl"/);
  assert.equal($('helm list').exit, 127);
  assert.match($('kubectl get').text, /You must specify the type of resource to get/);
  assert.match($('kubectl get foo').text, /the server doesn't have a resource type "foo"/);
  assert.equal($('kubectl get pods -n nope').text, 'No resources found in nope namespace.');
  assert.match($('kubectl apply -f missing.yaml').text, /the path "missing.yaml" does not exist/);
  assert.match($('kubectl run x').text, /required flag\(s\) "image" not set/);
  assert.match($('kubectl get pods | grep x').text, /one command, or one command piped into `base64 -d`/);
});

test('RBAC: roles, bindings, can-i exit codes and the real error wording', () => {
  const { $, s } = base();
  assert.equal($('kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n dev').text, 'no');
  assert.equal(s.exit, 1);
  assert.equal($('kubectl create role pod-reader --verb=get,list,watch --resource=pods -n dev').text, 'role.rbac.authorization.k8s.io/pod-reader created');
  assert.match($('kubectl create role pod-reader --verb=get --resource=pods -n dev').text, /Error from server \(AlreadyExists\): roles.rbac.authorization.k8s.io "pod-reader" already exists/);
  assert.equal($('kubectl create role odd --verb=frob --resource=pods -n dev').text.split('\n')[0], "Warning: 'frob' is not a standard resource verb");
  assert.equal($('kubectl create role z --verb=get --resource=podz -n dev').text, 'the server doesn\'t have a resource type "podz"');
  assert.equal($('kubectl create role z --resource=pods -n dev').text, 'error: at least one verb must be specified');
  assert.equal($('kubectl create rolebinding app-reads --role=pod-reader --serviceaccount=dev:app -n dev').text, 'rolebinding.rbac.authorization.k8s.io/app-reads created');
  assert.equal($('kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n dev').text, 'yes'); assert.equal(s.exit, 0);
  assert.equal($('kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n lab').text, 'no');
  assert.equal($('kubectl auth can-i list secrets --as=system:serviceaccount:dev:app -n dev').text, 'no');
  assert.equal($('kubectl auth can-i delete pods --as=system:serviceaccount:dev:app -n dev').text, 'no');
  assert.equal($('kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n dev -q').text, ''); assert.equal(s.exit, 0);
  assert.equal($('kubectl auth can-i list nodes --as=jane').text, "Warning: resource 'nodes' is not namespace scoped\n\nno");
  assert.match($('kubectl create rolebinding b --role=a --clusterrole=view --user=x -n dev').text, /exactly one of clusterrole or role must be specified/);
  assert.match($('kubectl create rolebinding b --role=pod-reader --serviceaccount=dev -n dev').text, /serviceaccount must be <namespace>:<name>/);
  assert.match($('kubectl create rolebinding app-reads --role=pod-reader --user=x -n dev').text, /rolebindings.rbac.authorization.k8s.io "app-reads" already exists/);
  assert.match($('kubectl describe role pod-reader -n dev').text, /Resources {2}Non-Resource URLs {2}Resource Names {2}Verbs/);
  assert.equal(s.exit, 0);
  // a ClusterRole bound by a RoleBinding applies only in the binding's namespace
  $('kubectl create rolebinding v --clusterrole=view --user=jane -n dev');
  assert.equal($('kubectl auth can-i list pods --as=jane -n dev').text, 'yes'); assert.equal($('kubectl auth can-i list pods --as=jane -n lab').text, 'no');
  assert.equal($('kubectl auth can-i list secrets --as=jane -n dev').text, 'no', 'view does not include secrets');
});

test('escalation: the guard, bind, escalate, create pods, and impersonation', () => {
  const w = world({ ctx: 'ci-bot', contexts: { 'ci-bot': 'system:serviceaccount:lab:ci-bot' }, ns: { lab: {} }, nsLabels: { lab: { 'kubernetes.io/metadata.name': 'lab' } }, sas: ['lab/ci-bot', 'lab/admin-sa'],
    roles: { 'lab/mk-rb': { rules: [{ g: ['rbac.authorization.k8s.io'], r: ['rolebindings'], v: ['create'] }] }, 'lab/mk-role': { rules: [{ g: ['rbac.authorization.k8s.io'], r: ['roles'], v: ['create'] }] }, 'lab/pods-rw': { rules: [{ g: [''], r: ['pods', 'pods/log'], v: ['create', 'get', 'list'] }] } },
    rbs: ['mk-rb', 'mk-role', 'pods-rw'].map(r => ({ name: 'ci-' + r, ns: 'lab', roleKind: 'Role', roleName: r, subjects: [{ kind: 'ServiceAccount', name: 'ci-bot', ns: 'lab' }] })) });
  const { $, s } = w;
  let r = $('kubectl create rolebinding sneaky --clusterrole=cluster-admin --user=eve -n lab');
  assert.equal(r.text, 'error: failed to create rolebinding: rolebindings.rbac.authorization.k8s.io "sneaky" is forbidden: user "system:serviceaccount:lab:ci-bot" (groups=["system:serviceaccounts" "system:serviceaccounts:lab" "system:authenticated"]) is attempting to grant RBAC permissions not currently held:\n{APIGroups:["*"], Resources:["*"], Verbs:["*"]}\n{NonResourceURLs:["*"], Verbs:["*"]}');
  assert.equal(r.exit, 1);
  r = $('kubectl create role big --verb=* --resource=* -n lab'); assert.equal(r.text, 'Error from server (Forbidden): roles.rbac.authorization.k8s.io "big" is forbidden: user "system:serviceaccount:lab:ci-bot" (groups=["system:serviceaccounts" "system:serviceaccounts:lab" "system:authenticated"]) is attempting to grant RBAC permissions not currently held:\n{APIGroups:[""], Resources:["*"], Verbs:["*"]}');
  // the guard lets a role through that grants only what the bot holds
  assert.equal($('kubectl create role mine --verb=get,list --resource=pods -n lab').text, 'role.rbac.authorization.k8s.io/mine created');
  assert.match($('kubectl create role secrets --verb=get --resource=secrets -n lab').text, /Resources:\["secrets"\], Verbs:\["get"\]/);
  // not allowed to create at all
  assert.equal($('kubectl create serviceaccount z -n lab').text, 'error: failed to create serviceaccount: serviceaccounts is forbidden: User "system:serviceaccount:lab:ci-bot" cannot create resource "serviceaccounts" in API group "" in the namespace "lab"');
  assert.equal($('kubectl create secret generic s --from-literal=a=b -n lab').text, 'error: failed to create secret secrets is forbidden: User "system:serviceaccount:lab:ci-bot" cannot create resource "secrets" in API group "" in the namespace "lab"');
  assert.equal($('kubectl create token ci-bot -n lab').text, 'error: failed to create token: serviceaccounts "ci-bot" is forbidden: User "system:serviceaccount:lab:ci-bot" cannot create resource "serviceaccounts/token" in API group "" in the namespace "lab"');
  assert.equal($('kubectl get secrets -n lab').text, 'Error from server (Forbidden): secrets is forbidden: User "system:serviceaccount:lab:ci-bot" cannot list resource "secrets" in API group "" in the namespace "lab"');
  assert.equal($('kubectl get pods -n kube-system').text, 'Error from server (Forbidden): pods is forbidden: User "system:serviceaccount:lab:ci-bot" cannot list resource "pods" in API group "" in the namespace "kube-system"');
  assert.equal($('kubectl get pods -A').text, 'Error from server (Forbidden): pods is forbidden: User "system:serviceaccount:lab:ci-bot" cannot list resource "pods" in API group "" at the cluster scope');
  assert.equal($('kubectl delete pod steal -n lab').text, 'Error from server (Forbidden): pods "steal" is forbidden: User "system:serviceaccount:lab:ci-bot" cannot delete resource "pods" in API group "" in the namespace "lab"');
  assert.equal($('kubectl create clusterrole x --verb=get --resource=pods').text, 'Error from server (Forbidden): clusterroles.rbac.authorization.k8s.io is forbidden: User "system:serviceaccount:lab:ci-bot" cannot create resource "clusterroles" in API group "rbac.authorization.k8s.io" at the cluster scope');
  // impersonation without the verb (1.37 wording), then with it
  assert.equal($('kubectl get pods -n lab --as=jane').text, 'Error from server (Forbidden): pods is forbidden: User "system:serviceaccount:lab:ci-bot" cannot impersonate-on:user-info:list resource "pods" in API group "" in the namespace "lab"');
  // create pods = any service account in the namespace
  assert.equal($('kubectl apply -f steal.yaml').text, 'pod/steal created');
  assert.equal($('kubectl logs steal -n lab').text, 'eyJhbGciOiJSUzI1NiIs'); assert.deepEqual([...s.stolen], ['lab/admin-sa']);
  // as admin: bind on one clusterrole lets ci-bot bind exactly that one
  $('kubectl config use-context admin'); assert.equal(s.ctx, 'admin');
  $('kubectl create role bind-ca --verb=bind --resource=clusterroles --resource-name=cluster-admin -n lab'); $('kubectl create rolebinding ci-bind --role=bind-ca --serviceaccount=lab:ci-bot -n lab');
  $('kubectl config use-context ci-bot');
  assert.equal($('kubectl create rolebinding sneaky --clusterrole=cluster-admin --user=eve -n lab').text, 'rolebinding.rbac.authorization.k8s.io/sneaky created');
  $('kubectl config use-context admin'); assert.equal($('kubectl auth can-i \'*\' \'*\' -n lab --as=eve').text, 'yes'); assert.equal($('kubectl auth can-i \'*\' \'*\' -n default --as=eve').text, 'no');
  // `escalate` removes the guard for roles; impersonate lets ci-bot act as others
  $('kubectl create role esc --verb=escalate --resource=roles -n lab'); $('kubectl create rolebinding ci-esc --role=esc --serviceaccount=lab:ci-bot -n lab');
  $('kubectl create clusterrole imp --verb=impersonate --resource=users,groups'); $('kubectl create clusterrolebinding ci-imp --clusterrole=imp --serviceaccount=lab:ci-bot');
  $('kubectl config use-context ci-bot');
  assert.equal($('kubectl create role big2 --verb=* --resource=* -n lab').text, 'role.rbac.authorization.k8s.io/big2 created');
  assert.doesNotMatch($('kubectl get pods -n lab --as=jane').text, /impersonate-on/);
  assert.match($('kubectl auth can-i list pods --as=system:serviceaccount:lab:admin-sa -n lab').text, /selfsubjectaccessreviews.*impersonate-on:serviceaccount:create/); // users, not serviceaccounts, were granted
});

test('Pod Security Admission: labels, levels, real messages, existing pods and warn mode', () => {
  const { $, s } = world({ ns: { dev: {}, warnns: {} }, nsLabels: { dev: { 'kubernetes.io/metadata.name': 'dev' }, warnns: { 'kubernetes.io/metadata.name': 'warnns' } } });
  assert.equal($('kubectl label ns dev pod-security.kubernetes.io/enforce=restricted').text, 'namespace/dev labeled');
  assert.equal($('kubectl label ns dev pod-security.kubernetes.io/enforce=baseline').text, "error: 'pod-security.kubernetes.io/enforce' already has a value (restricted), and --overwrite is false");
  assert.equal($('kubectl label ns dev pod-security.kubernetes.io/enforce=restricted --overwrite').text, 'namespace/dev not labeled');
  assert.equal($('kubectl label ns dev pod-security.kubernetes.io/enforce=strict --overwrite').text, 'The Namespace "dev" is invalid: metadata.labels[pod-security.kubernetes.io/enforce]: Invalid value: "strict": must be one of privileged, baseline, restricted');
  assert.equal($('kubectl label ns dev pod-security.kubernetes.io/enforce-version=bogus --overwrite').text, 'The Namespace "dev" is invalid: metadata.labels[pod-security.kubernetes.io/enforce-version]: Invalid value: "bogus": must be "latest" or "v1.x"');
  assert.equal($('kubectl label ns nope a=b').text, 'Error from server (NotFound): namespaces "nope" not found');
  assert.equal($('kubectl label ns dev').text, 'error: at least one label update is required');
  const bare = $('kubectl apply -f web.yaml -n dev');
  assert.equal(bare.text, 'Error from server (Forbidden): error when creating "web.yaml": pods "web" is forbidden: violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false (container "web" must set securityContext.allowPrivilegeEscalation=false), unrestricted capabilities (container "web" must set securityContext.capabilities.drop=["ALL"]), runAsNonRoot != true (pod or container "web" must set securityContext.runAsNonRoot=true), seccompProfile (pod or container "web" must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")');
  assert.equal(bare.exit, 1);
  assert.match($('kubectl run web --image=nginx:1.27 -n dev').text, /^Error from server \(Forbidden\): pods "web" is forbidden: violates PodSecurity "restricted:latest": allowPrivilegeEscalation/);
  assert.match($('kubectl apply -f debug.yaml -n dev').text, /host namespaces \(hostNetwork=true\), privileged \(container "debug" must not set securityContext.privileged=true\), allowPrivilegeEscalation/);
  assert.match($('kubectl apply -f multi.yaml -n dev').text, /host namespaces \(hostPID=true\), hostPort \(container "app" uses hostPort 80\), allowPrivilegeEscalation != false.*unrestricted capabilities \(container "app" must set securityContext.capabilities.drop=\["ALL"\]; container "app" must not include "SYS_ADMIN" in securityContext.capabilities.add\), restricted volume types \(volume "host" uses restricted volume type "hostPath"\), runAsNonRoot != true.*runAsUser=0 \(pod and container "app" must not set runAsUser=0\), seccompProfile/);
  assert.equal($('kubectl apply -f web-hardened.yaml -n dev').text, 'pod/web created');
  assert.equal($('kubectl apply -f web-hardened.yaml -n dev').text, 'pod/web unchanged');
  $('kubectl label ns dev pod-security.kubernetes.io/enforce=baseline --overwrite');
  assert.equal($('kubectl apply -f debug.yaml -n dev').text, 'Error from server (Forbidden): error when creating "debug.yaml": pods "debug" is forbidden: violates PodSecurity "baseline:latest": host namespaces (hostNetwork=true), privileged (container "debug" must not set securityContext.privileged=true)');
  assert.match($('kubectl apply -f multi.yaml -n dev').text, /violates PodSecurity "baseline:latest": non-default capabilities \(container "app" must not include "SYS_ADMIN" in securityContext.capabilities.add\), host namespaces \(hostPID=true\), hostPath volumes \(volume "host"\), hostPort \(container "app" uses hostPort 80\)$/);
  assert.match($('kubectl apply -f web.yaml -n dev').text, /^The Pod "web" is invalid: spec: Forbidden: pod updates may not change fields other than/, 'baseline admits it, but the running pod web is a different spec');
  // warn mode admits with a warning; existing violators produce a warning when enforce is raised
  $('kubectl label ns warnns pod-security.kubernetes.io/warn=restricted');
  assert.match($('kubectl apply -f web.yaml -n warnns').text, /^Warning: would violate PodSecurity "restricted:latest": allowPrivilegeEscalation != false.*\npod\/web created$/);
  assert.equal($('kubectl label ns warnns pod-security.kubernetes.io/enforce=restricted').text, 'Warning: existing pods in namespace "warnns" violate the new PodSecurity enforce level "restricted:latest"\nWarning: web: allowPrivilegeEscalation != false, unrestricted capabilities, runAsNonRoot != true, seccompProfile\nnamespace/warnns labeled');
  assert.match($('kubectl get ns --show-labels').text, /pod-security.kubernetes.io\/enforce=baseline/);
  assert.equal($('kubectl apply -f web.yaml -n nope').text.includes('namespaces "nope" not found'), true);
  assert.equal($('kubectl apply -f steal.yaml -n dev').text, "error: the namespace from the provided object does not match the namespace \"dev\". You must pass '--namespace=lab' to perform this operation.");
  assert.ok(s.admitDenied >= 4);
  assert.deepEqual([...X.KS0_psaCheck('restricted', { spec: { containers: [{ name: 'a', securityContext: { runAsNonRoot: true, allowPrivilegeEscalation: false, capabilities: { drop: ['ALL'], add: ['NET_BIND_SERVICE'] }, seccompProfile: { type: 'RuntimeDefault' } } }] } })], []);
});

test('ValidatingAdmissionPolicy: a policy without a binding enforces nothing; deny, warn and the exact messages', () => {
  const { $, s } = world({ ns: { tagged: {}, teamns: {} }, nsLabels: { tagged: { 'kubernetes.io/metadata.name': 'tagged', policy: 'tags' }, teamns: { 'kubernetes.io/metadata.name': 'teamns', policy: 'team' } } });
  assert.match($('kubectl apply -f no-latest-policy-only.yaml').text, /validatingadmissionpolicy.admissionregistration.k8s.io\/no-latest-tag created/);
  assert.equal($('kubectl run a --image=nginx:latest -n tagged').text, 'pod/a created');
  assert.equal($('kubectl apply -f no-latest.yaml').text, 'validatingadmissionpolicy.admissionregistration.k8s.io/no-latest-tag configured\nvalidatingadmissionpolicybinding.admissionregistration.k8s.io/no-latest-tag-binding created');
  assert.equal($('kubectl run b --image=nginx:latest -n tagged').text, 'The pods "b" is invalid: : ValidatingAdmissionPolicy \'no-latest-tag\' with binding \'no-latest-tag-binding\' denied request: every container image must use an explicit tag, not :latest');
  assert.match($('kubectl run b2 --image=nginx -n tagged').text, /denied request/);
  assert.equal($('kubectl run c --image=nginx:1.27 -n tagged').text, 'pod/c created');
  assert.equal($('kubectl run d --image=nginx:latest -n default').exit, 0, 'the binding selects only labelled namespaces');
  assert.equal($('kubectl run e --image=nginx:latest -n tagged --dry-run=server').text.includes('denied request'), true);
  assert.equal($('kubectl get validatingadmissionpolicy').text.split('\n')[0].trim().replace(/\s+/g, ' '), 'NAME VALIDATIONS PARAMKIND AGE');
  assert.match($('kubectl get vap').text, /the server doesn't have a resource type "vap"/);
  assert.equal($('kubectl apply -f require-team.yaml').exit, 0);
  assert.equal($('kubectl run t1 --image=nginx:1.27 -n teamns').text, "Warning: Validation failed for ValidatingAdmissionPolicy 'require-team' with binding 'require-team-binding': pod t1 needs a team label\npod/t1 created");
  assert.equal($('kubectl run t2 --image=nginx:1.27 -n teamns -l team=blue').text, 'pod/t2 created');
  $('kubectl apply -f require-team-deny.yaml');
  assert.equal($('kubectl run t3 --image=nginx:1.27 -n teamns').text, 'The pods "t3" is invalid: : ValidatingAdmissionPolicy \'require-team\' with binding \'require-team-binding\' denied request: pod t3 needs a team label');
  assert.equal($('kubectl delete validatingadmissionpolicybinding require-team-binding').text, 'validatingadmissionpolicybinding.admissionregistration.k8s.io "require-team-binding" deleted');
  assert.equal($('kubectl run t4 --image=nginx:1.27 -n teamns').text, 'pod/t4 created');
  assert.ok(s.vaps.length === 2);
});

test('authentication: CSR flow, tokens, whoami and the 10 minute minimum', () => {
  const { $, s } = world({ ns: { dev: {} }, nsLabels: { dev: { 'kubernetes.io/metadata.name': 'dev' } }, sas: ['dev/app'] });
  assert.match($('kubectl auth whoami').text, /Username {2,}kubernetes-admin/);
  assert.match($('kubectl auth whoami --as=jane').text, /Username {2,}jane/);
  assert.equal($('kubectl get csr').text, 'No resources found.');
  assert.equal($('kubectl certificate approve jane').text, 'Error from server (NotFound): certificatesigningrequests.certificates.k8s.io "jane" not found');
  assert.equal($('kubectl apply -f jane-csr.yaml').text, 'certificatesigningrequest.certificates.k8s.io/jane created');
  assert.match($('kubectl get csr').text, /jane +0s +kubernetes.io\/kube-apiserver-client +kubernetes-admin +24h +Pending/);
  assert.equal($('kubectl certificate approve jane').text, 'certificatesigningrequest.certificates.k8s.io/jane approved');
  assert.match($('kubectl get csr').text, /Approved,Issued/);
  assert.match($('cat jane-csr.yaml').out || '', /^$/); // `cat` is a playground command, not part of KS0_run
  assert.match(X.KS0_fileText('jane-csr.yaml'), /signerName: kubernetes.io\/kube-apiserver-client/);
  assert.match($('kubectl create token app -n dev --duration=5s').text, /may not specify a duration less than 10 minutes/);
  assert.equal(s.shortTok, true);
  assert.equal($('kubectl create token ghost -n dev').text, 'error: failed to create token: serviceaccounts "ghost" not found');
  assert.equal($('kubectl create token').text.split('\n')[0], 'error: exactly one NAME is required, got 0');
  assert.match($('kubectl create token app -n dev --duration=abc').text, /invalid argument "abc" for "--duration" flag/);
  const tok = $('kubectl create token app -n dev --duration=10m --audience=vault').text; assert.equal(tok.split('.').length, 3);
  const claims = JSON.parse(X.KS0_dec(tok.split('.')[1].padEnd(Math.ceil(tok.split('.')[1].length / 4) * 4, '='))); assert.deepEqual([...claims.aud], ['vault']); assert.equal(claims.sub, 'system:serviceaccount:dev:app');
  assert.equal(s.tokens.at(-1).secs, 600);
  assert.equal($('kubectl create serviceaccount app -n dev').text, 'error: failed to create serviceaccount: serviceaccounts "app" already exists');
  assert.equal($('kubectl create serviceaccount x -n nope').text, 'error: failed to create serviceaccount: namespaces "nope" not found');
});

test('secrets: base64 round trip, list reveals values, edit can read, the quirky create error', () => {
  for (const t of ['S3cr3t!', 'a', 'ab', 'abc', 'héllo', '']) assert.equal(X.KS0_dec(X.KS0_enc(t)), t === '' ? null : t);
  assert.equal(X.KS0_enc('S3cr3t!'), 'UzNjcjN0IQ==');
  assert.equal(X.KS0_dec('not base64!'), null);
  const { $, s } = world({ ns: { dev: {} }, nsLabels: { dev: { 'kubernetes.io/metadata.name': 'dev' } }, sas: ['dev/app'], secrets: { 'dev/db': { data: { password: 'S3cr3t!' }, type: 'Opaque', age: '3d' } } });
  assert.equal($('kubectl get secret db -n dev -o jsonpath=\'{.data.password}\'').text, 'UzNjcjN0IQ==');
  assert.equal($('kubectl get secret db -n dev -o jsonpath=\'{.data.password}\' | base64 -d').text, 'S3cr3t!'); assert.equal(s.b64ok, true);
  assert.match($('kubectl get secret db -n dev -o yaml').text, /^apiVersion: v1\ndata:\n {2}password: UzNjcjN0IQ==\nkind: Secret/);
  assert.match($('kubectl get secret db -n dev').text, /db +Opaque +1 +3d/);
  assert.match($('kubectl describe secret db -n dev').text, /password: {2}7 bytes/);
  assert.equal($('kubectl get secret nope -n dev').text, 'Error from server (NotFound): secrets "nope" not found');
  assert.equal($('kubectl create secret generic db -n dev --from-literal=a=b').text, 'error: failed to create secret secrets "db" already exists');
  assert.equal($('kubectl create secret generic api-key -n dev --from-literal=token=abc123').text, 'secret/api-key created');
  assert.equal($('kubectl get pods -n dev | base64 -d').exit, 1);
  assert.equal($('kubectl auth can-i get secrets --as=system:serviceaccount:dev:app -n dev').text, 'no');
  $('kubectl create rolebinding app-edit --clusterrole=edit --serviceaccount=dev:app -n dev');
  assert.equal($('kubectl auth can-i get secrets --as=system:serviceaccount:dev:app -n dev').text, 'yes');
});

test('NetworkPolicy: default deny breaks DNS first, then timeouts; the OR form leaks, the AND form does not', () => {
  const card = play('ks-netpol'), s = card.init(), reach = (ns, pod, host) => run(card, s, `kubectl exec -n ${ns} ${pod} -- wget -q --spider -T 3 ${host}`);
  assert.equal(reach('shop', 'client', 'http://api').out, ''); assert.equal(s.exit, 0);
  assert.equal(reach('other', 'outsider', 'http://api.shop.svc').out, '');
  assert.equal(run(card, s, 'kubectl apply -f default-deny.yaml').out, 'networkpolicy.networking.k8s.io/default-deny-all created');
  assert.equal(reach('shop', 'client', 'http://api').err, "wget: bad address 'api'\ncommand terminated with exit code 1");
  assert.equal(s.exit, 1);
  run(card, s, 'kubectl apply -f allow-dns.yaml');
  assert.equal(reach('shop', 'client', 'http://api').err, 'wget: download timed out\ncommand terminated with exit code 1', 'DNS works, the connection is still dropped');
  run(card, s, 'kubectl apply -f client-egress.yaml'); assert.match(reach('shop', 'client', 'http://api').err, /timed out/, 'egress alone is not enough: the api must allow ingress');
  run(card, s, 'kubectl apply -f api-ingress.yaml');
  assert.equal(reach('shop', 'client', 'http://api').out, ''); assert.equal(s.exit, 0);
  assert.match(reach('shop', 'stranger', 'http://api').err, /timed out/);
  assert.match(reach('other', 'outsider', 'http://api.shop.svc').err, /timed out/);
  assert.equal(run(card, s, 'kubectl apply -f api-ingress.yaml').out, 'networkpolicy.networking.k8s.io/api-from-client unchanged');
  run(card, s, 'kubectl apply -f api-ingress-or.yaml');
  // the OR form lets any pod of a partner namespace in (the other namespace has no egress policy)
  assert.equal(reach('other', 'outsider2', 'http://api.shop.svc').out, ''); assert.equal(reach('other', 'outsider', 'http://api.shop.svc').out, '');
  // ...and in the OR form the shop's own app=client pods are allowed too
  run(card, s, 'kubectl apply -f api-ingress-and.yaml');
  assert.match(reach('other', 'outsider2', 'http://api.shop.svc').err, /timed out/); assert.equal(reach('other', 'outsider', 'http://api.shop.svc').out, '');
  assert.match(reach('shop', 'client', 'http://api').err, /timed out/, 'the AND form admits only app=client pods that live in a partner namespace');
  assert.match(reach('shop', 'ghost', 'http://api').err, /not found/);
  assert.match(run(card, s, 'kubectl describe networkpolicy api-from-client -n shop').out, /NamespaceSelector: team=partner\n {6}PodSelector: app=client/);
  assert.match(run(card, s, 'kubectl get networkpolicy -n shop').out, /NAME +POD-SELECTOR +AGE\nallow-dns-egress +<none> +0s\napi-from-client +app=api +0s/);
  assert.match(run(card, s, 'kubectl describe networkpolicy default-deny-all -n shop').out, /PodSelector: {5}<none> \(Allowing the specific traffic to all pods in this namespace\)/);
  // a policy that selects no egress leaves egress open (policyTypes default)
  assert.equal(reach('other', 'outsider', 'http://nothere.shop.svc').err.split('\n')[0], "wget: bad address 'nothere.shop.svc'");
});

test('supply chain: digests, keyless and key verification errors, SBOM attestation', () => {
  const card = play('ks-supply'), s = card.init(), $ = line => run(card, s, line);
  const K8S = 'registry.k8s.io/kube-apiserver:v1.37.0', ID = 'krel-trust@k8s-releng-prod.iam.gserviceaccount.com', ISS = 'https://accounts.google.com';
  const APP = 'registry.example.com/shop/api', D = 'sha256:049bef498eca568213ceea298e0548f7c0fdf95aa5fd4e5e69688b8fc4b723a4';
  assert.equal($('kubectl run bad --image=nginx@sha256:abc -n shop').err, 'error: Invalid image name "nginx@sha256:abc": invalid reference format');
  assert.equal($(`kubectl run api3 --image=${APP}@${D} -n shop`).out, 'pod/api3 created');
  assert.equal($(`cosign verify ${K8S}`).err, 'Error: --certificate-identity or --certificate-identity-regexp is required for verification in keyless mode\nerror during command execution: --certificate-identity or --certificate-identity-regexp is required for verification in keyless mode');
  assert.match($(`cosign verify ${K8S} --certificate-identity ${ID}`).err, /--certificate-oidc-issuer or --certificate-oidc-issuer-regexp is required/);
  assert.match($(`cosign verify ${K8S} --certificate-identity attacker@example.com --certificate-oidc-issuer ${ISS}`).err, /^Error: no matching signatures: none of the expected identities matched what was in the certificate, got subjects \[krel-staging@k8s-releng-prod.iam.gserviceaccount.com\] with issuer https:\/\/accounts.google.com\n none of the expected identities matched what was in the certificate, got subjects \[krel-trust@k8s-releng-prod.iam.gserviceaccount.com\]/);
  assert.ok(!s.verifiedKeyless);
  const ok = $(`cosign verify ${K8S} --certificate-identity ${ID} --certificate-oidc-issuer ${ISS}`); assert.match(ok.out, /Verification for registry.k8s.io\/kube-apiserver:v1.37.0 --\nThe following checks were performed on each of these signatures:\n {2}- The cosign claims were validated\n {2}- Existence of the claims in the transparency log was verified offline\n {2}- The code-signing certificate was verified/); assert.ok(s.verifiedKeyless);
  assert.equal($(`cosign verify ${APP}:1.4.0 --key cosign.pub`).err, 'Error: no signatures found\nerror during command execution: no signatures found');
  assert.match($(`cosign verify ${APP}:1.4.0 --key other.pub`).err, /loading verifier from key opts: loading public key: open other.pub: no such file or directory/);
  assert.match($(`cosign verify ${APP}:1.4.0 --frob`).err, /^Error: unknown flag: --frob/);
  assert.match($('cosign verify').err, /requires at least 1 arg\(s\), only received 0/);
  assert.match($(`cosign sign --key cosign.key --yes ${APP}:1.4.0`).err, /signs by digest/);
  assert.match($(`cosign sign --key cosign.key ${APP}@${D}`).err, /Are you sure you would like to continue\? \[y\/N\] Error: signing \[.*\]: signing digest: user declined the prompt/);
  assert.match($(`cosign attest --key cosign.key --type spdxjson --predicate sbom.spdx.json --yes ${APP}@${D}`).err, /getting predicate reader: open sbom.spdx.json: no such file or directory/);
  assert.match($(`cosign sign --key cosign.key --yes ${APP}@${D}`).out, /Signing artifact\.\.\.\nPushing signature to: registry.example.com\/shop\/api$/);
  assert.match($(`cosign verify ${APP}@${D} --key cosign.pub`).out, /The signatures were verified against the specified public key/);
  assert.match($(`cosign verify ${APP}@${D} --certificate-identity ${ID} --certificate-oidc-issuer ${ISS}`).err, /no signatures found/, 'a key-signed image has no certificate to match');
  assert.match($(`syft ${APP}@${D} -o spdx-json=sbom.spdx.json`).out, /writes sbom.spdx.json|then writes sbom.spdx.json/);
  assert.match($(`cosign verify-attestation --key cosign.pub --type spdxjson ${APP}@${D}`).err, /none of the attestations matched the predicate type: spdxjson, found: https:\/\/sigstore.dev\/cosign\/sign\/v1$/m);
  assert.match($(`cosign attest --key cosign.key --type spdxjson --predicate sbom.spdx.json --yes ${APP}@${D}`).out, /Signing artifact\.\.\.$/);
  assert.match($(`cosign verify-attestation --key cosign.pub ${APP}@${D}`).err, /none of the attestations matched the predicate type: custom, found: .*https:\/\/spdx.dev\/Document/);
  assert.match($(`cosign verify-attestation --key cosign.pub --type spdxjson ${APP}@${D}`).out, /The signatures were verified against the specified public key/);
  assert.ok(s.verifiedAtt);
  assert.match($('syft').err, /image or directory is required/);
  assert.match($('cosign frobnicate x').err, /unknown command "frobnicate"/);
});

test('audit policy: first match wins, unmatched requests are not logged, and the checks reject the starter', () => {
  const rules = [{ level: 'Metadata' }, { level: 'None', users: ['system:kube-proxy'] }];
  assert.equal(X.KS4_level(rules, { user: 'system:kube-proxy', verb: 'watch', group: '', resource: 'endpoints', namespace: 'x' }), 'Metadata');
  assert.equal(X.KS4_level([{ level: 'Request', verbs: ['create'], resources: [{ group: '', resources: ['pods/exec'] }] }], { user: 'a', verb: 'get', group: '', resource: 'pods', namespace: '' }), 'None');
  assert.equal(X.KS4_level([{ level: 'Request', namespaces: ['prod'] }], { user: 'a', verb: 'get', group: '', resource: 'pods', namespace: 'dev' }), 'None');
  assert.equal(X.KS4_level([{ level: 'Request', resources: [{ group: 'apps', resources: ['*'] }] }], { user: 'a', verb: 'get', group: 'apps', resource: 'deployments', namespace: 'dev' }), 'Request');
  const card = play('ks-audit');
  const api = code => { const ctx = {}; vm.runInNewContext(code.replace(/console\.log\(.*\);?/g, '') + '\n;this.policy = typeof policy === "function" ? policy : undefined;', ctx); return { api: { policy: ctx.policy } }; };
  const starter = api(card.starter); assert.ok(!X.KS4_okNoise(starter) && !X.KS4_okSecrets(starter) && !X.KS4_okExec(starter));
  const solved = api(X.KS4_SOLVED); assert.ok(X.KS4_okNoise(solved) && X.KS4_okSecrets(solved) && X.KS4_okExec(solved));
  // a broad rule first swallows the secrets rule; a missing catch-all drops nodes
  assert.ok(!X.KS4_okSecrets(api(X.KS4_SOLVED.replace("{ level: 'Metadata', resources", "{ level: 'RequestResponse' },\n    { level: 'Metadata', resources"))));
  assert.ok(!X.KS4_okNoise(api(X.KS4_SOLVED.replace("    { level: 'Metadata' }\n", ''))));
  assert.ok(!X.KS4_okExec(api(X.KS4_SOLVED.replace("level: 'Request', resources", "level: 'RequestResponse', resources"))));
  assert.equal(X.KS4_okNoise(api('function policy() { throw new Error("boom"); }')), false);
  assert.equal(X.KS4_okNoise({ api: {} }), false);
  assert.equal(X.KS4_okNoise(api('function policy() { return []; }')), false);
});

test('securityContext check: the checks reject the starter and half-done code, and accept the solution', () => {
  const card = play('ks-context');
  const api = code => { const ctx = {}; vm.runInNewContext(code.replace(/console\.log\(.*\);?/g, '') + '\n;this.violations = typeof violations === "function" ? violations : undefined;', ctx); return { api: { violations: ctx.violations } }; };
  const starter = api(card.starter); assert.ok(!X.KS2_okBare(starter) && !X.KS2_okClean(starter) && !X.KS2_okScope(starter));
  const solved = api(X.KS2_SOLVED); assert.ok(X.KS2_okBare(solved) && X.KS2_okClean(solved) && X.KS2_okScope(solved));
  // ignores pod-level settings, only checks the first container, forgets init containers → not accepted
  assert.ok(!X.KS2_okClean(api(X.KS2_SOLVED.replace('const nonRoot = sc.runAsNonRoot !== undefined ? sc.runAsNonRoot : podSc.runAsNonRoot;', 'const nonRoot = sc.runAsNonRoot;'))));
  assert.ok(!X.KS2_okScope(api(X.KS2_SOLVED.replace('[...(spec.initContainers || []), ...spec.containers]', 'spec.containers'))));
  assert.ok(!X.KS2_okScope(api(X.KS2_SOLVED.replace('[...(spec.initContainers || []), ...spec.containers]', '[spec.containers[0]]'))));
  assert.ok(!X.KS2_okBare(api(X.KS2_SOLVED.replace("if (sc.privileged) found.add('privileged');", ''))));
  assert.equal(X.KS2_okBare(api('function violations() { throw new Error("boom"); }')), false);
  assert.equal(X.KS2_okBare({ api: {} }), false);
  assert.equal(X.KS2_okBare(api('function violations() { return "nope"; }')), false);
});

test('threat model, runtime rules and the checklist: the controls trade off the way the lessons say', () => {
  const t = play('ks-threat'), run1 = id => t.controls.find(c => c.id === id).run;
  let s = t.init(); run1('rce')(s, io); assert.equal(s.last.stop, 'breach');
  s = t.init(); s.v.container = true; run1('rce')(s, io); assert.equal(s.last.stop, 'container');
  s = t.init(); s.v.container = true; run1('escape')(s, io); assert.equal(s.last.stop, 'breach', 'the escape bypasses the container layer');
  s = t.init(); s.v.container = true; s.v.cluster = true; run1('escape')(s, io); assert.equal(s.last.stop, 'cluster');
  s = t.init(); s.v.cloud = true; run1('rce')(s, io); assert.equal(s.last.stop, 'cloud');
  // runtime rules
  const rt = play('ks-runtime'); s = rt.init();
  let r = X.KS4_rt(s); assert.deepEqual([r.tp, r.fp, r.fn], [2, 4, 0], 'no conditions alerts on everything');
  Object.assign(s.v, { container: true, shell: true }); r = X.KS4_rt(s); assert.deepEqual([r.tp, r.fp, r.fn], [2, 2, 0]);
  s.v.tty = true; r = X.KS4_rt(s); assert.equal(r.fn, 1, 'a terminal condition misses the reverse shell');
  s.v.tty = false; s.v.nokube = true; s.v.except = 'ignore namespace dev'; r = X.KS4_rt(s); assert.deepEqual([r.tp, r.fp, r.fn], [2, 0, 0]);
  s.v.except = 'ignore namespace prod'; r = X.KS4_rt(s); assert.deepEqual([r.tp, r.fn], [0, 2]); rt.update(s); assert.equal(s.sawMiss, true);
  s.v.except = 'ignore image helm-hook'; r = X.KS4_rt(s); assert.equal(r.fn, 0);
  // the checklist
  const day = v => Object.fromEntries(X.KS4_day(v).map(x => [x.id, x.res]));
  assert.ok(Object.values(day({})).every(x => x === 'breach'));
  assert.deepEqual(day({ det: true }), { rootpod: 'detected', token: 'detected', scan: 'detected', image: 'detected', etcd: 'stopped', miner: 'detected' });
  assert.ok(Object.values(day({ adm: true, net: true, det: true })).every(x => x === 'stopped'));
  assert.equal(day({ adm: true }).rootpod, 'stopped'); assert.equal(day({ adm: true }).scan, 'breach');
});

test('the lab files are valid, and `cat` shows the real YAML a learner would apply', () => {
  for (const name of Object.keys(X.KS0_FILE_OBJS)) { const t = X.KS0_fileText(name); assert.ok(t.includes('kind:'), name); assert.ok(!t.includes('[object'), name); }
  assert.match(X.KS0_fileText('web-hardened.yaml'), /runAsNonRoot: true/);
  assert.match(X.KS0_fileText('api-ingress-and.yaml'), /- namespaceSelector:\n {8}matchLabels:\n {10}team: partner\n {6}podSelector:\n {8}matchLabels:\n {10}app: client/);
  assert.match(X.KS0_fileText('no-latest.yaml'), /expression: "object.spec.containers.all\(c, !c.image.endsWith\(':latest'\) && c.image.contains\(':'\)\)"/);
  assert.match(X.KS0_fileText('default-deny.yaml'), /podSelector: \{\}\n {2}policyTypes: \[Ingress, Egress\]/);
});

test('the quiz knowledge base: every lesson has 4+ questions, every try command runs in its lesson terminal and is not an error about the command itself', () => {
  const kb = JSON.parse(readFileSync(new URL('../content/quiz/k8s-security.json', import.meta.url), 'utf8'));
  for (const l of lessons) assert.ok(kb.filter(q => q.l === l.id).length >= 4, `${l.id} needs 4+ questions`);
  for (const q of kb.filter(q => q.try)) {
    const card = play(q.l); assert.equal(card.kind, 'terminal', `${q.l} has a try but no terminal`);
    const r = run(card, card.init(), q.try); assert.ok(!/command not found|unknown command/i.test(r.err || ''), `${q.l}: try "${q.try}" → ${r.err}`);
  }
});
