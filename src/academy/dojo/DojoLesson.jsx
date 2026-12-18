// A dojo lesson: the lesson as a stepper of cards on the left, one persistent playground on the right (see docs/PLAN-dojo-single-playground.md).
// Cards: Idea, Your turn (tasks that tick themselves when you run the right command), one Quick check per quiz question, Recap.
// A lesson with `cards` (the Linux course, from linux-dojo) brings its own order, with several idea and turn cards and animated scenes.
// The step lives in the URL hash (#s3) and in progress. The playground is loaded only in the browser, so the server render is the Idea card.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { event } from '@pantho075/trackima';
import { usePageMeta } from '../../components/usePageMeta.js';
import NotFound from '../../pages/NotFound.jsx';
import { lessonById, lessonHref, useCourseLessons } from '../data.js';
import { academyMeta } from '../meta.js';
import { getProgress, markDone, setLast, setStep, setTask, useProgress } from '../progress.js';
import CourseNav from '../CourseNav.jsx';
import Quiz from '../Quiz.jsx';
import { tickNext } from './checks.js';
import { fitZoom } from '../fit.js';
import './dojo.css';

const AppPlayground = lazy(() => import('./AppPlayground.jsx'));
const ExplorerPlayground = lazy(() => import('./ExplorerPlayground.jsx'));
const LinuxPlayground = lazy(() => import('./LinuxPlayground.jsx'));
const SPLIT = 'kd.dojo.split.v1'; const [MIN, MAX] = [25, 70];
const KICKER = { scene: 'Watch it happen', idea: 'The idea', ref: 'Meet the commands', turn: 'Your turn · in the terminal', check: 'Quick check', recap: 'Recap' };
const bold = (t, k) => t.split('**').map((x, j) => (j % 2 ? <b key={k + '.' + j}>{x}</b> : x));
const code = s => s.split('`').map((t, i) => (i % 2 ? <code key={i} className={t.length > 28 ? 'long' : undefined}>{t}</code> : bold(t, i))); // `like this` and **this** in a task's text or hint

