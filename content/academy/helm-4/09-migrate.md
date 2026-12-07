---
id: h4-migrate
title: 'Move your scripts from Helm 3'
emoji: "\U0001F69A"
stage: 3
format: html
quiz:
  - q: 'What is the safest first step when moving production to Helm 4?'
    options:
      - Run your normal deploy with Helm 4 on staging and read every warning
      - Reinstall every release with --server-side
      - Convert charts to apiVersion v3
    answer: 0
    why: 'Existing releases keep client-side apply, so a staging run shows renamed-flag warnings and plugin issues without changing how objects are applied.'
tasks:
  - text: Make sure `pizza` is installed (skip the error if it already is).
    cmd: helm install pizza ./pizza-chart
    check: { ran: '^helm install pizza \./pizza-chart$' }
  - text: Run an old Helm 3 style `--force` upgrade and read what Helm 4 says.
    cmd: helm upgrade pizza ./pizza-chart --set replicaCount=2 --set image.tag=1.28 --force
    check: { ran: '--force$', out: 'use --force-replace instead', ok: true }
  - text: Uninstall `pizza` to leave the practice namespace clean.
    cmd: helm uninstall pizza -n helm-practice
    check: { ran: '^helm uninstall pizza -n helm-practice$', ok: true }
---
<p class="lead">Helm 4 keeps most Helm 3 commands working, so the move is mostly search-and-replace plus one staging run. Tick each step as you do it on your own machine.</p>
<label class="task"><input type="checkbox" data-task="h4-install"><span>Install Helm 4 next to Helm 3 and check the version</span></label><div class="cmd"><pre tabindex="0">brew upgrade helm
helm version --short</pre><button class="copy">Copy</button></div>
<label class="task"><input type="checkbox" data-task="h4-flags"><span>Rename flags in CI: <code>--atomic</code> → <code>--rollback-on-failure</code>, <code>--force</code> → <code>--force-replace</code></span></label><div class="cmd"><pre tabindex="0">grep -rnE -- '--atomic|--force( |$)' .github/ ci/ scripts/</pre><button class="copy">Copy</button></div>
<label class="task"><input type="checkbox" data-task="h4-login"><span>Change <code>helm registry login</code> lines to the domain name only</span></label>
<label class="task"><input type="checkbox" data-task="h4-post"><span>Turn any <code>--post-renderer ./script</code> into a post-renderer plugin</span></label>
<label class="task"><input type="checkbox" data-task="h4-plugins"><span>List your plugins and check each still loads: <code>helm plugin list</code></span></label>
<label class="task"><input type="checkbox" data-task="h4-staging"><span>Deploy to staging with Helm 4 and read every warning; existing releases stay client-side</span></label>
<label class="task"><input type="checkbox" data-task="h4-ssa"><span>Switch one staging release to <code>--server-side</code>, watch for conflicts, then decide for the rest</span></label>
<div class="box keep"><div class="tag">Remember</div><ul><li>Renames warn; removed things fail. Run once on staging and read the output.</li><li>Plan the move before Helm 3's security support ends on February 10, 2027.</li></ul></div>
