// End-to-end walk of one studio course (content/academy/<slug>/) in the production build, in headless Chrome.
// Every card of every lesson, at desktop and phone size: no errors, the page never scrolls on desktop (phones stack and scroll), figures fit their box,
// nothing overflows sideways, no "undefined"/"NaN" text (prose like "distance is NaN" is allowed); every playground goal is reached by its "Show me", and
// no terminal line it types is "command not found".
//   usage: npm run build && [ONLY=lesson,ids] node scripts/e2e-course.mjs <slug>      writes e2e-<slug>-report.json; exits 1 if anything failed
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import matter from 'gray-matter';
import { launch } from './browser.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 4186, base = `http://localhost:${PORT}`;
const slug = process.argv[2]; if (!slug || !/^[\w-]+$/.test(slug)) { console.error('usage: node scripts/e2e-course.mjs <course slug>'); process.exit(2); }
const dir = join(root, 'content/academy/' + slug + '/');
const files = matter(readFileSync(dir + 'index.md', 'utf8')).data.files;
const C = vm.runInNewContext(files.map(f => readFileSync(dir + f, 'utf8')).join('\n;\n') + '\n;COURSE', {});
const only = (process.env.ONLY || '').split(',').filter(Boolean); // ONLY=id1,id2 re-checks just those lessons
const lessons = C.modules.flatMap(m => m.lessons).filter(l => !only.length || only.includes(l.id));
const server = spawn('node', [join(root, 'scripts/serve.mjs'), String(PORT)], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await launch(); const findings = []; let checks = 0; const t0 = Date.now();
const fail = (where, what, detail = '') => { findings.push({ where, what, detail: String(detail).slice(0, 300) }); console.log(`FAIL ${where}: ${what}${detail ? '  ' + String(detail).slice(0, 200) : ''}`); };
const SR = `document.querySelector('.ac-studio-host')?.shadowRoot`;
const GOALS = `[...${SR}.querySelectorAll('.goals > .goal')].filter(e => e.getClientRects().length)`; // the split layout keeps a hidden second list in the pane

async function card(p, l, i, phone) {
  const c = l.cards[i], where = `${phone ? 'phone ' : ''}${l.id}#c${i} (${c.t}${c.kind ? ':' + c.kind : ''})`;
  await p.goto(`${base}/academy/${slug}/${l.id}#c${i}`, { wait: 900 });
  if (!await p.waitFor(`!!${SR}?.querySelector('#card-h')`, 8000)) return fail(where, 'card did not render');
  const m = await p.eval(`(() => { const r = ${SR}, se = document.scrollingElement, out = [];
    if (!${phone} && se.scrollHeight - innerHeight > 2) out.push('page scrolls ' + (se.scrollHeight - innerHeight) + 'px');
    if (se.scrollWidth - innerWidth > 2) out.push('page overflows sideways ' + (se.scrollWidth - innerWidth) + 'px');
    for (const el of r.querySelectorAll('.stage, .viz')) { if (el.scrollHeight - el.clientHeight > 2 && getComputedStyle(el).overflowY !== 'visible') out.push('figure scrolls: .' + el.className.split(' ')[0] + ' ' + (el.scrollHeight - el.clientHeight) + 'px'); if (el.scrollWidth - el.clientWidth > 2 && getComputedStyle(el).overflowX !== 'visible') out.push('figure scrolls sideways ' + (el.scrollWidth - el.clientWidth) + 'px'); }
    for (const st of r.querySelectorAll('.viz > .stage, .stage-col > .stage')) { const sv = st.querySelector('.sv'), g = st.querySelector('.svi'); if (!sv || !g) continue;
      if (st.getClientRects().length && sv.clientHeight < 150) out.push('figure squeezed to ' + sv.clientHeight + 'px');
      if (getComputedStyle(sv).overflowY !== 'visible' && g.getBoundingClientRect().bottom - sv.getBoundingClientRect().bottom > 2 && sv.scrollWidth <= sv.clientWidth + 2) out.push('figure clipped by ' + Math.round(g.getBoundingClientRect().bottom - sv.getBoundingClientRect().bottom) + 'px'); }
    const txt = r.textContent; if (/(?<!(null or|of|[Ii]s|be|[Rr]eturns?) )\\bundefined\\b(?! receiver)|(?<!([Ii]s|not|never|of|[Rr]eturns?|gives) )\\bNaN\\b|\\[object Object\\]/.test(txt)) out.push('bad text: ' + (txt.match(/.{0,40}(?:(?<!(null or|of|[Ii]s|be|[Rr]eturns?) )\\bundefined\\b(?! receiver)|(?<!([Ii]s|not|never|of|[Rr]eturns?|gives) )\\bNaN\\b|\\[object Object\\]).{0,40}/) || [''])[0]);
    const prose = [...r.querySelectorAll('pre, code')].reduce((t, c) => t.replace(c.textContent, ''), txt); if (/\\[\\[[^\\]]+\\]\\]/.test(prose)) out.push('unrendered glossary link: ' + prose.match(/\\[\\[[^\\]]+\\]\\]/)[0]);
    return out; })()`);
  checks++; for (const x of m) fail(where, x);
  if (c.t === 'play' && !phone) {
    const n = c.goals.length;
    for (let g = 0; g < n; g++) { await p.eval(`${GOALS}[${g}].querySelector('button').click()`); await p.waitFor(`${GOALS}.filter(e => e.classList.contains('done')).length > ${g}`, 45000); }
    checks++;
    const done = await p.eval(`${GOALS}.filter(e => e.classList.contains('done')).length`);
    if (done !== n) fail(where, `"Show me" reached ${done} of ${n} goals`);
    const term = await p.eval(`(${SR}.querySelector('.termw')?.textContent || '') + [...(${SR}.querySelector('.termw')?.querySelectorAll('*') || [])].map(e => e.shadowRoot?.textContent || '').join('')`);
    if (/command not found|did you mean/i.test(term)) fail(where, 'a solve line was not understood', term.match(/.{0,80}(command not found|did you mean).{0,40}/i)?.[0]);
    const s2 = await p.eval(`document.scrollingElement.scrollHeight - innerHeight`); if (s2 > 2) fail(where, 'page scrolls after playing the goals', s2 + 'px');
  }
  checks++; if (p.errors.length) fail(where, 'errors', p.errors.join(' | '));
}

for (const [phone, opts] of [[false, { width: 1440, height: 900 }], [false, { width: 1280, height: 720 }], [false, { width: 960, height: 700 }], [true, { width: 390, height: 844, mobile: true }]]) {
  const p = await b.newPage(opts);
  for (const l of lessons) for (let i = 0; i < l.cards.length; i++) {
    if (opts.width < 1440 && !phone && !['viz', 'play'].includes(l.cards[i].t)) continue; // smaller windows: only the figures are at risk
    try { await card(p, l, i, phone); } catch (e) { fail(`${l.id}#c${i}`, 'probe threw', e.message); }
  }
  await p.close();
}
// The course pages around the lessons
const p = await b.newPage({ width: 1440, height: 900 });
for (const u of ['/academy/' + slug, '/academy/' + slug + '/glossary', '/academy/' + slug + '/cheatsheet', '/academy']) {
  await p.goto(base + u, { wait: 1200 }); checks++;
  if (p.errors.length) fail(u, 'errors', p.errors.join(' | '));
  const t = await p.eval(`document.body.textContent + (${SR}?.textContent || '')`);
  if (u === '/academy' && !t.includes(C.title)) fail(u, 'the course is not listed: ' + C.title);
  const bad = /.{0,40}(?:(?<!(null or|of|[Ii]s|be|[Rr]eturns?) )\bundefined\b(?! receiver)|(?<!([Ii]s|not|never|of|[Rr]eturns?|gives) )\bNaN\b).{0,40}/.exec(t); if (bad) fail(u, 'bad text', bad[0]);
}
await p.close(); await b.close(); server.kill();
writeFileSync(join(root, 'e2e-' + slug + '-report.json'), JSON.stringify({ checks, failed: findings.length, seconds: Math.round((Date.now() - t0) / 1000), findings }, null, 2));
console.log(`\n${checks} checks, ${findings.length} failed, ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(findings.length ? 1 : 0);
