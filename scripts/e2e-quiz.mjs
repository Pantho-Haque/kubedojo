// End-to-end suite for the Quiz arena (/academy/quiz) in headless Chrome, against the production build.
//   setup     the picker at desktop and phone width: every course listed with its question count, scope counts, ?course= preselect
//   courses   one full-syllabus quiz per course, every question answered right from the bank: the practice window opens with the
//             course's simulator, the page never scrolls on desktop, every "Type it for me" command runs without "not found", 100% at the end
//   flows     all wrong → results list the misses → "Retry the N I missed" → all right → nothing left to retry; "What I have finished"
//             asks only finished lessons; keyboard (1-6, Enter; keys typed in the terminal stay there); leaving needs two clicks
//   sandbox   commands run in the practice window never reach your saved lesson worlds
//   edges     garbage in kd.quiz.v1, storage that throws, phone layout, dark theme, a quiz of fewer than 20 questions
//   usage: npm run build && node scripts/e2e-quiz.mjs [phase…]      (BASE=http://localhost:5173 to test a dev server instead)
//          ONLY=git,docker limits the courses phase. Writes e2e-quiz-report.json; exits 1 if anything failed.
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const PORT = 4187;
const base = process.env.BASE || `http://localhost:${PORT}`;
const server = process.env.BASE ? null : spawn('node', [join(root, 'scripts/serve.mjs'), String(PORT)], { stdio: 'ignore' });
if (server) await new Promise(r => setTimeout(r, 800));
const want = process.argv.slice(2); const on = p => !want.length || want.includes(p);
const qdir = join(root, 'src/academy/generated/quiz');
const banks = Object.fromEntries(readdirSync(qdir).map(f => [f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(qdir, f), 'utf8'))]));
const index = JSON.parse(readFileSync(join(root, 'src/academy/generated/index.json'), 'utf8'));
const qOf = qid => { const [c, id] = qid.split('|'); const q = banks[c]?.qs.find(x => x.id === id); if (!q) throw new Error('no question on screen (' + qid + ')'); return { ...q, course: c }; };

