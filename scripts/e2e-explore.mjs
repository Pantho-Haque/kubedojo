// End-to-end suite for learning paths (/academy/paths) and site search (/academy/search), in headless Chrome against the build.
//   paths    the list and every path page at desktop and phone width: one card/step per course, no errors or sideways overflow,
//            progress moves through the path (start → course 1 done → all done), "Quiz on this path" preselects exactly its courses,
//            an unknown path is a 404, the home page links to every path
//   search   typing updates the results and the URL, kind filters, ↑ ↓ Enter opens the selected hit, Esc clears, no-result message,
//            regex characters, the top hits of many queries open real pages, phone layout
//   slash    "/" opens search from a page, but not while typing in an input, a quiz answer, the /app terminal or a studio terminal
//   edges    corrupt progress, storage that throws, dark theme, deep links (?q=&k=)
//   usage: npm run build && node scripts/e2e-explore.mjs [phase…]   (BASE=http://localhost:5173 for a dev server). Writes e2e-explore-report.json.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';
import vm from 'node:vm';
import { search } from '../src/academy/search/rank.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const PORT = 4188;
const base = process.env.BASE || `http://localhost:${PORT}`;
const server = process.env.BASE ? null : spawn('node', [join(root, 'scripts/serve.mjs'), String(PORT)], { stdio: 'ignore' });
if (server) await new Promise(r => setTimeout(r, 800));
const want = process.argv.slice(2); const on = p => !want.length || want.includes(p);
const index = JSON.parse(readFileSync(join(root, 'src/academy/generated/index.json'), 'utf8'));
const ix = JSON.parse(readFileSync(join(root, 'src/academy/generated/search.json'), 'utf8'));
const course = s => index.courses.find(c => c.slug === s);

const b = await launch(); const findings = []; let checks = 0; const t0 = Date.now();
const fail = (phase, where, what, detail = '') => { findings.push({ phase, where, what, detail: String(detail).slice(0, 300) }); console.log(`FAIL [${phase}] ${where}: ${what}${detail ? '  ' + String(detail).slice(0, 200) : ''}`); };
const check = (cond, phase, where, what, detail) => { checks++; if (!cond) fail(phase, where, what, detail); return !!cond; };
const NOISE = /favicon|\/api\/|request failed: .*Fetch|ERR_ABORTED/;
const errs = p => p.errors.filter(e => !NOISE.test(e));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const doneAll = slugs => JSON.stringify({ v: 1, done: Object.fromEntries(slugs.flatMap(s => course(s).lessons.map(l => [l.id, 1]))), quiz: {}, tasks: {}, ch: {}, step: {}, last: null });

async function open(p, path, seed = '') {
  await p.goto(base + '/', { wait: 300 });
  await p.eval(`(() => { try { localStorage.clear(); ${seed} } catch (e) {} })()`);
  await p.goto(base + path, { wait: 1200 });
}
const layout = (p, phase, where) => p.eval(`({ over: document.documentElement.scrollWidth - innerWidth, nf: /Page not found|does not exist/.test(document.title) })`).then(r => {
  check(r.over <= 1, phase, where, 'sideways overflow', r.over + 'px'); check(!r.nf, phase, where, 'not found');
});
const key = async (p, k, extra = {}) => { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k.length === 1 ? k : undefined, ...extra }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, ...extra }); await sleep(250); };
const named = { ArrowDown: { code: 'ArrowDown', windowsVirtualKeyCode: 40 }, ArrowUp: { code: 'ArrowUp', windowsVirtualKeyCode: 38 }, Enter: { code: 'Enter', windowsVirtualKeyCode: 13 }, Escape: { code: 'Escape', windowsVirtualKeyCode: 27 } };
const press = (p, k) => key(p, k, named[k] || {});
const type = async (p, s) => { await p.send('Input.insertText', { text: s }); await sleep(400); };

