---
id: h4-oci
title: 'Pin a chart by digest'
emoji: "\U0001F4CC"
stage: 2
format: html
quiz:
  - q: 'Why install by digest instead of by version?'
    options:
      - A version tag can be pushed again with different content; a digest names exact bytes
      - Digests download faster
      - Versions are not allowed in OCI registries
    answer: 0
    why: 'Tags and versions are labels that can move. The sha256 digest is computed from the content, so Helm refuses a chart whose content differs.'
tasks:
  - text: Try to log in with a full URL, the way some Helm 3 scripts did.
    cmd: helm registry login https://registry.example.com/charts
    check: { ran: '^helm registry login https://', out: 'domain name only', ok: false }
  - text: Log in with just the registry's domain name.
    cmd: helm registry login registry.example.com
    check: { ran: '^helm registry login registry\.example\.com$', out: 'Login Succeeded', ok: true }
  - text: Remove the old release so `pizza` is free again.
    cmd: helm uninstall pizza -n helm-practice
    hint: 'Already uninstalled? The error is fine: run the next task.'
    check: { ran: '^helm uninstall pizza -n helm-practice$' }
  - text: Install with a digest that does not match. Helm refuses.
    cmd: helm install pizza oci://registry.example.com/charts/pizza-chart@sha256:0000000000000000000000000000000000000000000000000000000000000000
    check: { ran: '@sha256:0{64}$', out: 'digest mismatch', ok: false }
  - text: Install with the right digest.
    cmd: helm install pizza oci://registry.example.com/charts/pizza-chart@sha256:4f9a1c27e8b05d3a6c91f2e7b84d0a5c3e19f6b2d78a04c5e9b31f60d2a87c4e
    check: { ran: '@sha256:4f9a1c27', out: 'STATUS: deployed', ok: true }
---
<div class="box story"><div class="tag">The problem</div>Your pipeline installs <code>pizza-chart</code> version 0.1.0 from a registry. Someone pushes a different chart under the same version. Next deploy, production gets code nobody reviewed.</div>
<div class="box idea"><div class="tag">The big idea</div>OCI registries name every artifact by a <b>digest</b>, a sha256 of its bytes. Helm 4 installs by digest: <code>oci://…/chart@sha256:…</code>. If the bytes don't match, nothing is installed.</div>
<div class="cmd"><pre tabindex="0">helm registry login registry.example.com
helm push pizza-chart-0.1.0.tgz oci://registry.example.com/charts
helm install pizza oci://registry.example.com/charts/pizza-chart@sha256:&lt;digest from push&gt;</pre><button class="copy">Copy</button></div>
<p><code>helm push</code> prints the digest. Keep it next to your deploy config, the way you pin container images. In Helm 4, <code>helm registry login</code> takes the domain name only, so scripts that pass a full URL must change.</p>
<div class="box keep"><div class="tag">Remember</div><ul><li><code>@sha256:</code> pins exact chart bytes; a mismatch installs nothing.</li><li><code>helm registry login registry.example.com</code>: domain only.</li></ul></div>
