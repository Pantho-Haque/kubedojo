// content/academy/<course>/{index.md, NN-slug.md} -> the Academy's data, at build time. categories.json orders the shelf.
//   index.md: title, order, category, engine, subtitle, description, stages[], practice (a lesson slug)
//   engine (how a lesson is shown):
//     md     (default) NN-slug.md: id (unique across the Academy), title, emoji, stage, quiz[], practice{kind, mission | config}, setup[], format
//            format: html for lessons ported from the tutorial prototype (their bodies are HTML); Markdown otherwise.
//     dojo   (index.md also: playground: app | explorer) like md, plus tasks[] (text, cmd, check{ran,ok,out}, hint) that tick in the one persistent playground beside the lesson;
//            no practice: or sim slot. The html is split into html (the idea) and recap (the "box keep" block).
//            playground: linux has no lesson files: its lessons are linux-dojo's (src/linux/lessons.js, check functions included), turned into
//            cards (idea, scene, turn, check, recap) in linux-dojo's own order. LinuxPlayground runs the checks.
//     go     NN-slug.md: a gothik lesson (steps, quiz, pitfalls, …) in front matter, its hook as the body; index.md names the track.
//            Shown by the Go workbench (src/go), which reads them back as generated/go-curriculum.json.
//     studio index.md lists files: the course's JS modules, run in order, defining COURSE (lessons are card decks with live
//            simulators, so they stay code). title, stages and lessons come from COURSE; shown by the studio engine.
// Returns { index, courses, go, studio, problems }. Any problem fails the build: broken links, bad quizzes, unsafe HTML, unknown practice.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import matter from 'gray-matter';
import { Marked } from 'marked';
import { labCanRun } from '../../src/academy/engine/canrun.js';
import { CMDS as EXPLORER_CMDS } from '../../src/academy/engine/explorerCmds.js';
import { CMDS as LX_CMDS, SKIP as LX_SKIP, parseLine, shellLines, flagParts } from '../../src/linux/commands.js';
import { DOCKER, DOCKER_SKIP } from '../../src/playground/commands.js';
import { KUBE, TOOLS } from '../../src/academy/commands/kube.js';
import { HELM, HELM4, HELM2 } from '../../src/academy/commands/helm.js';
import { TF } from '../../src/academy/commands/terraform.js';
import { GITOPS } from '../../src/academy/commands/gitops.js';
// Each command-line course's dictionary for its "Meet the commands" cards. Shell commands come from the Linux course.
export const COURSE_CMDS = {
  docker: DOCKER,
  kubernetes: { ...KUBE, ...HELM, ...TOOLS, ...DOCKER },
  'helm-2': { ...HELM2, ...HELM, ...KUBE, ...TOOLS },
  'helm-3': { ...HELM, ...KUBE, ...TOOLS },
  'helm-4': { ...HELM, ...HELM4, ...KUBE, ...TOOLS },
  terraform: { ...TF, ...TOOLS },
  cicd: { ...GITOPS, ...KUBE, ...TOOLS, ...DOCKER },
};

// Each DevOps course's simulator subject: Kubernetes opens its lab at /simulate; the dojo courses use it to pick their Explorer subject.
export const SIMULATE = { kubernetes: 'k8s', docker: 'docker', 'helm-3': 'helm', 'helm-4': 'helm4', 'helm-2': 'helm2', terraform: 'terraform', cicd: 'gitops', linux: 'linux' };

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
// the same block the prototype's cmd() helper wrote, so ported and new lessons behave alike
const cmdBlock = code => `<div class="cmd"><pre tabindex="0">${esc(code)}</pre><button type="button" class="copy">Copy</button></div>\n`;

function markdown(src) {
  const md = new Marked({ gfm: true });
  md.use({ renderer: {
    code({ text, lang }) { return !lang || /^(bash|sh|shell|console)$/i.test(lang) ? cmdBlock(text) : `<details class="file" open><summary>📄 ${esc(lang)}</summary><pre tabindex="0">${esc(text)}</pre></details>\n`; },
  } });
  return md.parse(src);
}

