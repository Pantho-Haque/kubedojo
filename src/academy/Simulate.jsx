import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { usePageMeta } from '../components/usePageMeta.js';
import NotFound from '../pages/NotFound.jsx';
import { courseBySlug, lessonHref } from './data.js';
import { academyMeta } from './meta.js';
import { simKey, useProgress } from './progress.js';

// Kubernetes: the Academy's own cluster lab (tutorial, playground, manifests), in its own shadow root.
function K8sSimulate() {
  const host = useRef(null); const api = useRef(null); const [restored, setRestored] = useState(null);
  useEffect(() => {
    let alive = true;
    import('./engine/k8slab.js').then(({ mountK8sLab }) => {
      if (!alive) return;
      api.current = mountK8sLab(host.current, { storageKey: simKey('kubernetes') + '.lab' });
      if (api.current.restored) setRestored(api.current.savedAt);
    });
    return () => { alive = false; api.current?.stop(); api.current = null; };
  }, []);
  return (
    <div className="ac-product ac-k8s">
      <div className="ac-k8s-bar">
        <b>Kubernetes Simulate</b>
        <span role="status">{restored ? `Restored your session from ${new Date(restored).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}.` : 'Its own cluster: separate from the lessons and from the playground.'}</span>
        <button type="button" onClick={() => { api.current?.reset(); setRestored(null); }}>↺ Start over</button>
        <Link to="/app?from=/academy/kubernetes/simulate" title="kind, k3d, docker, kubectl and Helm 2 in a free-play terminal">Free cluster playground →</Link>
      </div>
      <div className="ac-k8s-lab" ref={host} />
    </div>
  );
}

export default function Simulate() {
  const { course: slug } = useParams(); const course = courseBySlug(slug); const p = useProgress();
  usePageMeta(academyMeta(`/academy/${slug}/simulate`));
  if (!course) return <NotFound />;
  if (course.engine === 'dojo') {
    const next = course.lessons.find(l => !p.done[l.id]) || course.lessons[0];
    return <Navigate to={lessonHref(course.slug, next.slug) + '#s1'} replace />;
  }
  return course.simulate === 'k8s' ? <K8sSimulate /> : <NotFound />;
}
