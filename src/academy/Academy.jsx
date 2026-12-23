// The Academy: every Tinkerlab course (Kubernetes & DevOps, Go, AI & ML) in one place, step by step. Its own layout and accent;
// the playgrounds stay separate.
import { Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { lazySync } from '../lazySync.js';
import TopBar from '../components/TopBar.jsx';
import { Footer } from '../components/SiteLayout.jsx';
import NotFound from '../pages/NotFound.jsx';
import Course from './Course.jsx';
import { courseBySlug } from './data.js';
// The shelf and course pages are light; lessons, Simulate, and progress are their own chunks.
const [Lesson, loadLesson] = lazySync(() => import('./Lesson.jsx'));
const [Simulate, loadSimulate] = lazySync(() => import('./Simulate.jsx'));
const [StudioTools, loadStudioTools] = lazySync(() => import('./studio/StudioTools.jsx'));
const [QuizArena, loadQuiz] = lazySync(() => import('./quiz/QuizArena.jsx'));
const [Paths, loadPaths] = lazySync(() => import('./paths/Paths.jsx'));
const [Search, loadSearch] = lazySync(() => import('./search/Search.jsx'));
const [Certificate, loadCert] = lazySync(() => import('./cert/Certificate.jsx'));
// Before rendering a path for real (prerender, hydration), load the chunk it needs, so nothing suspends.
export function preloadRoute(path) {
  const m = /^\/academy(?:\/([\w-]+))?(?:\/([\w-]+))?\/?$/.exec(path) || [];
  return m[1] === 'progress' ? Promise.resolve() : m[1] === 'quiz' && !m[2] ? loadQuiz() : m[1] === 'paths' ? loadPaths() : m[1] === 'search' && !m[2] ? loadSearch() : m[2] === 'simulate' ? loadSimulate() : m[2] === 'certificate' ? loadCert() : STUDIO_TOOLS.includes(m[2]) ? loadStudioTools() : m[2] ? loadLesson() : Promise.resolve();
}
export const preloadAll = () => Promise.all([loadLesson(), loadSimulate(), loadStudioTools(), loadQuiz(), loadPaths(), loadSearch(), loadCert()]);
// the studio courses' own pages, next to their lessons (/academy/<course>/<tool>)
export const STUDIO_TOOLS = ['glossary', 'review', 'cheatsheet', 'project']; // every course's certificate is its own page (cert/Certificate.jsx)
import './academy.css'; // the simulators' own styles (product.css) load with the simulator chunks

function AcademyLayout() {
  // Simulate, dojo lessons and Go lessons (the Go workbench) fill the window, like the playground
  const [, c, rest] = /^\/academy\/([\w-]+)\/([\w-]+)/.exec(useLocation().pathname) || [];
  const full = rest === 'simulate' || (['go', 'dojo'].includes(courseBySlug(c)?.engine) && !STUDIO_TOOLS.includes(rest) && rest !== 'certificate');
  return (
    <div className={'site academy' + (full ? ' ac-full' : '')}>
      <a className="skip-link" href="#main">Skip to content</a>
      <TopBar />
      <main id="main" tabIndex={-1}><Suspense fallback={<div className="wrap boot" role="status">Loading…</div>}><Outlet /></Suspense></main>
      {!full && <Footer />}
    </div>
  );
}

export default function Academy() {
  return (
    <Routes>
      <Route element={<AcademyLayout />}>
        <Route path="progress" element={<Navigate to="/profile" replace />} /> {/* moved: your progress is on the profile page */}
        <Route path="quiz" element={<QuizArena />} />
        <Route path="paths" element={<Paths />} />
        <Route path="paths/:path" element={<Paths />} />
        <Route path="paths/:path/certificate" element={<Certificate />} />
        <Route path="search" element={<Search />} />
        <Route path=":course" element={<Course />} />
        <Route path=":course/simulate" element={<Simulate />} />
        <Route path=":course/certificate" element={<Certificate />} />
        {STUDIO_TOOLS.map(t => <Route key={t} path={`:course/${t}`} element={<StudioTools tool={t} />} />)}
        <Route path=":course/:lesson" element={<Lesson />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
