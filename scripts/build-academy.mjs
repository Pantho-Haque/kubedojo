// content/academy/** -> src/academy/generated/{index.json, courses/<slug>.json, go-curriculum.json, studio/<slug>.js}. Fails the build on any problem
// (broken lesson links, bad quizzes, unsafe HTML, unknown practice, or a playground hint pointing nowhere).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAcademy } from './lib/academy.mjs';
import { quizBank } from './lib/quizbank.mjs';
import { searchIndex } from './lib/search.mjs';
import { ACADEMY_HINTS } from '../src/playground/academyHints.js';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'); const out = join(root, 'src/academy/generated');
const { index, courses, go, studio, problems } = buildAcademy(join(root, 'content/academy'), ACADEMY_HINTS);
const qb = problems.length ? { banks: {}, problems: [] } : quizBank({ dir: join(root, 'content/academy'), root, index, courses, studio });
problems.push(...qb.problems);
// learning paths: ordered courses across categories (content/academy/paths.json)
let paths = []; try { paths = JSON.parse(readFileSync(join(root, 'content/academy/paths.json'), 'utf8')); } catch (e) { problems.push('paths.json: ' + e.message); }
const known = new Set(index.courses.map(c => c.slug)), pathIds = new Set();
for (const p of [].concat(paths)) {
  const at = `paths.json ${p?.id || '?'}`;
  if (!/^[a-z0-9-]+$/.test(p?.id || '')) problems.push(`${at}: id must be lowercase letters, digits and dashes`);
  else if (pathIds.has(p.id)) problems.push(`${at}: duplicate id`); else pathIds.add(p.id);
  for (const k of ['title', 'blurb', 'for', 'icon']) if (typeof p?.[k] !== 'string' || !p[k].trim()) problems.push(`${at}: needs a ${k}`);
  if (!Array.isArray(p?.courses) || p.courses.length < 2) { problems.push(`${at}: needs 2 or more courses`); continue; }
  if (new Set(p.courses).size !== p.courses.length) problems.push(`${at}: a course is listed twice`);
  for (const c of p.courses) if (!known.has(c)) problems.push(`${at}: unknown course ${c}`);
}
index.paths = paths;
if (problems.length) { console.error('academy: problems found\n  ' + problems.join('\n  ')); process.exit(1); }
rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, 'courses'), { recursive: true });
writeFileSync(join(out, 'index.json'), JSON.stringify(index));
for (const [slug, c] of Object.entries(courses)) writeFileSync(join(out, 'courses', slug + '.json'), JSON.stringify(c));
// the Go workbench and its tools read every Go lesson, in track order; studio courses are code, so they ship as modules
writeFileSync(join(out, 'go-curriculum.json'), JSON.stringify(go.sort((a, b) => a.id.localeCompare(b.id))));
mkdirSync(join(out, 'studio')); for (const [slug, src] of Object.entries(studio)) writeFileSync(join(out, 'studio', slug + '.js'), src);
// the Quiz arena's question bank, one file per course (loaded only for the courses you pick)
// the site search index, loaded on the first search
writeFileSync(join(out, 'search.json'), JSON.stringify(searchIndex({ index, courses, studio, paths })));
mkdirSync(join(out, 'quiz')); for (const [slug, b] of Object.entries(qb.banks)) writeFileSync(join(out, 'quiz', slug + '.json'), JSON.stringify(b));
const n = index.courses.reduce((s, c) => s + c.lessons.length, 0), t = index.courses.reduce((s, c) => s + c.lessons.reduce((x, l) => x + l.tries, 0), 0);
console.log(`academy: ${index.categories.length} categories, ${index.courses.length} courses, ${paths.length} paths, ${n} lessons, ${t} set-up-and-try blocks, ${Object.values(qb.banks).reduce((k, b) => k + b.qs.length, 0)} quiz questions`);
