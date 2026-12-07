import { Link, Outlet } from 'react-router-dom';
import { posts } from '../blog/data.js';
import { TinkerMark } from './Logo.jsx';
import { NAME } from '../site/catalog.js';
import TopBar from './TopBar.jsx';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Link to="/" className="brand" aria-label={`${NAME} home`}><TinkerMark size={24} /><span>{NAME}</span></Link>
            <p className="foot-note">Courses with simulators for Kubernetes, Go and AI. Everything runs in your browser and never touches your computer or a real cluster.</p>
          </div>
          <nav aria-label="Site"><h2>Site</h2><ul><li><Link to="/">All courses</Link></li><li><Link to="/blog">Guides</Link></li><li><Link to="/profile">Your profile</Link></li><li><Link to="/privacy">Privacy</Link></li></ul></nav>
          <nav aria-label="Kubernetes guides"><h2>Kubernetes guides</h2><ul>{posts.slice(0, 6).map(p => <li key={p.slug}><Link to={`/blog/${p.slug}`}>{p.title.replace(/:.*$/, '')}</Link></li>)}</ul></nav>
        </div>
        <p className="foot-fine">The courses and playgrounds run in your browser. Signing in is optional; it keeps your progress in your account.</p>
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
