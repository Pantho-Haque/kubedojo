// Regression tests for the Kubernetes and Docker simulator (src/engine): every expected line below was compared with the
// real kubectl v1.36 / docker 29 / docker compose v5 on a real machine. Needs tests/.engine.cjs (npm run engine).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { run, stop } = createRequire(import.meta.url)('../tests/harness.js');
after(() => stop());
const sh = async cmd => (await run(cmd, false)).trim();

test('kubectl create deployment --dry-run=client -o yaml prints the YAML and creates nothing', async () => {
  const out = await sh('kubectl create deployment dry1 --image=nginx --dry-run=client -o yaml');
  assert.equal(out, `apiVersion: apps/v1
kind: Deployment
metadata:
  labels:
    app: dry1
  name: dry1
spec:
  replicas: 1
  selector:
    matchLabels:
      app: dry1
  strategy: {}
  template:
    metadata:
      labels:
        app: dry1
    spec:
      containers:
      - image: nginx
        name: nginx
        resources: {}
status: {}`);
  assert.match(await sh('kubectl get deploy,pods'), /No resources found in default namespace\./);
});

test('--dry-run=client|server|none and a bare --dry-run on create / run / expose / apply / scale / delete', async () => {
  assert.equal(await sh('kubectl create deployment dry2 --image=nginx --dry-run=client'), 'deployment.apps/dry2 created (dry run)');
  assert.equal(await sh('kubectl create deployment dry2 --image=nginx --dry-run=server'), 'deployment.apps/dry2 created (server dry run)');
  assert.equal(await sh('kubectl create deployment dry2 --image=nginx --dry-run=client -o name'), 'deployment.apps/dry2');
  assert.match(await sh('kubectl create deployment dry2 --image=nginx --dry-run'), /helpers\.go:\d+\] --dry-run is deprecated and can be replaced with --dry-run=client\.\ndeployment\.apps\/dry2 created \(dry run\)$/);
  assert.equal(await sh('kubectl create deployment dry2 --image=nginx --dry-run=foo; echo rc=$?'), 'error: Invalid dry-run value (foo). Must be "none", "server", or "client".\nrc=1');
  assert.equal(await sh('kubectl run dry-pod --image=nginx --dry-run=client'), 'pod/dry-pod created (dry run)');
  assert.equal(await sh('kubectl run dry-pod --image=nginx --dry-run=client -o yaml'), 'apiVersion: v1\nkind: Pod\nmetadata:\n  labels:\n    run: dry-pod\n  name: dry-pod\nspec:\n  containers:\n  - image: nginx\n    name: dry-pod\n    resources: {}\n  dnsPolicy: ClusterFirst\n  restartPolicy: Always\nstatus: {}');
  assert.equal(await sh('kubectl create namespace dry-ns --dry-run=client'), 'namespace/dry-ns created (dry run)');
  await run('printf "apiVersion: v1\\nkind: ConfigMap\\nmetadata:\\n  name: dry-cm\\n" > dry-cm.yaml', false);
  assert.equal(await sh('kubectl apply -f dry-cm.yaml --dry-run=client'), 'configmap/dry-cm created (dry run)');
  assert.equal(await sh('kubectl create -f dry-cm.yaml --dry-run=server'), 'configmap/dry-cm created (server dry run)');
  assert.doesNotMatch(await sh('kubectl get cm,ns,deploy,pods -A'), /dry/);
  // none = a real run
  assert.equal(await sh('kubectl create deployment dry3 --image=nginx --dry-run=none'), 'deployment.apps/dry3 created');
  assert.equal(await sh('kubectl expose deployment dry3 --port=80 --dry-run=client'), 'service/dry3 exposed (dry run)');
  assert.equal(await sh('kubectl scale deployment dry3 --replicas=4 --dry-run=client'), 'deployment.apps/dry3 scaled (dry run)');
  assert.equal(await sh('kubectl delete deployment dry3 --dry-run=client'), 'deployment.apps "dry3" deleted (dry run)');
  const after = await sh('kubectl get deploy,svc');
  assert.match(after, /deployment\.apps\/dry3 +\S+ +1 /); // still there, still 1 replica
  assert.doesNotMatch(after, /service\/dry3/);
  assert.equal(await sh('kubectl delete deployment dry3'), 'deployment.apps "dry3" deleted');
});

