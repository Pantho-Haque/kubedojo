// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// kubectl 1.36: tables (kubectl get / top / config / auth), one-line results and errors, and explain() for describe, YAML/JSON, logs, exec and explain.
import { PS_TABLES, containerLine, innerCommand, parentKey, partOf } from './docker.js';

// What an event REASON means: the Reason column of `kubectl get events` and the Events table of `kubectl describe`
const REASONS = {
  Scheduled: 'The scheduler picked a node for the pod. Normal.', Pulling: 'The kubelet is pulling the image from the registry.', Pulled: 'The image was pulled (or was already on the node).', Created: 'The container was created.', Started: 'The container started.',
  Killing: 'The kubelet is stopping a container: the pod was deleted or replaced, or a liveness probe failed and it will be restarted.', BackOff: 'The kubelet is waiting between retries, with a growing delay: either `Back-off restarting failed container` (crash loop) or `Back-off pulling image` (image pull keeps failing).',
  Failed: 'A step failed on the node. The message says which, most often a failed image pull (`ErrImagePull`) or a container that could not be created.', FailedScheduling: 'No node can take the pod: not enough CPU or memory, a taint it does not tolerate, or a selector no node matches. The message lists the counts.',
  FailedMount: 'A volume could not be mounted, so the pod is stuck in `ContainerCreating`: check the PVC, ConfigMap or Secret it names.', FailedCreate: 'A controller (ReplicaSet, Job…) tried to create a pod and the API server refused it: quota, admission policy or security settings. The message says why.',
  Unhealthy: 'A probe failed. A failing readiness probe takes the pod out of Service endpoints; a failing liveness probe restarts the container.', ScalingReplicaSet: 'The Deployment controller changed the size of a ReplicaSet: a rollout or a scale.',
  SuccessfulCreate: 'A ReplicaSet created a pod.', SuccessfulDelete: 'A ReplicaSet deleted a pod.', Evicted: 'The kubelet evicted the pod, usually because the node ran low on memory or disk.', NodeNotReady: 'The node stopped reporting as ready.', NodeReady: 'The node became ready.',
  OOMKilling: 'The kernel killed a process for exceeding memory.', FailedGetResourceMetric: 'The autoscaler could not read CPU or memory metrics: is metrics-server running, and do the pods have resource requests?', SuccessfulRescale: 'The autoscaler changed the replica count.',
  Preempted: 'A higher-priority pod took this pod\'s place.', FailedAttachVolume: 'A volume could not be attached to the node.', ProvisioningFailed: 'A volume could not be provisioned for the claim.', Completed: 'The Job finished successfully.', BackoffLimitExceeded: 'The Job failed too many times and gave up.',
};
// what an event MESSAGE says (get events, and the Events table of describe)
const MESSAGES = [
  [/^Failed to pull image/, 'The image could not be pulled: check that the name and tag exist, that the registry is reachable and, for a private registry, that an `imagePullSecret` is set.'],
  [/^Error: ErrImagePull$/, 'The pull failed (see the `Failed to pull image` event for the reason).'],
  [/^Back-off pulling image/, 'The kubelet waits before trying the pull again, longer each time: this is the `ImagePullBackOff` status.'],
  [/^Back-off restarting failed container/, 'The container keeps crashing, so the kubelet waits longer between restarts: `CrashLoopBackOff`. Read the crash with `kubectl logs POD --previous`.'],
  [/^Readiness probe failed/, 'The readiness check failed, so the pod gets no Service traffic until it passes. What follows is what the probe saw (an HTTP status, a refused connection…).'],
  [/^Liveness probe failed/, 'The liveness check failed: after enough failures the kubelet kills and restarts the container.'],
  [/^Startup probe failed/, 'The startup check failed: the app is not up yet; after too many failures the container is restarted.'],
  [/^Successfully assigned (\S+) to (\S+)/, 'The scheduler placed `$1` on the node `$2`.'],
  [/^Scaled (up|down) replica set (\S+) from (\d+) to (\d+)/, 'The Deployment changed its ReplicaSet `$2` from $3 to $4 pods ($1): a rollout or a scale.'],
  [/^Pulling image /, 'The node started downloading the image.'], [/^Successfully pulled image /, 'The image download finished.'], [/^Created container /, 'The runtime created the container.'], [/^Started container /, 'The container\'s process started.'],
  [/^Stopping container /, 'The kubelet is stopping the container (pod deleted or replaced, or a failed liveness probe).'],
  [/^0\/(\d+) nodes are available/, 'The scheduler found no node for the pod: $1 nodes were checked and each failed a rule listed after the colon (not enough CPU/memory, an untolerated taint, a node selector…).'],
  [/^Error creating: pods .* violates PodSecurity/, 'The ReplicaSet\'s pod was rejected by Pod Security: its security settings break the namespace\'s `enforce` level. Fix the pod template\'s `securityContext`.'],
  [/^Error creating: /, 'The ReplicaSet could not create a pod; the rest of the message is the API server\'s reason.'],
  [/^Created pod: /, 'A ReplicaSet created this pod.'],
];
const msgHint = m => { for (const [r, t] of MESSAGES) { const x = r.exec(m); if (x) return t.replace(/\$(\d)/g, (_, n) => x[n] ?? ''); } return null; };
const reasonValues = Object.entries(REASONS).map(([k, v]) => [new RegExp('^' + k + '$'), v]);

const STATUS_VALUES = [
  [/^Running$/, 'At least one container is running or restarting. Check READY: Running with `0/1` means it is up but not ready for traffic.'],
  [/^Pending$/, 'The cluster has accepted the pod but it is not running yet: waiting for a node (see `kubectl describe pod` → Events for `FailedScheduling`) or for its images to download.'],
  [/^ContainerCreating$/, 'Scheduled to a node; the kubelet is pulling the image and setting up volumes and network. If it stays long, `kubectl describe pod` shows why (a slow pull, `FailedMount`…).'],
  [/^PodInitializing$/, 'The init containers finished; the app containers are starting.'],
  [/^Init:(\d+)\/(\d+)$/, 'Init container $1 of $2 has finished. Init containers run one at a time, in order, before the app containers start.'],
  [/^Init:(?:Error|CrashLoopBackOff)$/, 'An init container is failing, so the app containers never start. Read it with `kubectl logs POD -c INITNAME`.'],
  [/^Completed$/, 'All containers exited with code 0 and will not restart: normal for Jobs and pods with `restartPolicy: Never`.'],
  [/^Succeeded$/, 'All containers finished successfully and will not restart.'],
  [/^Error$/, 'A container exited with a non-zero code and is not being restarted. `kubectl logs POD` shows why.'],
  [/^CrashLoopBackOff$/, 'The container starts, exits, and the kubelet keeps restarting it with a growing delay (up to 5 minutes). Read why it exits: `kubectl logs POD --previous`, then `kubectl describe pod POD` (Last State, Exit Code).'],
  [/^(?:ImagePullBackOff|ErrImagePull)$/, 'The kubelet cannot pull the image: a wrong name or tag, a private registry without credentials (`imagePullSecrets`), or no network to the registry. `kubectl describe pod` shows the exact error.'],
  [/^(?:InvalidImageName|ErrImageNeverPull)$/, 'The image name is not valid, or `imagePullPolicy: Never` is set and the image is not on the node.'],
  [/^OOMKilled$/, 'The container used more memory than its limit and the kernel killed it (exit code 137). Raise `resources.limits.memory`, or find the leak.'],
  [/^CreateContainerConfigError$/, 'The container could not be configured, typically because a ConfigMap or Secret it references (or a key in it) does not exist. `kubectl describe pod` names it.'],
  [/^RunContainerError$/, 'The container runtime could not start the container: a bad command or a missing file. `kubectl describe pod` has the message.'],
  [/^Terminating$/, 'The pod is being deleted: containers get `terminationGracePeriodSeconds` (30 s by default) to shut down. If it hangs, a finalizer or a stuck node is usually why.'],
  [/^Evicted$/, 'The kubelet removed the pod because the node ran short of memory, disk or PIDs.'],
  [/^(?:Unknown|NodeLost)$/, 'The node stopped reporting, so its pods\' state is unknown.'],
  [/^Failed$/, 'The pod ended and at least one container failed.'],
  [/^ContainerStatusUnknown$/, 'The kubelet lost track of the container\'s status, often after a node problem.'],
];
const READY_VALUES = [
  [/^([1-9]\d*)\/\1$/, 'All $1 containers are ready: the pod receives Service traffic.'],
  [/^0\/\d+$/, 'No container is ready yet: still starting, crashing, or failing its readiness probe. Look at STATUS, then `kubectl describe pod`. Services send it no traffic.'],
  [/^\d+\/\d+$/, 'Only some containers are ready (ready / total). The pod is not ready until all are: check the one that is not with `kubectl describe pod`.'],
];
const AGE = 'How long ago the object was created: `5s`, `12m`, `3h`, `40d`.';
const NS = 'The namespace the object lives in (shown because of `-A` / `--all-namespaces`).';
const NAME = 'The object\'s name: what you pass to `kubectl describe NAME`, `logs`, `delete`… Pods made by a Deployment are named `DEPLOYMENT-HASH-RANDOM`.';

