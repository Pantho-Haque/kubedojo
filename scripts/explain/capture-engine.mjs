// Captures what the Kubernetes / Docker / Helm 2 simulator (tests/.engine.cjs, built by `npm run engine`) really prints for every command
// the kubernetes, docker, helm-2 and cicd lessons and the /app playground use, for the line explainer's coverage test (scripts/explain.test.mjs).
// Sources, each run in a fresh simulated laptop, in an order that creates things before it gets them:
//   - the lessons: files shown in a lesson are written first, then its tasks and command blocks (and the generated "try" lines);
//   - the playground guide (PG.GUIDE, top to bottom) and a few break-it scenarios (bad image, crash loop, unschedulable pod…);
//   - the dictionary examples (src/academy/commands/kube.js, src/playground/commands.js DOCKER), each entry on a primed cluster;
//   - the quiz knowledge-base "try" lines (content/quiz/*.json), each in a fresh world.
// The cicd, helm-3, helm-4 and terraform lessons run in the Academy's Explorer, captured by capture-explorer.mjs.
//   usage: node scripts/build-academy.mjs && node scripts/explain/capture-engine.mjs   → scripts/explain/corpus/engine.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const PG = createRequire(import.meta.url)(join(root, 'tests/.engine.cjs'));
PG.fast = true; PG.resetHook = async () => {};
const gen = join(root, 'src/academy/generated');
const json = p => JSON.parse(readFileSync(p, 'utf8'));
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const PROMPT = '$ ';

const entries = [];
const seen = new Set(); // course + command + output: the same thing printed twice is captured once

