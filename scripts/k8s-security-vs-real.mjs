// Replays the Kubernetes security course's kubectl labs in the simulator and in a real cluster (kind, node image kindest/node:v1.37.0, the newest published
// when this was written) and prints every difference. Run after changing content/academy/k8s-security/kssim.js or the lesson files:
//   node scripts/k8s-security-vs-real.mjs            (needs docker and kind; creates its own cluster "ks-vs" and removes it at the end; KEEP=1 keeps it)
//   node scripts/k8s-security-vs-real.mjs rbac psa   (only these cases)
//   KS_VS_KUBECONFIG=/path/to/kubeconfig KS_VS_CONTEXT=kind-x node scripts/k8s-security-vs-real.mjs   (reuse a kind cluster you made yourself)
// Exits 1 on an unexpected difference.
//
// Safety: every real command runs with --kubeconfig pointing at a private file for a kind cluster (the API server must be on 127.0.0.1). Your own
// kubeconfig and contexts are never read or changed.
//
// What is normalised (applied to BOTH sides): ages and durations such as 5s, 12d, 24h; timestamps; UIDs; resourceVersions; JWTs; credential ids; and runs of
// spaces (column padding follows the longest cell, which depends on ages). The unit tests (k8s-security-commands.test.mjs) check the exact spacing.
// KNOWN lists deliberate differences, with the reason.
import vm from 'node:vm'; import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import matter from 'gray-matter';
const dir = fileURLToPath(new URL('../content/academy/k8s-security/', import.meta.url));
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const X = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;({ KS0_run, KS0_dec, KS0_FILE_OBJS, KS0_fileText, KS1_authnWorld, KS1_rbacWorld, KS1_escWorld, KS2_psaWorld, KS2_vapWorld, KS3_netWorld, KS3_secWorld, KS3_world })', { console });
const sh = (cmd, o = {}) => spawnSync('bash', ['-c', cmd], { encoding: 'utf8', ...o });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Lines the real tool prints differently for a known, explained reason: "case: line" -> reason.
const KNOWN = new Map([
  ['authn: kubectl create token report-bot -n dev --duration=abc', 'the lab words the duration parse error by hand; the real one comes from Go\'s time.ParseDuration'],
  ['authn: kubectl apply -f jane-csr.yaml', 'the lab file keeps a placeholder request; the harness swaps in a real CSR for the real server, the output is identical'],
]);

