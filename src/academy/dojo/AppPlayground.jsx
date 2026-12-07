// The /app playground's terminal and picture, stacked, for a dojo lesson: the same persistent world as /app (store.js), without its header, guide or tour.
// Loaded lazily and only in the browser (store.mount() reads localStorage). `onCommand({ line, ok, out })` hears every command; `apiRef.current` gets { setValue, focus, reset }.
import { useEffect } from 'react';
import { store } from '../../playground/store.js';
import { selText } from '../../playground/term.js';
import TerminalPane from '../../playground/TerminalPane.jsx';
import VizPane from '../../playground/VizPane.jsx';
import '../../playground/playground.css';
import '../../playground/playground-pro.css';
import '../../playground/viz.css';

store.dojo = true; // picks the dojo's welcome banner (term.js)
store.mount(); // before the first render, as in Playground.jsx: the views read the simulator while rendering

// The picture tabs each course needs; the first one opens. Docker never needs the cluster, Helm 2 never needs the Docker host.
const TABS = { docker: ['docker', 'files'], 'helm-2': ['helm', 'cluster', 'files'] };

export default function AppPlayground({ course, onCommand, apiRef, pane }) {
  useEffect(() => { store.onCommand = onCommand; }, [onCommand]);
  useEffect(() => {
    store.dojo = true; store.mount();
    if (TABS[course]) store.setViz(TABS[course][0]);
    apiRef.current = { setValue: v => { store.active?.setValue(v); }, focus: () => store.active?.focus(), reset: () => store.reset() };
    const onSel = () => { if (store.renderHeld && !selText()) { store.renderHeld = false; store.bump(); } }; // see VizPane: a selection freezes the picture
    const save = () => store.saveFsNow();
    document.addEventListener('selectionchange', onSel); window.addEventListener('pagehide', save);
    return () => { document.removeEventListener('selectionchange', onSel); window.removeEventListener('pagehide', save); store.onCommand = undefined; apiRef.current = null; store.unmount(); };
  }, [course, apiRef]);
  return <div className="pg-root dj-play" data-pane={pane === "viz" ? "viz" : "term"}><TerminalPane compact /><VizPane tabs={TABS[course]} /></div>; // data-pane: the playground's own phone CSS shows only that pane
}
