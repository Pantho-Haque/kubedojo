// The playground's terminal pane: up to four tabs, each one the shared terminal (src/terminal), plus the `kubectl edit` bar.
import { store, useStore } from './store.js';
import Icon, { tabKeys } from './Icon.jsx';
import TerminalView from '../terminal/TerminalView.jsx';

/* The banner above the terminal while `kubectl edit` waits for you */
function EditBar() {
  const pe = store.sim && store.sim.pendingEdit;
  return (
    <div id="editbar" hidden={!pe}>
      {pe && <>✏️ <b>kubectl edit {pe.title}</b> — the YAML is in <code>{pe.path}</code> &nbsp;{' '}
        <button id="ed-open" onClick={() => { store.vizTab = 'files'; store.openFile = pe.path; store.bump(); }}>Open in Files tab</button>{' '}
        <button id="ed-apply" className="go" onClick={() => { pe.result = 'apply'; store.sim.wake(); }}>Apply</button>{' '}
        <button id="ed-cancel" onClick={() => { pe.result = 'cancel'; store.sim.wake(); }}>Cancel</button></>}
    </div>
  );
}

export default function TerminalPane({ compact = false }) {
  useStore();
  const { terms, active } = store;
  return (
    <section id="termpane">
      <EditBar />
      <div id="tabs" role="tablist" aria-label="Terminals" hidden={compact} onKeyDown={tabKeys}>
        {terms.map(t => (
          <button key={t.uid} role="tab" aria-selected={t === active} tabIndex={t === active ? 0 : -1} className={'tab' + (t === active ? ' on' : '')} onClick={e => { if (e.target.classList.contains('x')) store.closeTerm(t); else store.showTerm(t); }}>
            {t.label}{t.label !== 'Terminal 1' && <> <span className="x" title="close">×</span></>}
          </button>
        ))}
        <button id="newtab" title="New terminal tab (up to 4)" aria-label="New terminal tab" onClick={() => store.addTerm()}><Icon name="plus" size={16} /></button>
      </div>
      <div id="termhost">
        {terms.map(t => <TerminalView key={t.uid} term={t.term} hidden={t !== active} />)}
      </div>
    </section>
  );
}
