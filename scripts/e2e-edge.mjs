// Edge-case end-to-end suite for the whole production build, in headless Chrome. Each phase looks for one class of bug:
//   crawl    every prerendered route at desktop and phone width: errors, crash screen, broken links and images, overflow, "undefined" text
//   urls     odd URLs: unknown slugs, bad hashes, odd encodings, case, trailing slashes, very long paths
//   storage  every localStorage key the app writes, refilled with garbage and wrong JSON shapes; storage that throws; storage that is full
//   input    hostile text in every text field and terminal (shadow roots too): very long, unicode, HTML/script injection, regex characters
//   nav      fast Next/Back, history back and forward, resizing mid-lesson, reloads
//   api      the account API failing: 500, invalid JSON, wrong shapes, network error, a request that never answers
//   usage: npm run build && node scripts/e2e-edge.mjs [phase…]      writes e2e-edge-report.json; exits 1 if anything failed
import { spawn } from 'node:child_process';
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const PORT = 4185; const base = `http://localhost:${PORT}`;
const want = process.argv.slice(2); const on = p => !want.length || want.includes(p);
const server = spawn('node', [join(root, 'scripts/serve.mjs'), String(PORT)], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await launch(); const t0 = Date.now(); const findings = []; let checks = 0;
const fail = (phase, where, what, detail = '') => { findings.push({ phase, where, what, detail: String(detail).slice(0, 300) }); console.log(`FAIL [${phase}] ${where}: ${what}${detail ? '  ' + String(detail).slice(0, 200) : ''}`); };
const ok = () => { checks++; };
const NOISE = /favicon|ERR_ABORTED|net::ERR_FAILED .*\/api\/|Failed to load resource: the server responded with a status of 404.*\/api\/|request failed: .*Fetch/; // the static server has no /api: an answered 404 there is expected
const errs = p => p.errors.filter(e => !NOISE.test(e));

// every route the prerenderer wrote (dist/**/index.html)
const routes = []; (function walk(d, rel) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== 'assets' && f !== '_deploy') walk(p, rel + '/' + f); } else if (f === 'index.html') routes.push(rel || '/'); } })(join(root, 'dist'), '');
routes.sort();

// in-page helpers: walk the light DOM and every open shadow root
const DEEP = `const deep = (sel) => { const out = []; const visit = r => { out.push(...r.querySelectorAll(sel)); for (const e of r.querySelectorAll('*')) if (e.shadowRoot) visit(e.shadowRoot); }; visit(document); return out; };
  const visible = e => e.checkVisibility ? e.checkVisibility() : !!e.getClientRects().length;`;
