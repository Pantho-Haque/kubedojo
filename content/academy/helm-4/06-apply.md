---
id: h4-apply
title: 'Old releases keep their apply method'
emoji: "\U0001F512"
stage: 1
format: html
quiz:
  - q: 'You upgrade a release that Helm 3 installed, using Helm 4 with no <code>--server-side</code> flag. How is it applied?'
    options:
      - Client-side, the method the release already uses
      - Server-side, because Helm 4 always uses it
      - It fails until you reinstall
    answer: 0
    why: 'Helm 4 follows the release''s previous apply method on upgrade and rollback. Releases from Helm 3 stay client-side until you pass --server-side.'
tasks:
  - text: Remove `pizza` so you can start a release the old way.
    cmd: helm uninstall pizza -n helm-practice
    hint: 'Already uninstalled? The error is fine: run the next task.'
    check: { ran: '^helm uninstall pizza -n helm-practice$' }
  - text: Install `pizza` with client-side apply, as a Helm 3 release would have been.
    cmd: helm install pizza ./pizza-chart --server-side=false
    check: { ran: '^helm install pizza \./pizza-chart --server-side=false$', out: 'client-side apply', ok: true }
  - text: Upgrade it with no flag. Helm keeps the release's method.
    cmd: helm upgrade pizza ./pizza-chart --set replicaCount=2 --set image.tag=1.28
    check: { ran: '^helm upgrade pizza \./pizza-chart --set replicaCount=2 --set image\.tag=1\.28$', out: 'client-side apply \(the method this release already uses', ok: true }
  - text: Move the release to server-side apply on purpose.
    cmd: helm upgrade pizza ./pizza-chart --set replicaCount=2 --set image.tag=1.28 --server-side
    check: { ran: '--server-side$', out: 'server-side apply \(you chose', ok: true }
---
<div class="box story"><div class="tag">The problem</div>You upgrade your laptop and CI to Helm 4. A hundred releases installed by Helm 3 are running. Switching all of them to a new apply method on the next deploy, silently, would be risky.</div>
<div class="box idea"><div class="tag">The big idea</div>Helm 4 <b>latches</b>: a new install uses server-side apply, but an upgrade or rollback uses whatever method the release already uses. Releases from Helm 3 therefore stay client-side. You switch one on purpose with <code>--server-side</code>, ideally first on staging.</div>
<div class="cmd"><pre tabindex="0">helm upgrade pizza ./pizza-chart -n helm-practice --server-side
helm upgrade pizza ./pizza-chart -n helm-practice --server-side=false</pre><button class="copy">Copy</button></div>
<p>Server-side apply is stricter. One known surprise: duplicate entries, such as the same environment variable listed twice in a container, are an error under SSA, while client-side apply let the later one win. Fix the chart, or keep that release client-side while you do.</p>
<div class="box keep"><div class="tag">Remember</div><ul><li>New install: server-side. Upgrade or rollback: the release's existing method.</li><li><code>--server-side</code> / <code>--server-side=false</code> chooses explicitly.</li></ul></div>