// most specific first: a DaemonSet header contains every Deployment column, a Secret every ConfigMap column
const TABLES = [
    { head: ['NAME', 'READY', 'STATUS', 'RESTARTS'], title: 'A pod', cols: {
      NAMESPACE: NS, NAME, READY: { what: 'Containers ready / containers in the pod. A pod receives Service traffic only when all are ready.', values: READY_VALUES },
      STATUS: { what: 'The pod\'s state: its phase, or the reason a container is stuck.', values: STATUS_VALUES },
      RESTARTS: { what: 'How many times the kubelet restarted this pod\'s containers. A number that keeps growing means a crash loop. (Newer kubectl adds `(5m ago)`: when the last restart was.)', values: [[/^0$/, 'Never restarted.'], [/^[1-9]/, 'Restarted: read `kubectl logs POD --previous` for the run that died.']] },
      AGE, IP: 'The pod\'s own IP address, valid inside the cluster only. It changes when the pod is replaced: use a Service instead.', NODE: 'The node the pod is scheduled on.',
      'NOMINATED NODE': 'Only set when the scheduler plans to preempt other pods to place this one. Normally `<none>`.', 'READINESS GATES': 'Extra conditions that must be true before the pod counts as ready. Normally `<none>`.', LABELS: 'The pod\'s labels (`--show-labels`): what Services and Deployments select it by.',
      APP: 'The value of the label you asked for with `-L` (here `app`); `<none>` if the pod has no such label.' } },
    { head: ['NAME', 'READY', 'STATUS'], title: 'A pod', cols: { NAME, READY: { what: 'Containers ready / total.', values: READY_VALUES }, STATUS: { what: 'The pod\'s state.', values: STATUS_VALUES }, IMAGE: 'The container image the pod runs. (Plain `kubectl get pods` has no IMAGE column; this practice cluster adds it so you can see which version runs.)' } },
    { head: ['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE'], title: 'A Deployment', cols: {
      NAMESPACE: NS, NAME, READY: { what: 'Pods ready / pods wanted (`spec.replicas`).', values: [[/^(\d+)\/\1$/, 'Every wanted pod is ready.'], [/^0\/\d+$/, 'No pod is ready yet: look at `kubectl get pods` and `kubectl describe pod`.'], [/^\d+\/\d+$/, 'Fewer ready pods than wanted: a rollout in progress, or some pods fail to start.']] },
      'UP-TO-DATE': 'Pods already running the newest pod template. During a rolling update it climbs to the replica count; below it means the rollout is not finished.', AVAILABLE: 'Pods that are ready (and have been for `minReadySeconds`): the ones really serving users.', AGE,
      CONTAINERS: 'The container names in the pod template.', IMAGES: 'The images those containers use. Changing one starts a rollout.', SELECTOR: 'The label selector the Deployment uses to find its pods.' } },
    { head: ['NAME', 'DESIRED', 'CURRENT', 'READY', 'UP-TO-DATE', 'AVAILABLE'], title: 'A DaemonSet', cols: {
      NAME, DESIRED: 'How many nodes should run a pod of this DaemonSet: one per matching node.', CURRENT: 'Nodes that run one.', READY: 'Of those, how many pods are ready.', 'UP-TO-DATE': 'Pods running the newest template.', AVAILABLE: 'Pods ready and serving.',
      'NODE SELECTOR': 'Only nodes with these labels run the pod.', AGE } },
    { head: ['NAME', 'DESIRED', 'CURRENT', 'READY'], title: 'A ReplicaSet', cols: {
      NAME: 'The ReplicaSet\'s name: `DEPLOYMENT-HASH`, the hash of its pod template. Each rollout makes a new one.', DESIRED: 'How many pods it should run.', CURRENT: 'How many pods it has created.', READY: 'How many of those are ready.', AGE } },
    { head: ['NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)'], title: 'A Service', cols: {
      NAMESPACE: NS, NAME: 'The Service name: also its DNS name inside the cluster (`NAME.NAMESPACE.svc`).',
      TYPE: { what: 'How the Service is exposed.', values: [[/^ClusterIP$/, 'Reachable only from inside the cluster (the default).'], [/^NodePort$/, 'Also opened on a high port on every node: `NODE-IP:PORT`.'], [/^LoadBalancer$/, 'A cloud load balancer in front of it; EXTERNAL-IP is its address (`<pending>` until the cloud assigns it).'], [/^ExternalName$/, 'Only a DNS alias to another name.']] },
      'CLUSTER-IP': { what: 'The Service\'s stable virtual IP, valid inside the cluster only.', values: [[/^None$/, 'A headless Service: no virtual IP, DNS returns the pod IPs directly.']] },
      'EXTERNAL-IP': { what: 'The address outside clients use (LoadBalancer Services).', values: [[/^<none>$/, 'No external address: only cluster-internal.'], [/^<pending>$/, 'The cloud has not assigned one yet.']] },
      'PORT(S)': { what: 'The ports the Service listens on.', values: [[/^\d+:\d+\/\w+/, '`PORT:NODEPORT/proto`: the Service port, and the port opened on every node.'], [/^\d+\/\w+/, '`PORT/proto`: the Service listens here and forwards to the pods\' `targetPort`.']] },
      AGE, SELECTOR: 'The pod labels the Service sends traffic to.' } },
    { head: ['NAME', 'STATUS', 'ROLES', 'VERSION'], title: 'A node', cols: {
      NAME: 'The node\'s name.', STATUS: { what: 'Node health.', values: [[/^Ready$/, 'The kubelet is healthy and the node accepts pods.'], [/^NotReady/, 'The node stopped reporting or is unhealthy: its pods will be replaced after a delay. Check `kubectl describe node` → Conditions.'], [/SchedulingDisabled/, 'Cordoned (or draining): no new pods are placed here. `kubectl uncordon NODE` reverses it.']] },
      ROLES: { what: 'The node\'s role, from `node-role.kubernetes.io/…` labels.', values: [[/^<none>$/, 'A plain worker node: workers carry no role label.'], [/control-plane/, 'Runs the control plane (API server, scheduler, etcd…).']] },
      AGE, VERSION: 'The kubelet\'s Kubernetes version on that node.', 'INTERNAL-IP': 'The node\'s address inside its network.', 'EXTERNAL-IP': 'The node\'s public address, if it has one.', 'OS-IMAGE': 'The node\'s operating system.', 'KERNEL-VERSION': 'The node\'s Linux kernel.', 'CONTAINER-RUNTIME': 'The runtime that runs containers (containerd, CRI-O…) and its version.', LABELS: 'The node\'s labels.' } },
    { head: ['NAME', 'STATUS', 'VOLUME', 'CAPACITY'], title: 'A PersistentVolumeClaim', cols: { NAME, STATUS: '`Bound` once a volume is attached to the claim; `Pending` while it waits.', VOLUME: 'The PersistentVolume bound to it.', CAPACITY: 'Its size.', 'ACCESS MODES': '`RWO` one node read-write, `ROX` many read-only, `RWX` many read-write.', STORAGECLASS: 'The StorageClass that provisioned it.', AGE } },
    { head: ['NAME', 'STATUS', 'AGE'], title: 'A namespace', cols: { NAME: 'The namespace\'s name.', STATUS: { what: 'The namespace\'s state.', values: [[/^Active$/, 'In use.'], [/^Terminating$/, 'Being deleted: everything inside is removed first.']] }, AGE, LABELS: 'The namespace\'s labels, for example `kubernetes.io/metadata.name`, or `pod-security.kubernetes.io/enforce`.' } },
    { head: ['LAST SEEN', 'TYPE', 'REASON', 'OBJECT', 'MESSAGE'], title: 'An event', cols: {
      'LAST SEEN': 'How long ago this event last happened.', TYPE: { what: 'Severity.', values: [[/^Normal$/, 'Routine.'], [/^Warning$/, 'Something went wrong: read the message.']] }, REASON: { what: 'A short code for what happened.', values: reasonValues },
      OBJECT: 'The object it is about, as `kind/name`.', MESSAGE: { what: 'The details in words. For a Warning it usually names the cause.', values: MESSAGES } } },
    { head: ['NAME', 'REFERENCE', 'TARGETS', 'MINPODS', 'MAXPODS', 'REPLICAS'], title: 'A HorizontalPodAutoscaler', cols: {
      NAME, REFERENCE: 'The workload it scales.', TARGETS: { what: 'Current usage / target, e.g. `150%/70%`.', values: [[/^<unknown>/, 'The autoscaler cannot read the metric: metrics-server is missing, or the pods have no CPU request to measure against.'], [/^(\d+)%\/(\d+)%$/, 'Usage is $1% against a target of $2% of the requested CPU. Above the target it adds pods.']] },
      MINPODS: 'The floor: never fewer pods than this.', MAXPODS: 'The ceiling.', REPLICAS: 'How many pods the target has right now.', AGE } },
    { head: ['NAME', 'CLASS', 'HOSTS', 'ADDRESS', 'PORTS'], title: 'An Ingress', cols: { NAME, CLASS: 'The IngressClass: which controller handles it.', HOSTS: 'The host names it routes.', ADDRESS: 'Where the controller listens; empty until one is running.', PORTS: '`80` is HTTP, `443` is TLS.', AGE } },
    { head: ['NAME', 'ADDRESSTYPE', 'PORTS', 'ENDPOINTS'], title: 'An EndpointSlice', cols: { NAME: 'The slice\'s name: the Service name plus a random suffix (one Service can have several slices).', ADDRESSTYPE: '`IPv4`, `IPv6` or `FQDN`: the kind of addresses in this slice.', PORTS: 'The target ports the endpoints listen on.', ENDPOINTS: { what: 'The addresses of the pods behind the Service (ready or not; each endpoint has its own conditions).', values: [[/^<unset>$/, 'No endpoints: no pod matches the Service selector.'], [/more\.\.\.$/, 'The list is cut after 3 entries.']] }, AGE } },
    { head: ['NAME', 'PROVISIONER', 'RECLAIMPOLICY', 'VOLUMEBINDINGMODE'], title: 'A StorageClass', cols: { NAME: { what: 'The class\'s name: what a PVC puts in `storageClassName`.', values: [[/\(default\)$/, 'The default class: a PVC without `storageClassName` gets this one.']] }, PROVISIONER: 'The CSI driver or plugin that creates the disks.', RECLAIMPOLICY: '`Delete` removes the disk when the PVC is deleted; `Retain` keeps it.', VOLUMEBINDINGMODE: { what: 'When a PVC gets its volume.', values: [[/^WaitForFirstConsumer$/, 'Only when a pod using the PVC is scheduled, so the disk is made in that pod\'s zone. Until then the PVC is `Pending`.'], [/^Immediate$/, 'As soon as the PVC is created.']] }, ALLOWVOLUMEEXPANSION: '`true`: you can grow a PVC by editing its size.', AGE } },
    { head: ['NAME', 'ENDPOINTS', 'AGE'], title: 'An Endpoints object', cols: { NAME: 'The same name as its Service.', ENDPOINTS: { what: 'The `IP:port` pairs of the ready pods behind the Service.', values: [[/^<none>/, 'No ready pod matches the Service selector: check the selector and the pods\' READY.'], [/more\.\.\.$/, 'The list is cut after 3 entries.']] }, AGE } },
    { head: ['NAME', 'DATA', 'AGE'], title: 'A ConfigMap', cols: { NAME, DATA: 'How many keys it holds.', AGE } },
    { head: ['NAME', 'TYPE', 'DATA', 'AGE'], title: 'A Secret', cols: { NAME, TYPE: { what: 'The kind of secret.', values: [[/^Opaque$/, 'Arbitrary key/value data.'], [/dockerconfigjson/, 'Registry credentials (`imagePullSecrets`).'], [/tls/, 'A TLS certificate and key.'], [/service-account-token/, 'A ServiceAccount token.']] }, DATA: 'How many keys it holds.', AGE } },
    { head: ['NAME', 'SECRETS', 'AGE'], title: 'A ServiceAccount', cols: { NAME: 'The identity pods can run as.', SECRETS: 'Secrets linked to it (legacy token secrets: usually 0 now).', AGE } },
    { head: ['NAME', 'CREATED AT'], title: 'A Role or ClusterRole', cols: { NAME: 'The role: a set of permissions (verbs on resources). A binding gives it to someone.', 'CREATED AT': 'When it was created.' } },
    { head: ['NAME', 'ROLE', 'AGE'], title: 'A RoleBinding', cols: { NAME, ROLE: 'The Role or ClusterRole it grants.', AGE, USERS: 'The users it grants the role to.', GROUPS: 'The groups.', SERVICEACCOUNTS: 'The service accounts.' } },
    { head: ['NAME', 'HOLDER', 'AGE'], title: 'A Lease', cols: { NAME: 'For node leases: the node\'s name.', HOLDER: 'Who holds it: the node\'s kubelet renews it as a heartbeat.', AGE } },
    { head: ['NAME', 'AGE', 'SIGNERNAME', 'REQUESTOR', 'REQUESTEDDURATION', 'CONDITION'], title: 'A CertificateSigningRequest', cols: { NAME, AGE, SIGNERNAME: 'Which signer should issue it: `kubernetes.io/kube-apiserver-client` makes client certificates for the API.', REQUESTOR: 'Who asked.', REQUESTEDDURATION: 'How long the certificate should live.', CONDITION: { what: 'Where the request stands.', values: [[/^Pending$/, 'Waiting for an admin: `kubectl certificate approve NAME`.'], [/^Approved,Issued$/, 'Approved, and the certificate was issued.'], [/^Approved$/, 'Approved; the signer has not issued it yet.'], [/^Denied/, 'Rejected.']] } } },
    { head: ['NAME', 'VALIDATIONS', 'PARAMKIND', 'AGE'], title: 'A ValidatingAdmissionPolicy', cols: { NAME, VALIDATIONS: 'How many rules it checks.', PARAMKIND: 'The kind of parameter object, if it uses one (`<unset>`: none).', AGE } },
    { head: ['NAME', 'POLICYNAME', 'PARAMREF', 'AGE'], title: 'A ValidatingAdmissionPolicyBinding', cols: { NAME, POLICYNAME: 'The policy it switches on. A policy does nothing until a binding exists.', PARAMREF: 'The parameter object it passes in (`<unset>`: none).', AGE } },
    { head: ['NAME', 'POD-SELECTOR', 'AGE'], title: 'A NetworkPolicy', cols: { NAME, 'POD-SELECTOR': 'The pods it applies to.', AGE } },
    { head: ['NAME', 'CPU(cores)', 'CPU(%)', 'MEMORY(bytes)', 'MEMORY(%)'], title: 'A node\'s usage', cols: { NAME: 'The node.', 'CPU(cores)': 'CPU in use, in millicores (`120m` = 0.12 core).', 'CPU(%)': 'Share of the node\'s CPU.', 'MEMORY(bytes)': 'Memory in use.', 'MEMORY(%)': 'Share of the node\'s memory.' } },
    { head: ['NAME', 'CPU(cores)', 'MEMORY(bytes)'], title: 'A pod\'s usage', cols: { NAMESPACE: NS, NAME: 'The pod.', 'CPU(cores)': 'CPU it uses now, in millicores (`5m` = 0.005 core). Needs metrics-server.', 'MEMORY(bytes)': 'Memory it uses now (`Mi` = mebibytes).' } },
    { head: ['REVISION', 'CHANGE-CAUSE'], title: 'A Deployment revision', cols: { REVISION: 'The revision number: each change to the pod template makes a new one. `kubectl rollout undo --to-revision=N` returns to it.', 'CHANGE-CAUSE': 'Why it changed: the `kubernetes.io/change-cause` annotation, `<none>` unless you set it.' } },
    { head: ['CURRENT', 'NAME', 'CLUSTER', 'AUTHINFO', 'NAMESPACE'], title: 'A context', cols: { CURRENT: '`*` marks the context kubectl uses now.', NAME: 'The context\'s name: what you give `kubectl config use-context`.', CLUSTER: 'Which cluster it talks to.', AUTHINFO: 'Which credentials it uses.', NAMESPACE: 'The default namespace (empty means `default`).' } },
    { head: ['NAME', 'SHORTNAMES', 'APIVERSION', 'NAMESPACED', 'KIND'], title: 'A resource type', cols: { NAME: 'The plural name you give `kubectl get`.', SHORTNAMES: 'Abbreviations that work too, e.g. `po` for pods.', APIVERSION: 'The API group and version.', NAMESPACED: '`true` if objects belong to a namespace, `false` if cluster-wide.', KIND: 'The `kind:` you write in YAML.' } },
    { head: ['ATTRIBUTE', 'VALUE'], title: 'Who the API server thinks you are', cols: { ATTRIBUTE: 'A property of your identity.', VALUE: 'Its value: `Username`, your `Groups`, and extra credential details.' } },
    { head: ['Resources', 'Non-Resource URLs', 'Resource Names', 'Verbs'], title: 'A permission rule', cols: { Resources: 'The resource types the rule covers.', 'Non-Resource URLs': 'Plain URLs the rule covers, like `/healthz`. `[]` means none.', 'Resource Names': 'Only these named objects. `[]` means all of them.', Verbs: 'What may be done: `get`, `list`, `watch`, `create`, `update`, `patch`, `delete`.' } },
    ...PS_TABLES.map(t => ({ ...t, cmd: /kubectl exec\b/ })),
].sort((a, b) => b.head.length - a.head.length);

