// The site search index (src/academy/generated/search.json), built from the same sources as the lessons.
//   entry: [kind, title, where (course title), href, text]   kind: 'course' | 'lesson' | 'term' | 'cmd' | 'path'
// Text is plain (no HTML, markdown or [[links]]) and capped per entry, so the whole index stays small enough to load on first search.
import vm from 'node:vm';
import { CMDS as LINUX } from '../../src/linux/commands.js';
import { DOCKER } from '../../src/playground/commands.js';
import { KUBE, TOOLS } from '../../src/academy/commands/kube.js';
import { HELM, HELM4, HELM2 } from '../../src/academy/commands/helm.js';
import { TF } from '../../src/academy/commands/terraform.js';
import { GITOPS } from '../../src/academy/commands/gitops.js';

// The command-line courses' dictionaries, each under the course it belongs to (kubectl under Kubernetes, not every course that uses it).
const HOME = { linux: LINUX, docker: DOCKER, kubernetes: { ...KUBE, ...TOOLS }, 'helm-2': HELM2, 'helm-3': HELM, 'helm-4': HELM4, terraform: TF, cicd: GITOPS };

const CAP = 2400;
const plain = s => String(s)
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g, '$1').replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();
// the words a learner reads on a studio card; figure node ids, step ops and solve data are left out
const FIELDS = ['h', 'body', 'analogy', 'points', 'q', 'options', 'why', 'whyNot', 'items', 'cheat', 'hints', 'list', 'model', 'code'];
const strings = (v, out = []) => {
  if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(x => strings(x, out));
  else if (v && typeof v === 'object' && !(v instanceof RegExp)) Object.values(v).forEach(x => strings(x, out));
  return out;
};
const cardText = c => [...FIELDS.map(k => c[k]), (c.steps || []).map(x => x?.cap), (c.goals || []).map(g => g?.text), c.predict && [c.predict.q, c.predict.why]].flatMap(v => strings(v)).join(' ');
const cap = s => (s.length > CAP ? s.slice(0, CAP) : s);

export function searchIndex({ index, courses, studio, paths = [] }) {
  const out = [];
  for (const p of paths) out.push(['path', p.title, 'Learning path', `/academy/paths/${p.id}`, plain(p.blurb + ' ' + p.courses.join(' '))]);
  for (const c of index.courses) {
    const base = `/academy/${c.slug}`;
    out.push(['course', c.title, 'Course', base, plain([c.subtitle, c.description].filter(Boolean).join(' '))]);
    let C = null;
    if (c.engine === 'studio') C = vm.runInNewContext(studio[c.slug].replace(/^export default COURSE;$/m, '') + '\n;COURSE', { console });
    const byId = C ? new Map(C.modules.flatMap(m => m.lessons).map(l => [l.id, l])) : null;
    const full = courses[c.slug]?.lessons || {};
    const fullById = new Map(Object.values(full).map(l => [l.id, l]));
    const cmdAt = {}, lessonText = []; // a studio command's first lesson card that lists it
    for (const l of c.lessons) {
      const href = `${base}/${l.slug}`;
      let text;
      if (byId?.has(l.id)) {
        const L = byId.get(l.id);
        text = L.cards.map(cardText).join(' ');
        L.cards.forEach((card, i) => { if (card.t === 'cmds') for (const n of card.list || []) cmdAt[n] ||= `${href}#c${i}`; });
      } else {
        const f = fullById.get(l.id) || {};
        text = [f.description, f.html].filter(Boolean).join(' ');
      }
      text = plain(text); lessonText.push([href, text.toLowerCase()]);
      out.push(['lesson', l.title, c.title, href, cap(text)]);
    }
    // a dictionary command links to the first lesson of its course that uses it; commands the course never mentions are left out
    for (const [k, v] of Object.entries(HOME[c.slug] || {})) {
      const at = lessonText.find(([, t]) => t.includes(k.toLowerCase())); if (!at) continue;
      out.push(['cmd', k, c.title, at[0], cap(plain([v.name, v.what, v.use, v.trap].filter(Boolean).join(' ')))]);
    }
    if (C) {
      for (const [k, v] of Object.entries(C.glossary || {}))
        out.push(['term', k, c.title, `${base}/glossary#${encodeURIComponent(k.toLowerCase())}`, cap(plain(typeof v === 'string' ? v : v.def || ''))]);
      for (const [k, v] of Object.entries(C.commands || {}))
        out.push(['cmd', k, c.title, cmdAt[k] || base, cap(plain([v.what, v.use, v.trap].filter(Boolean).join(' ')))]);
    }
  }
  return out;
}
