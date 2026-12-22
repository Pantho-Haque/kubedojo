// End-to-end suite for "click any terminal output line to explain it" (src/terminal/terminal.js + src/terminal/explain), in headless Chrome.
// One terminal of every kind: the /app playground, a dojo lab (Docker), the Linux lab, an Explorer lab (Terraform), and studio terminals
// in a shadow root (Git, PostgreSQL). On each, at desktop and phone width:
//   click   clicking output lines opens the panel inside the terminal, explained (not "No explanation"), table rows show columns
//   keys    Alt+↑ at the prompt lands on the last output line, ↑ moves, Enter explains, Esc closes and gives the prompt back
//   go      the Go courses' console: a panicking program's every line explains, click again closes, Enter and Esc work
//   other   selecting text does not open it, Ctrl-L clears it, a click on the command line or empty space does not open it,
//           the panel stays inside the terminal, no page errors
//   usage: npm run build && node scripts/e2e-explain.mjs   (BASE=http://localhost:5173 for a dev server). Writes e2e-explain-report.json.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { deflateRawSync } from 'node:zlib';
import { launch } from './browser.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const PORT = 4189;
const base = process.env.BASE || `http://localhost:${PORT}`;
const server = process.env.BASE ? null : spawn('node', [join(root, 'scripts/serve.mjs'), String(PORT)], { stdio: 'ignore' });
if (server) await new Promise(r => setTimeout(r, 800));
const index = JSON.parse(readFileSync(join(root, 'src/academy/generated/index.json'), 'utf8'));
const studioCard = (slug, id, kind = 'terminal') => {
  const C = vm.runInNewContext(readFileSync(join(root, 'src/academy/generated/studio', slug + '.js'), 'utf8').replace(/^export default COURSE;$/m, '') + '\n;COURSE', {});
  const L = C.modules.flatMap(m => m.lessons).find(l => l.id === id); const at = L.cards.findIndex(c => c.t === 'play' && c.kind === kind);
  return `/academy/${slug}/${index.courses.find(c => c.slug === slug).lessons.find(l => l.id === id).slug}#c${at}`;
};
const PAGES = [
  ['/app playground', '/app', ['kubectl get pods -A', 'kubectl get nodes']],
  ['docker lab', '/academy/docker/life', ['docker ps -a', 'docker images']],
  ['linux lab', '/academy/linux/zsh-home', ['ls -l /etc', 'ps aux']],
  ['terraform lab', '/academy/terraform/bridge', ['terraform version', 'terraform plan']],
  ['git studio', studioCard('git', 'git-objects'), ['git init', 'git status']],
  ['postgres studio', studioCard('postgres', 'pg-heap'), ['CREATE TABLE t (id int);', 'SELECT 1 AS one;']],
];

const b = await launch(); const findings = []; let checks = 0; const t0 = Date.now();
const fail = (where, what, detail = '') => { findings.push({ where, what, detail: String(detail).slice(0, 300) }); console.log(`FAIL ${where}: ${what}${detail ? '  ' + String(detail).slice(0, 200) : ''}`); };
const check = (cond, where, what, detail) => { checks++; if (!cond) fail(where, what, detail); return !!cond; };
const NOISE = /favicon|\/api\/|request failed: .*Fetch|ERR_ABORTED/;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// the terminal on the page: in the document, or in a studio course's shadow root
const T = `(() => { const r = document.querySelector('.ac-studio-host')?.shadowRoot; return [...document.querySelectorAll('.kt'), ...(r ? r.querySelectorAll('.kt') : [])].find(k => k.offsetParent !== null) || null; })()`;
const key = async (p, k, o = {}) => { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, ...o }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, ...o }); await sleep(200); };
const K = { Enter: { code: 'Enter', windowsVirtualKeyCode: 13 }, Escape: { code: 'Escape', windowsVirtualKeyCode: 27 }, ArrowUp: { code: 'ArrowUp', windowsVirtualKeyCode: 38 } };
async function clickAt(p, expr) {
  const r = await p.eval(`(() => { const n = ${expr}; if (!n) return null; n.scrollIntoView({ block: 'center', behavior: 'instant' }); const b = n.getClientRects()[0] || n.getBoundingClientRect(); return { x: b.left + Math.min(40, b.width / 2), y: b.top + b.height / 2 }; })()`);
  if (!r) return false;
  for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await sleep(700); return true;
}
const panel = p => p.eval(`(() => { const t = ${T}; const x = t?.querySelector('.kt-x'); if (!x) return null; const a = x.getBoundingClientRect(), k = t.getBoundingClientRect(); return { text: x.textContent, rows: x.querySelectorAll('.kt-x-t tr').length, inside: a.top >= k.top - 1 && a.bottom <= k.bottom + 1 && a.left >= k.left - 1 && a.right <= k.right + 1 }; })()`);

