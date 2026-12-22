// Site search (/academy/search?q=): every course, lesson, glossary term, command and learning path.
// The index (generated/search.json, built by scripts/lib/search.mjs) loads on this page only; ranking is in rank.js.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { search, words } from './rank.js';
import './search.css';

const KINDS = [['all', 'All'], ['lesson', 'Lessons'], ['cmd', 'Commands'], ['term', 'Terms'], ['course', 'Courses'], ['path', 'Paths']];
const LABEL = { lesson: 'Lesson', cmd: 'Command', term: 'Term', course: 'Course', path: 'Path' };
let ixPromise = null;
const loadIndex = () => (ixPromise ||= import('../generated/search.json').then(m => m.default));

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// the text split into [plain, hit, plain, hit…] around the query words, for <mark>
function marks(text, ws) {
  if (!ws.length) return [text];
  return text.split(new RegExp(`(${ws.map(esc).join('|')})`, 'gi'));
}
// about 180 characters of text around the first word that matches
function snippet(text, ws) {
  const low = text.toLowerCase(); const at = Math.min(...ws.map(w => low.indexOf(w)).filter(i => i >= 0), Infinity);
  if (at === Infinity) return text.slice(0, 180) + (text.length > 180 ? '…' : '');
  const a = Math.max(0, at - 60); const s = text.slice(a, a + 180);
  return (a ? '…' : '') + s + (a + 180 < text.length ? '…' : '');
}
const Hl = ({ text, ws }) => marks(text, ws).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '', kind = KINDS.some(([k]) => k === params.get('k')) ? params.get('k') : 'all';
  const [ix, setIx] = useState(null); const [err, setErr] = useState(false);
  const [sel, setSel] = useState(0); const input = useRef(null); const list = useRef(null); const navigate = useNavigate();
  useEffect(() => { loadIndex().then(setIx, () => setErr(true)); }, []);
  useEffect(() => { input.current?.focus(); }, []);
  const ws = useMemo(() => words(q), [q]);
  const all = useMemo(() => (ix ? search(ix, q, 200) : []), [ix, q]);
  const counts = useMemo(() => all.reduce((m, e) => ({ ...m, [e[0]]: (m[e[0]] || 0) + 1 }), {}), [all]);
  const hits = (kind === 'all' ? all : all.filter(e => e[0] === kind)).slice(0, 60);
  useEffect(() => { setSel(0); }, [q, kind]);
  useEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [sel]);
  const set = (k, v) => setParams(p => { const n = new URLSearchParams(p); if (v && v !== 'all') n.set(k, v); else n.delete(k); return n; }, { replace: true });
  const onKey = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(i => Math.min(hits.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(i => Math.max(0, i - 1)); }
    else if (e.key === 'Enter' && hits[sel]) { e.preventDefault(); navigate(hits[sel][3]); }
    else if (e.key === 'Escape' && q) { e.preventDefault(); set('q', ''); }
  };
  return (
    <div className="wrap sr-page">
      <h1 className="sr-title">Search</h1>
      <div className="sr-box">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        <input ref={input} type="search" value={q} onChange={e => set('q', e.target.value)} onKeyDown={onKey} placeholder="A command, a term, a lesson: kubectl rollout, MVCC, rate()…"
          aria-label="Search the courses" role="combobox" aria-expanded={hits.length > 0} aria-controls="sr-list" aria-activedescendant={hits[sel] ? `sr-${sel}` : undefined} autoComplete="off" spellCheck="false" />
      </div>
      <div className="sr-kinds" role="tablist" aria-label="Filter results">
        {KINDS.map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={kind === k} className={'sr-kind' + (kind === k ? ' on' : '')} onClick={() => set('k', k)} disabled={k !== 'all' && q && ix && !counts[k]}>
            {t}{q && ix && <span className="sr-n">{k === 'all' ? all.length : counts[k] || 0}</span>}
          </button>
        ))}
      </div>
      {err ? <p className="sr-empty">The search index did not load. Check your connection and reload.</p>
        : !ix ? <p className="sr-empty" aria-live="polite">Loading the index…</p>
          : !ws.length ? <Hints onPick={t => set('q', t)} />
            : !hits.length ? <p className="sr-empty" aria-live="polite">Nothing matches “{q}”{kind !== 'all' ? ' in ' + KINDS.find(x => x[0] === kind)[1].toLowerCase() : ''}. Try fewer or shorter words.</p>
              : (
                <ol id="sr-list" ref={list} className="sr-list" role="listbox" aria-label={`${hits.length} results`}>
                  {hits.map((e, i) => (
                    <li key={e[0] + e[3] + e[1]} id={`sr-${i}`} role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)}>
                      <Link to={e[3]} className="sr-hit">
                        <span className="sr-k" data-k={e[0]}>{LABEL[e[0]]}</span>
                        <span className="sr-main">
                          <span className="sr-t">{e[0] === 'cmd' ? <code><Hl text={e[1]} ws={ws} /></code> : <Hl text={e[1]} ws={ws} />}<span className="sr-where">{e[2]}</span></span>
                          {e[4] && <span className="sr-x"><Hl text={snippet(e[4], ws)} ws={ws} /></span>}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
      <p className="sr-foot">↑ ↓ to move, Enter to open, Esc to clear. Press <kbd>/</kbd> anywhere on the site to search.</p>
    </div>
  );
}

const IDEAS = ['kubectl rollout', 'MVCC', 'rate()', 'HNSW', 'goroutine', 'git rebase', 'terraform plan', 'prompt injection', 'VACUUM', 'histogram_quantile'];
function Hints({ onPick }) {
  return (
    <div className="sr-hints">
      <p>Search every lesson, command, glossary term and learning path. Try one of these:</p>
      <p className="sr-ideas">{IDEAS.map(t => <button key={t} type="button" className="sr-idea" onClick={() => onPick(t)}>{t}</button>)}</p>
    </div>
  );
}
