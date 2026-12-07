---
id: h4-grad
title: 'Finish line: your Helm 4 checklist'
emoji: "\U0001F393"
stage: 3
format: html
quiz:
  - q: 'Which command is a safe Helm 4 CI upgrade?'
    options:
      - helm upgrade pizza ./pizza-chart --rollback-on-failure --wait --timeout 3m
      - helm upgrade pizza ./pizza-chart --force
      - helm install --name pizza ./pizza-chart
    answer: 0
    why: 'It waits for every object to be ready and undoes a failed upgrade automatically. --force is renamed, and --name is Helm 2.'
---
<p class="lead">You can now release with Helm 4 and read a Helm 2 or Helm 3 script without guessing.</p>
<div class="box keep"><div class="tag">Your Helm 4 checklist</div><ul><li>New releases use server-side apply; old ones keep their method; <code>--server-side</code> chooses.</li><li><code>--wait</code> watches with kstatus until every object is Current.</li><li><code>--rollback-on-failure</code> undoes a failed upgrade; history keeps both revisions.</li><li>Pin charts with <code>oci://…@sha256:</code>; log in with the domain only.</li><li>Plugins: CLI, getter, post-renderer; Wasm optional; charts stay on v2.</li></ul></div>
<p>Keep <a href="/academy/helm-4/compare">Helm 2 vs 3 vs 4</a> as your reference. Next: <a href="/academy/terraform">Terraform</a>, or the <a href="/academy/helm-3/real">real-cluster exercise</a> from Helm 3 with Helm 4 installed.</p>