const PROBE = `(() => { ${DEEP}
  const texts = []; const visitText = r => { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && !n.parentElement.closest('pre,code,script,style,textarea,.kt,.term-o,.cm-editor,[data-raw]') ? 1 : 2 }); let n; while ((n = w.nextNode())) texts.push(n.data); for (const e of r.querySelectorAll('*')) if (e.shadowRoot) visitText(e.shadowRoot); };
  visitText(document.body);
  const bad = texts.flatMap(t => { const v = t.trim(); return /\\[object Object\\]/.test(v) ? [v.slice(0, 40)] : v.length <= 30 && /(^|\\s)(NaN|undefined)(\\s|%|$)/.test(v) ? [v] : (v.match(/\\[\\[[a-z][^\\]]{0,40}\\]\\]/gi) || []); }).slice(0, 5);
  const links = deep('a[href]').map(a => a.getAttribute('href')).filter(h => h.startsWith('/') && !h.startsWith('//') && !/^\\/(auth|api)\\//.test(h)); // /auth and /api are the worker's, not pages
  const anchors = deep('a[href^="#"]').map(a => a.getAttribute('href')).filter(h => h.length > 1 && !/^#c\\d+$|^#\\/|^#[\\w-]*=/.test(h));
  const missingAnchors = anchors.filter(h => { try { return !deep(h.replace(/([^\\w#-])/g, '\\\\$1')).length && !document.getElementById(decodeURIComponent(h.slice(1))); } catch { return false; } });
  const imgs = deep('img'); const brokenImg = imgs.filter(i => i.complete && i.naturalWidth === 0 && visible(i)).map(i => i.getAttribute('src')).slice(0, 3);
  const noAlt = imgs.filter(i => !i.hasAttribute('alt')).map(i => i.getAttribute('src')).slice(0, 3);
  const h1 = deep('h1').filter(visible).length; const de = document.documentElement;
  const unnamed = deep('button,a[href],input:not([type=hidden]),select,textarea').filter(e => visible(e) && !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.title || (e.labels && e.labels.length) || e.textContent.trim() || e.getAttribute('placeholder') || e.querySelector('img[alt],svg[aria-label],title'))).map(e => e.tagName + '.' + String(e.className).slice(0, 30)).slice(0, 3);
  return { path: location.pathname.replace(/\\/$/, '') || '/', rendered: !deep('.crash').length && document.getElementById('root').children.length > 0 && document.body.innerText.trim().length > 30, title: document.title, h1, crash: !!deep('.crash').length, notfound: /That page is not here|That page doesn.t exist|No such article/.test(document.body.innerText), hx: de.scrollWidth > innerWidth + 1, wide: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed' && !e.closest('[style*=overflow],pre,.kt,table') ; }).slice(0, 2).map(e => e.tagName + '.' + String(e.className).slice(0, 40)), bad, links: [...new Set(links)], missingAnchors: missingAnchors.slice(0, 3), brokenImg, noAlt, unnamed, desc: document.querySelector('meta[name=description]')?.content || '', inputs: deep('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]),textarea,[contenteditable=true]').filter(visible).length };
})()`;

async function pool(items, n, opts, fn) { const pages = await Promise.all(Array.from({ length: n }, () => b.newPage(opts))); let i = 0; await Promise.all(pages.map(async p => { while (i < items.length) { const it = items[i++]; try { await fn(p, it); } catch (e) { fail('harness', String(it), 'probe threw', e.message); } } })); await Promise.all(pages.map(p => p.close())); }

/* ---------------- crawl ---------------- */
const inputRoutes = new Map(); // route -> number of text inputs (the input phase types into these)
if (on('crawl')) {
  const allLinks = new Set(); const seenTitles = new Map();
  for (const sz of [{ width: 1280, height: 860, tag: 'desktop' }, { width: 390, height: 844, mobile: true, tag: 'phone' }]) {
    await pool(routes, 4, sz, async (p, r) => {
      await p.goto(base + r, { wait: 900 }); const s = await p.eval(PROBE); ok();
      const e = errs(p); if (e.length) fail('crawl', `${sz.tag} ${r}`, 'console errors', e.slice(0, 2).join(' | '));
      if (s.crash) fail('crawl', `${sz.tag} ${r}`, 'crash screen shown');
      if (s.notfound) fail('crawl', `${sz.tag} ${r}`, 'prerendered route shows the 404 page');
      if (s.hx) fail('crawl', `${sz.tag} ${r}`, 'horizontal page overflow', s.wide.join(', '));
      const moved = s.path !== (r.replace(/\/$/, '') || '/');
      if (sz.tag === 'desktop' && moved) s.links.forEach(l => allLinks.add(l));
      if (sz.tag === 'desktop' && !moved) {
        if (!s.h1) fail('crawl', r, 'no visible h1');
        if (!s.title || /undefined|NaN|null/.test(s.title)) fail('crawl', r, 'bad <title>', s.title);
        if (!s.desc) fail('crawl', r, 'no meta description');
        if (s.bad.length) fail('crawl', r, 'raw template/undefined text on the page', s.bad.join(' · '));
        if (s.missingAnchors.length) fail('crawl', r, 'in-page links to missing ids', s.missingAnchors.join(' '));
        if (s.brokenImg.length) fail('crawl', r, 'broken images', s.brokenImg.join(' '));
        if (s.noAlt.length) fail('crawl', r, 'images without alt', s.noAlt.join(' '));
        if (s.unnamed.length) fail('crawl', r, 'controls without an accessible name', s.unnamed.join(' '));
        s.links.forEach(l => allLinks.add(l)); if (s.inputs) inputRoutes.set(r, s.inputs);
        if (s.title) { const k = s.title; if (seenTitles.has(k) && !r.startsWith(seenTitles.get(k) + '/full')) fail('crawl', r, 'same <title> as ' + seenTitles.get(k), k); else seenTitles.set(k, r); }
      }
    });
  }
  // every internal link answers 200 (following the 301s the hosts send)
  for (const l of allLinks) { const u = l.split('#')[0]; if (!u) continue; const res = await fetch(base + u, { redirect: 'follow' }); ok(); if (res.status !== 200) fail('crawl', 'link ' + l, 'internal link is broken', 'status ' + res.status); }
  console.log(`crawl: ${routes.length} routes × 2 sizes, ${allLinks.size} internal links`);
}

