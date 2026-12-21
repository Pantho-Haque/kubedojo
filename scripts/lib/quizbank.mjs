// The Quiz arena's question bank: every gradable quiz question of every course, in one shape, with the playground to practise in.
// Built from the same sources as the lessons (build-academy.mjs), so a question can never drift from its lesson.
//   question: { id, l: lesson id, t: 'mcq'|'multi'|'order'|'fill', q: html, code?, options?: html[], answer?: index|index[],
//               items?: html[] (order: the right order), acc?: [{ s } | { re, f }] (fill), pre?, post?, multiline?, why: html, whyNot?: { i: html } }
//   bank:     { slug, title, category, engine, play: practice window for the course, lessons: { id: { title, stage, play? } }, qs }
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import matter from 'gray-matter';
import { rich } from './academy.mjs';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const whyNotOf = w => (w && typeof w === 'object' ? Object.fromEntries(Object.entries(w).filter(([, v]) => v).map(([k, v]) => [k, v])) : undefined);

// A studio quiz card in the bank's shape, or null for kinds the arena does not grade ('explain').
function studioQ(c, id, l) {
  const kind = c.kind || 'mcq', base = { id, l, q: rich(c.q), ...(c.code && { code: String(c.code) }), why: rich(c.why || '') };
  if (kind === 'mcq' || kind === 'multi') {
    const wn = whyNotOf(c.whyNot);
    return { ...base, t: kind, options: c.options.map(rich), answer: kind === 'multi' ? [].concat(c.answer) : c.answer, ...(wn && { whyNot: Object.fromEntries(Object.entries(wn).map(([k, v]) => [k, rich(v)])) }) };
  }
  if (kind === 'order') return { ...base, t: 'order', items: c.items.map(rich) };
  if (kind === 'fill') {
    const acc = [].concat(c.answer).map(a => (a instanceof RegExp ? { re: a.source, f: a.flags } : { s: String(a) }));
    return { ...base, t: 'fill', acc, ...(c.pre && { pre: String(c.pre) }), ...(c.post && { post: String(c.post) }), ...(c.exact && { exact: true }) };
  }
  return null;
}

// The play card a studio question practises in: its own lesson's, else the nearest lesson before it with one, else after it.
function studioPlays(C) {
  const L = C.modules.flatMap(m => m.lessons);
  const kind = l => l.cards.find(c => c.t === 'play')?.kind || (l.cards.some(c => c.t === 'play') ? 'controls' : null);
  const out = {};
  L.forEach((l, i) => {
    const near = [l, ...L.slice(0, i).reverse(), ...L.slice(i + 1)].find(kind);
    out[l.id] = near ? { id: near.id, kind: kind(near), title: near.title } : null;
  });
  return out;
}