test('kubectl get pv,pvc -A lists comma-separated types; PVs are cluster-scoped', async () => {
  assert.match(await sh('kubectl get pv,pvc -A'), /No resources found/);
  await run('kubectl create namespace pvns', false);
  await run('printf "apiVersion: v1\\nkind: PersistentVolumeClaim\\nmetadata:\\n  name: data\\n  namespace: pvns\\nspec:\\n  accessModes: [ReadWriteOnce]\\n  resources:\\n    requests:\\n      storage: 5Gi\\n" | kubectl apply -f -', false);
  // WaitForFirstConsumer (the default class on kind, k3d and GKE): Pending, and no PV, until a pod uses the claim
  assert.match(await sh('kubectl get pvc data -n pvns'), /^NAME +STATUS +VOLUME +CAPACITY .*\ndata +Pending +5Gi +RWO +(standard|local-path|standard-rwo) +<unset> +\d+s$/);
  assert.match(await sh('kubectl describe pvc data -n pvns'), /WaitForFirstConsumer +\S+ +\S+ +waiting for first consumer to be created before binding/);
  await run('printf "apiVersion: v1\\nkind: Pod\\nmetadata:\\n  name: user\\n  namespace: pvns\\nspec:\\n  containers:\\n  - name: c\\n    image: nginx\\n    volumeMounts:\\n    - name: d\\n      mountPath: /data\\n  volumes:\\n  - name: d\\n    persistentVolumeClaim:\\n      claimName: data\\n" | kubectl apply -f - && sleep 2', false);
  for (const cmd of ['kubectl get pv,pvc -A', 'kubectl get pv,pvc -n pvns', 'kubectl get persistentvolume,persistentvolumeclaim -A']) {
    const out = await sh(cmd); const [pv, pvc] = out.split('\n\n');
    assert.match(pv, /^NAME +CAPACITY +ACCESS MODES +RECLAIM POLICY +STATUS +CLAIM +STORAGECLASS +VOLUMEATTRIBUTESCLASS +REASON +AGE\npersistentvolume\/pvc-\S+ +5Gi +RWO +Delete +Bound +pvns\/data +(standard|local-path|standard-rwo) +<unset> +\d+s$/, cmd); // no NAMESPACE column for a PV
    assert.match(pvc, cmd.includes('-A') ? /^NAMESPACE +NAME +STATUS +VOLUME +CAPACITY +ACCESS MODES +STORAGECLASS +VOLUMEATTRIBUTESCLASS +AGE\npvns +persistentvolumeclaim\/data +Bound +pvc-\S+ +5Gi +RWO +(standard|local-path|standard-rwo) +<unset> +\d+s$/ : /^NAME +STATUS +VOLUME +CAPACITY +ACCESS MODES +STORAGECLASS +VOLUMEATTRIBUTESCLASS +AGE\npersistentvolumeclaim\/data +Bound/, cmd);
  }
  assert.match(await sh('kubectl get pv'), /^NAME +CAPACITY .*\npvc-\S+ +5Gi/); // alone, the name has no type prefix
  assert.match(await sh('kubectl get pvc,pv -A -o name'), /^persistentvolumeclaim\/data\npersistentvolume\/pvc-\S+$/);
  await run('kubectl delete pvc data -n pvns', false);
  assert.match(await sh('kubectl get pv,pvc -A'), /No resources found/); // reclaimPolicy Delete: the PV goes with its claim
  await run('kubectl delete namespace pvns', false);
});

const compose = async (files, cmd) => { // write a project into /tmp/<dir> and run a command there
  await run(`mkdir -p /tmp/kd-sim-${files.dir} && cd /tmp/kd-sim-${files.dir}`, false);
  for (const [name, text] of Object.entries(files.files)) await run(`cd /tmp/kd-sim-${files.dir} && cat > ${name} <<'KDEOF'\n${text}\nKDEOF`, false);
  return sh(`cd /tmp/kd-sim-${files.dir} && ${cmd}`);
};

