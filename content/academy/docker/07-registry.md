---
id: d-registry
title: 'Tags, digests, registries, and platforms'
emoji: "\U0001F30D"
stage: 1
format: html
quiz:
  - q: You pull a new version of a tag. What happens to a running container?
    options:
      - It instantly updates
      - It keeps its current image until replaced
    answer: 1
    why: A running container does not change its image under its feet.
tasks:
  - text: Start a local registry container on port 5000 and pull `alpine:3.20`.
    cmd: docker run -d --name local-reg -p 5000:5000 registry:2 && docker pull alpine:3.20
    hint: 'Name or port in use? Remove it first with `docker rm -f local-reg`.'
    check: { ran: 'docker run\b.*local-reg', ok: true }
  - text: Tag `alpine:3.20` for the local registry as `localhost:5000/pizza:v1`.
    cmd: docker tag alpine:3.20 localhost:5000/pizza:v1
    check: { ran: '^docker tag\b.*localhost:5000/pizza:v1', ok: true }
  - text: Push `localhost:5000/pizza:v1` to the local registry.
    cmd: docker push localhost:5000/pizza:v1
    check: { ran: '^docker push\b.*localhost:5000/pizza:v1', out: 'Pushed', ok: true }
  - text: Clean up the registry container and local tag.
    cmd: docker rm -f local-reg && docker rmi localhost:5000/pizza:v1
    check: { ran: '^docker rm\b.*local-reg', ok: true }
---
<div class="cmd"><pre tabindex="0">docker tag pizza:dev YOUR_USER/pizza:v1
docker login
docker push YOUR_USER/pizza:v1
docker pull YOUR_USER/pizza:v1</pre><button class="copy">Copy</button></div>
<p>Replace <code>YOUR_USER</code> with your registry namespace. A tag is a movable name; a digest identifies immutable content. Pulling a newer image does not replace already-running containers.</p>
<details class="file"><summary>Common traps and useful edge cases</summary><ul><li><code>latest</code> is just a tag; it is not a freshness guarantee.</li><li>Apple Silicon commonly uses arm64; many servers use amd64. An <code>exec format error</code> may indicate the wrong architecture or an invalid executable script.</li><li><code>docker buildx build --platform linux/amd64,linux/arm64 --push -t YOUR_USER/pizza:v1 .</code> publishes a multi-platform image when your builder supports it. Emulation can be slower.</li><li>Pin release images, scan them, and rebuild for fixes. Pinning a digest improves reproducibility but does not apply future security updates automatically.</li></ul></details>
