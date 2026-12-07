---
id: h4-wait
title: 'Wait for ready with kstatus'
emoji: ⏱️
stage: 1
format: html
quiz:
  - q: 'kstatus reports a Deployment as <code>Current</code>. What does that mean?'
    options:
      - It reached the state you asked for (the new Pods are ready)
      - The YAML was accepted by the API server
      - The image was pulled once
    answer: 0
    why: 'kstatus reads each object''s status. InProgress means still rolling out; Current means it matches what you asked for.'
tasks:
  - text: Upgrade `pizza` to 3 replicas of `1.28` and wait until every resource is ready.
    cmd: helm upgrade pizza ./pizza-chart --set replicaCount=3 --set image.tag=1.28 --wait
    hint: 'Not installed? Run `helm install pizza ./pizza-chart` first.'
    check: { ran: '^helm upgrade pizza\b.*--wait$', out: 'Current', ok: true }
  - text: Look at the Pods the upgrade waited for.
    cmd: kubectl get pods -n helm-practice
    check: { ran: '^kubectl get pods -n helm-practice$', out: 'Running', ok: true }
---
<div class="box story"><div class="tag">The problem</div>"The upgrade succeeded" should mean "the app works", not "the API server accepted some YAML". Without waiting, CI goes green while new Pods are still crash-looping.</div>
<div class="box idea"><div class="tag">The big idea</div>With <code>--wait</code>, Helm 4 watches every object it applied using <b>kstatus</b>, the status library shared with other Kubernetes tools. Each object is <code>InProgress</code> until it reaches what you asked for, then <code>Current</code>. Helm succeeds only when all are Current, before <code>--timeout</code>.</div>
<div class="cmd"><pre tabindex="0">helm upgrade pizza ./pizza-chart -n helm-practice --set image.tag=1.28 --wait --timeout 3m</pre><button class="copy">Copy</button></div>
<p>The playground prints the watcher's view as <code>watcher (kstatus):</code> lines. Helm 3's <code>--wait</code> had its own checks per kind. Helm 4 has wait strategies; plain <code>--wait</code> uses the watcher. Check <code>helm upgrade --help</code> for the strategies your version offers.</p>
<div class="box keep"><div class="tag">Remember</div><ul><li><code>--wait</code> + <code>--timeout</code>: succeed only when every object is Current.</li><li>InProgress forever means look at the Pods: <code>kubectl get pods</code>, then <code>kubectl describe</code>.</li></ul></div>