test('docker compose config interpolates ${VAR}, ${VAR:-default} (environment wins over .env) and prints the normalised file', async () => {
  const p = { dir: 'cfg', files: { '.env': 'TAG=1.27\nGREETING="hello world"\nEMPTY=', 'compose.yaml': 'services:\n  web:\n    image: nginx:${TAG:-latest}\n    ports:\n      - "8080:80"\n      - "127.0.0.1:8081:80/udp"\n    environment:\n      A: ${GREETING}\n      B: ${NOPE:-dflt}\n      C: ${EMPTY:-fallback}\n      D: ${EMPTY-fallback}\n      E: $$literal\n    command: echo "${TAG}" x\n    depends_on: [db]\n  db:\n    image: redis\nvolumes:\n  data:' } };
  const out = await compose(p, 'docker compose config');
  assert.equal(out, `name: kd-sim-cfg
services:
  db:
    image: redis
    networks:
      default: null
  web:
    command:
      - echo
      - "1.27"
      - x
    depends_on:
      db:
        condition: service_started
        required: true
    environment:
      A: hello world
      B: dflt
      C: fallback
      D: ""
      E: $$literal
    image: nginx:1.27
    networks:
      default: null
    ports:
      - mode: ingress
        target: 80
        published: "8080"
        protocol: tcp
      - mode: ingress
        host_ip: 127.0.0.1
        target: 80
        published: "8081"
        protocol: udp
networks:
  default:
    name: kd-sim-cfg_default
volumes:
  data:
    name: kd-sim-cfg_data`);
  assert.match(await sh('cd /tmp/kd-sim-cfg && export TAG=env && docker compose config | grep image:; unset TAG'), /image: redis\n {4}image: nginx:env/);
  assert.equal(await sh('cd /tmp/kd-sim-cfg && docker compose config -q; echo rc=$?'), 'rc=0');
});

test('docker compose reports unset and required variables like the real tool', async () => {
  const p = { dir: 'req', files: { 'compose.yaml': 'services:\n  web:\n    image: x\n    environment:\n      A: ${UNSET_VAR}\n      B: ${REQ_VAR:?REQ_VAR must be set}' } };
  assert.match(await compose(p, 'docker compose config; echo rc=$?'), /^time="\S+" level=warning msg="The \\"UNSET_VAR\\" variable is not set\. Defaulting to a blank string\."\nerror while interpolating services\.web\.environment\.B: required variable REQ_VAR is missing a value: REQ_VAR must be set\nrc=1$/);
  assert.match(await sh('cd /tmp/kd-sim-req && export REQ_VAR=ok && docker compose config 2>&1 | grep -A2 environment:; unset REQ_VAR'), /environment:\n {6}A: ""\n {6}B: ok/);
});

test('docker compose: a service with an empty body is an error, not a crash', async () => {
  const p = { dir: 'empty', files: { 'compose.yaml': 'services:\n  web:\n    image: nginx\n  empty:' } };
  for (const cmd of ['config', 'up -d', 'ps']) assert.equal(await compose(p, `docker compose ${cmd}; echo rc=$?`), 'validating /tmp/kd-sim-empty/compose.yaml: services.empty must be a mapping\nrc=1');
});

test('docker compose ps shows the real port bindings (host IP, protocol, random host port; none once stopped)', async () => {
  const p = { dir: 'ports', files: { 'compose.yaml': 'services:\n  a:\n    image: redis\n    ports:\n      - "127.0.0.1:18080:6379"\n  b:\n    image: redis\n    ports:\n      - "18081:6379"\n      - "18082:6379/udp"\n  c:\n    image: redis\n    ports:\n      - "6379"\n  d:\n    image: redis\n    ports:\n      - target: 6379\n        published: 18083\n  e:\n    image: redis\n    ports:\n      - "18090-18091:6379-6380"' } };
  await compose(p, 'docker compose up -d');
  const ps = await sh('cd /tmp/kd-sim-ports && docker compose ps');
  const ports = svc => new RegExp(`^kd-sim-ports-${svc}-1 +redis +${svc} +Up [A-Za-z0-9 ]+?  +(.*)$`, 'm').exec(ps)[1];
  assert.equal(ports('a'), '127.0.0.1:18080->6379/tcp');
  assert.equal(ports('b'), '0.0.0.0:18081->6379/tcp, 0.0.0.0:18082->6379/udp, [::]:18081->6379/tcp, [::]:18082->6379/udp');
  assert.match(ports('c'), /^0\.0\.0\.0:(\d+)->6379\/tcp, \[::\]:\1->6379\/tcp$/);
  assert.equal(ports('d'), '0.0.0.0:18083->6379/tcp, [::]:18083->6379/tcp');
  assert.equal(ports('e'), '0.0.0.0:18090->6379/tcp, 0.0.0.0:18091->6380/tcp, [::]:18090->6379/tcp, [::]:18091->6380/tcp');
  await sh('cd /tmp/kd-sim-ports && docker compose stop');
  assert.doesNotMatch(await sh('cd /tmp/kd-sim-ports && docker compose ps'), /->/);
  await sh('cd /tmp/kd-sim-ports && docker compose down');
});

