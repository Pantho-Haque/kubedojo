---
id: d-network
title: 'Ports, localhost, and service names'
emoji: "\U0001F50C"
stage: 2
format: html
quiz:
  - q: 'From web, how do you call api on the same Compose network?'
    options:
      - 'http://localhost:8080'
      - 'http://api:8000'
    answer: 1
    why: Use the service name and the port the app listens on inside its container.
tasks:
  - text: Create a user-defined Docker network named `pizza-net`.
    cmd: docker network create pizza-net
    check: { ran: '^docker network create\b.*pizza-net', ok: true }
  - text: Start `api` and `web` on `pizza-net`, publishing only `web` on port 8080.
    cmd: docker run -d --name api --network pizza-net nginx:1.28 && docker run -d --name web --network pizza-net -p 127.0.0.1:8080:80 nginx:1.28
    hint: 'Names or port in use? Run `docker rm -f web api` first.'
    check: { ran: '--name web\b.*--network pizza-net', ok: true }
  - text: Reach `web` from your terminal on `http://127.0.0.1:8080`.
    cmd: curl -s http://127.0.0.1:8080
    check: { ran: '^curl\b.*8080', out: 'nginx', ok: true }
  - text: Reach `api` by its container name from inside `web`.
    cmd: docker exec web curl -s http://api
    hint: 'On a shared user-defined network, containers reach each other by name on their container port.'
    check: { ran: '^docker exec\b.*web\b.*http://api', out: 'nginx', ok: true }
  - text: Remove both containers.
    cmd: docker rm -f web api
    check: { ran: '^docker rm\b.*web', ok: true }
---
<div class="box idea"><div class="tag">The big idea</div>A published port maps a host address/port to a container port. Inside a container, localhost refers to that container—not another service or your laptop.</div>
<div class="flow"><span>Laptop localhost:8080</span>→<span>Published port</span>→<span>web:8000</span>→<span>api:8000 on the shared network</span></div>
<details class="file"><summary>Common traps and useful edge cases</summary><ul><li>The app generally needs to listen on <code>0.0.0.0</code> inside the container to accept connections arriving through its network interface.</li><li><code>-p 127.0.0.1:8080:8000</code> limits host publication to loopback. Omitting the host address commonly publishes on all interfaces.</li><li>Compose creates a project network with DNS service names. Use <code>api:8000</code> between services, not the host-published port.</li><li>Two containers cannot bind the same host address/port. EXPOSE alone does not publish a port.</li><li><code>host.docker.internal</code> is useful on Docker Desktop; native Linux may need explicit host-gateway configuration. Do not assume Desktop and Linux networking are identical.</li></ul></details>
