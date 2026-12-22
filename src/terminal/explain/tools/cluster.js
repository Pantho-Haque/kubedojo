// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// The tools around kubectl and docker: kind, k3d, minikube, multipass, k9s, brew, and image supply-chain tools (cosign, syft, crane, trivy).

const SIGSTORE = 'cosign tells you that the signature goes into a **public transparency log** (Rekor) unless you opt out. That is why it prints these terms: anyone can later see the entry, and it cannot be removed.';
const CHECKS = {
  'The cosign claims were validated': 'The signed payload says what you asked about: the image digest and name inside the signature match the image you verified.',
  'Existence of the claims in the transparency log was verified offline': 'The signature has a proof of inclusion in the public transparency log (Rekor), checked here without a network call.',
  'The code-signing certificate was verified using trusted certificate authority certificates': 'The short-lived certificate that signed the image chains up to Sigstore\'s certificate authority (Fulcio): keyless signing, tied to an identity.',
  'The signatures were verified against the specified public key': 'The signature matches the public key you passed with `--key`: whoever holds the matching private key signed this image.',
};

export default {
  id: 'cluster',
  cmd: /^(?:kind|k3d|minikube|multipass|k9s|brew|cosign|syft|crane|trivy|sim)\b/, // sim: the practice cluster's own controls
  tables: [
    { head: ['NAME', 'SERVERS', 'AGENTS', 'LOADBALANCER'], title: 'A k3d cluster', cols: { NAME: 'The cluster\'s name.', SERVERS: 'Running / wanted server (control-plane) nodes.', AGENTS: 'Running / wanted agent (worker) nodes.', LOADBALANCER: '`true` if k3d runs a load balancer in front of the API server and the published ports.' } },
    { head: ['Name', 'State', 'IPv4', 'Image'], title: 'A multipass VM', cols: { Name: 'The VM\'s name.', State: '`Running`, `Stopped`, `Starting`, `Deleted` (until purged)…', IPv4: 'The VM\'s address on the local network: what other VMs and your laptop use to reach it.', Image: 'The Ubuntu release it was created from.' } },
  ],
  lines: [
    // kind
    [/^Creating cluster "(.+)" \.\.\.$/, '`kind create cluster` is starting a cluster named `$1`: each Kubernetes node will be a Docker container.'],
    [/^\s*✓ Ensuring node image \((.+)\)/, 'kind makes sure the node image `$1` is on this machine (it pulls it the first time). It contains Kubernetes and a container runtime: it fixes the cluster\'s Kubernetes version.'],
    [/^\s*✓ Preparing nodes( 📦)+/, 'One Docker container is created per node: a 📦 for each.'],
    [/^\s*✓ Writing configuration/, 'kind writes the kubeadm configuration that will set the cluster up.'],
    [/^\s*✓ Starting control-plane/, 'The control-plane node boots the API server, scheduler, controller manager and etcd (via kubeadm).'],
    [/^\s*✓ Installing CNI/, 'kind installs the pod network (its own simple CNI, kindnet), so pods on different nodes can talk.'],
    [/^\s*✓ Installing StorageClass/, 'kind installs a default StorageClass, so PersistentVolumeClaims work out of the box.'],
    [/^\s*✓ Joining worker nodes/, 'The worker nodes join the cluster (`kubeadm join`).'],
    [/^\s*✓ Waiting ≤ \S+ for control-plane = Ready/, 'kind waits until the control-plane node reports Ready.'],
    [/^Set kubectl context to "(.+)"$/, 'kind added a context `$1` to your kubeconfig and made it the current one: `kubectl` now talks to this cluster.'],
    [/^You can now use your cluster with:$/, 'The cluster is ready; the next line is a command to try.'],
    [/^kubectl cluster-info --context (\S+)$/, 'A suggestion from kind: this shows the cluster\'s API server address, for the context `$1`.'],
    [/^Have a nice day! 👋$/, 'kind finished without an error.'],
    [/^Deleting cluster "(.+)" \.\.\.$/, '`kind delete cluster` is removing the cluster `$1`: its node containers are stopped and deleted, and its context is removed from your kubeconfig.'],
    [/^Deleted nodes: (.+)$/, 'The Docker containers that were the cluster\'s nodes are gone: $1.'],
    [/^Image: "(.+?)" with ID "(sha256:[0-9a-f]+)" not yet present on node "(.+?)", loading\.\.\.$/, '`kind load` copies the local image `$1` into the node `$3`, because the nodes have their own image store and cannot see your Docker images. After it, pods can use the image (with `imagePullPolicy` not `Always`).'],
    [/^ERROR: failed to create cluster: (.+)$/, 'kind could not create the cluster: $1.'],
    [/^ERROR: no nodes found for cluster "(.+)"$/, 'There is no kind cluster named `$1` (`kind get clusters` lists them).'],
    // k3d
    [/^INFO\[\d+\] Prep: Network$/, 'k3d creates the Docker network the cluster\'s containers will share.'],
    [/^INFO\[\d+\] Created network '(.+)'$/, 'The Docker network `$1` now exists.'],
    [/^INFO\[\d+\] Created image volume (\S+)$/, 'A Docker volume `$1` to hold images imported into the cluster (`k3d image import`).'],
    [/^INFO\[\d+\] Creating node '(.+)'$/, 'k3d is creating the node container `$1`.'],
    [/^INFO\[\d+\] Successfully created registry '(.+)'$/, 'A local image registry `$1` was created next to the cluster: push images to it and pull them from pods.'],
    [/^INFO\[\d+\] Creating LoadBalancer '(.+)'$/, 'k3d creates `$1`, a small proxy container that exposes the published ports and the API server.'],
    [/^INFO\[\d+\] Starting new tools node\.\.\.$/, 'k3d starts a helper container (`k3d-tools`) it uses to gather network information and import images.'],
    [/^INFO\[\d+\] Cluster '(.+)' created successfully!$/, 'The k3d cluster `$1` is up.'],
    [/^INFO\[\d+\] You can now use it like this:$/, 'The next line is a command to try.'],
    [/^INFO\[\d+\] Updated kubeconfig; current context: (\S+)$/, 'k3d added the context `$1` to your kubeconfig and selected it: `kubectl` now talks to this cluster.'],
    [/^INFO\[\d+\] Adding (\d+) node\(s\) to the runtime local cluster '(.+)'\.\.\.$/, '`k3d node create` is adding $1 node(s) to the running cluster `$2`.'],
    [/^INFO\[\d+\] Using the k3d-tools node to gather environment information$/, 'k3d asks its helper container for the network details it needs to join the new node.'],
    [/^INFO\[\d+\] Starting node '(.+)'$/, 'The new node container `$1` is starting; it joins the cluster by itself.'],
    [/^INFO\[\d+\] Successfully created (\d+) node\(s\)!$/, 'The node(s) were added. Check with `kubectl get nodes`.'],
    [/^INFO\[\d+\] Deleted node '(.+)'$/, 'The node container `$1` was removed. Run `kubectl delete node` too, so the cluster forgets it.'],
    [/^INFO\[\d+\] Stopping cluster '(.+)'$/, 'k3d stops the node containers of `$1` (nothing is deleted; `k3d cluster start` brings it back).'],
    [/^INFO\[\d+\] Starting cluster '(.+)'$/, 'k3d starts the stopped node containers of `$1`.'],
    [/^INFO\[\d+\] Deleting cluster '(.+)'$/, '`k3d cluster delete` is removing `$1` and everything in it.'],
    [/^INFO\[\d+\] Deleted (\S+)$/, 'The container `$1` was removed.'],
    [/^INFO\[\d+\] Removing cluster details from default kubeconfig\.\.\.$/, 'k3d removes the cluster\'s context from your kubeconfig. Afterwards `kubectl` has no current context until you pick one.'],
    [/^INFO\[\d+\] Successfully deleted cluster (\S+)!$/, 'The cluster `$1` is gone.'],
    [/^FATA\[\d+\] No clusters found/, 'k3d has no cluster to act on: create one first, or name an existing one with `-c`. `k3d cluster list` shows them.'],
    [/^FATA\[\d+\] /, 'k3d stopped with a fatal error: the text after `FATA` is the reason.'],
    [/^(?:INFO|WARN)\[\d+\] /, 'A k3d progress message (INFO is routine, WARN is worth reading).'],
    [/^kubectl cluster-info$/, 'k3d suggests this command: it prints the API server address of the new cluster, to check kubectl reaches it.'],
    [/^playground: command not found: (\S+) \(type "help" to list commands\)$/, 'This practice terminal does not simulate `$1` (a real laptop tool, or a full-screen program). `help` lists what it understands.'],
    // sim (only in the practice terminal)
    [/^simulated demand on (\S+): (\d+)% of one pod's CPU request in total$/, '`sim load` is a practice-terminal control: it fakes CPU demand on `$1` equal to $2% of ONE pod\'s CPU request, spread over all its pods. The autoscaler reacts as if it were real load. In a real cluster the load is real and `kubectl top pods` measures it.'],
    [/^simulated time now runs (\d+)x$/, 'The practice cluster\'s clock now runs $1 times faster than real time, so rollouts and restarts finish sooner.'],
    [/^simulated time: (.+) since start$/, 'How much time has passed in the practice cluster since it started (it can run faster than real time: `sim speed`).'],
    [/^pod (\S+) will crash$/, '`sim crash` makes the container of `$1` fail on purpose, so you can watch `CrashLoopBackOff` happen. Practice terminal only.'],
    // brew
    [/^==> Downloading (https:\S+)$/, 'Homebrew is downloading the prebuilt package ("bottle") from `$1`.'],
    [/^==> Pouring (\S+)$/, 'Homebrew unpacks the downloaded bottle `$1` into its Cellar folder.'],
    [/^🍺\s+(\S+): installed \(simulated\)$/, 'In the real tool this line means the package is installed under `$1`. This practice terminal only pretends: nothing is installed.'],
    [/^🍺\s+(\S+): /, 'Homebrew finished installing into `$1`.'],
    // multipass
    [/^Launched: (\S+)$/, 'The VM `$1` was created and started.'],
    // cosign and syft
    [/^Verification for (\S+) --$/, '`cosign verify` checked the signature(s) of `$1`. The checks that passed are listed next.'],
    [/^The following checks were performed on each of these signatures:$/, 'The list below is what cosign verified. If any check fails, cosign prints an error and exits non-zero instead.'],
    [/^\[\{"critical":/, 'The signed payload (Simple Signing format): `critical.identity.docker-reference` is the image name, `critical.image.docker-manifest-digest` is the exact digest that was signed, `critical.type` says it is a cosign container image signature. The signature is bound to the digest, not the tag.'],
    [/^\{"payloadType":"application\/vnd\.in-toto\+json"/, 'A DSSE envelope, as cosign stores an **attestation**: `payload` is a base64 in-toto statement (here the SBOM), `signatures` are the signatures over it.'],
    [/^\s*The sigstore service, hosted by sigstore a Series of LF Projects/, 'Legal notice cosign prints when it uploads to Sigstore\'s public services: the terms of use. ' + SIGSTORE],
    [/^\s*Note that if your submission includes personal data/, 'Part of the Sigstore notice: with keyless signing your identity (such as your email) ends up in a public, permanent log.'],
    [/^\s*This may include the email address associated with the account/, 'Part of the Sigstore notice: the identity you sign with may be recorded in the certificate and the log.'],
    [/^\s*This information will be used for signing this artifact/, 'Part of the Sigstore notice: the data is kept in public transparency logs and cannot be removed later.'],
    [/^By typing 'y', you attest that/, 'The consent text. Without `--yes` cosign asks you to type `y`; here `--yes` accepted it in advance.'],
    [/^Signing artifact\.\.\.$/, 'cosign is creating the signature (or attestation) now.'],
    [/^Pushing signature to: (\S+)$/, 'The signature is stored in the registry next to the image, in the repository `$1`: no separate server needed.'],
    [/^tlog entry created with index: (\d+)$/, 'The signature was recorded in the Rekor transparency log as entry $1: a public, tamper-evident record.'],
    [/^Error: --certificate-identity or --certificate-identity-regexp is required for verification in keyless mode$/, 'Keyless verification must say **who** you expect to have signed: add `--certificate-identity` (or `-regexp`). Without it, anyone\'s signature would pass.'],
    [/^Error: --certificate-oidc-issuer or --certificate-oidc-issuer-regexp is required for verification in keyless mode$/, 'Keyless verification must also say which identity provider vouched for the signer: add `--certificate-oidc-issuer` (or `-regexp`).'],
    [/^Error: no matching signatures:/, 'No signature on this image came from the identity you named. The message lists the identities that did sign it. Either the image is not from who you expect (do not deploy it), or the identity or issuer you typed is wrong.'],
    [/^\s*none of the expected identities matched what was in the certificate, got subjects \[/, 'The identities (`subjects`) found in the signing certificates, and the issuer that vouched for them: compare them with what you passed to `--certificate-identity` and `--certificate-oidc-issuer`.'],
    [/^error during command execution: /, 'The last line cosign prints when a command fails: it repeats the error above, and the exit code is non-zero (so a CI step stops).'],
    [/^Error: this lab knows /, 'A limit of this practice terminal, not of cosign: it only knows two images (the Kubernetes API server and the shop API) so it can show their results.'],
    [/^this lab can scan /, 'A limit of this practice terminal, not of syft: it can only scan the shop API image.'],
    [/^\(syft shows its progress on stderr, then writes /, 'In real syft, the catalogue progress goes to the error stream, and the SBOM is written to the file named after `-o spdx-json=`. Open it with `head -c 300 sbom.spdx.json`.'],
    [/^\(the lab trims (?:the JSON|the payload)/, 'A note from this practice terminal: it shortens the output. The real command prints the whole signature, certificate and log entry (or the full base64 payload).'],
    // trivy and crane
    [/^Total: (\d+) \((.+)\)$/, 'trivy found $1 vulnerabilities: ($2). Severities run `UNKNOWN`, `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`; fix HIGH and CRITICAL first, starting with the ones that have a fixed version.'],
  ],
  explain(ctx) {
    const t = ctx.out[ctx.i].text, c = ctx.cmd; let m;
    if ((m = /^\s*- (.+)$/.exec(t)) && /^cosign\b/.test(c) && CHECKS[m[1]]) return { title: 'A check cosign made', body: CHECKS[m[1]] };
    if (/^kind get clusters\b/.test(c) && /^[\w.-]+$/.test(t)) return { title: 'A kind cluster', body: `\`${t}\` is the name of a cluster kind created on this machine. Its nodes are Docker containers; the kubectl context is \`kind-${t}\`.` };
    if (/^kind get nodes\b/.test(c) && /^[\w.-]+$/.test(t)) return { title: 'A kind node', body: `\`${t}\` is a node of the cluster: a Docker container (see it with \`docker ps\`).` };
    if (/^crane (?:digest|manifest|ls|config)\b/.test(c) && /^sha256:[0-9a-f]{64}$/.test(t)) return { title: 'An image digest', body: 'The sha256 digest of the manifest: the unchangeable identity of that exact image. Tags can move, a digest cannot.' };
    if (/^crane ls\b/.test(c) && /^[\w.-]+$/.test(t)) return { title: 'A tag', body: 'One tag that exists in the repository.' };
    return null;
  },
};
