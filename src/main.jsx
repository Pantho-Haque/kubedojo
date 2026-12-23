import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App, { loadAcademy, loadGo } from './App.jsx';
import { loadPost } from './blog/data.js';
import { init } from '@pantho075/trackima';
import { startSync } from './account/sync.js';
import { registerOffline } from './site/offline.js';
import './styles/base.css';
import './styles/home.css';
import './styles/blog.css';
import './styles/profile.css';

// Production builds are prerendered to static HTML per route and hydrated here. The single-file build (VITE_ROUTER=hash) is
// rendered from scratch with hash routing so it works from file://.
const hash = import.meta.env.VITE_ROUTER === 'hash';
// The single-file build runs from file://, which Trackima would reject, so only the hosted site is tracked.
if (!hash && import.meta.env.PROD) init({ site: 'PLRFw73zYHar', host: 'https://trackima.pantho-haque-dev.workers.dev' });
const Router = hash ? HashRouter : BrowserRouter;
const root = document.getElementById('root');
const tree = <StrictMode><Router><App /></Router></StrictMode>;

async function start() {
  const path = location.pathname.replace(/\/+$/, '');
  if (!hash && root.hasAttribute('data-prerendered') && !root.hasAttribute('data-not-found') && !path.startsWith('/app')) { // 404.html: markup is for another URL, so render, not hydrate
    const m = /^\/blog\/([\w-]+)$/.exec(path); if (m) await loadPost(m[1]); // the post must be in memory before hydrating, or the markup would not match
    const a = /^\/academy(?:\/([\w-]+))?/.exec(path); if (a) { const A = await loadAcademy(); await A.preloadRoute(path); if (a[1]) await (await import('./academy/data.js')).loadCourse(a[1]); } // same for an Academy page: its chunk and its course
    if (/^\/go(\/|$)/.test(path)) await loadGo(); // gothik's chunk too
    hydrateRoot(root, tree);
  } else createRoot(root).render(tree);
  if (!hash) startSync(); // signed-in people: one sync now, then only when something changed (src/account/sync.js)
}
start();
registerOffline(); // the offline worker: pages you open keep working without a connection (src/sw/sw.js)
