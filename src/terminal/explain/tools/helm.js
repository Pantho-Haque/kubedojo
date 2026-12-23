// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// Helm 2.17 (`helm2` in the labs: client + Tiller), Helm 3.19 and Helm 4.x. Rendered YAML (template, get manifest, --dry-run) is explained by explain().

// ---- release statuses: Helm 3/4 (lower case) and Helm 2 (UPPER CASE) ----
const STATUS3 = [
  [/^deployed$/, 'The latest revision was applied and is the live one.'],
  [/^failed$/, 'The operation failed (a rejected manifest, or a `--wait` that timed out). Some objects may exist anyway: read `helm history`, fix the cause, run the upgrade again or `helm rollback RELEASE REVISION`.'],
  [/^pending-(install|upgrade|rollback)$/, 'An operation is running, or Helm was interrupted halfway. A release stuck in `pending-$1` blocks the next change with "another operation is in progress": wait, or roll back to the last `deployed` revision.'],
  [/^superseded$/, 'An older revision that a newer one replaced. It stays in the history so you can roll back to it.'],
  [/^uninstalled$/, 'Removed with `--keep-history`: the objects are gone but the history stays (a rollback can bring it back).'],
  [/^uninstalling$/, 'An uninstall is in progress.'],
  [/^unknown$/, 'Helm could not tell. Look at the release with `helm status` and `helm history`.'],
];
const STATUS2 = [
  [/^DEPLOYED$/, 'The latest revision was applied and is the live one.'],
  [/^FAILED$/, 'The operation failed (a rejected manifest, or a `--wait` that timed out). Read `helm2 history`, fix the cause, upgrade again or `helm2 rollback RELEASE REVISION`.'],
  [/^DELETED$/, '`helm2 delete` without `--purge`: the objects are gone but the record is kept, so the name stays taken. `helm2 delete --purge RELEASE` frees it; `helm2 rollback` can revive it.'],
  [/^DELETING$/, 'A delete is in progress.'],
  [/^SUPERSEDED$/, 'An older revision that a newer one replaced. It stays in the history so you can roll back to it.'],
  [/^PENDING_(INSTALL|UPGRADE|ROLLBACK)$/, 'An operation is running (or Tiller was interrupted): a release stuck in `PENDING_$1` can block the next change.'],
  [/^UNKNOWN$/, 'Tiller could not tell. Look at `helm2 status` and `helm2 history`.'],
];
const COLS_HIST = 'Revision numbers count up with every install, upgrade and rollback.';