/* ---------------- odd URLs ---------------- */
if (on('urls')) {
  const studio = routes.find(r => r.startsWith('/academy/n8n-automation/') && r.split('/').length === 4) || '/academy/n8n-automation/webhooks';
  const NOT_FOUND = ['/nope', '/academy/nope', '/academy/kubernetes/nope', '/academy/n8n-automation/nope', '/academy/n8n-automation/nope/deeper', '/academy/linux/nope', '/go/learn/nope', '/go/reading/nope', '/go/reading/nope/full', '/go/articles/nope', '/go/gotchas/nope', '/go/interview/nope', '/go/certificate/nope', '/blog/nope', '/blog/%E2%9C%93', '/academy/%3Cscript%3E', '/' + 'x'.repeat(3000), '/academy/kubernetes/%2e%2e%2f%2e%2e%2fetc'];
  const OK = ['/academy/kubernetes/', '/blog/', '/go/playground/', '/academy/n8n-automation?x=1', '/academy/n8n-automation#top', studio + '#c9999', studio + '#c-3', studio + '#cabc', studio + '#c1.5', studio + '?utm_source=x#c2', '/app?x=%00', '/app#garbage', '/go/playground?code=%E2%9C%93'];
  const p = await b.newPage({ width: 1280, height: 860 });
  for (const u of NOT_FOUND) { await p.goto(base + u, { wait: 900 }); const s = await p.eval(PROBE).catch(e => ({ err: e.message })); ok();
    if (s.err) { fail('urls', u, 'page did not run', s.err); continue; }
    const e = errs(p).filter(x => !/status of 404/.test(x)); if (e.length) fail('urls', u, 'errors on a not-found URL', e.slice(0, 2).join(' | '));
    if (s.crash) fail('urls', u, 'crash screen instead of not-found'); else if (!s.notfound) fail('urls', u, 'unknown URL does not show the not-found page', 'h1s ' + s.h1 + ' title ' + s.title);
    if (s.hx) fail('urls', u, 'horizontal overflow on the not-found page'); }
  for (const u of OK) { await p.goto(base + u, { wait: 1300 }); const s = await p.eval(PROBE).catch(e => ({ err: e.message })); ok();
    if (s.err) { fail('urls', u, 'page did not run', s.err); continue; }
    const e = errs(p); if (e.length) fail('urls', u, 'errors', e.slice(0, 2).join(' | '));
    if (s.crash || s.notfound || !s.rendered) fail('urls', u, 'valid URL with an odd suffix does not render', JSON.stringify({ crash: s.crash, nf: s.notfound })); }
  // an unknown internals tab opens the first tab (by design)
  await p.goto(base + '/go/internals/nope', { wait: 1200 }); ok(); if (await p.eval('location.pathname') !== '/go/internals/strings') fail('urls', '/go/internals/nope', 'unknown internals tab does not open the first tab');
  // a studio hash past the end lands on a real card
  await p.goto(base + studio + '#c9999', { wait: 1500 }); const crumb = await p.eval(`document.querySelector('.ac-studio-host')?.shadowRoot?.querySelector('.crumb')?.textContent || ''`); ok();
  if (!/^\d+ of \d+/.test(crumb)) fail('urls', studio + '#c9999', 'out-of-range card hash shows no card', crumb);
  await p.close();
}

