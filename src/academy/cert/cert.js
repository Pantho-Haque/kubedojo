// Certificates of completion for a course or a learning path: the drawing (one SVG for the page, the PNG and print), the share
// link (name and date travel in the URL, so the page renders for anyone), and the small saved state (your name, the issue dates).
// They are self-issued from the learner's own progress: nothing signs them, and the certificate says so.

export const W = 1100, H = 760;
const C = { bg: '#fbf8f1', ink: '#1b1c1e', dim: '#5f5d57', accent: '#c8391a', line: '#e3ddd0', devops: '#bb3219', go: '#176e60', ai: '#5646e0' };
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A name as it may appear on a certificate: no control characters, single spaces, at most 60 characters. */
export const cleanName = s => String(s ?? '').replace(/\p{Cc}/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
/** YYYY-MM-DD for a real calendar day, else null. */
export function cleanDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? '')); if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] && +m[1] >= 2020 ? m[0] : null;
}
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const longDate = (ymd, locale) => { const [y, m, d] = ymd.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' }); };

/** What a certificate is for. A course: its lessons. A path: the lessons of all its courses, in order. */
export function subject(kind, id, { courseBySlug, paths }) {
  if (kind === 'course') { const c = courseBySlug(id); return c && c.lessons.length ? { kind, id, key: c.slug, title: c.title, subtitle: c.subtitle || '', lessons: c.lessons, courses: [c], href: `/academy/${c.slug}`, cert: `/academy/${c.slug}/certificate` } : null; }
  const p = paths.find(x => x.id === id); if (!p) return null;
  const cs = p.courses.map(courseBySlug).filter(Boolean); if (!cs.length) return null;
  return { kind, id, key: 'path:' + p.id, title: p.title, subtitle: p.blurb || '', lessons: cs.flatMap(c => c.lessons), courses: cs, href: `/academy/paths/${p.id}`, cert: `/academy/paths/${p.id}/certificate`, icon: p.icon };
}
export const finished = (s, done) => s.lessons.every(l => done[l.id]);
export const doneCount = (s, done) => s.lessons.filter(l => done[l.id]).length;

/** Every course and path finished in this browser, for the profile's badges. */
export function earned(done, { courses, paths, courseBySlug }) {
  const all = [...courses.map(c => subject('course', c.slug, { courseBySlug, paths })), ...paths.map(p => subject('path', p.id, { courseBySlug, paths }))];
  return all.filter(s => s && finished(s, done));
}

export const shareURL = (origin, s, name, date) => `${origin}${s.cert}?${new URLSearchParams({ n: name, d: date })}`;
// LinkedIn's "Add licence or certification" form, filled in (it opens on their site; nothing is sent until the learner saves)
export function linkedInURL(s, url, date) {
  const [y, m] = date.split('-');
  return 'https://www.linkedin.com/profile/add?' + new URLSearchParams({ startTask: 'CERTIFICATION_NAME', name: `${s.title}${s.kind === 'path' ? ' learning path' : ''}`, organizationName: 'Tinkerlab Academy', issueYear: y, issueMonth: String(+m), certUrl: url });
}

// The font size that fits `text` into `width` (Georgia-ish widths), capped at `max`.
const fit = (text, max, width, k = 0.56) => Math.max(18, Math.min(max, Math.floor(width / Math.max(1, text.length * k))));
// Split into lines of at most `n` characters at word boundaries; the last line ends with … when there is more.
function wrap(text, n, lines) {
  const out = []; let cur = '';
  for (const w of text.split(' ')) { if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].replace(/\s*\S*$/, '') + ' …'; }
  return out;
}

