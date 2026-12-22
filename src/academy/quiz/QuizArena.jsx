// The Quiz arena (/academy/quiz): pick courses, pick what it covers (what you finished, the full syllabus, or your mistakes),
// then 20 questions drawn from the question bank (generated/quiz/<course>.json, built by scripts/lib/quizbank.mjs), each with an
// optional practice window: the same simulator the course's lessons use, to run commands and see the answer for yourself.
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { event } from '@pantho075/trackima';
import { usePageMeta } from '../../components/usePageMeta.js';
import { categories, courses, lessonHref } from '../data.js';
import { academyMeta } from '../meta.js';
import { useProgress } from '../progress.js';
import { useStudio } from '../studio/useStudio.js';
import { answerText, grade, pickQuestions, points, poolFor, scrambled } from './arena.js';
import '../dojo/dojo.css'; // the dojo lessons' playground layout (terminal over picture), reused in the practice window
import './quiz.css';

const AppPlayground = lazy(() => import('../dojo/AppPlayground.jsx'));
const ExplorerPlayground = lazy(() => import('../dojo/ExplorerPlayground.jsx'));
const LinuxPlayground = lazy(() => import('../dojo/LinuxPlayground.jsx'));
const GoBench = lazy(() => import('../../go/GoLessonBench.tsx')); // the Go lesson's own workbench (no iframe: every page refuses framing)
const BANKS = import.meta.glob('../generated/quiz/*.json', { import: 'default' });
const N = 20;
const SIM = { app: 'Cluster simulator', explorer: 'Simulator', linux: 'Linux machine', studio: 'Lesson playground', go: 'Go workbench' };

// ---- your quiz history in this browser (kd.quiz.v1): past runs, questions to retry, and the last settings ----
const KEY = 'kd.quiz.v1';
const blank = () => ({ v: 1, runs: [], missed: {}, prefs: null });
function readHist() { // field by field: a hand-edited or old save can never put the wrong shape where the page expects one
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d || typeof d !== 'object' || d.v !== 1) return blank();
    const num = v => typeof v === 'number' && Number.isFinite(v);
    const runs = (Array.isArray(d.runs) ? d.runs : []).filter(r => r && num(r.right) && num(r.total) && r.total > 0 && r.right >= 0 && r.right <= r.total).map(r => ({ ...r, points: num(r.points) ? r.points : 0 }));
    const missed = d.missed && typeof d.missed === 'object' && !Array.isArray(d.missed) ? Object.fromEntries(Object.keys(d.missed).filter(k => k.includes('|')).map(k => [k, 1])) : {};
    const p = d.prefs; const prefs = p && typeof p === 'object' && Array.isArray(p.courses) ? { courses: p.courses.filter(x => typeof x === 'string'), scope: ['done', 'all', 'missed'].includes(p.scope) ? p.scope : 'done', practice: p.practice !== false } : null;
    return { v: 1, runs, missed, prefs };
  } catch { return blank(); }
}
const writeHist = h => { try { localStorage.setItem(KEY, JSON.stringify(h)); } catch { /* storage blocked: history lives for this visit */ } };

function useBanks() {
  const [banks, setBanks] = useState(null);
  useEffect(() => {
    let alive = true;
    Promise.all(Object.entries(BANKS).map(([p, load]) => load().then(b => [p.replace(/^.*\/|\.json$/g, ''), b]))).then(list => { if (alive) setBanks(Object.fromEntries(list)); });
    return () => { alive = false; };
  }, []);
  return banks;
}