// Kubernetes lessons: a command block the Academy's lab can run gets "Set up and try". Its set-up is the lesson's
// setup commands plus every earlier runnable block, replayed in order; then the block's lines wait on the prompt one by one.
function markTries(html, setup) {
  const tries = []; const done = [...setup];
  const out = html.replace(/<div class="cmd"><pre tabindex="0">([\s\S]*?)<\/pre>/g, (m, body) => {
    const lines = unesc(body).split('\n').map(l => l.replace(/\s+#.*$/, '').trim()).filter(l => l && !l.startsWith('#'));
    const run = []; for (const l of lines) { if (!labCanRun(l)) break; run.push(l); } // the lines the lab can run, from the top
    if (!run.length) return m;
    tries.push({ setup: [...done], cmds: run, skipped: lines.length - run.length }); done.push(...run); // the block's own lines stay the learner's to type
    return `<div class="cmd" data-try="${tries.length - 1}"><pre tabindex="0">${body}</pre>`;
  });
  return { html: out, tries };
}

// plain text and a little HTML from the studio's rich text: [[term|label]], `code`, **bold**
export const plain = s => String(s || '').replace(/\[\[([^\]|]+)\|?([^\]]*)\]\]/g, (_, a, b) => b || a);
export const rich = s => esc(plain(s)).replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const paras = b => (Array.isArray(b) ? b : String(b || '').split(/\n\s*\n/)).filter(Boolean).map(p => `<p>${rich(p)}</p>`).join('');
const clip = s => { const t = s.replace(/[`*]/g, '').replace(/\s+/g, ' ').trim(); return t.length > 160 ? t.slice(0, 157).replace(/\s+\S*$/, '') + '…' : t; };

// One dojo task: what to do (text), the command "Show me" types (cmd), and when it ticks (check: ran / ok / out, all AND-ed).
function taskProblems(t) {
  const bad = [], c = t?.check;
  if (!t?.text || !t.cmd) bad.push('needs text and cmd');
  if (!c || typeof c !== 'object') return [...bad, 'needs a check'];
  const keys = Object.keys(c); if (!keys.length || keys.some(k => !['ran', 'ok', 'out'].includes(k))) bad.push('check takes ran, ok and out (at least one)');
  if ('ok' in c && typeof c.ok !== 'boolean') bad.push('check.ok must be true or false');
  for (const k of ['ran', 'out']) if (k in c) { try { new RegExp(c[k]); } catch { bad.push(`check.${k} is not a valid regex`); } }
  return bad;
}

// The Linux course: linux-dojo's lessons as cards in their own order. Text is linux-dojo's markdown-lite: `code` (click → terminal), **bold**, - bullets, > note, ! tip.
const lxInline = t => esc(t).replace(/`([^`]+)`/g, (_, c) => `<code class="put${c.length > 28 ? ' long' : ''}" data-cmd="${c.replace(/"/g, '&quot;')}">${c}</code>`).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const lxMd = t => String(t || '').trim().split(/\n\s*\n/).filter(Boolean).map(p => {
  const lines = p.split('\n');
  if (lines.every(l => /^\s*- /.test(l))) return '<ul>' + lines.map(l => `<li>${lxInline(l.replace(/^\s*- /, ''))}</li>`).join('') + '</ul>';
  if (p.startsWith('> ') || p.startsWith('! ')) return `<div class="box ${p[0] === '>' ? 'note' : 'tip'}">${lxInline(p.slice(2))}</div>`;
  return `<p>${lxInline(p).replace(/\n/g, '<br>')}</p>`;
}).join('');
// "Meet the commands" cards (src/linux/commands.js). Text is markdown-lite like the lessons, plus *italic*.
const cxInline = t => { const codes = []; const s = esc(t).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\uE000${codes.length - 1}\uE000`; }).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*\s][^*]*)\*/g, '<i>$1</i>'); return s.replace(/\uE000(\d+)\uE000/g, (_, i) => `<code class="put${codes[i].length > 28 ? ' long' : ''}" data-cmd="${codes[i].replace(/"/g, '&quot;')}">${codes[i]}</code>`); };
const put = (c, label = c) => `<code class="put${label.length > 28 ? ' long' : ''}" data-cmd="${esc(c).replace(/"/g, '&quot;')}">${esc(label)}</code>`;
const flagHere = (e, f, used) => used.some(u => (flagParts(e, u) || []).includes(f.split(' ')[0])); // the flag explains (part of) a token typed in this step
function cxRows(rows, here, cls = 'cx-flags') { return `<table class="${cls}"><tbody>${rows.map(([k, v]) => `<tr${here(k) ? ' class="cx-here"' : ''}><td><code>${esc(k.replace(/\|/g, ' · '))}</code></td><td>${cxInline(v)}${here(k) ? ' <span class="cx-tag">used here</span>' : ''}</td></tr>`).join('')}</tbody></table>`; }
function cxFull(name, e, use, dict = LX_CMDS, { runs = null, term = true } = {}) {
  const real = (c, o) => term && (o?.real || (runs && !runs(c))); // not in this practice terminal: copy it to your own
  const flags = [...new Set(use.flatMap(u => u.flags))], subs = new Set(use.map(u => u.sub).filter(Boolean));
  const isHere = f => flagHere(e, f, flags), subHere = k => k.split('|').some(x => subs.has(x));
  const fl = e.flags || [], hereF = fl.filter(([f]) => isHere(f)), restF = fl.filter(([f]) => !isHere(f));
  const flagHtml = !fl.length ? '' : hereF.length && restF.length > 2
    ? cxRows(hereF, () => true) + `<details class="cx-more"><summary>${restF.length} more options</summary>${cxRows(restF, () => false)}</details>`
    : cxRows(fl, f => isHere(f));
  return `<section class="cx" id="cx-${esc(name)}">`
    + `<header class="cx-head">${put(term ? 'man ' + name : name + ' --help', name)}<span class="cx-say">${cxInline(e.name)}</span></header>`
    + `<p class="cx-what">${cxInline(e.what)}</p>`
    + `<p class="cx-syn"><span>usage</span><code>${esc(e.use)}</code></p>`
    + (e.sub?.length ? `<p class="cx-h">Subcommands</p>` + cxRows(e.sub, subHere, 'cx-flags cx-sub') : '')
    + (flagHtml ? `<p class="cx-h">Options</p>` + flagHtml : '')
    + (e.ex?.length ? `<p class="cx-h">Try it <small>${term ? 'click to put it on the prompt' : 'click to copy'}</small></p><ul class="cx-ex">${e.ex.map(([c, d, o]) => `<li>${real(c, o) ? `<code class="cx-real${c.length > 28 ? ' long' : ''}">${esc(c)}</code>` : put(c)}<span>${cxInline(d)}${real(c, o) ? ' <span class="cx-tag cx-laptop">on your laptop</span>' : ''}</span></li>`).join('')}</ul>` : '')
    + (e.out ? `<p class="cx-h">Reading the output <small>${esc(e.out.cmd)}</small></p><pre class="cx-out">${esc(e.out.text)}</pre><dl class="cx-keys">${e.out.keys.map(([k, v]) => `<dt>${cxInline(k.includes('`') ? k : '`' + k + '`')}</dt><dd>${cxInline(v)}</dd>`).join('')}</dl>` : '')
    + (e.trap ? `<div class="box tip cx-trap"><b>Watch out.</b> ${cxInline(e.trap)}</div>` : '')
    + (e.also?.length ? `<p class="cx-also">Related: ${e.also.map(a => dict[a] ? (term ? put('man ' + a, a) : `<code>${esc(a)}</code>`) : `<code>${esc(a)}</code>`).join(' ')}</p>` : '')
    + `</section>`;
}
// One card per "try" step that brings commands, flags or subcommands the course has not explained yet (met: name → { at, flags, subs }).
// The Docker course passes its own dictionary; shell commands it uses (`shell`: name → the Linux lesson that explains them) are linked, not repeated.
function cxCard(use, met, lessonTitle, lessonId, { dict = LX_CMDS, skip = LX_SKIP, shell = null, runs = null, term = true } = {}) {
  const man = n => term ? put('man ' + n, n) : put(n + ' --help', n);
  const sh = new Map(); if (shell) use = use.filter(u => { if (dict[u.cmd]) return true; if (shell.has(u.cmd)) sh.set(u.cmd, shell.get(u.cmd)); return false; });
  const by = new Map(); for (const u of use) { if (skip[u.cmd] || !dict[u.cmd]) continue; if (!by.has(u.cmd)) by.set(u.cmd, []); by.get(u.cmd).push(u); }
  const fresh = [], again = [], known = [], freshN = [], againN = [];
  for (const [name, us] of by) {
    const e = dict[name], m = met.get(name);
    if (!m) { freshN.push(name); fresh.push(cxFull(name, e, us, dict, { runs, term })); met.set(name, { at: lessonId, title: lessonTitle, flags: new Set(us.flatMap(u => u.flags)), subs: new Set(us.map(u => u.sub).filter(Boolean)) }); continue; }
    const nf = [...new Set(us.flatMap(u => u.flags))].filter(f => !m.flags.has(f)), ns = [...new Set(us.map(u => u.sub).filter(Boolean))].filter(s => !m.subs.has(s));
    nf.forEach(f => m.flags.add(f)); ns.forEach(s => m.subs.add(s));
    const rows = [...(e.sub || []).filter(([k]) => k.split('|').some(x => ns.includes(x))), ...(e.flags || []).filter(([f]) => flagHere(e, f, nf))];
    if (rows.length) againN.push(name), again.push(`<section class="cx cx-mini"><header class="cx-head">${man(name)}<span class="cx-say">${cxInline(e.what.split(/(?<=\.)\s/)[0])} <span class="cx-met">Met in ${m.at === lessonId ? 'this lesson' : `<a href="#" data-go="${esc(m.at)}">${esc(m.title)}</a>`}.</span></span></header><p class="cx-h">New here</p>${cxRows(rows, () => true)}</section>`);
    else known.push(name);
  }
  if (!fresh.length && !again.length && !sh.size) return null;
  const list = ns => ns.map(n => `<code>${esc(n)}</code>`).join(', ');
  const html = `<h2>${fresh.length ? 'Meet ' + list(freshN) : again.length ? 'New tricks: ' + list(againN) : 'Shell commands in this lesson'}</h2>`
    + `<p class="cx-lead">${fresh.length ? 'Before you type, here is each command: where its name comes from, what it does, and the options you are about to use (marked <span class="cx-tag">used here</span>).' : 'Commands you already know, with options you have not used yet.'} ${term ? 'Click an example to put it on the prompt.' : 'Click an example to copy it, then run it on your own cluster.'} ${freshN[0] || againN[0] ? (term ? `Forgot one later? Type ${put('man ' + (freshN[0] || againN[0]))} in the terminal.` : `Every command lists all its options with ${put((freshN[0] || againN[0]) + ' --help')}.`) : ''}</p>`
    + fresh.join('') + (fresh.length && again.length ? `<h3 class="cx-sub-h">New tricks for ${list(againN)}</h3>` : '') + again.join('')
    + (known.length ? `<p class="cx-also">Also in this step, met before: ${known.map(n => man(n)).join(' ')}</p>` : '')
    + (sh.size ? `<p class="cx-also">Shell commands here, explained in the Linux course: ${[...sh].map(([n, m]) => `<a href="#" data-go="${esc(m.at)}" title="${esc(m.title)}"><code>${esc(n)}</code></a>`).join(' ')}.${term ? ` Or type ${put('man ' + [...sh.keys()][0])} in the terminal.` : ''}</p>` : '');
  return { k: 'ref', html };
}
function linux(problems) {
  const file = new URL('../../src/linux/lessons.js', import.meta.url);
  let L; try { L = vm.runInNewContext(readFileSync(file, 'utf8').replace(/^export .*$/m, '') + '\n;({ MODULES, LESSONS })', {}); } catch (e) { problems.push(`linux: src/linux/lessons.js does not run: ${e.message}`); return null; }
  const met = new Map(); // commands the course has explained so far, in lesson order
  const lessons = L.LESSONS.map(l => {
    const tasks = [], quiz = [], at = `linux/${l.id}`; let recap = ''; let pending = []; // commands shown in an idea card, explained before the next task
    const usesOf = lines => lines.flatMap(x => parseLine(x));
    const h2 = h => h ? `<h2>${lxInline(h)}</h2>` : '';
    const cards = l.steps.flatMap(s => {
      if (s.t === 'read' && s.code) pending.push(...usesOf(shellLines(s.code, 'code')));
      const ref = s.t === 'try' ? cxCard([...pending, ...usesOf(s.tasks.flatMap(t => shellLines(t.cmd)))], met, l.title, l.id) : s.t === 'recap' ? cxCard([...pending, ...usesOf((s.cheat || []).flatMap(c => shellLines(c[0])))], met, l.title, l.id) : null;
      if (s.t === 'try' || s.t === 'recap') pending = [];
      const card = step(s); return ref && card ? [ref, card] : card ? [card] : [];
    });
    function step(s) {
      if (s.t === 'read') return { k: 'idea', html: h2(s.h) + lxMd(s.body) + (s.analogy ? `<div class="box note"><b>Think of it like this.</b> ${lxInline(s.analogy)}</div>` : '') + (s.code ? cmdBlock(s.code.split('\n').map(x => x.replace(/^\$ /, '')).join('\n')) : '') };
      if (s.t === 'viz') return { k: 'scene', html: h2(s.h) + lxMd(s.body), scene: { h: s.h, size: s.size, nodes: s.nodes, edges: s.edges, frames: s.frames, predict: s.predict } };
      if (s.t === 'try') { const from = tasks.length; for (const t of s.tasks) { if (!t.text || !t.cmd || typeof t.check !== 'function') problems.push(`${at}: every task needs text, cmd and a check function`); tasks.push({ text: t.text, cmd: t.cmd, ...(t.hint && { hint: t.hint }) }); } return { k: 'turn', html: h2(s.h) + lxMd(s.body), from, to: tasks.length }; }
      if (s.t === 'quiz') { quiz.push({ q: lxInline(s.q), options: s.options.map(lxInline), answer: s.answer, why: lxInline(s.why), ...(s.whyNot && { whyNot: Object.fromEntries(Object.entries(s.whyNot).map(([k, v]) => [k, lxInline(v)])) }) }); return { k: 'check', qi: quiz.length - 1 }; }
      if (s.t === 'recap') { recap = `<ul>${(s.points || []).map(p => `<li>${lxInline(p)}</li>`).join('')}</ul>` + (s.cheat?.length ? `<table class="dj-cheat"><tbody>${s.cheat.map(([c, d]) => `<tr><td><code class="put" data-cmd="${esc(c).replace(/"/g, '&quot;')}">${esc(c)}</code></td><td>${lxInline(d)}</td></tr>`).join('')}</tbody></table>` : ''); return { k: 'recap' }; }
      problems.push(`${at}: unknown step type "${s.t}"`); return null;
    }
    const stage = L.MODULES.findIndex(m => m.n === l.mod); if (stage < 0) problems.push(`${at}: module "${l.mod}" is not declared`);
    return { id: l.id, slug: l.id, title: l.title, emoji: '', stage, description: clip('By the end you can ' + l.goal), html: cards.find(c => c.k === 'idea')?.html || '', quiz, practice: null, tries: [], tasks, recap, cards, mins: l.mins };
  });
  return { stages: L.MODULES.map(m => m.title), lessons, met };
}

// A studio course with a command dictionary (COURSE.commands): every entry is complete, every "cmds" card names real entries,
// and every command and flag a terminal playground types (goal solutions, Try chips) is explained in that lesson's cmds card.
// The span logic matches cmdSpans() in src/academy/studio/engine.js.
export function checkCommands(C, slug, problems) {
  const D = C.commands, keys = Object.keys(D).sort((a, b) => b.length - a.length), at = m => problems.push(`${slug}: ${m}`);
  const re = k => new RegExp(D[k].match || '(^|[\\s|;&(])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[\\s=])', 'g');
  const flagNames = spec => String(spec).split(/[\s,|]+/).filter(x => /^-/.test(x)).map(x => x.replace(/[=[].*$/, ''));
  const spans = line => { const hits = []; for (const k of keys) { const r = re(k); let m; while ((m = r.exec(line))) { const st = m.index + m[0].length - m[0].trimStart().length, en = m.index + m[0].length; if (!hits.some(x => st < x.en && en > x.st)) hits.push({ k, st, en }); if (!m[0].length) r.lastIndex++; } } hits.sort((x, y) => x.st - y.st); return hits.map((x, i) => ({ k: x.k, flags: line.slice(x.en, i + 1 < hits.length ? hits[i + 1].st : line.length).replace(/'[^']*'|"[^"]*"/g, ' ').split(/\s+/).filter(t => /^--?[A-Za-z]/.test(t)).map(t => t.replace(/=.*$/, '')) })); };
  const listed = new Set();
  for (const [k, e] of Object.entries(D)) {
    for (const f of ['name', 'what', 'use', 'ex', 'trap']) if (!e[f] || (Array.isArray(e[f]) && !e[f].length)) at(`command "${k}" has no ${f}`);
    for (const a of e.also || []) if (!D[a]) at(`command "${k}" links to unknown "${a}"`);
    if (e.match) try { new RegExp(e.match); } catch { at(`command "${k}" has a bad match regex`); }
  }
  for (const m of C.modules) for (const l of m.lessons) {
    const card = l.cards.find(c => c.t === 'cmds'), here = new Set(card ? card.list : []);
    for (const k of here) { if (!D[k]) at(`${l.id}: cmds card lists unknown "${k}"`); listed.add(k); }
    for (const c of l.cards) if (c.t === 'play' && c.kind === 'terminal') {
      const lines = [...(c.goals || []).flatMap(g => (g.solve || []).filter(x => typeof x === 'string')), ...(c.try || [])].filter(x => !/^(man|tldr)\b/.test(x));
      if (lines.length && !card) at(`${l.id}: the terminal playground needs a "cmds" card`);
      for (const line of lines) {
        const sp = spans(line); if (!sp.length) at(`${l.id}: no dictionary entry explains "${line}"`);
        for (const { k, flags } of sp) {
          if (!here.has(k)) at(`${l.id}: "${k}" (in "${line}") is not in the lesson's cmds card`);
          const known = new Set((D[k].flags || []).flatMap(([f]) => flagNames(f)));
          for (const f of flags) if (!known.has(f)) at(`${l.id}: flag ${f} of "${k}" is used but not explained`);
        }
      }
    }
  }
  for (const k of Object.keys(D)) if (!listed.has(k)) at(`command "${k}" is in no lesson's cmds card`);
}

// A studio course: run its modules (data and pure functions, no DOM) to read COURSE.
function studio(dir, slug, meta, problems) {
  const files = meta.files || []; if (!files.length) { problems.push(`${slug}/index.md: a studio course lists its files`); return null; }
  let src; try { src = files.map(f => readFileSync(join(dir, slug, f), 'utf8')).join('\n;\n'); } catch (e) { problems.push(`${slug}: ${e.message}`); return null; }
  let C; try { C = vm.runInNewContext(src + '\n;COURSE', { console }); } catch (e) { problems.push(`${slug}: the course modules do not run: ${e.message}`); return null; }
  if (!C?.id || !C.title || !Array.isArray(C.modules)) { problems.push(`${slug}: COURSE needs id, title and modules`); return null; }
  if (C.commands) checkCommands(C, slug, problems);
  const lessons = C.modules.flatMap((m, stage) => m.lessons.map(l => {
    const read = l.cards.find(c => c.t === 'read');
    const html = l.cards.map(c => c.t === 'read' ? (c.h ? `<h2>${rich(c.h)}</h2>` : '') + paras(c.body) : c.t === 'recap' ? `<ul>${(c.points || []).map(p => `<li>${rich(p)}</li>`).join('')}</ul>` : '').join('');
    return { id: l.id, slug: l.id, title: l.title, emoji: '', stage, description: clip(plain(l.goal ? 'Learn to ' + l.goal : read ? String(read.body) : l.title)), html, quiz: [], practice: null, tries: [], quizN: l.cards.filter(c => c.t === 'quiz').length };
  }));
  return { course: { title: C.title, subtitle: C.subtitle, description: C.tagline || C.subtitle, stages: C.modules.map(m => m.title), practice: null, ...(C.modules.some(m => m.project) ? { project: true } : {}) }, lessons,
    module: `/* eslint-disable */\n// Generated from content/academy/${slug}/ (${files.join(', ')}) by scripts/build-academy.mjs. Do not edit.\n${src}\nexport default COURSE;\n` };
}

export function buildAcademy(dir, hints = {}) {
  const problems = []; const courses = []; const full = {}; const ids = new Map(); const goLessons = []; const modules = {};
  let categories = []; try { categories = JSON.parse(readFileSync(join(dir, 'categories.json'), 'utf8')); } catch { problems.push('categories.json: missing or not valid JSON'); }
  const catAt = new Map(categories.map((c, i) => [c.id, i]));
  let lx; const linuxCourse = () => (lx ??= linux(problems)); const metIn = {}; // the Docker course links shell commands to the Linux lesson that explains them
  const dirs = readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  for (const slug of dirs) {
    const where = f => `${slug}/${f}`;
    let meta; try { meta = matter(readFileSync(join(dir, slug, 'index.md'), 'utf8')).data; } catch { problems.push(`${slug}: missing index.md`); continue; }
    const engine = meta.engine || 'md';
    if (!['md', 'dojo', 'go', 'studio'].includes(engine)) { problems.push(`${where('index.md')}: unknown engine "${engine}"`); continue; }
    if ((engine === 'md' || engine === 'dojo') && !SIMULATE[slug]) { problems.push(`${slug}: unknown course folder (add it to SIMULATE)`); continue; }
    if (!catAt.has(meta.category)) problems.push(`${where('index.md')}: category "${meta.category}" is not in categories.json`);
    if (engine === 'dojo' && !['app', 'explorer', 'linux'].includes(meta.playground)) problems.push(`${where('index.md')}: a dojo course needs playground: app, explorer or linux`);
    const base = { slug, order: meta.order, category: meta.category, engine, simulate: SIMULATE[slug] || null, ...(engine === 'dojo' && { playground: meta.playground }) };
    if (engine === 'studio') {
      const s = studio(dir, slug, meta, problems); if (!s) continue;
      for (const l of s.lessons) { if (ids.has(l.id)) problems.push(`${slug}: lesson id "${l.id}" is already used by ${ids.get(l.id).course}`); ids.set(l.id, { course: slug, slug: l.slug }); l._go = []; l._at = slug; }
      modules[slug] = s.module; courses.push({ ...base, ...s.course, lessons: s.lessons }); continue;
    }
    if (engine === 'dojo' && meta.playground === 'linux') {
      const s = linuxCourse(); if (!s) continue;
      for (const l of s.lessons) { if (ids.has(l.id)) problems.push(`linux: lesson id "${l.id}" is already used by ${ids.get(l.id).course}`); ids.set(l.id, { course: slug, slug: l.slug }); l._go = []; l._at = slug; }
      courses.push({ ...base, title: meta.title, subtitle: meta.subtitle, description: meta.description, stages: s.stages, practice: s.lessons[0]?.slug || null, lessons: s.lessons }); continue;
    }
    for (const k of ['title', 'order', 'subtitle', 'description', 'stages', engine === 'go' ? 'track' : 'practice']) if (meta[k] == null) problems.push(`${where('index.md')}: missing ${k}`);
    const lessons = [];
    for (const f of readdirSync(join(dir, slug)).filter(f => /^\d\d-[\w-]+\.md$/.test(f)).sort()) {
      const { data, content } = matter(readFileSync(join(dir, slug, f), 'utf8'));
      const ls = f.replace(/^\d\d-/, '').replace(/\.md$/, ''); const at = where(f);
      if (!data.id || !data.title) { problems.push(`${at}: needs id and title`); continue; }
      if (ids.has(data.id)) problems.push(`${at}: id "${data.id}" is already used by ${ids.get(data.id).course}`);
      ids.set(data.id, { course: slug, slug: ls });
      if (!Number.isInteger(data.stage) || data.stage < 0 || data.stage >= (meta.stages || []).length) problems.push(`${at}: stage ${data.stage} is not one of the course's stages`);
      if (engine === 'go') {
        const { stage, ...lesson } = data; const hook = content.trim();
        if (lesson.track !== meta.track) problems.push(`${at}: track ${lesson.track} is not the course's track ${meta.track}`);
        goLessons.push({ ...lesson, hook });
        const html = `<p>${rich(hook)}</p>` + (lesson.goals?.length ? `<ul>${lesson.goals.map(g => `<li>${rich(g)}</li>`).join('')}</ul>` : '');
        lessons.push({ id: data.id, slug: ls, title: data.title, emoji: '', stage, description: clip(hook), html, quiz: [], practice: null, tries: [], quizN: (lesson.quiz || []).length, _go: [], _at: at });
        continue;
      }
      let html = data.format === 'html' ? content.trim() : markdown(content);
      if (/<script\b|\son[a-z]+\s*=|javascript:/i.test(html)) problems.push(`${at}: scripts and inline event handlers are not allowed in lessons`);
      const quiz = data.quiz || [];
      quiz.forEach((q, i) => { if (!q.q || !Array.isArray(q.options) || q.options.length < 2 || !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length || !q.why) problems.push(`${at}: quiz question ${i + 1} needs q, 2+ options, an answer index, and why`); });
      const p = data.practice || null;
      if (p) {
        if (p.kind !== 'k8s') problems.push(`${at}: unknown practice kind "${p.kind}" (only Kubernetes lessons embed a sim; the other DevOps courses use dojo tasks)`);
        else if (!html.includes('data-sim')) problems.push(`${at}: practice needs a <div data-sim></div> slot in the body`);
      }
      let tasks, recap, ref;
      if (engine === 'dojo') {
        if (p || /data-([a-z]+-)?sim\b/.test(html)) problems.push(`${at}: a dojo lesson has no practice: and no simulator slot; use tasks`);
        tasks = data.tasks || []; if (!Array.isArray(tasks)) { problems.push(`${at}: tasks must be a list`); tasks = []; }
        tasks.forEach((t, i) => problems.push(...taskProblems(t).map(m => `${at}: task ${i + 1} ${m}`)));
        if (meta.playground === 'explorer') {
          const list = EXPLORER_CMDS[SIMULATE[slug]];
          const allowed = Array.isArray(list) ? new Set(list.map(c => c[1])) : new Set();
          tasks.forEach((t, i) => { if (t?.cmd && !allowed.has(t.cmd)) problems.push(`${at}: task ${i + 1} cmd "${t.cmd}" is not in Explorer CMDS for ${slug}`); });
        }
        html = html.replace(/<div class="box keep">(?:<div class="tag">[^<]*<\/div>)?([\s\S]*?)<\/div>\n?/, (_, r) => { recap = r; return ''; });
      }
      if (COURSE_CMDS[slug]) { // "Meet the commands": the commands of the tasks and the command blocks, before Your turn (dojo) or before the first command block (article)
        const blocks = [...html.matchAll(/<div class="cmd"><pre[^>]*>([\s\S]*?)<\/pre>/g)].map(m => unesc(m[1].replace(/<[^>]+>/g, '')));
        const dict = COURSE_CMDS[slug], lines = [...(tasks || []).flatMap(t => shellLines(t.cmd || '')), ...blocks.flatMap(b => shellLines(b))];
        const allowed = meta.playground === 'explorer' && new Set((EXPLORER_CMDS[SIMULATE[slug]] || []).map(c => c[1]));
        ref = cxCard(lines.flatMap(l => parseLine(l, { ...LX_CMDS, ...dict })), metIn[slug] ??= new Map(), data.title, data.id, { dict, skip: { ...LX_SKIP, ...DOCKER_SKIP }, shell: linuxCourse()?.met, term: engine === 'dojo', runs: allowed && (c => allowed.has(c)) })?.html;
      }
      let tries = [];
      if (slug === 'kubernetes') ({ html, tries } = markTries(html, data.setup || []));
      const go = [...html.matchAll(/data-go="([^"]+)"/g)].map(m => m[1]);
      // a plain-text summary for the page description: the lesson's first sentence or two
      const text = html.replace(/<div class="tag">[^<]*<\/div>/g, ' ').replace(/<(h2|pre|details|button)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, m => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }[m] || ' ')).replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
      const description = text.length > 160 ? text.slice(0, 157).replace(/\s+\S*$/, '') + '…' : text;
      if (ref && engine === 'md') { const at = html.indexOf('<div class="cmd"'), h = html.lastIndexOf('<h2', at); html = html.slice(0, h < 0 ? at : h) + `<div class="cx-card">${ref}</div>` + html.slice(h < 0 ? at : h); ref = null; }
      lessons.push({ id: data.id, slug: ls, title: data.title, emoji: data.emoji || '', stage: data.stage, description, html, quiz, practice: p, tries, ...(engine === 'dojo' && { tasks, recap: recap || '', ...(ref && { ref }) }), _go: go, _at: at });
    }
    if ((engine === 'md' || engine === 'dojo') && !lessons.some(l => l.slug === meta.practice)) problems.push(`${where('index.md')}: practice lesson "${meta.practice}" does not exist`);
    courses.push({ ...base, title: meta.title, subtitle: meta.subtitle, description: meta.description, stages: meta.stages, practice: meta.practice || null, ...(engine === 'go' && { track: meta.track }), lessons });
  }
  courses.sort((a, b) => catAt.get(a.category) - catAt.get(b.category) || a.order - b.order);
  // links between lessons point at lesson ids; resolve them, and fail on any that lead nowhere
  for (const c of courses) for (const l of c.lessons) { for (const id of l._go) if (!ids.has(id)) problems.push(`${l._at}: data-go="${id}" points at no lesson`); delete l._go; delete l._at; }
  // the playground's hint links must land on real lessons
  const routes = new Set(courses.flatMap(c => [`/academy/${c.slug}`, ...c.lessons.map(l => `/academy/${c.slug}/${l.slug}`)]));
  for (const [sec, h] of Object.entries(hints)) for (const [, href] of h.links) if (!routes.has(href.replace(/#(practice|quiz)$/, ''))) problems.push(`playground hint "${sec}": ${href} is not an Academy lesson`);

  const index = { categories, courses: courses.map(({ lessons, ...c }) => ({ ...c, lessons: lessons.map(l => ({ id: l.id, slug: l.slug, title: l.title, emoji: l.emoji, stage: l.stage, quiz: l.quizN ?? l.quiz.length, practice: l.practice?.kind || null, tries: l.tries.length, ...(l.tasks && { tasks: l.tasks.length }) })) })) };
  for (const c of courses) full[c.slug] = { slug: c.slug, lessons: Object.fromEntries(c.lessons.map(l => { delete l.quizN; return [l.slug, l]; })) };
  return { index, courses: full, go: goLessons, studio: modules, problems };
}
