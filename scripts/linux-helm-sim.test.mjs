// Regression tests for simulator fidelity: Linux `ps`, the Helm 2 simulator (list filters, per-command help),
// the Helm 3/4 explorer (values merge order, release name) and the Helm dictionary/lesson wording.
// Each expectation comes from the real source: procps-ng ps, helm v2.17.0 cmd/helm/list.go, helm v3.19 pkg/cli/values and
// pkg/action/install.go (NameAndChart), helm main cmd/upgrade.go, and https://helm.sh/blog/helm-v3-end-of-life.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { helmArgs, helmRender } from '../src/academy/engine/files.js';
import { HELM, HELM4 } from '../src/academy/commands/helm.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(root + f, 'utf8');

// ---- 1. Linux ps ----
globalThis.matchMedia = () => ({ matches: true });
const { SH } = await import('../src/linux/engine.js');
const sh = (...lines) => { const w = SH.newWorld(); SH.start(w); return lines.map(l => SH.runLine(w, l).chunks.map(c => c.s).join('')); };

test('ps -p 1 shows the real PID 1 of the simulated VM (systemd), with procps column widths', () => {
  const [p1, comm, args, pstree] = sh('ps -p 1', 'cat /proc/1/comm', 'ps -p 1 -o pid,comm,args', 'pstree');
  assert.equal(p1, '    PID TTY          TIME CMD\n      1 ?        00:00:01 systemd\n');
  assert.equal(comm, 'systemd\n');
  assert.equal(args.split('\n')[0], '    PID COMMAND COMMAND', 'ps -o args has the header COMMAND, not COMMANDAND');
  assert.match(args, /\n +1 systemd +\/sbin\/init splash\n/);
  assert.match(pstree, /^systemd/);
});

test('ps default, -ef and aux headers match procps-ng', () => {
  const [def, ef, aux, bad] = sh('ps', 'ps -ef', 'ps aux', 'ps -o nonsense');
  assert.equal(def.split('\n')[0], '    PID TTY          TIME CMD');
  assert.match(def, /\n +\d+ pts\/0 +00:00:00 zsh\n/, 'a login shell is listed by its comm, zsh');
  assert.equal(ef.split('\n')[0], 'UID          PID    PPID  C STIME TTY          TIME CMD');
  assert.match(ef, /\nroot +1 +0 +0 08:01 \? +00:00:01 \/sbin\/init splash\n/);
  assert.equal(aux.split('\n')[0], 'USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND');
  assert.match(bad, /^error: unknown user-defined format specifier "nonsense"/);
});

// ---- 2. Helm 2 simulator (src/engine/parts/70_helm.js, 71_helm_extras.js; built into tests/.engine.cjs) ----
const require = createRequire(import.meta.url);
const { run, out, sh: h2sh, stop } = require('../tests/harness.js');
const h2 = async cmd => { out.length = 0; await h2sh.submit(cmd); return out.join('\n'); };
const names = text => text.split('\n').slice(1).map(l => l.split(/\s+/)[0]).filter(Boolean);
await run('kind create cluster --name lab', false); await run('kubectl create namespace web', false);
await run('kubectl -n kube-system create serviceaccount tiller', false);
await run('helm2 init --service-account tiller --tiller-image ghcr.io/helm/tiller:v2.17.0 --stable-repo-url https://charts.helm.sh/stable', false);
await run('kubectl -n kube-system rollout status deploy/tiller-deploy', false);
await run('kubectl create clusterrolebinding tiller --clusterrole=cluster-admin --serviceaccount=kube-system:tiller', false);
for (const n of ['live', 'gone', 'purged']) await run(`helm2 install myapp --name ${n} --namespace web`, false);
await run('helm2 upgrade gone myapp --namespace web --set replicaCount=2', false);
await run('helm2 delete gone', false); await run('helm2 delete purged --purge', false);