class World {
  constructor(course, files = {}) {
    this.course = course; this.lines = [];
    this.sim = new PG.Sim(); this.sim.start(2, 1);
    this.sh = new PG.Shell(this.sim, { print: (text, cls) => this.lines.push({ text: String(text ?? ''), cls }), clear() {} });
    this.sim.shells.push(this.sh);
    for (const [p, c] of Object.entries(files)) this.sim.fs.write('/home/user/' + p, c);
  }
  async submit(line) { // one line, like Enter; a command that never ends (watch, -w, -f) is interrupted after 1 s and keeps its first 40 lines
    let t; const timeout = new Promise(r => { t = setTimeout(() => { this.sh.abort(); this.cut = true; r('timeout'); }, 1000); });
    await Promise.race([this.sh.submit(line), timeout]); clearTimeout(t);
  }
  // text: one or more lines (a heredoc stays together). Records one entry per command that printed something.
  async run(text, { lesson, record = true, wait = 6 } = {}) {
    const lines = text.split('\n'); let k = 0;
    while (k < lines.length) {
      const first = lines[k]; let block = [first]; k++;
      const hd = /<<-?\s*['"]?(\w+)['"]?/.exec(first);
      if (hd) while (k < lines.length) { block.push(lines[k]); if (lines[k++].trim() === hd[1]) break; }
      this.lines = []; this.cut = false; const cmd = first.trim();
      for (const l of block) await this.submit(l);
      let out = this.lines.flatMap(l => l.text.replace(/\n$/, '').split('\n').map(text => ({ text, cls: l.cls === 'err' ? 'err' : '' })));
      if (this.cut) out = out.slice(0, 40);
      if (wait) PG.fastForward(this.sim, wait);
      if (!record || !cmd || !out.some(o => o.text.trim())) continue;
      if (out.every(o => /^playground: command not found: /.test(o.text))) continue; // a tool the simulator does not have: nothing of it to explain
      const course = this.course === 'guide' ? (/^\s*docker\b/.test(cmd) ? 'docker' : 'kubernetes') : this.course;
      const key = course + '\u0001' + cmd + '\u0001' + out.map(o => o.text).join('\n');
      if (seen.has(key)) continue; seen.add(key);
      entries.push({ course, ...(lesson && { lesson }), prompt: PROMPT, cmd, out });
    }
  }
  stop() { this.sim.stop(); }
}

// the command lines of a block: comments and blank lines dropped, "$ " prompts removed
const blockLines = body => body.split('\n').map(l => l.replace(/\s+#.*$/, '').replace(/^\$\s+/, '').trimEnd()).filter(l => l.trim() && !l.trim().startsWith('#'));
const htmlBlocks = html => [...html.matchAll(/<div class="cmd"[^>]*><pre[^>]*>([\s\S]*?)<\/pre>/g)].map(m => unesc(m[1].replace(/<[^>]+>/g, '')));
// "📄 deployment.yaml" file panels in a lesson: written to the home folder so `kubectl apply -f deployment.yaml` finds them
function lessonFiles(html) {
  const out = {};
  for (const m of html.matchAll(/<details class="file"[^>]*><summary>📄\s*([\w.-]+\.(?:ya?ml|json|conf|txt)|Dockerfile)[^<]*<\/summary><pre[^>]*>([\s\S]*?)<\/pre>/g)) out[m[1]] = unesc(m[2].replace(/<[^>]+>/g, ''));
  return out;
}
const READY_FILES = {}; // every file panel of the kubernetes course, for the dictionary examples
const k8s = json(join(gen, 'courses/kubernetes.json')).lessons;
for (const l of Object.values(k8s)) Object.assign(READY_FILES, lessonFiles(l.html));
const hasMine = line => /^\s*(?:sudo\s+)?(?:kubectl|docker|kind|k3d|minikube|multipass|k9s|brew|cosign|syft|crane|trivy|helm2?|cat|ls|cd|mkdir|printf|echo|vi|touch)\b/.test(line);

// ---- the lessons ----
async function lessons(course, { onlyMine = false } = {}) {
  const idx = json(join(gen, 'index.json')).courses.find(c => c.slug === course);
  const data = json(join(gen, 'courses', course + '.json')).lessons;
  const w = new World(course);
  for (const meta of idx.lessons) {
    const l = data[meta.slug]; if (!l) continue;
    for (const [p, c] of Object.entries(lessonFiles(l.html))) w.sim.fs.write('/home/user/' + p, c);
    const lines = [
      ...(l.tries || []).flatMap((t, i) => [...(i === 0 ? t.setup : []), ...t.cmds]),
      ...(l.tasks || []).flatMap(t => String(t.cmd).split('\n')),
      ...htmlBlocks(l.html).flatMap(blockLines),
    ];
    for (const line of lines) if (!onlyMine || hasMine(line)) await w.run(line, { lesson: meta.slug });
  }
  w.stop();
}

// ---- the playground guide ----
async function guide() {
  const w = new World('guide'); // docker commands are filed under the docker course, the rest under kubernetes
  for (const sec of PG.GUIDE) for (const [, cmd] of sec.items) if (cmd && cmd !== 'tour') await w.run(cmd, { lesson: 'guide' });
  w.stop();
}

// ---- things breaking: the states the debugging lessons teach you to read ----
const SCENARIOS = [
  ['kubectl create deployment web --image=nginx:1.27 --replicas=2', 'kubectl get pods', 'kubectl set image deployment/web nginx=nginx:does-not-exist', 'kubectl get pods', 'kubectl describe pod -l app=web', 'kubectl get events --sort-by=.lastTimestamp', 'kubectl rollout status deployment/web --timeout=5s', 'kubectl rollout undo deployment/web', 'kubectl rollout history deployment/web', 'kubectl get pods'],
  ['kubectl run crashy --image=busybox -- sh -c "echo boom; exit 1"', 'kubectl get pods', 'kubectl logs crashy', 'kubectl logs crashy --previous', 'kubectl describe pod crashy', 'kubectl get pod crashy -o yaml'],
  ['kubectl run big --image=nginx --requests=cpu=64', 'kubectl get pods', 'kubectl describe pod big', 'kubectl get events'],
  ['kubectl run nope --image=does-not-exist:1', 'kubectl get pods', 'kubectl describe pod nope', 'kubectl get pod nope -o yaml', 'kubectl get pod ghost', 'kubectl delete pod ghost', 'kubectl logs ghost', 'kubectl get nothings', 'kubectl apply -f missing.yaml', 'kubectl frobnicate', 'kubectl get pods -n nowhere', 'kubectl exec ghost -- ls', 'kubectl delete pod nope', 'kubectl scale deployment ghost --replicas=2'],
  ['kubectl create deployment web --image=nginx:1.27 --replicas=3', 'kubectl expose deployment web --port=80 --type=NodePort', 'kubectl get svc web -o yaml', 'kubectl get endpoints web', 'kubectl get endpointslices', 'kubectl get deploy web -o yaml', 'kubectl get deploy web -o json', 'kubectl get pods -o wide', 'kubectl get pods --show-labels', 'kubectl get pods -o name', 'kubectl get pods -o jsonpath="{.items[*].metadata.name}"', 'kubectl top pods', 'kubectl top nodes', 'kubectl describe node', 'kubectl describe svc web', 'kubectl get all', 'kubectl get rs', 'kubectl api-resources', 'kubectl explain pod.spec.containers', 'kubectl cluster-info', 'kubectl get cm,secret,sa,pv,pvc,sc,ing,hpa,cronjob,job', 'kubectl autoscale deployment web --min=2 --max=5 --cpu-percent=70', 'kubectl get hpa', 'kubectl drain gke-prod-1-default-pool-7f3a-a1b2 --ignore-daemonsets', 'kubectl get nodes', 'kubectl uncordon gke-prod-1-default-pool-7f3a-a1b2', 'kubectl taint nodes gke-prod-1-default-pool-7f3a-a1b2 k=v:NoSchedule', 'kubectl label pod -l app=web tier=front', 'kubectl annotate deploy web note=hi', 'kubectl port-forward deploy/web 8080:80', 'kubectl wait --for=condition=available deployment/web --timeout=30s', 'kubectl diff -f missing.yaml', 'kubectl rollout restart deployment/web', 'kubectl patch deployment web -p \'{"spec":{"replicas":1}}\'', 'kubectl edit deploy web', 'kubectl delete deploy web', 'kubectl delete svc web', 'kubectl delete all --all'],
  ['kubectl create namespace dev', 'kubectl create namespace dev', 'kubectl create quota q --hard=pods=1 -n dev', 'kubectl create deployment a --image=nginx -n dev --replicas=3', 'kubectl get pods -n dev', 'kubectl describe quota -n dev', 'kubectl get ns', 'kubectl config get-contexts', 'kubectl config current-context', 'kubectl config view', 'kubectl config use-context nonesuch', 'kubectl auth can-i create pods', 'kubectl create role r --verb=get --resource=pods', 'kubectl create rolebinding rb --role=r --user=jane', 'kubectl auth can-i get pods --as=jane', 'kubectl get role,rolebinding', 'kubectl describe rolebinding rb', 'kubectl create sa bot', 'kubectl create token bot', 'kubectl get sa', 'kubectl delete ns dev'],
  ['docker run -d --name web -p 8080:80 nginx:1.28', 'docker ps', 'docker ps -a', 'docker logs web', 'docker inspect web', 'docker stats --no-stream', 'docker top web', 'docker port web', 'docker exec web ls', 'docker stop web', 'docker ps -a', 'docker start web', 'docker restart web', 'docker rm web', 'docker rm -f web', 'docker run --name bad alpine sh -c "exit 3"', 'docker ps -a', 'docker run -d --name oom --memory=4m alpine sleep 100', 'docker run nonexistent/image:1', 'docker pull nginx:1.28', 'docker images', 'docker image ls --digests', 'docker history nginx:1.28', 'docker image inspect nginx:1.28', 'docker rmi nginx:1.28', 'docker rmi ghost', 'docker stop ghost', 'docker logs ghost', 'docker network ls', 'docker network create appnet', 'docker network inspect appnet', 'docker network rm appnet', 'docker volume create data', 'docker volume ls', 'docker volume inspect data', 'docker volume rm data', 'docker system df', 'docker system prune -f', 'docker info', 'docker version', 'docker context ls', 'docker compose version', 'docker frobnicate', 'docker run', 'docker build -t x .', 'docker build -t x /nowhere', 'docker tag ghost x:1', 'docker login', 'docker search nginx', 'docker events --since 1m --until 0s', 'docker diff ghost', 'docker cp ghost:/a .'],
];
async function scenarios() {
  for (const course of ['kubernetes', 'docker']) {
    for (const s of SCENARIOS) {
      if ((course === 'docker') !== /^docker /.test(s[0])) continue;
      const w = new World(course, READY_FILES);
      for (const c of s) await w.run(c, { lesson: 'scenario' });
      w.stop();
    }
  }
}

// ---- the dictionary examples: every entry on a primed cluster ----
const PRIME = ['kubectl create deployment pizza --image=nginx:1.27 --replicas=2', 'kubectl expose deployment pizza --port=80', 'kubectl create configmap app-config --from-literal=MODE=prod', 'kubectl create secret generic db --from-literal=pw=s3cret', 'kubectl create namespace helm-practice'];
async function dictionary() {
  const imp = p => import(pathToFileURL(join(root, 'src', p)).href);
  const { KUBE, TOOLS } = await imp('academy/commands/kube.js');
  const { DOCKER } = await imp('playground/commands.js');
  const COMPOSE = "mkdir -p ~/cx && cd ~/cx && printf 'services:\\n  web:\\n    image: nginx:1.28\\n' > compose.yaml && docker compose up -d";
  for (const [course, dict] of [['kubernetes', KUBE], ['kubernetes', TOOLS], ['docker', DOCKER]]) {
    for (const [name, e] of Object.entries(dict)) {
      const w = new World(course, READY_FILES);
      if (course === 'kubernetes') for (const p of PRIME) await w.run(p, { record: false });
      else if (name.startsWith('docker compose') && name !== 'docker compose up' && name !== 'docker compose version') await w.run(COMPOSE, { record: false });
      for (const [cmd, , opt] of e.ex || []) { if (opt?.real) continue; await w.run(cmd, { lesson: 'dictionary' }); }
      if (e.out?.cmd && !(e.ex || []).some(x => x[0] === e.out.cmd)) await w.run(e.out.cmd, { lesson: 'dictionary' });
      w.stop();
    }
  }
}

// ---- the quiz knowledge bases: each "try" in a fresh world ----
async function quizzes() {
  for (const course of ['kubernetes', 'docker', 'helm-2', 'cicd']) {
    for (const q of json(join(root, 'content/quiz', course + '.json'))) {
      if (!q.try) continue;
      const w = new World(course, READY_FILES);
      if (course !== 'docker') for (const p of PRIME.slice(0, 2)) await w.run(p, { record: false });
      for (const part of String(q.try).split('\n')) await w.run(part, { lesson: 'quiz' });
      w.stop();
    }
  }
}

const only = process.argv.slice(2);
const steps = { kubernetes: () => lessons('kubernetes'), docker: () => lessons('docker'), 'helm-2': () => lessons('helm-2'), cicd: () => lessons('cicd', { onlyMine: true }), guide, scenarios, dictionary, quizzes };
for (const [name, f] of Object.entries(steps)) if (!only.length || only.includes(name)) await f();

mkdirSync(join(root, 'scripts/explain/corpus'), { recursive: true });
writeFileSync(join(root, 'scripts/explain/corpus/engine.json'), JSON.stringify(entries));
const by = entries.reduce((m, e) => ({ ...m, [e.course]: (m[e.course] || 0) + 1 }), {});
console.log(`engine corpus: ${entries.length} commands, ${entries.reduce((n, e) => n + e.out.length, 0)} lines`, by);