for (const [w, h, mobile, tag] of [[1440, 900, false, 'desktop'], [390, 844, true, 'phone']]) {
  const p = await b.newPage({ width: w, height: h, mobile });
  for (const [name, url, cmds] of PAGES.filter(([n]) => !mobile || !/lab$/.test(n))) { // phones show a dojo lab's terminal behind a tab: the desktop run covers them
    const where = `${tag} ${name}`;
    await p.goto(base + '/', { wait: 300 }); await p.eval(`(() => { try { localStorage.clear(); localStorage.setItem('k8s-playground:tour:v1', '1'); } catch (e) {} })()`); // the /app first-visit tour would cover the terminal
    await p.goto(base + url, { wait: 2500 });
    if (!check(await p.waitFor(`!!${T}?.querySelector('.kt-in')`, 20000), where, 'a terminal is on the page')) continue;
    for (const c of cmds) {
      await p.eval(`${T}.querySelector('.kt-in').focus()`); await p.send('Input.insertText', { text: c }); await key(p, 'Enter', K.Enter); await sleep(900);
    }
    const n = await p.eval(`[...${T}.querySelectorAll('.kt-out .kt-ln:not(.kt-cmd)')].filter(x => x.textContent.trim()).length`);
    if (!check(n > 0, where, 'the commands printed output')) continue;
    // click: every output line of the last two commands (up to 12)
    const idx = await p.eval(`(() => { const all = [...${T}.querySelectorAll('.kt-out .kt-ln')]; let k = all.length - 1, cmds = 0; while (k > 0 && cmds < 2) { if (all[k].classList.contains('kt-cmd')) cmds++; k--; } return all.map((x, i) => i).filter(i => i > k && !all[i].classList.contains('kt-cmd') && all[i].textContent.trim()).slice(-12); })()`);
    let explained = 0;
    for (const i of idx) {
      await p.eval(`${T}.querySelector('.kt-x-close')?.click()`); // the panel under one line can cover the next
      await clickAt(p, `${T}.querySelectorAll('.kt-out .kt-ln')[${i}]`);
      const x = await panel(p); if (!x) { fail(where, `line ${i}: no panel`); continue; }
      checks++; if (!/No explanation for this line/.test(x.text)) explained++; else fail(where, `line ${i} is not explained`, await p.eval(`${T}.querySelectorAll('.kt-out .kt-ln')[${i}].textContent`));
      check(x.inside, where, `line ${i}: the panel stays inside the terminal`);
      check(await p.eval(`!!${T}.querySelector('.kt-ln-x')`), where, `line ${i}: the explained line is marked`);
    }
    check(explained > 0, where, 'at least one line explained');
    // Esc closes and the prompt has focus again
    await clickAt(p, `[...${T}.querySelectorAll('.kt-out .kt-ln:not(.kt-cmd)')].filter(x => x.textContent.trim()).pop()`);
    await p.eval(`${T}.querySelector('.kt-in').focus()`); await key(p, 'Escape', K.Escape);
    check(!(await panel(p)), where, 'Esc at the prompt closes the panel');
    // keyboard: Alt+↑ lands on the last output line, ↑ moves up, Enter explains, Esc returns to the prompt
    await p.eval(`${T}.querySelector('.kt-in').focus()`); await key(p, 'ArrowUp', { ...K.ArrowUp, modifiers: 1 });
    const nav = await p.eval(`(() => { const t = ${T}; const a = t.getRootNode().activeElement; return { on: !!a?.classList?.contains('kt-ln-nav'), text: a?.textContent || '' }; })()`);
    check(nav.on, where, 'Alt+↑ moves focus to an output line');
    await key(p, 'ArrowUp', K.ArrowUp);
    const moved = await p.eval(`${T}.getRootNode().activeElement?.textContent || ''`);
    check(idx.length < 2 || moved !== nav.text, where, '↑ moves to the line above');
    await key(p, 'Enter', K.Enter); await sleep(500);
    check(!!(await panel(p)), where, 'Enter explains the focused line');
    await key(p, 'Escape', K.Escape);
    check(!(await panel(p)) && await p.eval(`${T}.getRootNode().activeElement === ${T}.querySelector('.kt-in')`), where, 'Esc closes and gives the prompt back');
    // a click on the command line, or selecting text, does not open it
    await clickAt(p, `[...${T}.querySelectorAll('.kt-out .kt-cmd')].pop()`);
    check(!(await panel(p)), where, 'clicking a command line does not open the panel');
    await p.eval(`(() => { const n = [...${T}.querySelectorAll('.kt-out .kt-ln:not(.kt-cmd)')].filter(x => x.textContent.trim()).pop(); const r = document.createRange(); r.selectNodeContents(n); getSelection().removeAllRanges(); getSelection().addRange(r); n.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, composed: true, button: 0 })); })()`);
    await sleep(500); check(!(await panel(p)), where, 'selecting text does not open the panel'); await p.eval(`getSelection().removeAllRanges()`);
    // Ctrl-L clears the screen and the panel
    await clickAt(p, `[...${T}.querySelectorAll('.kt-out .kt-ln:not(.kt-cmd)')].filter(x => x.textContent.trim()).pop()`);
    await p.eval(`${T}.querySelector('.kt-in').focus()`); await key(p, 'l', { code: 'KeyL', windowsVirtualKeyCode: 76, modifiers: 2 });
    check(!(await panel(p)), where, 'Ctrl-L closes the panel');
    const errs = p.errors.filter(e => !NOISE.test(e)); check(!errs.length, where, 'no page errors', errs.join(' | '));
  }
  await p.close();
}
// The Go courses' console (src/go/components/workbench/Console.tsx): run a program that prints, then panics; every line explains.
const GO = 'package main\n\nimport "fmt"\n\nfunc main() {\n\ts := []int{1, 2, 3}\n\tfmt.Println("start")\n\tfmt.Println(s[5])\n}\n';
const goUrl = '/go/playground#src=' + deflateRawSync(GO).toString('base64url');
const GX = `document.querySelector('.go-x')`;
for (const [w, h, mobile, tag] of [[1440, 900, false, 'desktop'], [390, 844, true, 'phone']]) {
  const p = await b.newPage({ width: w, height: h, mobile }), where = `${tag} go console`;
  await p.goto(base + goUrl, { wait: 2500 });
  if (!check(await p.waitFor(`!!document.querySelector('#run-btn')`, 20000), where, 'the Go playground has a Run button')) { await p.close(); continue; }
  await p.eval(`document.querySelector('#run-btn').click()`);
  if (!check(await p.waitFor(`/exit status 2/.test(document.querySelector('#console-body')?.textContent || '')`, 60000), where, 'the program ran to its panic', await p.eval(`document.querySelector('#console-body')?.textContent`))) { await p.close(); continue; }
  await p.eval(`document.querySelector('#console')?.scrollIntoView({ block: 'center', behavior: 'instant' })`);
  const lines = await p.eval(`[...document.querySelectorAll('#console-body .ln')].map(x => x.textContent.trim())`);
  check(lines.length >= 6, where, 'the output is split into clickable lines', lines.join(' ⏎ '));
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i]) continue;
    await p.eval(`${GX}?.querySelector('.go-x-close')?.click()`); await sleep(200);
    await clickAt(p, `document.querySelectorAll('#console-body .ln')[${i}]`);
    const x = await p.eval(`(() => { const x = ${GX}; if (!x) return null; const a = x.getBoundingClientRect(), k = document.querySelector('#console').getBoundingClientRect(); return { text: x.textContent, inside: a.top >= k.top - 1 && a.top < k.bottom - 20 }; })()`);
    if (!check(!!x, where, `line ${i} (${lines[i]}) opens the panel`)) continue;
    check(!/no explanation yet/.test(x.text), where, `line ${i} is explained`, lines[i]);
    check(x.inside, where, `line ${i}: the panel shows inside the console`);
    check(await p.eval(`!!document.querySelector('#console-body .ln-x')`), where, `line ${i}: the explained line is marked`);
  }
  const t = await p.eval(`${GX}?.textContent || ''`); check(/exit status 2/.test(t) || /panic/.test(t), where, 'the last line explains the exit status', t);
  await clickAt(p, `document.querySelectorAll('#console-body .ln')[0]`); await clickAt(p, `document.querySelectorAll('#console-body .ln')[0]`);
  check(!(await p.eval(`!!${GX}`)), where, 'clicking the explained line again closes the panel');
  await p.eval(`document.querySelectorAll('#console-body .ln')[1].focus()`); await key(p, 'Enter', K.Enter); await sleep(300);
  check(await p.eval(`!!${GX}`), where, 'Enter on a focused line explains it');
  await key(p, 'Escape', K.Escape);
  check(!(await p.eval(`!!${GX}`)), where, 'Esc closes the panel');
  const errs = p.errors.filter(e => !NOISE.test(e)); check(!errs.length, where, 'no page errors', errs.join(' | '));
  await p.close();
}
await b.close(); server?.kill();
writeFileSync(join(root, 'e2e-explain-report.json'), JSON.stringify({ checks, findings }, null, 1));
console.log(`\ne2e-explain: ${checks} checks, ${findings.length} failed (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exit(findings.length ? 1 : 0);
