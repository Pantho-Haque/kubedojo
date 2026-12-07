---
id: h-install
title: Install and watch the handoff
emoji: "\U0001F680"
stage: 1
format: html
quiz:
  - q: Helm times out waiting for readiness. What next?
    options:
      - Assume nothing was created
      - Inspect helm status and kubectl describe/events
      - Delete the whole cluster
    answer: 1
    why: Resources may exist even when the operation fails or times out.
tasks:
  - text: Install the `pizza` release from `./pizza-chart`.
    cmd: helm install pizza ./pizza-chart
    hint: 'Already installed? Run `helm uninstall pizza -n helm-practice` first or press ↺ Reset.'
    check: { ran: '^helm install pizza \./pizza-chart$', out: 'STATUS: deployed', ok: true }
  - text: List releases in `helm-practice` with `helm list -n helm-practice`.
    cmd: helm list -n helm-practice
    check: { ran: '^helm list -n helm-practice$', out: 'pizza', ok: true }
  - text: Inspect the Pods Kubernetes started for the release.
    cmd: kubectl get pods -n helm-practice
    check: { ran: '^kubectl get pods -n helm-practice$', out: 'Running', ok: true }
---
<p>Use the playground beside this lesson to install the chart and watch Kubernetes create the Pods.</p>
<div class="cmd"><pre tabindex="0">helm install pizza ./pizza-chart -n helm-practice --create-namespace --wait --timeout 2m
helm list -n helm-practice
helm status pizza -n helm-practice
kubectl get deployments,pods,services -n helm-practice</pre><button class="copy">Copy</button></div>
<p>A namespace is where this release’s namespaced objects live. Our examples always name it so you can find the release later. <code>--wait</code> asks Helm to wait for supported readiness conditions; it does not prove every app feature works.</p>
<div class="box keep"><div class="tag">Remember</div><ul><li>Helm creates a release record; Kubernetes creates the Pods.</li><li>Use Helm to inspect release state and kubectl to inspect the actual resources.</li></ul></div>
