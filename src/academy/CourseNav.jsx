// The lesson sidebar (markdown and AI lessons): the course's lessons by stage, with progress. The stage you are in is open and
// the others fold to one line; the current lesson is scrolled into view inside the sidebar (a 22-lesson course is taller than
// the window), without moving the page.
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { lessonHref } from './data.js';

export default function CourseNav({ course, slug, done, unit = 'Stage', children }) {
  const ref = useRef(null);
  const cur = course.lessons.find(l => l.slug === slug);
  const total = course.lessons.filter(l => done[l.id]).length;
  useEffect(() => {
    const box = ref.current?.closest('.post-side'), el = ref.current?.querySelector('[aria-current]');
    if (box && el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 3;
  }, [slug]);
  return (
    <nav ref={ref} className="cnav" aria-label={`The ${course.title} course`}>
      <div className="cnav-head">
        <Link to={`/academy/${course.slug}`} className="cnav-title">{course.title}</Link>
        <span className="cnav-count">{total} / {course.lessons.length} done</span>
        <span className="cnav-bar" aria-hidden="true"><i style={{ width: `${(100 * total) / course.lessons.length}%` }} /></span>
      </div>
      {course.stages.map((st, si) => {
        const ls = course.lessons.filter(l => l.stage === si), k = ls.filter(l => done[l.id]).length;
        return (
          <details key={st} className="cnav-stage" open={si === cur?.stage}>
            <summary><span className="cnav-st"><span className="cnav-unit">{unit} {si + 1}</span>{st}</span><span className="cnav-k">{k}/{ls.length}</span></summary>
            <ol>{ls.map(l => (
              <li key={l.slug}>
                <Link to={lessonHref(course.slug, l.slug)} className={done[l.id] ? 'done' : undefined} aria-current={l.slug === slug ? 'page' : undefined}>
                  <span className="cnav-dot" aria-hidden="true" />{l.title}{done[l.id] ? <span className="sr-only"> (done)</span> : null}
                </Link>
              </li>
            ))}</ol>
          </details>
        );
      })}
      {children && <div className="cnav-foot">{children}</div>}
    </nav>
  );
}
