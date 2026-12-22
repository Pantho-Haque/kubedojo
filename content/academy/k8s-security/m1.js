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