if (on('paths')) for (const [w, h, mobile, tag] of [[1440, 900, false, 'desktop'], [390, 844, true, 'phone']]) {
  const P = 'paths', p = await b.newPage({ width: w, height: h, mobile });
  await open(p, '/academy/paths');
  check(await p.waitFor(`document.querySelectorAll('.lp-card').length === ${index.paths.length}`), P, `${tag} /academy/paths`, `${index.paths.length} path cards`);
  await layout(p, P, `${tag} /academy/paths`); check(!errs(p).length, P, `${tag} /academy/paths`, 'errors', errs(p).join(' | '));
  for (const path of index.paths) {
    const where = `${tag} /academy/paths/${path.id}`; const C = path.courses.map(course);
    await open(p, `/academy/paths/${path.id}`);
    check(await p.waitFor(`document.querySelectorAll('.lp-step').length === ${C.length}`), P, where, 'one step per course');
    await layout(p, P, where); check(!errs(p).length, P, where, 'errors', errs(p).join(' | '));
    const st = await p.eval(`({ cta: document.querySelector('.ac-actions .btn-primary')?.getAttribute('href'), crumbs: document.querySelector('.top-crumbs')?.textContent, now: [...document.querySelectorAll('.lp-step')].map(s => s.dataset.state), titles: [...document.querySelectorAll('.lp-step h2')].map(x => x.textContent) })`);
    check(st.cta === `/academy/${C[0].slug}/${C[0].lessons[0].slug}`, P, where, 'fresh: Start points at the first lesson of the first course', st.cta);
    check(st.now[0] === 'now' && st.now.slice(1).every(s => s === 'todo'), P, where, 'fresh: step 1 is "now", the rest to do', st.now.join());
    check(JSON.stringify(st.titles) === JSON.stringify(C.map(c => c.title)), P, where, 'steps in path order', st.titles.join(' / '));
    check(/Learning paths/.test(st.crumbs) && st.crumbs.includes(path.title), P, where, 'breadcrumb', st.crumbs);
    // first course finished: step 1 done, step 2 now, Continue goes to course 2
    await open(p, `/academy/paths/${path.id}`, `localStorage.setItem('kd.academy.v1', ${JSON.stringify(doneAll([C[0].slug]))});`);
    await p.waitFor(`document.querySelector('.lp-step')?.dataset.state === 'done'`, 5000);
    const s2 = await p.eval(`({ cta: document.querySelector('.ac-actions .btn-primary')?.textContent, href: document.querySelector('.ac-actions .btn-primary')?.getAttribute('href'), now: [...document.querySelectorAll('.lp-step')].map(s => s.dataset.state), bar: document.querySelector('.ac-hero .ac-bar i')?.style.width })`);
    check(s2.now[0] === 'done' && s2.now[1] === 'now', P, where, 'course 1 done: step 1 done, step 2 now', s2.now.join());
    check(s2.href === `/academy/${C[1].slug}/${C[1].lessons[0].slug}` && /^Continue/.test(s2.cta), P, where, 'Continue points at course 2', s2.href);
    check(parseFloat(s2.bar) > 0, P, where, 'progress bar moved', s2.bar);
    // everything finished
    await open(p, `/academy/paths/${path.id}`, `localStorage.setItem('kd.academy.v1', ${JSON.stringify(doneAll(path.courses))});`);
    await p.waitFor(`!!document.querySelector('.lp-finished')`, 5000);
    const s3 = await p.eval(`({ fin: !!document.querySelector('.lp-finished'), cta: [...document.querySelectorAll('.ac-actions .btn-primary')].some(a => !a.getAttribute('href').endsWith('/certificate')), cert: document.querySelector('.ac-actions .btn-primary')?.getAttribute('href') === '/academy/paths/${path.id}/certificate', all: [...document.querySelectorAll('.lp-step')].every(s => s.dataset.state === 'done') })`);
    check(s3.fin && !s3.cta && s3.cert && s3.all, P, where, 'all done: "Path finished", no Continue, the certificate offered, every step done', JSON.stringify(s3));
    // the path's quiz preselects exactly its courses
    await p.eval(`[...document.querySelectorAll('.ac-actions a')].find(a => /Quiz on this path/.test(a.textContent)).click()`);
    await p.waitFor(`document.querySelectorAll('.qz-course').length > 0`, 15000); await sleep(600);
    const sel = await p.eval(`[...document.querySelectorAll('.qz-course.on')].length`);
    check(sel === C.length, P, where, 'Quiz on this path selects its courses', `${sel} of ${C.length}`);
  }
  await open(p, '/academy/paths/no-such-path'); check(await p.eval(`/Page not found|does not exist/.test(document.title + document.body.textContent)`), P, `${tag} unknown path`, '404');
  await open(p, '/'); const hub = await p.eval(`[...document.querySelectorAll('.tl-paths a')].map(a => a.getAttribute('href'))`);
  for (const path of index.paths) check(hub.includes(`/academy/paths/${path.id}`), P, `${tag} home`, `links to ${path.id}`);
  check(hub.includes('/academy/search'), P, `${tag} home`, 'links to search');
  await p.close();
}

