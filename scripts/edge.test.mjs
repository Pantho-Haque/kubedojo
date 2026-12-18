// Regression tests for the bugs the edge-case suite (scripts/e2e-edge.mjs) found. These run without a browser; the browser
// suite re-checks the same things on the built site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = f => readFileSync(root + f, 'utf8');
const index = JSON.parse(src('src/academy/generated/index.json'));

test('quiz questions are not rendered inside a <p> (a <pre> in a question split the paragraph and broke hydration)', () => {
  const quiz = src('src/academy/Quiz.jsx');
  assert.doesNotMatch(quiz, /<p\b[^>]*dangerouslySetInnerHTML=\{\{ __html: q\.q \}\}/);
  assert.match(quiz, /<div className="ac-qt" dangerouslySetInnerHTML=\{\{ __html: q\.q \}\}/);
  // and the content really has such questions, so the guard matters
  const withPre = index.courses.flatMap(c => Object.values(JSON.parse(src(`src/academy/generated/courses/${c.slug}.json`)).lessons || {})).flatMap(l => l.quiz || []).filter(q => /<(pre|div|ul|ol|table)\b/.test(q.q));
  assert.ok(withPre.length > 0, 'expected some quiz questions with block HTML');
});

test('the 404 page is rendered fresh, not hydrated (its markup is for another URL)', () => {
  assert.match(src('scripts/prerender.mjs'), /data-not-found/);
  assert.match(src('src/main.jsx'), /!root\.hasAttribute\('data-not-found'\)/);
  if (existsSync(root + 'dist/404.html')) assert.match(readFileSync(root + 'dist/404.html', 'utf8'), /<div id="root" data-prerendered data-not-found>/);
});

test('every page has an h1, also where the visible UI has none (Go lessons, playgrounds, certificate, embed)', () => {
  assert.match(src('src/go/GoLesson.jsx'), /<h1 className="sr-only">\{meta\.title\}<\/h1><Suspense/);
  for (const f of ['src/go/pages/Playground.tsx', 'src/go/pages/EmbedPage.tsx', 'src/go/pages/CertificatePage.tsx', 'src/playground/Playground.jsx']) assert.match(src(f), /<h1 className="sr-only">/, f);
  assert.match(src('src/styles/base.css'), /^\.sr-only \{/m); // global, not only inside .site
  // Go's not-found pages are headed by an h1 too
  assert.match(src('src/go/pages/NotFound.tsx'), /<h1>That page doesn&apos;t exist\.<\/h1>/);
  assert.match(src('src/go/components/workbench/Workbench.tsx'), /if \(!lesson && hydrated\) return \(\s*<NotFound \/>/);
  assert.match(src('src/go/components/learn/ImportedArticle.tsx'), /<h1>No such article\.<\/h1>/);
});

test('a studio course gets a project board page only if it has a project (otherwise the page only redirected)', () => {
  const studio = index.courses.filter(c => c.engine === 'studio');
  assert.ok(studio.some(c => c.project) && studio.some(c => !c.project), 'expected studio courses with and without a project');
  assert.match(src('src/entry-server.jsx'), /\.\.\.\(c\.project \? \['project'\] : \[\]\)/);
  if (existsSync(root + 'dist/academy')) for (const c of studio) assert.equal(existsSync(`${root}dist/academy/${c.slug}/project/index.html`), !!c.project, c.slug);
});

// Saved state of the wrong shape (edited by hand, cut short, from an old version) must fall back, not crash a page.
const SHAPES = [null, 'x', 5, [], {}];

test('the Linux terminal starts a fresh world when the saved one has the wrong shape', async () => {
  const { SH } = await import('../src/linux/engine.js');
  const w = SH.newWorld(); SH.start(w);
  assert.ok(SH.load(JSON.stringify(w)), 'a real save still loads');
  for (const field of ['hosts', 'at', 'k8s', 'ev']) for (const v of SHAPES) {
    const kind = x => Array.isArray(x) ? 'array' : typeof x;
    if (kind(v) === kind(w[field])) continue; // an empty object or array of the right type is valid; [] for `at` is covered below
    assert.equal(SH.load(JSON.stringify({ ...w, [field]: v })), null, `${field}=${JSON.stringify(v)}`);
  }
  assert.equal(SH.load(JSON.stringify({ ...w, at: [] })), null);
  assert.equal(SH.load(JSON.stringify({ ...w, at: [{ h: 'nope' }] })), null);
  for (const bad of ['', '{', 'null', '[]', '"x"']) assert.equal(SH.load(bad), null);
});

test('Academy progress repairs fields of the wrong shape and keeps the rest', async () => {
  let saved = '';
  globalThis.localStorage = { getItem: () => saved, setItem: (k, v) => { saved = v; } };
  const P = await import('../src/academy/progress.js');
  for (const v of SHAPES) {
    saved = JSON.stringify({ v: 1, done: v, quiz: v, tasks: v, ch: v, step: v, last: v, resets: { k: { id: 'r', ids: ['a'] } } });
    P.reloadProgress(); const s = P.getProgress();
    for (const k of ['done', 'quiz', 'tasks', 'ch', 'step']) assert.ok(s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]), `${k} from ${JSON.stringify(v)}`);
    assert.equal(s.last, null); assert.deepEqual(s.resets, { k: { id: 'r', ids: ['a'] } }, 'resets survive for the account sync');
    P.markDone('x'); P.answer('l', 0, 1); P.setStep('l', 2); // writing after a repair works
  }
  saved = JSON.stringify({ v: 1, done: { a: 1 }, quiz: { a: 'bad', b: { 0: 2 } } }); P.reloadProgress();
  assert.deepEqual(P.getProgress().quiz, { b: { 0: 2 } }); assert.deepEqual(P.getProgress().done, { a: 1 });
  delete globalThis.localStorage;
});

test('studio courses and the home page check saved fields before using them', () => {
  const studio = src('src/academy/studio/engine.js'), hub = src('src/pages/Hub.jsx');
  assert.match(studio, /!isO\(o\.les\)/, 'studio load() refuses les: null (typeof null is "object")');
  assert.match(studio, /same\(o\[k\], b\[k\]\)/, 'studio load() checks every field against the blank save');
  assert.match(hub, /typeof l\?\.\[t\.id\]\?\.href === 'string'/, 'Jump back in skips entries without an href and title');
  assert.match(src('src/academy/dojo/LinuxPlayground.jsx'), /filter\(x => Array\.isArray\(x\) && typeof x\[1\] === 'string'\)/, 'saved terminal lines that are not [cls, text] are skipped');
});
