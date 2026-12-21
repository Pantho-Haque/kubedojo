// The Quiz arena's rules, with no DOM: which questions are in play, which 20 you get, and whether an answer is right.
// Tested in scripts/quiz-bank.test.mjs.

const norm = v => String(v).trim().replace(/\s+/g, ' ').toLowerCase();
const lines = v => String(v).replace(/\r/g, '').split('\n').map(l => l.trim()).join('\n').replace(/\n+$/, '').replace(/^\n+/, '');

/** Is `v` the right answer to `q`? mcq: an option index; multi: indexes; order: item indexes in the order placed; fill: text. */
export function grade(q, v) {
  if (q.t === 'mcq') return Number.isInteger(v) && v === q.answer;
  if (q.t === 'multi') { const a = new Set(q.answer); return Array.isArray(v) && v.length === a.size && new Set(v).size === v.length && v.every(x => a.has(x)); }
  if (q.t === 'order') return Array.isArray(v) && v.length === q.items.length && v.every((x, i) => x === i);
  if (q.t === 'fill') {
    if (typeof v !== 'string' || !v.trim()) return false;
    return q.acc.some(a => {
      if (a.re != null) { try { return new RegExp(a.re, a.f || '').test(v.trim()); } catch { return false; } }
      if (q.multiline) return lines(v) === lines(a.s);
      return q.exact ? v.trim() === a.s.trim() : norm(v) === norm(a.s);
    });
  }
  return false;
}

/** The right answer, as text to show after a wrong one. */
export const answerText = q => q.t === 'fill' ? (q.acc.find(a => a.s != null)?.s ?? '') : '';

/**
 * Every question you can be asked, from the chosen courses:
 *   scope 'all'    the full syllabus
 *   scope 'done'   only lessons you finished (`done`: the Academy's { lessonId: 1 })
 *   scope 'missed' only questions you got wrong before (`missed`: { 'course|questionId': 1 })
 */
export function poolFor(banks, slugs, { scope = 'all', done = {}, missed = {} } = {}) {
  const out = [];
  for (const s of slugs) {
    const b = banks[s]; if (!b) continue;
    for (const q of b.qs) {
      if (scope === 'done' && !done[q.l]) continue;
      if (scope === 'missed' && !missed[s + '|' + q.id]) continue;
      out.push({ ...q, course: s });
    }
  }
  return out;
}

function shuffle(a, rand) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// options that point at other options keep their order ("both of the above", "none of these")
const POSITIONAL = /\b(above|below|both|all of (the|these)|none of (the|these)|neither)\b/i;
/** A copy of an mcq or multi question with its options shuffled (answer and whyNot follow them). Many lessons list the right answer first. */
export function shuffleOptions(q, rand = Math.random) {
  if ((q.t !== 'mcq' && q.t !== 'multi') || q.options.some(o => POSITIONAL.test(o))) return q;
  const perm = shuffle([...q.options.keys()], rand); const at = Object.fromEntries(perm.map((old, i) => [old, i])); // at[old index] = new index
  return { ...q, options: perm.map(i => q.options[i]), answer: q.t === 'mcq' ? at[q.answer] : q.answer.map(i => at[i]).sort((x, y) => x - y),
    ...(q.whyNot && { whyNot: Object.fromEntries(Object.entries(q.whyNot).map(([k, v]) => [at[k], v])) }) };
}

/** `n` questions from the pool, taking from each course in turn (so a big course cannot crowd out a small one), then shuffled, options too. */
export function pickQuestions(pool, n = 20, rand = Math.random) {
  const by = new Map();
  for (const q of pool) { if (!by.has(q.course)) by.set(q.course, []); by.get(q.course).push(q); }
  const lists = [...by.values()].map(l => shuffle([...l], rand)); const out = [];
  while (out.length < n && lists.some(l => l.length)) for (const l of lists) if (l.length && out.length < n) out.push(l.pop());
  return shuffle(out, rand).map(q => shuffleOptions(q, rand));
}

/** An order question's pieces, shuffled so they never start in the right order. */
export function scrambled(len, rand = Math.random) {
  const a = shuffle([...Array(len).keys()], rand);
  if (len > 1 && a.every((x, i) => x === i)) a.reverse();
  return a;
}

/** Points for a right answer: 100, plus a streak bonus (10 a step, up to 50). No clock: practising in the terminal never costs points. */
export const points = ({ right, streak }) => (right ? 100 + Math.min(50, 10 * Math.max(0, streak - 1)) : 0);
