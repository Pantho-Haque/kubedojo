// linux-dojo's persistent machine (an Ubuntu VM and its pods) for the Linux course: its terminal on top, its live picture below.
// Loaded lazily and only in the browser. The world is saved after every command (kd.linux.world.v3), so it carries over between lessons.
// After each command, and when a lesson opens, every task check of that lesson runs against the world, as in linux-dojo:
// `onCommand({ ticks })` gets the indexes of the tasks that now pass. `apiRef.current` gets { setValue, focus, reset }.
import { useEffect, useRef } from 'react';
import { SH, Term, Viz, KEYS, store, checks } from '../../linux/engine.js';
import { LESSONS } from '../../linux/lessons.js';
import '../../linux/linux.css';

const WELCOME = '\n\n[dojo] This is one persistent machine. Lessons change on the left; this shell keeps its state. Type help for ideas.';

export default function LinuxPlayground({ lessonId, onCommand, apiRef }) {
  const term = useRef(null), viz = useRef(null), check = useRef(() => {}), cur = useRef({ lessonId, onCommand });
  useEffect(() => { cur.current = { lessonId, onCommand }; check.current(); }, [lessonId, onCommand]);
  useEffect(() => {
    let world = SH.load(store.raw(KEYS.world)), banner = '';
    if (!world) { world = SH.newWorld(); banner = SH.start(world); } // the machine must exist before the terminal draws its prompt
    const save = () => { try { localStorage.setItem(KEYS.world, JSON.stringify(world)); } catch { /* full or blocked: this session only */ } };
    check.current = () => {
      const l = LESSONS.find(x => x.id === cur.current.lessonId); if (!l) return;
      const H = checks(world), ticks = [];
      l.steps.filter(s => s.t === 'try').flatMap(s => s.tasks).forEach((t, j) => { try { if (t.check(H)) ticks.push(j); } catch { /* a check that throws has not passed */ } });
      if (ticks.length) cur.current.onCommand?.({ ticks });
    };
    const after = info => {
      if (info.reset) { world = SH.newWorld(); const b = SH.start(world); save(); Term.reset(); Term.banner('[dojo] Fresh world. Your lesson progress is kept.\n\n' + b); Viz.update(); return; }
      save(); Viz.update(info); check.current();
    };
    Term.mount(term.current, () => world, after);
    if (banner) { save(); Term.banner(banner + WELCOME); } else Term.setPrompt();
    Viz.mount(viz.current, () => world);
    check.current();
    // "Show me": one line goes on the prompt for you to run; several lines (a heredoc, vi keystrokes) are typed and run, as linux-dojo does
    apiRef.current = { setValue: v => (v.includes('\n') ? Term.type(v) : Term.put(v)), focus: () => Term.focus(), reset: () => after({ reset: true }) };
    return () => { apiRef.current = null; check.current = () => {}; };
  }, [apiRef]);
  return (
    <div className="lx dj-lx">
      <div className="term" ref={term} />
      <div className="viz" ref={viz} aria-label="What your last command did" />
    </div>
  );
}
