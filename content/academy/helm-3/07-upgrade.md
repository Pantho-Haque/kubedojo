---
id: h-upgrade
title: 'Upgrade, break, and roll back'
emoji: ↩️
stage: 2
format: html
quiz:
  - q: 'After revision 2 fails, rolling back to revision 1 creates…'
    options:
      - A new revision using revision 1’s configuration
      - A restored database backup
      - The original revision number with no history
    answer: 0
    why: Rollback itself is another recorded release operation.
tasks:
  - text: Upgrade `pizza` to 3 replicas on `image.tag=1.28`.
    cmd: helm upgrade pizza ./pizza-chart --set replicaCount=3 --set image.tag=1.28
    hint: 'Not installed yet? Run `helm install pizza ./pizza-chart` first.'
    check: { ran: '^helm upgrade pizza\b.*image\.tag=1\.28$', out: 'STATUS: deployed', ok: true }
  - text: Try upgrading with a broken image tag `does-not-exist` and watch it fail.
    cmd: helm upgrade pizza ./pizza-chart --set replicaCount=3 --set image.tag=does-not-exist
    check: { ran: '^helm upgrade pizza\b.*does-not-exist$', out: 'FAILED', ok: false }
  - text: Check `helm history pizza` to see every revision, including the failed one.
    cmd: helm history pizza
    check: { ran: '^helm history pizza$', out: 'failed', ok: true }
  - text: Roll `pizza` back to revision 2.
    cmd: helm rollback pizza 2
    check: { ran: '^helm rollback pizza 2$', out: 'Rollback was a success', ok: true }
  - text: Uninstall `pizza` to leave the practice namespace clean.
    cmd: helm uninstall pizza -n helm-practice
    check: { ran: '^helm uninstall pizza -n helm-practice$', ok: true }
---
<div class="box story"><div class="tag">The problem</div>You installed version 1.27. Now you want a new image. It might work, or an image typo might leave new Pods unable to start.</div>
<div class="box idea"><div class="tag">The big idea</div>Upgrade changes an existing release and adds a revision. Rollback uses an earlier revision’s configuration and creates another revision. It does not travel back in time for your database contents.</div>
<div class="cmd"><pre tabindex="0">helm upgrade pizza ./pizza-chart -n helm-practice --set image.tag=1.28 --wait --timeout 2m
helm history pizza -n helm-practice
helm rollback pizza 1 -n helm-practice --wait --timeout 2m</pre><button class="copy">Copy</button></div>
<p>Inspect history before choosing a revision. Here we use explicit rollback. Automatic failure handling and flags vary between Helm versions; check <code>helm upgrade --help</code>. Our chart keeps desired availability during rolling updates and requires space for one extra Pod.</p>
<div class="box keep"><div class="tag">Remember</div><ul><li>A release revision is different from a chart version and an image tag.</li><li>Rolling back manifests cannot undo a database migration or restore lost data.</li></ul></div>
