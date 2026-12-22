// Learning paths and site search: the generated data (src/academy/generated/{index,search}.json) and the ranking (src/academy/search/rank.js).
// Run `node scripts/build-academy.mjs` first (npm test does).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { search, words } from '../src/academy/search/rank.js';

const gen = f => new URL(`../src/academy/generated/${f}`, import.meta.url);
const index = JSON.parse(readFileSync(gen('index.json'), 'utf8'));
const raw = readFileSync(gen('search.json'));
const ix = JSON.parse(raw);
const course = new Map(index.courses.map(c => [c.slug, c]));

test('paths: valid, every course real, ids unique', () => {
  assert.ok(index.paths.length >= 4);
  assert.equal(new Set(index.paths.map(p => p.id)).size, index.paths.length);
  for (const p of index.paths) {
    for (const k of ['id', 'title', 'blurb', 'for', 'icon']) assert.ok(p[k]?.trim(), `${p.id} ${k}`);
    assert.ok(p.courses.length >= 2, p.id);
    assert.equal(new Set(p.courses).size, p.courses.length, `${p.id} lists a course twice`);
    for (const c of p.courses) assert.ok(course.has(c), `${p.id}: unknown course ${c}`);
  }
});

test('paths: every course is on at least one path', () => {
  const on = new Set(index.paths.flatMap(p => p.courses));
  assert.deepEqual(index.courses.map(c => c.slug).filter(s => !on.has(s)), []);
});

test('search index: every entry well formed and its link points at a real page', () => {
  const kinds = new Set(['course', 'lesson', 'term', 'cmd', 'path']);
  const pathIds = new Set(index.paths.map(p => p.id));
  for (const e of ix) {
    assert.equal(e.length, 5); const [k, t, where, href, text] = e;
    assert.ok(kinds.has(k), k); assert.ok(t.trim(), href); assert.ok(where.trim(), t);
    assert.equal(typeof text, 'string');
    assert.doesNotMatch(text + t, /\[\[[a-z][^\]]*\]\]|<\/?(p|div|span|code|pre|a|b|i|em|strong|h[1-6]|ul|ol|li|table|tr|td|th|br|img|svg|button|kbd|mark)\b[^>]*>|\[object Object\]/i, `${k} ${t}: raw markup in the text`);
    const m = /^\/academy\/([\w-]+)(?:\/([\w-]+))?(#.*)?$/.exec(href); assert.ok(m, `${t}: bad href ${href}`);
    if (m[1] === 'paths') { assert.ok(pathIds.has(m[2]), href); continue; }
    const c = course.get(m[1]); assert.ok(c, `${t}: unknown course in ${href}`);
    if (!m[2]) continue;
    if (m[2] === 'glossary') { assert.equal(c.engine, 'studio', href); assert.ok(m[3], href); continue; }
    assert.ok(c.lessons.some(l => l.slug === m[2]), `${t}: unknown lesson in ${href}`);
    if (m[3]) assert.match(m[3], /^#c\d+$/, href);
  }
});

test('search index: covers every course, lesson and path, and stays small', () => {
  const n = k => ix.filter(e => e[0] === k).length;
  assert.equal(n('course'), index.courses.length);
  assert.equal(n('lesson'), index.courses.reduce((s, c) => s + c.lessons.length, 0));
  assert.equal(n('path'), index.paths.length);
  assert.ok(n('term') > 100 && n('cmd') > 100, 'glossary terms and commands are indexed');
  const gz = gzipSync(raw).length; assert.ok(gz < 400 * 1024, `search.json is ${Math.round(gz / 1024)} KiB gzipped`);
});

test('ranking: the obvious result comes first', () => {
  const top = (q, k) => search(ix, q, 5).find(e => !k || e[0] === k);
  const first = q => search(ix, q, 1)[0];
  assert.equal(first('kubectl rollout')[1], 'kubectl rollout');
  assert.equal(first('git rebase')[1], 'git rebase');
  assert.equal(first('helm rollback')[1], 'helm rollback');
  assert.equal(first('terraform plan')[1], 'terraform plan');
  assert.match(top('rate(', 'lesson')[1], /^rate\(\)/);
  assert.match(top('mvcc', 'lesson')[3], /^\/academy\/postgres\//);
  assert.match(top('hnsw', 'lesson')[3], /^\/academy\/rag\//);
  assert.equal(first('platform engineer')[0], 'path');
});

test('ranking: every word must match, case and accents do not matter, nonsense finds nothing', () => {
  assert.deepEqual(search(ix, ''), []); assert.deepEqual(search(ix, '   '), []);
  assert.deepEqual(search(ix, 'zzqxj-no-such-word'), []);
  assert.deepEqual(search(ix, 'VACUUM').map(e => e[3]), search(ix, 'vacuum').map(e => e[3]));
  for (const e of search(ix, 'docker volume', 200)) {
    const s = (e[1] + ' ' + e[4]).toLowerCase(); assert.ok(s.includes('docker') && s.includes('volume'), e[1]);
  }
  assert.ok(search(ix, 'x', 1000).length <= 1000);
  assert.equal(search(ix, 'kubectl', 3).length, 3, 'max is respected');
  assert.deepEqual(search(ix, '(*+?[\\'), [], 'symbols alone match nothing');
  assert.deepEqual(words('  Kubectl   GET  '), ['kubectl', 'get']);
  assert.deepEqual(words('C++ c#'), ['c++', 'c#']);
});
