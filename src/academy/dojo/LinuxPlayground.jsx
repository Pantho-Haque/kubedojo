// linux-dojo's persistent machine (an Ubuntu VM and its pods) for the Linux course: the site's terminal on top, the live picture below.
// Loaded lazily and only in the browser. The world is saved after every command (kd.linux.world.v3), so it carries over between lessons.
// After each command, and when a lesson opens, every task check of that lesson runs against the world, as in linux-dojo:
// `onCommand({ ticks })` gets the indexes of the tasks that now pass. `apiRef.current` gets { setValue, focus, reset }.
import { useEffect, useRef, useState } from 'react';
import { SH, Vi, Viz, KEYS, store, checks } from '../../linux/engine.js';
import { LESSONS } from '../../linux/lessons.js';
import '../../linux/man.js'; // man, whatis, apropos, tldr and --help as real commands of the VM
import { Terminal } from '../../terminal/terminal.js';
import TerminalView from '../../terminal/TerminalView.jsx';
import '../../linux/linux.css';

const WELCOME = '\n\n[dojo] This is one persistent machine. Lessons change on the left; this shell keeps its state. Type help for ideas, or man <command> (man grep) to look one up.';

// linux-dojo prints its own [dojo] notes in their own colour; a man page's headings and examples stand out, like a real terminal's bold
function say(term, text, cls, man) {
  let s = String(text); if (!s) return; if (s.endsWith('\n')) s = s.slice(0, -1);
  for (const l of s.split('\n')) term.print(l, /^\[dojo\]/.test(l) ? 'tip' : man && /^[A-Z][A-Z0-9 .()-]*$/.test(l) ? 'ok' : man && /^ {7}\$ /.test(l) ? 'cmd' : cls);
}
// the scrollback is saved as linux-dojo saved it (kd.linux.term.v1): [tone, text, promptLength], promptLength only on commands
const toSaved = lines => lines.slice(-300).map(l => (l.cmd ? ['c', (l.prompt || '') + l.text, (l.prompt || '').length] : [l.cls || 'o', l.text]));
// each saved line is [cls, text, promptLength?]; anything else (an edited or old save) is skipped
const fromSaved = s => (Array.isArray(s) ? s : []).filter(x => Array.isArray(x) && typeof x[1] === 'string').map(([c, t, pl]) => (c === 'c' && pl ? { cmd: true, prompt: t.slice(0, pl), text: t.slice(pl) } : { text: t, cls: c }));

// sandbox: the Quiz arena's practice window, a new machine that is never saved (your lesson machine is untouched)
export default function LinuxPlayground({ lessonId, onCommand, apiRef, sandbox = false }) {
  const viz = useRef(null), check = useRef(() => {}), cur = useRef({ lessonId, onCommand }), W = useRef(null), after = useRef(() => {});
  // the bridge from the site's terminal to linux-dojo's shell (SH)
  const [term] = useState(() => {
    let buf = ''; // a heredoc or an open quote waiting for its next line
    const t = new Terminal({
      shell: {
        prompt: () => (!W.current ? '' : buf ? SH.needMore(buf) || '> ' : SH.prompt(W.current)),
        history: () => W.current?.hist || [],
        interrupt: () => { buf = ''; },
        eof: () => t.run('exit'),
        complete: left => { const { word, cands } = SH.complete(W.current, left); return { word, matches: cands, show: cands.map(c => c.replace(/^.*\/(?=.)/, '')) }; },
        run: (text, _, { typed } = {}) => {
          const w = W.current, src = buf ? buf + '\n' + text : text;
          if (SH.needMore(src)) { buf = src; return; }
          buf = ''; if (!src.trim()) return;
          const before = Object.fromEntries(Object.entries(w.hosts).map(([k, h]) => [k, h.procs.map(q => ({ ...q }))]));
          const r = SH.runLine(w, src);
          if (r.resetWorld) { after.current({ reset: true }); return; }
          if (r.clear) t.clear();
          let lastNl = true; for (const c of r.chunks) { say(t, c.s, c.e ? 'err' : '', /^\s*man\s/.test(src) && !src.includes('|')); lastNl = /\n$/.test(c.s); }
          if (!lastNl && r.chunks.length && SH.curSess(w).sh === 'zsh') t.print('%', 'dim'); // zsh marks output that did not end with a newline
          if (r.edit) { const e = r.edit; t.edit(new Vi({ text: e.text, name: e.name, exists: e.exists, readOnly: e.ro, write: (n, x) => SH.saveFile(w, SH.norm(n, SH.curSess(w).cwd), x) })).then(() => after.current({ vi: true })); }
          after.current({ r, before, src, typed });
        },
      },
      onChange: () => { if (!sandbox) store.set(KEYS.term, toSaved(t.lines)); },
    });
    return t;
  });
  useEffect(() => { cur.current = { lessonId, onCommand }; check.current(); }, [lessonId, onCommand]);
  useEffect(() => {
    let world = sandbox ? null : SH.load(store.raw(KEYS.world)), banner = '';
    if (!world) { world = SH.newWorld(); banner = SH.start(world); } // the machine must exist before the terminal draws its prompt
    W.current = world;
    const save = () => { if (sandbox) return; try { localStorage.setItem(KEYS.world, JSON.stringify(W.current)); } catch { /* full or blocked: this session only */ } };
    check.current = () => {
      const l = LESSONS.find(x => x.id === cur.current.lessonId); if (!l) return;
      const H = checks(W.current), ticks = [];
      l.steps.filter(s => s.t === 'try').flatMap(s => s.tasks).forEach((t, j) => { try { if (t.check(H)) ticks.push(j); } catch { /* a check that throws has not passed */ } });
      if (ticks.length) cur.current.onCommand?.({ ticks });
    };
    after.current = info => {
      if (info.reset) { W.current = SH.newWorld(); const b = SH.start(W.current); save(); term.clear(); say(term, '[dojo] Fresh world. Your lesson progress is kept.\n\n' + b, 'dim'); term.refresh(); Viz.update(); return; }
      save(); Viz.update(info); check.current();
    };
    term.load({ lines: sandbox ? [] : fromSaved(store.get(KEYS.term, [])) });
    if (banner) { save(); say(term, banner + (sandbox ? '\n\n[dojo] A practice machine for the quiz: fresh, and never saved. Your lesson machine is untouched.' : WELCOME), 'dim'); }
    term.refresh();
    Viz.mount(viz.current, () => W.current);
    Viz.onCmd = c => { term.put(c); term.focus(); }; // a command clicked in the picture
    check.current();
    // "Show me": one line goes on the prompt for you to run; several lines (a heredoc, vi keystrokes) are typed and run, as linux-dojo does
    apiRef.current = { setValue: v => (v.includes('\n') ? term.type(v) : term.put(v)), focus: () => term.focus(), reset: () => after.current({ reset: true }) };
    return () => { apiRef.current = null; check.current = () => {}; Viz.onCmd = null; };
  }, [apiRef, term, sandbox]);
  return (
    <div className="lx dj-lx">
      <TerminalView term={term} className="term" />
      <div className="viz" ref={viz} aria-label="What your last command did" />
    </div>
  );
}