/* ---------------- storage ---------------- */
if (on('storage')) {
  const PAGES = ['/', '/profile', '/blog', '/blog/' + (routes.find(r => r.startsWith('/blog/')) || '').split('/')[2], '/app', '/academy/kubernetes', routes.find(r => /^\/academy\/kubernetes\/[^/]+$/.test(r)), '/academy/linux', routes.find(r => /^\/academy\/linux\/[^/]+$/.test(r)), '/academy/n8n-automation', '/academy/n8n-automation/webhooks', '/academy/n8n-automation/glossary', '/academy/go-foundations', '/go/playground', '/go/learn/' + (routes.find(r => r.startsWith('/go/learn/')) || '').split('/')[3]].filter(Boolean);
  const p = await b.newPage({ width: 1280, height: 860 });
  // 1. use the app normally so it writes its real keys
  for (const u of PAGES) await p.goto(base + u, { wait: 1200 });
  await p.eval(`(() => { const r = document.querySelector('.ac-studio-host')?.shadowRoot; })()`).catch(() => {});
  // the Quiz arena writes its history only when a quiz ends: a realistic one, so its variants get tried too
  await p.eval(`localStorage.setItem('kd.quiz.v1', JSON.stringify({ v: 1, runs: [{ at: 1, courses: ['git'], scope: 'all', right: 3, total: 5, points: 300, streak: 2 }], missed: { 'git|git-objects:0': 1 }, prefs: { courses: ['git'], scope: 'all', practice: true } }))`);
  const keys = await p.eval('Object.keys(localStorage)'); const real = await p.eval('JSON.stringify(Object.fromEntries(Object.entries(localStorage)))').then(JSON.parse);
  console.log('storage keys written by the app:', keys.join(', '));
  const variants = v => { const out = ['{broken', '', 'null', '42', '"text"', '[]', '{}', '[null,1,"x"]', 'true', JSON.stringify('x'.repeat(5000))]; try { const j = JSON.parse(v); if (j && typeof j === 'object' && !Array.isArray(j)) for (const k of Object.keys(j).slice(0, 8)) for (const w of [null, 'x', []]) out.push(JSON.stringify({ ...j, [k]: w })); } catch { /* not JSON */ } return out; };
  const lessonOf = c => routes.find(r => new RegExp('^/academy/' + c + '/[^/]+$').test(r) && !/glossary|cheatsheet|simulate|start$/.test(r));
  const READERS = [[/^ls:ai-engineer/, ['/academy/ai-engineering', lessonOf('ai-engineering')]], [/^ls:/, k => ['/academy/' + k.slice(3), lessonOf(k.slice(3))]], [/^(kd\.dojo|kd\.linux)/, ['/academy/linux', lessonOf('linux')]], [/^gothik/, ['/go/playground', '/academy/go-foundations/variables', '/go/gotchas']], [/^kd\.academy/, ['/academy/kubernetes', lessonOf('kubernetes'), '/academy/n8n-automation']], [/^k8s-playground/, ['/app']], [/^kd\.quiz/, ['/academy/quiz', '/academy/quiz?course=git']]];
  const pagesFor = k => { const m = READERS.find(([re]) => re.test(k)); const extra = m ? (typeof m[1] === 'function' ? m[1](k) : m[1]) : []; return ['/', '/profile', ...extra].filter(Boolean); };
  const check = async (label, setup, key) => {
    await p.goto(base + '/', { wait: 300 }); await p.eval(setup);
    for (const u of pagesFor(key)) { await p.goto(base + u, { wait: 900 }); const s = await p.eval(PROBE).catch(e => ({ err: e.message })); ok(); const e = errs(p);
      if (s.err || s.crash || e.length || !s.rendered) { fail('storage', `${u} with ${label}`, s.crash ? 'crash screen' : !s.rendered ? 'page did not render' : 'errors', (e[0] || s.err || '').slice(0, 200)); return; } }
  };
  for (const k of keys) for (const v of variants(real[k])) await check(`${k}=${v.slice(0, 60)}`, `localStorage.clear(); localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)})`, k);
  await p.close();
  // 2. storage that throws (blocked cookies / some private modes) and storage that is full
  for (const [label, js] of [['localStorage throws on every call', `for (const m of ['getItem','setItem','removeItem','key','clear']) Storage.prototype[m] = function () { throw new DOMException('blocked', 'SecurityError'); }; Object.defineProperty(Storage.prototype, 'length', { get() { throw new DOMException('blocked', 'SecurityError'); } });`],
    ['localStorage is full', `Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); };`],
    ['window.localStorage getter throws', `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });`]]) {
    const q = await b.newPage({ width: 1280, height: 860 }); await q.send('Page.addScriptToEvaluateOnNewDocument', { source: js });
    for (const u of PAGES) { await q.goto(base + u, { wait: 1100 }); const s = await q.eval(PROBE).catch(e => ({ err: e.message })); ok(); const e = errs(q);
      if (s.err || s.crash || e.length || !s.rendered) fail('storage', `${u} (${label})`, s.crash ? 'crash screen' : !s.rendered ? 'page did not render' : 'errors', (e[0] || s.err || '').slice(0, 200)); }
    await q.close();
  }
}