test('docker inspect {{.State.OOMKilled}} prints false/true, not <no value>', async () => {
  await sh('docker run -d --name kd-oom nginx');
  assert.equal(await sh('docker inspect --format "{{.State.OOMKilled}}" kd-oom'), 'false');
  assert.equal(await sh('docker inspect -f "{{.State.Running}} {{.State.Paused}} {{.State.Restarting}} {{.State.Dead}} {{.State.ExitCode}} [{{.State.Error}}]" kd-oom'), 'true false false false 0 []');
  await sh('docker stop kd-oom');
  assert.equal(await sh('docker inspect --format "{{.State.Status}} {{.State.OOMKilled}} {{.State.Running}}" kd-oom'), 'exited false false');
  assert.match(await sh('docker inspect kd-oom'), /"OOMKilled": false/);
  await sh('docker rm kd-oom');
  await sh('docker rmi -f nginx');
});

test('docker rmi refuses an image a container (even a stopped one) uses, with the real conflict message', async () => {
  await sh('docker pull redis:7-alpine');
  await sh('docker create --name kd-rmi redis:7-alpine || docker run -d --name kd-rmi redis:7-alpine');
  const cid = (await sh('docker ps -a --filter name=kd-rmi --format "{{.ID}}"')).slice(0, 12);
  const imgId = /^redis:7-alpine (\w+)$/m.exec(await sh('docker images --format "{{.Repository}}:{{.Tag}} {{.ID}}"'))[1];
  await sh('docker stop kd-rmi');
  assert.equal(await sh('docker rmi redis:7-alpine; echo rc=$?'), `Error response from daemon: conflict: unable to delete redis:7-alpine (must be forced) - container ${cid} is using its referenced image ${imgId}\nrc=1`);
  assert.equal(await sh(`docker rmi ${imgId}; echo rc=$?`), `Error response from daemon: conflict: unable to delete ${imgId} (must be forced) - image is being used by stopped container ${cid}\nrc=1`);
  assert.equal(await sh('docker rmi redis:7-alpine nosuch; echo rc=$?'), `Error response from daemon: conflict: unable to delete redis:7-alpine (must be forced) - container ${cid} is using its referenced image ${imgId}\nError response from daemon: No such image: nosuch:latest\nrc=1`);
  await sh('docker start kd-rmi');
  assert.equal(await sh(`docker rmi ${imgId}; echo rc=$?`), `Error response from daemon: conflict: unable to delete ${imgId} (cannot be forced) - image is being used by running container ${cid}\nrc=1`);
  assert.match(await sh('docker images'), /redis +7-alpine/); // nothing was removed
  assert.equal(await sh('docker rmi -f redis:7-alpine; echo rc=$?'), 'Untagged: redis:7-alpine\nrc=0'); // -f untags; the container keeps the image
  await sh('docker rm -f kd-rmi');
  await sh('docker pull redis:7-alpine');
  await sh('docker tag redis:7-alpine kd-extra:1');
  assert.equal(await sh('docker rmi kd-extra:1'), 'Untagged: kd-extra:1');
  assert.match(await sh('docker rmi redis:7-alpine'), /^Untagged: redis:7-alpine\nDeleted: sha256:[0-9a-f]{64}$/); // unused: gone
  assert.equal(await sh('docker rmi; echo rc=$?'), "docker: 'docker rmi' requires at least 1 argument\n\nUsage:  docker rmi [OPTIONS] IMAGE [IMAGE...]\n\nSee 'docker rmi --help' for more information\nrc=1");
});

test('docker network connect with the wrong number of arguments prints the real usage error', async () => {
  const usage = "docker: 'docker network connect' requires 2 arguments\n\nUsage:  docker network connect [OPTIONS] NETWORK CONTAINER\n\nRun 'docker network connect --help' for more information";
  for (const cmd of ['docker network connect', 'docker network connect onlynet', 'docker network connect a b c', 'docker network connect --alias web onlynet']) assert.equal(await sh(`${cmd}; echo rc=$?`), usage + '\nrc=1', cmd);
  await sh('docker network create kd-net');
  await sh('docker run -d --name kd-net-c nginx');
  assert.equal(await sh('docker network connect --alias web kd-net kd-net-c; echo rc=$?'), 'rc=0');
  assert.equal(await sh('docker network connect kd-net nosuch; echo rc=$?'), 'Error response from daemon: No such container: nosuch\nrc=1');
  assert.equal(await sh('docker network connect nonet kd-net-c; echo rc=$?'), 'Error response from daemon: network nonet not found\nrc=1');
  await sh('docker rm -f kd-net-c');
});
