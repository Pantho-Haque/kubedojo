// The one header on every page: the Tinkerlab mark (home), a breadcrumb of where you are, the theme, and your profile. No section links:
// you go down from the home page (course → topic → lesson, or its optional playground) and back up with the breadcrumb.
import { Link, useLocation } from 'react-router-dom';
import { categories, courseBySlug } from '../academy/data.js';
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

export default function TopBar() {
  const { pathname } = useLocation();
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Link to="/" className="brand" aria-label={`${NAME} home`}><TinkerMark size={24} /><span>{NAME}</span></Link>
        <Crumbs path={pathname} />
        <ThemeToggle />
        <AccountButton />
      </div>
    </header>
  );
}