test('helm2 ls lists DEPLOYED/FAILED by default, --deleted the deleted ones, -a/--all everything but superseded', async () => {
  assert.deepEqual(names(await h2('helm2 ls')), ['live']);
  const del = await h2('helm2 ls --deleted');
  assert.deepEqual(names(del), ['gone']); assert.match(del, /gone +2 .* DELETED /);
  for (const f of ['-a', '--all']) { const all = await h2('helm2 ls ' + f); assert.deepEqual(names(all), ['gone', 'live']); assert.match(all, /DELETED/); assert.match(all, /DEPLOYED/); }
  assert.deepEqual(names(await h2('helm2 ls --deleted --deployed')), ['gone', 'live']);
  assert.deepEqual(names(await h2('helm2 ls --deployed')), ['live']);
  assert.deepEqual(names(await h2('helm2 ls --failed')), []);
  assert.deepEqual(names(await h2('helm2 ls --pending')), []);
  assert.equal((await h2('helm2 ls -q -a')).trim(), 'gone\nlive');
  assert.deepEqual(names(await h2('helm2 ls -r -a')), ['live', 'gone']);
  assert.deepEqual(names(await h2("helm2 ls '^li'")), ['live'], 'the filter is a regular expression');
});

test('helm2 COMMAND --help prints the v2.17.0 help for every command the simulator supports', async () => {
  const cmds = ['init', 'version', 'list', 'ls', 'install', 'upgrade', 'delete', 'status', 'history', 'rollback', 'get', 'get values', 'get manifest', 'get notes', 'lint', 'template', 'test', 'dependency update', 'search', 'repo', 'repo list', 'repo add', 'create', 'package'];
  for (const c of cmds) {
    const t = await h2(`helm2 ${c} --help`);
    assert.match(t, /\nUsage:\n|^Usage:\n/, c); assert.match(t, /Global Flags:\n +--debug +Enable verbose output/, c);
    assert.equal(t, await h2(`helm2 help ${c}`), `helm2 help ${c} is the same text`);
  }
  const inst = await h2('helm2 install --help');
  assert.match(inst, /^This command installs a chart archive\./);
  assert.match(inst, /\nUsage:\n {2}helm install \[CHART\] \[flags\]\n/);
  assert.match(inst, /\n {6}--atomic +If set, installation process purges chart on fail, also sets --wait flag\n/);
  assert.match(inst, /\n {2}-n, --name string +The release name\. If unspecified, it will autogenerate one for you\n/);
  assert.match(inst, /\n {2}-f, --values valueFiles +Specify values in a YAML file or a URL\(can specify multiple\)\n/);
  assert.match(await h2('helm2 ls --help'), /\nAliases:\n {2}list, ls\n/);
  assert.match(await h2('helm2 ls --help'), / {6}--deleted +Show deleted releases\n/);
  assert.match(await h2('helm2 delete --help'), / {6}--purge +Remove the release from the store and make its name free for later use\n/);
  assert.match(await h2('helm2 get --help'), /Available Commands:\n {2}hooks +Download all hooks/);
  assert.match(await h2('helm2 template --help'), /-n, --name string +Release name \(default "release-name"\)/);
  assert.match(await h2('helm2 template myapp --namespace web'), /release-name/, 'helm template uses the name release-name by default');
});

test.after(() => stop());

// ---- 3. Helm 3/4 explorer: values merge order and release name ----
test('values files merge left to right (the last wins); --set beats files; --set-string beats --set', () => {
  const s = c => helmArgs(c).settings;
  assert.equal(s('helm template pizza ./pizza-chart -f values-dev.yaml -f values-prod.yaml').profile, 'prod');
  assert.equal(s('helm template pizza ./pizza-chart -f values-prod.yaml -f values-dev.yaml').profile, 'dev');
  assert.equal(s('helm template pizza ./pizza-chart --values values-prod.yaml --values=values-dev.yaml').profile, 'dev');
  assert.equal(s('helm template pizza ./pizza-chart -f values-dev.yaml,values-prod.yaml').profile, 'prod', '-f takes a comma list');
  assert.equal(s('helm template pizza ./pizza-chart').profile, 'default');
  const set = s('helm template pizza ./pizza-chart -f values-prod.yaml --set replicaCount=2 --set replicaCount=4');
  assert.deepEqual([set.profile, set.override], ['prod', '4'], 'the last --set wins, and it beats the file');
  assert.equal(s('helm template pizza ./pizza-chart --set-string replicaCount=5 --set replicaCount=2').override, '5', 'MergeValues applies --set-string after --set whatever the typed order');
  assert.equal(s('helm template pizza ./pizza-chart --set image.tag=1.28 --set-string image.tag=1.27').tag, '1.27');
  assert.equal(s('helm template pizza ./pizza-chart --set image.tag=1.28,replicaCount=3').tag, '1.28');
  assert.match(helmArgs('helm template pizza ./pizza-chart -f nope.yaml').error, /^Error: open nope\.yaml: no such file or directory$/);
  assert.match(helmArgs('helm install pizza ./pizza-chart -f nope.yaml').error, /^Error: INSTALLATION FAILED: open nope\.yaml/);
});

