---
id: d-cache
title: 'Build cache: what must run again?'
emoji: ⚡
stage: 1
format: html
quiz:
  - q: 'Source changes, dependency file stays the same. A well-ordered build can…'
    options:
      - Reuse dependency installation
      - Skip copying the changed source
    answer: 0
    why: Copying source after installing dependencies limits needless rebuilds.
tasks:
  - text: Create `~/cache-lab` with `requirements.txt`, `app.py`, and a `Dockerfile` that installs dependencies before copying `app.py`.
    cmd: "mkdir -p ~/cache-lab && cd ~/cache-lab && printf 'flask==3.0\\n' > requirements.txt && printf 'print(\"v1\")\\n' > app.py && printf 'FROM python:3.13-slim\\nWORKDIR /app\\nCOPY requirements.txt .\\nRUN pip install --no-cache-dir -r requirements.txt\\nCOPY app.py .\\nCMD [\"python\", \"app.py\"]\\n' > Dockerfile"
    hint: 'Putting `COPY requirements.txt` and `RUN pip install` before `COPY app.py` keeps dependency layers above code edits.'
    check: { ran: 'Dockerfile', ok: true }
  - text: Build the first image as `cache-demo:v1`.
    cmd: docker build -t cache-demo:v1 .
    check: { ran: '^docker build\b.*cache-demo:v1', ok: true }
  - text: Change only `app.py` and rebuild as `cache-demo:v2`.
    cmd: "printf 'print(\"v2\")\\n' > app.py && docker build -t cache-demo:v2 ."
    hint: 'Only steps from `COPY app.py` onward depend on the changed file.'
    check: { ran: 'docker build\b.*cache-demo:v2', ok: true }
  - text: Remove both demo images.
    cmd: docker rmi cache-demo:v1 cache-demo:v2
    check: { ran: '^docker rmi\b.*cache-demo:v1', ok: true }
---
<div class="box idea"><div class="tag">The big idea</div>Docker can reuse unchanged build steps. Put slow dependency installation before frequently changing source files, when your project allows it.</div>
<details class="file"><summary>📄 Example for a Python app with dependencies</summary><pre tabindex="0">COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .</pre></details>
<details class="file"><summary>Common traps and useful edge cases</summary><ul><li>Changing an earlier step invalidates dependent later steps in that stage.</li><li><code>--no-cache</code> rebuilds steps; use <code>--pull</code> when you also want a refreshed base tag.</li><li>A remote package repository changing does not itself change the text of a cached RUN step. Pin dependencies and rebuild deliberately.</li><li>BuildKit cache mounts speed downloads without making the cache part of the final image. Cache is disposable, not a backup.</li></ul></details>
