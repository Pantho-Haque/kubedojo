// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// docker 29 and docker compose. Also exports pieces kubectl.js shares: ps tables, and what a container's own log lines mean.

// ps / top inside a container (docker exec ... ps, kubectl exec ... -- ps)
export const PS_TABLES = [
  { head: ['USER', 'PID', '%CPU', '%MEM', 'VSZ', 'RSS', 'TTY', 'STAT', 'START', 'TIME', 'COMMAND'], title: 'A process in the container', cols: {
    USER: 'The user the process runs as. Containers often run as `root` unless the image sets a user.', PID: 'Process id **inside the container**: the first process is PID 1, the one `docker stop` signals.',
    '%CPU': 'Share of CPU time the process has used.', '%MEM': 'Share of the memory the process uses.', VSZ: 'Virtual memory size, in KiB.', RSS: 'Resident memory: what is really in RAM, in KiB.', TTY: 'Terminal the process is attached to. `?` means none.',
    STAT: 'Process state: `S` sleeping, `R` running, `Z` zombie; `s` session leader, `+` foreground.', START: 'When the process started.', TIME: 'CPU time used so far.', COMMAND: 'The command line of the process.' } },
  { head: ['PID', 'USER', 'TIME', 'COMMAND'], title: 'A process in the container', cols: {
    PID: 'Process id **inside the container**: the first process is PID 1, the one `docker stop` signals.', USER: 'The user the process runs as.', TIME: 'CPU time used so far.', COMMAND: 'The command line of the process (BusyBox `ps`).' } },
  { head: ['UID', 'PID', 'PPID', 'C', 'STIME', 'TTY', 'TIME', 'CMD'], title: 'A process of the container, seen from the host', cols: {
    UID: 'User that owns the process.', PID: 'Process id as the **host** sees it (inside the container the same process has a different PID).', PPID: 'Parent process id.', C: 'CPU usage, as a percentage.',
    STIME: 'When the process started.', TTY: 'Terminal attached to the process. `?` means none.', TIME: 'CPU time used so far.', CMD: 'The command line of the process.' } },
];

// The nearest line above with a smaller indent, as its key: the parent of a YAML/JSON line (`Networks`, `ports`…).
export function parentKey(out, i) {
  const ind = s => s.length - s.trimStart().length, me = ind(out[i].text);
  for (let j = i - 1; j >= 0; j--) { const t = out[j].text; if (!t.trim()) continue; if (ind(t) < me) { const m = /^\s*(?:- )?"?([^":\s][^":]*?)"?:/.exec(t); return m ? m[1] : null; } }
  return null;
}
// Output that belongs to another command of a line like `docker run … && curl …`, or to the end of a pipe.
const OTHER = { curl: 'the body of the HTTP response `curl` received (`-s` hides its progress meter): here, what the server sent back for your request.', cat: 'the contents of the file `cat` printed.', echo: 'the text `echo` printed.', ls: 'the file names `ls` listed.',
  grep: 'the lines `grep` let through, the ones that match its pattern.', awk: 'what `awk` picked out of each line.', head: 'the first lines `head` kept.', tail: 'the last lines `tail` kept.', wc: 'the count `wc` produced.', sort: 'the sorted lines.', uniq: 'the lines with repeats collapsed (`-c` also counts them).',
  jq: 'the JSON `jq` filtered or reshaped.', base64: 'the text `base64` encoded or decoded.', sed: 'the text `sed` rewrote or selected.', tee: 'the text `tee` copies to a file while passing it on.', cut: 'the columns `cut` selected.', tr: 'the text `tr` transformed.', xargs: 'what the command run by `xargs` printed.', sleep: 'nothing: `sleep` only waits.' };