const NS = ['dev', 'prod', 'lab', 'shop', 'other', 'tagged', 'teamns', 'warnns'];
// Each case: the real cluster's setup (kubectl lines), the lab's world factory, and the lines to replay on both sides.
const CASES = {
  authn: {
    world: 'KS1_authnWorld', real: ['kubectl create ns dev'], files: ['jane-csr.yaml'],
    lines: ['kubectl auth whoami --as=jane', 'kubectl apply -f jane-csr.yaml', 'kubectl get csr jane', 'kubectl certificate approve jane', 'kubectl get csr jane', 'kubectl certificate approve nope',
      'kubectl create serviceaccount report-bot -n dev', 'kubectl create serviceaccount report-bot -n dev', 'kubectl create serviceaccount x -n nope', 'kubectl get serviceaccount -n dev',
      'kubectl create token report-bot -n dev --duration=5s', 'kubectl create token ghost -n dev', 'kubectl create token', 'kubectl create token report-bot -n dev --duration=abc',
      'kubectl create token report-bot -n dev --bound-object-kind=Pod --bound-object-name=nope', 'kubectl create serviceaccount -n dev', 'kubectl create serviceaccount a b -n dev']
  },
  rbac: {
    world: 'KS1_rbacWorld', real: ['kubectl create ns dev', 'kubectl create ns prod', 'kubectl create serviceaccount app -n dev', 'kubectl run web --image=nginx:1.27 -n dev', 'kubectl create secret generic db -n dev --from-literal=password=S3cr3t!'],
    lines: ['kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n dev', 'kubectl create role pod-reader --verb=get,list,watch --resource=pods -n dev', 'kubectl create role pod-reader --verb=get --resource=pods -n dev',
      'kubectl create role odd --verb=frob --resource=pods -n dev', 'kubectl create role z --verb=get --resource=podz -n dev', 'kubectl create role z --resource=pods -n dev', 'kubectl create role z --verb=get -n dev', 'kubectl create role -n dev --verb=get --resource=pods',
      'kubectl create role r1 --frob=1 -n dev', 'kubectl create role r1 -x -n dev', 'kubectl create role r1 --verb', 'kubectl create role cm --verb=get --resource=configmaps --resource-name=app-config -n dev', 'kubectl create role dep --verb=get,list --resource=deployments,pods -n dev',
      'kubectl create rolebinding app-reads --role=pod-reader --serviceaccount=dev:app -n dev', 'kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n dev', 'kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n prod',
      'kubectl auth can-i list secrets --as=system:serviceaccount:dev:app -n dev', 'kubectl auth can-i delete pods --as=system:serviceaccount:dev:app -n dev', 'kubectl auth can-i list pods --as=system:serviceaccount:dev:app -n dev -q', 'kubectl auth can-i list nodes --as=mallory',
      'kubectl auth can-i', 'kubectl auth can-i list', 'kubectl auth can-i get pods/web --as=system:serviceaccount:dev:app -n dev',
      'kubectl create rolebinding b --role=pod-reader --clusterrole=view --user=x -n dev', 'kubectl create rolebinding b --role=pod-reader --serviceaccount=dev -n dev', 'kubectl create rolebinding app-reads --role=pod-reader --user=x -n dev', 'kubectl create rolebinding rb2 --role=nope --user=x -n dev',
      'kubectl describe role pod-reader -n dev', 'kubectl describe role cm -n dev', 'kubectl describe rolebinding app-reads -n dev', 'kubectl get role -n dev', 'kubectl get rolebinding -n dev', 'kubectl get role pod-reader -n dev -o name', 'kubectl get role nope -n dev',
      'kubectl create rolebinding v --clusterrole=view --user=jane -n dev', 'kubectl auth can-i list pods --as=jane -n dev', 'kubectl auth can-i list pods --as=jane -n prod', 'kubectl auth can-i list secrets --as=jane -n dev', 'kubectl get serviceaccount -n dev', 'kubectl get secret -n dev', 'kubectl delete role pod-reader -n dev', 'kubectl delete role pod-reader -n dev']
  },
  escalate: {
    world: 'KS1_escWorld', ctx: { 'ci-bot': ['lab', 'ci-bot'] }, start: 'ci-bot',
    real: ['kubectl create ns lab', 'kubectl create serviceaccount ci-bot -n lab', 'kubectl create serviceaccount admin-sa -n lab', 'kubectl create role pods-rw --verb=create,get,list --resource=pods,pods/log -n lab', 'kubectl create role mk-rb --verb=create --resource=rolebindings -n lab',
      'kubectl create rolebinding ci-pods --role=pods-rw --serviceaccount=lab:ci-bot -n lab', 'kubectl create rolebinding ci-mk --role=mk-rb --serviceaccount=lab:ci-bot -n lab', 'kubectl create rolebinding admin-sa-admin --clusterrole=cluster-admin --serviceaccount=lab:admin-sa -n lab'],
    lines: ['kubectl create rolebinding sneaky --clusterrole=cluster-admin --user=eve -n lab', 'kubectl create role big --verb=* --resource=* -n lab', 'kubectl create role secrets --verb=get --resource=secrets -n lab', 'kubectl create role mine --verb=get,list --resource=pods -n lab',
      'kubectl create serviceaccount z -n lab', 'kubectl create secret generic s --from-literal=a=b -n lab', 'kubectl create token ci-bot -n lab', 'kubectl get secrets -n lab', 'kubectl get pods -n kube-system', 'kubectl get pods -A', 'kubectl delete pod steal -n lab',
      'kubectl create clusterrole x --verb=get --resource=pods', 'kubectl create clusterrolebinding x --clusterrole=view --user=x', 'kubectl get pods -n lab --as=jane', 'kubectl auth can-i list pods --as=jane', 'kubectl get ns --as=jane', 'kubectl get pods -n lab --as=system:serviceaccount:lab:admin-sa',
      'kubectl apply -f steal.yaml', '@sleep 6', 'kubectl logs steal -n lab', 'kubectl logs nope -n lab', 'kubectl config use-context admin', 'kubectl config use-context nope',
      'kubectl create role bind-ca --verb=bind --resource=clusterroles --resource-name=cluster-admin -n lab', 'kubectl create rolebinding ci-bind --role=bind-ca --serviceaccount=lab:ci-bot -n lab', 'kubectl config use-context ci-bot',
      'kubectl create rolebinding sneaky --clusterrole=cluster-admin --user=eve -n lab', 'kubectl config use-context admin', 'kubectl auth can-i \'*\' \'*\' -n lab --as=eve', 'kubectl auth can-i \'*\' \'*\' -n default --as=eve']
  },
  psa: {
    world: 'KS2_psaWorld', real: ['kubectl create ns dev'], files: ['web.yaml', 'debug.yaml', 'web-hardened.yaml', 'multi.yaml'],
    lines: ['kubectl label ns dev pod-security.kubernetes.io/enforce=restricted', 'kubectl label ns dev pod-security.kubernetes.io/enforce=baseline', 'kubectl label ns dev pod-security.kubernetes.io/enforce=restricted --overwrite', 'kubectl label ns dev pod-security.kubernetes.io/enforce=strict --overwrite',
      'kubectl label ns dev pod-security.kubernetes.io/enforce-version=bogus --overwrite', 'kubectl label ns nope a=b', 'kubectl label ns dev', 'kubectl apply -f web.yaml -n dev', 'kubectl run web --image=nginx:1.27 -n dev', 'kubectl apply -f debug.yaml -n dev', 'kubectl apply -f multi.yaml -n dev',
      'kubectl apply -f web-hardened.yaml -n dev', 'kubectl apply -f web-hardened.yaml -n dev', 'kubectl label ns dev pod-security.kubernetes.io/enforce=baseline --overwrite', 'kubectl apply -f debug.yaml -n dev', 'kubectl apply -f multi.yaml -n dev', 'kubectl apply -f web.yaml -n dev',
      'kubectl label ns dev pod-security.kubernetes.io/enforce=privileged pod-security.kubernetes.io/warn=restricted --overwrite', 'kubectl run web2 --image=nginx:1.27 -n dev', 'kubectl label ns dev pod-security.kubernetes.io/warn- ', 'kubectl label ns dev pod-security.kubernetes.io/enforce=restricted --overwrite', 'kubectl apply -f web.yaml -n nope', 'kubectl get ns dev --show-labels']
  },
  vap: {
    world: 'KS2_vapWorld', real: ['kubectl create ns tagged', 'kubectl label ns tagged policy=tags', 'kubectl create ns teamns', 'kubectl label ns teamns policy=team'], files: ['no-latest-policy-only.yaml', 'no-latest.yaml', 'require-team.yaml', 'require-team-deny.yaml'],
    lines: ['kubectl apply -f no-latest-policy-only.yaml', '@sleep 3', 'kubectl run a --image=nginx:latest -n tagged', 'kubectl apply -f no-latest.yaml', '@sleep 3', 'kubectl run b --image=nginx:latest -n tagged', 'kubectl run b2 --image=nginx -n tagged', 'kubectl run c --image=nginx:1.27 -n tagged', 'kubectl run d --image=nginx:latest -n default --dry-run=server',
      'kubectl get validatingadmissionpolicy no-latest-tag', 'kubectl get validatingadmissionpolicybinding', 'kubectl get vap', 'kubectl apply -f require-team.yaml', '@sleep 3', 'kubectl run t1 --image=nginx:1.27 -n teamns', 'kubectl run t2 --image=nginx:1.27 -n teamns -l team=blue',
      'kubectl apply -f require-team-deny.yaml', '@sleep 3', 'kubectl run t3 --image=nginx:1.27 -n teamns', 'kubectl delete validatingadmissionpolicybinding require-team-binding', '@sleep 3', 'kubectl run t4 --image=nginx:1.27 -n teamns', 'kubectl delete validatingadmissionpolicybinding require-team-binding']
  },
  netpol: {
    world: 'KS3_netWorld', files: ['default-deny.yaml', 'allow-dns.yaml', 'client-egress.yaml', 'api-ingress.yaml', 'api-ingress-or.yaml', 'api-ingress-and.yaml'],
    real: ['kubectl create ns shop', 'kubectl create ns other', 'kubectl label ns other team=partner', 'kubectl run api --image=nginx:1.27 -l app=api -n shop --port=80', 'kubectl expose pod api -n shop --port=80', 'kubectl run client --image=busybox:1.37 -l app=client -n shop -- sleep 3600', 'kubectl run stranger --image=busybox:1.37 -l app=stranger -n shop -- sleep 3600',
      'kubectl run outsider --image=busybox:1.37 -l app=client -n other -- sleep 3600', 'kubectl run outsider2 --image=busybox:1.37 -l app=other -n other -- sleep 3600', 'kubectl wait --for=condition=Ready pod --all -n shop --timeout=120s', 'kubectl wait --for=condition=Ready pod --all -n other --timeout=120s'],
    lines: ['kubectl exec -n shop client -- wget -q --spider -T 3 http://api', 'kubectl exec -n shop stranger -- wget -q --spider -T 3 http://api', 'kubectl exec -n other outsider -- wget -q --spider -T 3 http://api.shop.svc', 'kubectl apply -f default-deny.yaml', '@sleep 5', 'kubectl exec -n shop client -- wget -q --spider -T 3 http://api',
      'kubectl apply -f allow-dns.yaml', '@sleep 5', 'kubectl exec -n shop client -- wget -q --spider -T 3 http://api', 'kubectl apply -f client-egress.yaml', '@sleep 5', 'kubectl exec -n shop client -- wget -q --spider -T 3 http://api', 'kubectl apply -f api-ingress.yaml', '@sleep 5',
      'kubectl exec -n shop client -- wget -q --spider -T 3 http://api', 'kubectl exec -n shop stranger -- wget -q --spider -T 3 http://api', 'kubectl exec -n other outsider -- wget -q --spider -T 3 http://api.shop.svc', 'kubectl apply -f api-ingress.yaml', 'kubectl get networkpolicy -n shop', 'kubectl describe networkpolicy api-from-client -n shop', 'kubectl describe networkpolicy default-deny-all -n shop',
      'kubectl apply -f api-ingress-or.yaml', '@sleep 5', 'kubectl exec -n other outsider2 -- wget -q --spider -T 3 http://api.shop.svc', 'kubectl exec -n other outsider -- wget -q --spider -T 3 http://api.shop.svc', 'kubectl describe networkpolicy api-from-client -n shop',
      'kubectl apply -f api-ingress-and.yaml', '@sleep 5', 'kubectl exec -n other outsider2 -- wget -q --spider -T 3 http://api.shop.svc', 'kubectl exec -n other outsider -- wget -q --spider -T 3 http://api.shop.svc', 'kubectl exec -n shop client -- wget -q --spider -T 3 http://api', 'kubectl describe networkpolicy api-from-client -n shop', 'kubectl exec -n shop ghost -- id']
  },
  secrets: {
    world: 'KS3_secWorld', real: ['kubectl create ns dev', 'kubectl create serviceaccount app -n dev', 'kubectl create secret generic db -n dev --from-literal=password=S3cr3t!'],
    lines: ['kubectl get secret db -n dev', 'kubectl get secret db -n dev -o yaml', 'kubectl get secret db -n dev -o jsonpath=\'{.data.password}\'', 'kubectl get secret db -n dev -o jsonpath=\'{.data.password}\' | base64 -d', 'kubectl describe secret db -n dev', 'kubectl get secret nope -n dev', 'kubectl create secret generic db -n dev --from-literal=a=b',
      'kubectl create secret generic api-key -n dev --from-literal=token=abc123', 'kubectl get secret api-key -n dev -o jsonpath=\'{.data.token}\' | base64 -d', 'kubectl get secrets -n dev', 'kubectl auth can-i get secrets --as=system:serviceaccount:dev:app -n dev', 'kubectl create rolebinding app-edit --clusterrole=edit --serviceaccount=dev:app -n dev', 'kubectl auth can-i get secrets --as=system:serviceaccount:dev:app -n dev',
      'echo UzNjcjN0IQ== | base64 -d', 'kubectl delete secret api-key -n dev', 'kubectl delete secret api-key -n dev']
  },
  supply: {
    world: 'KS3_world', real: ['kubectl create ns shop'],
    lines: ['kubectl run bad --image=nginx@sha256:abc -n shop', 'kubectl run api3 --image=registry.example.com/shop/api@sha256:049bef498eca568213ceea298e0548f7c0fdf95aa5fd4e5e69688b8fc4b723a4 -n shop', 'kubectl run api3 --image=registry.example.com/shop/api@sha256:049bef498eca568213ceea298e0548f7c0fdf95aa5fd4e5e69688b8fc4b723a4 -n shop', 'kubectl run x -n shop']
  }
};

