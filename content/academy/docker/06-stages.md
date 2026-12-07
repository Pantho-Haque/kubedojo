---
id: d-stages
title: 'Build stages, secrets, and small images'
emoji: "\U0001F3D7️"
stage: 1
format: html
tasks:
  - text: Create `~/stages` with a two-stage `Dockerfile`. A `busybox` stage named `build` writes `index.html`; an `nginx` stage copies only that file.
    cmd: "mkdir -p ~/stages && cd ~/stages && printf 'FROM busybox AS build\\nWORKDIR /out\\nRUN echo \"<h1>pizza</h1>\" > index.html\\n\\nFROM nginx\\nCOPY --from=build /out/index.html /usr/share/nginx/html/index.html\\n' > Dockerfile"
    hint: '`AS build` names the first stage, and `COPY --from=build` picks a file out of it. Nothing else from that stage ends up in the image.'
    check: { ran: 'Dockerfile', ok: true }
  - text: Build it as `pizza:slim` and find the `COPY` step that reads from the first stage.
    cmd: docker build -t pizza:slim .
    check: { ran: '^docker build\b.*pizza:slim', out: 'COPY', ok: true }
  - text: Run it on port 8081 and fetch the page the build stage made.
    cmd: docker run -d --name slim -p 8081:80 pizza:slim && curl localhost:8081
    hint: 'Name in use? Remove the old one with `docker rm -f slim` first.'
    check: { ran: 'curl localhost:8081', out: 'pizza' }
  - text: Clean up the container and the image.
    cmd: docker rm -f slim && docker rmi pizza:slim
    check: { ran: 'docker rmi\b.*pizza:slim', ok: true }
---
<div class="box idea"><div class="tag">The big idea</div>A multi-stage build uses one stage to compile or prepare artifacts, then copies only what runtime needs into another stage.</div>
<details class="file"><summary>📄 The pattern, not a complete app</summary><pre tabindex="0">FROM golang:1.25 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /out/app .

FROM scratch
COPY --from=build /out/app /app
USER 10001:10001
ENTRYPOINT ["/app"]</pre></details>
<p>This pattern needs a compatible static binary. Real apps may also need CA certificates, timezone data, or other runtime files. A tiny image that cannot do its job is not an improvement.</p>
<details class="file"><summary>Common traps and useful edge cases</summary><ul><li>Do not pass build credentials through ARG, ENV, or COPY. Use BuildKit secret/SSH mounts, and ensure your build command does not print or copy the secret.</li><li>Deleting a copied secret in a later layer does not erase it from earlier image layers.</li><li>Minimal/distroless images may have no shell. Debug with logs, inspect, or a suitable debug image rather than assuming <code>sh</code> exists.</li></ul></details>
<div class="cmd"><pre tabindex="0">docker build --secret id=token,src=./token.txt .
# Dockerfile consumes it during one step:
# RUN --mount=type=secret,id=token your-tool --token-file /run/secrets/token</pre><button class="copy">Copy</button></div>