export default function QuizArena() {
  usePageMeta(academyMeta('/academy/quiz'));
  const banks = useBanks(); const p = useProgress();
  const [hist, setHist] = useState(blank); const [run, setRun] = useState(null); const [result, setResult] = useState(null);
  useEffect(() => { setHist(readHist()); }, []);
  const save = h => { setHist(h); writeHist(h); };

  const start = (slugs, scope, practice, qs) => {
    const pool = qs || pickQuestions(poolFor(banks, slugs, { scope, done: p.done, missed: hist.missed }), N);
    event('quiz_start', { courses: slugs.join(','), scope, n: pool.length });
    save({ ...hist, prefs: { courses: slugs, scope, practice } });
    setResult(null); setRun({ id: Date.now(), slugs, scope, practice, qs: pool }); window.scrollTo(0, 0);
  };
  const finish = r => {
    const missed = { ...hist.missed };
    r.answers.forEach((a, i) => { const k = r.qs[i].course + '|' + r.qs[i].id; if (a.right) delete missed[k]; else missed[k] = 1; });
    const right = r.answers.filter(a => a.right).length;
    event('quiz_finish', { right, total: r.qs.length });
    save({ ...hist, missed, runs: [...hist.runs, { at: Date.now(), courses: r.slugs, scope: r.scope, right, total: r.qs.length, points: r.points, streak: r.best }].slice(-50) });
    setRun(null); setResult(r); window.scrollTo(0, 0);
  };

  if (run) return <Run key={run.id} run={run} banks={banks} onFinish={finish} onQuit={() => setRun(null)} />;
  if (result) return <Results r={result} hist={hist} banks={banks} onAgain={() => start(result.slugs, result.scope, result.practice)} onRetry={qs => start(result.slugs, 'missed', result.practice, qs)} onSetup={() => setResult(null)} />;
  return <Setup banks={banks} done={p.done} hist={hist} onStart={start} />;
}

