// Certificates (src/academy/cert/cert.js) and the offline worker's build output (dist/sw.js, written by scripts/prerender.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { certificateSVG, cleanDate, cleanName, earned, finished, linkedInURL, readCerts, shareURL, subject, writeCerts } from '../src/academy/cert/cert.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const index = JSON.parse(readFileSync(join(root, 'src/academy/generated/index.json'), 'utf8'));
const courses = index.courses, paths = index.paths, courseBySlug = s => courses.find(c => c.slug === s) || null;
const D = { courseBySlug, paths, courses };
const all = s => Object.fromEntries(s.lessons.map(l => [l.id, 1]));

test('names and dates are cleaned before they reach a certificate', () => {
  assert.equal(cleanName('  Ada \n\t Lovelace\u0000 '), 'Ada Lovelace');
  assert.equal(cleanName('x'.repeat(80)).length, 60);
  assert.equal(cleanName(null), ''); assert.equal(cleanName(42), '42');
  assert.equal(cleanName('Zoë 李 🙂'), 'Zoë 李 🙂');
  assert.equal(cleanDate('2026-12-23'), '2026-12-23');
  for (const bad of ['2026-02-30', '2026-13-01', '26-12-23', '2026-12-23T00:00', '', null, '1999-01-01', '<script>']) assert.equal(cleanDate(bad), null, String(bad));
});

test('a course and a path certificate cover exactly their lessons, and unlock only when all are done', () => {
  const c = subject('course', 'git', D); assert.equal(c.lessons.length, courseBySlug('git').lessons.length); assert.equal(c.cert, '/academy/git/certificate');
  const p = subject('path', paths[0].id, D); assert.equal(p.lessons.length, paths[0].courses.reduce((n, s) => n + courseBySlug(s).lessons.length, 0));
  assert.equal(subject('course', 'nope', D), null); assert.equal(subject('path', 'nope', D), null);
  const done = all(c); assert.ok(finished(c, done)); delete done[c.lessons.at(-1).id]; assert.ok(!finished(c, done));
  // finishing every course of a path earns the path too
  const got = earned(all(p), D).map(s => s.key);
  for (const slug of paths[0].courses) assert.ok(got.includes(slug), slug);
  assert.ok(got.includes('path:' + paths[0].id));
  assert.deepEqual(earned({}, D), []);
});

test('the drawing escapes the name and fits long titles; the share link round-trips', () => {
  const s = subject('path', paths[0].id, D), evil = '<script>alert(1)</script> & "x"';
  const svg = certificateSVG(s, evil, '2026-12-23', 'en-GB');
  assert.ok(!svg.includes('<script>'), 'the name is escaped');
  assert.match(svg, /&lt;script&gt;/); assert.match(svg, /23 December 2026/); assert.match(svg, /not an accredited credential/);
  assert.equal((svg.match(/<svg /g) || []).length, 1); assert.ok(svg.endsWith('</svg>'));
  for (const c of courses) { const x = certificateSVG(subject('course', c.slug, D), 'A'.repeat(60), '2026-01-05', 'en-GB'); for (const m of x.matchAll(/font-size="([\d.]+)"/g)) assert.ok(+m[1] >= 12 && +m[1] <= 58, c.slug); }
  const url = new URL(shareURL('https://example.com', s, 'Zoë & co', '2026-12-23'));
  assert.equal(url.pathname, s.cert); assert.equal(url.searchParams.get('n'), 'Zoë & co'); assert.equal(url.searchParams.get('d'), '2026-12-23');
  const li = new URL(linkedInURL(s, url.href, '2026-12-23'));
  assert.equal(li.host, 'www.linkedin.com'); assert.equal(li.searchParams.get('issueMonth'), '12'); assert.equal(li.searchParams.get('certUrl'), url.href);
});

test('saved certificate state of the wrong shape reads as empty', () => {
  const store = v => ({ getItem: () => v });
  for (const v of [null, 'x', '5', '[]', '{}', '{"issued":[]}', '{"issued":{"git":"nope"},"name":3}']) assert.deepEqual(readCerts(store(v)), { name: null, issued: {} }, v);
  assert.deepEqual(readCerts(store('{"name":"Ada","issued":{"git":"2026-12-23","x":"bad"}}')), { name: 'Ada', issued: { git: '2026-12-23' } });
  assert.deepEqual(readCerts({ getItem: () => { throw new Error('blocked'); } }), { name: null, issued: {} });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } }); // the getter itself throws
  try { assert.deepEqual(readCerts(), { name: null, issued: {} }); writeCerts({ name: 'A', issued: {} }); } finally { delete globalThis.localStorage; }
});

test('dist/sw.js lists real files, the shell is part of it, and the account API is never cached', { skip: !existsSync(join(root, 'dist/sw.js')) && 'no build' }, () => {
  const src = readFileSync(join(root, 'dist/sw.js'), 'utf8');
  const build = JSON.parse(/^self\.__KD_BUILD__ = (.*);$/m.exec(src)[1]);
  assert.match(build.id, /^[0-9a-f]{12}$/);
  const file = u => { const p = join(root, 'dist', decodeURIComponent(u)); return [p, join(p, 'index.html')].find(f => existsSync(f) && statSync(f).isFile()); };
  for (const u of build.all) assert.ok(file(u), u);
  for (const u of build.core) assert.ok(build.all.includes(u), 'core ⊆ all: ' + u);
  assert.ok(build.all.includes('/') && build.all.includes('/404.html') && build.all.includes('/academy/git/certificate'));
  assert.ok(!build.all.some(u => /^\/(?:api|auth|_deploy)\/|sw\.js$|\.map$/.test(u)));
  assert.ok(build.core.some(u => /^\/assets\/index-.*\.js$/.test(u)), 'the entry script is in the shell');
  assert.match(src, /\/\^\\\/\(\?:api\|auth\)\\\/\//, 'the worker skips /api and /auth');
});
