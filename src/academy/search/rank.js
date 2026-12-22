// Search ranking for the site search page (the index is built by scripts/lib/search.mjs).
// Ranking, shared by the page and the test: every query word must appear (as a word prefix) in the title or text.
// Title hits outrank text hits; a whole-title match and courses/paths come first.
const KIND_W = { path: 3, course: 3, lesson: 2, cmd: 1.5, term: 1.5 };
export const words = q => String(q).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}$._/@:+#-]+/gu, ' ').trim().split(' ').filter(w => /[\p{L}\p{N}]/u.test(w)); // a word needs a letter or digit: "+" alone matches nothing
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function search(ix, q, max = 40) {
  const ws = words(q); if (!ws.length) return [];
  const res = [], phrase = String(q).toLowerCase().trim();
  for (const e of ix) {
    const t = e[1].toLowerCase(), x = e[4].toLowerCase(); let score = 0, ok = true;
    for (const w of ws) {
      const re = new RegExp('(^|[^\\p{L}\\p{N}])' + esc(w), 'u');
      if (re.test(t)) score += 10; else if (re.test(x)) score += 1; else { ok = false; break; }
    }
    if (!ok) continue;
    if (t === ws.join(' ')) score += 20; else if (phrase.length > 2 && t.includes(phrase)) score += 15;
    else if (ws.length > 1 && x.includes(ws.join(' '))) score += 4; // the words side by side in the text, as typed
    res.push([score * KIND_W[e[0]], e]);
  }
  return res.sort((a, b) => b[0] - a[0] || a[1][1].length - b[1][1].length).slice(0, max).map(r => r[1]);
}
