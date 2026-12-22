// Tinkerlab home: every course (all in the Academy), playground and practice page, by category, in one place.
// The catalogue (site/catalog.js) reads the Academy's own index; each category keeps its own colour (--cat).
// The hero is a "bench" of four instruments, one per section, each a small looping moment of what that section does.
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NAME, tracks as T } from '../site/catalog.js';
import { metaFor } from '../site/meta.js';
import { usePageMeta } from '../components/usePageMeta.js';
import { useProgress } from '../academy/progress.js';
import { paths } from '../academy/data.js';
import TopBar from '../components/TopBar.jsx';
import Logo, { TinkerMark } from '../components/Logo.jsx';
import '../styles/hub.css';

const sum = f => T.reduce((n, t) => n + f(t), 0);
const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
const lessonsIn = t => t.courses.reduce((k, c) => k + c.lessons, 0);
const AI_ICON = 'M6.5 7L2 12l4.5 5 M17.5 7l4.5 5-4.5 5 M12 7.2l1.35 3.45 3.45 1.35-3.45 1.35L12 16.8l-1.35-3.45L7.2 12l3.45-1.35z';
const DATA_ICON = 'M4 6c0-1.66 3.58-3 8-3s8 1.34 8 3-3.58 3-8 3-8-1.34-8-3z M4 6v12c0 1.66 3.58 3 8 3s8-1.34 8-3V6 M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3';
const Glyph = ({ t, size = 30 }) => (t.id === 'devops' ? <Logo size={size} /> : t.id === 'go' ? <span className="tl-g" aria-hidden="true">g.</span>
  : <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={t.id === 'data' ? DATA_ICON : AI_ICON} /></svg>);

// The four instruments. Decorative (aria-hidden): each panel is one link to its section, labelled in words.
// The AI one is the sampling lesson's own example (ai-engineering/a.js): softmax of its logits at temperature 1.
const DEMO = {
  devops: (
    <pre className="b-term"><span className="b-cmd"><b>$</b> kubectl get pods</span>{'\n'}
      <span className="b-dim">NAME            READY  STATUS</span>{'\n'}
      web-7d9f-x2k    1/1    <span className="b-ok">Running</span>{'\n'}
      web-7d9f-p8q    <span className="b-swap"><span><span className="b-bad">0/1</span>    <span className="b-bad">CrashLoopBackOff</span></span><span>1/1    <span className="b-ok">Running</span></span></span>{'\n'}
      api-5c4b-m1z    1/1    <span className="b-ok">Running</span>
    </pre>
  ),
  go: (
    <div className="b-go">
      <pre className="b-code"><span>s := make([]int, 3, 4)</span><span className="b-step">s = append(s, 7)</span></pre>
      <div className="b-mem">
        <div className="b-frame"><span className="b-dim">stack · main</span><span>s <em>len <b className="b-flip"><i>3</i><i>4</i></b> cap 4</em></span></div>
        <span className="b-arrow" />
        <div className="b-heap"><span className="b-dim">heap</span><span className="b-cells"><i>0</i><i>0</i><i>0</i><i className="b-new">7</i></span></div>
      </div>
    </div>
  ),
  ai: (
    <div className="b-ai">
      <p><span className="b-dim">next token ·</span> The capital of France is <span className="b-tok">Paris</span><span className="b-caret" /></p>
      {[['Paris', 79], ['a', 11], ['located', 6], ['Lyon', 3]].map(([w, p], i) => (
        <span key={w} className="b-bar" style={{ '--p': p / 100, '--i': i }}><span>{w}</span><i /><span>.{String(p).padStart(2, '0')}</span></span>
      ))}
    </div>
  ),
  data: (
    <div className="b-data">
      <pre className="b-term"><span className="b-cmd"><b>=#</b> EXPLAIN SELECT * FROM orders WHERE id = 42;</span></pre>
      <pre><span className="b-swap"><span><span className="b-bad">Seq Scan</span> on orders  <span className="b-dim">(cost=0.00..1791.00 rows=1)</span>{'\n'}  Filter: (id = 42)</span><span><span className="b-ok">Index Scan</span> using orders_pkey on orders  <span className="b-dim">(cost=0.29..8.31 rows=1)</span>{'\n'}  Index Cond: (id = 42)</span></span></pre>
    </div>
  ),
};

function Bench() {
  return (
    <div className="tl-bench">{T.map(t => (
      <a key={t.id} href={`#${t.id}`} className="tl-panel" data-cat={t.id} aria-label={`The ${t.name} courses: ${t.tagline}`}>
        <span className="tl-panel-bar" aria-hidden="true"><i />{t.brand}<span>{t.name}</span><b>courses ↓</b></span>
        <span className="tl-panel-body" aria-hidden="true">{DEMO[t.id]}</span>
      </a>
    ))}</div>
  );
}