test('helm template RELEASE CHART renders .Release.Name as RELEASE; one argument follows real Helm', () => {
  const name = c => helmArgs(c).name;
  assert.equal(name('helm template web ./pizza-chart'), 'web');
  assert.equal(name('helm template ./pizza-chart'), 'release-name', 'helm template presets release-name');
  assert.equal(name('helm template ./pizza-chart --generate-name'), 'release-name', 'template presets the name, so --generate-name is not used');
  assert.match(helmArgs('helm template web ./pizza-chart --generate-name').error, /^Error: cannot set --generate-name and also specify a name$/);
  assert.match(helmArgs('helm template web ./pizza-chart --name-template x').error, /cannot set --name-template and also specify a name/);
  assert.match(helmArgs('helm install --dry-run ./pizza-chart').error, /^Error: INSTALLATION FAILED: must either provide a name or specify --generate-name$/);
  assert.match(helmArgs('helm install --dry-run -g ./pizza-chart').name, /^pizza-chart-\d{10}$/, 'generated name is chart-base plus a unix timestamp');
  assert.match(helmArgs('helm template Web ./pizza-chart').error, /release name "Web": invalid release name, must match regex/);
  assert.match(helmArgs('helm template a b c').error, /expected at most two arguments, unexpected arguments: c/);
  assert.match(helmArgs('helm template').error, /"helm template" requires at least 1 argument/);
  assert.equal(helmArgs('helm install pizza ./pizza-chart --dry-run').dry, true);
  assert.equal(helmArgs('helm install pizza ./pizza-chart').dry, false);
  const yaml = helmRender({ replicas: 2, tag: '1.28', name: 'web' });
  assert.match(yaml, /name: web\n/); assert.doesNotMatch(yaml, /pizza/); assert.match(yaml, /replicas: 2/);
  assert.match(helmRender({ replicas: 1, tag: '1.27' }), /name: pizza\n/, 'default release name stays pizza');
});

// ---- 4. dictionary and lesson wording ----
test('--force wording follows the real Helm 3 and Helm 4 docs', () => {
  const flag = (dict, f) => dict['helm upgrade'].flags.find(([n]) => n.split(' ')[0] === f)?.[1];
  assert.match(flag(HELM, '--force'), /force resource updates through a replacement strategy/, 'Helm 3 help text');
  assert.match(flag(HELM4, '--force-replace'), /force resource updates by replacement/);
  assert.match(flag(HELM4, '--force'), /deprecated alias of `--force-replace`/);
  assert.match(flag(HELM4, '--force-conflicts'), /server-side apply, force changes against .*conflicts/);
  assert.match(flag(HELM4, '--force-conflicts'), /cannot be combined with `--force-replace`/);
  for (const t of [flag(HELM4, '--force'), flag(HELM4, '--force-replace'), flag(HELM, '--force')]) assert.doesNotMatch(t, /delete and recreate|take over conflicting fields/);
  assert.equal(HELM4['helm upgrade'].flags.filter(([n]) => n === '--force').length, 1);
});

test('Helm 4 lessons carry the official Helm 3 end-of-support dates', () => {
  const text = ['01-start', '02-compare', '09-migrate'].map(f => read(`content/academy/helm-4/${f}.md`)).join('\n');
  assert.match(text, /September 9, 2026/, 'bug fixes end with the final release on September 9, 2026');
  assert.match(text, /February 10, 2027/, 'security fixes end February 10, 2027');
  assert.doesNotMatch(text, /November 11|July 8/, 'the superseded dates from the Helm 4 launch post are gone');
});
