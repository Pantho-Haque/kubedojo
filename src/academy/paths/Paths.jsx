// Learning paths: ordered courses across categories (content/academy/paths.json), with your progress through each,
// the next lesson to open, and a quiz on the whole path. /academy/paths lists them; /academy/paths/<id> is one path.
import { Link, useParams } from 'react-router-dom';
import NotFound from '../../pages/NotFound.jsx';
import { categoryOf, courseBySlug, paths } from '../data.js';
import { useProgress } from '../progress.js';
import './paths.css';

// per course: lessons done, total, and the first lesson not done yet
function walk(p, done) {
  const steps = p.courses.map(courseBySlug).filter(Boolean).map(c => {
    const n = c.lessons.filter(l => done[l.id]).length;
    return { c, n, total: c.lessons.length, next: c.lessons.find(l => !done[l.id]) || null };
  });
  const n = steps.reduce((s, x) => s + x.n, 0), total = steps.reduce((s, x) => s + x.total, 0);
  const at = steps.find(x => x.next); // the course you are on: the first one not finished
  return { steps, n, total, at };
}
const pct = (n, t) => (t ? Math.round((100 * n) / t) : 0);

export default function Paths() {
  const { path } = useParams();
  const { done } = useProgress();
  if (path) { const p = paths.find(x => x.id === path); return p ? <PathPage p={p} done={done} /> : <NotFound />; }
  return (
    <div className="wrap lp-page">
      <header className="ac-hero lp-hero">
        <h1>Learning paths</h1>
        <p className="lede">Not sure where to start? A path puts courses from different shelves in the order that makes each one easier. Your progress in each course counts here too.</p>
      </header>
      <ol className="lp-list">
        {paths.map(p => {
          const w = walk(p, done);
          return (
            <li key={p.id}>
              <Link className="lp-card" to={`/academy/paths/${p.id}`}>
                <span className="lp-icon" aria-hidden="true">{p.icon}</span>
                <span className="lp-body">
                  <span className="lp-t">{p.title}</span>
                  <span className="lp-for">{p.for}</span>
                  <span className="lp-blurb">{p.blurb}</span>
                  <span className="lp-chips">{w.steps.map((s, i) => <span key={s.c.slug} className="lp-chip" data-cat={s.c.category} data-done={s.n === s.total || undefined}>{i + 1}. {s.c.title}</span>)}</span>
                  <span className="ac-progress-line"><span className="ac-bar" aria-hidden="true"><i style={{ width: `${pct(w.n, w.total)}%` }} /></span><span>{w.n ? `${pct(w.n, w.total)}% · ${w.n} of ${w.total} lessons` : `${w.steps.length} courses · ${w.total} lessons`}</span></span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function PathPage({ p, done }) {
  const w = walk(p, done), finished = !w.at;
  return (
    <div className="wrap lp-page">
      <header className="ac-hero lp-hero">
        <p className="ac-label"><Link to="/academy/paths">Learning paths</Link></p>
        <h1><span aria-hidden="true">{p.icon} </span>{p.title}</h1>
        <p className="lede">{p.blurb} <span className="lp-for-inline">{p.for}</span></p>
        <div className="ac-progress-line"><span className="ac-bar" aria-hidden="true"><i style={{ width: `${pct(w.n, w.total)}%` }} /></span><span>{w.n} of {w.total} lessons done · {w.steps.filter(s => s.n === s.total).length} of {w.steps.length} courses finished</span></div>
        <p className="ac-actions">
          {finished
            ? <><span className="lp-finished">Path finished. Well done.</span><Link className="btn btn-primary" to={`/academy/paths/${p.id}/certificate`}>🎓 Get your certificate</Link></>
            : <Link className="btn btn-primary" to={`/academy/${w.at.c.slug}/${w.at.next.slug}`}>{w.n ? 'Continue' : 'Start'}: {w.at.next.title} →</Link>}
          <Link className="btn" to={`/academy/quiz?course=${p.courses.join(',')}`}>Quiz on this path</Link>
        </p>
      </header>
      <ol className="lp-steps">
        {w.steps.map((s, i) => {
          const state = s.n === s.total ? 'done' : s === w.at ? 'now' : s.n ? 'started' : 'todo';
          return (
            <li key={s.c.slug} className="lp-step" data-state={state} data-cat={s.c.category}>
              <span className="lp-dot" aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
              <div className="lp-step-body">
                <p className="ac-label">{categoryOf(s.c)?.title}{state === 'now' ? ' · you are here' : state === 'done' ? ' · finished' : ''}</p>
                <h2><Link to={`/academy/${s.c.slug}`}>{s.c.title}</Link></h2>
                <p className="lp-sub">{s.c.subtitle}</p>
                <div className="ac-progress-line"><span className="ac-bar" aria-hidden="true"><i style={{ width: `${pct(s.n, s.total)}%` }} /></span><span>{s.n} of {s.total} lessons</span></div>
                {s.next && state !== 'todo' && <p className="lp-next">Next: <Link to={`/academy/${s.c.slug}/${s.next.slug}`}>{s.next.title}</Link></p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
