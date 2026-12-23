import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePageMeta } from '../components/usePageMeta.js';
import NotFound from '../pages/NotFound.jsx';
import { courseBySlug } from './data.js';
import { tracks } from '../site/catalog.js';
import { academyMeta } from './meta.js';
import { useProgress } from './progress.js';
import StudioPanel from './studio/StudioPanel.jsx';

const GUIDES = ['kubernetes', 'docker', 'helm-2']; // the blog's guides cover kind, k3d, docker, kubectl and Helm 2

// The topic's optional playground and extras, beside the lessons. AI & ML courses have none: their simulators live in the lessons.
function Side({ c }) {
  const t = tracks.find(x => x.id === c.category);
  const play = c.simulate && c.engine !== 'dojo' ? `/academy/${c.slug}/simulate` : c.engine === 'go' ? t.playgrounds[0].href : null;
  const more = c.engine === 'go' ? [...t.playgrounds.slice(1), ...t.practice, ...t.reference] : GUIDES.includes(c.slug) ? t.reference : [];
  const helm = /^helm-[234]$/.test(c.slug); // the three Helm courses share one comparison
  return (
    <aside className="ac-side">
      <div className="ac-side-card">
        <p className="ac-label">Quiz yourself</p>
        <p>Twenty questions on the lessons you finished, or on the whole course, with a simulator beside each one.</p>
        <Link className="btn btn-sm" to={`/academy/quiz?course=${c.slug}`}>Take the {c.title} quiz</Link>
      </div>
      {play && (
        <div className="ac-side-card">
          <p className="ac-label">Playground · optional</p>
          <p>{c.engine === 'go' ? 'Write your own Go and watch the stack, heap and goroutines move.' : `Experiment with ${c.title} in a simulator you can safely break.`}</p>
          <Link className="btn btn-sm" to={play}>Open the playground</Link>
        </div>
      )}
      {helm && (
        <div className="ac-side-card">
          <p className="ac-label">Which Helm?</p>
          <p>Helm 2, 3 and 4 side by side: Tiller, apply method, waiting, renamed flags, plugins and support dates.</p>
          <Link className="btn btn-sm" to="/academy/helm-4/compare">Compare Helm 2 · 3 · 4</Link>
        </div>
      )}
      {more.length > 0 && (
        <div className="ac-side-card">
          <p className="ac-label">{c.engine === 'go' ? 'More practice' : 'Read more'}</p>
          <ul>{more.map(x => <li key={x.href}><Link to={x.href}>{x.title}</Link></li>)}</ul>
        </div>
      )}
    </aside>
  );
}

export default function Course() {
  const { course } = useParams(); const c = courseBySlug(course); const p = useProgress();
  usePageMeta(academyMeta('/academy/' + course));
  useEffect(() => { window.scrollTo(0, 0); }, [course]);
  if (!c) return <NotFound />;
  const done = c.lessons.filter(l => p.done[l.id]).length;
  const next = c.lessons.find(l => !p.done[l.id]) || c.lessons[0];
  return (
    <div className="wrap ac-course-page" data-cat={c.category}>
      <header className="ac-hero">
        <h1>{c.title}</h1>
        <p className="lede">{c.subtitle}. {c.description}</p>
        <div className="ac-progress-line"><span className="ac-bar" aria-hidden="true"><i style={{ width: `${(100 * done) / c.lessons.length}%` }} /></span><span>{done} of {c.lessons.length} lessons done</span></div>
        <p className="ac-actions">
          {done === c.lessons.length
            ? <Link className="btn btn-primary" to={`/academy/${c.slug}/certificate`}>🎓 Get your certificate</Link>
            : <Link className="btn btn-primary" to={`/academy/${c.slug}/${next.slug}`}>{done ? 'Continue' : 'Start'}: {next.title} →</Link>}
        </p>
      </header>
      <div className="ac-topic">
      <div>
      {c.engine === 'studio' && <StudioPanel course={c} />}
      <ol className="ac-stages">
        {c.stages.map((st, si) => {
          const ls = c.lessons.filter(l => l.stage === si), k = ls.filter(l => p.done[l.id]).length;
          return (
          <li key={st} className="ac-stage">
            <h2><span className="ac-label">Stage {String(si + 1).padStart(2, '0')}</span><span className="ac-stage-t">{st}</span><span className="ac-stage-n">{k ? `${k} of ${ls.length} done` : `${ls.length} lesson${ls.length === 1 ? '' : 's'}`}</span></h2>
            <ol className="ac-lessons">
              {ls.map(l => (
                <li key={l.slug} className={p.done[l.id] ? 'done' : ''}>
                  <Link to={`/academy/${c.slug}/${l.slug}`}>
                    <span className="ac-num" aria-hidden="true">{String(c.lessons.indexOf(l) + 1).padStart(2, '0')}</span>
                    <span className="ac-tick" aria-hidden="true">{p.done[l.id] ? '✓' : ''}</span>
                    <span className="ac-emoji" aria-hidden="true">{l.emoji}</span>
                    <span className="ac-ltitle">{l.title}{p.done[l.id] ? <span className="sr-only"> (done)</span> : null}</span>
                    <span className="ac-ltags">{l.practice ? <i>practice</i> : null}{l.quiz ? <i>{l.quiz} question{l.quiz === 1 ? '' : 's'}</i> : null}{l.tries || l.tasks ? <i>try it</i> : null}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </li>
          );
        })}
      </ol>
      </div>
      <Side c={c} />
      </div>
    </div>
  );
}