export function partOf(c, mine) {
  const stages = c.split(/\s*(?:&&|\|\||;|\|)\s*/).map(x => x.trim()).filter(Boolean).map(x => x.replace(/^(?:\w+=\S*\s+)+/, ''));
  const others = stages.filter(x => !mine.test(x)); if (!others.length) return null;
  const pipe = /\|(?!\|)/.test(c), last = others[others.length - 1], w = last.split(/\s+/)[0].replace(/^.*\//, '');
  const what = OTHER[w]; const text = (pipe ? 'The line went through the pipe `' + last + '`. ' : 'Your line ran several commands (`' + c.slice(0, 90) + (c.length > 90 ? '…' : '') + '`), and this is the output of `' + last.slice(0, 60) + '`. ') + (what ? 'It is ' + what : 'Read it as the output of that command.');
  return { title: 'Output of another command in the line', body: text };
}
const NGINX_LEVEL = 'The log level: `notice` is routine, `warn` and `error` need a look';
// A line a container wrote to stdout or stderr (docker logs, kubectl logs), when we recognise the program. null otherwise.
export function containerLine(t) {
  let m;
  if (/^\/docker-entrypoint\.sh: \/docker-entrypoint\.d\/ is not empty/.test(t)) return 'The official nginx image\'s start script: it found scripts in `/docker-entrypoint.d/` and will run them before starting nginx.';
  if (/^\/docker-entrypoint\.sh: Configuration complete; ready for start up/.test(t)) return 'The nginx image\'s start script has finished its set-up; nginx itself starts next.';
  if (/^\/docker-entrypoint\.sh: /.test(t)) return 'A message from the official nginx image\'s start script (`/docker-entrypoint.sh`), which prepares the config before nginx starts.';
  if ((m = /^\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d \[(\w+)\] (\d+)#(\d+): (.*)$/.exec(t))) return `An nginx error-log line: date, time, \`[${m[1]}]\` (${NGINX_LEVEL}), process#thread \`${m[2]}#${m[3]}\`, then the message: ${/start worker process/.test(m[4]) ? 'nginx started its worker processes and is ready for requests.' : /nginx\/\d/.test(m[4]) ? 'the nginx version that is starting.' : 'what nginx is reporting.'}`;
  if (/^\S+ - \S* \[[^\]]+\] "[A-Z]+ \S+ HTTP\/[\d.]+" \d{3} /.test(t)) return 'An nginx **access log** line, one per request: client IP, user, time, the request (`"GET / HTTP/1.1"`), the status code (`200` = OK), bytes sent, referrer and the client program (`curl/…`).';
  if (/^PostgreSQL init process complete; ready for start up\.?$/.test(t)) return 'The postgres image\'s start script finished creating the database; the server starts next.';
  if (/database system is ready to accept connections/.test(t)) return 'PostgreSQL is up and accepting connections: clients can connect now.';
  if (/^Error: Database is uninitialized and superuser password is not specified\.?$/.test(t)) return 'The postgres image refuses to start without a superuser password. Set `POSTGRES_PASSWORD` (with `-e` in Docker, `env:` in the pod) and start again.';
  if (/^\s+You must specify POSTGRES_PASSWORD/.test(t)) return 'The postgres image needs the `POSTGRES_PASSWORD` environment variable (a non-empty value), or it exits straight away.';
  return null;
}

const LINES = [
    // pulling and pushing
    [/^Unable to find image '(.+)' locally$/, '`docker run` found no copy of `$1` on this machine and is about to pull it from the registry. Normal the first time.'],
    [/^(\S+): Pulling from (\S+)$/, 'Docker is pulling `$2` (tag `$1`): the registry sends the image as layers.'],
    [/^Digest: (sha256:[0-9a-f]+)$/, 'The content hash of the image you pulled. Unlike a tag it never changes, so `name@sha256:…` always means these exact bytes.'],
    [/^Using default tag: latest$/, 'You gave no tag, so Docker uses `latest`. That is just a tag name, not "the newest": pin a version like `nginx:1.28` for repeatable pulls.'],
    [/^docker\.io\/(?:library\/)?(\S+)$/, 'The full name of the image Docker now has: registry `docker.io` (Docker Hub), `library/` for official images, then `$1`.'],
    [/^Status: Downloaded newer image for (.+)$/, 'Pull finished: `$1` is now stored locally.'],
    [/^Status: Image is up to date for (.+)$/, 'You already had the latest image for `$1`: nothing to download.'],
    [/^[0-9a-f]{12}: (Pull complete|Already exists|Download complete|Pushed|Layer already exists|Waiting|Preparing|Pushing.*|Mounted from .*)$/, 'One layer of the image (its first 12 hash characters): `$1`. Images are stacks of layers, and Docker only transfers the ones the other side lacks.'],
    [/^The push refers to repository \[(.+)\]$/, '`docker push` is uploading to `$1`. The name must start with the registry\'s host (or your Docker Hub user).'],
    [/^(\S+): digest: (sha256:[0-9a-f]+) size: (\d+)$/, 'Push finished: tag `$1` now points to the manifest with digest `$2` (`$3` bytes).'],
    [/^An image does not exist locally with the tag: (.+)$/, 'You tried to push `$1`, but no local image has that name. Build or tag it first (`docker tag SOURCE $1`).'],
    [/^denied: requested access to the resource is denied$/, 'The registry refused the push: you are not logged in (`docker login`) or the repository is not yours. The image name must start with your username or registry.'],
    [/^Login Succeeded$/, 'The registry accepted your credentials; Docker stored them (in `~/.docker/config.json` or a credential helper).'],
    [/^WARNING! Using --password via the CLI is insecure/, 'Typing the password on the command line leaves it in your shell history and the process list. Use `--password-stdin` instead.'],
    // removing
    [/^Untagged: (.+)$/, 'The name `$1` was removed from the image. The image\'s layers stay until no other name points to them.'],
    [/^Deleted: (sha256:[0-9a-f]+)$/, 'The image itself (`$1`) and its unused layers were deleted from disk.'],
    [/^Deleted Containers:$/, '`docker system prune` removed these stopped containers.'],
    [/^Total reclaimed space: (.+)$/, 'The disk space the prune freed: `$1`.'],
    [/^[0-9a-f]{64}$/, 'The full 64-character id of the new container (`docker run -d`, `docker create`) or network. Docker normally shows only its first 12 characters.'],
    // errors
    [/^Error response from daemon: No such container: (.+)$/, 'The Docker daemon has no container named or numbered `$1`. Check the spelling with `docker ps -a` (add `-a`: stopped containers count too).'],
    [/^Error response from daemon: No such image: (.+)$/, 'No local image named `$1`. See what you have with `docker images`, or pull it first.'],
    [/^Error response from daemon: pull access denied for (\S+), repository does not exist or may require/, 'The registry has no repository `$1` you can read: a typo in the name, a private image, or you are not logged in (`docker login`).'],
    [/^(?:docker: )?Error response from daemon: pull access denied for (\S+?),/, 'The registry has no repository `$1` you can read: a typo in the name, a private image, or you are not logged in (`docker login`).'],
    [/^(?:docker: )?Error response from daemon: Conflict\. The container name "(.+?)" is already in use/, 'A container named `$1` already exists (running or stopped). Names are unique: remove it with `docker rm -f`, or choose another name.'],
    [/^(?:docker: )?Error response from daemon: driver failed programming external connectivity on endpoint (\S+).*Bind for (\S+) failed: port is already allocated/, 'Container `$1` could not publish `$2`: another container or program already uses that host port. Pick another host port with `-p`.'],
    [/^Bind for (\S+) failed: port is already allocated/, 'Something already listens on `$1`, so the port cannot be published. Stop it or use another host port.'],
    [/^Error response from daemon: cannot remove container "(.+?)": container is running/, 'You cannot remove a running container: `docker stop` it first, or force it with `docker rm -f`.'],
    [/^Error response from daemon: container (\S+) is not running$/, 'The container `$1` is stopped, so you cannot `exec` into it or read its live state. Start it with `docker start`.'],
    [/^Error: No such object: (.+)$/, '`docker inspect` found no container, image or volume called `$1`.'],
    [/^"docker (\S+)" requires at least (\d+) argument/, '`docker $1` needs at least $2 argument(s), for example an image or container name. The usage text follows.'],
    [/^docker: '(\S+)' is not simulated in the playground/, 'This practice terminal does not implement `docker $1`; real Docker does. The simulated commands are listed by `docker --help`.'],
    [/^docker network: only ls, create, connect are simulated$/, 'The practice terminal implements only `docker network ls`, `create` and `connect`; real Docker has `inspect`, `rm` and more.'],
    [/^docker compose: "(\S+)" is not simulated \(supported: /, 'The practice terminal does not implement `docker compose $1`; real Compose does. The line lists what it can do.'],
    [/^no configuration file provided: not found$/, '`docker compose` looks for `compose.yaml` (or `docker-compose.yml`) in this folder and up, and found none. `cd` to the project, or pass `-f FILE`.'],
    [/^\(create compose\.yaml in this folder, or pass -f FILE\)$/, 'How to fix it: write a `compose.yaml` here, or point at one with `-f`.'],
    [/^service "(.+)" is not running$/, '`docker compose exec` needs the service `$1` to be running. Start it with `docker compose up -d`.'],
    [/^sh: (\S+): not found$/, 'The program `$1` does not exist inside the container: slim images carry only what they need. Install it in the image or use another command.'],
    [/^ERROR: failed to solve: failed to read dockerfile: open (\S+): no such file or directory$/, '`docker build` found no `$1` in the build context (the folder you gave, `.` is the current one). Check where you are with `pwd`, or point at the file with `-f`.'],
    [/^ERROR: failed to solve: failed to compute cache key: failed to calculate checksum of ref: "(.+)": not found$/, 'A `COPY` or `ADD` step names `$1`, which is not in the build context (or is excluded by `.dockerignore`).'],
    [/^ERROR: failed to solve: /, 'BuildKit stopped the build: the text after "failed to solve" is the reason, usually a Dockerfile problem or a missing file.'],
    [/^docker: Error response from daemon: /, '`docker run` failed because the Docker daemon refused: the text after the colon says why.'],
    [/^Unable to find image '.+' locally$/, 'The image is not on this machine yet, so Docker pulls it.'],
    // build output
    [/^\[\+\] Building\b/, 'BuildKit (the builder behind `docker build`) started. Each line below is one step, with how long it took.'],
    [/^\s*=> \[internal\] load build definition from (\S+)/, 'BuildKit read your `$1`.'],
    [/^\s*=> \[internal\] load metadata for (\S+)/, 'BuildKit asked the registry about the base image `$1` (its tag and platform).'],
    [/^\s*=> \[internal\] load \.dockerignore/, 'BuildKit read `.dockerignore`: the files it lists never enter the build context.'],
    [/^\s*=> \[internal\] load build context/, 'BuildKit sent the files of the build context (the folder you passed) to the builder.'],
    [/^\s*=> CACHED \[(\d+)\/(\d+)\] (.+?)\s+0\.0s$/, 'Step $1 of $2, `$3`, was reused from the build cache: nothing re-ran. A change in an earlier step invalidates the cache from that step on.'],
    [/^\s*=> \[(?:\S+ )?(\d+)\/(\d+)\] FROM (\S+)/, 'Step $1 of $2: `FROM` starts from the base image `$3`.'],
    [/^\s*=> \[(?:\S+ )?(\d+)\/(\d+)\] (WORKDIR|COPY|ADD|RUN|ENV|USER|EXPOSE|CMD|ENTRYPOINT|ARG|LABEL|VOLUME) (.+?)(?:\s+\d+\.\ds)?$/, 'Step $1 of $2: the Dockerfile instruction `$3 $4`. Each instruction makes a cached layer; the number on the right is how long it took.'],
    [/^\s*=> exporting to image/, 'BuildKit is writing the finished layers out as an image.'],
    [/^\s*=> => naming to (\S+)/, 'The image got its name and tag: `$1`.'],
    [/^\s*=> => writing image (sha256:[0-9a-f]+)/, 'The image was written; `$1` is its id.'],
    // compose
    [/^\[\+\] (Stopping|Restarting|Removing|Pulling) (\d+)\/(\d+)$/, '`docker compose` progress: $1, $2 of $3 done.'],
    [/^\[\+\] Running (\d+)\/(\d+)$/, '`docker compose` finished $1 of $2 actions (networks, volumes, containers).'],
    [/^\s*[✔✘] (Network|Volume|Container|Image) "?(\S+?)"?\s+(Created|Started|Running|Stopped|Removed|Healthy|Built|Pulled|Recreated|Waiting|Starting|Stopping|Removing|Error)\b/, 'Compose `$3` the $1 `$2`. `Created` is new, `Running` means it was already up and was left alone, `Healthy` means its health check passed, `Error` means it failed (the text says why).'],
    [/^\s*✘ Container (\S+)\s+Error/, 'Compose could not start container `$1`: the message after `Error` says why (a port already in use, a missing image…).'],
    [/^(\S+?)-(\d+)\s+\| (.*)$/, 'A log line from `$1` (container `$1-$2`): compose prefixes each line with the container so interleaved logs stay readable. The text after `|` is what the program printed.'],
    // misc
    [/^\(following… new lines would appear here; Ctrl-C stops\)$/, '`docker logs -f` keeps the command open and prints new log lines as they arrive. In a real terminal you stop it with Ctrl-C.'],
    [/^\(Pulling does not touch running containers: rm and run again to switch\.\)$/, 'A running container keeps using the image it started from. To run the new image, remove the container and `docker run` again.'],
    [/^Docker (\d+\.\d+\.\d+) is running$/, 'Your `--format` template filled in the server version: Docker Engine $1 is up, so the CLI can reach it.'],
    [/^Server:$/, 'The "Server" part of `docker info`: facts about the Docker Engine (daemon) the CLI is talking to.'],
    [/^\s*Server Version: (.+)$/, 'The Docker Engine version: $1.'],
    [/^\s*Total Memory: (.+)$/, 'Memory available to Docker (to the VM, on Docker Desktop): $1.'],
    [/^\s*CPUs: (\d+)$/, 'CPUs available to Docker: $1.'],
    [/^\s*Name: (.+)$/, 'The host name of the Docker engine: `$1`.'],
];

export default {
  id: 'docker',
  cmd: /\bdocker\b/, // also `cd stack && docker compose up`
  tables: [
    { head: ['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES'], title: 'A container', cols: {
      'CONTAINER ID': 'A short id (the first 12 characters of the full 64-character id). Any command that takes a container accepts it, or the name.',
      IMAGE: 'The image the container was created from.', COMMAND: 'The command the container runs, cut short with `…`. It comes from the image\'s `ENTRYPOINT`/`CMD` unless you override it.', CREATED: 'How long ago the container was created (not when it last started).',
      STATUS: { what: 'The container\'s state, and for how long.', values: [
        [/^Up .*\(unhealthy\)/, 'Running, but its `HEALTHCHECK` is failing: look at `docker inspect` and `docker logs`.'], [/^Up .*\(health: starting\)/, 'Running; the health check has not passed yet.'], [/^Up .*\(healthy\)/, 'Running and its health check passes.'],
        [/^Up /, 'Running (the time is how long since it last started).'], [/^Exited \(0\)/, 'Stopped after finishing normally (exit code 0).'], [/^Exited \((137)\)/, 'Stopped by SIGKILL (exit code 137): `docker kill`, a `docker stop` that timed out, or the kernel out-of-memory killer.'],
        [/^Exited \((143)\)/, 'Stopped by SIGTERM (exit code 143), the signal `docker stop` sends.'], [/^Exited \((\d+)\)/, 'Stopped with exit code $1: non-zero means the program failed. Read `docker logs NAME`.'],
        [/^Created/, 'Created but never started.'], [/^Restarting/, 'Crashed and Docker is restarting it (`--restart` policy): read `docker logs`.'], [/^Paused/, 'Paused: its processes are frozen.'], [/^Dead/, 'Docker could not remove it cleanly.'] ] },
      PORTS: { what: 'Ports the container listens on and how they reach your machine.', values: [
        [/->/, '`HOST_IP:HOST_PORT->CONTAINER_PORT/proto`: traffic to that host port is forwarded into the container (`-p`). `0.0.0.0` means every network interface, `127.0.0.1` only your own machine.'],
        [/^\d+(?:\/\w+)?$/, 'The image declares this port (`EXPOSE`) but it is not published: nothing outside Docker can reach it. Publish with `-p`.'] ] },
      NAMES: 'The container\'s name (`--name`, or a random one like `quirky_hopper`).' } },
    { head: ['REPOSITORY', 'TAG', 'IMAGE ID', 'CREATED', 'SIZE'], title: 'An image', cols: {
      REPOSITORY: 'The image name, usually `registry/user/name`; `docker.io/library/` is left out for official images.', TAG: 'The version label after the colon. `latest` is only a default name: it does not mean newest.',
      'IMAGE ID': 'A short id of the image (first 12 characters of its sha256).', CREATED: 'When the image was built, not when you pulled it.', SIZE: 'The disk space the image\'s layers take.' } },
    { head: ['TYPE', 'TOTAL', 'ACTIVE', 'SIZE', 'RECLAIMABLE'], title: 'One kind of disk usage', cols: {
      TYPE: 'What takes space: `Images`, `Containers`, `Local Volumes` or `Build Cache`.', TOTAL: 'How many exist.', ACTIVE: 'How many are in use by a container right now.', SIZE: 'Space they take together.', RECLAIMABLE: 'Space `docker system prune` (or the matching `prune`) could free, with the share of SIZE.' } },
    { head: ['NAME', 'IMAGE', 'SERVICE', 'STATUS'], title: 'A compose container', cols: {
      NAME: 'The container\'s name: `PROJECT-SERVICE-NUMBER`. The project is the folder name unless you pass `-p`.', IMAGE: 'The image of the service.', COMMAND: 'The command the container runs.', SERVICE: 'The service name in `compose.yaml`. Use it with `docker compose logs SERVICE` and `exec SERVICE`.',
      CREATED: 'How long ago the container was created.', STATUS: { what: 'The container\'s state.', values: [[/^Up .*\(healthy\)/, 'Running and healthy.'], [/^Up /, 'Running.'], [/^Exited \((\d+)\)/, 'Stopped with exit code $1: read `docker compose logs`.'], [/^Restarting/, 'Crashing and restarting.']] },
      PORTS: 'Published ports: `HOST_IP:HOST_PORT->CONTAINER_PORT/proto`. Empty: nothing is published, but other services on the same compose network still reach it by service name.' } },
    { head: ['CONTAINER ID', 'NAME', 'CPU %', 'MEM USAGE / LIMIT', 'MEM %', 'NET I/O', 'BLOCK I/O', 'PIDS'], title: 'A container\'s live usage', cols: {
      'CONTAINER ID': 'Short id of the container.', NAME: 'Container name.', 'CPU %': 'CPU in use; 100% is one full core, so it can pass 100% on several cores.', 'MEM USAGE / LIMIT': 'Memory used, and the limit: the `--memory` value, or all the memory Docker can use.',
      'MEM %': 'Memory used as a share of the limit.', 'NET I/O': 'Bytes received / sent over the network.', 'BLOCK I/O': 'Bytes read from / written to disk.', PIDS: 'How many processes and threads the container has.' } },
    { head: ['NAME', 'DESCRIPTION', 'STARS', 'OFFICIAL'], title: 'A repository on Docker Hub', cols: { NAME: 'Image name on the registry.', DESCRIPTION: 'Short description.', STARS: 'Users who starred it: a rough popularity signal.', OFFICIAL: '`[OK]` for Docker Official Images, maintained and reviewed by Docker.' } },
    { head: ['NETWORK ID', 'NAME', 'DRIVER', 'SCOPE'], title: 'A Docker network', cols: {
      'NETWORK ID': 'Short id.', NAME: { what: 'Network name.', values: [[/^bridge$/, 'The default network every container joins unless you pick another. Containers on it reach each other by IP, not by name.'], [/^host$/, 'Shares the host\'s network: no isolation, no port publishing needed.'], [/^none$/, 'No networking at all.']] },
      DRIVER: '`bridge` (a private network on this host), `host`, `null` (none) or `overlay` (across hosts).', SCOPE: '`local`: exists on this Docker host only.' } },
    { head: ['DRIVER', 'VOLUME NAME'], title: 'A volume', cols: { DRIVER: '`local` stores the data on this host\'s disk, managed by Docker.', 'VOLUME NAME': 'The volume\'s name: what you give `-v NAME:/path`. Data in it survives `docker rm`.' } },
    { head: ['NAMES', 'STATUS'], title: 'A container', about: 'Columns picked with `--format`: here the container name and its status.', cols: { NAMES: 'The container\'s name.', STATUS: 'Its state and for how long.' } },
    ...PS_TABLES,
  ],
  lines: LINES,
  explain(ctx, h) {
    const t = ctx.out[ctx.i].text, c = ctx.cmd;
    let m;
    const own = LINES.some(([r]) => r.test(t)); // Docker's own messages: the rules explain them, never a delegate
    // a name or id printed by stop / start / rm / restart / kill / volume create / rm
    if (/^[\w][\w.-]*$/.test(t) && (m = /docker (?:container )?(stop|start|restart|rm|kill|pause|unpause|rename)\b/.exec(c))) return { title: 'The container you acted on', body: `\`docker ${m[1]}\` prints the name (or id) of each container it finished with, so you can see it worked.` };
    if (/^[\w][\w.-]*$/.test(t) && /docker volume (create|rm)\b/.test(c)) return { title: 'A volume', body: 'Docker prints the name of the volume it created or removed.' };
    if (own) return null;
    if (/\bdocker (?:system|container|image|volume|network) prune\b/.test(c) && /^[0-9a-f]{12,64}$/.test(t)) return { title: 'Something that was pruned', body: 'The id of a container, image or network that `prune` removed.' };
    if ((m = /(?:--format|-f)[ =]\s*(['"])(.*?)\1/.exec(c)) && /\{\{/.test(m[2]) && /docker (?:\w+ )?(?:inspect|info|ps|images|ls|version)\b/.test(c) && !h.tableAt(ctx.out, ctx.i)) return { title: 'Your --format template, filled in', body: `Docker evaluated your Go template \`${m[2].slice(0, 80)}\` and printed only that. Without \`--format\` the command shows every field.` };
    if (/\bdocker (?:image )?inspect\b|\bdocker volume inspect\b/.test(c)) { const r = inspectKey(t, ctx.out, ctx.i); if (r) return r; }
    if (/\bdocker compose config\b/.test(c)) { const r = composeKey(t, ctx.out, ctx.i); if (r) return r; }
    if (/\bdocker (?:compose )?(?:exec|run|logs)\b/.test(c)) {
      const k = containerLine(/\blogs\b/.test(c) ? t.replace(/^\S+\s+\| /, '') : t); if (k) return { title: 'Output of the container', body: k }; // well-known images (nginx, postgres): specific knowledge
      if (!/\blogs\b/.test(c) && !h.tableAt(ctx.out, ctx.i)) { const inner = innerCommand(c); if (inner) return { delegate: inner }; } // the inner command's own tool explains it
    }
    return null;
  },
  // general explanations, only when no tool (docker, n8n, the shell…) knew the line
  fallback(ctx, h) {
    const t = ctx.out[ctx.i].text, c = ctx.cmd;
    if (h.tableAt(ctx.out, ctx.i)) return null;
    if (/\bdocker compose logs\b/.test(c) && /^\S+\s+\| /.test(t)) return { title: 'A log line', body: 'A line one container wrote to stdout or stderr: compose prefixes it with the container name. The text after `|` is the application\'s own output.' };
    if (/\bdocker (?:container )?logs\b/.test(c)) return { title: 'A log line', body: 'A line the container\'s main process wrote to stdout or stderr, kept by Docker. `docker logs` only replays it; the meaning is the application\'s own.' };
    const inner = /\bdocker (?:compose )?(?:exec|run)\b/.test(c) && innerCommand(c);
    if (inner) return { title: 'Output of a command in the container', body: `Printed by \`${inner.slice(0, 70)}\`, which Docker ran inside the container; Docker only relays its standard output. Read it as you would that command's own output.` };
    if (/\bdocker run\b/.test(c) && !/\s-\w*d\b|--detach/.test(c)) return { title: 'Output of the container', body: 'Printed by the program that ran in the container: without `-d`, `docker run` stays attached and shows its output.' };
    if (/^docker\b/.test(c) && /(?:&&|;|\|)/.test(c)) return partOf(c, /^docker\b/);
    return null;
  },
};

// The command a wrapper runs inside the container: `docker exec -u node -it n8n n8n --version` → `n8n --version`. null when there is none
// (or the run is detached: its output is then only an id). Also `docker compose exec|run SVC CMD`, `kubectl exec POD -- CMD`.
const VALUE_FLAGS = /^(?:-[ewuvpmlhw]|--(?:env|env-file|user|workdir|name|publish|volume|network|net|memory|cpus|restart|entrypoint|label|mount|add-host|hostname|platform|cap-add|cap-drop|security-opt|pull|log-driver|health-cmd|tmpfs|ulimit|pid|ipc|device|dns|group-add|volumes-from|link|shm-size|label-file|cidfile|stop-signal|stop-timeout|detach-keys|index|file|project-name|profile|project-directory))$/;
export function innerCommand(c) {
  const stages = splitStages(c); let found = null;
  for (const st of stages) {
    let m;
    if ((m = /^kubectl\b.*?\s(?:exec|run|debug|attach)\b.*? -- (.+)$/.exec(st))) { if (/\bkubectl run\b/.test(st) && !/\s-\w*i\b|--rm|--attach|--stdin/.test(st)) continue; found = m[1]; continue; }
    if ((m = /^docker (?:compose\b.*?\s)?(exec|run)\s+(.*)$/.exec(st)) || (m = /^docker (?:container )(exec|run)\s+(.*)$/.exec(st))) {
      const toks = m[2].match(/"[^"]*"|'[^']*'|\S+/g) || []; let k = 0;
      const compose = /^docker compose\b/.test(st);
      while (k < toks.length && toks[k].startsWith('-')) { if (VALUE_FLAGS.test(toks[k]) && !toks[k].includes('=')) k++; k++; } // flags and their values
      if (m[1] === 'run' && !compose && toks.slice(0, k).some(x => /^(?:-\w*d\w*|--detach)$/.test(x))) { found = null; continue; }
      k++; // the container, the image or the compose service
      while (k < toks.length && toks[k].startsWith('-') && compose) { if (VALUE_FLAGS.test(toks[k]) && !toks[k].includes('=')) k++; k++; } // compose allows flags after the service
      found = toks.slice(k).join(' ') || null;
    }
  }
  return found;
}
// a command line split at && ; || | outside quotes
function splitStages(c) {
  const out = []; let cur = '', q = '';
  for (let k = 0; k < c.length; k++) {
    const ch = c[k];
    if (q) { cur += ch; if (ch === q) q = ''; } else if (ch === '"' || ch === "'") { q = ch; cur += ch; } else if (/[;|<>]/.test(ch) || c.startsWith('&&', k)) { if (ch === '<' || ch === '>') { out.push(cur.trim()); cur = ''; break; } out.push(cur.trim()); cur = ''; if (ch === '&' || ch === '|') { if (c[k + 1] === ch) k++; } } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim()); return out.filter(Boolean);
}

const INSPECT = {
  Id: 'The full id of the object (64 hex characters).', Created: 'When it was created.', Name: 'Its name; container names start with `/`.', State: 'The container\'s lifecycle: whether it runs, and how it last ended.',
  Status: 'Container state: `created`, `running`, `paused`, `restarting`, `exited` or `dead`.', Running: '`true` while the container\'s main process is running.', Paused: '`true` if the processes are frozen.', Restarting: '`true` while Docker restarts it after a crash.',
  OOMKilled: '`true` if the kernel killed the container for using more memory than its limit (exit code 137).', Dead: '`true` if Docker could not remove the container cleanly.', Pid: 'The main process id **on the host**.', ExitCode: 'The exit code of the main process the last time it stopped; `0` is success.',
  Error: 'An error message from the daemon when the container failed to start; empty when all is well.', StartedAt: 'When the container last started.', FinishedAt: 'When it last stopped; `0001-01-01…` means it has not stopped.',
  Image: 'The image the container runs (an id here, the name under `Config`).', Config: 'What the image and your `docker run` flags configure: environment, command, hostname.', Env: 'Environment variables the container starts with (`-e` plus the image\'s own).',
  Cmd: 'The default command (the image\'s `CMD`, or what you passed after the image name).', Entrypoint: 'The program that always runs; `CMD` is its arguments.', Hostname: 'The hostname inside the container (the container id by default).', WorkingDir: 'The directory the process starts in (`WORKDIR`).',
  ExposedPorts: 'Ports the image declares with `EXPOSE`; this does not publish them.', Labels: 'Key/value metadata on the image or container.', HostConfig: 'How the container is wired to the host: ports, mounts, restart policy, limits.',
  RestartPolicy: 'What Docker does when the container exits: `no`, `on-failure`, `always` or `unless-stopped`.', PortBindings: 'Published ports (`-p`): container port to the host IP and port.', HostIp: 'The host address the port is bound to (`0.0.0.0` = all interfaces).', HostPort: 'The port on your machine.',
  Binds: 'Bind mounts and volumes (`-v`): `source:destination`.', NetworkSettings: 'The container\'s network setup.', IPAddress: 'The container\'s IP address on its network.', Ports: 'The ports that are open and where they are published.', Networks: 'The networks the container is attached to.', Gateway: 'The network\'s router address inside Docker.',
  RepoTags: 'The names (`repo:tag`) pointing at this image.', Size: 'The image size in bytes.', CreatedAt: 'When the volume was created.', Driver: 'The volume driver: `local` keeps the data on this host.', Mountpoint: 'Where the volume\'s files live on the Docker host.', Scope: '`local`: this Docker host only.', Env0: '',
};
function inspectKey(t, out, i) {
  const m = /^\s*"([\w.\-/]+)":/.exec(t);
  if (m && INSPECT[m[1]]) return { title: m[1], body: INSPECT[m[1]] };
  const p = m && parentKey(out, i);
  if (p === 'Networks') return { title: 'A network', body: `The container is attached to the network \`${m[1]}\`; the fields inside are its address on it.` };
  if (p === 'Labels') return { title: 'A label', body: `The label \`${m[1]}\`: key/value metadata set with \`LABEL\` or \`--label\`.` };
  if (p === 'Ports' || p === 'PortBindings' || p === 'ExposedPorts') return { title: 'A port', body: `The container port \`${m[1]}\`; inside it, the host address and port it is published on (empty or \`{}\`: declared but not published).` };
  if (/^\s*[[\]{}],?$/.test(t)) return { title: 'JSON structure', body: '`docker inspect` prints JSON: a list `[ … ]` with one object `{ … }` per thing you inspected. Pull out one field with `--format \'{{.State.Status}}\'`.' };
  if (/^\s+"[^"=]+=[^"]*",?$/.test(t)) return { title: 'An environment variable', body: 'One `NAME=value` entry of the container\'s environment.' };
  if (/^\s+"[\w.\-/:]+",?$/.test(t)) return { title: 'A list item', body: 'One value of the list above it (for example an image tag).' };
  if (/^\s*"[\w.\-/]+": (?:\{\}|\[\]|null),?$/.test(t)) return { title: 'An empty value', body: 'Nothing is set for this field (`{}`, `[]` or `null`).' };
  return null;
}
const COMPOSE = {
  name: 'The project name: it prefixes container, network and volume names.', services: 'The containers this project runs, one entry per service.', image: 'The image the service runs.', networks: 'Networks the service is attached to. `default: null` means the project\'s default network, created for you.',
  depends_on: 'Services that must start first.', condition: 'When the dependency counts as ready: `service_started` (it started), `service_healthy` (its health check passes) or `service_completed_successfully`.', required: 'If `true`, Compose fails when the dependency cannot start.',
  ports: 'Ports published to the host.', mode: 'How the port is published: `ingress` is the usual published port.', host_ip: 'The host address that listens (`127.0.0.1` = your machine only).', target: 'The port inside the container.', published: 'The port on the host.', protocol: '`tcp` or `udp`.',
  volumes: 'Volumes and bind mounts.', environment: 'Environment variables for the container.', command: 'Overrides the image\'s default command.', build: 'How to build the image from a Dockerfile.', restart: 'The restart policy.', healthcheck: 'The command Compose runs to decide the service is healthy.', default: 'The project\'s default network.',
};
function composeKey(t, out, i) {
  const m = /^\s*(?:- )?([\w.-]+):/.exec(t);
  if (m && COMPOSE[m[1]]) return { title: m[1], body: COMPOSE[m[1]] };
  const p = m && parentKey(out, i);
  if (p === 'services') return { title: 'A service', body: `The service \`${m[1]}\`: one container definition of the project.` };
  if (p === 'depends_on') return { title: 'A dependency', body: `The service \`${m[1]}\` must be started before this one.` };
  if (/^\s+- /.test(t)) return { title: 'A list item', body: 'One entry of the list above it.' };
  return null;
}
