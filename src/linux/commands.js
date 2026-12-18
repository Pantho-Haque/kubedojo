// The Linux course's command dictionary: one entry per command a lesson uses, written to be learned, not just looked up.
// scripts/lib/academy.mjs puts a "Meet the commands" card in front of the first task that uses a command (a short refresher
// later, when a lesson uses flags you have not met yet); `man <cmd>` in the playground prints the same entry.
// tests/tcmds.js fails if a lesson uses a command, subcommand or flag this file does not explain, or if an example does not run.
//
// Entry: name   where the name comes from (the memory hook)
//        what   what it does, in one or two plain sentences
//        use    the shape of the command line
//        flags  [flag, meaning]; a flag that takes a value names it ('-n N'), which also lets '-n5' and '-k2' parse
//        sub    [subcommand, meaning] for git-style commands (kubectl get, systemctl status); 'a|addr' lists short forms
//        ex     [command, what you will see] — every one runs in the playground; { on: 'api' } runs it inside that pod
//        out    { cmd, text, keys: [[piece, meaning]] } — how to read a typical output
//        trap   the mistake people really make with it
//        also   related commands

export const CMDS = {
  // ── Where am I ───────────────────────────────────────────────
  whoami: { name: '"who am I?" — the question, run together into one word', what: 'Prints the user name you are running as right now. After `sudo -i` it says `root`.', use: 'whoami',
    ex: [['whoami', 'deploy']], trap: 'It shows your *effective* user. After `su` or `sudo -i` it changes; `logname` would still show who logged in.', also: ['id'] },
  id: { man: 'print your user and group IDs', name: '"identity": your numeric user and group IDs', what: 'Shows your user ID (uid), main group (gid) and every group you belong to. Groups decide what you may read and run: `sudo`, `docker`, `adm` (logs).', use: 'id [USER]',
    flags: [['-u', 'only the uid number'], ['-g', 'only the main gid'], ['-G', 'all group ids'], ['-n', 'names instead of numbers (with -u, -g or -G)']],
    ex: [['id', 'uid, gid and the group list'], ['id -un', 'just your user name'], ['id root', 'look up another user']],
    out: { cmd: 'id', text: 'uid=1000(deploy) gid=1000(deploy) groups=1000(deploy),4(adm),27(sudo)', keys: [['uid=1000(deploy)', 'your user: number and name. 0 would be root'], ['gid=1000(deploy)', 'your main group: new files get this group'], ['27(sudo)', 'you may use sudo'], ['4(adm)', 'you may read most logs in /var/log']] },
    trap: 'New groups (after `usermod -aG docker you`) only show up in a **new** login. The shell you have keeps the old list.', also: ['whoami', 'groups', 'sudo'] },
  hostname: { name: 'the name of this host (machine)', what: 'Prints the machine\'s name. In a pod it is the pod name, which is the fastest way to know which replica you are in.', use: 'hostname',
    ex: [['hostname', 'web-01']], also: ['uname'] },
  uname: { name: '"Unix name": the kernel names itself', what: 'Prints facts about the running **kernel**: its version and the CPU type. Containers share the host\'s kernel, so a pod shows the node\'s version.', use: 'uname [-a | -r | -m | -s]',
    flags: [['-a', 'all: kernel name, host, release, version, CPU'], ['-r', 'kernel release, e.g. 6.8.0-45-generic'], ['-m', 'machine (CPU) type: x86_64 or aarch64'], ['-s', 'kernel name: Linux'], ['-n', 'host name']],
    ex: [['uname -a', 'everything on one line'], ['uname -r', 'just the kernel release'], ['uname -m', 'x86_64 or aarch64']],
    trap: 'It says nothing about the distro. For "Ubuntu 24.04" read `/etc/os-release`.', also: ['cat', 'hostname'] },
  env: { name: '"environment": the variables a program inherits', what: 'Lists every exported variable (NAME=value). With a command after it, runs that command with extra or changed variables.', use: 'env [NAME=value…] [COMMAND]',
    ex: [['env', 'all exported variables'], ['env | grep PATH', 'just the PATH line'], ['env | sort | head -5', 'the first five, in order']],
    trap: 'A variable you set with `X=1` but did not `export` is **not** in `env`: child programs will not see it.', also: ['printenv', 'export', 'echo'] },
  echo: { name: 'it echoes back what you give it', what: 'Prints its arguments, then a newline. The shell expands `$VARS`, `$?` and globs **before** echo sees them, so echo is how you check what the shell will pass on.', use: 'echo [-n] [-e] TEXT…',
    flags: [['-n', 'no newline at the end'], ['-e', 'understand \\n and \\t (bash; zsh does this by default)']],
    ex: [['echo $SHELL', 'your login shell'], ['echo $?', 'the exit code of the last command'], ['echo "home is $HOME"', 'double quotes expand variables'], ["echo 'home is $HOME'", 'single quotes keep text exactly as typed']],
    trap: '`echo text > file` **replaces** the file; `>>` appends. And `sudo echo x > /etc/f` fails: the redirect runs as you, not root.', also: ['printf', 'tee'] },
  ps: { name: '"process status"', what: 'A snapshot of running processes: who started them, their PID, how much CPU and memory they use, and the command line.', use: 'ps [aux | -ef] [--sort=KEY] | ps -p PID',
    flags: [['aux', 'BSD style, no dash: **a**ll users, **u**ser-oriented columns, also processes with no terminal (**x**)'], ['-e', 'every process'], ['-f', 'full format: UID, PID, PPID (parent), command'], ['-p PID', 'only this process; `$$` is your own shell'], ['--sort KEY', 'order by a column; `-%cpu` = most CPU first'], ['--forest', 'draw parent → child trees'], ['-o COLS', 'choose the columns, e.g. `-o pid,cmd`']],
    ex: [['ps -p $$', 'the shell you are typing into'], ['ps aux --sort=-%cpu | head -5', 'the top CPU users'], ['ps -ef --forest', 'who started whom']],
    out: { cmd: 'ps aux', text: 'USER   PID %CPU %MEM    VSZ   RSS TTY  STAT START TIME COMMAND\ndeploy 1022 97.1  1.2  41200 24800 ?   R    08:50 9:12 python3 report.py', keys: [['PID', 'the process ID you give to kill'], ['%CPU', '100 = one whole core'], ['RSS', 'memory really in RAM, in KiB'], ['STAT', 'R running · S sleeping · D waiting on disk · Z zombie · T stopped'], ['COMMAND', 'the full command line']] },
    trap: 'Slim images have no `ps`. Every process is a folder in `/proc`: `cat /proc/1/cmdline` works with no tools at all.', also: ['pgrep', 'top', 'kill'] },
  cat: { name: '"concatenate": join files, end to end, onto the screen', what: 'Prints whole files. With one file it is "show me this file"; with several it joins them. Also reads the kernel\'s live files under `/proc` and `/sys`.', use: 'cat [-n] FILE…',
    flags: [['-n', 'number every line'], ['-A', 'show hidden characters: tabs as ^I, line ends as $']],
    ex: [['cat /etc/os-release', 'which distro this is'], ['cat /proc/loadavg', 'live load numbers from the kernel'], ['cat -n ~/.zshrc', 'with line numbers']],
    trap: 'For big logs use `less` or `tail`: `cat` floods the screen. And `cat file | grep x` works, but `grep x file` is shorter.', also: ['less', 'head', 'tail'] },
  kubectl: { name: '"kube control": the Kubernetes command line (say "kube-control" or "kube-cuddle")', what: 'Talks to the cluster\'s API server. Here you use it to list pods, open a shell in one, and read its logs and events.', use: 'kubectl VERB [TYPE] [NAME] [flags] [-- COMMAND]',
    sub: [['get', 'list objects: `kubectl get pods`'], ['exec', 'run a command inside a running container'], ['debug', 'add a temporary debug container to a pod (for images with no shell)'], ['describe', 'details and recent **events** for one object (why it restarted)'], ['logs', 'what the container printed to stdout/stderr']],
    flags: [['-i', 'keep stdin open, so you can type'], ['-t', 'give it a terminal (prompt, colours, Ctrl-C)'], ['-n NS', 'namespace to use'], ['--image IMG', 'debug: the image that brings the tools'], ['--target C', 'debug: share this container\'s process list'], ['--previous', 'logs: the container that crashed before this one'], ['-f', 'logs: keep following new lines']],
    ex: [['kubectl get pods', 'every pod, its status and restarts'], ['kubectl exec api-6f7d9c-x2k -- env', 'run one command, no shell'], ['kubectl describe pod worker-5c8b4-q9z', 'events at the bottom say why it restarts'], ['kubectl logs worker-5c8b4-q9z --previous', 'the last words of the crashed container']],
    out: { cmd: 'kubectl get pods', text: 'NAME               READY   STATUS    RESTARTS   AGE\napi-6f7d9c-x2k     1/1     Running   0          3d', keys: [['READY 1/1', 'ready containers / containers in the pod'], ['STATUS', 'Running, Pending, CrashLoopBackOff, OOMKilled…'], ['RESTARTS', 'a growing number means it keeps crashing']] },
    trap: '`--` matters: everything after it is the command to run **in the pod**. Without it, kubectl tries to read `-c` or `-it` as its own flags.', also: ['exit', 'sh'] },
  grep: { name: '"g/re/p": an old editor command — **g**lobally search for a **r**egular **e**xpression and **p**rint the line', what: 'Keeps only the lines that match a pattern. It reads files, or whatever a pipe hands it. The workhorse of log reading.', use: 'grep [options] PATTERN [FILE…]',
    flags: [['-i', '**i**gnore case'], ['-v', 'in**v**ert: lines that do **not** match'], ['-c', '**c**ount matching lines instead of printing them'], ['-n', 'show line **n**umbers'], ['-E', '**E**xtended regex: `+ ? | {2}` without backslashes'], ['-o', 'print **o**nly the matched part'], ['-r', '**r**ecursive: search every file under a folder'], ['-q', '**q**uiet: print nothing, just set the exit code (for `&&` and `if`)'], ['-l', 'list only the names of files that match']],
    ex: [['grep -c \' 500 \' /var/log/nginx/access.log', 'how many 500 errors'], ['grep -i error /var/log/syslog', 'error, Error, ERROR…'], ['grep -v healthz /var/log/nginx/access.log', 'hide the health-check noise'], ['grep -n log_level ~/app/config.yaml', 'which line it is on'], ['env | grep KUBERNETES', 'filter another command\'s output']],
    trap: 'Quote patterns with spaces or `*`: `grep \' 500 \'`. Without spaces around 500 you also match a response size of 1500.', also: ['awk', 'sed', 'wc'] },
  exit: { name: 'exit the shell', what: 'Ends the current shell. Inside `kubectl exec` or `sudo -i` that takes you back one level, to the shell that started it. A number sets the exit code.', use: 'exit [CODE]',
    ex: [['exit', 'back one level (in the playground: out of a pod or root shell)']], trap: 'In your very first login shell, `exit` closes the session. Check the prompt first.', also: ['sudo', 'kubectl'] },
  // ── The shell ─────────────────────────────────────────────────
  alias: { name: 'a nickname for a longer command', what: 'Defines or lists shortcuts. The shell swaps the first word before it runs anything, so `ll` becomes `ls -lah`.', use: "alias NAME='COMMAND' | alias",
    ex: [['alias', 'every alias this shell knows'], ["alias gs='git status'", 'define one (for this shell only)']],
    trap: 'An alias typed at the prompt is gone when the shell exits. To keep it, add the line to `~/.zshrc` (or `~/.bashrc`) and `source` it.', also: ['type', 'source'] },
  type: { name: 'what *type* of word is this?', what: 'Tells you what the shell will really run for a word: an alias, a shell builtin, a function, or a program file (with its path).', use: 'type NAME…',
    ex: [['type ll', 'll is an alias for ls -lah'], ['type cd', 'cd is a shell builtin'], ['type ls', 'ls is /usr/bin/ls']],
    trap: '`which` only searches PATH for files, so it misses aliases and builtins. `type` asks the shell itself.', also: ['which', 'alias'] },
  source: { name: 'read this file as the *source* of commands', what: 'Runs a file\'s lines **in the current shell**, so its aliases, variables and `cd` stick. Written as `.` in plain sh.', use: 'source FILE | . FILE',
    ex: [['source ~/.zshrc', 'reload your config without opening a new terminal']],
    trap: 'Running `zsh ~/.zshrc` or `./script` starts a **child** shell; its changes vanish when it ends. Only `source` changes the shell you are in.', also: ['alias', 'export'] },
  '.': { name: 'the POSIX spelling of `source`', what: 'Exactly `source`: read a file\'s commands into the current shell. Works in sh, busybox and bash.', use: '. FILE', ex: [['. ~/.zshrc', 'same as source ~/.zshrc']], also: ['source'] },
  cd: { name: '"change directory"', what: 'Moves your shell to another folder. Every relative path after that starts from there.', use: 'cd [DIR | - | ~]',
    flags: [['-', 'back to the previous folder (it prints where you land)'], ['-P', 'resolve symlinks: land in the real folder']],
    ex: [['cd /var/log', 'go there'], ['cd /tmp && cd -', 'jump back where you were'], ['cd', 'no argument: your home folder'], ['cd ..', 'one level up']],
    trap: '`cd` is a shell builtin, not a program: a script that runs `cd` only moves **itself**, not your prompt.', also: ['pwd', 'ls'] },
  ls: { name: '"list"', what: 'Lists the files in a folder. With `-l` it shows the details you debug with: type, permissions, owner, size and date.', use: 'ls [options] [PATH…]',
    flags: [['-l', '**l**ong format: one file per line with all the details'], ['-a', '**a**ll: also hidden files that start with a dot'], ['-h', '**h**uman sizes: 4.0K, 2.1G (with -l)'], ['-d', 'the folder **itself**, not what is inside it'], ['-t', 'sort by modification **t**ime, newest first'], ['-r', '**r**everse the order'], ['-S', 'sort by **S**ize, largest first'], ['-i', 'show inode numbers'], ['-1', 'one name per line']],
    ex: [['ls -la /', 'the top of the filesystem, hidden files too'], ['ls -lh /var/log', 'sizes you can read'], ['ls -ld /tmp', 'the folder\'s own permissions'], ['ls -lt /var/log | head', 'newest logs first']],
    out: { cmd: 'ls -l ~/app/deploy.sh', text: '-rw-r--r-- 1 deploy deploy 231 Nov 13 09:11 deploy.sh', keys: [['-', 'type: - file · d directory · l symlink'], ['rw-r--r--', 'permissions: owner, group, others (3 letters each)'], ['1', 'number of hard links'], ['deploy deploy', 'owner, then group'], ['231', 'size in bytes'], ['Nov 13 09:11', 'last modified']] },
    trap: 'Flags combine: `ls -lah` = `ls -l -a -h`. And `ls dir` lists what is **inside**; add `-d` to see the folder\'s own permissions.', also: ['stat', 'find', 'tree'] },
  history: { name: 'the shell\'s history of what you typed', what: 'Lists earlier commands with numbers. `!!` reruns the last one, `!42` reruns number 42, and ↑ / Ctrl-R search it.', use: 'history',
    ex: [['history', 'numbered list of past commands']], trap: '`!!` and `!$` are expanded before running; zsh prints the expanded line first so you can see what ran.', also: ['sudo'] },
  // ── Pods ──────────────────────────────────────────────────────
  which: { man: 'locate a program in your PATH', name: '*which* file would run for this name?', what: 'Searches your PATH and prints the full path of each program, or nothing if it is missing. A fast "is curl even installed here?".', use: 'which NAME…',
    ex: [['which curl wget', 'which download tools exist'], ['which python3', 'where python lives']],
    trap: 'It knows nothing about aliases and builtins. `type` or `command -v` are more honest.', also: ['type'] },
  apk: { name: '"Alpine Package Keeper": Alpine Linux\'s package manager', what: 'Installs software in Alpine-based images (most `-alpine` tags). You must be root.', use: 'apk add PACKAGE…',
    sub: [['add', 'install packages'], ['del', 'remove packages'], ['info', 'list what is installed']],
    flags: [['--no-cache', 'do not keep the package index (smaller images, used in Dockerfiles)']],
    ex: [['apk add curl', 'install curl in the api pod', { on: 'api' }]],
    trap: 'Installing into a running container lasts only until it restarts: the files come back from the image. Fix the Dockerfile for real.', also: ['apt'] },
  apt: { name: '"Advanced Package Tool": Debian and Ubuntu\'s package manager', what: 'Installs software from the distro\'s repositories on Debian/Ubuntu. Needs root, so it is almost always `sudo apt …`.', use: 'sudo apt install [-y] PACKAGE…',
    sub: [['install', 'install packages'], ['update', 'refresh the list of available versions'], ['remove', 'uninstall']],
    flags: [['-y', 'answer "yes" to the confirmation (needed in scripts)']],
    ex: [['sudo apt install -y tree', 'install the tree command']],
    trap: 'In Dockerfiles run `apt-get update && apt-get install -y …` in **one** RUN, or a cached old index makes installs fail.', also: ['apk', 'sudo'] },
  curl: { name: '"client URL" (also read as "see URL")', what: 'Makes an HTTP request and prints the response body. With flags it shows headers, status codes and timing: the first tool for "is the web app answering?".', use: 'curl [options] URL',
    flags: [['-s', '**s**ilent: no progress bar'], ['-v', '**v**erbose: shows the connection, request and response headers'], ['-o FILE', 'write the body to a file (`-o /dev/null` throws it away)'], ['-w FMT', 'print facts after: `%{http_code}`, `%{time_total}`'], ['-f', '**f**ail: exit non-zero on HTTP 4xx/5xx (for scripts)'], ['-m SECS', 'give up after this many seconds'], ['-I', 'only the response headers'], ['-i', '**i**nclude the response headers before the body'], ['-L', 'follow redirects']],
    ex: [['curl -s localhost', 'the page body'], ['curl -v localhost', 'see the conversation, line by line'], ["curl -o /dev/null -s -w '%{http_code}\\n' localhost", 'just the status code'], ['curl localhost:9999', 'nothing listens: Connection refused']],
    out: { cmd: 'curl -v localhost', text: '*   Trying 127.0.0.1:80...\n* Connected to localhost (127.0.0.1) port 80\n> GET / HTTP/1.1\n< HTTP/1.1 200 OK', keys: [['*', 'curl telling you what it is doing (DNS, connect)'], ['>', 'what you sent'], ['<', 'what the server answered']] },
    trap: 'curl exits 0 on a 500 page. Add `-f` in scripts, or check `%{http_code}`.', also: ['wget', 'nc', 'ss'] },
  python3: { name: 'the Python 3 interpreter', what: 'Runs Python. Handy in slim pods: when `curl` is missing but Python is not, one line of Python can make the request.', use: 'python3 [-c CODE | -m MODULE | FILE]',
    flags: [['-c CODE', 'run this code string'], ['-m MOD', 'run a module as a program, e.g. `-m http.server 8080`']],
    ex: [['python3 -c "print(2 + 2)"', 'run one line']], trap: 'Some images only have `python`, others only `python3`. Try both.', also: ['curl'] },
  python: { name: 'the Python interpreter (`python3` on most Linux distros)', what: 'Runs Python. Official `python:` images ship both `python` and `python3`; many Linux hosts only have `python3`.', use: 'python [-c CODE | -m MODULE | FILE]',
    flags: [['-c CODE', 'run this code string'], ['-m MOD', 'run a module as a program'], ['--version', 'print the version']], ex: [['python3 -c "import sys; print(sys.version)"', 'which Python you have']], also: ['python3'] },
  // ── Files ─────────────────────────────────────────────────────
  find: { man: 'search for files in a folder tree', name: 'find files', what: 'Walks a folder tree and prints every path that passes **all** your tests (name, type, size, age, owner), or runs an action on each one.', use: 'find START [tests…] [action]',
    flags: [['-name PAT', 'name matches a glob; quote it: `-name "*.log"`'], ['-type T', '`f` file, `d` directory, `l` symlink'], ['-size N', '`+1G` bigger than 1 GiB, `-10k` smaller than 10 KiB'], ['-mtime N', 'modified `+30` more than 30 days ago, `-1` within a day'], ['-user U', 'owned by this user'], ['-maxdepth N', 'do not go deeper than N levels'], ['-exec CMD {} +', 'run CMD on the matches, `{}` = the file names'], ['-delete', 'delete the matches (test without it first!)'], ['-print0', 'end names with a NUL byte, for `xargs -0`']],
    ex: [['find /var/log -type f -name "*.log"', 'every log file'], ['find / -size +1G 2>/dev/null', 'huge files, hiding permission errors'], ['find /srv/backups -type f -mtime +30', 'backups older than 30 days']],
    trap: 'Unquoted `-name *.log` lets the **shell** expand the glob first, and find gets the wrong names. Always quote. Run without `-delete` first.', also: ['xargs', 'ls', 'du'] },
  stat: { man: 'show a file\'s status: permissions, owner, size, times', name: 'file *status*: everything the filesystem knows about one file', what: 'Shows a file\'s permissions as letters **and** octal, owner, size, inode and timestamps. Format strings pick just the fields you want.', use: 'stat [-c FORMAT] FILE…',
    flags: [['-c FMT', 'custom format: `%a` octal mode, `%A` rwx, `%U` owner, `%G` group, `%s` size, `%n` name']],
    ex: [['stat /tmp', 'the full record'], ["stat -c '%a %U %G %n' /etc/shadow", 'mode, owner, group, name on one line']], trap: 'macOS `stat` uses different flags (`-f`). These examples are GNU/Linux.', also: ['ls', 'chmod'] },
  tree: { name: 'draws the folder tree', what: 'Prints a folder and everything under it as an indented tree. Often not installed: `sudo apt install tree`.', use: 'tree [-L N] [DIR]',
    flags: [['-L N', 'only N levels deep'], ['-a', 'include hidden files']], ex: [['sudo apt install -y tree && tree ~/app', 'install it, then see your project at a glance']], also: ['find', 'ls'] },
  readlink: { name: 'read where a symbolic *link* points', what: 'Prints the target of a symlink. With `-f` it follows every link to the final real file.', use: 'readlink [-f] PATH',
    flags: [['-f', 'follow all links, print the full real path']], ex: [['readlink -f /bin/ls', 'the real file behind /bin/ls']], also: ['ln', 'ls'] },
  ln: { name: '"link"', what: 'Makes a link to a file or folder. With `-s` it is a **symbolic** link: a small file that just holds a path, like a desktop shortcut.', use: 'ln -s TARGET LINKNAME',
    flags: [['-s', '**s**ymbolic link (almost always what you want)'], ['-f', 'replace the link if it exists']],
    ex: [['ln -s /etc/hostname /tmp/hn && ls -l /tmp/hn', 'the l type and the arrow to the target']],
    trap: 'Order is **target first, then the new name**, like `cp`. If the target moves, the symlink breaks (it shows in red in `ls`).', also: ['readlink'] },
  pwd: { name: '"print working directory"', what: 'Prints the folder your shell is in.', use: 'pwd [-P]',
    flags: [['-P', 'the **P**hysical path, with symlinks resolved']], ex: [['pwd', 'where you are'], ['pwd -P', 'the real path behind a symlink']], also: ['cd'] },
  // ── Permissions ───────────────────────────────────────────────
  chmod: { name: '"change mode": mode is the permission bits', what: 'Changes who may read (r), write (w) and execute (x) a file. Use letters to change a bit, or octal digits to set them all at once.', use: 'chmod [ugoa][+-=][rwx] FILE | chmod 640 FILE',
    flags: [['NNN', 'octal: set all three digits at once: `600`, `644`, `755` (see the table below)'], ['+x', 'add execute for everyone (respecting umask)'], ['u+x', '**u**ser (owner) gets execute'], ['go-w', '**g**roup and **o**thers lose write'], ['-R', '**R**ecursive: everything under a folder']],
    ex: [['touch /tmp/demo.sh && chmod u+x /tmp/demo.sh && ls -l /tmp/demo.sh', 'owner gets x: -rwxr--r--'], ['chmod 600 /tmp/demo.sh && ls -l /tmp/demo.sh', 'octal: owner rw-, nobody else anything']],
    out: { cmd: 'octal', text: 'r=4  w=2  x=1     7=rwx  6=rw-  5=r-x  4=r--  0=---\n640 = owner rw-, group r--, others ---', keys: [['first digit', 'the owner (u)'], ['second', 'the group (g)'], ['third', 'everyone else (o)']] },
    trap: 'Only the owner or root can chmod. And `chmod 777` "fixes" every error by letting anyone write the file: almost never the right fix.', also: ['chown', 'ls', 'umask', 'stat'] },
  umask: { name: '"user mask": bits masked off new files', what: 'Shows or sets which permissions are **removed** from every new file you create. `022` takes write away from group and others.', use: 'umask [MASK]',
    ex: [['umask', '0022 on most systems'], ['touch /tmp/new && ls -l /tmp/new', 'see the result: rw-r--r--']],
    out: { cmd: 'umask', text: '0022', keys: [['666 − 022 = 644', 'new files: rw-r--r--'], ['777 − 022 = 755', 'new folders: rwxr-xr-x']] }, also: ['chmod', 'touch'] },
  touch: { name: 'touch a file: update its time, creating it if needed', what: 'Creates an empty file, or bumps the modified time of an existing one. The quickest way to make a test file.', use: 'touch FILE…',
    ex: [['touch /tmp/a.txt', 'an empty file'], ['touch /tmp/{a,b,c}.log', 'three files at once (brace expansion)']], also: ['mkdir', 'ls'] },
  sudo: { man: 'run a command as root (or another user)', name: '"substitute user, do": do this as another user (root by default)', what: 'Runs one command as root, after checking `/etc/sudoers` and (usually) your password. Every use is logged.', use: 'sudo [-l | -i | -u USER] [COMMAND]',
    flags: [['-l', '**l**ist what you are allowed to run as root'], ['-i', 'an **i**nteractive root login shell (prompt ends in #)'], ['-u USER', 'run as this user instead of root'], ['-s', 'a root shell, keeping your environment']],
    ex: [['sudo -l', 'your sudo rights'], ['sudo cat /etc/shadow', 'read a root-only file'], ['echo hi | sudo tee /tmp/sudo-demo', 'write a file as root']],
    trap: '`sudo echo x > /etc/file` fails: **your** shell opens `/etc/file` before sudo runs. Use `echo x | sudo tee /etc/file`.', also: ['tee', 'su', 'whoami'] },
  tee: { name: 'a T-shaped pipe fitting: one stream in, two out', what: 'Copies its input to a file **and** to the screen (or the next pipe). With sudo, it is the clean way to write a root-owned file.', use: 'COMMAND | tee [-a] FILE',
    flags: [['-a', '**a**ppend instead of overwriting']],
    ex: [['df -h | tee /tmp/disk.txt', 'see it and save it'], ['echo line | sudo tee -a /tmp/sudo-demo', 'append as root']], trap: 'Without `-a`, tee overwrites the file.', also: ['sudo', 'echo'] },
  chown: { name: '"change owner"', what: 'Changes a file\'s owner (and optionally group). Only root can give files away, so it is usually `sudo chown`.', use: 'sudo chown USER[:GROUP] FILE',
    flags: [['-R', '**R**ecursive: a whole folder']], ex: [['sudo touch /tmp/rootfile && sudo chown deploy:deploy /tmp/rootfile && ls -l /tmp/rootfile', 'root made it, now it is yours']], trap: 'Without sudo you get "Operation not permitted", even for a file in your own folder.', also: ['chmod', 'ls'] },
  sh: { name: 'the Bourne **sh**ell: the minimal POSIX shell every Unix has', what: 'A plain shell. In Alpine pods `sh` is busybox; `sh -c \'…\'` runs a string as a command line, which is how you get a redirect to happen as root.', use: "sh [-c 'COMMANDS']",
    flags: [['-c CMD', 'run this string, then exit']], ex: [["sh -c 'echo $0'", 'run one command line in a fresh sh']], trap: 'sh has no `[[ ]]`, arrays or `**` globs. Scripts that need bash say `#!/bin/bash`.', also: ['bash', 'sudo'] },
  bash: { name: '"Bourne-again shell": a pun on the Bourne shell', what: 'The most common shell in scripts and Debian/Ubuntu images. Also has the `/dev/tcp/HOST/PORT` trick for testing a port with no tools.', use: "bash [-c 'COMMANDS'] [SCRIPT]",
    flags: [['-c CMD', 'run this string, then exit'], ['-x', 'trace: print each command before it runs']], ex: [["bash -c 'echo $BASH_VERSION'", 'run one line in bash']], also: ['sh', 'set'] },
  // ── Editing ───────────────────────────────────────────────────
  vi: { name: '"visual": the screen mode of the old `ex` line editor', what: 'The editor that is on every box. It has **modes**: NORMAL (keys are commands), INSERT (keys type text), and `:` commands.', use: 'vi FILE',
    out: { cmd: 'survival kit', text: 'i  type   Esc  stop typing   :w save   :q quit   :wq both   :q! quit, discard\ndd delete line   u undo   /word search   G last line   o new line below', keys: [['Esc', 'when in doubt, press Esc: back to NORMAL'], ['`:q!`', 'the emergency exit']] },
    ex: [['vi ~/notes.txt', 'open a file (`:q` to leave)']], trap: 'Typing in NORMAL mode runs commands: `dd` deletes a line. Watch the bottom line for `-- INSERT --`.', also: ['sed'] },
  sed: { name: '"stream editor"', what: 'Edits text as it flows past, line by line: find-and-replace, insert or delete lines. With `-i` it edits the file in place, so scripts can change config.', use: "sed [-i] 's/OLD/NEW/[g]' FILE",
    flags: [['-i', 'edit the file **i**n place (no output)'], ['-i.bak', 'in place, keeping the original as `FILE.bak` (macOS sed needs a suffix; this form works everywhere)'], ['-n', 'print nothing unless told (`p`)'], ['-E', 'extended regex']],
    ex: [["sed 's/debug/info/' ~/app/config.yaml", 'preview the change on screen'], ["sed -n '1,3p' /etc/passwd", 'print only lines 1–3']],
    out: { cmd: 'commands', text: "s/old/new/    replace the first match on each line (add g for all)\n2i TEXT       insert a line before line 2\n2a TEXT       append a line after line 2\n/pat/d        delete matching lines", keys: [['s', 'substitute'], ['i / a', 'insert / append'], ['d', 'delete']] },
    trap: 'Run it **without** `-i` first and read the output. On macOS, `-i` needs an argument: `sed -i \'\' …`.', also: ['grep', 'awk', 'vi'] },
  printf: { name: '"print formatted", from C', what: 'Prints text using a format: `%s` for a string, `%d` a number, `\\n` a newline. More predictable than echo, so scripts use it to write files.', use: "printf 'FORMAT' ARGS…",
    ex: [["printf 'port=8080\\nworkers=4\\n'", 'two lines, exactly'], ["printf '%s\\n' one two three", 'the format repeats for each argument']], trap: 'printf adds **no** newline unless you write `\\n`.', also: ['echo'] },
  // ── Pipes ─────────────────────────────────────────────────────
  wc: { name: '"word count"', what: 'Counts lines, words and bytes. `wc -l` is the one you use daily: "how many lines did that produce?".', use: 'wc [-l | -w | -c] [FILE]',
    flags: [['-l', 'lines'], ['-w', 'words'], ['-c', 'bytes']], ex: [['wc -l /etc/passwd', 'how many users'], ['ls /etc | wc -l', 'how many entries']], also: ['grep'] },
  set: { name: 'set shell options', what: 'Turns shell safety switches on (`-`) and off (`+`). In scripts: `set -euo pipefail` makes errors stop the script instead of being ignored.', use: 'set [-e] [-u] [-x] [-o pipefail]',
    flags: [['-e', '**e**xit as soon as a command fails'], ['-u', 'an **u**nset variable is an error, not empty text'], ['-x', 'trace: print each command before running it'], ['-o OPT', 'long option: `pipefail` = a pipe fails if any part fails'], ['+o OPT', 'turn the option off again']],
    ex: [['set -o pipefail; false | true; echo $?', '1: the failure is no longer hidden'], ['set +o pipefail', 'back to the default']], trap: 'Without pipefail, `broken | tee log` exits 0, because only the last command counts.', also: ['bash', 'echo'] },
  false: { name: 'always false', what: 'Does nothing and fails (exit code 1). Used to test how pipes and `&&` handle failure.', use: 'false', ex: [['false; echo $?', '1']], also: ['true'] },
  true: { name: 'always true', what: 'Does nothing and succeeds (exit code 0).', use: 'true', ex: [['true; echo $?', '0']], also: ['false'] },
  df: { man: 'report how full each filesystem (disk) is', name: '"disk free"', what: 'Shows each mounted filesystem: its size, how much is used and free, and where it is mounted. The first command when you see "No space left on device".', use: 'df [-h | -i] [PATH]',
    flags: [['-h', '**h**uman sizes (G, M)'], ['-i', '**i**nodes: the count of files, which can run out before bytes do'], ['-T', 'show the filesystem type']],
    ex: [['df -h', 'every filesystem'], ['df -h /', 'just the one holding /'], ['df -i', 'inode use']],
    out: { cmd: 'df -h', text: 'Filesystem  Size  Used Avail Use% Mounted on\n/dev/sda1    30G   29G  0.5G  99% /', keys: [['Use%', 'above ~90% is trouble'], ['Mounted on', 'which folder lives on that disk']] },
    trap: 'If `df` says full but `du` cannot find the space, a deleted file is still open by a process: `lsof +L1`.', also: ['du', 'lsof', 'find'] },
  // ── Log triage ────────────────────────────────────────────────
  awk: { man: 'split lines into fields and act on them', name: 'the initials of its authors: **A**ho, **W**einberger and **K**ernighan', what: 'Splits each line into fields (`$1`, `$2`, … `$NF` the last) and runs a tiny program on them: print some fields, or only lines where a field passes a test.', use: "awk [-F SEP] 'PATTERN { ACTION }' [FILE]",
    flags: [['-F SEP', 'field separator: `-F:` for /etc/passwd (default: runs of spaces)']],
    ex: [["awk '{print $1}' /var/log/nginx/access.log", 'the first field (the IP) of every line'], ["awk -F: '{print $1}' /etc/passwd", 'user names'], ["awk '$9 >= 500 {print $7}' /var/log/nginx/access.log", 'paths whose status is 500+']],
    out: { cmd: 'fields', text: '198.51.100.23 - - [15/Nov/2026:08:55:14 +0000] "GET / HTTP/1.1" 500 31\n$1                                        $6   $7       $9  $10', keys: [['$0', 'the whole line'], ['$NF', 'the last field; $(NF-1) the one before'], ['NR', 'the line number']] },
    trap: 'Use **single** quotes around the program. In double quotes the shell replaces `$1` before awk sees it.', also: ['cut', 'grep', 'sort'] },
  sort: { name: 'sort lines', what: 'Puts lines in order: text order by default, numbers with `-n`. It also groups equal lines together, which `uniq` needs.', use: 'sort [-n] [-r] [-h] [-u] [-k N] [FILE]',
    flags: [['-n', '**n**umeric: 10 after 9, not after 1'], ['-r', '**r**everse: biggest first'], ['-h', '**h**uman numbers: 2K < 1M < 3G (for `du -h`)'], ['-u', '**u**nique: drop duplicates'], ['-k N', 'sort by field N (`-k2`)'], ['-t SEP', 'fields are split by SEP']],
    ex: [['sort /etc/hostname /etc/passwd | head -3', 'text order'], ["awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -3", 'the top 3 IPs: the classic pipeline']], trap: 'Plain `sort` puts 100 before 9 (text order). Counts need `-n`.', also: ['uniq', 'head'] },
  uniq: { name: '"unique"', what: 'Collapses **neighbouring** equal lines into one. With `-c` it prefixes each with how many there were: the counter of the pipeline.', use: 'uniq [-c | -d] [FILE]',
    flags: [['-c', '**c**ount each group'], ['-d', 'only lines that were **d**uplicated']], ex: [["awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c", 'requests per IP']], trap: 'It only merges lines that are **next to each other**. Always `sort` first.', also: ['sort'] },
  head: { name: 'the head (top) of a file', what: 'Prints the first lines (10 by default). At the end of a pipe it means "just the top few".', use: 'head [-n N] [FILE]',
    flags: [['-n N', 'the first N lines'], ['-N', 'short form: `head -3`'], ['-c N', 'the first N bytes']], ex: [['head -3 /etc/passwd', 'the first 3 lines'], ['ps aux --sort=-%cpu | head -5', 'header and the top 4']], also: ['tail'] },
  tail: { name: 'the tail (end) of a file', what: 'Prints the last lines (10 by default). Logs grow at the end, so this is where the news is. With `-f` it keeps printing new lines as they arrive.', use: 'tail [-n N] [-f] FILE',
    flags: [['-n N', 'the last N lines'], ['-f', '**f**ollow: keep printing new lines (Ctrl-C to stop)'], ['-N', 'short form: `tail -20`']], ex: [['tail -n 5 /var/log/nginx/access.log', 'the 5 newest requests']], also: ['head', 'journalctl'] },
  cut: { name: 'cut columns out of each line', what: 'Keeps only some fields or characters of each line. Simpler than awk when the separator is exactly one character.', use: 'cut -d SEP -f FIELDS [FILE]',
    flags: [['-d SEP', 'the **d**elimiter (one character)'], ['-f LIST', 'which **f**ields: `1`, `1,3`, `2-4`'], ['-c LIST', 'which characters']], ex: [["cut -d: -f1 /etc/passwd", 'user names'], ["cut -d' ' -f1 /var/log/nginx/access.log | sort -u", 'every distinct IP']], trap: 'Two spaces in a row make an empty field for cut; awk treats a run of spaces as one.', also: ['awk'] },
  // ── Many files ────────────────────────────────────────────────
  mkdir: { name: '"make directory"', what: 'Creates folders.', use: 'mkdir [-p] DIR…', flags: [['-p', 'create the **p**arents too, and do not complain if it exists']], ex: [['mkdir -p /tmp/proj/{logs,tmp}', 'a folder with two sub-folders']], also: ['touch', 'rm'] },
  for: { name: 'the shell\'s *for* loop', what: 'Runs the same commands once for each word in a list; the list is often a glob like `*.log`.', use: 'for VAR in LIST; do COMMANDS; done',
    ex: [['for n in 1 2 3; do echo "item $n"; done', 'three lines']], trap: 'Quote the variable: `"$f"`. A file name with a space would otherwise split into two words.', also: ['while', 'find', 'xargs'] },
  while: { name: 'the shell\'s *while* loop', what: 'Repeats while a command succeeds. `while read line` loops over the lines of a file, one per pass.', use: 'while read VAR; do COMMANDS; done < FILE',
    ex: [["printf 'a\\nb\\n' | while read x; do echo \"got $x\"; done", 'one pass per line']], also: ['for', 'read'] },
  read: { name: 'read one line of input', what: 'Reads a line from stdin into a variable. Used in `while read` loops and to ask the user something.', use: 'read VAR', ex: [["echo hi | while read x; do echo \"read: $x\"; done", 'read: hi']], also: ['while'] },
  cp: { name: '"copy"', what: 'Copies files (and folders with `-r`).', use: 'cp [-r] [-p] SRC… DEST', flags: [['-r', '**r**ecursive: copy a folder'], ['-p', '**p**reserve mode, owner and times'], ['-i', 'ask before overwriting']], ex: [['cp /etc/hostname /tmp/hostname.bak', 'a backup copy']], trap: 'cp overwrites the destination without asking.', also: ['mv', 'rm'] },
  xargs: { name: '"extended arguments": turn input lines into arguments', what: 'Reads names from stdin and passes them as arguments to a command. That is how `find … | xargs rm` removes many files with one `rm`.', use: 'COMMAND | xargs [-0] [-I {}] CMD',
    flags: [['-0', 'names end with NUL (pair with `find -print0`), safe for spaces'], ['-I STR', 'put each name where STR appears, one run per name'], ['-n N', 'at most N arguments per run']],
    ex: [['find /etc -maxdepth 1 -name "*.conf" | xargs ls -l', 'details for each match'], ["printf 'a\\nb\\n' | xargs -I {} echo 'item {}'", 'one command per line']],
    trap: 'File names with spaces break plain xargs. Use `find -print0 | xargs -0`.', also: ['find', 'for'] },
  rm: { name: '"remove"', what: 'Deletes files (and folders with `-r`). There is no trash can.', use: 'rm [-r] [-f] PATH…', flags: [['-r', '**r**ecursive: a folder and everything in it'], ['-f', '**f**orce: no questions, no error if missing'], ['-i', 'ask for each file']],
    ex: [['touch /tmp/junk && rm /tmp/junk', 'make a file, delete it']], trap: 'Deleting a log a process still writes to does **not** free the space until that process closes it (`lsof +L1`).', also: ['find', 'lsof'] },
  gzip: { name: '"GNU zip"', what: 'Compresses a file to FILE.gz and removes the original.', use: 'gzip [-k] FILE…', flags: [['-k', '**k**eep the original'], ['-d', 'decompress (same as gunzip)']], ex: [['echo hello > /tmp/g.txt && gzip /tmp/g.txt && ls /tmp/g.txt.gz', 'compress a file']], also: ['zcat'] },
  // ── Processes ─────────────────────────────────────────────────
  uptime: { name: 'how long the machine has been *up*', what: 'One line: the time, how long since boot, how many users, and the **load average** over 1, 5 and 15 minutes.', use: 'uptime',
    ex: [['uptime', 'the load averages at the end']], out: { cmd: 'uptime', text: ' 09:12:04 up 41 days,  3:02,  1 user,  load average: 1.13, 1.05, 0.98', keys: [['load average', 'processes running or waiting: 1, 5 and 15 minutes'], ['compare to', '`nproc`: load above the core count means a queue']] }, also: ['nproc', 'ps', 'top'] },
  nproc: { name: '"number of processors"', what: 'Prints how many CPU cores you may use. The yardstick for load average.', use: 'nproc', ex: [['nproc', '2']], also: ['uptime'] },
  kill: { name: 'named for its most famous use; really it **sends a signal**', what: 'Sends a signal to a process. The default, TERM, politely asks it to exit; KILL (9) makes the kernel remove it with no cleanup.', use: 'kill [-SIGNAL] PID… | kill %JOB',
    flags: [['-TERM', 'signal 15, the default: "please exit, clean up first"'], ['-9', 'KILL: cannot be caught; the kernel ends it now'], ['-HUP', 'hang-up: many daemons reload their config'], ['-STOP', 'pause it (`-CONT` resumes)'], ['-l', 'list signal names']],
    ex: [['kill -l', 'every signal name'], ['sleep 300 &', 'start something to kill (then `kill %1`)']],
    trap: 'Reach for `kill -9` last: no cleanup means half-written files and stale lock files. And under systemd or Kubernetes, a killed service is started again.', also: ['pgrep', 'pkill', 'ps', 'jobs'] },
  pgrep: { man: 'find the PIDs of processes by name', name: '"process grep"', what: 'Prints the PIDs of processes whose name (or with `-f`, full command line) matches. Saves you reading `ps` output by eye.', use: 'pgrep [-f] [-a] PATTERN',
    flags: [['-f', 'match the **f**ull command line, not just the name'], ['-a', 'show the command line next to the PID'], ['-u USER', 'only this user\'s processes']],
    ex: [['pgrep -a python', 'python processes with their command lines'], ['kill $(pgrep -f report.py)', 'find and signal in one go']], also: ['pkill', 'ps', 'kill'] },
  pkill: { man: 'signal processes by name', name: '"process kill": pgrep and kill in one', what: 'Signals every process whose name (or command line with `-f`) matches.', use: 'pkill [-f] [-SIGNAL] PATTERN', flags: [['-f', 'match the full command line'], ['-9', 'send KILL instead of TERM']], ex: [['pkill -f http.server', 'stop the Python web server']], trap: 'A loose pattern can hit more than you meant. Run `pgrep -a` with the same pattern first.', also: ['pgrep', 'kill'] },
  sleep: { name: 'sleep for a while', what: 'Waits N seconds, then exits. A harmless process to practise jobs and signals with.', use: 'sleep SECONDS', ex: [['sleep 1', 'one second of nothing']], also: ['jobs'] },
  jobs: { name: 'this shell\'s *jobs*', what: 'Lists the commands this shell started in the background with `&` (or paused with Ctrl-Z). `%1` means job 1.', use: 'jobs [-l]', flags: [['-l', 'also show PIDs']],
    ex: [['sleep 300 &', 'start a background job'], ['jobs', '[1]+ running sleep 300']], trap: 'Background jobs die with the shell when you log out. Use `nohup` (or a service) for long work.', also: ['kill', 'nohup'] },
  nohup: { name: '"no hang-up": ignore the hang-up signal', what: 'Starts a command that keeps running after you log out. Output goes to `nohup.out`.', use: 'nohup COMMAND &', ex: [['nohup sleep 60 &', 'survives your logout']], also: ['jobs', 'systemctl'] },
  // ── Services ──────────────────────────────────────────────────
  systemctl: { name: '"system control": the systemd remote control', what: 'Starts, stops and checks **services** (units) that systemd runs on a VM. systemd restarts them if they die and starts them at boot.', use: 'systemctl VERB [UNIT]',
    sub: [['status', 'running or not, the main PID and the last log lines'], ['start', 'start it now'], ['stop', 'stop it now'], ['restart', 'stop then start (re-reads files it loads at start)'], ['enable', 'start at boot (`--now` also starts it now)'], ['is-active', 'just "active" or "inactive": good for scripts'], ['cat', 'print the unit file: what command it runs, as whom']],
    flags: [['--failed', 'list only failed units'], ['--now', 'with enable/disable: also start/stop now'], ['--no-pager', 'print instead of opening a pager']],
    ex: [['systemctl --failed', 'what is broken'], ['systemctl status worker', 'why it is broken (read the last lines)'], ['systemctl cat worker', 'the command it runs']],
    out: { cmd: 'systemctl status worker', text: '× worker.service - Order worker\n     Active: failed (Result: exit-code)\n    Process: 912 ExecStart=/opt/worker/run.sh (code=exited, status=203/EXEC)', keys: [['Active', 'active (running) · inactive · failed'], ['status=203/EXEC', 'systemd could not execute the program: permissions or path'], ['ExecStart', 'the exact command it runs']] },
    trap: 'Changing state needs root: `sudo systemctl restart …`. Reading (`status`, `cat`) does not.', also: ['journalctl', 'kill'] },
  journalctl: { name: 'the *journal* control: systemd\'s log reader', what: 'Reads the logs systemd collected from every service and the kernel. Filter by unit, priority and time.', use: 'journalctl [-u UNIT] [-n N] [-p PRIO] [-f]',
    flags: [['-u UNIT', 'only this unit\'s lines'], ['-n N', 'the last N lines'], ['-p PRIO', 'this priority or worse: `err`, `warning`'], ['-f', 'follow new lines'], ['--no-pager', 'print instead of opening a pager'], ['--since T', 'only after a time: `"10 min ago"`']],
    ex: [['journalctl -u worker -n 20 --no-pager', 'the last 20 lines of one service'], ['journalctl -p err', 'only errors, from everything']], also: ['systemctl', 'dmesg', 'tail'] },
  dmesg: { man: 'print the kernel\'s messages (hardware, disks, the OOM killer)', name: '"diagnostic messages" from the kernel', what: 'Prints the kernel\'s ring buffer: hardware, disks and the **OOM killer** — when memory runs out, the kernel logs here which process it killed.', use: 'sudo dmesg [-T]',
    flags: [['-T', 'readable timestamps'], ['-w', 'wait for new messages']], ex: [["sudo dmesg | grep -i 'out of memory'", 'did the OOM killer strike?']], trap: 'Ubuntu restricts it to root: plain `dmesg` says "Operation not permitted".', also: ['journalctl'] },
  // ── Disk ──────────────────────────────────────────────────────
  du: { man: 'estimate how much disk space files and folders use', name: '"disk usage"', what: 'Adds up how much space files and folders take. `df` says the disk is full; `du` says **who** filled it.', use: 'du [-s] [-h] PATH…',
    flags: [['-s', '**s**ummary: one total per argument'], ['-h', '**h**uman sizes'], ['-d N', 'go only N levels deep'], ['-a', 'list files too, not only folders']],
    ex: [['du -sh /var/log', 'one total'], ['sudo du -sh /var/* 2>/dev/null | sort -rh | head', 'the biggest folders first']], trap: 'Pair `du -h` with `sort -h`, not `sort -n`, or 2G sorts below 900M.', also: ['df', 'sort', 'find'] },
  lsof: { name: '"list open files"', what: 'Lists files that processes have open (sockets count too). `+L1` finds files that were deleted but are still open, holding their disk space.', use: 'lsof [+L1] [-i :PORT] [-p PID]',
    flags: [['+L1', 'open files with fewer than 1 link: deleted but still held'], ['-i :PORT', 'who uses this network port'], ['-p PID', 'files this process has open']],
    ex: [['lsof +L1', 'deleted files still taking space']], trap: 'The space comes back only when the process closes the file: restart it, or truncate with `: > file` instead of deleting.', also: ['df', 'rm'] },
  ':': { name: 'the null command: does nothing, successfully', what: 'With a redirect, `: > file` empties a file **in place**. The process writing to it keeps its handle, and the space is freed at once.', use: ': > FILE', ex: [[': > /tmp/empty-me', 'a file of zero bytes']], also: ['lsof', 'rm'] },
  // ── Network ───────────────────────────────────────────────────
  ip: { name: 'IP: the network layer it configures', what: 'Shows (and changes) network interfaces, addresses and routes. Replaces the old `ifconfig` and `route`.', use: 'ip OBJECT [show]',
    sub: [['a|addr', 'interfaces and their IP addresses'], ['r|route', 'the routing table: where packets go'], ['link', 'interfaces, up or down']],
    ex: [['ip a', 'your addresses'], ['ip r', 'your default gateway']],
    out: { cmd: 'ip a', text: '2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet 10.0.1.15/24 brd 10.0.1.255 scope global eth0', keys: [['UP', 'the interface is on'], ['inet 10.0.1.15/24', 'this machine\'s IPv4 address and network size'], ['lo / 127.0.0.1', 'loopback: the machine talking to itself']] }, also: ['ss', 'ping'] },
  ss: { name: '"socket statistics"', what: 'Lists network sockets. `ss -tlnp` answers "what is listening on which port, and which program is it?".', use: 'ss [-t] [-u] [-l] [-n] [-p]',
    flags: [['-t', '**T**CP'], ['-u', '**U**DP'], ['-l', 'only **l**istening sockets (servers)'], ['-n', '**n**umbers: 80, not "http"'], ['-p', '**p**rocess using it (needs sudo for other users\')'], ['-a', 'all, connected ones too']],
    ex: [['ss -tln', 'listening TCP ports'], ['sudo ss -tlnp', 'and which program owns each']],
    out: { cmd: 'sudo ss -tlnp', text: 'State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\nLISTEN 0      511          0.0.0.0:80         0.0.0.0:*     users:(("nginx",pid=701,fd=6))', keys: [['0.0.0.0:80', 'listening on every interface, port 80'], ['127.0.0.1:8000', 'only reachable from this machine'], ['users:(("nginx"…', 'the program, with -p']] },
    trap: 'A server bound to `127.0.0.1` refuses connections from other machines even though it is "up".', also: ['ip', 'curl', 'nc', 'lsof'] },
  getent: { name: '"get entries" from the system databases', what: 'Looks a name up exactly the way programs do: `/etc/hosts` first, then DNS (as `/etc/nsswitch.conf` says). Better than `dig` for "what will my app resolve?".', use: 'getent hosts NAME',
    sub: [['hosts', 'resolve a host name'], ['passwd', 'look up a user']], ex: [['getent hosts db.internal', 'the IP the app would get'], ['getent passwd deploy', 'a user\'s line']], trap: 'No output and exit code 2 means "no such name": the problem is DNS, not the network.', also: ['nslookup', 'curl'] },
  nc: { name: '"netcat": cat, but over the network', what: 'Opens a raw TCP connection. `nc -zv HOST PORT` only checks whether the port accepts connections: no HTTP needed, so it works for databases.', use: 'nc -zv [-w SECS] HOST PORT',
    flags: [['-z', '**z**ero I/O: just test the connection'], ['-v', '**v**erbose: say "succeeded" or why not'], ['-w SECS', 'give up after SECS (else a firewall makes it hang)']],
    ex: [['nc -zv -w 3 db.internal 5432', 'can I reach Postgres?']],
    out: { cmd: 'three answers', text: 'succeeded!            the port is open\nConnection refused    host reached, nothing listening on that port\ntimed out             no answer at all: firewall, wrong IP or host down', keys: [['refused', 'fast: look at the service'], ['timed out', 'slow: look at the network']] }, also: ['curl', 'ss', 'timeout'] },
  // ── Pods ──────────────────────────────────────────────────────
  nslookup: { name: '"name server lookup"', what: 'Asks DNS for a name and shows which server answered. In pods it shows the search domains at work: `postgres` vs `postgres.db`.', use: 'nslookup NAME [SERVER]',
    ex: [['nslookup postgres.db', 'the service in namespace db', { on: 'api' }]], trap: 'In Kubernetes a short name only finds services in **your** namespace. Add `.NAMESPACE`.', also: ['getent', 'cat'] },
  wget: { name: '"web get"', what: 'Downloads a URL. busybox ships it when curl is missing: `wget -qO- URL` prints the page.', use: 'wget [-q] [-O FILE] URL',
    flags: [['-q', '**q**uiet'], ['-O FILE', 'save as FILE; `-O-` means print to the screen']], ex: [['wget -qO- api', 'print the page', { on: 'api' }]], also: ['curl'] },
  ping: { name: 'named after sonar\'s ping: send an echo, wait for it to come back', what: 'Sends ICMP echo packets and times the replies. It proves the host answers ICMP, nothing more.', use: 'ping [-c N] HOST',
    flags: [['-c N', 'send N packets, then stop (else it runs until Ctrl-C)']], ex: [['ping -c 2 api', 'two pings', { on: 'api' }]],
    trap: 'Kubernetes service IPs are virtual and usually do **not** answer ping, while the port works fine. Test the port (`nc -zv`) instead.', also: ['nc', 'curl'] },
  free: { name: 'free memory', what: 'Shows RAM: total, used, free and **available** (what a new program could get). Inside a pod it shows the **node\'s** memory, not your limit.', use: 'free [-h]',
    flags: [['-h', '**h**uman sizes'], ['-m', 'in MiB']], ex: [['free -h', 'memory at a glance']],
    out: { cmd: 'free -h', text: '        total   used   free  shared  buff/cache  available\nMem:    7.7Gi  2.1Gi  1.2Gi   12Mi       4.4Gi      5.3Gi', keys: [['available', 'the number that matters: free plus reclaimable cache'], ['buff/cache', 'files cached in RAM; given back when needed']] },
    trap: 'For a pod\'s real limit read `cat /sys/fs/cgroup/memory.max`. Going over it gets the container OOMKilled.', also: ['cat', 'dmesg'] },
  timeout: { name: 'put a *time-out* on a command', what: 'Runs a command and kills it if it takes longer than N seconds. Stops a check from hanging forever.', use: 'timeout SECS COMMAND', ex: [['timeout 1 sleep 5; echo $?', '124: it was cut off']], also: ['nc', 'sleep'] },
  // ── Scripts ───────────────────────────────────────────────────
  '[': { name: 'a command literally named `[` (another name for `test`)', what: 'Tests something and sets the exit code: files (`-f` exists, `-d` folder, `-x` runnable), strings (`-z` empty, `=` equal), numbers (`-eq`, `-gt`). The `]` is its last argument.', use: '[ TEST ] && …',
    flags: [['-f', 'is a regular file'], ['-d', 'is a directory'], ['-x', 'is executable'], ['-z', 'string is empty'], ['-n', 'string is not empty']],
    ex: [['[ -f /etc/passwd ] && echo exists', 'exists'], ['[ -d /nope ] || echo "no such folder"', 'the other branch']], trap: 'Spaces matter: `[-f x]` is an error. It is a command, so each part must be a separate word.', also: ['set', 'echo'] },
  // Reading the manual (the read-the-manual lesson). src/linux/man.js makes these real commands in the playground.
  man: { man: 'an interface to the system reference manuals', name: 'the *man*ual', what: 'Opens the manual page of a command (or a config file) that is installed on **this** machine, in the exact version you have. In a real terminal it opens in a pager: Space pages down, `/word` searches, `n` jumps to the next hit, `q` quits.', use: 'man [SECTION] NAME | man -k WORD | man -f NAME',
    flags: [['-k WORD', 'search every page\'s one-line description for WORD (the same as `apropos`)'], ['-f NAME', 'one line per page with that name, in every section (the same as `whatis`)'], ['SECTION', 'a number before the name picks the section: `1` commands, `5` file formats, `8` admin commands']],
    ex: [['man ls', 'the full page'], ['man 5 passwd', 'the format of /etc/passwd, not the passwd command'], ['man -k disk', 'which commands are about disks?']],
    out: { cmd: 'man ls', text: 'LS(1)                    User Commands                    LS(1)\n\nNAME\n       ls - list the files in a folder\n\nSYNOPSIS\n       ls [options] [PATH…]', keys: [['LS(1)', 'the page name and its **section**: 1 is user commands'], ['NAME', 'one line: what it is. `man -k` searches these lines'], ['SYNOPSIS', 'how to call it. `[ ]` optional, `…` repeatable, `a|b` one of, CAPITALS you replace']] },
    trap: 'Shell builtins (`cd`, `export`, `alias`) have no page of their own: `man cd` says "No manual entry". Use `type cd` to spot a builtin and `help cd` in bash. Container images usually ship **no** manuals at all; use `--help` there.', also: ['whatis', 'apropos', 'tldr', 'type'] },
  whatis: { man: 'display one-line manual page descriptions', name: '"what is it?"', what: 'Prints the one-line NAME description of a page, in every section that has it. The fastest way to remember what a command is for.', use: 'whatis NAME…',
    ex: [['whatis chmod', 'chmod (1) - change …'], ['whatis passwd', 'two lines: the command (1) and the file format (5)']], also: ['man', 'apropos'] },
  apropos: { man: 'search the manual page names and descriptions', name: '"apropos": French for "on the subject of"', what: 'Searches the one-line descriptions of all pages for a word, so you can find a command when you only know what you want to do.', use: 'apropos WORD',
    ex: [['apropos disk', 'df, du …'], ['apropos process', 'ps, kill, top …']], trap: 'It searches only the short NAME lines, not the whole pages. Try a synonym if nothing comes up.', also: ['man', 'whatis'] },
  tldr: { name: '"too long; didn\'t read"', what: 'A community cheat sheet: the 5–8 most common ways to use a command, as examples. Not installed by default (`brew install tlrc`, `apt install tldr`); this VM has it.', use: 'tldr NAME',
    ex: [['tldr find', 'the find examples you actually need']], trap: 'tldr shows common cases, not every option, and its version may not match yours. For the exact truth on this machine, read `man`.', also: ['man'] },
};

