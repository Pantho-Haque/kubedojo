import { Link, Outlet } from 'react-router-dom';
import { SITE } from '../site/site.js';
import { posts } from '../blog/data.js';
import Logo from './Logo.jsx';
import TopBar from './TopBar.jsx';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Link to="/" className="brand" aria-label={`${SITE.name} home`}><Logo /><span>{SITE.name}</span></Link>
            <p className="foot-note">A simulator for learning kind, k3d, docker, kubectl and Helm 2. It runs in your browser and never touches your computer or a real cluster.</p>
          </div>
          <nav aria-label="Site"><h2>Site</h2><ul><li><Link to="/">All courses</Link></li><li><Link to="/blog">Guides</Link></li><li><Link to="/privacy">Privacy</Link></li></ul></nav>
          <nav aria-label="Guides"><h2>The guides</h2><ul>{posts.slice(0, 6).map(p => <li key={p.slug}><Link to={`/blog/${p.slug}`}>{p.title.replace(/:.*$/, '')}</Link></li>)}</ul></nav>
        </div>
        <p className="foot-fine">Everything on this site runs locally in your browser. No analytics, no cookies.</p>
      </div>
    </footer>
  );
}

export default function SiteLayout() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <TopBar />
      <main id="main" tabIndex={-1}><Outlet /></main>
      <Footer />
    </>
  );
}
