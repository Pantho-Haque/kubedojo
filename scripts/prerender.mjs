// After `vite build` (client) and `vite build --ssr` (server bundle): render every public route to static HTML, and write the
// SEO and deployment files. Nothing here needs a server at run time.
//   dist/index.html, blog/index.html, blog/<slug>/index.html, privacy/index.html, app/index.html, 404.html
//   dist/sitemap.xml + feed.xml (only with VITE_SITE_URL), robots.txt, _headers, _deploy/{nginx.conf,vercel.json}
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const dist = join(root, 'dist');
const SITE_URL = (process.env.VITE_SITE_URL || '').replace(/\/$/, '');
const { render, routes, shells, metaFor, REDIRECTS } = await import(pathToFileURL(join(root, 'dist-ssr/entry-server.js')).href);
const template = readFileSync(join(dist, 'index.html'), 'utf8');
if (!template.includes('<!--app-head-->') || !template.includes('<!--app-html-->')) throw new Error('index.html lost its placeholders');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SITE_NAME = 'KubeDojo';

function head(m) {
  const url = SITE_URL ? SITE_URL + (m.path === '/' ? '/' : m.path) : '';
  const img = SITE_URL ? SITE_URL + '/og.png' : '/og.png';
  const t = [`<title>${esc(m.title)}</title>`, `<meta name="description" content="${esc(m.description)}" />`];
  if (url) t.push(`<link rel="canonical" href="${esc(url)}" />`);
  if (m.noindex) t.push('<meta name="robots" content="noindex" />');
  t.push(`<meta property="og:site_name" content="${SITE_NAME}" />`, `<meta property="og:type" content="${m.type === 'article' ? 'article' : 'website'}" />`, `<meta property="og:title" content="${esc(m.title)}" />`, `<meta property="og:description" content="${esc(m.description)}" />`, `<meta property="og:image" content="${esc(img)}" />`, `<meta property="og:image:width" content="1200" />`, `<meta property="og:image:height" content="630" />`);
  if (url) t.push(`<meta property="og:url" content="${esc(url)}" />`);
  if (m.published) t.push(`<meta property="article:published_time" content="${esc(m.published)}" />`);
  t.push('<meta name="twitter:card" content="summary_large_image" />', `<meta name="twitter:title" content="${esc(m.title)}" />`, `<meta name="twitter:description" content="${esc(m.description)}" />`, `<meta name="twitter:image" content="${esc(img)}" />`);
  if (SITE_URL) t.push(`<link rel="alternate" type="application/rss+xml" title="${SITE_NAME}" href="${SITE_URL}/feed.xml" />`);
  for (const j of m.jsonld || []) t.push(`<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`);
  return t.join('\n    ');
}
const write = (rel, text) => { const f = join(dist, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text); };
const page = (path, html) => template.replace('<!--app-head-->', head(metaFor(path))).replace('<div id="root"><!--app-html--></div>', html ? `<div id="root" data-prerendered>${html}</div>` : '<div id="root"></div>');

const list = routes();
for (const r of list) write(r === '/' ? 'index.html' : join(r.slice(1), 'index.html'), page(r, await render(r)));
for (const r of shells()) write(join(r.slice(1), 'index.html'), page(r, '')); // the playground and Simulate are client-only: empty shells with the right title
// served for every unknown URL, so the browser renders it fresh at that URL instead of hydrating (the trees differ per section: site, Academy, Go)
write('404.html', page('/__not-found__', await render('/__not-found__')).replace('<div id="root" data-prerendered>', '<div id="root" data-prerendered data-not-found>'));
console.log(`prerender: ${list.length} routes + ${shells().length} client-only shells + 404`);

