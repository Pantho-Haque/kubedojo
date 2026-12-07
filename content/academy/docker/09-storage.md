---
id: d-storage
title: 'Writable layers, volumes, and bind mounts'
emoji: "\U0001F4BE"
stage: 2
format: html
quiz:
  - q: >-
      You remove a container using a named volume. Is that volume automatically
      erased?
    options:
      - 'Yes'
      - Normally no
    answer: 1
    why: >-
      Volume deletion is separate; Compose down -v can remove its project
      volumes.
tasks:
  - text: Create a named volume called `pizza-data`.
    cmd: docker volume create pizza-data
    check: { ran: '^docker volume create\b.*pizza-data', ok: true }
  - text: Start `db1` with `pizza-data` mounted at `/data` and write a file there.
    cmd: "docker run -d --name db1 -v pizza-data:/data nginx:1.28 && docker exec db1 sh -c 'echo slice-1 > /data/orders.txt'"
    hint: 'Name in use? Remove it first with `docker rm -f db1`.'
    check: { ran: '/data/orders\.txt', ok: true }
  - text: Remove `db1` completely.
    cmd: docker rm -f db1
    check: { ran: '^docker rm\b.*db1', ok: true }
  - text: Start a new container `db2` using `pizza-data` and read `/data/orders.txt` back.
    cmd: docker run -d --name db2 -v pizza-data:/data nginx:1.28 && docker exec db2 cat /data/orders.txt
    hint: 'The named volume survives container removal.'
    check: { ran: 'cat /data/orders\.txt', out: 'slice-1', ok: true }
  - text: Remove `db2` and delete the `pizza-data` volume.
    cmd: docker rm -f db2 && docker volume rm pizza-data
    check: { ran: '^docker rm\b.*db2.*docker volume rm\b.*pizza-data', ok: true }
---
<table><tr><th>Storage</th><th>Use it for</th><th>Lifetime</th></tr><tr><td>Writable container layer</td><td>Disposable files</td><td>Until that container is removed</td></tr><tr><td>Named volume</td><td>App/database data managed by Docker</td><td>Until explicitly removed</td></tr><tr><td>Bind mount</td><td>A chosen host path, often source code</td><td>The host path has its own lifetime</td></tr><tr><td>tmpfs</td><td>Temporary memory-backed files</td><td>Not persistent after the container stops</td></tr></table>
<details class="file"><summary>Common traps and useful edge cases</summary><ul><li>A mount hides files already present at its target path; they may not be gone from the image.</li><li>Linux permissions use numeric UIDs/GIDs. A non-root container may not be allowed to write a host directory.</li><li>Use read-only bind mounts when writing is unnecessary. Mounting a host directory can let the container modify host files.</li><li>A named volume is not a backup and does not automatically replicate to another machine.</li><li>A new empty volume can receive existing image contents at the mount target; an existing volume keeps its old contents.</li></ul></details>
