// The one header on every page: the Tinkerlab mark (home), a breadcrumb of where you are, the theme, and your profile. No section links:
// you go down from the home page (course → topic → lesson, or its optional playground) and back up with the breadcrumb.
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { categories, courseBySlug, paths } from '../academy/data.js';
import { posts } from '../blog/data.js';
import { NAME } from '../site/catalog.js';
import { TinkerMark } from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import AccountButton from '../account/AccountButton.jsx';

const TOOLS = { simulate: 'Playground', glossary: 'Glossary', review: 'Review', cheatsheet: 'Cheat sheet', certificate: 'Certificate', project: 'Project' };
const GO = { playground: 'Playground', articles: 'Articles', reading: 'Reading shelf', glossary: 'Glossary', gotchas: 'Gotchas', interview: 'Interview questions', puzzle: 'Daily puzzle', internals: 'Internals labs', compare: 'Compare programs', certificate: 'Certificate', about: 'About', embed: 'Embed' };
const cat = id => [categories.find(c => c.id === id)?.title || id, `/#${id}`];

// [label, href][] for a path. The last entry is the page you are on.
export function crumbsFor(path) {
  const [a, b, c] = path.split('/').filter(Boolean);
  if (a === 'academy') {
    if (b === 'quiz') return [['Quiz arena']];
    if (b === 'search') return [['Search']];
    if (b === 'paths') return c ? [['Learning paths', '/academy/paths'], [paths.find(p => p.id === c)?.title || c]] : [['Learning paths']];
    const co = courseBySlug(b); if (!co) return [];
    if (!c) return [cat(co.category), [co.title]];
    return [cat(co.category), [co.title, `/academy/${co.slug}`], [TOOLS[c] || co.lessons.find(l => l.slug === c)?.title || c]];
  }
  if (a === 'go') return [cat('go'), ...(GO[b] ? [[GO[b], `/go/${b}`]] : [])];
  if (a === 'app') return [cat('devops'), ['Cluster playground']];
  if (a === 'blog') return [cat('devops'), ['Guides', '/blog'], ...(b ? [[posts.find(p => p.slug === b)?.title.replace(/:.*$/, '') || b]] : [])];
  if (a === 'privacy') return [['Privacy']];
  if (a === 'profile') return [['Your profile']];
  return [];
}

export function Crumbs({ path }) {
  const list = crumbsFor(path); if (!list.length) return null;
  return (
    <nav className="top-crumbs" aria-label="Breadcrumb"><ol>{list.map(([t, to], i) => (
      <li key={i}>{i < list.length - 1 ? <Link to={to}>{t}</Link> : <span aria-current="page">{t}</span>}</li>
    ))}</ol></nav>
  );
}

// "/" opens search from anywhere, unless you are typing: inputs, editors and terminals (also inside a studio's shadow root) keep it.
const typing = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || !!el.closest?.('.xterm, .cm-editor, [contenteditable], [role="textbox"]'));
function SearchButton() {
  const navigate = useNavigate(); const { pathname } = useLocation();
  useEffect(() => {
    const on = e => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || typing(e.composedPath?.()[0] || e.target)) return;
      e.preventDefault(); navigate('/academy/search');
    };
    addEventListener('keydown', on); return () => removeEventListener('keydown', on);
  }, [navigate]);
  if (pathname === '/academy/search') return null;
  return (
    <Link to="/academy/search" className="top-search" aria-label="Search (press /)" title="Search (press /)">
      <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      <span>Search</span><kbd>/</kbd>
    </Link>
  );
}

export default function TopBar() {
  const { pathname } = useLocation();
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Link to="/" className="brand" aria-label={`${NAME} home`}><TinkerMark size={24} /><span>{NAME}</span></Link>
        <Crumbs path={pathname} />
        <SearchButton />
        <ThemeToggle />
        <AccountButton />
      </div>
    </header>
  );
}