export function quizBank({ dir, root, index, courses, studio }) {
  const problems = [], banks = {};
  let programs = []; try { programs = JSON.parse(readFileSync(join(root, 'src/go/data/program-library.json'), 'utf8')); } catch { problems.push('quiz bank: src/go/data/program-library.json is missing'); }
  const prog = new Map(programs.map(p => [p.id, p]));
  for (const c of index.courses) {
    const lessons = {}, qs = []; let play;
    c.lessons.forEach(l => { lessons[l.id] = { title: l.title, stage: l.stage }; });
    if (c.engine === 'studio') {
      const C = vm.runInNewContext(studio[c.slug].replace(/^export default COURSE;$/m, '') + '\n;COURSE', { console });
      const plays = studioPlays(C);
      for (const m of C.modules) for (const l of m.lessons) {
        if (plays[l.id]) lessons[l.id].play = plays[l.id];
        let n = 0; for (const card of l.cards) if (card.t === 'quiz') { const q = studioQ(card, `${l.id}:${n++}`, l.id); if (q) qs.push(q); }
      }
      play = { kind: 'studio' };
    } else if (c.engine === 'go') {
      for (const f of readdirSync(join(dir, c.slug)).filter(f => /^\d\d-[\w-]+\.md$/.test(f)).sort()) {
        const d = matter(readFileSync(join(dir, c.slug, f), 'utf8')).data; if (!lessons[d.id]) continue;
        const ex = (d.examples || [])[0]; if (ex && prog.has(ex)) lessons[d.id].play = { program: ex };
        (d.quiz || []).forEach((q, i) => {
          const id = `${d.id}:${i}`, why = esc(q.explanation || '');
          if (q.type === 'multiple-choice') {
            const answer = q.choices.indexOf(q.answer);
            if (answer < 0) { problems.push(`quiz bank: ${c.slug}/${f} question ${i + 1}: the answer is not one of the choices`); return; }
            qs.push({ id, l: d.id, t: 'mcq', q: esc(q.question), options: q.choices.map(esc), answer, why });
          } else if (q.type === 'fill-blank') qs.push({ id, l: d.id, t: 'fill', q: esc(q.question), acc: [{ s: String(q.answer) }], exact: true, why });
          else if (q.type === 'predict-output') {
            const p = prog.get(q.example); const out = p?.expected?.stdout;
            if (typeof out !== 'string' || !out.trim()) return; // no recorded output: the lesson's engine answers it live, the arena cannot
            qs.push({ id, l: d.id, t: 'fill', q: esc(q.question), code: p.source, acc: [{ s: out.replace(/\s+$/, '') }], ...(out.trim().includes('\n') && { multiline: true }), why: why || 'Run it in the playground to see the output.', prog: q.example });
          }
        });
      }
      play = { kind: 'go' };
    } else {
      const full = courses[c.slug];
      for (const l of c.lessons) (full.lessons[l.slug]?.quiz || []).forEach((q, i) => {
        qs.push({ id: `${l.id}:${i}`, l: l.id, t: 'mcq', q: q.q, options: q.options, answer: q.answer, why: q.why || '', ...(q.whyNot && { whyNot: q.whyNot }) });
      });
      play = c.engine === 'dojo' ? { kind: c.playground } : { kind: 'app' }; // Kubernetes (md) practises on the cluster playground
    }
    // the knowledge base: extra questions per course (content/quiz/<slug>.json), written for the arena; same shape as a studio quiz card
    // plus l (the lesson it tests) and try (a command to run in the practice window to see the answer for yourself)
    let kb = null; try { kb = JSON.parse(readFileSync(join(root, 'content/quiz', c.slug + '.json'), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') problems.push(`quiz bank: content/quiz/${c.slug}.json: ${e.message}`); }
    if (kb) {
      if (!Array.isArray(kb)) problems.push(`quiz bank: content/quiz/${c.slug}.json must be a list`);
      else kb.forEach((k, i) => {
        const at = `content/quiz/${c.slug}.json question ${i + 1}`;
        if (!k || !lessons[k.l]) { problems.push(`${at}: "l" must be a lesson id of ${c.slug}`); return; }
        const kind = k.t || k.kind || 'mcq';
        if (!['mcq', 'multi', 'order', 'fill'].includes(kind)) { problems.push(`${at}: unknown kind "${kind}"`); return; }
        if (!k.q || !k.why) { problems.push(`${at}: needs q and why`); return; }
        if ((kind === 'mcq' || kind === 'multi') && !(Array.isArray(k.options) && k.options.length >= 2 && k.options.length <= 6)) { problems.push(`${at}: needs 2-6 options`); return; }
        if (kind === 'mcq' && k.options.some((_, oi) => oi !== k.answer && !k.whyNot?.[oi])) problems.push(`${at}: every wrong option needs a whyNot`);
        if (kind === 'order' && !(Array.isArray(k.items) && k.items.length >= 3)) { problems.push(`${at}: an order question needs 3+ items`); return; }
        if (kind === 'fill' && k.answer == null) { problems.push(`${at}: a fill question needs an answer`); return; }
        const answer = kind === 'fill' ? [].concat(k.answer).map(a => (a && typeof a === 'object' && a.re ? new RegExp(a.re, a.f || 'i') : a)) : k.answer;
        const q = studioQ({ ...k, kind, answer }, `${k.l}:kb${i}`, k.l);
        if (k.try) q.try = String(k.try);
        qs.push(q);
      });
    }
    for (const q of qs) {
      const bad = m => problems.push(`quiz bank: ${c.slug} ${q.id}: ${m}`);
      if (!q.q) bad('no question text');
      if (q.t === 'mcq' && !(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)) bad('answer is not an option');
      if (q.t === 'multi' && !(q.answer.length && q.answer.every(a => Number.isInteger(a) && a >= 0 && a < q.options.length))) bad('answers are not options');
      if (q.t === 'order' && !(q.items?.length >= 2)) bad('an order question needs 2+ items');
      if (q.t === 'fill' && !q.acc.some(a => a.s != null)) bad('a fill question needs one plain answer');
    }
    if (new Set(qs.map(q => q.id)).size !== qs.length) problems.push(`quiz bank: ${c.slug} has duplicate question ids`);
    banks[c.slug] = { slug: c.slug, title: c.title, category: c.category, engine: c.engine, play, lessons, qs };
  }
  return { banks, problems };
}