/* ---------------- hostile input ---------------- */
const PAYLOADS = ['', '   ', 'a'.repeat(4000), '😀🚀 ñ 中文 العربية', '<img src=x onerror="window.__xss=1">', '"><svg onload=window.__xss=1>', '${7*7} {{7*7}} $(id) `id` %s %n', '\\', '((((', '[[[*+?', '.*', 'man (', 'man [', 'man ' + 'z'.repeat(300), '\u0007\u001b[31mred\u001b[0m', 'help'];
if (on('input')) {
  let targets = [...inputRoutes.keys()];
  if (!targets.length) targets = ['/app', '/blog', '/go/playground', '/go/glossary', '/academy/n8n-automation/webhooks', '/academy/n8n-automation/self-host', '/academy/n8n-automation/expressions', '/academy/n8n-automation/items', '/academy/n8n-automation/glossary', routes.find(r => /^\/academy\/linux\/[^/]+$/.test(r)), routes.find(r => /^\/academy\/docker\/[^/]+$/.test(r)), routes.find(r => /^\/academy\/kubernetes\/[^/]+$/.test(r))].filter(Boolean);
  // one route per course / section is enough: same component, same inputs
  const pick = new Map(); for (const r of targets) { const k = r.split('/').slice(0, 3).join('/') + ':' + inputRoutes.get(r); if (!pick.has(k)) pick.set(k, r); }
  for (const extra of ['/academy/fine-tuning/ft-model-files', '/academy/fine-tuning/ft-inside-layers', '/academy/fine-tuning/ft-ask-model', '/academy/fine-tuning/ft-exam', '/academy/fine-tuning/ft-compare', '/academy/fine-tuning/ft-make-v3', '/academy/n8n-automation/webhooks', '/academy/n8n-automation/self-host', '/academy/n8n-automation/expressions', '/academy/n8n-automation/ai-agent', '/academy/mcp/json-rpc', '/academy/mcp/transports', '/academy/mcp/hosts-config', '/academy/mcp/debug-ship', '/academy/mcp/build-server', '/academy/claude-code/cc-context', '/academy/claude-code/cc-memory', '/academy/claude-code/cc-permissions', '/academy/claude-code/cc-hooks', '/academy/claude-code/cc-skills', '/academy/claude-code/cc-plugins', '/academy/claude-code/cc-headless', '/academy/claude-code/cc-parallel', '/academy/git/git-objects', '/academy/git/git-staging', '/academy/git/git-merge', '/academy/git/git-remotes', '/academy/git/git-bisect', '/academy/git/git-config', '/academy/quiz', '/academy/rag/rag-pgvector', '/academy/rag/rag-metrics', '/academy/rag/rag-chunking', '/academy/rag/rag-hybrid', '/academy/rag/rag-eval', '/academy/observability/obs-types', '/academy/observability/obs-scrape', '/academy/observability/obs-selectors', '/academy/observability/obs-aggregate', '/academy/observability/obs-alerts', '/academy/observability/obs-rate', '/academy/observability/obs-histogram', '/academy/observability/obs-otel', '/academy/postgres/pg-heap', '/academy/postgres/pg-mvcc', '/academy/postgres/pg-toast', '/academy/postgres/pg-vacuum', '/academy/postgres/pg-indexes', '/academy/postgres/pg-planner', '/academy/postgres/pg-explain', '/academy/postgres/pg-locks', '/academy/postgres/pg-ops', '/academy/k8s-security/ks-authn', '/academy/k8s-security/ks-rbac', '/academy/k8s-security/ks-escalate', '/academy/k8s-security/ks-psa', '/academy/k8s-security/ks-vap', '/academy/k8s-security/ks-context', '/academy/k8s-security/ks-netpol', '/academy/k8s-security/ks-secrets', '/academy/k8s-security/ks-supply', '/academy/k8s-security/ks-audit']) pick.set(extra, extra);
  console.log('input targets:', pick.size);
  await pool([...pick.values()], 3, { width: 1280, height: 860 }, async (p, r) => {
    await p.goto(base + r, { wait: 1500 });
    const n = await p.eval(`(() => { ${DEEP} return deep('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),textarea,[contenteditable=true]').filter(visible).length; })()`);
    for (let i = 0; i < Math.min(n, 3); i++) {
      for (const text of PAYLOADS) {
        const focused = await p.eval(`(() => { ${DEEP} const el = deep('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),textarea,[contenteditable=true]').filter(visible)[${i}]; if (!el) return false; el.focus(); if ('value' in el && el.tagName !== 'TEXTAREA') { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); } return true; })()`);
        if (!focused) break;
        if (text) await p.send('Input.insertText', { text });
        for (const t of ['keyDown', 'keyUp']) await p.send('Input.dispatchKeyEvent', { type: t, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(t === 'keyDown' ? { text: '\r' } : {}) });
        await p.sleep(60);
      }
      await p.sleep(400); ok();
      const s = await p.eval(`(() => { ${DEEP} return { xss: window.__xss, crash: !!deep('.crash').length, injected: deep('img[src=x],svg[onload]').length, hx: document.documentElement.scrollWidth > innerWidth + 1 }; })()`);
      const e = errs(p);
      if (s.xss || s.injected) fail('input', `${r} field ${i}`, 'HTML injection: typed markup became elements', JSON.stringify(s));
      if (e.some(x => /inline event handler|Refused to execute/.test(x))) fail('input', `${r} field ${i}`, 'typed markup reached the DOM (CSP blocked it)', e.find(x => /Refused/.test(x)));
      if (s.crash) fail('input', `${r} field ${i}`, 'crash screen after hostile input');
      const real = e.filter(x => !/Refused to execute/.test(x)); if (real.length) fail('input', `${r} field ${i}`, 'errors after hostile input', real.slice(0, 2).join(' | '));
      if (s.hx) fail('input', `${r} field ${i}`, 'long input widened the page');
    }
  });
}