if (on('search')) {
  const S = 'search', p = await b.newPage();
  await open(p, '/academy/search');
  check(await p.waitFor(`!!document.querySelector('.sr-hints')`, 10000), S, 'empty', 'hints shown before typing');
  check(await p.eval(`document.activeElement === document.querySelector('.sr-box input')`), S, 'empty', 'the box has focus');
  await type(p, 'kubectl rollout');
  check(await p.waitFor(`document.querySelectorAll('.sr-hit').length > 0`), S, 'type', 'results appear');
  check(await p.eval(`new URL(location.href).searchParams.get('q') === 'kubectl rollout'`), S, 'type', '?q= follows the box');
  const first = await p.eval(`document.querySelector('.sr-hit .sr-t')?.textContent`); check(/^kubectl rollout/.test(first), S, 'type', 'kubectl rollout ranks first', first);
  check(await p.eval(`document.querySelectorAll('.sr-hit mark').length > 0`), S, 'type', 'matches are marked');
  // filters
  await p.eval(`[...document.querySelectorAll('.sr-kind')].find(b => /^Lessons/.test(b.textContent)).click()`); await sleep(300);
  check(await p.eval(`[...document.querySelectorAll('.sr-k')].every(k => k.dataset.k === 'lesson') && document.querySelectorAll('.sr-k').length > 0`), S, 'filter', 'Lessons shows only lessons');
  check(await p.eval(`new URL(location.href).searchParams.get('k') === 'lesson'`), S, 'filter', '?k= follows the filter');
  check(await p.eval(`[...document.querySelectorAll('.sr-kind')].find(b => /^Paths/.test(b.textContent)).disabled`), S, 'filter', 'an empty kind is disabled');
  await p.eval(`[...document.querySelectorAll('.sr-kind')].find(b => /^All/.test(b.textContent)).click()`); await sleep(300);
  // keyboard: focus the box, ↓ moves the selection, Enter opens it
  await p.eval(`document.querySelector('.sr-box input').focus()`);
  await press(p, 'ArrowDown');
  const target = await p.eval(`document.querySelector('[role=option][aria-selected=true] a')?.getAttribute('href')`);
  check(await p.eval(`[...document.querySelectorAll('[role=option]')].findIndex(o => o.getAttribute('aria-selected') === 'true') === 1`), S, 'keys', '↓ selects the second hit');
  await press(p, 'Enter'); await sleep(1500);
  check(await p.eval(`location.pathname + location.hash`) === target, S, 'keys', 'Enter opens the selected hit', target);
  await open(p, '/academy/search?q=vacuum'); await p.waitFor(`document.querySelectorAll('.sr-hit').length > 0`);
  check(await p.eval(`document.querySelector('.sr-box input').value`) === 'vacuum', S, 'deep link', '?q= fills the box');
  await p.eval(`document.querySelector('.sr-box input').focus()`); await press(p, 'Escape');
  check(await p.eval(`document.querySelector('.sr-box input').value === '' && !!document.querySelector('.sr-hints')`), S, 'keys', 'Esc clears');
  for (const q of ['zzqxj nothing', '(*+?[\\', '<script>alert(1)</script>', '   ']) {
    await open(p, '/academy/search?q=' + encodeURIComponent(q)); await sleep(600);
    const r = await p.eval(`({ hits: document.querySelectorAll('.sr-hit').length, empty: !!document.querySelector('.sr-empty, .sr-hints'), script: document.querySelectorAll('.sr-page script').length })`);
    check(r.empty && !r.script, S, `odd query ${JSON.stringify(q)}`, 'a calm message, no injected markup', JSON.stringify(r));
    check(!errs(p).length, S, `odd query ${JSON.stringify(q)}`, 'errors', errs(p).join(' | '));
  }
  await open(p, '/academy/search?q=hnsw&k=term'); await p.waitFor(`document.querySelectorAll('.sr-hit').length > 0`);
  check(await p.eval(`[...document.querySelectorAll('.sr-k')].every(k => k.dataset.k === 'term')`), S, 'deep link', '?k=term filters');
  // the top hits of many queries open real pages without errors
  const seen = new Set();
  for (const q of ['kubectl get', 'docker compose', 'helm template', 'terraform state', 'argocd', 'grep', 'goroutine', 'channel', 'embedding', 'mcp tools', 'claude hooks', 'git reflog', 'n8n webhook', 'PromQL rate', 'histogram', 'otel collector', 'pgvector', 'reranker', 'EXPLAIN ANALYZE', 'deadlock', 'gradient descent', 'tokenizer', 'platform engineer'])
    for (const e of search(ix, q, 2)) {
      if (seen.has(e[3])) continue; seen.add(e[3]);
      await p.goto(base + e[3], { wait: 1500 });
      await layout(p, S, `hit ${e[3]}`); check(!errs(p).length, S, `hit ${e[3]}`, 'errors', errs(p).join(' | '));
    }
  const m = await b.newPage({ width: 390, height: 844, mobile: true });
  await open(m, '/academy/search?q=kubectl'); await m.waitFor(`document.querySelectorAll('.sr-hit').length > 0`);
  await layout(m, S, 'phone'); check(await m.eval(`!!document.querySelector('.top-search') === false`), S, 'phone', 'no header search button on the search page');
  await m.close(); await p.close();
}

