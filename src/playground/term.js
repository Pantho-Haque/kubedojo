// One playground terminal tab: the shared Terminal (src/terminal) bridged to a PG.Shell of the simulator.
// The shell talks to the Terminal directly (print / clear / edit / cols); this adds the tab's id and label, saving, and analytics.
import PG from '../engine/engine.js';
import { event } from '@pantho075/trackima';
import { Terminal } from '../terminal/terminal.js';
import { CMDS, manText } from '../linux/commands.js';
import { DOCKER } from './commands.js';
import { KUBE, TOOLS as KTOOLS } from '../academy/commands/kube.js';
import { HELM, HELM2 } from '../academy/commands/helm.js';
const MAN = { ...CMDS, ...KTOOLS, ...KUBE, ...HELM, ...HELM2, ...DOCKER }; // this terminal runs Docker, kubectl and both Helms

// Which CLIs people use: the tool name only (never the command), once per tool per page load.
const TOOLS = new Set(['kubectl', 'helm', 'docker', 'kind', 'k3d']), usedTools = new Set();
const noteTool = text => { const t = text.trim().split(/\s+/)[0]; if (TOOLS.has(t) && !usedTools.has(t)) { usedTools.add(t); event('tool_used', { tool: t }); } };
export const selText = () => { const g = window.getSelection(); return g ? g.toString() : ''; };

let guideCmds = null; // after your own history, the grey suggestion falls back to the guide's commands
const guide = () => { if (!guideCmds) { guideCmds = []; for (const sec of PG.GUIDE) for (const it of sec.items) if (!it[1].includes('\n')) guideCmds.push(it[1]); } return guideCmds; };

const BANNER = 'KubeDojo — everything here is simulated: no Docker, no real cluster.\nType "help", click commands in the left panel, search them all with Ctrl/⌘ Shift P, or press ▶ (top right) for a walkthrough. You start inside a fake PRODUCTION cluster: look before you type!\n';

const DOJO_BANNER = 'KubeDojo — everything here is simulated: no Docker, no real cluster.\nOne saved world for every Docker and Helm 2 lesson: what you build stays as you move on. Type "help", or press Show me on a task. ↺ Reset starts the world over.\n';

let UID = 0;
export class TermModel {
  constructor(store, id, label) {
    this.store = store; this.id = id; this.label = label; this.uid = ++UID; // id restarts at 1 after Reset (it picks the welcome banner); uid never repeats (React key)
    this.term = new Terminal({
      shell: {
        prompt: () => this.shell.prompt(),
        run: line => { const m = /^\s*(?:man|tldr)(?:\s+(.+?))?\s*$/.exec(line); if (m) return this.man(m[1]); noteTool(line); return this.shell.submit(line); },
        abort: () => this.shell.abort(),
        interrupt: () => { this.shell.buf = null; }, // drop a half-typed heredoc
        complete: left => PG.complete(this.shell, left),
      },
      suggestions: guide,
      onCommand: e => { store.onCommand?.(e); store.bump(); }, // store.onCommand is set by the Academy dojo; undefined in /app
      onChange: () => store.saveTerm(this),
    });
    this.shell = new PG.Shell(store.sim, this.term); store.sim.shells.push(this.shell);
    if (id === 1) this.term.print(store.dojo ? DOJO_BANNER : BANNER, 'dim');
  }
  // `man docker run`, `man curl`: the Academy's command dictionaries as short man pages (headings green, examples white)
  man(name) {
    if (!name) { this.term.print('What manual page do you want? For example: man docker run', 'err'); return; }
    const text = manText(name, MAN);
    if (!text) { this.term.print(`No manual entry for ${name}`, 'err'); this.term.print(`Try: man ${Object.keys(DOCKER).slice(0, 4).join(', man ')} …`, 'dim'); return; }
    for (const l of text.trimEnd().split('\n')) this.term.print(l, /^[A-Z][A-Z -]*$/.test(l) ? 'ok' : /^ {4}\$ /.test(l) ? 'cmd' : '');
  }
  get lines() { return this.term.lines; }
  get hist() { return this.term.hist; }
  get running() { return this.term.running; }
  get value() { return this.term.value; }
  print(text, cls) { this.term.print(text, cls); }
  clear() { this.term.clear(); }
  setValue(v) { this.term.put(v); }
  focus() { this.term.focus(); }
  async runText(text) { await this.term.run(text); if (this.store.active === this) this.focus(); }
  dispose() { this.term.dispose(); const sim = this.store.sim; const i = sim.shells.indexOf(this.shell); if (i >= 0) sim.shells.splice(i, 1); this.shell.abort(); }
}
