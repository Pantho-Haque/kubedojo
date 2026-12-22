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