export default function DojoLesson({ course, slug }) {
  const all = useCourseLessons(course.slug); const lesson = all?.lessons[slug];
  const i = course.lessons.findIndex(l => l.slug === slug);
  const p = useProgress(); const navigate = useNavigate(); const { hash } = useLocation();
  const [mounted, setMounted] = useState(false); const [pane, setPane] = useState('lesson'); const [left, setLeft] = useState(44); const [sure, setSure] = useState(false);
  const api = useRef(null); const nav = useRef(null); const root = useRef(null); const body = useRef(null); const scroll = useRef(null); const right = useRef(null);
  usePageMeta(academyMeta(`/academy/${course.slug}/${slug}`));

  const tasks = lesson?.tasks || [], quiz = lesson?.quiz || [];
  const dataKeys = lesson ? [...lesson.html.matchAll(/data-task="([^"]+)"/g)].map(m => m[1]) : []; // "on your laptop" checklists stay in the Idea card
  const steps = !lesson ? [] : lesson.cards || [{ k: 'idea' }, ...(lesson.ref ? [{ k: 'ref', html: lesson.ref }] : []), ...(tasks.length ? [{ k: 'turn' }] : []), ...quiz.map((_, qi) => ({ k: 'check', qi })), ...(lesson.recap || tasks.length ? [{ k: 'recap' }] : [])];
  const at = (() => { const m = /^#s(\d+)$/.exec(hash); return m ? +m[1] - 1 : steps.findIndex(s => s.k === (hash === '#quiz' ? 'check' : hash === '#practice' ? 'turn' : '')); })(); // #quiz and #practice: older links
  const step = !mounted ? 0 : Math.max(0, Math.min(steps.length - 1, at >= 0 ? at : p.step?.[lesson?.id] ?? 0)); // the server and hydration show card 1; the saved step comes right after
  const tick = j => !!p.tasks[lesson.id + ':t' + j];

  useEffect(() => {
    setMounted(true);
    try { const v = Number(localStorage.getItem(SPLIT)); if (v >= MIN && v <= MAX) setLeft(v); } catch { /* default split */ }
  }, []);
  useEffect(() => { // where you are, for "Continue" on the home page and the Academy
    if (lesson) setLast({ course: course.slug, slug, href: lessonHref(course.slug, slug), title: lesson.title, courseTitle: course.title, n: i + 1, total: course.lessons.length });
  }, [course, slug, lesson]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // switching lessons inside the same dojo course keeps the playground mounted, so clear per-lesson state here
    setSure(false); setPane('lesson'); scroll.current?.scrollTo(0, 0);
  }, [slug]);
  useEffect(() => { // finished: every quiz answer right and every task ticked; a lesson with neither (or only a laptop checklist) is finished by its checklist or by pressing Next on its last card
    if (!lesson || p.done[lesson.id]) return;
    const q = lesson.quiz.every((x, qi) => p.quiz[lesson.id]?.[qi] === x.answer), t = (lesson.tasks || []).every((_, j) => p.tasks[lesson.id + ':t' + j]);
    if (lesson.quiz.length || lesson.tasks?.length ? q && t : dataKeys.length && dataKeys.every(k => p.tasks[lesson.id + ':' + k])) markDone(lesson.id);
  }, [p, lesson]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // the laptop checklist's ticks come from saved progress; every line of a command block becomes a button that puts it on the prompt
    const el = body.current; if (!el) return;
    el.querySelectorAll('[data-task]').forEach(x => { x.checked = !!p.tasks[lesson.id + ':' + x.dataset.task]; });
    el.querySelectorAll('.cmd pre').forEach(pre => {
      if (pre.dataset.lines) return; pre.dataset.lines = '1';
      const lines = pre.textContent.split('\n'); pre.textContent = '';
      lines.forEach((l, k) => { if (k) pre.append('\n'); if (!l.trim()) { pre.append(l); return; } const s = document.createElement('span'); s.className = 'dj-l'; s.tabIndex = 0; s.setAttribute('role', 'button'); s.title = 'Put this line on the terminal prompt'; s.textContent = l; pre.append(s); });
    });
  }, [p.tasks, lesson, step]);

  const onCommand = useCallback(e => { // every command run in the playground: tick the next task if it completes it
    if (!lesson?.tasks) return;
    if (e.ticks) { e.ticks.forEach(j => { if (!getProgress().tasks[lesson.id + ':t' + j]) setTask(lesson.id, 't' + j, true); }); return; } // the Linux playground runs its own checks
    const j = tickNext(lesson.tasks, k => !!getProgress().tasks[lesson.id + ':t' + k], e); if (j >= 0) setTask(lesson.id, 't' + j, true);
  }, [lesson]);
  useEffect(() => { // the playground's pictures shrink to fit their half of the pane; the terminals keep their scrollback
    if (!mounted) return; const fits = new Map();
    const scan = () => right.current?.querySelectorAll('.ex-diagram, .ex-inspector, #vizbody, .vbody').forEach(el => { if (!fits.has(el)) fits.set(el, fitZoom(el)); });
    const mo = new MutationObserver(scan); mo.observe(right.current, { childList: true, subtree: true }); scan(); // the playground loads lazily
    return () => { mo.disconnect(); fits.forEach(f => f.destroy()); };
  }, [mounted]);
  const put = text => { api.current?.setValue(text); setPane('term'); setTimeout(() => api.current?.focus(), 0); }; // on the prompt, not run
  const go = n => { const k = Math.max(0, Math.min(steps.length - 1, n)); setStep(lesson.id, k); navigate({ hash: '#s' + (k + 1) }, { replace: true }); };
  const setSplit = v => { const n = Math.max(MIN, Math.min(MAX, Math.round(v))); setLeft(n); try { localStorage.setItem(SPLIT, String(n)); } catch { /* unsaved */ } };
  const reset = () => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 3000); } else { setSure(false); event('dojo_reset', { course: course.slug }); api.current?.reset(); } }; // the playground's world only, not your progress
  const drag = e => {
    if (e.button !== 0) return; e.preventDefault(); const g = e.currentTarget, box = root.current.getBoundingClientRect(); g.setPointerCapture(e.pointerId); document.body.style.userSelect = 'none';
    const move = ev => setSplit(((ev.clientX - box.left) / box.width) * 100);
    const up = () => { g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); document.body.style.userSelect = ''; };
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', up);
  };
  const splitKey = e => { const d = e.shiftKey ? 8 : 2; if (e.key === 'ArrowLeft') setSplit(left - d); else if (e.key === 'ArrowRight') setSplit(left + d); else if (e.key === 'Home') setSplit(MIN); else if (e.key === 'End') setSplit(MAX); else return; e.preventDefault(); };

  if (!lesson) return <NotFound />;
  const prev = course.lessons[i - 1], next = course.lessons[i + 1]; const cur = steps[step]; const last = step === steps.length - 1;
  const onNext = () => {
    if (!last) return go(step + 1);
    if (!quiz.length && !tasks.length && !dataKeys.length) markDone(lesson.id);
    navigate(next ? lessonHref(course.slug, next.slug) + '#s1' : `/academy/${course.slug}`);
  };
  const onBack = () => { if (step > 0) go(step - 1); else if (prev) navigate(lessonHref(course.slug, prev.slug) + '#s999'); }; // clamped to the last card
  const span = s => s.k === 'turn' && s.from != null ? [s.from, s.to] : [0, tasks.length]; // a turn card's tasks: all of them, or its own range
  const dotDone = s => s.k === 'turn' ? tasks.slice(...span(s)).every((_, j) => tick(span(s)[0] + j)) : s.k === 'check' && p.quiz[lesson.id]?.[s.qi] === quiz[s.qi].answer;
  const doneN = course.lessons.filter(l => p.done[l.id]).length;
  const [from, to] = span(cur); const allTicked = to > from && tasks.slice(from, to).every((_, j) => tick(from + j));
  const onClick = e => {
    const t = e.target;
    const line = t.closest('.dj-l'); if (line) { put(line.textContent); return; }
    const inline = t.closest('code.put'); if (inline) { put(inline.dataset.cmd); return; }
    const copy = t.closest('.copy');
    if (copy) { event('code_copy', { page: lesson.id }); const text = copy.parentElement.querySelector('pre').textContent; const done = () => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 1500); }; if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); return; }
    const ref = t.closest('[data-go]'); if (ref) { const hit = lessonById(ref.dataset.go); if (hit) navigate(lessonHref(hit.course.slug, hit.lesson.slug)); return; }
    const a = t.closest('a'); if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const href = a.getAttribute('href') || ''; if (href.startsWith('/') && !href.startsWith('//')) { e.preventDefault(); navigate(href); }
  };

  return (
    <div className="dojo" ref={root} data-pane={pane} style={{ '--dj-left': left + '%' }}>
      <header className="dj-bar">
        <p className="dj-crumb"><Link to={`/academy/${course.slug}`}>{course.title}</Link><span aria-hidden="true"> ▸ </span><b>{lesson.title}</b>{p.done[lesson.id] ? <span className="ac-done"> ✓ Done</span> : null}</p>
        <span className="dj-prog"><span className="cnav-bar" aria-hidden="true"><i style={{ width: `${(100 * doneN) / course.lessons.length}%` }} /></span><span className="cnav-count">{doneN} / {course.lessons.length}</span></span>
        <button type="button" className="dj-btn" onClick={() => nav.current.showModal()}>☰ Lessons</button>
        <button type="button" className="dj-btn" onClick={reset} title="Start the playground over. Your progress stays.">{sure ? 'Click again to reset' : '↺ Reset'}</button>
      </header>

      <section className="dj-left" aria-label="Lesson">
        <div className="dj-scroll" ref={scroll}>
          <p className="ac-label">Stage {lesson.stage + 1} · {course.stages[lesson.stage]}</p>
          <h1><span aria-hidden="true">{lesson.emoji} </span>{lesson.title}</h1>
          <div className="dj-dots" role="group" aria-label="Steps">
            {steps.map((s, k) => <button key={k} type="button" aria-current={k === step ? 'step' : undefined} aria-label={`${k + 1}: ${KICKER[s.k]}${dotDone(s) ? ' (done)' : ''}`} className={dotDone(s) ? 'done' : ''} onClick={() => go(k)} />)}
          </div>
          <article className="dj-card" aria-label={KICKER[cur.k]} onClick={cur.k === 'idea' || cur.k === 'ref' ? undefined : onClick}>
            <p className="ac-label">{KICKER[cur.k]}</p>
            {(cur.k === 'idea' || cur.k === 'ref') && (/* the body is this repo's own content, checked at build time for scripts and event handlers */
              <div className="prose ac-prose" ref={body} onClick={onClick} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('dj-l')) { e.preventDefault(); put(e.target.textContent); } }} onChange={e => { const k = e.target.dataset?.task; if (k) setTask(lesson.id, k, e.target.checked); }} dangerouslySetInnerHTML={{ __html: cur.html ?? lesson.html }} />
            )}
            {cur.k === 'scene' && <SceneCard key={lesson.id + step} card={cur} />}
            {cur.k === 'turn' && (<>
              {cur.html && <div className="prose ac-prose" dangerouslySetInnerHTML={{ __html: cur.html }} />}
              <ul className="dj-tasks">{tasks.map((t, j) => j < from || j >= to ? null : (
                <li key={j} className={tick(j) ? 'on' : ''}>
                  <span className="dj-box" aria-hidden="true">{tick(j) ? '☑' : '☐'}</span>
                  <div>
                    <p>{code(t.text)}{tick(j) ? <span className="sr-only"> (done)</span> : null}</p>
                    <button type="button" className="dj-btn" onClick={() => put(t.cmd)}>Show me</button>
                    {t.hint && <details><summary>Hint</summary><p>{code(t.hint)}</p></details>}
                  </div>
                </li>))}
              </ul>
              <p className="dj-all" aria-live="polite">{allTicked ? '✓ All done. Press Next when you are ready.' : ''}</p>
            </>)}
            {cur.k === 'check' && <Quiz lesson={lesson} picked={p.quiz[lesson.id]} only={cur.qi} />}
            {cur.k === 'recap' && (<>
              {lesson.recap && <div className="prose ac-prose" dangerouslySetInnerHTML={{ __html: lesson.recap }} />}
              {tasks.length > 0 && !lesson.cards && <table className="dj-cheat"><tbody>{tasks.map((t, j) => <tr key={j}><td><button type="button" className="dj-cmd" onClick={() => put(t.cmd)}><code>{t.cmd}</code></button></td><td>{code(t.text)}</td></tr>)}</tbody></table>}
            </>)}
          </article>
        </div>
        <footer className="dj-foot">
          <button type="button" className="dj-btn" onClick={onBack} disabled={step === 0 && !prev}>‹ Back</button>
          <span className="cnav-count">{step + 1} of {steps.length} · {KICKER[cur.k].split(' · ')[0]}</span>
          <button type="button" className="dj-btn dj-next" onClick={onNext}>{last ? (next ? 'Next lesson ›' : 'Finish') : 'Next ›'}</button>
        </footer>
      </section>

      <div className="dj-gutter" role="separator" aria-orientation="vertical" aria-label="Resize the lesson" aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={left} tabIndex={0} title="Drag to resize" onPointerDown={drag} onKeyDown={splitKey} />

      <section className="dj-right" aria-label="Playground" ref={right}>
        {mounted ? (
          <Suspense fallback={<div className="dj-boot" role="status">Loading the playground…</div>}>
            {course.playground === 'app' ? <AppPlayground course={course.slug} onCommand={onCommand} apiRef={api} pane={pane} />
              : course.playground === 'linux' ? <LinuxPlayground lessonId={lesson.id} onCommand={onCommand} apiRef={api} />
              : <ExplorerPlayground course={course.slug} onCommand={onCommand} apiRef={api} />}
          </Suspense>
        ) : <div className="dj-boot" role="status">Loading the playground…</div>}
      </section>

      <nav className="dj-tabs" aria-label="Panes">
        {[['lesson', 'Lesson'], ['term', 'Terminal'], ['viz', 'Visual']].map(([id, label]) => <button key={id} type="button" className={pane === id ? 'on' : ''} aria-current={pane === id ? 'page' : undefined} onClick={() => setPane(id)}>{label}</button>)}
      </nav>

      <dialog ref={nav} className="dj-nav" aria-label="Lessons" onClick={e => { if (e.target === nav.current || e.target.closest('a')) nav.current.close(); }}>
        <CourseNav course={course} slug={slug} done={p.done} />
        <form method="dialog"><button type="submit" className="dj-btn">Close</button></form>
      </dialog>
    </div>
  );
}

// An animated scene (Linux course): linux-dojo's scene player, step by step with play, scrub and an optional "predict" question. Browser only.
function SceneCard({ card }) {
  const el = useRef(null);
  useEffect(() => {
    let scene, live = true;
    Promise.all([import('../../linux/engine.js'), import('../../linux/linux.css')]).then(([{ Scene }]) => { if (live && el.current) scene = Scene(el.current, card.scene); });
    return () => { live = false; scene?.stop(); };
  }, [card]);
  return (<>
    <div className="prose ac-prose" dangerouslySetInnerHTML={{ __html: card.html }} />
    <div className="lx dj-scene" ref={el}><p className="dj-boot" role="status">Loading the animation…</p></div>
  </>);
}