const LINES = [
  [/^See 'kubectl ([\w -]+) --help' for usage\.$/, 'The second line of a usage error: `kubectl $1 --help` lists every flag the command accepts.'],
    // results of a command that changed something
    [/^((?:deployment|replicaset|statefulset|daemonset)\.apps|pod|job\.batch|cronjob\.batch)\/(\S+) created$/, 'Kubernetes accepted and stored the new `$1` named `$2`. Created is not the same as running: pods still have to be scheduled, pulled and started (`kubectl get pods`).'],
    [/^(\S+)\/(\S+) created$/, 'Kubernetes accepted and stored the new `$1` named `$2`. See it with `kubectl get` or `kubectl describe`.'],
    [/^(\S+)\/(\S+) created \((?:server )?dry run\)$/, 'A dry run: kubectl checked that `$1/$2` would be accepted, and created nothing.'],
    [/^(\S+)\/(\S+) configured$/, '`apply` found `$1/$2` already existing but different from your file, and updated it.'],
    [/^(\S+)\/(\S+) unchanged$/, '`apply` found `$1/$2` already identical to your file: nothing to do.'],
    [/^(\S+)\/(\S+) replaced$/, '`kubectl replace` swapped `$1/$2` for the version in your file.'],
    [/^(\S+)\/(\S+) patched$/, '`kubectl patch` changed `$1/$2` with the fragment you gave.'],
    [/^(\S+)\/(\S+) scaled$/, 'The replica count of `$1/$2` was changed. Its controller creates or deletes pods to match: watch with `kubectl get pods -w`.'],
    [/^(\S+)\/(\S+) exposed$/, '`kubectl expose` created the Service `$2` for `$1`. It sends traffic to the pods that match the selector (`kubectl get svc`).'],
    [/^(\S+)\/(\S+) autoscaled$/, 'A HorizontalPodAutoscaler now scales `$2` between your minimum and maximum, based on CPU. It needs metrics-server and CPU requests on the pods.'],
    [/^(\S+)\/(\S+) restarted$/, '`rollout restart` changed the pod template (an annotation) so the Deployment replaces its pods one by one with new ones: a rolling restart.'],
    [/^(\S+)\/(\S+) rolled back$/, '`rollout undo` put the previous pod template back: the Deployment now rolls to the older version.'],
    [/^(\S+)\/(\S+) paused$/, 'The rollout of `$2` is paused: template changes are held until you `kubectl rollout resume`.'],
    [/^(\S+)\/(\S+) resumed$/, 'The rollout of `$2` continues: the changes made while it was paused are applied.'],
    [/^(\S+)\/(\S+) image updated$/, '`kubectl set image` changed the container image in the pod template of `$2`. That starts a rolling update: watch with `kubectl rollout status`.'],
    [/^(\S+)\/(\S+) resource requirements updated$/, '`kubectl set resources` changed the CPU/memory requests or limits in the pod template of `$2`, which starts a rollout.'],
    [/^(\S+)\/(\S+) labeled$/, 'The labels of `$1/$2` were changed. Labels are how Services, Deployments and policies pick objects.'],
    [/^(\S+)\/(\S+) annotated$/, 'The annotations of `$1/$2` were changed. Annotations are free-form notes for tools and people, never used for selection.'],
    [/^(\S+)\/(\S+) cordoned$/, 'The node is marked unschedulable: no new pods are placed on it. Its running pods stay. `kubectl uncordon` reverses it.'],
    [/^(\S+)\/(\S+) uncordoned$/, 'The node accepts new pods again.'],
    [/^(\S+)\/(\S+) drained$/, 'Every evictable pod was moved off the node, so it can be maintained. It stays cordoned until you `kubectl uncordon` it.'],
    [/^(\S+)\/(\S+) tainted$/, 'The node got a taint: pods stay away unless they tolerate it.'],
    [/^(\S+)\/(\S+) untainted$/, 'The taint was removed from the node.'],
    [/^(\S+)\/(\S+) evicted$/, 'The pod was evicted (deleted politely, respecting PodDisruptionBudgets) so it can start elsewhere.'],
    [/^evicting pod (\S+)$/, '`drain` is asking the API server to evict the pod `$1`.'],
    [/^evicting (\d+) pod\(s\)$/, '`drain` found $1 pod(s) to move off the node.'],
    [/^(\S+)\/(\S+) approved$/, 'The certificate request was approved: the signer can now issue the certificate.'],
    [/^(\S+)\/(\S+) condition met$/, '`kubectl wait` saw the condition become true, so it returns now (exit code 0).'],
    [/^(\S+) "(\S+)" deleted$/, 'The `$1` `$2` was deleted. If a Deployment owns it, a new one is created to replace it.'],
    [/^(\S+) "(\S+)" deleted \((?:server )?dry run\)$/, 'A dry run: `$2` would be deleted. Nothing was removed.'],
    // errors from the API server
    [/^Error from server \(NotFound\): namespaces "(.+)" not found$/, 'The namespace `$1` does not exist. Create it with `kubectl create namespace $1`.'],
    [/^Error from server \(NotFound\): error when (creating|applying) "(.+?)": namespaces "(.+?)" not found$/, 'Creating from `$2` failed: its namespace `$3` does not exist yet. Create the namespace first.'],
    [/^Error from server \(NotFound\): (.+?) "(.+)" not found$/, 'The API server has no `$1` named `$2` in this namespace. Check the name (`kubectl get`), the namespace (`-n`) and the current context.'],
    [/^Error from server \(AlreadyExists\): (.+?) "(.+)" already exists$/, 'A `$1` named `$2` already exists. Pick another name, or use `kubectl apply` to update it.'],
    [/^Error from server \(Forbidden\): .*violates PodSecurity "(\w+):latest": (.*)$/, 'The namespace enforces the Pod Security Standard `$1`, and this pod breaks it: $2. Fix the pod\'s `securityContext`, or relax the namespace\'s `pod-security.kubernetes.io/enforce` label.'],
    [/^Error from server \(Forbidden\): (.+) is forbidden: User "(.+?)" cannot (\S+) resource "(\S+)"/, 'RBAC says no: `$2` is not allowed to `$3` `$4`. Ask for a Role and RoleBinding, and test with `kubectl auth can-i $3 $4 --as=$2`.'],
    [/^Error from server \(Forbidden\): /, 'The API server refused the request (403): your user may not do this, or an admission rule blocked it. The text after "forbidden" says who tried what.'],
    [/^Error from server \(BadRequest\): container "(.+?)" in pod "(.+?)" is waiting to start: (\w+)$/, 'The container `$1` of pod `$2` has not started (`$3`), so there are no logs yet. Wait, or `kubectl describe pod $2`.'],
    [/^Error from server \(BadRequest\): /, 'The API server rejected the request as malformed: the text after the colon says which part.'],
    [/^Error from server \(Invalid\): /, 'The API server rejected the object as invalid: a field has a wrong value or a missing required field. The message names the field.'],
    [/^Error from server \((\w+)\): /, 'The API server answered with an error (`$1`); the text after the colon says what went wrong.'],
    [/^The (\w+) "(.+?)" is invalid: /, 'The API server refused `$2`: a value is invalid or an admission rule rejected it (`denied request` names the policy). Read the rest of the message.'],
    [/^The (\w+) "(.+?)" is invalid: : ValidatingAdmissionPolicy/, 'A ValidatingAdmissionPolicy rejected `$2`.'],
    [/^Warning: Validation failed for ValidatingAdmissionPolicy '(.+?)' with binding '(.+?)': (.*)$/, 'The policy `$1` (via binding `$2`) flagged this request: $3. This binding only warns, so the object was still created.'],
    [/^Warning: ignoring DaemonSet-managed Pods: (.+)$/, 'DaemonSet pods ($1) are not evicted by `drain`: the DaemonSet would just recreate them on the same node. `--ignore-daemonsets` told kubectl to carry on.'],
    [/^Warning: resource '(.+?)' is not namespace scoped$/, '`$1` are cluster-wide, so `-n` has no effect on them.'],
    [/^error: cannot delete (?:DaemonSet-managed Pods|Pods declare no controller)/, '`drain` stopped: a pod could not be evicted safely. DaemonSet pods need `--ignore-daemonsets`; pods with no controller (nobody would recreate them) need `--force`.'],
    [/^\{(?:APIGroups|NonResourceURLs):.*\}$/, 'One permission the new binding would grant but you do not hold yourself. Kubernetes blocks this "privilege escalation": you cannot hand out more than you have.'],
    [/^error: the path "(.+)" does not exist$/, '`-f` points at `$1`, which is not a file or folder here. Check the spelling and your current directory (`pwd`, `ls`).'],
    [/^error: the server doesn't have a resource type "(.+)"$/, 'The cluster has no resource type called `$1`: a typo, or a CRD that is not installed. `kubectl api-resources` lists what exists.'],
    [/^the server doesn't have a resource type "(.+)"$/, 'The cluster has no resource type called `$1`: a typo, or a CRD that is not installed. `kubectl api-resources` lists what exists.'],
    [/^error: current-context is not set$/, 'kubectl has no cluster to talk to: no context is selected (a cluster was deleted or none was ever made). List them with `kubectl config get-contexts`, pick one with `kubectl config use-context NAME`.'],
    [/^error: no context exists with the name: "(.+)"$/, 'There is no context named `$1` in your kubeconfig. `kubectl config get-contexts` lists the real ones.'],
    [/^error: cannot delete context (.+?), not in /, 'kubectl cannot remove `$1` because it is not in the kubeconfig file it reads.'],
    [/^error: no objects passed to apply$/, 'The file you gave `-f` has no Kubernetes object in it: it is empty, or only comments.'],
    [/^error: unknown command "(\S+)" for "kubectl"/, 'kubectl has no subcommand `$1` (a typo, or the practice cluster does not simulate it). `kubectl --help` lists the real ones.'],
    [/^error: unable to find container named "(.+)"$/, 'The pod template has no container named `$1`. In `kubectl set image deploy/NAME CONTAINER=IMAGE`, CONTAINER must be the container\'s name; `kubectl describe deploy NAME` shows it.'],
    [/^error: unable to read URL "(.+?)", server reported (.+?), status code/, 'kubectl could not download `$1`: the server answered "$2". Check the URL.'],
    [/^error: label requires a resource and at least one key=value/, '`kubectl label` needs a resource type and name (or a selector) and `key=value` pairs, in the right form: `kubectl label TYPE NAME key=value`.'],
    [/^error: Invalid image name "(.+)"/, 'Kubernetes cannot parse the image reference `$1`. A digest looks like `name@sha256:` plus 64 hex characters.'],
    [/^error: failed to create (\w+): /, 'The create failed: the text after the colon is the API server\'s reason (an existing name, a missing permission, an invalid value…).'],
    [/^error: failed to create token: /, 'The TokenRequest was refused: the message says why (a ServiceAccount that does not exist, a duration under the 10-minute minimum…).'],
    [/^error: Invalid dry-run value/, '`--dry-run` takes `none`, `client` or `server`.'],
    [/^error: /, 'kubectl itself stopped with this error (not the API server): the rest of the line says what it could not do.'],
    [/^Unable to connect to the server: /, 'kubectl cannot reach the cluster\'s API server: it is not running, the address is wrong, or you are offline. `kubectl config view` shows the server address.'],
    [/^The connection to the server (\S+) was refused/, 'Nothing answers at `$1`: the cluster is stopped or you point at the wrong one. Check `kubectl config current-context`.'],
    [/^No resources found in (.+) namespace\.$/, 'Nothing of that type in the namespace `$1`. Check `-n` (or `-A` for all), and the spelling.'],
    [/^No resources found\.?$/, 'Nothing of that type exists in the cluster (or you may not list them).'],
    [/^command terminated with exit code (\d+)$/, 'The command you ran in the container ended with exit code $1 (0 = success), and `kubectl exec` passes that code on.'],
    [/^If you don't see a command prompt, try pressing enter\.$/, 'A message from `kubectl run` / `attach` for an interactive session: the shell prompt may not show until you press Enter.'],
    [/^Defaulting debug container name to (\S+)\.$/, '`kubectl debug` added an ephemeral container named `$1` to the pod, to debug it without restarting it.'],
    [/^Defaulted container "(.+?)" out of: (.+)$/, 'The pod has several containers (`$2`) and you did not choose one, so kubectl used `$1`. Pick with `-c NAME`.'],
    [/^Forwarding from (\S+) -> (\d+)$/, '`port-forward` is listening on `$1` on your machine and sends the traffic to port $2 of the pod or service. It keeps running: Ctrl-C stops it.'],
    [/^Handling connection for (\d+)$/, 'Someone connected to local port $1; `port-forward` relayed the connection.'],
    // contexts and cluster
    [/^Switched to context "(.+)"\.$/, 'From now on `kubectl` talks to the cluster of the context `$1`.'],
    [/^Context "(.+)" modified\.$/, 'The kubeconfig context `$1` was changed (here, usually its default namespace).'],
    [/^Context "(.+)" created\.$/, 'A new context `$1` (cluster + user + namespace) was added to your kubeconfig.'],
    [/^User "(.+)" set\.$/, 'The credentials `$1` were stored in your kubeconfig.'],
    [/^Kubernetes control plane is running at (\S+)$/, 'The API server is reachable at `$1`: this is the address kubectl talks to.'],
    [/^(\S+) is running at (\S+)$/, 'The cluster service `$1` is running, reachable through the API server proxy at `$2`.'],
    [/^To further debug and diagnose cluster problems, use 'kubectl cluster-info dump'\.$/, '`kubectl cluster-info dump` prints the full state of the cluster, for bug reports.'],
    [/^Every (\d+(?:\.\d+)?)s: (.+?)\s{2,}\d\d:\d\d:\d\d$/, '`watch` re-runs `$2` every $1 seconds and redraws the screen; the time on the right is the last run. Ctrl-C stops it.'],
    [/^Client Version: (v[\d.]+)$/, 'The version of the kubectl program on your machine: $1. It should be within one minor version of the server.'],
    [/^Kustomize Version: (v[\d.]+)$/, 'The Kustomize version built into kubectl (`kubectl apply -k`).'],
    [/^Server Version: (v[\d.]+\S*)$/, 'The Kubernetes version of the cluster\'s API server: $1.'],
    [/^deployment "(.+)" successfully rolled out$/, 'The rollout finished: all new pods of `$1` are ready and the old ones are gone.'],
    [/^Waiting for deployment "(.+)" rollout to finish: (\d+) out of (\d+) new replicas have been updated\.\.\.$/, '`rollout status` is following the update of `$1`: $2 of $3 pods now run the new version.'],
    [/^Waiting for deployment "(.+)" rollout to finish: (\d+) old replicas are pending termination\.\.\.$/, 'All new pods of `$1` exist; $2 old pod(s) are still shutting down.'],
    [/^Waiting for deployment "(.+)" rollout to finish: (\d+) (?:of|out of) (\d+) updated replicas are available\.\.\.$/, 'The new pods of `$1` are created but only $2 of $3 are ready. If it never completes, a probe or the image is failing: `kubectl describe pod`.'],
    [/^Waiting for deployment "(.+)" rollout to finish: /, '`rollout status` is waiting for the update of `$1` to finish; it prints this line again each time progress changes.'],
    [/^deployment\.apps\/\S+$/, 'The Deployment whose revisions are listed below.'],
    [/^This practice cluster models one hand-made change/, 'A limit of this practice cluster, not of Kubernetes: it only simulates scaling to 5 replicas by hand, to show Argo CD undoing it.'],
    [/^→ The cluster now runs (\d+) pods, but git still says (\d+)\. Argo CD shows OutOfSync\.$/, 'A note from the practice lab: you scaled by hand, so the cluster ($1 pods) no longer matches what git declares ($2). GitOps calls that drift; Argo CD reports OutOfSync and can sync it back.'],
    [/^Editing (\S+) …/, 'The practice terminal\'s own editor flow: it opens a copy of the object as a file so you can change it, as `kubectl edit` does with your `$EDITOR`.'],
    [/^Edit cancelled, no changes made\.$/, '`kubectl edit` closed without any change, so nothing was sent to the cluster.'],
];

export default {
  id: 'kubectl',
  cmd: /^kgp\b|\bkubectl\b/, // also the playground's alias kgp, `watch kubectl …`, and lines like `for ns in …; do kubectl …`
  tables: TABLES,
  lines: LINES,
  explain(ctx, h) {
    const out = ctx.out, i = ctx.i, t = out[i].text, c = ctx.cmd; let m;
    const own = LINES.some(([r]) => r.test(t)); // kubectl's own messages are explained by the rules, never taken for a container's output
    if ((m = /^playground: (\S+): No such file or directory$/.exec(t)) && c.includes('<' + m[1] + '>')) return { title: 'A placeholder, typed literally', body: `\`<${m[1]}>\` in the lesson stands for a real name (here: of a pod, a node…). The shell read \`<\` as "take input from a file" and could not find a file called \`${m[1]}\`. Replace the whole \`<${m[1]}>\` with the real name, from \`kubectl get\`.` };
    if (/\bkubectl explain\b/.test(c)) return explainLine(t);
    if (/\bconfig current-context\b/.test(c)) return { title: 'The current context', body: `\`${t}\` is the context kubectl uses right now: every command goes to its cluster, as its user, in its namespace. Check it before changing anything.` };
    if (/\bauth can-i\b/.test(c) && /^(?:yes|no)$/.test(t)) return { title: 'The answer', body: t === 'yes' ? 'Yes: the API server\'s RBAC rules allow that action (checked for you, or for `--as` the user you named).' : 'No: no Role or ClusterRole bound to that user or ServiceAccount allows it. Grant it with a Role and a RoleBinding, then ask again.' };
    if (/\bcreate token\b/.test(c) && /^eyJ[\w-]+\.?/.test(t)) return { title: 'A ServiceAccount token', body: 'A signed JWT (three base64 parts joined by dots: header, claims, signature). Use it as a bearer token. It expires: `--duration` sets how long (10 minutes at least).' };
    if (/\s-o\s*name\b/.test(c) && /^[\w.-]+\/[\w.-]+$/.test(t)) return { title: 'An object name', body: '`-o name` prints just `type/name` for each match: handy for scripts and for `xargs kubectl delete`.' };
    if (/custom-columns=/.test(c)) return customColumns(c, out, i);
    if (/\bdescribe\b/.test(c) && !own) { const r = describeLine(c, out, i) || yamlLine(out, i); if (r) return r; }
    if (/\bkubectl logs\b/.test(c) && !own && !h.tableAt(out, i)) { const k = containerLine(t); if (k) return { title: 'A log line', body: k }; }
    if ((/\bkubectl (?:exec|debug|attach)\b/.test(c) || /\bkubectl run\b.*(?:\s-\w*i\b|--rm|--attach|--stdin)/.test(c)) && !own && !h.tableAt(out, i)) {
      const k = containerLine(t); if (k) return { title: 'Output of the container', body: k };
      if (/^wget: bad address /.test(t)) return { title: 'wget could not resolve the name', body: 'The host name did not resolve to an address. In a cluster: the Service does not exist, it is in another namespace (use `name.namespace`), or DNS itself is blocked (a NetworkPolicy that does not allow port 53 to kube-dns).' };
      if (/^wget: download timed out$/.test(t)) return { title: 'wget timed out', body: 'No answer came back within the timeout (`-T 3` is 3 seconds). A NetworkPolicy drops packets silently instead of refusing them, so blocked traffic looks exactly like this.' };
      const inner = innerCommand(c); if (inner) return { delegate: inner }; // the inner command's own tool explains its output
    }
    if (!own && (/-o\s*(?:yaml|json)|--output[= ](?:yaml|json)|\bconfig view\b/.test(c) || /kubectl.* (?:create|run|expose).*--dry-run/.test(c))) { const r = yamlLine(out, i); if (r) return r; }
    if (/\bkubectl get\b.*--raw/.test(c) && !own) return { title: 'A raw API answer', body: '`--raw` sends the path straight to the API server and prints the reply. `/healthz` answers `ok` when the API server is healthy.' };
    if (/\bkubectl get\b.*(?:--no-headers|-o\s*wide)/.test(c) && !/\|/.test(c)) return null;
    return null;
  },
  // general explanations, only when no tool (kubectl, the shell, n8n…) knew the line
  fallback(ctx, h) {
    const out = ctx.out, i = ctx.i, c = ctx.cmd;
    if (h.tableAt(out, i)) return null;
    if (/-o\s*jsonpath|--output[= ]jsonpath/.test(c)) return { title: 'A value picked by your JSONPath', body: 'Only what your `jsonpath` expression selected is printed: no table, no labels. Secret `.data` values are base64: pipe through `base64 -d` to read them.' };
    if (/\bkubectl logs\b/.test(c)) return { title: 'A log line', body: 'A line the container wrote to stdout or stderr. `kubectl logs` only relays it: the meaning is the application\'s own. Add `--previous` to read the run that crashed, `-f` to follow, `-c NAME` to choose a container.' };
    if (/\bkubectl (?:exec|debug|attach)\b/.test(c) || /\bkubectl run\b.*(?:\s-\w*i\b|--rm|--attach|--stdin)/.test(c)) {
      const inner = innerCommand(c);
      return { title: 'Output of the container', body: inner ? `Printed by \`${inner.slice(0, 70)}\`, which kubectl ran inside the container; kubectl only relays the output. Its meaning is that program's own.` : 'Output from the container (or the pod\'s own program); kubectl only relays it. With `--rm -i`, the temporary pod is deleted when it ends.' };
    }
    // a line of a longer command line: the output of the other command, or a row of a table cut by a pipe
    if (/^kubectl\b/.test(c) && /(?:&&|;|\|)/.test(c)) return partOf(c, /^kubectl\b/);
    if (/^(?:watch|for|while)\b/.test(c)) return partOf(c, /^kubectl\b/) || { title: 'Output of your loop', body: 'Printed by the loop or `watch` command around kubectl: its own `echo` text, or what the commands inside printed.' };
    return null;
  },
};

// ---- kubectl explain ----
function explainLine(t) {
  let m;
  if ((m = /^KIND:\s+(\S+)/.exec(t))) return { title: 'The kind', body: `The resource type being explained: \`${m[1]}\`: what you write after \`kind:\` in YAML.` };
  if ((m = /^VERSION:\s+(\S+)/.exec(t))) return { title: 'The API version', body: `The API group and version this type belongs to (\`${m[1]}\`): what goes after \`apiVersion:\` in YAML.` };
  if ((m = /^GROUP:\s+(\S+)/.exec(t))) return { title: 'The API group', body: `The API group of this type: \`${m[1]}\`.` };
  if ((m = /^FIELD:\s+(\S+)\s+<(.+)>/.exec(t))) return { title: 'The field', body: `The field you asked about is \`${m[1]}\`, of type \`${m[2]}\`. Its description and sub-fields follow.` };
  if (/^DESCRIPTION:/.test(t)) return { title: 'DESCRIPTION', body: 'The official description of the type or field, as published in the API documentation.' };
  if (/^FIELDS:/.test(t)) return { title: 'FIELDS', body: 'The fields inside it. Ask for one with a dotted path, for example `kubectl explain pod.spec.containers`.' };
  if ((m = /^\s{2}(\S+)\s+<(.+)>(?:\s+-required-)?$/.exec(t))) return { title: 'A field', body: `The field \`${m[1]}\`, of type \`${m[2]}\` (\`[]\` before a type means a list, \`map[…]\` a set of key/value pairs). The line below it describes it.` };
  if (/^\s{4}\S/.test(t)) return { title: 'The field\'s description', body: 'The documentation text of the field named just above. `(required)` means you must set it.' };
  return null;
}

// ---- kubectl get -o custom-columns=A:.path,B:.path ----
function customColumns(c, out, i) {
  const spec = /custom-columns=(\S+)/.exec(c)[1].replace(/['"]/g, '').split(',').map(x => x.split(':'));
  const hd = out[0]?.text; if (!hd) return null;
  if (i === 0) return { title: 'The column names', body: 'You chose these columns with `-o custom-columns=NAME:.path`: each column title is your name, each value comes from the JSONPath after the colon.', rows: spec.map(([n, p]) => [n, null, `The value of \`${p}\` of each object.`]) };
  return { title: 'A row', body: 'One object. Each cell is the field your `custom-columns` expression selected for it.', rows: spec.map(([n, p]) => [n, '', `The value of \`${p}\`.`]) };
}

// ---- kubectl describe ----
const KIND = { po: 'pod', pod: 'pod', pods: 'pod', svc: 'service', service: 'service', services: 'service', deploy: 'deployment', deployment: 'deployment', deployments: 'deployment', no: 'node', node: 'node', nodes: 'node', rs: 'replicaset', replicaset: 'replicaset' };
const D = {
  common: { Name: 'The object\'s name.', Namespace: 'The namespace it lives in.', Labels: 'Key=value tags that Services, Deployments and policies select objects by.', Annotations: 'Free-form notes for tools and people; never used for selection.', Events: 'What the cluster did and saw about this object, newest last: the first place to look when something is wrong.', Conditions: 'Yes/no facts about the object\'s health.', CreationTimestamp: 'When the object was created.', Selector: 'The label selector that picks the pods this object manages or serves.' },
  pod: { Priority: 'The pod\'s scheduling priority (`0` unless a PriorityClass sets one).', 'Service Account': 'The ServiceAccount the pod\'s processes act as when they call the API.', Node: 'The node it runs on, and that node\'s IP. Empty/`<none>` while it is unscheduled.', 'Start Time': 'When the kubelet started the pod. `<none>`: not started yet.', Status: 'The pod\'s phase: `Pending`, `Running`, `Succeeded` or `Failed`.', IP: 'The pod\'s own cluster IP. Empty until the network is set up.', IPs: 'All the pod\'s IP addresses (IPv4/IPv6).', 'Controlled By': 'The controller that owns the pod, e.g. `ReplicaSet/NAME`. `<none>`: a bare pod, nobody recreates it.',
    Containers: 'The pod\'s containers, one block each.', 'Init Containers': 'Containers that run to completion, one after another, before the app containers start.', Volumes: 'The storage the pod can mount.', 'QoS Class': 'How the pod ranks when the node runs short of resources: `Guaranteed` (requests = limits), `Burstable`, or `BestEffort` (no requests: evicted first).', 'Node-Selectors': 'Labels a node must have to run this pod. `<none>`: any node.', Tolerations: 'Taints this pod may ignore. The two defaults let it stay for 300 s on a node that is not ready.' },
  container: { 'Container ID': 'The runtime\'s id for the running container (`containerd://…`).', Image: 'The image the container runs.', 'Image ID': 'The exact image digest that was pulled.', Port: 'The container port declared in the pod spec. Informational: it opens nothing.', 'Host Port': 'The port on the node, if any.', Command: 'Overrides the image\'s `ENTRYPOINT`.', Args: 'Overrides the image\'s `CMD`.', State: 'The container\'s state now: `Running`, `Waiting` (with a Reason) or `Terminated`.', 'Last State': 'The previous state, after a restart: why the last run ended (Reason, Exit Code).', Reason: 'Why it is in this state: `CrashLoopBackOff`, `ImagePullBackOff`, `OOMKilled`, `Completed`, `Error`…', 'Exit Code': 'The process exit code. `0` success; `1` the app failed; `137` killed (out of memory, or SIGKILL); `143` stopped by SIGTERM.', Started: 'When the container started.', Finished: 'When it ended.', Message: 'Extra detail from the runtime.',
    Ready: 'Whether the container passes its readiness check. Only ready pods get Service traffic.', 'Restart Count': 'How many times it has been restarted. A rising number means a crash loop.', Limits: 'The most CPU/memory it may use; going over the memory limit kills it (`OOMKilled`).', Requests: 'What the scheduler reserves for it on a node.', Liveness: 'The liveness probe: when it fails, the kubelet restarts the container.', Readiness: 'The readiness probe: when it fails, the pod stops receiving Service traffic.', Startup: 'The startup probe: holds off the other probes until the app is up.', Environment: 'Environment variables (`<none>`: none set).', Mounts: 'Volumes mounted in the container: `path from volume (rw|ro)`.' },
  service: { Type: 'The Service type: `ClusterIP`, `NodePort`, `LoadBalancer` or `ExternalName`.', 'IP Family Policy': 'Whether the Service gets IPv4, IPv6 or both. `SingleStack` is one.', 'IP Families': 'The IP families in use.', IP: 'The Service\'s virtual cluster IP.', IPs: 'Its cluster IPs.', Port: 'The port the Service listens on (name, number/protocol).', TargetPort: 'The pod port the traffic is sent to.', NodePort: 'The port opened on every node (NodePort and LoadBalancer Services).', Endpoints: 'The pod `IP:port` pairs that currently receive the traffic: the ready pods that match the selector. Empty means none match or none are ready.', 'Session Affinity': '`None`: each request may go to a different pod; `ClientIP` pins a client to one pod.', 'External Traffic Policy': 'Whether outside traffic may be forwarded to pods on other nodes.', 'LoadBalancer Ingress': 'The external address of the cloud load balancer.', 'Internal Traffic Policy': 'Whether in-cluster traffic may go to pods on other nodes.' },
  deployment: { Replicas: 'Counts: how many pods are wanted, updated to the newest template, existing, available and unavailable.', StrategyType: 'How updates happen: `RollingUpdate` (gradually) or `Recreate` (all at once).', MinReadySeconds: 'How long a new pod must be ready before it counts as available.', RollingUpdateStrategy: 'How fast a rolling update goes: how many pods may be unavailable and how many extra may be created.', 'Pod Template': 'The pod blueprint: changing it starts a new rollout.', OldReplicaSets: 'Older ReplicaSets kept for rollback.', NewReplicaSet: 'The ReplicaSet for the current template, and how many pods it has created.', Type: '', Available: '' },
  node: { Roles: 'The node\'s role labels. `<none>`: a worker.', Taints: 'Taints keep pods away unless they tolerate them. The control-plane taint reserves it for system pods.', Unschedulable: '`true` when the node is cordoned.', Addresses: 'The node\'s network addresses.', InternalIP: 'Its address inside the cluster network.', Hostname: 'Its host name.', Capacity: 'The node\'s total resources.', Allocatable: 'What pods may use after system reservations.', cpu: 'CPU cores.', memory: 'Memory.', pods: 'The most pods the node may run.', 'System Info': 'Facts the kubelet reports about the machine.', 'Kernel Version': 'The Linux kernel.', 'OS Image': 'The operating system.', 'Operating System': 'The OS family.', Architecture: 'The CPU architecture: images must be built for it.', 'Container Runtime Version': 'The container runtime and version.', 'Kubelet Version': 'The kubelet (node agent) version.', 'Non-terminated Pods': 'The pods running here, and how much CPU/memory each requested and may use.', 'Allocated resources': 'The sum of requests and limits on the node.', PodCIDR: 'The IP range pods on this node draw from.', ProviderID: 'The cloud provider\'s id for the machine.' },
};
const CONDITIONS = { PodReadyToStartContainers: 'The pod\'s sandbox and network are ready, so containers can start.', Initialized: 'Every init container has finished.', Ready: 'The object is ready to serve.', ContainersReady: 'All of the pod\'s containers are ready.', PodScheduled: 'A node has been chosen for the pod.', Available: 'The Deployment has the minimum number of available pods.', Progressing: 'The Deployment is rolling out or finished a rollout.', MemoryPressure: 'The node is low on memory.', DiskPressure: 'The node is low on disk.', PIDPressure: 'The node has too many processes.', NetworkUnavailable: 'The node network is not configured.' };
function describeLine(c, out, i) {
  const t = out[i].text, ind = t.length - t.trimStart().length; let m;
  const kind = KIND[(/\bdescribe\s+(?:-\S+\s+)*([\w.]+)/.exec(c) || [])[1]] || 'pod';
  const look = k => (D[kind] && D[kind][k]) || D.container[k] || D.common[k] || (kind === 'pod' && D.pod[k]) || D.pod[k] || D.service[k] || D.node[k] || D.deployment[k];
  if (/netpol|networkpolic/.test(c)) {
    const p = parentKey(out, i); const key = (m = /^\s*([A-Za-z][\w ]*?):/.exec(t)) && m[1];
    if (key === 'Created on') return { title: key, body: 'When the policy was created.' };
    if (key === 'Spec') return { title: key, body: 'What the policy says.' };
    if (key === 'PodSelector') return { title: 'PodSelector', body: p === 'Spec' ? 'The pods this policy applies to (an empty selector means every pod in the namespace). Once a pod is selected, only traffic some policy allows can reach it.' : 'Allow traffic from (or to) pods carrying these labels. Together with a NamespaceSelector in the same entry, both must match; as separate entries, either may.' };
    if (key === 'NamespaceSelector') return { title: 'NamespaceSelector', body: 'Allow traffic from (or to) pods in namespaces carrying these labels.' };
    if (/^\s*Allowing ingress traffic:/.test(t)) return { title: 'Allowing ingress traffic', body: 'The rules for traffic coming **into** the selected pods. Anything not listed is blocked.' };
    if (/^\s*Allowing egress traffic:/.test(t)) return { title: 'Allowing egress traffic', body: 'The rules for traffic leaving the selected pods. Anything not listed is blocked.' };
    if (key === 'To Port') return { title: 'To Port', body: 'The destination port these rules allow. `<any>` means every port.' };
    if (key === 'From' || key === 'To') return { title: key, body: key === 'From' ? 'The sources allowed to send this traffic.' : 'The destinations the pods may reach.' };
    if (/^\s*Not affecting (?:ingress|egress) traffic/.test(t)) return { title: 'Not affecting traffic', body: 'This policy does not restrict that direction: it is not listed in `policyTypes`, so that traffic is unchanged.' };
    if (key === 'Policy Types') return { title: key, body: 'Which directions the policy restricts: `Ingress`, `Egress` or both.' };
  }
  // describe rolebinding / clusterrolebinding: the Role block and the Subjects table
  if (/^Subjects:$/.test(t)) return { title: 'Subjects', body: 'Who the binding grants the role to: users, groups or ServiceAccounts, one per row below.' };
  if (/^\s+Kind\s+Name\s+Namespace\s*$/.test(t)) return { title: 'The subjects table', body: 'Columns: the subject\'s kind (`User`, `Group`, `ServiceAccount`), its name, and for a ServiceAccount its namespace.' };
  if (/^\s+-{4}\s+-{4}\s+-{9}\s*$/.test(t)) return { title: 'Table rule', body: 'The line under the column names of the subjects table.' };
  if ((m = /^\s+(User|Group|ServiceAccount)\s+(\S+)(?:\s+(\S+))?\s*$/.exec(t))) return { title: 'Subject: ' + m[1], body: `The role is granted to the ${m[1] === 'ServiceAccount' ? 'ServiceAccount' : m[1].toLowerCase()} \`${m[2]}\`${m[3] ? ' in namespace `' + m[3] + '`' : ''}. ${m[1] === 'User' || m[1] === 'Group' ? 'Kubernetes has no user objects: the name comes from the client certificate or token the person signs in with.' : 'Pods running as this ServiceAccount get the permissions.'}` };
  if ((m = /^\s+Kind:\s+(Role|ClusterRole)$/.exec(t))) return { title: 'Role kind', body: m[1] === 'Role' ? 'The binding points at a `Role`: permissions inside one namespace.' : 'The binding points at a `ClusterRole`: a reusable set of permissions (a RoleBinding still limits it to its own namespace).' };
  // an event row: Normal Pulling 12s kubelet message
  if ((m = /^\s+(Normal|Warning)\s+(\w+)\s+(.+?)\s{2,}([\w\-./]+)\s{2,}(.+)$/.exec(t))) {
    const r = REASONS[m[2]], hint = msgHint(m[5]);
    return { title: m[1] + ' event: ' + m[2], body: `${r || 'The event\'s reason code.'}${hint ? ' ' + hint : ''} Seen ${/\(x/.test(m[3]) ? '`' + m[3] + '`: it repeated, `xN over T` means N times in that time' : '`' + m[3] + '` ago'}, reported by \`${m[4]}\`${/kubelet/.test(m[4]) ? ' (the node agent)' : /scheduler/.test(m[4]) ? ' (the scheduler)' : /controller/.test(m[4]) ? ' (a controller)' : ''}.` };
  }
  if (/^\s+Type\s+Reason\s+Age\s+From\s+Message\s*$/.test(t)) return { title: 'The events table', body: 'Columns: severity (`Normal`/`Warning`), a reason code, how long ago, which component reported it, and the message.' };
  if (/^\s+Type\s+Status(?:\s+Reason)?\s*$/.test(t)) return { title: 'The conditions table', body: 'Each row is one yes/no fact: `True` it holds, `False` it does not. A `False` Ready explains why a pod gets no traffic.' };
  if ((m = /^\s+(\w+)\s+(True|False|Unknown)(?:\s+(\w+))?\s*$/.exec(t)) && (CONDITIONS[m[1]] || /Conditions/.test(sectionOf(out, i)))) return { title: 'Condition ' + m[1], body: `${(m[1] === 'Ready' && kind === 'node' ? 'The kubelet is healthy and the node accepts pods.' : m[1] === 'Ready' && kind === 'pod' ? 'The pod is ready to receive Service traffic.' : CONDITIONS[m[1]]) || 'A condition.'} It is \`${m[2]}\`${m[3] ? ' (reason `' + m[3] + '`)' : ''}.` };
  if (/^\s+Namespace\s+Name\s+CPU Requests/.test(t)) return { title: 'The node\'s pod table', body: 'Each row is a pod on the node with its CPU/memory requests and limits (and in brackets the share of the node) and its age.' };
  if (/^\s+\S+\s+\S+\s+\d+ \(\d+%\)\s+\d+ \(\d+%\)/.test(t)) return { title: 'A pod on this node', body: 'Namespace, pod name, its CPU requests and limits, memory requests and limits (with the node share in brackets) and age. `0 (0%)` means it requested nothing.' };
  if ((m = /^\s+(\/\S*|\S+) from (\S+) \((rw|ro)\)$/.exec(t))) return { title: 'A mount', body: `The volume \`${m[2]}\` is mounted at \`${m[1]}\` inside the container, ${m[3] === 'rw' ? 'read-write' : 'read-only'}.` };
  if ((m = /^\s*([A-Za-z][A-Za-z\- ]*?):(?:\s+(.*))?$/.exec(t))) { const w = look(m[1]); if (w) return { title: m[1], body: w + (m[1] === 'Status' && kind === 'pod' ? ` Here: \`${m[2]}\`.` : '') }; }
  if (/^\s*$/.test(t)) return null;
  if ((m = /^\s*(\S+):$/.exec(t))) { const p = parentKey(out, i); if (/Containers?$/.test(p || '')) return { title: 'A container', body: `The container \`${m[1]}\`${/^Init/.test(p) ? ' (an init container)' : ''}: its image, state and settings are listed below. Use the name with \`-c ${m[1]}\` in \`kubectl logs\` and \`exec\`.` }; if (p === 'Volumes') return { title: 'A volume', body: `The volume \`${m[1]}\`: its type and source are listed below. Containers mount it by this name.` }; }
  if (/^\s*<none>$/.test(t)) return { title: 'Nothing here', body: `\`<none>\`: the block above (${parentKey(out, i) || 'this field'}) has nothing in it.` };
  // a continuation: the line is a value or list item of the key above it
  for (let j = i - 1; j >= 0; j--) {
    const u = out[j].text; if (!u.trim()) break; const ui = u.length - u.trimStart().length;
    const k = /^\s*([A-Za-z][A-Za-z\- ]*?):/.exec(u);
    if (k && ui < ind + (ind ? 1 : 1) && (look(k[1]) || k[1])) {
      if (k[1] === 'Labels') return { title: 'A label', body: 'Another label of the object above: `key=value`.' };
      if (k[1] === 'Annotations') return { title: 'An annotation', body: 'Another annotation: `key: value`.' };
      if (k[1] === 'Tolerations') return { title: 'A toleration', body: 'The pod tolerates this taint: `key:effect op=Exists for 300s`. It stays that long on a node that becomes not ready or unreachable, then is evicted.' };
      if (k[1] === 'Command' || k[1] === 'Args') return { title: k[1] + ' item', body: `One word of the ${k[1] === 'Command' ? 'command' : 'arguments'} the container runs.` };
      if (k[1] === 'Mounts') return null;
      const w = look(k[1]); return w ? { title: k[1], body: `Part of **${k[1]}**: ${w}` } : null;
    }
    if (ui === 0 && k) break;
  }
  return null;
}
function sectionOf(out, i) { for (let j = i; j >= 0; j--) if (/^\S/.test(out[j].text)) return out[j].text; return ''; }

// ---- YAML and JSON from `get -o yaml`, `config view`, a dry run ----
const Y = {
  apiVersion: 'The API group and version of this object type (`v1`, `apps/v1`…).', kind: 'The type of object.', metadata: 'Identity: name, namespace, labels, annotations and bookkeeping the API server fills in.', name: 'The name of the object or container; unique within its type and namespace.', namespace: 'The namespace the object lives in.',
  uid: 'A unique id the API server gives the object. A deleted and re-created object gets a new one.', resourceVersion: 'An internal version counter, used for concurrent updates and watches.', creationTimestamp: 'When the object was created.', generation: 'Counts changes to the spec.', labels: 'Key/value labels: how Services, Deployments and policies find the object.', annotations: 'Free-form notes for tools and people; never used for selection.',
  ownerReferences: 'The object that owns this one (a pod\'s ReplicaSet). Deleting the owner deletes it too.', finalizers: 'Names that block deletion until a controller finishes its clean-up.', spec: 'The **desired state**: what you want. Controllers work to make reality match.', status: 'The **observed state**, written by Kubernetes. You do not edit it.',
  replicas: 'How many pod copies are wanted (spec) or exist (status).', selector: 'Which pods this object manages or serves, by label.', matchLabels: 'Pods must carry all of these labels.', template: 'The pod blueprint used to create pods.', strategy: 'How a rollout replaces old pods with new ones.', rollingUpdate: 'The settings of a rolling update.', maxSurge: 'How many extra pods may exist during an update.', maxUnavailable: 'How many pods may be down during an update.', revisionHistoryLimit: 'How many old ReplicaSets are kept for rollback.', progressDeadlineSeconds: 'How long a rollout may stall before it is reported as failed.',
  type: 'The type: of a Service (`ClusterIP`…), of a Secret, or the name of a condition (`Ready`…).', containers: 'The containers of the pod.', initContainers: 'Containers that run to completion first, in order.', image: 'The container image to run.', imagePullPolicy: 'When to pull the image: `Always`, `IfNotPresent` or `Never`.', ports: 'The ports.', containerPort: 'The port the container listens on.', port: 'The port the Service listens on.', targetPort: 'The pod port the Service forwards to.', nodePort: 'The port opened on every node.', protocol: '`TCP` or `UDP`.',
  env: 'Environment variables.', value: 'The value.', valueFrom: 'Take the value from a Secret, ConfigMap or field.', envFrom: 'Import all keys of a ConfigMap or Secret as variables.', resources: 'CPU and memory requests and limits.', limits: 'The most the container may use. Going over the memory limit kills it.', requests: 'What the scheduler reserves for the container.', cpu: 'CPU: `500m` is half a core.', memory: 'Memory: `128Mi` is 128 mebibytes.',
  volumeMounts: 'Where volumes are mounted inside the container.', mountPath: 'The path inside the container.', volumes: 'The volumes the pod can mount.', command: 'Overrides the image\'s `ENTRYPOINT`.', args: 'Overrides the image\'s `CMD`.', livenessProbe: 'A check that restarts the container when it fails.', readinessProbe: 'A check that decides whether the pod receives traffic.', startupProbe: 'A check that waits for slow starts.', httpGet: 'The probe is an HTTP request.', path: 'The URL path.', initialDelaySeconds: 'Seconds to wait before the first probe.', periodSeconds: 'Seconds between probes.',
  restartPolicy: 'When the kubelet restarts containers: `Always`, `OnFailure` or `Never`.', serviceAccountName: 'The ServiceAccount the pod runs as.', nodeName: 'The node the pod was scheduled to.', nodeSelector: 'Only nodes with these labels may run the pod.', tolerations: 'Taints the pod may ignore.', securityContext: 'Security settings: user, capabilities, privilege escalation.', terminationGracePeriodSeconds: 'How long a pod gets to shut down after the stop signal.', dnsPolicy: 'How the pod resolves names.', schedulerName: 'Which scheduler places it.',
  clusterIP: 'The Service\'s virtual IP.', clusterIPs: 'The Service\'s virtual IPs.', sessionAffinity: '`None` or `ClientIP`.', internalTrafficPolicy: 'How in-cluster traffic is routed.', ipFamilies: 'IPv4/IPv6.', ipFamilyPolicy: 'Single or dual stack.', loadBalancer: 'The cloud load balancer\'s addresses.',
  phase: 'The coarse state: `Pending`, `Running`, `Succeeded`, `Failed`.', conditions: 'Yes/no facts about health and progress.', lastTransitionTime: 'When a condition last changed.', lastUpdateTime: 'When it was last checked.', reason: 'A short code for why.', message: 'The details in words.', hostIP: 'The node\'s IP.', podIP: 'The pod\'s IP.', podIPs: 'The pod\'s IPs.', startTime: 'When the pod started.',
  containerStatuses: 'The state of each container.', restartCount: 'How many times the container restarted.', ready: 'Whether it passes its readiness check.', started: 'Whether it has started.', state: 'The current state: running, waiting or terminated.', running: 'The container is running.', waiting: 'The container is waiting: see `reason`.', terminated: 'The container ended: see `exitCode` and `reason`.', exitCode: 'The exit code of the process.', startedAt: 'When it started.', finishedAt: 'When it ended.', lastState: 'The state before the last restart.', containerID: 'The runtime\'s container id.', imageID: 'The pulled image\'s digest.',
  observedGeneration: 'The last `generation` the controller has acted on.', readyReplicas: 'Pods that are ready.', availableReplicas: 'Pods that are available.', updatedReplicas: 'Pods on the newest template.', unavailableReplicas: 'Pods missing.', fullyLabeledReplicas: 'Pods carrying all labels of the template.', qosClass: 'How the pod ranks under memory pressure.', data: 'The key/value contents (Secret values are base64).', binaryData: 'Binary contents (base64).', stringData: 'Plain-text values, converted to `data` on save.', immutable: 'If `true`, the contents can no longer change.', hard: 'The quota limits.',
  roleRef: 'The Role or ClusterRole the binding grants.', subjects: 'Who gets it: users, groups or ServiceAccounts.', apiGroup: 'The API group.', rules: 'The permission rules.', verbs: 'What may be done.', clusters: 'The clusters kubectl knows.', cluster: 'A cluster\'s connection details, or the cluster a context uses.', server: 'The address of the API server.', 'certificate-authority-data': 'The CA certificate that signed the server\'s certificate (shown as `DATA+OMITTED`).', contexts: 'Named combinations of cluster, user and namespace.', context: 'One combination.', user: 'The credentials a context uses.', users: 'The credentials kubectl knows.', 'current-context': 'The context kubectl uses right now.', preferences: 'kubectl display preferences.', 'client-certificate-data': 'The user\'s client certificate (omitted).', 'client-key-data': 'The user\'s private key (omitted).', token: 'A bearer token.',
};
const YP = { labels: 'A label', annotations: 'An annotation', matchLabels: 'A required label', nodeSelector: 'A node label', data: 'A data key', limits: 'A limit', requests: 'A request', hard: 'A quota limit' };
function yamlLine(out, i) {
  const t = out[i].text;
  const m = /^\s*(?:- )?"?([A-Za-z][\w.\-/]*)"?:(?:\s+(.*))?$/.exec(t);
  if (!m) { if (/^\s*[[\]{}],?$/.test(t)) return { title: 'JSON structure', body: 'Brackets and braces of the JSON document: `{ }` an object, `[ ]` a list.' }; if (/^\s*- /.test(t)) return { title: 'A list item', body: 'One item of the list above; a `-` starts it in YAML.' }; return null; }
  const key = m[1], p = parentKey(out, i);
  if (p && YP[p]) return { title: YP[p], body: `\`${key}\` is a key under \`${p}\`: ${p === 'labels' ? 'a label (select by it with `-l ' + key + '=…`).' : p === 'annotations' ? 'free-form metadata.' : p === 'data' ? 'one entry of the object\'s data.' : p === 'limits' || p === 'requests' ? 'the amount of ' + key + (p === 'limits' ? ' the container may use at most.' : ' the scheduler reserves.') : 'a value the parent field holds.'}` };
  if (key === 'name' && p === 'metadata') return { title: 'metadata.name', body: 'The object\'s name: unique among objects of its type in the namespace.' };
  if (key === 'type' && p === 'conditions') return { title: 'conditions[].type', body: 'Which fact this condition describes, e.g. `Ready` or `Available`.' };
  if (key === 'status' && p === 'conditions') return { title: 'conditions[].status', body: '`True`, `False` or `Unknown`.' };
  if (key === 'name' && p === 'containers') return { title: 'The container\'s name', body: 'Its name inside the pod. Use it with `-c` in `kubectl logs` and `exec`, and in `kubectl set image`.' };
  if (key === 'image') return { title: 'image', body: Y.image };
  if (p === 'subjects' && key === 'kind') return { title: 'The subject\'s kind', body: '`User`, `Group` or `ServiceAccount`.' };
  if (Y[key]) return { title: key, body: Y[key] };
  if (p && /^(?:labels|selector)$/.test(p)) return { title: 'A label', body: `A label \`${key}\`.` };
  return null;
}
