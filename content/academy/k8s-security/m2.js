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