// Words a lesson types that are not commands to learn: they are explained where they appear.
export const SKIP = { cmd: 'a placeholder for "any command"', logs: 'the alias you create in the lesson', 'healthcheck.sh': 'the script you write in the lesson', file: 'a placeholder for "any file"' };
// Commands that run another command: the words after them (and their own flags) are parsed again.
const WRAP = { sudo: 1, nohup: 1, timeout: 1, xargs: 1, env: 1, time: 1, watch: 1, exec: 1, while: 1, if: 1, then: 1, do: 1, else: 1 };
const KEYWORDS = new Set(['done', 'fi', 'in', 'esac', '{', '}', '!', '(', ')']);

// The flag keys of an entry: '-n N' → { '-n': true (takes a value) }
const flagKeys = e => Object.fromEntries((e.flags || []).map(([f]) => { const [k, ...v] = f.split(' '); return [k, v.length > 0]; }));
// Which documented flags a typed token uses, or null if it is not explained: '-lah' → -l -a -h, '-k2' → -k (and its value),
// '--sort=-%cpu' → --sort, '-3' → -N
export function flagParts(e, tok) {
  const keys = flagKeys(e), t = tok.split('=')[0];
  if (t in keys) return [t];
  if (t === '--help') return ['--help']; // every program answers --help (src/linux/man.js in the playground)
  if (/^-\d+$/.test(t) && '-N' in keys) return ['-N'];
  if (/^[0-7]{3,4}$/.test(t) && 'NNN' in keys) return ['NNN']; // chmod 600
  if (/^-[A-Za-z]/.test(t) && !t.startsWith('--')) {
    const parts = [];
    for (let i = 1; i < t.length; i++) { const k = '-' + t[i]; if (!(k in keys)) return null; parts.push(k); if (keys[k]) break; } // a flag that takes a value eats the rest
    return parts;
  }
  return null;
}
export const flagKnown = (e, tok) => flagParts(e, tok) !== null;
const subKnown = (e, w) => (e.sub || []).some(([s]) => s.split('|').includes(w));

