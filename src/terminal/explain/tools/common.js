// Lines any tool can print, explained the same everywhere. Tried after the tool's own knowledge (core.js: `any: true`).
export default {
  id: 'common',
  any: true,
  // the lab's own messages (src/academy/studio/engine.js and the playground shells), not a real tool's
  explain(ctx) {
    const t = ctx.out[ctx.i].text;
    if (!ctx.cmd.trim()) return { title: 'The lab\'s welcome', body: 'Printed when the lab opens, before you run anything: what this practice terminal simulates and how to start.' };
    if (/^(?:help|man|tldr)\b/.test(ctx.cmd)) return { title: 'The lab\'s own help', body: /^help\b/.test(ctx.cmd) ? 'The commands this practice terminal understands, with what each one does. Anything else gets "isn\'t part of this simulation".' : 'The course manual for this command: what it does, its flags and examples, the same text as the "Meet the commands" card.' };
    if (/isn't part of this simulation|models only a few commands|^Did you mean:|^Type "help"/.test(t)) return { title: 'Not simulated here', body: 'This practice terminal only simulates the commands of this lesson. Type `help` for the list; the closest match is suggested when there is one.' };
    return null;
  },
  lines: [
    [/^(?:bash|sh|zsh): (\S+): command not found$/, 'The shell found no program called `$1` on its `PATH`: a typo, or a tool this machine does not have. Exit code 127.'],
    [/: [Pp]ermission denied\b/, 'The operating system refused: your user may not read, write or run this file. Check the owner and mode with `ls -l`; exit code 126 when a program cannot run.'],
    [/: No such file or directory$/, 'The path does not exist from where you are. Check the spelling and your current directory (`pwd`).'],
    [/^playground: command not found: (\S+)/, 'This practice terminal does not simulate `$1`. Check the spelling, or type `help` to list the commands it understands; a real machine would answer `command not found` (exit code 127).'],
    [/^\^C$/, 'You pressed Ctrl-C: the running command was interrupted (SIGINT).'],
  ],
};
