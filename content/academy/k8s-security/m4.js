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