if (on('slash')) {
  const L = 'slash', p = await b.newPage();
  await open(p, '/academy/kubernetes'); await press(p, '/'); await sleep(1200);
  check(await p.eval(`location.pathname`) === '/academy/search', L, 'course page', '"/" opens search');
  check(await p.eval(`document.activeElement === document.querySelector('.sr-box input')`), L, 'course page', 'and focuses the box');
  check(await p.eval(`document.querySelector('.sr-box input').value === ''`), L, 'course page', 'the "/" is not typed into the box');
  await open(p, '/academy/kubernetes'); check(await p.eval(`!!document.querySelector('.top-search')`), L, 'header', 'search button in the header');
  await key(p, '/', { modifiers: 4 }); await sleep(600); check(await p.eval(`location.pathname`) === '/academy/kubernetes', L, 'course page', '⌘/ is left alone');
  // typing "/" where text goes must stay there
  const stays = async (where, path, focus, wait) => {
    await open(p, path); if (wait) await p.waitFor(wait, 20000); await sleep(800);
    const ok = await p.eval(focus); if (!check(ok, L, where, 'found a field to type in')) return;
    await press(p, '/'); await sleep(900);
    check(await p.eval(`location.pathname`) === path.split(/[?#]/)[0], L, where, '"/" typed in a field does not leave the page', await p.eval('location.pathname'));
  };
  await stays('/app terminal', '/app', `(() => { const t = document.querySelector('.kt-in, #termpane textarea, .xterm-helper-textarea'); t?.focus(); return !!t && document.activeElement === t; })()`, `!!document.querySelector('.kt-in, #termpane textarea, .xterm-helper-textarea')`);
  await stays('search box', '/academy/search', `(() => { const t = document.querySelector('.sr-box input'); t.focus(); return document.activeElement === t; })()`);
  // a studio lesson's terminal lives in a shadow root
  const G = vm.runInNewContext(readFileSync(join(root, 'src/academy/generated/studio/git.js'), 'utf8').replace(/^export default COURSE;$/m, '') + '\n;COURSE', {});
  const les = G.modules.flatMap(m => m.lessons).find(l => l.cards.some(c => c.t === 'play' && c.kind === 'terminal'));
  const at = les.cards.findIndex(c => c.t === 'play' && c.kind === 'terminal'), slug = course('git').lessons.find(l => l.id === les.id).slug;
  const IN = `document.querySelector('.ac-studio-host')?.shadowRoot?.querySelector('.kt-in')`;
  await stays('studio terminal', `/academy/git/${slug}#c${at}`, `(() => { const t = ${IN}; t?.focus(); return !!t && t.getRootNode().activeElement === t; })()`, `!!${IN}`);
  await p.close();
}

if (on('edges')) {
  const E = 'edges', p = await b.newPage();
  for (const [what, seed] of [['corrupt progress', `localStorage.setItem('kd.academy.v1', '{"v":1,"done":[1,2],"quiz":null}')`], ['progress not JSON', `localStorage.setItem('kd.academy.v1', '{{{')`], ['storage throws', `Storage.prototype.getItem = () => { throw new Error('denied'); }`]]) {
    for (const path of ['/academy/paths', `/academy/paths/${index.paths[0].id}`, '/academy/search?q=docker']) {
      await open(p, path, seed); await sleep(800);
      check(await p.eval(`document.querySelectorAll('.lp-card, .lp-step, .sr-hit').length > 0`), E, `${what} ${path}`, 'page still renders');
      check(!errs(p).length, E, `${what} ${path}`, 'errors', errs(p).join(' | '));
    }
  }
  const d = await b.newPage({ scheme: 'dark' });
  for (const path of ['/academy/paths', `/academy/paths/${index.paths[1].id}`, '/academy/search?q=rag']) {
    await open(d, path); await sleep(600);
    const c = await d.eval(`(() => { const el = document.querySelector('.lp-t, .lp-step h2, .sr-t'); const s = getComputedStyle(el); return [s.color, getComputedStyle(document.body).backgroundColor]; })()`);
    check(c[0] !== c[1], E, `dark ${path}`, 'text is visible on the background', c.join(' on '));
  }
  await d.close(); await p.close();
}

await b.close(); server?.kill();
writeFileSync(join(root, 'e2e-explore-report.json'), JSON.stringify({ checks, findings }, null, 1));
console.log(`\ne2e-explore: ${checks} checks, ${findings.length} failed (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exit(findings.length ? 1 : 0);
