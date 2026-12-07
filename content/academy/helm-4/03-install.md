---
id: h4-install
title: 'Install with server-side apply'
emoji: "\U0001F4E6"
stage: 1
format: html
quiz:
  - q: 'With server-side apply, who works out the final object?'
    options:
      - The Kubernetes API server, which also records who owns each field
      - The helm command on your laptop
      - Tiller
    answer: 0
    why: 'Helm sends the objects it wants; the API server merges them and tracks field ownership. Helm 3 did a three-way merge itself, on the client.'
tasks:
  - text: Install the practice chart as a release called `pizza`.
    cmd: helm install pizza ./pizza-chart
    hint: 'Already installed from an earlier visit? Run `helm uninstall pizza -n helm-practice` first, or press ↺ Reset.'
    check: { ran: '^helm install pizza \./pizza-chart$', out: 'server-side apply', ok: true }
  - text: List the releases in the practice namespace.
    cmd: helm list -n helm-practice
    check: { ran: '^helm list -n helm-practice$', out: 'pizza', ok: true }
  - text: Read the release's history. One revision, one install.
    cmd: helm history pizza
    check: { ran: '^helm history pizza$', out: 'Install complete', ok: true }
---
<div class="box story"><div class="tag">The problem</div>In Helm 3, an upgrade compared three things on your laptop: the old chart, the new chart and the live object. When someone else (an autoscaler, a <code>kubectl edit</code>) had changed a field, that merge sometimes undid their change, or failed to update yours.</div>
<div class="box idea"><div class="tag">The big idea</div>Helm 4 installs new releases with <b>server-side apply</b> (SSA): Helm sends the fields it wants, and the Kubernetes API server merges them and records which manager owns each field. A field another manager owns becomes a visible <i>conflict</i> instead of a silent overwrite.</div>
<div class="cmd"><pre tabindex="0">helm install pizza ./pizza-chart -n helm-practice
kubectl get deploy pizza -n helm-practice --show-managed-fields -o yaml</pre><button class="copy">Copy</button></div>
<p>On a real cluster, <code>managedFields</code> shows <code>manager: helm</code> with <code>operation: Apply</code> on each object Helm wrote. You don't need to read it daily, but it is how you prove which tool set a field.</p>
<details class="file"><summary>Server-side apply in one paragraph</summary><p>With SSA the client sends a partial object (only the fields it cares about) with a field-manager name. The API server merges it into the live object and stores which manager set each field in <code>metadata.managedFields</code>. If two managers set the same field to different values, the second one gets a conflict unless it forces ownership. The same mechanism powers <code>kubectl apply --server-side</code>.</p></details>
<div class="box keep"><div class="tag">Remember</div><ul><li>New releases in Helm 4 use server-side apply; the API server merges and tracks field owners.</li><li>Charts and values did not change: the same <code>helm install</code> works.</li></ul></div>