// The commands one shell line uses: [{ cmd, flags: [...], sub }]. Quotes, redirects and vi keystrokes are not commands.
export function parseLine(line, dict = CMDS) {
  let s = ' ' + line.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, ' Q ') + ' ';
  s = s.replace(/\s#.*$/, ' ').replace(/\d*>&\d+|&>/g, ' > ').replace(/\$\(|`|\)|\(/g, ' ; ').replace(/\|\||&&|[|;&]/g, ' ; ');
  const used = [];
  for (const seg of s.split(' ; ')) {
    let w = seg.trim().split(/\s+/).filter(Boolean);
    w = w.filter((x, i) => !/^\d*[<>]/.test(x) && !(i > 0 && /^\d*[<>]+$/.test(w[i - 1]))); // redirects and their file
    while (w.length) {
      while (w.length && /^[A-Za-z_]\w*=/.test(w[0])) w.shift(); // VAR=value before a command
      const c = w.shift(); if (!c || KEYWORDS.has(c) || /^[!:%]./.test(c) || c.includes('/') || c === 'Q') break; // !!, :q!, ./script, /dev/tcp
      if (WRAP[c] && !dict[c]) continue; // do, then, if: the next word is the command
      const isSub = (n, x) => Object.keys(dict).some(k => k === n + ' ' + x || k.startsWith(n + ' ' + x + ' '));
      const pre = []; // kubectl -n pizza get pods: global flags (and their value) before the subcommand
      if (Object.keys(dict).some(k => k.startsWith(c + ' '))) while (w[0]?.startsWith('-') && w.some(x => isSub(c, x))) { pre.push(w.shift()); if (!pre.at(-1).includes('=') && w[0] && !w[0].startsWith('-') && !isSub(c, w[0])) w.shift(); }
      let name = c; while (w.length && isSub(name, w[0])) name += ' ' + w.shift(); // docker compose up: one entry per subcommand
      const e = dict[name]; const u = { cmd: name, flags: pre, sub: null }; used.push(u);
      const keys = flagKeys(e || {}); let pos = 0;
      if (c === 'for') break; // for VAR in LIST
      if (e?.sub && w[0] && !w[0].startsWith('-') && w[0] !== '...') u.sub = w[0]; // ... is a placeholder
      if (c === 'timeout' && /^\d/.test(w[0] || '')) w.shift();
      let i = 0; for (; i < w.length; i++) {
        const t = w[i];
        if (t === '--') { w = w.slice(i + 1); i = -1; break; } // kubectl exec POD -- CMD
        if (e?.runs != null && !/^-/.test(t) && pos++ === e.runs) { w = w.slice(i); i = -1; break; } // docker exec NAME CMD: after N names, a command
        if (e?.runs != null && keys[t] && !t.includes('=')) i++; // a flag's value is not a name
        if (c === 'find' && t === '-exec') { u.flags.push(t); const end = w.findIndex((x, k) => k > i && /^(\{\}|\\?;|\+)$/.test(x)); w = w.slice(i + 1, end < 0 ? undefined : end); i = -1; break; } // find … -exec CMD {} +
        if (!(c === 'chmod' && i === 0) && /^[-+][A-Za-z0-9-]/.test(t) && (t[0] === '-' || Object.keys(flagKeys(e || {})).some(k => k.startsWith('+')))) u.flags.push(t);
        else if (c === 'ps' && /^[a-z]+$/.test(t) && i === 0) u.flags.push(t); // ps aux
        else if (c === 'chmod' && i === 0 && /^([ugoa]*[-+=][rwxXst]+|[0-7]{3,4})$/.test(t)) u.flags.push(t); // the mode: u+x, go-w, 600
        else if (t === '-' && '-' in flagKeys(e || {})) u.flags.push(t); // cd -
        else if (WRAP[c] && !(c === 'xargs' && w[i - 1] === '-I') && !(c === 'sudo' && w[i - 1] === '-u')) { w = w.slice(i); i = -1; break; }
      }
      if (i !== -1) break; // no nested command
    }
  }
  return used;
}