// ---------------------------------------------------------------- setup
function Setup({ banks, done, hist, onStart }) {
  const [sel, setSel] = useState(() => new Set()); const [scope, setScope] = useState('done'); const [practice, setPractice] = useState(true);
  const restored = useRef(false);
  useEffect(() => { // a course page's "Quiz yourself" link names its course (a path's, several); otherwise last time's settings, once the history is read
    if (restored.current) return;
    const only = (new URLSearchParams(location.search).get('course') || '').split(',').filter(x => courses.some(c => c.slug === x)); // one course, or a learning path's
    if (only.length) { restored.current = true; setSel(new Set(only)); return; }
    if (!hist.prefs) return; restored.current = true;
    setSel(new Set(hist.prefs.courses.filter(s => courses.some(c => c.slug === s)))); setScope(hist.prefs.scope === 'missed' ? 'done' : hist.prefs.scope || 'done'); setPractice(hist.prefs.practice !== false);
  }, [hist]);
  const slugs = courses.filter(c => sel.has(c.slug)).map(c => c.slug);
  const count = sc => (banks ? poolFor(banks, slugs, { scope: sc, done, missed: hist.missed }).length : null);
  const n = { done: count('done'), all: count('all'), missed: count('missed') };
  const toggle = s => setSel(x => { const y = new Set(x); if (y.has(s)) y.delete(s); else y.add(s); return y; });
  const setCat = (id, on) => setSel(x => { const y = new Set(x); courses.filter(c => c.category === id).forEach(c => (on ? y.add(c.slug) : y.delete(c.slug))); return y; });
  const pool = n[scope]; const runs = hist.runs; const toRetry = Object.keys(hist.missed).length;
  const best = runs.reduce((m, r) => Math.max(m, r.points || 0), 0), acc = runs.length ? Math.round(100 * runs.reduce((s, r) => s + r.right, 0) / runs.reduce((s, r) => s + r.total, 0)) : null;
  const doneIn = c => c.lessons.filter(l => done[l.id]).length;
  const why = !slugs.length ? 'Pick at least one course.' : pool === 0 ? (scope === 'done' ? 'You have not finished a lesson in these courses yet. Try the full syllabus, or finish a lesson first.' : 'No questions to retry here. Nice.') : null;

  return (
    <div className="wrap qz-setup">
      <header className="qz-hero">
        <span className="ac-label">Quiz arena</span>
        <h1>How much do you really know?</h1>
        <p className="lede">Pick your courses and get {N} questions drawn from them. A practice window sits beside each question, with the same simulator the lessons use. Run commands there to work out the answer if you like. It is there for learning and never costs points.</p>
        {runs.length > 0 && (
          <dl className="qz-stats">
            <div><dt>Quizzes</dt><dd>{runs.length}</dd></div>
            <div><dt>Accuracy</dt><dd>{acc}%</dd></div>
            <div><dt>Best score</dt><dd>{best.toLocaleString()}</dd></div>
            <div><dt>To retry</dt><dd>{toRetry}</dd></div>
          </dl>
        )}
      </header>

      <section aria-labelledby="qz-s1" className="qz-step">
        <h2 id="qz-s1"><span className="qz-num">1</span>Choose courses</h2>
        {categories.map(cat => {
          const list = courses.filter(c => c.category === cat.id); if (!list.length) return null;
          const all = list.every(c => sel.has(c.slug));
          return (
            <div key={cat.id} className="qz-cat" data-cat={cat.id}>
              <div className="qz-cat-h"><b>{cat.title}</b><button type="button" className="qz-link" onClick={() => setCat(cat.id, !all)}>{all ? 'Clear' : 'Select all'}</button></div>
              <div className="qz-courses">{list.map(c => {
                const on = sel.has(c.slug), d = doneIn(c), q = banks?.[c.slug]?.qs.length;
                return (
                  <button key={c.slug} type="button" className={'qz-course' + (on ? ' on' : '')} aria-pressed={on} onClick={() => toggle(c.slug)}>
                    <span className="qz-tick" aria-hidden="true" />
                    <b>{c.title}</b>
                    <span className="qz-cmeta">{d ? `${d}/${c.lessons.length} lessons done` : `${c.lessons.length} lessons`}{q != null ? ` · ${q} questions` : ''}</span>
                    {d > 0 && <span className="qz-cbar" aria-hidden="true"><i style={{ width: `${(100 * d) / c.lessons.length}%` }} /></span>}
                  </button>
                );
              })}</div>
            </div>
          );
        })}
      </section>

      <section aria-labelledby="qz-s2" className="qz-step">
        <h2 id="qz-s2"><span className="qz-num">2</span>Choose what it covers</h2>
        <div className="qz-scopes" role="radiogroup" aria-labelledby="qz-s2">
          {[['done', 'What I have finished', 'Only lessons you completed. The fair test.'], ['all', 'Full syllabus', 'Every lesson in the course, finished or not.'], ['missed', 'My mistakes', 'Questions you got wrong before, until you get them right.']].map(([k, t, d]) => (
            <button key={k} type="button" role="radio" aria-checked={scope === k} className={'qz-scope' + (scope === k ? ' on' : '')} onClick={() => setScope(k)} disabled={k === 'missed' && !toRetry}>
              <b>{t}</b><span>{d}</span><em>{slugs.length && n[k] != null ? `${n[k]} question${n[k] === 1 ? '' : 's'}` : ' '}</em>
            </button>
          ))}
        </div>
        <label className="qz-check"><input type="checkbox" checked={practice} onChange={e => setPractice(e.target.checked)} /> Open the practice window beside each question</label>
      </section>

      <div className="qz-go" role="status">
        <p>{why || (pool == null ? 'Loading the questions…' : `${Math.min(N, pool)} questions from ${slugs.length} course${slugs.length === 1 ? '' : 's'}${pool < N ? ` (only ${pool} match, so you get them all)` : `, drawn from ${pool}`}.`)}</p>
        <button type="button" className="btn btn-primary qz-start" disabled={!!why || !pool} onClick={() => onStart(slugs, scope, practice)}>Start the quiz →</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- one run of N questions
function Run({ run, banks, onFinish, onQuit }) {
  const { qs } = run;
  const [i, setI] = useState(0); const [answers, setAnswers] = useState([]); const [streak, setStreak] = useState(0); const [best, setBest] = useState(0);
  const [score, setScore] = useState(0); const [pop, setPop] = useState(null); const [open, setOpen] = useState(() => run.practice && typeof matchMedia !== 'undefined' && matchMedia('(min-width: 1000px)').matches);
  const q = qs[i], a = answers[i], bank = banks[q.course], lesson = bank.lessons[q.l];
  const putRef = useRef(null); const resetRef = useRef(null); const nextBtn = useRef(null); const [sure, setSure] = useState(false); // leaving mid-quiz asks twice, without a browser dialog

  const submit = useCallback(v => {
    if (answers[i]) return;
    const right = grade(q, v), s = right ? streak + 1 : 0, pts = points({ right, streak: s });
    setAnswers(x => { const y = [...x]; y[i] = { v, right, pts }; return y; });
    setStreak(s); setBest(b => Math.max(b, s)); setScore(x => x + pts); setPop(right ? { pts, k: i } : null);
    setTimeout(() => nextBtn.current?.focus({ preventScroll: true }), 30);
  }, [answers, i, q, streak]);
  const next = useCallback(() => {
    if (i < qs.length - 1) { setI(i + 1); setPop(null); return; }
    onFinish({ ...run, answers, points: score, best });
  }, [i, qs.length, onFinish, run, answers, score, best]);

  useEffect(() => { // Enter moves on; keys typed in the practice window or a text box are theirs
    const onKey = e => {
      if (e.target.closest?.('.qz-practice, input, textarea, [contenteditable]')) return;
      if (e.key === 'Enter' && answers[i]) { e.preventDefault(); next(); }
      else if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey && !e.altKey && run.practice !== undefined) setOpen(o => !o);
    };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [answers, i, next, run.practice]);

  const sim = bank.play.kind === 'studio' ? lesson.play : bank.play;
  const canTry = q.try && (bank.play.kind !== 'studio' || lesson.play?.kind === 'terminal');
  return (
    <div className={'qz-run' + (open ? ' with-practice' : '')} data-cat={bank.category}>
      <div className="qz-top">
        <button type="button" className={'qz-link qz-quit' + (sure ? ' sure' : '')} onClick={() => { if (!answers.length || sure) onQuit(); else { setSure(true); setTimeout(() => setSure(false), 3000); } }}>{sure ? 'Leave? Click again' : '← Leave'}</button>
        <ol className="qz-pips" aria-label={`Question ${i + 1} of ${qs.length}`}>
          {qs.map((_, k) => <li key={k} className={(answers[k] ? (answers[k].right ? 'ok' : 'bad') : '') + (k === i ? ' cur' : '')} />)}
        </ol>
        <span className={'qz-streak' + (streak >= 3 ? ' hot' : '')} aria-label={`Streak ${streak}`}>{streak >= 2 ? `${streak} in a row` : ' '}</span>
        <span className="qz-score" aria-live="polite"><b>{score.toLocaleString()}</b> pts{pop && <i key={pop.k} className="qz-pop">+{pop.pts}</i>}</span>
        {sim && <button type="button" className={'qz-ptoggle' + (open ? ' on' : '')} aria-pressed={open} onClick={() => setOpen(o => !o)} title="Show or hide the practice window (P)">{open ? 'Hide practice' : 'Practice'}</button>}
      </div>

      <div className="qz-body">
        <article className="qz-card" key={i} aria-labelledby="qz-q" data-qid={q.course + '|' + q.id}>
          <p className="qz-where"><span className="qz-chip">{bank.title}</span><span>{lesson.title}</span><span className="qz-n">{i + 1} / {qs.length}</span></p>
          <Question q={q} a={a} onSubmit={submit} />
          {canTry && !a && (
            <p className="qz-try">Not sure? Run <code>{q.try}</code> in the practice window{open ? '' : ' (open it first)'}.{' '}
              {open && <button type="button" className="qz-link" onClick={() => putRef.current?.(q.try)}>Type it for me</button>}</p>
          )}
          {a && (
            <div className={'qz-feedback ' + (a.right ? 'ok' : 'bad')} role="status">
              <b>{a.right ? pick(PRAISE, i) : 'Not this time.'}</b>
              {!a.right && <WrongNote q={q} v={a.v} />}
              <div className="qz-why" dangerouslySetInnerHTML={{ __html: q.why }} />
              <div className="qz-next">
                <Link to={lessonHref(q.course, courseLessonSlug(q.course, q.l))} target="_blank" rel="noopener" className="qz-link">Open the lesson ↗</Link>
                <button ref={nextBtn} type="button" className="btn btn-primary" onClick={next}>{i < qs.length - 1 ? 'Next question' : 'See results'} <kbd>Enter</kbd></button>
              </div>
            </div>
          )}
        </article>
        {open && sim && (
          <section className="qz-practice" aria-label={`Practice window: ${SIM[bank.play.kind]}`}>
            <div className="qz-practice-h"><b>{SIM[bank.play.kind]}</b><span>{bank.play.kind === 'studio' ? `From the lesson “${sim.title}”. ` : ''}Optional: try things here. Nothing you run changes your score{['app', 'explorer', 'linux'].includes(bank.play.kind) ? ' or your lesson world' : ''}.</span>
              {['app', 'explorer', 'linux'].includes(bank.play.kind) && <button type="button" className="qz-link qz-reset" onClick={() => resetRef.current?.()} title="Start this practice world over">↺ Fresh world</button>}</div>
            <Practice key={q.course + ':' + (bank.play.kind === 'studio' ? sim.id : bank.play.kind === 'go' ? q.l : '')} bank={bank} q={q} lesson={lesson} putRef={putRef} resetRef={resetRef} />
          </section>
        )}
      </div>
    </div>
  );
}
const PRAISE = ['Correct!', 'Nailed it.', 'Right.', 'Exactly.', 'Spot on.', 'Yes!'];
const pick = (l, k) => l[k % l.length];
const courseLessonSlug = (slug, id) => courses.find(c => c.slug === slug)?.lessons.find(l => l.id === id)?.slug || '';

function WrongNote({ q, v }) {
  if (q.t === 'mcq') return <p className="qz-wn">{q.whyNot?.[v] ? <span dangerouslySetInnerHTML={{ __html: q.whyNot[v] }} /> : null} The answer is <b dangerouslySetInnerHTML={{ __html: q.options[q.answer] }} />.</p>;
  if (q.t === 'multi') return <p className="qz-wn">{(v || []).filter(x => !q.answer.includes(x) && q.whyNot?.[x]).map(x => <span key={x} dangerouslySetInnerHTML={{ __html: q.whyNot[x] + ' ' }} />)}The right set is highlighted.</p>;
  if (q.t === 'order') return <p className="qz-wn">The right order is shown above.</p>;
  return <p className="qz-wn">The answer is <code className="qz-ans">{answerText(q)}</code>.</p>;
}

// ---------------------------------------------------------------- a question, any kind
function Question({ q, a, onSubmit }) {
  const [sel, setSel] = useState([]); const [text, setText] = useState(''); const [ord] = useState(() => (q.t === 'order' ? scrambled(q.items.length) : []));
  const [placed, setPlaced] = useState([]);
  const done = !!a;
  useEffect(() => { // 1-6 pick an option; Enter checks a multi or order answer
    if (done || (q.t !== 'mcq' && q.t !== 'multi')) return;
    const onKey = e => {
      if (e.target.closest?.('.qz-practice, input, textarea, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
      const d = +e.key; if (d >= 1 && d <= q.options.length) { e.preventDefault(); if (q.t === 'mcq') onSubmit(d - 1); else setSel(s => (s.includes(d - 1) ? s.filter(x => x !== d - 1) : [...s, d - 1])); }
      else if (e.key === 'Enter' && q.t === 'multi' && sel.length) { e.preventDefault(); onSubmit(sel); }
    };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [done, q, sel, onSubmit]);

  const head = <>
    <div id="qz-q" className="qz-qt" dangerouslySetInnerHTML={{ __html: q.q }} />
    {q.code && <pre className="qz-code"><code>{q.code}</code></pre>}
  </>;
  if (q.t === 'mcq' || q.t === 'multi') {
    const right = new Set([].concat(q.answer)), mine = new Set(done ? [].concat(a.v) : sel);
    return <>
      {head}
      {q.t === 'multi' && <p className="qz-hint">Select all that apply.</p>}
      <div className="qz-opts" role="group" aria-label="Answer options">
        {q.options.map((o, k) => {
          const st = done ? (right.has(k) ? ' right' : mine.has(k) ? ' wrong' : ' dim') : mine.has(k) ? ' picked' : '';
          return (
            <button key={k} type="button" className={'qz-opt' + st} disabled={done} aria-pressed={mine.has(k)}
              onClick={() => (q.t === 'mcq' ? onSubmit(k) : setSel(s => (s.includes(k) ? s.filter(x => x !== k) : [...s, k])))}>
              <span className="qz-key" aria-hidden="true">{k + 1}</span><span dangerouslySetInnerHTML={{ __html: o }} />
            </button>
          );
        })}
      </div>
      {q.t === 'multi' && !done && <button type="button" className="btn btn-primary qz-check-btn" disabled={!sel.length} onClick={() => onSubmit(sel)}>Check <kbd>Enter</kbd></button>}
    </>;
  }
  if (q.t === 'order') {
    const shown = done ? q.items.map((_, k) => k) : placed, pool = ord.filter(k => !placed.includes(k));
    return <>
      {head}
      <p className="qz-hint">Tap the pieces in the right order. Tap a placed piece to take it back.</p>
      <ol className={'qz-ord' + (done ? (a.right ? ' right' : ' wrong') : '')} aria-label="Your order">
        {shown.map((k, j) => <li key={k}><button type="button" disabled={done} onClick={() => setPlaced(p => p.filter(x => x !== k))}><b>{j + 1}</b><span dangerouslySetInnerHTML={{ __html: q.items[k] }} /></button></li>)}
        {!done && pool.map(k => <li key={'e' + k} className="qz-slot" aria-hidden="true" />)}
      </ol>
      {!done && <div className="qz-pool" aria-label="Pieces to place">{pool.map(k => <button key={k} type="button" className="qz-tok" onClick={() => setPlaced(p => [...p, k])} dangerouslySetInnerHTML={{ __html: q.items[k] }} />)}</div>}
      {done && !a.right && <p className="qz-hint">You placed: <span dangerouslySetInnerHTML={{ __html: a.v.map(k => q.items[k]).join(' → ') }} /></p>}
      {!done && <button type="button" className="btn btn-primary qz-check-btn" disabled={placed.length !== q.items.length} onClick={() => onSubmit(placed)}>Check</button>}
    </>;
  }
  const Field = q.multiline ? 'textarea' : 'input';
  return <>
    {head}
    <form className={'qz-fill' + (done ? (a.right ? ' right' : ' wrong') : '')} onSubmit={e => { e.preventDefault(); if (text.trim()) onSubmit(text); }}>
      {q.pre && <span className="qz-pre">{q.pre}</span>}
      <Field aria-label="Your answer" value={done ? a.v : text} readOnly={done} autoComplete="off" autoCapitalize="off" spellCheck="false" autoFocus rows={q.multiline ? 4 : undefined}
        placeholder={q.multiline ? 'Type the output, one line per line' : 'Type your answer'} onChange={e => setText(e.target.value)}
        onKeyDown={q.multiline ? e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (text.trim()) onSubmit(text); } } : undefined} />
      {q.post && <span className="qz-pre">{q.post}</span>}
      {!done && <button type="submit" className="btn btn-primary" disabled={!text.trim()}>Check {q.multiline ? <kbd>⌘ Enter</kbd> : <kbd>Enter</kbd>}</button>}
    </form>
  </>;
}

// ---------------------------------------------------------------- the practice window
function Practice({ bank, q, lesson, putRef, resetRef }) {
  const api = useRef(null); const noop = useCallback(() => {}, []);
  const kind = bank.play.kind;
  useEffect(() => {
    if (kind === 'studio' || kind === 'go') return;
    putRef.current = t => { api.current?.setValue(t); api.current?.focus(); }; resetRef.current = () => api.current?.reset();
    return () => { putRef.current = null; resetRef.current = null; };
  }, [kind, putRef, resetRef]);
  if (kind === 'studio') return <StudioPractice slug={bank.slug} id={lesson.play.id} putRef={putRef} />;
  if (kind === 'go') return <div className="qz-gobench"><Suspense fallback={<div className="qz-loading" role="status">Starting the Go workbench…</div>}><GoBench id={q.l} /></Suspense></div>;
  return (
    <div className="dojo qz-dojo">
      <Suspense fallback={<div className="qz-loading" role="status">Starting the simulator…</div>}>
        {kind === 'app' ? <AppPlayground course={bank.slug} onCommand={noop} apiRef={api} pane="term" sandbox />
          : kind === 'linux' ? <LinuxPlayground lessonId={q.l} onCommand={noop} apiRef={api} sandbox />
            : <ExplorerPlayground course={bank.slug} onCommand={noop} apiRef={api} sandbox />}
      </Suspense>
    </div>
  );
}
function StudioPractice({ slug, id, putRef }) {
  const host = useRef(null); const studio = useStudio(slug);
  useEffect(() => {
    if (!studio || !host.current) return;
    const sb = studio.sandbox(host.current, id); putRef.current = sb ? sb.put : null;
    return () => { sb?.destroy(); putRef.current = null; };
  }, [studio, id, putRef]);
  return <div className="qz-studio" ref={host}>{!studio && <div className="qz-loading" role="status">Loading the playground…</div>}</div>;
}

// ---------------------------------------------------------------- results
function Results({ r, hist, banks, onAgain, onRetry, onSetup }) {
  const right = r.answers.filter(a => a.right).length, total = r.qs.length, pct = Math.round((100 * right) / total);
  const prevBest = hist.runs.slice(0, -1).reduce((m, x) => Math.max(m, x.points || 0), 0);
  const wrong = r.qs.map((q, k) => [q, r.answers[k]]).filter(([, a]) => !a.right);
  const by = useMemo(() => { const m = new Map(); r.qs.forEach((q, k) => { const x = m.get(q.course) || { n: 0, ok: 0 }; x.n++; if (r.answers[k].right) x.ok++; m.set(q.course, x); }); return [...m]; }, [r]);
  const verdict = pct === 100 ? 'Flawless.' : pct >= 85 ? 'Excellent work.' : pct >= 70 ? 'Solid.' : pct >= 50 ? 'Getting there.' : 'Time for a review.';
  return (
    <div className="wrap qz-results">
      {pct >= 80 && <Confetti />}
      <section className="qz-summary" aria-labelledby="qz-r">
        <div className="qz-ring" style={{ '--p': pct }} aria-hidden="true"><span>{pct}%</span></div>
        <div>
          <span className="ac-label">Quiz complete</span>
          <h1 id="qz-r">{verdict}</h1>
          <p className="lede">{right} of {total} right · <b>{r.points.toLocaleString()}</b> points · best streak {r.best}{r.points > prevBest && hist.runs.length > 1 ? <span className="qz-badge">New best score</span> : null}</p>
          <div className="qz-actions">
            <button type="button" className="btn btn-primary" onClick={onAgain}>New quiz, same courses</button>
            {wrong.length > 0 && <button type="button" className="btn" onClick={() => onRetry(wrong.map(([q]) => q))}>Retry the {wrong.length} I missed</button>}
            <button type="button" className="btn" onClick={onSetup}>Change courses</button>
          </div>
        </div>
      </section>
      <section aria-labelledby="qz-by">
        <h2 id="qz-by" className="ac-section">By course</h2>
        <ul className="qz-by">{by.map(([s, x]) => (
          <li key={s} data-cat={banks[s].category}><b>{banks[s].title}</b><span className="qz-bar"><i style={{ width: `${(100 * x.ok) / x.n}%` }} /></span><span>{x.ok}/{x.n}</span></li>
        ))}</ul>
      </section>
      {wrong.length > 0 && (
        <section aria-labelledby="qz-miss">
          <h2 id="qz-miss" className="ac-section">Worth another look</h2>
          <ol className="qz-miss">{wrong.map(([q, a]) => (
            <li key={q.course + q.id}>
              <p className="qz-where"><span className="qz-chip">{banks[q.course].title}</span><Link to={lessonHref(q.course, courseLessonSlug(q.course, q.l))}>{banks[q.course].lessons[q.l].title} →</Link></p>
              <div className="qz-qt" dangerouslySetInnerHTML={{ __html: q.q }} />
              <p className="qz-yours">You answered: <span dangerouslySetInnerHTML={{ __html: shownAnswer(q, a.v) }} /></p>
              <p className="qz-right">Right answer: <span dangerouslySetInnerHTML={{ __html: shownAnswer(q, rightAnswer(q)) }} /></p>
              <div className="qz-why" dangerouslySetInnerHTML={{ __html: q.why }} />
            </li>
          ))}</ol>
        </section>
      )}
    </div>
  );
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rightAnswer = q => (q.t === 'order' ? q.items.map((_, k) => k) : q.t === 'fill' ? answerText(q) : q.answer);
function shownAnswer(q, v) {
  if (q.t === 'mcq') return q.options[v] ?? '';
  if (q.t === 'multi') return (v || []).map(k => q.options[k]).join(' · ') || '(none)';
  if (q.t === 'order') return (v || []).map(k => q.items[k]).join(' → ');
  return `<code>${esc(v)}</code>`;
}
function Confetti() {
  const bits = useMemo(() => Array.from({ length: 36 }, (_, k) => ({ left: (k * 37) % 100, delay: (k % 9) * 0.12, hue: (k * 47) % 360, rot: (k * 71) % 360 })), []);
  return <div className="qz-confetti" aria-hidden="true">{bits.map((b, k) => <i key={k} style={{ left: b.left + '%', animationDelay: b.delay + 's', background: `hsl(${b.hue} 80% 60%)`, rotate: b.rot + 'deg' }} />)}</div>;
}
