/* global LESSONS */
/* kubedojo's own Linux lessons, appended to the generated lessons.js by scripts/sync-linux.mjs (linux-dojo has no man command; src/linux/man.js adds it here).
   Each one is placed after the lesson it builds on. */
LESSONS.splice(LESSONS.findIndex(l => l.id === 'hop-into-pods') + 1, 0, {
  id: 'read-the-manual', mod: '1', title: 'Read the manual: man, --help and tldr', mins: 9,
  goal: 'find any option without a search engine: read a man page, decode its SYNOPSIS, pick the right section, and get help where no manual exists.',
  steps: [
    { t: 'read', h: 'The answer is already on the machine',
      body: 'It is 3 a.m. and you forgot which flag sorts by time. A blog post might describe another version, on another distro. The machine in front of you carries the documentation for **exactly the version installed**, and it works offline.\n\nThree tools, from quickest to deepest:\n\n- `ls --help`: a one-screen summary printed by the tool itself. Works almost everywhere, even inside containers.\n- `tldr find`: community examples of the common cases. The best place to **start** with an unfamiliar tool.\n- `man ls`: the full reference manual. The **truth** for this machine.\n\n! Reach for them in that order: `--help` when you just forgot a flag, `tldr` when you need an example, `man` when you need to be sure.',
      analogy: '`--help` is the sticker on the appliance. `tldr` is the friend who shows you the two buttons you actually need. `man` is the full manual in the drawer: long, but it answers everything.',
      code: '$ ls --help\n$ tldr find\n$ man ls' },
    { t: 'viz', h: 'The anatomy of a man page',
      body: 'Every man page has the same sections in the same order. Once you know the layout, you stop reading pages top to bottom and jump straight to what you need.',
      size: [760, 360],
      nodes: { you: { x: 110, y: 180, label: 'you', sub: 'man ls', kind: 'a', shape: 'pill', w: 110 } },
      frames: [
        { cap: '`man ls` opens one page. The header **LS(1)** is the page name and its **section**: (1) means a user command.', do: [['add', 'hdr', { x: 370, y: 60, label: 'LS(1)', sub: 'page + section', kind: 'd', w: 150 }], ['link', 'you', 'hdr'], ['send', 'you', 'hdr', 'man ls']] },
        { cap: '**NAME** is one line: what it is. `whatis ls` prints exactly this line, and `man -k` searches these lines.', do: [['add', 'name', { x: 370, y: 160, label: 'NAME', sub: 'one line: what it is', kind: 'b', w: 170 }], ['link', 'hdr', 'name']] },
        { cap: '**SYNOPSIS** shows every way to call it, as a pattern: `[ ]` optional, `...` repeatable, CAPITALS you fill in.', do: [['add', 'syn', { x: 370, y: 260, label: 'SYNOPSIS', sub: 'ls [OPTION]... [FILE]...', kind: 'c', w: 190 }], ['link', 'name', 'syn'], ['note', 'syn', 'read this first']] },
        { cap: '**DESCRIPTION** explains the behaviour; **OPTIONS** lists every flag. Do not scroll: type `/-t` and Enter to jump to a flag, then `n` for the next match.', do: [['add', 'desc', { x: 610, y: 60, label: 'DESCRIPTION', sub: 'how it behaves', kind: 'b', w: 170 }], ['add', 'opt', { x: 610, y: 160, label: 'OPTIONS', sub: 'every flag', kind: 'b', w: 170 }], ['link', 'hdr', 'desc'], ['link', 'desc', 'opt'], ['send', 'you', 'opt', '/-t'], ['set', 'opt', { state: 'active' }]] },
        { cap: '**EXAMPLES** (when the page has them) sit near the end: press `G` to jump there. **SEE ALSO** lists related pages such as `stat(1)`: the number is the section to open.', do: [['set', 'opt', { state: null }], ['add', 'ex', { x: 610, y: 260, label: 'EXAMPLES', sub: 'near the end: press G', kind: 'e', w: 180 }], ['add', 'see', { x: 490, y: 335, label: 'SEE ALSO', sub: 'stat(1), find(1)', kind: 'n', w: 160 }], ['link', 'opt', 'ex'], ['link', 'ex', 'see', { dash: true }]] },
        { cap: 'Press `q` to leave the pager. You are back at the prompt with the answer: **NAME, SYNOPSIS, search, EXAMPLES**. Rarely more.', do: [['set', 'syn', { state: 'ok' }], ['set', 'opt', { state: 'ok' }], ['set', 'ex', { state: 'ok' }], ['send', 'opt', 'you', 'q']] }
      ],
      predict: { at: 3, q: 'A SYNOPSIS says `cp [OPTION]... SOURCE... DIRECTORY`. What must you type?', options: ['Only an OPTION', 'At least one SOURCE, then the DIRECTORY', 'Every word, in capitals'], answer: 1, why: '`[OPTION]...` is in brackets, so it is optional. `SOURCE...` and `DIRECTORY` have none, so they are required, and `...` means "one or more". Capitals mean "put your own value here": `cp a.txt b.txt /tmp`.' } },
    { t: 'read', h: 'Decode the SYNOPSIS',
      body: 'The SYNOPSIS is a tiny grammar. Six rules cover almost every page:\n\n- `[ ]` **optional**: `ls [OPTION]...` works with no options at all.\n- `...` or `…` **repeatable**: `rm FILE...` takes one file or many.\n- `a | b` **one of**: `cd [DIR | - | ~]` takes a folder, a dash or a tilde.\n- CAPITALS (underlined in a real terminal) are **yours to fill in**: FILE, PID, NAME.\n- lowercase and flags (bold in a real terminal) are **typed exactly**: `-l`, `--all`.\n- Several lines are **several modes**: `man [SECTION] NAME` opens a page, `man -k WORD` searches.\n\nTwo more things the OPTIONS list assumes you know: short flags combine (`-l -a -h` is `-lah`), and a flag that takes a value is written `-n NUM` or `--lines=NUM`.\n\n> GNU pages write `[OPTION]... [FILE]...`; the pages in this playground write `[options] [PATH…]`. Same grammar.' },
    { t: 'try', h: 'Open the manual',
      body: 'You are `deploy` on web-01. Read with your eyes, then **use** what you read: that is what makes it stick.',
      tasks: [
        { text: 'Open the manual for ls with `man ls`. Find the NAME line and the SYNOPSIS.', cmd: 'man ls', check: H => H.ran(/^\s*man\s+ls\s*$/, { host: 'web-01', ok: true }), hint: 'In a real terminal the page opens in a pager. Here it prints at once; scroll the terminal to read it.' },
        { text: 'Get the short version from the tool itself: `ls --help`.', cmd: 'ls --help', check: H => H.ran(/^\s*ls\s+--help/, { ok: true, out: /Usage:/ }), hint: 'Every GNU tool prints its usage with `--help`. It is the fastest reminder.' },
        { text: 'Which option sorts by **time**? Search the page for the word instead of scrolling.', cmd: 'man ls | grep time', check: H => H.ran(/^\s*man\s+ls\s*\|\s*grep\s+\S/, { ok: true, out: /-t/ }), hint: 'The `|` sends the page into `grep`, which keeps only matching lines (module 3 explains pipes). In the real pager, type `/time` instead.' },
        { text: 'Use what you found: list `/var/log` with the newest files first.', cmd: 'ls -lt /var/log', check: H => H.ran(/^\s*ls\s+(-\w*t\w*\s+)+\/var\/log\/?\s*$/, { ok: true }), hint: 'Combine it with `-l` for details: `ls -lt /var/log`.' },
        { text: 'One line is enough to jog your memory: `whatis chmod`.', cmd: 'whatis chmod', check: H => H.ran(/^\s*(whatis|man\s+-f)\s+chmod/, { ok: true }) },
        { text: 'You need a command about **disk** space but forgot its name. Search all the manuals by keyword.', cmd: 'man -k disk', check: H => H.ran(/^\s*(man\s+-k|apropos)\s+\S/, { ok: true, out: /^df \(1\)/m }), hint: '`man -k` (the same as `apropos`) searches every NAME line. It should find `df` and `du`.' }
      ] },
    { t: 'quiz', q: 'grep\'s SYNOPSIS is `grep [OPTION]... PATTERNS [FILE]...`. What must every grep command include?',
      options: ['At least one OPTION', 'A PATTERN', 'A FILE'],
      answer: 1, why: 'Only `PATTERNS` has no brackets, so it is the one required part. `[FILE]...` is optional: with no file, grep reads its input from a pipe, which is how `man ls | grep time` worked.',
      whyNot: { 0: '`[OPTION]...` is in brackets: optional, any number of them.', 2: '`[FILE]...` is in brackets. With no file, grep reads from its input, for example a pipe.' } },
    { t: 'read', h: 'Sections: one name, different pages',
      body: 'The manual is split into numbered **sections**. Three of them cover daily work:\n\n- **1** user commands: `ls(1)`, `passwd(1)`\n- **5** file formats: `passwd(5)` describes the `/etc/passwd` file\n- **8** admin commands: `ip(8)`, `sudo(8)`\n\n`man passwd` opens the first match, the **command** that changes your password. To read about the **file**, ask for the section: `man 5 passwd`. That is why docs write `passwd(5)`: the name plus the section. `whatis passwd` lists every section that has a page.\n\n! In SEE ALSO, `crontab(5)` means: type `man 5 crontab`. (The others: 2 system calls, 3 library functions, 7 overviews such as `man 7 signal`.)',
      code: '$ whatis passwd\n$ man 5 passwd' },
    { t: 'try', h: 'Find the right section',
      body: 'Same name, two pages. Read the one about the file, then use it on the real file.',
      tasks: [
        { text: 'List every page called passwd: `whatis passwd`.', cmd: 'whatis passwd', check: H => H.ran(/^\s*(whatis|man\s+-f)\s+passwd/, { ok: true, out: /passwd \(5\)/ }) },
        { text: 'Open the file format, section 5. What are the seven fields?', cmd: 'man 5 passwd', check: H => H.ran(/^\s*man\s+5\s+passwd/, { ok: true }), hint: 'The section number goes **before** the name: `man 5 passwd`.' },
        { text: 'Use the page: print each account with its login shell (fields 1 and 7, split on `:`).', cmd: 'cut -d: -f1,7 /etc/passwd', check: H => H.ran(/\/etc\/passwd/, { ok: true, out: /^deploy:\/\S+$/m }), hint: '`cut -d:` splits on colons and `-f1,7` keeps fields 1 and 7, exactly as the FIELDS list numbers them.' }
      ] },
    { t: 'read', h: 'When there is no manual',
      body: 'Sometimes `man` has nothing to show. Two cases come up all the time:\n\n- **Shell builtins** like `cd`, `alias` and `export` are part of the shell, not programs, so `man cd` says *No manual entry*. `type cd` tells you it is a builtin; in bash, `help cd` explains it (in zsh: `man zshbuiltins`).\n- **Containers** delete the manuals to stay small. In an Alpine pod, `man` itself is *not found*. The tools still answer `--help` (BusyBox prints a short usage).\n\n> Nothing on the box at all? The same pages are on man7.org. Check that the version matches what you run.',
      code: '$ type cd\n$ man cd\n$ ls --help' },
    { t: 'try', h: 'No manual? No problem',
      body: 'First a builtin on the VM, then a pod with no manuals at all.',
      tasks: [
        { text: 'Try the manual for cd: `man cd`.', cmd: 'man cd', check: H => H.ran(/^\s*man\s+cd\s*$/, { err: /No manual entry/ }), hint: 'No page: that is the expected answer for a builtin.' },
        { text: 'Ask the shell what cd really is: `type cd`.', cmd: 'type cd', check: H => H.ran(/^\s*type\s+cd/, { out: /builtin/ }) },
        { text: 'Hop into the api pod: `kubectl exec -it api-6f7d9c-x2k -- sh`', cmd: 'kubectl exec -it api-6f7d9c-x2k -- sh', check: H => H.ev.some(e => e.hostAfter.startsWith('api')) },
        { text: 'Try `man ls` in here.', cmd: 'man ls', check: H => H.ran(/^\s*man\b/, { host: 'api' }), hint: '*not found*: the image has no man command and no pages.' },
        { text: 'Get the short help instead: `ls --help`.', cmd: 'ls --help', check: H => H.ran(/--help/, { host: 'api', out: /Usage:/ }), hint: 'BusyBox prints its banner, then the usage.' },
        { text: 'Back to the VM with `exit`, then get quick examples: `tldr find`.', cmd: 'exit\ntldr find', check: H => H.ran(/^\s*tldr\s+\S/, { host: 'web-01', ok: true }), hint: 'tldr is not installed by default (`apt install tldr`, `brew install tlrc`); this VM has it.' }
      ] },
    { t: 'quiz', q: 'You are inside a pod, `man` is not found, and you need the `tail` option that follows a file as it grows. Fastest move?',
      options: ['Install man-db in the pod', '`tail --help`', 'Read the files in `/usr/share/man`'],
      answer: 1, why: 'The tool\'s own `--help` is always there, even in a minimal image. It lists `-f` (follow) in one screen.',
      whyNot: { 0: 'Most pods run as non-root on a read-only filesystem, and anything you install vanishes at the next restart.', 2: 'Small images delete `/usr/share/man`; there is nothing to read.' } },
    { t: 'quiz', q: 'You are 40 screens into `man bash`, looking for `pipefail`. What do you type?',
      options: ['Space, about 40 times', '`/pipefail`, Enter, then `n` for the next match', '`q`, then `man pipefail`'],
      answer: 1, why: 'In the pager, `/word` searches forward and `n` jumps to the next match (`N` goes back). `g` and `G` jump to the top and the end, `q` quits.',
      whyNot: { 0: 'It works, eventually. Searching takes one second.', 2: '`pipefail` is an option of bash, not a command, so it has no page of its own.' } },
    { t: 'recap',
      points: ['`--help` for a quick reminder, `tldr` for common examples, `man` for the full truth on this machine.', 'Read a page as NAME → SYNOPSIS → search (`/word`, `n`) → EXAMPLES (`G`). `q` quits.', 'SYNOPSIS: `[ ]` optional, `...` repeatable, `a | b` one of, CAPITALS are your values.', 'Sections: 1 commands, 5 file formats, 8 admin. `passwd(5)` means `man 5 passwd`.', 'No page? A builtin: `type cd`, `help cd`. A container: `CMD --help`.'],
      cheat: [['man ls', 'the full manual page'], ['ls --help', 'the short usage; works in containers too'], ['man ls | grep time', 'find an option without scrolling'], ['whatis chmod', 'one line: what is it?'], ['man -k disk', 'search every page by keyword (= apropos)'], ['man 5 passwd', 'section 5: the /etc/passwd file format'], ['type cd', 'a builtin? then it has no man page'], ['tldr find', 'common examples']] }
  ]
});
