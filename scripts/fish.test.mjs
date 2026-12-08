// The fish-style history and suggestion shared by every terminal (src/terminal/fish.js).
import test from 'node:test';
import assert from 'node:assert/strict';

const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const { remember, suggest, accept } = await import('../src/terminal/fish.js');

test('suggests the newest matching command, then the fallback list', () => {
  remember('kubectl get pods'); remember('kubectl get nodes'); remember('  ');  remember('a\nb');
  assert.equal(suggest('kubectl g'), 'kubectl get nodes');
  remember('kubectl get pods'); // used again: newest again, kept once
  assert.equal(suggest('kubectl g'), 'kubectl get pods');
  assert.equal(JSON.parse(mem['kd.fish.hist.v1']).length, 2);
  assert.equal(suggest('helm'), '');
  assert.equal(suggest('helm', ['helm install x']), 'helm install x');
  assert.equal(suggest(''), ''); assert.equal(suggest('kubectl get pods'), '');
});

test('keys that take the suggestion', () => {
  const k = (key, mods = {}) => ({ key, code: '', ...mods });
  assert.equal(accept(k('ArrowRight'), 'ku', 'kubectl get pods'), 'kubectl get pods');
  assert.equal(accept(k('Tab'), 'ku', 'kubectl get pods'), 'kubectl get pods');
  assert.equal(accept(k('ArrowRight', { altKey: true }), 'kubectl', 'kubectl get pods'), 'kubectl get');
  assert.equal(accept(k('ArrowRight', { metaKey: true }), 'ku', 'kubectl get pods'), null);
  assert.equal(accept(k('a'), 'ku', 'kubectl get pods'), null);
  assert.equal(accept(k('Tab'), 'ku', ''), null);
});