function JumpBack() {
  const [last, setLast] = useState([]); // read after hydrating: the prerendered HTML has no history
  useEffect(() => { try { const l = JSON.parse(localStorage.getItem('tinkerlab:last') || '{}'); setLast(T.filter(t => typeof l?.[t.id]?.href === 'string' && typeof l[t.id].title === 'string').map(t => ({ t, ...l[t.id] })).sort((a, b) => b.at - a.at)); } catch { /* storage blocked */ } }, []);
  if (!last.length) return null;
  return (
    <section className="wrap tl-back" aria-labelledby="tl-back">
      <h2 id="tl-back">Jump back in</h2>
      <ul>{last.map(x => (
        <li key={x.t.id}><Link to={x.href} data-cat={x.t.id}><span className="tl-back-k"><i />{x.t.brand}</span><b>{x.title.replace(/ [·|—-] [^·|—-]+$/, '')}</b><span className="tl-back-go">Continue →</span></Link></li>
      ))}</ul>
    </section>
  );
}

function Lab({ t, done }) {
  return (
    <div className="tl-lab" id={t.id} data-cat={t.id}>
      <div className="tl-lab-side">
        <p className="tl-lab-brand"><Glyph t={t} size={26} />{t.brand}</p>
        <h3>{t.name}</h3>
        <p>{t.tagline}</p>
        <p className="tl-lab-n">{n(t.courses.length, 'course')} · {lessonsIn(t)} lessons</p>
      </div>
      <ol className="tl-rows">{t.courses.map((c, i) => {
        const k = c.ids.filter(id => done[id]).length;
        return (
          <li key={c.href}>
            <Link to={c.href} className="tl-row">
              <span className="tl-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="tl-row-t"><b>{c.title}</b><span>{c.blurb}</span></span>
              <span className="tl-row-n">{k ? `${k} of ${c.lessons} done` : `${c.lessons} lessons`}<span className="tl-meter" style={{ '--p': k / c.lessons }} aria-hidden="true" /></span>
            </Link>
          </li>
        );
      })}</ol>
    </div>
  );
}

export default function Hub() {
  usePageMeta(metaFor('/'));
  const { done } = useProgress();
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]); // /#go from a breadcrumb
  return (
    <div className="tl">
      <a className="skip-link" href="#main">Skip to content</a>
      <TopBar />
      <main id="main" tabIndex={-1}>
        <section className="tl-hero">
          <div className="wrap tl-hero-in">
            <div className="tl-hero-copy">
              <p className="tl-read"><span>{T.length} labs</span><span>{sum(t => t.courses.length)} courses</span><span>{sum(lessonsIn)} lessons</span></p>
              <h1>Learn by tinkering with things you can&apos;t break.</h1>
              <p className="tl-lead">A simulated Kubernetes cluster you can wreck, Go programs you can watch run, and AI models you can open up. Every lesson comes with an animation, a simulator and a quick check.</p>
              <p className="tl-ctas"><a className="btn btn-primary" href="#courses">Browse all courses</a><Link className="btn" to="/academy/paths">Follow a path</Link><Link className="btn" to="/academy/quiz">Take a quiz</Link></p>
              <p className="tl-note">No install, no account. Everything runs in your browser.</p>
            </div>
            <Bench />
          </div>
        </section>

        <JumpBack />

        <section className="wrap tl-paths" aria-labelledby="tl-paths">
          <div className="tl-head"><h2 id="tl-paths">Learning paths</h2><p>Courses from different shelves, in the order that makes each one easier.</p></div>
          <ul>{paths.map(p => <li key={p.id}><Link to={`/academy/paths/${p.id}`}><span aria-hidden="true">{p.icon}</span><b>{p.title}</b><small>{p.courses.length} courses · {p.for}</small></Link></li>)}</ul>
          <p><Link to="/academy/paths">All paths →</Link> · <Link to="/academy/search">Search every lesson and command →</Link></p>
        </section>

        <section className="wrap tl-quiz" aria-labelledby="tl-quiz">
          <div><h2 id="tl-quiz">Quiz arena</h2><p>Twenty questions from any mix of courses, on what you finished or the full syllabus. Each question has a simulator beside it, so you can work out the answer by running commands.</p></div>
          <Link className="btn btn-primary" to="/academy/quiz">Start a quiz →</Link>
        </section>

        <section id="courses" className="wrap tl-sec">
          <div className="tl-head"><h2>Courses</h2><p>Pick a topic. Each one has step-by-step lessons, and an optional playground when you want to experiment.</p></div>
          {T.map(t => <Lab key={t.id} t={t} done={done} />)}
        </section>

      </main>
      <footer className="site-footer tl-foot">
        <div className="wrap">
          <p className="tl-block"><span><TinkerMark size={18} />{NAME.toLowerCase()}</span>{T.map(t => <span key={t.id} data-cat={t.id}><i />{t.brand}</span>)}<span>runs in your browser</span></p>
          <p className="foot-note">{NAME} brings {T.map(t => t.brand).join(', ').replace(/, ([^,]+)$/, ' and $1')} together. Nothing you do here leaves this device. <Link to="/privacy">Privacy</Link></p>
        </div>
      </footer>
    </div>
  );
}