/** The certificate as standalone SVG text (no CSS variables, no external fonts), so it prints and converts to PNG as shown. */
export function certificateSVG(s, name, date, locale) {
  const t = (x, y, size, text, o = {}) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${o.mono ? 'ui-monospace,Menlo,Consolas,monospace' : o.sans ? 'Helvetica Neue,Arial,sans-serif' : 'Georgia,Times New Roman,serif'}" font-size="${size}" font-weight="${o.bold ? 700 : 400}" fill="${o.fill || C.ink}"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${esc(text)}</text>`;
  const who = name || 'Your name', title = s.kind === 'path' ? `${s.title} learning path` : s.title;
  const detail = s.kind === 'path' ? wrap(s.courses.map(c => c.title).join(' · '), 92, 2) : wrap(s.subtitle, 92, 2);
  const titleLines = wrap(title, 40, 2), ts = fit(titleLines.reduce((a, b) => (a.length > b.length ? a : b)), 40, 900, 0.58);
  let y = 452; const titleSVG = titleLines.map((l, i) => t(W / 2, y + i * (ts + 8), ts, l, { bold: true, fill: C.accent })).join(''); y += (titleLines.length - 1) * (ts + 8);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(`Certificate: ${who} completed ${title}`)}">`
    + `<rect width="${W}" height="${H}" fill="${C.bg}"/>`
    + `<rect x="26" y="26" width="${W - 52}" height="${H - 52}" fill="none" stroke="${C.accent}" stroke-width="3"/>`
    + `<rect x="38" y="38" width="${W - 76}" height="${H - 76}" fill="none" stroke="${C.accent}" stroke-opacity=".35" stroke-width="1"/>`
    // the Tinkerlab mark (src/components/Logo.jsx): three rings, one per shelf
    + `<g transform="translate(${W / 2 - 30} 64) scale(2.5)" fill="none" stroke-width="2"><circle cx="12" cy="8.5" r="5.5" stroke="${C.devops}"/><circle cx="8" cy="15" r="5.5" stroke="${C.go}"/><circle cx="16" cy="15" r="5.5" stroke="${C.ai}"/></g>`
    + t(W / 2, 166, 15, 'TINKERLAB ACADEMY', { mono: true, ls: 5, fill: C.dim })
    + t(W / 2, 204, 26, 'Certificate of completion', { sans: true, bold: true })
    + t(W / 2, 262, 21, 'This certifies that', { fill: C.dim })
    + t(W / 2, 336, fit(who, 58, 860), who, { bold: true, fill: name ? C.ink : C.line })
    + `<line x1="${W / 2 - 300}" y1="360" x2="${W / 2 + 300}" y2="360" stroke="${C.line}" stroke-width="1.5"/>`
    + t(W / 2, 404, 21, s.kind === 'path' ? `has completed every course of the` : 'has completed every lesson of', { fill: C.dim })
    + titleSVG
    + detail.map((l, i) => t(W / 2, y + 46 + i * 24, 16, l, { sans: true, fill: C.dim })).join('')
    + t(W / 2, y + 46 + detail.length * 24 + 34, 19, `${s.lessons.length} lessons${s.kind === 'path' ? ` in ${s.courses.length} courses` : ''} · completed ${longDate(date, locale)}`, { sans: true })
    + t(W / 2, 684, 12.5, 'Self-issued from the learner\'s own progress. Tinkerlab does not verify certificates; this is not an accredited credential.', { sans: true, fill: C.dim })
    + '</svg>';
}

// ---- saved state: kd.academy.cert.v1 = { name (as typed), issued: { <key>: YYYY-MM-DD } }. The kd.academy. prefix means "Reset everything"
// clears it with the progress. Anything malformed reads as empty.
const KEY = 'kd.academy.cert.v1';
// storage is read inside try: in a blocked-storage browser the localStorage getter itself throws.
export function readCerts(storage) {
  let d; try { d = JSON.parse((storage ?? globalThis.localStorage).getItem(KEY) || 'null'); } catch { d = null; }
  const issued = {};
  if (d && typeof d === 'object' && d.issued && typeof d.issued === 'object' && !Array.isArray(d.issued)) for (const [k, v] of Object.entries(d.issued)) { const ok = cleanDate(v); if (ok) issued[k] = ok; }
  return { name: d && typeof d.name === 'string' ? d.name.slice(0, 60) : null, issued }; // null: never typed (the account name is offered)
}
export function writeCerts(next, storage) { try { (storage ?? globalThis.localStorage).setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked or full: the certificate still shows, it just forgets */ } }