// The lines of a task, a code block or a cheat entry that are shell commands (not vi keystrokes, not sample output).
export function shellLines(text, kind) {
  const out = []; let inVi = false, here = null;
  for (const raw of String(text).split('\n')) {
    let l = raw; if (kind === 'code') { if (!/^\$ /.test(l)) continue; l = l.slice(2); }
    if (here) { if (l.trim() === here) here = null; continue; }
    if (inVi) continue; // the rest of a task after vi is keystrokes
    if (/^\s*:/.test(l) && !/^\s*:\s*>/.test(l)) continue; // :q! and other vi commands in a cheat
    out.push(l);
    const m = /<<-?\s*['"]?(\w+)/.exec(l); if (m) here = m[1];
    if (/^\s*(vi|vim|view)\s/.test(l)) inVi = true;
  }
  return out;
}

// What a lesson's step needs explained: the commands (first use in the course) and, for commands met before, the flags and subcommands that are new.
export function problemsWith(used, dict = CMDS, skip = SKIP) {
  const bad = [];
  for (const u of used) {
    if (skip[u.cmd]) continue;
    const e = dict[u.cmd]; if (!e) { bad.push(`command "${u.cmd}" has no entry`); continue; }
    for (const f of u.flags) if (!flagKnown(e, f)) bad.push(`${u.cmd}: flag "${f}" is not explained`);
    if (e.sub && u.sub && !subKnown(e, u.sub)) bad.push(`${u.cmd}: subcommand "${u.sub}" is not explained`);
  }
  return bad;
}

// `man CMD` in the playground: the entry as plain text, laid out like a short man page.
export function manText(name, dict = CMDS) {
  const e = dict[name]; if (!e) return null;
  const strip = t => String(t).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  const pad = (rows) => { const w = Math.min(22, Math.max(...rows.map(r => r[0].length))); return rows.map(([a, b]) => '    ' + a.padEnd(w) + '  ' + strip(b)).join('\n'); };
  const L = [`${name.toUpperCase()}`, '', 'NAME', `    ${name} — ${strip(e.name)}`, '', 'WHAT IT DOES', '    ' + strip(e.what), '', 'SYNOPSIS', '    ' + e.use];
  if (e.sub?.length) L.push('', 'SUBCOMMANDS', pad(e.sub.map(([a, b]) => [a.replace(/\|/g, ', '), b])));
  if (e.flags?.length) L.push('', 'OPTIONS', pad(e.flags));
  if (e.ex?.length) L.push('', 'EXAMPLES', e.ex.map(([c, d]) => `    $ ${c}\n        ${strip(d)}`).join('\n'));
  if (e.trap) L.push('', 'WATCH OUT', '    ' + strip(e.trap));
  if (e.also?.length) L.push('', 'SEE ALSO', '    ' + e.also.join(', '));
  return L.join('\n') + '\n';
}
