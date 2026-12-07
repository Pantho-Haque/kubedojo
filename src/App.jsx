import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { loadPlayground } from './playground/loader.js';
import { lazySync } from './lazySync.js';
import SiteLayout from './components/SiteLayout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { courseBySlug } from './academy/data.js';
import { trackOf } from './site/catalog.js';
import Hub from './pages/Hub.jsx';
import Blog from './pages/Blog.jsx';
import Post from './pages/Post.jsx';
import Privacy from './pages/Privacy.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';

// The playground (simulator + UI, ~160 KB gzipped) is its own chunk: the home page and the blog never download it.
const Playground = lazy(loadPlayground);
// The Academy is its own chunk too; see lazySync for why the prerenderer and the hydration load it before rendering.
const [Academy, loadAcademy] = lazySync(() => import('./academy/Academy.jsx'));
export { loadAcademy };
// gothik (Go playground, practice and reference, under /go) is its own chunk, loaded the same way.
const [Go, loadGo] = lazySync(() => import('./go/Go.tsx'));
export { loadGo };

// Old section homes: the home page lists every course now. The static hosts get the same list as 301s (scripts/prerender.mjs).
export const REDIRECTS = ['/kubernetes', '/academy', '/go', '/go/learn'];

// "Jump back in" on the home page: the last page you were on in each category, saved as you leave it (a new route, or the tab).
function remember(path) {
  const id = trackOf(path, courseBySlug); if (!id) return;
  try { const all = JSON.parse(localStorage.getItem('tinkerlab:last') || '{}'); all[id] = { href: path, title: document.title, at: Date.now() }; localStorage.setItem('tinkerlab:last', JSON.stringify(all)); } catch { /* storage blocked */ }
}
function useRememberPage() {
  const { pathname, search, hash } = useLocation(); const here = pathname + search + hash;
  useEffect(() => { // the cleanup runs before the next page sets its title, so it saves this page's
    const save = () => remember(here); addEventListener('pagehide', save);
    return () => { removeEventListener('pagehide', save); save(); };
  }, [here]);
}

export default function App() {
  useRememberPage();
  return (
    <Routes>
      {REDIRECTS.map(r => <Route key={r} path={r} element={<Navigate to="/" replace />} />)}
      <Route path="/app" element={<ErrorBoundary><Suspense fallback={<div className="boot" role="status">Loading the playground…</div>}><Playground /></Suspense></ErrorBoundary>} />
      <Route path="/go/*" element={<ErrorBoundary><Suspense fallback={<div className="boot" role="status">Loading gothik…</div>}><Go /></Suspense></ErrorBoundary>} />
      <Route path="/academy/*" element={<ErrorBoundary><Suspense fallback={<div className="boot" role="status">Loading the Academy…</div>}><Academy /></Suspense></ErrorBoundary>} />
      <Route index element={<div className="site"><Hub /></div>} />
      <Route element={<div className="site"><SiteLayout /></div>}>
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:slug" element={<Post />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