// ---- SEO files
write('robots.txt', `User-agent: *\nAllow: /\n${SITE_URL ? `\nSitemap: ${SITE_URL}/sitemap.xml\n` : ''}`);
if (SITE_URL) {
  const posts = JSON.parse(readFileSync(join(root, 'src/blog/generated/index.json'), 'utf8'));
  const day = new Date().toISOString().slice(0, 10);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...list, ...shells()].map(r => `  <url><loc>${SITE_URL}${r === '/' ? '/' : r}</loc><lastmod>${(posts.find(p => '/blog/' + p.slug === r) || { date: day }).date}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${SITE_NAME}</title><link>${SITE_URL}/blog</link><description>${esc(metaFor('/blog').description)}</description>\n${posts.map(p => `<item><title>${esc(p.title)}</title><link>${SITE_URL}/blog/${p.slug}</link><guid>${SITE_URL}/blog/${p.slug}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join('\n')}\n</channel></rss>\n`);
}

// ---- security headers. The only network requests are Trackima analytics, so connect-src allows just that Worker; the one inline script (theme, applied before first paint) is allowed by hash.
const inline = /<script>([\s\S]*?)<\/script>/.exec(template); if (!inline) throw new Error('theme script not found in index.html');
const hash = 'sha256-' + createHash('sha256').update(inline[1]).digest('base64');
const CSP = `default-src 'self'; script-src 'self' '${hash}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.googleusercontent.com; font-src 'self'; connect-src 'self' https://trackima.pantho-haque-dev.workers.dev; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`;
// The AI courses' code exercises compile learner code in a hidden same-origin frame, /studio-eval.html, the one page whose
// policy allows eval (and nothing else: no network, no frames). The rest of the site keeps a CSP without 'unsafe-eval'.
const EVAL = '/studio-eval.html';
const EVAL_CSP = "default-src 'none'; script-src 'unsafe-eval'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";
const SEC = { 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()' };
write('_redirects', REDIRECTS.map(r => `${r} / 301\n${r}/ / 301`).join('\n') + '\n'); // old section homes: the home page lists every course now
write('_headers', `/*\n${Object.entries(SEC).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n\n${EVAL}\n  ! Content-Security-Policy\n  ! X-Frame-Options\n  Content-Security-Policy: ${EVAL_CSP}\n\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/*.html\n  Cache-Control: public, max-age=0, must-revalidate\n`);
write('_deploy/vercel.json', JSON.stringify({ cleanUrls: true, trailingSlash: false, redirects: REDIRECTS.map(source => ({ source, destination: '/', permanent: true })), headers: [{ source: '/((?!studio-eval\\.html$).*)', headers: Object.entries(SEC).map(([key, value]) => ({ key, value })) }, { source: EVAL, headers: [{ key: 'Content-Security-Policy', value: EVAL_CSP }, { key: 'X-Content-Type-Options', value: 'nosniff' }] }, { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }] }, null, 2) + '\n');
const sec = Object.entries(SEC).map(([k, v]) => `    add_header ${k} "${v.replace(/"/g, '\\"')}" always;`).join('\n');
write('_deploy/nginx.conf', `# Static hosting for KubeDojo. Every route is a prerendered file; unknown paths get the 404 page.\nserver {\n  listen 80;\n  server_name _;\n  root /usr/share/nginx/html;\n  index index.html;\n  gzip on; gzip_types text/css application/javascript application/json image/svg+xml;\n${sec}\n  location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; ${Object.entries(SEC).map(([k, v]) => `add_header ${k} "${v.replace(/"/g, '\\"')}" always;`).join(' ')} }\n  location = ${EVAL} { add_header Content-Security-Policy "${EVAL_CSP}" always; add_header X-Content-Type-Options "nosniff" always; }\n${REDIRECTS.map(r => `  location ~ ^${r}/?$ { return 301 /; }\n`).join('')}  location / { try_files $uri $uri/index.html =404; }\n  error_page 404 /404.html;\n}\n`);
console.log('prerender: wrote SEO + deployment files (CSP hash ' + hash.slice(0, 18) + '…)');

// ---- offline: dist/sw.js (src/sw/sw.js plus this build's file list). Pages are listed by their URL (blog/x/index.html → /blog/x),
// the deploy-only files are left out. The id changes whenever any listed file does, which makes browsers install the new worker.
const BASE = (process.env.VITE_BASE || '/').replace(/\/?$/, '/');
const files = []; (function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.push(p.slice(dist.length + 1).split('\\').join('/')); } })(dist);
const SKIP = /^(?:_deploy\/|_headers$|_redirects$|robots\.txt$|sitemap\.xml$|feed\.xml$|sw\.js$)|\.map$/;
const urlOf = f => BASE + (f === 'index.html' ? '' : f.endsWith('/index.html') ? f.slice(0, -'/index.html'.length) : f);
const kept = files.filter(f => !SKIP.test(f)).sort();
const all = kept.map(urlOf), sum = createHash('sha256'); let bytes = 0;
for (const f of kept) { const b = readFileSync(join(dist, f)); bytes += b.length; sum.update(f).update(b); }
// the shell every page needs: the home page and what it links (entry script, preloads, styles), the icons and the 404 page
const core = [BASE, BASE + '404.html', BASE + 'manifest.webmanifest', BASE + 'favicon.svg', ...[...template.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1])];
const build = { id: sum.digest('hex').slice(0, 12), core: [...new Set(core)], all, bytes };
write('sw.js', `self.__KD_BUILD__ = ${JSON.stringify(build)};\n` + readFileSync(join(root, 'src/sw/sw.js'), 'utf8'));
console.log(`prerender: sw.js for offline use (${all.length} files, ${(bytes / 1048576).toFixed(1)} MB, build ${build.id})`);
