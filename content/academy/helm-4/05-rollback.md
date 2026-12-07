---
id: h4-rollback
title: 'Undo failures with --rollback-on-failure'
emoji: ↩️
stage: 1
format: html
quiz:
  - q: 'A failed upgrade with <code>--rollback-on-failure</code> leaves which history?'
    options:
      - The failed revision, then a new revision that rolls back to the last good one
      - Only the last good revision, as if nothing happened
      - Nothing; the release is deleted
    answer: 0
    why: 'History is never rewritten. The failed attempt stays visible, and the rollback is one more revision.'
tasks:
  - text: Upgrade to a broken image with `--rollback-on-failure --wait` and watch Helm undo it.
    cmd: helm upgrade pizza ./pizza-chart --set image.tag=does-not-exist --rollback-on-failure --wait
    hint: 'Not installed? Run `helm install pizza ./pizza-chart` first.'
    check: { ran: '^helm upgrade pizza\b.*does-not-exist --rollback-on-failure --wait$', out: 'rolled back', ok: false }
  - text: Read the history. The failed revision and the automatic rollback are both there.
    cmd: helm history pizza
    check: { ran: '^helm history pizza$', out: 'Rollback to', ok: true }
  - text: Try the old Helm 3 flag `--atomic` and read the warning.
    cmd: helm upgrade pizza ./pizza-chart --set image.tag=does-not-exist --atomic
    check: { ran: '^helm upgrade pizza\b.*--atomic$', out: 'Flag --atomic has been deprecated' }
---
<div class="box story"><div class="tag">The problem</div>At 2 a.m. a deploy pipeline pushes a typo in an image tag. Nobody is awake to run <code>helm rollback</code>, so the app stays half-broken until morning.</div>
<div class="box idea"><div class="tag">The big idea</div><code>--rollback-on-failure</code> tells Helm: if this upgrade does not become ready in time, roll back to the last good revision yourself (for a failed install: uninstall it). It is the Helm 3 <code>--atomic</code> flag with a name that says what it does.</div>
<div class="cmd"><pre tabindex="0">helm upgrade pizza ./pizza-chart -n helm-practice --set image.tag=1.29 --rollback-on-failure --wait --timeout 3m
helm history pizza -n helm-practice</pre><button class="copy">Copy</button></div>
<p><code>--atomic</code> still works in Helm 4 and prints a deprecation warning. Rename it in your pipelines before a future Helm removes it. A rollback restores manifests, not data: a database migration that already ran stays run.</p>
<div class="box keep"><div class="tag">Remember</div><ul><li>CI upgrades: <code>--rollback-on-failure --wait --timeout …</code>.</li><li><code>--atomic</code> → <code>--rollback-on-failure</code>; the old name warns.</li></ul></div>
