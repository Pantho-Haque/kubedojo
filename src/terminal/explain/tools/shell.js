// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// Linux/shell commands: GNU coreutils, procps-ng, iproute2, systemd, curl, nginx logs. Its `cmd` matches any command name, so it is
// tried after the specific tools; it only explains what it recognises. How it works:
//   `lines`    fixed messages and config-file lines, whatever command printed them
//   explain(): 1 aligned tables (ps, df, free, ss, systemctl, lsof, top)  2 the command's own output (by name, last pipeline stage first)
//              3 shapes that look the same wherever they come from (ls -l rows, nginx log lines, journal lines, passwd lines)
//              4 a fallback by command (grep prints matching lines, cat prints the file)
const q = s => '`' + s + '`';
const num = s => Number(String(s).replace(/,/g, ''));
const R = (title, body, rows) => (rows ? { title, body, rows } : { title, body });
const s = (n, w) => n + ' ' + w + (Number(n) === 1 ? '' : 's');

// ---------------------------------------------------------------- the command line, split into pipeline stages
const WRAP = new Set(['sudo', 'time', 'nohup', 'exec', 'command', 'builtin', 'env', 'nice', 'stdbuf']);
const unq = a => a.replace(/^(['"])(.*)\1$/, '$2');
function stages(cmd) {
  const src = String(cmd);
  let mask = src.replace(/'[^']*'|"[^"]*"/g, m => 'x'.repeat(m.length)).replace(/\d*>&\d|&>/g, m => 'x'.repeat(m.length));
  const c = mask.search(/(^|\s)#/); const text = c < 0 ? src : src.slice(0, c); mask = mask.slice(0, text.length);
  const out = []; let at = 0, op = '';
  const push = (end, nextOp) => { const raw = text.slice(at, end).trim(); if (raw) out.push(stage(raw, op)); at = end; op = nextOp; };
  for (const m of mask.matchAll(/\|\||&&|[|;&]/g)) { push(m.index, m[0]); at = m.index + m[0].length; }
  push(text.length, '');
  return out;
}
function stage(raw, op) {
  const toks = raw.match(/(?:[^\s'"]|'[^']*'|"[^"]*")+/g) || [];
  const w = []; for (let i = 0; i < toks.length; i++) { // redirections are not arguments
    if (/^\d*>>?$|^<$|^<<-?\w*$/.test(toks[i])) { i++; continue; }
    if (/^\d*>>?\S|^<\S|^&>/.test(toks[i])) continue;
    w.push(toks[i]);
  }
  while (/^(then|do|else|elif)$/.test(w[0])) w.shift();
  const wrap = []; let sudoFlags = [];
  for (;;) {
    const a = w[0]; if (a === undefined) break;
    if (/^\w+=/.test(a) || WRAP.has(a)) {
      if (w.length === 1 && a !== 'sudo') break; // a bare `env` or `time` is the command itself
      w.shift(); wrap.push(a);
      if (a === 'sudo') while (w[0] && w[0].startsWith('-')) { const o = w.shift(); sudoFlags.push(o); if (/^-[ughpCDRT]$/.test(o)) w.shift(); }
      continue;
    }
    if (a === 'timeout') { w.shift(); while (w[0] && w[0].startsWith('-')) w.shift(); w.shift(); continue; }
    if (a === 'xargs') { w.shift(); while (w[0] && w[0].startsWith('-')) { const o = w.shift(); if (/^-[IndLPsEd]$/.test(o)) w.shift(); } continue; }
    break;
  }
  const args = w.slice(1).map(unq);
  return { name: w[0] === undefined ? (wrap.includes('sudo') ? 'sudo' : '') : unq(w[0]), args: w[0] === undefined ? sudoFlags : args, raw, op, wrap };
}
const longFlag = (st, f) => st.args.includes('--' + f);
const flag = (st, ch) => st.args.some(a => /^-[^-]/.test(a) && a.slice(1).includes(ch));
const operands = st => st.args.filter(a => !a.startsWith('-'));

// ---------------------------------------------------------------- permissions: ls -l, stat, chmod
const TYPE = { '-': 'a regular file', d: 'a directory', l: 'a symbolic link', c: 'a character device', b: 'a block device', p: 'a named pipe (FIFO)', s: 'a socket' };
const can = (t, dir) => {
  const o = [];
  if (t[0] === 'r') o.push(dir ? 'list' : 'read');
  if (t[1] === 'w') o.push(dir ? 'add/remove entries' : 'change');
  if (/[xst]/.test(t[2])) o.push(dir ? 'enter' : 'run');
  return o.length ? o.join(', ') : 'nothing';
};
const octal = m => { // 'drwxrwxrwt' → '1777'
  const g = m.slice(1), v = t => (t[0] === 'r' ? 4 : 0) + (t[1] === 'w' ? 2 : 0) + (/[xst]/.test(t[2]) ? 1 : 0);
  const sp = (/[sS]/.test(g[2]) ? 4 : 0) + (/[sS]/.test(g[5]) ? 2 : 0) + (/[tT]/.test(g[8]) ? 1 : 0);
  return (sp ? String(sp) : '') + v(g.slice(0, 3)) + v(g.slice(3, 6)) + v(g.slice(6, 9));
};
const SPECIAL = [[/^d.{8}t$/, 'The `t` (sticky bit) means only a file\'s owner (or root) can delete or rename files in this folder, even though everyone can write to it: that is how `/tmp` works.'],
  [/^.{2}s|^.{5}s/, 'The `s` is setuid/setgid: the program runs with its owner\'s or group\'s identity, not yours.']];
function permBody(m, name) {
  const g = m.slice(1), dir = m[0] === 'd', t = m[0];
  if (t === 'l') return 'A symbolic link: only a pointer to another path. Its `rwxrwxrwx` is fixed and ignored; the permissions of the target decide who may use it.';
  let b = `**${TYPE[t] || 'a file'}**. Owner: ${can(g.slice(0, 3), dir)}. Group: ${can(g.slice(3, 6), dir)}. Others: ${can(g.slice(6, 9), dir)}. Octal ${q(octal(m))}.`;
  for (const [re, t2] of SPECIAL) if (re.test(m)) { b += ' ' + t2; break; }
  if (t === '-' && !/x/.test(g) && /\.(sh|py)$|^deploy|^run/.test(name || '')) b += ' No `x` anywhere, so `' + (name[0] === '/' ? '' : './') + name + '` fails with "permission denied" until you `chmod u+x`.';
  return b;
}
const LS = /^([-dlcbps])([rwxsStT-]{9})([.+@]?)\s+(\d+)\s+(\S+)\s+(\S+)\s+([\d.,]+[KMGTPE]?|\d+,\s*\d+)\s+(\w{3}\s+\d{1,2}\s+(?:\d{1,2}:\d{2}|\d{4}))\s+(.+)$/;
function lsRow(line) {
  const m = LS.exec(line); if (!m) return null;
  const [, t, p, , links, owner, group, size, when, name] = m, mode = t + p;
  const link = t === 'l' ? name.split(' -> ') : null, nm = link ? link[0] : name;
  const kind = t === 'd' ? 'Folder' : t === 'l' ? 'Link' : 'File';
  const human = /[KMGTPE]$/.test(size);
  return R(`${kind}: ${nm}`, permBody(mode, nm), [
    ['Mode', mode, 'The type character, then three rwx triplets: owner, group, others. `-` means that permission is off.'],
    ['Links', links, t === 'd' ? 'Hard links: 2 + the number of sub-folders (`.` and the folder\'s entry in its parent).' : 'Hard links to this file: names that point at the same data. Usually 1.'],
    ['Owner', owner, 'The user who owns it: the owner triplet applies to this user.'],
    ['Group', group, 'The group that owns it: the group triplet applies to its members.'],
    ['Size', size, t === 'd' ? 'Bytes the folder\'s own entry list takes (4096 is one block), not what is inside it. Use `du` for that.' : human ? 'Size in human units (1K = 1024 bytes), because of `-h`.' : 'Size in bytes. Add `-h` for K/M/G.'],
    ['Modified', when, 'When the content was last changed. A year instead of a time means more than about 6 months ago.'],
    ['Name', nm, link ? `A link pointing to ${q(link[1])}: ${q(nm)} is just another way to reach it.` : nm === '.' ? 'This folder itself.' : nm === '..' ? 'The parent folder.' : nm.startsWith('.') ? 'A hidden name: it starts with a dot, so plain `ls` skips it.' : 'The file or folder name.'],
  ]);
}

// ---------------------------------------------------------------- aligned tables: header and rows
const STAT1 = { R: 'running or runnable (on a CPU or waiting for one)', S: 'interruptible sleep: waiting for an event, the normal idle state', D: 'uninterruptible sleep, usually waiting for disk or network I/O; it cannot be killed until the I/O returns', T: 'stopped (Ctrl-Z or SIGSTOP)', t: 'stopped by a debugger', Z: 'zombie: finished, but its parent has not collected the exit status yet', I: 'idle kernel thread', X: 'dead' };
const STAT2 = { '<': 'high priority', N: 'low priority (nice)', L: 'has pages locked in memory', s: 'session leader', l: 'multi-threaded', '+': 'in the foreground process group of its terminal' };
const statNote = v => [STAT1[v[0]] && v[0] + ' = ' + STAT1[v[0]], ...[...v.slice(1)].map(c => STAT2[c] && c + ' = ' + STAT2[c])].filter(Boolean).join('; ');
const ttyNote = v => v === '?' ? 'no terminal: a background service or daemon.' : /^pts\//.test(v) ? 'a pseudo-terminal: a terminal window or an ssh session.' : /^tty/.test(v) ? 'a console on the machine itself.' : '';
const MIB = kb => (num(kb) / 1024 >= 1024 ? (num(kb) / 1048576).toFixed(1) + ' GiB' : (num(kb) / 1024).toFixed(0) + ' MiB');
const cpuTime = v => { const p = v.split(':').map(Number); const sec = p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; return sec >= 3600 ? `${(sec / 3600).toFixed(1)} hours of CPU time.` : `${Math.round(sec / 60)} minute(s) of CPU time in total.`; };

const TABLES = [
  { id: 'ps aux', re: /^USER +PID +%CPU +%MEM +VSZ +RSS +TTY +STAT +START +TIME +COMMAND$/, row: /^\S+ +\d+ +\d+\.\d +\d+\.\d +\d+ +\d+ +\S+ +[A-Za-z<][A-Za-z<+]* +\S+ +\d+:\d\d(?::\d\d)? +\S/, n: 11, title: 'One process (ps aux)',
    about: 'ps prints one row per process. `a` = every user\'s, `x` = also those without a terminal, `u` = this user-oriented layout.',
    cols: [['USER', 'The account the process runs as.', v => v === 'root' ? 'root: it has full privileges.' : ''],
      ['PID', 'Process ID: the number you give to `kill`.'],
      ['%CPU', 'CPU time the process used divided by the time it has been running (a lifetime average, not the value right now).', v => num(v) >= 50 ? 'High: this process is using most of a core since it started.' : ''],
      ['%MEM', 'Resident memory as a share of the machine\'s RAM.', v => num(v) >= 25 ? 'A big share of all RAM: if it keeps growing, the OOM killer may pick it.' : ''],
      ['VSZ', 'Virtual memory size in KiB: everything it has mapped, even if never touched. Often much bigger than real use.', v => MIB(v) + ' of address space.'],
      ['RSS', 'Resident set size in KiB: the RAM it really occupies right now.', v => MIB(v) + ' in RAM.'],
      ['TTY', 'The terminal it is attached to; `?` means none.', ttyNote],
      ['STAT', 'Process state: a letter, then optional flags (`s` session leader, `l` multi-threaded, `+` foreground, `<` high priority, `N` low priority).', statNote],
      ['START', 'When it started: a clock time if today, otherwise a date.'],
      ['TIME', 'Total CPU time it has consumed (minutes:seconds, or hours:minutes:seconds).', cpuTime],
      ['COMMAND', 'The command line it was started with. Names in brackets are kernel threads.']] },
  { id: 'ps -ef', re: /^UID +PID +PPID +C +STIME +TTY +TIME +CMD$/, row: /^\S+ +\d+ +\d+ +\d+ +\S+ +\S+ +\d+:\d\d:\d\d +\S/, n: 8, title: 'One process (ps -ef)',
    about: 'ps -ef: every process, with its parent (PPID). Add `--forest` to draw the parent/child tree in the CMD column.',
    cols: [['UID', 'The user the process runs as.', v => v === 'root' ? 'root: it has full privileges.' : ''],
      ['PID', 'Process ID.'], ['PPID', 'Parent process ID: who started it. 1 is the init system (systemd).', v => v === '1' ? 'Its parent is PID 1: a service started by init, or an orphan adopted by it.' : ''],
      ['C', 'CPU use as an integer percentage: CPU time divided by the time it has been running.', v => num(v) >= 50 ? 'High: it has used most of a core since it started.' : ''],
      ['STIME', 'When it started.'], ['TTY', 'Controlling terminal; `?` means none.', ttyNote],
      ['TIME', 'Total CPU time consumed (hh:mm:ss).'], ['CMD', 'The command line. With `--forest`, `\\_` marks a child of the line above.']] },
  { id: 'ps busybox', re: /^PID +USER +TIME +COMMAND$/, row: /^\d+ +\S+ +\d+:\d\d +\S/, n: 4, rest: true, title: 'One process (busybox ps)', about: 'The small `ps` of BusyBox/Alpine containers: every process, with the user, CPU time and full command line.',
    cols: [['PID', 'Process ID. In a container PID 1 is the app itself.'], ['USER', 'The user it runs as.'], ['TIME', 'Total CPU time consumed (minutes:seconds).'], ['COMMAND', 'The command line it was started with.']] },
  { id: 'ps', re: /^PID +TTY +TIME +CMD$/, row: /^\d+ +\S+ +\d\d:\d\d:\d\d +\S/, n: 4, title: 'One process (ps)', about: 'Plain `ps` lists only the processes of your current terminal session.',
    cols: [['PID', 'Process ID.'], ['TTY', 'The terminal it is attached to.', ttyNote], ['TIME', 'Total CPU time consumed (hh:mm:ss).'], ['CMD', 'The command name (just the program, without its arguments).']] },
  { id: 'df', re: /^Filesystem +(Size|1K-blocks) +Used +Avail(?:able)? +Use% +Mounted on$/, row: /^\S+ +[\d.]+[KMGTP]? +[\d.]+[KMGTP]? +[\d.]+[KMGTP]? +\d+% +\/\S*$/, n: 6, title: 'One filesystem', about: 'df shows how full each mounted filesystem is. `-h` prints human sizes.',
    cols: [['Filesystem', 'The device or source that is mounted. `tmpfs` lives in RAM and disappears at reboot.'],
      ['Size', 'Total capacity of the filesystem.'], ['Used', 'Space already used.'], ['Avail', 'Space a normal user can still use (a little less than Size − Used: some blocks are reserved for root).'],
      ['Use%', 'Used as a percentage.', v => num(v) >= 90 ? 'Nearly full: find what is big with `sudo du -sh /var/* | sort -rh | head`, then clean up before writes start failing.' : num(v) >= 75 ? 'Getting full: keep an eye on it.' : ''],
      ['Mounted on', 'The folder where it is attached to the tree.', v => v === '/' ? 'The root filesystem: everything not mounted elsewhere.' : '']] },
  { id: 'df -i', re: /^Filesystem +Inodes +IUsed +IFree +IUse% +Mounted on$/, row: /^\S+ +\d+ +\d+ +\d+ +\d+% +\/\S*$/, n: 6, title: 'One filesystem (inodes)', about: 'df -i counts inodes (one per file or folder) instead of bytes. A filesystem can say "No space left on device" with free bytes if it runs out of inodes.',
    cols: [['Filesystem', 'The device or source that is mounted.'], ['Inodes', 'How many files and folders this filesystem can hold in total.'], ['IUsed', 'Inodes in use: one per file, folder or link.'], ['IFree', 'Inodes still free.'],
      ['IUse%', 'Share of inodes in use.', v => num(v) >= 90 ? 'Nearly out of inodes: look for folders with millions of tiny files.' : 'Plenty of inodes left: a full disk here is a bytes problem, not an inode problem.'], ['Mounted on', 'Where it is attached.']] },
  { id: 'free', re: /^total +used +free +shared +buff\/cache +available$/, row: /^(?:Mem|Swap):\s+\S+/, n: 7, title: 'Memory (free)', about: 'free reports RAM and swap. `-h` prints human units (Gi = 1024³ bytes).', label: true,
    cols: [['total', 'All of it: installed RAM (or swap size) as the kernel sees it.'], ['used', 'Memory in use by programs and the kernel, not counting reclaimable cache.'], ['free', 'Memory not used for anything at all. Low is normal on Linux: spare RAM becomes cache.'],
      ['shared', 'Memory used by tmpfs and shared memory.'], ['buff/cache', 'Disk cache and buffers. The kernel gives it back when programs need it.'], ['available', 'An estimate of what a new program can get without swapping. This is the number to watch, not `free`.']] },
  { id: 'ss', re: /^State +Recv-Q +Send-Q +Local Address:Port +Peer Address:Port(?: +Process)?$/, row: /^(?:LISTEN|ESTAB|TIME-WAIT|SYN-SENT|SYN-RECV|CLOSE-WAIT|FIN-WAIT-\d|LAST-ACK|UNCONN|CLOSING)\s+\d+\s+\d+\s+\S+\s+\S+/, n: 5, rest: true, title: 'One socket',
    about: 'ss lists sockets. `-t` TCP, `-l` listening only, `-n` numbers not names, `-p` the owning process (needs sudo for other users\' processes).',
    cols: [['State', 'The TCP state.', v => ({ LISTEN: 'LISTEN: a server waiting for connections.', ESTAB: 'ESTAB: an open connection.', 'TIME-WAIT': 'TIME-WAIT: closed recently; the kernel keeps it briefly.', 'SYN-SENT': 'SYN-SENT: this host is trying to connect and has no answer yet.', 'CLOSE-WAIT': 'CLOSE-WAIT: the peer closed; the local program has not closed its side yet.' }[v] || '')],
      ['Recv-Q', 'For a LISTEN socket: connections waiting to be accepted. Otherwise: bytes received but not yet read by the program.'], ['Send-Q', 'For a LISTEN socket: the backlog limit. Otherwise: bytes sent but not yet acknowledged.'],
      ['Local Address:Port', 'The address and port this side listens on or uses.', v => /^(0\.0\.0\.0|\*|\[::\]):/.test(v) ? 'Listening on every interface: reachable from other machines.' : /^(127\.|\[::1\])/.test(v) ? 'Loopback only: reachable just from this machine.' : ''],
      ['Peer Address:Port', 'The other end. `*:*` or `0.0.0.0:*` means "any" for a listener.'],
      ['Process', 'With `-p`: `users:(("name",pid=N,fd=N))` is the program, its PID and the file descriptor of the socket. Empty when you may not see that process: use `sudo`.']] },
  { id: 'netstat', re: /^Proto +Recv-Q +Send-Q +Local Address +Foreign Address +State(?: +PID\/Program name)?$/, row: /^(?:tcp6?|udp6?)\s+\d+\s+\d+\s+\S+\s+\S+\s+(?:LISTEN|ESTABLISHED|TIME_WAIT|SYN_SENT|CLOSE_WAIT)/, n: 6, rest: true, title: 'One socket (netstat)', about: 'netstat is the older tool; `ss` replaces it.',
    cols: [['Proto', 'tcp or udp; a 6 means IPv6.'], ['Recv-Q', 'Bytes received, not yet read by the program (or the accept queue of a listener).'], ['Send-Q', 'Bytes sent, not yet acknowledged.'], ['Local Address', 'Address:port on this machine. `0.0.0.0` = all interfaces.'], ['Foreign Address', 'The remote end.'],
      ['State', 'The TCP state: LISTEN, ESTABLISHED, TIME_WAIT, ...'], ['PID/Program name', 'The program that owns the socket (needs sudo for other users).']] },
  { id: 'systemctl', re: /^UNIT +LOAD +ACTIVE +SUB +DESCRIPTION$/, row: /^[●○×*]?\s*\S+\.(?:service|socket|timer|mount|target|path|scope|slice)\s+(?:loaded|not-found|masked|error|bad-setting|stub|merged)\s+\S+\s+\S+\s+\S/, n: 5, rest: true, strip: /^[●○×*]\s*/, title: 'One systemd unit',
    about: 'A list of systemd units. `systemctl --failed` shows only the ones that failed.',
    cols: [['UNIT', 'The unit name: `.service` is a program, `.socket`, `.timer`, `.mount`, `.target` are other kinds.'], ['LOAD', 'Whether systemd read the unit file: `loaded`, `not-found`, `masked`.'],
      ['ACTIVE', 'High-level state: `active`, `inactive`, `failed`.', v => v === 'failed' ? 'It crashed or could not start: read why with `systemctl status NAME` and `journalctl -u NAME`.' : ''], ['SUB', 'Low-level state, specific to the unit type (running, exited, dead, failed).'], ['DESCRIPTION', 'The unit\'s one-line description.']] },
  { id: 'lsof+L1', re: /^COMMAND +PID +USER +FD +TYPE +DEVICE +SIZE\/OFF +NLINK +NODE +NAME$/, n: 10, rest: true, title: 'One open file', about: '`lsof +L1` lists open files with fewer than 1 link: deleted files that a process still holds open.',
    cols: [['COMMAND', 'The program holding the file open.'], ['PID', 'Its process ID.'], ['USER', 'The user it runs as.'], ['FD', 'The file descriptor number plus mode: `r` read, `w` write, `u` both.', v => /w|u/.test(v) ? 'Open for writing: it is still appending to this file.' : ''],
      ['TYPE', '`REG` is a regular file, `DIR` a directory, `IPv4` a socket.'], ['DEVICE', 'Device numbers (major,minor) of the filesystem.'], ['SIZE/OFF', 'File size (or offset) in bytes.', v => num(v) > 1e9 ? (num(v) / 1e9).toFixed(1) + ' GB that stay allocated until the process closes the file.' : ''],
      ['NLINK', 'Link count. 0 means the name was deleted but the data stays on disk while a process has it open.', v => v === '0' ? 'Deleted but still open: `df` stays full. Restart that program (or truncate it through `/proc/PID/fd/N`) to free the space.' : ''],
      ['NODE', 'The inode number.'], ['NAME', 'The path; `(deleted)` means no directory entry is left.']] },
  { id: 'lsof', re: /^COMMAND +PID +USER +FD +TYPE +DEVICE +SIZE\/OFF +NODE +NAME$/, n: 9, rest: true, title: 'One open file', about: 'lsof lists files (and sockets) that processes have open.',
    cols: [['COMMAND', 'The program holding the file open.'], ['PID', 'Its process ID.'], ['USER', 'The user it runs as.'], ['FD', 'The file descriptor number plus mode (`r` read, `w` write, `u` both), or `cwd`, `txt`, `mem`.'], ['TYPE', '`REG` regular file, `DIR` directory, `IPv4`/`IPv6` socket.'],
      ['DEVICE', 'Device numbers of the filesystem.'], ['SIZE/OFF', 'Size, or the read/write offset, in bytes.'], ['NODE', 'The inode number (or `TCP`/`UDP` for sockets).'], ['NAME', 'The path, or the connection `local->remote (STATE)`.']] },
  { id: 'top', re: /^PID +USER +PR +NI +VIRT +RES +SHR +S +%CPU +%MEM +TIME\+ +COMMAND$/, row: /^\d+ +\S+ +-?\d+ +-?\d+ +\S+ +\S+ +\S+ +[RSDZTI] +[\d.]+ +[\d.]+ +[\d:.]+ +\S/, n: 12, title: 'One process (top)', about: 'The task list of `top`, busiest first. `q` quits, `1` shows each CPU, `M` sorts by memory.',
    cols: [['PID', 'Process ID.'], ['USER', 'The user it runs as.'], ['PR', 'Scheduling priority (lower number = more urgent; `rt` is real-time).'], ['NI', 'Nice value, -20 (greedy) to 19 (polite).'], ['VIRT', 'Virtual memory it has mapped.'], ['RES', 'Resident memory: the RAM it really uses.'], ['SHR', 'Part of RES shared with other processes.'],
      ['S', 'State: R running, S sleeping, D uninterruptible wait, T stopped, Z zombie.', v => STAT1[v] || ''], ['%CPU', 'CPU share over the last refresh interval; 100 = one full core.', v => num(v) >= 90 ? 'This process is saturating a core.' : ''], ['%MEM', 'Share of physical RAM it uses.'], ['TIME+', 'Total CPU time since it started (minutes:seconds.hundredths).'], ['COMMAND', 'The program name (press `c` for the full command line).']] },
  { id: 'proc-net-tcp', re: /^sl +local_address +rem_address +st +tx_queue +rx_queue +tr +tm->when +retrnsmt +uid +timeout +inode$/, n: 12, title: '/proc/net/tcp', about: 'The kernel\'s table of TCP sockets, one per row (this one has none). Addresses are hex, port after the colon; `st` 0A is LISTEN, 01 is ESTABLISHED.',
    cols: [['sl', 'Row number.'], ['local_address', 'Local IP and port in hex.'], ['rem_address', 'Remote IP and port in hex.'], ['st', 'Socket state in hex: 01 ESTABLISHED, 06 TIME_WAIT, 0A LISTEN.'], ['tx_queue', 'Bytes waiting to be sent.'], ['rx_queue', 'Bytes waiting to be read.'], ['tr', 'Timer type.'], ['tm->when', 'Timer expiry.'], ['retrnsmt', 'Retransmit count.'], ['uid', 'The user id that owns the socket.'], ['timeout', 'Timeout.'], ['inode', 'Socket inode number.']] },
];
const norm = t => t.trim().replace(/\s+/g, ' ');
const HEADS = TABLES.map(t => [t, new RegExp(t.re.source.replace(/ \+/g, '\\s+').replace(/\^/, '^\\s*'))]);
function cellsOf(spec, line) {
  let t = line.trim(); if (spec.strip) t = t.replace(spec.strip, '');
  const w = t.split(/\s+/);
  if (spec.label) return w; // "Mem:" then the numbers
  if (spec.rest || spec.n === w.length) return [...w.slice(0, spec.n - 1), w.slice(spec.n - 1).join(' ')].filter((x, i) => i < spec.n);
  return w;
}
function tableRow(spec, line) {
  const w = cellsOf(spec, line);
  if (spec.label) {
    const label = w[0], vals = w.slice(1);
    return R(label === 'Mem:' ? 'Physical memory (RAM)' : 'Swap space', label === 'Mem:' ? 'The first row is RAM. Compare **available** with **total**: that is what is really left.' : 'Swap is disk used as overflow RAM. A `0B` total means none is configured, as in most containers and Kubernetes nodes.',
      [['', label, label === 'Mem:' ? 'Physical memory.' : 'Disk-backed overflow memory.'], ...spec.cols.slice(0, vals.length).map(([n, what, f], i) => [n, vals[i], [what, f && f(vals[i], vals)].filter(Boolean).join(' ')])]);
  }
  const rows = spec.cols.map(([n, what, f], i) => [n, w[i] ?? '', [what, f && f(w[i] ?? '', w)].filter(Boolean).join(' ')]);
  return R(spec.title, rowSummary(spec, w), rows);
}
function rowSummary(spec, w) {
  switch (spec.id) {
    case 'ps aux': { const [u, pid, cpu, mem, , rss, , stat, , time] = w; return `PID ${pid} runs as ${u}, uses ${cpu}% CPU and ${mem}% of RAM (${MIB(rss)} resident), and is in state ${q(stat)} (${statNote(stat) || 'see STAT'}).` + (num(cpu) >= 50 ? ' It is the one to look at first.' : '') + (time ? '' : ''); }
    case 'ps -ef': { const cmd = w[7].replace(/^(?:\\_ )+/, ''); return `PID ${w[1]} (parent ${w[2]}) runs as ${w[0]}: ${q(cmd.slice(0, 70))}.${w[7].startsWith('\\_') ? ' The `\\_` marks it as a child of the nearest line above with less indentation.' : ''}`; }
    case 'ps busybox': return `PID ${w[0]} runs as ${w[1]}: ${q(w[3].slice(0, 70))}.`;
    case 'ps': return `PID ${w[0]} on terminal ${w[1]} has used ${w[2]} of CPU time: ${q(w[3])}.`;
    case 'df': return `${w[0]} is mounted on ${q(w[5])}: ${w[2]} used of ${w[1]}, ${w[3]} left (${w[4]} full).`;
    case 'df -i': return `${w[0]} on ${q(w[5])} has used ${w[2]} of ${w[1]} inodes (${w[4]}).`;
    case 'ss': return `A ${w[0]} socket on ${q(w[3])}` + (w[0] === 'LISTEN' ? ': a server is waiting for connections there.' : `, talking to ${q(w[4])}.`);
    case 'systemctl': return `${q(w[0])} is ${w[1]}, ${w[2]}/${w[3]}: ${w[4]}.`;
    case 'lsof+L1': return `${q(w[0])} (PID ${w[1]}) still holds ${q(w[9])} open${w[7] === '0' ? ' although it was deleted: its disk space is not freed until the program closes it' : ''}.`;
    case 'top': return `PID ${w[0]} (${w[1]}) uses ${w[8]}% CPU and ${w[9]}% memory: ${q(w[11])}.`;
    default: return spec.about;
  }
}
function tableLine(ctx) {
  const out = ctx.out, i = ctx.i, line = out[i].text, tn = norm(line);
  for (const [spec, re] of HEADS) if (re.test(line) || spec.re.test(tn)) return R('The column names', spec.about, spec.cols.map(([n, what]) => [n, null, what]));
  for (const spec of TABLES) {
    if (!spec.row || !spec.row.test(spec.strip ? line.trim().replace(spec.strip, '') : line.trim())) continue;
    if (spec.id === 'df' || spec.id === 'df -i') { // the same six columns: the header above (or the -i flag) tells them apart
      let inode = /\s-\w*i\b/.test(ctx.cmd); for (let j = i - 1; j >= 0; j--) if (/^Filesystem\s/.test(out[j].text)) { inode = /Inodes/.test(out[j].text); break; }
      if ((spec.id === 'df -i') !== inode) continue;
    }
    return tableRow(spec, line);
  }
  const lo = TABLES.find(t => t.id === 'lsof+L1'), l1 = TABLES.find(t => t.id === 'lsof');
  for (let j = i - 1; j >= 0 && out[j].text.trim(); j--) for (const sp of [lo, l1]) if (sp.re.test(norm(out[j].text))) {
    if (/^\S+\s+\d+\s+\S+\s+\S+\s+\S+/.test(line)) return tableRow(sp, line.replace(/\s+\(deleted\)$/, ' (deleted)'));
  }
  return null;
}

// ---------------------------------------------------------------- shapes that look the same wherever they appear
const HTTP = { 200: 'OK: the request succeeded.', 301: 'Moved permanently: a redirect.', 302: 'Found: a temporary redirect.', 304: 'Not modified: the browser\'s cached copy is still good.', 400: 'Bad request.', 401: 'Unauthorized: it needs credentials.', 403: 'Forbidden: the server refuses.', 404: 'Not found: that path does not exist on the server.', 499: 'Client closed the request before the answer (nginx).', 500: 'Internal server error: the application crashed or raised an error.', 502: 'Bad gateway: nginx could not get an answer from the app behind it.', 503: 'Service unavailable.', 504: 'Gateway timeout: the app behind nginx took too long.' };
const NGX = /^(\S+) (\S+) (\S+) \[([^\]]+)\] "([^"]*)" (\d{3}) (\d+|-) "([^"]*)" "([^"]*)"(?: ([\d.]+))?$/;
function nginxLine(line) {
  const m = NGX.exec(line); if (!m) return null;
  const [, ip, , user, time, req, st, bytes, ref, ua, t] = m, code = Number(st), [method, path] = req.split(' ');
  let note = HTTP[code] || (code >= 500 ? 'A server-side error.' : code >= 400 ? 'A client-side error.' : code >= 300 ? 'A redirect.' : 'Success.');
  if (/zgrab|masscan|nmap/i.test(ua) || /(wp-login|phpmyadmin|admin\.php|\.env|xmlrpc)/i.test(path || '')) note += ' The agent and path look like a bot probing for common admin pages: harmless when it is a 404, but worth blocking if it is noisy.';
  else if (/kube-probe/.test(ua)) note += ' The agent is a Kubernetes health probe.';
  return R(`${method || 'Request'} ${path || ''} → ${st}`, `An nginx access-log line: ${ip} asked for ${q(path || req)} and got **${st}**: ${note}`, [
    ['Client IP', ip, 'The address the request came from (`$remote_addr`).'], ['Identity / user', user === '-' ? '- -' : user, 'Two legacy fields (ident and authenticated user); `-` means unused.'], ['Time', time, 'When nginx finished the request (`$time_local`, with the UTC offset).'],
    ['Request', req, 'The method, the path and the HTTP version.'], ['Status', st, note], ['Bytes', bytes, 'Size of the response body sent to the client.'], ['Referer', ref, 'The page that linked here; `-` means none.'], ['User agent', ua, 'The client software that sent the request.'],
    ...(t ? [['Request time', t, 'Seconds nginx spent on the request (the `$request_time` field this log format adds at the end).']] : [])]);
}
const JMSG = [
  [/Started (.+)\.$/, 'systemd started the unit: the first line of a service\'s life in the journal.'],
  [/Unable to locate executable '(.+)': Permission denied/, 'systemd could not run `$1`: the file exists but is not executable. Fix: `sudo chmod +x $1`, then `sudo systemctl restart` the unit.'],
  [/Failed at step EXEC spawning (.+): Permission denied/, 'The last step before running `$1` (the exec) was refused with "Permission denied": the execute bit is missing.'],
  [/Main process exited, code=exited, status=203\/EXEC/, 'The service\'s main process exited with status 203/EXEC: systemd could not execute the program in `ExecStart=` (missing file, no `x` permission, bad shebang).'],
  [/Main process exited, code=killed, status=9\/KILL/, 'The process was killed with SIGKILL (signal 9): by `kill -9`, by the kernel\'s OOM killer, or by systemd after a timeout. It could not clean up.'],
  [/Main process exited, code=exited, status=(\d+)/, 'The process exited by itself with status $1; non-zero means it failed.'],
  [/Failed with result '(.+)'/, 'systemd marks the unit failed; the result `$1` says why (`exit-code`: a non-zero exit, `signal`: killed, `timeout`).'],
  [/Scheduled restart job, restart counter is at (\d+)/, 'The unit has `Restart=` set, so systemd schedules a restart; this is attempt number $1.'],
  [/Start request repeated too quickly/, 'The unit restarted too many times in a short window (StartLimitBurst), so systemd gives up and leaves it `failed`. Fix the cause, then `sudo systemctl reset-failed NAME` and start it again.'],
  [/Failed to start (.+)\.$/, 'systemd gave up starting `$1`: the earlier lines say why.'],
  [/Out of memory: Killed process (\d+) \((\S+)\)/, 'The kernel ran out of memory and its OOM killer killed PID $1 (`$2`). `anon-rss` is the memory it really held. Look for a leak or raise the memory limit.'],
  [/could not connect to (\S+): connection timed out/, 'The application could not reach `$1`: packets get no answer, which points to a network, firewall or security-group problem rather than a crash. Test with `nc -zv HOST PORT`.'],
  [/connect\(\) failed \(111: Connection refused\) while connecting to upstream/, 'nginx is up but nothing listens at the upstream address it proxies to, so visitors get 502 Bad Gateway. Check that the app is running with `ss -tlnp` and `systemctl status`.'],
  [/app starting, version=(\S+)/, 'The application\'s own startup message: version $1.'],
];
function journal(line) {
  const m = /^(\w{3} [ \d]\d \d\d:\d\d:\d\d) (\S+) ([^\s:]+(?:\[\d+\])?|\(\S+\)\[\d+\]): (.*)$/.exec(line); if (!m) return null;
  const [, time, host, src, msg] = m; let note = null;
  for (const [re, t] of JMSG) { const x = re.exec(msg); if (x) { note = t.replace(/\$(\d)/g, (_, n) => x[n] ?? ''); break; } }
  return R('A journal line', note || `A log line: the program ${q(src)} on ${host} wrote this message at ${time}.`, [['Time', time, 'When the message was logged (no year: the journal shows the current one).'], ['Host', host, 'The machine that logged it.'], ['Source', src, 'The program and its PID in brackets. `systemd[1]` is the init system itself (PID 1); `kernel` is the kernel.'], ['Message', msg, note || 'What the program reported.']]);
}
function kmsg(line) {
  const m = /^\[\s*(\d+\.\d+)\] (.*)$/.exec(line); if (!m) return null;
  let note = null; for (const [re, t] of JMSG) { const x = re.exec(m[2]); if (x) { note = t.replace(/\$(\d)/g, (_, n) => x[n] ?? ''); break; } }
  return R('A kernel message', note || 'A line from the kernel ring buffer.', [['Timestamp', m[1], 'Seconds since the machine booted (about ' + (num(m[1]) / 86400).toFixed(1) + ' days).'], ['Message', m[2], note || 'What the kernel reported.']]);
}
const PASSWD = /^([\w.-]+):(x|\*|!):(\d+):(\d+):([^:]*):([^:]*):([^:]*)$/;
const SHADOW = /^([\w.-]+):([^:]*):(\d*):(\d*):(\d*):(\d*):(\d*):(\d*):(\d*)$/;
function accountLine(line) {
  let m = PASSWD.exec(line);
  if (m) return R('An account (/etc/passwd)', `User ${q(m[1])}, UID ${m[3]}${m[3] === '0' ? ' (root: full privileges)' : num(m[3]) < 1000 ? ' (a system account)' : ''}. Its login shell is ${q(m[7])}${/nologin|false/.test(m[7]) ? ': nobody can log in as this account, it only owns a service' : ''}.`, [
    ['name', m[1], 'The login name.'], ['password', m[2], '`x` means the real hash is in /etc/shadow, which only root can read.'], ['UID', m[3], 'The numeric user ID; 0 is root.'], ['GID', m[4], 'The primary group ID.'], ['comment', m[5] || '(empty)', 'Full name or notes (GECOS).'], ['home', m[6], 'The home directory.'], ['shell', m[7], 'The program started at login; `/usr/sbin/nologin` refuses logins.']]);
  m = SHADOW.exec(line);
  if (m && /^(\*|!|!!|\$)/.test(m[2])) return R('A password entry (/etc/shadow)', `The password record of ${q(m[1])}: ${m[2] === '*' || m[2][0] === '!' ? 'no password login is possible (the hash field is locked)' : 'a password hash (`' + m[2].slice(0, 4) + '…` marks the algorithm; `$y$` is yescrypt)'}. Only root can read this file.`, [
    ['name', m[1], 'The account.'], ['password', m[2], '`*` or `!` locks password login; `$id$salt$hash` is a hash.'], ['last change', m[3], 'Days since 1970-01-01 when the password last changed.'], ['min', m[4], 'Days before it may be changed again.'], ['max', m[5], 'Days after which it must be changed (99999 = never).'], ['warn', m[6], 'Days of warning before it expires.'], ['inactive', m[7] || '(empty)', 'Days after expiry before the account is locked.'], ['expire', m[8] || '(empty)', 'Account expiry date.']]);
  return null;
}
const SHAPES = [
  l => lsRow(l),
  l => nginxLine(l),
  l => journal(l), l => kmsg(l), l => accountLine(l),
  l => { const m = /^\[(\d+)\] (\d+)$/.exec(l); return m && R('A background job', `The shell started the command in the background (it ended with ${q('&')}): job number ${m[1]}, process ID ${m[2]}. Your prompt returns at once. ${q('jobs')} lists jobs, ${q('kill %' + m[1])} stops it, ${q('fg %' + m[1])} brings it back.`); },
  l => { const m = /^\[(\d+)\]\s+([+-])\s+(?:(\d+) )?(running|suspended|terminated|done|exit (\d+)|continued)\b\s*(.*)$/.exec(l); if (!m) return null; return R('A job status', `Job ${m[1]} ${m[4] === 'running' ? 'is still running in the background' : m[4] === 'terminated' ? 'was terminated by a signal (for example `kill`)' : m[4] === 'done' ? 'finished normally' : m[5] ? 'ended with exit status ' + m[5] + (m[5] === '127' ? ': the command was not found' : '') : 'changed state'}: ${q(m[6] || '')}. The ${q(m[2])} marks the ${m[2] === '+' ? 'current job (what `fg` takes by default)' : 'previous job'}.`); },
];

// ---------------------------------------------------------------- the command's own output
const EXIT = { 0: 'success: the last command exited with 0.', 1: 'failure: a general error (the command reported a problem). Commands decide what 1 means; for `grep` it means "no match".', 2: 'misuse of the command (bad option or missing argument); `ls` also returns 2 for a path it cannot access.', 124: 'the `timeout` command stopped the program because it ran too long.', 126: 'the file was found but cannot be run (no execute permission).', 127: '"command not found".', 130: 'stopped by Ctrl-C (128 + signal 2).', 137: 'killed by SIGKILL (128 + 9): `kill -9` or the OOM killer.', 143: 'terminated by SIGTERM (128 + 15): a normal `kill`.' };
const ENVNOTE = { PATH: 'The folders searched, in order, for a program you type. Here `~/bin` comes first, so your own scripts win.', TERM: 'The terminal type programs should assume.', LANG: 'The locale: language and character encoding.', HOME: 'Your home directory (what `~` means).', USER: 'The user name.', LOGNAME: 'The login name.', SHELL: 'Your login shell (the one you were given, not necessarily the one running now).', PWD: 'The current directory.', SHLVL: 'How many shells are nested inside each other: 1 is the first.', HOSTNAME: 'The machine\'s (or pod\'s) name.', EDITOR: 'The editor programs open when they need you to write text.', NODE_VERSION: 'Set by the official Node image: the version it installed.', DATABASE_URL: 'A connection string: `scheme://user:password@host:port/database`. It holds a password in plain text: anyone who can run `env` or read `/proc/PID/environ` here sees it, so prefer Secrets and rotate it if it leaked.', KUBERNETES_SERVICE_HOST: 'Injected into every pod: the in-cluster address of the Kubernetes API server. Seeing it is the quickest sign you are inside a pod.', KUBERNETES_SERVICE_PORT: 'The port of the Kubernetes API server Service.', KUBERNETES_PORT: 'The same API server address in the older Docker-link style (`tcp://host:port`).' };
function envLine(line) {
  const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line); if (!m) return null;
  const svc = /^([A-Z0-9_]+)_SERVICE_(HOST|PORT)$/.exec(m[1]);
  return R('An environment variable', ENVNOTE[m[1]] || (svc ? `Kubernetes service discovery: the Service ${q(svc[1].toLowerCase().replace(/_/g, '-'))} has this ${svc[2] === 'HOST' ? 'virtual IP' : 'port'}. Pods get it for every Service that existed when they started.` : `The variable ${q(m[1])} is set to ${q(m[2])} for this shell and every program it starts.`));
}
function describeFind(a) {
  const t = [], root = a.filter(x => !x.startsWith('-'))[0]; let i = 0;
  for (; i < a.length; i++) {
    const x = a[i], v = a[i + 1];
    if (x === '-type') t.push({ f: 'a regular file', d: 'a folder', l: 'a symbolic link' }[v] || 'of type ' + v), i++;
    else if (x === '-name' || x === '-iname') t.push(`its name matches ${q(v)}${x === '-iname' ? ' (ignoring case)' : ''}`), i++;
    else if (x === '-size') { const m = /^([+-]?)(\d+)([ckMGb]?)$/.exec(v || ''); if (m) t.push(`its size is ${m[1] === '+' ? 'more than' : m[1] === '-' ? 'less than' : 'about'} ${m[2]}${{ c: ' bytes', k: ' KiB', M: ' MiB', G: ' GiB', b: ' blocks', '': ' blocks' }[m[3]]}`); i++; }
    else if (x === '-mtime') { const m = /^([+-]?)(\d+)$/.exec(v || ''); if (m) t.push(`it was last modified ${m[1] === '+' ? 'more than' : m[1] === '-' ? 'less than' : 'exactly'} ${m[2]} day(s) ago`); i++; }
    else if (x === '-user') t.push(`it is owned by ${v}`), i++;
    else if (x === '-maxdepth') t.push(`it is at most ${v} level(s) below the start`), i++;
  }
  return { root, tests: t };
}
const awkProg = st => st.args.find(a => /[{]/.test(a)) || '';
const nginxFile = st => /access\.log|error\.log/.test(st.args.join(' '));
const fileOf = st => operands(st).filter(a => /[./]/.test(a)).pop();
const FIELD = { 1: 'the client IP', 7: 'the request path', 9: 'the HTTP status' };

// does `echo ARGS` plausibly print this line? Variables and {} become wildcards.
const echoMatches = (args, line) => {
  const parts = args.join(' ').split(/\$\{[^}]*\}|\$\([^)]*\)|\$[?$!@*#]|\$[A-Za-z_]\w*|\{\}/);
  return new RegExp('^' + parts.map(x => x.replace(/[.*+?^()|[\]\\$]/g, '\\$&')).join('.*') + '$').test(line);
};
const BY = {
  whoami: l => /^\S+$/.test(l) && R('Your user name', `${q(l)} is the account every command in this shell runs as (the effective user).${l === 'root' ? ' You are root: nothing is off limits, so be careful.' : ' After `sudo -i` it would say `root`.'}`),
  id: (l, st) => {
    const m = /^uid=(\d+)\((\S+)\) gid=(\d+)\((\S+)\) groups=(.+)$/.exec(l);
    if (m) { const g = m[5].split(','); return R('Who you are', `User ${q(m[2])} (UID ${m[1]}), main group ${q(m[4])}, member of ${g.length} groups.${/\(sudo\)|\(wheel\)/.test(m[5]) ? ' Being in `sudo` means you may run commands as root.' : ''}${/\(docker\)/.test(m[5]) ? ' `docker` is root-equivalent: it can mount the whole filesystem.' : ''}`, [['uid', m[1] + '(' + m[2] + ')', 'Your user: number and name. 0 would be root.'], ['gid', m[3] + '(' + m[4] + ')', 'Your main group: new files get this group.'], ['groups', m[5], 'Every group you belong to: `sudo` may use sudo, `adm` may read logs in /var/log, `docker` may use Docker.']]); }
    return flag(st, 'u') || flag(st, 'n') ? R('Your user name', `${q(l)}: the output of ${q('id ' + st.args.join(' '))}, just the part you asked for.`) : null;
  },
  hostname: l => /^[\w.-]+$/.test(l) && R('The machine\'s name', `${q(l)} is this machine's hostname: it is in your prompt, and the first thing to check so you do not run a command on the wrong server.`),
  uname: l => {
    if (/^Linux \S+ \S+ #/.test(l)) { const w = l.split(/ +/); return R('System information', `Linux kernel ${w[2]} on ${w[1]}, ${w[w.length - 2]} hardware.`, [['Linux', 'kernel name', 'The operating-system kernel (`-s`).'], [w[1], 'node name', 'The hostname (`-n`).'], [w[2], 'kernel release', 'The kernel version (`-r`): the one to quote in bug reports.'], [w.slice(3, -4).join(' '), 'kernel version', 'The build number and date of this kernel (`-v`).'], [w[w.length - 4], 'machine', 'The hardware architecture (`-m`): x86_64 is 64-bit Intel/AMD.']]); }
    if (/^\d+\.\d+\.\d+/.test(l)) return R('Kernel release', `The kernel version of this machine (${q('uname -r')}). Containers share the host's kernel, so a pod prints its node's.`);
    if (/^(x86_64|aarch64|arm64|armv\d\w*|i686)$/.test(l)) return R('Machine architecture', `${q(l)} is the CPU architecture (${q('uname -m')}): ${l === 'x86_64' ? '64-bit Intel/AMD' : '64-bit ARM'}. Download binaries and images built for it.`);
    return null;
  },
  echo: (l, st, x) => {
    if (!st.args.length) return null; // a bare `echo` only prints the newline
    if (!echoMatches(st.args.filter(a => a !== '-n' && a !== '-e'), l)) return null; // another command's line
    if (st.args.join(' ') === '$?') return /^\d+$/.test(l) ? R('Exit status', `${q('$?')} is the exit status of the previous command: ${l} = ${EXIT[l] || (num(l) > 128 ? 'killed by signal ' + (num(l) - 128) + ' (128 + signal number).' : 'a failure: the program chose this code.')} 0 is the only success.`) : null;
    const before = x.sts[x.k]; const prev = x.sts[x.k - 1];
    if (before.op === '&&') return R('Printed because the test passed', `${q('echo')} only ran because the command before ${q('&&')} succeeded (exit 0), so you are reading the "yes" branch: ${q(l)}.`);
    if (before.op === '||') return R('Printed because the test failed', `${q('echo')} only ran because the command before ${q('||')} failed (non-zero exit), so you are reading the fallback branch: ${q(l)}.`);
    if (prev && /^\$[A-Za-z_]/.test(st.args[0] || '')) return R('A variable\'s value', `${q(st.args[0])} was replaced by its value before ${q('echo')} printed it: ${q(l)}. In single quotes it would have stayed literal.`);
    if (/^\$[A-Za-z_]\w*$/.test(st.args[0] || '')) return R('A variable\'s value', `The shell replaced ${q(st.args[0])} by its value, ${q(l)}, before ${q('echo')} printed it.`);
    if (/\$/.test(st.raw) && /'[^']*\$[^']*'/.test(st.raw) && !/"/.test(st.raw)) return R('Printed literally', `Single quotes stop the shell from expanding ${q('$')}: ${q('echo')} printed the text exactly as typed. Use double quotes if you want the variable replaced.`);
    if (/\$\?/.test(st.raw)) return R('Exit status', `${q('$?')} was replaced by the exit status of the command that ran just before: ${q(l)}. 0 means success, anything else a failure.`);
    if (/\$/.test(st.raw)) return R('A variable expanded', `Inside double quotes the shell replaced the ${q('$VARIABLE')} with its value before ${q('echo')} printed the line.`);
    return R('Printed by echo', `${q('echo')} printed its arguments as plain text (the shell removes the quotes first): ${q(l)}.`);
  },
  printf: () => R('Printed by printf', `${q('printf')} prints exactly what its format says: ${q('\\n')} is a newline, and the format is reused for every remaining argument, which is why ${q('printf \'%s\\n\' a b c')} prints one item per line. Unlike ${q('echo')} it adds nothing you did not write.`),
  env: l => envLine(l), printenv: l => envLine(l),
  nproc: l => /^\d+$/.test(l) && R('CPU count', `This machine (or container) can run ${s(l, 'thing')} at once. Compare it with the load average: a load above ${l} means processes are queueing for a CPU.`),
  uptime: l => {
    const m = /^\s*(\d\d:\d\d:\d\d) up (.+?),\s+(\d+) users?,\s+load averages?: ([\d.]+), ([\d.]+), ([\d.]+)$/.exec(l); if (!m) return null;
    return R('Uptime and load', `Up ${m[2]}. The load average is ${m[4]}, ${m[5]}, ${m[6]} over the last 1, 5 and 15 minutes: the number of processes running or waiting for a CPU or disk. ${num(m[4]) > num(m[6]) ? 'It is rising' : 'It is steady or falling'}; compare it with ${q('nproc')}.`, [['Time', m[1], 'The current time.'], ['up', m[2], 'How long since the last boot.'], ['users', m[3], 'Logged-in sessions.'], ['load average', `${m[4]}, ${m[5]}, ${m[6]}`, '1, 5 and 15-minute averages. Around the CPU count means fully busy; far above means a queue.']]);
  },
  cat: (l, st) => {
    const p = fileOf(st) || '';
    let m;
    if ((m = /^\s*(\d+)\t(.*)$/.exec(l)) && (flag(st, 'n') || flag(st, 'b'))) { const inner = fileRule(st, m[2])?.body; return R('A numbered line', `${q('cat -n')} added the number ${m[1]} and a tab in front; the file's own line is ${m[2].trim() ? q(m[2]) : 'empty'}.${inner ? ' ' + inner : ''}`); }
    if (/loadavg$/.test(p) && (m = /^([\d.]+) ([\d.]+) ([\d.]+) (\d+)\/(\d+) (\d+)$/.exec(l))) return R('/proc/loadavg', 'The kernel\'s load figures, read straight from a file.', [['1 min', m[1], 'Load average over the last minute.'], ['5 min', m[2], 'Over the last five minutes.'], ['15 min', m[3], 'Over the last fifteen minutes.'], ['running/total', m[4] + '/' + m[5], 'Currently runnable scheduling entities / all of them.'], ['last PID', m[6], 'The most recently assigned process ID.']]);
    if (/\.git\/HEAD$/.test(p) && (m = /^ref: refs\/heads\/(\S+)$/.exec(l))) return R('.git/HEAD', `HEAD holds a reference, not a commit: it points to the branch ${q(m[1])}, so your next commit moves ${q(m[1])}.`);
    if (/\.git\/HEAD$/.test(p) && /^[0-9a-f]{40}$/.test(l)) return R('.git/HEAD', 'HEAD holds a bare commit id instead of a branch name: this is a **detached HEAD**. New commits belong to no branch until you `git switch -c NAME`.');
    if (/\.git\/refs\/heads\//.test(p) && /^[0-9a-f]{40}$/.test(l)) return R('A branch file', `A branch is just this file: the id of the commit it points to (${q(l.slice(0, 7))}). A new commit overwrites it with the new id.`);
    if (/\/proc\/\S*\/?cmdline$/.test(p) || /cmdline/.test(p)) return R('A process\'s command line', 'The arguments of that process, separated by NUL bytes (shown here as spaces or nothing). For PID 1 in a pod it is the app itself, not an init system: the clearest sign of a container.');
    if ((m = /^(Name|State|Pid|PPid|Uid|VmRSS|Threads):\s*(.*)$/.exec(l)) && /status$/.test(p)) return R('/proc/PID/status', { Name: 'The process name.', State: 'Its state: S sleeping, R running, D waiting on I/O, Z zombie.', Pid: 'Its process ID.', PPid: 'Its parent\'s process ID.', Uid: 'Real, effective, saved and filesystem user IDs, in that order.', VmRSS: 'Resident memory: the RAM it really uses.', Threads: 'How many threads it has.' }[m[1]]);
    if (/memory\.events$/.test(p) && (m = /^(\w+) (\d+)$/.exec(l))) return R('cgroup memory.events', { low: 'Times the cgroup was reclaimed although it was under its `memory.low` protection.', high: 'Times it was throttled for going over `memory.high`.', max: 'Times usage hit `memory.max` and the kernel had to reclaim memory.', oom: 'Times the cgroup ran out of memory.', oom_kill: 'Processes the kernel killed in this cgroup because of OOM. A non-zero value explains exit code 137 / `OOMKilled`.' }[m[1]] + ` Here: ${m[2]}.`);
    return null;
  },
  grep: (l, st) => flag(st, 'c') && /^\d+$/.test(l) ? R('Match count', `${q('grep -c')} prints how many lines matched (not how many times): ${l}.`) : (flag(st, 'n') && /^\d+:/.test(l) ? R('A matching line with its number', `${q('-n')} puts the line number first: this is line ${l.split(':')[0]} of the file, then the line itself.`) : null),
  wc: (l, st) => { const m = /^\s*(\d+)(?:\s+(\S+))?$/.exec(l); return m && R('A count', `${q('wc ' + (st.args[0] || ''))} counted ${m[1]} ${flag(st, 'l') ? 'lines' : flag(st, 'w') ? 'words' : flag(st, 'c') ? 'bytes' : 'items'}${m[2] ? ' in ' + q(m[2]) : ' in what was piped in'}. A line is one newline character.`); },
  sort: () => null,
  uniq: (l, st) => { const m = flag(st, 'c') && /^\s*(\d+) (.+)$/.exec(l); return m && R('A counted value', `${q(m[2])} appeared ${s(m[1], 'time')}. ${q('uniq -c')} counts repeated neighbouring lines, which is why ${q('sort')} comes first; ${q('sort -rn')} then puts the biggest counts on top.`); },
  awk: (l, st) => {
    const p = awkProg(st), fs = (st.args.find(a => /^-F/.test(a)) || '').slice(2) || (st.args[st.args.indexOf('-F') + 1] || '');
    let m = /\$\(NF-(\d+)\)/.exec(p) || /\$(\d+)/.exec(p.replace(/^[^{]*/, ''));
    const sep = fs ? `split on ${q(fs)}` : 'split on whitespace', cond = /^[^{]+(?={)/.exec(p);
    if (/\$\(NF-(\d+)\)/.test(p)) return R('One awk field', `${q(l)} is the field ${/NF-(\d+)/.exec(p)[1]} places before the last one (${q('$(NF-' + /NF-(\d+)/.exec(p)[1] + ')')}) of each line, ${sep}${/Failed password/.test(st.raw) ? '. In sshd\'s "Failed password for USER from IP port N ssh2" lines that is the attacker\'s IP address' : ''}.`);
    if (m) return R('One awk field', `${q(l)} is field ${m[1]} (${q('$' + m[1])}) of each input line, ${sep}${nginxFile(st) && FIELD[m[1]] ? '. In an nginx access log field ' + m[1] + ' is ' + FIELD[m[1]] : ''}${cond ? `. Only lines where ${q(cond[0].trim())} are printed${nginxFile(st) && /\$9/.test(cond[0]) ? ' (field 9 is the status code)' : ''}` : ''}.`);
    return R('awk output', `A line printed by your awk program ${q(p)}.`);
  },
  cut: (l, st) => { const d = st.args.find(a => /^-d/.test(a)); const f = st.args.find(a => /^-f/.test(a)); return R('One or more fields', `${q('cut')} kept only ${f ? 'field ' + f.slice(2) : 'the selected part'} of each line (fields are separated by ${d ? q(d.slice(2).replace(/^'|'$/g, '') || ' ') : 'tabs'}): ${q(l)}.`); },
  sed: (l, st) => {
    if (flag(st, 'i')) return null;
    const sub = /s(.)(.+?)\1(.*?)\1/.exec(st.args.find(a => /^s./.test(a)) || '');
    if (flag(st, 'n') && st.args.some(a => /p$/.test(a))) return R('A selected line', `${q('-n')} turns off sed's automatic printing and ${q(st.args.find(a => /p$/.test(a)))} prints only those lines, so you get just this part of the file.`);
    if (sub) return R(sub[3] && l.includes(sub[3]) ? 'A line the edit changed' : 'A line passed through', sub[3] && l.includes(sub[3]) ? `This line contains ${q(sub[3])}: ${q('s/' + sub[2] + '/' + sub[3] + '/')} replaced ${q(sub[2])}. sed only prints the result; the file on disk is unchanged unless you add ${q('-i')}.` : `Unchanged by ${q('s/' + sub[2] + '/' + sub[3] + '/')}, so sed printed it as it is.`);
    return null;
  },
  tee: (l, st, x) => { const p = x.sts[x.k - 1]; return p && /^(echo|printf)$/.test(p.name) ? R('Written and shown', `${q('tee')} copied its input to ${q(operands(st)[0] || 'the file')} and also to the screen.${st.wrap.includes('sudo') ? ' Because ' + q('sudo') + ' applies to tee, the write is done as root: this is how you write a root-owned file from a pipe, where ' + q('sudo echo … > file') + ' fails (the redirect is done by your own shell).' : ''}${flag(st, 'a') ? ' ' + q('-a') + ' appends instead of overwriting.' : ''}`) : null; },
  ls: (l, st) => {
    if (/^total [\d.]+[KMGT]?$/.test(l)) return R('Total blocks', `Disk space used by the entries listed below (1 KiB blocks, or K/M/G with -h), not counting what is inside sub-folders.`);
    if (flag(st, 'l') || flag(st, 'g') || flag(st, 'o')) return lsRow(l);
    return R('File names', `The names ${q('ls')} found, laid out in columns${flag(st, 'a') || flag(st, 'A') ? ', hidden dot-files included' : ' (names starting with a dot are hidden unless you add -a)'}. Folders and files look alike here: ${q('ls -l')} or ${q('ls -F')} tells them apart.`);
  },
  stat: (l, st) => {
    let m;
    if ((m = /^\s*File: (.+)$/.exec(l))) return R('Stat: file', `The path that was asked about: ${q(m[1])}.`);
    if ((m = /^\s*Size: (\d+)\s+Blocks: (\d+)\s+IO Block: (\d+)\s+(.+)$/.exec(l))) return R('Stat: size', `${m[1]} bytes of content, taking ${m[2]} blocks of 512 bytes on disk, read in chunks of ${m[3]} bytes. The type is: ${m[4]}.`);
    if ((m = /^Device: (\S+)\s+Inode: (\d+)\s+Links: (\d+)/.exec(l))) return R('Stat: device and inode', `The file lives on device ${m[1]}, with inode number ${m[2]} (its identity on that filesystem), and has ${m[3]} hard link(s).`);
    if ((m = /^Access: \((\d{4})\/(\S+)\)\s+Uid: \(\s*(\d+)\/\s*(\S+)\)\s+Gid: \(\s*(\d+)\/\s*(\S+)\)/.exec(l))) return R('Stat: permissions', `Mode ${q(m[1])} (${q(m[2])}), owned by ${m[4]} (UID ${m[3]}) and group ${m[6]} (GID ${m[5]}). The leading 1 in 1777 is the sticky bit.`.replace(/ The leading 1.*$/, m[1][0] === '1' ? ' The leading 1 is the sticky bit.' : ''));
    if ((m = /^\s*(Access|Modify|Change|Birth): (\S+ \S+)/.exec(l))) return R('Stat: ' + m[1].toLowerCase() + ' time', { Access: 'Last time the content was read.', Modify: 'Last time the content was changed (what `ls -l` shows).', Change: 'Last time the file\'s metadata (owner, mode, name) changed.', Birth: 'When the file was created.' }[m[1]]);
    if (st.args.includes('-c') || st.args.some(a => /^--format/.test(a))) {
      const f = st.args[st.args.indexOf('-c') + 1] || '', ph = f.match(/%[a-zA-Z]/g) || [], w = l.split(/ +/);
      const NAME = { '%a': 'permissions in octal', '%A': 'permissions as text', '%U': 'owner name', '%G': 'group name', '%n': 'file name', '%s': 'size in bytes', '%u': 'owner UID', '%g': 'group GID', '%F': 'file type', '%y': 'last modification time', '%i': 'inode number' };
      if (ph.length && w.length >= ph.length) return R('Stat with a format', `${q('stat -c ' + f)} printed only what you asked for: ${ph.map((p, i) => `${q(p)} = ${NAME[p] || 'a field'} (${q(w[i])})`).join(', ')}.`);
    }
    return null;
  },
  find: (l, st) => {
    if (/^\.git\/objects\/[0-9a-f]{2}\/[0-9a-f]{38}$/.test(l)) return R('A Git object', `A loose Git object: the SHA-1 is the folder name (${l.slice(13, 15)}) plus the file name; its content is compressed, read it with ${q('git cat-file -p ' + l.slice(13, 15) + l.slice(16, 23))}.`);
    if (!/^(?:\/|\.\/?|~)\S*$/.test(l)) return null;
    const d = describeFind(st.args);
    return R('A path find matched', `${q(l)} is under ${q(d.root || '.')} and passed every test: ${d.tests.length ? d.tests.join(' and ') : 'there were no tests, so find lists everything'}.`);
  },
  tree: (l) => !/[├└│]|^\d+ director|^[/.~]\S*$/.test(l) ? null : /[├└│]|^\d+ director/.test(l) ? R('A directory tree', /^\d+ director/.test(l) ? 'The totals: how many folders and files tree walked (the top folder is not counted as a folder).' : 'The folder drawn as a tree: `├──` is an entry with more after it, `└──` the last entry, `│` a branch that continues. Names indented below another are inside it.') : R('The starting folder', 'The folder tree was pointed at; everything below is inside it.'),
  readlink: l => R('Resolved path', `${q('readlink -f')} followed every symbolic link and printed the real path: ${q(l)}.`),
  pwd: (l, st) => R('Current directory', `${q(l)} is where you are. ${flag(st, 'P') ? 'With -P symbolic links are resolved to the real folder.' : 'By default pwd prints the path you typed, with symlinks as you walked them; -P prints the physical one.'}`),
  cd: (l, st) => st.args[0] === '-' && /^[~/]/.test(l) && R('The directory you jumped to', `${q('cd -')} switched back to the previous directory (${q('$OLDPWD')}) and printed it so you can see where you landed.`),
  which: l => /^\//.test(l) ? R('Where the program lives', `${q(l)} is the file that runs when you type its name: ${q('which')} searched ${q('$PATH')} from left to right and printed the first match. A name missing from the output is not installed (or not in PATH).`) : null,
  type: l => { let m;
    if ((m = /^(\S+) is an alias for (.+)$/.exec(l))) return R('An alias', `${q(m[1])} is an alias: the shell replaces it with ${q(m[2])} before running. ${q('type')} shows what a name really is.`);
    if ((m = /^(\S+) is a shell builtin$/.exec(l))) return R('A builtin', `${q(m[1])} is built into the shell itself, not a separate program, so it has no file on disk and no man page.`);
    if ((m = /^(\S+) is (\/\S+)$/.exec(l))) return R('A program', `${q(m[1])} is the program at ${q(m[2])}: the file the shell runs when you type its name.`);
    return null; },
  alias: l => /^[\w.-]+=/.test(l) ? R('An alias', `Typing ${q(l.split('=')[0])} runs ${q(l.slice(l.indexOf('=') + 1).replace(/^'|'$/g, ''))}. Aliases are shortcuts defined in ${q('~/.zshrc')} (or ${q('~/.bashrc')}); they only exist in interactive shells.`) : null,
  history: l => { const m = /^\s*(\d+)\s+(.*)$/.exec(l); return m && R('A history entry', `Command number ${m[1]} you typed in this shell: ${q(m[2])}. ${q('!' + m[1])} runs it again, ${q('!!')} repeats the last one, Ctrl-R searches.`); },
  '!!': (l, st, x) => x.ctx.i === 0 && /^(sudo )?!!/.test(st.raw) ? R('The command that ran', `${q('!!')} is replaced by the previous command, and zsh prints the result of the expansion first. ${st.wrap.includes('sudo') ? q('sudo !!') + ' reruns it as root, the fix for "permission denied".' : ''}`) : run({ ...x.ctx, cmd: x.ctx.out[0].text, i: x.ctx.i }, true),
  umask: l => /^0?\d{3,4}$/.test(l) && R('The permission mask', `New files lose the permission bits in ${q(l)}. With 022, files start at 666 and become ${q('644 (rw-r--r--)')}, folders 777 → ${q('755')}: group and others cannot write.`),
  kill: (l, st) => flag(st, 'l') && /^HUP /.test(l) ? R('Signal names', 'The signals you can send: `kill -HUP`, `-INT` (Ctrl-C), `-TERM` (15, the polite default), `-KILL` (9, cannot be caught). Prefer TERM first: KILL gives the program no chance to clean up.') : null,
  pgrep: l => { const m = /^(\d+) (.+)$/.exec(l); return m && R('A matching process', `${q('pgrep -a')} prints the PID (${m[1]}) and the full command line of every process whose name matches: ${q(m[2])}. Drop ${q('-a')} to get only PIDs, ready for ${q('kill $(pgrep …)')}.`); },
  pstree: () => R('The process tree', 'Parents on the left, their children to the right. PID 1 (systemd or the container\'s app) is the root of everything.'),
  systemctl: (l, st) => {
    let m;
    if (st.args.includes('is-active') && /^(active|inactive|failed|activating|deactivating)$/.test(l)) return R('Unit state', { active: '`active`: the unit is running (or finished successfully).', inactive: '`inactive`: it is not running.', failed: '`failed`: it crashed or could not start. See `systemctl status` and `journalctl -u`.' }[l] || `State ${q(l)}.`);
    if ((m = /^([●○×])\s+(\S+\.\w+) - (.*)$/.exec(l))) return R('The unit', `${q(m[2])} (${m[3]}). The marker in front shows its state: ● (green) active, ○ inactive, × (red) failed.`);
    if ((m = /^\s*(Loaded|Active|Duration|Process|Main PID|Tasks|Memory|CPU|CGroup|Docs|Status):\s*(.*)$/.exec(l))) return R('systemctl status: ' + m[1], { Loaded: 'Was the unit file read, where it is, whether it starts at boot (`enabled`) and the vendor preset.', Active: 'The state and since when. `failed (Result: exit-code)` means it exited non-zero; `active (running)` is healthy.', Duration: 'How long it ran before it stopped.', Process: 'The command systemd ran and how it ended; `status=203/EXEC` means it could not even execute it.', 'Main PID': 'The main process and how it ended.', Tasks: 'Threads/processes in the unit and the limit.', Memory: 'Memory the unit\'s cgroup is using.', CPU: 'Total CPU time the unit has used.', CGroup: 'The cgroup with every process in the unit (a tree).', Docs: 'Where the documentation is.', Status: 'A status string the program set itself.' }[m[1]] + (m[1] === 'Active' && /failed/.test(m[2]) ? ' This is the line to act on.' : ''));
    if (/^\s+[└├]─\d+ /.test(l)) return R('A process in the unit', 'A process systemd started for this unit: its PID and command line.');
    if ((m = /^(LOAD|ACTIVE|SUB)\s+= (.*)$/.exec(l))) return R('Legend', `Reminder printed under the table: ${m[1]} = ${m[2]}`);
    if ((m = /^(\d+) loaded units listed\.?$/.exec(l))) return R('Summary', `${s(m[1], 'unit')} matched the filter.`);
    return null;
  },
  journalctl: () => null,
  dmesg: () => null,
  du: (l, st) => { const m = /^([\d.]+[KMGTP]?)\s+(\S.*)$/.exec(l); return m && R('A disk-usage line', `${q(m[2])} takes ${m[1]} on disk (${q('du')} sums everything inside it${flag(st, 's') ? ': -s gives one total per argument' : ''}${flag(st, 'h') ? ', -h prints K/M/G' : ''}). ${q('sort -rh')} puts the biggest first: start cleaning from the top.`); },
  ip: l => {
    let m;
    if ((m = /^(\d+): (\S+?):? <([^>]*)> mtu (\d+) qdisc (\S+)(?: master \S+)? state (\S+)/.exec(l))) return R('A network interface', `Interface ${q(m[2])} (number ${m[1]}) is ${m[6]}. ${/LOWER_UP/.test(m[3]) ? 'LOWER_UP: the link has a carrier (cable/virtual link is up).' : 'No LOWER_UP: the link has no carrier.'}`, [['name', m[2], 'The interface: `lo` is loopback (this machine only), `eth0` is the first Ethernet NIC.'], ['flags', m[3], 'UP = enabled by the admin, LOWER_UP = the link below it works, BROADCAST/MULTICAST = capabilities, LOOPBACK = the local interface.'], ['mtu', m[4], 'The largest packet it sends, in bytes (1500 is typical; 9001 is AWS jumbo frames).'], ['qdisc', m[5], 'The queueing discipline that schedules outgoing packets.'], ['state', m[6], 'Operational state (UNKNOWN is normal for loopback).']]);
    if ((m = /^\s+link\/(\S+) (\S+) brd (\S+)/.exec(l))) return R('Link-layer address', `The hardware (MAC) address of the interface is ${q(m[2])}; ${q(m[3])} is its broadcast address. ${m[1] === 'loopback' ? 'The loopback has none (all zeros).' : ''}`);
    if ((m = /^\s+inet6? (\S+)(?: brd (\S+))? scope (\S+)/.exec(l))) return R('An IP address', `${q(m[1])}: the address and the prefix length (${q('/' + m[1].split('/')[1])} = the size of the network it is on). Scope ${m[3]}: ${m[3] === 'host' ? 'valid only on this machine' : m[3] === 'global' ? 'routable beyond this machine' : 'valid on this link only'}.${m[2] ? ' ' + q(m[2]) + ' is the broadcast address.' : ''}`);
    if (/^\s+valid_lft/.test(l)) return R('Address lifetime', '`forever` means the address is static. A number of seconds means a DHCP lease that will expire unless renewed.');
    if ((m = /^default via (\S+) dev (\S+)(.*)$/.exec(l))) return R('The default route', `Traffic for any address without a more specific route goes out ${q(m[2])} to the gateway ${q(m[1])}. If this line is missing, the machine cannot reach the Internet.`, [['default', 'default', 'Matches every destination not covered by another route.'], ['via', m[1], 'The next hop (gateway).'], ['dev', m[2], 'The interface to send through.']]);
    if ((m = /^(\S+\/\d+) dev (\S+)(.*)$/.exec(l))) return R('A connected network', `${q(m[1])} is directly reachable on ${q(m[2])}: no gateway is needed for these addresses. The kernel added this route itself when the interface got its address.`);
    return null;
  },
  getent: (l, st) => { const m = /^(\S+)\s+(\S+)/.exec(l); return st.args.includes('hosts') && m ? R('A resolved name', `${q(m[2])} resolves to ${q(m[1])} through the same path programs use (nsswitch: /etc/hosts, then DNS). If this works but ${q('nslookup')} does not (or the reverse), look at ${q('/etc/nsswitch.conf')}.`) : null; },
  nslookup: l => {
    let m;
    if ((m = /^Server:\s+(\S+)/.exec(l))) return R('DNS server asked', `${q(m[1])} is the resolver nslookup queried (from ${q('/etc/resolv.conf')}). In a pod it is the cluster DNS Service (CoreDNS).`);
    if ((m = /^Address:\s+(\S+#\d+|\S+:\d+)$/.exec(l))) return R('DNS server address', `The IP and port (53 is DNS) of the resolver that answered: ${q(m[1])}.`);
    if ((m = /^Name:\s+(\S+)/.exec(l))) return R('The name looked up', `The full name the resolver found: ${q(m[1])}. A short name is completed with the search domains of ${q('/etc/resolv.conf')} (for a Service: ${q('.svc.cluster.local')}).`);
    if ((m = /^Address:\s+(\S+)$/.exec(l))) return R('The answer', `${q(m[1])} is the IP address the name resolves to: connect to this one.`);
    return null;
  },
  ping: l => {
    let m;
    if ((m = /^PING (\S+) \(([\d.]+)\)/.exec(l))) return R('Ping started', `ping sends ICMP echo requests to ${q(m[1])} (${m[2]}) and waits for replies. Blank or "100% packet loss" does not prove the host is down: many firewalls and virtual IPs drop ICMP.`);
    if ((m = /^--- (\S+) ping statistics ---$/.exec(l))) return R('Ping summary', `The totals for ${q(m[1])} follow: packets sent, received and lost.`);
    if ((m = /^(\d+) packets transmitted, (\d+) (?:packets )?received, (\d+)% packet loss/.exec(l))) return R('Packet loss', `${m[1]} sent, ${m[2]} came back (${m[3]}% lost). ${m[3] === '100' ? 'Nothing answered: the host is down, or ICMP is blocked, or this is a virtual IP that only forwards TCP/UDP ports.' : m[3] === '0' ? 'The path works.' : 'Some packets are lost: a flaky or saturated link.'}`);
    if ((m = /^(\d+) bytes from (\S+?):? (?:icmp_)?seq=(\d+) ttl=(\d+) time=([\d.]+) ms/.exec(l))) return R('A ping reply', `${q(m[2])} answered request number ${m[3]} in ${m[5]} ms. The TTL (${m[4]}) shows how many hops are left.`);
    return null;
  },
  curl: (l, st) => {
    let m;
    if ((m = /^\* +Trying (\S+?)\.{3}$/.exec(l))) return R('Connecting', `${q('-v')} shows curl's steps. First it opens a TCP connection to ${q(m[1])}. If this step hangs, packets are not getting through (a firewall, or the wrong address).`);
    if ((m = /^\* Connected to (\S+) \((\S+)\) port (\d+)/.exec(l))) return R('Connected', `The TCP connection to ${q(m[1])} (${m[2]}) port ${m[3]} is open: something is listening there. What follows is the HTTP conversation on top of it.`);
    if (/^\* /.test(l)) return R('A note from curl', 'A line starting with `*` is curl\'s own commentary about what it is doing (connections, TLS, redirects); it is not part of the HTTP exchange.');
    if ((m = /^> (\w+) (\S+) (HTTP\/[\d.]+)$/.exec(l))) return R('The request line', `${q('>')} lines are what curl SENT. The request line is the method (${q(m[1])}: ${m[1] === 'GET' ? 'read' : m[1] === 'POST' ? 'create/submit' : 'the action'}), the path ${q(m[2])} and the protocol ${m[3]}.`);
    if ((m = /^> ([\w-]+): (.*)$/.exec(l))) return R('A request header', { Host: 'The site name the request is for: one server can host many sites, and nginx picks the right one with this.', 'User-Agent': 'Which client is calling: curl identifies itself here, which is also what shows up in the server\'s access log.', Accept: 'The content types the client accepts; `*/*` means anything.' }[m[1]] || `A header curl sent with the request: ${m[1]} = ${m[2]}.`);
    if (/^>\s*$/.test(l)) return R('End of the request headers', 'The empty `>` line ends the request headers. For a GET there is no body, so the server can answer now.');
    if ((m = /^< (HTTP\/[\d.]+) (\d{3})\s*(.*)$/.exec(l))) return R('The status line', `${q('<')} lines are what the server REPLIED. ${q(m[2] + ' ' + m[3])}: ${HTTP[m[2]] || 'see the HTTP status list'}`);
    if ((m = /^< ([\w-]+): (.*)$/.exec(l))) return R('A response header', { 'Content-Type': 'The kind of data in the body (and its charset); the client decides how to show it from this.', 'Content-Length': 'The size of the body in bytes.', Server: 'The server software that answered (nginx here).', Date: 'When the server sent the response (always GMT).', Connection: '`keep-alive` leaves the TCP connection open for the next request.', Location: 'Where a redirect (301/302) sends you next.', 'Set-Cookie': 'The server asks the client to store a cookie.', 'Cache-Control': 'How long the answer may be cached.' }[m[1]] || `A header the server sent back: ${m[1]} = ${m[2]}.`);
    if (/^<\s*$/.test(l)) return R('End of the response headers', 'The empty `<` line ends the response headers: the body (the page or data itself) follows on the next lines.');
    if (st.args.some(a => /%\{http_code\}/.test(a)) && /^\d{3}$/.test(l)) return R('HTTP status code', `${q('-w "%{http_code}"')} prints only the status code: ${l} = ${HTTP[l] || 'see the HTTP status list'} (${q('-o /dev/null')} threw the body away, ${q('-s')} silenced the progress meter).`);
    if (/^<(?:html|\/html|body|\/body)>$/.test(l)) return R('HTML page', 'Part of the HTML document the server returned as the body of the response.');
    if (/<title>(\d{3}) .+<\/title>/.test(l) || /<h1>(\d{3}) .+<\/h1>/.test(l)) { const c = (/>(\d{3}) /.exec(l) || [])[1]; return R('An error page', `nginx's built-in error page for **${c}**: ${HTTP[c] || ''}${c === '502' ? ' The proxy is working, the app behind it is not answering: check it with `systemctl status` and `ss -tlnp`.' : ''}`); }
    if (/^<hr><center>nginx/.test(l)) return R('Server signature', 'nginx adds its name and version at the bottom of its error pages.');
    if ((m = /^\{.*"error":\s*"(.*)"/.exec(l))) return R('A JSON error from the app', `The app itself answered, with an error: ${q(m[1])}. So the web server is fine; the app's own dependency is the problem.`);
    return R('The response body', `${q('curl')} prints the body of the server's answer: ${q(l.length > 60 ? l.slice(0, 60) + '…' : l)}. ${st.args.includes('-s') || flag(st, 's') ? '-s hides the progress meter and error text.' : ''}`);
  },
  wget: l => R('The response body', `${q('wget -qO-')} writes the downloaded body to the terminal instead of a file (-q is quiet, -O- means "to stdout"): ${q(l.length > 60 ? l.slice(0, 60) + '…' : l)}.`),
  apt: l => aptLine(l), 'apt-get': l => aptLine(l),
  apk: l => {
    let m;
    if (/^fetch /.test(l)) return R('Fetching the package index', 'Alpine\'s apk downloaded the list of available packages (APKINDEX) from the mirror, so it knows which versions exist.');
    if ((m = /^\((\d+)\/(\d+)\) Installing (\S+) \((\S+)\)$/.exec(l))) return R('Installing a package', `Step ${m[1]} of ${m[2]}: installing ${q(m[3])} version ${m[4]}.`);
    if (/^Executing /.test(l)) return R('A post-install script', 'A trigger that runs after packages are installed (for example, to refresh caches).');
    if ((m = /^OK: (.+) in (\d+) packages$/.exec(l))) return R('Result', `Done: the image now has ${m[2]} packages using ${m[1]}.`);
    return null;
  },
  python3: (l) => R('Printed by Python', `The output of the Python code passed with ${q('-c')}: ${q(l.length > 70 ? l.slice(0, 70) + '…' : l)}.`), python: l => BY.python3(l),
  bash: (l, st) => /BASH_VERSION/.test(st.raw) ? R('Bash version', `${q('$BASH_VERSION')}: the version of the bash that ran the ${q('-c')} string.`) : null,
  sh: (l, st) => /\$0/.test(st.raw) ? R('The shell\'s name', `${q('$0')} is the name the shell was started as: ${q(l)}.`) : null,
  for: () => R('Printed by the loop', `The loop body ran once for each value in its list; each run printed one line. ${q('for')} loops over words; ${q('while read')} loops over lines.`),
  while: l => R('Printed by the loop', `The loop reads one line of input at a time with ${q('read')} and runs its body for each. Here it printed: ${q(l)}.`),
  git: (l, st) => /^[0-9a-f]{40}$/.test(l) && st.args[0] === 'hash-object' ? R('A blob id', `The SHA-1 of the content that was piped in (${q('--stdin')}): the same text always gives the same id, so this equals the id of a file containing ${q('hello')} plus a newline. Add ${q('-w')} to also store it.`) : null,
  date: (l, st) => {
    const f = (st.args.find(a => a[0] === '+') || '').slice(1);
    const T = { '%Y': 'year', '%m': 'month (01-12)', '%d': 'day of the month', '%H': 'hour (00-23)', '%M': 'minute', '%S': 'second', '%F': 'full date, = %Y-%m-%d', '%T': 'time, = %H:%M:%S', '%s': 'seconds since 1970-01-01 (Unix time)', '%Z': 'time-zone name', '%a': 'weekday name', '%b': 'month name' };
    const t = f.match(/%[a-zA-Z]/g) || [];
    return R('The date', t.length ? `${q('date +' + f)} prints the current time in the layout you gave: ${t.map(x => `${q(x)} = ${T[x] || 'a date field'}`).join(', ')}.` : `${q('date')} prints the machine's current date and time, with its time zone. ${q('date +FORMAT')} chooses the layout.`);
  },
  base64: (l, st) => R(flag(st, 'd') || longFlag(st, 'decode') ? 'Decoded text' : 'Encoded text', flag(st, 'd') || longFlag(st, 'decode') ? `${q('base64 -d')} turned the base64 text back into the original bytes: ${q(l)}. Base64 is an encoding, not encryption: anyone can decode a Kubernetes Secret value like this.` : 'base64 rewrote the input using only letters, digits, `+`, `/` and `=`, so binary data can travel as text. It is not encryption.'),
  exit: () => R('The shell was closed', `${q('exit')} (or Ctrl-D) ends the current shell: the pod or ssh session you were in, or the terminal itself. The exit status you give it becomes the status of that shell.`),
  npm: l => { let m;
    if ((m = /^> (\S+@\S+) (\S+)$/.exec(l))) return R('npm runs a script', `${q('npm ' + m[2])} runs the ${q(m[2])} entry of ${q('scripts')} in ${q('package.json')} for the package ${q(m[1])}.`);
    if (/^> /.test(l)) return R('The script\'s command', `The actual command line behind the script: ${q(l.slice(2))}. Its exit code becomes npm's.`);
    if (/^✔ /.test(l)) return R('A passing test', 'A test that passed.');
    if (/^✖ /.test(l)) return R('A failing test', 'A test that failed: the lines under it say what it expected and what it got. A non-zero exit code makes `npm test` (and `git bisect run`) report "bad".');
    if (/^\s+expected\b/.test(l)) return R('The failed expectation', 'What the test expected against what the code returned: start debugging from this difference.');
    return null; },
  timeout: () => null,
  true: () => null,
};
function aptLine(l) {
  let m;
  if (/^(Reading package lists|Building dependency tree|Reading state information)/.test(l)) return R('apt preparing', 'apt reads its package database and works out what the install needs (dependencies).');
  if (/^The following NEW packages will be installed:/.test(l)) return R('Packages to install', 'The packages apt is about to add; the indented line below lists them.');
  if (/^\s+\S+( \S+)*$/.test(l) && /^ {2}/.test(l)) return R('A package name', 'A package apt will install.');
  if ((m = /^(\d+) upgraded, (\d+) newly installed, (\d+) to remove and (\d+) not upgraded\.$/.exec(l))) return R('Plan summary', `${m[1]} upgraded, ${m[2]} newly installed, ${m[3]} to remove. "${m[4]} not upgraded" are other packages with updates that this command left alone.`);
  if (/^Need to get /.test(l)) return R('Download size', 'How much apt has to download from the mirror.');
  if (/^Get:\d+ /.test(l)) return R('A download', 'apt fetched one package: the mirror, the release, the architecture and the size.');
  if (/^Fetched /.test(l)) return R('Download finished', 'Total downloaded and the speed.');
  if (/^(Selecting previously unselected|Unpacking|Setting up) /.test(l)) return R('Installing', 'dpkg is unpacking and configuring the package: first it selects it, then unpacks the files, then runs its setup scripts.');
  return null;
}

// plain command-by-name fallbacks, tried last
const FALL = {
  grep: (l, st) => R('A matching line', `${q('grep')} prints each whole line that ${flag(st, 'v') ? 'does NOT contain' : 'contains'} ${q(operands(st)[0] || 'the pattern')}${flag(st, 'E') ? ' (as an extended regular expression)' : ''}. Add ${q('-c')} to count them, ${q('-n')} to number them.`),
  cat: (l, st) => R('A line of the file', `${q('cat')} prints ${fileOf(st) ? q(fileOf(st)) : 'its input'} unchanged, one line at a time.`),
  head: (l, st) => R('One of the first lines', `${q('head')} prints the first ${st.args.find(a => /^-?\d+$/.test(a) || /^-n/.test(a)) ? 'N' : '10'} lines of its input and stops.`),
  tail: (l, st) => R('One of the last lines', `${q('tail')} prints the last ${st.args.find(a => /^-?\d+$/.test(a) || /^-n/.test(a)) ? 'N' : '10'} lines of its input: the newest entries of a log.`),
  sort: (l, st) => R('A sorted line', `${q('sort')} reordered the lines${flag(st, 'r') ? ' in reverse' : ''}${flag(st, 'n') ? ' numerically' : flag(st, 'h') ? ' by human size (K, M, G)' : ' alphabetically'}${flag(st, 'u') ? ' and dropped duplicates' : ''}.`),
  uniq: () => R('A de-duplicated line', 'uniq collapsed identical neighbouring lines into one.'),
  sudo: (l, st) => st.args.includes('-l') ? R('sudo -l', 'The rules that say what your user may run through sudo.') : null,
};

// a line of a file the stage reads (cat, head, grep, sed, ... or `systemctl cat`): FILES rules, most specific entry first
function fileRule(st, l) {
  const paths = operands(st).filter(a => /[./]/.test(a));
  if (st.name === 'systemctl' && st.args.includes('cat')) paths.push('unit.service');
  if (!paths.length) return null;
  for (const [pathRe, rules] of [...FILES].reverse()) {
    if (!paths.some(p => pathRe.test(p))) continue;
    for (const [re, text] of rules) { const m = re.exec(l); if (m) return { title: null, body: text.replace(/\$(\d)/g, (_, n) => m[n] ?? '') }; }
  }
  return null;
}
function run(ctx, redo) {
  const line = ctx.out[ctx.i].text; if (!line.trim()) return null;
  if (!redo && RULES.some(([re]) => re.test(line))) return null; // fixed messages: the `lines` below explain them
  const t = tableLine(ctx); if (t) return t;
  const sts = stages(/^\|/.test(ctx.cmd) ? 'env ' + ctx.cmd : ctx.cmd); // core.bare() strips the `env` of `env | grep X`
  if (/^\[\d+\]/.test(line)) for (const f of SHAPES.slice(5, 7)) { const r = f(line); if (r) return r; } // job lines come from the shell, whatever the command
  for (let k = sts.length - 1; k >= 0; k--) { const f = BY[sts[k].name]; const r = (f && f(line, sts[k], { ctx, sts, k })) || fileRule(sts[k], line); if (r) return r; }
  for (const f of SHAPES) { const r = f(line); if (r) return r; }
  for (let k = sts.length - 1; k >= 0; k--) { const nm = sts[k].name; if (/\.sh$|^\.\/|^~\//.test(nm)) return R('Printed by a script', `${q(nm)} is a script: this line is something it printed itself (an ${q('echo')} or the output of a command inside it). Read it with ${q('cat ' + nm)} to see which line.`); }
  for (let k = sts.length - 1; k >= 0; k--) { const f = FALL[sts[k].name]; const r = f && f(line, sts[k], { ctx, sts, k }); if (r) return r; }
  return null;
}

// fixed messages and file lines: [regex, explanation with $1…]
// lines of files, by path: the rules apply when the command names such a file (cat, head, grep, sed… or `systemctl cat`)
const FILES = [
  [/\.sh$/, [
    [/^echo (.+)$/, 'The script prints this when it runs: `$1` (`$variables` are replaced by their values at that moment).'],
    [/^curl .*-\w*f\w*s|^curl -fs/, 'A health check: `-f` makes curl fail (exit 22) on an HTTP error, `-s` keeps it quiet and `-o /dev/null` throws the body away, so only the exit status matters. Without `set -e` the script carries on even when this fails.'],
  ]],
  [/./, [
    [/^\s*#\s+\S/, 'A comment: the program ignores everything after `#`. It is a note for people.'],
    [/^set -(?:[euo]+)(?: pipefail)?$/, '`set -e` makes the script stop at the first command that fails (and `-u` on an unset variable, `-o pipefail` on a failure inside a pipe). Without it the script carries on after errors.'],
    [/^(\w+)=\$\{1:-(.*)\}$/, 'Sets `$1` to the first argument of the script, or to `$2` when none is given: `${1:-default}` is "use $1, else the default".'],
  ]],
  [/(?:rc|profile|zshenv|zprofile)$/, [
    [/^export (\w+)=(.+)$/, 'Sets `$1` to `$2` and exports it, so every program started from the shell sees it.'],
    [/^alias (\w[\w.-]*)='?(.+?)'?$/, 'Defines a shortcut: typing `$1` runs `$2`. Put it in `~/.zshrc` so every new shell has it.'],
    [/^setopt (.+)$/, 'zsh options: `autocd` lets you type a folder name to `cd` into it, `hist_ignore_dups` skips a command equal to the previous one in history.'],
    [/^HISTFILE=(.+)$/, 'The file where zsh saves your command history between sessions.'],
    [/^(?:HISTSIZE|SAVEHIST)=(\d+)$/, 'How many history entries zsh keeps in memory (`HISTSIZE`) and saves to the file (`SAVEHIST`): $1.'],
    [/^PROMPT=(.+)$/, 'The zsh prompt: `%n` is your user, `%m` the host, `%1~` the current folder, `%#` a `#` for root and `%` otherwise.'],
  ]],
  [/\.service$|\.socket$|\.timer$/, [
    [/^# (\/\S+\.(?:service|socket|timer|conf|mount))$/, '`systemctl cat` prints the path of each unit file (and drop-in) before its content.'],
    [/^\[(Unit|Service|Install|Socket|Timer|Mount)\]$/, 'A section header of a systemd unit file: `[Unit]` describes it and orders it, `[Service]` says how to run it, `[Install]` says when to enable it.'],
    [/^Description=(.+)$/, 'The human-readable name shown by `systemctl status` and in the journal.'],
    [/^After=(.+)$/, 'Start this unit only after `$1` is reached. It orders startup but does not require it.'],
    [/^ExecStart=(.+)$/, 'The command systemd runs to start the service. It must be an executable file, or systemd fails with `status=203/EXEC`.'],
    [/^Restart=(.+)$/, 'When systemd restarts it: `on-failure` after a non-zero exit, a signal or a timeout, but not after a clean exit. Too many quick restarts makes it give up (`start-limit`).'],
    [/^WantedBy=(.+)$/, 'What `systemctl enable` hooks this unit into: `multi-user.target` is the normal text-mode boot, so the service starts at boot.'],
    [/^(?:User|Group|WorkingDirectory|Environment|EnvironmentFile|Type|RestartSec|ExecStop|ExecReload|ExecStartPre)=(.+)$/, 'A directive of the unit file: it sets how the service runs (the user, folder, environment, restart delay or helper commands).'],
  ]],
  [/os-release$/, [
    [/^PRETTY_NAME="(.+)"$/, 'The distribution\'s display name, `$1`: the line to quote when you ask for help.'],
    [/^VERSION_ID="?([\d.]+)"?$/, 'The release number of the distribution: $1.'],
    [/^ID=(\S+)$/, 'The short distribution id: `$1`. Packages and instructions for `$1` apply.'],
    [/^ID_LIKE=(\S+)$/, 'The distribution family this one derives from: `$1`, so instructions for `$1` usually work too.'],
    [/^(?:NAME|VERSION|HOME_URL)="(.+)"$/, 'A field of `/etc/os-release`: the distribution\'s name, version or home page. It exists on almost every distro, including Alpine.'],
  ]],
  [/resolv\.conf$/, [
    [/^# This is \S+ managed by man:systemd-resolved/, 'systemd-resolved generates this file: it points at a local stub resolver and is rewritten at boot, so edit the resolved configuration, not this file.'],
    [/^nameserver (\S+)$/, 'The DNS server used for lookups: `$1`. `127.0.0.53` is systemd-resolved\'s local stub; in a pod it is the cluster DNS Service.'],
    [/^search (.+)$/, 'The domains appended to short names: looking up `db` also tries `db.` + each of `$1`.'],
    [/^options (.+)$/, 'Resolver options: `edns0` enables larger DNS messages, `trust-ad` trusts DNSSEC validation flags, `ndots:N` is how many dots make a name "absolute".'],
  ]],
  [/\.ya?ml$/, [
    [/^log_level: (\w+)$/, 'How much the app logs: `debug` writes a lot (and can fill the disk), `info` the normal level, `warning`/`error` only problems.'],
    [/^(?:\s{2})?(?:server|database|logging):$/, 'A YAML section: the indented lines below belong to it.'],
    [/^\s{2}(?:port|workers|host|name): \S+$/, 'A setting of the section above, written as `key: value` and indented under it.'],
  ]],
];

const RULES = [
  [/^(\w+): cannot (?:access|stat|statx|remove|open|read) '(.+)': No such file or directory$/, '`$1` looked for `$2` and there is nothing at that path: a typo, the wrong folder (`pwd`), or the file was never created. The command exits with a non-zero status.'],
  [/^cat: \/sys\/fs\/cgroup\/memory\.max: No such file or directory$/, 'That file only exists inside a (non-root) cgroup, such as a container: the host\'s top-level cgroup has no memory limit, so there is no `memory.max` here. A pod\'s limit is in its own `/sys/fs/cgroup/memory.max`.'],
  [/^(\w+): \/proc\/(\d+)\/\S+: No such file or directory$/, 'Process $2 is gone: its `/proc/$2` entry disappears the moment the process exits, so there is nothing to read.'],
  [/^(\w+): (\S.*): Permission denied$/, '`$1` was refused: your user may not read or write `$2`. See who owns it and its mode with `ls -l`; if you should have access, run it with `sudo`, or fix the mode with `chmod`/`chown`. Exit status 1.'],
  [/^(\w+): (\S.*): No such file or directory$/, '`$1` could not open `$2`: there is nothing at that path. Check the spelling and your current directory (`pwd`, `ls`).'],
  [/^(\w+): changing ownership of '(.+)': Operation not permitted$/, 'Only root may give a file to another user, even one you own. Run it with `sudo` (`sudo chown USER FILE`).'],
  [/^find: '(.+)': Permission denied$/, '`find` walked into `$1` but your user may not read it. It carries on with the rest; add `2>/dev/null` to hide these lines, or use `sudo find` to search everything.'],
  [/^rm: missing operand$/, '`rm` was given no file names. In `find … | xargs rm` this happens when `find` matched nothing: GNU `xargs` still runs the command once unless you add `-r`.'],
  [/^Try '(\w+) --help' for more information\.$/, 'The GNU tool printed this after a usage error (a missing or wrong argument). `$1 --help` shows the options.'],
  [/^kill: kill (\d+) failed: no such process$/, 'No process has PID $1: it already exited or was killed, or you typed the wrong number. Check with `ps` or `pgrep -a`.'],
  [/^kill: kill (\d+) failed: operation not permitted$/, 'You may only signal your own processes; PID $1 belongs to another user. `sudo kill $1` works if stopping it is really what you want.'],
  [/^kill: not enough arguments$/, '`kill` received no PID: the `$(pgrep …)` inside matched nothing, so it expanded to an empty string. Check the process name with `pgrep -a`.'],
  [/^sed: can't read (.+): No such file or directory$/, '`sed` could not open `$1`. Check the path with `ls`.'],
  [/^curl: \(7\) Failed to connect to (.+) port (\d+)/, 'curl exit code 7: the TCP connection was refused or unreachable at once, so nothing listens on port $2 of `$1` (or a firewall rejects it). On the target, check `ss -tlnp`.'],
  [/^curl: \(6\) Could not resolve host: (.+)$/, 'curl exit code 6: DNS could not turn `$1` into an IP address. Check the spelling, `/etc/resolv.conf`, and try `getent hosts $1`.'],
  [/^curl: \(28\) /, 'curl exit code 28: it connected or tried to, but no answer arrived in time. A silent timeout usually means a firewall or security group is dropping packets; a refusal (7) would have been instant.'],
  [/^curl: \(22\) /, 'curl exit code 22: the server answered with an HTTP error (400 or higher) and `-f`/`--fail` turned it into a failure.'],
  [/^curl: \(52\) /, 'curl exit code 52: the server accepted the connection and closed it without sending anything.'],
  [/^curl: \(60\) /, 'curl exit code 60: the server\'s TLS certificate cannot be verified (expired, self-signed, wrong name or an unknown CA).'],
  [/^nc: connect to (\S+) \((\S+)\) port (\d+) \(tcp\) timed out/, 'No reply from `$1` ($2) port $3 within the time limit: packets are being dropped, typically by a firewall or security group. A closed port would answer "refused" at once.'],
  [/^nc: connect to (\S+) \((\S+)\) port (\d+) \(tcp\) failed: Connection refused/, 'The host answered but nothing listens on port $3: the service is down or listening elsewhere.'],
  [/^\S+ \(\S+:\d+\) open$/, 'The TCP connection succeeded: something is listening on that port and the network path works. (`nc -z` only tests the connection.)'],
  [/^Connection to \S+ (?:\d+ )?port \[tcp\/\S+\] succeeded!$/, 'The TCP connection succeeded: a server is listening there and the network path is open.'],
  [/^\*\* server can't find (\S+): NXDOMAIN$/, 'The DNS server answered NXDOMAIN: no such name `$1`. In a pod `nslookup` also tries each `search` domain of `/etc/resolv.conf` first, which is why several variants appear.'],
  [/^zsh: command not found: (\S+)$/, 'zsh found no program called `$1` on your `PATH`: a typo, or it is not installed (`sudo apt install`). Exit code 127.'],
  [/^cd: no such file or directory: (.+)$/, '`cd` could not enter `$1`: the folder does not exist from here (nothing at that path). Check with `ls` and `pwd`; a command chained with `&&` after it did not run.'],
  [/^\(vi draws a full-screen editor in the browser page; it cannot run here\)$/, 'A note from the lab: `vi` takes over the whole screen, which this embedded terminal cannot do. In a real terminal it would open the file for editing.'],
  [/^Generating RSA private key, (\d+) bit long modulus/, '`openssl genrsa` is creating a $1-bit RSA private key (the "simulated" tells you the lab only pretends). Keep the key file private: whoever has it can act as you.'],
  [/^zsh: no matches found: (.+)$/, 'The pattern `$1` matched no file, and zsh (unlike bash) treats that as an error instead of passing the pattern on. List the folder with `ls` to see what is there.'],
  [/^zsh: no such file or directory: (.+)$/, 'zsh could not open `$1`; it is the file after `<` or a path you ran. Check the spelling and the current directory.'],
  [/^zsh: permission denied: (.+)$/, 'Your user may not do that with `$1`: for a script, the execute bit is missing (`chmod u+x`); after `>`, you may not write the file, and note that `sudo cmd > file` does not help because your own shell opens the file (use `cmd | sudo tee file`).'],
  [/^zsh: (\w+): parameter not set$/, 'The variable `$1` is not set, and `set -u` (nounset) turns that into an error instead of an empty string.'],
  [/^\+zsh:\d+> /, 'Trace output of `set -x`: the shell prints each command after `+` just before it runs it, with the variables already expanded. Turn it off with `set +x`.'],
  [/^\+ \S+/, 'Trace output of `set -x`: each command is printed after `+` before it runs, with the variables already expanded.'],
  [/^\[sudo\] password for (\S+):/, '`sudo` asks for **your** password (`$1`), not root\'s, once per 15 minutes. A real terminal shows nothing while you type; the dots here are the lab\'s stand-in.'],
  [/^\[dojo\] /, 'A note from the lab itself, not part of any real command\'s output: it points out where this simulator differs from a real machine.'],
  [/^nohup: ignoring input and appending output to '(.+)'$/, '`nohup` makes the command ignore the hangup signal (so it survives closing the terminal) and sends its output to `$1`.'],
  [/^Created symlink (\S+) → (\S+)\.$/, '`systemctl enable` linked the unit into `$1`: systemd now starts it on every boot. `--now` also started it immediately.'],
  [/^logout$/, 'The shell ended: `exit` or Ctrl-D leaves the current shell and, in a login shell, ends the session.'],
  [/^Connection to \S+ closed\.$/, 'The ssh session ended: you are back on the machine you started from.'],
  [/^(?:bash|sh|zsh): (\S+): command not found$/, 'The shell found no program called `$1` on its `PATH`: a typo, or it is not installed on this machine (a slim container often lacks `ps`, `curl`, `bash`). Exit code 127.'],
  [/^(\S+): (?:cannot open|can't open) (\S+): No such file or directory$/, '`$1` could not open `$2`: check the path.'],
  [/^Active Internet connections/, 'The heading of netstat\'s table of sockets; "only servers" means listening sockets only.'],
  [/^Local time:|^\s+Universal time:|^\s+RTC time:|^\s+Time zone:/, 'A line of `timedatectl` output: the machine\'s clock, in local time, UTC, and its zone.'],
  // conflict markers (cat of a file in the middle of a merge)
  [/^<{7}( .+)?$/, 'A merge-conflict marker: the lines under it, down to `=======`, are YOUR side of the conflict (the branch you were on). Edit the file to keep what you want, delete all three marker lines, then `git add` the file.'],
  [/^={7}$/, 'The divider of a merge conflict: your side is above it, the other branch\'s side below. Keep one, the other, or both, then remove the markers.'],
  [/^>{7} .+$/, 'The end of a merge conflict: everything between `=======` and this line came from the branch named here. Remove the three marker lines once the file reads right.'],
  [/^\|{7}( .+)?$/, 'The merge base (diff3 style): what both sides started from, between this line and `=======`.'],
  // shell and config files
  [/^#!\s*(\S+)(?: (\S+))?$/, 'The shebang: the kernel runs this script with `$1`$2 as its interpreter. It only works when the file is executable (`chmod +x`).'],
  [/^(?:No manual entry for) (\S+)$/, 'There is no manual page for `$1`: shell builtins such as `cd` are documented in the shell\'s own manual (`help cd` in bash, `man zshbuiltins` in zsh).'],
  [/^(\S+) \((\d)\)\s+- (.+)$/, 'A manual-page index entry: the name, its section in parentheses (1 commands, 5 file formats, 8 admin tools) and its one-line summary: `$3`.'],
  [/^Usage: \S+/, 'The short usage text printed by `--help`: the command line shape, then the options below it.'],
  [/^\s+-\w(?:, --\S+)?\s{2,}\S.*$/, 'One option of the command: the flag, then what it does. Flags can usually be combined (`-lah` = `-l -a -h`).'],
  [/^Full documentation: man \S+$/, 'Where to read more: the full manual page, with every option and examples.'],
  [/^Matching Defaults entries for (\S+) on (\S+):$/, '`sudo -l` starts with the default settings that apply to `$1` on `$2`.'],
  [/^\s+env_reset, /, 'sudo\'s defaults: `env_reset` starts commands with a clean environment, `secure_path` is the fixed PATH sudo uses, `mail_badpass` mails the admin after a wrong password.'],
  [/^User (\S+) may run the following commands on (\S+):$/, 'The rules that apply to `$1`: each line below says as whom, and which commands.'],
  [/^\s+\((\w+) ?: ?(\w+)\) (.+)$/, 'A sudo rule: `$1` is the user you may become, `$2` the group, and `$3` the commands allowed (`ALL` is any; a password is asked).'],
  [/^(?:top|Tasks|%Cpu\(s\)|MiB Mem|MiB Swap|KiB Mem)\s*[-:]/, 'A line of top\'s summary: `top` is the clock, uptime and load; `Tasks` counts processes by state; `%Cpu(s)` is us(er)/sy(stem)/id(le)/wa(it for I/O); `Mem`/`Swap` are the memory totals.'],
];

export default {
  id: 'shell',
  cmd: /^(?!(?:kubectl|docker|helm|git|terraform)\b)\S/,
  tables: [],
  lines: RULES,
  explain: ctx => run(ctx),
};