const b = await launch(); const findings = []; let checks = 0; const t0 = Date.now();
const fail = (phase, where, what, detail = '') => { findings.push({ phase, where, what, detail: String(detail).slice(0, 300) }); console.log(`FAIL [${phase}] ${where}: ${what}${detail ? '  ' + String(detail).slice(0, 200) : ''}`); };
const check = (cond, phase, where, what, detail) => { checks++; if (!cond) fail(phase, where, what, detail); return !!cond; };
const NOISE = /favicon|\/api\/|request failed: .*Fetch|ERR_ABORTED/;
const errs = p => p.errors.filter(e => !NOISE.test(e));
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function page(opts = {}) { const p = await b.newPage({ width: 1440, height: 900, ...opts }); return p; }
async function open(p, path, seed) {
  await p.goto(base + '/', { wait: 300 });
  await p.eval(`(() => { try { localStorage.clear(); ${seed || ''} } catch (e) {} })()`);
  await p.goto(base + path, { wait: 1500 });
  return p.waitFor(`document.querySelectorAll('.qz-course').length > 0 && !/Loading/.test(document.querySelector('.qz-go')?.textContent || '') `, 20000);
}
const click = (p, sel) => p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
const pickScope = (p, re) => p.eval(`[...document.querySelectorAll('.qz-scope')].find(b => ${re}.test(b.textContent))?.click()`);
async function startQuiz(p, { scope = /Full/ } = {}) {
  await pickScope(p, scope); await sleep(150);
  await click(p, '.qz-start'); return p.waitFor(`!!document.querySelector('.qz-card[data-qid]')`, 15000);
}
const qid = p => p.eval(`document.querySelector('.qz-card')?.dataset.qid || ''`);
const setField = (p, v) => p.eval(`(() => { const i = document.querySelector('.qz-fill input, .qz-fill textarea'); const set = Object.getOwnPropertyDescriptor(i.constructor.prototype, 'value').set; set.call(i, ${JSON.stringify(v)}); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);

// answer the question on screen, right or wrong; returns the question
async function answer(p, right = true) {
  const q = qOf(await qid(p));
  const opt = html => p.eval(`[...document.querySelectorAll('.qz-opt')].find(b => b.lastElementChild.innerHTML === ${JSON.stringify(html)})?.click()`); // options are shuffled on screen
  if (q.t === 'mcq') await opt(q.options[right ? q.answer : (q.answer + 1) % q.options.length]);
  else if (q.t === 'multi') {
    const extra = q.options.findIndex((_, k) => !q.answer.includes(k)); // wrong: an option that is not in the answer, or one right option short
    for (const k of right ? q.answer : extra >= 0 ? [extra] : q.answer.slice(1)) await opt(q.options[k]);
    await p.eval(`document.querySelector('.qz-check-btn').click()`);
  } else if (q.t === 'order') {
    const seq = right ? q.items.map((_, k) => k) : q.items.map((_, k) => k).reverse();
    for (const k of seq) await p.eval(`[...document.querySelectorAll('.qz-tok')].find(t => t.innerHTML === ${JSON.stringify(q.items[k])})?.click()`);
    await p.eval(`document.querySelector('.qz-check-btn').click()`);
  } else {
    await setField(p, right ? q.acc.find(a => a.s != null).s : 'zz-not-it-zz'); await sleep(60);
    await p.eval(`document.querySelector('.qz-fill').requestSubmit()`);
  }
  await p.waitFor(`!!document.querySelector('.qz-feedback')`, 5000);
  return q;
}
const next = p => p.eval(`[...document.querySelectorAll('.qz-next .btn')].pop()?.click()`);

// ---------------------------------------------------------------- setup
if (on('setup')) {
  for (const [w, h, label] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
    const p = await page({ width: w, height: h, mobile: w < 500 }); await open(p, '/academy/quiz');
    const info = await p.eval(`({ n: document.querySelectorAll('.qz-course').length, metas: [...document.querySelectorAll('.qz-course')].map(c => c.textContent), over: document.documentElement.scrollWidth - innerWidth, h1: document.querySelector('h1')?.textContent, start: document.querySelector('.qz-start').disabled })`);
    check(info.n === index.courses.length, 'setup', label, `lists every course (${info.n}/${index.courses.length})`);
    check(info.metas.every(m => /\d+ questions/.test(m)), 'setup', label, 'every course shows its question count', info.metas.find(m => !/\d+ questions/.test(m)));
    check(info.over <= 1, 'setup', label, 'no sideways scroll', info.over);
    check(info.start, 'setup', label, 'Start is disabled with nothing picked');
    check(!errs(p).length, 'setup', label, 'no errors', errs(p));
    await p.close();
  }
  const p = await page(); await open(p, '/academy/quiz?course=git');
  const sel = await p.eval(`[...document.querySelectorAll('.qz-course.on')].map(c => c.querySelector('b').textContent)`);
  check(sel.length === 1 && /Git/.test(sel[0]), 'setup', '?course=git', 'preselects that one course', sel);
  await pickScope(p, /Full/); await sleep(150);
  const n = await p.eval(`document.querySelector('.qz-scope.on em').textContent`);
  check(n.startsWith(String(banks.git.qs.length)), 'setup', '?course=git', 'full syllabus counts every git question', n);
  await pickScope(p, /finished/); await sleep(150);
  const gate = await p.eval(`({ t: document.querySelector('.qz-go p').textContent, d: document.querySelector('.qz-start').disabled })`);
  check(gate.d && /not finished a lesson/.test(gate.t), 'setup', 'nothing finished', 'explains why Start is off', gate.t);
  check(await p.eval(`document.querySelector('.qz-scope:last-child').disabled`), 'setup', 'no history', '"My mistakes" is off with nothing to retry');
  await p.close();
}

// ---------------------------------------------------------------- one quiz per course, all right
if (on('courses')) {
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  for (const c of index.courses.filter(c => !only || only.includes(c.slug))) {
    const p = await page(); await open(p, '/academy/quiz?course=' + c.slug);
    if (!check(await startQuiz(p), 'courses', c.slug, 'the quiz starts')) { await p.close(); continue; }
    const total = await p.eval(`document.querySelectorAll('.qz-pips li').length`);
    check(total === Math.min(20, banks[c.slug].qs.length), 'courses', c.slug, `asks min(20, bank) questions (${total})`);
    for (let k = 0; k < total; k++) {
      const where = `${c.slug} q${k + 1}`;
      // the practice window: the course's simulator, mounted and drawn
      const ok = await p.waitFor(`(() => { const x = document.querySelector('.qz-practice'); if (!x) return false; const s = x.querySelector('.qz-studio'); if (s) return !!s.shadowRoot?.querySelector('.lpane .play'); return !!x.querySelector('.pg-root .kt-in, .pg-root #termpane, .dj-ex .lab-term, .dj-lx .term, .gk-lesson .cm-editor, .gk-lesson [class*=editor]'); })()`, 20000);
      check(ok, 'courses', where, 'the practice window shows its simulator', await p.eval(`document.querySelector('.qz-practice')?.innerHTML.slice(0, 200) || 'no .qz-practice'`));
      const m = await p.eval(`({ sh: document.documentElement.scrollHeight - innerHeight, sw: document.documentElement.scrollWidth - innerWidth })`);
      check(m.sh <= 1 && m.sw <= 1, 'courses', where, 'the page does not scroll on desktop', JSON.stringify(m));
      const q = qOf(await qid(p));
      if (q.try && await p.eval(`!!document.querySelector('.qz-try button')`)) { // "Type it for me", then run it
        await p.eval(`document.querySelector('.qz-try button').click()`); await sleep(250);
        await p.eval(`(() => { const sr = document.querySelector('.qz-studio')?.shadowRoot; const el = (sr && sr.activeElement) || document.activeElement; el?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true, composed: true })); })()`);
        await sleep(900);
        const text = await p.eval(`(() => { const x = document.querySelector('.qz-practice'); const s = x.querySelector('.qz-studio'); return (s ? s.shadowRoot.textContent : x.textContent).slice(-4000); })()`);
        const cmd = q.try.split(/\s+/)[0];
        check(!/command not found|isn't part of this simulation|Unknown command|not a .* command|is not recognized/i.test(text), 'courses', where, `"${q.try}" runs in the practice window`, text.slice(-300));
        check(text.includes(cmd), 'courses', where, `"${q.try}" reached the terminal`);
      }
      await answer(p, true);
      check(await p.eval(`!!document.querySelector('.qz-feedback.ok')`), 'courses', where, 'its own right answer is marked right', `${q.id} ${q.t}`);
      await next(p); await sleep(250);
    }
    const res = await p.waitFor(`!!document.querySelector('.qz-ring')`, 8000);
    const pct = res && await p.eval(`document.querySelector('.qz-ring span').textContent`);
    check(pct === '100%', 'courses', c.slug, 'all right scores 100%', pct);
    check(!errs(p).length, 'courses', c.slug, 'no errors in the whole quiz', errs(p).slice(0, 3));
    const hist = await p.eval(`JSON.parse(localStorage.getItem('kd.quiz.v1') || 'null')`);
    check(hist?.runs?.length === 1 && hist.runs[0].right === total, 'courses', c.slug, 'the run is saved to history', JSON.stringify(hist?.runs));
    console.log(`  ${c.slug}: ${total} questions done (${Math.round((Date.now() - t0) / 1000)} s)`);
    await p.close();
  }
}

// ---------------------------------------------------------------- flows
if (on('flows')) {
  // all wrong → misses listed → retry them → all right → nothing to retry
  let p = await page(); await open(p, '/academy/quiz?course=mcp'); await startQuiz(p);
  const total = await p.eval(`document.querySelectorAll('.qz-pips li').length`);
  for (let k = 0; k < total; k++) { await answer(p, false); check(await p.eval(`!!document.querySelector('.qz-feedback.bad')`), 'flows', `wrong q${k + 1}`, 'a wrong answer is marked wrong', await qid(p)); await next(p); await sleep(200); }
  await p.waitFor(`!!document.querySelector('.qz-ring')`);
  check(await p.eval(`document.querySelector('.qz-ring span').textContent`) === '0%', 'flows', 'all wrong', 'scores 0%');
  check(await p.eval(`document.querySelectorAll('.qz-miss > li').length`) === total, 'flows', 'all wrong', 'lists every miss with its right answer');
  check(await p.eval(`[...document.querySelectorAll('.qz-miss .qz-right')].every(e => e.textContent.trim().length > 14)`), 'flows', 'all wrong', 'every miss shows the right answer');
  const missed = await p.eval(`Object.keys(JSON.parse(localStorage.getItem('kd.quiz.v1')).missed).length`);
  check(missed === total, 'flows', 'all wrong', 'every miss is saved to retry', missed);
  await p.eval(`[...document.querySelectorAll('.qz-actions .btn')].find(b => /Retry/.test(b.textContent)).click()`); await p.waitFor(`!!document.querySelector('.qz-card')`);
  check(await p.eval(`document.querySelectorAll('.qz-pips li').length`) === total, 'flows', 'retry', 'asks exactly the missed questions');
  for (let k = 0; k < total; k++) { await answer(p, true); await next(p); await sleep(200); }
  await p.waitFor(`!!document.querySelector('.qz-ring')`);
  check(await p.eval(`Object.keys(JSON.parse(localStorage.getItem('kd.quiz.v1')).missed).length`) === 0, 'flows', 'retry', 'right answers clear the misses');
  await p.eval(`[...document.querySelectorAll('.qz-actions .btn')].find(b => /Change/.test(b.textContent)).click()`); await sleep(400);
  check(await p.eval(`!!document.querySelector('.qz-stats') && document.querySelector('.qz-stats').textContent.includes('2')`), 'flows', 'history', 'the setup page shows 2 quizzes taken');
  check(!errs(p).length, 'flows', 'retry flow', 'no errors', errs(p));
  await p.close();

  // "What I have finished": only finished lessons are asked
  const gitL = index.courses.find(c => c.slug === 'git').lessons; const doneIds = gitL.slice(0, 2).map(l => l.id);
  p = await page(); await open(p, '/academy/quiz?course=git', `localStorage.setItem('kd.academy.v1', JSON.stringify({ v: 1, done: ${JSON.stringify(Object.fromEntries(doneIds.map(i => [i, 1])))}, quiz: {}, tasks: {}, ch: {}, step: {}, last: null }));`);
  await pickScope(p, /finished/); await sleep(200);
  const want = banks.git.qs.filter(q => doneIds.includes(q.l)).length;
  check((await p.eval(`document.querySelector('.qz-scope.on em').textContent`)).startsWith(String(want)), 'flows', 'finished scope', `counts only the ${want} questions of finished lessons`);
  await click(p, '.qz-start'); await p.waitFor(`!!document.querySelector('.qz-card')`);
  const n = await p.eval(`document.querySelectorAll('.qz-pips li').length`); const seen = [];
  for (let k = 0; k < n; k++) { seen.push(qOf(await qid(p)).l); await answer(p, true); await next(p); await sleep(150); }
  check(seen.every(l => doneIds.includes(l)), 'flows', 'finished scope', 'asks only finished lessons', seen.join(','));
  check(n === Math.min(20, want), 'flows', 'finished scope', 'a small pool gives every question once', `${n} of ${want}`);
  await p.close();

  // keyboard: digits answer an mcq, Enter moves on, keys typed in the terminal stay in the terminal
  p = await page(); await open(p, '/academy/quiz?course=kubernetes'); await startQuiz(p);
  await p.waitFor(`!!document.querySelector('.qz-practice .term, .qz-practice [class*=term] textarea, .qz-practice input')`, 15000);
  const focusTerm = `(() => { const t = document.querySelector('.qz-practice textarea, .qz-practice input, .qz-practice [contenteditable]'); t?.focus(); return !!t; })()`;
  if (await p.eval(focusTerm)) {
    await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '1', text: '1' }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: '1' }); await sleep(200);
    check(!await p.eval(`!!document.querySelector('.qz-feedback')`), 'flows', 'keyboard', 'a digit typed in the terminal does not answer the question');
  }
  await p.eval(`document.activeElement?.blur(); document.body.focus()`);
  const q = qOf(await qid(p));
  if (q.t === 'mcq') {
    const d = 1 + await p.eval(`[...document.querySelectorAll('.qz-opt')].findIndex(b => b.lastElementChild.innerHTML === ${JSON.stringify(q.options[q.answer])})`);
    await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: String(d), text: String(d) }); await sleep(300);
    check(await p.eval(`!!document.querySelector('.qz-feedback.ok')`), 'flows', 'keyboard', `the digit ${d} picks the right option`);
    await p.eval(`document.activeElement?.blur()`);
    await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await sleep(400);
    check(await p.eval(`document.querySelectorAll('.qz-pips li.ok').length === 1 && !document.querySelector('.qz-feedback')`), 'flows', 'keyboard', 'Enter moves to the next question');
  }
  // leaving mid-quiz asks twice
  await answer(p, true);
  await click(p, '.qz-quit'); await sleep(200);
  check(await p.eval(`!!document.querySelector('.qz-card') && /again/.test(document.querySelector('.qz-quit').textContent)`), 'flows', 'leave', 'one click asks again, the quiz stays');
  await click(p, '.qz-quit'); await sleep(400);
  check(await p.eval(`!!document.querySelector('.qz-courses')`), 'flows', 'leave', 'a second click goes back to the setup page');
  check(!errs(p).length, 'flows', 'keyboard', 'no errors', errs(p));
  await p.close();
}

// ---------------------------------------------------------------- sandbox: practice never touches the lesson worlds
if (on('sandbox')) {
  for (const [slug, cmd] of [['docker', 'docker run -d --name quizsandboxprobe nginx:1.27'], ['linux', 'touch /tmp/quizsandboxprobe'], ['terraform', 'terraform init']]) {
    const p = await page(); await open(p, '/academy/quiz?course=' + slug);
    const before = await p.eval(`JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k => !/^kd\\.quiz|^kd\\.fish/.test(k)).map(k => [k, localStorage.getItem(k)])))`);
    await startQuiz(p);
    await p.waitFor(`!!document.querySelector('.qz-practice textarea, .qz-practice input')`, 15000);
    await p.eval(`(() => { const t = document.querySelector('.qz-practice textarea, .qz-practice input'); t.focus(); })()`);
    await p.send('Input.insertText', { text: cmd }); await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await sleep(1200);
    await p.eval(`[...document.querySelectorAll('.qz-quit')][0]?.click()`); await sleep(150); // leave the quiz (no answers yet: one click)
    await sleep(500);
    const after = await p.eval(`JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k => !/^kd\\.quiz|^kd\\.fish/.test(k)).map(k => [k, localStorage.getItem(k)])))`);
    check(!after.includes('quizsandboxprobe'), 'sandbox', slug, 'a practice command is not saved into the lesson world', after.slice(0, 200));
    const changed = Object.keys(JSON.parse(after)).filter(k => JSON.parse(before)[k] !== JSON.parse(after)[k] && !/layout|tour|theme|trackima|probe/i.test(k));
    check(!changed.some(k => /world|state|fs:v1|dojo\.state|sim\.v1\.[\w-]+$/.test(k)), 'sandbox', slug, 'no saved lesson world changed', changed.join(', '));
    check(!errs(p).length, 'sandbox', slug, 'no errors', errs(p));
    await p.close();
  }
}

// ---------------------------------------------------------------- edges
if (on('edges')) {
  for (const junk of ['{', '[]', '{"v":1,"runs":"x","missed":null}', '{"v":1,"runs":[{"right":"a"}],"missed":{"x|y":1},"prefs":{"courses":"git"}}', '{"v":2}']) {
    const p = await page(); await open(p, '/academy/quiz', `localStorage.setItem('kd.quiz.v1', ${JSON.stringify(junk)});`);
    check(await p.eval(`document.querySelectorAll('.qz-course').length`) === index.courses.length && !errs(p).length, 'edges', `kd.quiz.v1 = ${junk}`, 'the page still works', errs(p));
    await p.close();
  }
  { // storage that throws
    const p = await page(); await p.goto(base + '/', { wait: 300 });
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });` });
    await p.goto(base + '/academy/quiz?course=git', { wait: 2500 });
    const ok = await startQuiz(p); if (ok) { await answer(p, true); await next(p); }
    check(ok && !errs(p).filter(e => !/blocked/.test(e)).length, 'edges', 'storage blocked', 'a quiz still runs', errs(p));
    await p.close();
  }
  { // phone: stacked, no sideways scroll, the practice toggle works
    const p = await page({ width: 390, height: 844, mobile: true }); await open(p, '/academy/quiz?course=docker'); await startQuiz(p);
    check(!await p.eval(`!!document.querySelector('.qz-practice')`), 'edges', 'phone', 'the practice window starts closed on a phone');
    await click(p, '.qz-ptoggle'); await sleep(1500);
    check(await p.eval(`!!document.querySelector('.qz-practice')`), 'edges', 'phone', 'Practice opens it');
    await answer(p, true);
    check(await p.eval(`document.documentElement.scrollWidth - innerWidth`) <= 1, 'edges', 'phone', 'no sideways scroll');
    check(!errs(p).length, 'edges', 'phone', 'no errors', errs(p)); await p.close();
  }
  { // dark theme and a run that ends early (fewer than 20 questions in the pool)
    const p = await page({ scheme: 'dark' }); const small = index.courses.find(c => c.slug === 'git').lessons[0].id;
    await open(p, '/academy/quiz?course=git', `localStorage.setItem('kd.academy.v1', JSON.stringify({ v: 1, done: { ${JSON.stringify(small)}: 1 }, quiz: {}, tasks: {}, ch: {}, step: {}, last: null }));`);
    await pickScope(p, /finished/); await sleep(200); await click(p, '.qz-start'); await p.waitFor(`!!document.querySelector('.qz-card')`);
    const n = await p.eval(`document.querySelectorAll('.qz-pips li').length`);
    for (let k = 0; k < n; k++) { await answer(p, k % 2 === 0); await next(p); await sleep(150); }
    check(await p.waitFor(`!!document.querySelector('.qz-ring')`, 5000), 'edges', `dark, ${n} questions`, 'a short quiz ends with results');
    check(!errs(p).length, 'edges', 'dark', 'no errors', errs(p)); await p.close();
  }
}

await b.close(); server?.kill();
writeFileSync(join(root, 'e2e-quiz-report.json'), JSON.stringify({ checks, failed: findings.length, findings, secs: Math.round((Date.now() - t0) / 1000) }, null, 2));
console.log(`\ne2e-quiz: ${checks} checks, ${findings.length} failed (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exit(findings.length ? 1 : 0);