/* ---------------- navigation races ---------------- */
if (on('nav')) {
  const SR = `document.querySelector('.ac-studio-host')?.shadowRoot`;
  const p = await b.newPage({ width: 1280, height: 860 });
  const lessons = ['/academy/n8n-automation/webhooks', '/academy/ai-engineering/' + (routes.find(r => /^\/academy\/ai-engineering\/[^/]+$/.test(r)) || '').split('/')[3], routes.find(r => /^\/academy\/kubernetes\/[^/]+$/.test(r)), routes.find(r => /^\/academy\/linux\/[^/]+$/.test(r)), routes.find(r => /^\/go\/learn\//.test(r))].filter(Boolean);
  for (const u of lessons) {
    await p.goto(base + u, { wait: 1500 });
    for (let i = 0; i < 40; i++) await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
    for (let i = 0; i < 40; i++) await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
    // click every "next"-like button quickly
    await p.eval(`(() => { const all = [...document.querySelectorAll('button,a')].concat([...(${SR}?.querySelectorAll('button,a') || [])]); const nx = all.filter(b => /^(continue|next|check)/i.test(b.textContent.trim())); for (let i = 0; i < 25; i++) nx.forEach(b => b.click()); })()`);
    await p.sleep(600);
    for (let i = 0; i < 6; i++) { await p.eval('history.back()'); await p.sleep(80); } for (let i = 0; i < 6; i++) { await p.eval('history.forward()'); await p.sleep(80); }
    for (const w of [390, 820, 1600, 1280]) { await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: 860, deviceScaleFactor: 1, mobile: w < 500 }); await p.sleep(250); }
    await p.sleep(800); ok();
    const s = await p.eval(PROBE).catch(e => ({ err: e.message })); const e = errs(p);
    if (s.err || s.crash) fail('nav', u, 'crash after fast navigation', s.err || ''); if (e.length) fail('nav', u, 'errors after fast navigation, history and resizing', e.slice(0, 2).join(' | '));
    if (s.hx) fail('nav', u, 'overflow after resizing back to 1280');
    await p.eval('location.reload()'); await p.sleep(1800); const e2 = errs(p); ok(); if (e2.length) fail('nav', u, 'errors after reload', e2.slice(0, 2).join(' | '));
  }
  await p.close();
}