function normalise(t) {
  return String(t).replace(/\r/g, '')
    .replace(/eyJ[\w-]+\.[\w-]+\.[^\s"]*/g, '<jwt>')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, '<uid>')
    .replace(/\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d\S*( [+-]\d{4})?( [+-]\d{2})?/g, '<ts>')
    .replace(/(X509SHA256|JTI)=[0-9A-Za-z-]+/g, '$1=<id>').replace(/resourceVersion: "\d+"/g, 'resourceVersion: "<rv>"')
    .replace(/\b\d+(?:s|m|h|d)\b/g, '<age>')
    .replace(/\n@@ [\s\S]*$/, '').replace(/\n\(real kubectl now prints a long diff[^\n]*$/, '') // kubectl prints a diff after a rejected pod update; the lab says so in one line
    .split('\n').map(l => l.replace(/ {2,}/g, ' ').replace(/\s+$/, '')).join('\n').trim();
}

class Real {
  constructor(kc, ctx, cwd) { this.kc = kc; this.ctx = ctx; this.cwd = cwd; }
  run(line) {
    const fn = 'kubectl() { command kubectl --kubeconfig "$KC" "$@"; }; ';
    const r = sh(fn + '{ ' + line + '; echo "@@EXIT $?"; } 2>&1', { cwd: this.cwd, env: { ...process.env, KC: this.kc } });
    const m = /\n?@@EXIT (\d+)\s*$/.exec(r.stdout); return { text: r.stdout.slice(0, m ? m.index : undefined), exit: m ? Number(m[1]) : -1 };
  }
}

async function main() {
  const only = process.argv.slice(2).filter(a => CASES[a]);
  const tmp = mkdtempSync(join(tmpdir(), 'ks-vs-')); let kc = process.env.KS_VS_KUBECONFIG, ctx = process.env.KS_VS_CONTEXT, owned = false;
  if (!kc) {
    kc = join(tmp, 'kubeconfig'); owned = true;
    console.log('creating kind cluster ks-vs (about a minute)…');
    const r = sh(`kind create cluster --name ks-vs --image kindest/node:v1.37.0 --kubeconfig ${kc} --wait 120s`); if (r.status) { console.error(r.stderr || r.stdout); process.exit(2); }
    ctx = 'kind-ks-vs';
  }
  const server = sh(`kubectl --kubeconfig ${kc} config view --raw -o jsonpath='{.clusters[0].cluster.server}'`).stdout;
  if (!/^https:\/\/127\.0\.0\.1:/.test(server)) { console.error('refusing to run: the cluster is not a local kind cluster (' + server + ')'); process.exit(2); }
  sh(`kubectl --kubeconfig ${kc} config use-context ${ctx}`); sh(`kubectl --kubeconfig ${kc} config rename-context ${ctx} admin`);
  const real = new Real(kc, 'admin', tmp);
  const clean = () => {
    real.run('kubectl delete csr jane --ignore-not-found'); real.run('kubectl delete validatingadmissionpolicybinding --all --ignore-not-found'); real.run('kubectl delete validatingadmissionpolicy --all --ignore-not-found');
    for (const n of NS) { real.run(`kubectl delete pods --all -n ${n} --grace-period=0 --force --ignore-not-found 2>/dev/null; kubectl delete ns ${n} --ignore-not-found --wait=true`); }
    real.run('kubectl config use-context admin');
  };
  let bad = 0, total = 0;
  for (const [name, c] of Object.entries(CASES)) {
    if (only.length && !only.includes(name)) continue;
    clean();
    for (const f of c.files || []) writeFileSync(join(tmp, f), X.KS0_fileText(f).replace(/^# .*\n/, ''));
    if ((c.files || []).includes('jane-csr.yaml')) { // the lab file has a placeholder request; the real server needs a real one
      sh('openssl req -new -newkey rsa:2048 -nodes -keyout jane.key -out jane.csr -subj "/CN=jane/O=dev-team" 2>/dev/null', { cwd: tmp });
      const req = readFileSync(join(tmp, 'jane.csr')).toString('base64').replace(/\n/g, ''); writeFileSync(join(tmp, 'jane-csr.yaml'), readFileSync(join(tmp, 'jane-csr.yaml'), 'utf8').replace(/request: .*/, 'request: ' + req));
    }
    writeFileSync(join(tmp, 'steal.yaml'), X.KS0_fileText('steal.yaml'));
    for (const line of c.real || []) { const r = real.run(line); if (r.exit && !/AlreadyExists|already exists/.test(r.text)) console.error(`  [setup ${name}] ${line}\n${r.text}`); }
    // service-account contexts for the real cluster (the lab's "ci-bot" context)
    for (const [cname, [ns, sa]] of Object.entries(c.ctx || {})) {
      const tok = real.run(`kubectl create token ${sa} -n ${ns} --duration=1h`).text.trim();
      real.run(`kubectl config set-credentials ${cname} --token=${tok}`); real.run(`kubectl config set-context ${cname} --cluster=${ctx} --user=${cname}`);
    }
    if (c.start) real.run(`kubectl config use-context ${c.start}`);
    const s = X[c.world]();
    console.log(`\n== ${name} (${c.lines.filter(l => !l.startsWith('@')).length} lines)`);
    for (const line of c.lines) {
      if (line.startsWith('@sleep')) { await sleep(Number(line.split(' ')[1]) * 1000); continue; }
      total++;
      const r = real.run(line);
      let sim;
      const echo = /^echo (\S+) \| base64 -d$/.exec(line); // a shell line, not kubectl: the lab decodes it with its own base64
      if (echo) sim = { text: X.KS0_dec(echo[1]) ?? 'base64: invalid input', exit: 0 };
      else { const o = X.KS0_run(s, line, {}); sim = { text: o.err !== undefined ? o.err : o.out, exit: s.exit }; }
      const a = normalise(sim.text), b = normalise(r.text), key = `${name}: ${line}`;
      if (a === b && sim.exit === r.exit) { console.log('  ok   ' + line.slice(0, 110)); continue; }
      if (KNOWN.has(key)) { console.log('  known ' + line.slice(0, 90) + '  (' + KNOWN.get(key) + ')'); continue; }
      bad++; console.log(`  DIFF ${line}\n    sim  (exit ${sim.exit}): ${a.replace(/\n/g, '\n      ')}\n    real (exit ${r.exit}): ${b.replace(/\n/g, '\n      ')}`);
    }
  }
  clean();
  if (owned && !process.env.KEEP) { sh('kind delete cluster --name ks-vs'); }
  rmSync(tmp, { recursive: true, force: true });
  console.log(`\n${total - bad} of ${total} lines match${bad ? `, ${bad} DIFFER` : ''}`);
  process.exit(bad ? 1 : 0);
}
main();