// ---- YAML (helm template, get manifest, --dry-run, computed values): what a key means, found from its path ----
const KEY = /^(\s*)(- )?["']?([A-Za-z0-9_][A-Za-z0-9_./-]*)["']?:(?:\s+(.*))?$/;
const MARK = /^(?:---|# Source:|[A-Z][A-Z -]*:$)/;
function yamlAt(out, i, byCmd) {
  const m = KEY.exec(out[i].text); if (!m) return null;
  let limit = m[1].length + (m[2] ? 2 : 0); const path = [m[3]]; let values = byCmd === 'values';
  for (let j = i - 1; j >= 0; j--) {
    const t = out[j].text;
    if (MARK.test(t)) { values = /^(?:USER-SUPPLIED|COMPUTED) VALUES:/.test(t) || byCmd === 'values'; break; }
    const k = KEY.exec(t); if (!k) continue;
    const kk = k[1].length + (k[2] ? 2 : 0);
    if (limit > 0 && kk < limit) { path.unshift(k[3]); limit = kk; }
  }
  return { path, key: m[3], v: (m[4] || '').replace(/^["']|["']$/g, ''), raw: m[4] || '', values };
}
// a line that is not `key: value`: an item of a list (`- sh`) or a line of a block scalar (the text of a file under `app.conf: |`)
function plainAt(out, i) {
  const t = out[i].text, lead = /^\s*/.exec(t)[0].length, item = /^\s*- (.*)$/.exec(t);
  for (let j = i - 1; j >= 0; j--) {
    const u = out[j].text; if (MARK.test(u)) return null;
    const k = KEY.exec(u); const kk = k ? k[1].length + (k[2] ? 2 : 0) : 0;
    if (k && (item ? kk <= lead : kk < lead)) return { key: k[3], block: /^[|>][+-]?$/.test(k[4] || ''), item: item && item[1] };
    if (!k && u.trim() && /^\s*/.exec(u)[0].length < lead && !/^\s*- /.test(u)) return null;
  }
  return null;
}
const CHART_YAML = { name: 'The chart\'s name: `$v`.', version: 'The chart\'s own version (`$v`), bumped whenever the chart changes. It is what `helm install --version` selects.', apiVersion: 'The chart format: `v2` is Helm 3/4 (and later Helm 2) charts, `v1` is the old Helm 2 format.', appVersion: 'The version of the application the chart installs (`$v`). Only informational.', description: 'A one-line description shown in searches.', type: '`application` charts install things; `library` charts only share templates.', keywords: 'Words used by `helm search`.', home: 'The project\'s home page.', sources: 'Where the source code lives.', maintainers: 'Who maintains the chart.', icon: 'The icon shown by chart repositories.', engine: 'The template engine (`gotpl`).', dependencies: 'Other charts this one needs.' };
const KIND = {
  ServiceAccount: 'An identity for Pods: what the Pods authenticate to the API server as, and what RBAC rules can be attached to.',
  ConfigMap: 'Plain configuration (key/value pairs or whole files) that Pods read as environment variables or mounted files.',
  Secret: 'Like a ConfigMap but for sensitive values (passwords, tokens). Base64-encoded, not encrypted, unless encryption at rest is on.',
  Service: 'A stable name and virtual IP in front of a set of Pods; it load-balances to whichever Pods match its selector.',
  Deployment: 'Keeps a set number of identical Pods running and rolls them out gradually when the template changes.',
  PodDisruptionBudget: 'Limits how many of the matching Pods may be taken down at once by voluntary disruptions such as `kubectl drain`.',
  Pod: 'One running copy of the containers. Here it is a Helm test hook: it runs only when you run `helm test`.',
  Ingress: 'Routes HTTP(S) traffic from outside the cluster to Services, by host name and path.',
  HorizontalPodAutoscaler: 'Raises or lowers the number of Pods automatically from measured load such as CPU.',
  CronJob: 'Runs a Job on a schedule, like cron.',
  Job: 'Runs a Pod to completion once. Helm hooks use Jobs for tasks such as database migrations.',
  NetworkPolicy: 'Firewall rules for Pod traffic: which Pods may talk to which.',
  PersistentVolumeClaim: 'A request for storage that outlives Pods.',
};
const APIV = '`v1` is the core group (Pod, Service, ConfigMap, ServiceAccount), `apps/v1` holds Deployments, `policy/v1` PodDisruptionBudgets, `batch/v1` Jobs and CronJobs, `networking.k8s.io/v1` Ingress and NetworkPolicy.';
// [regex on the path joined with "."; for values sections prefixed "values:"], text with $v = the value
const YAML = [
  [/^apiVersion$/, 'The API group and version of this object type: `$v`. ' + APIV],
  [/^metadata$/, 'Identity of the object: its name, labels and annotations.'],
  [/^metadata\.name$/, 'The name of this object. Helm builds it from the release name and the chart name (`$v`), so two releases of one chart do not collide.'],
  [/^metadata\.labels$/, 'Labels: key/value tags that Services, Deployments and `kubectl -l` use to find objects.'],
  [/^metadata\.labels\.helm\.sh\/chart$/, 'The chart and version that produced this object (`$v`).'],
  [/^metadata\.labels\.app\.kubernetes\.io\/name$/, 'The recommended label for the application name: here the chart name, `$v`.'],
  [/^metadata\.labels\.app\.kubernetes\.io\/instance$/, 'The recommended label for the instance: the release name, `$v`. It tells two releases of the same chart apart.'],
  [/^metadata\.labels\.app\.kubernetes\.io\/version$/, 'The application version, taken from the chart\'s `appVersion`.'],
  [/^metadata\.labels\.app\.kubernetes\.io\/managed-by$/, 'Which tool manages this object: `$v`. Helm 3 and 4 write `Helm`; Helm 2 writes `Tiller`.'],
  [/^metadata\.annotations$/, 'Annotations: free-form notes that tools read, unlike labels they are not used to select objects.'],
  [/^metadata\.annotations\.helm\.sh\/hook$/, 'Marks this object as a Helm hook: Helm runs it at the moment `$v` names instead of installing it as a normal object. `test` / `test-success` hooks run only on `helm test`.'],
  [/^spec\.template\.metadata\.annotations\.checksum\/(config|secret)$/, 'A hash of the rendered $1 template. When the $1 changes, the hash changes, so the Pod template changes and the Deployment restarts its Pods; without it a config-only change would not roll them.'],
  [/^automountServiceAccountToken$/, 'Whether Pods using this ServiceAccount get its API token mounted automatically (`$v`). Off by default here: most apps never call the Kubernetes API.'],
  [/^data$/, 'The content: each key below is one entry.'],
  [/^data\.[^.]+\.[^.]+$/, 'A whole file stored under the key `$k`; the `|` starts a multi-line text block. Mounted as a file when the ConfigMap is a volume.'],
  [/^data\.[^.]+$/, 'One configuration entry (`$k` = `$v`) stored in the ConfigMap. Pods get it as an environment variable or a file.'],
  [/^spec$/, 'The desired state of this object: what you ask Kubernetes to make true.'],
  [/^spec\.type$/, 'How the Service is exposed: `$v`. `ClusterIP` (reachable only inside the cluster), `NodePort`, `LoadBalancer`.'],
  [/^spec\.ports$/, 'The ports the Service listens on and where it forwards them.'],
  [/^spec\.ports\.name$/, 'A name for this port (`$v`). A named port can be referred to by name in `targetPort`.'],
  [/^spec\.ports\.port$/, 'The port the Service listens on inside the cluster: `$v`.'],
  [/^spec\.ports\.targetPort$/, 'The container port the traffic is sent to (`$v`; a name refers to the container\'s named port).'],
  [/^spec\.ports\.protocol$/, 'The network protocol: `$v`.'],
  [/^spec\.selector\.matchLabels(?:\..+)?$/, 'The Pods this Deployment owns are the ones with these labels (`$k: $v`). It must match the Pod template\'s labels and cannot change after creation.'],
  [/^spec\.selector$/, 'Which Pods this object applies to: the ones carrying these labels.'],
  [/^spec\.selector\..+$/, 'A label Pods must carry (`$k: $v`) to receive this Service\'s traffic.'],
  [/^spec\.replicas$/, 'How many Pods the Deployment keeps running: `$v`. Comes from `replicaCount` in the chart values.'],
  [/^spec\.strategy$/, 'How the Deployment replaces old Pods with new ones when the template changes.'],
  [/^spec\.strategy\.type$/, 'The rollout strategy: `$v`. `RollingUpdate` swaps Pods a few at a time; `Recreate` stops all old Pods first.'],
  [/^spec\.strategy\.rollingUpdate$/, 'The limits for a rolling update.'],
  [/^spec\.strategy\.rollingUpdate\.maxUnavailable$/, 'How many Pods may be missing during the rollout: `$v`. 0 means old Pods stay until new ones are ready, so a bad image never takes the app down.'],
  [/^spec\.strategy\.rollingUpdate\.maxSurge$/, 'How many extra Pods may exist above `replicas` during the rollout: `$v`. Needed so the new Pod can start before an old one stops.'],
  [/^spec\.template$/, 'The Pod template: the blueprint of every Pod this Deployment creates. Changing anything in it starts a rollout.'],
  [/^spec\.template\.metadata$/, 'Metadata every Pod gets.'],
  [/^spec\.template\.metadata\.annotations$/, 'Annotations put on every Pod.'],
  [/^spec\.template\.metadata\.labels$/, 'Labels put on every Pod. The Deployment selector and the Service selector match on them.'],
  [/^spec\.template\.metadata\.labels\..+$/, 'A label on every Pod (`$k: $v`).'],
  [/^spec\.template\.spec$/, 'The Pod\'s own specification: its containers, volumes and identity.'],
  [/^spec\.template\.spec\.serviceAccountName$/, 'The ServiceAccount the Pods run as: `$v`.'],
  [/^spec\.template\.spec\.terminationGracePeriodSeconds$/, 'How many seconds a Pod gets to shut down after SIGTERM before it is killed: `$v`.'],
  [/^spec\.template\.spec\.containers$/, 'The containers in each Pod.'],
  [/^spec\.template\.spec\.containers\.name$/, 'The container\'s name: `$v`.'],
  [/^spec\.template\.spec\.containers\.image$/, 'The image to run: `$v` (repository and tag). Helm built it from `image.repository` and `image.tag` in the values.'],
  [/^spec\.template\.spec\.containers\.imagePullPolicy$/, 'When the node pulls the image: `$v`. `IfNotPresent` only when it is not already on the node; `Always` every time.'],
  [/^spec\.template\.spec\.containers\.ports$/, 'The ports the container listens on.'],
  [/^spec\.template\.spec\.containers\.ports\.name$/, 'A name for the container port (`$v`) so a Service or probe can refer to it by name.'],
  [/^spec\.template\.spec\.containers\.ports\.containerPort$/, 'The port the process listens on inside the container: `$v`.'],
  [/^spec\.template\.spec\.containers\.ports\.protocol$/, 'The network protocol: `$v`.'],
  [/^spec\.template\.spec\.containers\.env$/, 'Environment variables set in the container.'],
  [/^spec\.template\.spec\.containers\.env\.name$/, 'The name of an environment variable: `$v`.'],
  [/^spec\.template\.spec\.containers\.env\.value$/, 'Its value: `$v`.'],
  [/^spec\.template\.spec\.containers\.env\.valueFrom(?:\.fieldRef)?$/, 'The value is looked up at run time instead of written here.'],
  [/^spec\.template\.spec\.containers\.env\.valueFrom\.fieldRef\.fieldPath$/, 'Take the value from this field of the Pod itself (`$v`), through the Downward API.'],
  [/^spec\.template\.spec\.containers\.envFrom$/, 'Load every key of a ConfigMap or Secret as environment variables.'],
  [/^spec\.template\.spec\.containers\.envFrom\.(configMapRef|secretRef)$/, 'Take all the keys of a $1 as environment variables.'],
  [/^spec\.template\.spec\.containers\.envFrom\.(configMapRef|secretRef)\.name$/, 'The name of that object: `$v`.'],
  [/^spec\.template\.spec\.containers\.envFrom\.secretRef\.optional$/, 'If `true`, the Pod still starts when this Secret does not exist.'],
  [/^spec\.template\.spec\.containers\.(liveness|readiness)Probe$/, 'The $1 probe. Kubernetes restarts the container when the liveness probe fails; it stops sending traffic to the Pod while the readiness probe fails, and `--wait` waits for it.'],
  [/^spec\.template\.spec\.containers\.(?:liveness|readiness)Probe\.httpGet$/, 'The probe sends an HTTP GET request; a status 200-399 counts as success.'],
  [/^spec\.template\.spec\.containers\.(?:liveness|readiness)Probe\.httpGet\.path$/, 'The URL path the probe requests: `$v`.'],
  [/^spec\.template\.spec\.containers\.(?:liveness|readiness)Probe\.httpGet\.port$/, 'The container port the probe connects to: `$v`.'],
  [/^spec\.template\.spec\.containers\.(?:liveness|readiness)Probe\.initialDelaySeconds$/, 'Seconds to wait after the container starts before the first probe: `$v`.'],
  [/^spec\.template\.spec\.containers\.(?:liveness|readiness)Probe\.periodSeconds$/, 'Seconds between probes: `$v`.'],
  [/^spec\.template\.spec\.containers\.resources$/, 'How much CPU and memory the container asks for (requests) and may use (limits).'],
  [/^spec\.template\.spec\.containers\.resources\.requests$/, 'What the scheduler reserves for the container on a node.'],
  [/^spec\.template\.spec\.containers\.resources\.limits$/, 'The ceiling: CPU above it is throttled, memory above it gets the container killed (OOMKilled).'],
  [/^spec\.template\.spec\.containers\.resources\.(requests|limits)\.cpu$/, 'CPU $1: `$v` (`m` = thousandths of a core, so `500m` is half a core).'],
  [/^spec\.template\.spec\.containers\.resources\.(requests|limits)\.memory$/, 'Memory $1: `$v` (`Mi` = mebibytes).'],
  [/^spec\.template\.spec\.containers\.volumeMounts$/, 'Where volumes appear inside the container.'],
  [/^spec\.template\.spec\.containers\.volumeMounts\.name$/, 'Which volume to mount: `$v` (defined under `volumes`).'],
  [/^spec\.template\.spec\.containers\.volumeMounts\.mountPath$/, 'The directory inside the container where it appears: `$v`.'],
  [/^spec\.template\.spec\.containers\.volumeMounts\.readOnly$/, 'The container cannot write to this mount (`$v`).'],
  [/^spec\.template\.spec\.volumes$/, 'Storage the Pod can mount: a ConfigMap, Secret or disk.'],
  [/^spec\.template\.spec\.volumes\.name$/, 'The volume\'s name: `$v`.'],
  [/^spec\.template\.spec\.volumes\.configMap(?:\.name)?$/, 'The volume is filled from a ConfigMap, one file per key.'],
  [/^spec\.minAvailable$/, 'At least `$v` matching Pod(s) must stay up during voluntary disruptions such as a node drain.'],
  [/^spec\.restartPolicy$/, 'What to do when the container exits: `$v`. A test Pod uses `Never` so a finished run is not restarted.'],
  [/^spec\.containers$/, 'The containers of this Pod.'],
  [/^spec\.containers\.name$/, 'The container\'s name: `$v`.'],
  [/^spec\.containers\.image$/, 'The image the test container runs: `$v`.'],
  [/^spec\.containers\.command$/, 'The program to run instead of the image\'s default: `$v`.'],
  [/^spec\.containers\.args$/, 'Arguments passed to that program: `$v`. The test checks that the Service answers.'],
];
// values (the chart's own settings, from values.yaml plus your --set / -f), keyed by path
const VALUES = [
  [/^nameOverride$/, 'Replaces the chart name in object names (`$v` means unset).'],
  [/^fullnameOverride$/, 'Replaces the whole generated object name (`$v` means unset).'],
  [/^replicaCount$/, 'How many Pods the Deployment runs: `$v`. Override it with `--set replicaCount=N` or a values file.'],
  [/^image$/, 'Which container image to run.'],
  [/^image\.repository$/, 'The image repository: `$v`.'],
  [/^image\.tag$/, 'The image tag: `$v`. Quote versions like `"1.27"` so YAML keeps them as text.'],
  [/^image\.pullPolicy$/, 'When nodes pull the image: `$v`.'],
  [/^imagePullSecret$/, 'Credentials for pulling from a private registry.'],
  [/^imagePullSecret\.create$/, 'Whether the chart creates the pull Secret itself from the fields below: `$v`.'],
  [/^imagePullSecret\.name$/, 'The name of an existing pull Secret to use (`$v` means none).'],
  [/^imagePullSecret\.(registry|username|password|email)$/, 'The $1 used to build the pull Secret when `create` is true (`$v`). Keep passwords out of values files in git.'],
  [/^serviceAccount$/, 'The ServiceAccount the Pods run as.'],
  [/^serviceAccount\.create$/, 'Whether the chart creates the ServiceAccount: `$v`.'],
  [/^serviceAccount\.name$/, 'Use this ServiceAccount name instead of a generated one (`$v` means generated).'],
  [/^serviceAccount\.automountToken$/, 'Whether Pods get the API token mounted: `$v`.'],
  [/^podAnnotations$/, 'Extra annotations for every Pod (`$v`).'],
  [/^podSecurityContext$/, 'Pod-level security settings such as `fsGroup` or `runAsUser` (`$v` = none set).'],
  [/^securityContext$/, 'Container-level security settings such as `readOnlyRootFilesystem` or dropped capabilities (`$v` = none set).'],
  [/^env$/, 'Extra environment variables for the container.'],
  [/^env\..+$/, 'The environment variable `$k` is set to `$v`.'],
  [/^config$/, 'Application settings the chart puts in a ConfigMap, then loads as environment variables.'],
  [/^config\..+$/, 'The setting `$k` = `$v`: it goes into the ConfigMap, so changing it restarts the Pods (via the checksum annotation).'],
  [/^secret$/, 'Sensitive settings.'],
  [/^secret\.existingSecret$/, 'The name of a Secret you created yourself and want the chart to use (`$v` means none).'],
  [/^secret\.create$/, 'Whether the chart creates a Secret from `secret.data`: `$v`.'],
  [/^secret\.data$/, 'Key/value pairs for the Secret the chart creates (`$v`).'],
  [/^service$/, 'The Service in front of the Pods.'],
  [/^service\.type$/, 'The Service type: `$v`.'],
  [/^service\.port$/, 'The port the Service listens on: `$v`.'],
  [/^service\.targetPort$/, 'The container port it forwards to: `$v`.'],
  [/^ingress$/, 'HTTP routing from outside the cluster.'],
  [/^ingress\.enabled$/, 'Whether the chart creates an Ingress: `$v`.'],
  [/^ingress\.className$/, 'Which Ingress controller handles it (`$v` means the cluster default).'],
  [/^ingress\.annotations$/, 'Annotations for the Ingress, read by the controller (`$v`).'],
  [/^ingress\.hosts(?:\..+)?$/, 'The host names and paths the Ingress routes to the Service.'],
  [/^ingress\.tls$/, 'TLS certificates for the Ingress hosts (`$v`).'],
  [/^resources(?:\.(?:requests|limits))?$/, 'CPU and memory requests and limits for the container.'],
  [/^resources\.(requests|limits)\.cpu$/, 'CPU $1: `$v`.'],
  [/^resources\.(requests|limits)\.memory$/, 'Memory $1: `$v`.'],
  [/^(liveness|readiness)Probe(?:\.httpGet)?$/, 'The $1 probe settings.'],
  [/^(liveness|readiness)Probe\.httpGet\.path$/, 'The URL path the $1 probe requests: `$v`.'],
  [/^(liveness|readiness)Probe\.httpGet\.port$/, 'The port the $1 probe connects to: `$v`.'],
  [/^(liveness|readiness)Probe\.initialDelaySeconds$/, 'Seconds before the first $1 probe: `$v`.'],
  [/^(liveness|readiness)Probe\.periodSeconds$/, 'Seconds between $1 probes: `$v`.'],
  [/^autoscaling$/, 'Automatic scaling of the number of Pods.'],
  [/^autoscaling\.enabled$/, 'Whether the chart creates a HorizontalPodAutoscaler: `$v`.'],
  [/^autoscaling\.(minReplicas|maxReplicas)$/, '`$1` for the autoscaler: `$v`.'],
  [/^autoscaling\.targetCPUUtilizationPercentage$/, 'The average CPU use (percent of the request) the autoscaler aims for: `$v`.'],
  [/^pdb$/, 'The PodDisruptionBudget settings.'],
  [/^pdb\.enabled$/, 'Whether the chart creates a PodDisruptionBudget: `$v`.'],
  [/^pdb\.minAvailable$/, 'How many Pods must stay up during voluntary disruptions: `$v`.'],
  [/^networkPolicy$/, 'A NetworkPolicy that restricts Pod traffic.'],
  [/^networkPolicy\.enabled$/, 'Whether the chart creates it: `$v`.'],
  [/^persistence$/, 'A persistent volume for the app\'s data.'],
  [/^persistence\.enabled$/, 'Whether the chart creates a PersistentVolumeClaim: `$v`.'],
  [/^persistence\.size$/, 'How much storage to ask for: `$v`.'],
  [/^persistence\.storageClass$/, 'Which StorageClass provides it (`$v` means the cluster default).'],
  [/^persistence\.mountPath$/, 'Where the volume appears in the container: `$v`.'],
  [/^migration$/, 'A Job hook that runs before an install or upgrade (typically a database migration).'],
  [/^migration\.enabled$/, 'Whether that Job is created: `$v`.'],
  [/^migration\.command$/, 'The command the migration Job runs.'],
  [/^cronjob$/, 'A CronJob the chart can create.'],
  [/^cronjob\.enabled$/, 'Whether the chart creates the CronJob: `$v`.'],
  [/^cronjob\.schedule$/, 'When it runs, in cron syntax (minute hour day month weekday): `$v`.'],
  [/^cronjob\.command$/, 'The command the CronJob runs.'],
  [/^(?:nodeSelector|tolerations|affinity)$/, '`$k`: scheduling rules that say which nodes the Pods may run on (`$v` = no restriction).'],
];
function explainYaml(ctx) {
  const y = yamlAt(ctx.out, ctx.i, /^helm2? (?:inspect|show) values\b/.test(ctx.cmd) ? 'values' : /^helm2? (?:inspect|show) chart\b/.test(ctx.cmd) ? 'chart' : '');
  if (!y) {
    const q = plainAt(ctx.out, ctx.i); if (!q) return null;
    if (q.block) return { title: 'A file inside the chart', body: `A line of the text stored under \`${q.key}\`: the content of a file the chart ships (the \`|\` above starts a multi-line block).` };
    if (q.item) return { title: 'A list item', body: `One item of the list \`${q.key}\` (here \`${q.item}\`). For a command, the items are the program and its arguments.` };
    return null;
  }
  const p = y.path.join('.'), shown = y.raw ? (y.v === '' ? 'empty' : y.v) : 'empty';
  const fill = (t, m) => t.replace(/\$k/g, y.key).replace(/\$v/g, shown).replace(/\$(\d)/g, (_, n) => m[n] ?? '');
  if (/^helm2? (?:inspect|show) chart\b/.test(ctx.cmd) && y.path.length === 1) { const r = CHART_YAML[y.key]; if (r) return { title: 'Chart.yaml', body: r.replace(/\$v/g, shown) }; }
  if (!y.values && y.key === 'kind' && KIND[y.v]) return { title: 'kind: ' + y.v, body: KIND[y.v] };
  for (const [re, t] of y.values ? VALUES : YAML) { const m = re.exec(p); if (m) return { title: y.values ? 'A chart value' : null, body: fill(t, m) }; }
  if (y.values) return { title: 'A chart value', body: `\`${p}\` is one setting of the chart${y.raw ? ` (now \`${shown}\`)` : ''}. What it does is defined by the chart: read its values.yaml and README.` };
  return null;
}

const NOTE = 'The practice terminal\'s own commentary on what just happened, not output of the real tool.';

export default {
  id: 'helm',
  cmd: /^helm2?\b/,
  tables: [
    { cmd: /^helm2\s+(?:ls|list)\b/, head: ['NAME', 'REVISION', 'UPDATED', 'STATUS', 'CHART', 'NAMESPACE'], title: 'A Helm 2 release', row: 'The release `$0`, revision $1, status $3.',
      cols: { NAME: 'The release name (`--name` at install time). Helm 2 release names are global to the cluster, not per namespace.', REVISION: 'How many revisions the release has: each install, upgrade and rollback adds one.', UPDATED: 'When the last revision was made.',
        STATUS: { what: 'The state of the latest revision.', values: STATUS2 }, CHART: 'The chart and its version (`name-version`).', 'APP VERSION': 'The application version the chart declares (`appVersion` in Chart.yaml).', NAMESPACE: 'The namespace the release\'s objects live in.' } },
    { cmd: /^helm2\s+history\b/, head: ['REVISION', 'UPDATED', 'STATUS', 'CHART', 'DESCRIPTION'], title: 'A revision of a Helm 2 release',
      cols: { REVISION: COLS_HIST, UPDATED: 'When this revision was made.', STATUS: { what: 'What became of this revision.', values: STATUS2 }, CHART: 'The chart version used.', DESCRIPTION: 'Why the revision exists: "Install complete", "Upgrade complete", "Rollback to N".' } },
    { cmd: /^helm2?\s+search\b/, head: ['NAME', 'CHART VERSION', 'APP VERSION', 'DESCRIPTION'], title: 'A chart found in the repositories',
      cols: { NAME: 'The chart as `repo/name`: the repo you added with `helm2 repo add`.', 'CHART VERSION': 'The version of the chart package.', 'APP VERSION': 'The version of the application it installs.', DESCRIPTION: 'The chart\'s own one-line description.' } },
    { cmd: /^helm2?\s+repo\b/, head: ['NAME', 'URL'], title: 'A chart repository',
      cols: { NAME: 'The short name you gave it (the part before `/` in `stable/nginx`).', URL: 'Where Helm downloads its `index.yaml` and chart packages from.' } },
    { cmd: /^helm\s+(?:ls|list)\b/, head: ['NAME', 'NAMESPACE', 'REVISION', 'STATUS', 'CHART'], title: 'A release',
      cols: { NAME: 'The release name you chose at install time.', NAMESPACE: 'The namespace holding the release record and its objects. `helm list` only shows the current namespace unless you pass `-n NS` or `-A`.', REVISION: 'How many revisions the release has: each install, upgrade and rollback adds one.', UPDATED: 'When the last revision was made.',
        STATUS: { what: 'The state of the latest revision.', values: STATUS3 }, CHART: 'The chart and its version (`name-version`).', 'APP VERSION': 'The application version the chart declares (`appVersion` in Chart.yaml).' } },
    { cmd: /^helm\s+history\b/, head: ['REVISION', 'STATUS', 'CHART', 'APP VERSION', 'DESCRIPTION'], title: 'A revision of a release',
      cols: { REVISION: COLS_HIST + ' Pass one to `helm rollback RELEASE REVISION`.', UPDATED: 'When this revision was made.', STATUS: { what: 'What became of this revision.', values: STATUS3 }, CHART: 'The chart version used.', 'APP VERSION': 'The application version of that chart (`appVersion`).',
        DESCRIPTION: 'Why the revision exists: "Install complete", "Upgrade complete", "Rollback to N", or the error when it failed.' } },
    // the resource tables Helm 2 prints under RESOURCES: (the same columns kubectl get prints)
    { head: ['NAME', 'SECRETS', 'AGE'], title: 'A ServiceAccount', about: 'The ServiceAccounts of the release.', cols: { NAME: 'The object\'s name: release name plus chart name.', SECRETS: 'How many Secrets (API tokens) are tied to this account.', AGE: 'Time since it was created.' } },
    { head: ['NAME', 'DATA', 'AGE'], title: 'A ConfigMap or Secret', cols: { NAME: 'The object\'s name: release name plus chart name.', TYPE: { what: 'For a Secret: its type.', values: [[/^Opaque$/, '`Opaque`: arbitrary key/value data, the default type.'], [/^kubernetes\.io\/dockerconfigjson$/, 'Credentials for pulling images from a private registry.'], [/^kubernetes\.io\/tls$/, 'A TLS certificate and its key.']] }, DATA: 'How many keys it holds.', AGE: 'Time since it was created.' } },
    { head: ['NAME', 'CLASS', 'HOSTS', 'ADDRESS', 'PORTS', 'AGE'], title: 'An Ingress', cols: { NAME: 'The Ingress\'s name.', CLASS: 'Which Ingress controller handles it (`<none>` = the cluster default).', HOSTS: 'The host names it answers for.', ADDRESS: 'The address the controller assigned (empty until a controller picks it up).', PORTS: '80, plus 443 when TLS is configured.', AGE: 'Time since it was created.' } },
    { head: ['NAME', 'POD-SELECTOR', 'AGE'], title: 'A NetworkPolicy', cols: { NAME: 'The policy\'s name.', 'POD-SELECTOR': 'The Pods the policy applies to, by label.', AGE: 'Time since it was created.' } },
    { head: ['NAME', 'REFERENCE', 'TARGETS', 'MINPODS', 'MAXPODS', 'REPLICAS', 'AGE'], title: 'A HorizontalPodAutoscaler',
      cols: { NAME: 'The autoscaler\'s name.', REFERENCE: 'The object whose replica count it controls.', TARGETS: { what: 'Current metric / target, e.g. CPU use against the goal.', values: [[/^<unknown>/, '`<unknown>`: no metric yet, usually because metrics-server is missing or the Pods have no CPU request.']] }, MINPODS: 'The lowest number of Pods it will scale down to.', MAXPODS: 'The highest number of Pods it will scale up to.', REPLICAS: 'How many Pods exist now.', AGE: 'Time since it was created.' } },
    { head: ['NAME', 'SCHEDULE', 'TIMEZONE', 'SUSPEND', 'ACTIVE', 'LAST SCHEDULE', 'AGE'], title: 'A CronJob',
      cols: { NAME: 'The CronJob\'s name.', SCHEDULE: 'When it runs, in cron syntax (minute hour day-of-month month weekday): `0 * * * *` is the start of every hour.', TIMEZONE: 'The time zone of the schedule (`<none>` = the controller\'s).', SUSPEND: 'Whether runs are paused.', ACTIVE: 'How many Jobs from it are running now.', 'LAST SCHEDULE': 'When it last started a Job.', AGE: 'Time since it was created.' } },
    { cmd: /^helm2?\s+dependency\b/, head: ['NAME', 'VERSION', 'REPOSITORY', 'STATUS'], title: 'A chart dependency',
      cols: { NAME: 'The dependency chart.', VERSION: 'The version (range) the parent chart asks for.', REPOSITORY: 'Where Helm downloads it from.', STATUS: { what: 'Whether it is in the chart\'s `charts/` folder.', values: [[/^ok$/, 'Downloaded and matching.'], [/^missing$/, 'Not downloaded: run `helm dependency update`.'], [/^unpacked$/, 'Present as a folder instead of a `.tgz`.']] } } },
    { head: ['NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)', 'AGE'], title: 'A Service',
      cols: { NAME: 'The Service\'s name.', TYPE: 'How it is exposed: `ClusterIP` is reachable only inside the cluster.', 'CLUSTER-IP': 'Its virtual IP inside the cluster.', 'EXTERNAL-IP': 'A public address, or `<none>` for a `ClusterIP` Service.', 'PORT(S)': '`port/protocol` the Service listens on.', AGE: 'Time since it was created.' } },
    { head: ['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE'], title: 'A Deployment',
      cols: { NAME: 'The Deployment\'s name.', READY: { what: 'Pods ready / Pods wanted.', values: [[/^(\d+)\/\1$/, 'All wanted Pods are ready.'], [/^0\//, 'No Pod is ready yet: still starting, or failing its readiness probe.'], [/^\d+\/\d+$/, 'Some Pods are not ready yet.']] }, 'UP-TO-DATE': 'Pods already updated to the newest template.', AVAILABLE: 'Pods ready for at least `minReadySeconds`: the ones that serve traffic.', AGE: 'Time since it was created.' } },
    { head: ['NAME', 'MIN AVAILABLE', 'MAX UNAVAILABLE', 'ALLOWED DISRUPTIONS', 'AGE'], title: 'A PodDisruptionBudget',
      cols: { NAME: 'The budget\'s name.', 'MIN AVAILABLE': 'At least this many Pods must stay up during voluntary disruptions.', 'MAX UNAVAILABLE': 'The other way to write it; `N/A` when the budget uses minAvailable.', 'ALLOWED DISRUPTIONS': 'How many Pods can be taken down right now. 0 means a `kubectl drain` would wait.', AGE: 'Time since it was created.' } },
  ],
  explain(ctx) {
    const t = ctx.out[ctx.i].text, c = ctx.cmd;
    // chart author's notes: everything after the NOTES: line is templates/NOTES.txt
    const notes = /^helm2? get notes\b/.test(c) || ctx.out.slice(0, ctx.i).some(o => /^NOTES:\s*$/.test(o.text));
    if (notes) return t.trim() ? { title: 'The chart\'s notes', body: 'Text from the chart\'s `templates/NOTES.txt`, rendered with this release\'s values. Helm prints it after an install or upgrade, and `helm get notes` / `helm status` show it again. The chart author decides what it says: usually how to reach the app.' } : null;
    if (/^---$/.test(t) && /^helm/.test(c)) return { title: 'Start of an object', body: 'A line of three dashes separates one Kubernetes object from the next in the rendered output.' };
    const st = /^STATUS: (\S+)$/.exec(t); if (st) { const two = /^helm2\b/.test(c) || /^[A-Z_]+$/.test(st[1]); for (const [re, text] of two ? STATUS2 : STATUS3) { const m = re.exec(st[1]); if (m) return { title: 'The release status', body: `\`${st[1]}\`: ${text.replace(/\$1/g, (m[1] || '').toLowerCase())}` }; } }
    const ns = /^NAMESPACE: (\S+)$/.exec(t); if (ns) return { title: 'The namespace', body: /^helm2\b/.test(c) ? `The namespace the release's objects live in: \`${ns[1]}\`. Helm 2 stores the release record in Tiller's namespace (\`kube-system\`), whatever this says.` : `The namespace of the release: \`${ns[1]}\`. Helm 3 and 4 keep the release record in this namespace too, so later commands need \`-n ${ns[1]}\` to find it.` };
    const rv = /^REVISION: (\d+)\s*$/.exec(t); if (rv) return { title: 'The revision', body: /^helm2\b/.test(c) ? `The revision these details describe: ${rv[1]}. Every install, upgrade and rollback adds one.` : `The revision this command just made: ${rv[1]}. Install is 1; every upgrade and rollback adds one, and \`helm rollback RELEASE N\` goes back to revision N's content as a new revision.` };
    const src = /^# Source: (\S+)/.exec(t); if (src) return { title: 'Which template made it', body: `The object below was rendered from \`${src[1]}\` in the chart. Look there when a rendered value is not what you expected.` };
    return explainYaml(ctx);
  },
  lines: [
    // ---- the labs' own words ----
    [/^helm: this machine has Helm 4 \(no Tiller\)/, 'This practice terminal has Helm 4 installed, which has no Tiller. The Helm 2 guide uses the `helm2` command instead.'],
    [/^helm: rendered the chart and recorded revision (\d+) \(pending-(install|upgrade)\)/, 'Helm rendered the templates and saved revision $1 as `pending-$2` before touching the cluster. That record is why a crashed run can leave a release stuck in a pending state. The rest of the line says how the objects are applied.'],
    [/^helm: rolling back\. Revision (\d+) reuses revision (\d+)/, 'A rollback is a new revision: Helm creates revision $1 holding the manifests and values of revision $2, then applies it like an upgrade. History is never rewritten.'],
    [/^helm: --force-replace forces resource updates by replacement/, 'With `--force-replace` (Helm 4\'s new name for `--force`) Helm deletes and recreates changed objects instead of patching them. It causes downtime for most kinds: use it only when a patch cannot work.'],
    [/^→ Step 1:/, 'Helm has rendered the chart and stored a pending revision. Nothing in the cluster has changed yet. (The arrow lines are the practice terminal\'s commentary, not real Helm output.)'],
    [/^→ Step 2:/, 'The Kubernetes API server accepted the Deployment and Service, so the desired state changed. The controllers have not made the Pods yet. (Commentary of the practice terminal.)'],
    [/^→ Step 3: new Pods cannot pull/, 'The new Pods are stuck in `ImagePullBackOff`: the image tag does not exist. Because `maxUnavailable` is 0, the old Pods keep serving. (Commentary of the practice terminal.)'],
    [/^→ Step 3:/, 'The controllers create or replace Pods and the kubelets start the containers. With `--wait`, Helm now polls until they are ready. (Commentary of the practice terminal.)'],
    [/^→ Step 4: the readiness wait timed out/, 'Helm gave up waiting, so it marked the revision `failed`. The old Pods are still running. Read `helm history`, then `helm rollback` or fix the values and upgrade again. (Commentary of the practice terminal.)'],
    [/^→ Step 4:/, 'The Pods passed their readiness checks, so Helm marks the revision `deployed`. After Helm exits, Kubernetes keeps the app running by itself. (Commentary of the practice terminal.)'],
    [/^→ Preview contains/, 'A preview only renders the templates, like `helm template`; the cluster is not touched. Install is a separate command. (Commentary of the practice terminal.)'],
    [/^→ Release uninstalled/, 'The release\'s Deployment and Service were deleted and its record removed; the namespace stays. Anything that outlives Pods, such as volumes, may remain. (Commentary of the practice terminal.)'],
    [/^… \(\d+ more lines\)$/, 'The practice terminal shortens long output here. Real `helm template` prints every line.'],
    [/^Error: this practice chart accepts/, 'The practice chart only allows these values, so a typo does not wander into a real chart. Not a real Helm message.'],
    [/^→ /, NOTE],

    // ---- Helm 2: Tiller, install, upgrade ----
    [/^\$HELM_HOME has been configured at (\S+?)\.?$/, '`helm2 init` created the client\'s home directory at `$1`: configuration, the chart repositories cache, plugins and starters.'],
    [/^Tiller \(the Helm server-side component\) has been installed/, 'Tiller is Helm 2\'s server half: a Deployment named `tiller-deploy` in `kube-system`. The `helm2` client sends it chart and values; Tiller talks to the Kubernetes API and stores each release in ConfigMaps.'],
    [/^Please note: by default, Tiller is deployed with an insecure/, 'Anyone who can reach Tiller\'s gRPC port (44134) can do whatever Tiller\'s ServiceAccount can, usually cluster-admin. Helm 3 removed Tiller for this reason.'],
    [/^To prevent this, run `helm init` with the --tiller-tls-verify flag/, 'Mutual TLS between client and Tiller is the fix Helm 2 offers: `helm init --tiller-tls-verify` with certificates.'],
    [/^For more information on securing your installation see/, 'A link to the Helm 2 security guide.'],
    [/^Not installing Tiller due to 'client-only' flag having been set$/, '`--client-only` sets up only the local Helm home and skips Tiller. Useful for `helm2 template`, `lint` and `package`, which need no cluster.'],
    [/^Happy Helming!/, 'Helm\'s sign-off. The command succeeded.'],
    [/^Warning: Tiller is already installed in the cluster/, '`helm2 init` found a running Tiller and left it alone.'],
    [/^\(Use --client-only to suppress this message, or --upgrade to upgrade Tiller/, '`--client-only` sets up only the local `$HELM_HOME` and skips Tiller; `--upgrade` replaces Tiller with the version matching your client.'],
    [/^Waiting for deployment "([^"]+)" rollout to finish: (.*)$/, '`kubectl rollout status` is polling the Deployment `$1`: $2'],
    [/^deployment "([^"]+)" successfully rolled out$/, '`kubectl rollout status` found every Pod of `$1` updated and ready.'],
    [/^Client: v?(\S+)$/, 'The `helm2` client\'s version, `$1` (short form: version and git commit).'],
    [/^Server: v?(\S+)$/, 'Tiller\'s version, `$1`. Client and server should match: Helm 2 refuses to work across a large skew.'],
    [/^Client: &version\.Version\{SemVer:"([^"]+)"/, 'The `helm2` client: version $1, with the git commit and tree state it was built from.'],
    [/^Server: &version\.Version\{SemVer:"([^"]+)"/, 'Tiller: version $1. If this line is an error, the client cannot reach Tiller.'],
    [/^Error: could not find tiller$/, 'The client found no Tiller pod in `kube-system` (it looks for the label `app=helm,name=tiller`). Run `helm2 init --service-account tiller`, or check the namespace.'],
    [/^Error: could not find a ready tiller pod$/, 'A Tiller Pod exists but is not Ready yet. Wait for `kubectl -n kube-system rollout status deploy/tiller-deploy`, then retry.'],
    [/^NAME:\s{3}(\S+)$/, 'The release name: `$1`. Helm 2 takes it from `--name`, or invents a random one such as `wobbly-whale`.'],
    [/^LAST DEPLOYED: (.+)$/, 'When this revision was applied: $1.'],
    [/^STATUS: (DEPLOYED|FAILED|DELETED|DELETING|SUPERSEDED|PENDING_\w+|UNKNOWN)$/, 'The release status: `$1`. See the `STATUS` values in `helm2 ls` for what each means.'],
    [/^RESOURCES:$/, 'Header of the list of objects the release created. Each `==>` block below is one kind of object, shown the way `kubectl get` shows it.'],
    [/^==> (\S+)$/, 'The release\'s objects of kind `$1`, with their current state (read from the cluster at that moment).'],
    [/^NOTES:$/, 'What follows is the chart\'s `NOTES.txt`.'],
    [/^Release "([^"]+)" has been upgraded\. Happy Helming!$/, 'The upgrade of `$1` worked: Tiller stored a new revision and applied the difference.'],
    [/^Rollback was a success! Happy Helming!$/, 'Tiller applied an older revision as a new revision. `helm2 history` shows it as "Rollback to N".'],
    [/^release "([^"]+)" uninstalled$/, 'Helm 3/4 removed the release `$1`: its objects are deleted and, without `--keep-history`, its revision records too, so the name is free again.'],
    [/^error: current-context is not set$/, 'The kubeconfig has no current context, so no cluster is selected: the cluster was deleted (`kind delete cluster` removes its context) or never created. Create or select one, then retry.'],
    [/^release "([^"]+)" deleted$/, 'The release `$1` was deleted from the cluster. In Helm 2 the record stays (status DELETED) unless you add `--purge`, which also frees the name for reuse.'],
    [/^Error: a release named (\S+) already exists\.?$/, 'A release with that name already exists (Helm 2 names are cluster-wide, and DELETED releases still count). Pick another `--name`, or use `helm2 upgrade --install`.'],
    [/^Run: helm ls --all (\S+); to check the status of the release$/, 'Helm 2\'s hint: `helm ls --all $1` lists the release, including a DELETED or FAILED one.'],
    [/^Or run: helm del --purge (\S+); to delete it$/, 'Helm 2\'s hint: `helm del --purge $1` removes the old release completely and frees the name.'],
    [/^Error: UPGRADE FAILED: timed out waiting for the condition$/, 'With `--wait`, the new Pods were not ready within `--timeout` seconds, so the revision is marked FAILED. The old Pods may still serve. Look with `kubectl get pods` and `kubectl describe pod`, then `helm2 rollback` or fix and upgrade.'],
    [/^Error: (?:UPGRADE FAILED: )?"([^"]+)" has no deployed releases$/, 'There is no DEPLOYED revision of `$1` to upgrade (it was deleted, or its only revision failed). Use `helm2 install`, or `helm2 upgrade --install`.'],
    [/^Error: release: "([^"]+)" not found$/, 'Tiller has no release named `$1`. Check the name with `helm2 ls --all` (a DELETED or FAILED release is hidden from plain `helm2 ls`).'],
    [/^Error: path "([^"]+)" not found$/, 'There is no chart at `$1`. Check the path, or that the folder holds a `Chart.yaml`.'],
    [/^Error: no requirements\.yaml file exists/, 'Helm 2 keeps a chart\'s dependencies in `requirements.yaml`. This chart has none, so there is nothing to update.'],
    [/^Run 'helm --help' for usage\.$/, 'The second line of an unknown-command error: `helm --help` lists the commands there are.'],
    [/^version\.BuildInfo\{Version:"(v[^"]+)", GitCommit:"(\w+)", GitTreeState:"(\w+)", GoVersion:"([^"]+)"\}$/, '`helm version`: the client is Helm $1, built from git commit `$2` ($3 tree) with Go $4. Helm 3 and 4 have no server part, so this is the whole answer.'],
    [/^Error: unknown command "([^"]+)" for "helm"/, '`helm` has no command called `$1`: a typo, or a command from another Helm version. `helm --help` lists the ones there are.'],
    [/^\[debug\] Created tunnel using local port: '(\d+)'/, 'With `--debug`, the client says it opened a port-forward tunnel to the Tiller pod on local port $1. This is how a Helm 2 client reaches Tiller.'],
    [/^RELEASED: (.+)$/, 'When this revision was made: $1.'],
    [/^CHART: (\S+)$/, 'The chart and version the release was made from: `$1`.'],
    [/^USER-SUPPLIED VALUES:$/, 'Only the values you passed with `--set` or `-f`. `{}` means you passed none.'],
    [/^COMPUTED VALUES:$/, 'The final values after merging the chart\'s `values.yaml` with what you supplied (`--set` beats `-f`, later files beat earlier). These are what the templates saw.'],
    [/^HOOKS:$/, 'Objects marked as hooks (they run at a point in the lifecycle, for example a migration Job or `helm test` Pod). They are not part of the normal manifest.'],
    [/^MANIFEST:$/, 'The Kubernetes objects Helm rendered and applied for this revision. This is the real YAML sent to the API server.'],
    [/^\{\}$/, 'An empty map: no values were supplied, so the chart defaults apply.'],
    [/^==> Linting (\S+)$/, '`helm lint` is checking the chart in `$1` for errors and bad practice.'],
    [/^\[INFO\] (.+)$/, 'A lint suggestion, not an error: $1.'],
    [/^\[(?:WARNING|ERROR)\] (.+)$/, 'A lint finding: $1. WARNINGs are advice; ERRORs make the chart fail to install.'],
    [/^(\d+) chart\(s\) linted, 0 chart\(s\) failed$/, '`helm lint` found nothing that stops the chart from installing.'],
    [/^(\d+) chart\(s\) linted, (\d+) chart\(s\) failed$/, '$1 chart(s) were linted and $2 failed: see the `[ERROR]` lines above.'],
    [/^(\d+) chart\(s\) linted, no failures$/, '`helm lint` found nothing that stops the chart from installing.'],
    [/^RUNNING: (\S+)$/, '`helm2 test` started the test Pod `$1`.'],
    [/^PASSED: (\S+)$/, 'The test Pod `$1` exited 0: the test passed.'],
    [/^FAILED: (\S+)/, 'The test Pod `$1` failed. `kubectl logs $1` shows why.'],
    [/^Hang tight while we grab the latest from your chart repositories/, '`helm2 dependency update` (like `repo update`) refreshes the chart repositories\' indexes first.'],
    [/^Saving (\d+) charts?$/, '`helm dependency update` is saving the $1 dependency chart(s) listed in `requirements.yaml` (Helm 3: `Chart.yaml`) into the chart\'s `charts/` folder.'],
    [/^Downloading (\S+) from repo (\S+)$/, 'Fetching the dependency `$1` from the repository `$2`.'],
    [/^Deleting outdated charts$/, 'Removing old copies of dependencies from `charts/` that no longer match.'],
    [/^\.\.\.Successfully got an update from the "([^"]+)" chart repository$/, 'The repository `$1` answered and its chart index is now up to date.'],
    [/^Update Complete\./, 'All repositories were refreshed.'],
    [/^"([^"]+)" has been added to your repositories$/, 'Repository `$1` is saved in your Helm home, so `$1/chartname` now resolves.'],
    [/^Creating (\S+)$/, '`helm2 create` is writing a starter chart (Chart.yaml, values.yaml, templates/) into the folder `$1`.'],
    [/^Successfully packaged chart and saved it to: (\S+)$/, '`helm2 package` made a versioned `.tgz` of the chart at `$1`. That archive is what a chart repository serves.'],
    [/^(?:The Kubernetes package manager, version 2|Commands:|Flags:|The chart used in the guide is already in)/, 'Help text of the simulated `helm2`: its commands and flags. The real tool prints a longer help.'],
    [/^\s+lint\s+template\s+test\s+dependency update/, 'The rest of the list of commands the simulated `helm2` understands.'],

    // ---- Helm 3 / 4 ----
    [/^NAME: (\S+)$/, 'The release name: `$1`.'],
    [/^STATUS: (\S+)$/, 'The release status: `$1`. See `STATUS` in `helm list` for what each value means.'],
    [/^LAST DEPLOYED: (.+)$/, 'When this revision was applied: $1.'],
    [/^NOTES: (.+)$/, 'The chart\'s `NOTES.txt` text, rendered: $1'],
    [/^TEST SUITE: (.+)$/, 'The result of the last `helm test`: `$1`.'],
    [/^watcher \(kstatus\): (\S+)\s+Current\b/, 'Helm 4\'s `--wait` watches `$1` with kstatus: `Current` means it reached its desired state, so Helm stops waiting for it.'],
    [/^watcher \(kstatus\): (\S+)\s+InProgress, timed out$/, 'Helm 4 stopped watching `$1` because `--timeout` ran out while it was still `InProgress`. The release is marked failed.'],
    [/^watcher \(kstatus\): (\S+)\s+InProgress \((.+)\)$/, 'Helm 4 sees `$1` still converging: $2. `ImagePullBackOff` means the node cannot pull the image: wrong tag, a private registry without credentials, or no network.'],
    [/^watcher \(kstatus\): (\S+)\s+InProgress$/, 'Helm 4\'s `--wait` watches `$1` with kstatus: `InProgress` means it is still rolling out. Helm keeps waiting until `--timeout`.'],
    [/^Flag --atomic has been deprecated, use --rollback-on-failure instead$/, 'Helm 4 renamed `--atomic` to `--rollback-on-failure`. The old name still works for now but prints this warning: update scripts and CI.'],
    [/^Flag --force has been deprecated, use --force-replace instead$/, 'Helm 4 renamed `--force` to `--force-replace`, to say what it does: replace objects instead of patching them. The old name still works for now.'],
    [/^Error: INSTALLATION FAILED: cannot re-use a name that is still in use$/, 'A release with this name already exists in the namespace. Use `helm upgrade` (or `helm upgrade --install`), pick another name, or `helm uninstall` the old one.'],
    [/^Error: INSTALLATION FAILED: must either provide a name or specify --generate-name$/, 'Helm 3 and 4 need a release name: `helm install NAME CHART`, or `--generate-name` to get one.'],
    [/^Error: INSTALLATION FAILED: chart digest mismatch/, 'You pinned the chart by digest (`@sha256:...`) and the registry holds different content under that tag. Helm 4 refuses to install it: nothing was applied. Check you are pulling the chart you reviewed.'],
    [/^Error: INSTALLATION FAILED: (.+)$/, 'The install failed before it finished: $1. Run `helm status` and `helm history` to see what was left behind.'],
    [/^Error: UPGRADE FAILED: release (\S+) failed, and has been rolled back due to rollback-on-failure being set: (.+)$/, 'The upgrade of `$1` failed ($2), and because of `--rollback-on-failure` (Helm 3\'s `--atomic`) Helm automatically rolled back to the previous good revision.'],
    [/^Error: UPGRADE FAILED: context deadline exceeded/, 'The wait for readiness ran out of time (`--timeout`, default 5 minutes), so the revision is `failed`. Usually the new Pods cannot start: check `kubectl get pods` and `kubectl describe pod`. Then roll back or fix and upgrade again.'],
    [/^Error: UPGRADE FAILED: "([^"]+)" has no deployed releases$/, 'Helm has no `deployed` revision of `$1` to upgrade (it was uninstalled, or its install failed). Use `helm install`, or `helm upgrade --install`.'],
    [/^Error: UPGRADE FAILED: (.+)$/, 'The upgrade failed: $1. The release is marked `failed` and the previous Pods may still be running. Read `helm history`.'],
    [/^Error: release: not found$/, 'There is no release with that name in this namespace. Releases are per namespace: pass `-n NAMESPACE`, or look with `helm list -A`.'],
    [/^Error: uninstall: Release not loaded: (\S+): release: not found$/, 'Nothing to uninstall: no release `$1` in this namespace. Check with `helm list -A`.'],
    [/^Error: Helm 4 logs in with the registry's domain name only/, '`helm registry login` takes a host name (`registry.example.com`), not a URL with a scheme or path. Helm 4 is stricter than Helm 3 here.'],
    [/^Login Succeeded$/, 'The registry accepted the credentials and Helm stored them, so `helm pull` and `helm install oci://...` can use them.'],
    [/^Pulled: (\S+)/, 'Helm downloaded the chart `$1` from the OCI registry and checked the digest matches the one you asked for.'],
    [/^v(\d+\.\d+\.\d+)\S*$/, 'The Helm client\'s version: `v$1`. (Real `helm version` prints a longer `version.BuildInfo{...}` line, or this short form with `--short`.)'],
  ],
};
