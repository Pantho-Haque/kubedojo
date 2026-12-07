---
id: d-life
title: 'Run, stop, start, remove'
emoji: ▶️
stage: 0
format: html
quiz:
  - q: 'After stop then start, does the same container keep its writable files?'
    options:
      - 'Yes'
      - 'No'
    answer: 0
    why: 'Removal or replacement discards that layer, not an ordinary stop/start.'
tasks:
  - text: Start a container named `pizza-demo` from `nginx:1.28`, published on port 8080.
    cmd: docker run -d --name pizza-demo -p 127.0.0.1:8080:80 nginx:1.28
    hint: '`-d` detaches the container; `--name` lets you refer to it later.'
    check: { ran: '^docker run\b.*--name pizza-demo', ok: true }
  - text: Write a file inside the running container.
    cmd: "docker exec pizza-demo sh -c 'echo hello > /tmp/note'"
    hint: '`exec` runs a command inside a running container.'
    check: { ran: '^docker exec\b.*pizza-demo.*/tmp/note', ok: true }
  - text: Stop the container.
    cmd: docker stop pizza-demo
    hint: 'Run `docker ps -a` afterwards: a stopped container is listed as Exited.'
    check: { ran: '^docker stop\b.*pizza-demo', ok: true }
  - text: Start it again and read the file back. It is still there.
    cmd: docker start pizza-demo && docker exec pizza-demo cat /tmp/note
    hint: Stop keeps the writable layer, so the file survives.
    check: { ran: 'cat /tmp/note', out: 'hello' }
  - text: Remove the container for good.
    cmd: docker rm -f pizza-demo
    check: { ran: '^docker rm\b.*pizza-demo', ok: true }
---
<div class="cmd"><pre tabindex="0">docker run -d --name pizza-demo -p 127.0.0.1:8080:80 nginx:1.28
docker ps
docker stop pizza-demo
docker ps -a
docker start pizza-demo
docker rm -f pizza-demo</pre><button class="copy">Copy</button></div>
<p><code>run</code> creates a new container. <code>start</code> starts an existing stopped one. Stop keeps its writable layer; removal deletes that layer. A stopped container also keeps its name.</p>
<details class="file"><summary>Common traps and useful edge cases</summary><ul><li><code>--rm</code> removes the container after it exits; do not store important data in its writable layer.</li><li>A container stops when its main process exits. <code>-d</code> detaches your terminal; it does not keep a finished process alive.</li><li><code>exec</code> runs a command inside a running container. <code>attach</code> attaches to its main process; input or signals can affect it.</li></ul></details>
