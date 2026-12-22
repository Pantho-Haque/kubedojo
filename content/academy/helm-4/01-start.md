---
id: h4-start
title: 'Start here: Helm 4 in one page'
emoji: ⛵
stage: 0
format: html
quiz:
  - q: 'Your Helm 3 charts (<code>apiVersion: v2</code>) and Helm 4…'
    options:
      - They install unchanged
      - They must be rewritten as apiVersion v3 first
      - They only work with --server-side=false
    answer: 0
    why: 'Helm 4 keeps v2 charts working unchanged. Chart apiVersion v3 is experimental.'
---
<p class="lead">Helm 4 came out in November 2025, ten years after Helm began. Charts, values and releases mean exactly what they meant in Helm 3. What changed is how Helm applies objects to the cluster, how it waits, a few flag names, and plugins.</p>
<div class="box idea"><div class="tag">The big idea</div>If you know Helm 3, you already know 90% of Helm 4. This course is the other 10%: the parts that change what your cluster sees, and the parts that break old scripts.</div>
<p><b>Before starting:</b> the Helm 3 course, or the words chart, values, release and revision. New to Helm? Start with <a href="/academy/helm-3">Helm 3</a>.</p>
<div class="worlds">
<div><b>Compare · lesson 2</b><span>Helm 2, 3 and 4 side by side: what moved, what was renamed, what was removed.</span><button class="map-button" data-go="h4-compare">See the differences</button></div>
<div><b>1 · Release safely · lessons 3–6</b><span>Install with server-side apply, wait with kstatus, undo failures automatically.</span><button class="map-button" data-go="h4-install">Install with Helm 4</button></div>
<div><b>2 · Registries and plugins · lessons 7–8</b><span>Pin a chart by digest, log in to a registry, and meet Wasm plugins.</span><button class="map-button" data-go="h4-oci">Pin a chart</button></div>
<div><b>3 · Move from Helm 3 · lessons 9–10</b><span>The checklist for your CI scripts and your laptop.</span><button class="map-button" data-go="h4-migrate">Plan the move</button></div>
</div>
<p>The terminal on the right is a Helm 4 practice cluster with one chart, <code>pizza-chart</code>. It keeps its state from lesson to lesson.</p>
<div class="box keep"><div class="tag">Remember</div><ul><li>Same charts, same concepts. New: server-side apply, kstatus waiting, renamed flags, Wasm plugins.</li><li>Helm 3 bug fixes ended with its last release on September 9, 2026; it gets security fixes only until February 10, 2027.</li></ul></div>
