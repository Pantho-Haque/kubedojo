---
id: d-startup
title: Started is not ready
emoji: ⏳
stage: 3
format: html
quiz:
  - q: Short-form depends_on alone guarantees a database can answer queries?
    options:
      - 'Yes'
      - 'No'
    answer: 1
    why: >-
      Started does not necessarily mean ready; use a suitable health check and
      resilient app behavior.
tasks:
  - text: Create `~/startup-lab/compose.yaml` with `web` depending on `api`, and start both services.
    cmd: "mkdir -p ~/startup-lab && cd ~/startup-lab && printf 'services:\\n  api:\\n    image: nginx:1.28\\n  web:\\n    image: nginx:1.28\\n    ports: [\"127.0.0.1:8080:80\"]\\n    depends_on: [api]\\n' > compose.yaml && docker compose up -d"
    hint: 'Port 8080 busy? Run `docker compose down` or remove leftover containers first.'
    check: { ran: 'docker compose up -d', ok: true }
  - text: Check `docker compose ps` and reach `web` on `http://127.0.0.1:8080`.
    cmd: docker compose ps && curl -s http://127.0.0.1:8080
    check: { ran: 'curl\b.*8080', out: 'nginx', ok: true }
  - text: Reach `api` from inside `web` using the service name.
    cmd: docker compose exec web curl -s http://api
    check: { ran: '^docker compose exec web curl\b.*http://api', out: 'nginx', ok: true }
  - text: Take the stack down.
    cmd: docker compose down
    check: { ran: '^docker compose down', ok: true }
---
<div class="box story"><div class="tag">The problem</div>Your web container starts immediately. The API is still preparing. The first request fails even though both containers say “running”.</div>
<div class="box idea"><div class="tag">The big idea</div>Short-form depends_on orders startup. A health check plus condition: service_healthy waits for a dependency to pass its check before starting the dependent service.</div>
<details class="file"><summary>Common traps and useful edge cases</summary><p>This is startup coordination, not continuous supervision. If the API fails later, Compose does not automatically restart every dependent service. Apps must handle temporary failures. A successful health check only proves what its check actually tested.</p></details>