/* ---------------- account API failures ---------------- */
if (on('api')) {
  const MODES = { '500': `new Response('boom', { status: 500 })`, 'invalid JSON': `new Response('{oops', { status: 200, headers: { 'Content-Type': 'application/json' } })`, 'JSON null': `new Response('null', { status: 200, headers: { 'Content-Type': 'application/json' } })`,
    'wrong shape': `new Response(JSON.stringify({ me: 'x', user: [], progress: 'x', items: {} }), { status: 200, headers: { 'Content-Type': 'application/json' } })`, '401': `new Response('{"error":"unauthorized"}', { status: 401, headers: { 'Content-Type': 'application/json' } })`,
    'network error': `Promise.reject(new TypeError('Failed to fetch'))`, 'never answers': `new Promise(() => {})` };
  for (const [m, resp] of Object.entries(MODES)) {
    const p = await b.newPage({ width: 1280, height: 860 });
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `{ const f = window.fetch; window.fetch = function (u, o) { const url = String(u && u.url || u); if (url.includes('/api/')) return Promise.resolve().then(() => ${resp}); return f.apply(this, arguments); }; }` });
    for (const u of ['/', '/profile', '/academy/n8n-automation', '/academy/n8n-automation/webhooks', routes.find(r => /^\/academy\/kubernetes\/[^/]+$/.test(r)), '/go/playground'].filter(Boolean)) {
      await p.goto(base + u, { wait: 1500 }); const s = await p.eval(PROBE).catch(e => ({ err: e.message })); ok(); const e = errs(p);
      if (s.err || s.crash || !s.rendered) fail('api', `${u} (api ${m})`, 'page broke when the API failed', s.err || ''); else if (e.length) fail('api', `${u} (api ${m})`, 'unhandled errors when the API failed', e.slice(0, 2).join(' | '));
    }
    await p.close();
  }
}

await b.close(); server.kill();
const byWhat = {}; for (const f of findings) (byWhat[`[${f.phase}] ${f.what}`] ||= []).push(f.where);
writeFileSync(join(root, 'e2e-edge-report.json'), JSON.stringify({ when: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 1000), checks, failures: findings.length, groups: Object.fromEntries(Object.entries(byWhat).map(([k, v]) => [k, { count: v.length, where: v.slice(0, 30) }])), findings }, null, 2));
console.log(`\ne2e-edge: ${checks} checks, ${findings.length} failures in ${Math.round((Date.now() - t0) / 1000)}s`);
for (const [k, v] of Object.entries(byWhat)) console.log(`  ${v.length}× ${k}  e.g. ${v.slice(0, 3).join(' · ')}`);
process.exit(findings.length ? 1 : 0);
