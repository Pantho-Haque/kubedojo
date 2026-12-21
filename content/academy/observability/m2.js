// Module 2: scraping and storage. Targets, jobs, up and relabeling; the TSDB: head, WAL, blocks, compaction and retention.
// Every top-level name starts with OB2_. Helpers from m1.js (OB1_) are reused.

/* ---------- Lesson 4: scraping ---------- */
const OB2_scrape = {
  id: 'obs-scrape', title: 'Scraping: targets, jobs, up and relabeling', mins: 12,
  goal: 'read a scrape config, find a dead target with `up`, and say which relabeling stage can drop what.',
  cards: [
    { t: 'read', h: 'A target dies at 23:45. How does anyone find out?',
      body: 'Prometheus **pulls**. Every `scrape_interval` (15 s here) it makes an HTTP request to each [[target]] and stores what it gets. The list of targets comes from a [[scrape config|job]]: `static_configs` for fixed hosts, or service discovery (Kubernetes, Consul, DNS, files) for hosts that come and go.\n\nEvery scrape produces one extra series for free: `up`. It is `1` if the scrape worked and `0` if not (a timeout, a refused connection, a bad status or content type). Prometheus also attaches two labels to every series: `job` (the job name) and `instance` (the target\'s host:port).\n\nThat is why a dead target is easy to see: its `up` drops to 0 even when the app cannot say anything.',
      points: ['`up` is written by Prometheus, not by your app', '`scrape_timeout` must not be longer than `scrape_interval`', 'It also writes scrape_duration_seconds and scrape_samples_scraped for every target', 'Targets come from static_configs or service discovery'] },
    { t: 'viz', h: 'From a target address to a stored sample', body: 'The path of one target through a scrape config. The lower row shows its labels at each stage.', size: [800, 330],
      nodes: {
        d: { x: 80, y: 70, label: 'discover', sub: 'static or SD', w: 130, kind: 'a' },
        r: { x: 240, y: 70, label: 'relabel', sub: 'relabel_configs', w: 130, kind: 'b', state: 'off' },
        sc: { x: 400, y: 70, label: 'scrape', sub: 'GET /metrics', w: 130, kind: 'c', state: 'off' },
        m: { x: 560, y: 70, label: 'metric relabel', sub: 'per sample', w: 130, kind: 'b', state: 'off' },
        db: { x: 720, y: 70, label: 'TSDB', sub: 'head block', w: 130, kind: 'd', state: 'off' },
        tgt: { x: 400, y: 230, label: 'api-3:8080', sub: 'the target', w: 160, kind: 'n', state: 'off' }
      },
      edges: [['d', 'r'], ['r', 'sc'], ['sc', 'm'], ['m', 'db']],
      steps: [
        { cap: 'Discovery produces a target with raw labels: `__address__="api-1:8080"` and `job="api"`.', do: [['set', 'd', { state: 'active' }], ['var', 'labels', '__address__, job']] },
        { cap: 'relabel_configs run on the target before any request. They can keep or drop targets and rewrite labels.', do: [['set', 'd', { state: 'ok' }], ['set', 'r', { state: 'active' }], ['send', 'd', 'r', 'target']] },
        { cap: 'Labels starting with __ are removed afterwards. `instance` defaults to the address, so it is now api-1:8080.', do: [['set', 'r', { state: 'ok' }], ['var', 'labels', 'job, instance']] },
        { cap: 'Prometheus requests /metrics. A reply with a valid Content-Type within the timeout means up = 1.', do: [['set', 'sc', { state: 'active' }], ['send', 'r', 'sc', 'GET'], ['link', 'sc', 'tgt', { dash: true }], ['var', 'up', 1]] },
        { cap: 'metric_relabel_configs run on each sample after the scrape. This is where you drop a metric by name or a label.', do: [['set', 'sc', { state: 'ok' }], ['set', 'm', { state: 'active' }], ['send', 'sc', 'm', 'samples']] },
        { cap: 'Surviving samples are appended to the head block with the scrape time. Prometheus also writes up and scrape_*.', do: [['set', 'm', { state: 'ok' }], ['set', 'db', { state: 'active' }], ['send', 'm', 'db', 'append', 'ok']] },
        { cap: 'api-3 stops answering. The scrape fails, up becomes 0, and its old series are marked stale.', do: [['set', 'tgt', { state: 'bad' }], ['set', 'sc', { state: 'bad' }], ['var', 'up', 0], ['note', 'tgt', 'connection refused']] }
      ],
      predict: { at: 4, q: 'You want to stop storing every metric whose name starts with go_ from a target. Which stage can do that?', options: ['relabel_configs', 'metric_relabel_configs', 'scrape_timeout', 'the up series'], answer: 1, why: 'Metric names exist only after the scrape. metric_relabel_configs see every sample and can drop it by __name__. relabel_configs only see the target\'s labels.' } },
    { t: 'quiz', q: 'api-1 shows `up == 1`, yet users get errors from it. What does `up == 1` actually tell you?',
      options: ['The last scrape of /metrics succeeded', 'The application is healthy and serving users', 'The target has no alerts firing', 'All metrics from the target are being stored'], answer: 0,
      why: '`up` only says Prometheus could fetch and parse the metrics page. A broken checkout can still serve /metrics. Alert on error ratio and latency too, not only on `up`.',
      whyNot: { 1: 'The metrics endpoint can work while the app fails. `up` says nothing about user requests.', 2: 'Alerts are evaluated from rules. `up` does not know about them.', 3: 'Metric relabeling or a sample limit can still drop samples. `up` says the scrape itself worked.' } },
    { t: 'cmds', list: ['cat', 'promtool check config', 'promtool query instant', 'curl', 'head', 'echo'] },
    { t: 'play', kind: 'terminal', h: 'Try it: read the config, find the dead target',
      body: 'The files are in ~/shop-monitoring. Check the scrape config, ask Prometheus which target is down, and then see why a config can be rejected. Exit codes tell scripts what happened: `echo $?` shows the last one.',
      size: [800, 230], prompt: '$', welcome: OB1_WELCOME,
      init: OB1_init,
      cmds: OB1_cmds(),
      try: ['cat prometheus.yml', 'promtool check config prometheus.yml', "promtool query instant http://localhost:9090 'up == 0'", 'curl -s api-3:8080/metrics', 'echo $?', 'promtool check config prometheus-timeout.yml', 'promtool check config prometheus-typo.yml', 'curl -s localhost:8080/metrics | head -n 3'],
      view: s => {
        const ok = OB1_ran(s, /check config prometheus\.yml/), down = OB1_saw(s, /instance="api-3:8080".*=> 0/), bad = (s.log || []).some(e => /check config/.test(e.line) && e.code === 1);
        return { nodes: {
          cfg: { x: 110, y: 90, label: 'prometheus.yml', sub: bad ? 'rejected' : ok ? 'valid' : 'not checked', w: 170, kind: 'a', state: bad ? 'bad' : ok ? 'ok' : undefined },
          p: { x: 400, y: 90, label: 'Prometheus', sub: '15 s scrapes', kind: 'b' },
          t: { x: 680, y: 90, label: 'api-3:8080', sub: down ? 'up = 0, refused' : 'up = ?', w: 170, kind: 'c', state: down ? 'bad' : undefined }
        }, edges: [['cfg', 'p', { tone: ok ? 'ok' : bad ? 'bad' : undefined }], ['p', 't', { tone: down ? 'bad' : undefined, dash: down }]] };
      },
      goals: [
        { text: 'Check prometheus.yml: it is valid (and so are the rules it loads)', check: s => OB1_ran(s, /^promtool check config prometheus\.yml\s*$/), solve: ['cat prometheus.yml', 'promtool check config prometheus.yml'] },
        { text: 'Find the target that is down with `up == 0`, then confirm with curl that it refuses the connection (exit 7)', check: s => OB1_saw(s, /instance="api-3:8080".*=> 0/) && (s.log || []).some(e => /^curl .*api-3:8080/.test(e.line) && e.code === 7), solve: ["promtool query instant http://localhost:9090 'up == 0'", 'curl -s api-3:8080/metrics', 'echo $?'] },
        { text: 'Break it: check prometheus-timeout.yml and read why Prometheus rejects it', check: s => OB1_sawLine(s, /check config prometheus-timeout\.yml/, /global scrape timeout greater than scrape interval/), solve: ['promtool check config prometheus-timeout.yml'] }
      ],
      hints: ['cat prometheus.yml shows the config. promtool check config prometheus.yml validates it.', 'up == 0 keeps only the series whose value is 0. The instance label names the dead target.', 'prometheus-timeout.yml sets a scrape_timeout of 10s with a scrape_interval of 5s. Run promtool check config on it.'],
      done: 'You found the dead target from `up` and saw how a bad config is caught before it reaches the server. Always run promtool check config in CI.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** reloading a config you have not checked, or dropping labels with `relabel_configs` when you meant `metric_relabel_configs`. A bad config makes the reload fail and Prometheus keeps the old one, so the change silently does not happen.\n\n**Best practice:** run `promtool check config` in CI, and reload with `POST /-/reload` (or SIGHUP) only after it passes. Use relabel_configs to choose targets and set target labels, and metric_relabel_configs to drop noisy metrics.',
      points: ['relabel_configs: before the scrape, on target labels', 'metric_relabel_configs: after the scrape, on each sample (not on up)', 'action: keep / drop / replace / labelmap / labeldrop / labelkeep', 'A failed reload keeps the old config and logs the error'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these will make `up` 0 for a target? Pick all that apply.',
      options: ['The connection is refused', 'The scrape takes longer than scrape_timeout', 'The response has no valid Content-Type (Prometheus 3)', 'The app has a bug that returns 500 on the checkout page'], answer: [0, 1, 2],
      why: 'up is 0 whenever the scrape of /metrics fails: a refused connection, a timeout, a bad status or an invalid content type. A bug on another URL does not affect /metrics.',
      whyNot: { 3: 'Prometheus only requests /metrics. A failing checkout page does not change that scrape, which is why you also alert on error ratio.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the command that checks the config file before you reload Prometheus.', pre: 'promtool check ', post: ' prometheus.yml', answer: ['config'], placeholder: 'subcommand',
      why: '`promtool check config` validates the config and the rule files it lists. `check rules` validates only rule files.' },
    { t: 'recap', points: ['Prometheus pulls `/metrics` from each [[target]] every `scrape_interval`.', '`up` is written by Prometheus: 1 for a good scrape, 0 for a failed one. `job` and `instance` are added to every series.', '`relabel_configs` choose targets and labels before the scrape; `metric_relabel_configs` drop samples after it.', 'Validate with `promtool check config` before every reload.'],
      cheat: [['promtool check config prometheus.yml', 'validate the config and its rule files'], ["promtool query instant http://localhost:9090 'up == 0'", 'list targets that are down'], ['curl -s <target>/metrics', 'fetch a target page by hand'], ['echo $?', 'exit code of the last command']] }
  ]
};

/* ---------- Lesson 5: the TSDB ---------- */
// Capacity maths from the Prometheus storage docs: needed_disk_space = retention_seconds * samples_per_second * bytes_per_sample (about 1 to 2 bytes).
function OB2_cap(v, missed) {
  const sps = v.series / v.interval, bytes = v.days * 86400 * sps * 1.5, inWin = Math.max(0, Math.floor(v.window / v.interval) - (missed || 0));
  return { sps, gb: bytes / 1e9, inWin, rateOk: inWin >= 2, solid: inWin >= 4 };
}
const OB2_tsdb = {
  id: 'obs-tsdb', title: 'Inside the TSDB: head, WAL, blocks and retention', mins: 12,
  goal: 'follow a sample from the scrape to a block on disk, and size disk and rate() windows from the scrape interval.',
  cards: [
    { t: 'read', h: 'Where does a sample go after the scrape?',
      body: 'Prometheus keeps its data in its own time series database (the [[TSDB]]). New samples go to the [[head block]]: the last ~2 hours, in memory. Every write is also appended to the [[WAL]] (write-ahead log) on disk, so a crash loses nothing. When the process restarts it replays the WAL to rebuild the head.\n\nSamples of one series are packed into [[chunk|chunks]] of about 120 samples, using delta and XOR compression: roughly 1 to 2 bytes per sample. About every 2 hours the head is written out as an immutable **block** (a directory with `chunks/`, `index`, `meta.json` and `tombstones`). Background compaction merges small blocks into bigger ones.',
      points: ['Head = recent data in memory, protected by the WAL', 'Block = 2 hours of data, immutable, on disk', 'Compaction merges blocks, up to 10% of retention or 31 days', 'Retention deletes whole blocks: default 15 days'] },
    { t: 'viz', h: 'The life of a sample', body: 'From the scrape, through memory and the WAL, to blocks and retention.', size: [800, 330],
      nodes: {
        sc: { x: 80, y: 70, label: 'scrape', sub: 'every 15 s', w: 120, kind: 'a' },
        head: { x: 290, y: 70, label: 'head', sub: 'RAM, ~2 h', w: 130, kind: 'b', state: 'off' },
        wal: { x: 290, y: 200, label: 'wal/', sub: '128 MB segments', w: 140, kind: 'd', state: 'off' },
        mm: { x: 500, y: 70, label: 'chunks_head/', sub: 'mmap, ~120 each', w: 150, kind: 'c', state: 'off' },
        blk: { x: 710, y: 70, label: 'block 2 h', sub: 'chunks + index', w: 140, kind: 'a', state: 'off' },
        cmp: { x: 500, y: 200, label: 'compaction', sub: 'merge blocks', w: 140, kind: 'e', state: 'off' },
        ret: { x: 710, y: 200, label: 'retention', sub: 'drop old blocks', w: 140, kind: 'n', state: 'off' }
      },
      edges: [['sc', 'head'], ['head', 'wal', { dash: true }], ['head', 'mm'], ['mm', 'blk', { dash: true }], ['blk', 'cmp', { dash: true }], ['cmp', 'ret', { dash: true }]],
      steps: [
        { cap: 'Each scrape appends one sample per series to the head, in memory. This is the only place new data can go.', do: [['set', 'head', { state: 'active' }], ['send', 'sc', 'head', 'samples']] },
        { cap: 'At the same time the write goes to the WAL, so it survives a crash.', do: [['set', 'wal', { state: 'ok' }], ['send', 'head', 'wal', 'append', 'ok']] },
        { cap: 'When a series has about 120 samples, that chunk is written to chunks_head/ and memory-mapped, freeing RAM.', do: [['set', 'mm', { state: 'ok' }], ['send', 'head', 'mm', 'full chunk']] },
        { cap: 'Prometheus restarts. It replays the WAL and the mapped chunks to rebuild the head. Nothing is lost.', do: [['set', 'head', { state: 'warn' }], ['send', 'wal', 'head', 'replay', 'ok'], ['note', 'head', 'rebuilt']] },
        { cap: 'Every ~2 hours the oldest head data is cut into an immutable block on disk, and the WAL for it is truncated.', do: [['set', 'head', { state: 'ok' }], ['set', 'blk', { state: 'ok' }], ['send', 'mm', 'blk', 'cut block', 'ok']] },
        { cap: 'Compaction merges neighbouring blocks into bigger ones, so queries open fewer files.', do: [['set', 'cmp', { state: 'active' }], ['send', 'blk', 'cmp', 'merge']] },
        { cap: 'Retention drops whole blocks older than --storage.tsdb.retention.time (default 15d) or over retention.size.', do: [['set', 'cmp', { state: 'ok' }], ['set', 'ret', { state: 'active' }], ['send', 'cmp', 'ret', 'old blocks', 'warn']] }
      ],
      predict: { at: 3, q: 'Prometheus is killed and restarted. The last 30 minutes of samples were only in the head. What happens to them?', options: ['They are rebuilt from the WAL', 'They are lost', 'They are re-scraped from the targets', 'They are read from the last block'], answer: 0, why: 'Every write is in the WAL before it is acknowledged. On start Prometheus replays the WAL to rebuild the head. Only a corrupted or deleted WAL loses data.' } },
    { t: 'quiz', q: 'You set `--storage.tsdb.retention.time=30d` and keep the default for everything else. What is deleted, and when?',
      options: ['Whole blocks whose newest sample is older than 30 days, during background cleanup', 'Single samples older than 30 days, as they expire', 'Everything in the head block at the 30 day mark', 'Nothing: retention only applies to the WAL'], answer: 0,
      why: 'Retention works on blocks, not on samples. A block is removed when all of its data is past the limit, so disk use can briefly exceed the limit.',
      whyNot: { 1: 'Blocks are immutable. Prometheus never rewrites them to remove single samples (deletes use tombstones through the admin API).', 2: 'The head only holds about 2 hours. It is not affected by a multi-day retention.', 3: 'Retention is about blocks. The WAL is truncated when the head is cut into a block.' } },
    { t: 'play', kind: 'controls', h: 'Try it: size the disk and the rate() window',
      body: 'Disk need = retention seconds × samples per second × bytes per sample (the docs say about 1 to 2; this lab uses 1.5). A `rate()` window must hold at least two samples, and about four is the usual rule of thumb. Change the numbers and press the button to simulate a missed scrape.',
      size: [800, 220],
      init: () => ({ missed: 0, hadFour: false, emptied: false }),
      controls: [
        { id: 'series', type: 'range', label: 'Active series', min: 100000, max: 2000000, step: 100000, value: 1000000 },
        { id: 'interval', type: 'range', label: 'Scrape interval', min: 5, max: 60, step: 5, value: 15, unit: 's' },
        { id: 'days', type: 'range', label: 'Retention', min: 1, max: 90, step: 1, value: 30, unit: 'days' },
        { id: 'window', type: 'range', label: 'rate() window', min: 15, max: 600, step: 15, value: 30, unit: 's' },
        { id: 'miss', type: 'button', label: 'A scrape fails (miss one)', tone: 'bad', run: s => { s.missed++; const c = OB2_cap(s.v, s.missed); if (s.hadFour && !c.rateOk) s.emptied = true; } }
      ],
      update: s => { const c = OB2_cap(s.v, s.missed); if (c.solid) s.hadFour = true; },
      view: s => {
        const c = OB2_cap(s.v, s.missed);
        return { nodes: {
          sc: { x: 110, y: 90, label: 'scrape', sub: 'every ' + s.v.interval + ' s', kind: 'a' },
          d: { x: 400, y: 90, label: c.gb.toFixed(c.gb < 10 ? 1 : 0) + ' GB on disk', sub: OB1_comma(Math.round(c.sps)) + ' samples/s', w: 210, kind: 'd', state: c.gb > 100 ? 'warn' : 'ok' },
          w: { x: 680, y: 90, label: 'rate() window ' + s.v.window + ' s', sub: c.inWin + ' samples · ' + (c.rateOk ? (c.solid ? 'ok' : 'thin') : 'no data'), w: 220, kind: 'b', state: c.rateOk ? (c.solid ? 'ok' : 'warn') : 'bad' }
        }, edges: [['sc', 'd'], ['d', 'w', { dash: true }]] };
      },
      readout: s => { const c = OB2_cap(s.v, s.missed); return [['Samples per second', OB1_comma(Math.round(c.sps))], ['Disk for retention', c.gb.toFixed(1) + ' GB'], ['Samples in the window', c.inWin + (s.missed ? ' (after ' + s.missed + ' missed)' : '')], ['rate() result', c.rateOk ? 'a value' : 'empty (needs 2+ samples)']]; },
      goals: [
        { text: 'Get the disk estimate under 100 GB without changing the number of series', check: s => s.v.series === 1000000 && OB2_cap(s.v).gb < 100, solve: [{ interval: 30 }, { days: 15 }] },
        { text: 'Set the rate() window so it holds at least 4 samples (the rule of thumb)', check: s => OB2_cap(s.v).solid && s.hadFour, solve: [{ window: 120 }] },
        { text: 'Break it: miss scrapes until the window has fewer than 2 samples and rate() goes empty', check: s => s.emptied, solve: ['miss', 'miss', 'miss'] }
      ],
      hints: ['Disk grows with retention and shrinks with a longer interval. Try 30 s and 15 days.', 'Samples in the window = window ÷ interval. You want at least 4.', 'Each press removes one sample from the window. With 4 samples, 3 presses leave 1.'],
      done: 'Rule of thumb: make the rate() window at least four times the scrape interval, so one or two failed scrapes do not blank the graph.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `rate(x[1m])` with a 60 s scrape interval. The window holds one sample, so rate returns nothing, and a single slow scrape makes the graph flicker.\n\n**Best practice:** use a window of at least four scrape intervals (`[1m]` for 15 s, `[5m]` for 1 min). Size disk from the formula, keep 20% free, and cap with `--storage.tsdb.retention.size`. For long retention or several servers, send data to long-term storage with remote write.',
      points: ['--storage.tsdb.retention.time default 15d; --storage.tsdb.retention.size is off by default', 'Aim for retention.size at 80–85% of the disk', 'WAL compression is on by default', 'Back up with snapshots, not by copying a live directory'] },
    { t: 'quiz', kind: 'order', q: 'Order what happens to one sample, from first to last.',
      items: ['The scrape appends it to the head block in memory and to the WAL', 'Its chunk fills up and is memory-mapped from chunks_head/', 'About two hours later the head is cut into an immutable block', 'Compaction merges the block with its neighbours', 'Retention deletes the block once it is older than the limit'],
      why: 'Data enters through the head and the WAL, is cut into a 2-hour block, is merged by compaction, and finally disappears with its whole block when retention says so.' },
    { t: 'quiz', q: 'A server ingests 100,000 samples per second and you keep 15 days at about 1.5 bytes per sample. Roughly how much disk do you need?',
      options: ['About 190 GB', 'About 19 GB', 'About 1.9 TB', 'About 1.9 GB'], answer: 0,
      why: '15 days = 1,296,000 s. 1,296,000 × 100,000 × 1.5 bytes = 194 GB, so about 190 GB, before free space.',
      whyNot: { 1: 'That is ten times too small. Multiply the three numbers: seconds × samples per second × bytes.', 2: 'That is ten times too large. A sample costs 1 to 2 bytes, not 15.', 3: 'That is a hundred times too small. 1.3 million seconds at 100,000 per second is 130 billion samples.' } },
    { t: 'recap', points: ['New samples go to the [[head block]] in memory and to the [[WAL]]; a restart replays the WAL.', 'About every 2 hours the head becomes an immutable block; compaction merges blocks.', 'Retention deletes whole blocks: 15 days by default, or by size.', 'Disk ≈ retention seconds × samples per second × 1 to 2 bytes. A rate() window should hold about four samples.'],
      cheat: [['--storage.tsdb.retention.time=30d', 'keep 30 days'], ['--storage.tsdb.retention.size=200GB', 'cap block disk use'], ['disk = seconds × samples/s × 1.5', 'capacity estimate'], ['rate(x[4 × interval])', 'safe window rule of thumb']] }
  ]
};

const OB2 = { title: 'Scraping and storage', desc: 'Stage 2. How Prometheus pulls data from targets, and how the TSDB stores, compacts and expires it.', lessons: [OB2_scrape, OB2_tsdb] };
