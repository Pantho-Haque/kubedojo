---
id: h4-plugins
title: 'Wasm plugins, post-renderers and chart v3'
emoji: "\U0001F9E9"
stage: 2
format: html
quiz:
  - q: 'Your Helm 3 pipeline runs <code>--post-renderer ./kustomize.sh</code>. In Helm 4 you…'
    options:
      - Wrap it as a post-renderer plugin and pass the plugin's name
      - Keep passing the script path
      - Remove it; Helm 4 has no post-rendering
    answer: 0
    why: 'Helm 4 made post-renderers a plugin type. --post-renderer now takes a plugin name, not a path to an executable.'
  - q: 'Should your team move its charts to apiVersion v3 now?'
    options:
      - No; v3 is experimental and v2 charts work unchanged
      - Yes; Helm 4 requires it
    answer: 0
    why: 'Chart v3 is behind HELM_EXPERIMENTAL_CHART_V3 and may change. Keep v2 for anything you ship.'
---
<div class="box story"><div class="tag">The problem</div>A Helm plugin used to be any program on your machine, running with all your permissions. Installing one from the internet meant trusting it completely.</div>
<div class="box idea"><div class="tag">The big idea</div>Helm 4 adds an optional <b>WebAssembly runtime</b> for plugins: a Wasm plugin runs sandboxed, with only what Helm gives it. Plugins now have types: <b>CLI</b> (new <code>helm</code> commands), <b>getter</b> (new ways to download charts) and <b>post-renderer</b> (rewrite the rendered YAML). Old executable plugins keep working.</div>
<div class="cmd"><pre tabindex="0">helm plugin list
helm template pizza ./pizza-chart --post-renderer my-kustomize-plugin</pre><button class="copy">Copy</button></div>
<p><b>Post-renderers:</b> in Helm 4 <code>--post-renderer</code> takes a plugin name. Helm 4 also passes hook resources through post-renderers. <b>Chart v3:</b> a new chart apiVersion is in early development. Try it with <code>HELM_EXPERIMENTAL_CHART_V3=1 helm create --chart-api-version=v3 demo</code>, and don't ship it yet.</p>
<div class="box keep"><div class="tag">Remember</div><ul><li>Plugin types: CLI, getter, post-renderer; Wasm optional but sandboxed.</li><li><code>--post-renderer &lt;plugin-name&gt;</code>, not a script path.</li><li>Charts: stay on v2.</li></ul></div>
