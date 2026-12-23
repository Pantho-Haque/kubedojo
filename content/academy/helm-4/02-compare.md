---
id: h4-compare
title: 'Helm 2 vs 3 vs 4: what changed'
emoji: "\U0001F500"
stage: 0
format: html
quiz:
  - q: 'Which Helm version runs a server component inside your cluster?'
    options:
      - Helm 2 (Tiller)
      - Helm 3
      - Helm 4
    answer: 0
    why: 'Helm 2 needed Tiller, a Deployment in kube-system. Helm 3 removed it, and Helm 4 still has none: the helm command talks to the Kubernetes API with your own permissions.'
  - q: 'You run <code>helm upgrade --atomic</code> with Helm 4. What happens?'
    options:
      - It works like --rollback-on-failure and prints a deprecation warning
      - It fails with "unknown flag"
      - It is ignored
    answer: 0
    why: 'Helm 4 renamed --atomic to --rollback-on-failure. The old name still works for now, with a warning, so scripts keep running while you update them.'
  - q: 'Where does Helm 3 or Helm 4 keep a release''s history?'
    options:
      - In Secrets in the release's namespace
      - In ConfigMaps in kube-system
      - On your laptop
    answer: 0
    why: 'Since Helm 3, each revision is a Secret in the release''s own namespace. Helm 2''s Tiller kept them as ConfigMaps in kube-system.'
tasks:
  - text: Check which Helm this playground runs.
    cmd: helm version
    check: { ran: '^helm version$', out: 'Version:"v4\.' }
---
<p class="lead">The same job, three Helms. Use this page as your map whenever a blog post, a CI script or a colleague says "helm" without saying which one.</p>
<div class="box idea"><div class="tag">The big idea</div>Helm 3 removed a server (Tiller) and moved permissions to you. Helm 4 changed how objects reach the cluster (server-side apply) and how Helm decides they are ready (kstatus). Everything else is mostly renames.</div>
<table class="cmp">
<thead><tr><th></th><th>Helm 2</th><th>Helm 3</th><th>Helm 4</th></tr></thead>
<tbody>
<tr><th>Server part</th><td>Tiller, a Deployment in <code>kube-system</code></td><td>None: <code>helm</code> talks to the API with your kubeconfig</td><td>None</td></tr>
<tr><th>Whose permissions</th><td>Tiller's service account (often cluster-admin)</td><td>Yours (RBAC)</td><td>Yours (RBAC)</td></tr>
<tr><th>Release history</th><td>ConfigMaps in <code>kube-system</code></td><td>Secrets in the release's namespace</td><td>Secrets in the release's namespace</td></tr>
<tr><th>Release names</th><td>Unique in the cluster; <code>--name</code>, or a random one</td><td>Unique per namespace; name required (or <code>--generate-name</code>)</td><td>Same as Helm 3</td></tr>
<tr><th>How changes are applied</th><td>Two-way merge: old chart vs new chart</td><td>Three-way merge (old chart, new chart, live object), by the client</td><td><b>Server-side apply</b> for new releases; an existing release keeps its method; <code>--server-side</code> chooses</td></tr>
<tr><th>Waiting for ready</th><td><code>--wait</code>, Helm's own checks</td><td><code>--wait</code>, Helm's own checks</td><td><code>--wait</code> uses a <b>kstatus</b> watcher</td></tr>
<tr><th>Undo a failed upgrade</th><td><code>--atomic</code></td><td><code>--atomic</code></td><td><code>--rollback-on-failure</code> (<code>--atomic</code> warns)</td></tr>
<tr><th>Replace, don't patch</th><td><code>--force</code></td><td><code>--force</code></td><td><code>--force-replace</code> (<code>--force</code> warns)</td></tr>
<tr><th>Remove a release</th><td><code>helm delete --purge</code></td><td><code>helm uninstall</code></td><td><code>helm uninstall</code></td></tr>
<tr><th>Chart apiVersion</th><td>v1</td><td>v2 (v1 still installs)</td><td>v2 unchanged; v3 experimental</td></tr>
<tr><th>Where charts live</th><td>Chart repositories</td><td>Repositories and OCI registries (GA in 3.8)</td><td>Same, plus install by digest; <code>helm registry login</code> takes the domain only</td></tr>
<tr><th>Plugins</th><td>Executables</td><td>Executables; <code>--post-renderer</code> takes a program path</td><td>Executables still work; optional WebAssembly runtime; CLI, getter and post-renderer plugin types; <code>--post-renderer</code> takes a plugin name</td></tr>
<tr><th>Support</th><td>Ended November 2020</td><td>Bug fixes ended with the last, limited release on September 9, 2026; security fixes until February 10, 2027</td><td>Current</td></tr>
</tbody></table>
<p>The same job in each version:</p>
<table class="cmp">
<thead><tr><th>Job</th><th>Helm 2</th><th>Helm 3</th><th>Helm 4</th></tr></thead>
<tbody>
<tr><th>Set up</th><td><code>helm init</code> (installs Tiller)</td><td>nothing</td><td>nothing</td></tr>
<tr><th>Install</th><td><code>helm install --name pizza ./pizza-chart</code></td><td><code>helm install pizza ./pizza-chart</code></td><td><code>helm install pizza ./pizza-chart</code></td></tr>
<tr><th>Safe upgrade</th><td><code>helm upgrade pizza ./pizza-chart --atomic</code></td><td><code>helm upgrade pizza ./pizza-chart --atomic</code></td><td><code>helm upgrade pizza ./pizza-chart --rollback-on-failure --wait</code></td></tr>
<tr><th>Remove</th><td><code>helm delete --purge pizza</code></td><td><code>helm uninstall pizza</code></td><td><code>helm uninstall pizza</code></td></tr>
</tbody></table>
<p>Practise each one: <a href="/academy/helm-2">Helm 2</a> (with Tiller), <a href="/academy/helm-3">Helm 3</a>, and the rest of this course for Helm 4.</p>
<div class="box keep"><div class="tag">Remember</div><ul><li>Helm 2 → 3: Tiller is gone, your RBAC applies, history moved to Secrets in the release namespace.</li><li>Helm 3 → 4: server-side apply for new releases, kstatus waiting, <code>--atomic</code> → <code>--rollback-on-failure</code>, <code>--force</code> → <code>--force-replace</code>.</li></ul></div>
